import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { cookies } from "next/headers";
import { LanguageProvider } from "@/lib/i18n/client";
import { getLanguage } from "@/lib/i18n/server";
import { parseTheme, THEME_COOKIE, THEMES } from "@/lib/preferences";
import { getPerson } from "@/lib/supabase/person";
import { LoadingScreen } from "./loading-screen";
import { PersonProvider } from "./person";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getLanguage();
  return {
    title: "Solar Cast",
    description: t.app.description,
    appleWebApp: { capable: true, title: "Solar Cast" },
  };
}

const getTheme = async () => parseTheme((await cookies()).get(THEME_COOKIE)?.value);

export async function generateViewport(): Promise<Viewport> {
  const { light, dark } = THEMES[await getTheme()];
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: light },
      { media: "(prefers-color-scheme: dark)", color: dark },
    ],
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { language, locale, t } = await getLanguage();
  return (
    <html lang={locale} data-theme={await getTheme()} className={geist.variable}>
      <body>
        <LoadingScreen />
        <LanguageProvider language={language} messages={t}>
          {/* Not awaited, so the page can start to show before we know who it is. */}
          <PersonProvider value={getPerson()}>{children}</PersonProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
