export const emailCategories = [
  "quote_request",
  "booking_request",
  "service_question",
  "follow_up",
  "complaint",
  "refund",
  "legal",
  "invoice",
  "newsletter",
  "spam",
  "internal",
  "job_application",
  "unclear",
] as const;

export const emailActions = ["ignore", "draft_only", "auto_reply"] as const;
export const emailUrgencies = ["low", "medium", "high"] as const;

export type EmailCategory = (typeof emailCategories)[number];
export type EmailAction = (typeof emailActions)[number];
export type EmailUrgency = (typeof emailUrgencies)[number];

export type AiEmailDecision = {
  category: EmailCategory;
  should_reply: boolean;
  action: EmailAction;
  urgency: EmailUrgency;
  reason: string;
  reply_body: string;
  confidence: number;
};

export type BusinessContext = {
  business_name: string;
  business_type: string;
  services: string;
  tone: string;
  support_email: string | null;
  website: string | null;
  internal_domain: string | null;
  auto_reply_enabled: boolean;
};

export type IncomingEmailInput = {
  sender: string;
  subject: string;
  body: string;
  cleanedBody: string;
};
