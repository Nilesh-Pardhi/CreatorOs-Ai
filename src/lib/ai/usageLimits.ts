import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AI_ACTION_CREDIT_COST,
  PLAN_CATALOG,
  normalizePlanTier,
} from "@/lib/billing/plans";
import {
  CaptionUsageQuota,
  CreditQuotaSummary,
  IdeaUsageQuota,
  PlanTier,
  ScriptUsageQuota,
} from "@/types/creator";

export const IDEA_GENERATION_LIMITS: Record<
  PlanTier,
  { daily: number; monthly: number }
> = {
  free: {
    daily: PLAN_CATALOG.free.ideaBatchLimitDaily,
    monthly: PLAN_CATALOG.free.ideaBatchLimitMonthly,
  },
  creator: {
    daily: PLAN_CATALOG.creator.ideaBatchLimitDaily,
    monthly: PLAN_CATALOG.creator.ideaBatchLimitMonthly,
  },
  pro: {
    daily: PLAN_CATALOG.pro.ideaBatchLimitDaily,
    monthly: PLAN_CATALOG.pro.ideaBatchLimitMonthly,
  },
};

export const SCRIPT_GENERATION_LIMITS: Record<
  PlanTier,
  { daily: number; monthly: number }
> = {
  free: {
    daily: PLAN_CATALOG.free.scriptLimitDaily,
    monthly: PLAN_CATALOG.free.scriptLimitMonthly,
  },
  creator: {
    daily: PLAN_CATALOG.creator.scriptLimitDaily,
    monthly: PLAN_CATALOG.creator.scriptLimitMonthly,
  },
  pro: {
    daily: PLAN_CATALOG.pro.scriptLimitDaily,
    monthly: PLAN_CATALOG.pro.scriptLimitMonthly,
  },
};

export const CAPTION_GENERATION_LIMITS: Record<
  PlanTier,
  { daily: number; monthly: number }
> = {
  free: {
    daily: PLAN_CATALOG.free.captionLimitDaily,
    monthly: PLAN_CATALOG.free.captionLimitMonthly,
  },
  creator: {
    daily: PLAN_CATALOG.creator.captionLimitDaily,
    monthly: PLAN_CATALOG.creator.captionLimitMonthly,
  },
  pro: {
    daily: PLAN_CATALOG.pro.captionLimitDaily,
    monthly: PLAN_CATALOG.pro.captionLimitMonthly,
  },
};

function getUtcWindowBounds() {
  const now = new Date();
  const startOfDayIso = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  ).toISOString();
  const startOfMonthIso = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  ).toISOString();
  return { startOfDayIso, startOfMonthIso };
}

export async function getServerSubscriptionTier(
  supabase: SupabaseClient,
  userId: string
): Promise<{ planTier: PlanTier; status: string }> {
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("plan_tier, status")
    .eq("user_id", userId)
    .maybeSingle();

  const status = String(sub?.status ?? "active");
  // If subscription is canceled or past_due, fall back to free entitlements server-side
  const isActive = status === "active" || status === "trialing";
  const planTier = isActive ? normalizePlanTier(sub?.plan_tier) : "free";

  return { planTier, status };
}

