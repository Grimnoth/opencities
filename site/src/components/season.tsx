"use client";
import type { CityView } from "opencities/engine";
import { dayOf, inSeason, middleOf, type Moment, momentsOf, NONE } from "opencities/season";
import { type ReactNode, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { Listed } from "@/lib/brand";
import { type Key, localeOf } from "@/lib/language";
import { useText } from "./text";
import type { Time } from "opencities/engine";
import type { Hour, Sky } from "./scene";

const NAMES: Record<Moment, Key> = { cherry: "blossoms", jacaranda: "jacarandas", ipe: "ipes", christmas: "christmas" };
const Bell = ({ at, color }: { at: string; color: string }) => <g transform={at}><path d="M-1.6-4.6C-2-1.5-3.6-.2-4.4 2.6L-2.2 2 0 3.6 2.2 2 4.4 2.6C3.6-.2 2-1.5 1.6-4.6Z" fill={color} /><path d="M-1.7 1.6Q0 2.9 1.7 1.6" stroke="#fff" strokeWidth=".8" fill="none" opacity=".7" /></g>;
const Trumpet = ({ at }: { at: string }) => <g transform={at}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={3 * Math.sin((a * Math.PI) / 180)} cy={-3 * Math.cos((a * Math.PI) / 180)} r="2.5" fill="#ffd02e" stroke="#e09a00" strokeWidth=".5" />)}<circle r="2.6" fill="#ffd02e" /><circle r="1.4" fill="#c96a00" /></g>;
const Bulb = ({ at, color }: { at: string; color: string }) => <g transform={at}><path d="M0-1.6C-4-.4-3.8 4.4 0 8.4 3.8 4.4 4-.4 0-1.6Z" fill={color} /><rect x="-1.3" y="-2.9" width="2.6" height="2" rx=".5" fill="#39573f" /></g>;
/** A blossom, two jacaranda bells above a third, a ball of ipê flowers, or three bulbs on a string. */
const Art = ({ kind, size }: { kind: Moment; size: number }) => (
  <svg width={size} height={size} viewBox={kind === "christmas" ? "2 2.5 20 20" : "0 0 24 24"} aria-hidden className="shrink-0">
    {kind === "cherry" && <>
      {[0, 72, 144, 216, 288].map((a) => <path key={a} transform={`rotate(${a} 12 12)`} d="M12 12C6.8 7.3 7.3 1.6 12 3.1 16.7 1.6 17.2 7.3 12 12Z" fill="#ffb3cd" stroke="#fff" strokeWidth=".5" />)}
      <circle cx="12" cy="12" r="2.3" fill="#e0527f" /><circle cx="12" cy="12" r=".9" fill="#ffe08a" />
    </>}
    {kind === "jacaranda" && <>
      <path d="M12 2Q12.5 7 12 11M12 5L7 8M12 5L17 8" stroke="#6f8a4c" strokeWidth="1.2" fill="none" />
      <Bell at="translate(6.6 12) rotate(14)" color="#a98bf0" /><Bell at="translate(17.4 12) rotate(-14)" color="#a98bf0" /><Bell at="translate(12 16.6)" color="#8b67e0" />
    </>}
    {kind === "ipe" && <>
      <path d="M12 23V13" stroke="#8a6a45" strokeWidth="1.8" strokeLinecap="round" />
      <Trumpet at="translate(6.8 13.4) rotate(-24)" /><Trumpet at="translate(17.2 13.4) rotate(24)" /><Trumpet at="translate(12 7.2)" />
    </>}
    {kind === "christmas" && <>
      <path d="M1.5 5Q12 11 22.5 5" stroke="#5f8f69" strokeWidth="1.3" fill="none" />
      <Bulb at="translate(6 11) rotate(8)" color="#ff4a3d" /><Bulb at="translate(12 12.6)" color="#ffc23d" /><Bulb at="translate(18 11) rotate(-8)" color="#3fa7ff" />
    </>}
  </svg>
);

/** What the badge on the button for the view shows: something in the view that is special at some time of the year. */
export type Special = { kind: Moment; name: Key; /** It is out now, so the badge gets a gold ring. */ on: boolean; /** The first one in this city, which bounces once. */ fresh: boolean };
export const Badge = ({ kind, on, fresh }: Special) => (
  <span aria-hidden className={`pointer-events-none absolute -top-1.5 -right-2 z-10 grid size-6 max-lg:-top-2.5 max-lg:-right-2.5 place-items-center rounded-full ${on ? "bg-[#2a2110] shadow-[0_0_0_2px_#f3c56b,0_1px_6px_rgb(0_0_0/.5)]" : "bg-[#fffdf8] shadow-[0_1px_4px_rgb(0_0_0/.45)]"} ${fresh ? "motion-safe:animate-[pop_.6s_ease-out]" : ""}`}><Art kind={kind} size={on ? 17 : 18} /></span>
);

