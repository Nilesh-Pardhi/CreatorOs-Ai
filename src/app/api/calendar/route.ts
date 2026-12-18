import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import {
  calendarInputSchema,
  calendarStatusSchema,
} from "@/lib/validations/creator";

/**
 * GET /api/calendar
 * Returns the authenticated user's planned posts ordered by scheduled_date.
 */
export async function GET() {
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

  const { data, error } = await supabase
    .from("content_calendar")
    .select("*")
    .eq("user_id", user.id)
    .order("scheduled_date", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ posts: data ?? [] });
}

/**
 * POST /api/calendar
 * Creates a new content planning entry in Supabase `content_calendar`.
 */
export async function POST(request: Request) {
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
    const parsed = calendarInputSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid calendar input." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data, error } = await supabase
      .from("content_calendar")
      .insert({
        user_id: user.id,
        title: input.title,
        platform: input.platform,
        scheduled_date: input.date,
        time_slot: input.timeSlot,
        content_type: input.contentType,
        status: input.status,
        caption: input.caption,
        script_id: input.scriptId ?? null,
        script_title: input.scriptTitle,
        notes: input.notes ?? null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await supabase.from("usage_logs").insert({
      user_id: user.id,
      action_type: "calendar_planned",
      platform: input.platform,
      metadata: {
        content_type: input.contentType,
        status: input.status,
        scheduled_date: input.date,
      },
    });

    return NextResponse.json({ post: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to add calendar post." },
      { status: 400 }
    );
  }
}

/**
 * PUT /api/calendar
 * Edits an existing content planning entry owned by the authenticated user.
 */
export async function PUT(request: Request) {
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
    const parsed = calendarInputSchema
      .extend({ id: z.string().uuid("Invalid calendar entry ID.") })
      .safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid calendar update." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data, error } = await supabase
      .from("content_calendar")
      .update({
        title: input.title,
        platform: input.platform,
        scheduled_date: input.date,
        time_slot: input.timeSlot,
        content_type: input.contentType,
        status: input.status,
        caption: input.caption,
        script_id: input.scriptId ?? null,
        script_title: input.scriptTitle,
        notes: input.notes ?? null,
      })
      .eq("id", input.id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ post: data });
  } catch {
    return NextResponse.json(
      { error: "Failed to update calendar post." },
      { status: 400 }
    );
  }
}

/**
 * PATCH /api/calendar
 * Quick status update (Idea | Draft | Ready | Published).
 */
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
    const parsed = calendarStatusSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status update." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("content_calendar")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ post: data });
  } catch {
    return NextResponse.json(
      { error: "Failed to update calendar status." },
      { status: 400 }
    );
  }
}

/**
 * DELETE /api/calendar?id=<uuid>
 * Deletes a calendar entry belonging to the authenticated user.
 */
export async function DELETE(request: Request) {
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

  const id = new URL(request.url).searchParams.get("id");
  const validId = z.string().uuid().safeParse(id);
  if (!validId.success) {
    return NextResponse.json(
      { error: "Invalid calendar slot ID." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("content_calendar")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
