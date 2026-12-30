import { describe, expect, it } from "vitest";
import { buildForecast, combineSections, forecastUrl, hourOutput, localNow, type SolarSystem } from "./forecast";

const system: SolarSystem = {
  peakKw: 4, azimuth: 180, tilt: 15, efficiency: 0.85, inverterKw: 5,
  latitude: 38.72, longitude: -9.14,
};

describe("hourOutput", () => {
  it("gives rated power times efficiency when the cells are at 25°C", () => {
    // Still air: 1000 / 25 = 40° of heating, so -15°C air puts cells at 25°C.
    expect(hourOutput(system, 1000, -15, 0)).toBeCloseTo(3.4);
  });
  it("loses output when the cells get hot", () => {
    // 25°C air gives 65°C cells: 40 × 0.35% = 14% less.
    expect(hourOutput(system, 1000, 25, 0)).toBeCloseTo(3.4 * 0.86);
  });
  it("is capped by the inverter", () => {
    expect(hourOutput({ ...system, inverterKw: 2 }, 1000, 0, 0)).toBe(2);
  });
  it("is zero without sun", () => {
    expect(hourOutput(system, 0, 10, 3)).toBe(0);
  });
});

describe("forecastUrl", () => {
  it.each([[180, "0"], [90, "-90"], [270, "90"], [0, "-180"]])(
    "turns compass %i° into Open-Meteo's south-based azimuth",
    (compass, expected) => {
      const url = new URL(forecastUrl({ ...system, azimuth: compass }));
      expect(url.searchParams.get("azimuth")).toBe(expected);
    },
  );
});

function response(time: string[], sun: (number | null)[], codes?: (number | null)[]) {
  return {
    timezone: "Europe/Lisbon",
    hourly: {
      time,
      global_tilted_irradiance: sun,
      temperature_2m: time.map(() => 10),
      wind_speed_10m: time.map(() => 2),
      weather_code: codes,
    },
  };
}

describe("buildForecast", () => {
  it("labels each value with the hour it covers, and totals the day", () => {
    const [day] = buildForecast(system, response(["2026-06-01T12:00", "2026-06-01T13:00"], [500, 600]));
    expect(day.hours.map((h) => h.hour)).toEqual([11, 12]);
    expect(day.kwh).toBeCloseTo(day.hours[0].kwh + day.hours[1].kwh);
  });
  it("counts midnight's value towards the day before", () => {
    const days = buildForecast(system, response(["2026-06-30T23:00", "2026-07-01T00:00", "2026-07-01T01:00"], [0, 0, 0]));
    expect(days.map((d) => [d.date, d.hours.length])).toEqual([["2026-06-30", 2], ["2026-07-01", 1]]);
  });
  it("leaves out days with missing sunlight data instead of undercounting them", () => {
    const days = buildForecast(system, response(
      ["2026-06-01T12:00", "2026-06-02T12:00", "2026-06-02T13:00"], [500, 500, null]));
    expect(days.map((d) => d.date)).toEqual(["2026-06-01"]);
  });
});

describe("a day's weather", () => {
  const time = ["2026-06-01T01:00", "2026-06-01T02:00", "2026-06-01T12:00"];
  it("only counts hours with production", () => {
    const [day] = buildForecast(system, response(time, [0, 0, 500], [95, 95, 0]));
    expect(day.weather).toBe("clear");
  });
  it("is unknown when the service leaves it out", () => {
    const [day] = buildForecast(system, response(time, [0, 0, 500]));
    expect(day.weather).toBeNull();
    expect(day.kwh).toBeGreaterThan(0);
  });
});

describe("localNow", () => {
  it("uses the panels' time zone", () => {
    expect(localNow("Europe/Lisbon", new Date("2026-06-30T23:30:00Z"))).toEqual({ date: "2026-07-01", hour: 0 });
  });
});

describe("combineSections", () => {
  const day = (date: string, kwh: number[]) => ({
    date, weather: null, kwh: kwh.reduce((a, b) => a + b, 0),
    hours: kwh.map((k, i) => ({ hour: 11 + i, kwh: k, temperature: 10 })),
  });
  it("adds the sections hour by hour and caps the total at the inverter", () => {
    const [total] = combineSections([[day("2026-06-01", [2, 4])], [day("2026-06-01", [1, 3])]], 5);
    expect(total.hours.map((h) => h.kwh)).toEqual([3, 5]);
    expect(total.kwh).toBe(8);
  });
  it("leaves out days that one section has no forecast for", () => {
    const days = combineSections([[day("2026-06-01", [1]), day("2026-06-02", [1])], [day("2026-06-02", [1])]], 5);
    expect(days.map((d) => d.date)).toEqual(["2026-06-02"]);
  });
});
