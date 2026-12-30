# Redesign with shadcn components

Approved by Ruben on 2026-12-29 from mockups, with one change: offer both hourly views behind a switch.

**Why:** the app should be pleasant to check every day, and the coming login, setup and production pages should share its look without extra styling work.

## What changes

- shadcn components and Tailwind replace the hand-written styles. The forecast calculation does not change.
- **Look:** warm and sunny. Soft cards on cream, or on warm near-black in dark mode. It follows the device's light or dark setting.
- **Top card:** the chosen day, its expected kWh and a weather icon.
- **Next 7 days:** a weather icon, kWh, bar and date per day. Picking a day updates the other two cards.
- **Hour by hour:** a List/Curve switch in the card's header.
  - List: each hour's bar, kWh and temperature, with the current hour highlighted.
  - Curve: the day as one curve. Pointing at or tapping an hour shows its kWh and temperature above it. It starts on the current hour, or on the best hour for other days.
- **Bar colour shows strength** in four amber steps, relative to the week's best day or hour. Stronger is darker in light mode and brighter in dark mode.

| Share of the week's best | Step | Light | Dark |
|---|---|---|---|
| 85% or more | 4 | `#984a00` | `#ffc65c` |
| 60% or more | 3 | `#b86500` | `#d9952f` |
| 33% or more | 2 | `#d08212` | `#a9701f` |
| below 33% | 1 | `#e3a336` | `#7d5420` |

## Choices Ruben has not commented on

- The page remembers List or Curve in a cookie, so it loads in the right view. List is the default.
- A day's icon is the most common weather in its productive hours. Open-Meteo's own daily value is the *worst* weather of the day, so one short shower would mark a sunny day as rainy.
- On a computer the hourly card sits beside the other two instead of below them.

## Not included

Login, setup, production entry, savings advice, and a manual light/dark switch.

## Approaches considered

- **shadcn, with its chart component for the curve only (chosen):** the bars are simple shapes, and the day bars are also buttons, which is awkward inside a chart library.
- **shadcn charts for everything:** more library code, and harder to make days easy to tap and use with a keyboard.
- **Our own drawing for everything:** the smallest download, but the curve's pointer handling would be ours to maintain, and production charts later will need a chart component anyway.
