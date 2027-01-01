import type { DayForecast } from "@/lib/forecast";
import { cn } from "@/lib/utils";
import type { Slides } from "./use-swipe";

export type ShownDay = {
  day: DayForecast;
  title: string;
  /** The current hour, when the day is today. */
  currentHour: number | null;
  /** The day after, when the day is today. */
  tomorrow: DayForecast | undefined;
};
/** The day on the cards, and the ones a swipe away. */
export type ShownDays = Record<"previous" | "current" | "next", ShownDay>;

type Props = {
  track: React.Ref<HTMLDivElement>;
  slides: Slides;
  days: ShownDays;
  children: (shown: ShownDay) => React.ReactNode;
};

/** The current day and, during a swipe, the day next to it. They lie one card's width apart. */
export function DaySlides({ track, slides: { beside, flipped }, days, children }: Props) {
  return (
    <div ref={track} className="relative">
      <div key={flipped ? "b" : "a"}>{children(days.current)}</div>
      {beside && (
        <div
          key={flipped ? "a" : "b"}
          aria-hidden
          inert
          className={cn(
            "absolute top-0 w-full",
            beside === "next" ? "left-[calc(100%+var(--card-spacing)*2)]" : "right-[calc(100%+var(--card-spacing)*2)]",
          )}
        >
          {children(days[beside])}
        </div>
      )}
    </div>
  );
}
