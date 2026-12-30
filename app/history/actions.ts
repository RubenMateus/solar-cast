"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { localNow } from "@/lib/forecast";
import { parseProduction, type ProductionErrors } from "@/lib/history";
import { loadSettings } from "@/lib/settings";
import { createClient, getUserId } from "@/lib/supabase/server";

export type ProductionResult =
  | { errors: ProductionErrors }
  | { notSaved: true }
  | { saved: { day: string; kwh: number | null } }
  | null;

/** Saves a day's real total, or removes it when `kwh` is null. */
export async function saveProduction(_previous: ProductionResult, input: { day: string; kwh: string | null }): Promise<ProductionResult> {
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  if (!userId) redirect("/login");
  try {
    const settings = await loadSettings(supabase, userId);
    if (!settings) redirect("/settings");
    if (input.kwh === null) {
      const { error } = await supabase.from("daily_production").delete().eq("user_id", userId).eq("day", input.day);
      if (error) throw error;
      revalidatePath("/", "layout");
      return { saved: { day: input.day, kwh: null } };
    }
    const peakKw = settings.sections.reduce((sum, section) => sum + section.peakKw, 0);
    const result = parseProduction(input, localNow(settings.timezone).date, peakKw);
    if ("errors" in result) return result;
    const { error } = await supabase.from("daily_production").upsert({ user_id: userId, ...result });
    if (error) throw error;
    revalidatePath("/", "layout");
    return { saved: result };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Could not save production:", error);
    return { notSaved: true };
  }
}

/** Deletes a day's real total and its saved forecast. Returns whether that worked. */
export async function deleteDay(day: string): Promise<boolean> {
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  if (!userId) redirect("/login");
  for (const table of ["daily_forecasts", "daily_production"]) {
    const { error } = await supabase.from(table).delete().eq("user_id", userId).eq("day", day);
    if (error) {
      console.error(`Could not delete from ${table}:`, error);
      return false;
    }
  }
  revalidatePath("/", "layout");
  return true;
}
