import * as THREE from "three";
import type { SceneData } from "./build.ts";
import { CONTRIBUTED, flatten } from "./data.ts";
import { pairs, rollOf } from "./facades.ts";
import { ROOF, type Part, setBack } from "./parts.ts";

/** A rule in a place's houses.json. The first one that fits a building wins. `area` is a ring of [latitude, longitude], `height` in meters, `size` the footprint in square meters, and `share` how many of the buildings that fit get the style. `skip` leaves them as they are. */
export type HouseRule = { style?: string; skip?: true; area?: [lat: number, lon: number][]; height?: [number, number]; size?: [number, number]; share?: number; source?: string; checked?: string };
export type Houses = { about?: string; rules: HouseRule[] };
/** One dressed section: its group, which of the group's sections it is, the side with the front door, the sides that no neighbor touches (one bit each), how far the road is from the door in decimeters, whether a shop is on the street, and how deep the covered walkway is in decimeters. */
export type Mark = [group: number, nth: number, front: number, free: number, gap: number, shop: 0 | 1, walk: number];
export type Marks = { [style: string]: Mark[] };

type HouseStyle = {
  /** Usual colors of the walls. A color that someone recorded stays. */
  walls: string[]; roofs: string[];
  /** `street` turns the gable to the street and `along` runs the ridge beside it. */
  roof: "flat" | "street" | "along";
  /** How steep the roof is, as rise over run, and the most it rises in meters. */
  pitch: number; most: number;
  /** How deep the covered walkway at the front is, in meters. */
  walk?: number;
  /** Whether it shows on every free side, or only toward the street. */
  around?: true;
};

/** The catalog. A new style needs an entry here and its front in house-fronts.ts. Every color and proportion is typical of the style, not recorded for one house. */
export const HOUSES: { [name: string]: HouseStyle } = {
  brownstone: { walls: ["#80604f", "#77594a", "#8c6c5a", "#94765f", "#7b5e50", "#93594a", "#86513f", "#a8937b"], roofs: ["#5b5753", "#6b6762", "#4f4c4a"], roof: "flat", pitch: 0, most: 0 },
  "half-timbered": { walls: ["#efe6d2", "#f3ecdd", "#e9d9b8", "#e5cda3", "#ecd9c6", "#dfc3a0", "#e2dcc8", "#d9b48c"], roofs: ["#8d4f38", "#7f4631", "#95583f", "#74452f"], roof: "street", pitch: 1.05, most: 6, around: true },
  shophouse: { walls: ["#e9dfc9", "#a9c8c4", "#e7c9a0", "#d9a9a0", "#b9cda8", "#efe9da", "#c5d3df", "#e3bb7e", "#d7c1d1", "#8fb5b0"], roofs: ["#a5654c", "#9a5a43", "#b0725a", "#8d5540"], roof: "along", pitch: 0.5, most: 2.6, walk: 2.2 },
};

/** Kinds of building that may be an ordinary house. Anything else, such as a church, a school or an office, keeps its own look. */
const ORDINARY = new Set(["apartments", "residential", "house", "detached", "semidetached_house", "terrace", "retail", "commercial", "hotel", "guest_house", "hostel", "restaurant", "cafe", "fast_food", "bar", "pub", "bank", "yes", "shop", "service"]);
/** The most walls that one bit each can describe. */
const SIDES = 30;

type Facts = { [id: string]: { use?: string; wikidata?: string } };
type Known = { facts?: Facts; shops?: [lat: number, lon: number][]; keep?: Set<string> };

const inside = (x: number, y: number, ring: THREE.Vector2[]) => {
  let on = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) on = !on; }
  return on;
};

/** Finds things near a spot without looking at the whole map. */
class Nearby<T> {
  private cells = new Map<string, T[]>(); private size: number;
  constructor(size: number) { this.size = size; }
  add(x0: number, y0: number, x1: number, y1: number, thing: T) {
    const s = this.size;
    for (let i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) for (let j = Math.floor(y0 / s); j <= Math.floor(y1 / s); j++) { const k = `${i},${j}`, own = this.cells.get(k); if (own) own.push(thing); else this.cells.set(k, [thing]); }
  }
  at(x: number, y: number) { return this.cells.get(`${Math.floor(x / this.size)},${Math.floor(y / this.size)}`) ?? []; }
}
type Shape = { ring: THREE.Vector2[]; top: number; group: number };
type Way = { x0: number; y0: number; x1: number; y1: number; half: number };

/** Which way the longest wall runs, and the size of the outline along and across it. */
function lie(ring: THREE.Vector2[]) {
  let long = 0, x = 1, y = 0;
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = a.distanceTo(b); if (l > long) { long = l; x = (b.x - a.x) / l; y = (b.y - a.y) / l; } });
  const span = (dx: number, dy: number) => { let lo = Infinity, hi = -Infinity; for (const p of ring) { const d = p.x * dx + p.y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); } return hi - lo; };
  return { x, y, length: span(x, y), width: span(-y, x) };
}

