import React from "react";

type BadgeVariant =
  | "purple"
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "preview";

const variantStyles: Record<BadgeVariant, string> = {
  purple: "bg-[#7957F5]/20 text-[#C3B3FF] border-[#7957F5]/40",
  neutral: "bg-white/5 text-[#C4C4D8] border-white/10",
  success: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  warning: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  danger: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  preview: "bg-sky-500/15 text-sky-300 border-sky-500/30",
};

export function Badge({
  children,
  variant = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
