"use client";

import { useState } from "react";
import type { DayForecast } from "@/lib/forecast";

type Props = { days: DayForecast[]; now: { date: string; hour: number } };

const label = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00Z`));

export function ForecastView({ days, now }: Props) {
  const [picked, setPicked] = useState(days[0].date);
  const day = days.find((d) => d.date === picked) ?? days[0];
  const isToday = day.date === now.date;
  const bestDay = Math.max(...days.map((d) => d.kwh), 0.1);
  // One scale for the whole week, so a cloudy day looks like one.
  const bestHour = Math.max(...days.flatMap((d) => d.hours.map((h) => h.kwh)), 0.1);
  const daylight = day.hours.filter((h) => h.kwh >= 0.005);
  const total = days.reduce((sum, d) => sum + d.kwh, 0);

  return (
    <>
      <section aria-live="polite" className="headline">
        <h2>{isToday ? "Today" : label(day.date, { weekday: "long", day: "numeric", month: "long" })}</h2>
        <p className="figure">{day.kwh.toFixed(1)} <span>kWh expected</span></p>
      </section>

      <section aria-label="Daily forecast">
        <div className="days">
          {days.map((d) => (
            <button key={d.date} aria-pressed={d.date === day.date} onClick={() => setPicked(d.date)}
              aria-label={`${label(d.date, { weekday: "long", day: "numeric", month: "long" })}, ${d.kwh.toFixed(1)} kWh`}>
              <span className="column">
                <span className="value">{d.kwh.toFixed(1)}</span>
                <span className="bar" style={{ height: `calc((100% - 1.5rem) * ${d.kwh / bestDay})` }} />
              </span>
              <span className="weekday">{d.date === now.date ? "Today" : label(d.date, { weekday: "short" })}</span>
              <span className="date">{label(d.date, { day: "numeric" })}</span>
            </button>
          ))}
        </div>
        <p className="note">{total.toFixed(0)} kWh over {days.length} days</p>
      </section>

      <section>
        <h2>Hour by hour</h2>
        {daylight.length === 0 ? <p>No production expected.</p> : (
          <table>
            <thead><tr><th>From</th><th aria-hidden="true" /><th>kWh</th><th>°C</th></tr></thead>
            <tbody>
              {daylight.map((h) => {
                const current = isToday && h.hour === now.hour;
                return (
                  <tr key={h.hour} aria-current={current ? "time" : undefined}>
                    <th scope="row">{String(h.hour).padStart(2, "0")}:00{current && <small>now</small>}</th>
                    <td className="track" aria-hidden="true"><span style={{ width: `${(h.kwh / bestHour) * 100}%` }} /></td>
                    <td>{h.kwh.toFixed(2)}</td>
                    <td>{h.temperature === null ? "–" : Math.round(h.temperature)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
