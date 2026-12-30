"use client";

import Link from "next/link";
import { startTransition, useActionState, useLayoutEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { difference, HISTORY_DAYS } from "@/lib/history";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { saveProduction } from "./history/actions";

type Props = { day: string; today: string; forecast: number | null; actual: number | null };

/** Asks for one day's real total, right under the forecast. */
export function ProductionCard({ day, today, forecast, actual }: Props) {
  const { t: { history: t, settings: { saving: savingText } }, number, percent: percentText, longDate, typed } = useLanguage();
  const [result, action, saving] = useActionState(saveProduction, null);
  const [kwh, setKwh] = useState(actual == null ? "" : typed(actual));
  const input = useRef<HTMLInputElement>(null);
  // The field can be used before the page's scripts load, and React doesn't hear about that.
  useLayoutEffect(() => setKwh(input.current!.value), []);
  const mistake = result && "errors" in result ? result.errors.kwh ?? result.errors.day : undefined;
  const error = mistake ? fill(t.errors[mistake], { days: HISTORY_DAYS }) : result && "notSaved" in result ? t.notSaved : null;
  const percent = forecast != null && actual != null ? difference(forecast, actual) : null;
  const comparison = percent === null ? null
    : percent === 0 ? t.youMadeSame
    : fill(percent > 0 ? t.youMadeMore : t.youMadeLess, { percent: percentText(Math.abs(percent)) });

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(() => action({ day, kwh }));
  }

  return (
    <Card className="mt-3.5">
      <CardHeader>
        <CardTitle><h2>{day === today ? t.askToday : t.askYesterday}</h2></CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <form onSubmit={submit} noValidate className="grid gap-1.5">
          <Label htmlFor="kwh">{fill(t.totalFor, { day: longDate(day) })}</Label>
          <div className="flex gap-2">
            <Input id="kwh" ref={input} value={kwh} onChange={(event) => setKwh(event.target.value)} inputMode="decimal" autoComplete="off"
              className="h-11 max-w-60" aria-invalid={error ? true : undefined} aria-describedby="kwh-note" />
            <Button type="submit" disabled={saving} className="h-11 px-5 text-base">{saving ? savingText : t.save}</Button>
          </div>
          <p id="kwh-note" role="status" className={error ? "text-destructive" : "text-muted-foreground"}>
            {error || [
              result && "saved" in result && t.saved,
              forecast == null ? t.noForecast : fill(t.forecastWas, { kwh: number(forecast, 1) }),
              comparison,
            ].filter(Boolean).join(" ")}
          </p>
        </form>
        <Link href="/history" className={buttonVariants({ variant: "outline", className: "h-11 justify-self-start" })}>
          {t.compare}
        </Link>
      </CardContent>
    </Card>
  );
}
