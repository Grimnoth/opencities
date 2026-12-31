import { rollOf } from "../facades.ts";
import type { Ground } from "../hills.ts";
import { type Piece, type Roads, roadsOf } from "./roads.ts";
import type { Paths } from "./streets.ts";

/** A straight walk in meters. `wide` is how far a walker can stray to either side. */
export type Path = { x: number; z: number; dx: number; dz: number; long: number; wide: number; seed: number; verge: number };
const REACH = 120, BLOCK = 32, MIN = 6;

/** Cut parallel walks along the longer axis of each plaza, in the map's half meters. */
function plazaWalks(rings: number[][]) {
  const lines: [number, ...number[]][] = [];
  for (const ring of rings) {
    const low = [Infinity, Infinity], high = [-Infinity, -Infinity];
    for (let i = 0; i < ring.length; i++) {
      low[i % 2] = Math.min(low[i % 2], ring[i]);
      high[i % 2] = Math.max(high[i % 2], ring[i]);
    }
    const along = high[0] - low[0] >= high[1] - low[1] ? 0 : 1, across = 1 - along;
    const span = high[across] - low[across];
    if (span < 6 || high[along] - low[along] < MIN * 2 + 6) continue;
    const count = Math.min(31, Math.max(1, Math.round(span / 24)));
    for (let lane = 0; lane < count; lane++) {
      const y = low[across] + span * (lane + 0.5) / count;
      // Project every edge within 1.5 m of the centerline onto it. Only the gaps
      // between projections are safe, even if a notch stops short of the line.
      const edges: { left: number; right: number; crosses: boolean }[] = [];
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const a = ring[i + across] - y, b = ring[j + across] - y;
        if (Math.min(a, b) > 3 || Math.max(a, b) < -3) continue;
        const x = ring[i + along], end = ring[j + along];
        const at = (v: number) => x + (end - x) * Math.max(0, Math.min(1, (v - a) / (b - a)));
        const u = a === b ? x : at(-3), v = a === b ? end : at(3);
        edges.push({ left: Math.min(u, v), right: Math.max(u, v), crosses: a > 0 !== b > 0 });
      }
      let inside = false, start = -Infinity;
      for (const { left, right, crosses } of edges.sort((a, b) => a.left - b.left)) {
        const end = left - 3;
        if (inside && end - start >= MIN * 2) lines.push(along ? [3, y, start, y, end] : [3, start, y, end, y]);
        if (crosses) inside = !inside;
        start = Math.max(start, right + 3);
      }
    }
  }
  return roadsOf(lines);
}

