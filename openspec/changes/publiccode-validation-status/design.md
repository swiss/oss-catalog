# Design

## Context

- The client is a static Astro build (GitHub Pages). `.github/workflows/build.yaml` rebuilds it every 6 hours (`42 */6 * * *`) against the public API; a crawl does not trigger a rebuild.
- `client/src/lib/software.ts` loads `/software` once per build (active software only) and follows `links.next`. Detail pages exist only for these.
- The crawler (`italia/publiccode-crawler`, image `aad6661f`) posts one log message per repository and crawl. The message holds several lines, for example:
  ```
  [https://github.com/org/repo] publiccode.yml found at https://raw.githubusercontent.com/org/repo/HEAD/publiccode.yml
  [org/repo] BAD publiccode.yml: publiccode.yml:12:3: error: description.en.shortDescription: required
  publiccode.yml:20:1: warning: legal.license: ...
  [org/repo] activity index in the last 60 days: 0.4
  ```
  The `[...]` prefix of `GOOD`/`BAD`/`not found` lines is the repository name (`owner/repo`, GitLab `group/.../repo`), not a URL. The log is attached to the software (`entity`) when it already exists, otherwise it is unattached (first crawl of an invalid file).
- `GET /logs` is public, returns newest first, supports `from=<RFC 3339>` and cursor pagination.

## Goals / Non-Goals

**Goals:**
- One log sweep per build feeds both the error page and the detail page warning.
- The log parsing is a pure function covered by unit tests with real crawler messages.

**Non-Goals:**
- Client-side (runtime) fetching; everything is rendered at build time.
- Showing GOOD or not-found repositories, or a crawler history.
- Reacting to what the API stores for invalid files of existing software.

## Decisions

**Data source: `GET /logs?from=<now − 7 days>` with full pagination, filtered locally.**
Alternatives: one request per software to `/software/{id}/logs` (N+1 requests, misses first-crawl logs without `entity`); the API's `search` parameter (not verified for v1.3.0, and we need GOOD and not-found lines too to know a repository was fixed). The 7-day window is a constant in the loader; it must cover at least one full crawl. Use the same `API_BASEURL` and `links.next` handling as `software.ts`, and memoize the result per build like `getSoftwares()`.

**Key by repository name from the log line, not by `entity`.**
Covers unattached first-crawl logs and keeps one code path. Walking logs newest first, the first `GOOD`/`BAD`/`not found` line seen per lowercased name is the latest result; later ones are ignored.

**Parsing rules.**
- A result line matches `^\[(?<name>[^\]]+)\] (GOOD publiccode\.yml|BAD publiccode\.yml: (?<rest>.*)|publiccode\.yml not found)`.
- For `BAD`, the parser output is `rest` plus the following lines up to the next line starting with `[`. Each line matching `publiccode.yml:<line>:<col>: <level>: <msg>` becomes `{ line, level, message }`; any other non-empty line is kept as `{ level: "error", message: <line> }` (e.g. URL/organisation mismatch errors).
- The crawl date is the log's `createdAt`.

**Repository URL.**
First the matching catalog software's `url` (path of the URL, without leading `/` and `.git`, lowercased, equals the name). Else the `[<url>] publiccode.yml found at` line in the same message whose path matches the name. Else no URL. Line links reuse `getPubliccodeYmlUrl()` from `lib/repoUrl.ts` plus `#L<line>`; other hosts get no link.

**Module layout.**
`client/src/lib/publiccodeStatus.ts` exports `parseCrawlLogs(logs)` (pure, tested) and `getInvalidRepositories()` (fetch + parse + match against `getSoftwares()`), returning `{ name, key, url?, listed, crawledAt, messages[] }` (the detail page link is built from `hashUrl(url)` when `listed`). The detail page calls `hasInvalidPubliccode(url)`, which matches by the same lowercased repository key.

**Pages and UI.** Route `/<locale>/publiccode-status` (`pages/[locale]/publiccode-status.astro`) plus root redirect `pages/publiccode-status.astro` via `LocaleRedirect`, as `oss-tools` does. Swiss design system components:
- Page header: the `section bg--secondary-50` / `section__title` header used on the oss-tools page.
- Scope and update-interval text: plain paragraph in `section--default`.
- Error list: design system table styles (`.table`), columns repository (link, plus a link to the detail page when listed), crawl date, messages (list; severity shown as text "Error"/"Warning" with `Badge` if its markup fits, otherwise plain text).
- Empty state: `Notification` (`notification--info`).
- Detail page warning: `Notification` (`notification--warning`) above the software title, non-dismissible, with a link to the error page. Markup copied from `Notification.vue` in swiss/designsystem.
- Footer: an extra `footer__link` item in the existing `footer-navigation` list in `Layout.astro`.

**Dates** formatted with `Intl.DateTimeFormat(lang)` (date and time; crawls can run more than once a day).

**Seed.** Log messages change to the real format (`[owner/repo] GOOD publiccode.yml`, preceded by the `found at` line). Add one listed software with an older GOOD and a newer BAD log, and one repository with only an unattached BAD log (posted to `/logs`), so both features show up locally after `just seed`.

## Risks / Trade-offs

- [Crawler changes its message format → page silently empty] → Parser tests use verbatim crawler messages; the crawler image is pinned in `compose.yml`, so check the format when bumping it.
- [Crawler runs less often than weekly → invalid repositories drop out of the window] → Window is one constant; raise it if the crawl schedule is longer.
- [Large log volume slows the build] → Window bounds it to roughly (repositories × crawls per week) messages; acceptable for a 6-hourly build.
- [Up to 6 hours of delay after a crawl] → Stated on the page; operators can trigger `build.yaml` manually (`workflow_dispatch`) after a fix.
- [`/logs` fails during the build] → Only the error page fails the build (requirement "Logs unavailable"). The detail-page warning is best-effort: `hasInvalidPubliccode()` treats a failure as "no warning", so a log outage does not block catalogue updates. The failure is not memoized, so the error page still retries and fails.
- [Errors are public] → They come from the already public API logs; no new data is exposed.

## Open Questions

- Exact crawl frequency in production, to confirm the 7-day window.
