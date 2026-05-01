import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedGmailClient, startGmailWatch } from "@/lib/gmail";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function isAuthorized(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const secret =
    request.headers.get("x-cron-secret") || request.nextUrl.searchParams.get("secret");
  const allowedSecrets = [process.env.APP_CRON_SECRET, process.env.CRON_SECRET].filter(
    Boolean,
  );

  return (
    Boolean(secret && allowedSecrets.includes(secret)) ||
    allowedSecrets.some((allowedSecret) => authHeader === `Bearer ${allowedSecret}`)
  );
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  const { data: inboxes, error } = await admin
    .from("connected_inboxes")
    .select("id, email_address, access_token_encrypted, refresh_token_encrypted")
    .eq("provider", "gmail")
    .in("watch_status", ["connected", "watching", "expired"]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const results = [];

  for (const inbox of inboxes || []) {
    try {
      const gmail = getAuthorizedGmailClient(inbox);
      const watch = await startGmailWatch(gmail);

      await admin
        .from("connected_inboxes")
        .update({
          watch_status: "watching",
          gmail_history_id: watch.historyId || null,
          watch_expires_at: watch.expiration
            ? new Date(Number(watch.expiration)).toISOString()
            : null,
        })
        .eq("id", inbox.id);

      results.push({
        inbox: inbox.email_address,
        ok: true,
        historyId: watch.historyId,
        expiration: watch.expiration,
      });
    } catch (error) {
      await admin
        .from("connected_inboxes")
        .update({ watch_status: "error" })
        .eq("id", inbox.id);

      results.push({
        inbox: inbox.email_address,
        ok: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return NextResponse.json({ ok: true, results });
}
