# CreatorOS AI — Supabase Setup Guide

Follow these steps to connect CreatorOS AI to your Supabase project.

## 1. Create a Supabase Project
1. Sign in at https://supabase.com/dashboard and create a new project (choose **Mumbai `ap-south-1`** for lowest latency in India).
2. Wait for the database to finish provisioning.

## 2. Run the Database Migrations
1. Open **SQL Editor** in your Supabase Dashboard.
2. Run in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_idea_generator_fields.sql`
   - `supabase/migrations/003_script_generator_sections.sql`
   - `supabase/migrations/004_caption_generator_fields.sql`
   - `supabase/migrations/005_content_calendar_planning.sql`
   - `supabase/migrations/006_beta_launch_plans_billing_feedback.sql`
3. Verify under **Table Editor** & **Authentication → Policies** that all tables exist and have **RLS enabled**:
   - `profiles`
   - `creator_preferences`
   - `content_ideas`
   - `scripts`
   - `captions`
   - `content_calendar`
   - `subscriptions`
   - `usage_logs`
   - `payment_intents`
   - `webhook_events`
   - `user_feedback`
   - `error_logs`

## 3. Configure Environment Variables
1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. In your Supabase Dashboard, go to **Project Settings → API** and paste:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `anon` `public` key
   - `NEXT_PUBLIC_SITE_URL` = `http://localhost:3000` (or your production domain)
3. Add your server-only Gemini API key from Google AI Studio:
   - `GEMINI_API_KEY` = your Gemini API key
   - `GEMINI_MODEL` = `gemini-3.8-flash` (optional override)
4. **Never** put `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY` in any `NEXT_PUBLIC_` variable.

## 4. Configure Auth Redirect URLs in Supabase
In **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:3000`
- **Redirect URLs:** add:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/reset-password`

*(Optional for quick local testing)*: Under **Authentication → Providers → Email**, you can disable **Confirm email** if you want users to be signed in immediately after signup without clicking an email link. When enabled, `/auth/callback` handles email confirmation and redirects to `/onboarding`.

## 5. Run & Verify
```bash
npm run dev
```
Then run the verification script against your configured `.env.local`:
```bash
node scripts/verify-supabase.mjs
```
