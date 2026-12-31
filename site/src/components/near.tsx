"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Listed } from "@/lib/brand";
import { closest, NEAR, readSpot, rounded, type Spot } from "@/lib/near";

const listeners = new Set<() => void>();
const listen = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
let now: string | null | undefined;
const saved = () => { if (now === undefined) try { now = localStorage.getItem(NEAR); } catch { now = null; /* storage is blocked */ } return now; };

/** Remembers about where the visitor is, only in this browser, so the map opens on their closest city from now on. */
export function remember(spot: Spot) {
  now = rounded(spot).join(",");
  try { localStorage.setItem(NEAR, now); } catch { /* storage is blocked */ }
  listeners.forEach((f) => f());
}
/** The closest city, for a visitor who asked for it. It is worked out on every visit, because a closer one may have been added. */
export function useNear(places: Listed[]) {
  const spot = useSyncExternalStore(listen, saved, () => null);
  return useMemo(() => { const at = readSpot(spot); return at ? closest(places, at)?.id : undefined; }, [places, spot]);
}

export type OnNear = (place: Listed | null, spot?: Spot) => void;
/** Asks the browser where the visitor is, only when they choose it, and finds the closest city. */
export function useAsk(places: Listed[], onFound: OnNear) {
  const [busy, setBusy] = useState(false), here = useRef(true), found = useRef(onFound);
  found.current = onFound;
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const ask = () => {
    if (busy) return;
    const end = (place: Listed | null, spot?: Spot) => { if (!here.current) return; setBusy(false); found.current(place, spot); };
    if (!navigator.geolocation) return end(null);
    setBusy(true);
    navigator.geolocation.getCurrentPosition(({ coords: c }) => { const spot: Spot = [c.latitude, c.longitude]; end(closest(places, spot) ?? null, spot); }, () => end(null), { timeout: 15_000, maximumAge: 3_600_000 });
  };
  return { busy, ask };
}
