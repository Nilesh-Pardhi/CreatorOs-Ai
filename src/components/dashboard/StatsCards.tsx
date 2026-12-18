"use client";

import React from "react";
import {
  Bookmark,
  CalendarClock,
  FileText,
  Lightbulb,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface StatsCardsProps {
  ideasCount: number;
  scriptsCount: number;
  captionsCount: number;
  scheduledCount: number;
  savedCount: number;
  isPreviewMode: boolean;
}

export function StatsCards({
  ideasCount,
  scriptsCount,
  captionsCount,
  scheduledCount,
  savedCount,
  isPreviewMode,
}: StatsCardsProps) {
  const stats = [
    {
      label: "Workspace Ideas",
      value: ideasCount,
      note: "Ideas in your local queue",
      icon: Lightbulb,
      accent: "text-amber-300 bg-amber-500/15 border-amber-500/30",
    },
    {
      label: "Drafted Scripts",
      value: scriptsCount,
      note: `${captionsCount} captions generated`,
      icon: FileText,
      accent: "text-[#C3B3FF] bg-[#7957F5]/20 border-[#7957F5]/40",
    },
    {
      label: "Planned Calendar Slots",
      value: scheduledCount,
      note: "Upcoming posts on calendar",
      icon: CalendarClock,
      accent: "text-emerald-300 bg-emerald-500/15 border-emerald-500/30",
    },
    {
      label: "Saved Library Items",
      value: savedCount,
      note: "Reusable hooks & scripts",
      icon: Bookmark,
      accent: "text-sky-300 bg-sky-500/15 border-sky-500/30",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} hover className="flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#A1A1B5]">
                  {stat.label}
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-white">
                  {stat.value}
                </p>
              </div>
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl border ${stat.accent}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="text-xs text-[#A1A1B5]">{stat.note}</span>
              {isPreviewMode && (
                <Badge variant="preview" className="text-[10px]">
                  Includes Preview
                </Badge>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
