"use client";

import { LayoutDashboard } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { type HourlyView, VIEW_COOKIE } from "@/lib/display";
import type { DayForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { DEFAULT_LAYOUT, formatLayout, type Layout, LAYOUT_COOKIE, only, type PanelId, parseLayout } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { DaySummary } from "./day-summary";
import { HourlyCard } from "./hourly-card";
import { WeekCard } from "./week-card";

// The drag and drop library is only downloaded by people who rearrange the page.
const ArrangePanels = dynamic(() => import("./arrange-panels").then((m) => m.ArrangePanels), {
  loading: () => <Skeleton className="h-72" />,
});

type Props = {
  days: DayForecast[];
  now: { date: string; hour: number };
  /** Panel power in kWp, all sections together. */
  peakKw: number;
  initialView: HourlyView;
  initialLayout: Layout;
  /** The card that asks for the real total, for people with a setup. */
  production: React.ReactNode;
};

function remember(cookie: string, value: string) {
  document.cookie = `${cookie}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function ForecastView({ days, now, peakKw, initialView, initialLayout, production }: Props) {
  const { t, longDate } = useLanguage();
  const [picked, setPicked] = useState(days[0].date);
  const [view, setView] = useState(initialView);
  const [layout, setLayout] = useState(initialLayout);
  const [arranging, setArranging] = useState(false);
  const arrangeButton = useRef<HTMLButtonElement>(null);
  const wasArranging = useRef(false);
  const day = days.find((d) => d.date === picked) ?? days[0];
  const isToday = day.date === now.date;
  const currentHour = isToday ? now.hour : null;
  const title = isToday ? t.forecast.today : longDate(day.date);
  const best = Math.max(...days.flatMap((d) => d.hours.map((h) => h.kwh)));

  const panels: Record<PanelId, React.ReactNode> = {
    summary: <DaySummary day={day} title={title} peakKw={peakKw} currentHour={currentHour} tomorrow={isToday ? days[1] : undefined} />,
    week: <WeekCard days={days} today={now.date} picked={day.date} onPick={setPicked} />,
    hours: <HourlyCard day={day} title={title} currentHour={currentHour} best={best} view={view} onViewChange={changeView} />,
    production,
  };
  const names: Record<PanelId, string> = {
    summary: t.arrange.summary,
    week: fill(t.forecast.nextDays, { count: days.length }),
    hours: t.forecast.hourByHour,
    production: t.history.formTitle,
  };
  const shown = only(layout, DEFAULT_LAYOUT.flat().filter((id) => panels[id]));
  const [left, right] = shown;

  useEffect(() => {
    if (wasArranging.current && !arranging) arrangeButton.current?.focus({ preventScroll: true });
    wasArranging.current = arranging;
  }, [arranging]);

  function changeView(next: HourlyView) {
    setView(next);
    remember(VIEW_COOKIE, next);
  }

  function changeLayout(next: Layout) {
    // Reading it back adds the cards that aren't shown right now.
    setLayout(parseLayout(formatLayout(next)));
    remember(LAYOUT_COOKIE, formatLayout(next));
  }

  return (
    <>
      {arranging && (
        <ArrangePanels layout={shown} names={names} onChange={changeLayout} onReset={() => changeLayout(DEFAULT_LAYOUT)} onDone={() => setArranging(false)} />
      )}
      {/* Only hidden while arranging, so a total someone is typing isn't lost. */}
      <div hidden={arranging}>
        <div className={cn("grid items-start gap-3.5", left.length > 0 && right.length > 0 && "lg:grid-cols-2")}>
          {shown.map((ids, zone) => ids.length > 0 && (
            <div key={zone} className={cn("grid min-w-0 gap-3.5", zone === 2 && "lg:col-span-full")}>
              {ids.map((id) => <div key={id} className="min-w-0">{panels[id]}</div>)}
            </div>
          ))}
        </div>
        <Button ref={arrangeButton} variant="outline" className="mt-3.5 h-11 px-4" onClick={() => setArranging(true)}>
          <LayoutDashboard aria-hidden /> {t.arrange.title}
        </Button>
      </div>
    </>
  );
}
