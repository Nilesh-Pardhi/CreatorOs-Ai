import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const srcRoot = resolve(process.cwd(), "src");

// Resolve `@/*` TypeScript path aliases and `.ts` extensions in Node 24
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const base = resolve(srcRoot, specifier.slice(2));
      const candidates = [
        base,
        `${base}.ts`,
        `${base}.tsx`,
        resolve(base, "index.ts"),
      ];
      const hit = candidates.find((p) => existsSync(p));
      if (hit) {
        return {
          shortCircuit: true,
          url: pathToFileURL(hit).href,
        };
      }
    }
    return nextResolve(specifier, context);
  },
});

const { AI_ACTION_CREDIT_COST, PLAN_CATALOG, normalizePlanTier } = await import(
  "../src/lib/billing/plans.ts"
);
const { ACTIVE_IDEA_LANGUAGES, INDIAN_LANGUAGE_REGISTRY, getLanguageDefinition } =
  await import("../src/lib/languages/registry.ts");
const {
  calendarInputSchema,
  captionGenerateSchema,
  checkoutIntentSchema,
  creatorPreferencesSchema,
  feedbackSchema,
  ideaInputSchema,
  loginSchema,
  scriptGenerateSchema,
  scriptTransformSchema,
  signupSchema,
} = await import("../src/lib/validations/creator.ts");

console.log("=== CreatorOS AI — Unit & Validation Tests ===\n");

// 1. Plan catalog & server-side normalization
assert.equal(PLAN_CATALOG.free.monthlyInr, 0);
assert.equal(PLAN_CATALOG.free.monthlyCredits, 30);
assert.equal(PLAN_CATALOG.creator.monthlyInr, 499);
assert.equal(PLAN_CATALOG.creator.monthlyCredits, 300);
assert.equal(PLAN_CATALOG.pro.monthlyInr, 1499);
assert.equal(PLAN_CATALOG.pro.monthlyCredits, 1200);
assert.equal(normalizePlanTier("starter"), "free");
assert.equal(normalizePlanTier("creator_pro"), "creator");
assert.equal(normalizePlanTier("studio"), "pro");
assert.equal(normalizePlanTier("unknown_value"), "free");
assert.equal(AI_ACTION_CREDIT_COST.idea_batch_generated, 3);
assert.equal(AI_ACTION_CREDIT_COST.script_generated, 2);
assert.equal(AI_ACTION_CREDIT_COST.script_transformed, 1);
assert.equal(AI_ACTION_CREDIT_COST.caption_generated, 1);
console.log("✓ Plan catalog, credit costs, and tier normalization passed.");

// 2. Extensible Indian language registry
assert.deepEqual(
  ACTIVE_IDEA_LANGUAGES.map((l) => l.label),
  ["Hindi", "English", "Marathi"]
);
assert.ok(
  INDIAN_LANGUAGE_REGISTRY.length >= 8,
  "Expected extensible registry with future Indian languages ready"
);
assert.equal(getLanguageDefinition("hi").label, "Hindi");
assert.equal(getLanguageDefinition("Marathi").code, "mr");
assert.equal(getLanguageDefinition("nonexistent").code, "en");
console.log("✓ Extensible Indian language registry passed.");

// 3. Auth & Creator Preferences Zod validation
assert.ok(
  signupSchema.safeParse({
    fullName: "Aarav Sharma",
    email: "aarav@creatoros.in",
    password: "StrongPassword123",
  }).success
);
assert.ok(
  !signupSchema.safeParse({
    fullName: "A",
    email: "not-an-email",
    password: "123",
  }).success
);
assert.ok(
  loginSchema.safeParse({
    email: "aarav@creatoros.in",
    password: "StrongPassword123",
  }).success
);
assert.ok(
  creatorPreferencesSchema.safeParse({
    creatorName: "Priya Verma",
    niche: "Personal Finance",
    platforms: ["Instagram", "YouTube"],
    preferredLanguage: "Hindi",
    audience: "Indian college students",
    contentStyle: "Educational & Relatable",
    postingFrequency: "5 posts / week",
  }).success
);
assert.ok(
  !creatorPreferencesSchema.safeParse({
    creatorName: "Priya Verma",
    niche: "Finance",
    platforms: [],
    preferredLanguage: "Hindi",
    audience: "Students",
    contentStyle: "Educational",
    postingFrequency: "5/week",
  }).success
);
console.log("✓ Auth & 7-field creator preferences Zod validation passed.");

