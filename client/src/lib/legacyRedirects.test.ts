import { describe, expect, it } from "vitest";
import config from "../../astro.config.mjs";
import legacyIds from "@/data/legacy-software-ids.json";

describe("legacy redirects", () => {
  it("redirects every legacy hash, with and without locale, to the id URL", () => {
    const entries = Object.entries(legacyIds);
    expect(entries.length).toBeGreaterThan(0);
    for (const [hash, id] of entries) {
      expect(config.redirects?.[`/softwares/${hash}`]).toBe(`/softwares/${id}`);
      for (const locale of ["de", "fr", "it", "en"])
        expect(config.redirects?.[`/${locale}/softwares/${hash}`]).toBe(
          `/${locale}/softwares/${id}`,
        );
    }
  });
});
