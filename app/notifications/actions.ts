"use server";

import { revalidatePath } from "next/cache";
import { createClient, getUserId } from "@/lib/supabase/server";

/** Marks everything saved up to `until` as read. */
export async function markRead(until: string): Promise<void> {
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  if (!userId) return;
  const { error } = await supabase.from("homes").update({ notifications_read_at: until }).eq("user_id", userId);
  // They simply stay new until the next visit.
  if (error) console.error("Could not mark notifications as read:", error);
  else revalidatePath("/", "layout");
}
