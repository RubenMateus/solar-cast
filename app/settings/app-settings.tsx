import { cookies } from "next/headers";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLanguage } from "@/lib/i18n/server";
import {
  parseTemperatureUnit, parseTheme, TEMPERATURE_COOKIE, TEMPERATURE_UNITS, type TemperatureUnit, type Theme, THEME_COOKIE, THEMES,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { LanguagePicker } from "../language-picker";
import { setTemperatureUnit, setTheme } from "../preference-actions";

/** How the app looks and reads. Each choice is a button that takes effect right away. */
export async function AppSettings() {
  const [jar, { t }] = await Promise.all([cookies(), getLanguage()]);
  const theme = parseTheme(jar.get(THEME_COOKIE)?.value);
  const unit = parseTemperatureUnit(jar.get(TEMPERATURE_COOKIE)?.value);

  return (
    <section className="mt-8 grid gap-3.5">
      {/* Lines up with the text inside the cards. */}
      <div className="px-4">
        <h2 className="text-xl font-semibold">{t.preferences.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.preferences.intro}</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle><h3>{t.preferences.theme}</h3></CardTitle>
          <CardDescription>{t.preferences.themeHint}</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={setTheme} role="group" aria-label={t.preferences.theme} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(Object.keys(THEMES) as Theme[]).map((name) => (
              <button key={name} name="theme" value={name} aria-pressed={name === theme}
                className={cn("grid cursor-pointer gap-2 rounded-xl border p-2 text-left outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50",
                  name === theme && "border-primary font-semibold ring-1 ring-primary")}>
                <Sample theme={name} />
                <span className="px-1">{t.preferences.themes[name]}</span>
              </button>
            ))}
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle><h3>{t.preferences.temperature}</h3></CardTitle></CardHeader>
        <CardContent>
          <form action={setTemperatureUnit} role="group" aria-label={t.preferences.temperature} className="flex flex-wrap gap-2">
            {(Object.keys(TEMPERATURE_UNITS) as TemperatureUnit[]).map((name) => (
              <button key={name} name="temperature" value={name} aria-pressed={name === unit}
                className={buttonVariants({ variant: name === unit ? "default" : "outline", className: "h-11" })}>
                {t.preferences[name]} ({TEMPERATURE_UNITS[name]})
              </button>
            ))}
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle><h3>{t.app.language}</h3></CardTitle></CardHeader>
        <CardContent><LanguagePicker /></CardContent>
      </Card>
    </section>
  );
}

/** A tiny day of bars in the theme's own colours. */
function Sample({ theme }: { theme: Theme }) {
  return (
    <span aria-hidden data-theme={theme} className="flex h-14 items-end gap-1 rounded-lg border bg-linear-135 from-glow-from to-glow-to px-3 pt-2">
      <span className="h-1/3 flex-1 rounded-t-sm bg-strength-1" />
      <span className="h-2/3 flex-1 rounded-t-sm bg-strength-3" />
      <span className="h-full flex-1 rounded-t-sm bg-strength-4" />
      <span className="h-1/2 flex-1 rounded-t-sm bg-strength-2" />
    </span>
  );
}
