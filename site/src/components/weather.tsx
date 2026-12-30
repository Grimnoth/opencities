"use client";
import type { Blossoms as Days, Time } from "opencities/engine";
import { inBloom } from "opencities/season";
import type { Report } from "@/lib/weather";
import type { Key } from "@/lib/language";
import { T, useText } from "./text";
import { type ReactNode, useEffect, useRef, useState } from "react";

/** "live" is the real weather there now, and in the other menu the real sun. */
export type Sky = "rain" | "snow" | "live" | null;
export type Hour = Time | "live";
type Choice<T> = { value: T; name: Key; d: string };
const CLOUD = "M7 15.5a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17.2 8.6 3.5 3.5 0 0 1 17 15.5Z";
const LIVE = { value: "live" as const, name: "sky.live" as const, d: "M12 12v.01M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8" };
const MOON = "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z";
/** "Clear" after dark: a moon among stars. */
const STARRY = "M16.5 15.8A7 7 0 0 1 8.2 7.5a7 7 0 1 0 8.3 8.3ZM17 3v4M15 5h4M20.5 10v2.4M19.3 11.2h2.4";
const SKIES: Choice<Sky>[] = [
  { value: null, name: "weather.clear", d: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" },
  { value: "rain", name: "weather.rainy", d: `${CLOUD}M8.5 18.5l-1 2.5M12.5 18.5l-1 2.5M16.5 18.5l-1 2.5` },
  { value: "snow", name: "weather.snowy", d: `${CLOUD}M8 19v.01M12 19v.01M16 19v.01M10 21.8v.01M14 21.8v.01` },
  LIVE,
];
const LOW = "M3 18h18M7 18a5 5 0 0 1 10 0M4.5 12l1.4 1M19.5 12l-1.4 1";
const TIMES: Choice<Hour>[] = [
  { value: "sunrise", name: "time.sunrise", d: `${LOW}M12 9.5V3.5M9.5 6L12 3.5 14.5 6` },
  { value: "noon", name: "time.noon", d: "M12 6.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 1.5v2M5.5 10.5h-2M20.5 10.5h-2M7.4 5.9L6 4.5M16.6 5.9L18 4.5M4 20h16" },
  { value: "afternoon", name: "time.afternoon", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3.5 2" },
  { value: "sunset", name: "time.sunset", d: `${LOW}M12 3.5v6M9.5 7L12 9.5 14.5 7` },
  { value: "night", name: "time.night", d: MOON },
  LIVE,
];
const Icon = ({ d }: { d: string }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;

/** A small button that shows what is chosen now, and opens a short list to change it. */
function Menu<T>({ label, live, choices, value, onChange, below, children }: { /** More to choose below the list. It gets a way to close the menu. */ children?: (close: () => void) => ReactNode; label: Key; /** What "Live" shows now, for the button. */ live?: string; choices: Choice<T>[]; value: T; onChange: (value: T) => void; /** The button is near the top of the screen, so the list opens downward. */ below?: boolean }) {
  const { t } = useText(), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), now = choices.find((c) => c.value === value)!;
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [open]);
  const close = () => { setOpen(false); button.current?.focus({ preventScroll: true }); };
  return (
    // On a short phone the list lines up with the whole group of buttons, so it stays on the map.
    // Escape closes only the list, and doesn't also leave full screen.
    <div ref={box} className="relative short:static" onKeyDown={(e) => { if (open && e.key === "Escape") { e.stopPropagation(); close(); } }}>
      <button ref={button} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${t(label)}: ${t(now.name)}`} data-tip={open ? undefined : t(label)} className="relative grid size-11 place-items-center"><Icon d={live ?? now.d} />{live && <span className="absolute top-2 right-2 size-2 rounded-full bg-[#f3c56b]" />}</button>
      {open && (
        <div role="group" aria-label={t(label)} className={`absolute ${below ? "top-0 right-[calc(100%+.5rem)] landscape:short:grid-cols-2" : "bottom-0 right-[calc(100%+.5rem)] short:-top-13 short:bottom-auto landscape:short:grid-cols-2"} grid w-max overflow-hidden glass rounded-lg text-[15px]`}>
          {choices.map((s) => (
            <button key={s.name} onClick={(e) => { onChange(s.value); if (e.detail) setOpen(false); else close(); }} aria-pressed={s.value === value} className={`flex h-10 items-center gap-2.5 ps-3 pe-4 max-lg:h-11 short:h-10! ${s.value === value ? "bg-[#f3c56b]! text-black" : ""}`}><Icon d={s.d} />{t(s.name)}</button>
          ))}
          {children?.(close)}
        </div>
      )}
    </div>
  );
}

/** The sky, and the cherry blossoms in a place that has them. */
export const Weather = ({ sky, real, dark, onChange, below, blossoms }: { sky: Sky; /** The real weather, once it is known. */ real: Report | null; /** It is night on the map. */ dark: boolean; onChange: (sky: Sky) => void; below?: boolean; blossoms?: Flowering }) => (
  <Menu label="weather" live={sky !== "live" ? undefined : !real ? LIVE.d : real.sky ? SKIES.find((s) => s.value === real.sky)!.d : real.clouds > 0.6 ? CLOUD : dark ? STARRY : SKIES[0].d} choices={dark ? SKIES.map((s) => (s.value === null ? { ...s, d: STARRY } : s)) : SKIES} value={sky} onChange={onChange} below={below}>{(close) => <>
    {blossoms && <Blossoms {...blossoms} onChange={(on) => { blossoms.onChange(on); close(); }} />}
    {/* Their license asks for this credit wherever people see the weather. */}
    {sky === "live" && <p className="border-t border-line px-3 py-2 text-[13px] text-muted landscape:short:col-span-2"><T k="weather.source" links={{ a: "https://api.met.no/" }} className="underline" /></p>}
  </>}</Menu>
);
export const TimeOfDay = ({ time, hour, onChange, below }: { time: Hour; /** The time of day on the map, also while it follows the sun. */ hour: Time; onChange: (time: Hour) => void; below?: boolean }) => <Menu label="time" live={time === "live" ? TIMES.find((c) => c.value === hour)!.d : undefined} choices={TIMES} value={time} onChange={onChange} below={below} />;
const FLOWER = `${[0, 72, 144, 216, 288].map((a) => { const at = (r: number, d: number) => `${(12 + r * Math.sin(((a + d) * Math.PI) / 180)).toFixed(1)} ${(12 - r * Math.cos(((a + d) * Math.PI) / 180)).toFixed(1)}`; return `M${at(2, 0)}C${at(6, -42)} ${at(9.5, -30)} ${at(9, 0)}C${at(9.5, 30)} ${at(6, 42)} ${at(2, 0)}`; }).join("")}M12 12v.01`;
/** Brings out the cherry blossoms, the jacarandas or the ipês, at any time of the year. Until someone presses it, they follow the calendar, which only the visitor's own device knows. */
type Flowering = { days: Days; on: boolean | null; onChange: (on: boolean) => void };
function Blossoms({ days, on, onChange }: Flowering) {
  const { t } = useText(), [today, setToday] = useState(false), now = on ?? today;
  useEffect(() => setToday(inBloom(days)), [days]);
  return <button onClick={() => onChange(!now)} aria-pressed={now} className={`flex h-10 items-center gap-2.5 border-t border-line ps-3 pe-4 max-lg:h-11 short:h-10! ${now ? "bg-[#ffc2d6]! text-black" : ""}`}><Icon d={FLOWER} />{t(days.tree === "jacaranda" ? "jacarandas" : days.tree === "ipe" ? "ipes" : "blossoms")}</button>;
}
