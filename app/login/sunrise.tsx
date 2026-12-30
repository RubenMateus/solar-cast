import { strength } from "@/lib/display";
import { cn } from "@/lib/utils";
import { STRENGTH_COLOURS } from "../strength-legend";

/** The sun from the logo. It rises from behind whatever is placed over its lower half. */
export function Sun() {
  return (
    <div aria-hidden className="absolute top-0 left-1/2 -z-10 size-56 -translate-x-1/2">
      <div className="absolute -inset-40 rounded-full bg-glow-to/25" />
      <div className="absolute -inset-24 rounded-full bg-glow-to/35" />
      <div className="absolute -inset-10 rounded-full bg-glow-to/60" />
      <div className="absolute inset-0 rounded-full bg-linear-to-b from-[#ffcf70] to-[#f0a02a]" />
    </div>
  );
}

const HOURS = 15;

/** A sunny day's hourly bars along the bottom of the page. Decoration, not a forecast. */
export function DayBars() {
  return (
    <div aria-hidden className="absolute inset-x-0 bottom-0 -z-20 mx-auto flex h-[17dvh] max-w-5xl items-end gap-1.5 px-4 opacity-30 sm:gap-3 dark:opacity-25">
      {Array.from({ length: HOURS }, (_, hour) => {
        const sun = Math.sin(((hour + 0.5) / HOURS) * Math.PI) ** 1.5;
        return <div key={hour} className={cn("flex-1 rounded-t-lg", STRENGTH_COLOURS[strength(sun, 1)])} style={{ height: `${sun * 100}%` }} />;
      })}
    </div>
  );
}
