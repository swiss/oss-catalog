# Proposal

## Why

End users cannot tell whether a catalog entry follows open source best practices (documented, maintained, secure development), and maintainers get no feedback on how to improve their project. A transparent, passive scoring gives users a quick trust signal and nudges maintainers toward concrete improvements, without bots or emails.

Documentation, maintenance and security are independent concerns. A single cumulative level would hide good security work behind a missing screenshot, so each concern is scored on its own.

## What Changes

- Each software gets a **score per area**, computed at build time from a fixed list of criteria: **Documentation**, **Maintenance** and **Security**, each shown as "N of M" (passed of checked criteria). There is no overall level and no bonus category.
- Criteria use data we already have (`publiccode.yml`), the GitHub GraphQL API (repo files, activity) and the public OpenSSF Scorecard API.
- A criterion that cannot be checked (non-GitHub repo, API unavailable, no token) is **not evaluated**: it is left out of the score and shown as "N not checked". An area with no checked criterion shows "not checked" instead of a score. The few GitLab repos are not penalised.
- An **archived** repository always scores 0 in Maintenance.
- **Software card**: one design-system badge per area in which every checked criterion passed. Partial scores are not shown on cards.
- **Best-practices page**: per area, the score and a checklist of its criteria (passed / missing / not evaluated), each missing one with a "how to fix" link.
- **README badges**: one static SVG per software and area (`/badges/<id>/<area>.svg`, e.g. "Maintenance 3/4") that maintainers can embed; each links back to the best-practices page, which shows the embed snippets.
- Only process/behaviour signals are published. No vulnerability findings are shown.

Out of scope (follow-up changes):
- SBOM inventory, catalog-wide dependency graph, OSV vulnerability time-to-fix (needs scan history across runs).
- Active nudges: issues/PRs by a bot, emails to maintenance contacts.
- ORT, REUSE lint, SAST, leaderboards or org rankings, an overall score across areas.
- An "OSS excellence" area for demanding criteria such as the OpenSSF Best Practices badge.

## Capabilities

### New Capabilities
- `best-practices`: criteria per area, score computation, display on card and best-practices page, and the embeddable README badges.

### Modified Capabilities
<!-- none -->

## Impact

- `client/src/lib/bestPractices.ts`: criteria and per-area scores; GitHub GraphQL and Scorecard fetches at build time.
- `client/src/components/SoftwareCard.tsx`, `BestPractices.astro`, the best-practices page, and the catalog page props (`CatalogSoftware` gets the complete areas).
- Static badge endpoints under `client/src/pages/badges/` and the published `/best-practices.json`.
- i18n texts in de/fr/it/en for areas, scores, criteria and how-to texts.
- `.github/workflows/build.yaml`: pass `GITHUB_TOKEN` to the build step. Build makes roughly one batched GraphQL request and one Scorecard request per GitHub repo every 6 h.
