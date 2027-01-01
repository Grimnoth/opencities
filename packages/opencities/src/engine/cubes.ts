// A Cycladic house: small lime-washed cubes that lean on each other, some under a barrel vault and some with a terrace on top.
import * as THREE from "three";
import { rollOf } from "./facades.ts";
import { ROOF, STAVES, vaulted } from "./parts.ts";

/** One cube of a house. Heights are meters over the ground, and `rise` is how much of `top` is vault, or the wall around the terrace. `turn` is 1 when the ridge runs across the longer side. */
export type Cube = { ring: THREE.Vector2[]; top: number; rise: number; roof: number; turn: 0 | 1 };

/** Usual widths of one vaulted room in meters. Wider rooms have flat roofs, because rubble and mortar can't span them. */
const ROOM = 4.6, WIDEST = 6.4, NAVE = 9;
/** The most cubes in one house, and in a hotel, which has one for about every 45 m² of its outline. */
const MOST = 7, HOTEL = 26;
/** The part of an outline where `f` is positive. */
const keep = (ring: THREE.Vector2[], f: (p: THREE.Vector2) => number) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], a = f(p), b = f(q); return [...(a >= 0 ? [p] : []), ...(a >= 0 !== b >= 0 ? [p.clone().lerp(q, a / (a - b))] : [])]; });
const areaOf = (ring: THREE.Vector2[]) => Math.abs(THREE.ShapeUtils.area(ring));

/** Cuts an outline into cubes. `front` is the side that looks at the street or down the slope: vaults end there, and the lower rooms stand there, so the terraces on them look out too. `vaults` is the share of narrow rooms with a round roof. A `chapel` is one room, vaulted if it can be. */
export function cubesOf(ring: THREE.Vector2[], height: number, number: number, front: number, vaults: number, chapel = false): Cube[] {
  const a = ring[front], b = ring[(front + 1) % ring.length], x = b.clone().sub(a).normalize(), y = new THREE.Vector2(-x.y, x.x), size = areaOf(ring), roll = (salt: number) => rollOf(number, salt);
  const reach = (axis: THREE.Vector2) => { const at = ring.map((p) => p.dot(axis)); return [Math.min(...at), Math.max(...at)] as const; };
  const [u0, u1] = reach(x), [v0, v1] = reach(y), wide = u1 - u0, deep = v1 - v0;
  // One small room is never a tower.
  if (size < 60) height = Math.min(height, 2.7 + roll(300) * 1.5 + (size > 34 ? roll(299) * 1.2 : 0));
  else if (size < 120) height = Math.min(height, 3.4 + roll(300) * 3.2);
  const most = Math.max(MOST, Math.min(HOTEL, Math.round(size / 45)));
  let rows = deep > 9 ? Math.min(size > 400 ? 6 : 3, Math.round(deep / 7)) : 1, rooms = Math.max(1, Math.round(wide / (ROOM + roll(301) * 1.4)));
  while (rows * rooms > most) if (rooms > rows) rooms--; else rows--;
  if (size < 34 || chapel) rows = rooms = 1;
  const cuts = (from: number, to: number, count: number, salt: number) => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * (i + (i && i < count ? (roll(salt + i) - 0.5) * 0.36 : 0))) / count);
  const vs = cuts(v0, v1, rows, 310), out: Cube[] = [], tallest = Math.floor(roll(302) * rooms);
  for (let r = 0; r < rows; r++) {
    // Each row has walls of its own, so they don't line up like a grid.
    const n = Math.max(1, rooms - (rows > 1 && roll(303 + r) < 0.4 ? 1 : 0)), us = cuts(u0, u1, n, 320 + r * 10);
    for (let i = 0; i < n; i++) {
      let part = ring;
      if (n > 1) part = keep(keep(part, (p) => p.dot(x) - us[i]), (p) => us[i + 1] - p.dot(x));
      if (rows > 1) part = keep(keep(part, (p) => p.dot(y) - vs[r]), (p) => vs[r + 1] - p.dot(y));
      if (part.length < 3 || areaOf(part) < 5) continue;
      const salt = 340 + r * 10 + i, w = us[i + 1] - us[i], d = rows > 1 ? vs[r + 1] - vs[r] : deep, back = r === rows - 1 && i === Math.min(tallest, n - 1);
      // The recorded height is the tallest cube's. The others are up to one floor lower, most of all in front.
      const down = back ? 0 : (r < rows - 1 ? 1.6 : 0.5) + roll(salt) * 1.9, top = Math.max(Math.min(height, 2.9), height - down);
      const round = part.length < 7 && areaOf(part) > w * d * 0.75 && (chapel ? w < NAVE : w < WIDEST && roll(salt + 50) < vaults);
      if (round) {
        const rise = Math.min(2, w * 0.36, top - 1.9);
        // The ridge runs away from the front.
        if (rise > 0.6) { out.push({ ring: part, top: top + 0.4, rise, roof: ROOF.vault, turn: d >= w ? 0 : 1 }); continue; }
      }
      // Two terraces in three have a wall that hides whoever sits there. The rest have only a low edge.
      const edge = roll(salt + 60) < 0.65 ? 0.65 : 0.25;
      out.push({ ring: part, top: top + edge, rise: edge, roof: ROOF.terrace, turn: 0 });
    }
  }
  return out;
}

/** How high a pergola stands over its terrace in meters, and how thick its reeds are. */
const SHADE = 2.35, THICK = 0.15;
/** The outlines of the pergolas over some of the terraces that are large enough to sit on. Each is half meters inside its walls, so its posts stand on the terrace. */
export function pergolas(cubes: Cube[], number: number, share: number): { ring: THREE.Vector2[]; deck: number; base: number; top: number }[] {
  return cubes.flatMap((c, i) => {
    if (c.roof !== ROOF.terrace || c.ring.length !== 4 || areaOf(c.ring) < 16 || rollOf(number, 500 + i) > share) return [];
    // It covers the front of some terraces and only one side of others.
    const [p, q, r, s] = c.ring, part = 0.5 + 0.4 * rollOf(number, 530 + i), at = (u: number, v: number) => p.clone().lerp(q, u).lerp(s.clone().lerp(r, u), v), w = p.distanceTo(q), d = q.distanceTo(r), m = 0.5 / w, n = 0.5 / d;
    if (w < 3 || d < 3) return [];
    const ring = w > d ? [at(m, n), at(part, n), at(part, 1 - n), at(m, 1 - n)] : [at(m, n), at(1 - m, n), at(1 - m, part), at(m, part)], deck = c.top - c.rise;
    return [{ ring, deck, base: deck + SHADE, top: deck + SHADE + THICK }];
  });
}

/** The outline of a vault's round end, as shares of its width and rise. */
export const ARCH: [number, number][] = [-1, ...STAVES, 1].map((s) => [(s + 1) / 2, vaulted(s)]);
