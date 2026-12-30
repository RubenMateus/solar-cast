"use client";

import { ChartSpline, List } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { parseView, VIEW_COOKIE, type HourlyView } from "@/lib/display";
import type { DayForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { HourlyList } from "./hourly-list";

// The chart library is only downloaded by people who use the curve.
const HourlyCurve = dynamic(() => import("./hourly-curve").then((m) => m.HourlyCurve), {
  loading: () => <Skeleton className="h-72" />,
});

type Props = {
  day: DayForecast;
  title: string;
  /** The current hour, when the day shown is today. */
  currentHour: number | null;
  /** The best hour of the whole week, so a cloudy day looks like one. */
  best: number;
  initialView: HourlyView;
};

export function HourlyCard({ day, title, currentHour, best, initialView }: Props) {
  const { t } = useLanguage();
  const [view, setView] = useState(initialView);
  const hours = day.hours.filter((h) => h.kwh >= 0.005);

  function changeView(value: string) {
    const next = parseView(value);
    setView(next);
    document.cookie = `${VIEW_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <Tabs value={view} onValueChange={changeView}>
      <Card>
        <CardHeader>
          <CardTitle><h2>{t.forecast.hourByHour}</h2></CardTitle>
          <CardDescription>{title}</CardDescription>
          <CardAction>
            <TabsList aria-label={t.forecast.hourlyView}>
              <TabsTrigger value="list"><List aria-hidden /> {t.forecast.list}</TabsTrigger>
              <TabsTrigger value="curve"><ChartSpline aria-hidden /> {t.forecast.curve}</TabsTrigger>
            </TabsList>
          </CardAction>
        </CardHeader>
        <CardContent>
          {hours.length === 0 ? <p>{t.forecast.noProduction}</p> : (
            <>
              <TabsContent value="list"><HourlyList hours={hours} currentHour={currentHour} best={best} /></TabsContent>
              <TabsContent value="curve">
                <HourlyCurve key={day.date} hours={hours} title={title} currentHour={currentHour} best={best} />
              </TabsContent>
            </>
          )}
        </CardContent>
      </Card>
    </Tabs>
  );
}
