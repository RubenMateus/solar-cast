import { Card, CardContent } from "@/components/ui/card";
import type { DayForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { WeatherIcon } from "./weather-icon";

export function DaySummary({ day, title }: { day: DayForecast; title: string }) {
  const { t, number } = useLanguage();
  return (
    <Card className="bg-linear-135 from-glow-from to-glow-to">
      <CardContent className="flex items-center justify-between gap-4">
        <div aria-live="polite">
          <h2 className="font-medium">{title}</h2>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-6xl font-bold tracking-tighter">{number(day.kwh, 1)}</span> {t.forecast.kwhExpected}
          </p>
        </div>
        {day.weather && <WeatherIcon weather={day.weather} className="size-16 shrink-0 text-sun" />}
      </CardContent>
    </Card>
  );
}
