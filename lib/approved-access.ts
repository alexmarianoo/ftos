import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export const NOT_APPROVED_MESSAGE =
  "This account is not approved for Fast Tennis OS.";

export async function hasApprovedAccess(
  supabase: SupabaseClient<Database>,
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from("approved_users")
      .select("user_id")
      .maybeSingle();

    return !error && Boolean(data?.user_id);
  } catch {
    return false;
  }
}
