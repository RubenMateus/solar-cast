import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { localNow } from "@/lib/forecast";
import { addDays, askAbout, HISTORY_DAYS, loadHistory } from "@/lib/history";
import { loadSettings } from "@/lib/settings";
import { createClient, getUserId } from "@/lib/supabase/server";
import { AppShell } from "../app-shell";
import { HistoryView } from "./history-view";

export const metadata: Metadata = { title: "History · Solar Cast" };

export default async function HistoryPage() {
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  if (!userId) redirect("/login");
  const settings = await loadSettings(supabase, userId);
  if (!settings) {
    return (
      <AppShell>
        <Card className="mx-auto max-w-xl">
          <CardContent className="grid justify-items-start gap-4">
            <p>Add your panels first. Then the app can save a forecast each evening and compare it with what they make.</p>
            <Link href="/settings" className={buttonVariants({ className: "h-11" })}>Add your setup</Link>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const now = localNow(settings.timezone);
  const first = addDays(now.date, -HISTORY_DAYS);
  return (
    <AppShell>
      <HistoryView history={await loadHistory(supabase, userId, first, now.date)} first={first} today={now.date} initialDay={askAbout(now)} />
    </AppShell>
  );
}
