export const CI_AGENT_ROLES = [
  {
    id: "competitor_discovery",
    name: "Competitor Discovery",
    purpose:
      "Find candidate operators and brands in a market and return structured identity evidence without creating confirmed records.",
  },
  {
    id: "competitor_data_enrichment",
    name: "Competitor Data Enrichment",
    purpose:
      "Fill missing operator, audience, and program fields from authorized sources and hand uncertain claims to Data Review.",
  },
  {
    id: "pricing_intelligence",
    name: "Pricing Intelligence",
    purpose:
      "Capture lesson prices, package sizes, duration, frequency, and validity windows. Unknown prices stay null.",
  },
  {
    id: "membership_intelligence",
    name: "Membership Intelligence",
    purpose:
      "Capture membership, initiation, and commitment terms, keeping member and non-member lesson scenarios separate.",
  },
  {
    id: "facility_intelligence",
    name: "Facility Intelligence",
    purpose:
      "Link physical facilities to existing USTA or OSM inventory, flag geocode gaps, and never invent coordinates.",
  },
  {
    id: "competitive_monitoring",
    name: "Competitive Monitoring",
    purpose:
      "Detect material changes in offers, access, or facility links and open review tasks instead of silently overwriting history.",
  },
] as const;

export type CiAgentRoleId = (typeof CI_AGENT_ROLES)[number]["id"];

export type CiAgentEvidence = {
  sourceUrl: string | null;
  capturedAt: string;
  excerpt: string | null;
  evidenceStatus: "reported" | "inferred" | "historical" | "conflicting";
};

export type CiAgentFinding = {
  role: CiAgentRoleId;
  entityType: "competitor" | "facility" | "program" | "pricing_offer" | "membership";
  entityExternalKey: string | null;
  field: string;
  proposedValue: string | number | boolean | null;
  previousValue: string | number | boolean | null;
  confidence: number | null;
  evidence: CiAgentEvidence[];
  reviewRequired: boolean;
};

export type CiAgentRunOutput = {
  role: CiAgentRoleId;
  market: string | null;
  findings: CiAgentFinding[];
  reviewTaskDedupKeys: string[];
};

export function reviewTaskFromFinding(finding: CiAgentFinding): {
  task_type: string;
  severity: "low" | "medium" | "high";
  entity_type: string;
  title: string;
  description: string;
  payload: CiAgentFinding;
} {
  return {
    task_type: "agent_suggestion",
    severity: finding.evidence.some((item) => item.evidenceStatus === "conflicting")
      ? "high"
      : "medium",
    entity_type: finding.entityType,
    title: `${finding.role}: ${finding.field}`,
    description:
      "Agent suggestion requires analyst review before it can change Competitive Intelligence records.",
    payload: finding,
  };
}
