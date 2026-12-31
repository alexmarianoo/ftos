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

export async function loadMappedCompetitorCountsByCity(): Promise<
  Record<string, number>
> {
  return cachedQuery("ci-competitor-counts", loadMappedCompetitorCountsByCityUncached);
}

async function loadMappedCompetitorCountsByCityUncached(): Promise<
  Record<string, number>
> {
  const supabase = createClient();
  const [facilities, links] = await Promise.all([
    fetchAllRows<{ id: string; city_id: string | null }>((from, to, withCount) =>
      supabase
        .from("ci_facilities")
        .select("id, city_id", exactCount(withCount))
        .order("id")
        .range(from, to),
    ),
    fetchAllRows<{ competitor_id: string; facility_id: string }>((from, to, withCount) =>
      supabase
        .from("ci_operator_facilities")
        .select("competitor_id, facility_id", exactCount(withCount))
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
