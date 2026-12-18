"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CreditCard,
  Info,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/AsyncStates";
import { PLAN_CATALOG } from "@/lib/billing/plans";
import { CreditQuotaSummary, PaymentIntentItem } from "@/types/creator";

const ORDERED_PLANS = [
  PLAN_CATALOG.free,
  PLAN_CATALOG.creator,
  PLAN_CATALOG.pro,
];

function createIdempotencyKey(plan: string, cycle: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `upgrade_${plan}_${cycle}_${rand}`;
}

export default function UpgradePage() {
  const [annual, setAnnual] = useState(true);
  const [loading, setLoading] = useState(true);
  const [credits, setCredits] = useState<CreditQuotaSummary | null>(null);
  const [intents, setIntents] = useState<PaymentIntentItem[]>([]);
  const [gatewayConfigured, setGatewayConfigured] = useState(false);

  const [submittingPlan, setSubmittingPlan] = useState<"creator" | "pro" | null>(
    null
  );
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const loadBillingState = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/billing/checkout-intent", {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to load billing status.");
      }

      setCredits(data.credits ?? null);
      setGatewayConfigured(Boolean(data.paymentGatewayConfigured));
      setIntents(
        (data.intents ?? []).map((row: Record<string, unknown>) => ({
          id: String(row.id),
          targetPlan: row.target_plan as "creator" | "pro",
          billingCycle: row.billing_cycle as "monthly" | "yearly",
          amountInr: Number(row.amount_inr),
          currency: String(row.currency ?? "INR"),
          provider: String(row.provider ?? "razorpay_pending"),
          idempotencyKey: String(row.idempotency_key),
          status: String(row.status),
          createdAt: String(row.created_at ?? "").slice(0, 16).replace("T", " "),
        }))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load upgrade page."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadBillingState());
  }, [loadBillingState]);

  async function handlePrepareCheckout(targetPlan: "creator" | "pro") {
    setError("");
    setStatusMessage("");
    setSubmittingPlan(targetPlan);

    const billingCycle = annual ? "yearly" : "monthly";
    const idempotencyKey = createIdempotencyKey(targetPlan, billingCycle);

    try {
      const res = await fetch("/api/billing/checkout-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetPlan,
          billingCycle,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to prepare checkout intent.");
      }

      setStatusMessage(data.message);
      await loadBillingState();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Checkout preparation failed."
      );
    } finally {
      setSubmittingPlan(null);
    }
  }

  return (
    <AppShell
      title="Upgrade Plan"
      subtitle="Free, Creator, and Pro plans with server-side credit enforcement"
    >
      <div className="space-y-6">
        {/* Payment Integration Preparation Notice */}
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100">
          <div className="flex items-start gap-2.5">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
            <div>
              <p className="font-semibold">
                {gatewayConfigured
                  ? "Payment Gateway Keys Detected — Webhook Verification Required"
                  : "Payment Integration Preparation Mode (No Live Charges Yet)"}
              </p>
              <p className="mt-1 text-amber-200/90">
                Checkout intents are securely prepared in Supabase with server-computed INR amounts and idempotency keys to prevent duplicate processing. Actual plan activation happens only after a live payment gateway and verified webhook are connected.
              </p>
            </div>
          </div>
          <Badge variant="warning">
            <Lock className="h-3 w-3" /> Idempotent Prep
          </Badge>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
            <span>{error}</span>
          </div>
        )}

        {statusMessage && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-300" />
            <span>{statusMessage}</span>
          </div>
        )}

        {loading ? (
          <LoadingState
            title="Loading your active subscription & credit limits..."
            description="Checking Supabase subscription tier."
            cards={3}
          />
        ) : (
          <>
            {/* Current Plan Summary + Billing Toggle */}
            <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-white">
                    Current Plan:{" "}
                    <span className="text-[#9E85FF]">
                      {credits?.planName ?? "Free"}
                    </span>
                  </h2>
                  <Badge variant="success">Active</Badge>
                </div>
                <p className="mt-1 text-xs text-[#A1A1B5]">
                  {credits
                    ? `${credits.remainingCreditsThisMonth} of ${credits.monthlyCreditsLimit} monthly credits remaining (${credits.remainingCreditsToday}/${credits.dailyCreditsLimit} today).`
                    : "Server-side subscription checks active."}
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0B12] p-1 self-start">
                <button
                  type="button"
                  onClick={() => setAnnual(false)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    !annual
                      ? "bg-[#7957F5] text-white"
                      : "text-[#A1A1B5] hover:text-white"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setAnnual(true)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    annual
                      ? "bg-[#7957F5] text-white"
                      : "text-[#A1A1B5] hover:text-white"
                  }`}
                >
                  Yearly (Save 20%)
                </button>
              </div>
            </Card>

            {/* Free, Creator & Pro Cards */}
            <div className="grid gap-5 lg:grid-cols-3">
              {ORDERED_PLANS.map((plan) => {
                const isCurrent = credits?.planTier === plan.id;
                const price = annual ? plan.yearlyInr : plan.monthlyInr;

                return (
                  <Card
                    key={plan.id}
                    className={`flex flex-col justify-between p-6 ${
                      plan.highlighted ? "border-[#7957F5]" : ""
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-[#9E85FF]" />
                          {plan.name}
                        </h3>
                        {isCurrent ? (
                          <Badge variant="success">Current Plan</Badge>
                        ) : plan.highlighted ? (
                          <Badge variant="purple">Recommended</Badge>
                        ) : null}
                      </div>

                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-bold text-white">
                          ₹{price.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs text-[#A1A1B5]">
                          / month
                          {annual && price > 0
                            ? ` (₹${(price * 12).toLocaleString("en-IN")}/yr)`
                            : ""}
                        </span>
                      </div>

                      <p className="text-xs text-[#A1A1B5]">{plan.tagline}</p>

                      <ul className="space-y-2.5 pt-3 border-t border-white/[0.08]">
                        {plan.features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2 text-xs sm:text-sm text-[#E4E4F2]"
                          >
                            <Check className="h-4 w-4 text-[#9E85FF] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-6">
                      {plan.id === "free" ? (
                        <Button
                          variant="secondary"
                          className="w-full"
                          disabled
                        >
                          {isCurrent ? "Active Free Plan" : "Starter Tier"}
                        </Button>
                      ) : (
                        <Button
                          variant={plan.highlighted ? "primary" : "secondary"}
                          className="w-full"
                          disabled={isCurrent || submittingPlan !== null}
                          loading={submittingPlan === plan.id}
                          onClick={() =>
                            void handlePrepareCheckout(
                              plan.id as "creator" | "pro"
                            )
                          }
                          icon={<CreditCard className="h-4 w-4" />}
                        >
                          {isCurrent
                            ? `Active ${plan.name} Plan`
                            : `Prepare ${plan.name} Checkout`}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Prepared Checkout Intents Log */}
            <Card className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Prepared Checkout Intents
                </h2>
                <p className="text-xs text-[#A1A1B5]">
                  Each checkout request is protected by a unique idempotency key
                  in <code>payment_intents</code>.
                </p>
              </div>

              {intents.length === 0 ? (
                <p className="text-xs text-[#7C7C96] py-3">
                  No checkout intents prepared yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-[#A1A1B5]">
                        <th className="py-2 pr-4">Target Plan</th>
                        <th className="py-2 pr-4">Cycle</th>
                        <th className="py-2 pr-4">Amount</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Idempotency Key</th>
                        <th className="py-2">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {intents.map((intent) => (
                        <tr key={intent.id} className="text-[#E4E4F2]">
                          <td className="py-2.5 pr-4 font-semibold capitalize">
                            {intent.targetPlan}
                          </td>
                          <td className="py-2.5 pr-4 capitalize">
                            {intent.billingCycle}
                          </td>
                          <td className="py-2.5 pr-4">
                            ₹{intent.amountInr.toLocaleString("en-IN")}
                          </td>
                          <td className="py-2.5 pr-4">
                            <Badge variant="warning">{intent.status}</Badge>
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-[11px] text-[#A1A1B5]">
                            {intent.idempotencyKey.slice(0, 26)}…
                          </td>
                          <td className="py-2.5 text-[#A1A1B5]">
                            {intent.createdAt}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
