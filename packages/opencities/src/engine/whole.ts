// Houses that stand on the line where one map takes over from the next. Often only one of the two maps has such a house, so cut at the line it would stand open. These are drawn whole, by the map that has them.
//
// `place.mjs` finds them for every place that another one touches and lists them in `whole.json`. The viewer turns that list into a small picture of how far each spot near them is from their walls, which `beside.ts` reads while it draws.

import { type Area, drawerOf, maskGrid } from "./area-window.ts";

type Spot = [x: number, z: number];
/** The outlines of each map's houses that are drawn whole, by the map's id. Corners are in half meters east and north of the middle of the open map, like everywhere in `scene.json`. */
export type Whole = { [id: string]: number[][] };
/** Where the other maps are, in meters east and south of the open one. */
export const boxesOf = ([own, ...near]: Area[]) => { const wide = 111320 * Math.cos((own.center[0] * Math.PI) / 180); return near.map((a) => ({ x: (a.center[1] - own.center[1]) * wide, z: (own.center[0] - a.center[0]) * 111320, reach: a.reach })); };

/** A house stays cut when the map across the line has buildings on at least this much of what lies there. Then it's usually the same house, and the two halves meet. */
const TAKEN = 0.3;
/** Nothing wider than this is a house, in meters. */
const WIDEST = 400;

const holds = (ring: Spot[], x: number, z: number) => {
  let is = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, az] = ring[i], [bx, bz] = ring[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) is = !is; }
  return is;
};
const boxOf = (rings: Spot[][]) => { const box = [Infinity, Infinity, -Infinity, -Infinity]; for (const r of rings) for (const [x, z] of r) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z); } return box; };

/** Which houses on a line are drawn whole. `areas` starts with the open map, and `houses` has the outlines of each map's buildings in the same order, each building as one or more rings, in half meters from the middle of its own map. */
export function wholeOf(areas: Area[], houses: number[][][][]): Whole {
  const own = areas[0], wide = 111320 * Math.cos((own.center[0] * Math.PI) / 180), boxes = boxesOf(areas), { x0, z0, dx, dz, cols, rows } = maskGrid(own.center, boxes);
  const known = new Int16Array(cols * rows).fill(-1);
  /** Who draws the middle of a square of the viewer's mask. The viewer blends these, so the line that people see runs between them. */
  const who = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= cols || j >= rows) return 0;
    const k = j * cols + i;
    return known[k] >= 0 ? known[k] : (known[k] = drawerOf(areas, [own.center[0] - (z0 + (j + 0.5) * dz) / 111320, own.center[1] + (x0 + (i + 0.5) * dx) / wide]));
  };
  /** The map that draws a spot, as the mask blends it. */
  const drawer = (x: number, z: number) => {
    const u = (x - x0) / dx - 0.5, v = (z - z0) / dz - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, share = new Map<number, number>();
    for (const [w, part] of [[who(i, j), (1 - a) * (1 - b)], [who(i + 1, j), a * (1 - b)], [who(i, j + 1), (1 - a) * b], [who(i + 1, j + 1), a * b]]) share.set(w, (share.get(w) ?? 0) + part);
    for (const [w, part] of share) if (w && part > 0.5) return w;
    return 0;
  };
  type House = { rings: Spot[][]; box: number[] };
  // A map's own meters east are a little longer or shorter than the open map's, because it lies further north or south.
  const all: House[][] = areas.map((a, k) => {
    const at = k ? boxes[k - 1] : { x: 0, z: 0 }, wider = Math.cos((own.center[0] * Math.PI) / 180) / Math.cos((a.center[0] * Math.PI) / 180);
    return (houses[k] ?? []).map((rings) => { const list = rings.map((r) => Array.from({ length: r.length >> 1 }, (_, i): Spot => [at.x + (r[i * 2] / 2) * wider, at.z - r[i * 2 + 1] / 2])); return { rings: list, box: boxOf(list) }; });
  });
  const near = new Map<string, House[]>(), CELL = 100;
  all.forEach((list, k) => { for (const h of list) if (h.box[2] - h.box[0] < 2000) for (let i = Math.floor(h.box[0] / CELL); i <= h.box[2] / CELL; i++) for (let j = Math.floor(h.box[1] / CELL); j <= h.box[3] / CELL; j++) { const key = `${k} ${i} ${j}`, l = near.get(key); if (l) l.push(h); else near.set(key, [h]); } });
  const out: Whole = {};
  all.forEach((list, k) => {
    for (const { rings, box: [a, b, c, d] } of list) {
      if (!(c - a <= WIDEST && d - b <= WIDEST)) continue;
      // Nearly all buildings are far from any line.
      const seen = new Set<number>();
      for (let j = Math.floor((b - z0) / dz - 0.5); j <= Math.floor((d - z0) / dz - 0.5) + 1; j++) for (let i = Math.floor((a - x0) / dx - 0.5); i <= Math.floor((c - x0) / dx - 0.5) + 1; i++) seen.add(who(i, j));
      if (seen.size < 2 || !seen.has(k)) continue;
      const step = Math.max(0.5, Math.sqrt(((c - a) * (d - b)) / 100));
      let mine = 0, across = 0, taken = 0;
      for (let z = b + step / 2; z < d; z += step) for (let x = a + step / 2; x < c; x += step) {
        if (!rings.some((r) => holds(r, x, z))) continue;
        const w = drawer(x, z);
        if (w === k) { mine++; continue; }
        across++;
        if (near.get(`${w} ${Math.floor(x / CELL)} ${Math.floor(z / CELL)}`)?.some((h) => h.rings.some((r) => holds(r, x, z)))) taken++;
      }
      if (mine && across && taken < across * TAKEN) (out[areas[k].id] ??= []).push(...rings.map((r) => r.flatMap(([x, z]) => [Math.round(x * 2) + 0, Math.round(-z * 2) + 0])));
    }
  });
  return out;
}

