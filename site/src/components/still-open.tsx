"use client";
import { useMemo, useRef, useState } from "react";
import { plain, REPO } from "@/lib/brand";
import { buildersOf, type OpenCity, type Part } from "@/lib/cities";
import { localeOf } from "@/lib/language";
import { EACH, pagesIn } from "@/lib/paging";
import { useAllClaims } from "./claims";
import { Pages } from "./pages";
import { useText } from "./text";

const BUTTON = "flex min-h-11 items-center justify-center rounded-lg border border-line px-4 text-base font-semibold hover:bg-surface";
const FIELD = "h-12 w-full min-w-0 rounded-lg border border-line bg-page px-3 text-base placeholder:text-muted";

type StillOpenProps = { open: OpenCity[]; parts: Part[]; /** The part of the world shown, if not all of them. */ part: number | null; onPart: (k: number | null) => void; chosen: number | null; onChoose: (i: number | null) => void; /** Goes to the prompt for a city. */ onBuild: (name: string) => void };
/** The large cities that nobody has built yet, each with a way to its prompt. */
export function StillOpen({ open, parts, part, onPart, chosen, onChoose, onBuild }: StillOpenProps) {
  const { t, language } = useText(), locale = localeOf(language), [asked, setAsked] = useState(""), [page, setPage] = useState(0), list = useRef<HTMLOListElement>(null), q = plain(asked.trim());
  const found = open.map((c, i) => ({ ...c, i })).filter((c) => (q ? plain(`${c.name} ${c.region}`).includes(q) : part === null || c.part === part)), few = found.slice(page * EACH, (page + 1) * EACH);
  // A city from the globe or from "Pick one for me" stands on top when it is on another page.
  const shown = chosen !== null && !few.some((c) => c.i === chosen) ? [{ ...open[chosen], i: chosen }, ...few] : few;
  // Every claim counts here, also one that shares its name with a place on the map. Until they are known, no city is called free.
  const claims = useAllClaims(), builders = useMemo(() => buildersOf(open, claims ?? []), [open, claims]);
  /** One of the cities that nobody is building. */
  const pick = () => { const nobody = open.flatMap((_, i) => (builders[i] ? [] : [i])); setAsked(""); setPage(0); onChoose(nobody[Math.floor(Math.random() * nobody.length)] ?? null); };
  const people = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <p className="text-lg">{t("open.about", { count: new Intl.NumberFormat(locale).format(open.length) })}</p>
      <div className="flex flex-wrap gap-2">
        <input type="search" value={asked} onChange={(e) => { setAsked(e.target.value); setPage(0); onChoose(null); }} placeholder={t("open.find")} aria-label={t("open.find")} autoComplete="off" className={`${FIELD} ph-no-capture flex-1 basis-52`} />
        <button onClick={pick} disabled={claims === undefined} className="disabled:opacity-60 flex min-h-12 items-center rounded-lg bg-[#f3c56b] px-4 text-base font-semibold whitespace-nowrap text-black hover:brightness-105 max-sm:grow max-sm:justify-center">{t("open.pick")}</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {parts.map((p, k) => (
          <button key={p.code} aria-pressed={part === k} onClick={() => { setAsked(""); setPage(0); onChoose(null); onPart(part === k ? null : k); }} className={`grid gap-1.5 rounded-lg border p-3 text-start text-base ${part === k ? "border-[#f3c56b] outline-2 outline-[#f3c56b]" : "border-line hover:bg-surface"}`}>
            <span className="font-semibold">{t(`part.${p.code}`)}</span>
            <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-[#f3c56b]" style={{ width: `${(100 * p.lit) / p.all}%` }} /></span>
            <span className="text-sm text-muted">{t("open.lit", { seen: p.lit, all: p.all })}</span>
          </button>
        ))}
      </div>
      <ol ref={list} className="grid scroll-mt-4 gap-1">
        {shown.map((c) => {
          const on = c.i === chosen, by = builders[c.i], full = [c.name, c.region].filter(Boolean).join(", "), size = Math.round(12 + 6 * Math.sqrt(c.people));
          return (
            <li key={c.i} className={`rounded-lg ${on ? "bg-surface outline-2 outline-[#f3c56b]" : "hover:bg-surface"}`}>
              <button aria-expanded={on} onClick={() => onChoose(on ? null : c.i)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start">
                <span aria-hidden className="grid w-12 shrink-0 place-items-center"><span className={`rounded-full border-2 ${by ? "border-[#e0a93b] bg-[#f3c56b]/60" : "border-[#4c8fd6] bg-[#4c8fd6]/15"}`} style={{ width: size, height: size }} /></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold break-words">{c.name}</span>{(by || c.region) && <span className="block text-base break-words text-muted">{by ? t("claims.by", { user: by.user }) : c.region}</span>}</span>
                <span className="font-semibold tabular-nums">{people.format(c.people * 1e6)}</span>
              </button>
              {on && <div className="grid gap-3 px-3 pb-4 text-base">
                {claims === undefined ? <p role="status">{t("open.checking")}</p> : by ? <a href={by.url} target="_blank" rel="noopener noreferrer" className={`${BUTTON} justify-self-start bg-page`}>{by.name} · {t("claims.by", { user: by.user })}</a> : <>
                  {claims ? <p>{t("open.free", { name: c.name })}</p> : <p><a href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer" className="text-link underline">{t("open.unsure")}</a></p>}
                  <button onClick={() => onBuild(full)} className="min-h-11 rounded-lg bg-[#0b5cad] px-4 text-base font-semibold text-white hover:brightness-110">{t("with.ai")}</button>
                </>}
              </div>}
            </li>
          );
        })}
      </ol>
      {!shown.length && <p>{t("open.none")}</p>}
      <Pages page={page} count={pagesIn(found.length)} onPage={(to) => { setPage(to); onChoose(null); list.current?.scrollIntoView(); }} />
    </div>
  );
}
