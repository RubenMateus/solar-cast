"use client";

import { ChartNoAxesColumn, Settings } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/client";

/** Phones stack the icon and its text, because both words are long in some languages. */
const NAV_LINK = "h-11 flex-col gap-0.5 px-1.5 text-xs sm:flex-row sm:gap-1.5 sm:px-2.5 sm:text-sm";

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
        <nav className="-mr-1.5 ml-auto flex sm:-mr-2.5">
          <Link href="/history" className={buttonVariants({ variant: "ghost", className: NAV_LINK })}>
            <ChartNoAxesColumn aria-hidden /> {t.app.history}
          </Link>
          <Link href="/settings" className={buttonVariants({ variant: "ghost", className: NAV_LINK })}>
            <Settings aria-hidden /> {t.app.settings}
          </Link>
        </nav>
      </header>
      {children}
    </main>
  );
}
