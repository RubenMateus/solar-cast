import type { Settings } from "./settings";
import { mainWeather, weatherFromCode, type Weather } from "./weather";

export type SolarSystem = {
  /** Panel power in kWp. */
  peakKw: number;
  /** Compass direction the panels face: 0 north, 90 east, 180 south, 270 west. */
  azimuth: number;
  /** 0 flat, 90 vertical. */
  tilt: number;
  /** Share of output left after wiring, inverter and dirt losses, 0 to 1. */
  efficiency: number;
  inverterKw: number;
  latitude: number;
  longitude: number;
};

export type HourForecast = { hour: number; kwh: number; temperature: number | null };
export type DayForecast = { date: string; kwh: number; hours: HourForecast[]; weather: Weather | null };

export type WeatherResponse = {
  timezone: string;
  hourly: {
    time: string[];
    global_tilted_irradiance: (number | null)[];
    temperature_2m: (number | null)[];
    wind_speed_10m: (number | null)[];
    weather_code?: (number | null)[];
  };
};

export const DAYS_SHOWN = 7;

/** Average kW over an hour, which is also that hour's kWh. */
export function hourOutput(system: SolarSystem, sun: number, airTemp: number, wind: number): number {
  const cellTemp = airTemp + sun / (25 + 6.84 * wind);
  const kw = system.peakKw * (sun / 1000) * system.efficiency * (1 - 0.0035 * (cellTemp - 25));
  return Math.min(Math.max(kw, 0), system.inverterKw);
}

export function forecastUrl(system: SolarSystem): string {
  const base = process.env.OPEN_METEO_URL || "https://api.open-meteo.com/v1/forecast";
  const params = new URLSearchParams({
    latitude: String(system.latitude),
    longitude: String(system.longitude),
    hourly: "global_tilted_irradiance,temperature_2m,wind_speed_10m,weather_code",
    tilt: String(system.tilt),
    // Open-Meteo counts from south: -90 is east, 90 is west.
    azimuth: String(system.azimuth - 180),
    wind_speed_unit: "ms",
    timezone: "auto",
    // One spare day, so a response cached before midnight still fills the week.
    forecast_days: String(DAYS_SHOWN + 1),
  });
  return `${base}?${params}`;
}

/** "2026-07-01T00:00" becomes { date: "2026-06-30", hour: 23 }. */
function previousHour(time: string): { date: string; hour: number } {
  const start = new Date(Date.parse(`${time}Z`) - 3_600_000);
  return { date: start.toISOString().slice(0, 10), hour: start.getUTCHours() };
}

export function buildForecast(system: SolarSystem, weather: WeatherResponse): DayForecast[] {
  const { time, global_tilted_irradiance, temperature_2m, wind_speed_10m, weather_code } = weather.hourly;
  const days = new Map<string, DayForecast>();
  const skies = new Map<string, (Weather | null)[]>();
  const incomplete = new Set<string>();

  time.forEach((stamp, i) => {
    // Sunlight values are the average of the hour that ends at the timestamp.
    const { date, hour } = previousHour(stamp);
    const sun = global_tilted_irradiance[i];
    if (sun == null) {
      incomplete.add(date);
      return;
    }
    const temperature = temperature_2m[i];
    const kwh = hourOutput(system, sun, temperature ?? 15, wind_speed_10m[i] ?? 1);
    const day = days.get(date) ?? { date, kwh: 0, hours: [], weather: null };
    day.kwh += kwh;
    day.hours.push({ hour, kwh, temperature });
    days.set(date, day);
    const code = weather_code?.[i];
    // Weather at night says nothing about production.
    if (kwh > 0 && code != null) skies.set(date, [...(skies.get(date) ?? []), weatherFromCode(code)]);
  });

  return [...days.values()]
    .filter((day) => !incomplete.has(day.date))
    .map((day) => ({ ...day, weather: mainWeather(skies.get(day.date) ?? []) }));
}

export function localNow(timezone: string, now = new Date()): { date: string; hour: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
    }).formatToParts(now).map((part) => [part.type, part.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

/** Adds up panels facing different ways, hour by hour, within the inverter's limit. */
export function combineSections(sections: DayForecast[][], inverterKw: number): DayForecast[] {
  const [first, ...others] = sections;
  return first.flatMap((day) => {
    const rest = others.map((days) => days.find((d) => d.date === day.date));
    if (rest.includes(undefined)) return [];
    const hours = day.hours.map((h, i) => ({
      ...h,
      kwh: Math.min(rest.reduce((sum, d) => sum + d!.hours[i].kwh, h.kwh), inverterKw),
    }));
    return [{ ...day, hours, kwh: hours.reduce((sum, h) => sum + h.kwh, 0) }];
  });
}

/** The weather service's answers, by the address each one came from. */
export type WeatherByUrl = Record<string, WeatherResponse>;

// The inverter's limit applies to the total, so each section is worked out without it.
const sectionSystems = ({ sections, latitude, longitude }: Settings): SolarSystem[] =>
  sections.map((section) => ({ ...section, latitude, longitude, inverterKw: Infinity }));

export const forecastUrls = (settings: Settings) => sectionSystems(settings).map(forecastUrl);

export async function fetchWeather(settings: Settings, cache: Pick<RequestInit, "cache" | "next">): Promise<WeatherByUrl> {
  const urls = [...new Set(forecastUrls(settings))];
  return Object.fromEntries(await Promise.all(urls.map(async (url) => {
    const response = await fetch(url, { ...cache, signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
    return [url, (await response.json()) as WeatherResponse] as const;
  })));
}

export function forecastFrom(settings: Settings, weather: WeatherByUrl, at = new Date()) {
  const systems = sectionSystems(settings);
  const responses = systems.map((system) => weather[forecastUrl(system)]);
  const now = localNow(responses[0].timezone, at);
  const days = combineSections(systems.map((system, i) => buildForecast(system, responses[i])), settings.inverterKw)
    .filter((day) => day.date >= now.date)
    .slice(0, DAYS_SHOWN);
  if (days.length === 0) throw new Error("Open-Meteo returned no usable days");
  return { days, now };
}
