import { readdirSync, readFileSync } from "node:fs";
const dir = "infra/monitoring/dashboards";
for (const file of readdirSync(dir).filter((name) => name.endsWith(".json"))) JSON.parse(readFileSync(`${dir}/${file}`, "utf8"));
