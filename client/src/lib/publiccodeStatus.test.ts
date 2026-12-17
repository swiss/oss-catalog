import { afterEach, describe, it, expect, vi } from "vitest";
import {
  fetchCrawlLogs,
  hasInvalidPubliccode,
  invalidRepositories,
  parseCrawlLogs,
  repoKey,
} from "./publiccodeStatus";

afterEach(() => vi.unstubAllGlobals());

// Messages as italia/publiccode-crawler posts them: one log per repository and crawl.
const good = (repo: string) =>
  `[https://github.com/${repo}] publiccode.yml found at https://raw.githubusercontent.com/${repo}/HEAD/publiccode.yml\n` +
  `[${repo}] GOOD publiccode.yml\n\n` +
  `[${repo}] activity index in the last 60 days: 0.500000\n`;
const bad = (repo: string, output: string) =>
  `[https://github.com/${repo}] publiccode.yml found at https://raw.githubusercontent.com/${repo}/HEAD/publiccode.yml\n` +
  `[${repo}] BAD publiccode.yml: ${output}\n\n` +
  `[${repo}] activity index in the last 60 days: 0.000000\n`;
const notFound = (repo: string) => `[${repo}] publiccode.yml not found (404)`;
const log = (message: string, createdAt: string) => ({ message, createdAt });

describe("parseCrawlLogs", () => {
  it("keeps only the latest result per repository (logs are newest first)", () => {
    const results = parseCrawlLogs([
      log(good("org/fixed"), "2026-12-03T00:00:00Z"),
      log(bad("org/broken", "publiccode.yml:3:1: error: name: required"), "2026-12-03T00:00:00Z"),
      log(notFound("org/removed"), "2026-12-03T00:00:00Z"),
      log(bad("org/fixed", "publiccode.yml:1:1: error: x"), "2026-12-02T00:00:00Z"),
      log(good("org/broken"), "2026-12-02T00:00:00Z"),
      log(bad("org/removed", "publiccode.yml:1:1: error: x"), "2026-12-02T00:00:00Z"),
    ]);

    expect(results.get("org/fixed")?.invalid).toBe(false);
    expect(results.get("org/broken")).toMatchObject({
      invalid: true,
      crawledAt: "2026-12-03T00:00:00Z",
      url: "https://github.com/org/broken",
    });
    expect(results.get("org/removed")?.invalid).toBe(false);
  });

  it("splits multi-line parser output into errors and warnings", () => {
    const results = parseCrawlLogs([
      log(
        bad(
          "Org/Repo",
          "publiccode.yml:12:3: error: description.en.shortDescription: required\n" +
            "publiccode.yml:20:1: warning: legal.license: invalid\n" +
            "url field does not match the organisation's code hosting",
        ),
        "2026-12-03T00:00:00Z",
      ),
    ]);

    expect(results.get("org/repo")).toMatchObject({
      name: "Org/Repo",
      messages: [
        { line: 12, level: "error", message: "description.en.shortDescription: required" },
        { line: 20, level: "warning", message: "legal.license: invalid" },
        { level: "error", message: "url field does not match the organisation's code hosting" },
      ],
    });
  });

  it("drops line 0, which the parser uses for errors about the whole file", () => {
    const results = parseCrawlLogs([
      log(
        bad("org/repo", "publiccode.yml:0:0: error: publiccodeYmlVersion: unsupported version: '0.7.0'"),
        "2026-12-03T00:00:00Z",
      ),
    ]);

    expect(results.get("org/repo")?.messages).toEqual([
      { line: undefined, level: "error", message: "publiccodeYmlVersion: unsupported version: '0.7.0'" },
    ]);
  });

  it("handles an unattached first-crawl log without a found-at line", () => {
    const results = parseCrawlLogs([
      log("[group/sub/repo] BAD publiccode.yml: publiccode.yml:1:1: error: bad yaml", "2026-12-03T00:00:00Z"),
    ]);

    expect(results.get("group/sub/repo")).toMatchObject({ invalid: true, url: undefined });
  });
});

describe("invalidRepositories", () => {
  it("lists invalid repositories sorted and marks the ones in the catalog", () => {
    const results = parseCrawlLogs([
      log(bad("org/zeta", "publiccode.yml:1:1: error: x"), "2026-12-03T00:00:00Z"),
      log(bad("org/alpha", "publiccode.yml:1:1: error: x"), "2026-12-03T00:00:00Z"),
      log(good("org/ok"), "2026-12-03T00:00:00Z"),
    ]);

    const repos = invalidRepositories(results, [
      { id: "zeta-id", url: "https://github.com/Org/Zeta.git" },
    ]);

    expect(repos.map((r) => [r.name, r.listed, r.url, r.softwareId])).toEqual([
      ["org/alpha", false, "https://github.com/org/alpha", undefined],
      ["org/zeta", true, "https://github.com/Org/Zeta.git", "zeta-id"],
    ]);
  });
});

describe("repoKey", () => {
  it("normalizes repository URLs", () => {
    expect(repoKey("https://gitlab.com/Group/Sub/Repo.git/")).toBe("group/sub/repo");
    expect(repoKey("not a url")).toBeUndefined();
  });
});

describe("fetchCrawlLogs", () => {
  it("follows links.next and keeps the time window on every page", async () => {
    const pages = [
      { data: [log("a", "x")], links: { next: "?page[after]=abc" } },
      { data: [log("b", "y")], links: { next: null } },
    ];
    const fetch = vi.fn(async (_url: URL) => Response.json(pages.shift()));
    vi.stubGlobal("fetch", fetch);

    const logs = await fetchCrawlLogs(new Date("2026-12-08T10:00:00.123Z"));

    expect(logs.map((l) => l.message)).toEqual(["a", "b"]);
    const last = fetch.mock.calls[1][0];
    expect(last.searchParams.get("page[after]")).toBe("abc");
    expect(last.searchParams.get("from")).toBe("2026-12-01T10:00:00Z");
  });

  it("fails on an HTTP error so the build does not report zero errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));

    await expect(fetchCrawlLogs()).rejects.toThrow("HTTP 500");
  });
});

describe("hasInvalidPubliccode", () => {
  it("warns only for a listed software whose latest crawl failed, and ignores a /logs outage", async () => {
    const softwares = [{ url: "https://github.com/org/broken" }, { url: "https://github.com/org/fine" }];
    const logs = [
      log(bad("org/broken", "publiccode.yml:3:1: error: name: required"), "2026-12-03T00:00:00Z"),
      log(good("org/fine"), "2026-12-03T00:00:00Z"),
    ];
    let logsUp = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        if (String(url).includes("/software")) return Response.json({ data: softwares });
        return logsUp ? Response.json({ data: logs }) : new Response("", { status: 500 });
      }),
    );

    // The failure is not cached, so the status page still loads the logs again and fails the build.
    expect(await hasInvalidPubliccode("https://github.com/org/broken")).toBe(false);

    logsUp = true;
    expect(await hasInvalidPubliccode("https://github.com/Org/Broken.git")).toBe(true);
    expect(await hasInvalidPubliccode("https://github.com/org/fine")).toBe(false);
  });
});
