"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText, Lightbulb, MessageSquareQuote } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PlatformBadge } from "@/components/ui/PlatformBadge";
import { EmptyState } from "@/components/ui/AsyncStates";
import { ContentIdea, GeneratedCaption, GeneratedScript } from "@/types/creator";

interface RecentContentListProps {
  ideas: ContentIdea[];
  scripts: GeneratedScript[];
  captions: GeneratedCaption[];
}

export function RecentContentList({
  ideas,
  scripts,
  captions,
}: RecentContentListProps) {
  const router = useRouter();
  const combined = [
    ...scripts.map((s) => ({
      id: s.id,
      type: "Script" as const,
      title: s.title,
      snippet: s.hook,
      platform: s.platform,
      language: s.language,
      date: s.createdAt,
      href: "/scripts",
      isPreviewSample: s.isPreviewSample,
      Icon: FileText,
    })),
    ...ideas.map((i) => ({
      id: i.id,
      type: "Idea" as const,
      title: i.title,
      snippet: i.hook,
      platform: i.platform,
      language: i.language,
      date: i.createdAt,
      href: "/ideas",
      isPreviewSample: i.isPreviewSample,
      Icon: Lightbulb,
    })),
    ...captions.map((c) => ({
      id: c.id,
      type: "Caption" as const,
      title: c.topic,
      snippet: c.captionText,
      platform: c.platform,
      language: c.language,
      date: c.createdAt,
      href: "/captions",
      isPreviewSample: c.isPreviewSample,
      Icon: MessageSquareQuote,
    })),
  ].slice(0, 5);

  if (combined.length === 0) {
    return (
      <EmptyState
        title="No content created yet"
        description="Start by generating your first Reel idea, YouTube script, or caption."
        actionLabel="Open AI Ideas"
        onAction={() => {
          router.push("/ideas");
        }}
      />
    );
  }

  return (
    <Card>
      <CardHeader
        title="Recent Workspace Content"
        subtitle="Your latest ideas, scripts, and captions"
        action={
          <Link
            href="/saved"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#9E85FF] hover:text-white"
          >
            View Saved Library <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="space-y-3">
        {combined.map((item) => {
          const Icon = item.Icon;
          return (
            <Link
              key={item.id}
              href={item.href}
              className="block rounded-xl border border-white/[0.06] bg-[#0B0B12]/60 p-3.5 transition-colors hover:border-[#7957F5]/50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#C3B3FF]">
                    <Icon className="h-3.5 w-3.5" />
                    {item.type}
                  </span>
                  <PlatformBadge platform={item.platform} />
                  <Badge variant="neutral">{item.language}</Badge>
                  {item.isPreviewSample && (
                    <Badge variant="preview">UI Preview</Badge>
                  )}
                </div>
                <span className="text-[11px] text-[#7C7C96]">{item.date}</span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-white">
                {item.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-[#A1A1B5]">
                {item.snippet}
              </p>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
