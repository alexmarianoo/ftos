import { NextResponse } from "next/server";
import { authorizeIngestRequest } from "@/lib/ingest-auth";
import { ingestRunSchema } from "@/lib/ingest-schemas";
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

  const parsed = ingestRunSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const run = parsed.data;

  try {
    const supabase = createAdminClient();

    if (run.id) {
      const { data, error } = await supabase
        .from("agent_runs")
        .update({
          agent_name: run.agent_name,
          run_type: run.run_type,
          region: run.region ?? null,
          status: run.status ?? "completed",
          items_found: run.items_found ?? 0,
          items_upserted: run.items_upserted ?? 0,
          summary: run.summary ?? null,
          metadata: (run.metadata ?? {}) as Json,
          started_at: run.started_at,
          finished_at: run.finished_at ?? null,
        })
        .eq("id", run.id)
        .select("*")
        .maybeSingle();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      if (!data) {
        return NextResponse.json({ error: "Run not found" }, { status: 404 });
      }
      return NextResponse.json({ run: data });
    }

    const { data, error } = await supabase
      .from("agent_runs")
      .insert({
        agent_name: run.agent_name,
        run_type: run.run_type,
        region: run.region ?? null,
        status: run.status ?? "running",
        items_found: run.items_found ?? 0,
        items_upserted: run.items_upserted ?? 0,
        summary: run.summary ?? null,
        metadata: (run.metadata ?? {}) as Json,
        started_at: run.started_at,
        finished_at: run.finished_at ?? null,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ run: data }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ingest failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
