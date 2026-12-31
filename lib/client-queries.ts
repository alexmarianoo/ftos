import { exactCount, fetchAllRows } from "@/lib/paginate";
import { cachedQuery } from "@/lib/query-cache";
import { createClient } from "@/lib/supabase/client";
import type {
  ListingTableRow,
  MapCityLookup,
  MapFacility,
  MapListing,
  MarketRow,
  MarketScoreSummary,
  FacilityTableRow,
  MarketCity,
} from "@/lib/types";

const MAP_FACILITY_COLUMNS =
  "id, name, source, facility_type, address, city, state_code, court_count, indoor_courts, outdoor_courts, surface_types, has_lights, is_public, website, phone, latitude, longitude";
const MAP_LISTING_COLUMNS =
  "id, title, source, source_url, deal_type, status, address, city, state_code, acres, sqft, monthly_price_usd, sale_price_usd, zoning, fits_courts_estimate, notes, latitude, longitude";
const MAP_CITY_LOOKUP_COLUMNS =
  "name, state_code, state_name, county_name, median_household_income";
const FACILITY_TABLE_COLUMNS =
  "id, name, source, facility_type, address, city, state_code, court_count, indoor_courts, outdoor_courts, surface_types, has_lights, is_public, website, phone, latitude, longitude, zip_code";
const MARKET_CITY_COLUMNS =
  "id, name, state_code, county_name, population, per_capita_income, median_household_income";
const MARKET_SCORE_COLUMNS =
  "city_id, total_facilities, total_courts, people_per_court, opportunity_score";
const LISTING_TABLE_COLUMNS =
  "id, title, source, source_url, deal_type, status, address, city, state_code, acres, sqft, monthly_price_usd, sale_price_usd, zoning, fits_courts_estimate, notes, latitude, longitude, last_seen_at";

export async function loadMapData(): Promise<{
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCityLookup[];
}> {
  return cachedQuery("map-data-lookup", loadMapDataUncached);
}

async function loadMapDataUncached(): Promise<{
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCityLookup[];
}> {
  const supabase = createClient();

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
    fetchAllRows<MapCityLookup>((from, to, withCount) =>
      supabase
        .from("cities")
        .select(MAP_CITY_LOOKUP_COLUMNS, exactCount(withCount))
        .order("id", { ascending: true })
        .range(from, to),
    ),
  ]);

  return { facilities, listings, cities };
}

export async function loadCityPopulationByState(): Promise<Record<string, number>> {
  return cachedQuery("city-population-by-state", loadCityPopulationByStateUncached);
}

async function loadCityPopulationByStateUncached(): Promise<Record<string, number>> {
  const supabase = createClient();
  const cities = await fetchAllRows<{
    state_code: string;
    population: number | null;
  }>((from, to, withCount) =>
    supabase
      .from("cities")
      .select("state_code, population", exactCount(withCount))
      .order("id", { ascending: true })
      .range(from, to),
  );

  const totals: Record<string, number> = {};
  for (const city of cities) {
    if (city.population == null) continue;
    totals[city.state_code] = (totals[city.state_code] ?? 0) + city.population;
  }
  return totals;
}

export type FacilityExportRow = FacilityTableRow & { city_id: string | null };

export async function loadFacilitiesForExport(): Promise<FacilityExportRow[]> {
  const supabase = createClient();
  return fetchAllRows<FacilityExportRow>((from, to, withCount) =>
    supabase
      .from("tennis_facilities")
      .select(`${FACILITY_TABLE_COLUMNS}, city_id`, exactCount(withCount))
      .neq("source", "osm")
      .order("id", { ascending: true })
      .range(from, to),
  );
}

export type ListingExportRow = ListingTableRow & { city_id: string | null };

export async function loadListingsForExport(): Promise<ListingExportRow[]> {
  const supabase = createClient();
  return fetchAllRows<ListingExportRow>((from, to, withCount) =>
    supabase
      .from("land_listings")
      .select(`${LISTING_TABLE_COLUMNS}, city_id`, exactCount(withCount))
      .order("id", { ascending: true })
      .range(from, to),
  );
}

export async function loadCountyByCityId(): Promise<Record<string, string>> {
  const supabase = createClient();
  const cities = await fetchAllRows<{ id: string; county_name: string | null }>(
    (from, to, withCount) =>
      supabase
        .from("cities")
        .select("id, county_name", exactCount(withCount))
        .order("id", { ascending: true })
        .range(from, to),
  );
  return Object.fromEntries(
    cities
      .filter((city) => city.county_name)
      .map((city) => [city.id, city.county_name as string]),
  );
}

export async function loadTennisFacilities(): Promise<FacilityTableRow[]> {
  return cachedQuery("tennis-facilities-visible", loadTennisFacilitiesUncached);
}

async function loadTennisFacilitiesUncached(): Promise<FacilityTableRow[]> {
  const supabase = createClient();
  const facilities = await fetchAllRows<FacilityTableRow>((from, to, withCount) =>
    supabase
      .from("tennis_facilities")
      .select(FACILITY_TABLE_COLUMNS, exactCount(withCount))
      .neq("source", "osm")
      .order("id", { ascending: true })
      .range(from, to),
  );

  return facilities.sort((a, b) => a.name.localeCompare(b.name, "en"));
}

function joinMarkets(
  cities: MarketCity[],
  scores: MarketScoreSummary[],
): MarketRow[] {
  const scoresByCity = new Map(scores.map((score) => [score.city_id, score]));
  return cities
    .map((city) => ({
      ...city,
      market_scores: scoresByCity.get(city.id) ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export async function loadMarkets(): Promise<MarketRow[]> {
  return cachedQuery("markets", loadMarketsUncached);
}

async function loadMarketsUncached(): Promise<MarketRow[]> {
  const supabase = createClient();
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

  return joinMarkets(cities, scores);
}

export async function loadLandListings(): Promise<ListingTableRow[]> {
  const supabase = createClient();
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
