import type { APIRoute } from "astro";
import { getBestPractices, type PreviousResult } from "@/lib/bestPractices";

/** Last checked criteria per software URL; the next build falls back to them when GitHub data is missing. */
export const GET: APIRoute = async () => {
  const results: Record<string, PreviousResult> = {};
  for (const [url, { criteria, checkedAt }] of await getBestPractices()) {
    if (checkedAt)
      results[url] = {
        checkedAt,
        criteria: Object.fromEntries(criteria.map((c) => [c.id, c.status])),
      };
  }
  return Response.json(results);
};
