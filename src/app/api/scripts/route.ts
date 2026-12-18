import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import {
  saveScriptSchema,
  scriptGenerateSchema,
  scriptTransformSchema,
} from "@/lib/validations/creator";
import { isGeminiConfigured } from "@/lib/ai/geminiIdeas";
import {
  generateScriptWithGemini,
  transformScriptWithGemini,
} from "@/lib/ai/geminiScripts";
import {
  getUserCreditQuota,
  getUserScriptQuota,
  verifyCreditAllowance,
} from "@/lib/ai/usageLimits";
import { AI_ACTION_CREDIT_COST } from "@/lib/billing/plans";
import { logServerError } from "@/lib/logging/errorLogger";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rateLimit";

/**
 * GET /api/scripts
 * Returns the authenticated user's saved scripts and current script generation quota.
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

  const [scriptsRes, quota] = await Promise.all([
    supabase
      .from("scripts")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    getUserScriptQuota(supabase, user.id),
  ]);

  if (scriptsRes.error) {
    return NextResponse.json(
      { error: scriptsRes.error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    scripts: scriptsRes.data ?? [],
    quota,
    geminiConfigured: isGeminiConfigured(),
  });
}

/**
 * POST /api/scripts
 * Generates a new 6-section script OR transforms an existing script
 * (translate / rewrite / change_tone) via Gemini on the server.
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

    const rate = checkRateLimit({
      key: `scripts:post:${user.id}`,
      limit: 15,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return rateLimitResponse(rate.retryAfterSeconds);
    }

    const isTransformRequest =
      raw && typeof raw === "object" && "action" in raw;
    const creditCost = isTransformRequest
      ? AI_ACTION_CREDIT_COST.script_transformed
      : AI_ACTION_CREDIT_COST.script_generated;

    const creditCheck = await verifyCreditAllowance(
      supabase,
      user.id,
      creditCost
    );
    if (!creditCheck.ok) {
      return NextResponse.json(
        { error: creditCheck.error, credits: creditCheck.credits },
        { status: 429 }
      );
    }

    const quota = await getUserScriptQuota(supabase, user.id);
    if (quota.remainingToday <= 0) {
      return NextResponse.json(
        {
          error: `Daily script limit reached (${quota.dailyLimit}/day on ${quota.planTier} plan). Try again tomorrow or upgrade your plan.`,
          quota,
        },
        { status: 429 }
      );
    }
    if (quota.remainingThisMonth <= 0) {
      return NextResponse.json(
        {
          error: `Monthly script limit reached (${quota.monthlyLimit}/month on ${quota.planTier} plan). Upgrade your plan for higher limits.`,
          quota,
        },
        { status: 429 }
      );
    }

    // Branch 1: Transform an existing script (translate, rewrite, change_tone)
    if (raw && typeof raw === "object" && "action" in raw) {
      const parsedTransform = scriptTransformSchema.safeParse(raw);
      if (!parsedTransform.success) {
        return NextResponse.json(
          {
            error:
              parsedTransform.error.issues[0]?.message ??
              "Invalid script transform payload.",
          },
          { status: 400 }
        );
      }

      const input = parsedTransform.data;
      const { script: transformed, model } = await transformScriptWithGemini({
        action: input.action,
        targetLanguage: input.targetLanguage,
        targetTone: input.targetTone,
        rewriteInstruction: input.rewriteInstruction,
        script: input.script,
      });

      const resolvedLanguage =
        input.action === "translate" && input.targetLanguage
          ? input.targetLanguage
          : input.script.language;
      const resolvedTone =
        input.action === "change_tone" && input.targetTone
          ? input.targetTone
          : input.script.tone;

      await supabase.from("usage_logs").insert({
        user_id: user.id,
        action_type: "script_transformed",
        platform: input.script.platform,
        credits_used: AI_ACTION_CREDIT_COST.script_transformed,
        metadata: {
          model,
          action: input.action,
          language: resolvedLanguage,
          tone: resolvedTone,
        },
      });

      const [updatedQuota, updatedCredits] = await Promise.all([
        getUserScriptQuota(supabase, user.id),
        getUserCreditQuota(supabase, user.id),
      ]);

      return NextResponse.json({
        script: {
          id: `draft-script-${Date.now()}`,
          title: transformed.title,
          platform: input.script.platform,
          format: input.script.format,
          videoDuration: input.script.videoDuration,
          language: resolvedLanguage,
          niche: input.script.niche,
          targetAudience: input.script.targetAudience,
          tone: resolvedTone,
          hook: transformed.hook,
          introduction: transformed.introduction,
          body: transformed.body,
          exampleOrStory: transformed.exampleOrStory,
          conclusion: transformed.conclusion,
          cta: transformed.cta,
          estimatedDuration: transformed.estimatedDuration,
          status: "Ready",
          isSaved: false,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        quota: updatedQuota,
        credits: updatedCredits,
      });
    }

    // Branch 2: Generate a new 6-section script
    const parsed = scriptGenerateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid script input." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { script: generated, model } = await generateScriptWithGemini({
      topic: input.topic,
      platform: input.platform,
      format: input.format,
      videoDuration: input.videoDuration,
      language: input.language,
      niche: input.niche,
      targetAudience: input.targetAudience,
      tone: input.tone,
      anotherVersion: input.anotherVersion,
      previousHook: input.previousHook,
    });

    await supabase.from("usage_logs").insert({
      user_id: user.id,
      action_type: "script_generated",
      platform: input.platform,
      credits_used: AI_ACTION_CREDIT_COST.script_generated,
      metadata: {
        model,
        format: input.format,
        language: input.language,
        duration: input.videoDuration,
        another_version: input.anotherVersion,
      },
    });

    const [updatedQuota, updatedCredits] = await Promise.all([
      getUserScriptQuota(supabase, user.id),
      getUserCreditQuota(supabase, user.id),
    ]);

    return NextResponse.json(
      {
        script: {
          id: `draft-script-${Date.now()}`,
          title: generated.title,
          topic: input.topic,
          platform: input.platform,
          format: input.format,
          videoDuration: input.videoDuration,
          language: input.language,
          niche: input.niche,
          targetAudience: input.targetAudience,
          tone: input.tone,
          hook: generated.hook,
          introduction: generated.introduction,
          body: generated.body,
          exampleOrStory: generated.exampleOrStory,
          conclusion: generated.conclusion,
          cta: generated.cta,
          estimatedDuration: generated.estimatedDuration,
          status: "Ready",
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
      route: "/api/scripts [POST]",
      errorCode: "SCRIPT_GENERATION_FAILED",
      error: err,
    });
    const message =
      err instanceof Error ? err.message : "Failed to generate script.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PUT /api/scripts
 * Saves a new script or updates an edited script in Supabase `scripts` under auth.uid().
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
    const parsed = saveScriptSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid script payload." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const payload = {
      user_id: user.id,
      idea_id: input.ideaId ?? null,
      title: input.title,
      platform: input.platform,
      format: input.format,
      video_duration: input.videoDuration,
      tone: input.tone,
      language: input.language,
      content_niche: input.niche,
      target_audience: input.targetAudience,
      hook: input.hook,
      introduction: input.introduction,
      body: input.body,
      example_or_story: input.exampleOrStory,
      conclusion: input.conclusion,
      cta: input.cta,
      estimated_duration: input.videoDuration,
      status: input.status,
      is_saved: true,
    };

    let savedRow;
    if (input.id) {
      const { data, error } = await supabase
        .from("scripts")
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
        .from("scripts")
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
      action_type: "script_saved",
      platform: input.platform,
      metadata: {
        script_id: savedRow.id,
        format: input.format,
        language: input.language,
      },
    });

    return NextResponse.json({ script: savedRow }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save script to Supabase." },
      { status: 400 }
    );
  }
}

/**
 * DELETE /api/scripts?id=<uuid>
 * Deletes a saved script owned by the authenticated user.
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
    return NextResponse.json({ error: "Invalid script ID." }, { status: 400 });
  }

  const { error } = await supabase
    .from("scripts")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
