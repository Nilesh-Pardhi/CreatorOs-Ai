"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarPlus,
  FileText,
  Lightbulb,
  MessageSquareQuote,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";

const actions = [
  {
    title: "Generate AI Ideas",
    description: "Get niche hooks in Hinglish or regional languages",
    href: "/ideas",
    icon: Lightbulb,
  },
  {
    title: "Write Video Script",
    description: "Build hook, body & CTA for Reels or Shorts",
    href: "/scripts",
    icon: FileText,
  },
  {
    title: "Create Caption",
    description: "Draft platform-ready captions & hashtags",
    href: "/captions",
    icon: MessageSquareQuote,
  },
  {
    title: "Plan Calendar",
    description: "Schedule weekly uploads across platforms",
    href: "/calendar",
    icon: CalendarPlus,
  },
];

export function QuickActions() {
  return (
    <Card>
      <CardHeader
        title="Quick Actions"
        subtitle="Jump straight into your daily creator workflow"
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-xl border border-white/[0.08] bg-[#1F1F32]/70 p-4 transition-all hover:border-[#7957F5]/60 hover:bg-[#1F1F32]"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7957F5]/20 text-[#C3B3FF]">
                  <Icon className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#A1A1B5] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-white">
                {item.title}
              </h3>
              <p className="mt-1 text-xs text-[#A1A1B5]">{item.description}</p>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
