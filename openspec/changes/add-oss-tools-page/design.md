# Design

## Context

The site is a static Astro build (GitHub Pages) with `[locale]` routes and an `impressum` page that serves as the pattern for simple content pages (`pages/[locale]/impressum.astro` + `pages/impressum.astro` using `LocaleRedirect`). Static data already lives in `src/data/organisations.json`, with typed access and tests in `src/lib/organisations.ts` and `LocalizedString = Partial<Record<string, string>>`. BK publishes its OSS aids page in de/fr/it/en under different slugs per language, so document URLs differ per locale and cannot be derived from one another; GitHub (`swiss/opensource-guidelines`) offers only `en` today; translations into the other languages are in progress, with URLs not yet known. The BK download URLs contain opaque IDs.

## Goals / Non-Goals

**Goals:**
- One data file the maintainer edits by hand to add or update documents and URLs.
- Rendering logic (German fallback, fallback flag) small and unit-tested.

**Non-Goals:**
- Fetching or scraping the BK page or GitHub at build time.
- Showing file size, date, or format variants (DOCX/ODT/ZIP); one URL per source and locale.
- Link checking of the configured URLs.

## Decisions

**Data file `src/data/ossTools.json`**, an ordered array:
```json
[{ "id": "em002-2",
   "title":  { "de": "...", "fr": "...", "it": "...", "en": "..." },
   "bk":     { "de": "https://...", "fr": "https://..." },
   "github": { "en": "https://github.com/swiss/opensource-guidelines/blob/main/docs/en/em002-2.md" } }]
```
JSON, like `organisations.json`, so non-developers can edit it. Array order is display order (Em002 order); no category field, since the list is flat. Alternative: titles in `locales.*.json` — rejected, it splits one document across five files.

**Helper `src/lib/ossTools.ts`** reusing `LocalizedString` from `organisations.ts`:
`localize(value, lang) -> { text, lang } | undefined` returning `value[lang]`, else `value.de` with `lang: "de"`. The page uses it for title and both links, and shows the language marker when the returned `lang` differs from the page locale. Alternative: inline in the `.astro` page — rejected, it can't be unit-tested.

**Page `pages/[locale]/oss-tools.astro`** built on `Layout` with the same section markup as `impressum`. Link labels and page texts come from new i18n keys (`tools.title`, `tools.intro`, `tools.link.bk`, `tools.link.github`). The language marker is the uppercase locale code. Links to external documents open in a new tab.

**Header**: replace the external `ossToolsUrl` with `getRelativeLocaleUrl(lang, "oss-tools")` and drop `target="_blank"` on both entries.

## Risks / Trade-offs

- [BK DAM URLs change when BK re-uploads a document] → maintainer updates `ossTools.json`; out of scope to detect automatically.
- [Until GitHub translations are published, only `en` URLs exist, so DE/FR/IT users see no GitHub link] → temporary; adding a locale URL to `ossTools.json` makes the link appear, no code change needed.
- [Initial data is supplied by the maintainer] → implementation asks for the URLs before filling the data file; the page renders whatever the file contains.

## Open Questions

- Exact document URLs and FR/IT titles: supplied by the maintainer, does not change the approach.
