import type { Blossoms } from "./data.ts";

/** The first and the last day of something, as "03-22". It can run over New Year. */
export type Season = { from: string; to: string };
/** What a place can have at a time of the year. */
export type Moment = "cherry" | "jacaranda" | "ipe" | "christmas";
/** The Christmas lights of a place: when they are on, and the spots with the most of them, each with how far they reach in meters. The site takes this from `christmas.json`. */
export type Merry = Season & { spots?: [lat: number, lon: number, within: number][] };
type Has = { blossoms?: Pick<Blossoms, "from" | "to" | "tree">; merry?: Season };

/** A day as "03-22", by the visitor's own calendar. */
export const dayOf = (d = new Date()) => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** What stands for no time of the year: nothing seasonal is out, whatever the date is. */
export const NONE = "";
/** Whether a day falls in a season. */
export const inSeason = (season: Season | undefined, day = dayOf()) => {
  if (!season || day === NONE) return false;
  const { from, to } = season;
  return from <= to ? day >= from && day <= to : day >= from || day <= to;
};

const YEAR = 366, count = (day: string) => Math.round((Date.parse(`2024-${day}`) - Date.parse("2024-01-01")) / 864e5);
/** The day in the middle of a season, when it is at its best. */
export function middleOf({ from, to }: Season) {
  const long = (count(to) - count(from) + YEAR) % YEAR;
  return new Date(Date.parse("2024-01-01") + ((count(from) + (long >> 1)) % YEAR) * 864e5).toISOString().slice(5, 10);
}
/** Everything a place has at some time of the year, what is on now first and then whatever comes next. */
export function momentsOf({ blossoms, merry }: Has, day = dayOf()): (Season & { kind: Moment })[] {
  const all = [...(blossoms ? [{ kind: blossoms.tree ?? "cherry", from: blossoms.from, to: blossoms.to }] : []), ...(merry ? [{ kind: "christmas" as const, from: merry.from, to: merry.to }] : [])];
  const wait = (s: Season) => (inSeason(s, day) ? -1 : (count(s.from) - count(day) + YEAR) % YEAR);
  return all.sort((a, b) => wait(a) - wait(b));
}

/** Trees that flower in one spot of the map: where they stand, and how many. */
export type Grove = { x: number; z: number; count: number };
/** How wide a grove is, in meters. */
export const GROVE = 64;
/** Puts the trees of some shapes together by where they stand. `rows` is what trees.bin holds. */
export function grovesOf(rows: ArrayLike<number>, flowers: (shape: number) => boolean, step = 1000): Grove[] {
  const all = new Map<string, Grove>();
  for (let i = 0; i + 2 < rows.length; i += 3) {
    if (!flowers(Math.floor(rows[i + 2] / step))) continue;
    const x = rows[i] / 2, z = -rows[i + 1] / 2, key = `${Math.floor(x / GROVE)},${Math.floor(z / GROVE)}`, g = all.get(key);
    if (g) { g.x += x; g.z += z; g.count++; } else all.set(key, { x, z, count: 1 });
  }
  return [...all.values()].map(({ x, z, count }) => ({ x: x / count, z: z / count, count }));
}
/** Whether enough flowering trees are close enough to notice: a dozen at 300 m, or as many more as they look smaller. `far` is the distance to each grove in view. */
export const noticed = (groves: { count: number; far: number }[]) => groves.reduce((sum, { count, far }) => sum + count * (300 / Math.max(60, far)) ** 2, 0) >= 12;
/** The grove with the most trees within 200 m of it, or null without any. */
export function thickest(groves: Grove[]): Grove | null {
  let best: Grove | null = null, most = 0;
  for (const g of groves) {
    const around = groves.reduce((sum, o) => sum + (Math.hypot(o.x - g.x, o.z - g.z) < 200 ? o.count : 0), 0);
    if (around > most) { most = around; best = g; }
  }
  return best;
}
