# Solar Cast

Shows how much energy your solar panels should produce over the coming days.

## Run it

```sh
npm install
npm run dev
```

`npm test` runs the forecast tests and `npm run typecheck` checks types.

Sign in with Google and open Settings to add your panels, battery, location and prices. Without that, the app shows an example roof.

The interface uses [shadcn/ui](https://ui.shadcn.com/): add components with `npx shadcn@latest add <name>`. Colours are at the top of `app/globals.css`.

See `docs/design.md` for how the forecast works and what comes next.

Weather data by [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Its free tier is for non-commercial use.

## Database

The Supabase tables and access rules are in `supabase/migrations`. To test them on an empty local Postgres database:

```sh
createdb solarcast_test
psql -d solarcast_test -v ON_ERROR_STOP=1 -q -f supabase/tests/stub.sql $(printf -- "-f %s " supabase/migrations/*.sql) -f supabase/tests/access.sql -f supabase/tests/save_settings.sql
```
