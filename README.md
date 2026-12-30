<img src="app/icon.svg" alt="Solar Cast logo" width="72">

# Solar Cast

Shows how much energy your solar panels should produce over the coming days.

![The forecast page in light mode with the hourly list, and in dark mode with the hourly curve](docs/images/forecast-page.png)

- Expected kWh and weather for today and the next 6 days
- Pick a day to see it hour by hour, as a list or a curve; the app remembers which you prefer
- Bars change shade as the sun gets stronger
- Light or dark, following your device
- Can be added to your phone's home screen

## Run it

You need Node.js 20.9 or newer.

```sh
npm install
cp .env.example .env.local   # then set your own location
npm run dev
```

`npm test` runs the forecast tests and `npm run typecheck` checks types.

The panel details are in `lib/system.ts` until the setup page exists.
The interface uses [shadcn/ui](https://ui.shadcn.com/): add components with `npx shadcn@latest add <name>`. Colours are at the top of `app/globals.css`.

The logo is drawn in `app/icon.svg`. If you change it, export `app/favicon.ico`, `app/apple-icon.png` and `public/icon-*.png` again.

See `docs/design.md` for how the forecast works and what comes next.

Weather data by [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Its free tier is for non-commercial use.
