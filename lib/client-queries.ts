import { fetchAllRows } from "@/lib/paginate";
import { createClient } from "@/lib/supabase/client";
import type {
  LandListing,
  MapCity,
  MapFacility,
  MapListing,
  MarketRow,
  MarketScore,
  FacilityTableRow,
  City,
} from "@/lib/types";

const MAP_FACILITY_COLUMNS =
  "id, name, source, facility_type, address, city, state_code, court_count, indoor_courts, outdoor_courts, surface_types, has_lights, is_public, website, phone, latitude, longitude";
const MAP_LISTING_COLUMNS =
  "id, title, source, source_url, deal_type, status, address, city, state_code, acres, sqft, monthly_price_usd, sale_price_usd, zoning, fits_courts_estimate, notes, latitude, longitude";
const MAP_CITY_COLUMNS =
  "id, name, state_code, state_name, county_name, population, per_capita_income, median_household_income, latitude, longitude";
const FACILITY_TABLE_COLUMNS =
  "id, name, source, facility_type, address, city, state_code, court_count, indoor_courts, outdoor_courts, surface_types, has_lights, is_public, website, phone, latitude, longitude, zip_code";

export async function loadMapData(): Promise<{
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCity[];
}> {
  const supabase = createClient();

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

export async function loadTennisFacilities(): Promise<FacilityTableRow[]> {
  const supabase = createClient();
  const facilities = await fetchAllRows<FacilityTableRow>((from, to) =>
    supabase
      .from("tennis_facilities")
      .select(FACILITY_TABLE_COLUMNS, { count: "exact" })
      .order("id", { ascending: true })
      .range(from, to),
  );

  return facilities.sort((a, b) => a.name.localeCompare(b.name, "en"));
}

function joinMarkets(cities: City[], scores: MarketScore[]): MarketRow[] {
  const scoresByCity = new Map(scores.map((score) => [score.city_id, score]));
  return cities
    .map((city) => ({
      ...city,
      market_scores: scoresByCity.get(city.id) ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export async function loadMarkets(): Promise<MarketRow[]> {
  const supabase = createClient();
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

  return joinMarkets(cities, scores);
}

export type ScoreCourtSettings = {
  include_osm_courts: boolean;
  include_school_courts: boolean;
};

export type UstaSchoolFacility = {
  id: string;
  state_code: string | null;
  court_count: number | null;
};

export async function loadScoreCourtSettings(): Promise<ScoreCourtSettings | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("score_settings")
    .select("include_osm_courts, include_school_courts")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) return null;
  return data;
}

export async function loadUstaSchoolFacilities(): Promise<UstaSchoolFacility[]> {
  const supabase = createClient();
  return fetchAllRows<UstaSchoolFacility>((from, to) =>
    supabase
      .from("tennis_facilities")
      .select("id, state_code, court_count", { count: "exact" })
      .eq("source", "usta")
      .eq("is_school", true)
      .order("id", { ascending: true })
      .range(from, to),
  );
}

export async function loadLandListings(): Promise<LandListing[]> {
  const supabase = createClient();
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
