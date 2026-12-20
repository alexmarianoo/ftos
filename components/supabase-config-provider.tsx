"use client";

import { setBrowserSupabaseConfig } from "@/lib/supabase/browser-config";
import type { PublicSupabaseConfig } from "@/lib/supabase/env";

export function SupabaseConfigProvider({
  config,
  children,
}: {
  config: PublicSupabaseConfig | null;
  children: React.ReactNode;
}) {
  if (config) {
    setBrowserSupabaseConfig(config);
  }

  return children;
}
