"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  Edit3,
  FileText,
  Gauge,
  Languages,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Wand2,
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
  GeneratedScript,
  Platform,
  ScriptFormat,
} from "@/types/creator";

const PLATFORMS: Platform[] = [
  "Instagram",
  "YouTube",
  "Facebook",
  "LinkedIn",
  "X",
];

const SUPPORTED_FORMATS: ScriptFormat[] = [
  "Instagram Reel",
  "YouTube Short",
  "YouTube long video",
];

const DURATIONS = [
  "30 seconds",
  "45 seconds",
  "60 seconds",
  "90 seconds",
  "5 minutes",
  "8-10 minutes",
  "12-15 minutes",
];

const TONES = [
  "Crisp & Relatable",
  "Educational & Clear",
  "High-Energy Storyteller",
  "Calm & Trustworthy",
  "Bold & Opinionated",
  "Humorous & Witty",
];

type ScriptViewTab = "studio" | "saved";

function formatScriptForClipboard(script: GeneratedScript): string {
  return [
    `TITLE: ${script.title}`,
    `PLATFORM: ${script.platform} | FORMAT: ${script.format} | DURATION: ${script.videoDuration} | LANGUAGE: ${script.language} | TONE: ${script.tone}`,
    "",
    "1. ATTENTION-GRABBING OPENING HOOK",
    script.hook,
    "",
    "2. INTRODUCTION",
    script.introduction,
    "",
    "3. MAIN SCRIPT",
    ...script.body,
    "",
    "4. EXAMPLE / STORYTELLING SECTION",
    script.exampleOrStory,
    "",
    "5. CONCLUSION",
    script.conclusion,
    "",
    "6. CALL TO ACTION",
    script.cta,
  ].join("\n");
}

