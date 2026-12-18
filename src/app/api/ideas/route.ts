import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import {
  ideaInputSchema,
  saveIdeaSchema,
} from "@/lib/validations/creator";
import {
  generateTenIdeasWithGemini,
  isGeminiConfigured,
} from "@/lib/ai/geminiIdeas";
import {
  getUserCreditQuota,
  getUserIdeaQuota,
  verifyCreditAllowance,
} from "@/lib/ai/usageLimits";
import { AI_ACTION_CREDIT_COST } from "@/lib/billing/plans";
import { logServerError } from "@/lib/logging/errorLogger";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rateLimit";

/**
 * GET /api/ideas
 * Returns the authenticated user's saved ideas from Supabase + current generation quota.
 */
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

  const [ideasRes, quota] = await Promise.all([
    supabase
      .from("content_ideas")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    getUserIdeaQuota(supabase, user.id),
  ]);

  if (ideasRes.error) {
    return NextResponse.json(
      { error: ideasRes.error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ideas: ideasRes.data ?? [],
    quota,
    geminiConfigured: isGeminiConfigured(),
  });
}

/**
 * POST /api/ideas
 * Generates 10 structured content ideas via server-side Gemini API.
 * Enforces authentication, Zod input validation, plan generation limits, and usage logging.
 */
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

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is missing on the server. Add GEMINI_API_KEY to .env.local and restart the server.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = ideaInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid idea input." },
        { status: 400 }
      );
    }

    const rate = checkRateLimit({
      key: `ideas:post:${user.id}`,
      limit: 12,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return rateLimitResponse(rate.retryAfterSeconds);
    }

    const creditCheck = await verifyCreditAllowance(
      supabase,
      user.id,
      AI_ACTION_CREDIT_COST.idea_batch_generated
    );
    if (!creditCheck.ok) {
      return NextResponse.json(
        { error: creditCheck.error, credits: creditCheck.credits },
        { status: 429 }
      );
    }

    const quota = await getUserIdeaQuota(supabase, user.id);
    if (quota.remainingToday <= 0) {
      return NextResponse.json(
        {
          error: `Daily generation limit reached (${quota.dailyLimit} batches/day on ${quota.planTier} plan). Try again tomorrow or upgrade your plan.`,
          quota,
        },
        { status: 429 }
      );
    }
    if (quota.remainingThisMonth <= 0) {
      return NextResponse.json(
        {
          error: `Monthly generation limit reached (${quota.monthlyLimit} batches/month on ${quota.planTier} plan). Upgrade your plan for higher limits.`,
          quota,
        },
        { status: 429 }
      );
    }

    const input = parsed.data;
    const { ideas: generated, model } = await generateTenIdeasWithGemini({
      niche: input.niche,
      topic: input.topic,
      platform: input.platform,
      targetAudience: input.targetAudience,
      language: input.language,
      contentType: input.contentType,
      regenerate: input.regenerate,
      previousTitles: input.previousTitles,
    });

    await supabase.from("usage_logs").insert({
      user_id: user.id,
      action_type: "idea_batch_generated",
      platform: input.platform,
      credits_used: AI_ACTION_CREDIT_COST.idea_batch_generated,
      metadata: {
        model,
        language: input.language,
        niche: input.niche,
        content_type: input.contentType,
        ideas_count: generated.length,
        regenerate: input.regenerate,
      },
    });

    const [updatedQuota, updatedCredits] = await Promise.all([
      getUserIdeaQuota(supabase, user.id),
      getUserCreditQuota(supabase, user.id),
    ]);

    const responseIdeas = generated.map((item, index) => ({
      id: `draft-${Date.now()}-${index}`,
      title: item.title,
      description: item.description,
      targetAudience: item.targetAudience,
      hook: item.hook,
      platform: item.platform,
      format: item.format,
      niche: input.niche,
      language: input.language,
      contentType: input.contentType,
      angle: item.description,
      isSaved: false,
      createdAt: new Date().toISOString().slice(0, 10),
    }));

    return NextResponse.json(
      {
        ideas: responseIdeas,
        quota: updatedQuota,
        credits: updatedCredits,
      },
      { status: 200 }
    );
  } catch (err) {
    await logServerError({
      supabase,
      userId: user.id,
      route: "/api/ideas [POST]",
      errorCode: "IDEA_GENERATION_FAILED",
      error: err,
    });
    const message =
      err instanceof Error
        ? err.message
        : "Failed to generate content ideas.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PUT /api/ideas
 * Saves a generated idea to Supabase `content_ideas` under the authenticated user ID.
 */
export async function PUT(request: Request) {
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
    const body = await request.json();
    const parsed = saveIdeaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid idea payload." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data, error } = await supabase
      .from("content_ideas")
      .insert({
        user_id: user.id,
        title: input.title,
        description: input.description,
        target_audience: input.targetAudience,
        hook: input.hook,
        platform: input.platform,
        format: input.format,
        niche: input.niche,
        language: input.language,
        content_type: input.contentType,
        angle: input.description,
        is_saved: true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await supabase.from("usage_logs").insert({
      user_id: user.id,
      action_type: "idea_saved",
      platform: input.platform,
      metadata: {
        idea_id: data.id,
        language: input.language,
      },
    });

    return NextResponse.json({ idea: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save idea to Supabase." },
      { status: 400 }
    );
  }
}

/**
 * DELETE /api/ideas?id=<uuid>
 * Deletes a saved idea belonging to the authenticated user.
 */
export async function DELETE(request: Request) {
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

  const id = new URL(request.url).searchParams.get("id");
  const validId = z.string().uuid().safeParse(id);
  if (!validId.success) {
    return NextResponse.json({ error: "Invalid idea ID." }, { status: 400 });
  }

  const { error } = await supabase
    .from("content_ideas")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
