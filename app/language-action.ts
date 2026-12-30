"use server";

import { cookies } from "next/headers";
import { isLanguage, LANGUAGE_COOKIE } from "@/lib/i18n/languages";

export async function setLanguage(form: FormData) {
  const language = form.get("language");
  if (!isLanguage(language)) return;
  // Setting a cookie here also makes Next.js show the current page again, in the new language.
  (await cookies()).set(LANGUAGE_COOKIE, language, { maxAge: 31_536_000, sameSite: "lax" });
}
