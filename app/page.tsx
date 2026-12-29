import { connection } from "next/server";
import { getForecast } from "@/lib/forecast";
import { getSystem } from "@/lib/system";
import { ForecastView } from "./forecast-view";

export default async function Home() {
  // "Today" depends on the time of the visit, so never prerender this page.
  await connection();
  const system = getSystem();
  const { days, now } = await getForecast(system);

  return (
    <main>
      <header>
        <h1>Solar Cast</h1>
        <p>{system.name}, {system.place}. {system.peakKw} kWp</p>
      </header>
      <ForecastView days={days} now={now} />
      <footer>
        Weather data by <a href="https://open-meteo.com/">Open-Meteo</a>. Shade is not included.
      </footer>
    </main>
  );
}
