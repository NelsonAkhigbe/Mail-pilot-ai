import type { SupabaseClient } from "@supabase/supabase-js";
import { applyDecisionRules } from "@/lib/decision-rules";
import { extractEmailAddress } from "@/lib/email-cleaner";
import {
  getAuthorizedGmailClient,
  getGmailMessage,
  listGmailHistoryMessageIds,
  listRecentInboxMessages,
  parseGmailMessage,
  sendGmailThreadReply,
} from "@/lib/gmail";
import { classifyIncomingEmail } from "@/lib/xai";
import type { BusinessContext } from "@/lib/types";

type SupabaseLike = Pick<SupabaseClient, "from">;

type InboxForProcessing = {
  id: string;
  business_id: string;
  email_address: string;
  access_token_encrypted: string;
  refresh_token_encrypted: string;
  gmail_history_id: string | null;
  businesses: BusinessContext | null;
};

export type ProcessableInbox = InboxForProcessing;

async function processParsedEmail(
  supabase: SupabaseLike,
  inbox: InboxForProcessing,
  parsed: ReturnType<typeof parseGmailMessage>,
) {
  if (!parsed.providerMessageId || !parsed.providerThreadId) {
    return { skipped: true, reason: "Missing Gmail message or thread id." };
  }

  const { data: existing } = await supabase
    .from("emails")
    .select("id")
    .eq("provider_message_id", parsed.providerMessageId)
    .maybeSingle();

  if (existing) {
    return { skipped: true, reason: "Duplicate message." };
  }

  if (!inbox.businesses) {
    return { skipped: true, reason: "Missing business context." };
  }

  const sender = extractEmailAddress(parsed.from);
  const cleanedBody = parsed.cleanedBodyText;
  const incoming = {
    sender,
    subject: parsed.subject,
    body: parsed.bodyText,
    cleanedBody,
  };

  let aiDecision;

  try {
    aiDecision = await classifyIncomingEmail(inbox.businesses, incoming);
  } catch (error) {
    aiDecision = {
      category: "unclear" as const,
      should_reply: true,
      action: "draft_only" as const,
      urgency: "medium" as const,
      reason:
        error instanceof Error
          ? `AI classification failed: ${error.message}`
          : "AI classification failed.",
      reply_body: "",
      confidence: 0,
    };
  }

  const finalDecision = applyDecisionRules({
    aiDecision,
    business: inbox.businesses,
    email: incoming,
  });

  const { data: thread, error: threadError } = await supabase
    .from("email_threads")
    .upsert(
      {
        business_id: inbox.business_id,
        provider_thread_id: parsed.providerThreadId,
        subject: parsed.subject,
        sender_email: sender,
        last_message_at: parsed.date
          ? new Date(parsed.date).toISOString()
          : new Date().toISOString(),
        status:
          finalDecision.finalAction === "auto_reply"
            ? "auto_replied"
            : finalDecision.finalAction === "draft_only"
              ? "needs_review"
              : "ignored",
      },
      { onConflict: "business_id,provider_thread_id" },
    )
    .select("id")
    .single();

  if (threadError) {
    throw new Error(threadError.message);
  }

  const shouldAutoSend =
    finalDecision.finalAction === "auto_reply" &&
    inbox.businesses.auto_reply_enabled &&
    Boolean(aiDecision.reply_body);

  const { data: savedEmail, error: emailError } = await supabase
    .from("emails")
    .insert({
      thread_id: thread.id,
      provider_message_id: parsed.providerMessageId,
      message_id_header: parsed.messageIdHeader || null,
      references_header: parsed.referencesHeader || null,
      from_email: sender,
      to_email: parsed.to || inbox.email_address,
      subject: parsed.subject,
      body_text: parsed.bodyText,
      cleaned_body_text: cleanedBody,
      category: finalDecision.category,
      urgency: aiDecision.urgency,
      should_reply: finalDecision.shouldReply,
      action: aiDecision.action,
      final_action: finalDecision.finalAction,
      final_action_source: finalDecision.source,
      ai_reason: finalDecision.finalReason,
      ai_reply_body: aiDecision.reply_body,
      final_reply_body: aiDecision.reply_body || null,
      confidence: aiDecision.confidence,
      handled: finalDecision.finalAction === "ignore",
      handled_at:
        finalDecision.finalAction === "ignore" ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (emailError) {
    throw new Error(emailError.message);
  }

  await supabase.from("email_action_logs").insert({
    email_id: savedEmail.id,
    action: finalDecision.finalAction,
    source: finalDecision.source,
    reason: finalDecision.finalReason,
    metadata: {
      ai_action: aiDecision.action,
      ai_category: aiDecision.category,
      confidence: aiDecision.confidence,
    },
  });

  if (shouldAutoSend) {
    const gmail = getAuthorizedGmailClient(inbox);
    const sent = await sendGmailThreadReply({
      gmail,
      to: sender,
      from: inbox.email_address,
      subject: parsed.subject,
      body: aiDecision.reply_body,
      threadId: parsed.providerThreadId,
      messageIdHeader: parsed.messageIdHeader,
      referencesHeader: parsed.referencesHeader,
    });

    await supabase
      .from("emails")
      .update({
        handled: true,
        handled_at: new Date().toISOString(),
      })
      .eq("id", savedEmail.id);

    await supabase.from("email_action_logs").insert({
      email_id: savedEmail.id,
      action: "auto_reply",
      source: "system",
      reason: "Auto-reply sent after AI classification and backend safety checks.",
      metadata: { gmail_message_id: sent.id },
    });
  }

  if (parsed.historyId) {
    await supabase
      .from("connected_inboxes")
      .update({ gmail_history_id: parsed.historyId })
      .eq("id", inbox.id);
  }

  return { skipped: false, emailId: savedEmail.id, action: finalDecision.finalAction };
}

export async function processInboxMessages(
  supabase: SupabaseLike,
  inbox: InboxForProcessing,
  limit = 10,
) {
  const gmail = getAuthorizedGmailClient(inbox);
  const messages = await listRecentInboxMessages(gmail, limit);
  const results = [];

  for (const message of messages) {
    if (!message.id) {
      continue;
    }

    const fullMessage = await getGmailMessage(gmail, message.id);
    const parsed = parseGmailMessage(fullMessage);
    results.push(await processParsedEmail(supabase, inbox, parsed));
  }

  return results;
}

export async function processInboxHistory(
  supabase: SupabaseLike,
  inbox: InboxForProcessing,
  incomingHistoryId?: string | null,
) {
  if (!inbox.gmail_history_id) {
    return processInboxMessages(supabase, inbox, 10);
  }

  const gmail = getAuthorizedGmailClient(inbox);
  let historyResult;

  try {
    historyResult = await listGmailHistoryMessageIds(gmail, inbox.gmail_history_id);
  } catch (error) {
    const status = typeof error === "object" && error !== null && "code" in error
      ? Number((error as { code?: number }).code)
      : 0;

    if (status === 404) {
      await supabase
        .from("connected_inboxes")
        .update({ gmail_history_id: incomingHistoryId || inbox.gmail_history_id })
        .eq("id", inbox.id);

      return processInboxMessages(supabase, inbox, 10);
    }

    throw error;
  }

  const results = [];

  for (const messageId of historyResult.messageIds) {
    const fullMessage = await getGmailMessage(gmail, messageId);
    const parsed = parseGmailMessage(fullMessage);
    results.push(await processParsedEmail(supabase, inbox, parsed));
  }

  await supabase
    .from("connected_inboxes")
    .update({
      gmail_history_id:
        incomingHistoryId || historyResult.latestHistoryId || inbox.gmail_history_id,
    })
    .eq("id", inbox.id);

  return results;
}
