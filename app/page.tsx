import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { parseView, VIEW_COOKIE } from "@/lib/display";
import { getForecast } from "@/lib/forecast";
import { getLanguage } from "@/lib/i18n/server";
import { loadSettings } from "@/lib/settings";
import { createClient, getUserId } from "@/lib/supabase/server";
import { exampleSettings } from "@/lib/system";
import { AppShell } from "./app-shell";
import { ForecastView } from "./forecast-view";

export default async function Home() {
  // "Today" depends on the time of the visit, so never prerender this page.
  await connection();
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  const saved = userId ? await loadSettings(supabase, userId) : null;
  const settings = saved ?? exampleSettings;
  const [{ days, now }, jar, { t, locale }] = await Promise.all([getForecast(settings), cookies(), getLanguage()]);
  const peakKw = settings.sections.reduce((sum, section) => sum + section.peakKw, 0);

  return (
    <AppShell subtitle={`${saved?.place ?? t.forecast.exampleCity} · ${peakKw.toLocaleString(locale, { maximumFractionDigits: 2 })} ${t.kwp}`}>
      {!saved && (
        <Alert className="mb-3.5">
          <AlertDescription>
            {t.forecast.exampleRoof} <Link href="/settings">{userId ? t.forecast.addSetup : t.forecast.signInAndAdd}</Link>
          </AlertDescription>
        </Alert>
      )}
      <ForecastView days={days} now={now} peakKw={peakKw} initialView={parseView(jar.get(VIEW_COOKIE)?.value)} />
      <footer className="mt-6 text-[0.8125rem] text-muted-foreground">
        {t.forecast.weatherBy} <a className="underline underline-offset-2" href="https://open-meteo.com/">Open-Meteo</a>. {t.forecast.noShade}
      </footer>
    </AppShell>
  );
}
