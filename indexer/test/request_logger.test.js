import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatRequestLogEntry } from "../src/requestLogger.js";

describe("structuredRequestLogger (#1312)", () => {
  it("builds JSON log entries with requestId correlation and severity levels", () => {
    const ok = formatRequestLogEntry({
      method: "GET",
      path: "/api/stats",
      statusCode: 200,
      durationMs: 12.3456,
      requestId: "req-123",
    });
    assert.equal(ok.level, "info");
    assert.equal(ok.requestId, "req-123");
    assert.equal(ok.durationMs, 12.35);

    const err = formatRequestLogEntry({
      method: "POST",
      path: "/api/markets",
      statusCode: 503,
      durationMs: 4,
      requestId: "req-503",
    });
    assert.equal(err.level, "error");
  });
});
