import { load } from "js-yaml";
import { parseRepoUrl } from "@/lib/repoUrl";
import { getSoftwares, type PubliccodeYml } from "@/lib/software";

export type Level = "listed" | "documented" | "maintained" | "secure";
export type CriterionStatus = "passed" | "missing" | "notEvaluated";
type CriterionLevel = Exclude<Level, "listed"> | "bonus";

export type GithubData = {
  isArchived: boolean;
  lastCommit?: string;
  hasContributing: boolean;
  hasLicense: boolean;
  hasSecurityPolicy: boolean;
  hasDependencyBot: boolean;
};

/** Only these Scorecard values are kept: the vulnerabilities check is never read (no exposure data). */
export type ScorecardData = {
  score: number;
  dependencyUpdateTool?: number;
  bestPractices?: number;
};

export type CriterionResult = {
  id: string;
  level: CriterionLevel;
  status: CriterionStatus;
  guideUrl: string;
};

export type Evaluation = {
  level: Level;
  criteria: CriterionResult[];
  /** When the level was last decided with full data; unset when it was never checked. */
  checkedAt?: string;
  /** The level comes from a previous build because GitHub data was missing. */
  carried?: boolean;
};

/** Published at /best-practices.json, read back by the next build. */
export type PreviousLevel = { level: Level; checkedAt: string };

export const LEVELS: Exclude<Level, "listed">[] = [
  "documented",
  "maintained",
  "secure",
];

export const LEVEL_BADGE_CLASS: Record<Level, string> = {
  listed: "badge--gray",
  documented: "badge--blue",
  maintained: "badge--indigo",
  secure: "badge--green",
};

const PUBLICCODE_DOCS = "https://yml.publiccode.tools/schema.core.html";
const SCORECARD_CHECKS =
  "https://github.com/ossf/scorecard/blob/main/docs/checks.md";
const SIX_MONTHS_MS = 183 * 24 * 60 * 60 * 1000;
const KEEP_PREVIOUS_MS = 7 * 24 * 60 * 60 * 1000;
const ALL_LEVELS: Level[] = ["listed", ...LEVELS];

type Input = {
  publiccode: PubliccodeYml;
  github?: GithubData;
  scorecard?: ScorecardData;
  now: Date;
};

const passedIf = (value: boolean | undefined): CriterionStatus =>
  value === undefined ? "notEvaluated" : value ? "passed" : "missing";

/** Scorecard check scores are 0..10, or -1 when the check was inconclusive. */
const checkScore = (score: number | undefined, ok: (s: number) => boolean) =>
  score === undefined || score < 0 ? undefined : ok(score);

function descriptionLanguages(publiccode: PubliccodeYml): Set<string> {
  return new Set(
    Object.keys(publiccode.description ?? {}).map((key) =>
      key.split("-")[0].toLowerCase(),
    ),
  );
}

