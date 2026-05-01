"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createDraftForEmail, sendReplyForEmail } from "@/lib/email-actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function saveEditedReply(formData: FormData) {
  const emailId = String(formData.get("email_id") || "");
  const replyBody = String(formData.get("reply_body") || "").trim();

  if (!emailId || !replyBody) {
    throw new Error("Reply body is required.");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("emails")
    .update({
      final_reply_body: replyBody,
      final_action: "draft_only",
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
    reason: "Edited reply saved from email detail page.",
  });

  revalidatePath(`/emails/${emailId}`);
}

export async function sendEditedReply(formData: FormData) {
  const emailId = String(formData.get("email_id") || "");
  const replyBody = String(formData.get("reply_body") || "").trim();

  if (!emailId || !replyBody) {
    throw new Error("Reply body is required.");
  }

  const supabase = await createSupabaseServerClient();
  await sendReplyForEmail(supabase, emailId, replyBody);

  redirect("/dashboard");
}

export async function createEditedDraft(formData: FormData) {
  const emailId = String(formData.get("email_id") || "");
  const replyBody = String(formData.get("reply_body") || "").trim();

  if (!emailId || !replyBody) {
    throw new Error("Reply body is required.");
  }

  const supabase = await createSupabaseServerClient();
  await createDraftForEmail(supabase, emailId, replyBody);
}
