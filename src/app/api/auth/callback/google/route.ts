import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { encryptSecret } from "@/lib/crypto";
import { getAppUrl } from "@/lib/env";
import { getGmailProfile, getGoogleOAuthClient } from "@/lib/gmail";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const appUrl = getAppUrl();
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get("gmail_oauth_state")?.value;
  const businessId = cookieStore.get("gmail_oauth_business_id")?.value;

  if (!code || !state || !expectedState || state !== expectedState || !businessId) {
    return NextResponse.redirect(`${appUrl}/gmail/connect?error=oauth_state`);
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${appUrl}/auth`);
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("id")
    .eq("id", businessId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!business) {
    return NextResponse.redirect(`${appUrl}/onboarding`);
  }

  try {
    const client = getGoogleOAuthClient();
    const { tokens } = await client.getToken(code);

    if (!tokens.access_token || !tokens.refresh_token) {
      return NextResponse.redirect(`${appUrl}/gmail/connect?error=missing_tokens`);
    }

    const profile = await getGmailProfile(tokens.access_token);

    const { error } = await supabase.from("connected_inboxes").upsert(
      {
        business_id: business.id,
        provider: "gmail",
        email_address: profile.emailAddress,
        access_token_encrypted: encryptSecret(tokens.access_token),
        refresh_token_encrypted: encryptSecret(tokens.refresh_token),
        token_expires_at: tokens.expiry_date
          ? new Date(tokens.expiry_date).toISOString()
          : null,
        gmail_history_id: profile.historyId || null,
        watch_status: "connected",
      },
      {
        onConflict: "business_id,provider,email_address",
      },
    );

    if (error) {
      throw error;
    }

    cookieStore.delete("gmail_oauth_state");
    cookieStore.delete("gmail_oauth_business_id");

    return NextResponse.redirect(`${appUrl}/gmail/connect?connected=1`);
  } catch (error) {
    console.error("Gmail OAuth callback failed", error);
    return NextResponse.redirect(`${appUrl}/gmail/connect?error=callback_failed`);
  }
}
