import type { DealType, FacilitySource, ListingStatus } from "@/lib/types";

export const US_CENTER: [number, number] = [39.8283, -98.5795];
export const US_ZOOM = 4;
export const DFW_CENTER: [number, number] = [32.7767, -96.797];
export const DFW_ZOOM = 9;
export const TEXAS_CENTER: [number, number] = [31.0, -99.0];
export const TEXAS_ZOOM = 6;

export const LISTING_STATUSES: ListingStatus[] = [
  "active",
  "under_review",
  "shortlisted",
  "rejected",
  "archived",
];

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  active: "Active",
  under_review: "Under review",
  shortlisted: "Shortlisted",
  rejected: "Rejected",
  archived: "Archived",
};

export const LISTING_STATUS_COLORS: Record<ListingStatus, string> = {
  active: "#1f8a4c",
  under_review: "#c9842a",
  shortlisted: "#1d6fb8",
  rejected: "#b42318",
  archived: "#6b7280",
};

export const DEAL_TYPES: DealType[] = [
  "ground_lease",
  "lease",
  "sale",
  "sale_or_lease",
];

export const DEAL_TYPE_LABELS: Record<DealType, string> = {
  ground_lease: "Ground lease",
  lease: "Lease",
  sale: "Sale",
  sale_or_lease: "Sale or lease",
};

export const FACILITY_SOURCES: FacilitySource[] = [
  "usta",
  "osm",
  "google_places",
  "manual",
];

export const FACILITY_SOURCE_LABELS: Record<FacilitySource, string> = {
  usta: "USTA",
  osm: "OSM",
  google_places: "Google Places",
  manual: "Manual",
};

export const US_STATES: { code: string; name: string }[] = [
  { code: "AL", name: "Alabama" },
  { code: "AK", name: "Alaska" },
  { code: "AZ", name: "Arizona" },
  { code: "AR", name: "Arkansas" },
  { code: "CA", name: "California" },
  { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" },
  { code: "DE", name: "Delaware" },
  { code: "DC", name: "District of Columbia" },
  { code: "FL", name: "Florida" },
  { code: "GA", name: "Georgia" },
  { code: "HI", name: "Hawaii" },
  { code: "ID", name: "Idaho" },
  { code: "IL", name: "Illinois" },
  { code: "IN", name: "Indiana" },
  { code: "IA", name: "Iowa" },
  { code: "KS", name: "Kansas" },
  { code: "KY", name: "Kentucky" },
  { code: "LA", name: "Louisiana" },
  { code: "ME", name: "Maine" },
  { code: "MD", name: "Maryland" },
  { code: "MA", name: "Massachusetts" },
  { code: "MI", name: "Michigan" },
  { code: "MN", name: "Minnesota" },
  { code: "MS", name: "Mississippi" },
  { code: "MO", name: "Missouri" },
  { code: "MT", name: "Montana" },
  { code: "NE", name: "Nebraska" },
  { code: "NV", name: "Nevada" },
  { code: "NH", name: "New Hampshire" },
  { code: "NJ", name: "New Jersey" },
  { code: "NM", name: "New Mexico" },
  { code: "NY", name: "New York" },
  { code: "NC", name: "North Carolina" },
  { code: "ND", name: "North Dakota" },
  { code: "OH", name: "Ohio" },
  { code: "OK", name: "Oklahoma" },
  { code: "OR", name: "Oregon" },
  { code: "PA", name: "Pennsylvania" },
  { code: "RI", name: "Rhode Island" },
  { code: "SC", name: "South Carolina" },
  { code: "SD", name: "South Dakota" },
  { code: "TN", name: "Tennessee" },
  { code: "TX", name: "Texas" },
  { code: "UT", name: "Utah" },
  { code: "VT", name: "Vermont" },
  { code: "VA", name: "Virginia" },
  { code: "WA", name: "Washington" },
  { code: "WV", name: "West Virginia" },
  { code: "WI", name: "Wisconsin" },
  { code: "WY", name: "Wyoming" },
];

export const USTA_MARKER_FILL = "#1e3a8a";
export const USTA_MARKER_STROKE = "#172554";
export const OSM_MARKER_FILL = "#3b82f6";
export const OSM_MARKER_STROKE = "#2563eb";
export const LISTING_MARKER_FILL = "#16a34a";
export const LISTING_MARKER_STROKE = "#15803d";
export const CITY_MARKER_STROKE = "#ffffff";

export function facilityColor(source: string): string {
  return source === "usta" ? USTA_MARKER_FILL : OSM_MARKER_FILL;
}

export function facilityStroke(source: string): string {
  return source === "usta" ? USTA_MARKER_STROKE : OSM_MARKER_STROKE;
}

export const FACILITY_COURT_TIERS = [
  { id: "1-3", label: "1–3 courts", max: 3, radius: 5 },
  { id: "4-7", label: "4–7 courts", max: 7, radius: 7 },
  { id: "8-15", label: "8–15 courts", max: 15, radius: 9 },
  { id: "16+", label: "16+ courts", max: Number.POSITIVE_INFINITY, radius: 12 },
] as const;

export function facilityMarkerRadius(
  courtCount: number | null | undefined,
): number {
  if (courtCount == null || !Number.isFinite(courtCount) || courtCount <= 0) {
    return FACILITY_COURT_TIERS[0].radius;
  }
  const tier = FACILITY_COURT_TIERS.find((item) => courtCount <= item.max);
  return tier?.radius ?? FACILITY_COURT_TIERS[0].radius;
}

export function incomeColor(income: number | null): string {
  if (income == null) return "#94a3b8";
  if (income >= 60000) return "#14532d";
  if (income >= 45000) return "#15803d";
  if (income >= 35000) return "#65a30d";
  if (income >= 25000) return "#ca8a04";
  return "#b45309";
}
