"use client";

import { Settings } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/client";

export function AppShell({ subtitle, children }: { subtitle?: string; children: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <main className="mx-auto max-w-xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] lg:max-w-5xl">
      <header className="mb-3.5 flex items-center gap-2.5">
        <img src="/icon.svg" alt="" className="size-10" />
        <div>
          <h1 className="text-[1.0625rem] font-semibold"><Link href="/">Solar Cast</Link></h1>
          {subtitle && <p className="text-[0.8125rem] text-muted-foreground">{subtitle}</p>}
        </div>
        <Link href="/settings" className={buttonVariants({ variant: "ghost", className: "ml-auto h-11" })}>
          <Settings aria-hidden /> {t.app.settings}
        </Link>
      </header>
      {children}
    </main>
  );
}
