# Open Source Software Catalog

[![Swiss OSS Catalog: documentation](https://www.opensource.admin.ch/badges/4d3805ae-0c65-43f8-b2af-55b65ebba6be/documentation.svg)](https://www.opensource.admin.ch/en/softwares/4d3805ae-0c65-43f8-b2af-55b65ebba6be/best-practices/)
[![Swiss OSS Catalog: maintenance](https://www.opensource.admin.ch/badges/4d3805ae-0c65-43f8-b2af-55b65ebba6be/maintenance.svg)](https://www.opensource.admin.ch/en/softwares/4d3805ae-0c65-43f8-b2af-55b65ebba6be/best-practices/)
[![Swiss OSS Catalog: security](https://www.opensource.admin.ch/badges/4d3805ae-0c65-43f8-b2af-55b65ebba6be/security.svg)](https://www.opensource.admin.ch/en/softwares/4d3805ae-0c65-43f8-b2af-55b65ebba6be/best-practices/)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/swiss/oss-catalog/badge)](https://scorecard.dev/viewer/?uri=github.com/swiss/oss-catalog)

The Open Source Software Catalogue provides an overview of free and open-source software developed by or for the Swiss Confederation.
It is based on the [Public Code](https://github.com/publiccodeyml) standard, which describes software in a machine-readable way, making it discoverable and understandable for both developers and non-technical users.

## Context

```mermaid
flowchart TB
  subgraph OSS_CATALOG[OSS Catalog]
    direction LR
    db[(PostgreSQL)]
    api[Developers Italia API]
    crawler[Publiccode Crawler]
    web[OSS Catalog Client]

    api --> db
    crawler -- "Read publishers<br>Create softwares<br>(REST)" --> api
    web <-- Static build<br>(REST) --> api
  end

  user((User))
  github[GitHub, GitLab, others]
  action[Scheduled Github Action]
  swissindex[https://github.com/swiss/index/blob/main/README.md]
  user -- "(HTTP)" --> web
  crawler -- "Scan repositories<br>Parse publiccode.yml" --> github

  swissindex -- Reads publishers --> action
  action -- creates publishers (REST) --> api
  action -- triggers--> crawler

```

## Usage

### Overview

What you will do:

- Clone this repo
- Generate PASETO key & create GitHub API token
- Start API service (and DB)
- Add publisher(s) using curl
- Run crawler
- Build and run the client

### Preparation

Clone this repository:

```bash
git clone git@github.com:swiss/oss-catalog.git
cd oss-catalog/
```

Install the required tools (Node.js, pnpm, Go, ...) with [mise](https://mise.jdx.dev/) (see [installation docs](https://mise.jdx.dev/getting-started.html)):

```bash
mise trust
mise install
```

The Node.js version is defined in `.node-version` and the pnpm version in the `packageManager` field of `package.json`.

The API uses a paseto key for authentication. Generate it with:

```bash
./paseto/generate-paseto-key.sh
```

Create GitHub API Token with the `public_repo` Permission under https://github.com/settings/tokens and add it to the .env file.
The crawler needs this token to access GitHub repositories.

```bash
echo "GITHUB_TOKEN=<your access token>" >> .env
```

### API Service

Start API with database:

```bash
./start-api
```

#### Use API via Curl (optional)

The API uses PASETO for authentication. Generate a PASETO token (valid for 24h):

```bash
source .env
cd paseto/go
PASETO_TOKEN="$(go run paseto-generate.go $PASETO_KEY)"
```

or, using `just`:

```bash
export PASETO_TOKEN="$(just pt)"
```

List publishers (no authentication needed):

```bash
curl http://localhost:3000/v1/publishers
```

Create some publishers:

```bash
curl -X POST -H "Authorization: Bearer $PASETO_TOKEN" -H "Content-Type: application/json" -d '{"codeHosting": [{"url": "https://github.com/swiss/", "group": true}], "description": "Swiss Government"}' http://localhost:3000/v1/publishers
```

```bash
curl -X POST -H "Authorization: Bearer $PASETO_TOKEN" -H "Content-Type: application/json" -d '{"codeHosting": [{"url": "https://github.com/DCC-BS", "group": true}], "description": "Basel-Stadt"}' http://localhost:3000/v1/publishers
```

```bash
curl -X POST -H "Authorization: Bearer $PASETO_TOKEN" -H "Content-Type: application/json" -d '{"codeHosting": [{"url": "https://github.com/agridata-ch", "group": true}], "description": "agridata-ch"}' http://localhost:3000/v1/publishers
```

### Sample data (instead of publishers and crawler)

For local development you can skip adding publishers and running the crawler: this adds sample publishers
(Confederation, cantons, municipalities), their software and crawler-like logs through the API in a few seconds:

```bash
./start-api
just seed
```

The fixtures are in `seed/` (`fixtures.json` and one `publiccode.yml` per software). The seed also posts two
crawler logs with an invalid `publiccode.yml` (one listed software, one repository that was never listed), so the
`publiccode-status` page and the warning on the detail page show up locally. Publishers that already exist are
skipped. The database has no volume, so `just stop-api && just start-api` resets it.

### Crawler

Run crawler - this will crawl all repositories in the API, checks for publiccode.yml and add them to the database if available and valid.

```bash
./start-crawler
```

### Catalog Client Application

Start the catalog client application at http://localhost:8080:

```bash
./start-client
```

Or for development mode:

```bash
pnpm install
pnpm scope:client dev
```

Then visit http://localhost:4321

#### Against the live API

The client reads the API from `API_BASEURL` (default: `http://localhost:3000/v1`). To work with the production data
(read-only, no token needed), point it to the live API:

```bash
just start-frontend-live   # dev server at http://localhost:4321
just build-frontend-live   # production build, then preview at http://localhost:4321
```

or without `just`:

```bash
API_BASEURL=https://oss-catalog-api.ocp.cloudscale.puzzle.ch/v1 pnpm scope:client dev
```

The dev server loads the data once, restart it to see newer crawler results.

#### Best practices

Each software is scored at build time in three independent areas: Documentation, Maintenance and Security. A score is "N of M": passed criteria out of the criteria that could be checked. Data comes from its publiccode.yml, the GitHub GraphQL API and the [OpenSSF Scorecard](https://securityscorecards.dev) API; the criteria are defined in `client/src/lib/bestPractices.ts`. Criteria that cannot be checked (GitLab repos, API errors) are left out of the score; an area with no checked criterion shows "not checked". An archived repository always scores 0 in Maintenance. If the GitHub data of a GitHub repo is missing, the build reuses the GitHub results from the deployed `/best-practices.json` (checked within the last 7 days, with a note on the best-practices page); otherwise its areas show "not checked". A failed API call never raises a score. Each software gets one README badge per area at `/badges/<id>/<area>.svg` (`documentation`, `maintenance`, `security`).

The GitHub criteria need a token, otherwise they show as "not evaluated" and GitHub repos fall back as described above. The client reads the same `GITHUB_TOKEN` from `.env` as the crawler (see [Preparation](#preparation)).

### Embedded publiccode Editor

The page `/<locale>/editor` loads the [publiccode editor](https://github.com/swiss/publiccode-editor) from `PUBLIC_EDITOR_URL` (default: https://swiss.github.io/publiccode-editor).

To test it with a local editor:

1. In the publiccode-editor repository, build and serve `dist/`:

   ```bash
   npm run build
   npx http-server dist -p 8080 --cors -c-1
   ```

2. In this repository, start the client and point it to the editor:

   ```bash
   PUBLIC_EDITOR_URL=http://localhost:8080 pnpm scope:client dev
   ```

3. Open http://localhost:4321/de/editor

### Known Issues

- The actual deletion of a publisher or software in the database takes a while (as if it is done asynchronously in the API).

## Resources

- [publiccode.yml Standard](https://github.com/publiccodeyml/publiccode.yml)
- [publiccode.yml crawler for the software catalog of Developers Italia](https://github.com/italia/publiccode-crawler)
  - Fetches registered publishers from the Developers Italia API, crawles all their repositories & feeds the publiccode.yml results into the Developers Italia API.
- [publiccode.yml parser for Go by Developers Italia](https://github.com/italia/publiccode-parser-go) – Used by the publiccode.yml crawler
- [Developers Italia API](https://github.com/italia/developers-italia-api) – Stores the results of the publiccode.yml crawler in a PostgreSQL db, runs at https://api.developers.italia.it/v1/software
- [publiccode yml Editor by Developers Italia](https://github.com/italia/publiccode-editor) – Web UI to conveniently edit publiccode.yml files
- [Developers Italia website](https://github.com/italia/developers.italia.it) – Italy's [OSS catalog](https://developers.italia.it/en/software) (Jekyll site)
  - Downloads crawled softwares from Developers Italia API: https://github.com/italia/developers.italia.it/blob/main/scripts/get-software.js
- [More publicode.yml components by Developers Italia](https://github.com/italia#-publiccode)
- List of the [organisations of the Swiss Confederation](https://github.com/swiss/publiccode-editor/tree/cd-bund/src/app/data/README.md)