const CRITERIA: {
  id: string;
  level: CriterionLevel;
  guideUrl: string;
  check: (input: Input) => boolean | undefined;
}[] = [
  {
    id: "multilingual",
    level: "documented",
    guideUrl: PUBLICCODE_DOCS,
    check: ({ publiccode }) =>
      ["de", "fr", "it", "en"].filter((l) =>
        descriptionLanguages(publiccode).has(l),
      ).length >= 2,
  },
  {
    id: "screenshots",
    level: "documented",
    guideUrl: PUBLICCODE_DOCS,
    check: ({ publiccode }) =>
      Object.values(publiccode.description ?? {}).some(
        (d) => (d.screenshots?.length ?? 0) > 0,
      ),
  },
  {
    id: "contact",
    level: "documented",
    guideUrl: PUBLICCODE_DOCS,
    check: ({ publiccode }) =>
      (publiccode.maintenance?.contacts?.length ?? 0) > 0 ||
      (publiccode.maintenance?.contractors?.length ?? 0) > 0,
  },
  {
    id: "contributing",
    level: "documented",
    guideUrl:
      "https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/setting-guidelines-for-repository-contributors",
    check: ({ github }) => github?.hasContributing,
  },
  {
    id: "licenseFile",
    level: "documented",
    guideUrl:
      "https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/adding-a-license-to-a-repository",
    // publiccode.yml always declares a license; this checks the repo actually ships one.
    check: ({ github }) => github?.hasLicense,
  },
  {
    id: "maintenanceType",
    level: "maintained",
    guideUrl: PUBLICCODE_DOCS,
    check: ({ publiccode }) =>
      !!publiccode.maintenance?.type && publiccode.maintenance.type !== "none",
  },
  {
    id: "notArchived",
    level: "maintained",
    guideUrl:
      "https://docs.github.com/en/repositories/archiving-a-github-repository/archiving-repositories#unarchiving-a-repository",
    check: ({ github }) => github && !github.isArchived,
  },
  {
    id: "recentCommit",
    level: "maintained",
    guideUrl: `${SCORECARD_CHECKS}#maintained`,
    check: ({ github, now }) =>
      github &&
      !!github.lastCommit &&
      now.getTime() - new Date(github.lastCommit).getTime() <= SIX_MONTHS_MS,
  },
  {
    id: "securityPolicy",
    level: "maintained",
    guideUrl:
      "https://docs.github.com/en/code-security/getting-started/adding-a-security-policy-to-your-repository",
    check: ({ github }) => github?.hasSecurityPolicy,
  },
  {
    id: "scorecardScore",
    level: "secure",
    // The Scorecard action also publishes results, so unscored repos get one.
    guideUrl: "https://github.com/ossf/scorecard-action",
    check: ({ scorecard }) => checkScore(scorecard?.score, (s) => s >= 7),
  },
  {
    id: "dependencyUpdateTool",
    level: "secure",
    guideUrl: `${SCORECARD_CHECKS}#dependency-update-tool`,
    // A Dependabot/Renovate config file on GitHub, or Scorecard's check, is enough.
    check: ({ github, scorecard }) => {
      const fromScorecard = checkScore(
        scorecard?.dependencyUpdateTool,
        (s) => s === 10,
      );
      if (github?.hasDependencyBot || fromScorecard) return true;
      return github ? false : fromScorecard;
    },
  },
  {
    id: "bestPracticesBadge",
    level: "bonus",
    guideUrl: "https://www.bestpractices.dev",
    check: ({ scorecard }) =>
      checkScore(scorecard?.bestPractices, (s) => s > 0),
  },
  {
    id: "allLanguages",
    level: "bonus",
    guideUrl: PUBLICCODE_DOCS,
    check: ({ publiccode }) =>
      ["de", "fr", "it", "en"].every((l) =>
        descriptionLanguages(publiccode).has(l),
      ),
  },
];

export function evaluate(
  publiccode: PubliccodeYml,
  github?: GithubData,
  scorecard?: ScorecardData,
  now = new Date(),
  onGithub = false,
  previous?: PreviousLevel,
): Evaluation {
  const input = { publiccode, github, scorecard, now };
  const criteria = CRITERIA.map(({ id, level, guideUrl, check }) => ({
    id,
    level,
    guideUrl,
    status: passedIf(check(input)),
  }));

  let level: Level = "listed";
  for (const candidate of LEVELS) {
    const own = criteria.filter((c) => c.level === candidate);
    // Not evaluated never blocks, but a level is never reached on unevaluated criteria alone.
    if (own.some((c) => c.status === "missing")) break;
    if (!own.some((c) => c.status === "passed")) break;
    level = candidate;
  }

  // GitHub repo without GitHub data (API error, no token, renamed repo): its level
  // must never rise on unchecked criteria. Keep the last checked level for up to
  // 7 days, capped by the criteria that did run; after that, or without one, listed.
  if (onGithub && !github) {
    const fresh =
      previous &&
      now.getTime() - Date.parse(previous.checkedAt) <= KEEP_PREVIOUS_MS;
    if (!fresh) return { level: "listed", criteria };
    const lower = Math.min(
      ALL_LEVELS.indexOf(level),
      ALL_LEVELS.indexOf(previous.level),
    );
    return {
      level: ALL_LEVELS[lower],
      criteria,
      checkedAt: previous.checkedAt,
      carried: true,
    };
  }
  return { level, criteria, checkedAt: now.toISOString() };
}

