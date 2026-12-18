import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { toggleSavedSchema } from "@/lib/validations/creator";

const tableMap = {
  idea: "content_ideas",
  script: "scripts",
  caption: "captions",
} as const;

export async function PATCH(request: Request) {
  if (!getSupabaseConfig().isConfigured) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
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
    const raw = await request.json();
    const parsed = toggleSavedSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid save request." },
        { status: 400 }
      );
    }

    const table = tableMap[parsed.data.category];
    const { error } = await supabase
      .from(table)
      .update({ is_saved: parsed.data.isSaved })
      .eq("id", parsed.data.id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to update saved status." },
      { status: 400 }
    );
  }
}