// 4. AI Idea, Script & Caption validation
assert.ok(
  ideaInputSchema.safeParse({
    niche: "Tech & AI",
    topic: "Best ₹15,000 phone for Reels",
    platform: "Instagram",
    targetAudience: "Indian students",
    language: "Hindi",
    contentType: "Short-form Video (Reel / Short)",
  }).success
);
assert.ok(
  !ideaInputSchema.safeParse({
    niche: "Tech",
    topic: "AI",
    platform: "Instagram",
    targetAudience: "Students",
    language: "French",
    contentType: "Short-form Video (Reel / Short)",
  }).success
);

assert.ok(
  scriptGenerateSchema.safeParse({
    topic: "UPI AutoPay safety tips",
    platform: "Instagram",
    format: "Instagram Reel",
    videoDuration: "45 seconds",
    language: "Marathi",
    niche: "Personal Finance",
    targetAudience: "Young Indian earners",
    tone: "Crisp & Relatable",
  }).success
);

assert.ok(
  scriptTransformSchema.safeParse({
    action: "translate",
    targetLanguage: "Hindi",
    script: {
      title: "UPI Safety",
      platform: "Instagram",
      format: "Instagram Reel",
      videoDuration: "45 seconds",
      language: "English",
      niche: "Finance",
      targetAudience: "Indian UPI users",
      tone: "Crisp",
      hook: "Check your AutoPay mandates today!",
      introduction: "Many users forget trial subscriptions.",
      body: ["[0:05] Open your UPI app", "[0:20] Review active mandates"],
      exampleOrStory: "My friend saved ₹14,000 last year.",
      conclusion: "Audit once a month.",
      cta: "Comment UPI for the checklist.",
    },
  }).success
);

assert.ok(
  captionGenerateSchema.safeParse({
    topic: "Budget home studio tour",
    platform: "YouTube",
    language: "English",
    tone: "Warm & Conversational",
    audience: "Beginner creators",
    keywords: "budget mic, home studio",
  }).success
);
console.log("✓ AI Idea, Script & Caption Zod schemas passed.");

// 5. Calendar, Billing Checkout Intent & Beta Feedback validation
assert.ok(
  calendarInputSchema.safeParse({
    title: "Sunday Batch Filming",
    platform: "YouTube",
    date: "2026-12-25",
    timeSlot: "07:30 PM IST",
    contentType: "Long Video",
    status: "Ready",
    caption: "Plan your week in 1 hour.",
  }).success
);
assert.ok(
  !calendarInputSchema.safeParse({
    title: "Bad Date Test",
    platform: "YouTube",
    date: "25-12-2026",
    contentType: "Long Video",
    status: "Scheduled",
  }).success
);

assert.ok(
  checkoutIntentSchema.safeParse({
    targetPlan: "creator",
    billingCycle: "yearly",
    idempotencyKey: "upgrade_creator_yearly_1234567890",
  }).success
);
assert.ok(
  !checkoutIntentSchema.safeParse({
    targetPlan: "free",
    billingCycle: "yearly",
    idempotencyKey: "short",
  }).success
);

assert.ok(
  feedbackSchema.safeParse({
    category: "AI Quality",
    rating: 5,
    pageContext: "/ideas",
    message: "Hindi and Marathi hooks felt very natural for Indian creators!",
  }).success
);
assert.ok(
  !feedbackSchema.safeParse({
    category: "AI Quality",
    rating: 6,
    message: "Too short",
  }).success
);
console.log("✓ Calendar, Billing Prep & Beta Feedback Zod schemas passed.");

console.log("\nALL UNIT & VALIDATION TESTS PASSED!");
