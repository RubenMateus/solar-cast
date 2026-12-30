"use client";

import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/client";
import { LANGUAGES } from "@/lib/i18n/languages";
import { cn } from "@/lib/utils";
import { setLanguage } from "./language-action";

export function LanguagePicker({ className }: { className?: string }) {
  const { language, t } = useLanguage();
  return (
    <form action={setLanguage} role="group" aria-label={t.app.language} className={cn("flex flex-wrap gap-2", className)}>
      {Object.entries(LANGUAGES).map(([code, { name, locale }]) => (
        <button
          key={code}
          name="language"
          value={code}
          lang={locale}
          aria-pressed={code === language}
          className={buttonVariants({ variant: "outline", className: cn("h-11", code === language && "border-primary bg-accent font-semibold") })}
        >
          {name}
        </button>
      ))}
    </form>
  );
}
