import { readFile } from "node:fs/promises";
import { LANGUAGE_COOKIE } from "@/lib/i18n/languages";
import { MESSAGES } from "@/lib/i18n/messages";
import { loadingScreen, serviceWorker } from "@/lib/loading-screen";
import { THEME_COOKIE, THEMES } from "@/lib/preferences";

// Made once, during the build. Browsers pick up a changed version by themselves.
export const dynamic = "force-static";

export async function GET() {
  const page = loadingScreen({
    logo: await readFile("app/icon.svg", "utf8"),
    themes: THEMES,
    themeCookie: THEME_COOKIE,
    texts: Object.fromEntries(Object.entries(MESSAGES).map(([language, { app }]) => [language, app.loading])),
    languageCookie: LANGUAGE_COOKIE,
  });
  return new Response(serviceWorker(page), { headers: { "content-type": "text/javascript; charset=utf-8" } });
}
