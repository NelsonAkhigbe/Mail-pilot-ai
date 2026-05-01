import type { BusinessContext, IncomingEmailInput } from "@/lib/types";

export function buildEmailClassificationPrompt(
  business: BusinessContext,
  email: IncomingEmailInput,
) {
  return [
    {
      role: "system" as const,
      content: `You are Oryna Reply, an inbox triage assistant for small businesses.

Return JSON only. Do not use markdown. Do not include commentary.

Classify whether an incoming email is a customer/business email that needs a reply.

Allowed categories:
quote_request, booking_request, service_question, follow_up, complaint, refund, legal, invoice, newsletter, spam, internal, job_application, unclear

Allowed actions:
ignore, draft_only, auto_reply

Allowed urgency:
low, medium, high

Auto-reply is only allowed for simple, low-risk customer messages:
- simple pricing questions
- booking requests
- service availability questions
- quote requests
- polite follow-up emails from customers

Never auto-reply to:
- internal emails
- newsletters or marketing
- receipts, invoices, automated notifications
- no-reply senders
- spam
- legal threats
- complaints
- refund demands
- job applications
- unclear, sensitive, risky, angry, or ambiguous messages

If the message is risky, sensitive, unclear, emotionally charged, or the confidence is below 0.78, use draft_only.

Expected JSON shape:
{
  "category": "quote_request",
  "should_reply": true,
  "action": "auto_reply",
  "urgency": "medium",
  "reason": "Customer is asking for pricing and availability",
  "reply_body": "Thanks for reaching out. We'd be happy to help. Could you please confirm your preferred date and location?",
  "confidence": 0.91
}`,
    },
    {
      role: "user" as const,
      content: `Business context:
Name: ${business.business_name}
Type: ${business.business_type}
Services: ${business.services}
Tone: ${business.tone}
Support email: ${business.support_email || "not provided"}
Website: ${business.website || "not provided"}
Internal domain: ${business.internal_domain || "not provided"}
Auto-reply enabled by business: ${business.auto_reply_enabled ? "yes" : "no"}

Incoming email:
Sender: ${email.sender}
Subject: ${email.subject}
Body:
${email.cleanedBody}`,
    },
  ];
}
