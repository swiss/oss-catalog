# Tasks

## 1. Score rules (pure logic)

- [x] 1.1 Rework `client/src/lib/bestPractices.ts` from levels to areas: `Area = "documentation" | "maintenance" | "security"`, criteria regrouped per spec "Criteria per area" (`allLanguages` to documentation, `securityPolicy` and `bestPracticesBadge` to security, no bonus), `evaluate` returning `scores` per area (`{passed, evaluated}` or undefined when not checked) and `archived`, with Maintenance forced to 0 when archived. Remove `Level`, `LEVELS`, `nextLevel` and the ladder. Verify with `client/src/lib/bestPractices.test.ts` covering every scenario in the spec (multilingual, stale repo, areas independent, unevaluated left out, archived, GitLab), with `pnpm scope:client test` green.
- [x] 1.2 Rework the GitHub fallback per design 6a: `PreviousLevel` becomes stored criteria statuses with `checkedAt`; reuse the stored status of GitHub-sourced criteria when fresh (<= 7 days), otherwise mark every area containing a GitHub criterion as not checked. Verify with unit tests for reuse, expiry, fresh Scorecard data winning over stored data, and malformed JSON entries.

## 2. External data at build time

- [x] 2.1 Add a GitHub GraphQL fetch (aliases, chunks of 50; `isArchived`, `defaultBranchRef.target.committedDate`, `contributingGuidelines`, `isSecurityPolicyEnabled`) using `GITHUB_TOKEN`, reusing `parseRepoUrl` to pick out GitHub repos. Any error, missing token or missing alias yields no data for that repo. Verify with a unit test that mocks `fetch` for success, an HTTP error and a missing alias.
- [x] 2.2 Add a Scorecard fetch (`api.securityscorecards.dev`, concurrency limit, about 5 s timeout) that extracts only the overall score, `Dependency-Update-Tool` and `CII-Best-Practices`. 404 or error yields no data. Verify with a unit test that mocks `fetch` for 200, 404 and timeout, and asserts the `Vulnerabilities` check is not in the result.
- [ ] 2.3 Add a memoized `getBestPractices()` (same pattern as `getSoftwares()`) returning a map from software URL to evaluation result. Verify `pnpm scope:client build` succeeds without `GITHUB_TOKEN` and with no network to the Scorecard API.

## 3. UI

- [x] 3.1 Replace the level i18n keys in `locales.{de,fr,it,en}.json` with area names, score text ("{passed} of {evaluated}"), "{count} not checked", "not checked", the archived note and per-area snippet heading; drop `level.*`, `bonusHint`, `nextLevel`, `levelHeading`. Verify the i18n tests and `pnpm scope:client typecheck` pass.
- [x] 3.2 Replace `level` in `CatalogSoftware` (`client/src/pages/[locale]/index.astro`) with `completeAreas` and render one design-system Badge per complete area in `SoftwareCard.tsx`. Verify in `pnpm scope:client dev` that cards show localized area names only for complete areas.
- [x] 3.3 Rework `BestPractices.astro` and `client/src/pages/[locale]/softwares/[id]/best-practices.astro`: per area an `h3` with the score and not-checked count, its criteria with status icons and guidance links; Notification for archived and carried-over results; remove the next-level hint. Keep the link from the detail page. Verify a page in dev shows all three statuses, an archived repo and a not-checked area.

## 4. README badges

- [x] 4.1 Replace `client/src/pages/badges/[id].svg.ts` with `client/src/pages/badges/[id]/[area].svg.ts` rendering "<Area> N/M" or "<Area> not checked", coloured green/blue/gray per design 6. Verify with a unit test on the SVG render function, and that `pnpm scope:client build` emits `dist/badges/<id>/{documentation,maintenance,security}.svg`.
- [x] 4.2 Show one Markdown embed snippet per area (badge URL plus best-practices page URL, built from `SITE_URL`). Verify the snippets render in a README preview (paste into a GitHub markdown preview).

## 5. Build and docs

- [ ] 5.1 Pass `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}` to the build step in `.github/workflows/build.yaml`. Verify the workflow YAML is valid and the next PR build shows evaluated GitHub criteria.
- [x] 5.2 Update `README.md` ("Best-practice levels" section) to describe the three areas, "N of M" scores, the archived rule, the fallback and the per-area badge URLs. Verify a local build with the token shows real data.
- [ ] 5.3 Integration check: run a full build against the production API and confirm that a GitLab entry, a Scorecard-covered GitHub entry, a GitHub entry not covered by Scorecard and an archived entry each show the expected scores, and that no vulnerability details appear anywhere.

## 6. Robustness

- [x] 6.1 Detect Dependabot/Renovate config files via the GitHub GraphQL tree of the repo root and `.github/`, so dependency updates pass without Scorecard data. Verify with unit tests on the fetch mapping and on `evaluate`.
- [x] 6.2 Log a warning when a GitHub request fails (HTTP error, GraphQL errors without data, network error or timeout). Verify with a unit test on the HTTP error case.
- [x] 6.3 Change `client/src/pages/best-practices.json.ts` to publish `{ checkedAt, criteria: { <id>: status } }` per software URL, and the reader in `bestPractices.ts` to parse it. Verify that `pnpm scope:client build` emits it, and that a second build with an invalid `GITHUB_TOKEN` reuses the deployed results and shows the note.
