"use server";

import { redirect } from "next/navigation";
import { parseSettings, saveSettings, type SettingsErrors, type SettingsInput } from "@/lib/settings";
import { createClient, getUserId } from "@/lib/supabase/server";

export type SaveResult = { errors: SettingsErrors } | { problem: string } | null;

export async function save(_previous: SaveResult, input: SettingsInput): Promise<SaveResult> {
  const supabase = await createClient();
  if (!(await getUserId(supabase))) redirect("/login");
  const result = parseSettings(input);
  if ("errors" in result) return result;
  try {
    await saveSettings(supabase, result.settings);
  } catch (error) {
    console.error(error);
    return { problem: "Your settings weren’t saved. Try again in a minute." };
  }
  redirect("/");
}
