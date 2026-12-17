// Records legacy detail URL hashes -> software ids, so old links redirect to /softwares/<id>.
// Rerun right before merging to main and deploying: `just legacy-ids`.
import { readFileSync, writeFileSync } from "node:fs";
import { mergeLegacyIds, type LegacyIds } from "../src/lib/legacyIds.ts";

const file = new URL("../src/data/legacy-software-ids.json", import.meta.url);
const apiBaseUrl =
  process.env.API_BASEURL || "https://oss-catalog-api.ocp.cloudscale.puzzle.ch/v1";

const softwares: { id: string; url: string }[] = [];
// Same pagination as lib/software.ts, which can't be imported here (import.meta.env).
let next: string | null = "?page[size]=10000";
while (next) {
  const response: Response = await fetch(`${apiBaseUrl}/software${next}`);
  if (!response.ok) throw new Error(`GET /software: HTTP ${response.status}`);
  const data: { data?: { id: string; url: string }[]; links?: { next?: string | null } } =
    await response.json();
  softwares.push(...(data.data ?? []));
  next = data.links?.next ?? null;
}

let existing: LegacyIds = {};
try {
  existing = JSON.parse(readFileSync(file, "utf8"));
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}

const merged = mergeLegacyIds(existing, softwares);
writeFileSync(file, JSON.stringify(merged, null, 2) + "\n");
console.log(
  `${softwares.length} softwares, ${Object.keys(merged).length - Object.keys(existing).length} new entries`,
);
