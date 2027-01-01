import type { SceneData } from "../build.ts";
import type { World } from "./collide.ts";
import type { Roads } from "./roads.ts";
import type { Shop } from "./shops.ts";
import type { Post, thingsOf } from "./things.ts";

const kinds = ["hydrant", "bin", "bench", "planter", "wallace"] as const;
type Kind = typeof kinds[number];
export type Shape = Kind | "seat";
type Row = [id: string, lat: number, lon: number, direction?: number | null, back?: number | null];
export type FurnitureFile = { fill: Kind[]; paint: string | null; spots: Record<Kind, Row[]> };
type Point = { x: number; z: number };
type Arm = { dx: number; dz: number; width: number };
type Corner = Point & { arms: Arm[]; half: number };
export type Item = Point & { kind: Kind; shape: Shape; turn?: number; rank: number; /** Its place in the file, for things on the map. */ order?: number; corner?: Corner };
export type Placed = Point & { y: number; turn: number; tilt: number; posts: Post[] };
/** Lanes for walking and cycling. The first `walks` of them are for walking. */
export type Lanes = { net: Roads; walks: number };
type Land = Pick<SceneData, "green" | "water" | "land" | "inland" | "islands" | "reach">;
type Spot = (at: [number, number]) => readonly [number, number];
const radius = { hydrant: 0.2, bin: 0.28, bench: 0.32, planter: 0.4, wallace: 0.56 };
const height = { hydrant: 0.775, bin: 0.93, bench: 0.845, seat: 0.467, planter: 1.02, wallace: 2.71 };
const cell = (x: number) => Math.floor(x / 48);
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const ramp = (w: number) => w === 7 || w >= 16;

export function grid<T extends Point>() {
  const cells = new Map<number, T[]>();
  return {
    add(p: T) {
      const k = cell(p.x) * 65536 + cell(p.z), list = cells.get(k);
      if (list) list.push(p); else cells.set(k, [p]);
    },
    *near(x: number, z: number, r: number) {
      for (let i = cell(x - r); i <= cell(x + r); i++) for (let j = cell(z - r); j <= cell(z + r); j++)
        for (const p of cells.get(i * 65536 + j) ?? []) if (Math.hypot(p.x - x, p.z - z) <= r) yield p;
    },
  };
}

/** Index the edges by row. A single shore can run the length of the map. */
export function areas() {
  const rows = new Map<number, Map<number[], number[]>>();
  return {
    *add(ring: number[]) {
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const a = cell(-ring[i + 1] / 2), b = cell(-ring[j + 1] / 2);
        for (let k = Math.min(a, b); k <= Math.max(a, b); k++) {
          let row = rows.get(k);
          if (!row) rows.set(k, row = new Map());
          const list = row.get(ring);
          if (list) list.push(i, j); else row.set(ring, [i, j]);
        }
        if (i % 512 === 510) yield;
      }
    },
    has(x: number, z: number) {
      const u = x * 2, v = -z * 2;
      for (const [ring, edges] of rows.get(cell(z)) ?? []) {
        let inside = false;
        for (let k = 0; k < edges.length; k += 2) {
          const i = edges[k], j = edges[k + 1], a = ring[i + 1], b = ring[j + 1];
          if (a > v !== b > v && u < ring[i] + (ring[j] - ring[i]) * (v - a) / (b - a)) inside = !inside;
        }
        if (inside) return true;
      }
      return false;
    },
  };
}

/** How far the first look reaches: what is listed, the next crossings, the 40 m around them, and 60 m to walk meanwhile. */
export const AROUND = 156 + 64 + 40 + 60;
/** The same crossing gets the same estimates whichever way someone comes to it. */
function seed(x: number, z: number, salt: number) {
  let n = Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663) ^ Math.imul(salt, 83492791);
  n = Math.imul(n ^ n >>> 16, 0x45d9f3b);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
}

