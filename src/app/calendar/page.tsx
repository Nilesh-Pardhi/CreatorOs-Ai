"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  FileText,
  Info,
  MessageSquareQuote,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PlatformBadge } from "@/components/ui/PlatformBadge";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui/AsyncStates";
import { PreviewStateSwitcher } from "@/components/ui/PreviewStateSwitcher";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  AsyncViewMode,
  CalendarPost,
  CalendarStatus,
  Platform,
} from "@/types/creator";

type CalendarViewMode = "month" | "week" | "day";

const PLATFORMS: Platform[] = [
  "Instagram",
  "YouTube",
  "Facebook",
  "LinkedIn",
  "X",
];
const CONTENT_TYPES: CalendarPost["contentType"][] = [
  "Reel",
  "YouTube Short",
  "Long Video",
  "Carousel",
  "Post",
];
const STATUSES: CalendarStatus[] = ["Idea", "Draft", "Ready", "Published"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const statusBadgeVariant: Record<
  CalendarStatus,
  "neutral" | "warning" | "purple" | "success"
> = {
  Idea: "neutral",
  Draft: "warning",
  Ready: "purple",
  Published: "success",
};

const statusDotColor: Record<CalendarStatus, string> = {
  Idea: "bg-zinc-400",
  Draft: "bg-amber-400",
  Ready: "bg-[#9E85FF]",
  Published: "bg-emerald-400",
};

function toDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

function buildMonthGrid(anchorDate: Date): Array<{ date: Date; inMonth: boolean }> {
  const firstOfMonth = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    1
  );
  const start = getMondayOfWeek(firstOfMonth);
  const cells: Array<{ date: Date; inMonth: boolean }> = [];

  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push({
      date: d,
      inMonth: d.getMonth() === anchorDate.getMonth(),
    });
  }
  return cells;
}

function buildWeekDays(anchorDate: Date): Date[] {
  const monday = getMondayOfWeek(anchorDate);
  return Array.from({ length: 7 }, (_, i) => {
    return new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + i
    );
  });
}

