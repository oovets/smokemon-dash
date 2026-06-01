// Stub Smokemon hub for e2e: a tiny stdlib-only HTTP server that answers the
// exact routes the dashboard's poller hits (see lib/stream/sources.ts) using
// the REAL captured hub responses in lib/hub/__fixtures__/.
//
// DATA HONESTY: every payload returned here is a verbatim, real captured hub
// fixture. The ONLY synthetic behavior is the test-only POST /__test__/bump
// control route, which flips ONE node's state ("stale" -> "down") on the
// in-memory fleet-status copy and adjusts `counts` accordingly. That route is
// TEST INFRASTRUCTURE, exists solely to exercise the live SSE update pipeline,
// and is never part of the app or any production code path.
//
// The captured heatmap fixture only contains the `loss` metric. For rtt/bw we
// return that SAME real fixture (real shape data) rather than fabricate
// different numbers; the served `metric` field therefore reads "loss".

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(__dirname, "..", "lib", "hub", "__fixtures__");

const PORT = Number(process.env.STUB_HUB_PORT ?? process.argv[2] ?? 8799);
const HOST = "127.0.0.1";

async function readFixture(name) {
  const raw = await readFile(path.join(FIXTURES, `${name}.json`), "utf8");
  return JSON.parse(raw);
}

// fleet-status is served from a mutable in-memory copy so the test-only bump
// route can simulate a state transition. Everything else is read fresh per
// request straight off disk.
let fleetStatus = null;

async function loadFleetStatus() {
  fleetStatus = await readFixture("fleet-status");
}

function bumpFleetStatus() {
  // Flip the first node still reporting "stale" to "down" and rebalance counts.
  // Real data shapes are preserved; only one state label + the two affected
  // count buckets change. This is purely to drive a visible SSE update.
  const target = fleetStatus.nodes.find((n) => n.state === "stale");
  if (!target) return { ok: false, reason: "no stale node to bump" };
  target.state = "down";
  fleetStatus.counts.stale = Math.max(0, fleetStatus.counts.stale - 1);
  fleetStatus.counts.down = fleetStatus.counts.down + 1;
  return { ok: true, node: target.node, counts: fleetStatus.counts };
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const pathname = url.pathname;
  const method = req.method ?? "GET";

  try {
    if (method === "GET" && pathname === "/health") {
      return sendJson(res, 200, { ok: true, service: "smokemon-hub" });
    }

    if (method === "POST" && pathname === "/__test__/bump") {
      return sendJson(res, 200, bumpFleetStatus());
    }

    if (method === "GET" && pathname === "/api/fleet-status") {
      return sendJson(res, 200, fleetStatus);
    }

    if (method === "GET" && pathname === "/api/ingest-rate") {
      return sendJson(res, 200, await readFixture("ingest-rate"));
    }

    if (method === "GET" && pathname === "/api/nodes-detail") {
      return sendJson(res, 200, await readFixture("nodes-detail"));
    }

    if (method === "GET" && pathname === "/api/spark") {
      return sendJson(res, 200, await readFixture("spark"));
    }

    if (method === "GET" && pathname === "/api/heatmap") {
      // metric=loss|rtt|bw — the captured fixture is the real `loss` heatmap;
      // it is returned unchanged for every metric (real shape data, no fakery).
      return sendJson(res, 200, await readFixture("heatmap"));
    }

    if (method === "GET" && pathname === "/api/risks") {
      return sendJson(res, 200, await readFixture("risks"));
    }

    if (method === "GET" && pathname === "/api/cost") {
      return sendJson(res, 200, await readFixture("cost"));
    }

    if (method === "GET" && pathname === "/api/inventory") {
      return sendJson(res, 200, await readFixture("inventory"));
    }

    if (method === "GET" && pathname === "/api/services") {
      return sendJson(res, 200, await readFixture("services"));
    }

    if (method === "GET" && pathname === "/api/network") {
      return sendJson(res, 200, await readFixture("network"));
    }

    if (method === "GET" && pathname === "/api/logs") {
      return sendJson(res, 200, await readFixture("logs"));
    }

    if (method === "GET" && pathname === "/api/ports") {
      // The real hub requires a node param (400 without one); mirror that, then return the
      // REAL captured ports fixture for any node (the fixture is the genuine mac-local snapshot:
      // ts null + empty lists, since the ports probe is not deployed on this host).
      if (!url.searchParams.get("node")) {
        return sendJson(res, 400, { error: "node required" });
      }
      return sendJson(res, 200, await readFixture("ports"));
    }

    sendJson(res, 404, { error: `no stub route for ${method} ${pathname}` });
  } catch (err) {
    sendJson(res, 500, { error: String(err) });
  }
});

await loadFleetStatus();

server.listen(PORT, HOST, () => {
  console.log(`[stub-hub] listening on http://${HOST}:${PORT} (fixtures: ${FIXTURES})`);
});

function shutdown() {
  server.close(() => process.exit(0));
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
