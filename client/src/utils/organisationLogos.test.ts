import { expect, it } from "vitest";
import { findOrganisation } from "@/lib/organisations";
import { organisationLogos } from "./organisationLogos";

it("only has logos for URIs in organisations.json", () => {
  for (const uri of Object.keys(organisationLogos)) {
    expect(findOrganisation(uri), uri).toBeDefined();
  }
});
