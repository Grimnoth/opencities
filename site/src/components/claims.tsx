"use client";
import { useEffect, useId, useMemo, useState } from "react";
import { type Listed, plain, search } from "@/lib/brand";
import type { Claim } from "@/lib/claims";
import { useText } from "./text";

let asked: Promise<Claim[] | null> | null = null;
/** Null when nobody can say, and then the next one who wants them asks again. */
const ask = () => (asked ??= fetch("/api/claims").then((r): Promise<Claim[] | null> | null => (r.ok ? r.json() : null)).catch(() => null).then((a) => { if (!a) asked = null; return a; }));
/** Every place being built now. Undefined until the answer is there, and null when there is none. */
export function useAllClaims(wanted = true): Claim[] | null | undefined {
  const [claims, setClaims] = useState<Claim[] | null>();
  useEffect(() => {
    if (!wanted) return;
    let here = true;
    ask().then((a) => { if (here) setClaims(a); });
    return () => { here = false; };
  }, [wanted]);
  return claims;
}
/** The places being built now that aren't on the map yet. Asked for once, when `wanted`. */
export function useClaims(places: Listed[], wanted = true): Claim[] {
  const claims = useAllClaims(wanted);
  return useMemo(() => (claims ?? []).filter((c) => !search(places, c.name).length), [claims, places]);
}
/** The claims that match what was typed. */
export const claimed = (claims: Claim[], typed: string) => { const q = plain(typed); return q.length < 3 ? [] : claims.filter((c) => ` ${plain(`${c.name} ${c.full}`)}`.includes(` ${q}`)); };
/** Whether someone typed the whole name of a claimed place, with or without its country. */
export const taken = (claims: Claim[], typed: string) => claims.some((c) => [c.name, c.full, c.name.split(",")[0]].some((n) => plain(n) === plain(typed)));

/** Closed at first, so a long list doesn't push the places on the map down. */
export function Claims({ claims }: { claims: Claim[] }) {
  const { t } = useText(), [open, setOpen] = useState(false), list = useId();
  if (!claims.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-2"><div className="@container">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={list} className="flex min-h-11 w-full items-center justify-between gap-3 text-start">
        <span className="font-semibold">{t("claims.title")}</span><span className="shrink-0 font-medium text-link underline">{t(open ? "panel.collapse" : "panel.expand")}</span>
      </button>
      <div className={`grid transition-[grid-template-rows,visibility] duration-(--move-claims) motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]"}`}>
      {/* The scrollbar lies in the margin, so the names line up with the button above them. */}
      <ul id={list} className="-me-4 max-h-44 min-h-0 overflow-x-hidden overflow-y-auto [scrollbar-width:thin]">
        {claims.map((c) => (
          <li key={c.url + c.name} className="w-[100cqw]">
            <a href={c.url} target="_blank" rel="noreferrer" aria-label={`${c.name}. ${t("claims.by", { user: c.user })}`} className="flex min-h-11 items-center justify-between gap-3 text-base">
              <span className="min-w-0 truncate" dir="auto">{c.name}</span><span className="max-w-[50%] shrink-0 truncate text-link underline">{c.user}</span>
            </a>
          </li>
        ))}
      </ul>
      </div>
    </div></div>
  );
}
