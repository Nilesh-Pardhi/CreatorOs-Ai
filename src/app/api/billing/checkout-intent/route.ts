import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { PLAN_CATALOG } from "@/lib/billing/plans";
import { checkoutIntentSchema } from "@/lib/validations/creator";
import { getUserCreditQuota } from "@/lib/ai/usageLimits";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rateLimit";
import { logServerError } from "@/lib/logging/errorLogger";

function isPaymentGatewayConfigured() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  return (
    keyId.length > 8 &&
    !keyId.includes("your-razorpay") &&
    keySecret.length > 8 &&
    !keySecret.includes("your-razorpay")
  );
}

/**
 * GET /api/billing/checkout-intent
 * Returns the authenticated user's current plan, credit summary, and prepared payment intents.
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

  const [credits, intentsRes] = await Promise.all([
    getUserCreditQuota(supabase, user.id),
    supabase
      .from("payment_intents")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (intentsRes.error) {
    return NextResponse.json(
      { error: intentsRes.error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    credits,
    intents: intentsRes.data ?? [],
    paymentGatewayConfigured: isPaymentGatewayConfigured(),
  });
}

/**
 * POST /api/billing/checkout-intent
 * Prepares a payment checkout intent with idempotency protection so duplicate clicks
 * or retries never create duplicate charges. Does NOT activate paid plans directly —
 * live plan activation requires a verified payment webhook.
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

  const rate = checkRateLimit({
    key: `billing:intent:${user.id}`,
    limit: 6,
    windowMs: 60_000,
  });
  if (!rate.allowed) {
    return rateLimitResponse(rate.retryAfterSeconds);
  }

  try {
    const raw = await request.json();
    const parsed = checkoutIntentSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid checkout request.",
        },
        { status: 400 }
      );
    }

    const { targetPlan, billingCycle, idempotencyKey } = parsed.data;
    const plan = PLAN_CATALOG[targetPlan];
    const authoritativeAmountInr =
      billingCycle === "yearly" ? plan.yearlyInr * 12 : plan.monthlyInr;

    // 1. Idempotency check: prevent duplicate payment intent creation
    const { data: existingIntent } = await supabase
      .from("payment_intents")
      .select("*")
      .eq("idempotency_key", idempotencyKey)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingIntent) {
      return NextResponse.json({
        intent: existingIntent,
        deduplicated: true,
        paymentGatewayConfigured: isPaymentGatewayConfigured(),
        message:
          "Existing checkout intent returned (idempotency key prevented duplicate processing).",
      });
    }

    const gatewayReady = isPaymentGatewayConfigured();

    const { data: createdIntent, error: insertError } = await supabase
      .from("payment_intents")
      .insert({
        user_id: user.id,
        target_plan: targetPlan,
        billing_cycle: billingCycle,
        amount_inr: authoritativeAmountInr,
        currency: "INR",
        provider: gatewayReady ? "razorpay" : "razorpay_pending",
        status: gatewayReady ? "pending_gateway" : "prepared",
        idempotency_key: idempotencyKey,
        metadata: {
          server_computed_amount_inr: authoritativeAmountInr,
          preparation_only: !gatewayReady,
        },
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        intent: createdIntent,
        deduplicated: false,
        paymentGatewayConfigured: gatewayReady,
        message: gatewayReady
          ? "Checkout intent recorded. Connect Razorpay order modal + webhook verification to complete payment."
          : "Checkout intent securely prepared in Supabase. Live payment processing is not active until Razorpay API keys and webhook secret are configured.",
      },
      { status: 201 }
    );
  } catch (err) {
    await logServerError({
      supabase,
      userId: user.id,
      route: "/api/billing/checkout-intent [POST]",
      errorCode: "CHECKOUT_INTENT_FAILED",
      error: err,
    });
    return NextResponse.json(
      { error: "Unable to prepare checkout intent." },
      { status: 500 }
    );
  }
}
