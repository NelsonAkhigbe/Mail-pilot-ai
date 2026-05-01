import { ShieldCheck } from "lucide-react";
import { AuthForm } from "@/components/auth/auth-form";
import { BrandMark } from "@/components/brand/brand-mark";

export default function AuthPage() {
  return (
    <main className="grid min-h-screen bg-[#f6fbff] text-[#061a50] lg:grid-cols-[0.92fr_1.08fr]">
      <section className="flex flex-col justify-between bg-[#07111f] px-6 py-8 text-white sm:px-10">
        <BrandMark light />

        <div className="my-14 max-w-xl">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-2 text-sm text-sky-100">
            <ShieldCheck size={16} />
            Human review stays in your hands
          </p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Sign in to manage customer replies.
          </h1>
          <p className="mt-5 text-lg leading-8 text-slate-300">
            Add your business context, connect Gmail, and start sorting customer
            email into auto-replies, drafts, and ignored messages.
          </p>
        </div>

        <p className="text-sm text-slate-400">
          Private beta access for early Oryna Reply testers.
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-7">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">
              Account
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">
              Welcome back
            </h2>
          </div>
          <AuthForm />
        </div>
      </section>
    </main>
  );
}
