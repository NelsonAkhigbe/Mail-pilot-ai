"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const onboardingSchema = z.object({
  business_name: z.string().min(2),
  business_type: z.string().min(2),
  services: z.string().min(5),
  tone: z.string().min(2),
  support_email: z.string().email().or(z.literal("")),
  website: z.string().url().or(z.literal("")),
  internal_domain: z.string().min(2).or(z.literal("")),
  auto_reply_enabled: z.boolean(),
});

export async function saveOnboarding(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const parsed = onboardingSchema.safeParse({
    business_name: formData.get("business_name"),
    business_type: formData.get("business_type"),
    services: formData.get("services"),
    tone: formData.get("tone"),
    support_email: formData.get("support_email"),
    website: formData.get("website"),
    internal_domain: formData.get("internal_domain"),
    auto_reply_enabled: formData.get("auto_reply_enabled") === "on",
  });

  if (!parsed.success) {
    throw new Error("Please complete the required business fields.");
  }

  const { data: existing } = await supabase
    .from("businesses")
    .select("id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const payload = {
    ...parsed.data,
    support_email: parsed.data.support_email || null,
    website: parsed.data.website || null,
    internal_domain: parsed.data.internal_domain || null,
    user_id: user.id,
  };

  if (existing) {
    const { error } = await supabase
      .from("businesses")
      .update(payload)
      .eq("id", existing.id);

    if (error) {
      throw new Error(error.message);
    }
  } else {
    const { error } = await supabase.from("businesses").insert(payload);

    if (error) {
      throw new Error(error.message);
    }
  }

  redirect("/gmail/connect");
}
