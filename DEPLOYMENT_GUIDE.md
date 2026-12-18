# CreatorOS AI — Controlled Beta Deployment Guide

This guide covers everything needed to deploy **CreatorOS AI** safely for a controlled beta launch.

---

## 1. Pre-Deployment Checklist

- [ ] **Supabase Project Created** (Recommended region: Mumbai `ap-south-1` for Indian creators)
- [ ] **SQL Migrations Applied in Order:**
  1. `supabase/migrations/001_initial_schema.sql`
  2. `supabase/migrations/002_idea_generator_fields.sql`
  3. `supabase/migrations/003_script_generator_sections.sql`
  4. `supabase/migrations/004_caption_generator_fields.sql`
  5. `supabase/migrations/005_content_calendar_planning.sql`
  6. `supabase/migrations/006_beta_launch_plans_billing_feedback.sql`
- [ ] **Row Level Security (RLS) Verified:** Confirm every table in `public` has RLS enabled under **Supabase → Authentication → Policies**.
- [ ] **Auth Redirect URLs Configured** in Supabase (**Authentication → URL Configuration**):
  - Site URL: `https://your-beta-domain.com`
  - Redirect URLs:
    - `https://your-beta-domain.com/auth/callback`
    - `https://your-beta-domain.com/reset-password`
- [ ] **Gemini API Key Created** in Google AI Studio (kept server-side only).
- [ ] **Admin Allowlist Configured** via `ADMIN_EMAILS` or `UPDATE public.profiles SET is_admin = true WHERE email = '...';`.

---

## 2. Environment Variables (Production / Vercel)

Set these in your hosting provider (never commit `.env.local`):

### Required
| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anonymous key (safe for browser with RLS) |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical HTTPS app URL for email callbacks |
| `GEMINI_API_KEY` | **Server-Only** | Google Gemini API key (never prefix `NEXT_PUBLIC_`) |
| `GEMINI_MODEL` | **Server-Only** | Optional model ID (default: `gemini-3.8-flash`) |
| `ADMIN_EMAILS` | **Server-Only** | Comma-separated emails allowed on `/admin` |

### Optional (Only when enabling Global Admin Totals or Live Razorpay Billing)
| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Enables global `/admin` telemetry & webhook fulfillment |
| `RAZORPAY_KEY_ID` | **Server-Only** | Razorpay Key ID (leave unset during beta prep mode) |
| `RAZORPAY_KEY_SECRET` | **Server-Only** | Razorpay Secret (leave unset during beta prep mode) |
| `RAZORPAY_WEBHOOK_SECRET` | **Server-Only** | Verifies `x-razorpay-signature` on `/api/billing/webhook` |

> **Important:**
> - **Payment Processing:** Until Razorpay keys and webhook secret are configured and tested in Razorpay Test Mode, `/upgrade` prepares idempotent intents in Supabase (`status = 'prepared'`) and **does not** charge users or auto-upgrade plans.
> - **Publishing:** The Content Calendar (`/calendar`) is strictly a **content planning workspace** and does not auto-publish posts to Instagram, YouTube, or Facebook.

---

## 3. Deploying to Vercel

1. Push the repository to GitHub/GitLab.
2. Import the project in Vercel.
3. Add the environment variables from Section 2.
4. Deploy with default Next.js build settings (`npm run build`).
5. After deployment, verify:
   - Public routes (`/`, `/login`, `/signup`, `/pricing`, `/reset-password`) return `200`.
   - Private routes (`/dashboard`, `/ideas`, `/scripts`, `/captions`, `/calendar`, `/saved`, `/usage`, `/upgrade`, `/feedback`, `/settings`, `/admin`) redirect to `/login` when unauthenticated.
   - Protected APIs (`/api/workspace`, `/api/ideas`, `/api/scripts`, `/api/captions`, `/api/calendar`, `/api/usage`, `/api/feedback`, `/api/billing/checkout-intent`, `/api/admin/overview`) return `401` when unauthenticated.
   - `/api/admin/overview` returns `403` for non-admin signed-in users.

---

## 4. Verification Scripts

Run locally before every beta release:

```bash
npm run lint
npm run build
node scripts/test-beta-suite.mjs
node scripts/verify-supabase.mjs
```

- `scripts/test-beta-suite.mjs` tests plan pricing/credits, rate-limiting logic, Zod schemas, and build bundle secret safety.
- `scripts/verify-supabase.mjs` tests live Supabase authentication, two-user RLS data isolation, CRUD across ideas/scripts/captions/calendar/feedback/payment_intents, and usage logs when `.env.local` is configured.
