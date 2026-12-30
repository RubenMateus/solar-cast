import { describe, expect, it } from "vitest";
import { DEFAULT_LAYOUT, drop, formatLayout, type Layout, only, parseLayout, place, placeInColumn, step } from "./layout";

describe("parseLayout", () => {
  it("reads back what was saved", () => {
    const layout: Layout = [["hours"], [], ["production", "summary", "week"]];
    expect(parseLayout(formatLayout(layout))).toEqual(layout);
  });
  it.each([undefined, "", "nonsense", "__", "a.b_c_d_e"])("uses the usual layout for %j", (value) => {
    expect(parseLayout(value)).toEqual(DEFAULT_LAYOUT);
  });
  it("shows every card exactly once", () => {
    expect(parseLayout("hours.hours_hours.toString_week")).toEqual([["hours", "summary"], [], ["week", "production"]]);
  });
});

it("leaves out cards that aren't shown", () => {
  expect(only(DEFAULT_LAYOUT, ["summary", "hours"])).toEqual([["summary"], ["hours"], []]);
});

it("places a card in another zone", () => {
  expect(place(DEFAULT_LAYOUT, "production", 0, 1)).toEqual([["summary", "production", "week"], ["hours"], []]);
});

it("places a card in the single column", () => {
  expect(placeInColumn(DEFAULT_LAYOUT, "production", 0)).toEqual([["production", "summary"], ["week"], ["hours"]]);
});

describe("drop", () => {
  it.each([[0, ["summary", "week"]], [1, ["summary", "week"]], [2, ["week", "summary"]]])("puts the first card in gap %i of its own column", (gap, expected) => {
    expect(drop(DEFAULT_LAYOUT, "summary", 0, gap, true)[0]).toEqual(expected);
  });
  it("puts a card in a gap of another zone", () => {
    expect(drop(DEFAULT_LAYOUT, "summary", 1, 1, true)).toEqual([["week"], ["hours", "summary"], ["production"]]);
  });
  it("counts the gaps of a phone's single column", () => {
    expect(drop(DEFAULT_LAYOUT, "summary", 1, 1, false).flat()).toEqual(["week", "hours", "summary", "production"]);
    expect(drop(DEFAULT_LAYOUT, "production", 1, 0, false).flat()).toEqual(["summary", "week", "production", "hours"]);
    expect(drop(DEFAULT_LAYOUT, "week", 1, 0, false)).toEqual(DEFAULT_LAYOUT);
  });
});

describe("step", () => {
  it("moves within a column", () => {
    expect(step(DEFAULT_LAYOUT, "week", -1, true)).toEqual([["week", "summary"], ["hours"], ["production"]]);
  });
  it("carries on into the next zone, also when it is empty", () => {
    expect(step(DEFAULT_LAYOUT, "week", 1, true)).toEqual([["summary"], ["week", "hours"], ["production"]]);
    expect(step([["summary", "week"], [], ["hours"]], "hours", -1, true)).toEqual([["summary", "week"], ["hours"], []]);
  });
  it("swaps neighbours on a phone", () => {
    expect(step(DEFAULT_LAYOUT, "week", 1, false)).toEqual([["summary", "hours"], ["week"], ["production"]]);
  });
  it("stops at both ends", () => {
    for (const columns of [true, false]) {
      expect(step(DEFAULT_LAYOUT, "summary", -1, columns)).toBeNull();
      expect(step(DEFAULT_LAYOUT, "production", 1, columns)).toBeNull();
    }
  });
});
