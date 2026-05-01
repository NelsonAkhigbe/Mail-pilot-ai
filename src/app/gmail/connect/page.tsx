import { redirect } from "next/navigation";
import { CheckCircle2, Mail, PlugZap } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { CheckNewButton } from "@/components/gmail/check-new-button";
import { StartMonitoringButton } from "@/components/gmail/start-monitoring-button";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function GmailConnectPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("id, business_name")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!business) {
    redirect("/onboarding");
  }

  const { data: inbox } = await supabase
    .from("connected_inboxes")
    .select("*")
    .eq("business_id", business.id)
    .eq("provider", "gmail")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <AppShell email={user.email}>
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">
            Gmail
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Connect the inbox Oryna Reply should monitor.
          </h1>
          <p className="mt-4 max-w-2xl text-slate-600">
            Oryna Reply uses Gmail access to review new messages, prepare drafts,
            and send approved responses in the same conversation.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {params.connected ? (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
              Gmail connected successfully.
            </div>
          ) : null}
          {params.error ? (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
              Gmail connection failed: {params.error}
            </div>
          ) : null}

          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex size-12 items-center justify-center rounded-xl bg-[#07111f] text-sky-300">
                <Mail size={23} />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Gmail inbox</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {inbox?.email_address || "No Gmail inbox connected yet."}
                </p>
              </div>
            </div>
            <Badge tone={inbox ? "emerald" : "slate"}>
              {inbox?.watch_status || "not_connected"}
            </Badge>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/api/gmail/connect" variant="dark">
              <PlugZap size={17} />
              {inbox ? "Reconnect Gmail" : "Connect Gmail"}
            </ButtonLink>
            {inbox ? <StartMonitoringButton /> : null}
            {inbox ? <CheckNewButton /> : null}
          </div>

          {inbox ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-[#f8fbff] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <CheckCircle2 size={17} className="text-emerald-600" />
                Connection details
              </div>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-medium">{inbox.email_address}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Watch status</dt>
                  <dd className="font-medium">{inbox.watch_status}</dd>
                </div>
              </dl>
            </div>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}