/** Find stretches of sidewalk or mapped walking street clear all the way along. */
export function footpaths(roads: Roads, paths: Paths | undefined, ground: Ground, clear: (x: number, z: number, radius: number) => boolean, country = false) {
  const walks = paths && roadsOf(paths.walk), bikes = paths && roadsOf([...paths.cycles, ...paths.blue]);
  const plazas = paths?.plazas.length ? plazaWalks(paths.plazas) : undefined;

  function trace(out: Path[], p: Piece, side: number, from: number, to: number, plaza: boolean, limit: number) {
    const { dx, dz } = p, ax = p.ax - dz * side, az = p.az + dx * side;
    const mid = (from + to) / 2, x = ax + dx * mid, z = az + dz * mid, reach = (to - from) / 2 + (plaza ? 17 : 12);
    // Park scenes also draw footways as 1.6 m roads. Five-meter roads, on
    // the other hand, can carry cars even when a walk follows the same line.
    const traffic: Piece[] = [];
    for (const q of roads.near(x, z, reach)) {
      if (q === p || (country && !plaza && q.width === 1.6)) continue;
      // Leave the sidewalks to their own routes.
      if (plaza && !country && q.width < 16) traffic.push({ ...q, width: q.width + (q.width >= 9 ? 14 : 8) });
      else traffic.push(q);
    }
    if (bikes) traffic.push(...bikes.near(x, z, reach));
    if (plaza && plazas) {
      if (walks) traffic.push(...walks.near(x, z, reach));
      for (const q of plazas.near(x, z, reach)) if (q.road < p.road) traffic.push(q);
    }
    const close = traffic.filter((q) => roads.away(q, x, z) <= (to - from) / 2 + q.width / 2 + 2);
    const room = (x: number, z: number, r: number) => {
      for (const q of close) if (roads.away(q, x, z) < q.width / 2 + r) return false;
      return clear(x, z, r);
    };
    // Overlapping circles one meter apart cover the band plus a walker's shoulders.
    const max = side ? 1 : Math.min(1, p.width / 2 - 0.35);
    const radius = Math.hypot(max + 0.35, 0.5);
    let start = from, wide = max, last = ground(ax + dx * from, az + dz * from);
    const finish = (end: number) => {
      if (end - start < MIN || out.length >= limit) return;
      const x = ax + dx * start, z = az + dz * start;
      const verge = side ? Math.sign(side) * (Math.abs(side) - p.width / 2 + 1.5) : p.width / 2 + 1.5;
      out.push({ x, z, dx, dz, long: end - start, wide, seed: rollOf(x, z), verge });
    };
    for (let t = from; t <= to; t++) {
      const x = ax + dx * t, z = az + dz * t;
      const y = ground(x, z);
      const level = Math.abs(y - last) <= 0.2 && Math.abs(y - ground(x - dz, z + dx)) <= 0.2 && Math.abs(y - ground(x + dz, z - dx)) <= 0.2;
      last = y;
      if (level) {
        if (room(x, z, wide === max ? radius : 0.8)) continue;
        // A narrow walk only has room down its middle.
        if (wide > 0 && room(x, z, 0.8)) { wide = 0; continue; }
      }
      finish(t - 1);
      start = t + 1; wide = max;
    }
    finish(to);
  }

  /** Finds the walks around a spot one at a time, so a crowded street can be searched over several frames. */
  function* search(x: number, z: number, limit = Infinity, facing?: number) {
    const out: Path[] = [];
    const fx = facing === undefined ? 0 : -Math.sin(facing), fz = facing === undefined ? 0 : -Math.cos(facing);
    const candidates: { p: Piece; side: number; a: number; b: number; distance: number; plaza: boolean }[] = [];
    function nearby(net: Roads, walk: boolean) {
      for (const p of net.near(x, z, REACH + 12)) {
        if (p.long < MIN || (walk ? p.width < 1 : p.width >= 16)) continue;
        // Center on the 7 or 4 m strip drawn in streets.ts. Walk paths already give their center.
        const off = walk ? 0 : p.width / 2 + (p.width >= 9 ? 3.5 : 2);
        const at = (x - p.ax) * p.dx + (z - p.az) * p.dz;
        // Fixed intervals keep routes and seeds anchored even on kilometer-long straight roads.
        const step = Math.ceil(p.long / Math.ceil(p.long / BLOCK));
        for (let a = Math.max(0, Math.floor((at - REACH) / step) * step); a < p.long && a <= at + REACH; a += step) {
          const b = Math.floor(Math.min(a + step, p.long)), t = Math.max(a, Math.min(b, at));
          if (b - a < MIN || Math.hypot(p.ax + p.dx * t - x, p.az + p.dz * t - z) > REACH + off) continue;
          for (const side of walk ? [0] : [off, -off]) {
            const ex = p.ax + p.dx * t - p.dz * side - x, ez = p.az + p.dz * t + p.dx * side - z;
            const distance = Math.hypot(ex, ez);
            // Keep the nearest corners, but look farther down the street than behind the camera.
            if (distance <= REACH) candidates.push({ p, side, a, b, distance: distance - 0.65 * (ex * fx + ez * fz), plaza: net === plazas });
          }
        }
      }
    }
    if (!country) nearby(roads, false);
    if (walks) nearby(walks, true);
    if (plazas) nearby(plazas, true);
    if (Number.isFinite(limit)) candidates.sort((a, b) => a.distance - b.distance);
    for (const { p, side, a, b, plaza } of candidates) {
      if (out.length >= limit) break;
      trace(out, p, side, a, b, plaza, limit);
      yield;
    }
    return out;
  }
  function find(...spot: Parameters<typeof search>) {
    const steps = search(...spot);
    for (;;) { const { done, value } = steps.next(); if (done) return value; }
  }
  return Object.assign(find, {
    search,
    offPath(x: number, z: number, r: number) {
      return (!walks || walks.edge(x, z) >= r) && (!bikes || bikes.edge(x, z) >= r);
    },
  });
}
