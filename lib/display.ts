export type Strength = 1 | 2 | 3 | 4;

/** Which of the four amber steps a bar gets, relative to the week's best. */
export function strength(kwh: number, best: number): Strength {
  const share = best > 0 ? kwh / best : 0;
  if (share >= 0.85) return 4;
  if (share >= 0.6) return 3;
  if (share >= 0.33) return 2;
  return 1;
}

export type HourlyView = "list" | "curve";
export const VIEW_COOKIE = "hourly-view";

export function parseView(value: string | undefined): HourlyView {
  return value === "curve" ? "curve" : "list";
}

/** Two to five round values from 0 up to `max`. */
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0];
  const power = 10 ** Math.floor(Math.log10(max));
  const step = [0.2, 0.5, 1, 2].map((s) => s * power).find((s) => max / s < 5) ?? 2 * power;
  const ticks = [];
  for (let i = 0; i * step <= max; i++) ticks.push(Number((i * step).toPrecision(3)));
  return ticks;
}
