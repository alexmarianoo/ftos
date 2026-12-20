import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { hasApprovedAccess } from "@/lib/approved-access";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function getDashboardEmail(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    redirect("/login");
  }
  if (!(await hasApprovedAccess(supabase))) {
    redirect("/login?error=not_approved");
  }

  return typeof data.claims.email === "string" ? data.claims.email : null;
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!getPublicSupabaseConfig()) {
    redirect("/login?error=config");
  }

  let email: string | null = null;
  try {
    email = await getDashboardEmail();
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "digest" in error &&
      typeof error.digest === "string" &&
      error.digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
    redirect("/login?error=auth");
  }

  return <AppShell email={email}>{children}</AppShell>;
}
