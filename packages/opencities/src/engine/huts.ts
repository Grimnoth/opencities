import type { SceneData } from "./build.ts";
import type { TilePalette } from "./house-roofs.ts";
import { type Part, pitched } from "./parts.ts";

/** In the map's half meters: how small a hut is, and how far it stands from any other building and from any road. */
const SMALL = 40 * 4, APART = 60 * 2, REMOTE = 40 * 2, CELL = APART;
/** A plain wall, in `LOOKS` in parts.ts. */
const PLAIN = 3;

/** The places in `data.buildings` of tiny structures that stand alone, away from every road, and of which the map says nothing. They can be a lookout, a pump or a tank, so they shouldn't look like a house. */
export function hutsIn(data: Pick<SceneData, "buildings" | "parts" | "roads">, known: (id: string | 0) => number = () => 0): Set<number> {
  const found = new Map<number, number[]>();
  data.buildings.forEach((b, i) => {
    // A building without a map id was found in a photo by a computer. In the country those are often farmhouses.
    if (!b[0] || b.length > 26 || known(b[0])) return;
    const ring = b.slice(2) as number[];
    let twice = 0;
    for (let k = 0, n = ring.length; k < n; k += 2) twice += ring[k] * ring[(k + 3) % n] - ring[(k + 2) % n] * ring[k + 1];
    if (Math.abs(twice) / 2 <= SMALL) found.set(i, ring);
  });
  if (!found.size) return new Set();
  // Only the squares around a small building matter, so most of a city is never compared.
  const near = new Map<number, number[]>(), at = (x: number, y: number) => Math.floor(x / CELL) * 65_536 + Math.floor(y / CELL);
  for (const [i, ring] of found) for (const dx of [-CELL, 0, CELL]) for (const dy of [-CELL, 0, CELL]) { const key = at(ring[0] + dx, ring[1] + dy), own = near.get(key); if (own) own.push(i); else near.set(key, [i]); }
  const rule = (x: number, y: number, reach: number, self: number) => {
    const own = near.get(at(x, y));
    if (own) for (let k = own.length - 1; k >= 0; k--) {
      const i = own[k], ring = found.get(i);
      // One with something beside it is out for good, so it leaves the list and dense blocks stay quick.
      if (ring && (i === self || Math.hypot(ring[0] - x, ring[1] - y) >= reach)) continue;
      found.delete(i);
      own.splice(k, 1);
    }
  };
  /** Along a line, close enough together that none can pass a hut unseen. */
  const along = (line: ArrayLike<number>, from: number, closed: boolean, reach: number, self: number) => {
    const n = line.length - from;
    for (let k = 0; k + (closed ? 0 : 2) < n; k += 2) {
      const x = line[from + k], y = line[from + k + 1], dx = line[from + (k + 2) % n] - x, dy = line[from + (k + 3) % n] - y, steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 20));
      // The last spot is the first of the next stretch.
      for (let s = 0; s < steps || (s === steps && k + 4 > n); s++) rule(x + dx * s / steps, y + dy * s / steps, reach, self);
    }
  };
  data.buildings.forEach((b, i) => along(b as number[], 2, true, APART, i));
  for (const p of data.parts ?? []) along(p as number[], 10, true, APART, -1);
  for (const road of data.roads) along(road, 1, false, REMOTE, -1);
  return new Set(found.keys());
}

/** Sorts a map's plain buildings into flat ones and those with a pitched roof, where the place has them. A hut gets a flat roof and walls without windows. `numbers` holds each building's number. */
export function roofed(buildings: SceneData["buildings"], tiles: TilePalette | undefined, numbers: number[], huts: Set<number>) {
  const usual = (i: number) => !huts.has(i), rest = buildings.filter((_, i) => usual(i)), own = numbers.filter((_, i) => usual(i));
  const out = tiles ? pitched(rest, tiles, own) : { flat: rest, tiled: [] as Part[], numbers: own };
  for (const i of huts) { const [id, height, ...ring] = buildings[i]; out.tiled.push([height, 0, 0, 0, 0, PLAIN, "", "", 100_000 + numbers[i], id, ...ring]); }
  return out;
}
