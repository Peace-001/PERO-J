import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { shouldCompressResponse } from "../src/middleware/compressionGuard.js";

describe("compressionGuard (#1307)", () => {
  it("compresses JSON above threshold and skips SSE streams", () => {
    assert.equal(shouldCompressResponse("application/json", 2048), true);
    assert.equal(shouldCompressResponse("application/json", 512), false);
    assert.equal(shouldCompressResponse("text/event-stream", 4096), false);
  });
});
