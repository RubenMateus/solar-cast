import { describe, expect, it } from "vitest";
import { axisTicks, parseView, strength } from "./display";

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

describe("axisTicks", () => {
  it.each([
    [1.61, [0, 0.5, 1, 1.5]],
    [0.12, [0, 0.05, 0.1]],
    [4.8, [0, 1, 2, 3, 4]],
    [9, [0, 2, 4, 6, 8]],
    [0, [0]],
  ])("splits %f into round steps", (max, ticks) => expect(axisTicks(max)).toEqual(ticks));
});
