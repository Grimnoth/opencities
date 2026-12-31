// Boats tied up in marinas. The docks and the marinas are real, from piers.json. The boats are made up, like the cars in the streets, because no map says which are in. The site works them out when it prepares a place, so nothing is saved with it.
import { BOATS, seedOf } from "../engine/boat-kinds.mjs";
import { floats, isArea, unpack, wideOf } from "../engine/pier-kinds.mjs";
import { boxOf, insideOf, project } from "./geo.mjs";

/** Most boats on one map. */
export const MOST = 3500;
/** Of ten berths, about this many have a boat. */
const TAKEN = 0.8;
/** How long boats are on a dock that says nothing about it, in meters. */
const USUAL = [8, 9.5, 11, 12.5, 15];
const CELL = 16;

const pairs = (flat) => Array.from({ length: flat.length >> 1 }, (_, i) => [flat[i * 2] / 2, flat[i * 2 + 1] / 2]);
const ringsIn = (list = []) => list.map(pairs).map((r) => [boxOf(r), insideOf(r, 32)]);
const within = (rings, q) => rings.some(([b, is]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && is(q));

/** A box that lies any way: its middle, which way it points, and half its length and width. */
const boxAt = (x, y, ux, uy, long, wide) => ({ x, y, ux, uy, long, wide });
function apart(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  for (const [ux, uy] of [[a.ux, a.uy], [-a.uy, a.ux], [b.ux, b.uy], [-b.uy, b.ux]]) {
    const reach = (q) => q.long * Math.abs(q.ux * ux + q.uy * uy) + q.wide * Math.abs(-q.uy * ux + q.ux * uy);
    if (Math.abs(dx * ux + dy * uy) > reach(a) + reach(b)) return true;
  }
  return false;
}
/** Boxes sorted into squares, so only the nearest are compared. */
function crowd() {
  const cells = new Map(), over = (b, use) => { const r = b.long + b.wide; for (let i = Math.floor((b.x - r) / CELL); i <= Math.floor((b.x + r) / CELL); i++) for (let j = Math.floor((b.y - r) / CELL); j <= Math.floor((b.y + r) / CELL); j++) if (use(`${i},${j}`)) return true; return false; };
  return { add: (b) => over(b, (k) => { const l = cells.get(k); if (l) l.push(b); else cells.set(k, [b]); }), free: (b) => !over(b, (k) => cells.get(k)?.some((o) => !apart(b, o))) };
}

/** The boats of a place: [east, north, which way the bow points in degrees from the east, length, kind, color] for each, in whole decimeters. */
export function boatsOf({ piers, marinas }, scene, { center }) {
  if (!marinas.length) return [];
  const { exact } = project(center), meters = (steps) => unpack(steps).map(([lat, lon]) => exact({ lat, lon }).map((v) => v / 2));
  const harbors = marinas.map(([, r]) => meters(r)).map((r) => [boxOf(r), insideOf(r, 32)]), land = scene.inland || !scene.land?.length ? null : ringsIn(scene.land), water = ringsIn(scene.water), dry = [...ringsIn(scene.islands), ...ringsIn(scene.piers)];
  // Houses on the water, and boats that someone put on the map as a building.
  for (const r of [...(scene.buildings ?? []).map((b) => b.slice(2)), ...(scene.parts ?? []).map((p) => p.slice(10))]) { const q = [r[0] / 2, r[1] / 2]; if (harbors.some(([b]) => q[0] >= b[0] - 30 && q[0] <= b[2] + 30 && q[1] >= b[1] - 30 && q[1] <= b[3] + 30)) dry.push(...ringsIn([r])); }
  const wet = (q) => (within(water, q) || (land && !within(land, q))) && !within(dry, q);
  const docks = crowd(), boats = crowd(), out = [], sides = [];
  const put = (a, b, half) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l > 0.05) docks.add(boxAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dx / l, dy / l, l / 2, half)); return l; };
  const ends = new Map(), key = (p) => p.map((v) => Math.round(v)).join(), lines = piers.map(([id, kind, line, wide]) => ({ id, kind, line: meters(line), wide }));
  for (const { kind, line } of lines) if (!isArea(kind)) for (const p of line) ends.set(key(p), (ends.get(key(p)) ?? 0) + 1);
  for (const { id, kind, line, wide } of lines) {
    const seed = Number(id.slice(1));
    if (isArea(kind)) {
      const n = line.length, way = line.reduce((s, [x, y], i) => { const [a, b] = line[(i + 1) % n]; return s + x * b - a * y; }, 0) < 0 ? -1 : 1, long = line.map((p, i) => put(p, line[(i + 1) % n], 0.05));
      // The sides of a finger end in a narrow tip. Boats lie along those, and at right angles to a long side.
      line.forEach((a, i) => {
        const b = line[(i + 1) % n], tip = Math.min(long[(i + 1) % n], long[(i + n - 1) % n]) <= 4;
        if (long[i] >= 5) sides.push({ a, b, long: long[i], off: 0, ways: [-way], finger: tip && long[i] < 25, seed: seed + i, floating: floats(kind) });
      });
      continue;
    }
    const total = line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0), half = (wide ?? wideOf(kind, total)) / 2;
    line.slice(1).forEach((b, i) => {
      const a = line[i], long = put(a, b, half), finger = line.length === 2 && total < 25 && (ends.get(key(a)) > 1 || ends.get(key(b)) > 1);
      if (long >= 5) sides.push({ a, b, long, off: half, ways: [1, -1], finger, seed: seed + i, floating: floats(kind) });
    });
  }
  const tie = (x, y, ux, uy, long, dice) => {
    const kind = BOATS.findIndex((_, k) => dice(1) < BOATS.slice(0, k + 1).reduce((s, b) => s + b.share, 0) && long >= BOATS[k].least && long <= BOATS[k].most), at = kind < 0 ? (long < 7.5 ? 2 : 0) : kind, wide = (BOATS[at].wide * long) / 2, hull = boxAt(x, y, ux, uy, long / 2, wide);
    for (const i of [-1, -0.5, 0, 0.5, 1]) for (const j of [-1, 1]) if (!wet([x + ux * i * hull.long - uy * j * wide, y + uy * i * hull.long + ux * j * wide])) return false;
    if (!docks.free({ ...hull, wide: wide + 0.1 }) || !boats.free({ ...hull, long: hull.long + 0.2, wide: wide + 0.25 })) return false;
    boats.add(hull);
    if (dice(2) < TAKEN) out.push([Math.round(x * 10), Math.round(y * 10), Math.round((Math.atan2(uy, ux) * 180) / Math.PI + 360) % 360, Math.round(long * 10), at, Math.floor(dice(3) * 256)]);
    return true;
  };
  // Fingers come first, because a berth between two of them is certain.
  for (const s of sides.sort((a, b) => Number(b.finger) - Number(a.finger))) {
    const ux = (s.b[0] - s.a[0]) / s.long, uy = (s.b[1] - s.a[1]) / s.long, mid = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];
    if (!within(harbors, mid) && !within(harbors, s.a) && !within(harbors, s.b)) continue;
    for (const way of s.ways) {
      const nx = -uy * way, ny = ux * way;
      if (s.finger) {
        const dice = (k) => seedOf(s.seed, way + 2, k), long = Math.min(24, s.long * (0.82 + 0.22 * dice(4))), bow = dice(5) < 0.5 ? 1 : -1;
        // A boat that is too wide for its berth makes room for a smaller one.
        for (const size of [1, 0.8, 0.65]) { const l = Math.max(4.5, long * size), off = s.off + 0.3 + l * 0.17; if (tie(mid[0] + nx * off, mid[1] + ny * off, ux * bow, uy * bow, l, dice)) break; }
        continue;
      }
      const usual = USUAL[Math.floor(seedOf(s.seed, way + 2, 9) * USUAL.length)];
      for (let at = 1.2, n = 0; at < s.long - 1.2; n++) {
        const dice = (k) => seedOf(s.seed + n * 131, way + 2, k), long = usual * (0.86 + 0.26 * dice(4)), room = long * 0.34 + 0.7, along = at + room / 2, bow = dice(5) < 0.7 ? 1 : -1;
        if (at + room > s.long - 0.4) break;
        const x = s.a[0] + ux * along + nx * (s.off + 0.5 + long / 2), y = s.a[1] + uy * along + ny * (s.off + 0.5 + long / 2);
        at += tie(x, y, nx * bow, ny * bow, long, dice) ? room : 1.5;
      }
    }
  }
  // Too many are thinned out everywhere, so no harbor is left empty.
  return out.length > MOST ? out.filter((_, i) => Math.floor(((i + 1) * MOST) / out.length) > Math.floor((i * MOST) / out.length)) : out;
}
