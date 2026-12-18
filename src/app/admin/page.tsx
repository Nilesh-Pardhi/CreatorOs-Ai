"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/AsyncStates";

interface AdminOverviewData {
  scope: "global" | "user_scoped";
  hasServiceRoleKey: boolean;
  totals: {
    users: number;
    ideas: number;
    scripts: number;
    captions: number;
    calendarPosts: number;
  };
  planBreakdown: {
    free: number;
    creator: number;
    pro: number;
  };
  recentUsage: Array<{
    id: string;
    user_id: string;
    action_type: string;
    platform: string | null;
    credits_used: number;
    created_at: string;
  }>;
  recentFeedback: Array<{
    id: string;
    category: string;
    rating: number;
    page_context: string;
    message: string;
    status: string;
    created_at: string;
  }>;
  recentErrors: Array<{
    id: string;
    route: string;
    error_code: string;
    message: string;
    created_at: string;
  }>;
  recentPaymentIntents: Array<{
    id: string;
    target_plan: string;
    billing_cycle: string;
    amount_inr: number;
    status: string;
    created_at: string;
  }>;
}

export default function AdminOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [forbiddenMessage, setForbiddenMessage] = useState("");
  const [error, setError] = useState("");
  const [data, setData] = useState<AdminOverviewData | null>(null);

  const loadAdminOverview = useCallback(async () => {
    setLoading(true);
    setForbiddenMessage("");
    setError("");
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const body = await res.json();
      if (res.status === 403) {
        setForbiddenMessage(
          body.error || "Admin privileges are required to view this page."
        );
        return;
      }
      if (!res.ok) {
        throw new Error(body.error || "Failed to load admin overview.");
      }
      setData(body as AdminOverviewData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin overview."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadAdminOverview());
  }, [loadAdminOverview]);

  return (
    <AppShell
      title="Admin Usage Overview"
      subtitle="Controlled beta telemetry, plan distribution, feedback, and error logs"
      actions={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void loadAdminOverview()}
          icon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Refresh
        </Button>
      }
    >
      <div className="space-y-6">
        {loading && (
          <LoadingState
            title="Verifying admin access & loading beta metrics..."
            description="Checking server-side admin role."
            cards={4}
          />
        )}

        {!loading && forbiddenMessage && (
          <Card className="border-amber-500/30 bg-amber-500/10 p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-amber-200">
              <ShieldAlert className="h-5 w-5 text-amber-300" />
              <h2 className="text-base font-semibold">Admin Access Required</h2>
            </div>
            <p className="text-sm text-amber-100/90">{forbiddenMessage}</p>
            <p className="text-xs text-amber-200/80">
              To grant yourself beta admin access, set{" "}
              <code>ADMIN_EMAILS=you@example.com</code> in{" "}
              <code>.env.local</code> or run{" "}
              <code>UPDATE public.profiles SET is_admin = true WHERE email = &apos;you@example.com&apos;;</code>{" "}
              in Supabase SQL Editor.
            </p>
          </Card>
        )}

        {!loading && error && (
          <Card className="border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
            {error}
          </Card>
        )}

        {!loading && data && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#171725] px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-[#C4C4D8]">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>
                  Admin verified. Scope:{" "}
                  <strong className="text-white">
                    {data.scope === "global"
                      ? "Global (Service Role Server-Only)"
                      : "User-Scoped RLS (Server admin role key not configured for global totals)"}
                  </strong>
                </span>
              </div>
              <Badge variant={data.hasServiceRoleKey ? "success" : "warning"}>
                {data.hasServiceRoleKey ? "Global Admin Active" : "RLS Mode"}
              </Badge>
            </div>

            {/* Totals Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Card>
                <p className="text-xs text-[#A1A1B5] flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#9E85FF]" /> Users
                </p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {data.totals.users}
                </p>
              </Card>
              <Card>
                <p className="text-xs text-[#A1A1B5]">Saved Ideas</p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {data.totals.ideas}
                </p>
              </Card>
              <Card>
                <p className="text-xs text-[#A1A1B5]">Scripts</p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {data.totals.scripts}
                </p>
              </Card>
              <Card>
                <p className="text-xs text-[#A1A1B5]">Caption Packs</p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {data.totals.captions}
                </p>
              </Card>
              <Card>
                <p className="text-xs text-[#A1A1B5]">Calendar Posts</p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {data.totals.calendarPosts}
                </p>
              </Card>
            </div>

            {/* Plan Distribution */}
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-white mb-3">
                Subscription Plan Distribution
              </h2>
              <div className="flex flex-wrap gap-4 text-sm">
                <Badge variant="neutral">
                  Free: {data.planBreakdown.free}
                </Badge>
                <Badge variant="purple">
                  Creator: {data.planBreakdown.creator}
                </Badge>
                <Badge variant="success">Pro: {data.planBreakdown.pro}</Badge>
              </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Recent Usage Logs */}
              <Card className="space-y-3">
                <h2 className="text-sm font-semibold text-white">
                  Recent AI Usage Logs ({data.recentUsage.length})
                </h2>
                {data.recentUsage.length === 0 ? (
                  <p className="text-xs text-[#7C7C96]">No usage logs yet.</p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {data.recentUsage.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-white truncate">
                            {log.action_type}
                          </p>
                          <p className="text-[11px] text-[#7C7C96]">
                            {log.platform ?? "General"} •{" "}
                            {log.created_at.slice(0, 16).replace("T", " ")}
                          </p>
                        </div>
                        <Badge variant="purple">
                          {log.credits_used} cr
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Recent Error Logs */}
              <Card className="space-y-3">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-300" />
                  Server Error Logs ({data.recentErrors.length})
                </h2>
                {data.recentErrors.length === 0 ? (
                  <p className="text-xs text-emerald-300">
                    No server errors recorded.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {data.recentErrors.map((err) => (
                      <div
                        key={err.id}
                        className="rounded-xl bg-rose-950/20 border border-rose-500/20 p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-rose-200">
                            {err.route}
                          </span>
                          <Badge variant="danger">{err.error_code}</Badge>
                        </div>
                        <p className="text-[#E4E4F2]">{err.message}</p>
                        <p className="text-[11px] text-[#7C7C96]">
                          {err.created_at.slice(0, 16).replace("T", " ")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Beta Feedback + Prepared Payment Intents */}
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-3">
                <h2 className="text-sm font-semibold text-white">
                  Recent User Feedback ({data.recentFeedback.length})
                </h2>
                {data.recentFeedback.length === 0 ? (
                  <p className="text-xs text-[#7C7C96]">No feedback yet.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {data.recentFeedback.map((fb) => (
                      <div
                        key={fb.id}
                        className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <Badge variant="purple">{fb.category}</Badge>
                          <span className="text-amber-300">{fb.rating}★</span>
                        </div>
                        <p className="text-[#E4E4F2]">{fb.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="space-y-3">
                <h2 className="text-sm font-semibold text-white">
                  Prepared Payment Intents ({data.recentPaymentIntents.length})
                </h2>
                {data.recentPaymentIntents.length === 0 ? (
                  <p className="text-xs text-[#7C7C96]">
                    No checkout intents prepared yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {data.recentPaymentIntents.map((intent) => (
                      <div
                        key={intent.id}
                        className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-semibold text-white capitalize">
                            {intent.target_plan} ({intent.billing_cycle})
                          </p>
                          <p className="text-[11px] text-[#7C7C96]">
                            ₹{intent.amount_inr} •{" "}
                            {intent.created_at.slice(0, 16).replace("T", " ")}
                          </p>
                        </div>
                        <Badge variant="warning">{intent.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
