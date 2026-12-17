# Spec Delta

## Purpose

Rates every catalog software against a transparent list of open source best-practice criteria in three independent areas (Documentation, Maintenance, Security) and shows a score per area, so end users get a trust signal and maintainers see how to improve.

## ADDED Requirements

### Requirement: Criteria per area
The system SHALL evaluate each software against these criteria, grouped by area:
- **Documentation**: description in two of de/fr/it/en; description in all four of de/fr/it/en; a screenshot; a maintenance contact or contractor; a CONTRIBUTING file; a license file in the repository (detected by GitHub).
- **Maintenance**: maintenance type not `none`; repo not archived; a commit in the last 6 months.
- **Security**: a security policy; OpenSSF Scorecard score of at least 7.0; a Dependabot or Renovate config in the repo, or Scorecard detects a dependency update tool; an OpenSSF Best Practices badge (as reported by Scorecard).

#### Scenario: Multilingual description passes
- **WHEN** a software's publiccode.yml has descriptions in `de` and `fr`
- **THEN** the two-languages criterion is passed and the all-languages criterion is missing

#### Scenario: Stale repository fails
- **WHEN** the last commit on the default branch is 8 months old
- **THEN** the recent commit criterion is missing

### Requirement: Score per area
Each area SHALL have its own score, independent of the other areas: the number of passed criteria out of the number of evaluated criteria in that area, shown as "N of M". Criteria that are not evaluated SHALL be left out of the score and shown as a count of not checked criteria. An area with no evaluated criterion SHALL show "not checked" instead of a score.

#### Scenario: Areas are independent
- **WHEN** a software passes all Security criteria but misses a screenshot
- **THEN** its Security score is complete and only its Documentation score is lowered

#### Scenario: Unevaluated criteria are left out
- **WHEN** Scorecard has no data for a GitHub repository that has a security policy and a Dependabot config
- **THEN** its Security score is "2 of 2" with "2 not checked"

### Requirement: Archived repository
A software whose repository is archived SHALL have a Maintenance score of 0, regardless of its other Maintenance criteria.

#### Scenario: Archived repo with recent commit
- **WHEN** a repository is archived, had a commit 2 months ago and declares a maintenance type
- **THEN** its Maintenance score is "0 of 3"

### Requirement: Not evaluated criteria
A criterion whose data is unavailable (repository not on GitHub, API error, rate limit, no API token) SHALL have the status not evaluated, and the build SHALL NOT fail because of it.

#### Scenario: GitLab repository
- **WHEN** a software's repository is hosted on GitLab
- **THEN** the repository and Scorecard criteria are shown as not evaluated, and only publiccode.yml criteria make up its scores

#### Scenario: Scorecard API down
- **WHEN** the Scorecard API returns an error during the build
- **THEN** the build succeeds and the Scorecard criteria are not evaluated

### Requirement: GitHub data fallback
When the GitHub data of a GitHub repository is unavailable, the system SHALL reuse the GitHub criteria results from the deployed site if they were checked within the last 7 days, and the best-practices page SHALL show the check date. Without such results, every area that contains a GitHub criterion SHALL show "not checked". An API failure SHALL never raise a score.

#### Scenario: GitHub API down with recent results
- **WHEN** the GitHub API returns an error during the build and the deployed site has GitHub results for a repository checked 3 days ago
- **THEN** the build succeeds, those results are reused and the best-practices page shows the check date

#### Scenario: GitHub API down without recent results
- **WHEN** no token is set during the build and the deployed results for a GitHub repository are older than 7 days
- **THEN** the build succeeds and its Documentation, Maintenance and Security areas show "not checked"

### Requirement: Complete areas on software card
Each software card in the catalog SHALL show one badge with the localized area name for every area in which all evaluated criteria passed and at least one criterion was evaluated. Cards SHALL NOT show partial scores.

#### Scenario: Card shows complete area
- **WHEN** a user views the catalog in French and a software passes all checked Documentation criteria but misses a Security criterion
- **THEN** its card shows a Documentation badge in French and no Security badge

#### Scenario: Nothing complete
- **WHEN** no area of a software is complete
- **THEN** its card shows no best-practice badge

### Requirement: Checklist on best-practices page
The best-practices page of a software SHALL show, per area, the score and every criterion with its status (passed, missing, not evaluated), and every missing criterion SHALL link to guidance on how to fix it. Texts SHALL be localized in de/fr/it/en.

#### Scenario: Missing criterion links guidance
- **WHEN** a software has no security policy
- **THEN** the page shows that criterion as missing under Security, with a link explaining how to add one

#### Scenario: Archived note
- **WHEN** a software's repository is archived
- **THEN** the page states that Maintenance is 0 because the repository is archived

### Requirement: Embeddable README badges
The system SHALL publish one static SVG badge per software and area, at a stable URL `/badges/<id>/<area>.svg` with `<id>` as for the detail page and `<area>` one of `documentation`, `maintenance`, `security`. Each badge SHALL show the catalog name, the English area name and the score, or "not checked". The best-practices page SHALL show a Markdown snippet per area that embeds the badge and links to the best-practices page.

#### Scenario: Badge URL serves score
- **WHEN** a software with 3 of 4 checked Security criteria passed is built
- **THEN** its `security.svg` badge shows "Security 3/4"

#### Scenario: Copyable snippets
- **WHEN** a maintainer opens the best-practices page
- **THEN** they see a Markdown snippet per area with the badge image URL and the page URL

### Requirement: No vulnerability details published
The system SHALL NOT display individual vulnerability findings, vulnerability counts, or names of vulnerable dependencies. Only the aggregate Scorecard score and the listed process criteria SHALL be shown.

#### Scenario: Scorecard reports vulnerabilities
- **WHEN** Scorecard's vulnerabilities check finds open vulnerabilities in a repository
- **THEN** the catalog shows only the overall Scorecard score, not the vulnerability check or its details
