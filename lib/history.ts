import type { SupabaseClient } from "@supabase/supabase-js";
import type { Messages } from "./i18n/messages/en";

/** How far back the history goes. */
export const HISTORY_DAYS = 90;

export type HistoryDay = { day: string; forecast: number | null; actual: number | null };

type Row = { day: string; kwh: number };

export function addDays(day: string, count: number): string {
  return new Date(Date.parse(`${day}T00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);
}

/** The day whose total the user can know by now: today once the sun is low, otherwise yesterday. */
export const askAbout = (now: { date: string; hour: number }) => (now.hour >= 17 ? now.date : addDays(now.date, -1));

/** Every day with a forecast or a real total, newest first. */
export function joinHistory(forecasts: Row[], production: Row[]): HistoryDay[] {
  const days = new Map<string, HistoryDay>();
  const at = (day: string) => {
    const entry = days.get(day) ?? { day, forecast: null, actual: null };
    days.set(day, entry);
    return entry;
  };
  forecasts.forEach((row) => { at(row.day).forecast = row.kwh; });
  production.forEach((row) => { at(row.day).actual = row.kwh; });
  return [...days.values()].sort((a, b) => b.day.localeCompare(a.day));
}

/** How far the real total was from the forecast, in whole percent. Null without a forecast to compare with. */
export function difference(forecast: number, actual: number): number | null {
  // Adding 0 turns -0 into 0.
  return forecast > 0 ? Math.round((actual / forecast - 1) * 100) + 0 : null;
}

/** Totals over the days that have both numbers. */
export function summarise(history: HistoryDay[]) {
  const both = history.filter((d) => d.forecast != null && d.actual != null);
  const forecast = both.reduce((sum, d) => sum + d.forecast!, 0);
  const actual = both.reduce((sum, d) => sum + d.actual!, 0);
  return { days: both.length, forecast, actual, percent: difference(forecast, actual) };
}

/** Euros per kWh. Null when the user hasn't entered it. */
export type Prices = { importPrice: number | null; exportPrice: number | null };

/**
 * What the energy made was worth in euros, over every day with a real total.
 * How much was used at home isn't known, so this gives both extremes: all of it used
 * (saving the import price) and all of it sold (earning the export price).
 */
export function estimateSavings(history: HistoryDay[], { importPrice, exportPrice }: Prices) {
  const made = history.filter((d) => d.actual != null);
  const kwh = made.reduce((sum, d) => sum + d.actual!, 0);
  return {
    days: made.length,
    kwh,
    allUsed: importPrice === null ? null : kwh * importPrice,
    allSold: exportPrice === null ? null : kwh * exportPrice,
  };
}

type ProductionError = keyof Messages["history"]["errors"];
export type ProductionErrors = { day?: ProductionError; kwh?: ProductionError };

export function parseProduction(
  input: { day: unknown; kwh: unknown }, today: string, peakKw: number,
): { day: string; kwh: number } | { errors: ProductionErrors } {
  const errors: ProductionErrors = {};
  const day = typeof input.day === "string" ? input.day : "";
  const real = /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00Z`)) && addDays(day, 0) === day;
  if (!real) errors.day = "day";
  else if (day > today) errors.day = "future";
  else if (day < addDays(today, -HISTORY_DAYS)) errors.day = "tooOld";

  // Accepts "4,7" as well as "4.7".
  const raw = typeof input.kwh === "string" ? input.kwh.trim().replace(",", ".") : "";
  const kwh = raw === "" ? NaN : Number(raw);
  if (!(kwh >= 0)) errors.kwh = "kwh";
  else if (kwh > peakKw * 24) errors.kwh = "tooMuch";
  return Object.keys(errors).length > 0 ? { errors } : { day, kwh };
}

export async function loadHistory(supabase: SupabaseClient, userId: string, from: string, to: string): Promise<HistoryDay[]> {
  const rows = async (table: string): Promise<Row[]> => {
    const { data, error } = await supabase
      .from(table).select("day, kwh").eq("user_id", userId).gte("day", from).lte("day", to);
    if (error) throw new Error(`Could not load ${table}: ${error.message}`);
    return data;
  };
  const [forecasts, production] = await Promise.all([rows("daily_forecasts"), rows("daily_production")]);
  return joinHistory(forecasts, production);
}
