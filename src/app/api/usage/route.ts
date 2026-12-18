import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import {
  getUserCaptionQuota,
  getUserCreditQuota,
  getUserIdeaQuota,
  getUserScriptQuota,
} from "@/lib/ai/usageLimits";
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

  try {
    const [credits, ideaQuota, scriptQuota, captionQuota, logsRes] =
      await Promise.all([
        getUserCreditQuota(supabase, user.id),
        getUserIdeaQuota(supabase, user.id),
        getUserScriptQuota(supabase, user.id),
        getUserCaptionQuota(supabase, user.id),
        supabase
          .from("usage_logs")
          .select("id, action_type, platform, credits_used, metadata, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

    if (logsRes.error) {
      throw new Error(logsRes.error.message);
    }

    return NextResponse.json({
      credits,
      ideaQuota,
      scriptQuota,
      captionQuota,
      history: logsRes.data ?? [],
    });
  } catch (err) {
    await logServerError({
      supabase,
      userId: user.id,
      route: "/api/usage [GET]",
      errorCode: "USAGE_FETCH_FAILED",
      error: err,
    });
    return NextResponse.json(
      { error: "Unable to load usage history." },
      { status: 500 }
    );
  }
}
