import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import {
  getUserCaptionQuota,
  getUserCreditQuota,
  getUserIdeaQuota,
  getUserScriptQuota,
} from "@/lib/ai/usageLimits";
import { normalizePlanTier } from "@/lib/billing/plans";

export async function GET() {
  if (!getSupabaseConfig().isConfigured) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [
    profileRes,
    prefsRes,
    subRes,
    ideasRes,
    scriptsRes,
    captionsRes,
    calendarRes,
    ideaQuota,
    scriptQuota,
    captionQuota,
    creditQuota,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("creator_preferences")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("content_ideas")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("scripts")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("captions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("content_calendar")
      .select("*")
      .eq("user_id", user.id)
      .order("scheduled_date", { ascending: true }),
    getUserIdeaQuota(supabase, user.id),
    getUserScriptQuota(supabase, user.id),
    getUserCaptionQuota(supabase, user.id),
    getUserCreditQuota(supabase, user.id),
  ]);

  const firstError =
    profileRes.error ||
    prefsRes.error ||
    subRes.error ||
    ideasRes.error ||
    scriptsRes.error ||
    captionsRes.error ||
    calendarRes.error;

  if (firstError) {
    return NextResponse.json({ error: firstError.message }, { status: 500 });
  }

  return NextResponse.json({
    user: { id: user.id, email: user.email },
    profile: profileRes.data,
    preferences: prefsRes.data,
    subscription: subRes.data
      ? {
          ...subRes.data,
          plan_tier: normalizePlanTier(subRes.data.plan_tier),
        }
      : { plan_tier: "free", status: "active", currency: "INR" },
    ideas: ideasRes.data ?? [],
    scripts: scriptsRes.data ?? [],
    captions: captionsRes.data ?? [],
    calendarPosts: calendarRes.data ?? [],
    ideaQuota,
    scriptQuota,
    captionQuota,
    creditQuota,
  });
}
