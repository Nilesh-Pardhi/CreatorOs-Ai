"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Info, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { RecentContentList } from "@/components/dashboard/RecentContentList";
import { CalendarPreview } from "@/components/dashboard/CalendarPreview";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui/AsyncStates";
import { PreviewStateSwitcher } from "@/components/ui/PreviewStateSwitcher";
import { Button } from "@/components/ui/Button";
import { useWorkspace } from "@/context/WorkspaceContext";
import { AsyncViewMode } from "@/types/creator";

export default function DashboardPage() {
  const {
    profile,
    ideas,
    scripts,
    captions,
    calendarPosts,
    savedItems,
    isPreviewMode,
    isHydrated,
    workspaceError,
    refreshWorkspace,
    loadPreviewSamples,
  } = useWorkspace();

  const router = useRouter();
  const [viewMode, setViewMode] = useState<AsyncViewMode>("ready");

  const effectiveMode: AsyncViewMode = !isHydrated
    ? "loading"
    : workspaceError && viewMode === "ready"
    ? "error"
    : viewMode;

  return (
    <AppShell
      title={`Namaste, ${profile.name.split(" ")[0]} 👋`}
      subtitle={`${profile.niche} • ${profile.primaryLanguage} • ${profile.postingFrequency}`}
      actions={
        <Link href="/ideas">
          <Button size="sm" icon={<Plus className="h-4 w-4" />}>
            New Content
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Transparent UI Preview Notice + State Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#171725] px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs text-[#C4C4D8]">
            <Info className="h-4 w-4 shrink-0 text-[#9E85FF]" />
            <span>
              Dashboard metrics reflect items stored in your local workspace
              {isPreviewMode
                ? " (currently includes clearly labelled UI preview samples)."
                : "."}
            </span>
          </div>
          <PreviewStateSwitcher value={viewMode} onChange={setViewMode} />
        </div>

        {effectiveMode === "loading" && (
          <LoadingState
            title="Loading CreatorOS dashboard..."
            description="Syncing your workspace ideas, scripts, and upcoming IST schedule."
            cards={4}
          />
        )}

        {effectiveMode === "error" && (
          <ErrorState
            title="Could not refresh dashboard summary"
            description={
              workspaceError ||
              "This is a simulated error state preview. Click Try Again to return to your workspace."
            }
            onRetry={() => {
              setViewMode("ready");
              void refreshWorkspace();
            }}
          />
        )}

        {effectiveMode === "empty" && (
          <EmptyState
            title="Your workspace is ready for your first post"
            description="Generate your first Hinglish or English idea, draft a script, or load sample Indian creator previews to explore."
            actionLabel="Generate AI Ideas"
            onAction={() => {
              router.push("/ideas");
            }}
            secondaryLabel="Load Preview Samples"
            onSecondaryAction={() => {
              loadPreviewSamples();
              setViewMode("ready");
            }}
          />
        )}

        {effectiveMode === "ready" && (
          <>
            <StatsCards
              ideasCount={ideas.length}
              scriptsCount={scripts.length}
              captionsCount={captions.length}
              scheduledCount={calendarPosts.length}
              savedCount={savedItems.length}
              isPreviewMode={isPreviewMode}
            />

            <QuickActions />

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <RecentContentList
                  ideas={ideas}
                  scripts={scripts}
                  captions={captions}
                />
              </div>
              <div className="lg:col-span-5">
                <CalendarPreview posts={calendarPosts} />
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
