import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, isAdminEmail } from "@/lib/supabase/admin";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { logServerError } from "@/lib/logging/errorLogger";

export async function GET() {
  if (!getSupabaseConfig().isConfigured) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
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

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .maybeSingle();

  const authorizedAdmin =
    Boolean(profile?.is_admin) || isAdminEmail(user.email);

  if (!authorizedAdmin) {
    return NextResponse.json(
      {
        error:
          "Forbidden: Admin privileges required. Set profiles.is_admin = true or add your email to ADMIN_EMAILS.",
      },
      { status: 403 }
    );
  }

  try {
    const adminClient = createAdminClient();
    const client = adminClient ?? supabase;
    const scope = adminClient ? "global" : "user_scoped";

    const [
      profilesCount,
      ideasCount,
      scriptsCount,
      captionsCount,
      calendarCount,
      subsRes,
      usageRes,
      feedbackRes,
      errorsRes,
      intentsRes,
    ] = await Promise.all([
      client.from("profiles").select("id", { count: "exact", head: true }),
      client.from("content_ideas").select("id", { count: "exact", head: true }),
      client.from("scripts").select("id", { count: "exact", head: true }),
      client.from("captions").select("id", { count: "exact", head: true }),
      client
        .from("content_calendar")
        .select("id", { count: "exact", head: true }),
      client.from("subscriptions").select("plan_tier"),
      client
        .from("usage_logs")
        .select("id, user_id, action_type, platform, credits_used, created_at")
        .order("created_at", { ascending: false })
        .limit(25),
      client
        .from("user_feedback")
        .select("id, category, rating, page_context, message, status, created_at")
        .order("created_at", { ascending: false })
        .limit(20),
      client
        .from("error_logs")
        .select("id, route, error_code, message, created_at")
        .order("created_at", { ascending: false })
        .limit(20),
      client
        .from("payment_intents")
        .select("id, target_plan, billing_cycle, amount_inr, status, created_at")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    const planBreakdown = { free: 0, creator: 0, pro: 0 };
    for (const row of subsRes.data ?? []) {
      const tier = String(row.plan_tier);
      if (tier === "creator" || tier === "creator_pro") {
        planBreakdown.creator += 1;
      } else if (tier === "pro" || tier === "studio") {
        planBreakdown.pro += 1;
      } else {
        planBreakdown.free += 1;
      }
    }

    return NextResponse.json({
      scope,
      hasServiceRoleKey: Boolean(adminClient),
      totals: {
        users: profilesCount.count ?? 0,
        ideas: ideasCount.count ?? 0,
        scripts: scriptsCount.count ?? 0,
        captions: captionsCount.count ?? 0,
        calendarPosts: calendarCount.count ?? 0,
      },
      planBreakdown,
      recentUsage: usageRes.data ?? [],
      recentFeedback: feedbackRes.data ?? [],
      recentErrors: errorsRes.data ?? [],
      recentPaymentIntents: intentsRes.data ?? [],
    });
  } catch (err) {
    await logServerError({
      supabase,
      userId: user.id,
      route: "/api/admin/overview [GET]",
      errorCode: "ADMIN_OVERVIEW_FAILED",
      error: err,
    });
    return NextResponse.json(
      { error: "Unable to load admin overview." },
      { status: 500 }
    );
  }
}
