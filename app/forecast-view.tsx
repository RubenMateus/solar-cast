"use client";

import { useState } from "react";
import { type HourlyView, VIEW_COOKIE } from "@/lib/display";
import type { DayForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { DEFAULT_LAYOUT, formatLayout, type Layout, LAYOUT_COOKIE, only, type PanelId, parseLayout } from "@/lib/layout";
import { type TemperatureUnit } from "@/lib/preferences";
import type { ShownDay } from "./day-slides";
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
  const shownDays = { previous: show(dayAway(-1)), current: show(day), next: show(dayAway(1)) };
  const best = Math.max(...days.flatMap((d) => d.hours.map((h) => h.kwh)));

  const daySwitch = days.length > 1 && <DaySwitch onStep={stepDay} />;

  const cards: Record<PanelId, React.ReactNode> = {
    summary: <DaySummary days={shownDays} daySwitch={daySwitch} onStep={stepDay} peakKw={peakKw} />,
    week: <WeekCard days={days} today={now.date} picked={day.date} onPick={setPicked} />,
    hours: <HourlyCard days={shownDays} daySwitch={daySwitch} onStep={stepDay} best={best} temperatureUnit={temperatureUnit} view={view} onViewChange={changeView} />,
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
  function dayAway(by: -1 | 1) {
    return days[(days.indexOf(day) + by + days.length) % days.length];
  }

  function stepDay(by: -1 | 1) {
    setPicked(dayAway(by).date);
  }

  function show(day: DayForecast): ShownDay {
    return day.date === now.date
      ? { day, title: t.forecast.today, currentHour: now.hour, tomorrow: days[1] }
      : { day, title: longDate(day.date), currentHour: null, tomorrow: undefined };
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
