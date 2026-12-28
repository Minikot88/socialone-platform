import { describe, expect, it } from "vitest";
import { socialQuantityBounds } from "./social-quantity";

describe("social request quantity bounds", () => {
  it("uses the selected variant limits and step", () => {
    expect(
      socialQuantityBounds(
        { min_quantity: 10, max_quantity: 100, quantity_step: 10 },
        500,
      ),
    ).toEqual({
      min: 10,
      max: 100,
      step: 10,
    });
  });

  it("falls back to the service maximum and safe defaults", () => {
    expect(socialQuantityBounds(undefined, 250)).toEqual({
      min: 1,
      max: 250,
      step: 1,
    });
    expect(socialQuantityBounds({})).toEqual({
      min: 1,
      max: undefined,
      step: 1,
    });
  });
});
