import type { APIRoute } from "astro";
import { getSoftwares } from "@/lib/software";
import { AREAS, type Area, getBestPractices, renderBadge } from "@/lib/bestPractices";
import { hashUrl } from "@/utils/hash";

export async function getStaticPaths() {
  const softwares = await getSoftwares();
  return softwares.flatMap((software) =>
    AREAS.map((area) => ({
      params: { id: hashUrl(software.url), area },
      props: { url: software.url, area },
    })),
  );
}

export const GET: APIRoute = async ({ props }) => {
  const area = props.area as Area;
  const score = (await getBestPractices()).get(props.url)?.scores[area];
  return new Response(renderBadge(area, score), {
    headers: { "Content-Type": "image/svg+xml" },
  });
};
