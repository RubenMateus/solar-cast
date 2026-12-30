import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/client";

type Props = { onStep: (by: -1 | 1) => void };

/** Arrows to the day before and after. They sit before the day's name, so they stay put when it changes length. */
export function DaySwitch({ onStep }: Props) {
  const { t } = useLanguage();
  return (
    <div className="flex shrink-0 gap-1">
      <Button variant="outline" size="icon" className="bg-transparent" aria-label={t.forecast.previousDay} onClick={() => onStep(-1)}>
        <ChevronLeft aria-hidden />
      </Button>
      <Button variant="outline" size="icon" className="bg-transparent" aria-label={t.forecast.nextDay} onClick={() => onStep(1)}>
        <ChevronRight aria-hidden />
      </Button>
    </div>
  );
}
