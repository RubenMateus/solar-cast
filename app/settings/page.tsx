import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getLanguage } from "@/lib/i18n/server";
import { hasUnread } from "@/lib/notifications";
import { loadSettings } from "@/lib/settings";
import { createClient, getUserId } from "@/lib/supabase/server";
import { AppShell } from "../app-shell";
import { signOut } from "../auth/actions";
import { LanguagePicker } from "../language-picker";
import { DeleteAccount } from "./delete-account";
import { SettingsForm } from "./settings-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getLanguage();
  return { title: `${t.app.settings} · Solar Cast` };
}

export default async function SettingsPage() {
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  if (!userId) redirect("/login");

  const { t } = await getLanguage();

  return (
    <AppShell unread={await hasUnread(supabase, userId)}>
      <div className="mx-auto max-w-xl">
        <SettingsForm saved={await loadSettings(supabase, userId)} />
        <Card className="mt-3.5">
          <CardHeader><CardTitle><h2>{t.app.language}</h2></CardTitle></CardHeader>
          <CardContent><LanguagePicker /></CardContent>
        </Card>
        <form action={signOut} className="mt-8">
          <Button type="submit" variant="destructive" className="h-11 w-full text-base">
            <LogOut aria-hidden /> {t.settings.signOut}
          </Button>
        </form>
        <DeleteAccount />
      </div>
    </AppShell>
  );
}
