import type { SupabaseClient } from "@supabase/supabase-js";
import { dayAdvice } from "./advice";
import { fetchWeather, forecastFrom } from "./forecast";
import { toSettings } from "./settings";

/**
 * Saves a forecast for every home that is due one. The database decides who is
 * due, so a home that fails here is simply still due at the next run.
 */
export async function saveDueForecasts(supabase: SupabaseClient, token: string) {
  const { data: homes, error } = await supabase.rpc("homes_due_forecast", { token });
  if (error) throw error;
  const result = { saved: 0, failed: 0 };
  for (const home of homes) {
    try {
      const settings = toSettings(home);
      const { days } = forecastFrom(settings, await fetchWeather(settings, { cache: "no-store" }));
      const day = days.find((d) => d.date === home.day);
      if (!day) throw new Error(`No forecast for ${home.day}`);
      const best = dayAdvice(day, null);
      const { error } = await supabase.rpc("save_daily_forecast", {
        token, home: home.user_id, day: home.day, kwh: Number(day.kwh.toFixed(3)),
        best_from: best?.from ?? null, best_to: best?.to ?? null,
      });
      if (error) throw error;
      result.saved++;
    } catch (problem) {
      console.error("Could not save an evening forecast:", problem);
      result.failed++;
    }
  }
  return result;
}
