import { describe, expect, it } from "vitest";
import { hashUrl } from "@/utils/hash";
import { mergeLegacyIds } from "./legacyIds";

const oldUrl = "https://github.com/org/repo";
const newUrl = "https://github.com/new-org/repo";

describe("mergeLegacyIds", () => {
  it("adds the hash of each current URL", () => {
    expect(mergeLegacyIds({}, [{ id: "a", url: oldUrl }])).toEqual({ [hashUrl(oldUrl)]: "a" });
  });

  it("keeps old entries when the repository moved", () => {
    const merged = mergeLegacyIds({ [hashUrl(oldUrl)]: "a" }, [{ id: "a", url: newUrl }]);
    expect(merged).toEqual({ [hashUrl(oldUrl)]: "a", [hashUrl(newUrl)]: "a" });
  });

  it("fails on a hash mapped to another id", () => {
    expect(() => mergeLegacyIds({ [hashUrl(oldUrl)]: "a" }, [{ id: "b", url: oldUrl }])).toThrow(
      /collision.*a and b/,
    );
  });
});
