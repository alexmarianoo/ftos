import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { hasApprovedAccess } from "@/lib/approved-access";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    redirect("/login");
  }
  if (!(await hasApprovedAccess(supabase))) {
    redirect("/login?error=not_approved");
  }

  const email =
    typeof data.claims.email === "string" ? data.claims.email : null;

  return <AppShell email={email}>{children}</AppShell>;
}
