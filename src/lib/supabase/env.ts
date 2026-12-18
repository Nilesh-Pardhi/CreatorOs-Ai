export function getSupabaseConfig() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  let url = rawUrl;
  try {
    if (rawUrl.startsWith("https://") || rawUrl.startsWith("http://")) {
      url = new URL(rawUrl).origin;
    }
  } catch {
    url = rawUrl;
  }

  const isConfigured =
    url.startsWith("https://") &&
    !url.includes("your-project-ref") &&
    anonKey.length > 20 &&
    !anonKey.includes("your-public-anon-key");

  return {
    url,
    anonKey,
    isConfigured,
  };
}

export function getSiteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000")
  );
}
