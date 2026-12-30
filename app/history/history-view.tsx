"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dateLabel, longDate } from "@/lib/dates";
import { difference, differenceLabel, summarise, type HistoryDay } from "@/lib/history";
import { cn } from "@/lib/utils";
import { saveProduction } from "./actions";

type Props = { history: HistoryDay[]; first: string; today: string; initialDay: string };

const shortDate = (day: string) => dateLabel(day, { weekday: "short", day: "numeric", month: "short" });

export function HistoryView({ history, first, today, initialDay }: Props) {
  const [result, action, saving] = useActionState(saveProduction, null);
  const actualFor = (day: string) => {
    const actual = history.find((d) => d.day === day)?.actual;
    return actual == null ? "" : String(actual);
  };
  const [day, setDay] = useState(initialDay);
  const [kwh, setKwh] = useState(() => actualFor(initialDay));
  const input = useRef<HTMLInputElement>(null);
  const errors = result && "errors" in result ? result.errors : {};
  const status = result && ("problem" in result ? result.problem
    : "saved" in result ? `${result.saved.kwh === null ? "Removed" : "Saved"} ${longDate(result.saved.day)}.` : null);
  const failed = result !== null && "problem" in result;

  function pick(next: string) {
    setDay(next);
    setKwh(actualFor(next));
  }
  function edit(next: string) {
    pick(next);
    input.current?.focus();
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(() => action({ day, kwh }));
  }
  function remove() {
    setKwh("");
    startTransition(() => action({ day, kwh: null }));
  }

  return (
    <div className="grid items-start gap-3.5 lg:grid-cols-2">
      <div className="grid gap-3.5">
        <Summary history={history} />
        <Card>
          <CardHeader><CardTitle><h2>What your panels made</h2></CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submit} noValidate className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid min-w-0 content-start gap-1.5">
                  <Label htmlFor="day">Day</Label>
                  <Input id="day" type="date" value={day} min={first} max={today} className="h-11 appearance-none"
                    aria-invalid={errors.day ? true : undefined} aria-describedby={errors.day ? "day-note" : undefined}
                    onChange={(event) => pick(event.target.value)} />
                  {errors.day && <p id="day-note" className="text-destructive">{errors.day}</p>}
                </div>
                <div className="grid min-w-0 content-start gap-1.5">
                  <Label htmlFor="kwh">Total (kWh)</Label>
                  <Input id="kwh" ref={input} value={kwh} inputMode="decimal" autoComplete="off" className="h-11"
                    aria-invalid={errors.kwh ? true : undefined} aria-describedby={errors.kwh ? "kwh-note" : undefined}
                    onChange={(event) => setKwh(event.target.value)} />
                  {errors.kwh && <p id="kwh-note" className="text-destructive">{errors.kwh}</p>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={saving} className="h-11 px-5 text-base">{saving ? "Saving…" : "Save"}</Button>
                {actualFor(day) !== "" && (
                  <Button type="button" variant="ghost" disabled={saving} className="h-11" onClick={remove}>Remove</Button>
                )}
                <p role="status" className={failed ? "text-destructive" : "text-muted-foreground"}>{!saving && status}</p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
      <Days history={history} onEdit={edit} />
    </div>
  );
}

function Summary({ history }: { history: HistoryDay[] }) {
  const { days, forecast, actual, percent } = summarise(history);
  return (
    <Card className="bg-linear-135 from-glow-from to-glow-to">
      <CardContent>
        <h2 className="font-medium">Forecast and reality</h2>
        {days === 0 || percent === null ? (
          <p className="mt-1">
            Each evening at 20:00 the app saves the forecast for the next day. Type in what your panels really made, and the comparison shows up here.
          </p>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-6xl font-bold tracking-tighter">{Math.abs(percent)}%</span>
              {percent === 0 ? "off the forecast" : percent > 0 ? "more than forecast" : "less than forecast"}
            </p>
            <p className="mt-1">
              {actual.toFixed(1)} kWh made and {forecast.toFixed(1)} kWh forecast, over {days} {days === 1 ? "day" : "days"}.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Days({ history, onEdit }: { history: HistoryDay[]; onEdit: (day: string) => void }) {
  if (history.length === 0) return null;
  const most = Math.max(...history.flatMap((d) => [d.forecast ?? 0, d.actual ?? 0]));
  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>Day by day</h2></CardTitle>
        <p className="flex gap-4 text-muted-foreground" aria-hidden>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-input" /> Forecast</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-strength-3" /> Made</span>
        </p>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {history.map(({ day, forecast, actual }) => {
            const percent = forecast != null && actual != null ? difference(forecast, actual) : null;
            return (
              <li key={day} className="grid gap-1.5 py-3 first:pt-0 last:pb-0">
                <div className="flex min-h-11 items-center justify-between gap-2">
                  <span className="font-medium">{shortDate(day)}</span>
                  {percent !== null && <span className="ml-auto text-muted-foreground">{differenceLabel(percent)}</span>}
                  <Button variant={actual == null ? "outline" : "ghost"} className="h-11" onClick={() => onEdit(day)}
                    aria-label={`${actual == null ? "Add" : "Change"} the total for ${longDate(day)}`}>
                    {actual == null ? "Add total" : "Change"}
                  </Button>
                </div>
                <Bar label="Forecast" kwh={forecast} most={most} className="bg-input" />
                <Bar label="Made" kwh={actual} most={most} className="bg-strength-3" />
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function Bar({ label, kwh, most, className }: { label: string; kwh: number | null; most: number; className: string }) {
  return (
    <div className="grid grid-cols-[1fr_4.5rem] items-center gap-2 tabular-nums">
      <span className={cn("h-2.5 min-w-0.5 rounded-r-sm", kwh == null ? "w-0 min-w-0" : className)}
        style={{ width: most > 0 && kwh != null ? `${(kwh / most) * 100}%` : undefined }} />
      <span className="text-right">
        <span className="sr-only">{label}: </span>
        {kwh == null ? <span className="text-muted-foreground"><span aria-hidden>–</span><span className="sr-only">none</span></span> : `${kwh.toFixed(1)} kWh`}
      </span>
    </div>
  );
}
