// @ts-check
import { defineConfig } from "astro/config";
import dotenv from "dotenv";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

// Load environment variables from client/.env, then the repo-root .env
// (shared with the crawler, e.g. GITHUB_TOKEN). Existing values win.
dotenv.config({ path: [".env", "../.env"], quiet: true });

// https://astro.build/config
export default defineConfig({
  site: process.env.SITE_URL || "https://www.opensource.admin.ch",
  i18n: {
    locales: ["en", "de", "fr", "it"],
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
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
