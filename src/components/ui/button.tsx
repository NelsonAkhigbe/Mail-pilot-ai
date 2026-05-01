import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

const variants = {
  primary:
    "bg-sky-400 text-[#07111f] shadow-sm shadow-sky-950/10 hover:bg-sky-300",
  secondary:
    "border border-slate-200 bg-white text-slate-900 hover:bg-slate-50",
  dark: "bg-[#07111f] text-white hover:bg-[#10233b]",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
  danger: "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
};

type Variant = keyof typeof variants;

function classes(variant: Variant, className?: string) {
  return [
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={classes(variant, className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  variant?: Variant;
  children: ReactNode;
}) {
  return (
    <Link className={classes(variant, className)} {...props}>
      {children}
    </Link>
  );
}
