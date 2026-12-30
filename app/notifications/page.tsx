import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { dayRating } from "@/lib/advice";
import { hourRange } from "@/lib/dates";
import { localNow } from "@/lib/forecast";
import { addDays } from "@/lib/history";
import { getLanguage } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/translator";
import { isUnread, loadNotifications } from "@/lib/notifications";
import { loadSettings } from "@/lib/settings";
import { createClient, getUserId } from "@/lib/supabase/server";
import { AppShell } from "../app-shell";
import { NotificationList } from "./notification-list";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getLanguage();
  return { title: `${t.notifications.title} · Solar Cast` };
}

export default async function NotificationsPage() {
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  if (!userId) redirect("/login");
  const [settings, { notifications, readAt }, { t, locale, number, longDate }] = await Promise.all([
    loadSettings(supabase, userId),
    loadNotifications(supabase, userId),
    getLanguage(),
  ]);

  let content;
  if (!settings || notifications.length === 0) {
    content = (
      <Card>
        <CardContent className="grid justify-items-start gap-4">
          <p>{t.notifications.empty}</p>
          {!settings && <Link href="/settings" className={buttonVariants({ className: "h-11" })}>{t.forecast.addSetup}</Link>}
        </CardContent>
      </Card>
    );
  } else {
    const today = localNow(settings.timezone).date;
    const names: Record<string, string> = { [today]: t.forecast.today, [addDays(today, 1)]: t.notifications.tomorrow };
    const peakKw = settings.sections.reduce((sum, section) => sum + section.peakKw, 0);
    content = (
      <NotificationList items={notifications.map(({ day, kwh, best, savedAt }) => ({
        day,
        title: `${names[day] ?? longDate(day)}: ${number(kwh, 1)} ${t.forecast.kwhExpected}`,
        detail: [t.advice.rating[dayRating(kwh, peakKw)], best && fill(t.advice.best, { hours: hourRange(best) })].filter(Boolean).join(" · "),
        savedAt,
        received: new Date(savedAt).toLocaleString(locale, {
          timeZone: settings.timezone, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
        }),
        unread: isUnread(savedAt, readAt),
      }))} />
    );
  }
  return (
    <AppShell>
      <div className="mx-auto max-w-xl">
        <h2 className="mb-3 text-xl font-semibold tracking-tight">{t.notifications.title}</h2>
        {content}
      </div>
    </AppShell>
  );
}
