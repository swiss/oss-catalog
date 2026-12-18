[doc('List all available recipes')]
default:
    just --list

alias sa := start-api
[doc('Start the API container')]
[group('backend')]
start-api:
    docker compose up -d api

alias sp := stop-api
[doc('Stop the API container')]
[group('backend')]
stop-api:
    docker compose down

alias lp := list-publishers
[doc('Get publishers from the API')]
[group('api')]
list-publishers:
    curl localhost:3000/v1/publishers

alias ls := list-softwares
[doc('Get all softwares from the API')]
[group('api')]
list-softwares:
    curl localhost:3000/v1/software?all=true

alias sc := start-crawler
[doc('Start the crawler container')]
[group('crawler')]
start-crawler:
    #!/usr/bin/env bash
    set -euo pipefail
    export API_BEARER_TOKEN="$(just pt)"
    docker compose up crawler

alias pt := paseto-token
[doc('Generate a PASETO token')]
[group('token')]
paseto-token:
    #!/usr/bin/env bash
    set -euo pipefail
    set -a
    source .env
    set +a
    cd paseto/go
    go run paseto-generate.go "$PASETO_KEY"

alias pe := paseto-export
[doc('Generate a PASETO token and export it')]
[group('token')]
paseto-export:
    @echo "export PASETO_TOKEN='$(just pt)'"

alias sf := start-frontend
[doc('Start the frontend in dev mode')]
[group('frontend')]
start-frontend:
    pnpm install
    pnpm scope:client dev

alias bf := build-frontend
[doc('Build the frontend')]
[group('frontend')]
build-frontend:
    pnpm install
    pnpm scope:client build

# Production API, same as in .github/workflows/build.yaml
live_api := "https://oss-catalog-api.ocp.cloudscale.puzzle.ch/v1"

alias sfl := start-frontend-live
[doc('Start the frontend in dev mode against the live API')]
[group('frontend')]
start-frontend-live:
    pnpm install
    API_BASEURL={{ live_api }} pnpm scope:client dev

alias bfl := build-frontend-live
[doc('Build the frontend against the live API and preview it')]
[group('frontend')]
build-frontend-live:
    pnpm install
    API_BASEURL={{ live_api }} pnpm scope:client build
    pnpm scope:client preview

# Behind an HTTP proxy, Node's fetch needs NODE_USE_ENV_PROXY=1.
alias li := legacy-ids
[doc('Record legacy software URL hashes -> ids (rerun before merging to main)')]
[group('frontend')]
legacy-ids:
    pnpm install
    API_BASEURL={{ live_api }} pnpm scope:client legacy-ids

alias sd := seed
[doc('Add sample publishers, software and logs to the API (empty database expected)')]
[group('api')]
seed:
    PASETO_TOKEN="$(just pt)" node seed/seed.mjs