/** How often a spot gets something, and how often each kind, by street. The spacing and most shares follow Jetpack City. Planters get less, because they are the rarest kind on every map so far. */
const STREETS = {
  shops: { chance: 0.62, hydrant: 1, bin: 2, bench: 2, planter: 1, wallace: 0 },
  wide: { chance: 0.3, hydrant: 2, bin: 2, bench: 1.5, planter: 0, wallace: 0 },
  homes: { chance: 0.12, hydrant: 3, bin: 1, bench: 1, planter: 0, wallace: 0 },
};
/** The least room between two estimates of one kind, in meters. */
const APART = { hydrant: 40, bin: 16, bench: 9, planter: 8, wallace: 8 };

/** Like the lamps, these are typical. Try a spot every 5.2 m along both sides of each street, up to 25 m from the crossing. `free` leaves out kinds that the map already has nearby. */
function estimates(c: Corner, street: keyof typeof STREETS, free: (kind: Kind, x: number, z: number) => boolean) {
  const { x, z, half, arms } = c, share = STREETS[street], out: Item[] = [];
  if (arms.some((a) => ramp(a.width))) return out;
  arms.sort((a, b) => Math.atan2(a.dz, a.dx) - Math.atan2(b.dz, b.dx) || a.width - b.width);
  for (const [i, { dx, dz, width }] of arms.entries()) for (const side of [-1, 1]) for (let n = 0; n < 4; n++) {
    const roll = (k: number) => seed(x, z, ((i * 2 + (side + 1) / 2) * 4 + n) * 4 + k);
    const along = half + 7 + n * 5.2 + roll(0) * 2.4;
    if (along > 24 || roll(1) >= share.chance) continue;
    const at = (kind: Kind) => { const across = side * (width / 2 + (kind === "bench" ? 0.75 : 0.62)); return { x: x + along * dx - across * dz, z: z + along * dz + across * dx }; };
    const can = kinds.filter((k) => share[k] && free(k, at(k).x, at(k).z));
    let left = roll(2) * can.reduce((sum, k) => sum + share[k], 0);
    const kind = can.find((k) => (left -= share[k]) < 0);
    if (kind) out.push({ ...at(kind), turn: Math.atan2(-side * dz, side * dx), kind, shape: kind, rank: roll(3), corner: c });
  }
  return out;
}

/** Crosswalks run from 1 to 4 m beyond the widest street, with a stop line at 5.6 m. */
export function nearCrossing(c: Corner, x: number, z: number) {
  const u = x - c.x, v = z - c.z;
  return c.arms.some(({ dx, dz, width }) => Math.abs(u * dx + v * dz) < c.half + 5.6 && Math.abs(u * dz - v * dx) < width / 2 + 2);
}

/** People walk along the middle of the drawn sidewalk, 3.5 m from the curb of a main street and 2 m from others, and along the middle of a mapped walking street. Says whether something this wide is in their way. */
export function inWalkway(x: number, z: number, r: number, roads: Roads, paths?: Lanes) {
  for (const [net, walk] of [[roads, false], [paths?.net, true]] as const) for (const p of net?.near(x, z, 14) ?? []) {
    if (p.long < 6 || (walk ? p.road >= paths!.walks || p.width < 1 : p.width >= 16)) continue;
    const u = x - p.ax, v = z - p.az, along = u * p.dx + v * p.dz;
    if (along < -1 || along > p.long + 1) continue;
    const off = Math.abs(u * p.dz - v * p.dx), main = p.width >= 9;
    if (walk ? off < r + Math.hypot(Math.min(1.35, p.width / 2), 0.5) : Math.abs(off - p.width / 2 - (main ? 3.5 : 2)) < r + (main ? 1.44 : 0.8)) return true;
  }
  return false;
}

