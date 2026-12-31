import { exactCount, fetchAllRows } from "@/lib/paginate";
import { createClient } from "@/lib/supabase/server";
import type {
  AgentRun,
  ListingTableRow,
  MapCity,
  MapFacility,
  MapListing,
  MarketRow,
  MarketScoreSummary,
  ScoreSettings,
  TennisFacility,
  MarketCity,
} from "@/lib/types";

const MAP_FACILITY_COLUMNS =
  "id, name, source, facility_type, address, city, state_code, court_count, indoor_courts, outdoor_courts, surface_types, has_lights, is_public, website, phone, latitude, longitude";
const MAP_LISTING_COLUMNS =
  "id, title, source, source_url, deal_type, status, address, city, state_code, acres, sqft, monthly_price_usd, sale_price_usd, zoning, fits_courts_estimate, notes, latitude, longitude";
const MAP_CITY_COLUMNS =
  "id, name, state_code, state_name, county_name, population, per_capita_income, median_household_income, latitude, longitude";
const LISTING_TABLE_COLUMNS =
  "id, title, source, source_url, deal_type, status, address, city, state_code, acres, sqft, monthly_price_usd, sale_price_usd, zoning, fits_courts_estimate, notes, latitude, longitude, last_seen_at";
const MARKET_CITY_COLUMNS =
  "id, name, state_code, county_name, population, per_capita_income, median_household_income";
const MARKET_SCORE_COLUMNS =
  "city_id, total_facilities, total_courts, people_per_court, opportunity_score";

export async function getMapData(): Promise<{
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCity[];
}> {
  const supabase = await createClient();

  const [facilities, listings, cities] = await Promise.all([
    fetchAllRows<MapFacility>((from, to, withCount) =>
      supabase
        .from("tennis_facilities")
        .select(MAP_FACILITY_COLUMNS, exactCount(withCount))
        .neq("source", "osm")
        .order("id", { ascending: true })
        .range(from, to),
    ),
    fetchAllRows<MapListing>((from, to, withCount) =>
      supabase
        .from("land_listings")
        .select(MAP_LISTING_COLUMNS, exactCount(withCount))
        .order("id", { ascending: true })
        .range(from, to),
    ),
    fetchAllRows<MapCity>((from, to, withCount) =>
      supabase
        .from("cities")
        .select(MAP_CITY_COLUMNS, exactCount(withCount))
        .order("id", { ascending: true })
        .range(from, to),
    ),
  ]);

  return { facilities, listings, cities };
}

export async function getLandListings(): Promise<ListingTableRow[]> {
  const supabase = await createClient();
  const listings = await fetchAllRows<ListingTableRow>((from, to, withCount) =>
    supabase
      .from("land_listings")
      .select(LISTING_TABLE_COLUMNS, exactCount(withCount))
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
  const facilities = await fetchAllRows<TennisFacility>((from, to, withCount) =>
    supabase
      .from("tennis_facilities")
      .select("*", exactCount(withCount))
      .neq("source", "osm")
      .order("id", { ascending: true })
      .range(from, to),
  );

  return facilities.sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export async function getMarkets(): Promise<MarketRow[]> {
  const supabase = await createClient();
  const [cities, scores] = await Promise.all([
    fetchAllRows<MarketCity>((from, to, withCount) =>
      supabase
        .from("cities")
        .select(MARKET_CITY_COLUMNS, exactCount(withCount))
        .order("id", { ascending: true })
        .range(from, to),
    ),
    fetchAllRows<MarketScoreSummary>((from, to, withCount) =>
      supabase
        .from("market_scores")
        .select(MARKET_SCORE_COLUMNS, exactCount(withCount))
        .order("city_id", { ascending: true })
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
