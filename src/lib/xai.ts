import { z } from "zod";
import { requireEnv } from "@/lib/env";
import { buildEmailClassificationPrompt } from "@/lib/prompts";
import { emailActions, emailCategories, emailUrgencies } from "@/lib/types";
import type { AiEmailDecision, BusinessContext, IncomingEmailInput } from "@/lib/types";

const aiDecisionSchema = z.object({
  category: z.enum(emailCategories),
  should_reply: z.boolean(),
  action: z.enum(emailActions),
  urgency: z.enum(emailUrgencies),
  reason: z.string().min(1),
  reply_body: z.string(),
  confidence: z.number().min(0).max(1),
});

function parseJsonObject(value: string) {
  const trimmed = value.trim();
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");

  if (first === -1 || last === -1 || last <= first) {
    throw new Error("The reply assistant did not return a JSON object.");
  }

  return JSON.parse(trimmed.slice(first, last + 1));
}

export async function classifyIncomingEmail(
  business: BusinessContext,
  email: IncomingEmailInput,
): Promise<AiEmailDecision> {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireEnv("GROQ_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: buildEmailClassificationPrompt(business, email),
    }),
  });

  if (!response.ok) {
    await response.text();
    throw new Error(`Reply assistant classification failed with status ${response.status}.`);
  }

  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("The reply assistant response did not include message content.");
  }

  return aiDecisionSchema.parse(parseJsonObject(content));
}
