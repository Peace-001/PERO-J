import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(here, "../docs/openapi.json");

export function buildOpenApiDocument() {
  return {
    openapi: "3.0.0",
    info: {
      title: "Soroban Explorer Indexer API",
      version: "0.1.0",
    },
    paths: {},
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(buildOpenApiDocument(), null, 2) + "\n");
  console.log(`Generated ${outPath}`);
}
