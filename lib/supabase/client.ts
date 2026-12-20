import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { getBrowserSupabaseConfig } from "@/lib/supabase/browser-config";

export function createClient() {
  const config = getBrowserSupabaseConfig();
  if (!config) {
    throw new Error("Supabase public config is not available");
  }
  return createBrowserClient<Database>(config.url, config.publishableKey);
}
