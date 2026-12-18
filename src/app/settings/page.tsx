"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, KeyRound, RotateCcw, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui/AsyncStates";
import { PreviewStateSwitcher } from "@/components/ui/PreviewStateSwitcher";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  AsyncViewMode,
  CreatorLanguage,
  CreatorProfile,
  Platform,
} from "@/types/creator";

const PLATFORMS: Platform[] = [
  "Instagram",
  "YouTube",
  "Facebook",
  "LinkedIn",
  "X",
];
const LANGUAGES: CreatorLanguage[] = [
  "Hinglish",
  "English",
  "Hindi",
  "Tamil",
  "Telugu",
  "Marathi",
  "Bengali",
];
const STYLES = [
  "Educational & Relatable",
  "Fast-Paced Storytelling",
  "Crisp & Data-Backed",
  "Warm & Conversational",
  "Humorous & Meme-Driven",
];
const FREQUENCIES = [
  "2 posts / week",
  "3 posts / week",
  "5 posts / week",
  "Daily (7 posts / week)",
  "2x Daily (14 posts / week)",
];

export default function SettingsPage() {
  const {
    profile,
    isHydrated,
    savePreferences,
    isPreviewMode,
    loadPreviewSamples,
    clearWorkspaceToEmpty,
  } = useWorkspace();

  if (!isHydrated) {
    return (
      <AppShell
        title="Workspace Settings"
        subtitle="Manage your Supabase profile, all 7 creator preferences, and security"
      >
        <LoadingState
          title="Loading account settings..."
          description="Fetching your creator preferences from Supabase."
          cards={2}
        />
      </AppShell>
    );
  }

  return (
    <SettingsForm
      key={`${profile.email}-${profile.name}-${profile.niche}`}
      profile={profile}
      savePreferences={savePreferences}
      isPreviewMode={isPreviewMode}
      loadPreviewSamples={loadPreviewSamples}
      clearWorkspaceToEmpty={clearWorkspaceToEmpty}
    />
  );
}

