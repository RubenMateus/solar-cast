import { cookies, headers } from "next/headers";
import { LANGUAGE_COOKIE, pickLanguage } from "./languages";
import { MESSAGES } from "./messages";
import { translator } from "./translator";

/** For server components and actions. Client components call useLanguage() instead. */
export async function getLanguage() {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  const language = pickLanguage(jar.get(LANGUAGE_COOKIE)?.value, head.get("accept-language"));
  return translator(language, MESSAGES[language]);
}
