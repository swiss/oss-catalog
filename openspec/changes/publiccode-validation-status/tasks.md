# Tasks

## 1. Log loading and parsing

- [ ] 1.1 Add `client/src/lib/publiccodeStatus.ts` with `parseCrawlLogs(logs)`: latest GOOD/BAD/not-found result per lowercased repository name, BAD parser output split into `{ line?, level, message }`, `found at` URL captured (see design "Parsing rules"); verify with `publiccodeStatus.test.ts` using verbatim crawler messages covering: fixed after error, broken after valid, unattached first-crawl BAD, removed after error (not found), multi-line errors with a warning, a non `publiccode.yml:` error line
- [ ] 1.2 Add `getInvalidRepositories()`: paginated `GET /logs?from=<now − 7 days>` (same `API_BASEURL`/`links.next` handling as `software.ts`, memoized per build, throws on HTTP error), matched against `getSoftwares()` for `url` and `softwareId`; verify with a test that mocks `fetch` for two pages and one failing response (build must fail)

## 2. Error page

- [ ] 2.1 Add i18n strings (title, intro with update interval and other missing-software reasons, empty state, column headers, severity labels, detail-page warning, footer label) to `locales.{de,fr,it,en}.json`; verify `pnpm scope:client build` has no missing-key fallbacks for the new keys
- [ ] 2.2 Copy `Notification.vue` (and `Badge.vue` if used) markup and table classes from swiss/designsystem, then add `pages/[locale]/publiccode-status.astro` (header, intro, `.table` list, links to repository line, detail page link, `notification--info` empty state) and `pages/publiccode-status.astro` (`LocaleRedirect`); verify the seeded data renders both invalid repositories and the empty state renders when there are none
- [ ] 2.3 Add the footer link to `Layout.astro` (`footer__link`, current locale, same tab); verify on a French page it opens `/fr/publiccode-status`

## 3. Detail page warning

- [ ] 3.1 In `pages/[locale]/softwares/[id].astro`, look up the software in `getInvalidRepositories()` and show a `notification--warning` with a link to the error page above the title; verify with the seed that the broken software shows it and a valid one does not

## 4. Seed data

- [ ] 4.1 Update `seed/seed.mjs` to post logs in the real crawler format (`found at` line + `[owner/repo] GOOD publiccode.yml`), add one listed software with an older GOOD and newer BAD log and one repository with only an unattached BAD log; verify `just stop-api && just start-api && just seed` followed by a client build shows both on the error page and the warning on the broken software
- [ ] 4.2 Update the "Sample data" section of `README.md` to mention the invalid samples; verify the described steps match 4.1

## 5. Integration

- [ ] 5.1 Run `pnpm scope:client test` and `pnpm scope:client build` against the seeded API; verify both pass and all four locales of the error page are generated
