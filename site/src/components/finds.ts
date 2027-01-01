"use client";
import { useEffect, useMemo, useState } from "react";
import type { Facts, Sight } from "opencities/engine";
import { fullName, type Listed, plain } from "@/lib/brand";
import type { Look } from "./search-icons";
import { closest, type Entry, entry, find, metersTo, type ShopRow, shopRows } from "@/lib/find";
import { streetIn } from "@/lib/address";
import type { Key } from "@/lib/language";
import { useText } from "./text";
import { KINDS, kindOf } from "@/lib/kind";

/** Somewhere to go: a page by its map id, or a spot with a name. */
export type Target = { place: string; name: string } & ({ kind: "page"; id: string } | { kind: "shop" | "street" | "address"; at: [lat: number, lon: number] });
/** The city on the screen, as far as the search needs it. */
export type Here = { /** Named buildings. */ buildings: () => Record<string, Facts>; /** Peaks and waterfalls of a park. */ sights: () => Record<string, Sight>; /** Streets with names, or nothing while the map isn't there. */ streets: () => Promise<Street[]> | null; /** Where someone is or looks, for how far away everything is. */ spot: () => [lat: number, lon: number] | null; /** Where a building or a sight stands. */ at: (id: string) => [lat: number, lon: number] | null };
type Street = { name: string; also?: string; spots: [lat: number, lon: number][] };
type Stop = { place: Listed; id: string; name: string };
export type Find = { key: string; name: string; /** What it is, such as "Cafe, 12 Main Street". */ note: string; look: Look; /** Meters away, for what is in the city on the screen. */ far?: number; /** One of its names was typed in full, in any language. */ whole?: boolean; target: Target };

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

