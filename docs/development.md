# Developer guide

How to run, test and change Solar Cast. For the formulas and the reasons behind them, see the [design notes](design.md). For the APIs and database fields, see [services and stored data](data-and-services.md).

- [Run it](#run-it)
- [Use your own Supabase project](#use-your-own-supabase-project)
- [Where things are](#where-things-are)
- [Test it](#test-it)
- [Change it](#change-it)
- [Put it online](#put-it-online)

## Run it

You need Node.js 20.9 or newer, and a Supabase project.

```sh
npm install
cp .env.example .env.local
```

Fill in `.env.local`. Both values are in the [Supabase dashboard](https://supabase.com/dashboard) under **Connect**:

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | The project's address |
| `SUPABASE_PUBLISHABLE_KEY` | The publishable key (`sb_publishable_...`), never the secret one |

Then start it and open http://localhost:3000:

```sh
npm run dev
```

Without signing in, the app shows an example roof. Open-Meteo needs no key.

## Use your own Supabase project

1. Run the files in `supabase/migrations` on it, in order. Before the one ending in `evening_schedule`, change the address in it to your app's, or skip it if you don't need the evening forecasts.
2. Turn on Google sign-in, following [Supabase's guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
3. Add your app's addresses to the redirect list in Supabase's Auth settings, including `http://localhost:3000/auth/callback`. Sign-in only returns to addresses on that list.

## Where things are

Built with [Next.js](https://nextjs.org/), React, TypeScript, Tailwind CSS, [shadcn/ui](https://ui.shadcn.com/) and Recharts.

| Folder | What's in it |
| --- | --- |
| `app` | Pages, their components and server actions |
| `app/api/save-forecasts` | The address the evening schedule calls |
| `components/ui` | shadcn/ui components |
| `lib` | Calculations, loading and saving data, with unit tests next to them |
| `lib/i18n` | Languages and texts |
| `supabase/migrations` | Database tables, access rules and the evening schedule |
| `supabase/tests` | Tests for the access rules |
| `e2e` | Browser tests |
| `proxy.ts` | Keeps people signed in |

Good places to start reading:

- `lib/forecast.ts`: the Open-Meteo request and the energy calculation
- `lib/last-weather.ts`: keeps and reuses the latest weather
- `lib/advice.ts`: day rating and best hours
- `lib/evening.ts`: saves the evening forecasts
- `lib/history.ts`: comparison and savings

## Test it

| Command | What it does |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | Checks types |
| `npm test` | Unit tests |
| `npm run test:e2e` | Builds the app and tests it in a browser, on desktop and phone sizes |

**Browser tests** need Node.js 22.18 or newer, and `npx playwright install chromium` once. They never touch your database: `e2e/fake-services.mts` stands in for Supabase, Google sign-in and Open-Meteo. If the app makes a new kind of request, add it there.

**Database tests** run on an empty local Postgres database:

```sh
createdb solarcast_test
psql -d solarcast_test -v ON_ERROR_STOP=1 -q -f supabase/tests/stub.sql $(ls supabase/migrations/*.sql | grep -v schedule | sed 's/^/-f /') -f supabase/tests/access.sql -f supabase/tests/save_settings.sql -f supabase/tests/evening_forecast.sql -f supabase/tests/delete_account.sql
```

They skip the migration ending in `evening_schedule`, because it needs Supabase's scheduler.

GitHub runs ESLint, the unit tests, the build, the database tests and the browser tests on every pull request and on `main`.

## Change it

**Components and colours.** Add a shadcn/ui component with `npx shadcn@latest add <name>`. Colours are in `app/themes.css`.

**Colour themes.** Each theme has a light and a dark block in `app/themes.css`. To add one, copy both, list the theme with its two backgrounds in `lib/preferences.ts`, and name it in every messages file. A unit test checks that no colour is missing.

**Texts.** They are in `lib/i18n/messages`, one file per language.

- Add new text to `en.ts` and to every other file under the same name. The type check fails while one is missing.
- Client components read texts with `useLanguage()`, server components with `await getLanguage()`.
- Write numbers and dates with the helpers that come with them, so they get decimal commas where needed.

**Languages.** Add a messages file, then list the language in `lib/i18n/languages.ts` and `lib/i18n/messages/index.ts`.

**Logo.** It is drawn in `app/icon.svg`. If you change it, export `app/favicon.ico`, `app/apple-icon.png` and `public/icon-*.png` again.

**Loading screen.** It is in `lib/loading-screen.ts` and only works in the built app (`npm run build`, then `npm start`), not in `npm run dev`. The browser tests turn it off, except `e2e/loading.spec.ts`.

**Database.** Add a new file to `supabase/migrations` rather than changing an old one. If it stores something new, add it to [services and stored data](data-and-services.md) too.

## Put it online

The app runs on Vercel, which publishes `main`. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` under the project's environment variables.

If the app moves to another address:

- change the address in the evening schedule, with a new migration
- add the new address to the redirect list in Supabase
- change the link at the top of the README
