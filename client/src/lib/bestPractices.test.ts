import { afterEach, describe, expect, it, vi } from "vitest";
import {
  evaluate,
  fetchGithubData,
  completeAreas,
  fetchPreviousResults,
  fetchScorecard,
  renderBadge,
  type GithubData,
  type ScorecardData,
} from "./bestPractices";
import type { PubliccodeYml } from "./software";

const now = new Date("2026-12-01T00:00:00Z");

const documented = {
  name: "x",
  description: {
    de: { screenshots: ["a.png"] },
    fr: {},
  },
  maintenance: { type: "internal", contacts: [{ name: "A" }] },
} as unknown as PubliccodeYml;

const github: GithubData = {
  isArchived: false,
  lastCommit: "2026-11-01T00:00:00Z",
  hasContributing: true,
  hasLicense: true,
  hasSecurityPolicy: true,
  hasDependencyBot: false,
};
const scorecard: ScorecardData = {
  score: 7.5,
  dependencyUpdateTool: 10,
};

const status = (e: ReturnType<typeof evaluate>, id: string) =>
  e.criteria.find((c) => c.id === id)?.status;

const recent = "2026-11-28T00:00:00Z";
const stored = {
  contributing: "passed",
  licenseFile: "passed",
  notArchived: "passed",
  recentCommit: "missing",
  securityPolicy: "passed",
  dependencyUpdateTool: "missing",
  scorecardScore: "passed", // not a GitHub criterion: fresh Scorecard data wins
} as const;

describe("evaluate", () => {
  it("passes two languages with de and fr, but not all four", () => {
    const e = evaluate(documented, github, scorecard, now);
    expect(status(e, "multilingual")).toBe("passed");
    expect(status(e, "allLanguages")).toBe("missing");
  });

  it("counts regional language tags like de-CH", () => {
    const pc = { ...documented, description: { "de-CH": {}, en: {} } } as unknown as PubliccodeYml;
    expect(status(evaluate(pc, github, scorecard, now), "multilingual")).toBe("passed");
  });

  it("scores each area on its own", () => {
    const e = evaluate(documented, github, scorecard, now);
    expect(e.scores).toEqual({
      documentation: { passed: 5, evaluated: 6 },
      maintenance: { passed: 3, evaluated: 3 },
      security: { passed: 3, evaluated: 3 },
    });
    expect(completeAreas(e)).toEqual(["maintenance", "security"]);
  });

  it("marks a commit 8 months old as missing", () => {
    const e = evaluate(documented, { ...github, lastCommit: "2026-04-01T00:00:00Z" }, scorecard, now);
    expect(status(e, "recentCommit")).toBe("missing");
    expect(e.scores.maintenance).toEqual({ passed: 2, evaluated: 3 });
  });

  it("leaves unevaluated criteria out of the score", () => {
    const e = evaluate(documented, { ...github, hasDependencyBot: true }, undefined, now);
    expect(e.scores.security).toEqual({ passed: 2, evaluated: 2 });
  });

  it("scores maintenance 0 for an archived repo", () => {
    const e = evaluate(documented, { ...github, isArchived: true }, scorecard, now);
    expect(e.archived).toBe(true);
    expect(e.scores.maintenance).toEqual({ passed: 0, evaluated: 3 });
    expect(completeAreas(e)).not.toContain("maintenance");
  });

  it("scores GitLab repos on publiccode.yml criteria only", () => {
    const e = evaluate(documented, undefined, undefined, now);
    expect(status(e, "contributing")).toBe("notEvaluated");
    expect(e.scores).toEqual({
      documentation: { passed: 3, evaluated: 4 },
      maintenance: { passed: 1, evaluated: 1 },
    });
    expect(e.checkedAt).toBe(now.toISOString());
  });

  it("treats inconclusive Scorecard checks (-1) as not evaluated", () => {
    const e = evaluate(documented, undefined, { ...scorecard, dependencyUpdateTool: -1 }, now);
    expect(status(e, "dependencyUpdateTool")).toBe("notEvaluated");
  });

  it("marks dependency updates missing when GitHub finds no bot and Scorecard has no data", () => {
    expect(status(evaluate(documented, github, undefined, now), "dependencyUpdateTool")).toBe("missing");
  });

  it("does not check areas of a GitHub repo whose GitHub data is missing", () => {
    const e = evaluate(documented, undefined, scorecard, now, true);
    expect(e.scores).toEqual({});
    expect(e.checkedAt).toBeUndefined();
  });

  it("reuses fresh GitHub results when GitHub data is missing", () => {
    const e = evaluate(documented, undefined, { ...scorecard, score: 3 }, now, true, { checkedAt: recent, criteria: stored });
    expect(e).toMatchObject({ carried: true, checkedAt: recent });
    expect(status(e, "recentCommit")).toBe("missing");
    expect(status(e, "scorecardScore")).toBe("missing");
    expect(e.scores.maintenance).toEqual({ passed: 2, evaluated: 3 });
  });

  it("drops GitHub results older than 7 days", () => {
    const e = evaluate(documented, undefined, scorecard, now, true, { checkedAt: "2026-11-20T00:00:00Z", criteria: stored });
    expect(e.scores).toEqual({});
    expect(e.carried).toBeUndefined();
  });

  it("stamps a fully checked evaluation with the build time", () => {
    expect(evaluate(documented, github, scorecard, now, true).checkedAt).toBe(now.toISOString());
  });
});

