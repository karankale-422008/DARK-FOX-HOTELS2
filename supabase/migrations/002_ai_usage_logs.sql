-- =============================================================================
-- DARKFOX.IN - Migration 002: AI Usage Logs for Super Admin Monitoring
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  restaurant_name TEXT NOT NULL,
  restaurant_slug TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  feature TEXT NOT NULL CHECK (feature IN ('ai_menu_design', 'ai_menu_ocr')),
  provider TEXT NOT NULL DEFAULT 'demo' CHECK (provider IN ('openai', 'gemini', 'demo')),
  prompt_or_input TEXT NOT NULL,
  output_summary TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'failed')),
  units INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_created ON public.ai_usage_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_restaurant ON public.ai_usage_logs(restaurant_id, created_at DESC);

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform admin only ai_usage_logs"
  ON public.ai_usage_logs FOR ALL
  USING (public.is_platform_admin());
