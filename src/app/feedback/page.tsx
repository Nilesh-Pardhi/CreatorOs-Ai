"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  MessageSquareHeart,
  Send,
  Star,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, LoadingState } from "@/components/ui/AsyncStates";
import { FeedbackItem } from "@/types/creator";

const CATEGORIES = [
  "Bug",
  "Feature Request",
  "AI Quality",
  "UX",
  "Pricing",
  "Other",
] as const;

const PAGE_AREAS = [
  "/dashboard",
  "/ideas",
  "/scripts",
  "/captions",
  "/calendar",
  "/upgrade",
  "/settings",
];

export default function FeedbackPage() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("AI Quality");
  const [rating, setRating] = useState(5);
  const [pageContext, setPageContext] = useState("/ideas");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadFeedback = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/feedback", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to load your feedback.");
      }

      setItems(
        (data.feedback ?? []).map((row: Record<string, unknown>) => ({
          id: String(row.id),
          category: String(row.category),
          rating: Number(row.rating),
          pageContext: String(row.page_context),
          message: String(row.message),
          status: String(row.status ?? "open"),
          createdAt: String(row.created_at ?? "").slice(0, 10),
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load feedback.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadFeedback());
  }, [loadFeedback]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (message.trim().length < 10) {
      setError("Please share at least 10 characters of detailed feedback.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          rating,
          pageContext,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit feedback.");
      }

      setMessage("");
      setSuccess("Thank you! Your beta feedback has been saved to Supabase.");
      await loadFeedback();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit feedback."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="Beta Feedback"
      subtitle="Help shape CreatorOS AI during our controlled India beta launch"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card className="border-[#7957F5]/30">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <MessageSquareHeart className="h-4 w-4 text-[#9E85FF]" />
                  Share Beta Feedback
                </h2>
                <Badge variant="purple">Saved to Supabase</Badge>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-300" />
                  <span>{success}</span>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as (typeof CATEGORIES)[number])
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Area / Page
                  </label>
                  <select
                    value={pageContext}
                    onChange={(e) => setPageContext(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  >
                    {PAGE_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C4C4D8] mb-2">
                  Experience Rating ({rating}/5)
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} stars`}
                      onClick={() => setRating(star)}
                      className={`rounded-xl border p-2 transition-colors cursor-pointer ${
                        star <= rating
                          ? "border-amber-400/50 bg-amber-500/15 text-amber-300"
                          : "border-white/10 bg-[#0B0B12] text-[#6B6B85]"
                      }`}
                    >
                      <Star className="h-4 w-4 fill-current" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Your Feedback
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what worked well, what felt confusing, or which Indian creator workflow you need next..."
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                loading={submitting}
                className="w-full"
                icon={<Send className="h-4 w-4" />}
              >
                {submitting ? "Submitting..." : "Submit Feedback"}
              </Button>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-sm font-semibold text-white">
            Your Submitted Feedback ({items.length})
          </h2>

          {loadingList ? (
            <LoadingState
              title="Loading your submitted feedback..."
              description="Fetching from Supabase user_feedback."
              cards={2}
            />
          ) : items.length === 0 ? (
            <EmptyState
              title="No feedback submitted yet"
              description="Use the form on the left to share bugs, AI quality notes, or feature requests."
              icon={<MessageSquareHeart className="h-6 w-6" />}
            />
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <Card key={item.id} className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="purple">{item.category}</Badge>
                      <Badge variant="neutral">{item.pageContext}</Badge>
                      <Badge variant="warning">{item.rating}★</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="success">{item.status}</Badge>
                      <span className="text-[11px] text-[#7C7C96]">
                        {item.createdAt}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-[#E4E4F2] whitespace-pre-line">
                    {item.message}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