function ScriptGeneratorContent() {
  const searchParams = useSearchParams();
  const initialTopicParam = searchParams.get("topic") ?? "";

  const {
    profile,
    scripts: savedScriptsFromDb,
    scriptQuota,
    isHydrated,
    generateScriptDraft,
    transformScriptDraft,
    saveScriptRecord,
    deleteScriptRecord,
    loadPreviewSamples,
  } = useWorkspace();

  const defaultLang = ACTIVE_IDEA_LANGUAGES.some(
    (l) => l.label === profile.primaryLanguage
  )
    ? profile.primaryLanguage
    : ACTIVE_IDEA_LANGUAGES[0].label;

  // 7 Script Input Fields + Supported Format
  const [topic, setTopic] = useState(initialTopicParam);
  const [platform, setPlatform] = useState<Platform>("Instagram");
  const [format, setFormat] = useState<ScriptFormat>("Instagram Reel");
  const [videoDuration, setVideoDuration] = useState("45 seconds");
  const [language, setLanguage] = useState<string>(defaultLang);
  const [niche, setNiche] = useState(
    profile.niche || "Tech & Personal Finance"
  );
  const [targetAudience, setTargetAudience] = useState(
    profile.audience ||
      "Indian college students & young working professionals (18-30)"
  );
  const [tone, setTone] = useState("Crisp & Relatable");

  // Active workspace script + editing/transform controls
  const [activeScript, setActiveScript] = useState<GeneratedScript | null>(
    null
  );
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<ScriptViewTab>("studio");

  const [translateLang, setTranslateLang] = useState<string>(
    ACTIVE_IDEA_LANGUAGES.find((l) => l.label !== defaultLang)?.label ??
      "Hindi"
  );
  const [newTone, setNewTone] = useState<string>("High-Energy Storyteller");
  const [rewriteNote, setRewriteNote] = useState("");

  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [apiError, setApiError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [viewMode, setViewMode] = useState<AsyncViewMode>("ready");

  function handleFormatChange(nextFormat: ScriptFormat) {
    setFormat(nextFormat);
    if (nextFormat === "Instagram Reel") {
      setPlatform("Instagram");
      setVideoDuration("45 seconds");
    } else if (nextFormat === "YouTube Short") {
      setPlatform("YouTube");
      setVideoDuration("60 seconds");
    } else {
      setPlatform("YouTube");
      setVideoDuration("8-10 minutes");
    }
  }

  async function handleGenerate(anotherVersion = false) {
    setApiError("");
    setSaveSuccess(false);

    if (topic.trim().length < 3) {
      setApiError("Please enter a video topic (at least 3 characters).");
      return;
    }
    if (niche.trim().length < 2) {
      setApiError("Please enter your content niche.");
      return;
    }
    if (targetAudience.trim().length < 3) {
      setApiError("Please describe your target audience.");
      return;
    }

    setLoadingAction(
      anotherVersion
        ? "Generating another script version..."
        : "Writing your 6-part script with Gemini..."
    );
    setViewMode("loading");
    setActiveTab("studio");
    setIsEditing(false);

    try {
      const result = await generateScriptDraft({
        topic: topic.trim(),
        platform,
        format,
        videoDuration,
        language,
        niche: niche.trim(),
        targetAudience: targetAudience.trim(),
        tone,
        anotherVersion,
        previousHook: anotherVersion ? activeScript?.hook : undefined,
      });

      setActiveScript(result.script);
      setViewMode("ready");
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Failed to generate script with Gemini."
      );
      setViewMode("error");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleTransform(
    action: "translate" | "rewrite" | "change_tone"
  ) {
    if (!activeScript) return;
    setApiError("");
    setSaveSuccess(false);
    setIsEditing(false);

    const actionLabels = {
      translate: `Translating script into ${translateLang}...`,
      rewrite: "Rewriting script for stronger retention...",
      change_tone: `Adapting script to "${newTone}" tone...`,
    };

    setLoadingAction(actionLabels[action]);
    setViewMode("loading");

    try {
      const result = await transformScriptDraft({
        action,
        targetLanguage: action === "translate" ? translateLang : undefined,
        targetTone: action === "change_tone" ? newTone : undefined,
        rewriteInstruction:
          action === "rewrite" ? rewriteNote.trim() || undefined : undefined,
        script: activeScript,
      });

      setActiveScript({
        ...result.script,
        // Preserve existing DB ID if the user was editing a saved script so Save updates it
        id:
          activeScript.id.startsWith("draft-script-") ||
          activeScript.id.startsWith("script-preview-")
            ? result.script.id
            : activeScript.id,
        isSaved: false,
      });
      if (action === "translate") setLanguage(translateLang);
      if (action === "change_tone") setTone(newTone);
      if (action === "rewrite") setRewriteNote("");
      setViewMode("ready");
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : "Failed to transform script."
      );
      setViewMode("error");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleSaveScript(scriptToSave: GeneratedScript) {
    setApiError("");
    setSaveSuccess(false);
    setSaving(true);
    try {
      const saved = await saveScriptRecord(scriptToSave);
      setActiveScript(saved);
      setIsEditing(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2200);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Failed to save script to Supabase."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteScript(id: string) {
    setApiError("");
    try {
      await deleteScriptRecord(id);
      if (activeScript?.id === id) {
        setActiveScript(null);
      }
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : "Failed to delete script."
      );
    }
  }

  function handleCopy(script: GeneratedScript) {
    navigator.clipboard?.writeText(formatScriptForClipboard(script));
    setCopiedId(script.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  const effectiveMode: AsyncViewMode = !isHydrated
    ? "loading"
    : viewMode === "ready" &&
      ((activeTab === "studio" && !activeScript) ||
        (activeTab === "saved" && savedScriptsFromDb.length === 0))
    ? "empty"
    : viewMode;

  return (
    <AppShell
      title="AI Script Generator"
      subtitle="Generate, translate, rewrite, edit, and save 6-part creator scripts via Gemini"
      actions={<PreviewStateSwitcher value={viewMode} onChange={setViewMode} />}
    >
      <div className="space-y-6">
        {/* Usage Quota Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#171725] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#C4C4D8]">
            <span className="inline-flex items-center gap-1.5 font-medium text-white">
              <Gauge className="h-4 w-4 text-[#9E85FF]" />
              Script Quota:
            </span>
            {scriptQuota ? (
              <>
                <Badge variant="purple" className="capitalize">
                  {scriptQuota.planTier.replace("_", " ")} Plan
                </Badge>
                <span>
                  Today:{" "}
                  <strong className="text-white">
                    {scriptQuota.remainingToday}
                  </strong>
                  /{scriptQuota.dailyLimit} left
                </span>
                <span>
                  Month:{" "}
                  <strong className="text-white">
                    {scriptQuota.remainingThisMonth}
                  </strong>
                  /{scriptQuota.monthlyLimit} left
                </span>
              </>
            ) : (
              <span>Sign in to track daily and monthly script limits.</span>
            )}
          </div>
          <Badge variant="neutral">Server-Side Gemini API</Badge>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Panel: 7 Inputs + Supported Formats */}
          <div className="lg:col-span-4">
            <Card className="border-[#7957F5]/30 lg:sticky lg:top-24">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleGenerate(false);
                }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#9E85FF]" />
                    Script Brief
                  </h2>
                  <Badge variant="purple">6-Section Output</Badge>
                </div>

                {apiError && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
                    <span>{apiError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Topic
                  </label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. How to start SIP with ₹500/month"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Supported Format
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {SUPPORTED_FORMATS.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => handleFormatChange(f)}
                        className={`rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-all cursor-pointer ${
                          format === f
                            ? "border-[#7957F5] bg-[#7957F5]/20 text-white"
                            : "border-white/10 bg-[#0B0B12] text-[#A1A1B5] hover:text-white"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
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
                      Video Duration
                    </label>
                    <select
                      value={videoDuration}
                      onChange={(e) => setVideoDuration(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                    >
                      {DURATIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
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
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Content Niche
                  </label>
                  <input
                    type="text"
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    placeholder="e.g. Personal Finance, Tech, EdTech"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Target Audience
                  </label>
                  <input
                    type="text"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    placeholder="e.g. Indian college students & first-time earners"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  />
                </div>

                <Button
                  type="submit"
                  loading={Boolean(loadingAction)}
                  className="w-full"
                  icon={<FileText className="h-4 w-4" />}
                >
                  {loadingAction ? "Generating..." : "Generate Full Script"}
                </Button>
              </form>
            </Card>
          </div>

          {/* Right Panel: Studio Output + Saved Scripts */}
          <div className="lg:col-span-8 space-y-4">
            {/* Tabs */}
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
                  Active Script Studio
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
                  Saved Scripts ({savedScriptsFromDb.length})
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
                title={loadingAction || "Loading Script Studio..."}
                description="Structuring Hook, Introduction, Main Script, Story/Example, Conclusion & CTA."
                cards={2}
              />
            )}

            {effectiveMode === "error" && (
              <ErrorState
                title="Script request failed"
                description={
                  apiError ||
                  "Unable to generate or transform the script right now. Please check server AI configuration or try again."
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
                    ? "Ready to write your next script"
                    : "No saved scripts in Supabase yet"
                }
                description={
                  activeTab === "studio"
                    ? "Fill out the Script Brief on the left and click Generate Full Script, or open a saved script."
                    : "Generate a script in the Studio and click Save Script to build your reusable library."
                }
                actionLabel={
                  activeTab === "studio" && savedScriptsFromDb.length > 0
                    ? `Open Saved Scripts (${savedScriptsFromDb.length})`
                    : "Load Preview Samples"
                }
                onAction={() => {
                  if (activeTab === "studio" && savedScriptsFromDb.length > 0) {
                    setActiveTab("saved");
                  } else {
                    loadPreviewSamples();
                    setActiveTab("saved");
                  }
                  setViewMode("ready");
                }}
                icon={<FileText className="h-6 w-6" />}
              />
            )}

            {/* Active Script Studio View */}
            {effectiveMode === "ready" &&
              activeTab === "studio" &&
              activeScript && (
                <div className="space-y-4">
                  {/* Action Toolbar */}
                  <Card className="p-4 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <PlatformBadge platform={activeScript.platform} />
                          <Badge variant="purple">{activeScript.format}</Badge>
                          <Badge variant="neutral">
                            {activeScript.videoDuration}
                          </Badge>
                          <Badge variant="neutral">
                            {activeScript.language}
                          </Badge>
                          <Badge variant="neutral">{activeScript.tone}</Badge>
                        </div>

                        {isEditing ? (
                          <input
                            type="text"
                            value={activeScript.title}
                            onChange={(e) =>
                              setActiveScript({
                                ...activeScript,
                                title: e.target.value,
                                isSaved: false,
                              })
                            }
                            className="w-full rounded-xl border border-[#7957F5]/50 bg-[#0B0B12] px-3 py-2 text-base font-semibold text-white focus:outline-none"
                          />
                        ) : (
                          <h3 className="text-lg font-bold text-white">
                            {activeScript.title}
                          </h3>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleGenerate(true)}
                          disabled={Boolean(loadingAction)}
                          icon={<RefreshCw className="h-3.5 w-3.5" />}
                        >
                          Another Version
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
                          variant="secondary"
                          size="sm"
                          onClick={() => handleCopy(activeScript)}
                          icon={
                            copiedId === activeScript.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )
                          }
                        >
                          {copiedId === activeScript.id ? "Copied" : "Copy"}
                        </Button>

                        <Button
                          variant="primary"
                          size="sm"
                          loading={saving}
                          onClick={() => void handleSaveScript(activeScript)}
                          icon={<Save className="h-3.5 w-3.5" />}
                        >
                          {activeScript.isSaved ? "Saved" : "Save Script"}
                        </Button>
                      </div>
                    </div>

                    {/* AI Transformation Bar: Translate, Change Tone, Rewrite */}
                    <div className="grid gap-3 pt-3 border-t border-white/[0.08] md:grid-cols-3">
                      {/* Translate */}
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Translate target language"
                          value={translateLang}
                          onChange={(e) => setTranslateLang(e.target.value)}
                          className="flex-1 min-w-0 rounded-lg border border-white/10 bg-[#0B0B12] px-2.5 py-1.5 text-xs text-white focus:border-[#7957F5] focus:outline-none"
                        >
                          {ACTIVE_IDEA_LANGUAGES.map((l) => (
                            <option key={l.code} value={l.label}>
                              {l.label}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={Boolean(loadingAction)}
                          onClick={() => void handleTransform("translate")}
                          icon={<Languages className="h-3.5 w-3.5" />}
                        >
                          Translate
                        </Button>
                      </div>

                      {/* Change Tone */}
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Target tone"
                          value={newTone}
                          onChange={(e) => setNewTone(e.target.value)}
                          className="flex-1 min-w-0 rounded-lg border border-white/10 bg-[#0B0B12] px-2.5 py-1.5 text-xs text-white focus:border-[#7957F5] focus:outline-none"
                        >
                          {TONES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={Boolean(loadingAction)}
                          onClick={() => void handleTransform("change_tone")}
                          icon={<Wand2 className="h-3.5 w-3.5" />}
                        >
                          Tone
                        </Button>
                      </div>

                      {/* Rewrite */}
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={rewriteNote}
                          onChange={(e) => setRewriteNote(e.target.value)}
                          placeholder="Rewrite note (e.g. shorter)"
                          className="flex-1 min-w-0 rounded-lg border border-white/10 bg-[#0B0B12] px-2.5 py-1.5 text-xs text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={Boolean(loadingAction)}
                          onClick={() => void handleTransform("rewrite")}
                          icon={<RefreshCw className="h-3.5 w-3.5" />}
                        >
                          Rewrite
                        </Button>
                      </div>
                    </div>
                  </Card>

                  {/* 6 Structured Sections */}
                  <Card className="space-y-4">
                    {/* 1. Hook */}
                    <ScriptSectionBlock
                      step="1"
                      label="Attention-Grabbing Opening Hook"
                      value={activeScript.hook}
                      isEditing={isEditing}
                      onChange={(val) =>
                        setActiveScript({
                          ...activeScript,
                          hook: val,
                          isSaved: false,
                        })
                      }
                      highlight
                    />

                    {/* 2. Introduction */}
                    <ScriptSectionBlock
                      step="2"
                      label="Introduction"
                      value={activeScript.introduction}
                      isEditing={isEditing}
                      onChange={(val) =>
                        setActiveScript({
                          ...activeScript,
                          introduction: val,
                          isSaved: false,
                        })
                      }
                    />

                    {/* 3. Main Script */}
                    <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E85FF]">
                        3. Main Script
                      </p>
                      {isEditing ? (
                        <textarea
                          rows={6}
                          value={activeScript.body.join("\n")}
                          onChange={(e) =>
                            setActiveScript({
                              ...activeScript,
                              body: e.target.value.split("\n"),
                              isSaved: false,
                            })
                          }
                          className="mt-2 w-full rounded-lg border border-white/15 bg-[#171725] p-3 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                        />
                      ) : (
                        <ul className="mt-2 space-y-2.5 text-sm text-[#E4E4F2]">
                          {activeScript.body.map((beat, idx) => (
                            <li key={idx} className="leading-relaxed">
                              {beat}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* 4. Example or Storytelling Section */}
                    <ScriptSectionBlock
                      step="4"
                      label="Example or Storytelling Section"
                      value={activeScript.exampleOrStory}
                      isEditing={isEditing}
                      onChange={(val) =>
                        setActiveScript({
                          ...activeScript,
                          exampleOrStory: val,
                          isSaved: false,
                        })
                      }
                    />

                    {/* 5. Conclusion */}
                    <ScriptSectionBlock
                      step="5"
                      label="Conclusion"
                      value={activeScript.conclusion}
                      isEditing={isEditing}
                      onChange={(val) =>
                        setActiveScript({
                          ...activeScript,
                          conclusion: val,
                          isSaved: false,
                        })
                      }
                    />

                    {/* 6. Call to Action */}
                    <ScriptSectionBlock
                      step="6"
                      label="Call to Action (CTA)"
                      value={activeScript.cta}
                      isEditing={isEditing}
                      onChange={(val) =>
                        setActiveScript({
                          ...activeScript,
                          cta: val,
                          isSaved: false,
                        })
                      }
                      highlight
                    />
                  </Card>
                </div>
              )}

            {/* Saved Scripts Library Tab */}
            {effectiveMode === "ready" && activeTab === "saved" && (
              <div className="space-y-4">
                {savedScriptsFromDb.map((script) => (
                  <Card key={script.id} hover className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <PlatformBadge platform={script.platform} />
                          <Badge variant="purple">{script.format}</Badge>
                          <Badge variant="neutral">
                            {script.videoDuration}
                          </Badge>
                          <Badge variant="neutral">{script.language}</Badge>
                          <Badge variant="neutral">{script.tone}</Badge>
                          {script.isPreviewSample && (
                            <Badge variant="preview">UI Preview</Badge>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-white">
                          {script.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setActiveScript(script);
                            setTopic(script.title);
                            setPlatform(script.platform);
                            setFormat(script.format);
                            setVideoDuration(script.videoDuration);
                            setLanguage(script.language);
                            setTone(script.tone);
                            setIsEditing(false);
                            setActiveTab("studio");
                          }}
                          icon={<Edit3 className="h-3.5 w-3.5" />}
                        >
                          Open in Studio
                        </Button>

                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleCopy(script)}
                          icon={
                            copiedId === script.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )
                          }
                        >
                          {copiedId === script.id ? "Copied" : "Copy"}
                        </Button>

                        <button
                          type="button"
                          aria-label="Delete saved script"
                          onClick={() => void handleDeleteScript(script.id)}
                          className="rounded-lg border border-white/10 p-1.5 text-[#A1A1B5] hover:border-rose-500/40 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3 text-xs sm:text-sm text-[#D1D1E3]">
                      <span className="font-semibold text-[#9E85FF]">
                        Hook:{" "}
                      </span>
                      {script.hook}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#7C7C96]">
                      <span>
                        {script.niche} • {script.targetAudience}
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

function ScriptSectionBlock({
  step,
  label,
  value,
  isEditing,
  onChange,
  highlight = false,
}: {
  step: string;
  label: string;
  value: string;
  isEditing: boolean;
  onChange: (value: string) => void;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl p-4 border ${
        highlight
          ? "bg-[#7957F5]/12 border-[#7957F5]/35"
          : "bg-[#0B0B12] border-white/[0.06]"
      }`}
    >
      <p
        className={`text-[11px] font-semibold uppercase tracking-wider ${
          highlight ? "text-[#C3B3FF]" : "text-[#9E85FF]"
        }`}
      >
        {step}. {label}
      </p>
      {isEditing ? (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="mt-2 w-full rounded-lg border border-white/15 bg-[#171725] p-3 text-sm text-white focus:border-[#7957F5] focus:outline-none"
        />
      ) : (
        <p className="mt-1.5 text-sm text-white leading-relaxed whitespace-pre-line">
          {value}
        </p>
      )}
    </div>
  );
}

export default function ScriptGeneratorPage() {
  return (
    <Suspense
      fallback={
        <AppShell
          title="AI Script Generator"
          subtitle="Loading Script Studio..."
        >
          <LoadingState
            title="Preparing Script Generator..."
            description="Loading your creator profile and saved scripts."
            cards={2}
          />
        </AppShell>
      }
    >
      <ScriptGeneratorContent />
    </Suspense>
  );
}
