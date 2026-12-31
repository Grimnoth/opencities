"use client";
import type { Moment } from "opencities/season";
import type { Time } from "opencities/engine";
import type { Listed } from "@/lib/brand";
import type { Key } from "@/lib/language";
import { saysOf } from "@/lib/scene";
import { BAR, Down } from "./bar";
import { Badge, Moments, type Special } from "./season";
import { Switch } from "./switch";
import { T, useText } from "./text";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

/** "live" is the real weather there now, and as a time of day the real sun. */
export type Sky = "rain" | "snow" | "live" | null;
export type Hour = Time | "live";
type Falls = "rain" | "snow" | null;
type Choice<T> = { value: T; name: Key; d: string };
const CLOUD = "M7 15.5a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17.2 8.6 3.5 3.5 0 0 1 17 15.5Z";
const LIVE = "M12 12v.01M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8";
/** "Clear" after dark: a moon among stars. */
const STARRY = "M16.5 15.8A7 7 0 0 1 8.2 7.5a7 7 0 1 0 8.3 8.3ZM17 3v4M15 5h4M20.5 10v2.4M19.3 11.2h2.4";
const SKIES: Choice<Falls>[] = [
  { value: null, name: "weather.clear", d: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" },
  { value: "rain", name: "weather.rainy", d: `${CLOUD}M8.5 18.5l-1 2.5M12.5 18.5l-1 2.5M16.5 18.5l-1 2.5` },
  { value: "snow", name: "weather.snowy", d: `${CLOUD}M8 19v.01M12 19v.01M16 19v.01M10 21.8v.01M14 21.8v.01` },
];
const LOW = "M3 18h18M7 18a5 5 0 0 1 10 0M4.5 12l1.4 1M19.5 12l-1.4 1";
const TIMES: Choice<Time>[] = [
  { value: "sunrise", name: "time.sunrise", d: `${LOW}M12 9.5V3.5M9.5 6L12 3.5 14.5 6` },
  { value: "noon", name: "time.noon", d: "M12 6.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 1.5v2M5.5 10.5h-2M20.5 10.5h-2M7.4 5.9L6 4.5M16.6 5.9L18 4.5M4 20h16" },
  { value: "afternoon", name: "time.afternoon", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3.5 2" },
  { value: "sunset", name: "time.sunset", d: `${LOW}M12 3.5v6M9.5 7L12 9.5 14.5 7` },
  { value: "night", name: "time.night", d: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" },
];
const Icon = ({ d, className = "size-6" }: { d: string; className?: string }) => <svg className={`shrink-0 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;

const Title = ({ children }: { children: ReactNode }) => <h2 className="mb-2 font-sans! text-[13px]! leading-none! font-semibold! text-muted">{children}</h2>;
/** One of a few choices side by side. A long word breaks onto a second line, so every language fits. */
const Tile = ({ name, d, on, onPick }: { name: string; d: string; on: boolean; onPick: () => void }) => (
  <button onClick={onPick} aria-pressed={on} className={`flex min-h-17 min-w-0 touch-manipulation flex-col items-center justify-center gap-1.5 rounded-lg px-1 py-2 text-center text-[13px] leading-tight font-medium max-sm:text-[12px] ${on ? "bg-[#f3c56b]! text-black" : "bg-surface"}`}>
    <Icon d={d} /><span className="max-w-full hyphens-auto wrap-anywhere">{name}</span>
  </button>
);

/** What fills the streets around someone who roams. Each has a switch of its own. */
export type Life = { people: boolean; animals: boolean; /** Whether the simulated people are on their way. */ arriving: "idle" | "loading" | "failed"; onPeople: (on: boolean) => void; onAnimals: (on: boolean) => void };

/** Everything about how the city looks, behind one button that says what it looks like now. The button stays in its spot on the map and while someone roams. On a computer its panel opens below it. On a phone that is a sheet at the bottom, so the city shows above, and `tools` are at its foot. */
export function Scene({ place, live, falls, clouds, hour, day, special, life, tools, shut, onLive, onSky, onTime, onSeason }: {
  place: Listed; /** Time, weather and time of year are the real ones. */ live: boolean; /** What falls from the sky on the map. */ falls: Falls; /** How much of the real sky clouds cover, or null while nobody knows. */ clouds: number | null; hour: Time; day: string | null; special: Special | null; life: Life;
  tools?: ReactNode; /** Something else has the screen, so the panel closes. */ shut: boolean;
  onLive: (on: boolean) => void; onSky: (sky: Falls) => void; onTime: (time: Time) => void; onSeason: (kind: Moment | null) => void;
}) {
  const { t } = useText(), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => { if (box.current?.contains(document.activeElement)) button.current?.focus({ preventScroll: true }); setOpen(false); }, []);
  useEffect(() => { if (shut) setOpen(false); }, [shut]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    // Escape closes only this, and doesn't also leave full screen or the city.
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("pointerdown", outside, true); window.removeEventListener("keydown", key, true); };
  }, [open, close]);
  const dark = hour === "night", says = t(saysOf(falls, hour)), time = TIMES.find((c) => c.value === hour)!.d;
  const sky = falls ? SKIES.find((s) => s.value === falls)!.d : live && (clouds ?? 0) > 0.6 ? CLOUD : dark ? STARRY : SKIES[0].d;
  return (
    // A click here leaves the keys with whoever roams.
    <div ref={box} className="pointer-events-auto relative shrink-0 lg:z-30" onMouseDown={(e) => e.preventDefault()}>
      <button ref={button} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${t("scene")}: ${says}${live ? `, ${t("sky.live")}` : ""}${special ? `. ${t(special.name)}` : ""}`} className={`${BAR} relative glass rounded-lg select-none max-lg:gap-1! max-lg:px-2! max-sm:px-1.5!`}>
        <Icon d={live ? LIVE : falls ? sky : time} className="size-5.5 max-lg:hidden" /><span className="max-lg:hidden">{says}</span>
        <Icon d={live ? LIVE : time} className="size-5 lg:hidden" /><Icon d={sky} className="size-5 lg:hidden" />
        <span className="contents max-lg:hidden"><Down open={open} /></span>
        {special && <Badge key={special.kind} {...special} />}
      </button>
      {open && (
        <div role="group" aria-label={t("scene")} className="glass grid content-start gap-4 overflow-y-auto overscroll-contain p-4 text-[15px] [scrollbar-width:thin] max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-50 max-lg:max-h-[78dvh] max-lg:gap-3.5 max-lg:rounded-t-2xl max-lg:pt-2 max-lg:pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-lg:mx-auto sm:max-lg:max-w-lg landscape:short:max-h-[calc(100dvh-4.5rem)] lg:absolute lg:top-[calc(100%+.5rem)] lg:right-0 lg:max-h-[calc(100dvh-9.5rem)] lg:w-108 lg:rounded-xl">
          <button onClick={close} aria-label={t("walk.close")} className="-mb-2 grid h-5 place-items-center lg:hidden"><span className="h-1 w-11 rounded-full bg-black/40" /></button>
          <Switch on={live} onChange={onLive} name={t("sky.live")} note={t("scene.live.note")} icon={<Icon d={LIVE} />} />
          <section className="border-t border-line pt-4 max-lg:pt-3.5"><Title>{t("time")}</Title>
            <div className="grid grid-cols-5 gap-2 max-sm:gap-1.5">{TIMES.map((c) => <Tile key={c.value} name={t(c.name)} d={c.d} on={c.value === hour} onPick={() => onTime(c.value)} />)}</div>
          </section>
          <section><Title>{t("weather")}</Title>
            <div className="grid grid-cols-3 gap-2 max-sm:gap-1.5">{SKIES.map((c) => <Tile key={c.name} name={t(c.name)} d={c.value === null && dark ? STARRY : c.d} on={c.value === falls && !(live && clouds === null)} onPick={() => onSky(c.value)} />)}</div>
            {/* Their license asks for this credit wherever people see the weather. */}
            {live && <p className="mt-2 text-[13px] text-muted"><T k="weather.source" links={{ a: "https://api.met.no/" }} className="underline" /></p>}
          </section>
          <Moments place={place} day={day} onPick={onSeason} title={<Title>{t("season")}</Title>} />
          <section className="grid gap-3 border-t border-line pt-4 max-lg:pt-3.5"><h2 className="font-sans! text-[13px]! leading-none! font-semibold! text-muted">{t("scene.roam")}</h2>
            <Switch on={life.people} onChange={life.onPeople} name={t("walk.life")} note={<span role={life.arriving === "failed" ? "alert" : undefined}>{t(life.arriving === "failed" ? "walk.failed" : life.arriving === "loading" ? "walk.loading" : "walk.life.note")}</span>} icon={<Icon d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2.1.8 3.5 2.8 3.5 5.5" />} />
            {/* A bird on a branch. */}
            <Switch on={life.animals} onChange={life.onAnimals} name={t("wildlife")} note={t("wildlife.note")} icon={<Icon d="M3 17.5h18M10 17.5v-2.5M13 17.5v-2.5M4 12.5l4-1.5c.500-3.5 2.7-5.5 5.5-5.5 2 0 3.5 1.3 3.9 3.1L20 9.8l-2.5.900c-.200 2.9-2.5 4.8-5.5 4.8-3.3 0-6-1-8-3ZM14.5 8.5v.01" />} />
          </section>
          {tools && <div className="scene-tools flex justify-around border-t border-line pt-1.5 -mb-1.5">{tools}</div>}
        </div>
      )}
    </div>
  );
}
