/** Each language's own name, and the regional form used for its dates and numbers. */
export const LANGUAGES = {
  en: { name: "English", locale: "en-GB" },
  pt: { name: "Português", locale: "pt-PT" },
  es: { name: "Español", locale: "es-ES" },
  fr: { name: "Français", locale: "fr-FR" },
  de: { name: "Deutsch", locale: "de-DE" },
  it: { name: "Italiano", locale: "it-IT" },
  pl: { name: "Polski", locale: "pl-PL" },
  nl: { name: "Nederlands", locale: "nl-NL" },
  fi: { name: "Suomi", locale: "fi-FI" },
  sv: { name: "Svenska", locale: "sv-SE" },
  da: { name: "Dansk", locale: "da-DK" },
  nb: { name: "Norsk", locale: "nb-NO" },
} as const;

export type Language = keyof typeof LANGUAGES;
export const LANGUAGE_COOKIE = "language";

export const isLanguage = (value: unknown): value is Language =>
  typeof value === "string" && Object.hasOwn(LANGUAGES, value);

/** Norwegian browsers may ask for "no" or Nynorsk; the app has Bokmål. */
const ALIASES: Record<string, string> = { no: "nb", nn: "nb" };

/** The language someone chose, or else the first one their browser asks for that the app has. */
export function pickLanguage(chosen: string | undefined, acceptLanguage: string | null): Language {
  if (isLanguage(chosen)) return chosen;
  const wanted = (acceptLanguage ?? "")
    .split(",")
    .map((entry) => {
      const [tag, ...params] = entry.trim().toLowerCase().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const language = tag.split("-")[0];
      return { language: ALIASES[language] ?? language, weight: q ? Number(q.slice(2)) : 1 };
    })
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight);
  return wanted.map(({ language }) => language).find(isLanguage) ?? "en";
}
