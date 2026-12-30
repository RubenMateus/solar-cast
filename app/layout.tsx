import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { LanguageProvider } from "@/lib/i18n/client";
import { getLanguage } from "@/lib/i18n/server";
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

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf6ee" },
    { media: "(prefers-color-scheme: dark)", color: "#15110d" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { language, locale, t } = await getLanguage();
  return (
    <html lang={locale} className={geist.variable}>
      <body><LanguageProvider language={language} messages={t}>{children}</LanguageProvider></body>
    </html>
  );
}
