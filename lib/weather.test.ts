import { describe, expect, it } from "vitest";
import { mainWeather, weatherFromCode } from "./weather";

describe("weatherFromCode", () => {
  it.each([
    [0, "clear"], [1, "clear"], [2, "partly"], [3, "cloudy"], [48, "fog"], [51, "rain"],
    [67, "rain"], [75, "snow"], [82, "rain"], [86, "snow"], [95, "storm"], [99, "storm"],
  ])("reads code %i as %s", (code, expected) => {
    expect(weatherFromCode(code)).toBe(expected);
  });
  it("doesn't guess at unknown codes", () => {
    expect(weatherFromCode(42)).toBeNull();
  });
});

describe("mainWeather", () => {
  it("ignores one short shower on a sunny day", () => {
    expect(mainWeather(["clear", "clear", "rain", "clear"])).toBe("clear");
  });
  it("picks the worse one in a tie", () => {
    expect(mainWeather(["rain", "clear", "clear", "rain"])).toBe("rain");
  });
  it("has no answer without data", () => {
    expect(mainWeather([null, null])).toBeNull();
    expect(mainWeather([])).toBeNull();
  });
});