export default function ContentCalendarPage() {
  const {
    calendarPosts,
    scripts,
    captions,
    isHydrated,
    saveCalendarPost,
    updateCalendarPostStatus,
    removeCalendarPost,
    loadPreviewSamples,
  } = useWorkspace();

  const todayIso = "2026-12-18";

  // View & Navigation state
  const [calendarView, setCalendarView] = useState<CalendarViewMode>("month");
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [filterPlatform, setFilterPlatform] = useState<Platform | "All">("All");
  const [filterStatus, setFilterStatus] = useState<CalendarStatus | "All">(
    "All"
  );
  const [viewMode, setViewMode] = useState<AsyncViewMode>("ready");

  // Modal / Form state (Add & Edit Post)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<Platform>("Instagram");
  const [scheduledDate, setScheduledDate] = useState(todayIso);
  const [timeSlot, setTimeSlot] = useState("07:30 PM IST");
  const [contentType, setContentType] =
    useState<CalendarPost["contentType"]>("Reel");
  const [status, setStatus] = useState<CalendarStatus>("Idea");
  const [caption, setCaption] = useState("");
  const [scriptId, setScriptId] = useState<string>("");
  const [scriptTitle, setScriptTitle] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  const anchorDate = useMemo(() => parseDateIso(selectedDate), [selectedDate]);
  const monthCells = useMemo(() => buildMonthGrid(anchorDate), [anchorDate]);
  const weekDays = useMemo(() => buildWeekDays(anchorDate), [anchorDate]);

  const filteredPosts = useMemo(() => {
    return calendarPosts
      .filter((p) =>
        filterPlatform === "All" ? true : p.platform === filterPlatform
      )
      .filter((p) => (filterStatus === "All" ? true : p.status === filterStatus))
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [calendarPosts, filterPlatform, filterStatus]);

  const postsByDate = useMemo(() => {
    const map = new Map<string, CalendarPost[]>();
    for (const post of filteredPosts) {
      const existing = map.get(post.date) ?? [];
      existing.push(post);
      map.set(post.date, existing);
    }
    return map;
  }, [filteredPosts]);

  function openAddModal(defaultDate?: string) {
    setEditingId(null);
    setTitle("");
    setPlatform("Instagram");
    setScheduledDate(defaultDate || selectedDate);
    setTimeSlot("07:30 PM IST");
    setContentType("Reel");
    setStatus("Idea");
    setCaption("");
    setScriptId("");
    setScriptTitle("");
    setNotes("");
    setFormError("");
    setIsModalOpen(true);
  }

  function openEditModal(post: CalendarPost) {
    setEditingId(post.id);
    setTitle(post.title);
    setPlatform(post.platform);
    setScheduledDate(post.date);
    setTimeSlot(post.timeSlot);
    setContentType(post.contentType);
    setStatus(post.status);
    setCaption(post.caption ?? "");
    setScriptId(post.scriptId ?? "");
    setScriptTitle(post.scriptTitle ?? "");
    setNotes(post.notes ?? "");
    setFormError("");
    setIsModalOpen(true);
  }

  async function handleSavePost(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    if (title.trim().length < 3) {
      setFormError("Post title must be at least 3 characters.");
      return;
    }

    const matchedScript = scripts.find((s) => s.id === scriptId);
    const resolvedScriptId =
      scriptId &&
      !scriptId.startsWith("script-preview-") &&
      !scriptId.startsWith("draft-script-")
        ? scriptId
        : null;
    const resolvedScriptTitle =
      matchedScript?.title || scriptTitle.trim() || "";

    setSubmitting(true);
    try {
      await saveCalendarPost({
        id: editingId ?? undefined,
        title: title.trim(),
        platform,
        date: scheduledDate,
        timeSlot: timeSlot.trim() || "07:30 PM IST",
        contentType,
        status,
        caption: caption.trim(),
        scriptId: resolvedScriptId,
        scriptTitle: resolvedScriptTitle,
        notes: notes.trim() || undefined,
      });
      setSelectedDate(scheduledDate);
      setIsModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save calendar post."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: CalendarStatus) {
    setActionError("");
    try {
      await updateCalendarPostStatus(id, nextStatus);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update post status."
      );
    }
  }

  async function handleDelete(id: string) {
    setActionError("");
    try {
      await removeCalendarPost(id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete post."
      );
    }
  }

  function shiftRange(direction: -1 | 1) {
    const next = new Date(anchorDate);
    if (calendarView === "month") {
      next.setMonth(next.getMonth() + direction);
    } else if (calendarView === "week") {
      next.setDate(next.getDate() + direction * 7);
    } else {
      next.setDate(next.getDate() + direction);
    }
    setSelectedDate(toDateIso(next));
  }

  const headerPeriodLabel = useMemo(() => {
    if (calendarView === "month") {
      return anchorDate.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      });
    }
    if (calendarView === "week") {
      const start = weekDays[0];
      const end = weekDays[6];
      return `${start.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })} – ${end.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}`;
    }
    return anchorDate.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [calendarView, anchorDate, weekDays]);

  const effectiveMode: AsyncViewMode = !isHydrated ? "loading" : viewMode;

  const dayPosts = postsByDate.get(selectedDate) ?? [];

  return (
    <AppShell
      title="Content Calendar"
      subtitle="Plan monthly, weekly, and daily content across Indian platforms"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <PreviewStateSwitcher value={viewMode} onChange={setViewMode} />
          <Button
            size="sm"
            onClick={() => openAddModal()}
            icon={<Plus className="h-4 w-4" />}
          >
            Add Post
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Explicit Planning-Only Scope Notice */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#171725] px-4 py-3 text-xs text-[#C4C4D8]">
          <div className="flex items-center gap-2.5">
            <Info className="h-4 w-4 shrink-0 text-[#9E85FF]" />
            <span>
              <strong className="text-white">Content Planning Mode:</strong>{" "}
              Organize dates, captions, scripts, and statuses in Supabase. This
              version is for planning only and does not publish automatically.
            </span>
          </div>
          <span className="text-[11px] text-[#A1A1B5]">
            Showing {filteredPosts.length} planned post
            {filteredPosts.length === 1 ? "" : "s"}
          </span>
        </div>

        {actionError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Controls Bar: View Switcher, Date Nav, Platform & Status Filters */}
        <Card className="p-4 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Monthly / Weekly / Daily View Switcher */}
            <div className="inline-flex rounded-xl border border-white/10 bg-[#0B0B12] p-1 self-start">
              {(
                [
                  { id: "month", label: "Monthly" },
                  { id: "week", label: "Weekly" },
                  { id: "day", label: "Daily" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCalendarView(tab.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    calendarView === tab.id
                      ? "bg-[#7957F5] text-white"
                      : "text-[#A1A1B5] hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Date Range Navigator */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Previous period"
                onClick={() => shiftRange(-1)}
                className="rounded-xl border border-white/10 bg-[#0B0B12] p-2 text-[#C4C4D8] hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[170px] text-center text-sm font-semibold text-white">
                {headerPeriodLabel}
              </span>
              <button
                type="button"
                aria-label="Next period"
                onClick={() => shiftRange(1)}
                className="rounded-xl border border-white/10 bg-[#0B0B12] p-2 text-[#C4C4D8] hover:text-white cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedDate(todayIso)}
              >
                Today
              </Button>
            </div>
          </div>

          {/* Filters: Platform + Status */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#A1A1B5] mr-1">
                Platform:
              </span>
              {(["All", ...PLATFORMS] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFilterPlatform(p)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    filterPlatform === p
                      ? "bg-[#7957F5] text-white"
                      : "bg-[#0B0B12] border border-white/10 text-[#A1A1B5] hover:text-white"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#A1A1B5] mr-1">
                Status:
              </span>
              {(["All", ...STATUSES] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilterStatus(s)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    filterStatus === s
                      ? "bg-[#7957F5] text-white"
                      : "bg-[#0B0B12] border border-white/10 text-[#A1A1B5] hover:text-white"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {effectiveMode === "loading" && (
          <LoadingState
            title="Loading your Content Calendar..."
            description="Syncing monthly, weekly, and daily plans from Supabase."
            cards={3}
          />
        )}

        {effectiveMode === "error" && (
          <ErrorState
            title="Could not load Content Calendar"
            description="Simulated error state preview. Click Try Again to return."
            onRetry={() => setViewMode("ready")}
          />
        )}

        {effectiveMode === "empty" && (
          <EmptyState
            title="No posts match your calendar filters"
            description="Add a new content plan or load sample Indian creator preview entries."
            actionLabel="Add New Post"
            onAction={() => openAddModal()}
            secondaryLabel="Load Preview Samples"
            onSecondaryAction={() => {
              loadPreviewSamples();
              setFilterPlatform("All");
              setFilterStatus("All");
              setViewMode("ready");
            }}
            icon={<CalendarDays className="h-6 w-6" />}
          />
        )}

        {/* 1. MONTHLY CALENDAR VIEW */}
        {effectiveMode === "ready" && calendarView === "month" && (
          <div className="space-y-4">
            {/* Desktop/Tablet 7-Column Grid */}
            <Card className="hidden md:block p-3 overflow-hidden">
              <div className="grid grid-cols-7 gap-2 pb-2 border-b border-white/[0.08] text-center text-xs font-semibold text-[#A1A1B5]">
                {WEEKDAYS.map((wd) => (
                  <div key={wd} className="py-1">
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2 pt-2">
                {monthCells.map(({ date, inMonth }) => {
                  const iso = toDateIso(date);
                  const cellPosts = postsByDate.get(iso) ?? [];
                  const isSelected = iso === selectedDate;
                  const isToday = iso === todayIso;

                  return (
                    <div
                      key={iso}
                      onClick={() => setSelectedDate(iso)}
                      className={`min-h-[118px] rounded-xl border p-2 flex flex-col justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? "border-[#7957F5] bg-[#7957F5]/10"
                          : inMonth
                          ? "border-white/[0.07] bg-[#0B0B12]/70 hover:border-white/20"
                          : "border-white/[0.03] bg-[#0B0B12]/30 opacity-55"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-semibold ${
                            isToday
                              ? "bg-[#7957F5] text-white"
                              : "text-[#D1D1E3]"
                          }`}
                        >
                          {date.getDate()}
                        </span>

                        <button
                          type="button"
                          aria-label={`Add post on ${iso}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            openAddModal(iso);
                          }}
                          className="rounded-md p-1 text-[#7C7C96] hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-1.5 space-y-1">
                        {cellPosts.slice(0, 3).map((post) => (
                          <button
                            key={post.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(post);
                            }}
                            className="w-full text-left rounded-lg bg-[#171725] border border-white/[0.08] px-2 py-1 text-[11px] text-white hover:border-[#7957F5]/60 truncate flex items-center gap-1.5 cursor-pointer"
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                statusDotColor[post.status]
                              }`}
                            />
                            <span className="truncate">{post.title}</span>
                          </button>
                        ))}
                        {cellPosts.length > 3 && (
                          <p className="text-[10px] text-[#9E85FF] px-1">
                            +{cellPosts.length - 3} more
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Mobile Monthly Agenda List + Selected Day Inspector */}
            <Card className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Selected Day Plan: {selectedDate}
                  </h2>
                  <p className="text-xs text-[#A1A1B5]">
                    {dayPosts.length} post{dayPosts.length === 1 ? "" : "s"}{" "}
                    planned for this date
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setCalendarView("day")}
                  >
                    Open Daily Planner
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => openAddModal(selectedDate)}
                    icon={<Plus className="h-3.5 w-3.5" />}
                  >
                    Add on {selectedDate}
                  </Button>
                </div>
              </div>

              {dayPosts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 bg-[#0B0B12]/50 p-4 text-center text-xs text-[#A1A1B5]">
                  No posts planned for {selectedDate}. Click &ldquo;Add on{" "}
                  {selectedDate}&rdquo; to plan one.
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {dayPosts.map((post) => (
                    <CalendarPostCard
                      key={post.id}
                      post={post}
                      onEdit={() => openEditModal(post)}
                      onDelete={() => void handleDelete(post.id)}
                      onStatusChange={(s) => void handleStatusChange(post.id, s)}
                    />
                  ))}
                </div>
              )}

              {/* Mobile-only full month chronological list */}
              <div className="md:hidden pt-3 border-t border-white/[0.08] space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1B5]">
                  All Filtered Posts ({filteredPosts.length})
                </h3>
                {filteredPosts.length === 0 ? (
                  <p className="text-xs text-[#7C7C96]">
                    No posts match the current filters.
                  </p>
                ) : (
                  filteredPosts.map((post) => (
                    <CalendarPostCard
                      key={post.id}
                      post={post}
                      onEdit={() => openEditModal(post)}
                      onDelete={() => void handleDelete(post.id)}
                      onStatusChange={(s) => void handleStatusChange(post.id, s)}
                    />
                  ))
                )}
              </div>
            </Card>
          </div>
        )}

        {/* 2. WEEKLY VIEW */}
        {effectiveMode === "ready" && calendarView === "week" && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {weekDays.map((dayDate) => {
              const iso = toDateIso(dayDate);
              const items = postsByDate.get(iso) ?? [];
              const isToday = iso === todayIso;

              return (
                <Card
                  key={iso}
                  className={`p-3 flex flex-col gap-3 ${
                    isToday ? "border-[#7957F5]/60" : ""
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                    <div>
                      <p className="text-[11px] font-medium text-[#A1A1B5]">
                        {dayDate.toLocaleDateString("en-IN", {
                          weekday: "short",
                        })}
                      </p>
                      <p className="text-sm font-bold text-white">
                        {dayDate.toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Add post on ${iso}`}
                      onClick={() => openAddModal(iso)}
                      className="rounded-lg border border-white/10 bg-[#0B0B12] p-1.5 text-[#C4C4D8] hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-[11px] text-[#6B6B85] py-4 text-center">
                      No posts planned
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {items.map((post) => (
                        <div
                          key={post.id}
                          className="rounded-xl border border-white/[0.08] bg-[#0B0B12] p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <PlatformBadge platform={post.platform} />
                            <button
                              type="button"
                              aria-label="Edit post"
                              onClick={() => openEditModal(post)}
                              className="text-[#A1A1B5] hover:text-white cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <p className="text-xs font-semibold text-white leading-snug">
                            {post.title}
                          </p>

                          <p className="text-[11px] text-[#A1A1B5]">
                            {post.contentType} • {post.timeSlot}
                          </p>

                          <select
                            aria-label="Change post status"
                            value={post.status}
                            onChange={(e) =>
                              void handleStatusChange(
                                post.id,
                                e.target.value as CalendarStatus
                              )
                            }
                            className="w-full rounded-lg border border-white/10 bg-[#171725] px-2 py-1 text-[11px] text-white focus:border-[#7957F5] focus:outline-none"
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {/* 3. DAILY CONTENT PLANNING VIEW */}
        {effectiveMode === "ready" && calendarView === "day" && (
          <div className="space-y-4">
            <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CalendarDays className="h-5 w-5 text-[#9E85FF]" />
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Daily Plan — {headerPeriodLabel}
                  </h2>
                  <p className="text-xs text-[#A1A1B5]">
                    {dayPosts.length} planned item
                    {dayPosts.length === 1 ? "" : "s"} for {selectedDate}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  aria-label="Pick daily planning date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-1.5 text-xs text-white focus:border-[#7957F5] focus:outline-none"
                />
                <Button
                  size="sm"
                  onClick={() => openAddModal(selectedDate)}
                  icon={<Plus className="h-4 w-4" />}
                >
                  Add Post for Day
                </Button>
              </div>
            </Card>

            {dayPosts.length === 0 ? (
              <EmptyState
                title={`No content planned for ${selectedDate}`}
                description="Add a Reel, YouTube Short, Long Video, Carousel, or Post for this day."
                actionLabel="Add Post for This Day"
                onAction={() => openAddModal(selectedDate)}
                secondaryLabel="Load Preview Samples"
                onSecondaryAction={() => loadPreviewSamples()}
                icon={<CalendarDays className="h-6 w-6" />}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {dayPosts.map((post) => (
                  <CalendarPostCard
                    key={post.id}
                    post={post}
                    onEdit={() => openEditModal(post)}
                    onDelete={() => void handleDelete(post.id)}
                    onStatusChange={(s) => void handleStatusChange(post.id, s)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Post Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <Card className="w-full max-w-2xl border-[#7957F5]/40 p-6 my-8">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 mb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {editingId ? "Edit Planned Post" : "Add New Planned Post"}
                </h2>
                <p className="text-xs text-[#A1A1B5]">
                  Saved directly to Supabase <code>content_calendar</code>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-[#A1A1B5] hover:bg-white/5 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePost} className="space-y-4">
              {formError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Post Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Top 3 Budget Mics for Indian Reels"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Platform
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as Platform)}
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Content Type
                  </label>
                  <select
                    value={contentType}
                    onChange={(e) =>
                      setContentType(
                        e.target.value as CalendarPost["contentType"]
                      )
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  >
                    {CONTENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as CalendarStatus)
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Scheduled Date
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Time Slot (IST)
                  </label>
                  <input
                    type="text"
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    placeholder="07:30 PM IST"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                    Script Reference (Saved Scripts)
                  </label>
                  <select
                    value={scriptId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScriptId(val);
                      const found = scripts.find((s) => s.id === val);
                      if (found) setScriptTitle(found.title);
                    }}
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3 py-2.5 text-sm text-white focus:border-[#7957F5] focus:outline-none"
                  >
                    <option value="">None / Custom script reference</option>
                    {scripts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.platform})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Script Reference Title / Note
                </label>
                <input
                  type="text"
                  value={scriptTitle}
                  onChange={(e) => setScriptTitle(e.target.value)}
                  placeholder="Optional script title or link note"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-medium text-[#C4C4D8]">
                    Caption
                  </label>
                  {captions.length > 0 && (
                    <select
                      aria-label="Fill from saved captions"
                      defaultValue=""
                      onChange={(e) => {
                        const found = captions.find(
                          (c) => c.id === e.target.value
                        );
                        if (found) {
                          setCaption(
                            `${found.captionVariations[0] ?? found.captionText}\n\n${found.hashtags.join(" ")}`
                          );
                        }
                      }}
                      className="rounded-lg border border-white/10 bg-[#0B0B12] px-2.5 py-1 text-[11px] text-[#C3B3FF] focus:outline-none"
                    >
                      <option value="">Quick-fill from saved captions...</option>
                      {captions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.topic} ({c.platform})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Draft or paste the post caption and hashtags here..."
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Planning Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="B-roll reminder, brand tag, thumbnail idea..."
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-white/[0.08]">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={submitting}>
                  {submitting
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Save to Calendar"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </AppShell>
  );
}

function CalendarPostCard({
  post,
  onEdit,
  onDelete,
  onStatusChange,
}: {
  post: CalendarPost;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: CalendarStatus) => void;
}) {
  return (
    <Card hover className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <PlatformBadge platform={post.platform} />
          <Badge variant="neutral">{post.contentType}</Badge>
          <Badge variant={statusBadgeVariant[post.status]}>{post.status}</Badge>
          {post.isPreviewSample && <Badge variant="preview">UI Preview</Badge>}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Edit post"
            onClick={onEdit}
            className="rounded-lg border border-white/10 bg-[#0B0B12] p-1.5 text-[#C4C4D8] hover:text-white cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Delete post"
            onClick={onDelete}
            className="rounded-lg border border-white/10 bg-[#0B0B12] p-1.5 text-[#A1A1B5] hover:border-rose-500/40 hover:text-rose-300 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <h3 className="text-base font-semibold text-white">{post.title}</h3>

      <div className="flex flex-wrap items-center gap-4 text-xs text-[#A1A1B5]">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-[#9E85FF]" />
          {post.date}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-[#9E85FF]" />
          {post.timeSlot}
        </span>
      </div>

      {post.scriptTitle && (
        <div className="flex items-center gap-2 rounded-lg bg-[#0B0B12] border border-white/[0.06] px-3 py-2 text-xs text-[#C3B3FF]">
          <FileText className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Script: {post.scriptTitle}</span>
        </div>
      )}

      {post.caption && (
        <div className="flex items-start gap-2 rounded-lg bg-[#0B0B12] border border-white/[0.06] px-3 py-2 text-xs text-[#D1D1E3]">
          <MessageSquareQuote className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#9E85FF]" />
          <p className="line-clamp-2 whitespace-pre-line">{post.caption}</p>
        </div>
      )}

      {post.notes && (
        <p className="text-[11px] text-[#8E8EA8]">{post.notes}</p>
      )}

      <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#A1A1B5]">Quick Status:</span>
        <select
          aria-label="Change post status"
          value={post.status}
          onChange={(e) => onStatusChange(e.target.value as CalendarStatus)}
          className="rounded-lg border border-white/10 bg-[#0B0B12] px-2.5 py-1 text-xs text-white focus:border-[#7957F5] focus:outline-none"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
    </Card>
  );
}