function SettingsForm({
  profile,
  savePreferences,
  isPreviewMode,
  loadPreviewSamples,
  clearWorkspaceToEmpty,
}: {
  profile: CreatorProfile;
  savePreferences: ReturnType<typeof useWorkspace>["savePreferences"];
  isPreviewMode: boolean;
  loadPreviewSamples: () => void;
  clearWorkspaceToEmpty: () => void;
}) {
  const [creatorName, setCreatorName] = useState(profile.name);
  const [handle, setHandle] = useState(profile.handle);
  const [niche, setNiche] = useState(profile.niche);
  const [city, setCity] = useState(profile.city);
  const [preferredLanguage, setPreferredLanguage] = useState<CreatorLanguage>(
    profile.primaryLanguage
  );
  const [platforms, setPlatforms] = useState<Platform[]>(profile.platforms);
  const [audience, setAudience] = useState(profile.audience);
  const [contentStyle, setContentStyle] = useState(profile.contentStyle);
  const [postingFrequency, setPostingFrequency] = useState(
    profile.postingFrequency
  );

  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [formError, setFormError] = useState("");
  const [viewMode, setViewMode] = useState<AsyncViewMode>("ready");

  function togglePlatform(p: Platform) {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    if (creatorName.trim().length < 2) {
      setFormError("Creator name must be at least 2 characters.");
      return;
    }
    if (platforms.length === 0) {
      setFormError("Please keep at least one active social platform selected.");
      return;
    }

    setSaving(true);
    try {
      await savePreferences({
        creatorName: creatorName.trim(),
        handle: handle.trim(),
        city: city.trim() || "India",
        niche: niche.trim(),
        platforms,
        preferredLanguage,
        audience: audience.trim(),
        contentStyle,
        postingFrequency,
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2200);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save preferences."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="Workspace Settings"
      subtitle="Manage your Supabase profile, all 7 creator preferences, and security"
      actions={<PreviewStateSwitcher value={viewMode} onChange={setViewMode} />}
    >
      <div className="max-w-3xl space-y-6">
        {viewMode === "loading" && (
          <LoadingState
            title="Loading account settings..."
            description="Fetching your creator preferences from Supabase."
            cards={2}
          />
        )}

        {viewMode === "error" && (
          <ErrorState
            title="Could not save settings"
            description="Simulated settings error state. Click Try Again to return."
            onRetry={() => setViewMode("ready")}
          />
        )}

        {viewMode === "empty" && (
          <EmptyState
            title="No connected social APIs yet"
            description="Direct Instagram, YouTube, and Facebook API integrations will be added in a future phase."
            actionLabel="Return to Settings"
            onAction={() => setViewMode("ready")}
          />
        )}

        {viewMode === "ready" && (
          <>
            <Card>
              <form onSubmit={handleSave} className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      Creator Profile & Preferences
                    </h2>
                    <p className="text-xs text-[#A1A1B5]">
                      Persisted to Supabase <code>profiles</code> and{" "}
                      <code>creator_preferences</code> with RLS.
                    </p>
                  </div>
                  {savedToast && (
                    <Badge variant="success">
                      <Check className="h-3 w-3" /> Saved to Supabase
                    </Badge>
                  )}
                </div>

                {formError && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    {formError}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                      Creator Name
                    </label>
                    <input
                      type="text"
                      value={creatorName}
                      onChange={(e) => setCreatorName(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                      Creator Handle
                    </label>
                    <input
                      type="text"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                      Account Email
                    </label>
                    <input
                      type="email"
                      value={profile.email}
                      disabled
                      className="w-full rounded-xl border border-white/10 bg-[#0B0B12]/60 px-3.5 py-2.5 text-sm text-[#8E8EA8] cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                      City / Region
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                      Primary Niche
                    </label>
                    <input
                      type="text"
                      value={niche}
                      onChange={(e) => setNiche(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                      Preferred Language
                    </label>
                    <select
                      value={preferredLanguage}
                      onChange={(e) =>
                        setPreferredLanguage(e.target.value as CreatorLanguage)
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Target Audience
                  </label>
                  <input
                    type="text"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                      Content Style
                    </label>
                    <select
                      value={contentStyle}
                      onChange={(e) => setContentStyle(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                    >
                      {STYLES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                      Posting Frequency
                    </label>
                    <select
                      value={postingFrequency}
                      onChange={(e) => setPostingFrequency(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                    >
                      {FREQUENCIES.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-2">
                    Active Platforms
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PLATFORMS.map((p) => {
                      const active = platforms.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => togglePlatform(p)}
                          className={`rounded-xl border px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                            active
                              ? "border-[#7957F5] bg-[#7957F5]/20 text-white"
                              : "border-white/10 bg-[#0B0B12] text-[#A1A1B5]"
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Link href="/reset-password">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      icon={<KeyRound className="h-3.5 w-3.5" />}
                    >
                      Change Password
                    </Button>
                  </Link>

                  <Button
                    type="submit"
                    loading={saving}
                    icon={<Save className="h-4 w-4" />}
                  >
                    {saving ? "Saving..." : "Save Preferences"}
                  </Button>
                </div>
              </form>
            </Card>

            <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-white">
                    UI Preview Sample Data
                  </h2>
                  <Badge variant={isPreviewMode ? "preview" : "neutral"}>
                    {isPreviewMode ? "Preview Active" : "Live Supabase Data"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[#A1A1B5]">
                  Temporarily load sample Indian creator templates to preview
                  layouts, or exit back to your live Supabase workspace.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={loadPreviewSamples}
                  icon={<RotateCcw className="h-3.5 w-3.5" />}
                >
                  Load Samples
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={clearWorkspaceToEmpty}
                  icon={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Exit Samples
                </Button>
              </div>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
