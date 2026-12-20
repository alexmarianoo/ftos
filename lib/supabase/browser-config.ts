import type { PublicSupabaseConfig } from "@/lib/supabase/env";

let browserConfig: PublicSupabaseConfig | null = null;

function clean(value: string | undefined): string {
  return value?.trim() ?? "";
}

export function setBrowserSupabaseConfig(config: PublicSupabaseConfig) {
  browserConfig = config;
}

export function getBrowserSupabaseConfig(): PublicSupabaseConfig | null {
  if (browserConfig?.url && browserConfig.publishableKey) {
    return browserConfig;
  }

  const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/+$/, "");
  const publishableKey =
    clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
    clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  if (url && publishableKey) {
    return { url, publishableKey };
  }

  return null;
}
