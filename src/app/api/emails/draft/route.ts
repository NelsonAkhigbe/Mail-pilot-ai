import { NextRequest, NextResponse } from "next/server";
import { createDraftForEmail } from "@/lib/email-actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const body = await request.json().catch(() => ({}));
  const emailId = body.email_id as string | undefined;
  const replyBody = body.reply_body as string | undefined;

  if (!emailId) {
    return NextResponse.json({ error: "email_id is required" }, { status: 400 });
  }

  try {
    const result = await createDraftForEmail(supabase, emailId, replyBody);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Draft failed" },
      { status: 500 },
    );
  }
}
