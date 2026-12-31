# Services and stored data

What Solar Cast asks other services for, what it stores, who can see it, and how to delete it.

- [Services](#services)
- [What is stored](#what-is-stored)
- [Cookies](#cookies)
- [Who can see it](#who-can-see-it)
- [How long it is kept, and deleting it](#how-long-it-is-kept-and-deleting-it)

## Services

### Open-Meteo: weather and sunlight

The app uses the [Open-Meteo Forecast API](https://open-meteo.com/en/docs), at `https://api.open-meteo.com/v1/forecast`. It needs no account or key. The code is in [`lib/forecast.ts`](../lib/forecast.ts).

There is one request for each different tilt and direction of your panels.

**What the app sends**

| Parameter | Value |
| --- | --- |
| `latitude`, `longitude` | Your home's location, as saved in Settings |
| `tilt` | The panels' tilt: 0 is flat, 90 is vertical |
| `azimuth` | The panels' direction, counted from south as Open-Meteo expects: -90 is east, 0 south, 90 west |
| `hourly` | The four values in the next table |
| `wind_speed_unit` | `ms`, for metres per second |
| `timezone` | `auto`, so the hours are local to your home |
| `forecast_days` | `8`: the 7 days shown and one spare |

Your name, email address and account id are not sent. The request comes from the app's server, so Open-Meteo doesn't get your device's IP address from it.

**What the app uses from the answer**

| Hourly value | Used for |
| --- | --- |
| `global_tilted_irradiance` | Sunlight on the tilted panels, in W/m². This is what the energy is worked out from. |
| `temperature_2m` | Air temperature, shown for each hour in Celsius or Fahrenheit. It always arrives in Celsius. Warm panels make a little less. |
| `wind_speed_10m` | Wind, which cools the panels |
| `weather_code` | The weather icon |

The formula is in the [design notes](design.md#step-1).

**How often**

- When you open the forecast page, unless the weather kept for your home is less than 30 minutes old.
- In the evening, to save the next day's forecast. Failed attempts are repeated every 15 minutes until 05:00.
- For the example roof, about every 30 minutes at most while people visit. That request uses a fixed location in Lisbon.

If Open-Meteo doesn't answer, the forecast page shows the last weather it received and says when that was.

**Terms:** the free service is for non-commercial use, with fewer than 10,000 requests a day, 5,000 an hour and 600 a minute. The data is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), so the app credits Open-Meteo and links to it. Its request logs may include coordinates and are deleted after 90 days, according to [its terms](https://open-meteo.com/en/terms) (checked in December 2026).

### Google: signing in

Google is the only way to sign in, and it goes through Supabase. Google shares your name, email address, profile picture link and Google account id. The app never sees your password, and it doesn't ask for access to Gmail, Drive, Calendar or anything else in your account.

The header shows your profile picture so you can see which account you are using. Your browser loads it straight from Google, so Google gets your IP address, but not which site asked for it.

### Supabase: accounts and database

[Supabase](https://supabase.com/) handles sign-in and holds the Postgres database, in Ireland (`eu-west-1`). It also runs the evening schedule.

### Vercel: running the app

[Vercel](https://vercel.com/) runs the app's server, in Dublin (`dub1`). Every page you open goes through it, so like any web host it handles your IP address and may log requests.

### Your browser's location

**Use where I am now** in Settings asks your browser for your position, only when you press it. The position is rounded to about 100 metres and put in the form. Nothing is stored until you save. You can also type in a location, and a less exact one works too.

## What is stored

Without signing in, nothing about you is stored in the database.

### Your account

Supabase creates this when you sign in, in its own `auth` tables:

- your name, email address, profile picture link and Google account id
- when you signed up and last signed in
- your sign-in sessions. The app's server signs you in, so these record the server's software and address rather than your device's.
- short records of each sign-in, which can hold the access token Google gave for your basic profile

The app itself uses the account id, to find your data, and shows your picture in the header. Your email address appears when you hover over it, and the first letter of your name stands in when there is no picture.

### Your home (`homes`)

One row per person.

| Field | What it is |
| --- | --- |
| `user_id` | Your account id |
| `place` | The name you gave the place, such as "Home" |
| `latitude`, `longitude` | Its location |
| `timezone` | Taken from your browser when you save. Decides when it is evening and which day it is. |
| `inverter_kw` | Inverter power in kW |
| `battery_kwh` | Battery size in kWh. Empty without a battery. |
| `import_price`, `export_price` | What you pay and are paid, in euros per kWh. Empty if you didn't enter them. |
| `notifications_read_at` | Up to when you have read your notifications |

### Your panels (`panel_sections`)

One row for each group of panels facing the same way, up to 10.

| Field | What it is |
| --- | --- |
| `id`, `user_id` | The group's id and your account id |
| `position` | Its place in the list |
| `name` | The name you gave it, such as "South roof" |
| `peak_kw` | Power in kWp |
| `azimuth` | Compass direction: 0 north, 90 east, 180 south, 270 west |
| `tilt` | 0 is flat, 90 is vertical |
| `efficiency` | The share left after losses, from 0 to 1 |

### Saved forecasts (`daily_forecasts`)

One row per day, saved the evening before. The history page and the notifications both come from here.

| Field | What it is |
| --- | --- |
| `user_id`, `day` | Your account id and the day |
| `kwh` | Expected production |
| `best_from`, `best_to` | Best hours for appliances. Empty on a day without production. |
| `saved_at` | When it was saved |

You can delete these but not change them, so the comparison stays fair.

### Real production (`daily_production`)

One row for each day you typed in.

| Field | What it is |
| --- | --- |
| `user_id`, `day` | Your account id and the day |
| `kwh` | What your panels made |

### Latest weather (`last_weather`)

One row per person, replaced each time newer weather arrives.

| Field | What it is |
| --- | --- |
| `user_id` | Your account id |
| `responses` | Open-Meteo's answers, with the request address of each, which includes your location |
| `fetched_at` | When they arrived |

### The evening schedule's token (`private.job_token`)

One random token that proves a request to save forecasts comes from the database's own schedule. It isn't about any person.

### Not stored

The app works these out when you open a page, and doesn't keep them:

- the hour-by-hour forecast
- the rating of a day
- the savings estimate
- the difference between forecast and reality

## Cookies

| Cookie | What it keeps | How long |
| --- | --- | --- |
| Names starting with `sb-` | Your sign-in, including your basic Google profile. Set by Supabase. | Until you sign out, or up to 400 days |
| `language` | The language you picked | 1 year |
| `theme` | The colour theme you picked | 1 year |
| `temperature` | Celsius or Fahrenheit | 1 year |
| `hourly-view` | Whether you prefer the list or the curve | 1 year |
| `panel-layout` | The order of your cards | 1 year |

All except the sign-in stay in one browser and don't follow you to another device. The app sets no advertising or tracking cookies.

Your browser also keeps a small script with the loading screen, so that it can show at once. It holds nothing about you.

## Who can see it

- **You** can see and change your own data. The database checks this for every request ([row level security](https://supabase.com/docs/guides/database/postgres/row-level-security)), so one user can't read another's rows even if the app has a mistake.
- **The evening schedule** reads homes and panels to work out the next day's forecast. It needs the token above.
- **Whoever runs the app** can see everything in the database through the Supabase dashboard.

The rules are in [`supabase/migrations`](../supabase/migrations), and automatic tests check them on every pull request.

## How long it is kept, and deleting it

Nothing is deleted automatically. The history page shows the last 90 days. Older days stay in the database until you delete your account, or whoever runs the app deletes them.

| To remove | Do this |
| --- | --- |
| One day's real total | On the history page, pick the day and press **Remove** |
| One day's total, forecast and notification | On the history page, press the bin next to that day |
| Battery size or prices | Empty the field in Settings and save |
| Your exact location | Save a less exact one in Settings. The old one also disappears from the latest weather the next time that is fetched. |
| Your whole account | At the bottom of Settings, press **Delete account and data** and type `DELETE`. This removes your account, your sign-ins and everything about you in the tables above, for good. |

Deleting your account doesn't reach:

- the `language`, `theme`, `temperature`, `hourly-view` and `panel-layout` cookies, which stay in your browser and don't say who you are
- the link to Solar Cast in your Google account, which you can remove in [Google's settings](https://myaccount.google.com/connections)
- request logs that Vercel, Supabase and Open-Meteo keep for a while

Another device where you were signed in can look signed in for up to an hour, but there is nothing left for it to show.

Signing out deletes nothing from the database.
