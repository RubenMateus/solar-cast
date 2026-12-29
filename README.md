# Solar Cast

Shows how much energy your solar panels should produce over the coming days.

## Run it

```sh
npm install
cp .env.example .env.local   # then set your own location
npm run dev
```

`npm test` runs the forecast tests and `npm run typecheck` checks types.

The panel details are in `lib/system.ts` until the setup page exists.
See `docs/design.md` for how the forecast works and what comes next.

Weather data by [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Its free tier is for non-commercial use.

## Database

The Supabase tables and access rules are in `supabase/migrations`. To test them on an empty local Postgres database:

```sh
createdb solarcast_test
psql -d solarcast_test -v ON_ERROR_STOP=1 -q -f supabase/tests/stub.sql -f supabase/migrations/20261229190000_initial_schema.sql -f supabase/tests/access.sql
```
