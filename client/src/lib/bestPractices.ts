import { load } from "js-yaml";
import { parseRepoUrl } from "@/lib/repoUrl";
import { getSoftwares, type PubliccodeYml } from "@/lib/software";
import type { useTranslations } from "@/i18n/utils";

export type Area = "documentation" | "maintenance" | "security";
export type CriterionStatus = "passed" | "missing" | "notEvaluated";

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
};

export type CriterionResult = {
  id: string;
  area: Area;
  status: CriterionStatus;
  guideUrl: string;
};

/** Passed of evaluated criteria; evaluated is always at least 1. */
export type Score = { passed: number; evaluated: number };

export type Evaluation = {
  criteria: CriterionResult[];
  /** Unset for an area that is not checked. */
  scores: Partial<Record<Area, Score>>;
  archived: boolean;
  /** When the GitHub criteria were last checked; unset when they never were. */
  checkedAt?: string;
  /** GitHub criteria come from a previous build because GitHub data was missing. */
  carried?: boolean;
};

/** Published at /best-practices.json, read back by the next build. */
export type PreviousResult = {
  checkedAt: string;
  criteria: Record<string, CriterionStatus>;
};

export const AREAS: Area[] = ["documentation", "maintenance", "security"];
const STATUSES: CriterionStatus[] = ["passed", "missing", "notEvaluated"];

const PUBLICCODE_DOCS = "https://publiccodeyml.github.io/v0/schema.core.html";
const SCORECARD_CHECKS =
  "https://github.com/ossf/scorecard/blob/main/docs/checks.md";
