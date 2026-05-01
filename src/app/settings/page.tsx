import { redirect } from "next/navigation";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateBusinessSettings } from "./actions";

export default async function SettingsPage() {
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

  if (!business) {
    redirect("/onboarding");
  }

  const { data: inbox } = await supabase
    .from("connected_inboxes")
    .select("email_address, watch_status, watch_expires_at")
    .eq("business_id", business.id)
    .eq("provider", "gmail")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <AppShell email={user.email}>
      <div className="mb-8 max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">
          Settings
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Reply controls
        </h1>
        <p className="mt-4 text-slate-600">
          Tune your safety switch, verify inbox monitoring, and keep replies
          aligned with your business voice.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
        <form
          action={updateBusinessSettings}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <input type="hidden" name="business_id" value={business.id} />
          <h2 className="text-xl font-semibold">Reply behavior</h2>

          <label className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#f8fbff] p-4">
            <span>
              <span className="block text-sm font-semibold text-slate-800">
                Enable safe auto-replies
              </span>
              <span className="mt-1 block text-sm text-slate-600">
                Only low-risk customer emails can auto-send. Risky messages
                still become drafts.
              </span>
            </span>
            <input
              type="checkbox"
              name="auto_reply_enabled"
              defaultChecked={business.auto_reply_enabled}
              className="size-5 rounded border-slate-300 text-sky-500"
            />
          </label>

          <label className="mt-5 block">
            <span className="text-sm font-semibold text-slate-700">Tone</span>
            <input
              name="tone"
              defaultValue={business.tone}
              className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
            />
          </label>

          <label className="mt-5 block">
            <span className="text-sm font-semibold text-slate-700">
              Internal domain
            </span>
            <input
              name="internal_domain"
              defaultValue={business.internal_domain || ""}
              placeholder="example.com"
              className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
            />
          </label>

          <div className="mt-6 flex justify-end">
            <Button type="submit">Save settings</Button>
          </div>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">Gmail status</h2>
                <p className="mt-2 text-sm text-slate-600">
                  {inbox?.email_address || "No connected inbox yet."}
                </p>
              </div>
              <Badge tone={inbox ? "emerald" : "rose"}>
                {inbox?.watch_status || "not connected"}
              </Badge>
            </div>
            {inbox?.watch_expires_at ? (
              <p className="mt-4 flex items-center gap-2 text-sm text-slate-600">
                <CheckCircle2 size={17} className="text-emerald-600" />
                Watch expires {new Date(inbox.watch_expires_at).toLocaleString()}
              </p>
            ) : null}
            <ButtonLink href="/gmail/connect" variant="secondary" className="mt-5">
              Manage Gmail
            </ButtonLink>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="flex items-center gap-2 font-semibold text-amber-950">
              <ShieldAlert size={18} />
              Auto-reply checklist
            </h2>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-amber-900">
              <li>Auto-reply must be enabled here.</li>
              <li>The reply assistant must be available.</li>
              <li>The email must be a safe customer question.</li>
              <li>No-reply, receipts, refunds, complaints, and unclear emails are blocked.</li>
            </ul>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
