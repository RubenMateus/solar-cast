import { describe, expect, it } from "vitest";
import { bestHours, dayAdvice, dayRating } from "./advice";
import type { DayForecast } from "./forecast";

const day = (kwhFrom8: number[]): DayForecast => ({
  date: "2026-07-01",
  kwh: kwhFrom8.reduce((a, b) => a + b, 0),
  hours: kwhFrom8.map((kwh, i) => ({ hour: 8 + i, kwh, temperature: 20 })),
  weather: "clear",
});
const span = (kwh: number[]) => bestHours(day(kwh).hours).map((h) => h.hour);

describe("dayRating", () => {
  it.each([[4, "great"], [3.9, "good"], [2, "good"], [1.9, "fair"], [1, "fair"], [0.9, "poor"], [0, "poor"]])(
    "calls %f kWh per kWp %s",
    (perKw, rating) => {
      expect(dayRating(perKw, 1)).toBe(rating);
      expect(dayRating(perKw * 8, 8)).toBe(rating);
    },
  );
});

describe("bestHours", () => {
  it("takes the hours close to the peak", () => {
    expect(span([0.2, 0.8, 1.6, 2, 1.9, 1.5, 0.7])).toEqual([10, 11, 12, 13]);
  });
  it("stops at a cloudy gap", () => {
    expect(span([1.8, 0.5, 1.9, 2, 0.4])).toEqual([10, 11]);
  });
  it("adds the better neighbour to a lone peak", () => {
    expect(span([0.1, 0.5, 2, 0.9])).toEqual([10, 11]);
    expect(span([0.1, 0.9, 2, 0.5])).toEqual([9, 10]);
  });
  it("stays inside the day", () => {
    expect(span([0.1, 2])).toEqual([8, 9]);
    expect(span([2, 0.1])).toEqual([8, 9]);
  });
  it("finds nothing without production", () => {
    expect(span([0, 0, 0])).toEqual([]);
    expect(span([])).toEqual([]);
  });
});

describe("dayAdvice", () => {
  const sunny = day([0.2, 0.8, 1.6, 2, 1.9, 1.5, 0.7]);

  it.each([[null, "ahead"], [9, "ahead"], [10, "now"], [13, "now"], [14, "over"]] as const)(
    "at hour %s the best hours are %s",
    (hour, timing) => expect(dayAdvice(sunny, hour)).toMatchObject({ from: 10, to: 14, timing }),
  );
  it.each([[2.5, "several"], [1.5, "one"], [0.4, "part"], [0.3, "little"]])(
    "at %f kW there is enough for %s",
    (kw, capacity) => expect(dayAdvice(day([kw, kw]), null)).toMatchObject({ kw, capacity }),
  );
  it("has no advice without production", () => {
    expect(dayAdvice(day([0, 0]), null)).toBeNull();
  });
});
