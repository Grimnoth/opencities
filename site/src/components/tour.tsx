"use client";
import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { CityView, Landmark } from "opencities/engine";
import { addressIn, distance, inMiles } from "@/lib/language";
import { keeper, landmarkIn, nextOf, type Progress, saying, seenOf, stopOf } from "@/lib/tour";
import { BAR, Down, ICON } from "./bar";
import { useText } from "./text";

export const progress = keeper(() => localStorage);
const NONE: Progress = {};
const listen = (f: () => void) => { const stop = progress.listen(f); addEventListener("storage", progress.changed); return () => { stop(); removeEventListener("storage", progress.changed); }; };
export const useProgress = () => useSyncExternalStore(listen, progress.read, () => NONE);

const Check = ({ n, seen }: { n: number; seen: boolean }) => (
  <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full text-[15px] font-bold ${seen ? "bg-[#1d6b4c] text-white" : "bg-[#f3c56b] text-black"}`}>{seen ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.500 10 18 20 6.500" /></svg> : n}</span>
);
type Shared = { place: string; stops: Landmark[] | undefined; aim: string | null; onAim: (stop: Landmark) => void; onBadge: () => void };

/** Where the tour goes next: its first stop, the one after the last visit, or the badge. */
function Onward({ place, stops, onAim, onBadge }: Omit<Shared, "aim">) {
  const { t, language } = useText(), all = useProgress(), seen = seenOf(all, place, stops).length, next = nextOf(all, place, stops);
  return (
    <button onClick={() => (next ? onAim(next) : onBadge())} onMouseDown={(e) => e.preventDefault()} className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-4 py-1.5 mt-1.5 text-start leading-tight font-semibold hover:brightness-110 ${next ? "bg-[#f3c56b]! text-black" : "bg-[#1d6b4c]! text-white"}`}>
      <span className="min-w-0 wrap-anywhere">{next ? t(seen ? "tour.next" : "tour.start", { name: landmarkIn(next, language) }) : t("tour.badge")}</span>
      <svg className="shrink-0 rtl:-scale-x-100" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12h16M13.5 5.5 20 12l-6.5 6.5" /></svg>
    </button>
  );
}

