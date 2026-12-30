import { Settings, Sun } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export function AppShell({ subtitle, children }: { subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] lg:max-w-5xl">
      <header className="mb-3.5 flex items-center gap-2.5">
        <span className="grid size-10 place-items-center rounded-xl bg-accent text-sun"><Sun aria-hidden className="size-[1.375rem]" /></span>
        <div>
          <h1 className="text-[1.0625rem] font-semibold"><Link href="/">Solar Cast</Link></h1>
          {subtitle && <p className="text-[0.8125rem] text-muted-foreground">{subtitle}</p>}
        </div>
        <Link href="/settings" className={buttonVariants({ variant: "ghost", className: "ml-auto h-11" })}>
          <Settings aria-hidden /> Settings
        </Link>
      </header>
      {children}
    </main>
  );
}
