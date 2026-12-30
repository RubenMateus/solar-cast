import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createClient, getUserId } from "@/lib/supabase/server";
import { signInWithGoogle } from "../auth/actions";
import { GoogleLogo } from "./google-logo";
import { DayBars, Sun } from "./sunrise";

export const metadata: Metadata = { title: "Sign in · Solar Cast" };

export default async function Login({ searchParams }: PageProps<"/login">) {
  if (await getUserId(await createClient())) redirect("/settings");
  const failed = "failed" in (await searchParams);

  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DayBars />
      <Link href="/" className="flex items-center gap-2.5 self-start text-[1.0625rem] font-semibold">
        <img src="/icon.svg" alt="" className="size-10" /> Solar Cast
      </Link>
      <div className="relative m-auto w-full max-w-sm py-8">
        <div className="relative pt-32">
          <Sun />
          <Card className="rounded-2xl text-center shadow-xl shadow-strength-4/10 [--card-spacing:--spacing(6)]">
            <CardContent className="grid gap-6">
              <div className="grid gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-balance">See what your own panels will make</h1>
                <p className="text-base text-pretty text-muted-foreground">Sign in to save your panels, battery, location and prices. Only you can see them.</p>
              </div>
              {failed && <Alert variant="destructive"><AlertDescription>Sign-in didn’t finish. Please try again.</AlertDescription></Alert>}
              <form action={signInWithGoogle}>
                <Button type="submit" className="h-12 w-full gap-3 rounded-xl border-[#747775] bg-white text-base text-[#1f1f1f] hover:bg-[#f4f1ec]">
                  <GoogleLogo /> Continue with Google
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
        <Link href="/" className={buttonVariants({ variant: "ghost", className: "mt-3 h-11 w-full" })}>
          Look around with an example roof
        </Link>
      </div>
    </main>
  );
}
