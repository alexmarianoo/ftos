-- ============================================================================
-- 0003_competitive_intelligence_schema.sql
-- Fast Tennis OS — Competitive Intelligence Module (Additive, Non-Destructive)
--
-- Owner Decision (2026-12-25):
--   Market Score (cities / market_scores / score_settings / recalculate_market_scores)
--   is 100% DECOUPLED from Competitive Intelligence.
--   Zero alterations to existing tables, columns, functions, or RLS policies.
-- ============================================================================

-- Helper trigger function for updated_at (immutable search_path for security advisor)
CREATE OR REPLACE FUNCTION public.ci_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. ci_sources — Provenance & evidence sources
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  name text NOT NULL,
  source_type text NOT NULL DEFAULT 'web',
  url text,
  captured_date date,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. ci_competitors — Operating companies & commercial brands/programs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_competitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  name text NOT NULL,
  legal_name text,
  entity_kind text NOT NULL DEFAULT 'operator'
    CHECK (entity_kind IN ('operator', 'brand_program', 'hybrid')),
  parent_competitor_id uuid REFERENCES public.ci_competitors(id) ON DELETE SET NULL,
  category text,
  types text[] NOT NULL DEFAULT '{}'::text[],
  audience text[] NOT NULL DEFAULT '{}'::text[],
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive', 'candidate', 'archived')),
  website text,
  phone text,
  email text,
  member_required_for_lessons boolean,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ci_competitors_parent ON public.ci_competitors(parent_competitor_id);
CREATE INDEX IF NOT EXISTS idx_ci_competitors_status ON public.ci_competitors(status);

-- ----------------------------------------------------------------------------
-- 3. ci_competitor_aliases — Deduplication & commercial brand aliases
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_competitor_aliases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  competitor_id uuid NOT NULL REFERENCES public.ci_competitors(id) ON DELETE CASCADE,
  alias_name text NOT NULL,
  alias_kind text NOT NULL DEFAULT 'brand'
    CHECK (alias_kind IN ('brand', 'program_brand', 'dba', 'former_name', 'abbreviation')),
  status text NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('confirmed', 'candidate', 'rejected')),
  source_id uuid REFERENCES public.ci_sources(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (competitor_id, alias_name)
);

CREATE INDEX IF NOT EXISTS idx_ci_competitor_aliases_competitor ON public.ci_competitor_aliases(competitor_id);
CREATE INDEX IF NOT EXISTS idx_ci_competitor_aliases_source ON public.ci_competitor_aliases(source_id);

-- ----------------------------------------------------------------------------
-- 4. ci_facilities — Physical tennis venues (1:0..1 link to tennis_facilities)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_facilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  tennis_facility_id uuid UNIQUE REFERENCES public.tennis_facilities(id) ON DELETE SET NULL,
  city_id uuid REFERENCES public.cities(id) ON DELETE SET NULL,
  name text NOT NULL,
  address text,
  postal_city text,
  state text,
  zip_code text,
  latitude double precision,
  longitude double precision,
  geocode_status text NOT NULL DEFAULT 'pending'
    CHECK (geocode_status IN ('usta_linked', 'geocoded', 'manual', 'pending', 'failed')),
  access_type text,
  indoor_courts integer CHECK (indoor_courts IS NULL OR indoor_courts >= 0),
  outdoor_courts integer CHECK (outdoor_courts IS NULL OR outdoor_courts >= 0),
  total_courts integer CHECK (total_courts IS NULL OR total_courts >= 0),
  lighted_courts integer CHECK (lighted_courts IS NULL OR lighted_courts >= 0),
  court_surface text,
  is_school boolean,
  facility_category text,
  notes text,
  raw_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ci_facilities_city ON public.ci_facilities(city_id);
CREATE INDEX IF NOT EXISTS idx_ci_facilities_geocode_status ON public.ci_facilities(geocode_status);
CREATE INDEX IF NOT EXISTS idx_ci_facilities_state ON public.ci_facilities(state);

