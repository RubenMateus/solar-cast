"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AppShell } from "./app-shell";

export default function ForecastError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const retry = () => startTransition(() => { router.refresh(); reset(); });
  return (
    <AppShell>
      <Card>
        <CardContent className="grid justify-items-start gap-4">
          <p>The weather service didn’t send a forecast. Try again in a minute.</p>
          <Button onClick={retry}>Try again</Button>
        </CardContent>
      </Card>
    </AppShell>
  );
}
