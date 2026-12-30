import { WashingMachine } from "lucide-react";
import { type Advice, type Capacity, dayAdvice, type Rating } from "@/lib/advice";
import { hourLabel } from "@/lib/dates";
import type { DayForecast } from "@/lib/forecast";
import { cn } from "@/lib/utils";

export const RATING_TEXT: Record<Rating, string> = {
  great: "Great solar day",
  good: "Good solar day",
  fair: "Fair solar day",
  poor: "Weak solar day",
};

const CAPACITY_TEXT: Record<Capacity, string> = {
  several: "Enough sun to run the dishwasher and washing machine together.",
  one: "Enough sun for one big appliance at a time, such as the dishwasher.",
  part: "The sun covers part of a dishwasher or washing machine cycle. The rest comes from your battery or the grid.",
  little: "Too little sun for big appliances. If they can wait, pick a sunnier day.",
};

const range = ({ from, to }: Advice) => `${hourLabel(from)}–${hourLabel(to)}`;

function heading(advice: Advice): string {
  if (advice.timing === "now") return `Best hours are now, until ${hourLabel(advice.to)}`;
  if (advice.timing === "over") return `Best hours were ${range(advice)}`;
  return `Best hours ${range(advice)}`;
}

type Props = {
  day: DayForecast;
  /** The current hour, when the day shown is today. */
  currentHour: number | null;
  /** Suggested once today's best hours are over. */
  tomorrow: DayForecast | undefined;
};

export function DayAdvice({ day, currentHour, tomorrow }: Props) {
  const advice = dayAdvice(day, currentHour);
  if (!advice) return null;
  const next = advice.timing === "over" && tomorrow ? dayAdvice(tomorrow, null) : null;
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
          <h3 className="font-semibold">{heading(advice)}</h3>
          <p className="text-sm">
            {advice.timing !== "over" && CAPACITY_TEXT[advice.capacity]}
            {next && `Tomorrow's best hours are ${range(next)}. ${CAPACITY_TEXT[next.capacity]}`}
          </p>
        </div>
      </div>
    </div>
  );
}
