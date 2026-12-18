"use client";

import React from "react";
import { AsyncViewMode } from "@/types/creator";

const modes: { id: AsyncViewMode; label: string }[] = [
  { id: "ready", label: "Live View" },
  { id: "loading", label: "Loading State" },
  { id: "empty", label: "Empty State" },
  { id: "error", label: "Error State" },
];

export function PreviewStateSwitcher({
  value,
  onChange,
}: {
  value: AsyncViewMode;
  onChange: (mode: AsyncViewMode) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#171725] p-1">
      <span className="px-2 text-[11px] font-medium text-[#A1A1B5]">
        UI State:
      </span>
      {modes.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onChange(m.id)}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
            value === m.id
              ? "bg-[#7957F5] text-white"
              : "text-[#A1A1B5] hover:text-white hover:bg-white/5"
          }`}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}
