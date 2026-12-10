# Design

## Context

The client is a static Astro site on GitHub Pages, rebuilt every 6 h by `.github/workflows/build.yaml`. All software data comes from `getSoftwares()` (`client/src/lib/software.ts`), memoized once per build. Detail pages live at `[locale]/softwares/[id].astro` with `id = hashUrl(software.url)`. The catalog island receives `CatalogSoftware` props, which are serialized into the page. The catalog holds about 100 entries, almost all on GitHub.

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
Use the overall `score`, the `Dependency-Update-Tool` check (passed when score is 10) and `CII-Best-Practices` (bonus, passed when score > 0). A 404 (repo not in the Scorecard dataset), a timeout or an error means not evaluated. Requests run with a small concurrency limit and a per-request timeout. The `Vulnerabilities` check is read neither into the result nor into the UI (spec: no vulnerability details).

**4. One pure function for levels.**
`evaluate(software, githubData?, scorecard?) -> { criteria: {id, level, status}[], level }` lives in a new `client/src/lib/bestPractices.ts`, with a memoized `getBestPractices()` that mirrors `getSoftwares()` and returns a map keyed by software URL. The level rule (spec "Level computation") lives only here and is unit-tested with vitest. Fetch code and rule logic are separate, so the tests need no network.

**5. Only `level` goes into `CatalogSoftware`.**
The full criteria list is used only on the detail page, so island props stay small.

**6. Badge as a static endpoint `client/src/pages/badges/[id].svg.ts`.**
`getStaticPaths` over the softwares, returning a hand-written two-part SVG (label "Swiss OSS Catalog", value = level name, one colour per level). No dependency. Badge text is English so it reads the same in any README. The UI shows localized level names. Snippet: `[![Swiss OSS Catalog](<SITE_URL>/badges/<id>.svg)](<SITE_URL>/de/softwares/<id>)`.

**7. Guidance links per criterion are stored next to the criterion definition.**
Targets are stable external docs: publiccode.yml docs, GitHub docs for SECURITY.md and CONTRIBUTING, Scorecard check docs, and the Scorecard GitHub Action. Link texts are localized via `client/src/i18n`.

**UI components (Swiss design system):**
- Level on card and detail page: **Badge** (`badge badge--sm` with a colour modifier per level, e.g. `badge--gray` Listed, `badge--blue` Documented, `badge--indigo` Maintained, `badge--green` Secure practices). The same pattern is already used in `OrganisationTypeFilter.tsx`. Cards omit the badge for Listed: every entry has that level, so on a card it adds no information.
- Criteria checklist grouped by level: one `h3` plus a plain list per level, without an Accordion. The Accordion needs the design system's JS toggle script, which isn't bundled. A flat list is short enough here.
- Status per criterion: design-system **icons** `Checkmark` (passed) and `Cancel` (missing), with path data copied from `app/assets/icons/`. Not evaluated gets an empty icon slot, and the status is also written as text.
- "Next level" hint: **Notification** (`notification notification--info`, no close button) above the checklist.
- Badge snippet: plain `<pre><code>` inside the detail section. The design system has no code-snippet component; check its source before implementing.

## Risks / Trade-offs

- [Many small gov repos are not in the Scorecard dataset, so they can't reach Secure practices] -> Their guidance link points to the Scorecard GitHub Action, which publishes results to the API. That makes the gap a nudge in itself.
- [Level flaps when an API is down during one build] -> Each build publishes `/best-practices.json` (level and `checkedAt` per software URL). When GitHub data is missing, the next build reuses that level if it is at most 7 days old, capped by the criteria that did run, and the checklist page shows a note with the check date. Older or no entry: Listed. So a failure never raises a level (e.g. an archived repo shown as Maintained), and a broken token cannot freeze levels for more than 7 days. Failures are logged as warnings.
- [Build time grows] -> Bounded by the concurrency limit and per-request timeouts (about 5 s each). Expected to add a few seconds.
- [Gaming the criteria] -> Criteria were chosen so that gaming them still improves the project (adding SECURITY.md, enabling Renovate).
- [Local builds without a token show most criteria as not evaluated and reuse the deployed levels] -> Documented in README; set `GITHUB_TOKEN` locally to see real data.

## Migration Plan

Add `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}` to the build step env. Nothing else to migrate. To roll back, revert the commit.

## Open Questions

- Exact colour per level and icon names, to settle when copying markup from the design-system source.
