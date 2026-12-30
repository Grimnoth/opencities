// Keeps a building whose height nobody recorded under the raised road that crosses it, such as the vaults below a viaduct.
import { groundFrom } from "./bridges.mjs";
import { area, boxOf, insideOf } from "./geo.mjs";

/** A road lower than this over the ground, in meters, has no room for a building below it. It is a ramp, or it ends at the building. */
const ROOM = 3.5;
/** The share of a building that a road has to cover. One that only clips a corner says nothing about how tall the rest is. */
const COVERED = 0.25;
/** From the road's surface down to the roof, in meters. */
const DECK = 1;

/**
 * Says how tall a building can be under the raised roads that cross it, in meters, or null where none does.
 * `decks` are a scene's: each has its width in meters, then east, north and height in half meters. An outline is in half meters too, and `ground` gives a spot's height in meters.
 */
export function roomUnder(decks, ground) {
  const roads = decks.filter(([width]) => width > 3).map(([width, ...f]) => ({ width, f, box: boxOf(Array.from({ length: f.length / 3 }, (_, i) => [f[i * 3], f[i * 3 + 1]])) }));
  return (ring) => {
    const [x0, y0, x1, y1] = boxOf(ring), size = Math.abs(area(ring)), holds = insideOf(ring);
    let low = Infinity, covered = 0;
    for (const { width, f, box } of roads) {
      if (box[0] > x1 || box[2] < x0 || box[1] > y1 || box[3] < y0) continue;
      for (let i = 0; i + 5 < f.length; i += 3) {
        const [x, y, z, u, v, w] = f.slice(i, i + 6), long = Math.hypot(u - x, v - y), n = Math.max(1, Math.ceil(long / 2));
        if (Math.max(x, u) < x0 || Math.min(x, u) > x1 || Math.max(y, v) < y0 || Math.min(y, v) > y1) continue;
        for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; if (holds([x + (u - x) * t, y + (v - y) * t])) { covered += (width * long) / 2 / n; low = Math.min(low, (z + (w - z) * t) / 2); } }
      }
    }
    // A building stands as high as the middle of the ground around it, as the viewer draws it.
    const room = low - ring.reduce((sum, q) => sum + ground(q), 0) / ring.length;
    return covered >= size * COVERED && room >= ROOM ? room - DECK : null;
  };
}

/** The most that the viewer's own tile roof adds to a plain low house, in meters. See `pitched` in engine/parts.ts. */
const TILES = 3.4;

/**
 * Lowers the buildings of a scene with these map ids to the road that crosses them. Their heights have to be guesses. Returns the ids of those it changed.
 * One that a tile roof could still push through the road gets a flat roof, so it moves to `parts`. Its number goes into the scene's `gone`, and every other building keeps its own.
 */
export function lowerUnder(scene, guessed) {
  const { buildings, decks, hills } = scene, parts = (scene.parts ??= []), room = roomUnder(decks ?? [], groundFrom(hills, true)), pairs = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]]), changed = [], sections = new Map();
  // One in several sections was measured by whoever drew them.
  for (const r of parts) sections.set(r[8], (sections.get(r[8]) ?? 0) + 1);
  for (const r of parts) {
    if (!guessed.has(r[9]) || r[1] || sections.get(r[8]) !== 1) continue;
    const most = room(pairs(r.slice(10)));
    if (most === null || r[0] <= most * 2) continue;
    r[0] = Math.floor(most * 2);
    r[3] = Math.min(r[3], Math.round(r[0] * 0.4));
    changed.push(r[9]);
  }
  const old = new Set(scene.gone), gone = [...old], flat = new Set();
  let number = -1;
  for (const b of buildings) {
    do number++; while (old.has(number));
    const most = guessed.has(b[0]) ? room(pairs(b.slice(2))) : null;
    if (most === null || b[1] <= (most - TILES) * 2) continue;
    // The viewer gives a tile roof this number too.
    parts.push([Math.min(b[1], Math.floor(most * 2)), 0, 0, 0, 0, 0, "", "", 100_000 + number, b[0], ...b.slice(2)]);
    gone.push(number);
    flat.add(b);
    changed.push(b[0]);
  }
  if (flat.size) { let n = 0; for (const b of buildings) if (!flat.has(b)) buildings[n++] = b; buildings.length = n; scene.gone = gone.sort((a, b) => a - b); }
  return changed;
}
