/** From best to worst for solar production, which settles ties in mainWeather. */
const KINDS = ["clear", "partly", "cloudy", "fog", "rain", "snow", "storm"] as const;
export type Weather = (typeof KINDS)[number];

/** Groups the WMO weather codes that Open-Meteo reports. */
export function weatherFromCode(code: number): Weather | null {
  if (code === 0 || code === 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95 && code <= 99) return "storm";
  return null;
}

/** The most common weather; a tie goes to the worse one. */
export function mainWeather(kinds: (Weather | null)[]): Weather | null {
  let main: Weather | null = null;
  let most = 0;
  for (const kind of KINDS) {
    const count = kinds.filter((k) => k === kind).length;
    if (count > 0 && count >= most) {
      main = kind;
      most = count;
    }
  }
  return main;
}
