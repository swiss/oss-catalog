import { afterEach, beforeEach, expect, it, vi } from "vitest";

const replaceState = vi.fn();

// The stores are module singletons that read the URL once.
async function open(search: string) {
  vi.stubGlobal("window", {
    location: { pathname: "/de", search },
    history: { replaceState },
  });
  const filters = await import("./filters");
  filters.applyFiltersFromUrl();
  filters.syncFiltersToUrl();
  await Promise.resolve();
  return filters;
}

const currentUrl = () => replaceState.mock.lastCall?.[2];

beforeEach(() => {
  vi.resetModules();
  replaceState.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

it("keeps the page of a link with filters", async () => {
  const { currentPage } = await open("?type=bund&q=geo&page=2");
  expect(currentPage.get()).toBe(2);
  expect(currentUrl()).toBe("/de?type=bund&q=geo&page=2");
});

it("falls back to page 1 and leaves it out of the URL", async () => {
  const { currentPage } = await open("?page=abc");
  expect(currentPage.get()).toBe(1);
  expect(currentUrl()).toBe("/de");
});

it("writes a page change to the URL", async () => {
  const { currentPage } = await open("");
  currentPage.set(3);
  await Promise.resolve();
  expect(currentUrl()).toBe("/de?page=3");
});

it("goes back to page 1 when any filter changes", async () => {
  const f = await open("");
  const changes = [
    () => f.searchTerm.set("geo"),
    () => f.organisationType.set("cantons"),
    () => f.selectedCantons.set(["x"]),
    () => f.selectedOrganisations.set(["x"]),
    () => f.selectedMunicipalities.set(["x"]),
  ];
  for (const change of changes) {
    f.currentPage.set(4);
    change();
    expect(f.currentPage.get()).toBe(1);
  }
  await Promise.resolve();
  expect(currentUrl()).not.toContain("page=");
});
