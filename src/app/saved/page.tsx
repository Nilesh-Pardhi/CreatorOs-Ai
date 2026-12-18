"use client";

import React, { useState } from "react";
import {
  Bookmark,
  Check,
  Copy,
  Search,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PlatformBadge } from "@/components/ui/PlatformBadge";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui/AsyncStates";
import { PreviewStateSwitcher } from "@/components/ui/PreviewStateSwitcher";
import { useWorkspace } from "@/context/WorkspaceContext";
import { AsyncViewMode, ContentCategory } from "@/types/creator";

export default function SavedContentPage() {
  const { savedItems, toggleSavedItem, loadPreviewSamples } = useWorkspace();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ContentCategory | "all">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<AsyncViewMode>("ready");

  const filtered = savedItems.filter((item) => {
    const matchesCategory = category === "all" || item.category === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.fullText.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q));
    return matchesCategory && matchesQuery;
  });

  function handleCopy(id: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  const effectiveMode: AsyncViewMode =
    viewMode === "ready" && filtered.length === 0 ? "empty" : viewMode;

  return (
    <AppShell
      title="Saved Content"
      subtitle="Your personal vault of reusable hooks, scripts, and captions"
      actions={<PreviewStateSwitcher value={viewMode} onChange={setViewMode} />}
    >
      <div className="space-y-6">
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#7C7C96] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setViewMode("ready");
                }}
                placeholder="Search saved ideas, scripts, or tags..."
                className="w-full rounded-xl border border-white/10 bg-[#0B0B12] pl-10 pr-3.5 py-2 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "idea", label: "Ideas" },
                  { id: "script", label: "Scripts" },
                  { id: "caption", label: "Captions" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCategory(tab.id);
                    setViewMode("ready");
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    category === tab.id
                      ? "bg-[#7957F5] text-white"
                      : "bg-[#0B0B12] border border-white/10 text-[#A1A1B5] hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {effectiveMode === "loading" && (
          <LoadingState
            title="Loading Saved Vault..."
            description="Retrieving your bookmarked hooks and scripts."
            cards={3}
          />
        )}

        {effectiveMode === "error" && (
          <ErrorState
            title="Could not load Saved Content"
            description="Simulated library error state. Click Try Again to restore."
            onRetry={() => setViewMode("ready")}
          />
        )}

        {effectiveMode === "empty" && (
          <EmptyState
            title={
              query
                ? "No saved items match your search"
                : "Your Saved Content vault is empty"
            }
            description={
              query
                ? "Try clearing your search filter or switching category tabs."
                : "Bookmark items from AI Ideas, Script Generator, or Caption Generator, or load sample previews."
            }
            actionLabel={query ? "Clear Search" : "Load Preview Samples"}
            onAction={() => {
              if (query) {
                setQuery("");
                setCategory("all");
              } else {
                loadPreviewSamples();
              }
              setViewMode("ready");
            }}
            icon={<Bookmark className="h-6 w-6" />}
          />
        )}

        {effectiveMode === "ready" && (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((item) => {
              const isExpanded = expandedId === item.id;
              return (
                <Card
                  key={item.id}
                  hover
                  className="flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <PlatformBadge platform={item.platform} />
                        <Badge variant="purple" className="capitalize">
                          {item.category}
                        </Badge>
                        <Badge variant="neutral">{item.language}</Badge>
                        {item.isPreviewSample && (
                          <Badge variant="preview">UI Preview</Badge>
                        )}
                      </div>
                      <span className="text-[11px] text-[#7C7C96]">
                        {item.savedAt}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-white">
                      {item.title}
                    </h3>

                    <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3.5 text-xs sm:text-sm text-[#D1D1E3] whitespace-pre-line">
                      {isExpanded ? item.fullText : item.previewText}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-[#1F1F32] px-2 py-0.5 text-[11px] text-[#B4B4CA]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : item.id)
                      }
                      className="text-xs font-medium text-[#9E85FF] hover:text-white cursor-pointer"
                    >
                      {isExpanded ? "Collapse full text" : "View full text"}
                    </button>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleCopy(item.id, item.fullText)}
                        icon={
                          copiedId === item.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )
                        }
                      >
                        {copiedId === item.id ? "Copied" : "Copy"}
                      </Button>

                      <button
                        type="button"
                        aria-label="Remove from saved"
                        onClick={() => {
                          void toggleSavedItem(
                            item.category,
                            item.sourceId,
                            false
                          );
                        }}
                        className="rounded-lg border border-white/10 p-1.5 text-[#A1A1B5] hover:border-rose-500/40 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
