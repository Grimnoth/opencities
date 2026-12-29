"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Listed } from "@/lib/brand";
import type { News } from "@/lib/contributors";
import { localeOf } from "@/lib/language";
import { useDid } from "./did";
import { useText } from "./text";
import { Ticket } from "./ticket";

/** How long each piece of news stays, and how many take turns. */
const STAY = 5000, TURNS = 12;

/** What people added most recently: one line at a time, or the whole list, day by day. */
export function Landed({ news, places, onNews, onPlace }: { news: News[]; places: Map<string, Listed>; /** A line came up. */ onNews: (id: string | null) => void; onPlace: (p: Listed) => void }) {
  const { t, language } = useText(), says = useDid(), locale = localeOf(language), list = news.filter((n) => places.has(n.place));
  const [at, setAt] = useState(0), [open, setOpen] = useState(false), [now, setNow] = useState<number | null>(null), held = useRef(false), told = useRef(onNews);
  useEffect(() => { told.current = onNews; });
  // The time now is only known in the browser.
  useEffect(() => { setNow(Date.now()); }, []);
  useEffect(() => {
    if (open || list.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const turn = setInterval(() => { if (!held.current && !document.hidden) setAt((x) => (x + 1) % Math.min(TURNS, list.length)); }, STAY);
    return () => clearInterval(turn);
  }, [open, list.length]);
  const shown = list[at], place = shown?.place;
  useEffect(() => { told.current(open || !place ? null : place); }, [open, place]);
  if (!shown) return null;
  const pictured = places.get(shown.place)!.picture;
  const ago = (when: string) => {
    if (now === null) return "";
    const minutes = Math.max(1, Math.round((now - Date.parse(when)) / 60_000)), say = new Intl.RelativeTimeFormat(locale, { style: "short", numeric: "auto" });
    return minutes < 60 ? say.format(-minutes, "minute") : minutes < 1440 ? say.format(-Math.round(minutes / 60), "hour") : say.format(-Math.round(minutes / 1440), "day");
  };
  const what = (n: News) => { const p = places.get(n.place)!; return <><b className="font-semibold">{n.user}</b> <span className="text-muted">·</span> {p.name}<span className="text-muted">: {says(p, n.did)}</span></>; };
  const day = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric" }), days = new Map<string, News[]>();
  if (now !== null) for (const n of list) { const on = day.format(new Date(n.when)); days.set(on, [...(days.get(on) ?? []), n]); }
  return (
    <section onPointerEnter={() => { held.current = true; }} onPointerLeave={() => { held.current = false; }} onFocus={() => { held.current = true; }} onBlur={() => { held.current = false; }} className="isolate overflow-hidden rounded-lg border border-line text-base">
      <button aria-expanded={open} onClick={() => setOpen(!open)} className={`group relative isolate block w-full overflow-hidden text-start text-white ${open ? "bg-[#15202b]" : "min-h-34 bg-[#15202b]"}`}>
        {/* The place behind the news. The globe turns there at the same moment. */}
        {!open && pictured && <img key={`picture ${shown.number}`} src={`/places/${shown.place}/preview-small.webp`} alt="" className="absolute inset-0 -z-10 size-full object-cover motion-safe:animate-[drift_6s_ease-out_forwards]" />}
        {!open && <span className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/55 to-black/15 rtl:bg-gradient-to-l" />}
        <span className="flex items-center gap-2.5 px-4 pt-3 pb-3">
          <span aria-hidden className="relative grid size-3 place-items-center"><span className="absolute size-3 rounded-full bg-[#f3c56b] opacity-70 motion-safe:animate-ping" /><span className="size-2 rounded-full bg-[#f3c56b]" /></span>
          <span className="flex-1 font-semibold">{t("people.recent")}</span>
          <svg viewBox="0 0 12 8" className={`w-3.5 shrink-0 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : "group-hover:translate-y-0.5"}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M1 1.5l5 5 5-5" /></svg>
        </span>
        {!open && <span key={shown.number} className="flex items-center gap-3.5 px-4 pb-5 motion-safe:animate-[rise_.5s_cubic-bezier(.16,1,.3,1)]">
          <Image src={`https://github.com/${shown.user}.png`} alt="" width={48} height={48} className="size-12 shrink-0 rounded-full bg-surface ring-2 ring-white/80" />
          <span className="min-w-0 flex-1"><span className="block truncate font-serif text-[1.7rem] leading-tight">{places.get(shown.place)!.name}</span><span className="line-clamp-2 leading-snug"><b className="font-semibold">{shown.user}</b> · {says(places.get(shown.place)!, shown.did)}{now !== null && <span className="text-white/75"> · {ago(shown.when)}</span>}</span></span>
        </span>}
        {/* How long until the next one. */}
        {!open && list.length > 1 && <span aria-hidden key={`time ${shown.number}`} className="absolute inset-x-0 bottom-0 h-1 origin-left bg-[#f3c56b] motion-safe:animate-[fill_5s_linear_forwards] motion-reduce:hidden group-hover:[animation-play-state:paused] rtl:origin-right" />}
      </button>
      {open && <div className="max-h-[34rem] overflow-y-auto overscroll-contain border-t border-line px-3 pb-3">
        {[...days].map(([name, some]) => (
          <div key={name}>
            <h3 className="sticky top-0 z-10 bg-page pt-3 pb-1.5 text-sm font-semibold text-muted">{name}</h3>
            {/* A line runs down through each day, so the days read as one story. */}
            <ul className="ms-2 border-s-2 border-line">
              {some.map((n) => {
                const p = places.get(n.place)!;
                return (
                  <li key={n.number} className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2.5 ps-4 before:absolute before:-start-[6px] before:top-9 before:size-2.5 before:rounded-full before:bg-[#e3a93c]">
                    <button onClick={() => onPlace(p)} onPointerEnter={() => onNews(p.id)} onPointerLeave={() => onNews(null)} className="group flex min-w-0 flex-1 basis-60 items-center gap-3 text-start">
                      {p.picture && <img src={`/places/${p.id}/preview-small.webp`} alt="" loading="lazy" className="h-13 w-20 shrink-0 rounded-md object-cover" />}
                      <span className="min-w-0 group-hover:underline"><span className="block break-words">{what(n)}</span><span className="block text-sm text-muted">{ago(n.when)}</span></span>
                    </button>
                    <Ticket path={`${n.user}/${n.number}`} picture={p.picture ? p.id : null} number={n.number} />
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <Link href="/contributors" className="mt-2 flex min-h-11 items-center justify-center rounded-lg border border-line font-semibold hover:bg-surface">{t("people.all")}</Link>
      </div>}
    </section>
  );
}