/** How many meters the picture tells apart on each side of a wall, and how far outside its walls a house still counts, so its walls and eaves are never cut. */
const SPAN = 4, OUT = 0.35;
/** How far apart the dots of the picture are, in meters. */
const DOT = 1.4;
export type Tiles = { /** Dots from one side of a square to the other. */ dots: number; /** Which squares of the mask have a tile, by their place in it. */ at: Map<number, number>; /** Four numbers for each dot of a tile: how deep it is in a house of the neighbor in the first, second or third place, and of the open map. 128 is the wall. */ of: (slots: number[]) => Uint8Array };
/** How far each spot near these houses is from their walls, in tiles as large as a square of the mask. `ids` are the maps in the order of the mask's numbers. It rests now and then, so nothing else has to wait. */
export async function tilesFor(whole: Whole, ids: string[], { x0, z0, dx, dz, cols, rows }: ReturnType<typeof maskGrid>, rest: () => Promise<void> = async () => {}): Promise<Tiles> {
  const dots = Math.min(64, Math.max(8, Math.ceil(Math.max(dx, dz) / DOT))), side = dots + 1, one = dx / dots, two = dz / dots, at = new Map<number, number>(), tiles: { who: number; near: Uint8Array }[][] = [], out = SPAN + OUT;
  let since = performance.now();
  for (const [who, id] of ids.entries()) for (const flat of whole[id] ?? []) {
    if (performance.now() - since > 6) { await rest(); since = performance.now(); }
    const ring = Array.from({ length: flat.length >> 1 }, (_, i): Spot => [flat[i * 2] / 2, -flat[i * 2 + 1] / 2]), [a, b, c, d] = boxOf([ring]);
    // The dots around this house, counted from the corner of the mask, and how far each is from the nearest wall.
    const p0 = Math.max(0, Math.ceil((a - out - x0) / one)), p1 = Math.min(cols * dots, Math.floor((c + out - x0) / one)), q0 = Math.max(0, Math.ceil((b - out - z0) / two)), q1 = Math.min(rows * dots, Math.floor((d + out - z0) / two)), across = p1 - p0 + 1;
    if (across < 1 || q1 < q0) continue;
    const far = new Float32Array(across * (q1 - q0 + 1)).fill(out);
    for (let m = 0, l = ring.length - 1; m < ring.length; l = m++) {
      const [ax, az] = ring[l], [bx, bz] = ring[m], ex = bx - ax, ez = bz - az, long = ex * ex + ez * ez || 1;
      for (let q = Math.max(q0, Math.ceil((Math.min(az, bz) - out - z0) / two)); q <= Math.min(q1, Math.floor((Math.max(az, bz) + out - z0) / two)); q++) for (let p = Math.max(p0, Math.ceil((Math.min(ax, bx) - out - x0) / one)); p <= Math.min(p1, Math.floor((Math.max(ax, bx) + out - x0) / one)); p++) {
        const x = x0 + p * one, z = z0 + q * two, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / long)), k = (q - q0) * across + p - p0;
        far[k] = Math.min(far[k], Math.hypot(ax + t * ex - x, az + t * ez - z));
      }
    }
    for (let q = q0; q <= q1; q++) {
      const z = z0 + q * two, turns = ring.flatMap(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length]; return az > z !== bz > z ? [((bx - ax) * (z - az)) / (bz - az) + ax] : []; }).sort((m, n) => m - n);
      let n = 0;
      for (let p = p0; p <= p1; p++) {
        while (n < turns.length && turns[n] < x0 + p * one) n++;
        const k = (q - q0) * across + p - p0, deep = Math.round(Math.max(0, Math.min(1, 0.5 + ((n % 2 ? far[k] : -far[k]) + OUT) / SPAN / 2)) * 255);
        if (!deep) continue;
        // A dot on the side of a tile belongs to both.
        for (const j of q % dots ? [Math.floor(q / dots)] : [q / dots - 1, q / dots]) for (const i of p % dots ? [Math.floor(p / dots)] : [p / dots - 1, p / dots]) {
          if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
          const key = j * cols + i;
          let nth = at.get(key);
          if (nth === undefined) { at.set(key, (nth = tiles.length)); tiles.push([]); }
          let own = tiles[nth].find((o) => o.who === who);
          if (!own) tiles[nth].push((own = { who, near: new Uint8Array(side * side) }));
          const to = (q - j * dots) * side + p - i * dots;
          own.near[to] = Math.max(own.near[to], deep);
        }
      }
    }
  }
  return {
    dots, at,
    of(slots) {
      const all = new Uint8Array(tiles.length * side * side * 4);
      tiles.forEach((list, n) => { for (const { who, near } of list) { const to = who ? slots[who - 1] : 3; if (to >= 0) near.forEach((v, k) => { all[(n * side * side + k) * 4 + to] = v; }); } });
      return all;
    },
  };
}
