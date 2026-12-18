"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PLAN_CATALOG } from "@/lib/billing/plans";

const ORDERED_PLANS = [
  PLAN_CATALOG.free,
  PLAN_CATALOG.creator,
  PLAN_CATALOG.pro,
];

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);

  return (
    <div className="min-h-screen bg-[#0B0B12] text-white flex flex-col">
      <PublicNavbar />

      <main className="flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-4">
            <Badge variant="purple" className="px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" />
              Controlled Beta Pricing (INR)
            </Badge>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Free, Creator & Pro plans for Indian creators
            </h1>
            <p className="mx-auto max-w-2xl text-sm sm:text-base text-[#A1A1B5]">
              Start free with 30 monthly AI generation credits. Upgrade to
              Creator or Pro as your publishing schedule grows.
            </p>

            {/* Billing Toggle */}
            <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-[#171725] p-1.5 mt-2">
              <button
                type="button"
                onClick={() => setAnnual(false)}
                className={`rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  !annual
                    ? "bg-[#7957F5] text-white"
                    : "text-[#A1A1B5] hover:text-white"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnual(true)}
                className={`rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  annual
                    ? "bg-[#7957F5] text-white"
                    : "text-[#A1A1B5] hover:text-white"
                }`}
              >
                Yearly
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-300">
                  Save 20%
                </span>
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {ORDERED_PLANS.map((plan) => {
              const price = annual ? plan.yearlyInr : plan.monthlyInr;
              const badge =
                plan.id === "free"
                  ? "Beta Free"
                  : plan.id === "creator"
                  ? "Most Popular"
                  : "High Volume";

              return (
                <Card
                  key={plan.id}
                  className={`flex flex-col justify-between p-6 sm:p-7 ${
                    plan.highlighted
                      ? "border-[#7957F5] shadow-2xl shadow-[#7957F5]/15 relative"
                      : ""
                  }`}
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xl font-bold text-white">
                        {plan.name}
                      </h2>
                      <Badge
                        variant={plan.highlighted ? "purple" : "neutral"}
                      >
                        {badge}
                      </Badge>
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl font-bold text-white">
                        ₹{price.toLocaleString("en-IN")}
                      </span>
                      <span className="text-sm text-[#A1A1B5]">
                        / month{annual && price > 0 ? " (billed yearly)" : ""}
                      </span>
                    </div>

                    <p className="text-sm text-[#A1A1B5] leading-relaxed">
                      {plan.tagline}
                    </p>

                    <ul className="space-y-3 pt-2 border-t border-white/[0.08]">
                      {plan.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2.5 text-sm text-[#E4E4F2]"
                        >
                          <Check className="h-4 w-4 text-[#9E85FF] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-8">
                    <Link
                      href={plan.id === "free" ? "/signup" : "/upgrade"}
                      className="block"
                    >
                      <Button
                        variant={plan.highlighted ? "primary" : "secondary"}
                        className="w-full"
                      >
                        {plan.id === "free"
                          ? "Start Free"
                          : `Select ${plan.name}`}
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
