import { NextResponse } from "next/server";
import { geographyPoint } from "@/lib/format";
import { authorizeIngestRequest } from "@/lib/ingest-auth";
import {
  ingestListingsSchema,
  toNullableNumber,
} from "@/lib/ingest-schemas";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/database.types";

export async function POST(request: Request) {
  try {
    if (!authorizeIngestRequest(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  } catch {
    return NextResponse.json(
      { error: "Ingest API is not configured" },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ingestListingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();
  const rows = parsed.data.listings.map((listing) => {
    const latitude = toNullableNumber(listing.latitude);
    const longitude = toNullableNumber(listing.longitude);
    const hasPoint = latitude != null && longitude != null;

    return {
      source: listing.source,
      source_url: listing.source_url,
      title: listing.title,
      deal_type: listing.deal_type ?? "ground_lease",
      ...(listing.status ? { status: listing.status } : {}),
      address: listing.address ?? null,
      city: listing.city,
      state_code: listing.state_code.toUpperCase(),
      zip_code: listing.zip_code ?? null,
      city_id: listing.city_id ?? null,
      acres: toNullableNumber(listing.acres),
      sqft: toNullableNumber(listing.sqft),
      monthly_price_usd: toNullableNumber(listing.monthly_price_usd),
      sale_price_usd: toNullableNumber(listing.sale_price_usd),
      price_raw: listing.price_raw ?? null,
      zoning: listing.zoning ?? null,
      fits_courts_estimate: toNullableNumber(listing.fits_courts_estimate),
      notes: listing.notes ?? null,
      agent_name: listing.agent_name ?? null,
      latitude,
      longitude,
      location: hasPoint ? geographyPoint(latitude, longitude) : null,
      raw_metadata: (listing.raw_metadata ?? {}) as Json,
      last_seen_at: now,
    };
  });

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("land_listings")
      .upsert(rows, { onConflict: "source_url" })
      .select("id, source_url");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let runId: string | null = null;
    if (parsed.data.run) {
      const run = parsed.data.run;
      if (run.id) {
        const { data: updated, error: runError } = await supabase
          .from("agent_runs")
          .update({
            agent_name: run.agent_name,
            run_type: run.run_type,
            region: run.region ?? null,
            status: run.status ?? "completed",
            items_found: run.items_found ?? parsed.data.listings.length,
            items_upserted: run.items_upserted ?? data?.length ?? 0,
            summary: run.summary ?? null,
            metadata: (run.metadata ?? {}) as Json,
            finished_at: run.finished_at ?? now,
          })
          .eq("id", run.id)
          .select("id")
          .maybeSingle();
        if (runError) {
          return NextResponse.json({ error: runError.message }, { status: 500 });
        }
        runId = updated?.id ?? run.id;
      } else {
        const { data: inserted, error: runError } = await supabase
          .from("agent_runs")
          .insert({
            agent_name: run.agent_name,
            run_type: run.run_type,
            region: run.region ?? null,
            status: run.status ?? "completed",
            items_found: run.items_found ?? parsed.data.listings.length,
            items_upserted: run.items_upserted ?? data?.length ?? 0,
            summary: run.summary ?? null,
            metadata: (run.metadata ?? {}) as Json,
            started_at: run.started_at ?? now,
            finished_at: run.finished_at ?? now,
          })
          .select("id")
          .single();
        if (runError) {
          return NextResponse.json({ error: runError.message }, { status: 500 });
        }
        runId = inserted.id;
      }
    }

    return NextResponse.json({
      upserted: data?.length ?? 0,
      listings: data ?? [],
      run_id: runId,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ingest failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
