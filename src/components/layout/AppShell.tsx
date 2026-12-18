"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bookmark,
  CalendarDays,
  CreditCard,
  FileText,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  MessageSquareHeart,
  MessageSquareQuote,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Badge } from "@/components/ui/Badge";
import { useWorkspace } from "@/context/WorkspaceContext";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "AI Ideas", href: "/ideas", icon: Lightbulb },
  { label: "Script Generator", href: "/scripts", icon: FileText },
  { label: "Caption Generator", href: "/captions", icon: MessageSquareQuote },
  { label: "Content Calendar", href: "/calendar", icon: CalendarDays },
  { label: "Saved Content", href: "/saved", icon: Bookmark },
  { label: "Usage & Credits", href: "/usage", icon: Activity },
  { label: "Upgrade Plan", href: "/upgrade", icon: CreditCard },
  { label: "Beta Feedback", href: "/feedback", icon: MessageSquareHeart },
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Admin Overview", href: "/admin", icon: ShieldCheck },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const {
    profile,
    subscriptionTier,
    creditQuota,
    isPreviewMode,
    loadPreviewSamples,
    clearWorkspaceToEmpty,
    logout,
  } = useWorkspace();

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    router.push("/login");
    router.refresh();
  }

  const tierLabel =
    subscriptionTier === "creator"
      ? "Creator Plan"
      : subscriptionTier === "pro"
      ? "Pro Plan"
      : "Free Plan";

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
              active
                ? "bg-[#7957F5] text-white shadow-lg shadow-[#7957F5]/25"
                : "text-[#B4B4CA] hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#0B0B12] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/[0.08] bg-[#0E0E18] px-4 py-5">
        <div className="px-2 mb-6">
          <Logo href="/dashboard" />
        </div>

        <div className="flex-1 overflow-y-auto">{renderSidebarLinks()}</div>

        <div className="mt-6 space-y-3 border-t border-white/[0.08] pt-4">
          <Link
            href="/upgrade"
            className="flex items-center justify-between rounded-xl border border-[#7957F5]/30 bg-[#171725] p-3 hover:border-[#7957F5] transition-colors"
          >
            <div>
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-[#9E85FF]" />
                {tierLabel}
              </p>
              <p className="text-[11px] text-[#A1A1B5] mt-0.5">
                {creditQuota
                  ? `${creditQuota.remainingCreditsThisMonth}/${creditQuota.monthlyCreditsLimit} credits left`
                  : "Upgrade or manage plan"}
              </p>
            </div>
            <Sparkles className="h-4 w-4 text-[#9E85FF]" />
          </Link>

          <div className="rounded-xl bg-[#171725] border border-white/[0.06] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {profile.name}
                </p>
                <p className="truncate text-[11px] text-[#A1A1B5]">
                  {profile.handle} • {profile.primaryLanguage}
                </p>
              </div>
              <Link
                href="/onboarding"
                className="text-[11px] text-[#9E85FF] hover:underline shrink-0"
              >
                Edit
              </Link>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0B12] px-3 py-1.5 text-xs font-medium text-[#C4C4D8] hover:text-white hover:border-rose-500/40 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              {loggingOut ? "Signing out..." : "Log out"}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 bg-[#0E0E18] border-r border-white/[0.08] p-4 flex flex-col z-50">
            <div className="flex items-center justify-between mb-6 px-1">
              <Logo href="/dashboard" />
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-[#A1A1B5] hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderSidebarLinks(() => setSidebarOpen(false))}
            </div>
            <div className="pt-4 border-t border-white/[0.08] space-y-2">
              <Link
                href="/upgrade"
                onClick={() => setSidebarOpen(false)}
                className="block rounded-xl bg-[#171725] p-3 text-xs text-white border border-white/10"
              >
                Upgrade Plan & Credits →
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#171725] p-3 text-xs font-medium text-rose-200 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {loggingOut ? "Signing out..." : "Log out"}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0B12]/90 backdrop-blur-xl px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-xl border border-white/10 bg-[#171725] p-2 text-white hover:bg-[#1F1F32]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-bold text-white truncate">
                    {title}
                  </h1>
                  {isPreviewMode && (
                    <Badge variant="preview">UI Preview Samples Active</Badge>
                  )}
                </div>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-[#A1A1B5] truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {isPreviewMode ? (
                <button
                  type="button"
                  onClick={clearWorkspaceToEmpty}
                  title="Return to your live Supabase workspace"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#171725] px-3 py-1.5 text-xs text-[#C4C4D8] hover:text-white hover:border-white/20 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Exit Preview Samples
                </button>
              ) : (
                <button
                  type="button"
                  onClick={loadPreviewSamples}
                  title="Preview UI with sample Indian creator templates"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#7957F5]/40 bg-[#7957F5]/15 px-3 py-1.5 text-xs text-[#C3B3FF] hover:bg-[#7957F5]/25 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Load Preview Samples
                </button>
              )}
              {actions}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
