import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { localNow } from "@/lib/forecast";
import { addDays, askAbout, HISTORY_DAYS, loadHistory } from "@/lib/history";
import { getLanguage } from "@/lib/i18n/server";
import { hasUnread } from "@/lib/notifications";
import { loadSettings } from "@/lib/settings";
import { createClient, getUserId } from "@/lib/supabase/server";
import { AppShell } from "../app-shell";
import { HistoryView } from "./history-view";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getLanguage();
  return { title: `${t.app.history} · Solar Cast` };
}

export default async function HistoryPage() {
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  if (!userId) redirect("/login");
  const settings = await loadSettings(supabase, userId);
  if (!settings) {
    const { t } = await getLanguage();
    return (
      <AppShell>
        <Card className="mx-auto max-w-xl">
          <CardContent className="grid justify-items-start gap-4">
            <p>{t.history.addPanels}</p>
            <Link href="/settings" className={buttonVariants({ className: "h-11" })}>{t.forecast.addSetup}</Link>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const now = localNow(settings.timezone);
  const first = addDays(now.date, -HISTORY_DAYS);
  // Tomorrow's forecast is saved this evening.
  const history = await loadHistory(supabase, userId, first, addDays(now.date, 1));
  return (
    <AppShell unread={await hasUnread(supabase, userId)}>
      <HistoryView history={history} first={first} today={now.date} initialDay={askAbout(now)}
        prices={{ importPrice: settings.importPrice, exportPrice: settings.exportPrice }} />
    </AppShell>
  );
}
