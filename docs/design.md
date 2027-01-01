# Solar Cast design

The formulas, and why things work the way they do. To run or change the app, see the [developer guide](development.md). For the APIs and database fields, see [services and stored data](data-and-services.md).

**Why:** plan appliance use and battery charging around expected solar production.

## Steps

1. Forecast for one roof (built first)
2. Google login and a setup page: panels, battery, location, import/export prices. Supabase stores them, with each user limited to their own rows.
3. Forecast vs. actual. Each evening the app saves the next day's forecast; the user types the real daily total. The forecast is saved beforehand because weather forecasts keep changing, and a later one would look more accurate than it was.
4. Savings advice: best hours for appliances, battery fill, money saved.

**Not planned for now:** reading data from inverters, batteries or smart home systems.

## Step 1

Today and the next 6 days in kWh, plus an hourly breakdown of the chosen day.

For each hour, with G the sunlight on the tilted panel (W/m²):

- cell temperature = air temperature + G / (25 + 6.84 × wind speed in m/s) (Faiman model)
- output = kWp × G / 1000 × efficiency × (1 − 0.0035 × (cell temperature − 25))
- output is capped at the inverter's AC power

Open-Meteo reports the average of the *preceding* hour, so its 13:00 value is shown as 12:00.

Not modelled: shade, horizon, and snow or dirt beyond the efficiency factor.

## Step 3

**Saving the forecast.** Every 15 minutes the database checks for homes without a forecast for the coming day. If there are any, it calls `/api/save-forecasts`, which works the forecasts out and saves them.

- A home is due from 20:00 its own time for the next day. Failures are retried until 05:00, before the panels start.
- The first saved forecast for a day is never replaced, and users can't change it. They can only delete it, together with that day's real total.
- The job identifies itself with a random token made inside the database, so the app needs no secret key.
- The schedule calls the live address, written in `supabase/migrations/20261230023054_evening_schedule.sql`.

**Entering production.** The forecast page asks for yesterday's total, or today's from 17:00. The history page compares the last 90 days and lets the user change or delete them. It lists a week at first, and older days on request.

**When Open-Meteo refuses.** The latest weather for each home is kept in the database. It is reused for 30 minutes, and shown with its time if a newer one can't be fetched. If refusals become common, the browser could fetch the weather instead, since the free limit counts per address.

## Notifications

The bell opens a list with one message per evening: the next day's expected kWh, how good a solar day it is, and the best hours for appliances.

- A message is that day's row in `daily_forecasts`, so it arrives with the 20:00 save and always matches the forecast on the history page. Deleting a day from the history deletes its message too. There is no separate message to send or keep in step.
- The rating uses the panels now in settings. The best hours are saved with the forecast, because they need its hourly values.
- `homes.notifications_read_at` says up to when messages have been read, on every device. Opening the list moves it.
- The list only exists inside the app. Reaching a phone while the app is closed needs web push on top: permission from the user, a stored subscription per device, and a sender in the evening job.

## Savings

The history page values the real totals of the last 90 days with the prices in settings (`estimateSavings` in `lib/history.ts`).

- The app doesn't know how much was used at home and how much was sold, so it shows both extremes: everything used (the price paid) and everything sold (the price received). The truth is in between.
- With one price it shows that side only, and asks for the other. With none it only asks for them.
- Past days use today's prices, because older prices aren't kept.
- Battery losses are ignored.

## Daily summary

The first part of step 4. The top card rates the chosen day and says when to run appliances (`lib/advice.ts`).

- **Rating:** expected kWh per kWp of panels. Great from 4, good from 2, fair from 1, weak below that. It is not adjusted for the season, so a clear winter day is usually "good" rather than "great".
- **Best hours:** the hours around the day's peak that reach at least 75% of it, and at least two hours.
- **What they can run:** average output in those hours. Two big appliances from 2.5 kW, one from 1.5 kW, part of one from 0.4 kW. The limits come from the roughly 2 kW a dishwasher or washing machine draws while heating water.

What the rest of the house uses is not subtracted, because the app doesn't know it.

## Arranging the page

Everyone has the same cards on the forecast page and can drag them into their own order, right on the page (`app/movable-cards.tsx`, `lib/layout.ts`). A mouse can grab a card anywhere except on its controls; fingers and the keyboard use the handle at the top. A finger anywhere else on the day summary or the hourly card swipes to another day, which slides in next to the current one (`app/use-swipe.ts`), except on the curve, where it picks an hour. Wide screens have three zones: left column, right column and full width below. Phones show the zones after each other as one column. The order is kept in a cookie, like the hourly view and the language, so it also works without signing in but doesn't follow a person to another device.

## App settings

Below the setup on the settings page are the choices about the app itself: colour theme, temperature unit and language. Each is a button that takes effect right away.

- They are cookies, like the hourly view, so the server sends the page in the right colours from the start. They don't follow a person to another device.
- A theme changes the hue and keeps about the same lightness as Sunny, the original look, so text stays as readable and stronger sun still stands out in the same way. The logo, the weather icons and the red of destructive buttons are the same in every theme.
- Light or dark still follows the device, in every theme.
- Weather is fetched and calculated with in Celsius. Fahrenheit is only worked out when a temperature is shown.

## Opening the app

The server checks the sign-in before it sends anything, and it takes longer after a quiet period. Until then the browser has nothing to show, which is a black screen on a dark device.

- After the first visit, a small script stays in the browser (a service worker, `lib/loading-screen.ts`). If the server hasn't answered within 0.2 seconds, it shows the logo on the chosen theme's background.
- The loading screen reloads itself at once, and the browser keeps showing it until the page starts to arrive. The script hands over the answer it was already waiting for, so the server is asked only once.
- The script keeps the loading screen only, never pages or personal data. The app still needs a connection.
- A first visit can't have this. The page doesn't wait to find out whose picture goes in the header, so its outline shows sooner.

## Approaches considered

- **Schedule in the database (chosen):** can retry through the night. Vercel's free plan only runs a job once a day.

- **Open-Meteo plus our own calculation (chosen):** no key, accepts tilt and direction, and the formula can later be tuned against real production.
- **Solcast:** returns PV output directly, but needs an account and has tighter free limits.

Built with Next.js, as a web app that can be added to a phone's home screen.

The look and the shadcn setup are described in `docs/superpowers/specs/2026-12-29-shadcn-redesign-design.md`.

## Deleting an account

A button at the bottom of Settings deletes the account and all its data, after typing DELETE. The word is the same in every language.

- The database function `delete_account` takes no user id: it only ever deletes the caller. This way the app needs no secret key.
- It deletes the row in Supabase's `auth.users`, and everything else follows through `on delete cascade`. A new table with personal data must point to `homes` or `auth.users` the same way.
