"use client";

import { useState } from "react";
import type { HourlyView } from "@/lib/display";
import type { DayForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { DaySummary } from "./day-summary";
import { HourlyCard } from "./hourly-card";
import { WeekCard } from "./week-card";

type Props = {
  days: DayForecast[];
  now: { date: string; hour: number };
  /** Panel power in kWp, all sections together. */
  peakKw: number;
  initialView: HourlyView;
};

export function ForecastView({ days, now, peakKw, initialView }: Props) {
  const { t, longDate } = useLanguage();
  const [picked, setPicked] = useState(days[0].date);
  const day = days.find((d) => d.date === picked) ?? days[0];
  const isToday = day.date === now.date;
  const currentHour = isToday ? now.hour : null;
  const title = isToday ? t.forecast.today : longDate(day.date);
  const best = Math.max(...days.flatMap((d) => d.hours.map((h) => h.kwh)));

  return (
    <div className="grid items-start gap-3.5 lg:grid-cols-2">
      <div className="grid gap-3.5">
        <DaySummary day={day} title={title} peakKw={peakKw} currentHour={currentHour} tomorrow={isToday ? days[1] : undefined} />
        <WeekCard days={days} today={now.date} picked={day.date} onPick={setPicked} />
      </div>
      <HourlyCard day={day} title={title} currentHour={currentHour} best={best} initialView={initialView} />
    </div>
  );
}
