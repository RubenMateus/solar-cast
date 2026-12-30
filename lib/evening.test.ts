import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { saveDueForecasts } from "./evening";

const DAY = "2026-12-31";
const home = (user_id: string, latitude: number) => ({
  user_id, day: DAY, place: "Home", latitude, longitude: -9, timezone: "Europe/Lisbon",
  inverter_kw: 5, battery_kwh: null, import_price: null, export_price: null,
  panel_sections: [{ name: "Roof", peak_kw: 1, azimuth: 180, tilt: 15, efficiency: 1 }],
});

const time = Array.from({ length: 49 }, (_, i) =>
  new Date(Date.parse("2026-12-30T00:00Z") + i * 3_600_000).toISOString().slice(0, 16));
// Sun for one hour a day, the one that ends at 13:00. At 25°C cells this makes the panels' full power.
const weather = { timezone: "Europe/Lisbon", hourly: {
  time,
  global_tilted_irradiance: time.map((t) => (t.endsWith("13:00") ? 1000 : 0)),
  temperature_2m: time.map(() => 25 - 1000 / 25),
  wind_speed_10m: time.map(() => 0),
} };

const rpc = vi.fn();
const supabase = { rpc } as never;
const saves = () => rpc.mock.calls.filter(([name]) => name === "save_daily_forecast").map(([, values]) => values);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-30T20:15Z") });
  vi.spyOn(console, "error").mockImplementation(() => {});
  // The weather service refuses the home at latitude 1.
  vi.stubGlobal("fetch", async (url: string) =>
    new URL(url).searchParams.get("latitude") === "1" ? new Response("", { status: 429 }) : Response.json(weather));
  rpc.mockReset();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const due = (...homes: object[]) =>
  rpc.mockImplementation(async (name: string) => ({ data: name === "homes_due_forecast" ? homes : null, error: null }));

it("saves the forecast for the day each home is due", async () => {
  due(home("ana", 38));
  expect(await saveDueForecasts(supabase, "token")).toEqual({ saved: 1, failed: 0 });
  expect(saves()).toEqual([{ token: "token", home: "ana", day: DAY, kwh: 1, best_from: 12, best_to: 14 }]);
});

it("carries on with the other homes when one fails", async () => {
  due(home("ana", 1), home("bruno", 38));
  expect(await saveDueForecasts(supabase, "token")).toEqual({ saved: 1, failed: 1 });
  expect(saves().map((s) => s.home)).toEqual(["bruno"]);
});

it("counts a day the weather service doesn't cover as failed", async () => {
  due({ ...home("ana", 38), day: "2027-02-01" });
  expect(await saveDueForecasts(supabase, "token")).toEqual({ saved: 0, failed: 1 });
  expect(saves()).toEqual([]);
});

it("stops when the database refuses the token", async () => {
  rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
  await expect(saveDueForecasts(supabase, "wrong")).rejects.toMatchObject({ code: "42501" });
});
