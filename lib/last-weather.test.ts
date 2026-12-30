import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { WeatherResponse } from "./forecast";
import { loadForecast } from "./last-weather";
import { exampleSettings } from "./system";

const weather = (sun: number): WeatherResponse => {
  const time = Array.from({ length: 8 * 24 + 1 }, (_, i) =>
    new Date(Date.parse("2026-12-30T00:00Z") + i * 3_600_000).toISOString().slice(0, 16));
  const same = (value: number) => time.map(() => value);
  return { timezone: "Europe/Lisbon", hourly: {
    time, global_tilted_irradiance: same(sun), temperature_2m: same(15), wind_speed_10m: same(2),
  } };
};

type Row = { responses: Record<string, WeatherResponse>; fetched_at: string };
let row: Row | null;
const supabase = {
  from: () => ({
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }) }),
    upsert: async (next: Row) => { row = next; return { error: null }; },
  }),
} as never;
const load = (time: string, settings = exampleSettings) => loadForecast(supabase, "u", settings, new Date(time));
const service = vi.fn();

beforeEach(() => {
  row = null;
  service.mockReset().mockImplementation(async () => Response.json(weather(500)));
  vi.stubGlobal("fetch", service);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("asks the weather service again only after half an hour", async () => {
  await load("2026-12-30T10:00Z");
  await load("2026-12-30T10:29Z");
  expect(service).toHaveBeenCalledTimes(1);
  await load("2026-12-30T10:31Z");
  expect(service).toHaveBeenCalledTimes(2);
});

it("shows the last good forecast when refused, without days that have passed", async () => {
  const first = await load("2026-12-30T10:00Z");
  service.mockImplementation(async () => new Response("", { status: 429 }));
  const later = await load("2026-12-31T10:00Z");
  expect(first.savedAt).toBeNull();
  expect(later.savedAt).toEqual(new Date("2026-12-30T10:00Z"));
  expect(later.days[0]).toEqual(first.days[1]);
  expect(row!.fetched_at).toBe("2026-12-30T10:00:00.000Z");
});

it("doesn't use weather for an old location, or from too long ago", async () => {
  await load("2026-12-30T10:00Z");
  service.mockImplementation(async () => new Response("", { status: 429 }));
  await expect(load("2026-12-30T10:01Z", { ...exampleSettings, latitude: 41 })).rejects.toThrow("429");
  await expect(load("2027-01-20T10:00Z")).rejects.toThrow();
});
