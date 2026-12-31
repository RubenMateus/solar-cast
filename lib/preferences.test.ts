import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { degrees, parseTemperatureUnit, parseTheme, THEMES } from "./preferences";

describe("degrees", () => {
  it.each([[0, 32], [100, 212], [-40, -40], [18, 64], [21.4, 71]])("turns %d °C into %d °F", (celsius, fahrenheit) => {
    expect(degrees(celsius, "fahrenheit")).toBe(fahrenheit);
  });

  it("rounds Celsius, without a minus before zero", () => {
    expect(degrees(18.6, "celsius")).toBe(19);
    expect(degrees(-0.3, "celsius")).toBe(0);
  });
});

it("falls back to the usual choices for missing or unknown cookies", () => {
  for (const value of [undefined, "", "neon", "toString"]) {
    expect(parseTheme(value)).toBe("sunny");
    expect(parseTemperatureUnit(value)).toBe("celsius");
  }
  expect(parseTheme("ocean")).toBe("ocean");
  expect(parseTemperatureUnit("fahrenheit")).toBe("fahrenheit");
});

describe("app/themes.css", () => {
  const [light, dark] = readFileSync("app/themes.css", "utf8").split("@media (prefers-color-scheme: dark)");
  const colours = (css: string, theme: string) => {
    const block = css.split(`[data-theme="${theme}"] {`)[1]?.split("}")[0] ?? "";
    return Object.fromEntries([...block.matchAll(/--([\w-]+): (#\w{6});/g)].map(([, name, value]) => [name, value]));
  };

  it.each(Object.entries(THEMES))("has every colour of %s, with the same backgrounds as here", (theme, background) => {
    for (const [css, expected] of [[light, background.light], [dark, background.dark]]) {
      expect(Object.keys(colours(css, theme))).toEqual(Object.keys(colours(light, "sunny")));
      expect(colours(css, theme).background).toBe(expected);
    }
  });
});
