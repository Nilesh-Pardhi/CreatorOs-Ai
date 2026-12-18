import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./env";

/**
 * Server-only Supabase admin client (uses SUPABASE_SERVICE_ROLE_KEY).
 * NEVER import this file in Client Components or expose SUPABASE_SERVICE_ROLE_KEY to NEXT_PUBLIC_.
 */
export function createAdminClient() {
  const { url, isConfigured } = getSupabaseConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

  const isServiceRoleConfigured =
    isConfigured &&
    serviceRoleKey.length > 20 &&
    !serviceRoleKey.includes("your-service-role-key");

  if (!isServiceRoleConfigured) {
    return null;
  }

  return createSupabaseClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function isAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  const raw = process.env.ADMIN_EMAILS?.trim() ?? "";
  if (!raw) return false;
  const allowed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}
