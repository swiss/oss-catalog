# catalog-overview Specification

## Purpose

Lets users browse the software in the catalog in manageable portions, so that the results and the page footer stay within reach however many projects are registered.

## Requirements

### Requirement: Results are split into pages
The overview SHALL show at most 24 results at a time, in the order of the full result list. The displayed result count SHALL be the number of all matching results, not the number on the current page.

#### Scenario: First page
- **GIVEN** 184 software match
- **WHEN** a user opens the overview
- **THEN** the first 24 are shown and the result count is 184

#### Scenario: Last page
- **GIVEN** 184 software match
- **WHEN** a user goes to page 8
- **THEN** the remaining 16 are shown

### Requirement: Pagination control
When there is more than one page, the overview SHALL show a control below the results with the current page, the total number of pages, and buttons for the previous and next page. A button that leads nowhere SHALL be disabled.

#### Scenario: Total number of pages
- **WHEN** a user is on page 1 of 8 of the German overview
- **THEN** the control reads "1 von 8 Seiten"

#### Scenario: Next page
- **WHEN** a user on page 1 activates the next button
- **THEN** page 2 is shown

#### Scenario: Ends of the list
- **WHEN** a user is on the first or last page
- **THEN** the previous or next button, respectively, is disabled

#### Scenario: Single page
- **WHEN** 24 or fewer software match
- **THEN** no pagination control is shown

### Requirement: Jump to a page
Users SHALL be able to type a page number into the pagination control. The page SHALL change when the entry is confirmed with Enter or by leaving the field, not while typing.

#### Scenario: Valid page number
- **WHEN** a user types `5` and presses Enter
- **THEN** page 5 is shown

#### Scenario: Number above the last page
- **GIVEN** there are 8 pages
- **WHEN** a user confirms `99`
- **THEN** page 8 is shown

#### Scenario: Not a page number
- **WHEN** a user confirms `abc`, `0` or an empty field
- **THEN** the page doesn't change and the field shows the current page again

### Requirement: Page in the URL
The current page SHALL be reflected in the overview URL as `page`, together with the active filters. On page 1 the parameter SHALL be omitted.

#### Scenario: Shared link with filters
- **WHEN** a user opens an overview link that contains filters and `page=2`
- **THEN** page 2 of the filtered results is shown

#### Scenario: Invalid page in the URL
- **WHEN** a user opens the overview with `page=abc` or `page=0`
- **THEN** page 1 is shown

#### Scenario: Page in the URL above the last page
- **WHEN** a user opens the overview with a `page` above the last page
- **THEN** the last page is shown

#### Scenario: Back from a detail page
- **GIVEN** a user opened a detail page from page 3 of the overview
- **WHEN** they use the link back to the catalog
- **THEN** page 3 is shown with the same filters

### Requirement: Filter changes go to the first page
Changing the search term, the organisation type or the selected organisations SHALL show page 1 of the new results.

#### Scenario: Search from a later page
- **GIVEN** a user is on page 4
- **WHEN** they change the search term
- **THEN** page 1 of the matching results is shown and the URL has no `page` parameter

### Requirement: Page change leads to the start of the results
When a user changes the page, the start of the results SHALL be scrolled into view and SHALL receive keyboard focus. Opening an overview link with a `page` parameter SHALL NOT move the focus.

#### Scenario: Next page from the bottom of the list
- **WHEN** a user activates the next button below the results
- **THEN** the start of the new page is in view, and the next Tab press goes to the first link in the results

### Requirement: Accessible in every language
The pagination control SHALL be operable by keyboard, and its field and buttons SHALL have accessible names in the language of the page. A page change SHALL NOT make screen readers read out the whole result list.

#### Scenario: French overview
- **WHEN** a screen reader user reaches the pagination control on `/fr`
- **THEN** the field and both buttons are announced with French names
