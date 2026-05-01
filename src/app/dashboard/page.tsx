import { redirect } from "next/navigation";
import { Inbox, MailCheck, MailQuestion, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { CheckNewButton } from "@/components/gmail/check-new-button";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmailCard } from "@/components/email/email-card";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type EmailRow = {
  id: string;
  from_email: string;
  subject: string | null;
  cleaned_body_text: string | null;
  category: string | null;
  urgency: string | null;
  action: string | null;
  final_action: string | null;
  ai_reason: string | null;
  ai_reply_body: string | null;
  handled: boolean;
  created_at: string;
  email_threads?: {
    provider_thread_id: string;
    status: string;
  } | null;
};

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("id, business_name, auto_reply_enabled")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!business) {
    redirect("/onboarding");
  }

  const { data: inbox } = await supabase
    .from("connected_inboxes")
    .select("email_address, watch_status")
    .eq("business_id", business.id)
    .eq("provider", "gmail")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: emails } = await supabase
    .from("emails")
    .select(
      `
      id,
      from_email,
      subject,
      cleaned_body_text,
      category,
      urgency,
      action,
      final_action,
      ai_reason,
      ai_reply_body,
      handled,
      created_at,
      email_threads!inner(provider_thread_id, status, business_id)
    `,
    )
    .eq("email_threads.business_id", business.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const rows = (emails || []) as unknown as EmailRow[];
  const newEmails = rows.filter((email) => !email.handled && !email.final_action);
  const autoReplied = rows.filter(
    (email) => email.final_action === "auto_reply" || email.action === "auto_reply",
  );
  const needsReview = rows.filter(
    (email) =>
      !email.handled &&
      (email.final_action === "draft_only" || email.action === "draft_only"),
  );
  const ignored = rows.filter(
    (email) => email.final_action === "ignore" || email.action === "ignore",
  );

  const sections = [
    {
      title: "New Emails",
      description: "Fresh messages waiting for classification or review.",
      icon: Inbox,
      emails: newEmails,
    },
    {
      title: "Auto-Replied",
      description: "Messages approved for automatic customer replies.",
      icon: MailCheck,
      emails: autoReplied,
    },
    {
      title: "Needs Review",
      description: "Drafts and risky messages that need a human decision.",
      icon: MailQuestion,
      emails: needsReview,
    },
    {
      title: "Ignored",
      description: "Internal, automated, spam, receipt, or irrelevant email.",
      icon: Trash2,
      emails: ignored,
    },
  ];

  return (
    <AppShell email={user.email}>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">
            Dashboard
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            {business.business_name} inbox cockpit
          </h1>
          <p className="mt-3 text-slate-600">
            Review AI decisions, approve safe replies, and keep Gmail actions
            auditable.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={business.auto_reply_enabled ? "emerald" : "amber"}>
            Auto-reply {business.auto_reply_enabled ? "enabled" : "disabled"}
          </Badge>
          <Badge tone={inbox ? "emerald" : "rose"}>
            Gmail {inbox ? inbox.watch_status : "not connected"}
          </Badge>
          {inbox ? <CheckNewButton /> : null}
        </div>
      </div>

      {!inbox ? (
        <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="font-semibold text-amber-950">Connect Gmail to start</h2>
          <p className="mt-2 text-sm text-amber-800">
            Your business profile is ready. Connect an inbox so Oryna Reply can
            monitor new customer email.
          </p>
          <ButtonLink href="/gmail/connect" className="mt-4" variant="dark">
            Connect Gmail
          </ButtonLink>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map((section) => (
          <div
            key={section.title}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <section.icon className="text-sky-700" size={21} />
              <span className="text-2xl font-semibold">{section.emails.length}</span>
            </div>
            <h2 className="mt-3 font-semibold">{section.title}</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              {section.description}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8 space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-semibold">{section.title}</h2>
              <Badge>{section.emails.length}</Badge>
            </div>
            {section.emails.length ? (
              <div className="grid gap-4">
                {section.emails.map((email) => (
                  <EmailCard key={email.id} email={email} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
                Nothing here yet.
              </div>
            )}
          </section>
        ))}
      </div>
    </AppShell>
  );
}
