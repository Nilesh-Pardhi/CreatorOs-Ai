"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  Edit3,
  Gauge,
  Hash,
  Info,
  MessageSquareQuote,
  RefreshCw,
  Save,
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
import { ACTIVE_IDEA_LANGUAGES } from "@/lib/languages/registry";
import {
  AsyncViewMode,
  GeneratedCaption,
  Platform,
} from "@/types/creator";

const PLATFORMS: Platform[] = [
  "Instagram",
  "YouTube",
  "Facebook",
  "LinkedIn",
  "X",
];

const TONES = [
  "Warm & Conversational",
  "Punchy & Short",
  "Insightful",
  "Storytelling",
  "Educational & Clear",
  "Professional",
];

type CaptionTab = "studio" | "saved";

export default function CaptionGeneratorPage() {
  const {
    profile,
    captions: savedCaptionsFromDb,
    captionQuota,
    isHydrated,
    generateCaptionPack,
    saveCaptionRecord,
    deleteCaptionRecord,
    loadPreviewSamples,
  } = useWorkspace();

  const defaultLang = ACTIVE_IDEA_LANGUAGES.some(
    (l) => l.label === profile.primaryLanguage
  )
    ? profile.primaryLanguage
    : ACTIVE_IDEA_LANGUAGES[0].label;

  // 6 Input Fields
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState<Platform>("Instagram");
  const [language, setLanguage] = useState<string>(defaultLang);
  const [tone, setTone] = useState("Warm & Conversational");
  const [audience, setAudience] = useState(
    profile.audience ||
      "Indian college students & young working professionals (18-30)"
  );
  const [keywords, setKeywords] = useState("");

  // Active pack + studio state
  const [activePack, setActivePack] = useState<GeneratedCaption | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<CaptionTab>("studio");

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [apiError, setApiError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [viewMode, setViewMode] = useState<AsyncViewMode>("ready");

  async function runGeneration(regenerate: boolean) {
    setApiError("");
    setSaveSuccess(false);

    if (topic.trim().length < 3) {
      setApiError("Enter a post topic (at least 3 characters).");
      return;
    }
    if (audience.trim().length < 3) {
      setApiError("Describe your target audience (at least 3 characters).");
      return;
    }

    setGenerating(true);
    setViewMode("loading");
    setActiveTab("studio");
    setIsEditing(false);

    try {
      const result = await generateCaptionPack({
        topic: topic.trim(),
        platform,
        language,
        tone,
        audience: audience.trim(),
        keywords: keywords.trim(),
        regenerate,
        previousVariations: regenerate ? activePack?.captionVariations ?? [] : [],
      });
      setActivePack(result.caption);
      setViewMode("ready");
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Failed to generate captions with Gemini."
      );
      setViewMode("error");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSavePack(pack: GeneratedCaption) {
    setApiError("");
    setSaveSuccess(false);
    setSaving(true);
    try {
      const saved = await saveCaptionRecord(pack);
      setActivePack(saved);
      setIsEditing(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2200);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Failed to save caption pack to Supabase."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePack(id: string) {
    setApiError("");
    try {
      await deleteCaptionRecord(id);
      if (activePack?.id === id) {
        setActivePack(null);
      }
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : "Failed to delete caption pack."
      );
    }
  }

  function handleCopy(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  }

  const effectiveMode: AsyncViewMode = !isHydrated
    ? "loading"
    : viewMode === "ready" &&
      ((activeTab === "studio" && !activePack) ||
        (activeTab === "saved" && savedCaptionsFromDb.length === 0))
    ? "empty"
    : viewMode;

  return (
    <AppShell
      title="Caption & Hashtag Studio"
      subtitle="Generate 3 caption variations, relevant hashtags, CTA, and YouTube metadata"
      actions={<PreviewStateSwitcher value={viewMode} onChange={setViewMode} />}
    >
      <div className="space-y-6">
        {/* Usage Quota + Honesty Policy Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#171725] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#C4C4D8]">
            <span className="inline-flex items-center gap-1.5 font-medium text-white">
              <Gauge className="h-4 w-4 text-[#9E85FF]" />
              Caption Quota:
            </span>
            {captionQuota ? (
              <>
                <Badge variant="purple" className="capitalize">
                  {captionQuota.planTier.replace("_", " ")} Plan
                </Badge>
                <span>
                  Today:{" "}
                  <strong className="text-white">
                    {captionQuota.remainingToday}
                  </strong>
                  /{captionQuota.dailyLimit} left
                </span>
                <span>
                  Month:{" "}
                  <strong className="text-white">
                    {captionQuota.remainingThisMonth}
                  </strong>
                  /{captionQuota.monthlyLimit} left
                </span>
              </>
            ) : (
              <span>Sign in to track daily and monthly caption limits.</span>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A1A1B5]">
            <Info className="h-3.5 w-3.5 text-[#9E85FF]" />
            Relevance-first hashtags — no fake viral or reach guarantees
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Panel: 6 Inputs */}
          <div className="lg:col-span-4">
            <Card className="border-[#7957F5]/30 lg:sticky lg:top-24">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runGeneration(false);
                }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#9E85FF]" />
                    Caption Brief
                  </h2>
                  <Badge variant="purple">Server Gemini API</Badge>
                </div>

                {apiError && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
                    <span>{apiError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Post Topic
                  </label>
                  <textarea
                    rows={3}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Behind-the-scenes of shooting my first Reel using window light and a ₹799 mic"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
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

                  <div>
                    <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                      Language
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
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Tone
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  >
                    {TONES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Audience
                  </label>
                  <input
                    type="text"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    placeholder="e.g. Beginner Indian YouTubers & students"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Keywords (Comma-separated)
                  </label>
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="e.g. budget mic, home studio, reels tips India"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                  />
                </div>

                <Button
                  type="submit"
                  loading={generating}
                  className="w-full"
                  icon={<MessageSquareQuote className="h-4 w-4" />}
                >
                  {generating
                    ? "Generating Captions..."
                    : "Generate Captions & Tags"}
                </Button>
              </form>
            </Card>
          </div>

          {/* Right Panel: Studio Output + Saved Captions */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-white/10 bg-[#171725] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("studio");
                    setViewMode("ready");
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    activeTab === "studio"
                      ? "bg-[#7957F5] text-white"
                      : "text-[#A1A1B5] hover:text-white"
                  }`}
                >
                  Active Caption Pack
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
                  Saved Captions ({savedCaptionsFromDb.length})
                </button>
              </div>

              {saveSuccess && (
                <Badge variant="success">
                  <Check className="h-3 w-3" /> Saved to Supabase
                </Badge>
              )}
            </div>

            {effectiveMode === "loading" && (
              <LoadingState
                title="Generating 3 caption variations & YouTube metadata..."
                description="Writing natural copy, CTA, and topic-relevant hashtags."
                cards={2}
              />
            )}

            {effectiveMode === "error" && (
              <ErrorState
                title="Caption generation failed"
                description={
                  apiError ||
                  "Unable to generate captions right now. Please check server AI configuration or try again."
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
                  activeTab === "studio"
                    ? "Generate 3 tailored captions + YouTube SEO pack"
                    : "No saved caption packs yet"
                }
                description={
                  activeTab === "studio"
                    ? "Fill out your Post Topic, Platform, Language, Tone, Audience, and Keywords on the left."
                    : "Generate a caption pack in the Studio and click Save to store it in Supabase."
                }
                actionLabel={
                  activeTab === "studio" && savedCaptionsFromDb.length > 0
                    ? `View Saved (${savedCaptionsFromDb.length})`
                    : "Load Preview Samples"
                }
                onAction={() => {
                  if (
                    activeTab === "studio" &&
                    savedCaptionsFromDb.length > 0
                  ) {
                    setActiveTab("saved");
                  } else {
                    loadPreviewSamples();
                    setActiveTab("saved");
                  }
                  setViewMode("ready");
                }}
                icon={<MessageSquareQuote className="h-6 w-6" />}
              />
            )}

            {/* Active Studio Output */}
            {effectiveMode === "ready" &&
              activeTab === "studio" &&
              activePack && (
                <div className="space-y-4">
                  {/* Toolbar */}
                  <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <PlatformBadge platform={activePack.platform} />
                        <Badge variant="neutral">{activePack.language}</Badge>
                        <Badge variant="purple">{activePack.tone}</Badge>
                      </div>
                      <h3 className="text-base font-semibold text-white truncate">
                        {activePack.topic}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={generating}
                        onClick={() => void runGeneration(true)}
                        icon={<RefreshCw className="h-3.5 w-3.5" />}
                      >
                        Regenerate
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setIsEditing((prev) => !prev)}
                        icon={<Edit3 className="h-3.5 w-3.5" />}
                      >
                        {isEditing ? "Done Editing" : "Edit"}
                      </Button>

                      <Button
                        variant="primary"
                        size="sm"
                        loading={saving}
                        onClick={() => void handleSavePack(activePack)}
                        icon={<Save className="h-3.5 w-3.5" />}
                      >
                        {activePack.isSaved ? "Saved" : "Save"}
                      </Button>

                      <button
                        type="button"
                        aria-label="Delete caption pack"
                        onClick={() => void handleDeletePack(activePack.id)}
                        className="rounded-lg border border-white/10 p-1.5 text-[#A1A1B5] hover:border-rose-500/40 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </Card>

                  {/* 3 Caption Variations */}
                  <Card className="space-y-3">
                    <h4 className="text-sm font-semibold text-white">
                      3 Caption Variations
                    </h4>
                    <div className="space-y-3">
                      {activePack.captionVariations.map((variation, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9E85FF]">
                              Variation {idx + 1}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handleCopy(
                                  `var-${idx}`,
                                  `${variation}\n\n${activePack.cta}\n\n${activePack.hashtags.join(
                                    " "
                                  )}`
                                )
                              }
                              icon={
                                copiedKey === `var-${idx}` ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )
                              }
                            >
                              {copiedKey === `var-${idx}`
                                ? "Copied"
                                : "Copy Caption"}
                            </Button>
                          </div>

                          {isEditing ? (
                            <textarea
                              rows={3}
                              value={variation}
                              onChange={(e) => {
                                const updated = [
                                  ...activePack.captionVariations,
                                ];
                                updated[idx] = e.target.value;
                                setActivePack({
                                  ...activePack,
                                  captionText: updated[0] ?? "",
                                  captionVariations: updated,
                                  isSaved: false,
                                });
                              }}
                              className="w-full rounded-lg border border-white/15 bg-[#171725] p-3 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                            />
                          ) : (
                            <p className="text-sm text-[#E4E4F2] whitespace-pre-line leading-relaxed">
                              {variation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </Card>

                  {/* CTA + Suggested Hashtags */}
                  <div className="grid gap-4 md:grid-cols-2">
                    <Card className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-white">
                          Suggested CTA
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopy("cta", activePack.cta)}
                          icon={
                            copiedKey === "cta" ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )
                          }
                        >
                          {copiedKey === "cta" ? "Copied" : "Copy"}
                        </Button>
                      </div>

                      {isEditing ? (
                        <textarea
                          rows={3}
                          value={activePack.cta}
                          onChange={(e) =>
                            setActivePack({
                              ...activePack,
                              cta: e.target.value,
                              isSaved: false,
                            })
                          }
                          className="w-full rounded-lg border border-white/15 bg-[#0B0B12] p-3 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                        />
                      ) : (
                        <div className="rounded-xl bg-[#7957F5]/15 border border-[#7957F5]/30 p-3.5 text-sm text-white">
                          {activePack.cta}
                        </div>
                      )}
                    </Card>

                    <Card className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-white flex items-center gap-1.5">
                          <Hash className="h-4 w-4 text-[#9E85FF]" />
                          Suggested Hashtags
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleCopy("tags", activePack.hashtags.join(" "))
                          }
                          icon={
                            copiedKey === "tags" ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )
                          }
                        >
                          {copiedKey === "tags" ? "Copied" : "Copy All"}
                        </Button>
                      </div>

                      {isEditing ? (
                        <input
                          type="text"
                          value={activePack.hashtags.join(" ")}
                          onChange={(e) =>
                            setActivePack({
                              ...activePack,
                              hashtags: e.target.value
                                .split(/\s+/)
                                .map((t) => t.trim())
                                .filter(Boolean),
                              isSaved: false,
                            })
                          }
                          className="w-full rounded-lg border border-white/15 bg-[#0B0B12] p-3 text-xs text-white focus:border-[#7957F5] focus:outline-none"
                        />
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {activePack.hashtags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-lg bg-[#1F1F32] px-2.5 py-1 text-xs text-[#C3B3FF]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="text-[11px] text-[#8E8EA8]">
                        Topic-relevant tags for discovery only — no guaranteed
                        reach or viral claims.
                      </p>
                    </Card>
                  </div>

                  {/* YouTube Title & Description */}
                  <Card className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-white">
                        YouTube Title & Description
                      </h4>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          handleCopy(
                            "yt-full",
                            `${activePack.youtubeTitle}\n\n${activePack.youtubeDescription}`
                          )
                        }
                        icon={
                          copiedKey === "yt-full" ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )
                        }
                      >
                        {copiedKey === "yt-full"
                          ? "Copied"
                          : "Copy YouTube Pack"}
                      </Button>
                    </div>

                    <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E85FF]">
                        YouTube Title
                      </p>
                      {isEditing ? (
                        <input
                          type="text"
                          value={activePack.youtubeTitle}
                          onChange={(e) =>
                            setActivePack({
                              ...activePack,
                              youtubeTitle: e.target.value,
                              isSaved: false,
                            })
                          }
                          className="mt-2 w-full rounded-lg border border-white/15 bg-[#171725] p-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                        />
                      ) : (
                        <p className="mt-1 text-sm font-medium text-white">
                          {activePack.youtubeTitle}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E85FF]">
                        YouTube Description
                      </p>
                      {isEditing ? (
                        <textarea
                          rows={4}
                          value={activePack.youtubeDescription}
                          onChange={(e) =>
                            setActivePack({
                              ...activePack,
                              youtubeDescription: e.target.value,
                              isSaved: false,
                            })
                          }
                          className="mt-2 w-full rounded-lg border border-white/15 bg-[#171725] p-3 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                        />
                      ) : (
                        <p className="mt-1 text-sm text-[#E4E4F2] whitespace-pre-line leading-relaxed">
                          {activePack.youtubeDescription}
                        </p>
                      )}
                    </div>
                  </Card>
                </div>
              )}

            {/* Saved Captions List */}
            {effectiveMode === "ready" && activeTab === "saved" && (
              <div className="space-y-4">
                {savedCaptionsFromDb.map((item) => (
                  <Card key={item.id} hover className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <PlatformBadge platform={item.platform} />
                          <Badge variant="neutral">{item.language}</Badge>
                          <Badge variant="purple">{item.tone}</Badge>
                          {item.isPreviewSample && (
                            <Badge variant="preview">UI Preview</Badge>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-white">
                          {item.topic}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setActivePack(item);
                            setTopic(item.topic);
                            setPlatform(item.platform);
                            setLanguage(item.language);
                            setTone(item.tone);
                            setAudience(item.audience);
                            setKeywords(item.keywords);
                            setIsEditing(false);
                            setActiveTab("studio");
                          }}
                          icon={<Edit3 className="h-3.5 w-3.5" />}
                        >
                          Open & Edit
                        </Button>

                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            handleCopy(
                              item.id,
                              `${item.captionVariations[0] ?? item.captionText}\n\n${item.cta}\n\n${item.hashtags.join(" ")}`
                            )
                          }
                          icon={
                            copiedKey === item.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )
                          }
                        >
                          {copiedKey === item.id ? "Copied" : "Copy"}
                        </Button>

                        <button
                          type="button"
                          aria-label="Delete saved caption pack"
                          onClick={() => void handleDeletePack(item.id)}
                          className="rounded-lg border border-white/10 p-1.5 text-[#A1A1B5] hover:border-rose-500/40 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3.5 whitespace-pre-line text-sm text-[#E4E4F2]">
                      {item.captionVariations[0] ?? item.captionText}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1B5]">
                      <span>
                        {item.captionVariations.length} caption variations •{" "}
                        {item.hashtags.length} hashtags
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <Bookmark className="h-3 w-3" /> Saved
                      </span>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
