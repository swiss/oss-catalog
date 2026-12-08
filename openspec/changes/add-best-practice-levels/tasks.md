# Tasks

## 1. Level rules (pure logic)

- [ ] 1.1 Create `client/src/lib/bestPractices.ts` with the criteria list (id, level, guidance URL), a pure `evaluate(software, githubData?, scorecard?)` returning criteria statuses (passed / missing / not evaluated) and the level, following the spec "Criteria per level", "Bonus criteria" and "Level computation". publiccode.yml criteria read `description[lang]` (incl. `screenshots`) and `maintenance`. Verify with `client/src/lib/bestPractices.test.ts` covering every scenario in the spec (multilingual pass, stale repo, bonus not raising level, GitLab only-publiccode, all-unevaluated level stops, gap in a lower level), with `pnpm scope:client test` green.

## 2. External data at build time

- [ ] 2.1 Add a GitHub GraphQL fetch (aliases, chunks of 50; `isArchived`, `defaultBranchRef.target.committedDate`, `contributingGuidelines`, `isSecurityPolicyEnabled`) using `GITHUB_TOKEN`, reusing `parseRepoUrl` to pick out GitHub repos. Any error, missing token or missing alias yields no data for that repo. Verify with a unit test that mocks `fetch` for success, an HTTP error and a missing alias.
- [ ] 2.2 Add a Scorecard fetch (`api.securityscorecards.dev`, concurrency limit, about 5 s timeout) that extracts only the overall score, `Dependency-Update-Tool` and `CII-Best-Practices`. 404 or error yields no data. Verify with a unit test that mocks `fetch` for 200, 404 and timeout, and asserts the `Vulnerabilities` check is not in the result.
- [ ] 2.3 Add a memoized `getBestPractices()` (same pattern as `getSoftwares()`) returning a map from software URL to evaluation result. Verify `pnpm scope:client build` succeeds without `GITHUB_TOKEN` and with no network to the Scorecard API.

## 3. UI

- [ ] 3.1 Add i18n keys in `locales.{de,fr,it,en}.json` for level names, criterion texts, statuses, the next-level hint, guidance link text and the badge snippet heading. Verify the existing i18n tests and typecheck (`pnpm scope:client typecheck`) pass.
- [ ] 3.2 Add `level` to `CatalogSoftware` in the catalog page mapping (`client/src/pages/[locale]/index.astro`) and render it in `SoftwareCard.tsx` as a design-system Badge, but render nothing for level Listed. Verify in `pnpm scope:client dev` that cards show localized level names and Listed entries show no badge.
- [ ] 3.3 Add a best-practices section to `SoftwareDetail.astro`: level Badge, info Notification banner with the next-level hint, Accordion per level listing criteria with status icons and guidance links for missing ones (markup copied from the design-system source). Verify a detail page in dev shows all three statuses and links.

## 4. README badge

- [ ] 4.1 Add static endpoint `client/src/pages/badges/[id].svg.ts` (`id = hashUrl(software.url)`) that renders the two-part SVG with the English level name. Verify with a unit test on the SVG render function, and that `pnpm scope:client build` emits `dist/badges/<id>.svg`.
- [ ] 4.2 Show the Markdown embed snippet (badge URL plus detail URL, built from `SITE_URL`) on the detail page. Verify the snippet renders in a README preview (paste into a GitHub markdown preview).

## 5. Build and docs

- [ ] 5.1 Pass `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}` to the build step in `.github/workflows/build.yaml`. Verify the workflow YAML is valid and the next PR build shows evaluated GitHub criteria.
- [ ] 5.2 Document in `README.md` the optional `GITHUB_TOKEN` for local builds and what the levels mean. Verify a local build with the token shows real data.
- [ ] 5.3 Integration check: run a full build against the production API and confirm that a GitLab entry, a Scorecard-covered GitHub entry and one GitHub entry not covered by Scorecard each show the expected statuses, and that no vulnerability details appear anywhere.
