"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useWorkspace } from "@/context/WorkspaceContext";

export default function SignupPage() {
  const router = useRouter();
  const { refreshWorkspace } = useWorkspace();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verificationSent, setVerificationSent] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (fullName.trim().length < 2) {
      setError("Please enter your full name or creator channel name.");
      return;
    }
    if (!email.trim().includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Unable to create account.");
        setLoading(false);
        return;
      }

      if (data.requiresEmailVerification) {
        setVerificationSent(true);
        setLoading(false);
        return;
      }

      await refreshWorkspace();
      router.push("/onboarding");
      router.refresh();
    } catch {
      setError("Network error during signup. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0B12] text-white flex flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <Logo href="/" />
          <Badge variant="purple">Free Starter Account</Badge>
          <h1 className="text-2xl font-bold text-white">
            Create your CreatorOS account
          </h1>
          <p className="text-sm text-[#A1A1B5]">
            Built for Indian solo creators, educators, and storytelling brands.
          </p>
        </div>

        <Card className="p-6 sm:p-7">
          {verificationSent ? (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-white">
                Check your inbox to verify
              </h2>
              <p className="text-sm text-[#A1A1B5]">
                We sent a confirmation link to{" "}
                <span className="font-medium text-white">{email}</span>. Click
                it to activate your account and complete creator onboarding.
              </p>
              <Link href="/login" className="block pt-2">
                <Button variant="secondary" className="w-full">
                  Return to Login
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSignup} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Creator Name
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-[#7C7C96] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Priya Verma"
                    autoComplete="name"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                  />
                </div>
              </div>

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
                    placeholder="priya@example.com"
                    autoComplete="email"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B12] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6B85] focus:border-[#7957F5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C4C4D8] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#7C7C96] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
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
                {loading ? "Creating Account..." : "Continue to Onboarding"}
              </Button>
            </form>
          )}

          <div className="mt-5 pt-5 border-t border-white/[0.08] text-center text-xs text-[#A1A1B5]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#9E85FF] hover:text-white"
            >
              Log in
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