/** Reserve spots before drawing any. A higher priority neighbor wins even while it is out of sight. */
export function furniturePlan(file: FurnitureFile, roads: Roads, spot: Spot, land: Land, shops: Shop[], country: boolean) {
  const items = grid<Item>(), doors = grid<Point>(), crossings = grid<Corner>(), park = areas(), water = areas(), shore = areas(), islands = areas();
  const coastal = !land.inland && land.land.length > 0, made = new Set<number>();
  /** Read what is around `from` first, so the nearest things don't wait for a whole city. A second call without it reads the rest. */
  let first: ((x: number, z: number) => boolean) | undefined, start: Point | undefined;
  function* index(from?: Point) {
    const before = first, inside = from && ((x: number, z: number) => Math.abs(x - from.x) <= AROUND && Math.abs(z - from.z) <= AROUND);
    const now = (x: number, z: number) => (inside ? inside(x, z) : !before?.(x, z));
    // The same numbers as `spot`, without making a pair for each of 20,000 rows.
    const [x0, z0] = spot([0, 0]), [x1, z1] = spot([1, 1]), east = (b: number) => x0 + b * (x1 - x0), south = (a: number) => z0 + a * (z1 - z0);
    let n = 0, work = 0;
    for (const kind of kinds) for (const [, a, b, facing, back] of file.spots[kind] ?? []) {
      n++;
      if (now(east(b), south(a))) {
        const [x, z] = spot([a, b]);
        items.add({ x, z, kind, shape: back === 0 ? "seat" : kind, turn: facing == null ? undefined : -facing * Math.PI / 180, rank: -1, order: n - 1 });
        work += 16;
      }
      if (++work >= 512) { work = 0; yield; }
    }
    if (!country && file.fill.length) {
      for (const { at: [a, b] } of shops) {
        if (now(east(b), south(a))) { const [x, z] = spot([a, b]); doors.add({ x, z }); work += 16; }
        if (++work >= 512) { work = 0; yield; }
      }
      // An area belongs to the first call when any of it can matter there.
      const touches = (ring: number[], p: Point) => {
        let w = Infinity, e = -Infinity, s = Infinity, n = -Infinity;
        for (let i = 0; i < ring.length; i += 2) { w = Math.min(w, ring[i]); e = Math.max(e, ring[i]); s = Math.min(s, ring[i + 1]); n = Math.max(n, ring[i + 1]); }
        return w / 2 <= p.x + AROUND && e / 2 >= p.x - AROUND && s / 2 <= -p.z + AROUND && n / 2 >= -p.z - AROUND;
      };
      for (const [area, rings] of [[park, land.green], [water, land.water], [shore, coastal ? land.land : []], [islands, land.islands]] as const)
        for (const ring of rings) {
          if (from ? touches(ring, from) : !start || !touches(ring, start)) { yield* area.add(ring); work += ring.length * 8; }
          work += ring.length / 2;
          if (work >= 512) { work = 0; yield; }
        }
    }
    first = inside; start = from;
  }
  function free(kind: Kind, x: number, z: number) {
    if (!file.fill.includes(kind)) return false;
    for (const p of items.near(x, z, 40)) if (!p.corner && p.kind === kind) return false;
    return true;
  }
  /** Include the next crossing beyond sight, so it can win a spot before anyone walks there. */
  function* prepare(cx: number, cz: number, reach: number) {
    if (country || !file.fill.length) return;
    const r = reach + 64;
    for (let i = cell(cx - r); i <= cell(cx + r); i++) for (let j = cell(cz - r); j <= cell(cz + r); j++) {
      const square = i * 65536 + j;
      if (made.has(square)) continue;
      // Count shared ends as streets.ts does. Two arms alone can just be a bend.
      const ends = new Map<number, Corner>();
      for (const p of roads.near(i * 48 + 24, j * 48 + 24, 24)) for (const side of [1, -1]) {
        const x = side === 1 ? p.ax : Math.round((p.ax + p.dx * p.long) * 2) / 2, z = side === 1 ? p.az : Math.round((p.az + p.dz * p.long) * 2) / 2;
        if (cell(x) !== i || cell(z) !== j) continue;
        const key = x * 131072 + z * 2;
        let c = ends.get(key);
        if (!c) ends.set(key, c = { x, z, half: 0, arms: [] });
        c.half = Math.max(c.half, p.width / 2);
        c.arms.push({ dx: p.dx * side || 0, dz: p.dz * side || 0, width: p.width });
      }
      for (const c of ends.values()) if (c.arms.length >= 3) {
        crossings.add(c);
        const street = !doors.near(c.x, c.z, 30).next().done ? "shops" : c.half >= 4.5 ? "wide" : "homes";
        for (const p of estimates(c, street, free)) items.add(p);
      }
      made.add(square);
      yield;
    }
  }
  function allowed(x: number, z: number) {
    if (Math.max(Math.abs(x), Math.abs(z)) > land.reach || park.has(x, z) || ((water.has(x, z) || (coastal && !shore.has(x, z))) && !islands.has(x, z))) return false;
    if (!doors.near(x, z, 1.5).next().done) return false;
    for (const c of crossings.near(x, z, 18)) if (nearCrossing(c, x, z)) return false;
    return true;
  }
  function wanted(item: Item) {
    if (!item.corner) return true;
    for (const p of items.near(item.x, item.z, 40)) {
      if (p === item) continue;
      const d = distance(p, item);
      if (!p.corner && d < (item.kind === p.kind ? 40 : 2)) return false;
      if (p.corner && d < (item.kind === p.kind ? APART[p.kind] : 2) && (p.rank < item.rank || (p.rank === item.rank && (p.x < item.x || (p.x === item.x && p.z < item.z))))) return false;
    }
    return true;
  }
  function moved(item: Item, x: number, z: number) {
    for (const p of items.near(x, z, item.corner ? 40 : 2)) {
      if (p === item || (!item.corner && p.corner)) continue;
      const gap = item.corner && p.kind === item.kind ? (p.corner ? APART[p.kind] : 40) : (p.kind === "bench" || item.kind === "bench" ? 1.8 : 0.85);
      const d = Math.hypot(p.x - x, p.z - z);
      // Two neighbors may both have to dodge posts. Leave each half the spare room.
      if (d < gap || (p.corner && d * 2 < gap + distance(p, item))) return false;
    }
    return true;
  }
  return { index, prepare, near: items.near, wanted, allowed, moved };
}

