import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createGmailDraftReply, getAuthorizedGmailClient, sendGmailThreadReply } from "@/lib/gmail";

type SupabaseLike = Pick<SupabaseClient, "from">;

async function loadEmailForAction(supabase: SupabaseLike, emailId: string) {
  const { data, error } = await supabase
    .from("emails")
    .select(
      `
      *,
      email_threads!inner(
        provider_thread_id,
        business_id
      )
    `,
    )
    .eq("id", emailId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error("Email not found.");
  }

  const { data: inbox, error: inboxError } = await supabase
    .from("connected_inboxes")
    .select("email_address, access_token_encrypted, refresh_token_encrypted")
    .eq("business_id", data.email_threads.business_id)
    .eq("provider", "gmail")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (inboxError) {
    throw new Error(inboxError.message);
  }

  if (!inbox) {
    throw new Error("Connected Gmail inbox not found for this business.");
  }

  return { email: data, inbox };
}

export async function markEmailIgnored(supabase: SupabaseLike, emailId: string) {
  const { error } = await supabase
    .from("emails")
    .update({
      final_action: "ignore",
      final_action_source: "human",
      handled: true,
      handled_at: new Date().toISOString(),
    })
    .eq("id", emailId);

  if (error) {
    throw new Error(error.message);
  }

  await supabase.from("email_action_logs").insert({
    email_id: emailId,
    action: "ignore",
    source: "human",
    reason: "Marked ignored by a human.",
  });

  revalidatePath("/dashboard");
}

export async function markEmailDone(supabase: SupabaseLike, emailId: string) {
  const { error } = await supabase
    .from("emails")
    .update({
      handled: true,
      handled_at: new Date().toISOString(),
      final_action_source: "human",
    })
    .eq("id", emailId);

  if (error) {
    throw new Error(error.message);
  }

  await supabase.from("email_action_logs").insert({
    email_id: emailId,
    action: "draft_only",
    source: "human",
    reason: "Marked done by a human.",
  });

  revalidatePath("/dashboard");
}

export async function createDraftForEmail(
  supabase: SupabaseLike,
  emailId: string,
  replyBody?: string,
) {
  const { email, inbox } = await loadEmailForAction(supabase, emailId);
  const finalReply = replyBody || email.final_reply_body || email.ai_reply_body;

  if (!finalReply) {
    throw new Error("No reply body is available for this email.");
  }

  const gmail = getAuthorizedGmailClient(inbox);
  const draft = await createGmailDraftReply({
    gmail,
    to: email.from_email,
    from: inbox.email_address,
    subject: email.subject || "Re:",
    body: finalReply,
    threadId: email.email_threads.provider_thread_id,
    messageIdHeader: email.message_id_header,
    referencesHeader: email.references_header,
  });

  const { error } = await supabase
    .from("emails")
    .update({
      final_action: "draft_only",
      final_action_source: "human",
      final_reply_body: finalReply,
      handled: false,
    })
    .eq("id", emailId);

  if (error) {
    throw new Error(error.message);
  }

  await supabase.from("email_action_logs").insert({
    email_id: emailId,
    action: "draft_only",
    source: "human",
    reason: "Gmail draft created.",
    metadata: { gmail_draft_id: draft.id },
  });

  revalidatePath("/dashboard");
  revalidatePath(`/emails/${emailId}`);

  return draft;
}

export async function sendReplyForEmail(
  supabase: SupabaseLike,
  emailId: string,
  replyBody?: string,
) {
  const { email, inbox } = await loadEmailForAction(supabase, emailId);
  const finalReply = replyBody || email.final_reply_body || email.ai_reply_body;

  if (!finalReply) {
    throw new Error("No reply body is available for this email.");
  }

  const gmail = getAuthorizedGmailClient(inbox);
  const sent = await sendGmailThreadReply({
    gmail,
    to: email.from_email,
    from: inbox.email_address,
    subject: email.subject || "Re:",
    body: finalReply,
    threadId: email.email_threads.provider_thread_id,
    messageIdHeader: email.message_id_header,
    referencesHeader: email.references_header,
  });

  const { error } = await supabase
    .from("emails")
    .update({
      final_action: "auto_reply",
      final_action_source: "human",
      final_reply_body: finalReply,
      handled: true,
      handled_at: new Date().toISOString(),
    })
    .eq("id", emailId);

  if (error) {
    throw new Error(error.message);
  }

  await supabase.from("email_action_logs").insert({
    email_id: emailId,
    action: "auto_reply",
    source: "human",
    reason: "Gmail reply sent.",
    metadata: { gmail_message_id: sent.id },
  });

  revalidatePath("/dashboard");
  revalidatePath(`/emails/${emailId}`);

  return sent;
}
