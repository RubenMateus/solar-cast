import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { loadSettings } from "@/lib/settings";
import { createClient, getUserId } from "@/lib/supabase/server";
import { AppShell } from "../app-shell";
import { signOut } from "../auth/actions";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings · Solar Cast" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  if (!userId) redirect("/login");

  return (
    <AppShell>
      <div className="mx-auto max-w-xl">
        <SettingsForm saved={await loadSettings(supabase, userId)} />
        <form action={signOut} className="mt-8">
          <Button type="submit" variant="outline" className="h-11 w-full text-base">
            <LogOut aria-hidden /> Sign out
          </Button>
        </form>
      </div>
    </AppShell>
  );
}
