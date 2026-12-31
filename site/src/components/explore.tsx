"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Listed } from "@/lib/brand";
import { addressIn } from "@/lib/language";
import { LanguagePicker } from "./language";
import { useText } from "./text";
import { PlaceCard } from "./card";
import { partsOf, whole } from "@/lib/find";
import { Claims, useClaims } from "./claims";
import type { Here, Target } from "./finds";
import { Globe } from "./globe";
import type { OnNear } from "./near";
import { Search } from "./search";
import { BAR, ICON } from "./bar";
import { Handle, type Height, heights } from "./sheet";

const KINDS = ["all", "city", "park"] as const;
/** How many more places the list shows each time someone nears its end. Full rows of two and of three. */
const STEP = 24;
/** How far below the screen that end may be, in pixels, so the next pictures are there before anyone sees a gap. */
const EARLY = 800;
/** How many parts of a city show before the rest is folded away. */
const FEW = 3;
/** A little taller than on the map, so a whole row of places shows under the filters. */
const MIDDLE: [number, number] = [26, 0.6], HEIGHTS = heights(MIDDLE);
const PassportIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f3c56b" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="4.500" y="2.500" width="15" height="19" rx="2.200" /><circle cx="12" cy="10" r="4" /><path d="M8 10h8M12 6c-2 2.400-2 5.600 0 8M12 6c2 2.400 2 5.600 0 8M9 18h6" /></svg>;

/** The parts of a city that have a map of their own, under its picture. */
function Parts({ parts, current, onPick, onHover }: { parts: Listed[]; current: string; onPick: (p: Listed) => void; onHover: (id: string | null) => void }) {
  const { t, count } = useText(), [all, setAll] = useState(false), next = useRef<HTMLButtonElement>(null), few = all || parts.length <= FEW + 1 ? parts : parts.slice(0, FEW), link = "inline-flex min-h-9 items-center text-start text-link underline underline-offset-2";
  // The button that unfolds them goes away, so the focus moves to the first one that it showed.
  useEffect(() => { if (all) next.current?.focus(); }, [all]);
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 px-1 text-[15px] leading-tight">
      <span className="text-muted">{t("explore.also")}</span>
      {few.map((p, i) => <button key={p.id} ref={i === FEW ? next : undefined} onClick={() => onPick(p)} onPointerEnter={() => onHover(p.id)} onPointerLeave={() => onHover(null)} onFocus={() => onHover(p.id)} aria-current={p.id === current || undefined} className={`${link} aria-[current]:font-semibold aria-[current]:text-ink aria-[current]:no-underline`}>{p.name}</button>)}
      {few.length < parts.length && <button onClick={() => setAll(true)} aria-label={`+ ${count("places", parts.length - few.length)}`} className={link}><bdi dir="ltr">+{parts.length - few.length}</bdi></button>}
    </p>
  );
}