export async function getUserCreditQuota(
  supabase: SupabaseClient,
  userId: string
): Promise<CreditQuotaSummary> {
  const { planTier } = await getServerSubscriptionTier(supabase, userId);
  const plan = PLAN_CATALOG[planTier];
  const { startOfDayIso, startOfMonthIso } = getUtcWindowBounds();

  const { data: rows } = await supabase
    .from("usage_logs")
    .select("credits_used, action_type, created_at")
    .eq("user_id", userId)
    .gte("created_at", startOfMonthIso);

  let monthlyCreditsUsed = 0;
  let dailyCreditsUsed = 0;

  for (const row of rows ?? []) {
    const fallbackCost =
      AI_ACTION_CREDIT_COST[
        row.action_type as keyof typeof AI_ACTION_CREDIT_COST
      ] ?? 0;
    const cost =
      typeof row.credits_used === "number" && row.credits_used > 0
        ? row.credits_used
        : fallbackCost;

    monthlyCreditsUsed += cost;
    if (String(row.created_at) >= startOfDayIso) {
      dailyCreditsUsed += cost;
    }
  }

  return {
    planTier,
    planName: plan.name,
    monthlyCreditsUsed,
    monthlyCreditsLimit: plan.monthlyCredits,
    dailyCreditsUsed,
    dailyCreditsLimit: plan.dailyCreditsCap,
    remainingCreditsThisMonth: Math.max(
      0,
      plan.monthlyCredits - monthlyCreditsUsed
    ),
    remainingCreditsToday: Math.max(
      0,
      plan.dailyCreditsCap - dailyCreditsUsed
    ),
  };
}

async function getActionQuota(
  supabase: SupabaseClient,
  userId: string,
  actionTypes: string[],
  limitsMap: Record<PlanTier, { daily: number; monthly: number }>
): Promise<IdeaUsageQuota> {
  const { planTier } = await getServerSubscriptionTier(supabase, userId);
  const limits = limitsMap[planTier];
  const { startOfDayIso, startOfMonthIso } = getUtcWindowBounds();

  const [dailyRes, monthlyRes] = await Promise.all([
    supabase
      .from("usage_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .in("action_type", actionTypes)
      .gte("created_at", startOfDayIso),
    supabase
      .from("usage_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .in("action_type", actionTypes)
      .gte("created_at", startOfMonthIso),
  ]);

  const dailyUsed = dailyRes.count ?? 0;
  const monthlyUsed = monthlyRes.count ?? 0;

  return {
    planTier,
    dailyUsed,
    dailyLimit: limits.daily,
    monthlyUsed,
    monthlyLimit: limits.monthly,
    remainingToday: Math.max(0, limits.daily - dailyUsed),
    remainingThisMonth: Math.max(0, limits.monthly - monthlyUsed),
  };
}

export async function getUserIdeaQuota(
  supabase: SupabaseClient,
  userId: string
): Promise<IdeaUsageQuota> {
  return getActionQuota(
    supabase,
    userId,
    ["idea_batch_generated"],
    IDEA_GENERATION_LIMITS
  );
}

export async function getUserScriptQuota(
  supabase: SupabaseClient,
  userId: string
): Promise<ScriptUsageQuota> {
  return getActionQuota(
    supabase,
    userId,
    ["script_generated", "script_transformed"],
    SCRIPT_GENERATION_LIMITS
  );
}

export async function getUserCaptionQuota(
  supabase: SupabaseClient,
  userId: string
): Promise<CaptionUsageQuota> {
  return getActionQuota(
    supabase,
    userId,
    ["caption_generated"],
    CAPTION_GENERATION_LIMITS
  );
}

export async function verifyCreditAllowance(
  supabase: SupabaseClient,
  userId: string,
  requiredCredits: number
): Promise<{ ok: boolean; error?: string; credits: CreditQuotaSummary }> {
  const credits = await getUserCreditQuota(supabase, userId);

  if (credits.remainingCreditsToday < requiredCredits) {
    return {
      ok: false,
      credits,
      error: `Daily AI credit limit reached (${credits.dailyCreditsUsed}/${credits.dailyCreditsLimit} credits used today on ${credits.planName} plan). Try again tomorrow or upgrade your plan.`,
    };
  }

  if (credits.remainingCreditsThisMonth < requiredCredits) {
    return {
      ok: false,
      credits,
      error: `Monthly AI credit limit reached (${credits.monthlyCreditsUsed}/${credits.monthlyCreditsLimit} credits used on ${credits.planName} plan). Visit /upgrade to expand your monthly allowance.`,
    };
  }

  return { ok: true, credits };
}
