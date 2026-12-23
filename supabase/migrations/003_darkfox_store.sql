-- =============================================================================
-- DARKFOX.IN - Migration 003: Shared Multi-Tenant Store State Table
-- Ensures seamless cross-lambda persistence on Vercel for all 19 entities.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.darkfox_store (
  id TEXT PRIMARY KEY,
  state JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.darkfox_store ENABLE ROW LEVEL SECURITY;

-- Only service_role (server-side) can read/write darkfox_store; no anon/public access
CREATE POLICY "Service role only darkfox_store"
  ON public.darkfox_store FOR ALL
  USING (FALSE);
