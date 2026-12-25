"use server";

import { revalidatePath } from "next/cache";
import { hasApprovedAccess, NOT_APPROVED_MESSAGE } from "@/lib/approved-access";
import { parseScoreModelConfig, serializeScoreModelConfig, validateCompetitiveConfig } from "@/lib/ci/scoring/config";
import type { CompetitiveScoreConfig } from "@/lib/ci/scoring/types";
import { createClient } from "@/lib/supabase/server";

async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    throw new Error("Your session expired. Sign in again.");
  }
  if (!(await hasApprovedAccess(supabase))) {
    throw new Error(NOT_APPROVED_MESSAGE);
  }
  return { supabase, userId: typeof data.claims.sub === "string" ? data.claims.sub : null };
}

function revalidateCi() {
  revalidatePath("/competitive-intelligence");
  revalidatePath("/score-setup");
  revalidatePath("/terrenos");
  revalidatePath("/");
  revalidatePath("/mercados");
  revalidatePath("/agentes");
}

export async function resolveReviewTask(input: {
  id: string;
  status: "approved" | "rejected" | "resolved";
  resolutionNotes: string;
}) {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("ci_review_tasks")
    .update({
      status: input.status,
      resolution_notes: input.resolutionNotes.trim() || null,
      resolved_by: userId,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", input.id);
  if (error) return { error: error.message };
  revalidateCi();
  return { error: null };
}

export async function upsertCompetitor(input: {
  id?: string;
  name: string;
  legalName?: string;
  category?: string;
  website?: string;
  notes?: string;
  status?: string;
}) {
  if (!input.name.trim()) return { error: "Competitor name is required." };
  const { supabase } = await requireUser();
  const payload = {
    name: input.name.trim(),
    legal_name: input.legalName?.trim() || null,
    category: input.category?.trim() || null,
    website: input.website?.trim() || null,
    notes: input.notes?.trim() || null,
    status: input.status?.trim() || "active",
  };
  const query = input.id
    ? supabase.from("ci_competitors").update(payload).eq("id", input.id)
    : supabase.from("ci_competitors").insert(payload);
  const { error } = await query;
  if (error) return { error: error.message };
  revalidateCi();
  return { error: null };
}

export async function linkFacility(input: {
  competitorId: string;
  facilityId: string;
  relationshipStatus?: string;
}) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("ci_operator_facilities").upsert(
    {
      competitor_id: input.competitorId,
      facility_id: input.facilityId,
      relationship_status: input.relationshipStatus ?? "confirmed",
      role: "operator",
      is_primary: false,
    },
    { onConflict: "competitor_id,facility_id" },
  );
  if (error) return { error: error.message };
  revalidateCi();
  return { error: null };
}

export async function createPricingOffer(input: {
  competitorId: string;
  facilityId?: string;
  offerName: string;
  lessonType?: string;
  regularPrice?: number | null;
  lessonsPerPackage?: number | null;
  durationMinutes?: number | null;
  sessionsPerWeek?: number | null;
  audience?: string;
  evidenceStatus?: string;
}) {
  if (!input.offerName.trim()) return { error: "Offer name is required." };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("ci_pricing_offers").insert({
    competitor_id: input.competitorId,
    facility_id: input.facilityId || null,
    offer_name: input.offerName.trim(),
    lesson_type: input.lessonType?.trim() || null,
    regular_price: input.regularPrice ?? null,
    lessons_per_package: input.lessonsPerPackage ?? null,
    duration_minutes: input.durationMinutes ?? null,
    sessions_per_week: input.sessionsPerWeek ?? null,
    audience: input.audience?.trim() || null,
    evidence_status: input.evidenceStatus ?? "reported",
    as_of_date: new Date().toISOString().slice(0, 10),
  });
  if (error) return { error: error.message };
  revalidateCi();
  return { error: null };
}

export async function createMembership(input: {
  competitorId: string;
  facilityId?: string;
  planName: string;
  monthlyFee?: number | null;
  initiationFee?: number | null;
  requiredForLessons?: boolean | null;
}) {
  if (!input.planName.trim()) return { error: "Plan name is required." };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("ci_memberships").insert({
    competitor_id: input.competitorId,
    facility_id: input.facilityId || null,
    plan_name: input.planName.trim(),
    monthly_fee: input.monthlyFee ?? null,
    initiation_fee: input.initiationFee ?? null,
    required_for_lessons: input.requiredForLessons ?? null,
    evidence_status: "reported",
    as_of_date: new Date().toISOString().slice(0, 10),
  });
  if (error) return { error: error.message };
  revalidateCi();
  return { error: null };
}

export async function saveCompetitiveDraft(config: CompetitiveScoreConfig) {
  const validationError = validateCompetitiveConfig(config);
  if (validationError) return { error: validationError };
  const { supabase, userId } = await requireUser();
  const { data: latest } = await supabase
    .from("ci_score_models")
    .select("version")
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  const version = (latest?.version ?? 0) + 1;
  const { error } = await supabase.from("ci_score_models").insert({
    version,
    name: `Competitive Model v${version}`,
    description: "Draft competitive scoring model. Market Score is unchanged.",
    is_active: false,
    is_published: false,
    config: serializeScoreModelConfig(config),
    created_by: userId,
  });
  if (error) return { error: error.message };
  revalidateCi();
  return { error: null, version };
}

export async function publishCompetitiveModel(id: string) {
  const { supabase } = await requireUser();
  const { data: model, error: loadError } = await supabase
    .from("ci_score_models")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (loadError || !model) return { error: loadError?.message ?? "Model not found." };
  const validationError = validateCompetitiveConfig(parseScoreModelConfig(model.config));
  if (validationError) return { error: validationError };

  const { error: clearError } = await supabase
    .from("ci_score_models")
    .update({ is_active: false })
    .eq("is_active", true);
  if (clearError) return { error: clearError.message };

  const { error } = await supabase
    .from("ci_score_models")
    .update({ is_active: true, is_published: true })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidateCi();
  return { error: null };
}

export async function restoreCompetitiveModel(id: string) {
  return publishCompetitiveModel(id);
}
