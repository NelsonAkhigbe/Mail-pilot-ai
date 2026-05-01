import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { Button } from "@/components/ui/button";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { saveOnboarding } from "./actions";

export default async function OnboardingPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return (
    <AppShell email={user.email}>
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">
          Onboarding
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Teach Oryna Reply how your business replies.
        </h1>
        <p className="mt-4 text-slate-600">
          This context is sent with each eligible customer email so AI can
          classify intent and write replies in your preferred tone.
        </p>
      </div>

      <form
        action={saveOnboarding}
        className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-2"
      >
        <Field label="Business name" name="business_name" defaultValue={business?.business_name} required />
        <Field label="Business type" name="business_type" defaultValue={business?.business_type} required />
        <Field label="Support email" name="support_email" type="email" defaultValue={business?.support_email} />
        <Field label="Business website" name="website" type="url" defaultValue={business?.website} />
        <Field label="Internal business domain" name="internal_domain" defaultValue={business?.internal_domain} placeholder="example.com" />
        <Field label="Business tone" name="tone" defaultValue={business?.tone || "friendly, concise, and professional"} required />

        <label className="lg:col-span-2">
          <span className="text-sm font-semibold text-slate-700">
            Services offered
          </span>
          <textarea
            name="services"
            required
            defaultValue={business?.services}
            rows={5}
            className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
            placeholder="List the services you sell, typical pricing notes, service areas, scheduling rules, and anything the AI can safely mention."
          />
        </label>

        <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#f8fbff] p-4 lg:col-span-2">
          <span>
            <span className="block text-sm font-semibold text-slate-800">
              Enable safe auto-replies
            </span>
            <span className="mt-1 block text-sm text-slate-600">
              Backend rules still force review for risky or low-confidence email.
            </span>
          </span>
          <input
            type="checkbox"
            name="auto_reply_enabled"
            defaultChecked={business?.auto_reply_enabled ?? false}
            className="size-5 rounded border-slate-300 text-sky-500"
          />
        </label>

        <div className="flex justify-end lg:col-span-2">
          <Button type="submit">Save and connect Gmail</Button>
        </div>
      </form>
    </AppShell>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
  placeholder,
  required,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | null;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label>
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue || ""}
        placeholder={placeholder}
        className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
      />
    </label>
  );
}