/** The front is -z before rotation. In a square the nearest street may be several blocks away. */
export function* facing(x: number, z: number, roads: Roads, paths?: Roads) {
  let best = Infinity, turn = 0, n = 0;
  for (let r = 24; ; r *= 4) {
    for (const net of [roads, paths]) if (net) for (const p of r > 384 ? net.pieces : net.near(x, z, r)) {
      const along = Math.max(0, Math.min(p.long, (x - p.ax) * p.dx + (z - p.az) * p.dz));
      const dx = x - p.ax - along * p.dx, dz = z - p.az - along * p.dz, d = Math.hypot(dx, dz);
      if (d < best || (d === best && Math.atan2(dx, dz) < turn)) { best = d; turn = Math.atan2(dx, dz); }
      if (++n % 256 === 0) yield;
    }
    if (best <= r || r > 384) return turn;
  }
}

/** Stand-ins for the shape: a bench is three circles in a row. */
const feet = (kind: Kind, x: number, z: number, turn: number) => (kind === "bench" ? [-0.6, 0, 0.6] : [0]).map((s) => ({ x: x + s * Math.cos(turn), z: z - s * Math.sin(turn) }));

function* turnOf(item: Item, roads: Roads, paths?: Roads) {
  return item.turn ??= item.kind === "bench" || item.kind === "hydrant" ? yield* facing(item.x, item.z, roads, paths) : 0;
}

