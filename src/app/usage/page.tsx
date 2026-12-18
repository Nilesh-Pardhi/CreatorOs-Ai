"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, Gauge, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui/AsyncStates";
import {
  CaptionUsageQuota,
  CreditQuotaSummary,
  IdeaUsageQuota,
  ScriptUsageQuota,
  UsageHistoryItem,
} from "@/types/creator";

const ACTION_LABELS: Record<string, string> = {
  idea_batch_generated: "AI Ideas (10-idea batch)",
  idea_saved: "Idea Saved",
  script_generated: "AI Script Generated",
  script_transformed: "Script Transform (Translate / Rewrite / Tone)",
  script_saved: "Script Saved",
  caption_generated: "AI Caption & Hashtag Pack",
  caption_saved: "Caption Saved",
  calendar_planned: "Calendar Post Planned",
  preferences_saved: "Preferences Updated",
};

export default function UsageHistoryPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [credits, setCredits] = useState<CreditQuotaSummary | null>(null);
  const [ideaQuota, setIdeaQuota] = useState<IdeaUsageQuota | null>(null);
  const [scriptQuota, setScriptQuota] = useState<ScriptUsageQuota | null>(null);
  const [captionQuota, setCaptionQuota] = useState<CaptionUsageQuota | null>(
    null
  );
  const [history, setHistory] = useState<UsageHistoryItem[]>([]);

  const loadUsage = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/usage", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to fetch usage history.");
      }

      setCredits(data.credits ?? null);
      setIdeaQuota(data.ideaQuota ?? null);
      setScriptQuota(data.scriptQuota ?? null);
      setCaptionQuota(data.captionQuota ?? null);
      setHistory(
        (data.history ?? []).map((row: Record<string, unknown>) => ({
          id: String(row.id),
          actionType: String(row.action_type),
          platform: row.platform ? String(row.platform) : null,
          creditsUsed: Number(row.credits_used ?? 0),
          metadata: (row.metadata as Record<string, unknown>) ?? {},
          createdAt: String(row.created_at ?? "")
            .slice(0, 19)
            .replace("T", " "),
        }))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load usage history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadUsage());
  }, [loadUsage]);

  const monthlyPct = credits
    ? Math.min(
        100,
        Math.round(
          (credits.monthlyCreditsUsed /
            Math.max(1, credits.monthlyCreditsLimit)) *
            100
        )
      )
    : 0;

  const dailyPct = credits
    ? Math.min(
        100,
        Math.round(
          (credits.dailyCreditsUsed / Math.max(1, credits.dailyCreditsLimit)) *
            100
        )
      )
    : 0;

  return (
    <AppShell
      title="Usage & AI Credits"
      subtitle="Track your monthly AI generation credits, daily caps, and activity history"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadUsage()}
            icon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
          <Link href="/upgrade">
            <Button size="sm" icon={<ArrowUpRight className="h-3.5 w-3.5" />}>
              Upgrade Plan
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {loading && (
          <LoadingState
            title="Loading usage history & credits..."
            description="Reading your server-side usage_logs from Supabase."
            cards={3}
          />
        )}

        {!loading && error && (
          <ErrorState
            title="Could not load usage data"
            description={error}
            onRetry={() => void loadUsage()}
          />
        )}

        {!loading && !error && credits && (
          <>
            {/* Credit Meter Cards */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#A1A1B5] flex items-center gap-1.5">
                    <Gauge className="h-4 w-4 text-[#9E85FF]" />
                    Monthly AI Credits ({credits.planName} Plan)
                  </span>
                  <Badge variant="purple">
                    {credits.remainingCreditsThisMonth} left
                  </Badge>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-white">
                    {credits.monthlyCreditsUsed} / {credits.monthlyCreditsLimit}
                  </span>
                  <span className="text-xs text-[#A1A1B5]">{monthlyPct}% used</span>
                </div>

                <div className="h-2.5 w-full rounded-full bg-[#0B0B12] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#7957F5] transition-all"
                    style={{ width: `${monthlyPct}%` }}
                  />
                </div>
              </Card>

              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#A1A1B5] flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-emerald-400" />
                    Daily Safety Cap (UTC Day)
                  </span>
                  <Badge variant="success">
                    {credits.remainingCreditsToday} left today
                  </Badge>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-white">
                    {credits.dailyCreditsUsed} / {credits.dailyCreditsLimit}
                  </span>
                  <span className="text-xs text-[#A1A1B5]">{dailyPct}% used</span>
                </div>

                <div className="h-2.5 w-full rounded-full bg-[#0B0B12] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all"
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>
              </Card>
            </div>

            {/* Per-Feature Quota & Credit Cost Guide */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card className="space-y-1.5">
                <p className="text-xs text-[#A1A1B5]">AI Idea Batches (3 credits)</p>
                <p className="text-xl font-bold text-white">
                  {ideaQuota?.monthlyUsed ?? 0} / {ideaQuota?.monthlyLimit ?? 0}
                </p>
                <p className="text-[11px] text-[#7C7C96]">
                  {ideaQuota?.remainingToday ?? 0} batches remaining today
                </p>
              </Card>

              <Card className="space-y-1.5">
                <p className="text-xs text-[#A1A1B5]">
                  Scripts & Transforms (2 / 1 credits)
                </p>
                <p className="text-xl font-bold text-white">
                  {scriptQuota?.monthlyUsed ?? 0} /{" "}
                  {scriptQuota?.monthlyLimit ?? 0}
                </p>
                <p className="text-[11px] text-[#7C7C96]">
                  {scriptQuota?.remainingToday ?? 0} runs remaining today
                </p>
              </Card>

              <Card className="space-y-1.5">
                <p className="text-xs text-[#A1A1B5]">
                  Caption Packs (1 credit)
                </p>
                <p className="text-xl font-bold text-white">
                  {captionQuota?.monthlyUsed ?? 0} /{" "}
                  {captionQuota?.monthlyLimit ?? 0}
                </p>
                <p className="text-[11px] text-[#7C7C96]">
                  {captionQuota?.remainingToday ?? 0} packs remaining today
                </p>
              </Card>
            </div>

            {/* Usage History Table */}
            <Card className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Recent Usage History
                </h2>
                <p className="text-xs text-[#A1A1B5]">
                  Latest 50 logged actions in your account (UTC timestamps).
                </p>
              </div>

              {history.length === 0 ? (
                <EmptyState
                  title="No usage history recorded yet"
                  description="Generate ideas, scripts, or captions to see your credit usage history here."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-[#A1A1B5]">
                        <th className="py-2 pr-4">Action</th>
                        <th className="py-2 pr-4">Platform</th>
                        <th className="py-2 pr-4">Credits</th>
                        <th className="py-2">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {history.map((item) => (
                        <tr key={item.id} className="text-[#E4E4F2]">
                          <td className="py-2.5 pr-4 font-medium">
                            {ACTION_LABELS[item.actionType] ?? item.actionType}
                          </td>
                          <td className="py-2.5 pr-4 text-[#A1A1B5]">
                            {item.platform ?? "—"}
                          </td>
                          <td className="py-2.5 pr-4">
                            {item.creditsUsed > 0 ? (
                              <Badge variant="purple">
                                -{item.creditsUsed} credits
                              </Badge>
                            ) : (
                              <span className="text-[#7C7C96]">0</span>
                            )}
                          </td>
                          <td className="py-2.5 text-[#A1A1B5]">
                            {item.createdAt}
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