/** The time of the year, which blossoms and Christmas lights follow. It stays the same from one city to the next, and every city keeps its own seasons. Until someone picks one, or turns on Live, nothing seasonal is out. Live is today, by the visitor's own device. */
export function useSeason(city: RefObject<CityView | null>, /** The city on the screen. */ place: Listed, /** The view has its map loaded, not only a neighbor's. */ own: boolean, heavens: { dark: boolean; change: (to: Sky) => void; pass: (to: Hour) => void; /** Ends Live, and says what the sky is now. */ hold: () => { sky: Exclude<Sky, "live">; time: Time } }) {
  const [day, setDay] = useState<string | null>(NONE), now = useRef(day), [seen, setSeen] = useState<{ kinds: string; fresh: boolean }>({ kinds: "", fresh: false }), met = useRef(new Set<string>());
  /** The sky before someone picked Christmas lights, which come with snow and night. */
  const before = useRef<{ sky: Sky; time: Time } | null>(null);
  const has = Boolean(place.blossoms || place.merry), { id } = place;
  useEffect(() => {
    setSeen({ kinds: "", fresh: false });
    if (!has || !own) return;
    let last = "", shown = "";
    // Two looks in a row must agree, so nothing flickers at the edge of the view.
    const look = () => {
      if (document.hidden) return;
      const kinds = city.current?.special().join() ?? "";
      if (kinds === last && kinds !== shown) { shown = kinds; setSeen({ kinds, fresh: Boolean(kinds) && !met.current.has(id) }); if (kinds) met.current.add(id); }
      last = kinds;
    };
    const timer = setInterval(look, 400);
    return () => clearInterval(timer);
  }, [id, has, own, city]);
  const set = (to: string | null) => { now.current = to; setDay(to); city.current?.day(to); };
  /** Follows the calendar. */
  const follow = () => { before.current = null; set(null); };
  /** Stops following it, and keeps what is out today. */
  const hold = () => { if (now.current === null) set(momentsOf(place).some((m) => inSeason(m)) ? dayOf() : NONE); };
  const pick = (kind: Moment | null) => {
    const { sky, time } = heavens.hold();
    if (kind === "christmas") {
      before.current ??= { sky, time };
      heavens.change("snow"); heavens.pass("night");
    } else if (before.current) {
      // Only what the visitor left as it was goes back.
      if (sky === "snow") heavens.change(before.current.sky);
      if (time === "night") heavens.pass(before.current.time);
      before.current = null;
    }
    const season = kind && momentsOf(place).find((m) => m.kind === kind);
    set(season ? (inSeason(season) ? dayOf() : middleOf(season)) : NONE);
    // Someone who picks what is out of view is taken to it.
    if (kind) city.current?.seek(kind);
  };
  const first = seen.kinds ? momentsOf(place, day || undefined).find((m) => seen.kinds.split(",").includes(m.kind)) : undefined;
  const special: Special | null = first ? { kind: first.kind, name: NAMES[first.kind], on: inSeason(first, day ?? undefined) && (first.kind !== "christmas" || heavens.dark), fresh: seen.fresh } : null;
  return { day, special, pick, follow, hold, /** The same now, for a map that is about to open. */ now, /** Gives a new map the same time of the year. */ dress: useCallback((c: CityView) => c.day(now.current), []) };
}

const CALENDAR = "M4 6.5h16v14H4ZM4 10.5h16M8.5 3.5v4M15.5 3.5v4";
/** The times of the year that a place has something for. A place without any shows nothing. */
export function Moments({ place, day, onPick, title }: { place: Listed; day: string | null; onPick: (kind: Moment | null) => void; title: ReactNode }) {
  const { t, language } = useText(), all = momentsOf(place), chosen = all.find((m) => inSeason(m, day ?? undefined));
  if (!all.length) return null;
  const said = new Intl.DateTimeFormat(localeOf(language), { month: "short", day: "numeric", timeZone: "UTC" }), date = (d: string) => said.format(new Date(`2024-${d}T12:00Z`));
  const tile = (on: boolean) => `flex min-h-13 min-w-0 touch-manipulation items-center gap-2.5 rounded-lg px-3 py-1.5 text-start text-[14px] leading-tight font-medium ${on ? "bg-[#f3c56b]! text-black" : "bg-surface"}`;
  return (
    <section>{title}
      <div className="grid grid-cols-2 gap-2 max-sm:gap-1.5">
        <button onClick={() => onPick(null)} aria-pressed={!chosen} className={tile(!chosen)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><path d={CALENDAR} /></svg><span className="min-w-0 hyphens-auto wrap-anywhere">{t("season.none")}</span>
        </button>
        {all.map((m) => (
          <button key={m.kind} onClick={() => onPick(m.kind)} aria-pressed={m === chosen} className={tile(m === chosen)}>
            <Art kind={m.kind} size={22} /><span className="min-w-0 hyphens-auto wrap-anywhere">{t(NAMES[m.kind])}<small className={`block text-[12px] font-normal ${m === chosen ? "text-black/75" : "text-muted"}`}>{date(m.from)} – {date(m.to)}</small></span>
          </button>
        ))}
      </div>
    </section>
  );
}
