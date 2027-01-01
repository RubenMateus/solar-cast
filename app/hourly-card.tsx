"use client";

import { ChartSpline, List } from "lucide-react";
import dynamic from "next/dynamic";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { parseView, type HourlyView } from "@/lib/display";
import type { DayForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { type TemperatureUnit } from "@/lib/preferences";
import { HourlyList } from "./hourly-list";
import { useSwipe } from "./use-swipe";

// The chart library is only downloaded by people who use the curve.
const HourlyCurve = dynamic(() => import("./hourly-curve").then((m) => m.HourlyCurve), {
  loading: () => <Skeleton className="h-72" />,
});

type Props = {
  day: DayForecast;
  title: string;
  daySwitch: React.ReactNode;
  onStep: (by: -1 | 1) => void;
  /** The current hour, when the day shown is today. */
  currentHour: number | null;
  /** The best hour of the whole week, so a cloudy day looks like one. */
  best: number;
  temperatureUnit: TemperatureUnit;
  view: HourlyView;
  onViewChange: (view: HourlyView) => void;
};

export function HourlyCard({ day, title, daySwitch, onStep, currentHour, best, temperatureUnit, view, onViewChange }: Props) {
  const { t } = useLanguage();
  const { area, moving } = useSwipe(onStep);
  const hours = day.hours.filter((h) => h.kwh >= 0.005);

  return (
    <Tabs value={view} onValueChange={(value) => onViewChange(parseView(value))}>
      <Card {...area}>
        <CardHeader>
          <CardTitle className="self-center"><h2>{t.forecast.hourByHour}</h2></CardTitle>
          <CardDescription className="col-span-full mt-1 flex items-center gap-2.5">
            {daySwitch}
            {title}
          </CardDescription>
          <CardAction className="row-span-1">
            <TabsList aria-label={t.forecast.hourlyView}>
              <TabsTrigger value="list"><List aria-hidden /> {t.forecast.list}</TabsTrigger>
              <TabsTrigger value="curve"><ChartSpline aria-hidden /> {t.forecast.curve}</TabsTrigger>
            </TabsList>
          </CardAction>
        </CardHeader>
        <CardContent ref={moving}>
          {hours.length === 0 ? <p>{t.forecast.noProduction}</p> : (
            <>
              <TabsContent value="list"><HourlyList hours={hours} currentHour={currentHour} best={best} temperatureUnit={temperatureUnit} /></TabsContent>
              <TabsContent value="curve">
                <HourlyCurve key={day.date} hours={hours} title={title} currentHour={currentHour} best={best} temperatureUnit={temperatureUnit} />
              </TabsContent>
            </>
          )}
        </CardContent>
      </Card>
    </Tabs>
  );
}
