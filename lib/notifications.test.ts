import { afterEach, expect, it, vi } from "vitest";
import { hasUnread, loadNotifications } from "./notifications";

/** Answers like the Supabase client, whatever the filters. */
function database(forecasts: object[], readAt: string | null, error: object | null = null) {
  const answer = (data: unknown) => {
    const query: Record<string, unknown> = {};
    for (const step of ["select", "eq", "order"]) query[step] = () => query;
    query.limit = async (count: number) => ({ data: error ? null : forecasts.slice(0, count), error });
    query.maybeSingle = async () => ({ data, error: null });
    return query;
  };
  return { from: () => answer({ notifications_read_at: readAt }) } as never;
}
const saved = (day: string, saved_at: string, best_from: number | null = null, best_to: number | null = null) =>
  ({ day, kwh: 5, best_from, best_to, saved_at });

afterEach(() => vi.restoreAllMocks());

it("gives the best hours only when they were saved", async () => {
  const { notifications } = await loadNotifications(
    database([saved("2026-12-31", "2026-12-30T20:00:01+00:00", 0, 2), saved("2026-12-30", "2026-12-29T20:00:01+00:00")], null), "ana");
  expect(notifications.map((n) => n.best)).toEqual([{ from: 0, to: 2 }, null]);
});

it.each([
  ["nothing read yet", null, true],
  ["read before the newest", "2026-12-29T20:00:01+00:00", true],
  ["read up to the newest", "2026-12-30T20:00:01.123456+00:00", false],
])("knows if there is something new: %s", async (_name, readAt, expected) => {
  expect(await hasUnread(database([saved("2026-12-31", "2026-12-30T20:00:01.123456+00:00")], readAt), "ana")).toBe(expected);
});

it("shows no dot without notifications, or when they can't be loaded", async () => {
  expect(await hasUnread(database([], null), "ana")).toBe(false);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(await hasUnread(database([], null, { message: "down" }), "ana")).toBe(false);
  expect(log).toHaveBeenCalled();
});
