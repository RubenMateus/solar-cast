import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { loadSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

/** Google sends people back here after they sign in. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) redirect("/login?failed");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) redirect("/login?failed");
  const settings = await loadSettings(supabase, data.user.id);
  redirect(settings ? "/" : "/settings");
}
