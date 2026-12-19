import { createClient } from "@/lib/supabase/server";
import type {
  AgentRun,
  LandListing,
  MapCity,
  MapFacility,
  MapListing,
  MarketRow,
  TennisFacility,
} from "@/lib/types";

export async function getMapData(): Promise<{
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCity[];
}> {
  const supabase = await createClient();

  const [facilitiesResult, listingsResult, citiesResult] = await Promise.all([
    supabase
      .from("tennis_facilities")
      .select(
        "id, name, source, facility_type, address, city, state_code, court_count, indoor_courts, outdoor_courts, surface_types, has_lights, is_public, website, phone, latitude, longitude",
      )
      .limit(5000),
    supabase
      .from("land_listings")
      .select(
        "id, title, source, source_url, deal_type, status, address, city, state_code, acres, sqft, monthly_price_usd, sale_price_usd, zoning, fits_courts_estimate, notes, latitude, longitude",
      )
      .limit(5000),
    supabase
      .from("cities")
      .select(
        "id, name, state_code, state_name, county_name, population, per_capita_income, median_household_income, latitude, longitude",
      )
      .limit(5000),
  ]);

  if (facilitiesResult.error) throw facilitiesResult.error;
  if (listingsResult.error) throw listingsResult.error;
  if (citiesResult.error) throw citiesResult.error;

  return {
    facilities: facilitiesResult.data ?? [],
    listings: listingsResult.data ?? [],
    cities: citiesResult.data ?? [],
  };
}

export async function getLandListings(): Promise<LandListing[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("land_listings")
    .select("*")
    .order("last_seen_at", { ascending: false })
    .limit(2000);

  if (error) throw error;
  return data ?? [];
}

export async function getTennisFacilities(): Promise<TennisFacility[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tennis_facilities")
    .select("*")
    .order("name", { ascending: true })
    .limit(2000);

  if (error) throw error;
  return data ?? [];
}

export async function getMarkets(): Promise<MarketRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cities")
    .select("*, market_scores(*)")
    .order("name", { ascending: true })
    .limit(2000);

  if (error) throw error;
  return (data ?? []) as MarketRow[];
}

export async function getAgentRuns(): Promise<AgentRun[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("agent_runs")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(200);

  if (error) throw error;
  return data ?? [];
}
