import { fetchAllRows } from "@/lib/paginate";
import { createClient } from "@/lib/supabase/server";
import type {
  AgentRun,
  LandListing,
  MapCity,
  MapFacility,
  MapListing,
  MarketRow,
  MarketScore,
  ScoreSettings,
  TennisFacility,
  City,
} from "@/lib/types";

const MAP_FACILITY_COLUMNS =
  "id, name, source, facility_type, address, city, state_code, court_count, indoor_courts, outdoor_courts, surface_types, has_lights, is_public, website, phone, latitude, longitude";
const MAP_LISTING_COLUMNS =
  "id, title, source, source_url, deal_type, status, address, city, state_code, acres, sqft, monthly_price_usd, sale_price_usd, zoning, fits_courts_estimate, notes, latitude, longitude";
const MAP_CITY_COLUMNS =
  "id, name, state_code, state_name, county_name, population, per_capita_income, median_household_income, latitude, longitude";

export async function getMapData(): Promise<{
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCity[];
}> {
  const supabase = await createClient();

  const [facilities, listings, cities] = await Promise.all([
    fetchAllRows<MapFacility>((from, to) =>
      supabase
        .from("tennis_facilities")
        .select(MAP_FACILITY_COLUMNS, { count: "exact" })
        .order("id", { ascending: true })
        .range(from, to),
    ),
    fetchAllRows<MapListing>((from, to) =>
      supabase
        .from("land_listings")
        .select(MAP_LISTING_COLUMNS, { count: "exact" })
        .order("id", { ascending: true })
        .range(from, to),
    ),
    fetchAllRows<MapCity>((from, to) =>
      supabase
        .from("cities")
        .select(MAP_CITY_COLUMNS, { count: "exact" })
        .order("id", { ascending: true })
        .range(from, to),
    ),
  ]);

  return { facilities, listings, cities };
}

export async function getLandListings(): Promise<LandListing[]> {
  const supabase = await createClient();
  const listings = await fetchAllRows<LandListing>((from, to) =>
    supabase
      .from("land_listings")
      .select("*", { count: "exact" })
      .order("id", { ascending: true })
      .range(from, to),
  );

  return listings.sort((a, b) => {
    const aTime = a.last_seen_at ? Date.parse(a.last_seen_at) : 0;
    const bTime = b.last_seen_at ? Date.parse(b.last_seen_at) : 0;
    return bTime - aTime;
  });
}

export async function getTennisFacilities(): Promise<TennisFacility[]> {
  const supabase = await createClient();
  const facilities = await fetchAllRows<TennisFacility>((from, to) =>
    supabase
      .from("tennis_facilities")
      .select("*", { count: "exact" })
      .order("id", { ascending: true })
      .range(from, to),
  );

  return facilities.sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export async function getMarkets(): Promise<MarketRow[]> {
  const supabase = await createClient();
  const [cities, scores] = await Promise.all([
    fetchAllRows<City>((from, to) =>
      supabase
        .from("cities")
        .select("*", { count: "exact" })
        .order("id", { ascending: true })
        .range(from, to),
    ),
    fetchAllRows<MarketScore>((from, to) =>
      supabase
        .from("market_scores")
        .select("*", { count: "exact" })
        .order("id", { ascending: true })
        .range(from, to),
    ),
  ]);

  const scoresByCity = new Map(scores.map((score) => [score.city_id, score]));
  return cities
    .map((city) => ({
      ...city,
      market_scores: scoresByCity.get(city.id) ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export async function getScoreSettings(): Promise<ScoreSettings | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("score_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) return null;
  return data;
}

export async function getAgentRuns(): Promise<AgentRun[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("agent_runs")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(200);

  if (error) return [];
  return data ?? [];
}
