import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { hourLabel } from "@/lib/dates";
import { strength } from "@/lib/display";
import type { HourForecast } from "@/lib/forecast";
import { useLanguage } from "@/lib/i18n/client";
import { degrees, TEMPERATURE_UNITS, type TemperatureUnit } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { STRENGTH_COLOURS, StrengthLegend } from "./strength-legend";

type Props = { hours: HourForecast[]; currentHour: number | null; best: number; temperatureUnit: TemperatureUnit };

export function HourlyList({ hours, currentHour, best, temperatureUnit }: Props) {
  const { t, number } = useLanguage();
  return (
    <>
      <Table className="table-fixed text-[0.9375rem] tabular-nums">
        <TableHeader className="[&_tr]:border-0">
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-8 w-28 font-normal text-muted-foreground">{t.forecast.hour}</TableHead>
            <TableHead className="h-8" aria-hidden />
            <TableHead className="h-8 w-14 text-right font-normal text-muted-foreground">kWh</TableHead>
            <TableHead className="h-8 w-10 text-right font-normal text-muted-foreground">{TEMPERATURE_UNITS[temperatureUnit]}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {hours.map((h) => {
            const current = h.hour === currentHour;
            return (
              <TableRow
                key={h.hour}
                aria-current={current ? "time" : undefined}
                className={cn("h-8 border-0 hover:bg-transparent", current && "bg-accent font-semibold hover:bg-accent")}
              >
                <th scope="row" className={cn("rounded-l-lg px-2 text-left", current ? "font-semibold" : "font-normal")}>
                  {hourLabel(h.hour)}
                  {current && <span className="ml-1.5 text-xs font-medium text-muted-foreground">{t.forecast.now}</span>}
                </th>
                <TableCell className="p-0" aria-hidden>
                  <div
                    className={cn("h-2.5 rounded-l-xs rounded-r-md", STRENGTH_COLOURS[strength(h.kwh, best)])}
                    style={{ width: `${(h.kwh / best) * 100}%` }}
                  />
                </TableCell>
                <TableCell className="px-1 py-0 text-right">{number(h.kwh, 2)}</TableCell>
                <TableCell className="rounded-r-lg py-0 pr-2 pl-0 text-right text-muted-foreground">
                  {h.temperature === null ? "–" : degrees(h.temperature, temperatureUnit)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <StrengthLegend />
    </>
  );
}
