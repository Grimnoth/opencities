"use client";
import { useEffect, useMemo, useState } from "react";
import type { Facts, Sight } from "opencities/engine";
import { fullName, type Listed, plain } from "@/lib/brand";
import { closest, type Entry, entry, find, type ShopRow, shopRows } from "@/lib/find";
import type { Key } from "@/lib/language";
import { useText } from "./text";
import { KINDS } from "@/lib/kind";

/** Somewhere to go: a page by its map id, or a spot with a name. */
export type Target = { place: string; name: string } & ({ kind: "page"; id: string } | { kind: "shop" | "street"; at: [lat: number, lon: number] });
/** The city on the screen, as far as the search needs it. */
export type Here = { /** Named buildings. */ buildings: () => Record<string, Facts>; /** Peaks and waterfalls of a park. */ sights: () => Record<string, Sight>; /** Streets with names, or nothing while the map isn't there. */ streets: () => Promise<Street[]> | null; /** Where someone is or looks, for the closest shop with a name. */ spot: () => [lat: number, lon: number] | null };
type Street = { name: string; spots: [lat: number, lon: number][] };
type Stop = { place: Listed; id: string; name: string };
export type Find = { key: string; name: string; note: string; target: Target };

const kept = new Map<string, Promise<unknown>>();
/** Downloads a file once. One that failed can be tried again. */
const once = <T,>(url: string, make: (file: any) => T): Promise<T> => {
  let got = kept.get(url) as Promise<T> | undefined;
  if (!got) kept.set(url, (got = fetch(url).then((r) => { if (!r.ok) throw new Error(`${url} (${r.status})`); return r.json(); }).then(make)));
  got.catch(() => kept.delete(url));
  return got;
};
/** Facts arrive a moment after the city does, in the same object. */
const ready = new WeakMap<object, { size: number; list: Entry<[string, Facts]>[] }>();
const buildingsIn = (facts: Record<string, Facts>) => {
  const size = Object.keys(facts).length, had = ready.get(facts);
  if (had?.size === size) return had.list;
  const list = Object.entries(facts).filter(([, f]) => f.name).sort(([, a], [, b]) => (b.height ?? 0) - (a.height ?? 0)).map((x) => entry(x, [x[1].name]));
  ready.set(facts, { size, list });
  return list;
};

/** What fits besides places: landmarks everywhere, and the buildings, streets and shops of the city on the screen. Each list is downloaded only once someone types, and what they type never leaves the browser. */
export function useFinds(query: string, places: Listed[], place: Listed, here: Here): { /** Fits as typed. */ sure: Find[]; /** Fits apart from typing mistakes. */ maybe: Find[] } {
  const { t, language } = useText(), q = plain(query), typing = q.length > 1, longer = q.length > 2;
  const [stops, setStops] = useState<Record<string, [id: string, name: string, own?: string][]>>({}), [shops, setShops] = useState<{ of: string; list: Entry<ShopRow>[] } | null>(null), [streets, setStreets] = useState<{ of: string; list: Entry<Street>[] } | null>(null);
  useEffect(() => { if (!typing) return; let on = true; once(`/places/landmarks/${language}.json`, (f) => f as typeof stops).then((f) => { if (on) setStops(f); }, () => {}); return () => { on = false; }; }, [typing, language]);
  useEffect(() => { if (!typing) return; let on = true; once(`/places/${place.id}/shops.json`, (f) => shopRows(f).map((s) => entry(s, [s.name]))).then((list) => { if (on) setShops({ of: place.id, list }); }, () => {}); return () => { on = false; }; }, [typing, place.id]);
  const asked = streets?.of === place.id;
  useEffect(() => { if (!longer || asked) return; let on = true; here.streets()?.then((all) => { if (on) setStreets({ of: place.id, list: all.map((s) => entry(s, [s.name])) }); }, () => {}); return () => { on = false; }; }, [longer, asked, place.id, here]);
  const landmarks = useMemo(() => [place, ...places.filter((p) => p.id !== place.id)].flatMap((p) => (stops[p.id] ?? []).map(([id, name, own]) => entry<Stop>({ place: p, id, name: own ?? name }, [own, name]))), [stops, places, place]);

  return useMemo(() => {
    const none = { sure: [], maybe: [] };
    if (!q) return none;
    const at = here.spot() ?? place.center, own = new Set((stops[place.id] ?? []).map(([id]) => id));
    const wild = Object.entries(here.sights()).filter(([id]) => !own.has(id)).map((x) => entry(x, [x[1].name, x[1].names?.[language]]));
    const look = (forgive: boolean) => {
      const groups: { exact: boolean; rows: Find[] }[] = [], add = <T,>(list: Entry<T>[], most: number, row: (it: T) => Find, skip: (it: T) => boolean = () => false) => { const { found, exact } = find(list, q, forgive); groups.push({ exact, rows: found.filter((x) => !skip(x)).slice(0, most).map(row) }); };
      add(landmarks, 4, (s) => ({ key: `${s.place.id} ${s.id}`, name: s.name, note: fullName(s.place), target: { place: s.place.id, kind: "page", id: s.id, name: s.name } }));
      add(wild, 3, ([id, s]) => ({ key: id, name: s.name, note: t(`sight.${s.kind}`), target: { place: place.id, kind: "page", id, name: s.name } }));
      add(buildingsIn(here.buildings()), 4, ([id, f]) => ({ key: id, name: f.name!, note: t("search.building", { place: place.name }), target: { place: place.id, kind: "page", id, name: f.name! } }), ([id]) => own.has(id));
      if (streets?.of === place.id) add(streets.list, 3, (s) => ({ key: `street ${s.name}`, name: s.name, note: place.name, target: { place: place.id, kind: "street", name: s.name, at: closest(s.spots, at) } }));
      // A shop that has its own building is already in the list.
      const shown = new Set(groups.flatMap((g) => g.rows.map((r) => plain(r.name))));
      if (shops?.of === place.id) add(shops.list, 4, (s) => ({ key: `shop ${s.name} ${s.kind}`, name: s.name, note: t(KINDS.includes(s.kind) ? (`shop.kind.${s.kind}` as Key) : "shop.kind.other"), target: { place: place.id, kind: "shop", name: s.name, at: closest(s.spots, at) } }), (s) => shown.has(plain(s.name)));
      return groups;
    };
    // A name typed in full comes first, whatever it belongs to.
    const whole = (f: Find) => Number(plain(f.name) !== q), sure = look(false).flatMap((g) => g.rows).sort((a, b) => whole(a) - whole(b));
    if (sure.length) { const { found, exact } = find(landmarks, q); return { sure, maybe: exact ? [] : found.slice(0, 2).map((s): Find => ({ key: `${s.place.id} ${s.id}`, name: s.name, note: fullName(s.place), target: { place: s.place.id, kind: "page", id: s.id, name: s.name } })) }; }
    return { sure, maybe: look(true).flatMap((g) => g.rows).slice(0, 6) };
  }, [q, here, place, stops, landmarks, streets, shops, t, language]);
}
