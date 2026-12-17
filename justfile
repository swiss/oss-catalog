[doc('List all available recipes')]
default:
    just --list


alias sa := start-api
[doc('Start the API container')]
[group('backend')]
start-api:
    docker compose up -d api

alias sp := stop-api
[group('backend')]
[doc('Stop the API container')]
stop-api:
    docker compose down

alias lp := list-publishers
[group('api')]
[doc('Get publishers from the API')]
list-publishers:
    curl localhost:3000/v1/publishers


alias ls := list-softwares
[group('api')]
[doc('Get all softwares from the API')]
list-softwares:
    curl localhost:3000/v1/software?all=true

alias sc := start-crawler
[group('crawler')]
[doc('Start the crawler container')]
start-crawler:
    #!/usr/bin/env bash
    set -euo pipefail
    export API_BEARER_TOKEN="$(just pt)"
    docker compose up crawler


alias pt := paseto-token
[group('token')]
[doc('Generate a PASETO token')]
paseto-token:
    #!/usr/bin/env bash
    set -euo pipefail
    set -a
    source .env
    set +a
    cd paseto/go
    go run paseto-generate.go "$PASETO_KEY"

alias pe := paseto-export
[group('token')]
[doc('Generate a PASETO token and export it')]
paseto-export:
    @echo "export PASETO_TOKEN='$(just pt)'"


alias sf := start-frontend
[group('frontend')]
[doc('Start the frontend in dev mode')]
start-frontend:
    pnpm install
    pnpm scope:client dev

alias bf := build-frontend
[group('frontend')]
[doc('Build the frontend')]
build-frontend:
    pnpm install
    pnpm scope:client build

# Production API, same as in .github/workflows/build.yaml
live_api := "https://oss-catalog-api.ocp.cloudscale.puzzle.ch/v1"

alias sfl := start-frontend-live
[group('frontend')]
[doc('Start the frontend in dev mode against the live API')]
start-frontend-live:
    pnpm install
    API_BASEURL={{live_api}} pnpm scope:client dev

alias bfl := build-frontend-live
[group('frontend')]
[doc('Build the frontend against the live API and preview it')]
build-frontend-live:
    pnpm install
    API_BASEURL={{live_api}} pnpm scope:client build
    pnpm scope:client preview

alias li := legacy-ids
[group('frontend')]
# Behind an HTTP proxy, Node's fetch needs NODE_USE_ENV_PROXY=1.
[doc('Record legacy software URL hashes -> ids (rerun before merging to main)')]
legacy-ids:
    pnpm install
    API_BASEURL={{live_api}} pnpm scope:client legacy-ids

alias sd := seed
[group('api')]
[doc('Add sample publishers, software and logs to the API (empty database expected)')]
seed:
    PASETO_TOKEN="$(just pt)" node seed/seed.mjs
