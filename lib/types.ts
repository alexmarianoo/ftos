import type { Tables } from "@/lib/database.types";

export type City = Tables<"cities">;
export type TennisFacility = Tables<"tennis_facilities">;
export type LandListing = Tables<"land_listings">;

export type ListingTableRow = Pick<
  LandListing,
  | "id"
  | "title"
  | "source"
  | "source_url"
  | "deal_type"
  | "status"
  | "address"
  | "city"
  | "state_code"
  | "acres"
  | "sqft"
  | "monthly_price_usd"
  | "sale_price_usd"
  | "zoning"
  | "fits_courts_estimate"
  | "notes"
  | "latitude"
  | "longitude"
  | "last_seen_at"
>;
export type MarketScore = Tables<"market_scores">;
export type AgentRun = Tables<"agent_runs">;
export type ScoreSettings = Tables<"score_settings">;

export type ListingStatus =
  | "active"
  | "under_review"
  | "shortlisted"
  | "rejected"
  | "archived";

export type DealType = "ground_lease" | "lease" | "sale" | "sale_or_lease";

export type FacilitySource = "usta" | "osm" | "google_places" | "manual";

export type AgentRunStatus = "running" | "completed" | "failed";

export type MarketCity = Pick<
  City,
  | "id"
  | "name"
  | "state_code"
  | "county_name"
  | "population"
  | "per_capita_income"
  | "median_household_income"
>;

export type MarketScoreSummary = Pick<
  MarketScore,
  | "city_id"
  | "total_facilities"
  | "total_courts"
  | "people_per_court"
  | "opportunity_score"
>;

export type MarketRow = MarketCity & {
  market_scores: MarketScoreSummary | MarketScoreSummary[] | null;
};

export type MapCity = Pick<
  City,
  | "id"
  | "name"
  | "state_code"
  | "state_name"
  | "county_name"
  | "population"
  | "per_capita_income"
  | "median_household_income"
  | "latitude"
  | "longitude"
>;

export type FacilityTableRow = Pick<
  TennisFacility,
  | "id"
  | "name"
  | "source"
  | "facility_type"
  | "address"
  | "city"
  | "state_code"
  | "court_count"
  | "indoor_courts"
  | "outdoor_courts"
  | "surface_types"
  | "has_lights"
  | "is_public"
  | "website"
  | "phone"
  | "latitude"
  | "longitude"
  | "zip_code"
>;

export type MapFacility = Pick<
  TennisFacility,
  | "id"
  | "name"
  | "source"
  | "facility_type"
  | "address"
  | "city"
  | "state_code"
  | "court_count"
  | "indoor_courts"
  | "outdoor_courts"
  | "surface_types"
  | "has_lights"
  | "is_public"
  | "website"
  | "phone"
  | "latitude"
  | "longitude"
>;

export type MapCityLookup = Pick<
  City,
  | "name"
  | "state_code"
  | "state_name"
  | "county_name"
  | "median_household_income"
>;

export type MapListing = Pick<
  LandListing,
  | "id"
  | "title"
  | "source"
  | "source_url"
  | "deal_type"
  | "status"
  | "address"
  | "city"
  | "state_code"
  | "acres"
  | "sqft"
  | "monthly_price_usd"
  | "sale_price_usd"
  | "zoning"
  | "fits_courts_estimate"
  | "notes"
  | "latitude"
  | "longitude"
>;
