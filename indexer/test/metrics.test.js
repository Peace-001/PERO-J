import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import {
  addCounter,
  observeHistogram,
  recordIndexerError,
  recordIndexerLag,
  recordProcessedEvents,
  registerGauge,
  renderMetrics,
  resetMetrics,
  trackRpcRequest,
} from "../src/metrics.js";

const alertDirectory = new URL("../../infra/monitoring/alerts/", import.meta.url);

function alertMetrics(alertText) {
  const ruleBlocks = alertText.split(/(?=^\s{6}- alert:)/m);
  return ruleBlocks
    .filter((block) => /^\s*service:\s*(?:indexer|rpc-adapter)\s*$/m.test(block))
    .flatMap((block) => {
      const expression = block.match(/^\s*expr:\s*(.+)$/m)?.[1];
      if (!expression) return [];
      const withoutSelectorsAndRanges = expression
        .replace(/\{[^}]*\}/g, " ")
        .replace(/\[[^\]]*\]/g, " ");
      const withoutFunctions = withoutSelectorsAndRanges.replace(
        /\b[A-Za-z_]\w*\s*\(/g,
        " ",
      );
      return [...withoutFunctions.matchAll(/\b[A-Za-z_:][A-Za-z0-9_:]*\b/g)].map(
        ([metric]) => metric,
      );
    });
}

describe("Prometheus exposition (#1152)", () => {
  beforeEach(() => resetMetrics());

  it("renders cumulative histogram buckets, sum and count", () => {
    const labels = { method: "GET", route: "/x", status_code: 200 };
    observeHistogram("http_request_duration_seconds", "d", labels, 0.02, [0.01, 0.05]);
    observeHistogram("http_request_duration_seconds", "d", labels, 0.2, [0.01, 0.05]);
    const out = renderMetrics();
    assert.match(out, /# TYPE http_request_duration_seconds histogram/);
    assert.ok(out.includes('http_request_duration_seconds_bucket{method="GET",route="/x",status_code="200",le="0.01"} 0'));
    assert.ok(out.includes('le="0.05"} 1'));
    assert.ok(out.includes('le="+Inf"} 2'));
    assert.match(out, /http_request_duration_seconds_count\{[^}]*\} 2/);
  });

  it("renders counters and gauges", () => {
    addCounter("http_requests_total", "t", { status_code: 500 });
    addCounter("http_requests_total", "t", { status_code: 500 });
    registerGauge("db_pool_active_connections", "g", () => 3);
    const out = renderMetrics();
    assert.ok(out.includes('http_requests_total{status_code="500"} 2'));
    assert.match(out, /db_pool_active_connections 3/);
  });

  it("tracks indexer and RPC activity", async () => {
    recordIndexerLag(125);
    recordProcessedEvents(2);
    recordIndexerError();
    await trackRpcRequest(async () => "ok");
    await assert.rejects(trackRpcRequest(async () => {
      throw new Error("RPC unavailable");
    }), /RPC unavailable/);

    const output = renderMetrics();
    assert.match(output, /^indexer_lag_ledgers 125$/m);
    assert.match(output, /^indexer_processed_events_total 2$/m);
    assert.match(output, /^indexer_errors_total 1$/m);
    assert.match(output, /^rpc_requests_total 2$/m);
    assert.match(output, /^rpc_errors_total 1$/m);
  });

  it("exports every indexer and RPC alert metric in Prometheus exposition", async () => {
    resetMetrics();
    const alertFiles = (await readdir(alertDirectory)).filter((file) => /\.ya?ml$/.test(file));
    const metricsInAlerts = new Set(
      (
        await Promise.all(
          alertFiles.map((file) => readFile(new URL(file, alertDirectory), "utf8")),
        )
      ).flatMap(alertMetrics),
    );
    const output = renderMetrics();
    const requiredMetrics = [
      "indexer_lag_ledgers",
      "indexer_processed_events_total",
      "indexer_errors_total",
      "rpc_requests_total",
      "rpc_errors_total",
    ];

    assert.deepEqual([...metricsInAlerts].sort(), [
      "indexer_lag_ledgers",
      "rpc_errors_total",
      "rpc_requests_total",
    ]);
    for (const metric of [...metricsInAlerts, ...requiredMetrics]) {
      assert.match(output, new RegExp(`^# TYPE ${metric} (?:counter|gauge)$`, "m"));
      assert.match(output, new RegExp(`^${metric}(?:\\{[^}]*\\})?\\s+\\d+(?:\\.\\d+)?$`, "m"));
    }
  });
});
