import { extractEmailAddress, getEmailDomain } from "@/lib/email-cleaner";
import type {
  AiEmailDecision,
  BusinessContext,
  EmailAction,
  IncomingEmailInput,
} from "@/lib/types";

const safeAutoReplyCategories = new Set([
  "quote_request",
  "booking_request",
  "service_question",
  "follow_up",
]);

const ignoreCategories = new Set(["newsletter", "spam", "internal", "invoice"]);
const riskyCategories = new Set([
  "complaint",
  "refund",
  "legal",
  "job_application",
  "unclear",
]);

function isNoReplySender(sender: string) {
  const address = extractEmailAddress(sender);
  return /(^|[._-])(no-?reply|donotreply|notification|automated)([._-]|@)/i.test(
    address,
  );
}

function looksAutomated(subject: string, body: string) {
  const text = `${subject}\n${body}`.toLowerCase();
  return [
    "unsubscribe",
    "view in browser",
    "receipt",
    "invoice",
    "payment received",
    "do not reply",
    "automated message",
  ].some((marker) => text.includes(marker));
}

export function applyDecisionRules({
  aiDecision,
  business,
  email,
}: {
  aiDecision: AiEmailDecision;
  business: BusinessContext;
  email: IncomingEmailInput;
}) {
  const reasons: string[] = [];
  let finalAction: EmailAction = aiDecision.action;
  let shouldReply = aiDecision.should_reply;
  let category = aiDecision.category;

  const senderAddress = extractEmailAddress(email.sender);
  const senderDomain = getEmailDomain(senderAddress);
  const internalDomain = business.internal_domain?.toLowerCase().replace(/^@/, "");

  if (internalDomain && senderDomain === internalDomain) {
    category = "internal";
    finalAction = "ignore";
    shouldReply = false;
    reasons.push("Sender matches the internal business domain.");
  }

  if (isNoReplySender(email.sender)) {
    finalAction = "ignore";
    shouldReply = false;
    reasons.push("Sender appears to be a no-reply or automated address.");
  }

  if (looksAutomated(email.subject, email.cleanedBody)) {
    finalAction = "ignore";
    shouldReply = false;
    reasons.push("Email appears to be automated, marketing, receipt, or invoice content.");
  }

  if (ignoreCategories.has(category)) {
    finalAction = "ignore";
    shouldReply = false;
    reasons.push(`Category ${category} should not receive a customer reply.`);
  }

  if (riskyCategories.has(category)) {
    finalAction = "draft_only";
    shouldReply = true;
    reasons.push(`Category ${category} is sensitive and requires human review.`);
  }

  if (!business.auto_reply_enabled && finalAction === "auto_reply") {
    finalAction = "draft_only";
    reasons.push("Business auto-reply setting is disabled.");
  }

  if (aiDecision.confidence < 0.78 && finalAction === "auto_reply") {
    finalAction = "draft_only";
    reasons.push("AI confidence is below the auto-reply threshold.");
  }

  if (finalAction === "auto_reply" && !safeAutoReplyCategories.has(category)) {
    finalAction = "draft_only";
    reasons.push(`Category ${category} is not on the auto-reply allowlist.`);
  }

  if (!shouldReply && finalAction !== "ignore") {
    finalAction = "ignore";
    reasons.push("AI decided this email does not need a reply.");
  }

  return {
    category,
    shouldReply,
    finalAction,
    finalReason: reasons.length
      ? `${aiDecision.reason} Backend override: ${reasons.join(" ")}`
      : aiDecision.reason,
    source: reasons.length ? ("rules" as const) : ("ai" as const),
  };
}
