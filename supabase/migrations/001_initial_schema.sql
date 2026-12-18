-- CreatorOS AI — Initial Supabase Schema & Row Level Security Migration
-- Run this migration in your Supabase SQL Editor or via `supabase db push`.

-- Enable pgcrypto for gen_random_uuid() if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. Helper trigger for updated_at timestamps
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. Profiles (1-to-1 with auth.users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT NOT NULL DEFAULT '',
  handle TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  city TEXT NOT NULL DEFAULT 'India',
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. Creator Preferences (all 7 creator preference fields)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.creator_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  creator_name TEXT NOT NULL,
  niche TEXT NOT NULL,
  platforms TEXT[] NOT NULL DEFAULT ARRAY['Instagram']::TEXT[],
  preferred_language TEXT NOT NULL DEFAULT 'Hinglish',
  target_audience TEXT NOT NULL DEFAULT '',
  content_style TEXT NOT NULL DEFAULT 'Educational & Relatable',
  posting_frequency TEXT NOT NULL DEFAULT '5 posts / week',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT platforms_not_empty CHECK (cardinality(platforms) >= 1)
);

CREATE TRIGGER set_creator_preferences_updated_at
  BEFORE UPDATE ON public.creator_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. Content Ideas
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.content_ideas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  hook TEXT NOT NULL,
  platform TEXT NOT NULL,
  format TEXT NOT NULL,
  niche TEXT NOT NULL,
  language TEXT NOT NULL,
  angle TEXT NOT NULL DEFAULT '',
  is_saved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_ideas_user_created
  ON public.content_ideas (user_id, created_at DESC);

-- ============================================================================
-- 5. Scripts
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.scripts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  idea_id UUID REFERENCES public.content_ideas(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  platform TEXT NOT NULL,
  format TEXT NOT NULL,
  tone TEXT NOT NULL,
  language TEXT NOT NULL,
  hook TEXT NOT NULL,
  body JSONB NOT NULL DEFAULT '[]'::JSONB,
  cta TEXT NOT NULL,
  estimated_duration TEXT NOT NULL DEFAULT '45 seconds',
  status TEXT NOT NULL DEFAULT 'Draft'
    CHECK (status IN ('Draft', 'Ready', 'Scheduled', 'Published')),
  is_saved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scripts_user_created
  ON public.scripts (user_id, created_at DESC);

CREATE TRIGGER set_scripts_updated_at
  BEFORE UPDATE ON public.scripts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. Captions
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.captions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  platform TEXT NOT NULL,
  tone TEXT NOT NULL,
  language TEXT NOT NULL,
  caption_text TEXT NOT NULL,
  hashtags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  is_saved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_captions_user_created
  ON public.captions (user_id, created_at DESC);

-- ============================================================================
-- 7. Content Calendar
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.content_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  platform TEXT NOT NULL,
  scheduled_date DATE NOT NULL,
  time_slot TEXT NOT NULL DEFAULT '07:30 PM IST',
  content_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Scheduled'
    CHECK (status IN ('Draft', 'Ready', 'Scheduled', 'Published')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_calendar_user_date
  ON public.content_calendar (user_id, scheduled_date ASC);

CREATE TRIGGER set_content_calendar_updated_at
  BEFORE UPDATE ON public.content_calendar
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. Subscriptions
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_tier TEXT NOT NULL DEFAULT 'starter'
    CHECK (plan_tier IN ('starter', 'creator_pro', 'studio')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'trialing', 'past_due', 'canceled')),
  billing_cycle TEXT NOT NULL DEFAULT 'monthly'
    CHECK (billing_cycle IN ('monthly', 'yearly')),
  currency TEXT NOT NULL DEFAULT 'INR',
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 9. Usage Logs
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  platform TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usage_logs_user_created
  ON public.usage_logs (user_id, created_at DESC);

-- ============================================================================
-- 10. Auto-create Profile & Starter Subscription on User Signup
-- ============================================================================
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
  VALUES (NEW.id, 'starter', 'active', 'monthly', 'INR')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 11. Row Level Security (RLS) — Users can access ONLY their own records
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.captions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING ((SELECT auth.uid()) = id);

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK ((SELECT auth.uid()) = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- Creator preferences policies
CREATE POLICY "creator_preferences_select_own"
  ON public.creator_preferences FOR SELECT
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "creator_preferences_insert_own"
  ON public.creator_preferences FOR INSERT
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "creator_preferences_update_own"
  ON public.creator_preferences FOR UPDATE
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "creator_preferences_delete_own"
  ON public.creator_preferences FOR DELETE
  USING ((SELECT auth.uid()) = user_id);

-- Content ideas policies
CREATE POLICY "content_ideas_select_own"
  ON public.content_ideas FOR SELECT
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "content_ideas_insert_own"
  ON public.content_ideas FOR INSERT
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "content_ideas_update_own"
  ON public.content_ideas FOR UPDATE
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "content_ideas_delete_own"
  ON public.content_ideas FOR DELETE
  USING ((SELECT auth.uid()) = user_id);

-- Scripts policies
CREATE POLICY "scripts_select_own"
  ON public.scripts FOR SELECT
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "scripts_insert_own"
  ON public.scripts FOR INSERT
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "scripts_update_own"
  ON public.scripts FOR UPDATE
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "scripts_delete_own"
  ON public.scripts FOR DELETE
  USING ((SELECT auth.uid()) = user_id);

-- Captions policies
CREATE POLICY "captions_select_own"
  ON public.captions FOR SELECT
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "captions_insert_own"
  ON public.captions FOR INSERT
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "captions_update_own"
  ON public.captions FOR UPDATE
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "captions_delete_own"
  ON public.captions FOR DELETE
  USING ((SELECT auth.uid()) = user_id);

-- Content calendar policies
CREATE POLICY "content_calendar_select_own"
  ON public.content_calendar FOR SELECT
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "content_calendar_insert_own"
  ON public.content_calendar FOR INSERT
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "content_calendar_update_own"
  ON public.content_calendar FOR UPDATE
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "content_calendar_delete_own"
  ON public.content_calendar FOR DELETE
  USING ((SELECT auth.uid()) = user_id);

-- Subscriptions policies (users can read their own subscription; plan upgrades are handled server/webhook side)
CREATE POLICY "subscriptions_select_own"
  ON public.subscriptions FOR SELECT
  USING ((SELECT auth.uid()) = user_id);

-- Usage logs policies (users can insert and read their own usage logs)
CREATE POLICY "usage_logs_select_own"
  ON public.usage_logs FOR SELECT
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "usage_logs_insert_own"
  ON public.usage_logs FOR INSERT
  WITH CHECK ((SELECT auth.uid()) = user_id);