-- ----------------------------------------------------------------------------
-- 5. ci_operator_facilities — Many-to-many competitor <-> facility
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_operator_facilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  competitor_id uuid NOT NULL REFERENCES public.ci_competitors(id) ON DELETE CASCADE,
  facility_id uuid NOT NULL REFERENCES public.ci_facilities(id) ON DELETE CASCADE,
  relationship_status text NOT NULL DEFAULT 'confirmed'
    CHECK (relationship_status IN ('confirmed', 'candidate', 'historical', 'rejected')),
  role text NOT NULL DEFAULT 'operator',
  is_primary boolean NOT NULL DEFAULT false,
  evidence_status text NOT NULL DEFAULT 'reported'
    CHECK (evidence_status IN ('reported', 'historical', 'inferred', 'derived', 'conflicting')),
  source_id uuid REFERENCES public.ci_sources(id) ON DELETE SET NULL,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (competitor_id, facility_id)
);

CREATE INDEX IF NOT EXISTS idx_ci_operator_facilities_competitor ON public.ci_operator_facilities(competitor_id);
CREATE INDEX IF NOT EXISTS idx_ci_operator_facilities_facility ON public.ci_operator_facilities(facility_id);
CREATE INDEX IF NOT EXISTS idx_ci_operator_facilities_source ON public.ci_operator_facilities(source_id);
CREATE INDEX IF NOT EXISTS idx_ci_operator_facilities_status ON public.ci_operator_facilities(relationship_status);

-- ----------------------------------------------------------------------------
-- 6. ci_programs — Teaching programs (nullable booleans: NULL = unknown!)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  competitor_id uuid NOT NULL REFERENCES public.ci_competitors(id) ON DELETE CASCADE,
  facility_id uuid REFERENCES public.ci_facilities(id) ON DELETE SET NULL,
  name text NOT NULL,
  program_type text,
  serves_adults boolean,
  serves_youth boolean,
  serves_beginners boolean,
  serves_intermediate boolean,
  serves_advanced boolean,
  tags text[] NOT NULL DEFAULT '{}'::text[],
  evidence_status text NOT NULL DEFAULT 'reported'
    CHECK (evidence_status IN ('reported', 'historical', 'inferred', 'derived', 'conflicting')),
  source_id uuid REFERENCES public.ci_sources(id) ON DELETE SET NULL,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ci_programs_competitor ON public.ci_programs(competitor_id);
CREATE INDEX IF NOT EXISTS idx_ci_programs_facility ON public.ci_programs(facility_id);
CREATE INDEX IF NOT EXISTS idx_ci_programs_source ON public.ci_programs(source_id);

