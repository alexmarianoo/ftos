function readEnv(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  return "";
}

export type PublicSupabaseConfig = {
  url: string;
  publishableKey: string;
};

export function getSupabaseUrl(): string {
  const url = readEnv("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  if (!url) {
    throw new Error("SUPABASE_URL is not set");
  }
  return url;
}

export function getSupabasePublishableKey(): string {
  const key = readEnv(
    "SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  );
  if (!key) {
    throw new Error("SUPABASE_PUBLISHABLE_KEY is not set");
  }
  return key;
}

export function getPublicSupabaseConfig(): PublicSupabaseConfig | null {
  try {
    return {
      url: getSupabaseUrl(),
      publishableKey: getSupabasePublishableKey(),
    };
  } catch {
    return null;
  }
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