/** Missing criteria of the level above, or undefined at the top level. */
export function nextLevel(
  evaluation: Evaluation,
): { level: Level; missing: number } | undefined {
  const next = LEVELS[LEVELS.indexOf(evaluation.level as never) + 1];
  if (!next) return undefined;
  const missing = evaluation.criteria.filter(
    (c) => c.level === next && c.status === "missing",
  ).length;
  return { level: next, missing };
}

type Repo = { owner: string; repo: string };
const repoKey = ({ owner, repo }: Repo) => `${owner}/${repo}`.toLowerCase();

const GITHUB_CHUNK = 50;

/** Repos missing from the result (no token, error, renamed or deleted repo) stay not evaluated. */
export async function fetchGithubData(
  repos: Repo[],
  token: string | undefined,
): Promise<Map<string, GithubData>> {
  const result = new Map<string, GithubData>();
  if (!token) return result;

  for (let start = 0; start < repos.length; start += GITHUB_CHUNK) {
    const chunk = repos.slice(start, start + GITHUB_CHUNK);
    // Owner and name go in as variables, never into the query text.
    const params = chunk
      .map((_, i) => `$o${i}: String!, $n${i}: String!`)
      .join(", ");
    const fields = chunk
      .map(
        (_, i) => `r${i}: repository(owner: $o${i}, name: $n${i}) {
          isArchived isSecurityPolicyEnabled
          contributingGuidelines { url }
          licenseInfo { spdxId }
          defaultBranchRef { target { ... on Commit { committedDate } } }
          root: object(expression: "HEAD:") { ... on Tree { entries { name } } }
          dotGithub: object(expression: "HEAD:.github") { ... on Tree { entries { name } } }
        }`,
      )
      .join("\n");
    const variables = Object.fromEntries(
      chunk.flatMap((r, i) => [
        [`o${i}`, r.owner],
        [`n${i}`, r.repo],
      ]),
    );

    try {
      const response = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `query(${params}) {\n${fields}\n}`,
          variables,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) {
        console.warn(
          `GitHub API: HTTP ${response.status}, ${chunk.length} repos not evaluated`,
        );
        continue;
      }
      const { data, errors } = await response.json();
      if (!data) {
        console.warn(
          `GitHub API: ${JSON.stringify(errors)}, ${chunk.length} repos not evaluated`,
        );
        continue;
      }
      chunk.forEach((repo, i) => {
        const r = data[`r${i}`];
        if (!r) return;
        result.set(repoKey(repo), {
          isArchived: !!r.isArchived,
          lastCommit: r.defaultBranchRef?.target?.committedDate,
          hasContributing: !!r.contributingGuidelines,
          // null when GitHub detects no license file; unknown licenses still come back as "other"
          hasLicense: !!r.licenseInfo,
          hasSecurityPolicy: !!r.isSecurityPolicyEnabled,
          hasDependencyBot: hasDependencyBot(r.root, r.dotGithub),
        });
      });
    } catch (error) {
      console.warn(`GitHub API: ${error}, ${chunk.length} repos not evaluated`);
    }
  }
  return result;
}

type TreeEntries = { entries?: { name: string }[] } | null | undefined;

// Config file names from the Dependabot and Renovate docs.
const ROOT_BOT_FILES = /^(renovate\.json5?|\.renovaterc(\.json5?)?)$/;
const DOT_GITHUB_BOT_FILES = /^(dependabot\.ya?ml|renovate\.json5?)$/;

function hasDependencyBot(root: TreeEntries, dotGithub: TreeEntries): boolean {
  return (
    !!root?.entries?.some((e) => ROOT_BOT_FILES.test(e.name)) ||
    !!dotGithub?.entries?.some((e) => DOT_GITHUB_BOT_FILES.test(e.name))
  );
}

