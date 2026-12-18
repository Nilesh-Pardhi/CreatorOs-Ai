"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  FileText,
  Gauge,
  Lightbulb,
  RefreshCw,
  Sparkles,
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
import {
  ACTIVE_IDEA_LANGUAGES,
  INDIAN_LANGUAGE_REGISTRY,
} from "@/lib/languages/registry";
import {
  AsyncViewMode,
  ContentIdea,
  Platform,
} from "@/types/creator";

const PLATFORMS: Platform[] = [
  "Instagram",
  "YouTube",
  "Facebook",
  "LinkedIn",
  "X",
];

const CONTENT_TYPES = [
  "Short-form Video (Reel / Short)",
  "Long-form Video (YouTube)",
  "Carousel / Educational Slides",
  "Story / Behind-the-Scenes",
  "Text Post / Thread",
] as const;

type IdeasTab = "generated" | "saved";

export default function AIIdeasPage() {
  const {
    profile,
    ideas: savedIdeasFromDb,
    ideaQuota,
    isHydrated,
    generateIdeaBatch,
    saveIdeaRecord,
    deleteIdeaRecord,
    loadPreviewSamples,
  } = useWorkspace();

  const defaultLang = ACTIVE_IDEA_LANGUAGES.some(
    (l) => l.label === profile.primaryLanguage
  )
    ? profile.primaryLanguage
    : ACTIVE_IDEA_LANGUAGES[0].label;

  const [niche, setNiche] = useState(
    profile.niche || "Tech & Personal Finance"
  );
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState<Platform>(
    profile.platforms[0] || "Instagram"
  );
  const [targetAudience, setTargetAudience] = useState(
    profile.audience ||
      "Indian college students & young working professionals (18-30)"
  );
  const [language, setLanguage] = useState<string>(defaultLang);
  const [contentType, setContentType] = useState<string>(CONTENT_TYPES[0]);

  const [generatedIdeas, setGeneratedIdeas] = useState<ContentIdea[]>([]);
  const [activeTab, setActiveTab] = useState<IdeasTab>("generated");
  const [filterPlatform, setFilterPlatform] = useState<Platform | "All">("All");

  const [generating, setGenerating] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [apiError, setApiError] = useState("");
  const [viewMode, setViewMode] = useState<AsyncViewMode>("ready");

  const upcomingLanguagesCount = INDIAN_LANGUAGE_REGISTRY.filter(
    (l) => !l.enabledForIdeaGenerator
  ).length;

  async function runGeneration(regenerate: boolean) {
    setApiError("");

    if (niche.trim().length < 2) {
      setApiError("Please enter your creator niche (at least 2 characters).");
      return;
    }
    if (topic.trim().length < 3) {
      setApiError("Please enter a topic (at least 3 characters).");
      return;
    }
    if (targetAudience.trim().length < 3) {
      setApiError(
        "Please describe your target audience (at least 3 characters)."
      );
      return;
    }

    setGenerating(true);
    setViewMode("loading");
    setActiveTab("generated");

    try {
      const result = await generateIdeaBatch({
        niche: niche.trim(),
        topic: topic.trim(),
        platform,
        targetAudience: targetAudience.trim(),
        language,
        contentType,
        regenerate,
        previousTitles: regenerate
          ? generatedIdeas.map((item) => item.title)
          : [],
      });

      setGeneratedIdeas(result.ideas);
      setViewMode("ready");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to generate ideas with Gemini.";
      setApiError(message);
      setViewMode("error");
    } finally {
      setGenerating(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runGeneration(false);
  }

  async function handleSaveIdea(idea: ContentIdea) {
    if (idea.isSaved) return;
    setApiError("");
    setSavingId(idea.id);
    try {
      const saved = await saveIdeaRecord(idea);
      setGeneratedIdeas((prev) =>
        prev.map((item) =>
          item.id === idea.id
            ? { ...item, id: saved.id, isSaved: true }
            : item
        )
      );
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : "Failed to save idea to Supabase."
      );
    } finally {
      setSavingId(null);
    }
  }

  async function handleDeleteIdea(idea: ContentIdea) {
    setApiError("");
    setDeletingId(idea.id);
    try {
      if (idea.id.startsWith("draft-")) {
        setGeneratedIdeas((prev) => prev.filter((item) => item.id !== idea.id));
      } else {
        await deleteIdeaRecord(idea.id);
        setGeneratedIdeas((prev) => prev.filter((item) => item.id !== idea.id));
      }
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : "Failed to delete idea."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function handleCopyIdea(idea: ContentIdea) {
    const formatted = [
      `Title: ${idea.title}`,
      `Platform: ${idea.platform}`,
      `Format: ${idea.format}`,
      `Language: ${idea.language}`,
      `Target Audience: ${idea.targetAudience}`,
      `Hook: ${idea.hook}`,
      `Description: ${idea.description}`,
    ].join("\n");

    navigator.clipboard?.writeText(formatted);
    setCopiedId(idea.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  const displayedListRaw =
    activeTab === "generated" ? generatedIdeas : savedIdeasFromDb;
  const displayedList =
    filterPlatform === "All"
      ? displayedListRaw
      : displayedListRaw.filter((item) => item.platform === filterPlatform);

  const effectiveMode: AsyncViewMode = !isHydrated
    ? "loading"
    : viewMode === "ready" && displayedList.length === 0
    ? "empty"
    : viewMode;

  return (
    <AppShell
      title="AI Ideas Studio"
      subtitle="Generate 10 tailored Indian creator ideas powered by Gemini on the server"
      actions={<PreviewStateSwitcher value={viewMode} onChange={setViewMode} />}
    >
      <div className="space-y-6">
        {/* Quota & Security Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#171725] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#C4C4D8]">
            <span className="inline-flex items-center gap-1.5 font-medium text-white">
              <Gauge className="h-4 w-4 text-[#9E85FF]" />
              Generation Quota:
            </span>
            {ideaQuota ? (
              <>
                <Badge variant="purple" className="capitalize">
                  {ideaQuota.planTier.replace("_", " ")} Plan
                </Badge>
                <span>
                  Today:{" "}
                  <strong className="text-white">
                    {ideaQuota.remainingToday}
                  </strong>
                  /{ideaQuota.dailyLimit} batches left
                </span>
                <span>
                  Month:{" "}
                  <strong className="text-white">
                    {ideaQuota.remainingThisMonth}
                  </strong>
                  /{ideaQuota.monthlyLimit} batches left
                </span>
              </>
            ) : (
              <span>Quota updates when signed in to Supabase.</span>
            )}
          </div>
          <Badge variant="neutral">Server-Side Gemini API</Badge>
        </div>

        {/* Input Form */}
        <Card className="border-[#7957F5]/30">
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#9E85FF]" />
                <h2 className="text-sm font-semibold text-white">
                  Generate 10 Content Ideas
                </h2>
              </div>
              <span className="text-[11px] text-[#A1A1B5]">
                Hindi, English & Marathi active (+{upcomingLanguagesCount} Indian
                languages ready in registry)
              </span>
            </div>

            {apiError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
                <span>{apiError}</span>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-12">
              <div className="md:col-span-4">
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Creator Niche
                </label>
                <input
                  type="text"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  placeholder="e.g. Tech & Personal Finance"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                />
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Topic
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. UPI safety tips, Budget creator gear, Mutual funds for beginners"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Platform
                </label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as Platform)}
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Target Audience
                </label>
                <input
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="e.g. Indian college students & young earners (18-28)"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Preferred Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                >
                  {ACTIVE_IDEA_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.label}>
                      {lang.label} ({lang.nativeName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Content Type
                </label>
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                >
                  {CONTENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#A1A1B5]">
                Calls <code>POST /api/ideas</code> on the server. Each batch
                generates 10 structured ideas and logs usage.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                {generatedIdeas.length > 0 && (
                  <Button
                    type="button"
                    variant="secondary"
                    loading={generating}
                    onClick={() => void runGeneration(true)}
                    icon={<RefreshCw className="h-4 w-4" />}
                  >
                    Regenerate 10 Ideas
                  </Button>
                )}

                <Button
                  type="submit"
                  loading={generating}
                  icon={<Lightbulb className="h-4 w-4" />}
                >
                  {generating ? "Generating 10 Ideas..." : "Generate 10 Ideas"}
                </Button>
              </div>
            </div>
          </form>
        </Card>

        {/* View Tabs + Platform Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-white/10 bg-[#171725] p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab("generated");
                setViewMode("ready");
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "generated"
                  ? "bg-[#7957F5] text-white"
                  : "text-[#A1A1B5] hover:text-white"
              }`}
            >
              Generated Ideas ({generatedIdeas.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("saved");
                setViewMode("ready");
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "saved"
                  ? "bg-[#7957F5] text-white"
                  : "text-[#A1A1B5] hover:text-white"
              }`}
            >
              Saved Ideas ({savedIdeasFromDb.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["All", ...PLATFORMS] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setFilterPlatform(p);
                  setViewMode("ready");
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  filterPlatform === p
                    ? "bg-[#7957F5] text-white"
                    : "bg-[#171725] border border-white/10 text-[#A1A1B5] hover:text-white"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Results / Async States */}
        {effectiveMode === "loading" && (
          <LoadingState
            title="Generating 10 creator ideas with Gemini..."
            description="Crafting titles, descriptions, target audience angles, hooks, and formats."
            cards={4}
          />
        )}

        {effectiveMode === "error" && (
          <ErrorState
            title="Idea generation failed"
            description={
              apiError ||
              "Unable to generate ideas right now. Please check server AI configuration or try again."
            }
            onRetry={() => {
              setApiError("");
              setViewMode("ready");
            }}
          />
        )}

        {effectiveMode === "empty" && (
          <EmptyState
            title={
              activeTab === "generated"
                ? "Generate your next 10 AI content ideas"
                : "No saved ideas in your library yet"
            }
            description={
              activeTab === "generated"
                ? "Fill in your niche, topic, audience, language, and content type above to generate 10 ideas with Gemini."
                : "Click 'Save Idea' on any generated idea to store it permanently in Supabase."
            }
            actionLabel={
              activeTab === "saved" ? "Load UI Preview Samples" : undefined
            }
            onAction={
              activeTab === "saved"
                ? () => {
                    loadPreviewSamples();
                    setViewMode("ready");
                  }
                : undefined
            }
            secondaryLabel={
              activeTab === "generated" && savedIdeasFromDb.length > 0
                ? `View Saved Ideas (${savedIdeasFromDb.length})`
                : undefined
            }
            onSecondaryAction={
              activeTab === "generated" && savedIdeasFromDb.length > 0
                ? () => {
                    setActiveTab("saved");
                    setViewMode("ready");
                  }
                : undefined
            }
            icon={<Lightbulb className="h-6 w-6" />}
          />
        )}

        {effectiveMode === "ready" && (
          <div className="grid gap-4 md:grid-cols-2">
            {displayedList.map((idea, index) => (
              <Card
                key={idea.id}
                hover
                className="flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#7957F5]/20 text-xs font-bold text-[#C3B3FF]">
                        {index + 1}
                      </span>
                      <PlatformBadge platform={idea.platform} />
                      <Badge variant="purple">{idea.format}</Badge>
                      <Badge variant="neutral">{idea.language}</Badge>
                    </div>
                    {idea.isPreviewSample && (
                      <Badge variant="preview">UI Preview</Badge>
                    )}
                  </div>

                  <h3 className="text-base font-semibold text-white leading-snug">
                    {idea.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-[#C4C4D8] leading-relaxed">
                    {idea.description || idea.angle}
                  </p>

                  <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E85FF]">
                      Suggested Hook
                    </p>
                    <p className="mt-1 text-sm text-white">{idea.hook}</p>
                  </div>

                  <div className="text-xs text-[#A1A1B5]">
                    <span className="font-medium text-white">
                      Target Audience:
                    </span>{" "}
                    {idea.targetAudience}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/scripts?topic=${encodeURIComponent(idea.title)}`}
                    >
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<FileText className="h-3.5 w-3.5" />}
                      >
                        Script
                      </Button>
                    </Link>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopyIdea(idea)}
                      icon={
                        copiedId === idea.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )
                      }
                    >
                      {copiedId === idea.id ? "Copied" : "Copy"}
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    {!idea.isSaved ? (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={savingId === idea.id}
                        onClick={() => void handleSaveIdea(idea)}
                        icon={<Bookmark className="h-3.5 w-3.5" />}
                      >
                        Save Idea
                      </Button>
                    ) : (
                      <Badge variant="success">
                        <Check className="h-3 w-3" /> Saved
                      </Badge>
                    )}

                    <button
                      type="button"
                      aria-label="Delete idea"
                      disabled={deletingId === idea.id}
                      onClick={() => void handleDeleteIdea(idea)}
                      className="rounded-lg border border-white/10 p-1.5 text-[#A1A1B5] hover:border-rose-500/40 hover:text-rose-300 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
