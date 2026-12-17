import { type Lang, resolveLanguage } from "@/i18n/utils";
import type { Area } from "@/lib/bestPractices";

// One download per build: every page and route calls this.
// shortcut: `astro dev` keeps the first result until restart, fine while the data changes only via the crawler.
let softwares: Promise<Software[]> | undefined;

export function getSoftwares(): Promise<Software[]> {
  return (softwares ??= fetchSoftwares().catch((error) => {
    softwares = undefined; // retry on the next call instead of caching the failure
    throw error;
  }));
}

async function fetchSoftwares(): Promise<Software[]> {
  const apiBaseUrl = import.meta.env.API_BASEURL || "http://localhost:3000/v1";
  const softwares: Software[] = [];
  // The API caps the page size, so follow links.next (a query string like "?page[after]=...").
  let next: string | null = "?page[size]=10000";
  while (next) {
    const response: Response = await fetch(`${apiBaseUrl}/software${next}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data: { data?: Software[]; links?: { next?: string | null } } =
      await response.json();
    softwares.push(...(data.data ?? []));
    next = data.links?.next ?? null;
  }
  return softwares;
}

export type Software = {
  id: string;
  name: string;
  url: string;
  categories: string[];
  developmentStatus: string;
  softwareType: string;
  description: string;
  legal: {
    license: string;
  };
  publiccodeYml: string;
  publiccode: PubliccodeYml;
};

/** Catalog page entry: the raw yml is dropped because island props are written into the page. */
export type CatalogSoftware = Omit<Software, "publiccodeYml"> & {
  completeAreas?: Area[];
};

export type PubliccodeYml = {
  publiccodeYmlVersion?: string;
  name: string;
  applicationSuite?: string;
  url?: string;
  landingURL?: string;
  isBasedOn?: string | string[];
  softwareVersion?: string;
  releaseDate?: string;
  logo?: string;
  monochromeLogo?: string;
  inputTypes?: string[];
  outputTypes?: string[];
  platforms?: string[];
  categories?: string[];
  usedBy?: string[];
  fundedBy?: FundingSource[];
  roadmap?: string;
  developmentStatus?: string;
  softwareType?: string;
  supports?: string[];
  organisation?: {
    uri?: string;
    name?: string;
  };
  intendedAudience?: {
    countries?: string[];
    unsupportedCountries?: string[];
    scope?: string[];
  };
  description?: Record<string, LocalizedDescription>;
  legal?: {
    license?: string;
    mainCopyrightOwner?: string;
    repoOwner?: string;
    authorsFile?: string;
  };
  maintenance?: {
    type?: string;
    contractors?: Contractor[];
    contacts?: Contact[];
  };
  localisation?: {
    localisationReady?: boolean;
    availableLanguages?: string[];
  };
  dependsOn?: {
    open?: Dependency[];
    proprietary?: Dependency[];
    hardware?: Dependency[];
  };
};

export type LocalizedDescription = {
  localisedName?: string;
  genericName?: string;
  shortDescription?: string;
  longDescription?: string;
  documentation?: string;
  apiDocumentation?: string;
  features?: string[];
  screenshots?: string[];
  videos?: string[];
  awards?: string[];
};

export type FundingSource = {
  name: string;
  uri?: string;
};

export type Contact = {
  name: string;
  email?: string;
  phone?: string;
  affiliation?: string;
};

export type Contractor = {
  name: string;
  website?: string;
  until?: string;
};

export type Dependency = {
  name: string;
  optional?: boolean;
  version?: string;
  versionMax?: string;
  versionMin?: string;
};

/** Description in the page language, falling back like the detail page (e.g. "en" only, or "de-CH"). */
export function getDescription(
  publiccode: PubliccodeYml | undefined,
  lang: Lang,
): LocalizedDescription | undefined {
  const descriptions = publiccode?.description ?? {};
  const key = resolveLanguage(lang, Object.keys(descriptions));
  return key ? descriptions[key] : undefined;
}
