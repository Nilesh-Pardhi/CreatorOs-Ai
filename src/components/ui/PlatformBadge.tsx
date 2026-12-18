import React from "react";
import {
  AtSign,
  Briefcase,
  Camera,
  Play,
  Share2,
} from "lucide-react";
import { Platform } from "@/types/creator";

const platformConfig: Record<
  Platform,
  { colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  Instagram: {
    colorClass: "bg-pink-500/15 text-pink-300 border-pink-500/30",
    Icon: Camera,
  },
  YouTube: {
    colorClass: "bg-red-500/15 text-red-300 border-red-500/30",
    Icon: Play,
  },
  Facebook: {
    colorClass: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    Icon: Share2,
  },
  LinkedIn: {
    colorClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    Icon: Briefcase,
  },
  X: {
    colorClass: "bg-white/10 text-zinc-200 border-white/20",
    Icon: AtSign,
  },
};

export function PlatformBadge({ platform }: { platform: Platform }) {
  const { colorClass, Icon } = platformConfig[platform];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${colorClass}`}
    >
      <Icon className="h-3 w-3" />
      {platform}
    </span>
  );
}
