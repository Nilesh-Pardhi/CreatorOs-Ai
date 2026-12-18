"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PlatformBadge } from "@/components/ui/PlatformBadge";
import { EmptyState } from "@/components/ui/AsyncStates";
import { CalendarPost } from "@/types/creator";

const statusVariantMap: Record<
  CalendarPost["status"],
  "neutral" | "success" | "purple" | "warning"
> = {
  Idea: "neutral",
  Draft: "warning",
  Ready: "purple",
  Published: "success",
};

export function CalendarPreview({ posts }: { posts: CalendarPost[] }) {
  const router = useRouter();
  const upcoming = posts.slice(0, 4);

  if (upcoming.length === 0) {
    return (
      <EmptyState
        title="Your content calendar is empty"
        description="Plan your weekly Instagram Reels, YouTube Shorts, and Facebook posts in one view."
        actionLabel="Plan a Post"
        onAction={() => {
          router.push("/calendar");
        }}
        icon={<CalendarDays className="h-6 w-6" />}
      />
    );
  }

  return (
    <Card>
      <CardHeader
        title="Content Calendar Preview"
        subtitle="Upcoming content plan (IST)"
        action={
          <Link
            href="/calendar"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#9E85FF] hover:text-white"
          >
            Full Calendar <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="space-y-3">
        {upcoming.map((post) => (
          <div
            key={post.id}
            className="rounded-xl border border-white/[0.06] bg-[#0B0B12]/60 p-3.5 flex flex-col gap-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <PlatformBadge platform={post.platform} />
                <Badge variant={statusVariantMap[post.status]}>
                  {post.status}
                </Badge>
                {post.isPreviewSample && (
                  <Badge variant="preview">UI Preview</Badge>
                )}
              </div>
              <span className="text-[11px] text-[#A1A1B5]">{post.contentType}</span>
            </div>

            <p className="text-sm font-semibold text-white">{post.title}</p>

            <div className="flex items-center gap-3 text-xs text-[#A1A1B5]">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5 text-[#9E85FF]" />
                {post.date}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#9E85FF]" />
                {post.timeSlot}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
