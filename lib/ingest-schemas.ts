import { z } from "zod";

const optionalNumber = z.union([z.number(), z.string()]).optional().nullable();

export const listingSchema = z.object({
  source: z.string().min(1),
  source_url: z.string().url(),
  title: z.string().min(1),
  deal_type: z
    .enum(["ground_lease", "lease", "sale", "sale_or_lease"])
    .optional(),
  status: z
    .enum(["active", "under_review", "shortlisted", "rejected", "archived"])
    .optional(),
  address: z.string().optional().nullable(),
  city: z.string().min(1),
  state_code: z.string().length(2),
  zip_code: z.string().optional().nullable(),
  city_id: z.string().uuid().optional().nullable(),
  acres: optionalNumber,
  sqft: optionalNumber,
  monthly_price_usd: optionalNumber,
  sale_price_usd: optionalNumber,
  price_raw: z.string().optional().nullable(),
  zoning: z.string().optional().nullable(),
  fits_courts_estimate: optionalNumber,
  notes: z.string().optional().nullable(),
  agent_name: z.string().optional().nullable(),
  latitude: optionalNumber,
  longitude: optionalNumber,
  raw_metadata: z.record(z.string(), z.unknown()).optional(),
});

export const agentRunSchema = z.object({
  id: z.string().uuid().optional(),
  agent_name: z.string().min(1),
  run_type: z.string().min(1),
  region: z.string().optional().nullable(),
  status: z.enum(["running", "completed", "failed"]).optional(),
  items_found: z.number().int().nonnegative().optional(),
  items_upserted: z.number().int().nonnegative().optional(),
  summary: z.string().optional().nullable(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  started_at: z.string().optional(),
  finished_at: z.string().optional().nullable(),
});

export const ingestListingsSchema = z.object({
  listings: z.array(listingSchema).min(1).max(500),
  run: agentRunSchema.optional(),
});

export const ingestRunSchema = agentRunSchema;

export function toNullableNumber(
  value: number | string | null | undefined,
): number | null {
  if (value == null || value === "") return null;
  const amount = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(amount) ? amount : null;
}
