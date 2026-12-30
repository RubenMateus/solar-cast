"use client";

import { Languages } from "lucide-react";
import { startTransition } from "react";
import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/client";
import { LANGUAGES } from "@/lib/i18n/languages";
import { setLanguage } from "./language-action";

const CHOICES = Object.entries(LANGUAGES);

/** Every language as a button, for Settings. */
export function LanguagePicker() {
  const { language, t } = useLanguage();
  return (
    <form action={setLanguage} role="group" aria-label={t.app.language} className="flex flex-wrap gap-2">
      {CHOICES.map(([code, { name, locale }]) => (
        <button
          key={code}
          name="language"
          value={code}
          lang={locale}
          aria-pressed={code === language}
          className={buttonVariants({ variant: code === language ? "default" : "outline", className: "h-11" })}
        >
          {name}
        </button>
      ))}
    </form>
  );
}

/** The same choice as a small menu, for places with little room. */
export function LanguageMenu({ className }: { className?: string }) {
  const { language, t } = useLanguage();

  function choose(event: React.ChangeEvent<HTMLSelectElement>) {
    const form = new FormData();
    form.set("language", event.target.value);
    startTransition(() => setLanguage(form));
  }

  return (
    <label className={className}>
      <span className="flex h-11 items-center gap-2">
        <Languages aria-hidden className="size-4" />
        <span className="sr-only">{t.app.language}</span>
        {/* The text size keeps iPhones from zooming in. */}
        <select value={language} onChange={choose} className="h-11 cursor-pointer rounded-lg bg-transparent text-base outline-none focus-visible:ring-3 focus-visible:ring-ring">
          {CHOICES.map(([code, { name, locale }]) => <option key={code} value={code} lang={locale} className="bg-card text-card-foreground">{name}</option>)}
        </select>
      </span>
    </label>
  );
}
