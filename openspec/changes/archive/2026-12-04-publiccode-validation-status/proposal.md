# Proposal

## Why

When a crawled repository has a malformed or invalid `publiccode.yml`, nobody is told: the software simply does not appear (or stays outdated) in the catalog. Developers ask the PO team why, and the team has to ask the operators to dig through the crawler logs on internal infrastructure. The crawler already writes the validation result to the public API logs, so the catalog can show it.

## What Changes

- New page in the client listing every repository whose most recent crawl reported a `BAD publiccode.yml`, with the repository, the parser's error lines (linked to the line in the repository's `publiccode.yml` where possible) and the date of that crawl. Linked from the footer, available in all four locales.
- The software detail page shows a warning when the most recent crawl of that software's repository reported a `BAD publiccode.yml`, linking to the error page.
- Both are generated at build time from the public `GET /logs` endpoint. Freshness follows the scheduled client build (every 6 hours); a crawl does not trigger a rebuild.
- The local seed data posts crawler-like logs in the real crawler format, including invalid files, so both features can be developed and tested locally.

Out of scope:
- Opening issues in the affected repositories (e.g. `publiccode-issueopener`). Deferred; this page is the first step.
- What the API stores for an existing software whose new `publiccode.yml` is invalid. The warning only signals that the last crawl found errors.
- Other reasons a software is missing (no `publiccode.yml`, repository not under a registered publisher).

## Capabilities

### New Capabilities
- `publiccode-validation-status`: Shows which crawled repositories had an invalid `publiccode.yml` in their latest crawl, as a catalog-wide error page and as a warning on the affected software's detail page.

### Modified Capabilities
<!-- none -->

## Impact

- `client/src/lib/`: new build-time loader for crawler logs (uses the same `API_BASEURL` as `software.ts`).
- `client/src/pages/`: new localized error page plus root redirect (same pattern as `oss-tools`); detail page `pages/[locale]/softwares/[id].astro` gets the warning.
- `client/src/layouts/Layout.astro`: footer link.
- `client/src/i18n/locales.*.json`: new strings (de, fr, it, en).
- `seed/seed.mjs`, `seed/`: realistic GOOD/BAD log messages.
- Build: one extra paginated sweep over `GET /logs` per build. No API, crawler or infrastructure changes.
