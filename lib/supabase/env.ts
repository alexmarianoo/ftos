// Public client config for the Fast Tennis OS Supabase project.
// These values are designed to ship in the browser bundle and rely on RLS.
const DEFAULT_SUPABASE_URL = "https://nawzndifhmcezdceqxer.supabase.co";
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_GwSpQEOLAKPE37xkJ6t5vg_l8YzLgjM";

export function getSupabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
}

export function getSupabasePublishableKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    DEFAULT_SUPABASE_PUBLISHABLE_KEY
  );
}

export function getServiceRoleKey(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  }
  return key;
}

export function getIngestApiKey(): string {
  const key = process.env.INGEST_API_KEY;
  if (!key) {
    throw new Error("INGEST_API_KEY is not set");
  }
  return key;
}
