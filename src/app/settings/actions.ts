"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const settingsSchema = z.object({
  business_id: z.string().uuid(),
  auto_reply_enabled: z.boolean(),
  tone: z.string().min(2),
  internal_domain: z.string().min(2).or(z.literal("")),
});

export async function updateBusinessSettings(formData: FormData) {
  const parsed = settingsSchema.safeParse({
    business_id: formData.get("business_id"),
    auto_reply_enabled: formData.get("auto_reply_enabled") === "on",
    tone: formData.get("tone"),
    internal_domain: formData.get("internal_domain"),
  });

  if (!parsed.success) {
    throw new Error("Invalid settings.");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { error } = await supabase
    .from("businesses")
    .update({
      auto_reply_enabled: parsed.data.auto_reply_enabled,
      tone: parsed.data.tone,
      internal_domain: parsed.data.internal_domain || null,
    })
    .eq("id", parsed.data.business_id)
    .eq("user_id", user.id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");
}
