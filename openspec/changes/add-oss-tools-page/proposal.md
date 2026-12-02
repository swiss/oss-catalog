# Proposal

## Why

The "OSS Hilfsmittel" header link sends users to an external Federal Chancellery (BK) page. BK publishes that page in all four languages, but under a different slug per language (`/de/oss-hilfsmittel`, `/fr/outils-daide-oss`, `/it/guida-oss`, `/en/oss-tools`), and the header still builds the old URL from the locale. Issue #121 asks for a page inside the catalog that lists the OSS aids (Em002 series) directly, so users stay in the app and get the documents in their language where available.

## What Changes

- New localized page `/{locale}/oss-tools` listing the OSS aids as a flat list in Em002 order.
- Each document shows its localized title and its BK download link. GitHub URLs (`swiss/opensource-guidelines`) are kept in the data but not shown for now; once published they will replace the BK links.
- Missing translations of titles and links fall back to German; a link that falls back is labelled with its language (e.g. "PDF (DE)").
- Document data (titles and URLs per locale) lives in one data file in the repo; the maintainer supplies the URLs.
- Header "OSS Hilfsmittel" links (desktop and mobile) point to the new page and open in the same tab instead of the external BK page.
- Unlocalized `/oss-tools` redirects to a localized page, like `/impressum`.

## Capabilities

### New Capabilities
- `oss-tools`: the in-app listing of OSS aids (guides, checklists, fact sheets) with localized titles and links to their published sources.

### Modified Capabilities
<!-- none: no existing specs -->

## Impact

- `client/src/pages/[locale]/oss-tools.astro`, `client/src/pages/oss-tools.astro` (new)
- `client/src/data/` (new data file), `client/src/lib/` (lookup helper + test)
- `client/src/components/TopHeader.astro` (link target)
- `client/src/i18n/locales.*.json` (page strings)
- No new dependencies. Static build (GitHub Pages) unaffected.
