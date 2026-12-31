import { exactCount, fetchAllRows } from "@/lib/paginate";
import { cachedQuery } from "@/lib/query-cache";
import { createClient } from "@/lib/supabase/client";
import type { CiSnapshot } from "@/lib/ci/types";

export async function loadCiSnapshot(): Promise<CiSnapshot> {
  return cachedQuery("ci-snapshot", loadCiSnapshotUncached);
}

async function loadCiSnapshotUncached(): Promise<CiSnapshot> {
  const supabase = createClient();

  const [
    sources,
    competitors,
    aliases,
    facilities,
    operatorFacilities,
    programs,
    schedules,
    offers,
    memberships,
    claims,
    scoreModels,
    reviewTasks,
  ] = await Promise.all([
    fetchAllRows((from, to, withCount) =>
      supabase.from("ci_sources").select("*", exactCount(withCount)).order("id").range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase.from("ci_competitors").select("*", exactCount(withCount)).order("id").range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase
        .from("ci_competitor_aliases")
        .select("*", exactCount(withCount))
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase.from("ci_facilities").select("*", exactCount(withCount)).order("id").range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase
        .from("ci_operator_facilities")
        .select("*", exactCount(withCount))
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase.from("ci_programs").select("*", exactCount(withCount)).order("id").range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase
        .from("ci_program_schedules")
        .select("*", exactCount(withCount))
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase
        .from("ci_pricing_offers")
        .select("*", exactCount(withCount))
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase.from("ci_memberships").select("*", exactCount(withCount)).order("id").range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase
        .from("ci_claims_evidence")
        .select("*", exactCount(withCount))
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase
        .from("ci_score_models")
        .select("*", exactCount(withCount))
        .order("version", { ascending: false })
        .range(from, to),
    ),
    fetchAllRows((from, to, withCount) =>
      supabase
        .from("ci_review_tasks")
        .select("*", exactCount(withCount))
        .order("created_at", { ascending: false })
        .range(from, to),
    ),
  ]);

  return {
    sources,
    competitors,
    aliases,
    facilities,
    operatorFacilities,
    programs,
    schedules,
    offers,
    memberships,
    claims,
    scoreModels,
    reviewTasks,
  };
}
