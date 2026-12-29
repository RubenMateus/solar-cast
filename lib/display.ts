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
