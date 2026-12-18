-- CreatorOS AI — Migration 006: Beta Launch Plans (Free, Creator, Pro),
-- AI Credits, Payment Preparation (Idempotency), User Feedback, Error Logs & Admin Access
-- Run after 005_content_calendar_planning.sql in Supabase SQL Editor.

-- ============================================================================
-- 1. Admin flag on profiles
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE;

-- ============================================================================
-- 2. Normalize subscription plan_tier to Free, Creator, Pro
-- ============================================================================
UPDATE public.subscriptions
SET plan_tier = CASE
  WHEN plan_tier = 'starter' THEN 'free'
  WHEN plan_tier = 'creator_pro' THEN 'creator'
  WHEN plan_tier = 'studio' THEN 'pro'
  ELSE plan_tier
END;

ALTER TABLE public.subscriptions
  DROP CONSTRAINT IF EXISTS subscriptions_plan_tier_check;

ALTER TABLE public.subscriptions
  ALTER COLUMN plan_tier SET DEFAULT 'free',
  ADD CONSTRAINT subscriptions_plan_tier_check
    CHECK (plan_tier IN ('free', 'creator', 'pro'));

-- Update signup trigger so new users receive the 'free' tier
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  derived_name TEXT;
  derived_handle TEXT;
BEGIN
  derived_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
    SPLIT_PART(COALESCE(NEW.email, 'creator'), '@', 1)
  );
  derived_handle := '@' || LOWER(REGEXP_REPLACE(derived_name, '[^a-zA-Z0-9]+', '', 'g'));

  INSERT INTO public.profiles (id, email, full_name, handle, onboarding_completed)
  VALUES (NEW.id, NEW.email, derived_name, derived_handle, FALSE)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.subscriptions (user_id, plan_tier, status, billing_cycle, currency)
  VALUES (NEW.id, 'free', 'active', 'monthly', 'INR')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- ============================================================================
-- 3. Track credit_cost on usage_logs for unified AI credit limits & usage history
-- ============================================================================
ALTER TABLE public.usage_logs
  ADD COLUMN IF NOT EXISTS credits_used INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_usage_logs_user_credits
  ON public.usage_logs (user_id, created_at DESC)
  WHERE credits_used > 0;

-- ============================================================================
-- 4. Payment Intents (Secure Payment Integration Preparation with Idempotency)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.payment_intents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_plan TEXT NOT NULL CHECK (target_plan IN ('creator', 'pro')),
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
  amount_inr INTEGER NOT NULL CHECK (amount_inr > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  provider TEXT NOT NULL DEFAULT 'razorpay_pending',
  idempotency_key TEXT NOT NULL UNIQUE,
  provider_order_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'prepared'
    CHECK (status IN ('prepared', 'pending_gateway', 'paid', 'failed', 'canceled')),
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_intents_user_created
  ON public.payment_intents (user_id, created_at DESC);

CREATE TRIGGER set_payment_intents_updated_at
  BEFORE UPDATE ON public.payment_intents
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payment_intents_select_own"
  ON public.payment_intents FOR SELECT
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "payment_intents_insert_own"
  ON public.payment_intents FOR INSERT
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Prevent client updates from marking a payment_intent as 'paid';
-- only verified server webhook / service-role handles status transitions to 'paid'.

-- ============================================================================
-- 5. Processed Webhook Events (Duplicate Payment / Replay Prevention)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  provider_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::JSONB,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
-- No public client policies on webhook_events (server/service-role only).

-- ============================================================================
-- 6. User Feedback Table (Beta Launch Feedback)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL
    CHECK (category IN ('Bug', 'Feature Request', 'AI Quality', 'UX', 'Pricing', 'Other')),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  page_context TEXT NOT NULL DEFAULT '/dashboard',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'reviewed', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_feedback_user_created
  ON public.user_feedback (user_id, created_at DESC);

ALTER TABLE public.user_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_feedback_select_own"
  ON public.user_feedback FOR SELECT
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "user_feedback_insert_own"
  ON public.user_feedback FOR INSERT
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- ============================================================================
-- 7. Server Error Logs Table
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.error_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  route TEXT NOT NULL,
  error_code TEXT NOT NULL DEFAULT 'INTERNAL_ERROR',
  message TEXT NOT NULL,
  context JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_error_logs_created
  ON public.error_logs (created_at DESC);

ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;

-- Users can log errors originating from their authenticated requests, but only admins can read error_logs.
CREATE POLICY "error_logs_insert_authenticated"
  ON public.error_logs FOR INSERT
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL AND (user_id IS NULL OR user_id = (SELECT auth.uid())));

CREATE POLICY "error_logs_select_admin"
  ON public.error_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid()) AND p.is_admin = TRUE
    )
  );
