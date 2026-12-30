import { describe, expect, it } from "vitest";
import { LANGUAGES, pickLanguage, type Language } from "./languages";
import { MESSAGES } from "./messages";
import { fill, translator } from "./translator";

describe("pickLanguage", () => {
  it.each<[string | undefined, string | null, string]>([
    ["de", "pt-PT,pt;q=0.9", "de"],
    [undefined, "pt-PT,pt;q=0.9,en;q=0.8", "pt"],
    [undefined, "pt-BR", "pt"],
    [undefined, "cs-CZ,cs;q=0.9,fr;q=0.8,en;q=0.7", "fr"],
    [undefined, "no,en;q=0.5", "nb"],
    [undefined, "en;q=0.5, it;q=0.9", "it"],
    [undefined, "es;q=0, fr;q=0.1", "fr"],
    ["toString", "ja", "en"],
    [undefined, null, "en"],
  ])("with %s chosen and a browser asking for %s, uses %s", (chosen, accepted, expected) => {
    expect(pickLanguage(chosen, accepted)).toBe(expected);
  });
});

describe("translator", () => {
  it("writes numbers and dates the local way", () => {
    const pt = translator("pt", MESSAGES.pt);
    expect(pt.number(4.7, 2)).toBe("4,70");
    expect(pt.money(1.284)).toBe("1,28\u00a0€");
    expect(pt.typed(-9.142)).toBe("-9,142");
    expect(pt.longDate("2026-12-30")).toBe("Quarta-feira, 30 de dezembro");
    expect(pt.shortWeekday("2026-12-30")).toBe("qua");
    expect(pt.shortDate("2026-12-30")).toBe("qua 30/12");
    expect(translator("de", MESSAGES.de).percent(8)).toBe("8\u00a0%");
    const en = translator("en", MESSAGES.en);
    expect(en.number(4.7, 2)).toBe("4.70");
    expect(en.money(1.284)).toBe("€1.28");
    expect(en.typed(-9.142)).toBe("-9.142");
  });
});

describe("texts", () => {
  it("fills in placeholders", () => {
    expect(fill("{day}: {kwh} kWh", { day: "Today", kwh: "4.7" })).toBe("Today: 4.7 kWh");
  });

  const flat = (value: unknown, path = ""): [string, string][] =>
    typeof value === "string" ? [[path, value]] : Object.entries(value as object).flatMap(([key, v]) => flat(v, `${path}.${key}`));
  const placeholders = (language: Language) =>
    flat(MESSAGES[language]).map(([path, text]) => [path, (text.match(/\{\w+\}/g) ?? []).sort()]);

  it.each(Object.keys(LANGUAGES) as Language[])("has every text and placeholder in %s", (language) => {
    expect(placeholders(language)).toEqual(placeholders("en"));
    expect(flat(MESSAGES[language]).filter(([, text]) => text.trim() === "")).toEqual([]);
  });
});
