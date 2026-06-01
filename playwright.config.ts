import { defineConfig, devices } from "@playwright/test";

// e2e proves the whole pipeline (hub -> BFF poller -> SSE -> React) renders
// REAL captured hub fixtures end-to-end. The dashboard is pointed at the
// stub hub (e2e/stub-hub.mjs) via SMOKEMON_HUB_API; the stub serves the real
// fixtures from lib/hub/__fixtures__/. The stub itself is launched from the
// spec's beforeAll (before any page navigation) so the poller, which starts
// lazily on the first /events connection, always finds it healthy.

const PORT = 3100;
const STUB_HUB_PORT = 8799;

export default defineConfig({
  testDir: "./e2e",
  // Only Playwright specs live in e2e/; this keeps the Vitest unit suite
  // (lib/**, components/**) out of the Playwright runner.
  testMatch: /.*\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    // Production server: build once, then serve. More representative of the
    // real SSE behavior than `next dev` and free of dev recompile flakiness.
    command: "pnpm build && pnpm start",
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 240_000,
    stdout: "pipe",
    stderr: "pipe",
    env: {
      // Point the dashboard's hub client at the stub (lib/hub/client.ts).
      SMOKEMON_HUB_API: `http://127.0.0.1:${STUB_HUB_PORT}`,
      PORT: String(PORT),
    },
  },
});
