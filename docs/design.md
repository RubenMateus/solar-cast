# Solar Cast design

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

## Approaches considered

- **Open-Meteo plus our own calculation (chosen):** no key, accepts tilt and direction, and the formula can later be tuned against real production.
- **Solcast:** returns PV output directly, but needs an account and has tighter free limits.

Built with Next.js, as a web app that can be added to a phone's home screen.

The look and the shadcn setup are described in `docs/superpowers/specs/2026-12-29-shadcn-redesign-design.md`.
