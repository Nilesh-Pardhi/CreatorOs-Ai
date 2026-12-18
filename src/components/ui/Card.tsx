import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export function Card({ children, className = "", hover = false }: CardProps) {
  return (
    <div
      className={`rounded-2xl bg-[#171725] border border-white/[0.08] p-5 ${
        hover
          ? "transition-all duration-200 hover:border-[#7957F5]/50 hover:shadow-lg hover:shadow-[#7957F5]/10"
          : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
      <div>
        <h2 className="text-base sm:text-lg font-semibold text-white">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[#A1A1B5] mt-0.5">{subtitle}</p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
