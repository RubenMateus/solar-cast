import { describe, expect, it } from "vitest";
import { parseView, strength } from "./display";

describe("strength", () => {
  it.each([[85, 4], [84, 3], [60, 3], [59, 2], [33, 2], [32, 1], [0, 1]])(
    "puts %i%% of the best on step %i",
    (kwh, step) => expect(strength(kwh, 100)).toBe(step),
  );
  it("copes with a week without production", () => {
    expect(strength(0, 0)).toBe(1);
  });
});

describe("parseView", () => {
  it("falls back to the list", () => {
    expect(parseView("curve")).toBe("curve");
    expect(parseView(undefined)).toBe("list");
    expect(parseView("nonsense")).toBe("list");
  });
});
