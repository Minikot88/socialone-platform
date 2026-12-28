import { describe, expect, it } from "vitest";
import { legalRobots } from "./legal-robots";

describe("legal robots metadata", () => {
  it.each(["idle", "pending", "error"])(
    "keeps %s legal content out of search",
    (status) => {
      expect(legalRobots(status, 1)).toBe("noindex");
    },
  );

  it("keeps an empty successful legal response out of search", () => {
    expect(legalRobots("success", 0)).toBe("noindex");
  });

  it("allows indexing only when published legal sections loaded", () => {
    expect(legalRobots("success", 2)).toBeUndefined();
  });
});
