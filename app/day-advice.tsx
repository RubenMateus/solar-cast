import { WashingMachine } from "lucide-react";
import { type Advice, dayAdvice } from "@/lib/advice";
import { hourLabel } from "@/lib/dates";
import type { DayForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { cn } from "@/lib/utils";

// The word joiner (U+2060) keeps a range on one line.
const range = ({ from, to }: Advice) => `${hourLabel(from)}–\u2060${hourLabel(to)}`;

type Props = {
  day: DayForecast;
  /** The current hour, when the day shown is today. */
  currentHour: number | null;
  /** Suggested once today's best hours are over. */
  tomorrow: DayForecast | undefined;
};

export function DayAdvice({ day, currentHour, tomorrow }: Props) {
  const { t: { advice: t } } = useLanguage();
  const advice = dayAdvice(day, currentHour);
  if (!advice) return null;
  const next = advice.timing === "over" && tomorrow ? dayAdvice(tomorrow, null) : null;
  const heading = { ahead: t.best, now: t.bestNow, over: t.bestOver }[advice.timing];
  const sunny = day.hours.filter((h) => h.kwh >= 0.005);

  return (
    <div className="grid gap-3 border-t border-foreground/10 pt-4">
      <div aria-hidden>
        <div className="flex gap-1">
          {sunny.map((h) => {
            const best = h.hour >= advice.from && h.hour < advice.to;
            return (
              <span
                key={h.hour}
                className={cn(
                  "h-2.5 flex-1 rounded-full",
                  best ? "bg-strength-3" : "bg-foreground/15",
                  advice.timing === "over" && best && "opacity-50",
                )}
              />
            );
          })}
        </div>
        <div className="mt-1 flex justify-between text-[0.8125rem] text-muted-foreground tabular-nums">
          <span>{hourLabel(sunny[0].hour)}</span>
          <span>{hourLabel(sunny[sunny.length - 1].hour + 1)}</span>
        </div>
      </div>
      <div className="flex gap-3" aria-live="polite">
        <WashingMachine className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div>
          <h3 className="font-semibold">{fill(heading, { hours: range(advice), end: hourLabel(advice.to) })}</h3>
          <p className="text-sm">
            {advice.timing !== "over" && t.capacity[advice.capacity]}
            {next && `${fill(t.tomorrow, { hours: range(next) })} ${t.capacity[next.capacity]}`}
          </p>
        </div>
      </div>
    </div>
  );
}
