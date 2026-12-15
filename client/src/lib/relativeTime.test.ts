import { describe, expect, it } from "vitest";
import { formatRelative, nextBuild } from "./relativeTime";

const min = 60_000;

describe("formatRelative", () => {
  it("uses minutes below one hour", () => {
    expect(formatRelative(-23 * min, "en")).toBe("23 minutes ago");
    expect(formatRelative(15 * min, "en")).toBe("in 15 minutes");
  });
  it("never shows zero", () => {
    expect(formatRelative(-10_000, "en")).toBe("1 minute ago");
  });
  it("uses whole hours from 60 minutes, singular and plural", () => {
    expect(formatRelative(-60 * min, "en")).toBe("1 hour ago");
    expect(formatRelative(-179 * min, "en")).toBe("2 hours ago");
    expect(formatRelative(22 * 60 * min, "de")).toBe("in 22 Stunden");
  });
});

describe("nextBuild", () => {
  it("returns the next :42 slot of a 6-hour UTC cycle", () => {
    expect(nextBuild(Date.parse("2026-12-15T07:00:00Z"))).toBe(
      Date.parse("2026-12-15T12:42:00Z"),
    );
    expect(nextBuild(Date.parse("2026-12-15T06:42:00Z"))).toBe(
      Date.parse("2026-12-15T12:42:00Z"),
    );
    expect(nextBuild(Date.parse("2026-12-15T23:00:00Z"))).toBe(
      Date.parse("2026-12-16T00:42:00Z"),
    );
  });
});
