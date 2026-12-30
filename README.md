<img src="app/icon.svg" alt="Solar Cast logo" width="72">

# Solar Cast

Shows how much energy your solar panels should produce over the coming days.

![The forecast page in light mode with the hourly list, and in dark mode with the hourly curve](docs/images/forecast-page.png)

- Expected kWh and weather for today and the next 6 days
- How good a solar day it is, and the best hours to run appliances
- Pick a day, or step through the week with the arrows, to see it hour by hour, as a list or a curve; the app remembers which you prefer
- Bars change shade as the sun gets stronger
- Drag the cards into the order you like
- Type in what your panels really made and compare it with the forecast saved the evening before
- Every evening at 20:00, a notification in the app says what tomorrow should bring
- With your electricity prices, estimate what that energy saved you
- In English, Portuguese, Spanish, French, German, Italian, Polish, Dutch, Finnish, Swedish, Danish and Norwegian, following your browser until you pick one
- Light or dark, following your device
- Can be added to your phone's home screen

## Run it

You need Node.js 20.9 or newer.

```sh
npm install
cp .env.example .env.local
npm run dev
```

Before `npm run dev`, fill in `.env.local` with your Supabase project's URL and publishable key. Both are in the [Supabase dashboard](https://supabase.com/dashboard) under **Connect**. On Vercel, set the same two names under the project's environment variables.

`npm test` runs the forecast tests, `npm run lint` runs ESLint and `npm run typecheck` checks types.

`npm run test:e2e` builds the app and tests it in a browser, on desktop and phone sizes. Run `npx playwright install chromium` once first, and use Node.js 22.18 or newer. These tests never touch your database: `e2e/fake-services.mts` stands in for Supabase, Google sign-in and Open-Meteo.

GitHub runs ESLint, the tests, the build, the database tests and the browser tests on every pull request and on `main`.

Sign in with Google and open Settings to add your panels, battery, location and prices. Without that, the app shows an example roof.

The interface uses [shadcn/ui](https://ui.shadcn.com/): add components with `npx shadcn@latest add <name>`. Colours are at the top of `app/globals.css`.

The app's texts are in `lib/i18n/messages`, one file per language. Add new text to `en.ts` and to every other file under the same name; the type check fails while one is missing. Client components read them with `useLanguage()`, server components with `await getLanguage()`. Write numbers and dates with the helpers that come with them, so they get decimal commas where needed. To add a language, add it to `lib/i18n/languages.ts` and `lib/i18n/messages/index.ts`.

The logo is drawn in `app/icon.svg`. If you change it, export `app/favicon.ico`, `app/apple-icon.png` and `public/icon-*.png` again.

See `docs/design.md` for how the forecast works and what comes next.

Weather data by [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Its free tier is for non-commercial use.

## Database

The Supabase tables and access rules are in `supabase/migrations`. To test them on an empty local Postgres database:

```sh
createdb solarcast_test
psql -d solarcast_test -v ON_ERROR_STOP=1 -q -f supabase/tests/stub.sql $(ls supabase/migrations/*.sql | grep -v schedule | sed 's/^/-f /') -f supabase/tests/access.sql -f supabase/tests/save_settings.sql -f supabase/tests/evening_forecast.sql
```

The migration ending in `evening_schedule` needs Supabase's scheduler, so the tests skip it. If the app moves to another address, change the address in that schedule.
