# Tasks

## 1. Data and lookup

- [x] 1.1 Add `localize(value, lang)` to `client/src/lib/ossTools.ts` (German fallback, returns resolved lang) plus the `OssTool` type and the loaded list; add `client/src/lib/ossTools.test.ts` covering locale hit, German fallback, and missing value; verify with `pnpm scope:client test`
- [x] 1.2 Create `client/src/data/ossTools.json` in Em002 order with the titles and URLs supplied by the maintainer (ask for them, do not invent URLs); verify `pnpm scope:client typecheck` passes

## 2. Page

- [x] 2.1 Add i18n keys `tools.title`, `tools.intro`, `tools.link.bk`, `tools.link.github` to all four `client/src/i18n/locales.*.json`; verify `pnpm scope:client typecheck` passes (keys typed from `de`)
- [x] 2.2 Create `client/src/pages/[locale]/oss-tools.astro` rendering the flat list per the spec (title, BK link only with GitHub links hidden, `(DE)` marker on fallback links, external links in new tab); verify `pnpm scope:client build` emits `/de/oss-tools`, `/fr/oss-tools`, `/it/oss-tools`, `/en/oss-tools`
- [x] 2.3 Create `client/src/pages/oss-tools.astro` using `LocaleRedirect` with `path="oss-tools"`; verify the built `/oss-tools` page redirects to a localized page

## 3. Navigation

- [x] 3.1 In `client/src/components/TopHeader.astro`, point both "OSS Hilfsmittel" links to `getRelativeLocaleUrl(lang, "oss-tools")`, remove `target="_blank"`, and reuse `ossToolsUrl` for the new internal URL; verify in the built output that the header links to `/<locale>/oss-tools`

## 4. Integration check

- [x] 4.1 Run `pnpm scope:client dev`, open `/fr/oss-tools` and `/de/oss-tools`, and check titles, fallback labels, and header navigation on desktop and mobile widths
