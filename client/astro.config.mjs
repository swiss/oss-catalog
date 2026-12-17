// @ts-check
import { defineConfig } from "astro/config";
import dotenv from "dotenv";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import legacyIds from "./src/data/legacy-software-ids.json" with { type: "json" };

// Load environment variables from .env file
dotenv.config();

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
