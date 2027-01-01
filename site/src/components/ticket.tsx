"use client";
import Link from "next/link";
import { useText } from "./text";

/** Opens one certificate, everywhere it appears. */
export function Ticket({ user, path }: { user: string; /** The certificate's address after /contributors/. */ path: string }) {
  const { t } = useText();
  return (
    <Link href={`/contributors/${path}`} aria-label={`${t("people.certificate")}: ${user}`} className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-[#d9b465] bg-[#faf7f0] px-2.5 text-base font-semibold text-[#16140f] hover:bg-[#f8e9c6]">
      <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden><path fill="#e3a93c" d="M12 1l2.4 2.1 3.1-.6 1 3 3 1-.6 3.1L23 12l-2.1 2.4.6 3.1-3 1-1 3-3.1-.6L12 23l-2.4-2.1-3.1.6-1-3-3-1 .6-3.1L1 12l2.1-2.4-.6-3.1 3-1 1-3 3.1.6z" /><path d="M8 12.2l2.7 2.7L16 9.5" fill="none" stroke="#16140f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <span className="max-sm:hidden min-[900px]:max-[1099px]:hidden">{t("people.certificate")}</span>
    </Link>
  );
}
