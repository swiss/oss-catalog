# Spec Delta

## Purpose

Rates every catalog software against a transparent list of open source best-practice criteria and shows the resulting level, so end users get a trust signal and maintainers see how to improve.

## ADDED Requirements

### Requirement: Criteria per level
The system SHALL evaluate each software against these criteria, grouped by level:
- **Documented**: description in at least two of de/fr/it/en; at least one screenshot; a maintenance contact or contractor; a CONTRIBUTING file in the repository.
- **Maintained**: maintenance type is not `none`; repository not archived; a commit within the last 6 months; a security policy in the repository.
- **Secure practices**: OpenSSF Scorecard score of at least 7.0; Scorecard detects a dependency update tool.

#### Scenario: Multilingual description passes
- **WHEN** a software's publiccode.yml has descriptions in `de` and `fr`
- **THEN** the multilingual description criterion is passed

#### Scenario: Stale repository fails
- **WHEN** the last commit on the default branch is 8 months old
- **THEN** the recent commit criterion is missing

### Requirement: Bonus criteria
The system SHALL evaluate bonus criteria that are shown but never change the level: an OpenSSF Best Practices badge (as reported by Scorecard), and descriptions in all four of de/fr/it/en.

#### Scenario: Bonus does not raise level
- **WHEN** a software has the Best Practices badge but misses a Documented criterion
- **THEN** its level is Listed and the bonus is shown as passed

### Requirement: Not evaluated criteria
A criterion whose data is unavailable (repository not on GitHub, API error, rate limit, no API token) SHALL have the status not evaluated. A not evaluated criterion SHALL NOT block a level, and the build SHALL NOT fail because of it.

#### Scenario: GitLab repository
- **WHEN** a software's repository is hosted on GitLab
- **THEN** the repository and Scorecard criteria are shown as not evaluated, and only publiccode.yml criteria decide its level

#### Scenario: Scorecard API down
- **WHEN** the Scorecard API returns an error during the build
- **THEN** the build succeeds and the Scorecard criteria are not evaluated

### Requirement: Level computation
Every catalog software SHALL have at least the level Listed. A software SHALL reach a higher level only when it reached the level below, no criterion of that level is missing, and at least one criterion of that level is passed.

#### Scenario: All criteria of a level unevaluated
- **WHEN** a GitLab software passes all Documented and Maintained criteria and every Secure practices criterion is not evaluated
- **THEN** its level is Maintained

#### Scenario: Gap in a lower level
- **WHEN** a software passes all Secure practices criteria but misses a Documented criterion
- **THEN** its level is Listed

### Requirement: Level on software card
Each software card in the catalog SHALL show the software's level as a badge with a localized level name, unless the level is Listed. Cards of software at level Listed SHALL show no level badge.

#### Scenario: Card shows level
- **WHEN** a user views the catalog in French and a software is at level Documented
- **THEN** its card shows the level name in French

#### Scenario: Listed is hidden on card
- **WHEN** a software is at level Listed
- **THEN** its card shows no level badge, while its README badge still shows "Listed"

### Requirement: Checklist on detail page
The detail page SHALL list every criterion with its status (passed, missing, not evaluated), grouped by level, and every missing criterion SHALL link to guidance on how to fix it. Texts SHALL be localized in de/fr/it/en.

#### Scenario: Missing criterion links guidance
- **WHEN** a software has no security policy
- **THEN** the detail page shows that criterion as missing with a link explaining how to add one

#### Scenario: Next level hint
- **WHEN** a software is at level Documented and misses one Maintained criterion
- **THEN** the detail page states that one criterion is missing to reach Maintained

### Requirement: Embeddable README badge
The system SHALL publish a static SVG badge per software showing the catalog name and the current level, at a stable URL derived from the same id as the detail page. The detail page SHALL show a Markdown snippet that embeds the badge and links to the detail page.

#### Scenario: Badge URL serves level
- **WHEN** a software at level Maintained is built
- **THEN** its badge URL returns an SVG image showing "Maintained"

#### Scenario: Copyable snippet
- **WHEN** a maintainer opens the detail page
- **THEN** they see a Markdown snippet with the badge image URL and the detail page URL

### Requirement: No vulnerability details published
The system SHALL NOT display individual vulnerability findings, vulnerability counts, or names of vulnerable dependencies. Only the aggregate Scorecard score and the listed process criteria SHALL be shown.

#### Scenario: Scorecard reports vulnerabilities
- **WHEN** Scorecard's vulnerabilities check finds open vulnerabilities in a repository
- **THEN** the catalog shows only the overall Scorecard score, not the vulnerability check or its details
