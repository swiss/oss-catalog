// @ts-check
import { defineConfig } from "astro/config";
import dotenv from "dotenv";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
// Frozen: hash-based detail URLs from before #32 -> software ids. Never regenerate or edit;
// the generator is in git history, see openspec/changes/archive/2026-12-17-stable-software-ids.
import legacyIds from "./src/data/legacy-software-ids.json" with { type: "json" };

// Load environment variables from client/.env, then the repo-root .env
// (shared with the crawler, e.g. GITHUB_TOKEN). Existing values win.
dotenv.config({ path: [".env", "../.env"], quiet: true });

const locales = /** @type {const} */ (["en", "de", "fr", "it"]);

// Old detail URLs used a hash of the repository URL; keep shared links working.
const legacyRedirects = Object.fromEntries(
  Object.entries(legacyIds).flatMap(([hash, id]) => [
    [`/softwares/${hash}`, `/softwares/${id}`],
    ...locales.map((l) => [`/${l}/softwares/${hash}`, `/${l}/softwares/${id}`]),
  ]),
);

// https://astro.build/config
export default defineConfig({
  site: process.env.SITE_URL || "https://www.opensource.admin.ch",
  i18n: {
    locales: [...locales],
    defaultLocale: "de",
    fallback: {
      fr: "de",
      en: "de",
      it: "de",
    },

    routing: {
      prefixDefaultLocale: true,
    },
  },
  redirects: legacyRedirects,
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
