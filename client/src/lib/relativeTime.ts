const MINUTE = 60_000;
const SIX_HOURS = 6 * 60 * MINUTE;
// matches the cron "42 */6 * * *" in .github/workflows/build.yaml
const BUILD_OFFSET = 42 * MINUTE;

/** Minutes below one hour, whole hours above; never "0 hours". */
export function formatRelative(ms: number, lang: string): string {
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "always" });
  const minutes = Math.max(1, Math.round(Math.abs(ms) / MINUTE));
  const sign = ms < 0 ? -1 : 1;
  return minutes < 60
    ? rtf.format(sign * minutes, "minute")
    : rtf.format(sign * Math.floor(minutes / 60), "hour");
}

/** Next scheduled build after `now` (UTC 00:42, 06:42, 12:42, 18:42). */
export function nextBuild(now: number): number {
  return (
    Math.floor((now - BUILD_OFFSET) / SIX_HOURS + 1) * SIX_HOURS + BUILD_OFFSET
  );
}
