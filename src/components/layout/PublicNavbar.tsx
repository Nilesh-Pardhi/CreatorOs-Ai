"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0B12]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Logo href="/" />

        <nav className="hidden md:flex items-center gap-7 text-sm text-[#C4C4D8]">
          <Link href="/#features" className="hover:text-white transition-colors">
            Features
          </Link>
          <Link href="/#platforms" className="hover:text-white transition-colors">
            Platforms
          </Link>
          <Link href="/pricing" className="hover:text-white transition-colors">
            Pricing
          </Link>
          <Link href="/dashboard" className="hover:text-white transition-colors">
            Workspace Demo
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Log in
            </Button>
          </Link>
          <Link href="/signup">
            <Button size="sm">Start Free</Button>
          </Link>
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden rounded-lg p-2 text-[#C4C4D8] hover:bg-white/5 hover:text-white"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[#0B0B12] px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-sm text-[#C4C4D8]">
            <Link
              href="/#features"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-white/5 hover:text-white"
            >
              Features
            </Link>
            <Link
              href="/#platforms"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-white/5 hover:text-white"
            >
              Platforms
            </Link>
            <Link
              href="/pricing"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-white/5 hover:text-white"
            >
              Pricing
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-white/5 hover:text-white"
            >
              Workspace Demo
            </Link>
          </div>
          <div className="flex gap-2 pt-2">
            <Link href="/login" className="flex-1">
              <Button variant="secondary" className="w-full" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/signup" className="flex-1">
              <Button className="w-full" size="sm">
                Start Free
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