/** Gives the buildings of a place its local house styles. It runs when the site makes the place's files, so the map itself never changes. `numbers` are the buildings' own numbers, which pick their colors. */
export function styleHouses(data: SceneData, center: [number, number], { rules }: Houses, numbers: number[], known: Known = {}) {
  const flat = flatten(center), marks = new Map<number, [string, Mark[]]>(), whole: Part[] = [], split: Part[] = [], repaint = new Map<Part, Part>(), taken = new Set<number>(), gone = new Set<Part>();
  const plans = rules.map((r) => ({ ...r, ring: r.area?.map((p) => { const [x, y] = flat(p); return new THREE.Vector2(x / 2, y / 2); }) }));
  const shapes = new Nearby<Shape>(24), ways = new Nearby<Way>(40), shops = new Nearby<{ x: number; y: number }>(24);
  const place = (own: Shape) => { let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]; for (const { x, y } of own.ring) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } shapes.add(x0, y0, x1, y1, own); };
  const houses = data.buildings.map(([, height, ...ring], i) => ({ ring: pairs(ring), top: height / 2, group: -1 - i }));
  houses.forEach(place);
  const groups = new Map<number, Part[]>();
  for (const p of data.parts ?? []) { const g = groups.get(p[8]); if (g) g.push(p); else groups.set(p[8], [p]); }
  const sections = new Map((data.parts ?? []).map((p) => [p, { ring: pairs(p.slice(10) as number[]), top: (p[0] - p[3]) / 2, group: p[8] }]));
  for (const [p, own] of sections) if (p[1] < 8) place(own);
  // A house looks for its street within 30 m.
  for (const [width, ...line] of data.roads) for (let i = 0; i + 3 < line.length; i += 2) {
    const [x0, y0, x1, y1] = line.slice(i, i + 4).map((v) => v / 2);
    ways.add(Math.min(x0, x1) - 30, Math.min(y0, y1) - 30, Math.max(x0, x1) + 30, Math.max(y0, y1) + 30, { x0, y0, x1, y1, half: width / 2 });
  }
  for (const at of known.shops ?? []) { const [x, y] = flat(at).map((v) => v / 2); shops.add(x - 3, y - 3, x + 3, y + 3, { x, y }); }

  const styleFor = (id: string | 0, number: number, ring: THREE.Vector2[], height: number) => {
    const fact = id ? known.facts?.[id] : undefined;
    if (id && known.keep?.has(id) || fact?.wikidata || (fact?.use && !ORDINARY.has(fact.use))) return;
    const size = Math.abs(THREE.ShapeUtils.area(ring)), mid = ring.reduce((m, p) => m.add(p), new THREE.Vector2()).divideScalar(ring.length);
    const rule = plans.find((r, i) => (!r.height || (height >= r.height[0] && height <= r.height[1])) && (!r.size || (size >= r.size[0] && size <= r.size[1])) && (!r.ring || inside(mid.x, mid.y, r.ring)) && (r.share === undefined || rollOf(number, 211 + i) < r.share));
    return rule?.skip ? undefined : rule?.style;
  };
  /** The front door's side, the free sides and what is in front of them. */
  const look = (ring: THREE.Vector2[], eaves: number, group: number, around = false) => {
    let front = -1, free = 0, gap = 0, best = Infinity;
    const n = ring.length;
    if (n > SIDES) return;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n], len = a.distanceTo(b);
      if (len < 0.5) continue;
      const nx = (b.y - a.y) / len, ny = (a.x - b.x) / len, at = (t: number, out: number) => [a.x + (b.x - a.x) * t + nx * out, a.y + (b.y - a.y) * t + ny * out] as const;
      const shut = [0.2, 0.5, 0.8].filter((t) => { const [x, y] = at(t, 0.8); return shapes.at(x, y).some((s) => s.ring !== ring && (s.group !== group || s.top > eaves - 1) && s.top > 3 && inside(x, y, s.ring)); }).length;
      if (shut > 1) continue;
      free += 2 ** i;
      if (len < 2.8) continue;
      const [x, y] = at(0.5, 0);
      for (const w of ways.at(x, y)) {
        const dx = w.x1 - w.x0, dy = w.y1 - w.y0, t = Math.max(0, Math.min(1, ((x - w.x0) * dx + (y - w.y0) * dy) / (dx * dx + dy * dy || 1))), ox = w.x0 + dx * t - x, oy = w.y0 + dy * t - y, away = Math.hypot(ox, oy);
        if (ox * nx + oy * ny < 0.75 * away) continue;
        // A corner house has its door on the narrow side, unless that is much farther from a street.
        const score = away - w.half + len * 0.25;
        if (away - w.half < 28 && score < best) { best = score; front = i; gap = away - w.half; }
      }
    }
    // A back wing has no door side, but the timber goes on around it.
    if (front < 0) return around && free ? { front, free, gap: 0, shop: 0 as 0 | 1, len: 0 } : undefined;
    const a = ring[front], b = ring[(front + 1) % n], len = a.distanceTo(b), nx = (b.y - a.y) / len, ny = (a.x - b.x) / len;
    // A shop on the street stands just inside this wall.
    const shop = shops.at((a.x + b.x) / 2, (a.y + b.y) / 2).some(({ x, y }) => { const along = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / len, out = (x - a.x) * nx + (y - a.y) * ny; return along > -0.5 && along < len + 0.5 && out > -9 && out < 2.5; });
    // Another building may stand between the house and the road.
    for (const out of [1.5, 3]) { const x = (a.x + b.x) / 2 + nx * out, y = (a.y + b.y) / 2 + ny * out; if (shapes.at(x, y).some((s) => s.group !== group && inside(x, y, s.ring))) gap = Math.min(gap, out - 1.5); }
    return { front, free, gap: Math.max(0, Math.min(250, Math.round(gap * 10))), shop: (shop ? 1 : 0) as 0 | 1, len };
  };

  const plain = (id: string | 0, height: number, outline: number[], number: number, own: Shape, group = 100_000 + number, painted = "", tiled = "") => {
    const { ring } = own, name = styleFor(id, number, ring, height), style = name ? HOUSES[name] : undefined, seen = style && look(ring, height, own.group);
    if (!name || !style || !seen) return;
    const pick = (list: string[], salt: number) => list[Math.floor(rollOf(number, salt) * list.length)], wall = painted || pick(style.walls, 31), tile = tiled || pick(style.roofs, 37), mark = [seen.front, seen.free, seen.gap, seen.shop] as const;
    // A ridge only fits an outline close to a rectangle.
    const { x, y, length, width } = lie(ring), area = Math.abs(THREE.ShapeUtils.area(ring)), fits = style.roof !== "flat" && area > length * width * 0.72 && Math.min(length, width) < 26;
    const a = ring[seen.front], b = ring[(seen.front + 1) % ring.length], beside = Math.abs((b.x - a.x) * x + (b.y - a.y) * y) > seen.len * 0.7, longer = length >= width;
    // The viewer runs the ridge along the longer side, unless `turn` is 1.
    const frontLong = beside === longer, turn = (style.roof === "street") === frontLong ? 1 : 0;
    const run = ((style.roof === "street") === beside ? length : width) / 2;
    const rise = fits ? Math.max(2, Math.round(2 * Math.min(style.most, style.pitch * run))) : 0, kind = fits ? ROOF.gable : 0;
    const top = Math.round(height * 2) + rise, set = style.walk && height > 5.5 && seen.len < 14 ? setBack(ring, ring.map((_, i) => i === seen.front), style.walk) : null;
    if (set && area / seen.len > 6) {
      // The upper floors reach over the walkway, and the ground floor stands back from the street.
      split.push([top, 7, kind, rise, turn, 4, wall, tile, group, id, ...outline] as Part, [7, 0, 0, 0, 0, 3, wall, "", group, id, ...set.flatMap((p) => [Math.round(p.x * 20) / 10, Math.round(p.y * 20) / 10])] as Part);
      marks.set(group, [name, [[group, 0, ...mark, Math.round(style.walk! * 10)]]]);
    } else {
      whole.push([top, 0, kind, rise, turn, 4, wall, tile, group, id, ...outline] as Part);
      marks.set(group, [name, [[group, 0, ...mark, 0]]]);
    }
    return true;
  };
  data.buildings.forEach(([id, height, ...outline], i) => { if (plain(id, height / 2, outline, numbers[i], houses[i])) taken.add(i); });

  for (const [group, list] of groups) {
    if (group >= CONTRIBUTED) continue;
    const id = list[0][9], tall = Math.max(...list.map((p) => p[0])) / 2, biggest = list.reduce((a, b) => (Math.abs(THREE.ShapeUtils.area(sections.get(b)!.ring)) > Math.abs(THREE.ShapeUtils.area(sections.get(a)!.ring)) ? b : a));
    const name = styleFor(id, group, sections.get(biggest)!.ring, tall), style = name ? HOUSES[name] : undefined;
    if (!name || !style) continue;
    // A single block with a flat top was never measured either, so it gets the style's own roof.
    const [only] = list;
    if (list.length === 1 && !only[1] && !only[2] && plain(id, tall, only.slice(10) as number[], group, sections.get(only)!, group, only[6], only[7])) { gone.add(only); continue; }
    // Measured sections keep their shape and roof, and only get the walls and the front.
    const own: Mark[] = [];
    list.forEach((p, nth) => {
      const s = sections.get(p)!, seen = p[1] < 2 && s.top > 3 && look(s.ring, s.top, group, style.around);
      if (!p[6] || p[5] !== 4) repaint.set(p, [p[0], p[1], p[2], p[3], p[4], 4, p[6] || style.walls[Math.floor(rollOf(group, 31) * style.walls.length)], ...p.slice(7)] as Part);
      if (seen) own.push([group, nth, seen.front, seen.free, seen.gap, seen.shop, 0]);
    });
    if (own.length) marks.set(group, [name, own]);
  }
  return { /** Which of the plain buildings have a style now. */ taken, /** The sections that were a whole building, which have one too. */ gone, /** They replace those, one section each. */ whole, /** Houses in more than one section. */ split, /** Measured sections with a new color. */ repaint, /** What to draw on them, by group. */ marks };
}
export type Styled = ReturnType<typeof styleHouses>;
