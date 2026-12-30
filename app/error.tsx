"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/lib/i18n/client";
import { AppShell } from "./app-shell";

export default function ForecastError({ reset }: { reset: () => void }) {
  const { t } = useLanguage();
  const router = useRouter();
  const retry = () => startTransition(() => { router.refresh(); reset(); });
  return (
    <AppShell>
      <Card>
        <CardContent className="grid justify-items-start gap-4">
          <p>{t.app.failed}</p>
          <Button onClick={retry}>{t.app.retry}</Button>
        </CardContent>
      </Card>
    </AppShell>
  );
}
