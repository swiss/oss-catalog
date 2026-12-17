# Proposal

## Why

Software detail URLs are built from a hash of the repository URL (`hashUrl(software.url)`). They change whenever the repository URL string changes: the repo moves or is renamed, or the crawler normalizes `.../repo.git` to `.../repo`. We switched to the hash because the API's software `id` used to change on every build (issue swiss/oss-catalog#32). The API database has been persistent since 2026-06, so the `id` (a UUID) is now stable. Badges are coming soon, and repositories will link to the catalog from them, so these links must not break.

## What Changes

- Software detail pages are served at `/<locale>/softwares/<uuid>` and `/softwares/<uuid>`, using the software `id` from the API. **BREAKING** for the URL scheme, but old links keep working through redirects (below).
- Catalog cards and the publiccode status page link to detail pages by `id`.
- A committed script generates a frozen `hash -> uuid` map from the current API data and stores it as a committed JSON file. It is rerun right before merging to `main` and deploying. Reruns add entries and never drop existing ones.
- For every entry in the map, the build emits static redirect pages at the old hash URLs (`/<locale>/softwares/<hash>` and `/softwares/<hash>`) that point to the UUID page. If a UUID no longer exists in the API, its redirect lands on the normal 404 page.
- `hashUrl` is no longer used at runtime, only by the script.

Out of scope: badges themselves, and pages for inactive entries or entries whose crawl failed.

## Capabilities

### New Capabilities

- `software-detail-urls`: stable, ID-based detail page URLs and redirects from legacy hash URLs.

### Modified Capabilities

None. `publiccode-validation-status` already requires a link to "the software's detail page" without fixing the URL format, so its requirements are unchanged.

## Impact

- `client/src/pages/[locale]/softwares/[id].astro`, `client/src/pages/softwares/[...id].astro`: route by `id`, plus redirect pages for legacy hashes.
- `client/src/components/SoftwareList.tsx`, `client/src/pages/[locale]/publiccode-status.astro` (and `client/src/lib/publiccodeStatus.ts` for the listed software's `id`): link by `id`.
- New: the map generation script, the committed map JSON, and a release step that reruns the script before merging to `main`.
- `client/src/utils/hash.ts`: only the script uses it.
- Hosting: static GitHub Pages, so redirects are HTML pages (no server-side 301).
