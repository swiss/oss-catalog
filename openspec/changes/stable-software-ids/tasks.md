# Tasks

## 1. Legacy ID map

- [ ] 1.1 Add `client/scripts/generate-legacy-ids.ts` (Decision 2): fetch all software with pagination, compute hashes with `hashUrl` from `src/utils/hash.ts`, merge append-only into `client/src/data/legacy-software-ids.json` with sorted keys, and exit non-zero on a hash mapped to a different UUID without writing. Verify by running it twice: the second run leaves no diff.
- [ ] 1.2 Extract the merge step into a pure function and add a vitest test covering: new entries added, existing entries kept when the URL changed, and collision throws. Verify with `pnpm scope:client test`.
- [ ] 1.3 Add the `legacy-ids` script to `client/package.json` and a `just legacy-ids` recipe (live API by default) in the frontend group. Verify `just legacy-ids` regenerates the file.
- [ ] 1.4 Generate the map against the live API and commit `legacy-software-ids.json`. Verify that its entry count is at least the current software count.

## 2. ID-based routes and redirects

- [ ] 2.1 Switch `params.id` to `software.id` in `client/src/pages/[locale]/softwares/[id].astro` and `client/src/pages/softwares/[...id].astro`. Verify that the build output contains `dist/de/softwares/<uuid>/index.html`.
- [ ] 2.2 In `client/astro.config.mjs`, build `redirects` from the JSON for `/<locale>/softwares/<hash>` (each locale) and `/softwares/<hash>` (Decision 3). Verify that the build output has redirect pages for a known hash pointing to the UUID URL.
- [ ] 2.3 Check the generated redirect HTML for a canonical link to the UUID URL and `noindex`, and make sure the build reports no route conflicts with the `[id]` routes. If either check fails, switch to the `getStaticPaths` alternative from Decision 3 and recheck.

## 3. Internal links

- [ ] 3.1 `client/src/components/SoftwareList.tsx`: build the detail URL from `s.id`. Verify the card link in the built catalog page.
- [ ] 3.2 `client/src/lib/publiccodeStatus.ts`: carry the matched software's `id` (`softwareId`) on listed invalid repositories, and update `publiccodeStatus.test.ts`. Verify with `pnpm scope:client test`.
- [ ] 3.3 `client/src/pages/[locale]/publiccode-status.astro`: link with `softwareId` instead of `hashUrl(repo.url)`. Verify the catalog entry link in the built status page.
- [ ] 3.4 Confirm that `hashUrl` is imported only by the script (`grep -rn hashUrl client/src` shows only `utils/hash.ts`), and that `pnpm scope:client typecheck` passes.

## 4. Integration check

- [ ] 4.1 Run `just build-frontend-live` and check in the preview: a UUID detail page renders, `/softwares/<uuid>` redirects to a locale, an old `/de/softwares/<hash>` and `/softwares/<hash>` land on the UUID page, and an unknown hash returns 404.

## Workflow follow-up

- Right before merging to `main` and deploying: run `just legacy-ids` against the live API and commit any diff in `legacy-software-ids.json`.
- Archive the change after review.
