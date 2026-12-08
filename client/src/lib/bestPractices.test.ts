import { afterEach, describe, expect, it, vi } from "vitest";
import {
  evaluate,
  fetchGithubData,
  fetchScorecard,
  nextLevel,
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
  hasSecurityPolicy: true,
  hasDependencyBot: false,
};
const scorecard: ScorecardData = {
  score: 7.5,
  dependencyUpdateTool: 10,
  bestPractices: 0,
};

const status = (e: ReturnType<typeof evaluate>, id: string) =>
  e.criteria.find((c) => c.id === id)?.status;

describe("evaluate", () => {
  it("passes multilingual with de and fr", () => {
    expect(status(evaluate(documented, github, scorecard, now), "multilingual")).toBe("passed");
  });

  it("counts regional language tags like de-CH", () => {
    const pc = { ...documented, description: { "de-CH": {}, en: {} } } as unknown as PubliccodeYml;
    expect(status(evaluate(pc, github, scorecard, now), "multilingual")).toBe("passed");
  });

  it("reaches secure when everything passes", () => {
    expect(evaluate(documented, github, scorecard, now).level).toBe("secure");
  });

  it("marks a commit 8 months old as missing", () => {
    const e = evaluate(documented, { ...github, lastCommit: "2026-04-01T00:00:00Z" }, scorecard, now);
    expect(status(e, "recentCommit")).toBe("missing");
    expect(e.level).toBe("documented");
  });

  it("bonus does not raise the level", () => {
    const pc = { ...documented, maintenance: { type: "internal" } } as unknown as PubliccodeYml;
    const e = evaluate(pc, github, { ...scorecard, bestPractices: 5 }, now);
    expect(status(e, "bestPracticesBadge")).toBe("passed");
    expect(e.level).toBe("listed");
  });

  it("decides GitLab repos on publiccode.yml criteria only", () => {
    const e = evaluate(documented, undefined, undefined, now);
    expect(status(e, "contributing")).toBe("notEvaluated");
    expect(status(e, "scorecardScore")).toBe("notEvaluated");
    expect(e.level).toBe("maintained"); // secure has no passed criterion
  });

  it("treats inconclusive Scorecard checks (-1) as not evaluated", () => {
    const e = evaluate(documented, undefined, { ...scorecard, dependencyUpdateTool: -1 }, now);
    expect(status(e, "dependencyUpdateTool")).toBe("notEvaluated");
    expect(e.level).toBe("secure");
  });

  it("passes dependency updates from a bot config without Scorecard", () => {
    const e = evaluate(documented, { ...github, hasDependencyBot: true }, undefined, now);
    expect(status(e, "dependencyUpdateTool")).toBe("passed");
    expect(e.level).toBe("secure");
  });

  it("marks dependency updates missing when GitHub finds no bot and Scorecard has no data", () => {
    const e = evaluate(documented, github, undefined, now);
    expect(status(e, "dependencyUpdateTool")).toBe("missing");
    expect(e.level).toBe("maintained");
  });

  it("stops at a gap in a lower level", () => {
    const pc = { ...documented, description: { de: { screenshots: ["a.png"] } } } as unknown as PubliccodeYml;
    expect(evaluate(pc, github, scorecard, now).level).toBe("listed");
  });

  it("maintenance type none blocks maintained", () => {
    const pc = { ...documented, maintenance: { type: "none", contacts: [{ name: "A" }] } } as unknown as PubliccodeYml;
    const e = evaluate(pc, github, scorecard, now);
    expect(e.level).toBe("documented");
    expect(nextLevel(e)).toEqual({ level: "maintained", missing: 1 });
  });

  it("has no next level at the top", () => {
    expect(nextLevel(evaluate(documented, github, scorecard, now))).toBeUndefined();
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
      hasSecurityPolicy: true,
      hasDependencyBot: true,
    });
    expect(result.has("swiss/gone")).toBe(false);
  });

  it("returns nothing and warns on HTTP errors", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 502 })));
    expect((await fetchGithubData(repos, "token")).size).toBe(0);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("HTTP 502"));
    warn.mockRestore();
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
        { name: "CII-Best-Practices", score: 0 },
        { name: "Vulnerabilities", score: 3 },
      ],
    })));
    const data = await fetchScorecard(repo);
    expect(data).toEqual({ score: 6.1, dependencyUpdateTool: 10, bestPractices: 0 });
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
  it("renders an SVG with the level name", () => {
    const svg = renderBadge("maintained");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain(">Maintained</text>");
  });
});