export async function fetchScorecard(
  repo: Repo,
): Promise<ScorecardData | undefined> {
  try {
    const response = await fetch(
      `https://api.securityscorecards.dev/projects/github.com/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.repo)}`,
      { signal: AbortSignal.timeout(5_000) },
    );
    if (!response.ok) return undefined; // 404: repo not in the Scorecard dataset
    const data: { score?: number; checks?: { name: string; score: number }[] } =
      await response.json();
    if (typeof data.score !== "number") return undefined;
    const check = (name: string) =>
      data.checks?.find((c) => c.name === name)?.score;
    return {
      score: data.score,
      dependencyUpdateTool: check("Dependency-Update-Tool"),
      bestPractices: check("CII-Best-Practices"),
    };
  } catch {
    return undefined;
  }
}

async function fetchScorecards(
  repos: Repo[],
): Promise<Map<string, ScorecardData>> {
  const result = new Map<string, ScorecardData>();
  const queue = [...repos];
  const worker = async () => {
    for (let repo = queue.shift(); repo; repo = queue.shift()) {
      const data = await fetchScorecard(repo);
      if (data) result.set(repoKey(repo), data);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  return result;
}

// One evaluation per build, like getSoftwares(). Keyed by software URL.
let bestPractices: Promise<Map<string, Evaluation>> | undefined;

export function getBestPractices(): Promise<Map<string, Evaluation>> {
  return (bestPractices ??= computeBestPractices());
}

/** Levels of the deployed site; empty on first deploy or any error. */
export async function fetchPreviousLevels(
  site: string | undefined,
): Promise<Map<string, PreviousLevel>> {
  const result = new Map<string, PreviousLevel>();
  if (!site) return result;
  try {
    const response = await fetch(new URL("/best-practices.json", site), {
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return result;
    const data: Record<string, PreviousLevel> = await response.json();
    // Remote data: only keep well-formed entries.
    for (const [url, entry] of Object.entries(data)) {
      if (
        ALL_LEVELS.includes(entry?.level) &&
        typeof entry.checkedAt === "string" &&
        !Number.isNaN(Date.parse(entry.checkedAt))
      ) {
        result.set(url, { level: entry.level, checkedAt: entry.checkedAt });
      }
    }
  } catch (error) {
    console.warn(`Previous best-practice levels: ${error}`);
  }
  return result;
}

async function computeBestPractices(): Promise<Map<string, Evaluation>> {
  const softwares = await getSoftwares();
  const githubRepos = new Map<string, Repo>();
  for (const { url } of softwares) {
    const info = parseRepoUrl(url);
    if (info?.type === "github") githubRepos.set(repoKey(info), info);
  }
  const repos = [...githubRepos.values()];
  const [github, scorecards, previous] = await Promise.all([
    // process.env, not import.meta.env: Vite only exposes vars from client/.env files
    fetchGithubData(repos, process.env.GITHUB_TOKEN),
    fetchScorecards(repos),
    fetchPreviousLevels(import.meta.env.SITE),
  ]);

  return new Map(
    softwares.map((software) => {
      const info = parseRepoUrl(software.url);
      const key = info?.type === "github" ? repoKey(info) : undefined;
      return [
        software.url,
        evaluate(
          load(software.publiccodeYml) as PubliccodeYml,
          key ? github.get(key) : undefined,
          key ? scorecards.get(key) : undefined,
          undefined,
          !!key,
          previous.get(software.url),
        ),
      ];
    }),
  );
}

const BADGE_TEXT: Record<Level, string> = {
  listed: "Listed",
  documented: "Documented",
  maintained: "Maintained",
  secure: "Secure practices",
};
const BADGE_COLOR: Record<Level, string> = {
  listed: "#6b7280",
  documented: "#2563eb",
  maintained: "#4f46e5",
  secure: "#16a34a",
};

/** shields.io-style two-part badge; text width is estimated (about 7 px per char at 11 px). */
export function renderBadge(level: Level): string {
  const label = "Swiss OSS Catalog";
  const value = BADGE_TEXT[level];
  const lw = label.length * 7 + 10;
  const vw = value.length * 7 + 10;
  const w = lw + vw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${label}: ${value}"><title>${label}: ${value}</title><rect width="${lw}" height="20" fill="#555"/><rect x="${lw}" width="${vw}" height="20" fill="${BADGE_COLOR[level]}"/><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="${lw / 2}" y="14">${label}</text><text x="${lw + vw / 2}" y="14">${value}</text></g></svg>`;
}
