# publiccode-validation-status Specification

## Purpose

Makes the crawler's `publiccode.yml` validation results visible in the catalog, so developers and the PO team can see why a software is missing or outdated without asking the operators to read the crawler logs.

## Requirements

### Requirement: Latest crawl result per repository
The system SHALL determine, per repository, the result of its most recent crawl within the configured log window: valid (`GOOD publiccode.yml`), invalid (`BAD publiccode.yml`), or file not found. Older results for the same repository SHALL be ignored. Repositories are identified by the name the crawler writes in its log lines, compared case-insensitively.

#### Scenario: Repository fixed after an error
- **WHEN** a repository's older crawl logged `BAD publiccode.yml` and a newer crawl logged `GOOD publiccode.yml`
- **THEN** the repository is treated as valid

#### Scenario: Repository broken after being valid
- **WHEN** a repository's older crawl logged `GOOD publiccode.yml` and a newer crawl logged `BAD publiccode.yml`
- **THEN** the repository is treated as invalid

#### Scenario: Invalid on first crawl
- **WHEN** the only crawl of a repository logged `BAD publiccode.yml` and the log is not attached to any software
- **THEN** the repository is treated as invalid

#### Scenario: File removed after an error
- **WHEN** a repository's older crawl logged `BAD publiccode.yml` and a newer crawl logged that `publiccode.yml` was not found
- **THEN** the repository is not treated as invalid

### Requirement: Localized error page
The system SHALL provide a page per supported locale (de, fr, it, en) that lists every repository whose latest crawl result is invalid, sorted by repository name.

#### Scenario: Invalid repositories exist
- **WHEN** the latest crawl of two repositories was invalid and of a third was valid
- **THEN** the page lists the two invalid repositories and not the valid one

#### Scenario: No invalid repositories
- **WHEN** no repository's latest crawl result is invalid
- **THEN** the page shows a message that no errors were found

### Requirement: Error entry content
Each listed repository SHALL show its name, the date of the crawl that found the errors, and every error and warning line reported by the parser for that crawl, in the parser's wording.

#### Scenario: Multiple parser messages
- **WHEN** the crawl reported one error and one warning for a repository
- **THEN** its entry shows both messages with their severity and the crawl date

### Requirement: Links to the source
An entry SHALL link the repository name to the repository when its URL is known. An error line that carries a line number SHALL link to that line of the repository's `publiccode.yml` when the repository is hosted on GitHub or GitLab. Otherwise the text SHALL be shown without a link.

#### Scenario: GitHub repository with line number
- **WHEN** the parser reported an error at `publiccode.yml:12` for a GitHub repository
- **THEN** the error links to line 12 of `publiccode.yml` on the repository's default branch

#### Scenario: Unsupported host
- **WHEN** the repository is hosted outside GitHub and GitLab
- **THEN** the error lines are shown without links

### Requirement: Link to listed software
When an invalid repository is also listed in the catalog, its entry SHALL link to the software's detail page in the page locale.

#### Scenario: Listed software with errors
- **WHEN** an invalid repository belongs to a software shown in the catalog
- **THEN** its entry links to that software's detail page

#### Scenario: Software never listed
- **WHEN** an invalid repository has no software in the catalog
- **THEN** its entry has no detail page link

### Requirement: Error page explains its scope
The error page SHALL state how often it is updated and that it only covers repositories the crawler found with an invalid `publiccode.yml`, naming the other reasons a software can be missing: no `publiccode.yml` in the repository, or the repository not belonging to a registered organisation.

#### Scenario: Visitor looks for missing software
- **WHEN** a visitor opens the error page
- **THEN** the page explains the update interval and the other reasons a software can be missing

### Requirement: Footer navigates to error page
The footer SHALL contain a link to the error page of the current locale, opening in the same tab.

#### Scenario: Footer link
- **WHEN** a visitor clicks the error page link in the footer of a French page
- **THEN** the French error page opens in the same tab

### Requirement: Warning on software detail page
The software detail page SHALL show a warning when the latest crawl result of the software's repository is invalid. The warning SHALL say that the last crawl found errors in `publiccode.yml`, that the shown information may be outdated, and link to the error page in the page locale. No warning SHALL be shown otherwise.

#### Scenario: Last crawl invalid
- **WHEN** a software is listed and the latest crawl of its repository was invalid
- **THEN** its detail page shows the warning with a link to the error page

#### Scenario: Last crawl valid
- **WHEN** the latest crawl of a software's repository was valid
- **THEN** its detail page shows no warning

### Requirement: Logs unavailable
If the crawler logs cannot be loaded, the build SHALL fail rather than publish an error page that wrongly reports no errors.

#### Scenario: Log endpoint fails
- **WHEN** the log endpoint returns an error during the build
- **THEN** the build fails with that error
