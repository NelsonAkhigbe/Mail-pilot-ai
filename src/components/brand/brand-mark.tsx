import Image from "next/image";
import Link from "next/link";

export function BrandMark({
  href = "/",
  compact = false,
  light = false,
}: {
  href?: string;
  compact?: boolean;
  light?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-3">
      <Image
        src="/oryna-icon.svg"
        alt="Oryna Reply"
        width={44}
        height={44}
        priority
        className="size-10 rounded-xl shadow-sm sm:size-11"
      />
      {!compact ? (
        <span className="leading-none">
          <span
            className={`block text-lg font-extrabold tracking-tight ${
              light ? "text-white" : "text-[#061A50]"
            }`}
          >
            Oryna<span className="text-[#12A8F8]">Reply</span>
          </span>
          <span
            className={`mt-1 hidden text-[10px] font-bold uppercase tracking-[0.22em] sm:block ${
              light ? "text-sky-100/80" : "text-slate-400"
            }`}
          >
            by Oryna Digital
          </span>
        </span>
      ) : null}
    </Link>
  );
}