-- ----------------------------------------------------------------------------
-- 7. ci_program_schedules — Optional schedules & capacity slots
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_program_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.ci_programs(id) ON DELETE CASCADE,
  facility_id uuid REFERENCES public.ci_facilities(id) ON DELETE SET NULL,
  day_of_week smallint CHECK (day_of_week IS NULL OR day_of_week BETWEEN 0 AND 6),
  start_time time,
  end_time time,
  season text,
  max_students integer CHECK (max_students IS NULL OR max_students > 0),
  courts_allocated integer CHECK (courts_allocated IS NULL OR courts_allocated > 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ci_program_schedules_program ON public.ci_program_schedules(program_id);
CREATE INDEX IF NOT EXISTS idx_ci_program_schedules_facility ON public.ci_program_schedules(facility_id);

-- ----------------------------------------------------------------------------
-- 8. ci_pricing_offers — Structured competitive pricing & evidence status
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_pricing_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  competitor_id uuid NOT NULL REFERENCES public.ci_competitors(id) ON DELETE CASCADE,
  facility_id uuid REFERENCES public.ci_facilities(id) ON DELETE SET NULL,
  program_id uuid REFERENCES public.ci_programs(id) ON DELETE SET NULL,
  source_id uuid REFERENCES public.ci_sources(id) ON DELETE SET NULL,
  offer_name text NOT NULL,
  lesson_type text,
  billing_period text,
  price_unit text,
  regular_price numeric(10, 2),
  price_min numeric(10, 2),
  price_max numeric(10, 2),
  currency text NOT NULL DEFAULT 'USD',
  lessons_per_package integer CHECK (lessons_per_package IS NULL OR lessons_per_package > 0),
  duration_minutes integer CHECK (duration_minutes IS NULL OR duration_minutes > 0),
  sessions_per_week numeric(5, 2),
  effective_monthly_price numeric(10, 2),
  audience text,
  member_required boolean,
  season text,
  evidence_status text NOT NULL DEFAULT 'reported'
    CHECK (evidence_status IN ('reported', 'historical', 'inferred', 'derived', 'conflicting')),
  valid_from date,
  valid_to date,
  as_of_date date,
  is_comparable_m1 boolean NOT NULL DEFAULT false,
  is_comparable_m2 boolean NOT NULL DEFAULT false,
  notes text,
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ci_pricing_offers_competitor ON public.ci_pricing_offers(competitor_id);
CREATE INDEX IF NOT EXISTS idx_ci_pricing_offers_facility ON public.ci_pricing_offers(facility_id);
CREATE INDEX IF NOT EXISTS idx_ci_pricing_offers_program ON public.ci_pricing_offers(program_id);
CREATE INDEX IF NOT EXISTS idx_ci_pricing_offers_source ON public.ci_pricing_offers(source_id);
CREATE INDEX IF NOT EXISTS idx_ci_pricing_offers_evidence ON public.ci_pricing_offers(evidence_status);
CREATE INDEX IF NOT EXISTS idx_ci_pricing_offers_lesson_type ON public.ci_pricing_offers(lesson_type);

-- ----------------------------------------------------------------------------
-- 9. ci_memberships — Club & academy membership fee structures
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  competitor_id uuid NOT NULL REFERENCES public.ci_competitors(id) ON DELETE CASCADE,
  facility_id uuid REFERENCES public.ci_facilities(id) ON DELETE SET NULL,
  source_id uuid REFERENCES public.ci_sources(id) ON DELETE SET NULL,
  plan_name text NOT NULL,
  initiation_fee numeric(10, 2),
  monthly_fee numeric(10, 2),
  annual_fee numeric(10, 2),
  seasonal_fee numeric(10, 2),
  billing_period text,
  commitment_months integer CHECK (commitment_months IS NULL OR commitment_months >= 0),
  early_cancellation_fee numeric(10, 2),
  tax_included boolean,
  required_for_lessons boolean,
  evidence_status text NOT NULL DEFAULT 'reported'
    CHECK (evidence_status IN ('reported', 'historical', 'inferred', 'derived', 'conflicting')),
  as_of_date date,
  notes text,
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ci_memberships_competitor ON public.ci_memberships(competitor_id);
CREATE INDEX IF NOT EXISTS idx_ci_memberships_facility ON public.ci_memberships(facility_id);
CREATE INDEX IF NOT EXISTS idx_ci_memberships_source ON public.ci_memberships(source_id);
CREATE INDEX IF NOT EXISTS idx_ci_memberships_evidence ON public.ci_memberships(evidence_status);

-- ----------------------------------------------------------------------------
-- 10. ci_claims_evidence — Provenance links between entities & sources
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_claims_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dedup_key text UNIQUE NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  source_id uuid REFERENCES public.ci_sources(id) ON DELETE SET NULL,
  claim_field text,
  claim_value text,
  evidence_status text NOT NULL DEFAULT 'reported'
    CHECK (evidence_status IN ('reported', 'historical', 'inferred', 'derived', 'conflicting')),
  captured_at timestamptz,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ci_claims_evidence_entity ON public.ci_claims_evidence(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_ci_claims_evidence_source ON public.ci_claims_evidence(source_id);

-- ----------------------------------------------------------------------------
-- 11. ci_score_models — Versioned Competitive Scoring configurations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_score_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version integer NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  config jsonb NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ci_score_models_single_active
  ON public.ci_score_models (is_active)
  WHERE is_active = true;

-- ----------------------------------------------------------------------------
-- 12. ci_score_runs — Audit log of deterministic scoring & simulation runs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_score_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id uuid NOT NULL REFERENCES public.ci_score_models(id) ON DELETE RESTRICT,
  run_kind text NOT NULL DEFAULT 'production'
    CHECK (run_kind IN ('production', 'simulation', 'land_analysis')),
  scope_type text NOT NULL DEFAULT 'all'
    CHECK (scope_type IN ('all', 'competitor', 'facility', 'land_listing', 'city')),
  scope_id uuid,
  status text NOT NULL DEFAULT 'completed'
    CHECK (status IN ('running', 'completed', 'failed')),
  parameters jsonb NOT NULL DEFAULT '{}'::jsonb,
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  triggered_by uuid,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ci_score_runs_model ON public.ci_score_runs(model_id);
CREATE INDEX IF NOT EXISTS idx_ci_score_runs_scope ON public.ci_score_runs(scope_type, scope_id);
CREATE INDEX IF NOT EXISTS idx_ci_score_runs_status ON public.ci_score_runs(status);

-- ----------------------------------------------------------------------------
-- 13. ci_score_results — Stored deterministic CSS / CTS / BCS / DCS results
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_score_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES public.ci_score_runs(id) ON DELETE CASCADE,
  model_id uuid NOT NULL REFERENCES public.ci_score_models(id) ON DELETE RESTRICT,
  competitor_id uuid REFERENCES public.ci_competitors(id) ON DELETE CASCADE,
  facility_id uuid REFERENCES public.ci_facilities(id) ON DELETE CASCADE,
  land_listing_id uuid REFERENCES public.land_listings(id) ON DELETE CASCADE,
  css_score numeric(6, 2),
  css_min numeric(6, 2),
  css_max numeric(6, 2),
  cts_score numeric(6, 2),
  cts_min numeric(6, 2),
  cts_max numeric(6, 2),
  bcs_score numeric(6, 2),
  dcs_score numeric(6, 2),
  distance_miles numeric(8, 3),
  distance_metric text DEFAULT 'geodesic_miles'
    CHECK (distance_metric IN ('geodesic_miles', 'drive_time_minutes')),
  breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ci_score_results_run ON public.ci_score_results(run_id);
CREATE INDEX IF NOT EXISTS idx_ci_score_results_model ON public.ci_score_results(model_id);
CREATE INDEX IF NOT EXISTS idx_ci_score_results_competitor ON public.ci_score_results(competitor_id);
CREATE INDEX IF NOT EXISTS idx_ci_score_results_facility ON public.ci_score_results(facility_id);
CREATE INDEX IF NOT EXISTS idx_ci_score_results_land_listing ON public.ci_score_results(land_listing_id);

-- ----------------------------------------------------------------------------
-- 14. ci_review_tasks — Data Review & deduplication queue
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ci_review_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dedup_key text UNIQUE NOT NULL,
  task_type text NOT NULL,
  severity text NOT NULL DEFAULT 'medium'
    CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'approved', 'rejected', 'resolved')),
  entity_type text NOT NULL,
  entity_id uuid,
  title text NOT NULL,
  description text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  resolution_notes text,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ci_review_tasks_status ON public.ci_review_tasks(status);
