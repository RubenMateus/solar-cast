/**
 * The colour themes, with their page backgrounds for the browser's own bars.
 * All their colours are in app/themes.css, where these two must be the same.
 */
export const THEMES = {
  sunny: { light: "#fbf6ee", dark: "#15110d" },
  ocean: { light: "#f0f8fe", dark: "#0e1316" },
  forest: { light: "#f2f9f3", dark: "#0f1310" },
  rose: { light: "#fef4f7", dark: "#161012" },
  lavender: { light: "#f7f5fe", dark: "#121116" },
} as const;

export type Theme = keyof typeof THEMES;
export const THEME_COOKIE = "theme";

export const isTheme = (value: unknown): value is Theme => typeof value === "string" && Object.hasOwn(THEMES, value);
export const parseTheme = (value: string | undefined): Theme => (isTheme(value) ? value : "sunny");

export const TEMPERATURE_UNITS = { celsius: "°C", fahrenheit: "°F" } as const;

export type TemperatureUnit = keyof typeof TEMPERATURE_UNITS;
export const TEMPERATURE_COOKIE = "temperature";

export const isTemperatureUnit = (value: unknown): value is TemperatureUnit =>
  typeof value === "string" && Object.hasOwn(TEMPERATURE_UNITS, value);
export const parseTemperatureUnit = (value: string | undefined): TemperatureUnit =>
  isTemperatureUnit(value) ? value : "celsius";

/** Whole degrees in the chosen unit. Weather is always fetched and calculated with in Celsius. */
export function degrees(celsius: number, unit: TemperatureUnit): number {
  // Adding 0 turns -0 into 0, so it isn't shown as "-0".
  return Math.round(unit === "fahrenheit" ? celsius * 1.8 + 32 : celsius) + 0;
}
