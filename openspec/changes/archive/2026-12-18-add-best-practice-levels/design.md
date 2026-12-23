# Design

## Context

The client is a static Astro site on GitHub Pages, rebuilt every 6 h by `.github/workflows/build.yaml`. All software data comes from `getSoftwares()` (`client/src/lib/software.ts`), memoized once per build. Detail pages live at `[locale]/softwares/[id].astro` with `id = software.id`. The catalog island receives `CatalogSoftware` props, which are serialized into the page. The catalog holds about 100 entries, almost all on GitHub.

## Goals / Non-Goals

**Goals:**
- No new service, storage or scheduled job. Everything is computed during the existing build.
- The build never fails because an external rating source is unavailable.

**Non-Goals:**
- History across builds (needed later for time-to-fix and trends).
- Evaluating repository criteria for GitLab or other hosts.

## Decisions

**1. Compute at build time inside the client, not in a separate scan job.**
About 100 repos means one batched GraphQL call and about 100 small Scorecard GETs every 6 h. A separate job writing JSON would add storage and a second schedule without any benefit yet.
*Alternative:* a scan workflow that publishes `scan-results.json`. Revisit with the SBOM follow-up, which needs persisted history anyway.

**2. GitHub GraphQL with aliases, batched in chunks of 50 repos.**
Per repo: `isArchived`, `defaultBranchRef.target.committedDate`, `contributingGuidelines { url }` (non-null when present), `isSecurityPolicyEnabled`, and the file names in the repo root and in `.github/` (to find `dependabot.yml` or a Renovate config). Most small repos are not in the Scorecard dataset, so dependency updates are detected here too; the criterion passes if either source finds a tool. GitHub resolves the usual file locations (`/`, `.github/`, `docs/`) itself, so we don't probe file paths. Uses `GITHUB_TOKEN` from the build env. Without a token, or on any error, the affected criteria are not evaluated. A missing repo alias (renamed or deleted repo) also counts as not evaluated.
*Alternative:* REST with about 4 calls per repo. Rejected: more calls and rate limits.

**3. Scorecard via `GET https://api.securityscorecards.dev/projects/github.com/{owner}/{repo}`.**
Use only the overall `score` and the `Dependency-Update-Tool` check (passed when score is 10). A 404 (repo not in the Scorecard dataset), a timeout or an error means not evaluated. Requests run with a small concurrency limit and a per-request timeout. The `Vulnerabilities` check is read neither into the result nor into the UI (spec: no vulnerability details).

**4. One pure function for scores.**
`evaluate(software, githubData?, scorecard?, now, onGithub, previous?) -> { criteria: {id, area, status}[], scores: Record<Area, {passed, evaluated} | undefined>, archived, checkedAt?, carried? }` lives in `client/src/lib/bestPractices.ts`, with a memoized `getBestPractices()` that mirrors `getSoftwares()` and returns a map keyed by software URL. `scores[area]` is undefined when the area is not checked. The score rules (spec "Score per area", "Archived repository", "Not evaluated criteria") live only here and are unit-tested with vitest. Fetch code and rule logic are separate, so the tests need no network. The cumulative ladder, `nextLevel` and the bonus category are removed.

**5. Only complete areas go into `CatalogSoftware`.**
`completeAreas: Area[]` (all evaluated criteria passed, at least one evaluated). The full criteria list is used only on the best-practices page, so island props stay small.

**6. One badge per area as a static endpoint `client/src/pages/badges/[id]/[area].svg.ts`.**
`getStaticPaths` over softwares x areas, returning a hand-written two-part SVG: label "Swiss OSS Catalog", value "<Area> N/M" or "<Area> not checked". Colour by score: green when complete, blue when partial, gray when 0 or not checked. No dependency. Badge text is English so it reads the same in any README. The UI shows localized area names. Snippet per area: `[![Swiss OSS Catalog: <area>](<SITE_URL>/badges/<id>/<area>.svg)](<page URL>)`, where the page URL is the best-practices page the maintainer copied it from, so the README links to their language. The old `/badges/<id>.svg` is removed; it was never released.

**6a. Fallback stores criteria results, not scores.**
`/best-practices.json` holds per software URL `{ checkedAt, criteria: { <id>: status } }`. When a GitHub repo has no GitHub data, `evaluate` replaces the status of each GitHub-sourced criterion with the stored one if `checkedAt` is at most 7 days old, and sets `carried`. Scores are then computed as usual, so criteria that did run (publiccode.yml, Scorecard) always use fresh data. Without fresh stored results, every area containing a GitHub criterion (all three today) is not checked. Storing statuses instead of scores avoids a separate capping rule.

**7. Guidance links per criterion are stored next to the criterion definition.**
Targets are stable external docs: publiccode.yml docs, GitHub docs for SECURITY.md and CONTRIBUTING, Scorecard check docs, and the Scorecard GitHub Action. Link texts are localized via `client/src/i18n`.

**UI components (Swiss design system):**
- Complete areas on cards: **Badge** (`badge badge--sm`, one colour modifier per area, e.g. `badge--blue` Documentation, `badge--indigo` Maintenance, `badge--green` Security). Same pattern as `OrganisationTypeFilter.tsx`.
- Best-practices page: one `h3` per area with the score ("3 of 4", plus "1 not checked" when relevant), followed by a plain list of its criteria, without an Accordion. The Accordion needs the design system's JS toggle script, which isn't bundled.
- Status per criterion: design-system **icon** `CheckmarkBold` (passed, green), path data copied from `app/assets/icons/`. Missing is a filled amber dot and not evaluated a hollow gray circle. The status is also written as text (visible for not evaluated, screen-reader only otherwise).
- Archived and carried-over notes: **Notification** (`notification notification--info` with icon, no close button) above the checklist.
- Badge snippets: plain `<pre><code>` per area. The design system has no code-snippet component.

## Risks / Trade-offs

- [Many small gov repos are not in the Scorecard dataset, so two Security criteria stay not checked] -> Their guidance link points to the Scorecard GitHub Action, which publishes results to the API. That makes the gap a nudge in itself.
- [Score flaps or inflates when an API is down during one build] -> Counting only evaluated criteria would turn a GitHub outage into "Maintenance 1/1". Decision 6a reuses stored GitHub results for up to 7 days and otherwise shows "not checked", so a failure never raises a score and a broken token cannot freeze results for more than 7 days. Failures are logged as warnings.
- [Few checked criteria give coarse scores, e.g. Security "1 of 1"] -> The "N not checked" hint is shown next to every score on the page; badges show only N/M to stay short.
- [Build time grows] -> Bounded by the concurrency limit and per-request timeouts (about 5 s each). Expected to add a few seconds.
- [Gaming the criteria] -> Criteria were chosen so that gaming them still improves the project (adding SECURITY.md, enabling Renovate).
- [Local builds without a token reuse the deployed results or show "not checked"] -> Documented in README; set `GITHUB_TOKEN` locally to see real data.

## Migration Plan

Add `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}` to the build step env. Nothing else to migrate. To roll back, revert the commit.

## Open Questions

- Exact colour per area, to settle when copying markup from the design-system source.
