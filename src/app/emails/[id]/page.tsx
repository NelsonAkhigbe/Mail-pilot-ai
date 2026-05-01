import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Send, Save } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createEditedDraft, saveEditedReply, sendEditedReply } from "./actions";

export default async function EmailDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: email } = await supabase
    .from("emails")
    .select(
      `
      *,
      email_threads!inner(
        id,
        business_id,
        provider_thread_id,
        subject,
        status,
        businesses!inner(user_id, business_name)
      )
    `,
    )
    .eq("id", id)
    .eq("email_threads.businesses.user_id", user.id)
    .maybeSingle();

  if (!email) {
    notFound();
  }

  const threadId = email.thread_id as string;
  const { data: threadEmails } = await supabase
    .from("emails")
    .select("*")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true });

  const replyBody = email.final_reply_body || email.ai_reply_body || "";

  return (
    <AppShell email={user.email}>
      <Link
        href="/dashboard"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-sky-700"
      >
        <ArrowLeft size={16} />
        Back to dashboard
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">Thread</p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight">
                  {email.subject || "No subject"}
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  From {email.from_email}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="sky">{email.category || "unclassified"}</Badge>
                <Badge tone={email.urgency === "high" ? "rose" : "amber"}>
                  {email.urgency || "unknown"}
                </Badge>
                <Badge tone={email.handled ? "emerald" : "slate"}>
                  {email.final_action || email.action || "new"}
                </Badge>
              </div>
            </div>
          </div>

          {(threadEmails || []).map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-4 flex flex-col gap-1 border-b border-slate-100 pb-4">
                <p className="font-semibold">{item.from_email}</p>
                <p className="text-sm text-slate-500">
                  {new Date(item.created_at).toLocaleString()}
                </p>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
                {item.cleaned_body_text || item.body_text || "No email body saved."}
              </p>
            </article>
          ))}
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">AI analysis</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="font-semibold text-slate-500">Reason</dt>
                <dd className="mt-1 text-slate-700">
                  {email.ai_reason || "No AI analysis saved yet."}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-500">Confidence</dt>
                <dd className="mt-1 text-slate-700">
                  {email.confidence ? Number(email.confidence).toFixed(2) : "n/a"}
                </dd>
              </div>
            </dl>
          </div>

          <form className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <input type="hidden" name="email_id" value={email.id} />
            <label>
              <span className="text-lg font-semibold">Editable reply</span>
              <textarea
                name="reply_body"
                defaultValue={replyBody}
                rows={12}
                className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-3 text-sm leading-6 outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
                placeholder="Write or edit the customer reply here."
              />
            </label>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button formAction={saveEditedReply} type="submit" variant="secondary">
                <Save size={16} />
                Save draft
              </Button>
              <Button formAction={createEditedDraft} type="submit" variant="secondary">
                <Save size={16} />
                Create Gmail draft
              </Button>
              <Button formAction={sendEditedReply} type="submit" variant="dark">
                <Send size={16} />
                Send reply
              </Button>
            </div>
          </form>
        </aside>
      </div>
    </AppShell>
  );
}