/** Every place, on a globe and as pictures. On a phone the pictures are in a panel that pulls up over the globe. */
export function Explore({ places, current, here, onPick, onFind, onNear, onAdd, onClose }: { places: Listed[]; current: Listed; /** The city behind this list. */ here: Here; onPick: (p: Listed) => void; /** Goes to a landmark, building, street or shop. */ onFind: (to: Target) => void; onNear: OnNear; onAdd: (name: string) => void; onClose: () => void }) {
  const { t, count, language } = useText();
  const [kind, setKind] = useState<(typeof KINDS)[number]>("all"), [hover, setHover] = useState<string | null>(null), [dive, setDive] = useState<Listed | null>(null), [height, setHeight] = useState<Height>("open");
  const box = useRef<HTMLDivElement>(null), claims = useClaims(places), cards = useMemo(() => whole(places), [places]), shown = useMemo(() => cards.filter((p) => kind === "all" || p.kind === kind), [cards, kind]), total = cards.length;
  // The globe has one dot for each card. A part of a city shows its own only while someone points at its name under the city.
  const parts = useMemo(() => partsOf(places), [places]), pins = useMemo(() => { const part = [...parts.values()].flat().find((p) => p.id === hover); return part ? [...shown, part] : shown; }, [parts, shown, hover]);
  // The list grows as someone scrolls. Another filter starts at the top again.
  const [grown, setGrown] = useState({ kind, to: STEP }), to = grown.kind === kind ? grown.to : STEP, list = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null), more = to < shown.length;
  useEffect(() => { list.current?.scrollTo(0, 0); }, [kind]);
  useEffect(() => {
    if (!more) return;
    // It starts anew after each step, so a tall screen that still shows the end gets the next step too.
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) setGrown({ kind, to: to + STEP }); }, { root: list.current, rootMargin: `0px 0px ${EARLY}px` });
    watch.observe(end.current!);
    return () => watch.disconnect();
  }, [kind, to, more]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    if (matchMedia("(pointer: fine)").matches) box.current?.querySelector("button")?.focus();
    return () => removeEventListener("keydown", key);
  }, [onClose]);
  const pick = useCallback((p: Listed) => { if (p.id === current.id) return onClose(); setHeight("closed"); /* so a phone shows the dive */ setDive(p); }, [current.id, onClose]);
  const hidden = height === "closed" ? "max-lg:invisible" : "";
  const title = count("explore.title", total);
  const passport = <Link href={addressIn(language, "/passport")} aria-label={t("passport")} title={t("passport")} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1d6b4c] font-semibold text-white hover:brightness-110 lg:px-4"><PassportIcon /><span className="max-lg:hidden">{t("passport")}</span></Link>;
  const add = <><p className="text-lg leading-tight font-semibold">{t("missing")}</p><button onClick={() => onAdd("")} className="min-h-12 shrink-0 rounded-lg bg-[#0b5cad] px-5 text-lg font-semibold text-white hover:brightness-110">{t("missing.add")}</button></>;

  return (
    <div ref={box} role="dialog" aria-modal="true" aria-label={t("explore.label")} style={{ "--panel": HEIGHTS[height], "--under": HEIGHTS[height === "tall" ? "open" : height] } as React.CSSProperties} className="fixed inset-0 z-50 flex bg-black lg:flex-row-reverse rtl:lg:flex-row lg:bg-page">
      <div className="bg-[radial-gradient(circle_at_50%_45%,#101418,#000_70%)] max-lg:absolute max-lg:inset-x-0 max-lg:top-0 max-lg:h-[calc(100%-var(--under))] max-lg:transition-[height] max-lg:duration-250 motion-reduce:transition-none lg:relative lg:flex-1">
        <Globe places={places} shown={pins} start={current.center} hover={hover} onHover={setHover} onPick={pick} dive={dive} onArrive={() => dive && onPick(dive)} />
        <div className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-500 ${dive ? "opacity-70 delay-500" : "opacity-0"}`} />
        {/* The same row as on the map, so the way back and the search stay in their spots. */}
        <div className="pointer-events-none absolute inset-x-4 top-3 z-20 flex gap-2 *:pointer-events-auto sm:inset-x-5 rtl:flex-row-reverse">
          <button onClick={onClose} aria-label={t("back", { place: current.name })} className={`${BAR} glass max-w-1/2 shrink-0 rounded-lg`}><svg className={`${ICON} rtl:-scale-x-100`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 12H4M10.500 5.500 4 12l6.500 6.500" /></svg><span className="truncate max-sm:hidden">{current.name}</span></button>
          <Search places={places} place={current} here={here} onPlace={pick} onFind={onFind} onAdd={onAdd} onNear={onNear} />
        </div>
      </div>
      <section className="flex min-h-0 flex-col bg-page max-lg:absolute max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-10 max-lg:h-(--panel) max-lg:rounded-t-2xl max-lg:transition-[height] max-lg:duration-250 motion-reduce:transition-none lg:w-[560px]">
        <Handle title={title} height={height} onHeight={setHeight} middle={MIDDLE} />
        <div className={`grid gap-2.5 border-b border-line px-4 pt-1 pb-3 lg:gap-3 lg:p-5 ${hidden}`}>
          <div className="flex items-center gap-3 max-lg:hidden">
            <h2 className="min-w-0 flex-1 text-[1.625rem] leading-tight">{title}</h2>
            <LanguagePicker />
            {passport}
          </div>
          <div className="flex items-center gap-2 max-lg:gap-1.5 lg:flex-wrap">
            {KINDS.map((id) => <button key={id} aria-pressed={kind === id} onClick={() => setKind(id)} className={`min-h-10 shrink-0 rounded-lg border px-3 font-medium max-lg:px-2.5 ${kind === id ? "border-ink bg-ink text-page" : "border-line hover:border-ink"}`}>{t(`kind.${id}`)}</button>)}
            {/* The list of languages needs the whole panel. */}
            <span onClick={() => setHeight("tall")} style={{ "--below": "7rem" } as React.CSSProperties} className="ms-auto flex shrink-0 gap-1 lg:hidden"><LanguagePicker />{passport}</span>
          </div>
        </div>
        <div ref={list} onScroll={(e) => { if (height === "open" && e.currentTarget.scrollTop > 8) setHeight("tall"); }} className={`min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 [scrollbar-width:thin] sm:p-5 ${hidden}`}>
          {kind === "all" && <div className="mb-4 empty:hidden"><Claims claims={claims} /></div>}
          <p className={shown.length === total || !shown.length ? "sr-only" : "label mb-3 text-muted"} role="status">{count("places", shown.length)}</p>
          <div className="grid grid-cols-2 gap-3 sm:max-lg:grid-cols-3">{shown.slice(0, to).map((p) => { const inside = parts.get(p.id); return (
            <div key={p.id}><PlaceCard place={p} current={p.id === current.id} lit={p.id === hover || Boolean(inside?.some((x) => x.id === hover))} onPick={pick} onHover={setHover} />{inside && <Parts parts={inside} current={current.id} onPick={pick} onHover={setHover} />}</div>
          ); })}</div>
          <div ref={end} />
        </div>
        {/* It stays below the list, which is too long to scroll to its end. A half-open panel and a phone on its side have no room for it. */}
        <div className={`flex shrink-0 items-center justify-between gap-3 border-t border-line p-4 max-lg:py-2.5 sm:px-5 ${height === "tall" ? "[@media(max-height:500px)]:max-lg:hidden" : "max-lg:hidden"}`}>{add}</div>
      </section>
    </div>
  );
}
