import type { DayForecast, HourForecast } from "./forecast";

export type Rating = "great" | "good" | "fair" | "poor";
/** How much the best hours can run: several appliances, one, part of one, or next to nothing. */
export type Capacity = "several" | "one" | "part" | "little";
export type Advice = {
  /** From the start of hour `from` up to the start of hour `to`. */
  from: number;
  to: number;
  /** Average output during those hours. */
  kw: number;
  capacity: Capacity;
  /** Whether those hours are still ahead, going on, or over. */
  timing: "ahead" | "now" | "over";
};

/** Judged per kWp, so a small roof can have a great day too. */
export function dayRating(kwh: number, peakKw: number): Rating {
  const yieldPerKw = peakKw > 0 ? kwh / peakKw : 0;
  if (yieldPerKw >= 4) return "great";
  if (yieldPerKw >= 2) return "good";
  if (yieldPerKw >= 1) return "fair";
  return "poor";
}

// A dishwasher or washing machine averages about 0.5 kW over its cycle, but
// draws about 2 kW while it heats the water.
function capacityOf(kw: number): Capacity {
  if (kw >= 2.5) return "several";
  if (kw >= 1.5) return "one";
  if (kw >= 0.4) return "part";
  return "little";
}

/** The hours around the day's peak, long enough for a typical appliance cycle. */
export function bestHours(hours: HourForecast[]): HourForecast[] {
  if (hours.length === 0) return [];
  const peak = hours.reduce((best, h, i) => (h.kwh > hours[best].kwh ? i : best), 0);
  const top = hours[peak].kwh;
  if (top < 0.005) return [];
  const at = (i: number) => hours[i]?.kwh ?? 0;

  let start = peak;
  let end = peak;
  while (at(start - 1) >= top * 0.75) start--;
  while (at(end + 1) >= top * 0.75) end++;
  if (start === end && hours.length > 1) {
    if (at(start - 1) > at(end + 1)) start--;
    else if (end + 1 < hours.length) end++;
  }
  return hours.slice(start, end + 1);
}

/** `currentHour` is null when the day isn't today. Null without any production. */
export function dayAdvice(day: DayForecast, currentHour: number | null): Advice | null {
  const best = bestHours(day.hours);
  if (best.length === 0) return null;
  const from = best[0].hour;
  const to = best[best.length - 1].hour + 1;
  const kw = best.reduce((sum, h) => sum + h.kwh, 0) / best.length;
  const timing = currentHour === null || currentHour < from ? "ahead" : currentHour < to ? "now" : "over";
  return { from, to, kw, capacity: capacityOf(kw), timing };
}
