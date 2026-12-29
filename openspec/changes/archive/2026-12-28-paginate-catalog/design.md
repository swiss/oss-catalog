# Design

## Context

See proposal.md for the motivation. Current state:

- The site is static. The overview is prerendered and hydrated by two React islands, which share their state through the nanostores in `stores/filters.ts`.
- Filtering runs in the browser over all software. `SoftwareCatalogIsland` filters, `SoftwareList` renders every match.
- `filters.ts` reads the filters from the URL once, then writes changes back with `history.replaceState`. It also saves the URL in `sessionStorage`, which the detail page uses for its link back to the catalog.

## Goals / Non-Goals

**Goals:**
- Reuse the existing URL sync, so that links and the way back from detail pages work without extra code.

**Non-Goals:**
- No prerendered page per result page (`/de/2`). Filters only exist in the browser, so such pages couldn't show filtered results.
- No configurable page size.

## Decisions

### 1. Pagination in the browser, 24 per page
The filtered list is sliced before rendering. 24 fills complete rows in the design system's grid at each of its widths (1, 2 or 3 columns).
- *Rejected: "load more" button.* The footer moves away again with each click.
- *Rejected: only adding the links to the header.* It crowds the main navigation and the list stays endless.

### 2. Page calculation in `client/src/lib/pagination.ts`
Pure functions, covered by vitest: parse a page number (positive integer, otherwise nothing), and slice a list for a page, limiting the page to the valid range. The URL and the page field use the same parser.

The upper limit depends on the number of matches, so it is applied when rendering. The store keeps the requested number.

### 3. Page state in `stores/filters.ts`
A `currentPage` atom, read and written with the filters: parsed in `applyFiltersFromUrl`, added in `buildUrlParams` when above 1, and subscribed in `syncFiltersToUrl`.

The reset to page 1 also lives here: `syncFiltersToUrl` registers `listen` (not `subscribe`, which fires immediately) on the filter atoms. It runs after `applyFiltersFromUrl`, so a `page` from the URL survives loading. The existing microtask combines both changes into one URL update.
- *Rejected: resetting in the filter components.* The atoms are written in many places, and a new filter could easily miss it.

Page changes keep using `replaceState`, like the filters. The browser's back button therefore leaves the overview instead of stepping through pages.
- *Rejected: `pushState`.* It needs a `popstate` handler that restores all filters, for little benefit.

### 4. UI

| Element | Swiss design system component |
|---|---|
| Pagination control | `Pagination` (`pagination`, `pagination__text`) with field, in a `<nav>` with a label |
| Page field | `Pagination` field (`pagination__input input input--base input--outline`) |
| Previous / next | `PaginationItem` (`btn btn--outline btn--icon-only`) with the `ChevronLeft` / `ChevronRight` icons |

The markup is copied to a React component, `client/src/components/Pagination.tsx`. The CSS is already in the bundle. It differs from the original in two ways: the field applies on Enter or blur instead of on every key press, so typing `12` doesn't show page 1 first, and the labels are translated.

### 5. Focus and announcements
After a page change by the user, the results container is scrolled into view and its existing heading gets focus (`tabIndex={-1}`). This happens in the page change handler, not in an effect, so it never runs on load. The new page is rendered synchronously before scrolling (`flushSync`): pages differ in height, and a change during the design system's smooth scroll would shift the end position.

`aria-live` currently covers the whole result list. It moves to the result count, otherwise a screen reader could read out 24 cards on each page change. Filtering still announces the new count.

## Risks / Trade-offs

- [Browser find, crawlers and visitors without JavaScript only see the first 24 entries on the overview, and there is no sitemap] → Accepted. The catalog search covers all entries, and detail pages keep their URLs. A sitemap can be added separately if search engines matter.
- [With `?page=3`, page 1 is briefly visible until the island has loaded] → Accepted. Links with filters already behave this way. The first render uses the initial page (`ssr: "initial"`), so a `page` link causes no hydration error.
- [Going back through the browser history could restore the scroll position before the right page is rendered] → Checked in Firefox: page and position are both restored.
