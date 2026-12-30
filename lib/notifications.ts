import type { SupabaseClient } from "@supabase/supabase-js";

/** How many evenings the list goes back. */
export const MAX_NOTIFICATIONS = 30;

/** The evening message about the next day. It is that day's saved forecast. */
export type Notification = {
  day: string;
  kwh: number;
  /** Best hours for appliances. Null when none were saved. */
  best: { from: number; to: number } | null;
  savedAt: string;
};

export const isUnread = (savedAt: string, readAt: string | null) =>
  readAt === null || Date.parse(savedAt) > Date.parse(readAt);

/** The latest notifications, newest first, and up to when they have been read. */
export async function loadNotifications(supabase: SupabaseClient, userId: string, limit = MAX_NOTIFICATIONS) {
  const [forecasts, home] = await Promise.all([
    supabase.from("daily_forecasts").select("day, kwh, best_from, best_to, saved_at")
      .eq("user_id", userId).order("day", { ascending: false }).limit(limit),
    supabase.from("homes").select("notifications_read_at").eq("user_id", userId).maybeSingle(),
  ]);
  const error = forecasts.error ?? home.error;
  if (error) throw new Error(`Could not load notifications: ${error.message}`);
  const notifications = forecasts.data!.map((row): Notification => ({
    day: row.day,
    kwh: row.kwh,
    best: row.best_from == null || row.best_to == null ? null : { from: row.best_from, to: row.best_to },
    savedAt: row.saved_at,
  }));
  const readAt: string | null = home.data?.notifications_read_at ?? null;
  return { notifications, readAt };
}

/** Whether to put a dot on the bell. A problem here shouldn't take the page down with it. */
export async function hasUnread(supabase: SupabaseClient, userId: string): Promise<boolean> {
  try {
    const { notifications: [newest], readAt } = await loadNotifications(supabase, userId, 1);
    return newest !== undefined && isUnread(newest.savedAt, readAt);
  } catch (error) {
    console.error(error);
    return false;
  }
}