describe("fetchGithubData", () => {
  afterEach(() => vi.unstubAllGlobals());
  const repos = [
    { owner: "swiss", repo: "a" },
    { owner: "swiss", repo: "gone" },
  ];

  it("returns nothing without a token", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await fetchGithubData(repos, undefined)).size).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps repos and skips missing aliases", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      data: {
        r0: {
          isArchived: false,
          isSecurityPolicyEnabled: true,
          contributingGuidelines: null,
          defaultBranchRef: { target: { committedDate: "2026-11-01T00:00:00Z" } },
          root: { entries: [{ name: "README.md" }] },
          dotGithub: { entries: [{ name: "workflows" }, { name: "dependabot.yml" }] },
        },
        r1: null,
      },
    })));
    const result = await fetchGithubData(repos, "token");
    expect(result.get("swiss/a")).toEqual({
      isArchived: false,
      lastCommit: "2026-11-01T00:00:00Z",
      hasContributing: false,
      hasLicense: false,
      hasSecurityPolicy: true,
      hasDependencyBot: true,
    });
    expect(result.has("swiss/gone")).toBe(false);
  });

  it("retries a failed request once", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 502 }))
      .mockResolvedValueOnce(Response.json({ data: { r0: {}, r1: null } }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await fetchGithubData(repos, "token")).has("swiss/a")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it("returns nothing and warns on HTTP errors", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 502 })));
    expect((await fetchGithubData(repos, "token")).size).toBe(0);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("HTTP 502"));
    warn.mockRestore();
  });
});

describe("fetchPreviousResults", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps only well-formed entries and known criteria", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      "https://github.com/swiss/a": { checkedAt: recent, criteria: { notArchived: "passed", recentCommit: "<script>", evil: "passed" } },
      "https://github.com/swiss/b": { checkedAt: recent, criteria: null },
      "https://github.com/swiss/c": { checkedAt: "soon", criteria: {} },
      "https://github.com/swiss/d": null,
    })));
    const result = await fetchPreviousResults("https://example.org");
    expect([...result.keys()]).toEqual(["https://github.com/swiss/a"]);
    expect(result.get("https://github.com/swiss/a")?.criteria).toEqual({ notArchived: "passed" });
  });

  it("returns nothing on 404", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 404 })));
    expect((await fetchPreviousResults("https://example.org")).size).toBe(0);
  });
});

describe("fetchScorecard", () => {
  afterEach(() => vi.unstubAllGlobals());
  const repo = { owner: "swiss", repo: "a" };

  it("keeps only score, dependency tool and best practices", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      score: 6.1,
      checks: [
        { name: "Dependency-Update-Tool", score: 10 },
        { name: "Vulnerabilities", score: 3 },
      ],
    })));
    const data = await fetchScorecard(repo);
    expect(data).toEqual({ score: 6.1, dependencyUpdateTool: 10 });
    expect(JSON.stringify(data)).not.toMatch(/ulnerab/);
  });

  it("returns undefined on 404", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 404 })));
    expect(await fetchScorecard(repo)).toBeUndefined();
  });

  it("returns undefined on timeout", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timeout", "TimeoutError")));
    expect(await fetchScorecard(repo)).toBeUndefined();
  });
});

describe("renderBadge", () => {
  it("renders the area and score", () => {
    const svg = renderBadge("security", { passed: 3, evaluated: 4 });
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain(">Security 3/4</text>");
    expect(svg).toContain("#2563eb");
  });

  it("renders not checked in gray", () => {
    const svg = renderBadge("maintenance");
    expect(svg).toContain(">Maintenance not checked</text>");
    expect(svg).toContain("#6b7280");
  });
});
