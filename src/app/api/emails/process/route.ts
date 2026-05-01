import { NextRequest, NextResponse } from "next/server";
import {
  processInboxHistory,
  type ProcessableInbox,
} from "@/lib/email-processor";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const inboxId = body.inbox_id as string | undefined;

  const { data: business } = await supabase
    .from("businesses")
    .select("id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!business) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  let query = supabase
    .from("connected_inboxes")
    .select(
      `
      id,
      business_id,
      email_address,
      access_token_encrypted,
      refresh_token_encrypted,
      gmail_history_id,
      businesses!inner(
        business_name,
        business_type,
        services,
        tone,
        support_email,
        website,
        internal_domain,
        auto_reply_enabled
      )
    `,
    )
    .eq("business_id", business.id)
    .eq("provider", "gmail");

  if (inboxId) {
    query = query.eq("id", inboxId);
  }

  const { data: inbox, error } = await query
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !inbox) {
    return NextResponse.json({ error: "Inbox not found" }, { status: 404 });
  }

  try {
    const results = await processInboxHistory(
      supabase,
      inbox as unknown as ProcessableInbox,
    );
    return NextResponse.json({ ok: true, results });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Processing failed" },
      { status: 500 },
    );
  }
}