const SIX_MONTHS_MS = 183 * 24 * 60 * 60 * 1000;
const KEEP_PREVIOUS_MS = 7 * 24 * 60 * 60 * 1000;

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
  area: Area;
  /** Reads GitHub data, so it falls back to the previous build when that is missing. */
  github?: true;
  guideUrl: string;
  check: (input: Input) => boolean | undefined;
}[] = [
  {
    id: "multilingual",
    area: "documentation",
    guideUrl: `${PUBLICCODE_DOCS}#section-description`,
    check: ({ publiccode }) =>
      ["de", "fr", "it", "en"].filter((l) =>
        descriptionLanguages(publiccode).has(l),
      ).length >= 2,
  },
  {
    id: "screenshots",
    area: "documentation",
    guideUrl: `${PUBLICCODE_DOCS}#key-description-lang-screenshots`,
    check: ({ publiccode }) =>
      Object.values(publiccode.description ?? {}).some(
        (d) => (d.screenshots?.length ?? 0) > 0,
      ),
  },
  {
    id: "contact",
    area: "documentation",
    guideUrl: `${PUBLICCODE_DOCS}#key-maintenance-contacts`,
    check: ({ publiccode }) =>
      (publiccode.maintenance?.contacts?.length ?? 0) > 0 ||
      (publiccode.maintenance?.contractors?.length ?? 0) > 0,
  },
  {
    id: "contributing",
    area: "documentation",
    github: true,
    guideUrl:
      "https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/setting-guidelines-for-repository-contributors",
    check: ({ github }) => github?.hasContributing,
  },
  {
    id: "licenseFile",
    area: "documentation",
    github: true,
    guideUrl:
      "https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/adding-a-license-to-a-repository",
    // publiccode.yml always declares a license; this checks the repo actually ships one.
    check: ({ github }) => github?.hasLicense,
  },
  {
    id: "maintenanceType",
    area: "maintenance",
    guideUrl: `${PUBLICCODE_DOCS}#key-maintenance-type`,
    check: ({ publiccode }) =>
      !!publiccode.maintenance?.type && publiccode.maintenance.type !== "none",
  },
  {
    id: "notArchived",
    area: "maintenance",
    github: true,
    guideUrl:
      "https://docs.github.com/en/repositories/archiving-a-github-repository/archiving-repositories#unarchiving-a-repository",
    check: ({ github }) => github && !github.isArchived,
  },
  {
    id: "recentCommit",
    area: "maintenance",
    github: true,
    guideUrl: `${SCORECARD_CHECKS}#maintained`,
    check: ({ github, now }) =>
      github &&
      !!github.lastCommit &&
      now.getTime() - new Date(github.lastCommit).getTime() <= SIX_MONTHS_MS,
  },
  {
    id: "securityPolicy",
    area: "security",
    github: true,
    guideUrl:
      "https://docs.github.com/en/code-security/getting-started/adding-a-security-policy-to-your-repository",
    check: ({ github }) => github?.hasSecurityPolicy,
  },
  {
    id: "scorecardScore",
    area: "security",
    // The Scorecard action also publishes results, so unscored repos get one.
    guideUrl: "https://github.com/ossf/scorecard-action",
    check: ({ scorecard }) => checkScore(scorecard?.score, (s) => s >= 7),
  },
  {
    id: "dependencyUpdateTool",
    area: "security",
    github: true,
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
    id: "allLanguages",
    area: "documentation",
    guideUrl: `${PUBLICCODE_DOCS}#section-description`,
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
  previous?: PreviousResult,
): Evaluation {
  const input = { publiccode, github, scorecard, now };
  // GitHub repo without GitHub data (API error, no token, renamed repo): reuse the
  // GitHub results of the last check for up to 7 days, else its areas are not checked.
  const missingGithub = onGithub && !github;
  const fresh =
    missingGithub &&
    previous &&
    now.getTime() - Date.parse(previous.checkedAt) <= KEEP_PREVIOUS_MS
      ? previous
      : undefined;
  const criteria = CRITERIA.map(({ id, area, github: fromGithub, guideUrl, check }) => ({
    id,
    area,
    guideUrl,
    status:
      (fromGithub && fresh?.criteria[id]) || passedIf(check(input)),
  }));

  const archived = criteria.some(
    (c) => c.id === "notArchived" && c.status === "missing",
  );
  const scores: Partial<Record<Area, Score>> = {};
  for (const area of AREAS) {
    const own = criteria.filter((c) => c.area === area);
    if (missingGithub && !fresh && CRITERIA.some((c) => c.area === area && c.github)) continue;
    const evaluated = own.filter((c) => c.status !== "notEvaluated").length;
    if (evaluated === 0) continue;
    const passed =
      area === "maintenance" && archived
        ? 0
        : own.filter((c) => c.status === "passed").length;
    scores[area] = { passed, evaluated };
  }

  if (missingGithub) {
    return fresh
      ? { criteria, scores, archived, checkedAt: fresh.checkedAt, carried: true }
      : { criteria, scores, archived };
  }
  return { criteria, scores, archived, checkedAt: now.toISOString() };
}

/** Localized "3 of 4", or "not checked" for an unchecked area. */
export const scoreText = (
  t: ReturnType<typeof useTranslations>,
  score?: Score,
) =>
  score
    ? t("bestPractices.score", { ...score })
    : t("bestPractices.areaNotChecked");

/** Areas where every evaluated criterion passed. */
export const completeAreas = ({ scores }: Evaluation): Area[] =>
  AREAS.filter((a) => scores[a] && scores[a].passed === scores[a].evaluated);

type Repo = { owner: string; repo: string };
const repoKey = ({ owner, repo }: Repo) => `${owner}/${repo}`.toLowerCase();

// GitHub answers 502 after about 10 s, which 50 repos per query often exceeds.
const GITHUB_CHUNK = 20;
const GITHUB_ATTEMPTS = 2;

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

    for (let attempt = 1; attempt <= GITHUB_ATTEMPTS; attempt++) {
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
            `GitHub API: HTTP ${response.status}, ${chunk.length} repos not evaluated (attempt ${attempt} of ${GITHUB_ATTEMPTS})`,
          );
          continue;
        }
        const { data, errors } = await response.json();
        if (!data) {
          console.warn(
            `GitHub API: ${JSON.stringify(errors)}, ${chunk.length} repos not evaluated (attempt ${attempt} of ${GITHUB_ATTEMPTS})`,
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
        break;
      } catch (error) {
        console.warn(`GitHub API: ${error}, ${chunk.length} repos not evaluated (attempt ${attempt} of ${GITHUB_ATTEMPTS})`);
      }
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

/** Results of the deployed site; empty on first deploy or any error. */
export async function fetchPreviousResults(
  site: string | undefined,
): Promise<Map<string, PreviousResult>> {
  const result = new Map<string, PreviousResult>();
  if (!site) return result;
  try {
    const response = await fetch(new URL("/best-practices.json", site), {
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return result;
    const data: Record<string, PreviousResult> = await response.json();
    // Remote data: only keep well-formed entries and known criteria.
    for (const [url, entry] of Object.entries(data)) {
      if (
        typeof entry?.checkedAt !== "string" ||
        Number.isNaN(Date.parse(entry.checkedAt)) ||
        typeof entry.criteria !== "object" ||
        entry.criteria === null
      )
        continue;
      const criteria: Record<string, CriterionStatus> = {};
      for (const { id } of CRITERIA) {
        const status = entry.criteria[id];
        if (STATUSES.includes(status)) criteria[id] = status;
      }
      result.set(url, { checkedAt: entry.checkedAt, criteria });
    }
  } catch (error) {
    console.warn(`Previous best-practice results: ${error}`);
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
    fetchPreviousResults(import.meta.env.SITE),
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

const AREA_NAME: Record<Area, string> = {
  documentation: "Documentation",
  maintenance: "Maintenance",
  security: "Security",
};

/** shields.io-style two-part badge; text width is estimated (about 7 px per char at 11 px). */
export function renderBadge(area: Area, score?: Score): string {
  const label = "Swiss OSS Catalog";
  const value = `${AREA_NAME[area]} ${score ? `${score.passed}/${score.evaluated}` : "not checked"}`;
  const color = !score?.passed
    ? "#6b7280"
    : score.passed === score.evaluated
      ? "#16a34a"
      : "#2563eb";
  const lw = label.length * 7 + 10;
  const vw = value.length * 7 + 10;
  const w = lw + vw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${label}: ${value}"><title>${label}: ${value}</title><rect width="${lw}" height="20" fill="#555"/><rect x="${lw}" width="${vw}" height="20" fill="${color}"/><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="${lw / 2}" y="14">${label}</text><text x="${lw + vw / 2}" y="14">${value}</text></g></svg>`;
}
