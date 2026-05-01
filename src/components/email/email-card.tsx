import Link from "next/link";
import { Check, ExternalLink, Send, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  approveAndSend,
  markDone,
  markIgnored,
  saveAsDraft,
} from "@/app/dashboard/actions";

type EmailCardProps = {
  email: {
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
    email_threads?: {
      provider_thread_id: string;
      status: string;
    } | null;
  };
};

const urgencyTone = {
  high: "rose",
  medium: "amber",
  low: "emerald",
} as const;

export function EmailCard({ email }: EmailCardProps) {
  const urgency = email.urgency || "low";
  const preview = email.cleaned_body_text || "No message preview available yet.";
  const finalAction = email.final_action || email.action || "new";

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">{email.from_email}</p>
          <h3 className="mt-1 text-lg font-semibold tracking-tight">
            {email.subject || "No subject"}
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="sky">{email.category || "unclassified"}</Badge>
          <Badge tone={urgencyTone[urgency as keyof typeof urgencyTone] || "slate"}>
            {urgency}
          </Badge>
          <Badge tone={email.handled ? "emerald" : "amber"}>{finalAction}</Badge>
        </div>
      </div>

      <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{preview}</p>

      {email.ai_reason ? (
        <div className="mt-4 rounded-lg bg-[#f8fbff] p-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
            AI reason
          </p>
          <p className="mt-1 text-sm text-slate-700">{email.ai_reason}</p>
        </div>
      ) : null}

      {email.ai_reply_body ? (
        <div className="mt-3 rounded-lg border border-slate-200 p-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
            Suggested reply
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
            {email.ai_reply_body}
          </p>
        </div>
      ) : null}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={`/emails/${email.id}`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700"
        >
          View thread
          <ExternalLink size={15} />
        </Link>
        <div className="flex flex-wrap gap-2">
          <form action={approveAndSend}>
            <input type="hidden" name="email_id" value={email.id} />
            <Button type="submit" variant="dark">
              <Send size={15} />
              Send
            </Button>
          </form>
          <form action={saveAsDraft}>
            <input type="hidden" name="email_id" value={email.id} />
            <Button type="submit" variant="secondary">
              <Check size={15} />
              Draft
            </Button>
          </form>
          <form action={markIgnored}>
            <input type="hidden" name="email_id" value={email.id} />
            <Button type="submit" variant="secondary">
              <X size={15} />
              Ignore
            </Button>
          </form>
          <form action={markDone}>
            <input type="hidden" name="email_id" value={email.id} />
            <Button type="submit" variant="secondary">
              <Check size={15} />
              Done
            </Button>
          </form>
        </div>
      </div>
    </article>
  );
}
