"use client";
import type { CityView, Time } from "opencities/engine";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { Report } from "@/lib/weather";
import type { Hour, Sky } from "./scene";

/** The weather and time of day, which stay the same from one city to the next. Both are live, or neither is. "live" follows the real sun and weather of the place on the screen. */
export function useSky(city: RefObject<CityView | null>, place: string, /** The real weather can't be had. */ onDull: () => void) {
  const [sky, setSky] = useState<Sky>(null), [time, setTime] = useState<Hour>("afternoon"), [real, setReal] = useState<Report | null>(null), [hour, setHour] = useState<Time>("afternoon");
  const now = useRef({ sky, time, report: null as (Report & { place: string }) | null }), at = useRef(place), dull = useRef(onDull);
  at.current = place; dull.current = onDull;
  const rain = useCallback((c: CityView | null) => {
    const { sky, report } = now.current, known = sky === "live" && report?.place === at.current ? report : null;
    c?.weather(known ? known.sky : sky === "live" ? null : sky, known?.clouds ?? null);
    setReal(known);
  }, []);
  const shine = useCallback((c: CityView | null) => { if (c) setHour(c.time(now.current.time === "live" ? new Date() : now.current.time)); }, []);
  /** Gives a new map the same sky. */
  const dress = useCallback((c: CityView) => { rain(c); shine(c); }, [rain, shine]);
  const change = (to: Sky) => { now.current.sky = to; setSky(to); rain(city.current); };
  const pass = (to: Hour) => { now.current.time = to; setTime(to); shine(city.current); };

  /** What falls from the sky on the map. */
  const falls = sky === "live" ? real?.sky ?? null : sky;
  /** Follows the real sun and weather. */
  const follow = () => { change("live"); pass("live"); };
  /** Stops following them, and keeps what they were just now. It says what that is. */
  const hold = () => { if (now.current.sky === "live") change(falls); if (now.current.time === "live") pass(hour); return { sky: falls, time: hour }; };

  useEffect(() => {
    if (time !== "live") return;
    const step = () => { if (!document.hidden) shine(city.current); }, timer = setInterval(step, 60_000);
    document.addEventListener("visibilitychange", step);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", step); };
  }, [time, shine, city]);
  useEffect(() => {
    if (sky !== "live") return;
    const end = new AbortController();
    let asked = 0, told = false;
    const ask = async () => {
      if (document.hidden || Date.now() - asked < 600_000) return;
      asked = Date.now();
      try {
        const r = await fetch(`/api/weather?${new URLSearchParams({ place })}`, { signal: end.signal });
        if (!r.ok) throw new Error(`Weather: ${r.status}`);
        now.current.report = { ...(await r.json() as Report), place };
        if (!end.signal.aborted) rain(city.current);
      } catch {
        if (end.signal.aborted) return;
        // An hour-old sky is still a good guess, so what was known stays.
        if (now.current.report?.place !== place && !told) { told = true; rain(city.current); dull.current(); }
      }
    };
    void ask();
    const timer = setInterval(ask, 60_000);
    document.addEventListener("visibilitychange", ask);
    return () => { end.abort(); clearInterval(timer); document.removeEventListener("visibilitychange", ask); };
  }, [sky, place, rain, city]);
  return { sky, time, /** The real weather, once it is known. */ real, /** The time of day on the map, also while it follows the sun. */ hour, live: sky === "live", falls, dress, change, pass, follow, hold };
}
