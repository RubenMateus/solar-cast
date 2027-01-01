<img src="app/icon.svg" alt="Solar Cast logo" width="72">

# Solar Cast

Solar Cast tells you how much energy your solar panels should make over the next 7 days, and the best hours to run your appliances.

**[Open the app](https://solar-cast-delta.vercel.app)**. You can look around with an example roof before signing in.

![Three phone screens: the forecast for today and the week, the history page with estimated savings, and the list of evening notifications in dark mode](docs/images/app.png)

## What it does

- **Forecast:** expected kWh and weather for today and the next 6 days. Pick a day, or swipe to it on your phone, to see it hour by hour, as a list or a curve.
- **Best hours:** how good a solar day it is, and when to run big appliances such as the dishwasher.
- **Evening notification:** from 20:00, a message inside the app says what tomorrow should bring.
- **Forecast and reality:** type in what your panels really made, and compare it with the forecast saved the evening before.
- **Estimated savings:** add your electricity prices to see what that energy was worth.
- **Your way:** drag the cards into the order you like. Choose from five colour themes, and Celsius or Fahrenheit. The app comes in 12 languages, follows your device's light or dark mode, and can be added to your phone's home screen.

## Get started

1. Open the app and sign in with Google.
2. In **Settings**, add your panels: their power, direction, tilt and efficiency. Add one group for each direction they face.
3. Add your inverter's power and your location. Battery size and electricity prices are optional.
4. Save. The forecast is now for your own roof.

Each day, type in the total your panels made. The app doesn't read it from your inverter.

## How the forecast works

The app asks the weather service [Open-Meteo](https://open-meteo.com/) how much sun will reach your panels each hour, then works out the energy from your panels' power, their efficiency and temperature, and your inverter's limit.

It doesn't know about shade from trees or buildings, or snow on the panels, so real production can be lower.

## Services and your data

| Service | What it does here |
| --- | --- |
| [Open-Meteo](https://open-meteo.com/) | Gives the weather and sunlight forecast |
| [Google](https://developers.google.com/identity) | Signs you in |
| [Supabase](https://supabase.com/) | Stores accounts and saved data |
| [Vercel](https://vercel.com/) | Runs the app |

When you sign in, the app stores:

- your Google name, email address and profile picture link
- your setup: location, panels, inverter, battery and prices
- the forecast saved each evening, and the totals you type in
- the latest weather for your home

Other users can't see any of it. The app has no ads or visitor tracking of its own. Open-Meteo gets your location and your panels' tilt and direction, but not your name or email.

[Services and stored data](docs/data-and-services.md) lists every field, what each service receives, and how to delete your data.

## More documentation

- [Services and stored data](docs/data-and-services.md): the APIs used and everything the app keeps
- [Developer guide](docs/development.md): run, test and change the app
- [Design notes](docs/design.md): the formulas, and why things work the way they do

## License

Solar Cast is open source under the [MIT License](LICENSE).

Weather data by [Open-Meteo](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
