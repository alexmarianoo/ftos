-- ============================================================================
-- 0003_competitive_intelligence_rollback.sql
-- Clean, non-destructive rollback for Competitive Intelligence module.
-- Drops ONLY ci_* tables and ci_set_updated_at(); touches zero existing tables.
-- ============================================================================

DROP TABLE IF EXISTS public.ci_review_tasks CASCADE;
DROP TABLE IF EXISTS public.ci_score_results CASCADE;
DROP TABLE IF EXISTS public.ci_score_runs CASCADE;
DROP TABLE IF EXISTS public.ci_score_models CASCADE;
DROP TABLE IF EXISTS public.ci_claims_evidence CASCADE;
DROP TABLE IF EXISTS public.ci_memberships CASCADE;
DROP TABLE IF EXISTS public.ci_pricing_offers CASCADE;
DROP TABLE IF EXISTS public.ci_program_schedules CASCADE;
DROP TABLE IF EXISTS public.ci_programs CASCADE;
DROP TABLE IF EXISTS public.ci_operator_facilities CASCADE;
DROP TABLE IF EXISTS public.ci_facilities CASCADE;
DROP TABLE IF EXISTS public.ci_competitor_aliases CASCADE;
DROP TABLE IF EXISTS public.ci_competitors CASCADE;
DROP TABLE IF EXISTS public.ci_sources CASCADE;

DROP FUNCTION IF EXISTS public.ci_set_updated_at();
