import { NextRequest, NextResponse } from "next/server";
import { markEmailIgnored } from "@/lib/email-actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const body = await request.json().catch(() => ({}));
  const emailId = body.email_id as string | undefined;

  if (!emailId) {
    return NextResponse.json({ error: "email_id is required" }, { status: 400 });
  }

  try {
    await markEmailIgnored(supabase, emailId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Ignore failed" },
      { status: 500 },
    );
  }
}
