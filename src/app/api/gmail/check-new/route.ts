import { NextRequest, NextResponse } from "next/server";
import {
  processInboxHistory,
  type ProcessableInbox,
} from "@/lib/email-processor";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function getAuthorizedBusinessId(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret =
    request.headers.get("x-cron-secret") || request.nextUrl.searchParams.get("secret");
  const allowedSecrets = [process.env.APP_CRON_SECRET, process.env.CRON_SECRET].filter(
    Boolean,
  );

  if (
    (cronSecret && allowedSecrets.includes(cronSecret)) ||
    allowedSecrets.some((secret) => authHeader === `Bearer ${secret}`)
  ) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!business) {
    throw new Error("Business not found");
  }

  return business.id as string;
}

export async function POST(request: NextRequest) {
  try {
    const businessId = await getAuthorizedBusinessId(request);
    const admin = createSupabaseAdminClient();
    let query = admin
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
      .in("watch_status", ["connected", "watching"]);

    if (businessId) {
      query = query.eq("business_id", businessId);
    }

    const { data: inboxes, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    const results = [];

    for (const inbox of inboxes || []) {
      results.push({
        inbox: inbox.email_address,
        results: await processInboxHistory(
          admin,
          inbox as unknown as ProcessableInbox,
        ),
      });
    }

    return NextResponse.json({ ok: true, results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: message },
      { status: message === "Unauthorized" ? 401 : 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  return POST(request);
}
