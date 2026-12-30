"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useLayoutEffect, useRef, useState, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { difference, estimateSavings, HISTORY_DAYS, summarise, type HistoryDay, type Prices } from "@/lib/history";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { cn } from "@/lib/utils";
import { deleteDay, saveProduction } from "./actions";

/** How many past days the list starts with, and how many "Show more" adds. */
const FIRST_DAYS = 7;
const MORE_DAYS = 30;

type Props = { history: HistoryDay[]; first: string; today: string; initialDay: string; prices: Prices };

export function HistoryView({ history, first, today, initialDay, prices }: Props) {
  const { t: { history: t, settings: { saving: savingText } }, longDate, typed } = useLanguage();
  const [result, action, saving] = useActionState(saveProduction, null);
  const actualFor = (day: string) => {
    const actual = history.find((d) => d.day === day)?.actual;
    return actual == null ? "" : typed(actual);
  };
  const [day, setDay] = useState(initialDay);
  const [kwh, setKwh] = useState(() => actualFor(initialDay));
  const dayInput = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const errors = result && "errors" in result ? result.errors : {};
  const status = result && ("notSaved" in result ? t.notSaved
    : "saved" in result ? `${longDate(result.saved.day)}: ${result.saved.kwh === null ? t.removed : t.saved}` : null);
  const failed = result !== null && "notSaved" in result;

  // The fields can be used before the page's scripts load, and React doesn't hear about that.
  useLayoutEffect(() => {
    const pickedDay = dayInput.current!.value;
    const typedKwh = input.current!.value;
    setDay(pickedDay);
    // A total that nobody typed belongs to the first day, so show the picked day's instead.
    setKwh((shown) => (typedKwh === shown ? actualFor(pickedDay) : typedKwh));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only for what happened before the scripts loaded
  }, []);

  function pick(next: string) {
    setDay(next);
    setKwh(actualFor(next));
  }
  function edit(next: string) {
    pick(next);
    input.current?.focus();
  }
  function clearDeleted(deleted: string) {
    if (dayInput.current?.value === deleted) setKwh("");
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
        <Savings history={history} prices={prices} />
        <Card>
          <CardHeader><CardTitle><h2>{t.formTitle}</h2></CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submit} noValidate className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid min-w-0 content-start gap-1.5">
                  <Label htmlFor="day">{t.day}</Label>
                  <Input id="day" ref={dayInput} type="date" value={day} min={first} max={today} className="h-11 appearance-none"
                    aria-invalid={errors.day ? true : undefined} aria-describedby={errors.day ? "day-note" : undefined}
                    onChange={(event) => pick(event.target.value)} />
                  {errors.day && <p id="day-note" className="text-destructive">{fill(t.errors[errors.day], { days: HISTORY_DAYS })}</p>}
                </div>
                <div className="grid min-w-0 content-start gap-1.5">
                  <Label htmlFor="kwh">{t.total}</Label>
                  <Input id="kwh" ref={input} value={kwh} inputMode="decimal" autoComplete="off" className="h-11"
                    aria-invalid={errors.kwh ? true : undefined} aria-describedby={errors.kwh ? "kwh-note" : undefined}
                    onChange={(event) => setKwh(event.target.value)} />
                  {errors.kwh && <p id="kwh-note" className="text-destructive">{t.errors[errors.kwh]}</p>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={saving} className="h-11 px-5 text-base">{saving ? savingText : t.save}</Button>
                {actualFor(day) !== "" && (
                  <Button type="button" variant="ghost" disabled={saving} className="h-11" onClick={remove}>{t.remove}</Button>
                )}
                <p role="status" className={failed ? "text-destructive" : "text-muted-foreground"}>{!saving && status}</p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
      <Days history={history} today={today} onEdit={edit} onDeleted={clearDeleted} />
    </div>
  );
}

