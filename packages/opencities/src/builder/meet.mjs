// Gives two maps the same ground beside the line where one takes over from the other, so nobody sees or feels a step there.
//
// Each map measures its ground on a grid of its own, so on a steep street two of them differ by a meter or two. Near the line, the map with the narrower grid takes the heights of the one with the wider grid, and over the next FADE meters it goes back to its own.
// `place.mjs` runs it on every place that another one touches. The files in `places/` keep what was measured.

import { drawerOf, neighborX } from "../engine/area-window.ts";
import { finerOf } from "../engine/fine.ts";
import { groundOf } from "../engine/hills.ts";
import { METERS } from "./geo.mjs";

/** Both maps are drawn on each side of the line, and the viewer shares out the ground in squares of 40 m, or 80 m on a map with neighbors far apart. So the line that people see can be half a square from the true one, and the two maps agree in full this far from it, in meters. */
const FULL = 54;
/** Over how many meters more a map goes back to its own ground. */
const FADE = 64;
/** Where the line is the edge of a map, people see that map's ground this far past it, in meters. The other one follows it there and then goes back to its own, because further out nobody has looked at those heights. */
const SEEN = 32;
/** Where a square of the grid can't follow the other map this closely, in meters, it gets finer ground of its own. */
const CLOSE = 0.15;
/** The most meters between two heights of that finer ground. */
const FINE = 8;

const cellOf = ({ half, across }) => (2 * half) / (across - 1);
/** Which of two maps keeps its ground: one that is flat, then the one with the wider grid, then one that has finer ground, which would take many more numbers to change, and then the first by name. Both maps come to the same answer. */
const keeps = (a, b) => {
  const [p, q] = [a, b].map(({ hills }) => (hills ? [cellOf(hills), hills.fine?.across ?? 1] : [Infinity, 1]));
  // A few centimeters more or less are the same grid.
  return p[0] !== q[0] && !(Math.abs(p[0] - q[0]) < 0.5) ? p[0] > q[0] : p[1] !== q[1] ? p[1] > q[1] : a.id < b.id;
};

/**
 * Where the maps in `others` take over from this one. Each map is { id, center, reach, hills, zero } with what `drawerOf` needs to know. `zero` is how high the map's 0 is above the sea. One without a `zero` only counts for who draws what.
 * `near` says whether a spot, in meters east and north, is that close to such a line. `meet` gives this map's heights with the ground of the others beside those lines, or null where nothing changes. `free` says from 0 to 1 how much the ground may move at a spot, and `roof` how high it may rise there, in meters.
 */
