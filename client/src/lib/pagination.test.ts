import { describe, expect, it } from "vitest";
import { paginate, parsePage } from "./pagination";

const items = Array.from({ length: 184 }, (_, i) => i);

describe("paginate", () => {
  it("returns the first page", () => {
    expect(paginate(items, 1)).toEqual({
      page: 1,
      totalPages: 8,
      items: items.slice(0, 24),
    });
  });

  it("returns the rest on the last page", () => {
    expect(paginate(items, 8).items).toEqual(items.slice(168));
  });

  it("limits the page to the last one", () => {
    expect(paginate(items, 99)).toEqual(paginate(items, 8));
  });

  it("has a single page for a full page or no items", () => {
    expect(paginate(items.slice(0, 24), 1).totalPages).toBe(1);
    expect(paginate([], 3)).toEqual({ page: 1, totalPages: 1, items: [] });
  });
});

describe("parsePage", () => {
  it("accepts positive integers", () => {
    expect(parsePage("3")).toBe(3);
    expect(parsePage(" 12 ")).toBe(12);
  });

  it.each(["0", "-1", "1.5", "abc", "", "9".repeat(400)])(
    "rejects %j",
    (value) => {
      expect(parsePage(value)).toBeUndefined();
    },
  );
});