/** Some things are drawn on top of each other on the map. The first one in the file keeps its spot. */
function* taken(item: Item, turn: number, roads: Roads, plan: ReturnType<typeof furniturePlan>, paths?: Roads) {
  if (item.order === undefined) return false;
  const mine = feet(item.kind, item.x, item.z, turn);
  for (const p of plan.near(item.x, item.z, 2)) {
    if (p.order === undefined || p.order >= item.order) continue;
    const room = radius[item.kind] + radius[p.kind], theirs = feet(p.kind, p.x, p.z, yield* turnOf(p, roads, paths));
    if (mine.some((a) => theirs.some((b) => distance(a, b) < room - 0.04))) return true;
  }
  return false;
}

/** Try the recorded spot first, then the nearest free ground up to three meters away. Something on the map that only stands in people's way moves up to 1.5 m, or stays. An estimate never stands in their way. */
export function* placeItem(item: Item, world: World, roads: Roads, things: ReturnType<typeof thingsOf>, plan: ReturnType<typeof furniturePlan>, paths?: Lanes): Generator<void, Placed | null> {
  const { kind, corner, shape } = item, bench = kind === "bench", r = radius[kind], tall = height[shape];
  const turn = yield* turnOf(item, roads, paths?.net), blocked = yield* taken(item, turn, roads, plan, paths?.net), dx = Math.cos(turn), dz = -Math.sin(turn);
  const pieces = roads.near(item.x, item.z, 16), lanes = paths?.net.near(item.x, item.z, 14);
  const fits = (x: number, z: number) => {
    const y = world.ground(x, z);
    if (world.bridge(x, Infinity, z) >= y || !things.clear(x, z, 0, true)) return false;
    let edge = Infinity, most = 0;
    for (const p of pieces) {
      const off = roads.away(p, x, z) - p.width / 2;
      if (corner && ramp(p.width) && off < 4) return false;
      if (off < edge) { edge = off; most = p.width >= 9 ? 2 : 1.2; }
    }
    if (edge < r || (corner && (edge + r > most || !plan.allowed(x, z)))) return false;
    if (lanes && paths) for (const p of lanes) if (paths.net.away(p, x, z) - p.width / 2 < Math.max(0.3, r)) return false;
    return !world.push({ x, y, z }, r + (corner ? 1.5 : 0), 2);
  };
  const settle = (x: number, z: number): Placed | null => {
    if (!fits(x, z) || (bench && (!fits(x - dx * 0.72, z - dz * 0.72) || !fits(x + dx * 0.72, z + dz * 0.72)))) return null;
    const y = world.ground(x, z), end = bench ? 0.875 : r, left = world.ground(x - end * dx, z - end * dz), right = world.ground(x + end * dx, z + end * dz);
    const rise = right - left, slope = Math.abs(world.ground(x - r * dz, z + r * dx) - world.ground(x + r * dz, z - r * dx));
    if (Math.abs(rise) > (bench ? 0.25 : 0.1) || slope > 0.1 || Math.abs((left + right) / 2 - y) > 0.05) return null;
    return { x, y, z, turn, tilt: bench ? Math.atan(rise / 1.75) : 0, posts: feet(kind, x, z, turn).map((p) => ({ ...p, r, tall })) };
  };
  let spare: Placed | null = null, far = 6;
  for (let step = 0; step <= far; step++) for (let i = 0; i < (step ? corner ? 2 : 12 : 1); i++) {
    if (step && i % 4 === 0) yield;
    if (!step && blocked) continue;
    // A guessed spot can slide along its own curb, never across the sidewalk.
    const a = i * Math.PI / (corner ? 1 : 6) - turn, x = item.x + step * 0.5 * Math.cos(a), z = item.z + step * 0.5 * Math.sin(a);
    if (corner && Math.hypot(x - corner.x, z - corner.z) > 25) continue;
    if (step && !plan.moved(item, x, z)) continue;
    const at = settle(x, z);
    if (!at) continue;
    if (!at.posts.some((p) => inWalkway(p.x, p.z, r, roads, paths))) return at;
    if (corner) continue;
    spare ??= at;
    if (!step) far = 3;
  }
  return spare;
}
