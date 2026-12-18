"use client";

import React from "react";
import { AlertTriangle, Inbox, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "./Button";
import { Card } from "./Card";

export function LoadingState({
  title = "Preparing your workspace...",
  description = "Fetching your creator drafts and templates.",
  cards = 3,
}: {
  title?: string;
  description?: string;
  cards?: number;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border border-[#7957F5]/30 bg-[#171725] p-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7957F5]/20 text-[#C3B3FF]">
          <Sparkles className="h-4 w-4 animate-pulse" />
        </div>
        <div>
          <p className="text-sm font-medium text-white">{title}</p>
          <p className="text-xs text-[#A1A1B5]">{description}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, idx) => (
          <Card key={idx} className="animate-pulse space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-5 w-24 rounded-full bg-white/10" />
              <div className="h-5 w-16 rounded-full bg-white/10" />
            </div>
            <div className="h-5 w-3/4 rounded-lg bg-white/10" />
            <div className="space-y-2">
              <div className="h-3.5 w-full rounded bg-white/5" />
              <div className="h-3.5 w-5/6 rounded bg-white/5" />
            </div>
            <div className="pt-2 flex gap-2">
              <div className="h-8 w-24 rounded-lg bg-white/10" />
              <div className="h-8 w-20 rounded-lg bg-white/5" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
  icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7957F5]/15 border border-[#7957F5]/30 text-[#C3B3FF]">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#A1A1B5]">{description}</p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <Button onClick={onAction}>{actionLabel}</Button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <Button variant="secondary" onClick={onSecondaryAction}>
              {secondaryLabel}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't complete that request right now. Please try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="border-rose-500/30 bg-rose-950/10 py-10 px-6 text-center flex flex-col items-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#C4C4D8]">{description}</p>
      {onRetry && (
        <Button
          variant="secondary"
          className="mt-5"
          icon={<RefreshCw className="h-4 w-4" />}
          onClick={onRetry}
        >
          Try Again
        </Button>
      )}
    </Card>
  );
}
