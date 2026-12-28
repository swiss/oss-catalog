import { atom } from "nanostores";
import {
  findOrganisation,
  getOrganisationKind,
  isKnownCanton,
  isKnownMunicipality,
} from "@/lib/organisations";
import { parsePage } from "@/lib/pagination";

export type OrganisationType = "all" | "bund" | "cantons" | "municipalities";

export const selectedOrganisations = atom<string[]>([]);
export const selectedCantons = atom<string[]>([]);
export const selectedMunicipalities = atom<string[]>([]);
export const searchTerm = atom<string>("");
export const organisationType = atom<OrganisationType>("all");
/** Requested page; can be above the last page of the current results. */
export const currentPage = atom<number>(1);

const ALLOWED_TYPES: OrganisationType[] = [
  "all",
  "bund",
  "cantons",
  "municipalities",
];

function isOrganisationType(value: string): value is OrganisationType {
  return ALLOWED_TYPES.includes(value as OrganisationType);
}

/** Selection store, URL parameter and accepted URIs per organisation type. */
export const SELECTIONS = {
  bund: {
    store: selectedOrganisations,
    param: "organisations",
    isValid: (uri: string) =>
      !!findOrganisation(uri) && getOrganisationKind(uri) === "bund",
  },
  cantons: { store: selectedCantons, param: "cantons", isValid: isKnownCanton },
  municipalities: {
    store: selectedMunicipalities,
    param: "municipalities",
    isValid: isKnownMunicipality,
  },
};

// "all" has no selection of its own; nothing ever writes to this store.
const noSelection = atom<string[]>([]);

export function selectionStore(type: OrganisationType) {
  return type === "all" ? noSelection : SELECTIONS[type].store;
}

/** Keeps only the selection that belongs to the given type. */
export function clearSelectionsForType(type: OrganisationType) {
  const kept = selectionStore(type);
  for (const { store } of Object.values(SELECTIONS)) {
    if (store !== kept) store.set([]);
  }
}

/** sessionStorage key of the last overview URL including its filter query. */
export const OVERVIEW_URL_KEY = "overviewUrl";

let filtersAppliedFromUrl = false;

export function applyFiltersFromUrl() {
  if (filtersAppliedFromUrl || typeof window === "undefined") return;
  filtersAppliedFromUrl = true;

  const params = new URLSearchParams(window.location.search);

  // Older links selected federal organisations without a type.
  const type =
    params.get("type") ?? (params.has("organisations") ? "bund" : null);
  organisationType.set(type && isOrganisationType(type) ? type : "all");

  for (const { store, param, isValid } of Object.values(SELECTIONS)) {
    store.set(params.getAll(param).filter(isValid));
  }

  searchTerm.set(params.get("q") ?? "");
  currentPage.set(parsePage(params.get("page") ?? "") ?? 1);

  clearSelectionsForType(organisationType.get());
}

function buildUrlParams(): URLSearchParams {
  const params = new URLSearchParams();
  const type = organisationType.get();

  if (type !== "all") {
    params.set("type", type);
  }

  for (const { store, param } of Object.values(SELECTIONS)) {
    store.get().forEach((uri) => params.append(param, uri));
  }

  const q = searchTerm.get();
  if (q) {
    params.set("q", q);
  }

  const page = currentPage.get();
  if (page > 1) {
    params.set("page", String(page));
  }

  return params;
}

function updateUrl() {
  const query = buildUrlParams().toString();
  const newUrl = query
    ? `${window.location.pathname}?${query}`
    : window.location.pathname;
  window.history.replaceState(null, "", newUrl);
  try {
    sessionStorage.setItem(OVERVIEW_URL_KEY, newUrl);
  } catch {
    // Storage can be unavailable (e.g. blocked); "back" then drops the filters.
  }
}

// A single user action can change several atoms (e.g. switching the
// organisation type also clears the opposite selection). Coalescing into a
// microtask keeps that a single history entry rewrite.
let updateScheduled = false;

function scheduleUrlUpdate() {
  if (updateScheduled) return;
  updateScheduled = true;
  queueMicrotask(() => {
    updateScheduled = false;
    updateUrl();
  });
}

let urlSyncInitialised = false;

// The subscriptions intentionally live for the lifetime of the page: the atoms
// are module singletons and every navigation is a full page load.
export function syncFiltersToUrl() {
  if (urlSyncInitialised || typeof window === "undefined") return;
  urlSyncInitialised = true;

  const filters = [
    organisationType,
    searchTerm,
    ...Object.values(SELECTIONS).map(({ store }) => store),
  ];
  for (const filter of filters) {
    filter.subscribe(scheduleUrlUpdate);
    // listen, unlike subscribe, skips the initial value: a page from the URL stays.
    filter.listen(() => currentPage.set(1));
  }
  currentPage.subscribe(scheduleUrlUpdate);
}
