# oss-tools Specification

## Purpose

Lists the official OSS aids (guides, checklists, fact sheets, FAQ) inside the catalog, with localized titles and links to the documents published by the Federal Chancellery.

## Requirements

### Requirement: Localized tools page
The system SHALL provide a page per supported locale (de, fr, it, en) that lists all configured OSS aids as a flat list, in the order defined by the data source.

#### Scenario: Page lists all documents
- **WHEN** a user opens `/fr/oss-tools`
- **THEN** the page shows every configured document, in the configured order, with French UI texts

#### Scenario: Unlocalized URL redirects
- **WHEN** a user opens `/oss-tools`
- **THEN** they are redirected to a localized tools page

### Requirement: Localized document title
Each document SHALL show its title in the page locale, or the German title when no title exists for that locale.

#### Scenario: Title in page locale
- **WHEN** a document has a title for `it` and the user views `/it/oss-tools`
- **THEN** the Italian title is shown

#### Scenario: Title falls back to German
- **WHEN** a document has no title for `en` and the user views `/en/oss-tools`
- **THEN** the German title is shown

### Requirement: Document link
Each document SHALL show one BK link, using the URL for the page locale or, failing that, the German one. A document with neither SHALL show no link. GitHub URLs MAY be kept in the data source but SHALL NOT be shown for now; once the GitHub versions are published, they will replace the BK links.

#### Scenario: Link in page locale
- **WHEN** a document has a BK URL for `fr` and the user views `/fr/oss-tools`
- **THEN** the French BK link is shown

#### Scenario: Link falls back to German
- **WHEN** a document has a BK URL only for `de` and the user views `/fr/oss-tools`
- **THEN** the German BK link is shown

#### Scenario: GitHub link not shown
- **WHEN** a document has a GitHub URL for `en` and the user views `/en/oss-tools`
- **THEN** only the BK link is shown for that document

### Requirement: Fallback language is visible
A link that falls back to German SHALL indicate the document language in its label, so users know it is not in the page language.

#### Scenario: Fallback link labelled
- **WHEN** the BK link for `/fr/oss-tools` falls back to German
- **THEN** its label states the language is German (e.g. "PDF (DE)")

#### Scenario: Native link not labelled
- **WHEN** the BK link exists for the page locale
- **THEN** its label carries no language marker

### Requirement: Header navigates to tools page
The "OSS Hilfsmittel" entry in the header (desktop and mobile menu) SHALL link to the tools page of the current locale and open in the same tab.

#### Scenario: Header link
- **WHEN** a user on any `/en/...` page clicks "OSS Tools" in the header
- **THEN** `/en/oss-tools` opens in the same tab
