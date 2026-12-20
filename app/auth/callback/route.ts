import { NextResponse } from "next/server";
import { hasApprovedAccess } from "@/lib/approved-access";
import { safeInternalPath } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeInternalPath(searchParams.get("next"));

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        if (await hasApprovedAccess(supabase)) {
          return NextResponse.redirect(new URL(next, origin));
        }
        await supabase.auth.signOut();
        return NextResponse.redirect(new URL("/login?error=not_approved", origin));
      }
    } catch {
      return NextResponse.redirect(new URL("/login?error=config", origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth", origin));
}
