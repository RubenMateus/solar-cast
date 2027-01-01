"use client";

import { useState } from "react";
import { type HourlyView, VIEW_COOKIE } from "@/lib/display";
import type { DayForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { DEFAULT_LAYOUT, formatLayout, type Layout, LAYOUT_COOKIE, only, type PanelId, parseLayout } from "@/lib/layout";
import { type TemperatureUnit } from "@/lib/preferences";
import { DaySummary } from "./day-summary";
import { DaySwitch } from "./day-switch";
import { HourlyCard } from "./hourly-card";
import { MovableCards } from "./movable-cards";
import { WeekCard } from "./week-card";

type Props = {
  days: DayForecast[];
  now: { date: string; hour: number };
  /** Panel power in kWp, all sections together. */
  peakKw: number;
  temperatureUnit: TemperatureUnit;
  initialView: HourlyView;
  initialLayout: Layout;
  /** The card that asks for the real total, for people with a setup. */
  production: React.ReactNode;
};

function remember(cookie: string, value: string) {
  document.cookie = `${cookie}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function ForecastView({ days, now, peakKw, temperatureUnit, initialView, initialLayout, production }: Props) {
  const { t, longDate } = useLanguage();
  const [picked, setPicked] = useState(days[0].date);
  const [view, setView] = useState(initialView);
  const [layout, setLayout] = useState(initialLayout);
  const day = days.find((d) => d.date === picked) ?? days[0];
  const isToday = day.date === now.date;
  const currentHour = isToday ? now.hour : null;
  const title = isToday ? t.forecast.today : longDate(day.date);
  const best = Math.max(...days.flatMap((d) => d.hours.map((h) => h.kwh)));

  const daySwitch = days.length > 1 && <DaySwitch onStep={stepDay} />;

  const cards: Record<PanelId, React.ReactNode> = {
    summary: <DaySummary day={day} title={title} daySwitch={daySwitch} onStep={stepDay} peakKw={peakKw} currentHour={currentHour} tomorrow={isToday ? days[1] : undefined} />,
    week: <WeekCard days={days} today={now.date} picked={day.date} onPick={setPicked} />,
    hours: <HourlyCard day={day} title={title} daySwitch={daySwitch} onStep={stepDay} currentHour={currentHour} best={best} temperatureUnit={temperatureUnit} view={view} onViewChange={changeView} />,
    production,
  };
  const names: Record<PanelId, string> = {
    summary: t.arrange.summary,
    week: fill(t.forecast.nextDays, { count: days.length }),
    hours: t.forecast.hourByHour,
    production: t.history.formTitle,
  };
  const shown = only(layout, DEFAULT_LAYOUT.flat().filter((id) => cards[id]));

  /** Goes round: after the last day comes the first. */
  function stepDay(by: -1 | 1) {
    setPicked(days[(days.indexOf(day) + by + days.length) % days.length].date);
  }

  function changeView(next: HourlyView) {
    setView(next);
    remember(VIEW_COOKIE, next);
  }

  function changeLayout(next: Layout) {
    // Reading it back adds the cards that aren't shown right now.
    setLayout(parseLayout(formatLayout(next)));
    remember(LAYOUT_COOKIE, formatLayout(next));
  }

  return <MovableCards layout={shown} names={names} cards={cards} onChange={changeLayout} />;
}
