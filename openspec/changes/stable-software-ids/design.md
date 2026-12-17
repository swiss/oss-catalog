# Design

## Context

See proposal.md for the motivation. Current state:

- `client/src/utils/hash.ts` maps `software.url` to a 32-bit hash written in base36. It is used in both software routes, in `SoftwareList.tsx` and in `publiccode-status.astro`.
- The site is built statically with Astro and served from GitHub Pages, so there are no server-side redirects. Routes without a locale already redirect through `LocaleRedirect.astro` (JS language detection, with a `noscript` meta refresh fallback to `de`).
- The API returns `id` (a UUID), `url` and `aliases` for each software. `Software.id` is already in the client type.

## Goals / Non-Goals

**Goals:**
- Detail pages keyed by `software.id`.
- Every hash URL that was valid before the switch keeps working, including after the repository moves.
- Generating the map is repeatable, so it can be rerun right before merging to `main`.

**Non-Goals:**
- No redirects for hashes of aliases (decided during exploration: the frozen map covers repository moves exactly).
- No readable slugs such as `/softwares/github.com/org/repo`.
- No change to which software gets a page (inactive entries and entries whose crawl failed stay as they are).

## Decisions

### 1. Frozen map in `client/src/data/legacy-software-ids.json`
Format: a flat object `{ "<hash>": "<uuid>" }`, with keys sorted so diffs stay small. It sits next to `organisations.json` and `ossTools.json`, the existing committed data files.
- *Rejected: computing `hashUrl(software.url)` at build time.* Breaks when the URL changes, which is the problem we're solving.
- *Rejected: also hashing aliases at build time.* Depends on how the crawler fills `aliases` (unverified), and adds collision risk with every new entry.

### 2. Script in `client/scripts/generate-legacy-ids.ts`, run with plain `node`
Node 26 runs TypeScript directly, so there's no build step and no new dependency. The script:
1. Reads `API_BASEURL` (default: the live API, the same one `just build-frontend-live` uses) and fetches every software, following `links.next` the way `fetchSoftwares` in `lib/software.ts` does. It can't import `software.ts` because that file uses `import.meta.env` and the `@/` aliases, so it repeats the small fetch loop.
2. Computes hashes with `hashUrl` from `src/utils/hash.ts`, so they match the old URLs exactly.
3. Merges into the existing JSON using `mergeLegacyIds` (`src/lib/legacyIds.ts`, kept in `src/` so vitest covers it): adds missing hashes and never removes or changes entries. If a hash already maps to a different UUID, it exits non-zero before writing (spec: hash collision).
4. Writes the file with sorted keys.

It is exposed as `pnpm scope:client legacy-ids` (a `package.json` script) and a `just legacy-ids` recipe next to the other frontend recipes.

### 3. Redirects through Astro's `redirects` config
`astro.config.mjs` reads the JSON and, for each entry, adds `/<locale>/softwares/<hash>` → `/<locale>/softwares/<uuid>` for every locale, plus `/softwares/<hash>` → `/softwares/<uuid>`. The second one then goes through the existing locale redirect, so it takes two hops, but language detection stays in one place. In static output Astro emits a meta refresh HTML page for each redirect, so no page code is needed.
- If a UUID is no longer in the API, its target page doesn't exist and the user lands on the normal 404. Redirect generation doesn't need the API, which keeps the config synchronous.
- *Alternative, used if the check in tasks 2.3 fails:* extra entries with a `redirectTo` prop in the existing `getStaticPaths` of both software routes, rendered by a small redirect component modelled on `LocaleRedirect.astro`. Use it if Astro's redirect pages lack a canonical link or `noindex`, or if they clash with the dynamic `[id]` routes.

### 4. Routes and links by `id`
- `[locale]/softwares/[id].astro` and `softwares/[...id].astro`: `params.id = software.id`.
- `SoftwareList.tsx`: `${...}${s.id}`.
- `publiccode-status.astro`: links need the listed software's `id`. `invalidRepositories` in `publiccodeStatus.ts` currently maps `repoKey -> url`. Extend it to keep the matched software's `id` (as `softwareId`) on listed results, and widen the `Pick<Software, "url">` parameter to include `"id"`.
- After this, no page imports `hashUrl`; only the map tooling (`src/lib/legacyIds.ts` and the script) uses it.

### UI
No new UI elements. The links are plain anchors that already exist, so no Swiss design system component is added or changed.

## Risks / Trade-offs

- [The map isn't rerun before the release, so hash links shared in the meantime for newly added software 404] → Add a step to the release checklist in tasks.md. The impact is limited to software added between generating the map and the release.
- [UUIDs change after all, for example if the API database is reset] → The map goes stale and both URL forms break. That's out of our control; persistence of the API database is a prerequisite.
- [Astro redirect pages without a canonical link or `noindex`] → Check the build output (task 2.3), and switch to the alternative in Decision 3 if needed.
- [Two hops for `/softwares/<hash>`] → Acceptable. These are only legacy links.

## Migration Plan

1. Merge the change with a freshly generated map.
2. Right before merging to `main` and deploying: run `just legacy-ids` against the live API and commit any diff.
3. Rollback: revert the commit. The hash URLs come back as they were, and the UUID URLs stop working, which only matters once badges point at them.
