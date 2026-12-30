import type { Strength } from "@/lib/display";

export const STRENGTH_COLOURS: Record<Strength, string> = {
  1: "bg-strength-1",
  2: "bg-strength-2",
  3: "bg-strength-3",
  4: "bg-strength-4",
};

export function StrengthLegend() {
  return (
    <p className="mt-3 flex items-center justify-center gap-1 text-[0.8125rem] text-muted-foreground">
      <span className="mr-1">Weaker sun</span>
      {Object.values(STRENGTH_COLOURS).map((colour) => (
        <span key={colour} className={`h-2 w-4 rounded-xs ${colour}`} />
      ))}
      <span className="ml-1">Stronger</span>
    </p>
  );
}