CREATE INDEX IF NOT EXISTS idx_ci_review_tasks_severity ON public.ci_review_tasks(severity);
CREATE INDEX IF NOT EXISTS idx_ci_review_tasks_entity ON public.ci_review_tasks(entity_type, entity_id);

-- ----------------------------------------------------------------------------
-- Triggers for updated_at on mutable ci_* tables
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'ci_sources',
    'ci_competitors',
    'ci_competitor_aliases',
    'ci_facilities',
    'ci_operator_facilities',
    'ci_programs',
    'ci_program_schedules',
    'ci_pricing_offers',
    'ci_memberships',
    'ci_claims_evidence',
    'ci_score_models',
    'ci_review_tasks'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.ci_set_updated_at();',
      t, t
    );
  END LOOP;
END;
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security — Match Fast Tennis OS security model:
--   Authenticated approved users ONLY via (SELECT public.is_approved_user())
--   NO anon access.
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'ci_sources',
    'ci_competitors',
    'ci_competitor_aliases',
    'ci_facilities',
    'ci_operator_facilities',
    'ci_programs',
    'ci_program_schedules',
    'ci_pricing_offers',
    'ci_memberships',
    'ci_claims_evidence',
    'ci_score_models',
    'ci_score_runs',
    'ci_score_results',
    'ci_review_tasks'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);

    EXECUTE format('DROP POLICY IF EXISTS "Approved users can select %s" ON public.%I;', t, t);
    EXECUTE format(
      'CREATE POLICY "Approved users can select %s" ON public.%I FOR SELECT TO authenticated USING ((SELECT public.is_approved_user()));',
      t, t
    );

    EXECUTE format('DROP POLICY IF EXISTS "Approved users can insert %s" ON public.%I;', t, t);
    EXECUTE format(
      'CREATE POLICY "Approved users can insert %s" ON public.%I FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_approved_user()));',
      t, t
    );

    EXECUTE format('DROP POLICY IF EXISTS "Approved users can update %s" ON public.%I;', t, t);
    EXECUTE format(
      'CREATE POLICY "Approved users can update %s" ON public.%I FOR UPDATE TO authenticated USING ((SELECT public.is_approved_user())) WITH CHECK ((SELECT public.is_approved_user()));',
      t, t
    );

    EXECUTE format('DROP POLICY IF EXISTS "Approved users can delete %s" ON public.%I;', t, t);
    EXECUTE format(
      'CREATE POLICY "Approved users can delete %s" ON public.%I FOR DELETE TO authenticated USING ((SELECT public.is_approved_user()));',
      t, t
    );
  END LOOP;
