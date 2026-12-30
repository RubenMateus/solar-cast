"use client";

import { createContext, useContext, useMemo } from "react";
import type { Language } from "./languages";
import type { Messages } from "./messages/en";
import { translator } from "./translator";

const LanguageContext = createContext<ReturnType<typeof translator> | null>(null);

type Props = { language: Language; messages: Messages; children: React.ReactNode };

export function LanguageProvider({ language, messages, children }: Props) {
  const value = useMemo(() => translator(language, messages), [language, messages]);
  return <LanguageContext value={value}>{children}</LanguageContext>;
}

/** For client components. Server components call getLanguage() instead. */
export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage needs a LanguageProvider around it");
  return value;
}
