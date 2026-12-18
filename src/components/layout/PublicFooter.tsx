import React from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

export function PublicFooter() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#0B0B12] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo href="/" />
          <p className="mt-3 max-w-sm text-sm text-[#A1A1B5]">
            AI-powered content creation workspace built for Indian creators
            across Instagram, YouTube, Facebook, LinkedIn, and X.
          </p>
        </div>

        <div className="flex flex-wrap gap-6 text-sm text-[#A1A1B5]">
          <Link href="/pricing" className="hover:text-white transition-colors">
            Pricing
          </Link>
          <Link href="/login" className="hover:text-white transition-colors">
            Login
          </Link>
          <Link href="/signup" className="hover:text-white transition-colors">
            Signup
          </Link>
          <Link href="/onboarding" className="hover:text-white transition-colors">
            Onboarding
          </Link>
          <Link href="/dashboard" className="hover:text-white transition-colors">
            Dashboard
          </Link>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-7xl border-t border-white/[0.06] pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7C7C96]">
        <p>© 2026 CreatorOS AI. Built for creators in India.</p>
        <p>Frontend Workspace Preview — Local browser storage enabled.</p>
      </div>
    </footer>
  );
}
