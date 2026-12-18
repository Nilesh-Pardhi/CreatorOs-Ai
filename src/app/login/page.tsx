"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Lock, Mail, Wrench } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useWorkspace } from "@/context/WorkspaceContext";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshWorkspace } = useWorkspace();

  const nextUrl = searchParams.get("next");
  const setupRequired = searchParams.get("setup") === "required";
  const callbackError = searchParams.get("error") === "auth_callback_failed";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    callbackError
      ? "Email confirmation or reset link expired. Please try again."
      : ""
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email.trim().includes("@") || password.length === 0) {
      setError("Please enter your email address and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        setLoading(false);
        return;
      }

      await refreshWorkspace();
      const target =
        nextUrl && nextUrl.startsWith("/")
          ? nextUrl
          : data.onboardingCompleted
          ? "/dashboard"
          : "/onboarding";
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="flex flex-col items-center text-center space-y-3">
        <Logo href="/" />
        <Badge variant="purple">Supabase Auth</Badge>
        <h1 className="text-2xl font-bold text-white">Welcome back, Creator</h1>
        <p className="text-sm text-[#A1A1B5]">
          Log in to access your protected workspace, scripts, and calendar.
        </p>
      </div>

      {setupRequired && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <Wrench className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
          <div>
            <p className="font-semibold text-amber-100">
              Supabase configuration required
            </p>
            <p className="mt-1 text-amber-200/90">
              Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
              <code>.env.local</code> and run{" "}
              <code>supabase/migrations/001_initial_schema.sql</code> to unlock
              private routes.
            </p>
          </div>
        </div>
      )}

      <Card className="p-6 sm:p-7">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-[#7C7C96] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B12] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-[#C4C4D8]">
                Password
              </label>
              <Link
                href="/reset-password"
                className="text-[11px] font-medium text-[#9E85FF] hover:text-white"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="h-4 w-4 text-[#7C7C96] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B12] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
              />
            </div>
          </div>

          <Button
            type="submit"
            loading={loading}
            className="w-full"
            icon={<ArrowRight className="h-4 w-4" />}
          >
            {loading ? "Signing in..." : "Log in to Workspace"}
          </Button>
        </form>

        <div className="mt-5 pt-5 border-t border-white/[0.08] text-center text-xs text-[#A1A1B5]">
          New to CreatorOS AI?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#9E85FF] hover:text-white"
          >
            Create a free account
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#0B0B12] text-white flex flex-col justify-center px-4 py-12 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-md rounded-2xl bg-[#171725] p-8 text-center text-sm text-[#A1A1B5]">
            Loading login...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
