import { NextRequest, NextResponse } from "next/server";
import {
  processInboxHistory,
  type ProcessableInbox,
} from "@/lib/email-processor";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type PubSubPushBody = {
  message?: {
    data?: string;
    messageId?: string;
    publishTime?: string;
  };
  subscription?: string;
};

type GmailNotification = {
  emailAddress?: string;
  historyId?: string;
};

function decodePubSubData(data?: string) {
  if (!data) {
    return null;
  }

  const decoded = Buffer.from(data, "base64").toString("utf8");
  return JSON.parse(decoded) as GmailNotification;
}

function isAuthorized(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  return Boolean(process.env.APP_CRON_SECRET && token === process.env.APP_CRON_SECRET);
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: PubSubPushBody;

  try {
    body = (await request.json()) as PubSubPushBody;
  } catch {
    return NextResponse.json({ error: "Invalid Pub/Sub payload" }, { status: 400 });
  }

  const notification = decodePubSubData(body.message?.data);

  if (!notification?.emailAddress || !notification.historyId) {
    return NextResponse.json({ ok: true, skipped: "No Gmail notification data" });
  }

  const admin = createSupabaseAdminClient();
  const { data: inbox, error } = await admin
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
    .eq("provider", "gmail")
    .eq("email_address", notification.emailAddress)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!inbox) {
    return NextResponse.json({ ok: true, skipped: "Inbox not connected" });
  }

  try {
    const results = await processInboxHistory(
      admin,
      inbox as unknown as ProcessableInbox,
      notification.historyId,
    );

    return NextResponse.json({
      ok: true,
      emailAddress: notification.emailAddress,
      historyId: notification.historyId,
      results,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to process Gmail push",
      },
      { status: 500 },
    );
  }
}
