import Link from "next/link";
import { LogOut, Settings } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/auth/actions";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/gmail/connect", label: "Gmail" },
  { href: "/onboarding", label: "Business" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({
  children,
  email,
}: {
  children: React.ReactNode;
  email?: string | null;
}) {
  return (
    <main className="min-h-screen bg-[#f6fbff] text-[#061a50]">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/92 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <BrandMark href="/dashboard" />
          <nav className="hidden items-center gap-2 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm font-bold text-slate-600 transition hover:bg-sky-50 hover:text-[#061a50]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-slate-500">Signed in</p>
              <p className="max-w-44 truncate text-sm font-semibold">
                {email || "Account"}
              </p>
            </div>
            <form action={signOut}>
              <Button type="submit" variant="ghost" className="px-3">
                <LogOut size={17} />
              </Button>
            </form>
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 md:hidden">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-w-fit items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-slate-600"
            >
              <Settings size={15} />
              {item.label}
            </Link>
          ))}
        </div>
      </header>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </div>
    </main>
  );
}
