"use server";

import {
  createDraftForEmail,
  markEmailDone,
  markEmailIgnored,
  sendReplyForEmail,
} from "@/lib/email-actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function getEmailId(formData: FormData) {
  const emailId = String(formData.get("email_id") || "");

  if (!emailId) {
    throw new Error("Missing email id.");
  }

  return emailId;
}

export async function markIgnored(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  await markEmailIgnored(supabase, getEmailId(formData));
}

export async function markDone(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  await markEmailDone(supabase, getEmailId(formData));
}

export async function approveAndSend(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  await sendReplyForEmail(supabase, getEmailId(formData));
}

export async function saveAsDraft(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  await createDraftForEmail(supabase, getEmailId(formData));
}
