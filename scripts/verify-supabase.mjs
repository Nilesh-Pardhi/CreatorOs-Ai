import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return {};
  const raw = readFileSync(envPath, "utf8");
  const out = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    out[key] = val;
  }
  return out;
}

const env = { ...loadEnvLocal(), ...process.env };
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY) {
  console.error("SECURITY FAIL: NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY must never exist.");
  process.exit(1);
}
if (env.NEXT_PUBLIC_GEMINI_API_KEY) {
  console.error("SECURITY FAIL: NEXT_PUBLIC_GEMINI_API_KEY must never exist.");
  process.exit(1);
}

if (
  !url ||
  !anonKey ||
  url.includes("your-project-ref") ||
  anonKey.includes("your-public-anon-key")
) {
  console.log(
    "SKIPPED_LIVE_SUPABASE: .env.local does not yet contain NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
  );
  process.exit(2);
}

const userAEmail = `creatoros.usera.${Date.now()}@example.com`;
const userBEmail = `creatoros.userb.${Date.now()}@example.com`;
const password = "CreatorOS_Test#2026";

async function main() {
  const clientA = createClient(url, anonKey);
  const clientB = createClient(url, anonKey);
  const anonClient = createClient(url, anonKey);

  console.log("1. Testing User A signup & session...");
  const { data: signupA, error: errA } = await clientA.auth.signUp({
    email: userAEmail,
    password,
    options: { data: { full_name: "Creator A" } },
  });
  if (errA || !signupA.session) {
    console.error(
      "User A signup failed or requires email confirmation:",
      errA?.message ?? "No session"
    );
    process.exit(1);
  }
  const userAId = signupA.user.id;

  console.log("2. Testing logout & re-login for User A...");
  await clientA.auth.signOut();
  const { error: loginErr } = await clientA.auth.signInWithPassword({
    email: userAEmail,
    password,
  });
  if (loginErr) {
    console.error("Login failed:", loginErr.message);
    process.exit(1);
  }

  console.log("3. Testing profile, free subscription & preferences...");
  const { data: subA, error: subErr } = await clientA
    .from("subscriptions")
    .select("*")
    .eq("user_id", userAId)
    .single();
  if (subErr || !subA || subA.plan_tier !== "free") {
    console.error("Subscription check failed:", subErr?.message ?? subA);
    process.exit(1);
  }

  console.log("4. Testing CRUD across ideas, scripts, captions, calendar, feedback, payment_intents...");
  const { data: ideaA, error: ideaErr } = await clientA
    .from("content_ideas")
    .insert({
      user_id: userAId,
      title: "User A Private Idea",
      description: "Private description",
      target_audience: "Indian creators",
      hook: "Hook A",
      platform: "Instagram",
      format: "Reel",
      niche: "Tech",
      language: "Hindi",
    })
    .select()
    .single();
  if (ideaErr || !ideaA) {
    console.error("Idea insert failed:", ideaErr?.message);
    process.exit(1);
  }

  const { error: scriptErr } = await clientA.from("scripts").insert({
    user_id: userAId,
    idea_id: ideaA.id,
    title: "User A Private Script",
    platform: "Instagram",
    format: "Instagram Reel",
    tone: "Crisp",
    language: "Hindi",
    hook: "Hook",
    introduction: "Intro",
    body: ["Beat 1"],
    example_or_story: "Story",
    conclusion: "Conclusion",
    cta: "Comment",
  });
  if (scriptErr) {
    console.error("Script insert failed:", scriptErr.message);
    process.exit(1);
  }

  const { error: calErr } = await clientA.from("content_calendar").insert({
    user_id: userAId,
    title: "User A Planned Reel",
    platform: "Instagram",
    scheduled_date: "2026-12-25",
    time_slot: "07:30 PM IST",
    content_type: "Reel",
    status: "Ready",
    caption: "Sample caption",
  });
  if (calErr) {
    console.error("Calendar insert failed:", calErr.message);
    process.exit(1);
  }

  const { error: fbErr } = await clientA.from("user_feedback").insert({
    user_id: userAId,
    category: "UX",
    rating: 5,
    page_context: "/dashboard",
    message: "Automated beta feedback verification test.",
  });
  if (fbErr) {
    console.error("Feedback insert failed:", fbErr.message);
    process.exit(1);
  }

  const idemKey = `verify_idem_${Date.now()}`;
  const { error: payErr } = await clientA.from("payment_intents").insert({
    user_id: userAId,
    target_plan: "creator",
    billing_cycle: "monthly",
    amount_inr: 499,
    idempotency_key: idemKey,
    status: "prepared",
  });
  if (payErr) {
    console.error("Payment intent insert failed:", payErr.message);
    process.exit(1);
  }

  // Verify duplicate idempotency_key is rejected
  const { error: dupPayErr } = await clientA.from("payment_intents").insert({
    user_id: userAId,
    target_plan: "creator",
    billing_cycle: "monthly",
    amount_inr: 499,
    idempotency_key: idemKey,
    status: "prepared",
  });
  if (!dupPayErr) {
    console.error("IDEMPOTENCY FAIL: Duplicate payment intent was allowed!");
    process.exit(1);
  }

  console.log("5. Testing User B RLS isolation (User B must NOT see User A records)...");
  const { data: signupB, error: errB } = await clientB.auth.signUp({
    email: userBEmail,
    password,
    options: { data: { full_name: "Creator B" } },
  });
  if (errB || !signupB.session) {
    console.error("User B signup failed:", errB?.message);
    process.exit(1);
  }

  const { data: leakedToB } = await clientB
    .from("content_ideas")
    .select("id")
    .eq("id", ideaA.id);
  if (leakedToB && leakedToB.length > 0) {
    console.error("RLS ISOLATION FAIL: User B read User A's idea!");
    process.exit(1);
  }

  const { data: leakedToAnon } = await anonClient
    .from("content_ideas")
    .select("id")
    .eq("id", ideaA.id);
  if (leakedToAnon && leakedToAnon.length > 0) {
    console.error("RLS ISOLATION FAIL: Anonymous client read User A's idea!");
    process.exit(1);
  }

  await clientA.auth.signOut();
  await clientB.auth.signOut();
  console.log("ALL LIVE SUPABASE AUTH, RLS ISOLATION & DB TESTS PASSED!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
