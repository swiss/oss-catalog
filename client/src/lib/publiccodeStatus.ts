import { getSoftwares, type Software } from "./software";

// shortcut: assumes the crawler runs at least weekly, raise it if crawls are further apart.
export const LOG_WINDOW_DAYS = 7;

export type CrawlLog = { message: string; createdAt: string };
export type CrawlMessage = { line?: number; level: string; message: string };
export type CrawlResult = {
  /** Repository name as the crawler logs it, e.g. "owner/repo". */
  name: string;
  /** Lowercased name, used to match repositories. */
  key: string;
  invalid: boolean;
  crawledAt: string;
  messages: CrawlMessage[];
  url?: string;
};
export type InvalidRepository = CrawlResult & { listed: boolean; softwareId?: string };

// Crawler (italia/publiccode-crawler) result lines, one per repository and crawl.
const RESULT =
  /^\[([^\]]+)\] (?:GOOD publiccode\.yml|(BAD) publiccode\.yml: ?(.*)|publiccode\.yml not found)/;
const PARSER_LINE = /^publiccode\.yml:(\d+):\d+: (\w+): (.*)$/;
const FOUND_AT = /^\[(https?:\/\/[^\]]+)\] publiccode\.yml found at /;

/** "https://github.com/Org/Repo.git" -> "org/repo", the form the crawler uses in its result lines. */
export function repoKey(url: string | undefined): string | undefined {
  try {
    return new URL(url!).pathname
      .replace(/^\/+|\/+$/g, "")
      .replace(/\.git$/, "")
      .toLowerCase();
  } catch {
    return undefined;
  }
}

/** Latest result per repository; `logs` must be newest first, as the API returns them. */
export function parseCrawlLogs(logs: CrawlLog[]): Map<string, CrawlResult> {
  const latest = new Map<string, CrawlResult>();
  for (const log of logs) {
    const lines = log.message.split("\n");
    const urls = lines.flatMap((line) => line.match(FOUND_AT)?.[1] ?? []);
    lines.forEach((line, i) => {
      const match = line.match(RESULT);
      if (!match) return;
      const key = match[1].toLowerCase();
      if (latest.has(key)) return;

      const output = [match[3] ?? ""];
      for (const next of lines.slice(i + 1)) {
        if (next.startsWith("[")) break;
        output.push(next);
      }
      latest.set(key, {
        name: match[1],
        key,
        invalid: match[2] === "BAD",
        crawledAt: log.createdAt,
        url: urls.find((url) => repoKey(url) === key),
        messages: match[2] ? output.flatMap(parseOutputLine) : [],
      });
    });
  }
  return latest;
}

function parseOutputLine(text: string): CrawlMessage[] {
  const line = text.trim();
  if (!line) return [];
  const match = line.match(PARSER_LINE);
  if (!match) return [{ level: "error", message: line }];
  // Line 0 means the error is about the whole file, there is no line to link to.
  return [{ line: Number(match[1]) || undefined, level: match[2], message: match[3] }];
}

export function invalidRepositories(
  results: Map<string, CrawlResult>,
  softwares: Pick<Software, "id" | "url">[],
): InvalidRepository[] {
  const listed = new Map(softwares.map((s) => [repoKey(s.url), s]));
  return [...results.values()]
    .filter((result) => result.invalid)
    .map((result) => {
      const software = listed.get(result.key);
      return {
        ...result,
        url: software?.url ?? result.url,
        listed: !!software,
        softwareId: software?.id,
      };
    })
    .sort((a, b) => a.key.localeCompare(b.key));
}

export async function fetchCrawlLogs(now = new Date()): Promise<CrawlLog[]> {
  const apiBaseUrl = import.meta.env.API_BASEURL || "http://localhost:3000/v1";
  const from = new Date(now.getTime() - LOG_WINDOW_DAYS * 86_400_000)
    .toISOString()
    .replace(/\.\d+Z$/, "Z");
  const logs: CrawlLog[] = [];
  // links.next only carries the cursor, so the filter is set again on every page.
  let next: string | null = "";
  while (next !== null) {
    const url: URL = new URL(`${apiBaseUrl}/logs${next}`);
    url.searchParams.set("from", from);
    url.searchParams.set("page[size]", "10000");
    const response: Response = await fetch(url);
    if (!response.ok) throw new Error(`GET /logs: HTTP ${response.status}`);
    const data: { data?: CrawlLog[]; links?: { next?: string | null } } =
      await response.json();
    logs.push(...(data.data ?? []));
    next = data.links?.next || null;
  }
  return logs;
}

// One download per build, shared by the status page and every detail page.
let invalid: Promise<InvalidRepository[]> | undefined;

export function getInvalidRepositories(): Promise<InvalidRepository[]> {
  return (invalid ??= Promise.all([fetchCrawlLogs(), getSoftwares()])
    .then(([logs, softwares]) =>
      invalidRepositories(parseCrawlLogs(logs), softwares),
    )
    .catch((error) => {
      invalid = undefined;
      throw error;
    }));
}

/** Detail-page warning: best-effort, a /logs failure must not block the build of the catalogue. */
export async function hasInvalidPubliccode(softwareUrl: string): Promise<boolean> {
  const repositories = await getInvalidRepositories().catch(() => []);
  const key = repoKey(softwareUrl);
  return repositories.some((repo) => repo.listed && repo.key === key);
}
