# Tasks

## 1. Page state

- [ ] 1.1 Add `client/src/lib/pagination.ts` (Decision 2) with `pagination.test.ts`, covering: first, last and only page, an empty list, a page above the last one, and parsing of `3`, `0`, `-1`, `1.5`, `abc` and an empty string. Verify with `pnpm scope:client test`.
- [ ] 1.2 Add `currentPage` to `client/src/stores/filters.ts` (Decision 3): read from and written to the URL, and reset to 1 when a filter changes. Add `filters.test.ts` with a stubbed `window`, covering: a link with filters and `page` keeps its page, a filter change resets it, and page 1 is left out of the URL. Verify with `pnpm scope:client test`.

## 2. Pagination on the overview

- [ ] 2.1 Add the labels for the control, the field and both buttons to `locales.de.json`, `locales.fr.json`, `locales.it.json` and `locales.en.json`. Verify that all four files have the same new keys.
- [ ] 2.2 Add `client/src/components/Pagination.tsx` with the design system markup (Decision 4). Verify with `pnpm scope:client typecheck`.
- [ ] 2.3 Show one page of the filtered results in `SoftwareCatalogIsland.tsx` and `SoftwareList.tsx`, with the total result count and the control below the list when there is more than one page. Verify that the built `/de` page contains 24 cards.
- [ ] 2.4 Move scroll position and focus to the results on a page change, and move `aria-live` to the result count (Decision 5). Verify in the browser: after "next", Tab goes to the first link in the results.

## 3. Integration check

- [ ] 3.1 Run `just build-frontend-live` and go through the scenarios of the `catalog-overview` spec in the preview, on desktop and mobile widths. Include: a shared link with filters and page, the way back from a detail page by link and by browser button, and the footer links on every page.

## Workflow follow-up

- Update swiss/oss-catalog#29: paging is covered by this change, sorting is still open.
- Archive the change after review.
