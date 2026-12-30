import { nearRoad } from "./sidewalk-width.ts";

type Road = [width: number, ...line: number[]];
/** The part of a road that lies inside a junction, in meters along it. */
export type Box = readonly [from: number, to: number];
/** The widest strip between two carriageways that still makes one junction, in meters. On a wider one a car has room to wait. */
const GAP = 16, LONGEST = GAP + 32;
/** How far around someone these junctions are looked for, in meters: what is drawn, and a little more, so none is cut in half. */
const AROUND = 340;
/** How steeply the carriageways have to cross a line, as a sine, and how opposite their traffic has to run, as a cosine. */
const ACROSS = 0.5, OPPOSITE = -0.85;

export type Junctions = { boxes: Map<Road, Box[]>; /** Where two divided roads cross, the four crossings in order around the middle, in the scene's meters. */ middles: [x: number, z: number][][] };
type Arm = { road: number; at: number; way: 1 | -1 };

/**
 * Where a street crosses the two carriageways of a divided road, the map has two crossings, and four where both are divided. People see one junction.
 * This finds the short stretches between those crossings, for each road, so no crosswalk, stop line or traffic light stands in the middle.
 * It also gives the island that would be left in the middle of four crossings, to be covered with asphalt.
 * `oneWay` lists the one-way roads, whose lines run the way the traffic goes.
 */
export function boxesOf(roads: Road[], oneWay: readonly number[] = []): Junctions {
  const out = new Map<Road, Box[]>(), middles: Junctions["middles"] = [], joined = new Map<number, Map<number, [x: number, z: number]>>();
  if (!oneWay.length) return { boxes: out, middles };
  const single = new Set(oneWay), key = (l: Road, i: number) => l[i] * 131072 + l[i + 1];
  const starts = new Set<number>(), nodes = new Map<number, Arm[]>();
  for (const i of single) for (let k = 1; roads[i] && k + 1 < roads[i].length; k += 2) starts.add(key(roads[i], k));
  roads.forEach((l, road) => {
    for (let at = 1; at + 1 < l.length; at += 2) {
      const k = key(l, at);
      let arms = nodes.get(k);
      if (!arms) nodes.set(k, arms = []);
      if (at > 1) arms.push({ road, at, way: -1 });
      if (at + 3 < l.length) arms.push({ road, at, way: 1 });
    }
  });
  /** From a point of a road's line to the next one, as a direction and its length in meters. */
  const step = ({ road, at, way }: Arm) => { const l = roads[road], x = (l[at + 2 * way] - l[at]) / 2, y = (l[at + 1 + 2 * way] - l[at + 1]) / 2, long = Math.hypot(x, y); return { x: x / (long || 1), y: y / (long || 1), long }; };
  /** The way the traffic goes on the one-way roads that cross a line here, and half the width of each. */
  const flows = (arms: Arm[], x: number, y: number) => arms.flatMap((a) => { if (!single.has(a.road)) return []; const s = step(a); return Math.abs(s.x * y - s.y * x) < ACROSS ? [] : [{ x: s.x * a.way, y: s.y * a.way, half: roads[a.road][0] / 2 }]; });
  const along = (l: Road, to: number) => { let s = 0; for (let i = 3; i <= to; i += 2) s += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]) / 2; return s; };
  for (const start of starts) {
    const arms = nodes.get(start)!;
    if (arms.length < 3) continue;
    for (const first of arms) {
      const here = step(first), near = flows(arms, here.x, here.y);
      if (!near.length) continue;
      const walked: Arm[] = [];
      let arm = first, far = 0;
      for (;;) {
        const s = step(arm);
        far += s.long;
        walked.push(arm);
        if (far > LONGEST) break;
        const l = roads[arm.road], at = arm.at + 2 * arm.way, end = key(l, at), there = nodes.get(end)!;
        if (there.length < 3) {
          // A bend, or a street that goes on under another number.
          const on = there.find((a) => !(a.road === arm.road && a.at === at && a.way === -arm.way));
          if (!on) break;
          arm = on;
          continue;
        }
        const other = flows(there, s.x, s.y);
        if (near.some((a) => other.some((b) => a.x * b.x + a.y * b.y < OPPOSITE && far - a.half - b.half < GAP))) {
          const next = joined.get(start) ?? new Map();
          joined.set(start, next.set(end, [l[at] / 2, -l[at + 1] / 2]));
          for (const { road, at, way } of walked) {
            const l = roads[road], a = along(l, at), b = along(l, at + 2 * way), box: Box = [Math.min(a, b), Math.max(a, b)], list = out.get(l);
            if (!list) out.set(l, [box]); else if (!list.some(([from]) => Math.abs(from - box[0]) < 0.01)) list.push(box);
          }
        }
        break;
      }
    }
  }
  // Four crossings that lead around to the first one again.
  const seen = new Set<string>();
  for (const [a, next] of joined) for (const [b, atB] of next) for (const [d, atD] of next) if (b < d) for (const [c, atC] of joined.get(b) ?? []) {
    const atA = joined.get(b)?.get(a), id = [a, b, c, d].sort((p, q) => p - q).join();
    if (c === a || c === d || !atA || !joined.get(d)?.has(c) || seen.has(id)) continue;
    seen.add(id);
    middles.push([atA, atB, atC, atD]);
  }
  return { boxes: out, middles };
}

/** Finds those junctions around someone, once for each spot, because a whole big city takes too long on a phone. */
export function junctionsNear(roads: Road[], oneWay: readonly number[] = []) {
  const single = new Set(oneWay.map((i) => roads[i]));
  let x = Infinity, z = Infinity, last: Junctions = { boxes: new Map(), middles: [] };
  return (toX: number, toZ: number) => {
    if (!single.size || (toX === x && toZ === z)) return last;
    [x, z] = [toX, toZ];
    const near = roads.filter((l) => nearRoad(l, x, z, AROUND));
    return last = boxesOf(near, near.flatMap((l, i) => (single.has(l) ? [i] : [])));
  };
}

/** Says whether a spot on a street is inside one of those junctions. */
export function insideOf(boxes: ReadonlyMap<Road, Box[]>) {
  const pieces: [ax: number, az: number, bx: number, bz: number][] = [];
  for (const [l, list] of boxes) {
    let s = 0;
    for (let i = 3; i + 1 < l.length; i += 2) {
      const from = s;
      s += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]) / 2;
      if (list.some(([a, b]) => a < s - 0.01 && b > from + 0.01)) pieces.push([l[i - 2] / 2, -l[i - 1] / 2, l[i] / 2, -l[i + 1] / 2]);
    }
  }
  return (x: number, z: number) => pieces.some(([ax, az, bx, bz]) => {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(ax + dx * t - x, az + dz * t - z) < 0.5;
  });
}
