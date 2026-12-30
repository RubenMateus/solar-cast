"use server";

import { redirect } from "next/navigation";
import { parseSettings, saveSettings, type SettingsErrors, type SettingsInput } from "@/lib/settings";
import { createClient, getUserId } from "@/lib/supabase/server";

export type SaveResult = { errors: SettingsErrors } | { notSaved: true } | null;

export async function save(_previous: SaveResult, input: SettingsInput): Promise<SaveResult> {
  const supabase = await createClient();
  if (!(await getUserId(supabase))) redirect("/login");
  const result = parseSettings(input);
  if ("errors" in result) return result;
  try {
    await saveSettings(supabase, result.settings);
  } catch (error) {
    console.error(error);
    return { notSaved: true };
  }
  redirect("/");
}

/** Deletes the account and everything saved with it. Returns true when that failed. */
export async function deleteAccount(): Promise<boolean> {
  const supabase = await createClient();
  if (!(await getUserId(supabase))) redirect("/login");
  const { error } = await supabase.rpc("delete_account");
  if (error) {
    console.error("Could not delete an account:", error);
    return true;
  }
  // The session is already gone from the database. This clears its cookies.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?deleted");
}
