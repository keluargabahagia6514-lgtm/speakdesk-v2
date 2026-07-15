import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "unauthorized", message: "Harus login" } },
      { status: 401 }
    );
  }
  let payload: { event?: string; attempt_id?: string | null; meta?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "bad_request", message: "Body tidak valid" } },
      { status: 400 }
    );
  }
  if (!payload.event) {
    return NextResponse.json(
      { error: { code: "bad_request", message: "event wajib diisi" } },
      { status: 400 }
    );
  }
  await supabase.from("activity_logs").insert({
    user_id: user.id,
    attempt_id: payload.attempt_id ?? null,
    event: payload.event,
    meta: payload.meta ?? null,
  });
  return NextResponse.json({ ok: true });
}
