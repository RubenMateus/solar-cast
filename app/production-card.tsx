"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { longDate } from "@/lib/dates";
import { difference, differenceLabel } from "@/lib/history";
import { saveProduction } from "./history/actions";

type Props = { day: string; today: string; forecast: number | null; actual: number | null };

/** Asks for one day's real total, right under the forecast. */
export function ProductionCard({ day, today, forecast, actual }: Props) {
  const [result, action, saving] = useActionState(saveProduction, null);
  const [kwh, setKwh] = useState(actual == null ? "" : String(actual));
  const error = result && ("errors" in result ? result.errors.kwh ?? result.errors.day : "problem" in result ? result.problem : null);
  const percent = forecast != null && actual != null ? difference(forecast, actual) : null;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(() => action({ day, kwh }));
  }

  return (
    <Card className="mt-3.5">
      <CardHeader>
        <CardTitle><h2>What did your panels make {day === today ? "today" : "yesterday"}?</h2></CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <form onSubmit={submit} noValidate className="grid gap-1.5">
          <Label htmlFor="kwh">Total for {longDate(day)} (kWh)</Label>
          <div className="flex gap-2">
            <Input id="kwh" value={kwh} onChange={(event) => setKwh(event.target.value)} inputMode="decimal" autoComplete="off"
              className="h-11 max-w-60" aria-invalid={error ? true : undefined} aria-describedby="kwh-note" />
            <Button type="submit" disabled={saving} className="h-11 px-5 text-base">{saving ? "Saving…" : "Save"}</Button>
          </div>
          <p id="kwh-note" role="status" className={error ? "text-destructive" : "text-muted-foreground"}>
            {error || [
              result && "saved" in result && "Saved.",
              forecast == null ? "No forecast was saved for this day." : `The forecast was ${forecast.toFixed(1)} kWh.`,
              percent != null && (percent === 0 ? "You made the same." : `You made ${differenceLabel(percent)}.`),
            ].filter(Boolean).join(" ")}
          </p>
        </form>
        <Link href="/history" className={buttonVariants({ variant: "outline", className: "h-11 justify-self-start" })}>
          Compare past days
        </Link>
      </CardContent>
    </Card>
  );
}
