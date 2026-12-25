export type ScoreInterval = {
  value: number | null;
  min: number;
  max: number;
};

export type EvidenceStatus =
  | "reported"
  | "confirmed"
  | "derived"
  | "inferred"
  | "historical"
  | "conflicting"
  | "unknown";

export type DistanceMode = "geodesic_miles" | "drive_time_minutes";

export type CssWeights = {
  O: number;
  P: number;
  K: number;
  A: number;
  R: number;
};

export type AudienceWeights = {
  adults: number;
  youth: number;
  beginners: number;
  intermediate: number;
  advanced: number;
};

export type FastTennisAssumptions = {
  m1MonthlyUsd: number;
  m2MonthlyUsd: number;
  mixM1: number;
  mixM2: number;
  targetOccupancyHypothesis: number;
};

export type GeoBand = {
  maxMiles?: number;
  maxMinutes?: number;
  factor: number;
};

export type GeoDecayConfig = {
  mode: DistanceMode;
  bands: GeoBand[];
  beyondMaxFactor: number;
};

export type DcsThresholds = {
  minDcsScore: number;
  minVerifiedCoveragePct: number;
};

export type DcsBlockWeights = {
  programs: number;
  prices: number;
  capacity: number;
  locationAccess: number;
  reputation: number;
};

export type AceCategory =
  | "commercial_covered_lessons"
  | "commercial_outdoor_lessons"
  | "private_club_paid_access"
  | "public_regular_lessons"
  | "public_free_play"
  | "hoa_restricted"
  | "school_community_access"
  | "school_restricted"
  | "unknown";

export type AceWeights = Record<AceCategory, number | null>;

export type CompetitiveScoreConfig = {
  cssWeights: CssWeights;
  audienceWeights: AudienceWeights;
  fastTennis: FastTennisAssumptions;
  defaultRadiusMiles: number;
  geodesicDecay: GeoDecayConfig;
  routingDecay: GeoDecayConfig;
  dcsThresholds: DcsThresholds;
  dcsBlockWeights: DcsBlockWeights;
  aceWeights: AceWeights;
  reviewVolumeReference: number;
};

export type NullableScore = number | null;

export type AudienceCoverage = {
  adults: boolean | null;
  youth: boolean | null;
  beginners: boolean | null;
  intermediate: boolean | null;
  advanced: boolean | null;
};

export type AccessConditions = {
  openToTargetAudience: boolean | null;
  noRequiredMembership: boolean | null;
  trialAvailable: boolean | null;
  hoursInTwoOrMoreBands: boolean | null;
  commitmentAtMostThreeMonths: boolean | null;
};

export type ReputationInputs = {
  rating: number | null;
  reviewCount: number | null;
  commercialChecklist: Array<boolean | null>;
};

export type PriceOfferInput = {
  id: string;
  regularPrice: number | null;
  lessonsPerPackage: number | null;
  durationMinutes: number | null;
  sessionsPerWeek: number | null;
  advertisedMonthlyPrice: number | null;
  groupSize: number | null;
  priceIsGroupTotal: boolean;
  lessonType: string | null;
  audience: string | null;
  memberRequired: boolean | null;
  evidenceStatus: EvidenceStatus;
  isPromo: boolean;
  validFrom: string | null;
  validTo: string | null;
  asOfDate: string | null;
  isComparableM1: boolean;
  isComparableM2: boolean;
  isFreeTrial: boolean;
};

export type NormalizedPrice = {
  offerId: string;
  comparable: boolean;
  reason: string | null;
  pricePerLesson: number | null;
  pricePerHour: number | null;
  monthlyEquivalent: number | null;
  advertisedMonthly: number | null;
};

export type CssInputs = {
  audience: AudienceCoverage;
  priceOffers: PriceOfferInput[];
  weeklyTeachingSlots: number | null;
  access: AccessConditions;
  reputation: ReputationInputs;
  asOfDate: string;
};

export type DimensionBreakdown = {
  key: "O" | "P" | "K" | "A" | "R";
  label: string;
  weight: number;
  score: NullableScore;
  min: number;
  max: number;
  explanation: string;
};

export type CssResult = {
  css: NullableScore;
  cssMin: number;
  cssMax: number;
  completenessPct: number;
  dimensions: DimensionBreakdown[];
  missingFields: string[];
  selectedM1OfferId: string | null;
  selectedM2OfferId: string | null;
  priceRatioM1: number | null;
  priceRatioM2: number | null;
};

export type GeoFactorResult = {
  factor: number | null;
  distanceMiles: number | null;
  driveTimeMinutes: number | null;
  distanceMode: DistanceMode;
  distanceLabel: string;
  driveTimeLabel: string;
  methodology: string;
};

export type CtsResult = {
  cts: NullableScore;
  ctsMin: number | null;
  ctsMax: number | null;
  bands: string[];
  geo: GeoFactorResult;
};

export type CapacityBlock = {
  id: string;
  facilityId: string;
  courtsUsed: number | null;
  seatsPerCourt: number | null;
  durationMinutes: number | null;
  weeklyOccurrences: number | null;
  dayOfWeek: number | null;
  startTime: string | null;
  endTime: string | null;
  segmentKey: string;
};

export type DcsField = {
  block: keyof DcsBlockWeights;
  status: EvidenceStatus;
  observedAt: string | null;
  expiresAt: string | null;
};

export type DcsResult = {
  dcs: number;
  provisional: boolean;
  reasons: string[];
  coveragePct: number | null;
};

export type BcsInputs = {
  audience: NullableScore;
  budget: NullableScore;
  time: NullableScore;
  comparableCost: NullableScore;
  reputation: NullableScore;
};
