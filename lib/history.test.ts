import { describe, expect, it } from "vitest";
import { askAbout, difference, estimateSavings, joinHistory, parseProduction, summarise } from "./history";

describe("askAbout", () => {
  it("asks for today only once the day's total is nearly known", () => {
    expect(askAbout({ date: "2026-12-30", hour: 17 })).toBe("2026-12-30");
    expect(askAbout({ date: "2027-01-01", hour: 2 })).toBe("2026-12-31");
  });
});

describe("history", () => {
  const history = joinHistory(
    [{ day: "2026-12-29", kwh: 5 }, { day: "2026-12-30", kwh: 4 }, { day: "2026-12-31", kwh: 9 }],
    [{ day: "2026-12-28", kwh: 7 }, { day: "2026-12-30", kwh: 5 }, { day: "2026-12-29", kwh: 3.1 }],
  );

  it("joins both sides, newest first", () => {
    expect(history).toEqual([
      { day: "2026-12-31", forecast: 9, actual: null },
      { day: "2026-12-30", forecast: 4, actual: 5 },
      { day: "2026-12-29", forecast: 5, actual: 3.1 },
      { day: "2026-12-28", forecast: null, actual: 7 },
    ]);
  });
  it("only totals the days that have both numbers", () => {
    expect(summarise(history)).toEqual({ days: 2, forecast: 9, actual: 8.1, percent: -10 });
  });
  it("has nothing to compare without a forecast", () => {
    expect(difference(0, 1)).toBeNull();
    expect(Object.is(difference(1000, 999), 0)).toBe(true);
  });
});

describe("estimateSavings", () => {
  const history = joinHistory(
    [{ day: "2026-12-29", kwh: 5 }, { day: "2026-12-30", kwh: 4 }],
    [{ day: "2026-12-28", kwh: 6 }, { day: "2026-12-29", kwh: 4 }],
  );

  it("values every day with a real total, with or without a forecast", () => {
    expect(estimateSavings(history, { importPrice: 0.25, exportPrice: 0.05 })).toEqual({ days: 2, kwh: 10, allUsed: 2.5, allSold: 0.5 });
  });
  it("tells a price of zero from a missing one", () => {
    expect(estimateSavings(history, { importPrice: null, exportPrice: 0 })).toMatchObject({ allUsed: null, allSold: 0 });
  });
});

describe("parseProduction", () => {
  const parse = (day: unknown, kwh: unknown) => parseProduction({ day, kwh }, "2026-12-30", 3.21);

  it("accepts today, a decimal comma and zero", () => {
    expect(parse("2026-12-30", " 4,7 ")).toEqual({ day: "2026-12-30", kwh: 4.7 });
    expect(parse("2026-10-01", "0")).toEqual({ day: "2026-10-01", kwh: 0 });
  });
  it.each([["2026-12-31", "future"], ["2026-09-30", "tooOld"], ["2026-02-30", "day"], ["", "day"], [null, "day"]])("refuses the day %s", (day, problem) => {
    expect(parse(day, "4")).toEqual({ errors: { day: problem } });
  });
  it.each([["", "kwh"], ["-1", "kwh"], ["abc", "kwh"], ["4700", "tooMuch"], ["Infinity", "tooMuch"], [null, "kwh"]])("refuses the total %s", (kwh, problem) => {
    expect(parse("2026-12-29", kwh)).toEqual({ errors: { kwh: problem } });
  });
});
