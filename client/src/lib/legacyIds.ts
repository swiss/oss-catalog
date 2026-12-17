import { hashUrl } from "../utils/hash.ts";

/** Legacy detail URL hash -> software id. */
export type LegacyIds = Record<string, string>;

/**
 * Adds the hash of each software's current URL; never removes or changes an entry,
 * so links shared before a repository moved keep working.
 */
export function mergeLegacyIds(
  existing: LegacyIds,
  softwares: { id: string; url: string }[],
): LegacyIds {
  const merged = { ...existing };
  for (const { id, url } of softwares) {
    const hash = hashUrl(url);
    if (merged[hash] && merged[hash] !== id)
      throw new Error(`Hash collision for ${hash}: ${merged[hash]} and ${id}`);
    merged[hash] = id;
  }
  return Object.fromEntries(Object.entries(merged).sort(([a], [b]) => a.localeCompare(b)));
}
