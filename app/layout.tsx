import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SupabaseConfigProvider } from "@/components/supabase-config-provider";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Fast Tennis OS",
  description:
    "Internal operating system for Fast Tennis USA market intelligence and site selection.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const config = getPublicSupabaseConfig();

  return (
    <html
      lang="en"
      className={`dark ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-background text-foreground">
        <SupabaseConfigProvider config={config}>{children}</SupabaseConfigProvider>
      </body>
    </html>
  );
}