END;
$$;

-- ----------------------------------------------------------------------------
-- Seed Default Active Competitive Score Model v1 (idempotent)
-- ----------------------------------------------------------------------------
INSERT INTO public.ci_score_models (version, name, description, is_active, is_published, config)
VALUES (
  1,
  'Default Competitive Model v1',
  'Baseline decoupled Competitive Intelligence scoring model (CSS 30/20/20/15/15, 3-mile default radius, Fast Tennis M1 $129 / M2 $219).',
  true,
  true,
  '{
    "css_weights": {
      "O": 30,
      "P": 20,
      "K": 20,
      "A": 15,
      "R": 15
    },
    "fast_tennis": {
      "m1_monthly_usd": 129,
      "m2_monthly_usd": 219,
      "mix_m1": 0.75,
      "mix_m2": 0.25,
      "target_occupancy_hypothesis": 0.80
    },
    "default_radius_miles": 3,
    "geo_decay": {
      "mode": "geodesic_miles",
      "bands": [
        { "max_miles": 1.0, "factor": 1.0 },
        { "max_miles": 2.0, "factor": 0.85 },
        { "max_miles": 3.0, "factor": 0.65 },
        { "max_miles": 5.0, "factor": 0.40 },
        { "max_miles": 10.0, "factor": 0.15 }
      ],
      "beyond_max_factor": 0.0
    },
    "capacity_rules": {
      "indoor_court_multiplier": 1.25,
      "lighted_court_bonus": 0.15,
      "dedup_shared_facility_courts": true
    },
    "accessibility_rules": {
      "public": 1.0,
      "community_reservation": 0.85,
      "program_access": 0.85,
      "members_and_pay_to_play": 0.80,
      "members_and_nonmembers": 0.80,
      "hoa_eligibility_unknown": 0.50,
      "residents_only": 0.25,
      "members_only": 0.35
    },
    "dcs_thresholds": {
      "min_dcs_score": 70,
      "min_verified_coverage_pct": 80
    }
  }'::jsonb
)
ON CONFLICT (version) DO NOTHING;
