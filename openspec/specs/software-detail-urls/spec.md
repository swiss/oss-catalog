# software-detail-urls Specification

## Purpose

Gives every software in the catalog a detail page URL that stays stable when its repository moves or is renamed, and keeps links that were shared using the earlier hash-based URLs working.

## Requirements

### Requirement: Detail page URL uses the software ID
Each software's detail page SHALL be served at `/<locale>/softwares/<id>` for every supported locale, where `<id>` is the software's `id` from the catalog API. The URL SHALL NOT depend on the repository URL.

#### Scenario: Detail page by ID
- **WHEN** a user opens `/de/softwares/<id>` for a software in the catalog
- **THEN** that software's detail page is shown in German

#### Scenario: Repository moves
- **GIVEN** a software whose repository URL changes while its API `id` stays the same
- **WHEN** the site is rebuilt
- **THEN** the detail page is still served at `/<locale>/softwares/<id>`

### Requirement: Detail page URL without locale
`/softwares/<id>` SHALL redirect to `/<locale>/softwares/<id>`, choosing the locale the same way the other routes without a locale do.

#### Scenario: Link without a locale
- **WHEN** a user opens `/softwares/<id>`
- **THEN** they are redirected to the detail page in their preferred supported locale, falling back to German

### Requirement: Internal links use the software ID
Every link inside the catalog that points to a software's detail page SHALL use the ID-based URL.

#### Scenario: Catalog card link
- **WHEN** a user clicks a software card in the catalog
- **THEN** they land on `/<locale>/softwares/<id>`

#### Scenario: Publiccode status page link
- **WHEN** an invalid repository on the publiccode status page is listed in the catalog
- **THEN** its catalog entry link points to `/<locale>/softwares/<id>`

### Requirement: Legacy hash URLs redirect to the ID URL
For every legacy hash recorded in the committed legacy ID map, `/<locale>/softwares/<hash>` and `/softwares/<hash>` SHALL redirect to the matching ID-based URL. Redirect pages SHALL declare the ID-based URL as canonical and SHALL NOT be indexed.

#### Scenario: Old shared link with locale
- **GIVEN** the legacy ID map maps hash `abc123` to ID `<id>`
- **WHEN** a user opens `/fr/softwares/abc123`
- **THEN** they are redirected to `/fr/softwares/<id>`

#### Scenario: Old shared link without locale
- **GIVEN** the legacy ID map maps hash `abc123` to ID `<id>`
- **WHEN** a user opens `/softwares/abc123`
- **THEN** they end up on the detail page `/<locale>/softwares/<id>`

#### Scenario: Old link after the repository moved
- **GIVEN** a software was recorded in the legacy ID map and its repository URL changed later
- **WHEN** a user opens its old hash URL
- **THEN** they are redirected to the software's ID-based detail page

#### Scenario: Software removed from the API
- **GIVEN** the legacy ID map maps a hash to an ID that the API no longer returns
- **WHEN** a user opens that hash URL
- **THEN** the user ends up on the site's normal not-found page

### Requirement: Legacy ID map is append-only
The legacy ID map SHALL be generated from API data by a committed script. Rerunning the script SHALL add a hash for each current software that is not yet in the map, and SHALL NOT remove or change existing entries.

#### Scenario: Rerun keeps old entries
- **GIVEN** the map contains hash `abc123` mapped to `<id>`, and that software's repository URL has since changed
- **WHEN** the script is rerun
- **THEN** `abc123` is still mapped to `<id>`, and the hash of the new URL is added for `<id>`

#### Scenario: Hash collision
- **GIVEN** a newly computed hash already exists in the map with a different ID
- **WHEN** the script is rerun
- **THEN** the script fails with an error naming both IDs and leaves the map file unchanged
