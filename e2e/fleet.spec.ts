import { test, expect } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";

// End-to-end proof that the dashboard renders REAL captured hub data through
// the full pipeline (stub hub -> BFF poller -> /events SSE -> React/Query) and
// that SSE drives live DOM updates. The stub serves the real fixtures from
// lib/hub/__fixtures__/; the only synthetic element is the test-only
// /__test__/bump control route that flips one node's state to exercise the
// live-update path.

const STUB_PORT = Number(process.env.STUB_HUB_PORT ?? 8799);
const STUB_URL = `http://127.0.0.1:${STUB_PORT}`;

let stub: ChildProcess | null = null;

async function waitForHealth(url: string, timeoutMs = 15_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let lastErr: unknown = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/health`);
      if (res.ok) return;
    } catch (err) {
      lastErr = err;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`stub hub never became healthy at ${url}: ${String(lastErr)}`);
}

test.beforeAll(async () => {
  // Playwright runs from the project root; the stub lives at e2e/stub-hub.mjs.
  const stubPath = path.join(process.cwd(), "e2e", "stub-hub.mjs");
  stub = spawn(process.execPath, [stubPath], {
    env: { ...process.env, STUB_HUB_PORT: String(STUB_PORT) },
    stdio: "inherit",
  });
  await waitForHealth(STUB_URL);
});

test.afterAll(() => {
  stub?.kill("SIGTERM");
});

test("renders real hub fixtures end-to-end and updates live via SSE", async ({ page }) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });

  await page.goto("/");

  // a. The hub banner reports CONNECTED once the stub answers the first poll.
  const banner = page.getByTestId("hub-banner");
  await expect(banner).toHaveAttribute("data-hub-status", "up", { timeout: 15_000 });
  await expect(banner).toContainText("Hub connected");

  // b. KPI counts reflect the REAL fixture: stale=126, down=0 (total = 126).
  await expect(page.getByTestId("kpi-count-stale")).toHaveText("126", { timeout: 15_000 });
  await expect(page.getByTestId("kpi-count-healthy")).toHaveText("0");
  await expect(page.getByTestId("kpi-count-warn")).toHaveText("0");
  await expect(page.getByTestId("kpi-count-down")).toHaveText("0");
  const total = await page.evaluate(() =>
    ["healthy", "warn", "down", "stale"].reduce(
      (sum, s) =>
        sum + Number(document.querySelector(`[data-testid="kpi-count-${s}"]`)?.textContent ?? 0),
      0,
    ),
  );
  expect(total).toBe(126);

  // c. The node table renders REAL node rows. "n15" is the first node in
  // fleet-status.json / nodes-detail.json.
  await expect(page.getByTestId("node-row-n15")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("126 monitored")).toBeVisible();

  // d. The heatmap renders real per-node rows, and the metric toggle keeps it
  // rendering (no crash) across Loss/RTT/Bandwidth.
  await expect
    .poll(() => page.locator("[data-row]").count(), { timeout: 15_000 })
    .toBeGreaterThan(0);
  for (const metric of ["RTT", "Bandwidth", "Loss"]) {
    await page.getByRole("radio", { name: metric, exact: true }).click();
    await expect
      .poll(() => page.locator("[data-row]").count(), { timeout: 10_000 })
      .toBeGreaterThan(0);
  }

  // Populated screenshot for human review (banner connected, 126 real nodes).
  await page.screenshot({ path: "/tmp/fleet-populated.png", fullPage: true });

  // Network view: real node glyphs (data-node) rendered in the topology.
  await page.getByRole("radio", { name: "Network", exact: true }).click();
  await expect
    .poll(() => page.locator("[data-node]").count(), { timeout: 10_000 })
    .toBeGreaterThan(0);
  await page.screenshot({ path: "/tmp/fleet-network.png", fullPage: true });

  // Back to Ops for the live-update assertion on the KPI cards.
  await page.getByRole("radio", { name: "Ops", exact: true }).click();
  await expect(page.getByTestId("kpi-count-down")).toHaveText("0");

  // e. LIVE UPDATE: flip one node "stale" -> "down" on the stub, then assert
  // the DOM updates WITHOUT a reload. fleet-status cadence is 5s, so allow a
  // generous window for the next poll + SSE push + render.
  const bump = await page.request.post(`${STUB_URL}/__test__/bump`);
  expect(bump.ok()).toBeTruthy();

  await expect(page.getByTestId("kpi-count-down")).toHaveText("1", { timeout: 12_000 });
  await expect(page.getByTestId("kpi-count-stale")).toHaveText("125", { timeout: 12_000 });

  // Uncaught exceptions are real bugs and must fail the run.
  expect(pageErrors, `uncaught page errors:\n${pageErrors.join("\n")}`).toEqual([]);
  if (consoleErrors.length > 0) {
    test.info().annotations.push({ type: "console-error", description: consoleErrors.join("\n") });
  }
});
