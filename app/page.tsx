import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { parseView, VIEW_COOKIE } from "@/lib/display";
import { fetchWeather, forecastFrom } from "@/lib/forecast";
import { askAbout, loadHistory } from "@/lib/history";
import { loadForecast } from "@/lib/last-weather";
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
  const [{ days, now, savedAt }, jar] = await Promise.all([
    userId && saved ? loadForecast(supabase, userId, saved) : exampleForecast(),
    cookies(),
  ]);
  const ask = saved && askAbout(now);
  const asked = ask && userId ? (await loadHistory(supabase, userId, ask, ask))[0] : undefined;
  const peakKw = settings.sections.reduce((sum, section) => sum + section.peakKw, 0);

  return (
    <AppShell subtitle={`${settings.place} · ${Number(peakKw.toFixed(2))} kWp`}>
      {!saved && (
        <Alert className="mb-3.5">
          <AlertDescription>
            This is an example roof. <Link href="/settings">{userId ? "Add your setup" : "Sign in and add yours"}</Link>
          </AlertDescription>
        </Alert>
      )}
      {savedAt && (
        <Alert className="mb-3.5">
          <AlertDescription>
            The weather service isn’t answering, so this is the forecast from {savedAt}.
          </AlertDescription>
        </Alert>
      )}
      <ForecastView days={days} now={now} peakKw={peakKw} initialView={parseView(jar.get(VIEW_COOKIE)?.value)} />
      {ask && <ProductionCard key={ask} day={ask} today={now.date} forecast={asked?.forecast ?? null} actual={asked?.actual ?? null} />}
      <footer className="mt-6 text-[0.8125rem] text-muted-foreground">
        Weather data by <a className="underline underline-offset-2" href="https://open-meteo.com/">Open-Meteo</a>. Shade is not included.
      </footer>
    </AppShell>
  );
}

async function exampleForecast() {
  const weather = await fetchWeather(exampleSettings, { next: { revalidate: 1800 } });
  return { ...forecastFrom(exampleSettings, weather), savedAt: null };
}
