"use server";

import { revalidatePath } from "next/cache";
import { geographyPoint } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { DealType, FacilitySource, ListingStatus } from "@/lib/types";
import { DEAL_TYPES, FACILITY_SOURCES, LISTING_STATUSES } from "@/lib/constants";
import {
  formToSettings,
  weightTotal,
  type ScoreSettingsForm,
} from "@/lib/score-settings";

async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    throw new Error("Your session expired. Sign in again.");
  }
  return supabase;
}

export async function updateListingStatus(id: string, status: ListingStatus) {
  if (!LISTING_STATUSES.includes(status)) {
    return { error: "Invalid status." };
  }

  const supabase = await requireUser();
  const { error } = await supabase
    .from("land_listings")
    .update({ status })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/terrenos");
  revalidatePath("/");
  return { error: null };
}

export async function updateListingNotes(id: string, notes: string) {
  const supabase = await requireUser();
  const { error } = await supabase
    .from("land_listings")
    .update({ notes: notes.trim() || null })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/terrenos");
  revalidatePath("/");
  return { error: null };
}

export type ManualListingInput = {
  title: string;
  source_url: string;
  deal_type: DealType;
  status: ListingStatus;
  address?: string;
  city: string;
  state_code: string;
  zip_code?: string;
  acres?: number | null;
  sqft?: number | null;
  monthly_price_usd?: number | null;
  sale_price_usd?: number | null;
  zoning?: string;
  fits_courts_estimate?: number | null;
  notes?: string;
  latitude?: number | null;
  longitude?: number | null;
};

export async function createManualListing(input: ManualListingInput) {
  if (!input.title.trim() || !input.city.trim() || !input.state_code.trim()) {
    return { error: "Title, city, and state are required." };
  }
  if (!DEAL_TYPES.includes(input.deal_type)) {
    return { error: "Invalid deal type." };
  }
  if (!LISTING_STATUSES.includes(input.status)) {
    return { error: "Invalid status." };
  }

  const sourceUrl =
    input.source_url.trim() || `manual://${crypto.randomUUID()}`;
  const lat = input.latitude ?? null;
  const lng = input.longitude ?? null;

  const supabase = await requireUser();
  const { error } = await supabase.from("land_listings").insert({
    source: "manual",
    source_url: sourceUrl,
    title: input.title.trim(),
    deal_type: input.deal_type,
    status: input.status,
    address: input.address?.trim() || null,
    city: input.city.trim(),
    state_code: input.state_code.trim().toUpperCase(),
    zip_code: input.zip_code?.trim() || null,
    acres: input.acres ?? null,
    sqft: input.sqft ?? null,
    monthly_price_usd: input.monthly_price_usd ?? null,
    sale_price_usd: input.sale_price_usd ?? null,
    zoning: input.zoning?.trim() || null,
    fits_courts_estimate: input.fits_courts_estimate ?? null,
    notes: input.notes?.trim() || null,
    latitude: lat,
    longitude: lng,
    location: lat != null && lng != null ? geographyPoint(lat, lng) : null,
    last_seen_at: new Date().toISOString(),
  });

  if (error) return { error: error.message };

  revalidatePath("/terrenos");
  revalidatePath("/");
  return { error: null };
}

export type ManualFacilityInput = {
  name: string;
  facility_type?: string;
  address?: string;
  city?: string;
  state_code?: string;
  zip_code?: string;
  court_count?: number | null;
  indoor_courts?: number | null;
  outdoor_courts?: number | null;
  surface_types?: string;
  has_lights?: boolean | null;
  is_public?: boolean | null;
  website?: string;
  phone?: string;
  latitude: number;
  longitude: number;
};

export async function createManualFacility(input: ManualFacilityInput) {
  if (!input.name.trim()) {
    return { error: "Facility name is required." };
  }
  if (
    !Number.isFinite(input.latitude) ||
    !Number.isFinite(input.longitude) ||
    input.latitude < -90 ||
    input.latitude > 90 ||
    input.longitude < -180 ||
    input.longitude > 180
  ) {
    return { error: "Valid latitude and longitude are required." };
  }

  const source: FacilitySource = "manual";
  if (!FACILITY_SOURCES.includes(source)) {
    return { error: "Invalid source." };
  }

  const surfaces = input.surface_types
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const supabase = await requireUser();
  const { error } = await supabase.from("tennis_facilities").insert({
    source,
    external_id: `manual-${crypto.randomUUID()}`,
    name: input.name.trim(),
    facility_type: input.facility_type?.trim() || null,
    address: input.address?.trim() || null,
    city: input.city?.trim() || null,
    state_code: input.state_code?.trim().toUpperCase() || null,
    zip_code: input.zip_code?.trim() || null,
    court_count: input.court_count ?? null,
    indoor_courts: input.indoor_courts ?? null,
    outdoor_courts: input.outdoor_courts ?? null,
    surface_types: surfaces && surfaces.length > 0 ? surfaces : null,
    has_lights: input.has_lights ?? null,
    is_public: input.is_public ?? null,
    website: input.website?.trim() || null,
    phone: input.phone?.trim() || null,
    latitude: input.latitude,
    longitude: input.longitude,
    location: geographyPoint(input.latitude, input.longitude),
  });

  if (error) return { error: error.message };

  revalidatePath("/quadras");
  revalidatePath("/");
  return { error: null };
}

export async function saveAndRecalculateScores(form: ScoreSettingsForm) {
  if (Math.abs(weightTotal(form) - 100) >= 0.1) {
    return { error: "Component weights must add up to 100%." };
  }
  if (form.perCapitaShare < 0 || form.perCapitaShare > 100) {
    return { error: "Per capita income share must be between 0% and 100%." };
  }
  if (form.minPopulation < 0) {
    return { error: "Minimum population cannot be negative." };
  }
  if (form.populationCap <= form.minPopulation) {
    return {
      error: "Population saturation cap must be greater than minimum population.",
    };
  }
  if (
    form.zeroCourtUnderservedScore < 0 ||
    form.zeroCourtUnderservedScore > 100
  ) {
    return { error: "Zero-court underserved score must be between 0 and 100." };
  }

  const supabase = await requireUser();
  const { error: updateError } = await supabase
    .from("score_settings")
    .update(formToSettings(form))
    .eq("id", 1);

  if (updateError) return { error: updateError.message };

  const { data, error: rpcError } = await supabase.rpc(
    "recalculate_market_scores",
  );
  if (rpcError) return { error: rpcError.message };

  const payload =
    data && typeof data === "object" && !Array.isArray(data) ? data : {};
  const eligibleCities =
    typeof payload.eligible_cities === "number" ? payload.eligible_cities : 0;
  const computedAt =
    typeof payload.computed_at === "string"
      ? payload.computed_at
      : new Date().toISOString();

  revalidatePath("/score-setup");
  revalidatePath("/mercados");
  revalidatePath("/");
  return { error: null, eligibleCities, computedAt };
}
