// Seeds the local API with the sample publishers and software in this folder, like a crawler run would.
// Usage: PASETO_TOKEN=... node seed/seed.mjs   (or: just seed)
import { readFileSync } from "node:fs";

const api = process.env.API_BASEURL || "http://localhost:3000/v1";
const token = process.env.PASETO_TOKEN;
if (!token) throw new Error("PASETO_TOKEN is not set, see `just pt`");

const dir = new URL(".", import.meta.url);
const publishers = JSON.parse(readFileSync(new URL("fixtures.json", dir)));

async function post(path, body) {
  const response = await fetch(api + path, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 409) return null;
  if (!response.ok) throw new Error(`POST ${path}: HTTP ${response.status} ${await response.text()}`);
  return response.json();
}

// The API container needs a moment after `docker compose up -d`.
for (let i = 0; ; i++) {
  if (await fetch(`${api}/status`).then((r) => r.ok, () => false)) break;
  if (i === 60) throw new Error(`API not reachable at ${api}`);
  await new Promise((resolve) => setTimeout(resolve, 1000));
}

// Log messages in the format of italia/publiccode-crawler: result lines are keyed by "owner/repo".
function crawlLog(url, result) {
  const name = new URL(url).pathname.slice(1);
  return `[${url}] publiccode.yml found at ${url}/raw/HEAD/publiccode.yml\n[${name}] ${result}\n`;
}

let created = 0;
const listed = [];
for (const { software, ...publisher } of publishers) {
  if (!(await post("/publishers", publisher))) {
    console.log(`skip ${publisher.description}: already exists`);
    continue;
  }
  for (const name of software) {
    const publiccodeYml = readFileSync(new URL(`software/${name}.yml`, dir), "utf8");
    const url = publiccodeYml.match(/^url: (.+)$/m)[1];
    const result = await post("/software", { url, publiccodeYml });
    if (!result) throw new Error(`software ${url} already exists, reset the database first`);
    const { id } = result;
    await post(`/software/${id}/logs`, { message: crawlLog(url, "GOOD publiccode.yml") });
    listed.push({ id, url });
    created++;
  }
  console.log(`added ${publisher.description} with ${software.length} software`);
}
if (created) {
  // Invalid samples for the publiccode.yml error page: a listed software whose newest crawl failed
  // (after the GOOD log above) and a repository that never got listed (unattached log).
  const broken = listed[0];
  await post(`/software/${broken.id}/logs`, {
    message: crawlLog(
      broken.url,
      "BAD publiccode.yml: publiccode.yml:8:3: error: description.de.shortDescription: required\n" +
        "publiccode.yml:14:1: warning: legal.license: SPDX expression is deprecated",
    ),
  });
  await post("/logs", {
    message: crawlLog(
      "https://github.com/example-vd/formulaire-en-ligne",
      "BAD publiccode.yml: publiccode.yml:3:1: error: yaml: line 3: mapping values are not allowed in this context",
    ),
  });
  await post("/logs", { message: `Seed finished: ${created} software added` });
}
