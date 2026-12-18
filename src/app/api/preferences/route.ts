import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { creatorPreferencesSchema } from "@/lib/validations/creator";

export async function GET() {
  if (!getSupabaseConfig().isConfigured) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [profileRes, prefsRes, subRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("creator_preferences")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (profileRes.error || prefsRes.error || subRes.error) {
    return NextResponse.json(
      {
        error:
          profileRes.error?.message ||
          prefsRes.error?.message ||
          subRes.error?.message ||
          "Failed to load creator preferences.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    profile: profileRes.data,
    preferences: prefsRes.data,
    subscription: subRes.data,
  });
}

export async function PUT(request: Request) {
  if (!getSupabaseConfig().isConfigured) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = creatorPreferencesSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid creator preferences.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const derivedHandle =
      input.handle?.trim() ||
      `@${input.creatorName.toLowerCase().replace(/[^a-z0-9]+/g, "")}`;

    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        email: user.email ?? "",
        full_name: input.creatorName,
        handle: derivedHandle,
        city: input.city || "India",
        onboarding_completed: true,
      },
      { onConflict: "id" }
    );

    if (profileError) {
      return NextResponse.json(
        { error: profileError.message },
        { status: 500 }
      );
    }

    const { data: preferences, error: prefsError } = await supabase
      .from("creator_preferences")
      .upsert(
        {
          user_id: user.id,
          creator_name: input.creatorName,
          niche: input.niche,
          platforms: input.platforms,
          preferred_language: input.preferredLanguage,
          target_audience: input.audience,
          content_style: input.contentStyle,
          posting_frequency: input.postingFrequency,
        },
        { onConflict: "user_id" }
      )
      .select()
      .single();

    if (prefsError) {
      return NextResponse.json({ error: prefsError.message }, { status: 500 });
    }

    await supabase.from("usage_logs").insert({
      user_id: user.id,
      action_type: "preferences_saved",
      platform: input.platforms[0],
      metadata: {
        niche: input.niche,
        preferred_language: input.preferredLanguage,
      },
    });

    return NextResponse.json({ preferences });
  } catch {
    return NextResponse.json(
      { error: "Unable to save creator preferences." },
      { status: 400 }
    );
  }
}
