import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  AtSign,
  Bookmark,
  Briefcase,
  CalendarDays,
  Camera,
  CheckCircle2,
  FileText,
  Globe2,
  Lightbulb,
  MessageSquareQuote,
  Play,
  Share2,
  Sparkles,
} from "lucide-react";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

const features = [
  {
    title: "AI Idea Generator",
    description:
      "Turn trending Indian creator topics into scroll-stopping hooks tailored for your niche and audience.",
    icon: Lightbulb,
  },
  {
    title: "Script Generator",
    description:
      "Structured Hook → Body → CTA scripts for 45-second Reels, YouTube Shorts, and deep-dive videos.",
    icon: FileText,
  },
  {
    title: "Caption & Hashtag Studio",
    description:
      "Write natural Hinglish, English, or regional captions with platform-matched hashtag clusters.",
    icon: MessageSquareQuote,
  },
  {
    title: "Content Calendar (IST)",
    description:
      "Plan weekly uploads across Instagram, YouTube, and Facebook in Indian Standard Time slots.",
    icon: CalendarDays,
  },
  {
    title: "Saved Content Vault",
    description:
      "Bookmark your best hooks, scripts, and brand-collab captions so nothing gets lost in notes apps.",
    icon: Bookmark,
  },
  {
    title: "Built for Indian Languages",
    description:
      "Switch smoothly between Hinglish, English, Hindi, Tamil, Telugu, Marathi, and Bengali.",
    icon: Globe2,
  },
];

const platforms = [
  { name: "Instagram Reels", icon: Camera, color: "text-pink-400" },
  { name: "YouTube & Shorts", icon: Play, color: "text-red-400" },
  { name: "Facebook Reels", icon: Share2, color: "text-blue-400" },
  { name: "LinkedIn Creators", icon: Briefcase, color: "text-sky-400" },
  { name: "X (Twitter)", icon: AtSign, color: "text-zinc-300" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0B0B12] text-white flex flex-col">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden px-4 pt-16 pb-20 sm:px-6 lg:px-8 lg:pt-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-[#7957F5]/20 blur-[130px]"
          />

          <div className="relative mx-auto max-w-7xl grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <Badge variant="purple" className="px-3 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                Built for Indian Content Creators
              </Badge>

              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
                Plan, script & ship content across every{" "}
                <span className="bg-gradient-to-r from-[#9E85FF] to-[#7957F5] bg-clip-text text-transparent">
                  Indian platform
                </span>
              </h1>

              <p className="max-w-2xl text-base sm:text-lg text-[#B4B4CA] leading-relaxed">
                CreatorOS AI brings your Reel ideas, YouTube scripts, Hinglish
                captions, saved hooks, and weekly IST calendar into one focused
                dark-mode workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/signup">
                  <Button size="lg" icon={<ArrowRight className="h-4 w-4" />}>
                    Create Free Workspace
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button variant="secondary" size="lg">
                    Explore Live Demo
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs sm:text-sm text-[#A1A1B5]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#7957F5]" />
                  Hinglish & Regional Ready
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#7957F5]" />
                  No Credit Card Required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#7957F5]" />
                  Creator-friendly ₹ Pricing
                </span>
              </div>
            </div>

            {/* UI Preview Card (clearly labelled) */}
            <div className="lg:col-span-5">
              <Card className="relative border-[#7957F5]/35 bg-[#171725]/95 shadow-2xl shadow-[#7957F5]/15 space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Workspace Script Studio
                    </p>
                    <p className="text-[11px] text-[#A1A1B5]">
                      Instagram Reel • Hinglish • 45 sec
                    </p>
                  </div>
                  <Badge variant="preview">UI Preview</Badge>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E85FF]">
                      Hook (0:00 - 0:03)
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-white">
                      &ldquo;Aapke UPI AutoPay se har mahine ₹1,200 chup-chaap
                      kat raha hai — 10 seconds mein check karo!&rdquo;
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E85FF]">
                      Body & Visual Cue
                    </p>
                    <p className="mt-1 text-xs text-[#C4C4D8]">
                      Show screen recording of UPI Mandates tab → highlight
                      forgotten trial subscriptions → 2-tap cancel flow.
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-[#7957F5]/15 border border-[#7957F5]/30 px-3 py-2.5 text-xs">
                    <span className="text-[#DED7FF]">
                      Calendar Slot: Fri, 07:30 PM IST
                    </span>
                    <Link
                      href="/scripts"
                      className="font-semibold text-white hover:underline"
                    >
                      Try Generator →
                    </Link>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Platforms Strip */}
        <section
          id="platforms"
          className="border-y border-white/[0.08] bg-[#0E0E18] py-8 px-4 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#A1A1B5]">
              One Workflow Across Platforms
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-7">
              {platforms.map((platform) => {
                const Icon = platform.icon;
                return (
                  <div
                    key={platform.name}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#171725] px-3.5 py-2 text-xs sm:text-sm font-medium text-white"
                  >
                    <Icon className={`h-4 w-4 ${platform.color}`} />
                    {platform.name}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <Badge variant="purple">CreatorOS Modules</Badge>
              <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
                Everything you need between &ldquo;I have a thought&rdquo; and
                &ldquo;Published&rdquo;
              </h2>
              <p className="mt-3 text-[#A1A1B5] text-sm sm:text-base">
                Replace scattered WhatsApp notes, spreadsheets, and prompt docs
                with one clean workspace designed for Indian creator workflows.
              </p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Card key={feat.title} hover className="space-y-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#7957F5]/15 border border-[#7957F5]/30 text-[#C3B3FF]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-semibold text-white">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-[#A1A1B5] leading-relaxed">
                      {feat.description}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="pb-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl rounded-3xl border border-[#7957F5]/40 bg-gradient-to-br from-[#171725] to-[#121024] p-8 sm:p-12 text-center shadow-2xl shadow-[#7957F5]/10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Ready to organize your next 30 days of content?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-[#B4B4CA]">
              Start free with sample templates or set up your creator niche and
              language in under 60 seconds.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/onboarding">
                <Button size="lg">Personalize Your Workspace</Button>
              </Link>
              <Link href="/pricing">
                <Button variant="secondary" size="lg">
                  See Plans in ₹ INR
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
