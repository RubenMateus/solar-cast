import { cookies } from "next/headers";
import { connection } from "next/server";
import { parseView, VIEW_COOKIE } from "@/lib/display";
import { getForecast } from "@/lib/forecast";
import { getSystem } from "@/lib/system";
import { AppShell } from "./app-shell";
import { ForecastView } from "./forecast-view";

export default async function Home() {
  // "Today" depends on the time of the visit, so never prerender this page.
  await connection();
  const system = getSystem();
  const [{ days, now }, jar] = await Promise.all([getForecast(system), cookies()]);

  return (
    <AppShell subtitle={`${system.name}, ${system.place} · ${system.peakKw} kWp`}>
      <ForecastView days={days} now={now} initialView={parseView(jar.get(VIEW_COOKIE)?.value)} />
      <footer className="mt-6 text-[0.8125rem] text-muted-foreground">
        Weather data by <a className="underline underline-offset-2" href="https://open-meteo.com/">Open-Meteo</a>. Shade is not included.
      </footer>
    </AppShell>
  );
}
