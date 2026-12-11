# Proposal

## Why

End users cannot tell whether a catalog entry follows open source best practices (maintained, documented, secure development), and maintainers get no feedback on how to improve their project. A transparent, passive level system gives users a quick trust signal and nudges maintainers toward concrete improvements, without bots or emails.

## What Changes

- Each software gets a **best-practice level** computed at build time from a fixed list of criteria: `Listed` -> `Documented` -> `Maintained` -> `Secure practices`, plus optional **bonus** criteria that do not affect the level.
- Criteria use data we already have (`publiccode.yml`), the GitHub GraphQL API (repo files, activity, releases) and the public OpenSSF Scorecard API.
- A criterion that cannot be evaluated (non-GitHub repo, API unavailable, no token) is shown as **not evaluated** and does not block a level, so the few GitLab repos are not penalised.
- **Software card**: shows the level as a design-system badge.
- **Detail page**: shows the level and a checklist of all criteria (passed / missing / not evaluated), each with a "how to fix" link, plus a "next level" hint for maintainers.
- **README badge**: a static SVG per software (`/badges/<id>.svg`) that maintainers can embed; it links back to the detail page. The detail page shows the embed snippet.
- Only process/behaviour signals are published. No vulnerability findings are shown.

Out of scope (follow-up changes):
- SBOM inventory, catalog-wide dependency graph, OSV vulnerability time-to-fix (needs scan history across runs).
- Active nudges: issues/PRs by a bot, emails to maintenance contacts.
- ORT, REUSE lint, SAST, leaderboards or org rankings.

## Capabilities

### New Capabilities
- `best-practice-levels`: criteria, level computation, display on card and detail page, and the embeddable README badge.

### Modified Capabilities
<!-- none -->

## Impact

- `client/src/lib/`: new module computing criteria and levels; GitHub GraphQL and Scorecard fetches at build time.
- `client/src/components/SoftwareCard.tsx`, `SoftwareDetail.astro`, catalog page props (`CatalogSoftware` gets the level).
- New static endpoint for badge SVGs under `client/src/pages/`.
- i18n texts in de/fr/it/en for levels, criteria and how-to texts.
- `.github/workflows/build.yaml`: pass `GITHUB_TOKEN` to the build step. Build makes roughly one batched GraphQL request and one Scorecard request per GitHub repo every 6 h.
