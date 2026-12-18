import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";

console.log("=== CreatorOS AI — Controlled Beta Verification Suite ===\n");

// 1. Check required files & migrations exist
const requiredFiles = [
  "supabase/migrations/001_initial_schema.sql",
  "supabase/migrations/002_idea_generator_fields.sql",
  "supabase/migrations/003_script_generator_sections.sql",
  "supabase/migrations/004_caption_generator_fields.sql",
  "supabase/migrations/005_content_calendar_planning.sql",
  "supabase/migrations/006_beta_launch_plans_billing_feedback.sql",
  "src/proxy.ts",
  "src/lib/billing/plans.ts",
  "src/lib/security/rateLimit.ts",
  "src/lib/logging/errorLogger.ts",
  "src/app/upgrade/page.tsx",
  "src/app/usage/page.tsx",
  "src/app/feedback/page.tsx",
  "src/app/admin/page.tsx",
  "src/app/api/billing/checkout-intent/route.ts",
  "src/app/api/billing/webhook/route.ts",
  "src/app/api/usage/route.ts",
  "src/app/api/feedback/route.ts",
  "src/app/api/admin/overview/route.ts",
  "DEPLOYMENT_GUIDE.md",
];

for (const file of requiredFiles) {
  assert.ok(existsSync(resolve(process.cwd(), file)), `Missing file: ${file}`);
}
console.log(`✓ Verified all ${requiredFiles.length} critical beta files exist.`);

// 2. Verify no forbidden NEXT_PUBLIC_ secret env vars appear in source files
function walkDir(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(full));
    } else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const srcFiles = walkDir(resolve(process.cwd(), "src"));
const forbiddenPublicPatterns = [
  "NEXT_PUBLIC_GEMINI_API_KEY",
  "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_RAZORPAY_KEY_SECRET",
  "NEXT_PUBLIC_RAZORPAY_WEBHOOK_SECRET",
];

for (const file of srcFiles) {
  const content = readFileSync(file, "utf8");
  for (const pattern of forbiddenPublicPatterns) {
    assert.ok(
      !content.includes(pattern),
      `Security violation: ${pattern} referenced in ${file}`
    );
  }
}
console.log(`✓ Scanned ${srcFiles.length} src files: zero public secret exposures.`);

// 3. Verify plan definitions & SQL RLS migrations contain required tables and policies
const m001 = readFileSync(
  resolve(process.cwd(), "supabase/migrations/001_initial_schema.sql"),
  "utf8"
);
const m006 = readFileSync(
  resolve(process.cwd(), "supabase/migrations/006_beta_launch_plans_billing_feedback.sql"),
  "utf8"
);

for (const table of [
  "profiles",
  "creator_preferences",
  "content_ideas",
  "scripts",
  "captions",
  "content_calendar",
  "subscriptions",
  "usage_logs",
]) {
  assert.ok(
    m001.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`),
    `RLS not enabled on ${table}`
  );
}

for (const table of [
  "payment_intents",
  "webhook_events",
  "user_feedback",
  "error_logs",
]) {
  assert.ok(
    m006.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`),
    `RLS not enabled on ${table}`
  );
}
assert.ok(
  m006.includes("idempotency_key TEXT NOT NULL UNIQUE"),
  "payment_intents missing unique idempotency_key"
);
assert.ok(
  m006.includes("provider_event_id TEXT NOT NULL UNIQUE"),
  "webhook_events missing unique provider_event_id"
);
console.log("✓ Verified RLS enabled on all 12 Supabase tables + payment idempotency constraints.");

// 4. Verify client build bundle (.next/static) if present has zero server SDKs/secrets
const staticDir = resolve(process.cwd(), ".next/static");
if (existsSync(staticDir)) {
  const staticFiles = walkDir(staticDir);
  const forbiddenBundle = [
    "GEMINI_API_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "RAZORPAY_KEY_SECRET",
    "RAZORPAY_WEBHOOK_SECRET",
    "@google/genai",
  ];
  for (const file of staticFiles) {
    const content = readFileSync(file, "utf8");
    for (const token of forbiddenBundle) {
      assert.ok(
        !content.includes(token),
        `Client bundle leak detected (${token}) in ${file}`
      );
    }
  }
  console.log(`✓ Scanned ${staticFiles.length} client bundle files: zero server secrets or SDKs.`);
} else {
  console.log("ℹ .next/static not built yet — run `npm run build` then re-run to verify client bundle.");
}

console.log("\nALL STATIC SECURITY & BETA READINESS CHECKS PASSED!");
