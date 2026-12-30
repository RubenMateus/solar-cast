import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient, getUserId } from "@/lib/supabase/server";
import { AppShell } from "../app-shell";
import { signInWithGoogle } from "../auth/actions";

export const metadata: Metadata = { title: "Sign in · Solar Cast" };

export default async function Login({ searchParams }: PageProps<"/login">) {
  if (await getUserId(await createClient())) redirect("/settings");
  const failed = "failed" in (await searchParams);

  return (
    <AppShell>
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle><h2>Sign in to use your own panels</h2></CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {failed && <Alert variant="destructive"><AlertDescription>Sign-in didn’t finish. Please try again.</AlertDescription></Alert>}
          <p className="text-muted-foreground">Your panels, battery, location and prices are saved to your account, and only you can see them.</p>
          <form action={signInWithGoogle}>
            <Button type="submit" className="h-11 w-full text-base">Continue with Google</Button>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
