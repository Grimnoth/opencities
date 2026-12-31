"use client";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { type Listed, plain } from "@/lib/brand";
import { addressIn } from "@/lib/language";
import { LanguagePicker } from "./language";
import { Back, useText } from "./text";
import { PlaceCard } from "./card";
import { destinations, partsOf, whole } from "@/lib/find";
import { claimed, Claims, taken, useClaims } from "./claims";
import { type Here, type Target, useFinds } from "./finds";
import { Globe } from "./globe";
import { AddCity } from "./wish";
import { NearButton, type OnNear } from "./near";
import { Handle, type Height, heights } from "./sheet";

const KINDS = ["all", "city", "park"] as const;
/** How many more places the list shows each time someone nears its end. Full rows of two and of three. */
const STEP = 24;
/** How far below the screen that end may be, in pixels, so the next pictures are there before anyone sees a gap. */
const EARLY = 800;
/** How many parts of a city show before the rest is folded away. */
const FEW = 3;
/** A little taller than on the map, so a whole row of places shows under the search. */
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
  const [query, setQuery] = useState(""), [kind, setKind] = useState<(typeof KINDS)[number]>("all"), [hover, setHover] = useState<string | null>(null), [dive, setDive] = useState<Listed | null>(null), [lost, setLost] = useState(false), [height, setHeight] = useState<Height>("open");
  const typed = useDeferredValue(query), box = useRef<HTMLDivElement>(null), claims = useClaims(places);
  const { cards, exact } = useMemo(() => destinations(places, typed), [places, typed]), shown = useMemo(() => cards.filter((p) => kind === "all" || p.kind === kind), [cards, kind]);
  // A part of a city keeps its pin, though it is listed under the city.
  const searched = Boolean(plain(typed)), parts = useMemo(() => partsOf(places), [places]), total = useMemo(() => whole(places).length, [places]), pins = useMemo(() => (searched ? shown : places.filter((p) => kind === "all" || p.kind === kind)), [searched, shown, places, kind]);
  // People come here for a destination. Buildings, streets and shops are looked up only when none fits, and beside a guessed one only those that fit as typed.
  const finds = useFinds(exact ? "" : typed, places, current, here), spots = cards.length ? finds.sure : [...finds.sure, ...finds.maybe];
  // The list grows as someone scrolls. A new search or filter starts at the top again.
  const looked = `${typed}|${kind}`, [grown, setGrown] = useState({ looked, to: STEP }), to = grown.looked === looked ? grown.to : STEP, list = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null), more = to < shown.length;
  useEffect(() => { list.current?.scrollTo(0, 0); }, [looked]);
  useEffect(() => {
    if (!more) return;
    // It starts anew after each step, so a tall screen that still shows the end gets the next step too.
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) setGrown({ looked, to: to + STEP }); }, { root: list.current, rootMargin: `0px 0px ${EARLY}px` });
    watch.observe(end.current!);
    return () => watch.disconnect();
  }, [looked, to, more]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    if (matchMedia("(pointer: fine)").matches) box.current?.querySelector("input")?.focus();
    return () => removeEventListener("keydown", key);
  }, [onClose]);
  const missing = Boolean(typed.trim()) && !taken(claims, typed) && !shown.some((p) => [p.name, p.english ?? ""].some((n) => plain(n) === plain(typed))) && !spots.some((f) => plain(f.name) === plain(typed));
  const pick = (p: Listed) => { if (p.id === current.id) return onClose(); setHeight("closed"); /* so a phone shows the dive */ setDive(p); };
  const hidden = height === "closed" ? "max-lg:invisible" : "";
  const back = <><Back /> {t("back", { place: current.name })}</>, title = count("explore.title", total);
  const add = <><p className="text-lg leading-tight font-semibold">{t("missing")}</p><button onClick={() => onAdd("")} className="min-h-12 shrink-0 rounded-lg bg-[#0b5cad] px-5 text-lg font-semibold text-white hover:brightness-110">{t("missing.add")}</button></>;

  return (
    <div ref={box} role="dialog" aria-modal="true" aria-label={t("explore.label")} style={{ "--panel": HEIGHTS[height], "--under": HEIGHTS[height === "tall" ? "open" : height] } as React.CSSProperties} className="fixed inset-0 z-50 flex bg-black lg:flex-row-reverse rtl:lg:flex-row lg:bg-page">
      <div className="bg-[radial-gradient(circle_at_50%_45%,#101418,#000_70%)] max-lg:absolute max-lg:inset-x-0 max-lg:top-0 max-lg:h-[calc(100%-var(--under))] max-lg:transition-[height] max-lg:duration-250 motion-reduce:transition-none lg:relative lg:flex-1">
        <Globe places={places} shown={pins} start={current.center} hover={hover} onHover={setHover} onPick={pick} dive={dive} onArrive={() => dive && onPick(dive)} />
        <div className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-500 ${dive ? "opacity-70 delay-500" : "opacity-0"}`} />
      </div>
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start gap-2 *:pointer-events-auto lg:hidden">
        <button onClick={onClose} className="min-h-11 min-w-0 truncate glass rounded-lg px-4 font-medium">{back}</button>
        <Link href={addressIn(language, "/passport")} aria-label={t("passport")} title={t("passport")} className="ms-auto grid size-11 shrink-0 place-items-center rounded-lg bg-[#1d6b4c] hover:brightness-110"><PassportIcon /></Link>
        <LanguagePicker className="bg-page text-ink" />
      </div>
      <section className="flex min-h-0 flex-col bg-page max-lg:absolute max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-10 max-lg:h-(--panel) max-lg:rounded-t-2xl max-lg:transition-[height] max-lg:duration-250 motion-reduce:transition-none lg:w-[560px]">
        <Handle title={title} height={height} onHeight={setHeight} middle={MIDDLE} />
        <div className={`grid gap-2.5 border-b border-line px-4 pt-1 pb-3 lg:gap-3 lg:p-5 landscape:max-lg:grid-cols-2 ${hidden}`}>
          <div className="flex items-center justify-between gap-3 max-lg:hidden"><button onClick={onClose} className="-ms-2 min-h-11 rounded-lg px-2 text-start font-medium text-link">{back}</button><LanguagePicker /></div>
          <div className="flex items-center justify-between gap-3 max-lg:hidden">
            <h2 className="text-[1.625rem] leading-none whitespace-nowrap">{title}</h2>
            <Link href={addressIn(language, "/passport")} className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-[#1d6b4c] px-4 font-semibold text-white hover:brightness-110"><PassportIcon />{t("passport")}</Link>
          </div>
          <div className="flex gap-2">
          <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setHeight("tall"); }} onClick={() => setHeight("tall")} placeholder={t("search.hint")} aria-label={t("search")} className="min-h-12 w-full min-w-0 rounded-lg border border-line bg-surface px-4 placeholder:text-muted" />
          <NearButton short="phone" className="border border-line bg-page" places={places} onFound={(p, spot) => { setLost(!p); onNear(p, spot); if (p) pick(p); }} />
          </div>
          {lost && <p role="alert" className="text-base landscape:max-lg:col-span-2">{t("near.failed")}</p>}
          <div className="flex items-center gap-2 max-lg:gap-1.5 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4 max-lg:[scrollbar-width:none] lg:flex-wrap">
            {KINDS.map((id) => <button key={id} aria-pressed={kind === id} onClick={() => setKind(id)} className={`min-h-10 shrink-0 rounded-lg border px-3 font-medium max-lg:px-2.5 ${kind === id ? "border-ink bg-ink text-page" : "border-line hover:border-ink"}`}>{t(`kind.${id}`)}</button>)}
          </div>
        </div>
        <div ref={list} onScroll={(e) => { if (height === "open" && e.currentTarget.scrollTop > 8) setHeight("tall"); }} className={`min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 [scrollbar-width:thin] sm:p-5 ${hidden}`}>
          {kind === "all" && <div className="mb-4 empty:hidden"><Claims claims={typed.trim() ? claimed(claims, typed) : claims} /></div>}
          {kind === "all" && spots.length > 0 && <ul className="mb-4 divide-y divide-line rounded-lg border border-line">{spots.map((f) => (
            <li key={f.key}><button onClick={() => onFind(f.target)} className="ph-no-capture flex min-h-12 w-full items-center justify-between gap-4 px-4 py-1.5 text-start hover:bg-surface"><span className="min-w-0 truncate font-semibold">{f.name}</span><span className="label max-w-[55%] shrink-0 truncate text-muted">{f.note}</span></button></li>
          ))}</ul>}
          {missing && <AddCity name={typed} onBuild={onAdd} className="mb-3 rounded-lg border border-line" />}
          <p className={shown.length === total || !shown.length ? "sr-only" : "label mb-3 text-muted"} role="status">{count("places", shown.length)}</p>
          <div className="grid grid-cols-2 gap-3 sm:max-lg:grid-cols-3">{shown.slice(0, to).map((p) => { const inside = searched ? undefined : parts.get(p.id); return (
            <div key={p.id}><PlaceCard place={p} current={p.id === current.id} lit={p.id === hover || Boolean(inside?.some((x) => x.id === hover))} onPick={pick} onHover={setHover} />{inside && <Parts parts={inside} current={current.id} onPick={pick} onHover={setHover} />}</div>
          ); })}</div>
          <div ref={end} />
        </div>
        {/* It stays below the list, which is too long to scroll to its end. A half-open panel and a phone on its side have no room for it. A search with no match offers the same thing at the top, with the name filled in. */}
        {!missing && (
          <div className={`flex shrink-0 items-center justify-between gap-3 border-t border-line p-4 max-lg:py-2.5 sm:px-5 ${height === "tall" ? "[@media(max-height:500px)]:max-lg:hidden" : "max-lg:hidden"}`}>{add}</div>
        )}
      </section>
    </div>
  );
}
