import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildOpenApiDocument } from "../scripts/generate-openapi.js";

describe("generate-openapi (#1304)", () => {
  it("produces a valid OpenAPI 3.0.0 skeleton document", () => {
    const doc = buildOpenApiDocument();
    assert.equal(doc.openapi, "3.0.0");
    assert.ok(doc.info.title.length > 0);
  });
});
