import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { getBrowserSupabaseConfig } from "@/lib/supabase/browser-config";

export function createClient() {
  const { url, publishableKey } = getBrowserSupabaseConfig();
  return createBrowserClient<Database>(url, publishableKey);
}
