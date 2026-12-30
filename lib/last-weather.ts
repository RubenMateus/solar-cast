import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchWeather, forecastFrom, forecastUrls, type WeatherByUrl } from "./forecast";
import type { Settings } from "./settings";

const FRESH_MS = 30 * 60_000;

/**
 * The user's forecast. When the weather service refuses, uses the last weather
 * it gave us, and says when that was in `savedAt`.
 */
export async function loadForecast(supabase: SupabaseClient, userId: string, settings: Settings, at = new Date()) {
  const { data, error } = await supabase
    .from("last_weather").select("responses, fetched_at").eq("user_id", userId).maybeSingle();
  if (error) console.error(`Could not load the last weather: ${error.message}`);
  const last = data as { responses: WeatherByUrl; fetched_at: string } | null;
  const usable = last && forecastUrls(settings).every((url) => last.responses[url]) ? last : null;
  const fetchedAt = usable && new Date(usable.fetched_at);

  if (usable && fetchedAt && at.getTime() - fetchedAt.getTime() < FRESH_MS) {
    return { ...forecastFrom(settings, usable.responses, at), savedAt: null };
  }
  try {
    const responses = await fetchWeather(settings, { cache: "no-store" });
    const forecast = forecastFrom(settings, responses, at);
    const saved = await supabase
      .from("last_weather").upsert({ user_id: userId, responses, fetched_at: at.toISOString() });
    if (saved.error) console.error(`Could not keep the weather: ${saved.error.message}`);
    return { ...forecast, savedAt: null };
  } catch (problem) {
    if (!usable || !fetchedAt) throw problem;
    console.error("Using the last weather:", problem);
    const savedAt = new Intl.DateTimeFormat("en-GB", {
      timeZone: settings.timezone, weekday: "long", hour: "2-digit", minute: "2-digit",
    }).format(fetchedAt);
    return { ...forecastFrom(settings, usable.responses, at), savedAt };
  }
}
