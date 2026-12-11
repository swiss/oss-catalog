import type { APIRoute } from "astro";
import { getSoftwares } from "@/lib/software";
import { getBestPractices, renderBadge } from "@/lib/bestPractices";
import { hashUrl } from "@/utils/hash";

export async function getStaticPaths() {
  const softwares = await getSoftwares();
  return softwares.map((software) => ({
    params: { id: hashUrl(software.url) },
    props: { url: software.url },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const level = (await getBestPractices()).get(props.url)?.level ?? "listed";
  return new Response(renderBadge(level), {
    headers: { "Content-Type": "image/svg+xml" },
  });
};
