"use client";

import { useState } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { hourLabel } from "@/lib/dates";
import { axisTicks } from "@/lib/display";
import type { HourForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { degrees, TEMPERATURE_UNITS, type TemperatureUnit } from "@/lib/preferences";

const TICK = { fill: "var(--muted-foreground)" };

type Props = { hours: HourForecast[]; title: string; currentHour: number | null; best: number; temperatureUnit: TemperatureUnit };

export function HourlyCurve({ hours, title, currentHour, best, temperatureUnit }: Props) {
  const { t, number, locale } = useLanguage();
  const [picked, setPicked] = useState<number | null>(null);
  const peak = hours.reduce((a, b) => (b.kwh > a.kwh ? b : a));
  const shown = hours.find((h) => h.hour === picked) ?? hours.find((h) => h.hour === currentHour) ?? peak;

  const pick = ({ activeLabel }: { activeLabel?: string | number }) => {
    if (activeLabel != null) setPicked(Number(activeLabel));
  };

  return (
    <>
      <p className="mb-3 flex items-baseline gap-5 rounded-lg bg-accent px-3 py-2 tabular-nums">
        <span>
          <b className="font-semibold">{hourLabel(shown.hour)}</b>
          {shown.hour === currentHour && <span className="ml-1.5 text-[0.8125rem] text-muted-foreground">{t.forecast.now}</span>}
        </span>
        <span><b className="font-semibold">{number(shown.kwh, 2)}</b> kWh</span>
        {shown.temperature !== null && <span><b className="font-semibold">{degrees(shown.temperature, temperatureUnit)}</b> {TEMPERATURE_UNITS[temperatureUnit]}</span>}
      </p>
      <ChartContainer
        config={{ kwh: { label: "kWh", color: "var(--chart-1)" } }}
        className="aspect-auto h-56 w-full"
        role="img"
        aria-label={fill(t.forecast.curveSummary, { day: title, hour: hourLabel(peak.hour), kwh: number(peak.kwh, 2) })}
      >
        <AreaChart data={hours} accessibilityLayer={false} margin={{ top: 8, right: 20, bottom: 0, left: 0 }}
          onMouseMove={pick} onClick={pick} onTouchStart={pick} onTouchMove={pick} onMouseLeave={() => setPicked(null)}>
          <defs>
            <linearGradient id="kwh-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-kwh)" stopOpacity={0.55} />
              <stop offset="100%" stopColor="var(--color-kwh)" stopOpacity={0.06} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} syncWithTicks />
          <XAxis dataKey="hour" tickFormatter={hourLabel} tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} tick={TICK} />
          <YAxis domain={[0, best]} ticks={axisTicks(best)} tickFormatter={(kwh: number) => kwh.toLocaleString(locale)} width={32} tickLine={false} axisLine={false} tick={TICK} />
          {/* Draws nothing, but the chart only reports the hour under the pointer when it has a tooltip. */}
          <ChartTooltip content={() => null} cursor={false} />
          <Area dataKey="kwh" type="monotone" stroke="var(--color-kwh)" strokeWidth={2} fill="url(#kwh-fill)" isAnimationActive={false} activeDot={false} />
          <ReferenceLine x={shown.hour} stroke="var(--foreground)" strokeOpacity={0.35} />
          <ReferenceDot x={shown.hour} y={shown.kwh} r={6} fill="var(--color-kwh)" stroke="var(--card)" strokeWidth={2} />
        </AreaChart>
      </ChartContainer>
      <p className="mt-3 text-center text-[0.8125rem] text-muted-foreground">{t.forecast.curveHint}</p>
    </>
  );
}
