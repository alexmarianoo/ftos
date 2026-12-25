import { fetchAllRows } from "@/lib/paginate";
import { createClient } from "@/lib/supabase/server";
import type { CiSnapshot } from "@/lib/ci/types";

export async function getCiSnapshot(): Promise<CiSnapshot> {
  const supabase = await createClient();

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
    fetchAllRows((from, to) =>
      supabase.from("ci_sources").select("*", { count: "exact" }).order("id").range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase.from("ci_competitors").select("*", { count: "exact" }).order("id").range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("ci_competitor_aliases")
        .select("*", { count: "exact" })
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase.from("ci_facilities").select("*", { count: "exact" }).order("id").range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("ci_operator_facilities")
        .select("*", { count: "exact" })
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase.from("ci_programs").select("*", { count: "exact" }).order("id").range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("ci_program_schedules")
        .select("*", { count: "exact" })
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("ci_pricing_offers")
        .select("*", { count: "exact" })
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase.from("ci_memberships").select("*", { count: "exact" }).order("id").range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("ci_claims_evidence")
        .select("*", { count: "exact" })
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("ci_score_models")
        .select("*", { count: "exact" })
        .order("version", { ascending: false })
        .range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("ci_review_tasks")
        .select("*", { count: "exact" })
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

export async function getMappedCompetitorCountsByCity(): Promise<
  Record<string, number>
> {
  const supabase = await createClient();
  const [facilities, links] = await Promise.all([
    fetchAllRows<{ id: string; city_id: string | null }>((from, to) =>
      supabase
        .from("ci_facilities")
        .select("id, city_id", { count: "exact" })
        .order("id")
        .range(from, to),
    ),
    fetchAllRows<{ competitor_id: string; facility_id: string }>((from, to) =>
      supabase
        .from("ci_operator_facilities")
        .select("competitor_id, facility_id", { count: "exact" })
        .order("id")
        .range(from, to),
    ),
  ]);

  const cityByFacility = new Map(
    facilities.map((facility) => [facility.id, facility.city_id]),
  );
  const competitorsByCity = new Map<string, Set<string>>();
  for (const link of links) {
    const cityId = cityByFacility.get(link.facility_id);
    if (!cityId) continue;
    const set = competitorsByCity.get(cityId) ?? new Set<string>();
    set.add(link.competitor_id);
    competitorsByCity.set(cityId, set);
  }

  return Object.fromEntries(
    [...competitorsByCity.entries()].map(([cityId, set]) => [cityId, set.size]),
  );
}
