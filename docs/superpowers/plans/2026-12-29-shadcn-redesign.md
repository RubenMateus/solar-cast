# shadcn Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the forecast page with shadcn components and add a List/Curve switch to the hourly card.

**Architecture:** Pure display rules (weather icon, strength step) live in `lib/` with tests. The client view is split into one component per card. The server page reads the saved view from a cookie.

**Tech Stack:** Next.js 16, React 19, Tailwind 4, shadcn/ui, Recharts (through shadcn's chart), lucide-react, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-29-shadcn-redesign-design.md`

## Global Constraints

- The forecast calculation does not change.
- Colours and strength thresholds are the spec's table, verbatim.
- Light and dark follow the device setting.
- The repository is public: never commit home coordinates.

## Review Focus

- Weather codes missing from a response: the page still shows kWh, and leaves the icon out rather than guessing (Tasks 1, 3).
- A day or week with no production: no division by zero; the hourly card says "No production expected." (Tasks 1, 3).
- An unknown value in the view cookie: falls back to List (Task 1).
- Switching days while an hour is selected on the curve: the readout moves to the new day (Task 3).
- A 320 px wide phone: no sideways scrolling (Task 3).

### Task 1: Display rules

**Files:** Create `lib/weather.ts`, `lib/display.ts`, `lib/weather.test.ts`, `lib/display.test.ts`. Modify `lib/forecast.ts`, `lib/forecast.test.ts`.

**Interfaces (produces):**
- `type Weather = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm"`
- `weatherFromCode(code: number): Weather | null`
- `mainWeather(kinds: (Weather | null)[]): Weather | null`: most common; a tie goes to the worse one
- `strength(kwh: number, best: number): 1 | 2 | 3 | 4`
- `type HourlyView = "list" | "curve"`, `VIEW_COOKIE = "hourly-view"`, `parseView(value: string | undefined): HourlyView`
- `DayForecast` gains `weather: Weather | null`; `WeatherResponse.hourly` gains optional `weather_code`

- [x] Write failing tests for each function, including the Review Focus cases
- [x] Run `npm test`; expect the new tests to fail
- [x] Implement, and request `weather_code` in `forecastUrl`
- [x] Run `npm test`; expect all to pass, then commit

### Task 2: shadcn and theme

**Files:** Create `components.json`, `postcss.config.mjs`, `lib/utils.ts`, `components/ui/{button,card,chart,skeleton,table,tabs}.tsx`. Modify `app/globals.css`, `app/layout.tsx`, `package.json`.

- [x] Install Tailwind 4 and add the components with the shadcn CLI
- [x] Set the warm colours as theme variables, with `--strength-1` to `--strength-4`, and make `dark:` follow the device setting
- [x] Run `npm run typecheck` and `npm run build`; expect both to pass, then commit

### Task 3: The page

**Files:** Create `app/day-summary.tsx`, `app/week-card.tsx`, `app/hourly-card.tsx`, `app/hourly-curve.tsx`, `app/weather-icon.tsx`. Modify `app/forecast-view.tsx`, `app/page.tsx`, `app/loading.tsx`, `app/error.tsx`.

**Consumes:** everything Task 1 produces, and Task 2's components.

- [x] Build the cards to match the mockups, and load the curve only when it is chosen
- [x] In a browser with sample weather, check: day picking, the switch, the view after a reload, the curve readout, a day without production, 320 px, 390 px and 1280 px widths, light and dark
- [x] Run `npm test`, `npm run typecheck` and `npm run build`; expect all to pass, then commit
- [x] Update `README.md` and `docs/design.md`, and open a pull request
