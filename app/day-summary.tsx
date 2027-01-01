import { Card, CardContent } from "@/components/ui/card";
import { dayRating } from "@/lib/advice";
import type { DayForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { DayAdvice } from "./day-advice";
import { useSwipe } from "./use-swipe";
import { WeatherIcon } from "./weather-icon";

type Props = {
  day: DayForecast;
  title: string;
  daySwitch: React.ReactNode;
  onStep: (by: -1 | 1) => void;
  peakKw: number;
  currentHour: number | null;
  tomorrow: DayForecast | undefined;
};

export function DaySummary({ day, title, daySwitch, onStep, peakKw, currentHour, tomorrow }: Props) {
  const { t, number } = useLanguage();
  const { area, moving } = useSwipe(onStep);
  return (
    <Card {...area} className={cn("bg-linear-135 from-glow-from to-glow-to", area.className)}>
      <CardContent ref={moving} className="grid gap-4">
        <div className="flex items-center justify-between gap-4">
          <div aria-live="polite">
            <div className="mb-1 flex items-center gap-2.5">
              {daySwitch}
              <h2 className="font-medium">{title}</h2>
            </div>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-6xl font-bold tracking-tighter">{number(day.kwh, 1)}</span> {t.forecast.kwhExpected}
            </p>
            <p className="mt-1 font-semibold text-primary">{t.advice.rating[dayRating(day.kwh, peakKw)]}</p>
          </div>
          {day.weather && <WeatherIcon weather={day.weather} className="size-16 shrink-0 text-sun" />}
        </div>
        <DayAdvice day={day} currentHour={currentHour} tomorrow={tomorrow} />
      </CardContent>
    </Card>
  );
}
