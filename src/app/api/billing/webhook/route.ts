import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logServerError } from "@/lib/logging/errorLogger";

/**
 * POST /api/billing/webhook
 * Secure payment webhook preparation endpoint.
 * - Verifies HMAC-SHA256 signature from Razorpay using RAZORPAY_WEBHOOK_SECRET.
 * - Deduplicates events via `webhook_events.provider_event_id` to prevent duplicate upgrades.
 * - Returns 501 Not Implemented cleanly when payment gateway secrets are not yet configured.
 */
export async function POST(request: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? "";
  if (!webhookSecret || webhookSecret.includes("your-webhook-secret")) {
    return NextResponse.json(
      {
        error:
          "Payment webhook is in preparation mode. Configure RAZORPAY_WEBHOOK_SECRET and SUPABASE_SERVICE_ROLE_KEY before enabling live webhooks.",
      },
      { status: 501 }
    );
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      {
        error:
          "Server admin client unavailable. Configure SUPABASE_SERVICE_ROLE_KEY for verified webhook fulfillment.",
      },
      { status: 501 }
    );
  }

  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature")?.trim() ?? "";
    const eventId =
      request.headers.get("x-razorpay-event-id")?.trim() ?? "";

    if (!signature || !eventId) {
      return NextResponse.json(
        { error: "Missing webhook signature or event ID." },
        { status: 400 }
      );
    }

    const expectedSig = createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");

    if (
      sigBuf.length !== expectedBuf.length ||
      !timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    // Prevent duplicate webhook processing via unique provider_event_id
    const { data: existingEvent } = await adminClient
      .from("webhook_events")
      .select("id")
      .eq("provider_event_id", eventId)
      .maybeSingle();

    if (existingEvent) {
      return NextResponse.json({
        received: true,
        deduplicated: true,
      });
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            order_id?: string;
            notes?: { intent_id?: string };
          };
        };
      };
    };

    const eventType = payload.event ?? "unknown";

    await adminClient.from("webhook_events").insert({
      provider: "razorpay",
      provider_event_id: eventId,
      event_type: eventType,
      payload: payload as Record<string, unknown>,
    });

    if (eventType === "payment.captured") {
      const orderId = payload.payload?.payment?.entity?.order_id;
      const intentId = payload.payload?.payment?.entity?.notes?.intent_id;

      if (intentId || orderId) {
        const query = adminClient.from("payment_intents").select("*");
        const { data: intent } = intentId
          ? await query.eq("id", intentId).maybeSingle()
          : await query.eq("provider_order_id", orderId!).maybeSingle();

        if (intent && intent.status !== "paid") {
          await adminClient
            .from("payment_intents")
            .update({ status: "paid" })
            .eq("id", intent.id);

          await adminClient
            .from("subscriptions")
            .upsert(
              {
                user_id: intent.user_id,
                plan_tier: intent.target_plan,
                billing_cycle: intent.billing_cycle,
                status: "active",
                currency: "INR",
              },
              { onConflict: "user_id" }
            );
        }
      }
    }

    return NextResponse.json({ received: true, deduplicated: false });
  } catch (err) {
    await logServerError({
      supabase: adminClient,
      route: "/api/billing/webhook [POST]",
      errorCode: "WEBHOOK_PROCESSING_FAILED",
      error: err,
    });
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