/** What fits besides places: landmarks everywhere, and the buildings, streets and shops of the city on the screen. Each list is downloaded only once someone opens the search or types, and nothing here sends what they type anywhere. */
export function useFinds(query: string, open: boolean, places: Listed[], place: Listed, here: Here): { /** The landmarks of the city on the screen, closest first, for before anyone types. */ first: Find[]; /** Fits as typed. */ sure: Find[]; /** Fits apart from typing mistakes. */ maybe: Find[]; /** The shops are still on their way, so more may fit. */ busy: boolean } {
  const text = useText(), { t, language } = text, q = plain(query), typing = q.length > 1, longer = q.length > 2;
  const [stops, setStops] = useState<Record<string, [id: string, name: string, own?: string][]>>({}), [shops, setShops] = useState<{ of: string; list: Entry<ShopRow>[] } | null>(null), [streets, setStreets] = useState<{ of: string; list: Entry<Street>[] } | null>(null);
  useEffect(() => { if (!open) return; let on = true; once(`/places/landmarks/${language}.json`, (f) => f as typeof stops).then((f) => { if (on) setStops(f); }, () => {}); return () => { on = false; }; }, [open, language]);
  useEffect(() => { if (!typing) return; let on = true; once(`/places/${place.id}/shops.json`, (f) => shopRows(f).map((s) => entry(s, [s.name]))).then((list) => { if (on) setShops({ of: place.id, list }); }, () => { if (on) setShops({ of: place.id, list: [] }); }); return () => { on = false; }; }, [typing, place.id]);
  const busy = typing && shops?.of !== place.id;
  const asked = streets?.of === place.id;
  useEffect(() => { if (!longer || asked) return; let on = true; here.streets()?.then((all) => { if (on) setStreets({ of: place.id, list: all.map((s) => entry(s, [s.name, s.also])) }); }, () => {}); return () => { on = false; }; }, [longer, asked, place.id, here]);
  const landmarks = useMemo(() => [place, ...places.filter((p) => p.id !== place.id)].flatMap((p) => (stops[p.id] ?? []).map(([id, name, own]) => entry<Stop>({ place: p, id, name: own ?? name }, [own, name]))), [stops, places, place]);

  // Some landmarks stand on the map only a moment after it opens, and get their distance then.
  const [tries, setTries] = useState(0);
  const all = useMemo(() => {
    const at = here.spot() ?? place.center, away = (spot: [number, number] | null | undefined) => (spot ? metersTo(spot, at) : undefined);
    const landmark = (s: Stop): Find => { const mine = s.place.id === place.id; return { key: `${s.place.id} ${s.id}`, name: s.name, note: mine ? t("search.landmark") : fullName(s.place), look: "landmark", far: mine ? away(here.at(s.id)) : undefined, target: { place: s.place.id, kind: "page", id: s.id, name: s.name } }; };
    const first = open && !q ? landmarks.filter((e) => e.it.place.id === place.id).map((e) => landmark(e.it)).sort((a, b) => (a.far ?? Infinity) - (b.far ?? Infinity)) : [];
    if (!q) return { first, sure: [], maybe: [], busy };
    const own = new Set((stops[place.id] ?? []).map(([id]) => id));
    const wild = Object.entries(here.sights()).filter(([id]) => !own.has(id)).map((x) => entry(x, [x[1].name, x[1].names?.[language]]));
    const look = (forgive: boolean) => {
      const groups: Find[][] = [], add = <T,>(list: Entry<T>[], most: number, row: (it: T) => Find, { skip = () => false, far, words = q }: { skip?: (it: T) => boolean; far?: (it: T) => number; words?: string } = {}) => { groups.push(find(list, words, forgive, far).found.filter((x) => !skip(x)).slice(0, most).map(row)); };
      const near = (s: { spots: [number, number][] }) => metersTo(closest(s.spots, at), at);
      add(landmarks.filter((e) => e.it.place.id === place.id), 4, landmark);
      add(landmarks.filter((e) => e.it.place.id !== place.id), 4, landmark);
      add(wild, 3, ([id, s]) => ({ key: id, name: s.name, note: t(`sight.${s.kind}`), look: "sight", far: away(s.at), target: { place: place.id, kind: "page", id, name: s.name } }));
      // "223 kaalawai pl" finds Kaalawai Place, when no street is called what was typed.
      const road = streetIn(query), named = streets?.of === place.id ? streets.list : [], written = road && !find(named, q, false).found.length ? road : q;
      add(named, 3, (s) => ({ key: `street ${s.name}`, name: s.name, note: [t("search.street"), s.also].filter(Boolean).join(", "), look: "street", whole: [s.name, s.also ?? ""].some((n) => plain(n) === q), far: near(s), target: { place: place.id, kind: "street", name: s.name, at: closest(s.spots, at) } }), { far: near, words: written });
      add(buildingsIn(here.buildings()), 4, ([id, f]) => ({ key: id, name: f.name!, note: kindOf(f.use, text) ?? t("search.building"), look: "building", far: away(here.at(id)), target: { place: place.id, kind: "page", id, name: f.name! } }), { skip: ([id]) => own.has(id) });
      // A shop that has its own building is already in the list.
      const shown = new Set(groups.flatMap((g) => g.map((r) => plain(r.name))));
      if (shops?.of === place.id) add(shops.list, 4, (s) => { const spot = closest(s.spots, at); return { key: `shop ${s.name} ${s.kind}`, name: s.name, note: [t(KINDS.includes(s.kind) ? (`shop.kind.${s.kind}` as Key) : "shop.kind.other"), s.addresses[s.spots.indexOf(spot)]].filter(Boolean).join(", "), look: "shop", far: metersTo(spot, at), target: { place: place.id, kind: "shop", name: s.name, at: spot } }; }, { skip: (s) => shown.has(plain(s.name)), far: near });
      return groups.flat();
    };
    // A name typed in full comes first, whatever it belongs to, and beside it the landmarks of this city, so the bridge is above a restaurant called Golden Gate.
    const whole = (f: Find) => Number(plain(f.name) !== q && !f.whole && !(f.look === "landmark" && f.target.place === place.id)), sure = look(false).sort((a, b) => whole(a) - whole(b));
    if (sure.length) { const { found, exact } = find(landmarks, q); return { first, sure, maybe: exact ? [] : found.slice(0, 2).map(landmark), busy }; }
    return { first, sure, maybe: look(true).slice(0, 6), busy };
  }, [q, query, open, here, place, stops, landmarks, streets, shops, text, t, language, busy, tries]);
  const short = all.first.some((f) => f.far === undefined) && tries < 10;
  useEffect(() => { if (!open) return setTries(0); if (!short) return; const again = setTimeout(() => setTries((n) => n + 1), 1000); return () => clearTimeout(again); }, [open, short, tries]);
  return all;
}
