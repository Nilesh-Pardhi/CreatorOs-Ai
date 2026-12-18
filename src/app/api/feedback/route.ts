import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { feedbackSchema } from "@/lib/validations/creator";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rateLimit";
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

  const { data, error } = await supabase
    .from("user_feedback")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ feedback: data ?? [] });
}

export async function POST(request: Request) {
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

  const rate = checkRateLimit({
    key: `feedback:post:${user.id}`,
    limit: 5,
    windowMs: 60_000,
  });
  if (!rate.allowed) {
    return rateLimitResponse(rate.retryAfterSeconds);
  }

  try {
    const raw = await request.json();
    const parsed = feedbackSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid feedback input." },
        { status: 400 }
      );
    }

    const { category, rating, pageContext, message } = parsed.data;
    const { data, error } = await supabase
      .from("user_feedback")
      .insert({
        user_id: user.id,
        category,
        rating,
        page_context: pageContext,
        message,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ feedback: data }, { status: 201 });
  } catch (err) {
    await logServerError({
      supabase,
      userId: user.id,
      route: "/api/feedback [POST]",
      errorCode: "FEEDBACK_SUBMIT_FAILED",
      error: err,
    });
    return NextResponse.json(
      { error: "Unable to submit feedback." },
      { status: 500 }
    );
  }
}
