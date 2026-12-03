import { describe, it, expect } from "vitest";
import { localize, ossTools } from "./ossTools";

describe("localize", () => {
  it("returns the value for the requested locale", () => {
    expect(localize({ de: "Hallo", fr: "Salut" }, "fr")).toEqual({
      text: "Salut",
      lang: "fr",
    });
  });

  it("falls back to German", () => {
    expect(localize({ de: "Hallo", en: "Hello" }, "it")).toEqual({
      text: "Hallo",
      lang: "de",
    });
  });

  it("returns undefined without a locale or German value", () => {
    expect(localize({ en: "Hello" }, "fr")).toBeUndefined();
    expect(localize(undefined, "fr")).toBeUndefined();
  });
});

describe("ossTools data", () => {
  it("has unique ids and a German title and BK link for every document", () => {
    const ids = ossTools.map((tool) => tool.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const tool of ossTools) {
      expect(tool.title.de).toBeTruthy();
      // without it the document drops off the page in locales lacking a BK link
      expect(tool.bk?.de).toBeTruthy();
    }
  });
});
