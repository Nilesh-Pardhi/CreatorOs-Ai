import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function logServerError(params: {
  supabase?: SupabaseClient | null;
  userId?: string | null;
  route: string;
  errorCode: string;
  error: unknown;
  context?: Record<string, unknown>;
}) {
  const rawMessage =
    params.error instanceof Error
      ? params.error.message
      : typeof params.error === "string"
      ? params.error
      : "Unexpected server error";

  // Never log secrets or long stack dumps
  const sanitizedMessage = rawMessage
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, "[REDACTED_KEY]")
    .replace(/eyJ[0-9A-Za-z\-_]+\.[0-9A-Za-z\-_]+\.[0-9A-Za-z\-_]+/g, "[REDACTED_JWT]")
    .slice(0, 500);

  console.error(`[CreatorOS Error] ${params.route} (${params.errorCode}):`, sanitizedMessage);

  if (!params.supabase) return;

  try {
    await params.supabase.from("error_logs").insert({
      user_id: params.userId ?? null,
      route: params.route,
      error_code: params.errorCode,
      message: sanitizedMessage,
      context: params.context ?? {},
    });
  } catch {
    // Do not throw from error logger
  }
}
