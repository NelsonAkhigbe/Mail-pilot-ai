import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  MailCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";

const workflow = [
  {
    icon: MailCheck,
    title: "Replies sent for simple requests",
    text: "Pricing, booking, availability, and polite follow-ups can be handled automatically.",
  },
  {
    icon: FileText,
    title: "Drafts for anything sensitive",
    text: "Complaints, refunds, legal issues, unclear messages, and low-confidence cases wait for review.",
  },
  {
    icon: ShieldCheck,
    title: "Noise stays out of the queue",
    text: "Receipts, newsletters, no-reply senders, spam, and internal notes are filtered away.",
  },
];

const safety = [
  "Human review for risky messages",
  "Auto-reply controls per business",
  "Same-thread customer replies",
  "Clear action history for every email",
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f6fbff] text-[#061a50]">
      <section className="relative overflow-hidden bg-[#061a50] text-white">
        <div className="absolute inset-0 bg-[linear-gradient(145deg,#061a50_0%,#082a78_48%,#03123b_100%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#19b7f6] to-transparent opacity-70" />
        <div className="relative mx-auto flex min-h-[94svh] max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
          <nav className="flex items-center justify-between">
            <BrandMark light />
            <div className="hidden items-center gap-7 text-sm font-medium text-sky-100/80 md:flex">
              <a href="#workflow" className="transition hover:text-white">
                Workflow
              </a>
              <a href="#safety" className="transition hover:text-white">
                Safety
              </a>
              <Link href="/auth" className="transition hover:text-white">
                Sign in
              </Link>
            </div>
            <Link
              href="/auth"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-white px-4 text-sm font-bold text-[#061a50] shadow-sm transition hover:bg-sky-50 md:hidden"
            >
              Start
            </Link>
          </nav>

          <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[0.95fr_1.05fr] lg:py-16">
            <div className="max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-2 text-sm text-sky-100 backdrop-blur">
                <Sparkles size={16} />
                Beta access for small business inboxes
              </div>
              <h1 className="text-4xl font-extrabold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl">
                Customer email replies, handled with care.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">
                Oryna Reply monitors your Gmail inbox, answers safe customer
                questions, prepares drafts for review, and ignores the messages
                that should not be touched.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/auth"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#19b7f6] px-5 text-sm font-extrabold text-[#03123b] shadow-lg shadow-blue-950/25 transition hover:bg-[#67d8ff]"
                >
                  Join the beta
                  <ArrowRight size={18} />
                </Link>
                <a
                  href="#workflow"
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-white/16 px-5 text-sm font-bold text-white transition hover:border-white/30 hover:bg-white/8"
                >
                  See how it works
                </a>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[540px]">
              <div className="absolute inset-8 rounded-[48px] bg-[#19b7f6]/20 blur-3xl" />
              <div className="relative rounded-[30px] border border-white/12 bg-white/10 p-3 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-5">
                <div className="rounded-[24px] bg-white p-4 text-[#061a50] shadow-xl sm:p-5">
                  <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                    <Image
                      src="/oryna-icon.svg"
                      alt="Oryna Reply icon"
                      width={76}
                      height={76}
                      className="size-14 rounded-2xl sm:size-[76px]"
                      priority
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                        Inbox command center
                      </p>
                      <h2 className="mt-1 truncate text-xl font-extrabold sm:text-2xl">
                        Oryna Reply
                      </h2>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {[
                      ["New quote request", "Ready to reply", "Auto-reply"],
                      ["Refund concern", "Needs review", "Draft"],
                      ["Bank alert", "Filtered out", "Ignored"],
                    ].map(([subject, reason, action]) => (
                      <div
                        key={subject}
                        className="rounded-2xl border border-slate-100 bg-[#f6fbff] p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-bold">{subject}</p>
                            <p className="mt-1 text-sm text-slate-500">{reason}</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-[#0878ff] ring-1 ring-sky-100">
                            {action}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="workflow" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-[#0878ff]">
            Workflow
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            A calmer inbox for customer-facing teams.
          </h2>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {workflow.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex size-12 items-center justify-center rounded-2xl bg-[#061a50] text-[#19b7f6]">
                <item.icon size={23} />
              </div>
              <h3 className="mt-5 text-lg font-extrabold">{item.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="safety" className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8 lg:py-20">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-[#0878ff]">
              Safety
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Designed to protect your customer relationships.
            </h2>
            <p className="mt-5 text-base leading-7 text-slate-600">
              Oryna Reply only sends when the message is simple and safe. When
              judgment is needed, it pauses and prepares a draft instead.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {safety.map((item) => (
              <div
                key={item}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-[#f6fbff] p-4"
              >
                <CheckCircle2 className="shrink-0 text-[#0878ff]" size={20} />
                <span className="text-sm font-bold text-slate-700">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <BrandMark compact={false} />
        <span>Beta release for early customer support teams</span>
      </footer>
    </main>
  );
}
