import { NextResponse } from "next/server";
import { getAuthorizedGmailClient } from "@/lib/gmail";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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

  const { data: inbox, error: inboxError } = await supabase
    .from("connected_inboxes")
    .select("id, access_token_encrypted, refresh_token_encrypted")
    .eq("business_id", business.id)
    .eq("provider", "gmail")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (inboxError || !inbox) {
    return NextResponse.json({ error: "Gmail is not connected" }, { status: 404 });
  }

  if (!process.env.GMAIL_PUBSUB_TOPIC) {
    return NextResponse.json(
      { error: "GMAIL_PUBSUB_TOPIC is required to start Gmail watch." },
      { status: 500 },
    );
  }

  let watchResponse;

  try {
    const gmail = getAuthorizedGmailClient(inbox);
    const { data } = await gmail.users.watch({
      userId: "me",
      requestBody: {
        topicName: process.env.GMAIL_PUBSUB_TOPIC,
        labelIds: ["INBOX"],
        labelFilterBehavior: "include",
      },
    });
    watchResponse = data;
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to start Gmail watch.",
      },
      { status: 500 },
    );
  }

  const { error } = await supabase
    .from("connected_inboxes")
    .update({
      watch_status: "watching",
      gmail_history_id: watchResponse.historyId || null,
      watch_expires_at: watchResponse.expiration
        ? new Date(Number(watchResponse.expiration)).toISOString()
        : new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
    })
    .eq("id", inbox.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    message: "Gmail watch is active.",
    historyId: watchResponse.historyId,
    expiration: watchResponse.expiration,
  });
}
