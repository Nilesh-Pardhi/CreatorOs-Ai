"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Sparkles } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/AsyncStates";
import { useWorkspace } from "@/context/WorkspaceContext";
import { CreatorLanguage, CreatorProfile, Platform } from "@/types/creator";

const ALL_PLATFORMS: Platform[] = [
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

const NICHES = [
  "Tech & AI",
  "Personal Finance",
  "Lifestyle & Vlogs",
  "Food & Recipes",
  "EdTech & Career",
  "Fitness & Wellness",
  "Business & Startups",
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

export default function OnboardingPage() {
  const { profile, isHydrated, savePreferences } = useWorkspace();

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-[#0B0B12] text-white px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <LoadingState
            title="Loading your onboarding profile..."
            description="Fetching your creator preferences."
            cards={2}
          />
        </div>
      </div>
    );
  }

  return (
    <OnboardingForm
      key={`${profile.email}-${profile.onboardingCompleted}`}
      initialProfile={profile}
      savePreferences={savePreferences}
    />
  );
}

function OnboardingForm({
  initialProfile,
  savePreferences,
}: {
  initialProfile: CreatorProfile;
  savePreferences: ReturnType<typeof useWorkspace>["savePreferences"];
}) {
  const router = useRouter();

  const [creatorName, setCreatorName] = useState(initialProfile.name || "");
  const [niche, setNiche] = useState(
    initialProfile.niche || "Tech & Personal Finance"
  );
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(
    initialProfile.platforms.length > 0
      ? initialProfile.platforms
      : ["Instagram", "YouTube"]
  );
  const [preferredLanguage, setPreferredLanguage] = useState<CreatorLanguage>(
    initialProfile.primaryLanguage || "Hinglish"
  );
  const [audience, setAudience] = useState(
    initialProfile.audience ||
      "Indian college students & young working professionals (18-30)"
  );
  const [contentStyle, setContentStyle] = useState(
    initialProfile.contentStyle || "Educational & Relatable"
  );
  const [postingFrequency, setPostingFrequency] = useState(
    initialProfile.postingFrequency || "5 posts / week"
  );
  const [city, setCity] = useState(initialProfile.city || "Bengaluru, India");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function togglePlatform(p: Platform) {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  }

  async function handleFinish(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (creatorName.trim().length < 2) {
      setError("Please enter your creator or channel name.");
      return;
    }
    if (selectedPlatforms.length === 0) {
      setError("Select at least one social platform.");
      return;
    }
    if (audience.trim().length < 2) {
      setError("Describe your target audience.");
      return;
    }

    setLoading(true);
    try {
      await savePreferences({
        creatorName: creatorName.trim(),
        city: city.trim() || "India",
        niche: niche.trim(),
        platforms: selectedPlatforms,
        preferredLanguage,
        audience: audience.trim(),
        contentStyle,
        postingFrequency,
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save onboarding preferences."
      );
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0B12] text-white px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Logo href="/dashboard" />
          <span className="text-xs text-[#A1A1B5]">
            Creator Onboarding • Saved to Supabase
          </span>
        </div>

        <Card className="p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">
              Set up your CreatorOS AI profile
            </h1>
            <p className="mt-1.5 text-sm text-[#A1A1B5]">
              Save your creator preferences so ideas, scripts, and captions
              match your exact audience and style.
            </p>
          </div>

          <form onSubmit={handleFinish} className="space-y-6">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            {/* 1. Creator Name & City */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-white mb-1.5">
                  Creator Name
                </label>
                <input
                  type="text"
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-1.5">
                  City / Region
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Mumbai, Delhi, Bengaluru..."
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                />
              </div>
            </div>

            {/* 2. Niche */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Content Niche
              </label>
              <div className="flex flex-wrap gap-2 mb-2.5">
                {NICHES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setNiche(item)}
                    className={`rounded-full border px-3 py-1 text-xs cursor-pointer transition-colors ${
                      niche === item
                        ? "border-[#7957F5] bg-[#7957F5]/20 text-[#DED7FF]"
                        : "border-white/10 bg-[#0B0B12] text-[#A1A1B5] hover:text-white"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="Or enter your custom niche..."
                className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
              />
            </div>

            {/* 3. Platform */}
            <div>
              <label className="block text-sm font-medium text-white mb-2.5">
                Primary Platforms
              </label>
              <div className="flex flex-wrap gap-2.5">
                {ALL_PLATFORMS.map((p) => {
                  const active = selectedPlatforms.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all cursor-pointer ${
                        active
                          ? "border-[#7957F5] bg-[#7957F5]/20 text-white"
                          : "border-white/10 bg-[#0B0B12] text-[#A1A1B5] hover:text-white"
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-[#9E85FF]" />}
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Preferred Language */}
            <div>
              <label className="block text-sm font-medium text-white mb-2.5">
                Preferred Language
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setPreferredLanguage(lang)}
                    className={`rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                      preferredLanguage === lang
                        ? "border-[#7957F5] bg-[#7957F5] text-white"
                        : "border-white/10 bg-[#0B0B12] text-[#C4C4D8] hover:border-white/25"
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Target Audience */}
            <div>
              <label className="block text-sm font-medium text-white mb-1.5">
                Target Audience
              </label>
              <input
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="e.g. Indian college students, Tier-2 small business owners, working moms"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
              />
            </div>

            {/* 6. Content Style & 7. Posting Frequency */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-white mb-1.5">
                  Content Style
                </label>
                <select
                  value={contentStyle}
                  onChange={(e) => setContentStyle(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                >
                  {STYLES.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-1.5">
                  Posting Frequency
                </label>
                <select
                  value={postingFrequency}
                  onChange={(e) => setPostingFrequency(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                >
                  {FREQUENCIES.map((freq) => (
                    <option key={freq} value={freq}>
                      {freq}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="text-xs text-[#A1A1B5] hover:text-white cursor-pointer"
              >
                Skip for now →
              </button>
              <Button
                type="submit"
                loading={loading}
                size="lg"
                icon={<Sparkles className="h-4 w-4" />}
              >
                {loading ? "Saving to Supabase..." : "Save & Launch Dashboard"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
