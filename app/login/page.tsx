import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getLanguage } from "@/lib/i18n/server";
import { createClient, getUserId } from "@/lib/supabase/server";
import { signInWithGoogle } from "../auth/actions";
import { LanguageMenu } from "../language-picker";
import { GoogleLogo } from "./google-logo";
import { DayBars, Sun } from "./sunrise";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getLanguage();
  return { title: `${t.login.pageTitle} · Solar Cast` };
}

export default async function Login({ searchParams }: PageProps<"/login">) {
  if (await getUserId(await createClient())) redirect("/settings");
  const { t } = await getLanguage();
  const { failed, deleted } = await searchParams;

  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DayBars />
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 text-[1.0625rem] font-semibold">
          <img src="/icon.svg" alt="" className="size-10" /> Solar Cast
        </Link>
        <LanguageMenu />
      </div>
      <div className="relative m-auto w-full max-w-sm py-8">
        <div className="relative pt-32">
          <Sun />
          <Card className="rounded-2xl text-center shadow-xl shadow-strength-4/10 [--card-spacing:--spacing(6)]">
            <CardContent className="grid gap-6">
              <div className="grid gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-balance">{t.login.title}</h1>
                <p className="text-base text-pretty text-muted-foreground">{t.login.intro}</p>
              </div>
              {failed !== undefined && <Alert variant="destructive"><AlertDescription>{t.login.failed}</AlertDescription></Alert>}
              {deleted !== undefined && <Alert><AlertDescription>{t.login.deleted}</AlertDescription></Alert>}
              <form action={signInWithGoogle}>
                <Button type="submit" className="h-12 w-full gap-3 rounded-xl border-[#747775] bg-white text-base text-[#1f1f1f] hover:bg-[#f4f1ec]">
                  <GoogleLogo /> {t.login.google}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
        <Link href="/" className={buttonVariants({ variant: "ghost", className: "mt-3 h-11 w-full" })}>
          {t.login.lookAround}
        </Link>
      </div>
    </main>
  );
}
