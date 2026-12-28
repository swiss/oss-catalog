# Proposal

## Why

The catalog overview renders all matching software at once (184 entries as of 2026-12-28). The footer, the only place that links to the Impressum and status pages, sits below all of them and moves further away with every new project. Paging was already suggested in the title of swiss/oss-catalog#29.

## What Changes

- The overview shows at most 24 results per page, with a pagination control below the list.
- The current page is part of the overview URL (`?page=3`), next to the existing filter parameters, so it can be shared and is kept when returning from a detail page.
- Changing the search term or a filter goes back to page 1.
- Changing the page moves the view and keyboard focus to the start of the results.

Out of scope: sorting (the other half of #29), new links to the Impressum or status page, and reducing the amount of data sent to the browser.

## Capabilities

### New Capabilities

- `catalog-overview`: how the catalog overview presents its list of results, starting with pagination.

### Modified Capabilities

None. `software-detail-urls` covers card links, which don't change.

## Impact

- `client/src/components/SoftwareCatalogIsland.tsx`, `SoftwareList.tsx`: show one page of the filtered results.
- `client/src/stores/filters.ts`: page state and its URL parameter.
- New: a pagination component, and a small tested helper for the page calculation.
- `client/src/i18n/locales.{de,fr,it,en}.json`: labels for the pagination control.
- The static HTML of the overview contains only the first 24 entries, instead of all of them.
- No new dependencies.
