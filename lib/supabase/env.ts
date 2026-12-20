function cleanEnvValue(value: string | undefined): string {
  const trimmed = value?.trim() ?? "";
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function readEnv(...names: string[]): string {
  for (const name of names) {
    const value = cleanEnvValue(process.env[name]);
    if (value) return value;
  }
  return "";
}

function normalizeSupabaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function isHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export type PublicSupabaseConfig = {
  url: string;
  publishableKey: string;
};

export function getSupabaseUrl(): string {
  const url = normalizeSupabaseUrl(
    readEnv("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"),
  );
  if (!url || !isHttpUrl(url)) {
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
  const key = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  }
  return key;
}

export function getIngestApiKey(): string {
  const key = cleanEnvValue(process.env.INGEST_API_KEY);
  if (!key) {
    throw new Error("INGEST_API_KEY is not set");
  }
  return key;
}
