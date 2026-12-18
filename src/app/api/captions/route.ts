import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import {
  captionGenerateSchema,
  saveCaptionSchema,
} from "@/lib/validations/creator";
import { isGeminiConfigured } from "@/lib/ai/geminiIdeas";
import { generateCaptionsWithGemini } from "@/lib/ai/geminiCaptions";
import {
  getUserCaptionQuota,
  getUserCreditQuota,
  verifyCreditAllowance,
} from "@/lib/ai/usageLimits";
import { AI_ACTION_CREDIT_COST } from "@/lib/billing/plans";
import { logServerError } from "@/lib/logging/errorLogger";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rateLimit";

/**
 * GET /api/captions
 * Returns the authenticated user's saved caption packs and current generation quota.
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

  const [captionsRes, quota] = await Promise.all([
    supabase
      .from("captions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    getUserCaptionQuota(supabase, user.id),
  ]);

  if (captionsRes.error) {
    return NextResponse.json(
      { error: captionsRes.error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    captions: captionsRes.data ?? [],
    quota,
    geminiConfigured: isGeminiConfigured(),
  });
}

/**
 * POST /api/captions
 * Generates 3 caption variations, relevant hashtags, CTA, YouTube title & description via Gemini.
 * Enforces user-based limits, Zod validation, and usage logging.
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
    const raw = await request.json();
    const parsed = captionGenerateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid caption input." },
        { status: 400 }
      );
    }

    const rate = checkRateLimit({
      key: `captions:post:${user.id}`,
      limit: 20,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return rateLimitResponse(rate.retryAfterSeconds);
    }

    const creditCheck = await verifyCreditAllowance(
      supabase,
      user.id,
      AI_ACTION_CREDIT_COST.caption_generated
    );
    if (!creditCheck.ok) {
      return NextResponse.json(
        { error: creditCheck.error, credits: creditCheck.credits },
        { status: 429 }
      );
    }

    const quota = await getUserCaptionQuota(supabase, user.id);
    if (quota.remainingToday <= 0) {
      return NextResponse.json(
        {
          error: `Daily caption limit reached (${quota.dailyLimit}/day on ${quota.planTier} plan). Try again tomorrow or upgrade your plan.`,
          quota,
        },
        { status: 429 }
      );
    }
    if (quota.remainingThisMonth <= 0) {
      return NextResponse.json(
        {
          error: `Monthly caption limit reached (${quota.monthlyLimit}/month on ${quota.planTier} plan). Upgrade your plan for higher limits.`,
          quota,
        },
        { status: 429 }
      );
    }

    const input = parsed.data;
    const { result, model } = await generateCaptionsWithGemini({
      topic: input.topic,
      platform: input.platform,
      language: input.language,
      tone: input.tone,
      audience: input.audience,
      keywords: input.keywords,
      regenerate: input.regenerate,
      previousVariations: input.previousVariations,
    });

    await supabase.from("usage_logs").insert({
      user_id: user.id,
      action_type: "caption_generated",
      platform: input.platform,
      credits_used: AI_ACTION_CREDIT_COST.caption_generated,
      metadata: {
        model,
        tone: input.tone,
        language: input.language,
        regenerate: input.regenerate,
      },
    });

    const [updatedQuota, updatedCredits] = await Promise.all([
      getUserCaptionQuota(supabase, user.id),
      getUserCreditQuota(supabase, user.id),
    ]);

    return NextResponse.json(
      {
        caption: {
          id: `draft-caption-${Date.now()}`,
          topic: input.topic,
          platform: input.platform,
          tone: input.tone,
          language: input.language,
          audience: input.audience,
          keywords: input.keywords ?? "",
          captionText: result.captionVariations[0] ?? "",
          captionVariations: result.captionVariations,
          hashtags: result.hashtags,
          cta: result.cta,
          youtubeTitle: result.youtubeTitle,
          youtubeDescription: result.youtubeDescription,
          isSaved: false,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        quota: updatedQuota,
        credits: updatedCredits,
      },
      { status: 200 }
    );
  } catch (err) {
    await logServerError({
      supabase,
      userId: user.id,
      route: "/api/captions [POST]",
      errorCode: "CAPTION_GENERATION_FAILED",
      error: err,
    });
    const message =
      err instanceof Error ? err.message : "Failed to generate captions.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PUT /api/captions
 * Saves a new caption pack or updates an edited one in Supabase `captions` under auth.uid().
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
    const raw = await request.json();
    const parsed = saveCaptionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid caption payload." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const payload = {
      user_id: user.id,
      topic: input.topic,
      platform: input.platform,
      tone: input.tone,
      language: input.language,
      audience: input.audience,
      keywords: input.keywords,
      caption_text: input.captionVariations[0] ?? "",
      caption_variations: input.captionVariations,
      hashtags: input.hashtags,
      cta: input.cta,
      youtube_title: input.youtubeTitle,
      youtube_description: input.youtubeDescription,
      is_saved: true,
    };

    let savedRow;
    if (input.id) {
      const { data, error } = await supabase
        .from("captions")
        .update(payload)
        .eq("id", input.id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      savedRow = data;
    } else {
      const { data, error } = await supabase
        .from("captions")
        .insert(payload)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      savedRow = data;
    }

    await supabase.from("usage_logs").insert({
      user_id: user.id,
      action_type: "caption_saved",
      platform: input.platform,
      metadata: {
        caption_id: savedRow.id,
        language: input.language,
      },
    });

    return NextResponse.json({ caption: savedRow }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save caption to Supabase." },
      { status: 400 }
    );
  }
}

/**
 * DELETE /api/captions?id=<uuid>
 * Deletes a saved caption pack owned by the authenticated user.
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
    return NextResponse.json({ error: "Invalid caption ID." }, { status: 400 });
  }

  const { error } = await supabase
    .from("captions")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
