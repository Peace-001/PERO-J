import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MAX_RAW_TOPICS, validateRawTopics } from "../src/requestGuards.js";

describe("validateRawTopics (#1292)", () => {
  it("accepts bounded topic arrays and rejects oversized arrays", () => {
    assert.equal(validateRawTopics(["market_created", "123"]).valid, true);
    assert.equal(validateRawTopics(Array(MAX_RAW_TOPICS + 1).fill("x")).valid, false);
  });
});
