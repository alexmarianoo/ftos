import type { PublicSupabaseConfig } from "@/lib/supabase/env";

let browserConfig: PublicSupabaseConfig | null = null;

export function setBrowserSupabaseConfig(config: PublicSupabaseConfig) {
  browserConfig = config;
}

export function getBrowserSupabaseConfig(): PublicSupabaseConfig {
  if (browserConfig?.url && browserConfig.publishableKey) {
    return browserConfig;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "";

  if (url && publishableKey) {
    return { url, publishableKey };
  }

  throw new Error("Supabase public config is not available");
}
