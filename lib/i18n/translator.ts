import { LANGUAGES, type Language } from "./languages";
import type { Messages } from "./messages/en";

/** Puts values into a text: fill("Next {count} days", { count: 7 }). */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (placeholder, name) => String(values[name] ?? placeholder));

/** A language's texts, with the matching ways to write numbers and dates. */
export function translator(language: Language, t: Messages) {
  const { locale } = LANGUAGES[language];
  const day = (date: string) => new Date(`${date}T12:00Z`);
  return {
    language,
    locale,
    t,
    /** Always shows `digits` decimals: 4.7 with 2 is "4.70", or "4,70" in Portuguese. */
    number: (value: number, digits: number) =>
      new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value),
    /** Euros and cents: "€1.28", or "1,28 €" where the sign goes last. */
    money: (euros: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(euros),
    /** Whole percent: "8%", or "8 %" where a space is usual. */
    percent: (value: number) => new Intl.NumberFormat(locale, { style: "percent" }).format(value / 100),
    /** "Wednesday 30 December", with a capital in every language because it's used as a title. */
    longDate: (date: string) => {
      const text = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(day(date));
      return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
    },
    // Not from Intl: browsers disagree on short names, and some are too long for the week's columns.
    shortWeekday: (date: string) => t.weekdays[day(date).getUTCDay()],
    /** "Wed 30/12". */
    shortDate: (date: string) =>
      `${t.weekdays[day(date).getUTCDay()]} ${new Intl.DateTimeFormat(locale, { day: "numeric", month: "numeric", timeZone: "UTC" }).format(day(date))}`,
    /** A saved number as someone would type it, keeping every decimal. */
    typed: (value: number | string) => (language === "en" ? String(value) : String(value).replace(".", ",")),
  };
}
