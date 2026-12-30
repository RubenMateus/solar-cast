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
The interface uses [shadcn/ui](https://ui.shadcn.com/): add components with `npx shadcn@latest add <name>`. Colours are at the top of `app/globals.css`.

See `docs/design.md` for how the forecast works and what comes next.

Weather data by [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Its free tier is for non-commercial use.

## Database

The Supabase tables and access rules are in `supabase/migrations`. To test them on an empty local Postgres database:

```sh
createdb solarcast_test
psql -d solarcast_test -v ON_ERROR_STOP=1 -q -f supabase/tests/stub.sql -f supabase/migrations/20261229193445_initial_schema.sql -f supabase/tests/access.sql
```