/** The stops. Choosing one shows the way there, and only getting there checks it off. */
function Stops({ place, stops, aim, onAim }: Omit<Shared, "onBadge">) {
  const { t, language } = useText(), all = useProgress(), seen = seenOf(all, place, stops);
  return (
    <ol className="grid">
      {stops?.map((s, i) => {
        const name = landmarkIn(s, language), been = seen.includes(s.id), flew = all[place]?.seen[s.id]?.flew;
        return (
          <li key={s.id}>
            <button onClick={() => onAim(s)} onMouseDown={(e) => e.preventDefault()} aria-pressed={aim === s.id} title={t("tour.fly", { name })} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1 text-start leading-tight hover:bg-black/6 ${aim === s.id ? "bg-black/6" : ""}`}>
              <Check n={i + 1} seen={been} />
              <span className="min-w-0 flex-1 font-medium wrap-anywhere">{name}{been && <span className="sr-only"> ({t("tour.checked", { name })})</span>}</span>
              {flew && <span className="flex shrink-0 -rotate-3 items-center gap-1 rounded border-2 border-current px-1.5 py-0.5 text-[12px] font-bold text-[#0b4f94] uppercase">{t("tour.flew")}</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** On the page of a landmark: how far the tour is, and the way to fly there, or to the next one. */
export function TourNext({ place, stops, id, onAim, onBadge }: Omit<Shared, "aim"> & { id: string }) {
  const { t, language } = useText(), all = useProgress(), stop = stopOf(stops, id), seen = seenOf(all, place, stops).length, been = Boolean(stop && all[place]?.seen[stop.id]), next = nextOf(all, place, stops, stop?.id);
  if (!stop || !stops) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-line bg-surface p-3">
      <Check n={stops.indexOf(stop) + 1} seen={been} />
      <span className="flex-1 font-medium whitespace-nowrap">{t("tour.count", { seen, all: stops.length })}</span>
      <button onClick={() => (!been ? onAim(stop) : next ? onAim(next) : onBadge())} className="min-h-11 rounded-lg bg-[#f3c56b] px-4 text-start leading-tight font-semibold text-black hover:brightness-105">{!been ? t("tour.there") : next ? t("tour.next", { name: landmarkIn(next, language) }) : t("tour.badge")}</button>
    </div>
  );
}

/** The tour over the map. It starts someone roaming, and while they roam it lists the stops, flies to the one they choose and points the way there. */
export function TourButton({ city, roaming, onAgain, onEarly, ...props }: Shared & { city: RefObject<CityView | null>; roaming: boolean; /** Makes every pin gold again. */ onAgain: () => void; /** The city is still loading, so its landmarks aren't here yet. A press counts once they are. */ onEarly?: () => void }) {
  const { t, language } = useText(), { place, stops, aim } = props, all = useProgress(), seen = stops ? seenOf(all, place, stops).length : Object.keys(all[place]?.seen ?? {}).length, total = stops?.length ?? 5, [open, setOpen] = useState(false), [early, setEarly] = useState(false), box = useRef<HTMLDivElement>(null), arrow = useRef<SVGSVGElement>(null);
  const [far, setFar] = useState<string | null>(null), goal = stops?.find((s) => s.id === aim), at = goal?.at?.join();
  useEffect(() => {
    if (!roaming || !at) return setFar(null);
    const to = at.split(",").map(Number) as [number, number], look = () => {
      const way = city.current?.toward(to);
      if (!way) return setFar(null);
      if (arrow.current) arrow.current.style.transform = `rotate(${way.turn}deg)`;
      setFar(distance(way.meters, language, inMiles(place, language)));
    };
    look();
    const every = setInterval(look, 150);
    return () => clearInterval(every);
  }, [roaming, at, city, language, place]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    // Escape closes the list first, before it would leave the walk.
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); setOpen(false); } };
    addEventListener("pointerdown", away, true); addEventListener("keydown", key, true);
    return () => { removeEventListener("pointerdown", away, true); removeEventListener("keydown", key, true); };
  }, [open]);
  if (!stops && !onEarly) return null;
  const says = seen ? t("tour.short", { seen, all: total }) : t(saying("tour.see.long", total));
  const said = goal && !all[place]?.seen[goal.id] ? landmarkIn(goal, language) : null;
  // On the map itself the button is the way in, until there is nothing left to visit.
  const next = nextOf(all, place, stops), more = stops ? next : seen < total, split = !roaming && more, goes = far && said, press = () => { if (onEarly && more) { setEarly(true); onEarly(); } else if (!roaming && next) { setOpen(false); props.onAim(next); } else setOpen(!open); };
  return (
    <div ref={box} className={`z-20 lg:relative group-has-data-open/top:hidden ${goes ? "min-w-min sm:min-w-0" : "min-w-0"} ${open ? "z-40" : ""}`}>
      <div className="flex w-full glass rounded-lg sm:w-fit sm:max-w-full lg:max-w-96">
      <button onClick={press} onMouseDown={(e) => e.preventDefault()} aria-busy={early && !stops} aria-expanded={roaming || !more ? open : undefined} aria-label={`${says}. ${t("tour.open", { seen, all: total })}`} title={t("tour")} className={`${BAR} h-11! max-sm:grow max-sm:justify-center ${split ? "pe-0!" : ""} ${goes ? "max-[359px]:px-1" : ""}`}>
        {goes
          ? <svg ref={arrow} className={ICON} viewBox="0 0 24 24" fill="#f3b93f" stroke="#c98a12" strokeWidth="1.5" strokeLinejoin="round" aria-hidden><path d="M12 2 20 21 12 16.500 4 21Z" /></svg>
          : <svg className={`${ICON} ${early && !stops ? "animate-pulse" : ""}`} viewBox="0 0 24 24" fill="#f3b93f" stroke="#c98a12" strokeWidth="1.5" strokeLinejoin="round" aria-hidden><path d="M12 2.200 15 8.700 22 9.500 16.800 14.300 18.200 21.300 12 17.800 5.800 21.300 7.200 14.300 2 9.500 9 8.700Z" /></svg>}
        {/* The way to the stop is as wide for every distance, so the buttons beside it stand still. */}
        {goes
          ? <><span className="min-w-0 truncate max-xl:hidden">{said}</span><span className="min-w-12 shrink-0 max-[359px]:min-w-0 text-center tabular-nums xl:min-w-14 xl:font-medium xl:opacity-85">{far}</span></>
          : <span className="min-w-0 truncate leading-tight max-[359px]:hidden"><span className="xl:hidden">{seen || total !== 5 ? `${seen}/${total}` : t("tour.see")}</span><span className="max-xl:hidden">{says}</span></span>}
        {/* Phones have room for the distance or the arrow. */}
        {!split && <span className={goes ? "max-sm:hidden" : "contents"}><Down open={open} /></span>}
      </button>
        {/* The button flies on to the next stop, so the list has its own. It reaches a little under the name, to be easier to tap. */}
        {split && <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t(saying("tour.five", total))} title={t(saying("tour.five", total))} className="relative flex min-h-11 shrink-0 items-center ps-1.5 pe-2 before:absolute before:inset-y-0 before:-start-2 before:end-0 sm:ps-2 sm:pe-3.5"><Down open={open} /></button>}
      </div>
      {open && stops && <section aria-label={t("tour")} className="absolute top-full left-0 mt-1.5 max-h-[min(30rem,70vh)] w-76 overflow-y-auto rounded-lg glass p-2 landscape:max-lg:max-h-[calc(100dvh-5.5rem)]">
        <h2 className="px-2 pt-1 text-xl">{t("tour")}</h2>
        {seen < stops.length && <p className="px-2 pt-1 pb-1 text-[14px] leading-snug opacity-85">{t(saying("tour.intro", stops.length))}</p>}
        <Stops {...props} onAim={(s) => { props.onAim(s); setOpen(false); }} />
        <Onward {...props} onAim={(s) => { props.onAim(s); setOpen(false); }} onBadge={() => { setOpen(false); props.onBadge(); }} />
        {seen === stops.length && <Link href={addressIn(language, "/passport")} className="mt-1 flex min-h-11 items-center justify-center rounded-lg px-4 font-medium hover:bg-black/6">{t("passport.see")}</Link>}
        {seen > 0 && <button onClick={onAgain} onMouseDown={(e) => e.preventDefault()} className="mt-1 min-h-11 w-full rounded-lg px-4 font-medium hover:bg-black/6"><span aria-hidden>↻ </span>{t("tour.again")}</button>}
      </section>}
    </div>
  );
}

/** Says that a landmark counted, and offers the next one right there. */
export function Cheer({ text, half, next, onNext }: { text: string; /** Three of the five are done. */ half: boolean; next?: Landmark; onNext: (stop: Landmark) => void }) {
  const { t, language } = useText(), since = useRef(Infinity);
  useEffect(() => { since.current = performance.now(); }, [text]);
  return (
    <div className={`top-[18%] max-lg:top-[37%] pointer-events-none absolute inset-x-3 z-30 mx-auto flex w-fit max-w-[min(26rem,calc(100%-1.5rem))] flex-col items-center gap-2 rounded-2xl bg-[#1d6b4c] p-2 text-center font-semibold text-white shadow-lg`}>
      <p role="status" className="px-3 pt-0.5 leading-snug"><span aria-hidden>✓ </span>{text}{half && <span className="block">{t("tour.three")}</span>}</p>
      {/* The button can appear right under a finger that is steering, and that tap isn't meant for it. */}
      {next && <button onClick={() => { if (performance.now() - since.current > 400) onNext(next); }} onMouseDown={(e) => e.preventDefault()} className="pointer-events-auto min-h-11 w-full rounded-xl bg-[#f3c56b] px-4 py-1.5 leading-tight text-black hover:brightness-105">{t("tour.next", { name: landmarkIn(next, language) })}</button>}
    </div>
  );
}
