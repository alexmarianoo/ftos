import type { Tables } from "@/lib/database.types";

export type CiSource = Tables<"ci_sources">;
export type CiCompetitor = Tables<"ci_competitors">;
export type CiCompetitorAlias = Tables<"ci_competitor_aliases">;
export type CiFacility = Tables<"ci_facilities">;
export type CiOperatorFacility = Tables<"ci_operator_facilities">;
export type CiProgram = Tables<"ci_programs">;
export type CiProgramSchedule = Tables<"ci_program_schedules">;
export type CiPricingOffer = Tables<"ci_pricing_offers">;
export type CiMembership = Tables<"ci_memberships">;
export type CiClaimEvidence = Tables<"ci_claims_evidence">;
export type CiScoreModel = Tables<"ci_score_models">;
export type CiScoreRun = Tables<"ci_score_runs">;
export type CiScoreResult = Tables<"ci_score_results">;
export type CiReviewTask = Tables<"ci_review_tasks">;

export type CiCategoryFilter =
  | "direct"
  | "indirect"
  | "academy"
  | "racquet_club"
  | "community"
  | "school"
  | "hoa"
  | "independent";

export const CI_CATEGORY_FILTERS: Array<{
  id: CiCategoryFilter;
  label: string;
  types: string[];
}> = [
  { id: "direct", label: "Direct Competitors", types: ["T01", "T02", "T03", "T04", "T05", "T06", "T07", "T08", "T09"] },
  { id: "indirect", label: "Indirect Competitors", types: ["I01", "I02", "I03", "I04", "I05"] },
  { id: "academy", label: "Tennis Academies", types: ["T01", "T06", "T07"] },
  { id: "racquet_club", label: "Racquet Clubs", types: ["T02", "T03"] },
  { id: "community", label: "Community Tennis", types: ["T04"] },
  { id: "school", label: "School Tennis", types: ["T09"] },
  { id: "hoa", label: "HOA Tennis", types: ["T05"] },
  { id: "independent", label: "Independent Coaches", types: ["T08"] },
];

export type CiSnapshot = {
  sources: CiSource[];
  competitors: CiCompetitor[];
  aliases: CiCompetitorAlias[];
  facilities: CiFacility[];
  operatorFacilities: CiOperatorFacility[];
  programs: CiProgram[];
  schedules: CiProgramSchedule[];
  offers: CiPricingOffer[];
  memberships: CiMembership[];
  claims: CiClaimEvidence[];
  scoreModels: CiScoreModel[];
  reviewTasks: CiReviewTask[];
};
