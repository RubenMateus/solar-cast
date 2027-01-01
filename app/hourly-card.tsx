"use client";

import { ChartSpline, List } from "lucide-react";
import dynamic from "next/dynamic";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { parseView, type HourlyView } from "@/lib/display";
import { useLanguage } from "@/lib/i18n/client";
import { type TemperatureUnit } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { DaySlides, type ShownDays } from "./day-slides";
import { HourlyList } from "./hourly-list";
import { useSwipe } from "./use-swipe";

// The chart library is only downloaded by people who use the curve.
const HourlyCurve = dynamic(() => import("./hourly-curve").then((m) => m.HourlyCurve), {
  loading: () => <Skeleton className="h-72" />,
});

type Props = {
  days: ShownDays;
  /** The arrows, when there is more than one day. */
  daySwitch: React.ReactNode;
  onStep: (by: -1 | 1) => void;
  /** The best hour of the whole week, so a cloudy day looks like one. */
  best: number;
  temperatureUnit: TemperatureUnit;
  view: HourlyView;
  onViewChange: (view: HourlyView) => void;
};

export function HourlyCard({ days, daySwitch, onStep, best, temperatureUnit, view, onViewChange }: Props) {
  const { t } = useLanguage();
  const { area, track, slides } = useSwipe(onStep, !!daySwitch);
  const Hours = { list: HourlyList, curve: HourlyCurve }[view];

  return (
    <Tabs value={view} onValueChange={(value) => onViewChange(parseView(value))}>
      <Card {...area} className={cn("gap-2", area.className)}>
        <CardHeader>
          <CardTitle className="self-center"><h2>{t.forecast.hourByHour}</h2></CardTitle>
          <CardAction className="row-span-1">
            <TabsList aria-label={t.forecast.hourlyView}>
              <TabsTrigger value="list"><List aria-hidden /> {t.forecast.list}</TabsTrigger>
              <TabsTrigger value="curve"><ChartSpline aria-hidden /> {t.forecast.curve}</TabsTrigger>
            </TabsList>
          </CardAction>
        </CardHeader>
        <CardContent>
          <TabsContent key={view} value={view}>
            <DaySlides track={track} slides={slides} days={days}>
              {({ day, title, currentHour }) => {
                const hours = day.hours.filter((h) => h.kwh >= 0.005);
                return (
                  <>
                    <div className="mb-4 flex items-center gap-2.5 text-muted-foreground">
                      {daySwitch}
                      {title}
                    </div>
                    {hours.length === 0 ? <p>{t.forecast.noProduction}</p> : (
                      <Hours key={day.date} hours={hours} title={title} currentHour={currentHour} best={best} temperatureUnit={temperatureUnit} />
                    )}
                  </>
                );
              }}
            </DaySlides>
          </TabsContent>
        </CardContent>
      </Card>
    </Tabs>
  );
}