function Summary({ history }: { history: HistoryDay[] }) {
  const { t: { history: t }, number, percent: percentText } = useLanguage();
  const { days, forecast, actual, percent } = summarise(history);
  return (
    <Card className="bg-linear-135 from-glow-from to-glow-to">
      <CardContent>
        <h2 className="font-medium">{t.summary}</h2>
        {days === 0 || percent === null ? (
          <p className="mt-1">{t.summaryEmpty}</p>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-6xl font-bold tracking-tighter">{percentText(Math.abs(percent))}</span>
              {percent === 0 ? t.offForecast : percent > 0 ? t.moreThanForecast : t.lessThanForecast}
            </p>
            <p className="mt-1">
              {fill(t.totals, { actual: number(actual, 1), forecast: number(forecast, 1), days })}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Savings({ history, prices }: { history: HistoryDay[]; prices: Prices }) {
  const { t: { savings: t }, number, money } = useLanguage();
  const { days, kwh, allUsed, allSold } = estimateSavings(history, prices);
  const missing = allUsed === null ? (allSold === null ? t.addBoth : t.addImport) : allSold === null ? t.addExport : null;
  const known = allUsed !== null || allSold !== null;
  return (
    <Card>
      <CardHeader><CardTitle><h2>{t.title}</h2></CardTitle></CardHeader>
      <CardContent className="grid gap-3">
        {known && days === 0 && <p>{t.empty}</p>}
        {known && days > 0 && (
          <>
            <div className="grid gap-1">
              {allUsed !== null && <Amount euros={money(allUsed)} when={t.usedAtHome} />}
              {allSold !== null && <Amount euros={money(allSold)} when={t.sold} />}
            </div>
            {allUsed !== null && allSold !== null && <p>{t.inBetween}</p>}
            <p className="text-muted-foreground">{fill(t.basis, { kwh: number(kwh, 1), days })}</p>
          </>
        )}
        {missing && (
          <>
            <p>{missing}</p>
            <Link href="/settings#prices" className={buttonVariants({ variant: "outline", className: "h-11 justify-self-start" })}>{t.addPrices}</Link>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Amount({ euros, when }: { euros: string; when: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className="text-3xl font-bold tracking-tight tabular-nums">{euros}</span> {when}
    </p>
  );
}

type DaysProps = { history: HistoryDay[]; today: string; onEdit: (day: string) => void; onDeleted: (day: string) => void };

function Days({ history, today, onEdit, onDeleted }: DaysProps) {
  const { t: { history: t }, percent: percentText, shortDate, longDate } = useLanguage();
  const [pastDays, setPastDays] = useState(FIRST_DAYS);
  const [asking, setAsking] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [deleted, setDeleted] = useState<string | null>(null);
  const [deleting, startDeleting] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);

  function ask(day: string | null) {
    setAsking(day);
    setFailed(false);
    setDeleted(null);
  }
  function remove(day: string) {
    startDeleting(async () => {
      const worked = await deleteDay(day).catch(() => false);
      setFailed(!worked);
      if (!worked) return;
      setAsking(null);
      setDeleted(day);
      onDeleted(day);
      // The button that was pressed is gone, so keep keyboard users in the list.
      heading.current?.focus();
    });
  }

  if (history.length === 0) return null;
  const shown = history.filter((d) => d.day > today).length + pastDays;
  const most = Math.max(...history.flatMap((d) => [d.forecast ?? 0, d.actual ?? 0]));
  return (
    <Card>
      <CardHeader>
        <CardTitle><h2 ref={heading} tabIndex={-1} className="outline-none">{t.dayByDay}</h2></CardTitle>
        <p className="flex gap-4 text-muted-foreground" aria-hidden>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-input" /> {t.forecast}</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-strength-3" /> {t.made}</span>
        </p>
        {deleted && <p role="status" className="text-muted-foreground">{longDate(deleted)}: {t.deleted}</p>}
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {history.slice(0, shown).map(({ day, forecast, actual }) => {
            const upcoming = day > today;
            const percent = forecast != null && actual != null ? difference(forecast, actual) : null;
            return (
              <li key={day} className="grid gap-1.5 py-3 first:pt-0 last:pb-0">
                <div className="flex min-h-11 items-center justify-between gap-2">
                  <span className="font-medium">{shortDate(day)}</span>
                  {upcoming && <span className="text-muted-foreground">{t.tomorrow}</span>}
                  {percent !== null && (
                    <span className="ml-auto text-right text-muted-foreground">
                      {percent === 0 ? t.same : fill(percent > 0 ? t.more : t.less, { percent: percentText(Math.abs(percent)) })}
                    </span>
                  )}
                  {!upcoming && (
                    <div className="flex">
                      <Button variant={actual == null ? "outline" : "ghost"} className="h-11" onClick={() => onEdit(day)}
                        aria-label={`${actual == null ? t.addTotal : t.change}: ${longDate(day)}`}>
                        {actual == null ? t.addTotal : t.change}
                      </Button>
                      <Button variant="ghost" className="size-11 text-muted-foreground" onClick={() => ask(day)}
                        aria-label={`${t.delete}: ${longDate(day)}`}>
                        <Trash2 />
                      </Button>
                    </div>
                  )}
                </div>
                {forecast == null
                  ? <p className="text-muted-foreground">{t.noForecast}</p>
                  : <Bar label={t.forecast} kwh={forecast} most={most} className="bg-input" />}
                {!upcoming && <Bar label={t.made} kwh={actual} most={most} className="bg-strength-3" />}
                {asking === day && (
                  <div className="mt-1.5 grid gap-2 rounded-lg bg-muted p-3">
                    <p>{t.deleteQuestion}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="destructive" className="h-11" disabled={deleting} onClick={() => remove(day)}>{t.delete}</Button>
                      <Button variant="ghost" className="h-11" disabled={deleting} autoFocus onClick={() => ask(null)}>{t.cancel}</Button>
                    </div>
                    {failed && <p role="alert" className="text-destructive">{t.notDeleted}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {history.length > shown && (
          <Button variant="outline" className="mt-3 h-11 w-full" onClick={() => setPastDays(pastDays + MORE_DAYS)}>{t.showMore}</Button>
        )}
      </CardContent>
    </Card>
  );
}

function Bar({ label, kwh, most, className }: { label: string; kwh: number | null; most: number; className: string }) {
  const { t, number } = useLanguage();
  return (
    <div className="grid grid-cols-[1fr_4.5rem] items-center gap-2 tabular-nums">
      <span className={cn("h-2.5 min-w-0.5 rounded-r-sm", kwh == null ? "w-0 min-w-0" : className)}
        style={{ width: most > 0 && kwh != null ? `${(kwh / most) * 100}%` : undefined }} />
      <span className="text-right">
        <span className="sr-only">{label}: </span>
        {kwh == null ? <span className="text-muted-foreground"><span aria-hidden>–</span><span className="sr-only">{t.history.none}</span></span> : `${number(kwh, 1)} kWh`}
      </span>
    </div>
  );
}
