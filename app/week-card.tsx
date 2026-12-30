import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { strength } from "@/lib/display";
import type { DayForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { cn } from "@/lib/utils";
import { STRENGTH_COLOURS } from "./strength-legend";
import { WeatherIcon } from "./weather-icon";

type Props = { days: DayForecast[]; today: string; picked: string; onPick: (date: string) => void };

export function WeekCard({ days, today, picked, onPick }: Props) {
  const { t, number, longDate, shortWeekday } = useLanguage();
  const best = Math.max(...days.map((d) => d.kwh));
  const total = days.reduce((sum, d) => sum + d.kwh, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>{fill(t.forecast.nextDays, { count: days.length })}</h2></CardTitle>
        <CardAction className="text-sm text-muted-foreground">{fill(t.forecast.total, { kwh: number(total, 0) })}</CardAction>
      </CardHeader>
      <CardContent className="px-2">
        <div className="grid auto-cols-fr grid-flow-col gap-0.5">
          {days.map((d) => {
            const active = d.date === picked;
            return (
              <button
                key={d.date}
                type="button"
                aria-pressed={active}
                aria-label={[longDate(d.date), `${number(d.kwh, 1)} kWh`, d.weather && t.weather[d.weather]].filter(Boolean).join(", ")}
                onClick={() => onPick(d.date)}
                className={cn(
                  "flex min-w-0 cursor-pointer flex-col items-center rounded-xl py-2 text-[0.8125rem] outline-none transition-colors hover:bg-accent/60 focus-visible:ring-3 focus-visible:ring-ring",
                  active && "bg-accent hover:bg-accent",
                )}
              >
                <span className="h-5 text-muted-foreground">
                  {d.weather && <WeatherIcon weather={d.weather} className="size-[1.125rem]" />}
                </span>
                <span className="flex h-28 flex-col items-center justify-end gap-1 tabular-nums">
                  {number(d.kwh, 1)}
                  <span
                    className={cn("min-h-0.5 w-5.5 rounded-t-md rounded-b-xs", STRENGTH_COLOURS[strength(d.kwh, best)])}
                    style={{ height: best > 0 ? `${(d.kwh / best) * 5.25}rem` : 0 }}
                  />
                </span>
                <span className={cn("mt-1.5", active ? "font-bold" : "font-medium")}>
                  {d.date === today ? t.forecast.todayShort : shortWeekday(d.date)}
                </span>
                <span className="text-muted-foreground">{Number(d.date.slice(-2))}</span>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
