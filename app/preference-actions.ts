"use server";

import { cookies } from "next/headers";
import { isTemperatureUnit, isTheme, TEMPERATURE_COOKIE, THEME_COOKIE } from "@/lib/preferences";

// Setting a cookie here also makes Next.js show the current page again, with the new choice.
async function keep(cookie: string, value: string) {
  (await cookies()).set(cookie, value, { maxAge: 31_536_000, sameSite: "lax" });
}

export async function setTheme(form: FormData) {
  const theme = form.get("theme");
  if (isTheme(theme)) await keep(THEME_COOKIE, theme);
}

export async function setTemperatureUnit(form: FormData) {
  const unit = form.get("temperature");
  if (isTemperatureUnit(unit)) await keep(TEMPERATURE_COOKIE, unit);
}
