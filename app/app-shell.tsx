"use client";

import { Bell, ChartNoAxesColumn, Settings } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/client";
import type { Person } from "@/lib/supabase/person";
import { cn } from "@/lib/utils";
import { PersonPicture, usePerson } from "./person";

/** Phones stack the icon and its text, because both words are long in some languages. */
const NAV_LINK = "h-11 flex-col gap-0.5 px-1 text-xs sm:flex-row sm:gap-1.5 sm:px-2.5 sm:text-sm";

type Props = {
  subtitle?: string;
  /** Puts a dot on the bell. */
  unread?: boolean;
  children: React.ReactNode;
};

export function AppShell({ subtitle, unread, children }: Props) {
  const { t } = useLanguage();
  return (
    <main className="mx-auto max-w-xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] lg:max-w-5xl">
      {/* On phones the subtitle gets its own row, because the links fill the first one. */}
      <header className="mb-3.5 grid grid-cols-[auto_auto_1fr] items-center gap-x-2.5 max-[359px]:gap-x-1.5">
        <img src="/icon.svg" alt="" className="size-10 sm:row-span-2" />
        <h1 className={cn("text-[1.0625rem] font-semibold whitespace-nowrap", subtitle ? "sm:self-end" : "sm:row-span-2")}><Link href="/">Solar Cast</Link></h1>
        {subtitle && <p className="col-span-full row-start-2 mt-1.5 text-[0.8125rem] text-muted-foreground sm:col-span-1 sm:col-start-2 sm:mt-0 sm:self-start">{subtitle}</p>}
        <nav className="col-start-3 row-start-1 -mr-1 flex justify-self-end sm:-mr-2.5 sm:row-span-2">
          <Link href="/notifications" aria-label={unread ? t.notifications.bellNew : t.notifications.title}
            className={buttonVariants({ variant: "ghost", className: "relative h-11 w-9 px-0 sm:w-11 [&_svg]:size-5" })}>
            <Bell aria-hidden />
            {unread && <span className="absolute top-2 right-1 sm:right-2 size-2.5 rounded-full bg-strength-4 ring-2 ring-background" />}
          </Link>
          <Link href="/history" className={buttonVariants({ variant: "ghost", className: NAV_LINK })}>
            <ChartNoAxesColumn aria-hidden /> {t.app.history}
          </Link>
          <Suspense fallback={<SettingsLink person={null} />}>
            <PersonalSettingsLink />
          </Suspense>
        </nav>
      </header>
      {children}
    </main>
  );
}

/** The user's picture takes the place of the cog, because phones have no room for both. */
function SettingsLink({ person }: { person: Person | null }) {
  const { t } = useLanguage();
  return (
    <Link href="/settings" title={person?.email} className={buttonVariants({ variant: "ghost", className: NAV_LINK })}>
      {person ? <PersonPicture person={person} /> : <Settings aria-hidden />} {t.app.settings}
    </Link>
  );
}

const PersonalSettingsLink = () => <SettingsLink person={usePerson()} />;
