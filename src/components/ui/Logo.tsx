import React from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

export function Logo({
  href = "/",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7957F5] to-[#5635D6] shadow-lg shadow-[#7957F5]/30 transition-transform group-hover:scale-105">
        <Sparkles className="h-4 w-4 text-white" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-base font-bold tracking-tight text-white">
            CreatorOS <span className="text-[#9E85FF]">AI</span>
          </span>
          <span className="text-[10px] font-medium text-[#A1A1B5] mt-0.5">
            Made for Indian Creators
          </span>
        </div>
      )}
    </Link>
  );
}