export function seamOf(own, others) {
  const [lat, lon] = own.center, wide = METERS * Math.cos((lat * Math.PI) / 180), areas = [own, ...others];
  const boxes = others.map(({ center, reach }) => ({ x: (center[1] - lon) * wide, z: (lat - center[0]) * METERS, reach }));
  // Looks who draws what in squares of 40 m, and a little past the map's edge, where another map can take over.
  const SIZE = 100, lines = new Map(), side = 40, n = Math.ceil(own.reach / 20) + 4, start = (-n * side) / 2;
  const add = (k, ax, az, bx, bz) => { const at = `${Math.floor((ax + bx) / 2 / SIZE)},${Math.floor((az + bz) / 2 / SIZE)}`, l = lines.get(at); if (l) l.push([k, ax, az, bx, bz]); else lines.set(at, [[k, ax, az, bx, bz]]); };
  let above = [];
  for (let j = 0; j < n; j++) {
    const row = [];
    for (let i = 0; i < n; i++) {
      const x = start + i * side, z = start + j * side, who = drawerOf(areas, [lat - (z + side / 2) / METERS, lon + (x + side / 2) / wide]), left = row.at(-1) ?? who, up = above[i] ?? who;
      if (left !== who && !(left && who)) add(left || who, x, z, x, z + side);
      if (up !== who && !(up && who)) add(up || who, x, z, x + side, z);
      row.push(who);
    }
    above = row;
  }
  /** How far a spot is from the line with each map, up to `most` meters. */
  const away = (x, z, most) => {
    const out = new Map(), reach = most + side / 2;
    for (let i = Math.floor((x - reach) / SIZE); i <= Math.floor((x + reach) / SIZE); i++) for (let j = Math.floor((z - reach) / SIZE); j <= Math.floor((z + reach) / SIZE); j++) for (const [k, ax, az, bx, bz] of lines.get(`${i},${j}`) ?? []) {
      const d = Math.hypot(x - Math.max(ax, Math.min(bx, x)), z - Math.max(az, Math.min(bz, z)));
      if (d < Math.min(most, out.get(k) ?? Infinity)) out.set(k, d);
    }
    return out;
  };
  return {
    near: (x, y, most) => away(x, -y, FULL + most).size > 0,
    meet(hills, free = () => 1, roof = () => Infinity) {
      const mine = { ...own, hills }, ground = others.map((o, k) => (o.zero !== undefined && !keeps(mine, o) ? { at: groundOf(o.hills), ...boxes[k], lat: o.center[0], up: o.zero - own.zero, ends: o.hills?.half ?? Infinity } : null));
      if (!lines.size || !ground.some(Boolean)) return null;
      /** The new height at a spot, from its own. */
      const moved = (x, z, h) => {
        const found = away(x, z, FULL + FADE);
        if (!found.size) return h;
        let to = 0, all = 0, most = 0;
        for (const [k, d] of found) {
          const o = ground[k - 1], t = Math.min(1, (FULL + FADE - d) / FADE), u = o && neighborX(x, o.x, lat, o.lat), v = o && z - o.z;
          if (!o) continue;
          const past = Math.max(Math.abs(u), Math.abs(v)), still = past > o.ends ? 0 : Math.min(1, (o.reach + SEEN + FADE - past) / FADE);
          if (still <= 0) continue;
          // Where three maps meet, the closest line counts most.
          const w = t * t * (3 - 2 * t) * still, by = w / (d + 1);
          to += by * (o.at(u, v) + o.up); all += by; most = Math.max(most, w);
        }
        const up = all ? h + (to / all - h) * most * free(x, -z) : h;
        return up > h ? Math.max(h, Math.min(up, roof(x, -z))) : up;
      };
      const { half, across } = hills, cell = cellOf(hills), n = hills.fine?.across ?? Math.max(2, Math.ceil(cell / FINE)), w = n + 1, up = new Float64Array(across * across);
      let sum = 0;
      hills.steps.forEach((s, i) => { up[i] = (sum += s) / 10; });
      const before = up.slice(), finer = finerOf(hills, up), tenth = (v) => Math.round(v * 10) / 10;
      for (let k = 0; k < up.length; k++) up[k] = tenth(moved((k % across) * cell - half, Math.floor(k / across) * cell - half, up[k]));
      const flat = ([a, b, c, d], u, v) => (u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v));
      let changed = up.some((v, k) => v !== before[k]);
      for (let j = 0; j + 1 < across; j++) for (let i = 0; i + 1 < across; i++) {
        const k = j * across + i, x = i * cell - half, z = j * cell - half, own = finer.get(k);
        if (!away(x + cell / 2, z + cell / 2, FULL + (own ? FADE : 0) + cell * 0.75).size) continue;
        const corners = (l) => [l[k], l[k + 1], l[k + across], l[k + across + 1]], old = corners(before), now = corners(up), next = new Float32Array(w * w);
        let off = 0;
        for (let q = 0; q < w; q++) for (let p = 0; p < w; p++) {
          const u = p / n, v = q / n, h = tenth(moved(x + u * cell, z + v * cell, own ? own[q * w + p] : flat(old, u, v)));
          next[q * w + p] = h;
          off = Math.max(off, Math.abs(h - flat(now, u, v)));
        }
        if (own || off > CLOSE) { finer.set(k, next); changed = true; }
      }
      if (!changed) return null;
      let last = 0;
      const step = (v) => { const now = Math.round(v * 10), s = now - last; last = now; return s; }, steps = Array.from(up, step), squares = [...finer.keys()].sort((a, b) => a - b);
      last = 0;
      const inner = squares.flatMap((k) => { const own = finer.get(k); return Array.from({ length: n * n }, (_, i) => step(own[Math.floor(i / n) * w + (i % n)])); });
      return { ...hills, steps, ...(squares.length && { fine: { across: n, squares: squares.map((k, i) => k - (squares[i - 1] ?? 0)), steps: inner } }) };
    },
  };
}
