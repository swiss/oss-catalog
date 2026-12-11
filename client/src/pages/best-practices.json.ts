import type { APIRoute } from "astro";
import { getBestPractices, type PreviousLevel } from "@/lib/bestPractices";

/** Last checked level per software URL; the next build falls back to it when GitHub data is missing. */
export const GET: APIRoute = async () => {
  const levels: Record<string, PreviousLevel> = {};
  for (const [url, { level, checkedAt }] of await getBestPractices()) {
    if (checkedAt) levels[url] = { level, checkedAt };
  }
  return Response.json(levels);
};
