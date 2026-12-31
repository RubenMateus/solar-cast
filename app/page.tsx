import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { parseView, VIEW_COOKIE } from "@/lib/display";
import { fetchWeather, forecastFrom } from "@/lib/forecast";
import { askAbout, loadHistory } from "@/lib/history";
import { getLanguage } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/translator";
import { loadForecast } from "@/lib/last-weather";
import { LAYOUT_COOKIE, parseLayout } from "@/lib/layout";
import { hasUnread } from "@/lib/notifications";
import { parseTemperatureUnit, TEMPERATURE_COOKIE } from "@/lib/preferences";
import { loadSettings } from "@/lib/settings";
import { createClient, getUserId } from "@/lib/supabase/server";
import { exampleSettings } from "@/lib/system";
import { AppShell } from "./app-shell";
import { ForecastView } from "./forecast-view";
import { ProductionCard } from "./production-card";

export default async function Home() {
  // "Today" depends on the time of the visit, so never prerender this page.
  await connection();
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  const saved = userId ? await loadSettings(supabase, userId) : null;
  const settings = saved ?? exampleSettings;
  const [{ days, now, savedAt }, jar, { t, locale }, unread] = await Promise.all([
    userId && saved ? loadForecast(supabase, userId, saved) : exampleForecast(),
    cookies(),
    getLanguage(),
    userId ? hasUnread(supabase, userId) : false,
  ]);
  const ask = saved && askAbout(now);
  const asked = ask && userId ? (await loadHistory(supabase, userId, ask, ask))[0] : undefined;
  const peakKw = settings.sections.reduce((sum, section) => sum + section.peakKw, 0);

  return (
    <AppShell unread={unread} subtitle={`${saved?.place ?? t.forecast.exampleCity} · ${peakKw.toLocaleString(locale, { maximumFractionDigits: 2 })} ${t.kwp}`}>
      {!saved && (
        <Alert className="mb-3.5">
          <AlertDescription>
            {t.forecast.exampleRoof} <Link href="/settings">{userId ? t.forecast.addSetup : t.forecast.signInAndAdd}</Link>
          </AlertDescription>
        </Alert>
      )}
      {savedAt && (
        <Alert className="mb-3.5">
          <AlertDescription>
            {fill(t.forecast.lastForecast, {
              time: savedAt.toLocaleString(locale, { timeZone: settings.timezone, weekday: "long", hour: "2-digit", minute: "2-digit" }),
            })}
          </AlertDescription>
        </Alert>
      )}
      <ForecastView
        days={days}
        now={now}
        peakKw={peakKw}
        initialView={parseView(jar.get(VIEW_COOKIE)?.value)}
        temperatureUnit={parseTemperatureUnit(jar.get(TEMPERATURE_COOKIE)?.value)}
        initialLayout={parseLayout(jar.get(LAYOUT_COOKIE)?.value)}
        production={ask && <ProductionCard key={ask} day={ask} today={now.date} forecast={asked?.forecast ?? null} actual={asked?.actual ?? null} />}
      />
      <footer className="mt-6 text-[0.8125rem] text-muted-foreground">
        {t.forecast.weatherBy} <a className="underline underline-offset-2" href="https://open-meteo.com/">Open-Meteo</a>. {t.forecast.noShade}
      </footer>
    </AppShell>
  );
}

async function exampleForecast() {
  const weather = await fetchWeather(exampleSettings, { next: { revalidate: 1800 } });
  return { ...forecastFrom(exampleSettings, weather), savedAt: null };
}
