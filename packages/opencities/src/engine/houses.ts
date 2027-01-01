import * as THREE from "three";
import type { SceneData } from "./build.ts";
import { CONTRIBUTED, flatten } from "./data.ts";
import { pairs, rollOf } from "./facades.ts";
import { cubesOf, pergolas } from "./cubes.ts";
import { sidewalkWidth } from "./explore/sidewalk-width.ts";
import { ROOF, type Part, setBack } from "./parts.ts";

/** A rule in a place's houses.json. The first one that fits a building wins. `area` is a ring of [latitude, longitude], `height` in meters, `size` the footprint in square meters, and `share` how many of the buildings that fit get the style. `skip` leaves them as they are. `streets` are the names of the streets that the houses stand on, as road-facts.json has them. `buildings` are the map ids of single houses that a source describes, so they get the style even where Wikidata knows them. `facing` says for some of those which way the front looks, as a compass bearing. `walls` and `roofs` are local colors in place of the style's own. `years` are the first and last year that such a house was built, as the city's records in years.json have it: a building without a record never fits. `front` is what those records say its front is made of. */
export type HouseRule = { style?: string; skip?: true; area?: [lat: number, lon: number][]; streets?: string[]; buildings?: string[]; facing?: { [id: string]: number }; walls?: string[]; roofs?: string[]; years?: [number, number]; front?: string; height?: [number, number]; size?: [number, number]; share?: number; source?: string; checked?: string };
export type Houses = { about?: string; rules: HouseRule[] };
/** One dressed section: its group, which of the group's sections it is, the side with the front door, the sides that no neighbor touches (one bit each), how far the road is from the door in decimeters, whether a shop is on the street, and how deep the covered walkway is in decimeters. In a house of cubes the last number is how high the terrace in front of the door is. */
export type Mark = [group: number, nth: number, front: number, free: number, gap: number, shop: 0 | 1, walk: number];
export type Marks = { [style: string]: Mark[] };

type HouseStyle = {
  /** Usual colors of the walls. A color that someone recorded stays. */
  walls: string[]; roofs: string[];
  /** `street` turns the gable to the street and `along` runs the ridge beside it. `cubes` cuts the house into small rooms, some vaulted and some with a terrace on top. See cubes.ts. */
  roof: "flat" | "street" | "along" | "cubes";
  /** Uses besides ordinary homes and shops that have this look too, such as a hotel in old houses. */
  also?: string[];
  /** For `cubes`, how many of the narrow rooms have a barrel vault, from 0 to 1. */
  vaults?: number;
  /** For `cubes`, how many of the larger terraces have a pergola, and its usual colors. */
  shade?: { share: number; colors: string[] };
  /** How steep the roof is, as rise over run, and the most it rises in meters. */
  pitch: number; most: number;
  /** The recorded height goes to the ridge, so the roof is part of it. The walls stay at least this high, in meters. */
  within?: number;
  /** How deep the covered walkway at the front is, in meters. */
  walk?: number;
  /** An outline that is at most this many times longer than wide gets a roof whose four sides meet in one point, instead of a gable. */
  tent?: number;
  /** Whether it shows on every free side, or only toward the street. */
  around?: true;
  /** The front goes on along walls that stand back from it, such as the door beside a garage. */
  wings?: true;
  /** The walls between the beams are plaster, so a house keeps its look where the map records brick, stone or concrete. */
  plaster?: true;
  /** The usual width of one house in meters, for a style whose houses stand in rows. A longer outline is several houses in one, with a front on every street. */
  row?: number;
  /** The front goes on past a corner that the map has in the middle of a straight wall. Only for a style whose houses stand wall to wall, because each part gets a door of its own. */
  past?: true;
  /** A door and stairs only for a house with an outline of its own. The small houses that a wide map joins into one block get the walls, the roof and the timber around them, because nobody could find their doors. */
  alone?: true;
  /** Largest single house in square meters when a rule also covers larger blocks of joined houses. */
  single?: number;
};

/** What the map calls a small church. */
const CHAPELS = ["chapel", "church", "place_of_worship"];
/** The catalog. A new style needs an entry here and its front in fronts/, listed in house-fronts.ts. Every color and proportion is typical of the style, not recorded for one house. */
export const HOUSES: { [name: string]: HouseStyle } = {
  brownstone: { walls: ["#80604f", "#77594a", "#8c6c5a", "#94765f", "#7b5e50", "#93594a", "#86513f", "#a8937b"], roofs: ["#5b5753", "#6b6762", "#4f4c4a"], past: true, roof: "flat", pitch: 0, most: 0 },
  "half-timbered": { walls: ["#efe6d2", "#f3ecdd", "#e9d9b8", "#e5cda3", "#ecd9c6", "#dfc3a0", "#e2dcc8", "#d9b48c"], roofs: ["#8d4f38", "#7f4631", "#95583f", "#74452f"], roof: "street", pitch: 1.05, most: 6, around: true, plaster: true },
  shophouse: { walls: ["#e9dfc9", "#a9c8c4", "#e7c9a0", "#d9a9a0", "#b9cda8", "#efe9da", "#c5d3df", "#e3bb7e", "#d7c1d1", "#8fb5b0"], roofs: ["#a5654c", "#9a5a43", "#b0725a", "#8d5540"], roof: "along", pitch: 0.5, most: 2.6, walk: 2.2 },
  italianate: { walls: ["#d8cfb8", "#c9d2d4", "#e6dcc3", "#b7c4b1", "#cbb8a4", "#8fa3ad", "#efe9dc", "#c7a98e", "#a9b7a0", "#d9c08f"], roofs: ["#6b6863", "#77736c", "#5d5b58"], roof: "flat", pitch: 0, most: 0, row: 7.6 },
  stick: { walls: ["#cfd8d6", "#e2d3b2", "#a8b9a4", "#7f97a6", "#d9b9a0", "#efe6d0", "#b5a0a8", "#c4b27e", "#93a89a", "#d6dadb"], roofs: ["#6b6863", "#77736c", "#5d5b58"], roof: "flat", pitch: 0, most: 0, row: 7.6 },
  "queen-anne": { walls: ["#e9dfc6", "#b9c8c9", "#d6b7a3", "#a7b79d", "#c9b3bd", "#e3cd94", "#8ea2b0", "#f0eadc", "#b98f7d", "#cdd3bd"], roofs: ["#5f5b57", "#6d6761", "#544f4c"], roof: "street", pitch: 0.95, most: 3.4, row: 7.6 },
  "sunset-row": { walls: ["#f0e6d2", "#e8d3b0", "#dfe3dc", "#e9c9b4", "#d5dfe2", "#efe3a8", "#d9d2c4", "#c9d6c4", "#f3efe6", "#e3c1b4"], roofs: ["#8a8680", "#97938c", "#7b7772"], roof: "flat", pitch: 0, most: 0, row: 7.6 },
  "little-box": { walls: ["#efd9a7", "#bcd3d6", "#e8b9a0", "#c9d8b4", "#f2ead6", "#d9c4d6", "#e6c98a", "#a9c4c0", "#f0d7cf", "#dcd6c6"], roofs: ["#827e78", "#918c85", "#767169"], roof: "flat", pitch: 0, most: 0, row: 9.8, wings: true },
  "french-quarter": { walls: ["#e3cfa3", "#d9a98a", "#c98f72", "#efe6d0", "#a8614a", "#93513f", "#d8c3b0", "#b9c4b4", "#e7bf8d", "#cdb79a"], roofs: ["#5b5d60", "#66686a", "#6f5f57", "#53565a"], roof: "along", pitch: 0.6, most: 3.2, within: 4, row: 8.6 },
  "creole-cottage": { walls: ["#e9d9a9", "#c7d6c9", "#e5b99b", "#b6cdd8", "#efe9da", "#d7a7a0", "#dcc588", "#c5b9d0", "#f0d3b8", "#a9c0a4"], roofs: ["#66625f", "#75706b", "#6e4f43", "#5b5a5a"], roof: "along", pitch: 0.8, most: 3.6, within: 3.4, row: 8.6 },
  shotgun: { walls: ["#f1ecdf", "#bcd4dc", "#f0d58f", "#d8a3a6", "#b9d2b0", "#e8b98d", "#cbbbd8", "#dfe3e4", "#9dbcc0", "#ecd9c4"], roofs: ["#6a6663", "#7a746f", "#5c5a59"], roof: "street", pitch: 0.6, most: 2.4, within: 3.6, row: 8 },
  "art-deco": { walls: ["#f6ede0", "#f7d9cf", "#d6ebe4", "#f6e7b8", "#d9e6f2", "#f3f1ec", "#f4cfae", "#e3dcf0", "#fbe3d9"], roofs: ["#d9d5cc", "#cbc7bf", "#e2dfd8"], roof: "flat", pitch: 0, most: 0 },
  craftsman: { walls: ["#8d9a7c", "#a58b6a", "#d8c9a6", "#7f8f94", "#b7a68a", "#6f7f6a", "#c9b48c", "#9a7a60", "#dfd6c2", "#8a9aa0"], roofs: ["#5f5a55", "#6d6259", "#54524f", "#74665a"], roof: "street", pitch: 0.4, most: 2.2, within: 2.9 },
  plantation: { walls: ["#8fa58c", "#d9cfae", "#a9bfc0", "#e6ddc6", "#6f8f7c", "#c9b083", "#b7c6a9", "#efe8d8", "#a4695a"], roofs: ["#7d4238", "#5d6f63", "#77726c", "#8a8f90"], roof: "along", pitch: 0.55, most: 2.4, within: 2.7 },
  "tokyo-concrete": { walls: ["#cfc8ba", "#b9b2a4", "#d9d4c8", "#a89a88", "#c4a88e", "#e2ded4", "#9d958a", "#bdb9b2", "#8f6f5c", "#d0c0a8"], roofs: ["#a9a8a3", "#9a9a96", "#b3b1aa"], roof: "flat", pitch: 0, most: 0 },
  "two-flat": { walls: ["#8f4d3b", "#a4614a", "#7a4335", "#b98a63", "#9c5a44", "#6b4033", "#c2a077", "#87594a"], roofs: ["#6b6863", "#77736c", "#5d5b58"], roof: "flat", pitch: 0, most: 0, row: 7.4 },
  georgian: { walls: ["#8f5a48", "#9a6450", "#85503f", "#a06e58", "#7b4a3c", "#94664f"], roofs: ["#5d6167", "#686c71", "#53575c"], roof: "flat", pitch: 0, most: 0, row: 7.6 },
  "canal-house": { walls: ["#7a4637", "#5c4038", "#8b5442", "#4d3d38", "#94614c", "#6b4a3f", "#3f3b3a", "#a5735a", "#d9cfb8"], roofs: ["#9a5644", "#7f4a3d", "#55575a", "#8a5041"], roof: "flat", pitch: 0, most: 0, row: 6.2 },
  "stepped-gable": { walls: ["#9a6a52", "#a87a5e", "#8d5f4b", "#b08a68", "#e9e6dd", "#a8604e"], roofs: ["#a05a43", "#8f523f", "#b0664c", "#7d4a3b"], roof: "street", pitch: 1.2, most: 7, within: 3.4 },
  machiya: { walls: ["#d9cfb9", "#c9b48f", "#e4dfd2", "#b89a72", "#cdbfa4", "#a68a66"], roofs: ["#55595d", "#5f6367", "#4c5054"], roof: "along", pitch: 0.45, most: 2.6, within: 4.9 },
  "spanish-revival": { walls: ["#f3ead8", "#efe0c4", "#f6f1e6", "#ead2b0", "#f0d9c4", "#e8dcc6", "#f4e6cf"], roofs: ["#a8573d", "#b5654a", "#98503a", "#b0735a"], roof: "along", pitch: 0.36, most: 1.9, within: 3 },
  cycladic: { walls: [...Array(40).fill("#fdfcf8"), ...Array(5).fill("#f1ece0"), ...Array(3).fill("#e4dccb"), "#cbbfa9", "#b7a98f", "#f4e9d2", "#efdfc0", "#ead5b4", "#e3bfa8", "#dfb868", "#a5483a", "#c48f76", "#d3dbe2"], roofs: ["#f6f4ee", "#fbfaf6", "#efece4", "#d9d4c9"], roof: "cubes", vaults: 0.42, also: ["hotel", "hostel", "guest_house", "restaurant", "bar", "cafe", "bank", "pharmacy", "apartment", "apartments", "residential", "car_rental", "left_luggage", "reception_desk", ...CHAPELS], pitch: 0, most: 0, around: true, shade: { share: 0.3, colors: ["#efe7d6", "#e6dac0", "#f4f0e6", "#cdb891", "#bfa57c"] } },
  queenslander: { walls: ["#f3f1ea", "#ece7da", "#f6f4ef", "#e3e6e4", "#dbe3dc", "#e9dfc6", "#d3dce0", "#eef0ee", "#cdd6c9", "#e5d2c1"], roofs: ["#b9bfc2", "#c5c9ca", "#a9b0b3", "#8f3f33", "#9c4a3b", "#64756b", "#777e82", "#b4babc"], roof: "street", pitch: 0.55, most: 2.7, within: 3.1, around: true, tent: 1.5, alone: true,
    single: 420,
  },
  whitewashed: { walls: ["#f6f4ee", "#f3efe5", "#faf8f3", "#f1e9da", "#f7f2e8"], roofs: ["#a9765a", "#b58466", "#9a6a52", "#bb8f70"], roof: "along", pitch: 0.35, most: 1.8, within: 3 },
};

/** Kinds of building that may be an ordinary house. Anything else, such as a church, a school or an office, keeps its own look. */
const ORDINARY = new Set(["apartments", "residential", "house", "detached", "semidetached_house", "terrace", "retail", "commercial", "hotel", "guest_house", "hostel", "restaurant", "cafe", "fast_food", "bar", "pub", "bank", "yes", "shop", "service"]);
/** The most walls that one bit each can describe. */
const SIDES = 30;

type Facts = { [id: string]: { use?: string; wikidata?: string } };
type Known = { facts?: Facts; shops?: [lat: number, lon: number][]; keep?: Set<string>; /** The name of each road, in the scene's order. */ streets?: string[]; /** When each building was built, by map id. */ years?: Map<string, { year: number }>; /** What the front of a listed house is, by map id. */ fronts?: Map<string, string> };
/** Plaster is brighter than this, from 0 for black to 1 for white. Recorded brick, stone and concrete are darker. */
const PLASTER = 0.76;
const bright = (color: string) => [1, 3, 5].reduce((sum, i) => sum + parseInt(color.slice(i, i + 2), 16) / 765, 0);
/** A house stands on a street when one of its walls is at most this far from the roadway, in meters. */
const BESIDE = 12;
/** Two parts of a wall that turn by less than 10 degrees are one straight wall. */
const STRAIGHT = 0.985;

const inside = (x: number, y: number, ring: THREE.Vector2[]) => {
  let on = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) on = !on; }
  return on;
};

/** An outline with few enough sides to be marked, without its smallest corners. */
const fewer = (ring: THREE.Vector2[]) => {
  const out = [...ring];
  while (out.length > SIDES) { const n = out.length, corner = out.map((p, i) => Math.abs(p.clone().sub(out[(i + n - 1) % n]).cross(out[(i + 1) % n].clone().sub(p)))); out.splice(corner.indexOf(Math.min(...corner)), 1); }
  return out;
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
type Way = { x0: number; y0: number; x1: number; y1: number; half: number; name?: string };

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
  const plans = rules.map((r) => ({ ...r, ring: r.area?.map((p) => { const [x, y] = flat(p); return new THREE.Vector2(x / 2, y / 2); }), named: r.buildings && new Set<string | 0>(r.buildings) }));
  const shapes = new Nearby<Shape>(24), ways = new Nearby<Way>(40), shops = new Nearby<{ x: number; y: number }>(24);
  const place = (own: Shape) => { let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]; for (const { x, y } of own.ring) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } shapes.add(x0, y0, x1, y1, own); };
  const houses = data.buildings.map(([, height, ...ring], i) => ({ ring: pairs(ring), top: height / 2, group: -1 - i }));
  houses.forEach(place);
  const groups = new Map<number, Part[]>();
  for (const p of data.parts ?? []) { const g = groups.get(p[8]); if (g) g.push(p); else groups.set(p[8], [p]); }
  const sections = new Map((data.parts ?? []).map((p) => [p, { ring: pairs(p.slice(10) as number[]), top: (p[0] - p[3]) / 2, group: p[8] }]));
  for (const [p, own] of sections) if (p[1] < 8) place(own);
  // A house looks for its street within 30 m.
  data.roads.forEach(([width, ...line], n) => { for (let i = 0; i + 3 < line.length; i += 2) {
    const [x0, y0, x1, y1] = line.slice(i, i + 4).map((v) => v / 2);
    ways.add(Math.min(x0, x1) - 30, Math.min(y0, y1) - 30, Math.max(x0, x1) + 30, Math.max(y0, y1) + 30, { x0, y0, x1, y1, half: width / 2, name: known.streets?.[n] });
  } });
  for (const at of known.shops ?? []) { const [x, y] = flat(at).map((v) => v / 2); shops.add(x - 3, y - 3, x + 3, y + 3, { x, y }); }

  const stands = (ring: THREE.Vector2[], names: string[]) => ring.some((a, i) => {
    const b = ring[(i + 1) % ring.length], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    return ways.at(x, y).some((w) => {
      if (!w.name || !names.includes(w.name)) return false;
      const dx = w.x1 - w.x0, dy = w.y1 - w.y0, t = Math.max(0, Math.min(1, ((x - w.x0) * dx + (y - w.y0) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(w.x0 + dx * t - x, w.y0 + dy * t - y) - w.half < BESIDE;
    });
  });
  const styleFor = (id: string | 0, number: number, ring: THREE.Vector2[], height: number, joined = false) => {
    const fact = id ? known.facts?.[id] : undefined;
    if (id && known.keep?.has(id)) return;
    // What has a page of its own is a landmark, except a house that a rule names and a hotel in old houses.
    const chapel = CHAPELS.includes(fact?.use ?? ""), same = (name?: string) => !!fact?.use && !!name && !!HOUSES[name]?.also?.includes(fact.use);
    const year = (id && known.years?.get(id)?.year) || 0, front = id ? known.fronts?.get(id) : undefined, size = Math.abs(THREE.ShapeUtils.area(ring)), mid = ring.reduce((m, p) => m.add(p), new THREE.Vector2()).divideScalar(ring.length);
    const rule = plans.find((r, i) => (!r.named || r.named.has(id)) && (!fact?.wikidata || r.named || r.skip || (same(r.style) && !chapel)) && (!r.height || (height >= r.height[0] && height <= r.height[1])) && (!r.size || (size >= r.size[0] && size <= r.size[1])) && (!r.ring || inside(mid.x, mid.y, r.ring)) && (!r.years || (year >= r.years[0] && year <= r.years[1])) && (!r.front || r.front === front) && (!r.streets || stands(ring, r.streets)) && (r.share === undefined || rollOf(number, 211 + i) < r.share));
    if (!rule?.style || rule.skip || !HOUSES[rule.style]) return;
    const style = HOUSES[rule.style];
    if (style.single && !joined && size > style.single) return;
    if (fact?.use && !ORDINARY.has(fact.use) && !same(rule.style)) return;
    return { name: rule.style, chapel, style: { ...style, walls: rule.walls ?? style.walls, roofs: rule.roofs ?? style.roofs }, facing: id ? rule.facing?.[id] : undefined };
  };
  /** The front door's side, the free sides and what is in front of them. With `facing`, only a side within 45° of that bearing can have the door. */
  const look = (ring: THREE.Vector2[], eaves: number, group: number, around = false, row = 0, facing?: number, past = false) => {
    const turn = facing === undefined ? 0 : (facing * Math.PI) / 180;
    const fronts: { i: number; gap: number; len: number }[] = [];
    let front = -1, free = 0, gap = 0, best = Infinity, /** How wide the sidewalk of the street in front is drawn, in meters. */ beside = 0;
    const n = ring.length;
    if (n > SIDES) return;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n], len = a.distanceTo(b);
      if (len < 0.5) continue;
      const nx = (b.y - a.y) / len, ny = (a.x - b.x) / len, at = (t: number, out: number) => [a.x + (b.x - a.x) * t + nx * out, a.y + (b.y - a.y) * t + ny * out] as const;
      const shut = [0.2, 0.5, 0.8].filter((t) => { const [x, y] = at(t, 0.8); return shapes.at(x, y).some((s) => s.ring !== ring && (s.group !== group || s.top > eaves - 1) && s.top > 3 && inside(x, y, s.ring)); }).length;
      if (shut > 1) continue;
      free += 2 ** i;
      if (len < 2.8 || (facing !== undefined && nx * Math.sin(turn) + ny * Math.cos(turn) < Math.SQRT1_2)) continue;
      const [x, y] = at(0.5, 0);
      let nearest = Infinity;
      for (const w of ways.at(x, y)) {
        const dx = w.x1 - w.x0, dy = w.y1 - w.y0, t = Math.max(0, Math.min(1, ((x - w.x0) * dx + (y - w.y0) * dy) / (dx * dx + dy * dy || 1))), ox = w.x0 + dx * t - x, oy = w.y0 + dy * t - y, away = Math.hypot(ox, oy);
        if (ox * nx + oy * ny < 0.75 * away) continue;
        // A corner house has its door on the narrow side, unless that is much farther from a street.
        nearest = Math.min(nearest, away - w.half);
        const score = away - w.half + len * 0.25;
        if (away - w.half < 28 && score < best) { best = score; front = i; gap = away - w.half; beside = sidewalkWidth(w.half * 2); }
      }
      if (row && len > row * 1.5 && nearest < 14) fronts.push({ i, gap: nearest, len });
    }
    // A back wing has no door side, but the timber goes on around it.
    if (front < 0) return around && free ? { front, free, gap: 0, beside: 0, shop: 0 as 0 | 1, len: 0, more: [] } : undefined;
    const doorOn = (front: number, gap: number) => {
      const a = ring[front], b = ring[(front + 1) % n], len = a.distanceTo(b), nx = (b.y - a.y) / len, ny = (a.x - b.x) / len;
      // A shop on the street stands just inside this wall.
      const shop = shops.at((a.x + b.x) / 2, (a.y + b.y) / 2).some(({ x, y }) => { const along = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / len, out = (x - a.x) * nx + (y - a.y) * ny; return along > -0.5 && along < len + 0.5 && out > -9 && out < 2.5; });
      // Another building may stand between the house and the road.
      for (const out of [1.5, 3]) { const x = (a.x + b.x) / 2 + nx * out, y = (a.y + b.y) / 2 + ny * out; if (shapes.at(x, y).some((s) => s.group !== group && inside(x, y, s.ring))) gap = Math.min(gap, out - 1.5); }
      return { front, free, gap: Math.max(0, Math.min(250, Math.round(gap * 10))), shop: (shop ? 1 : 0) as 0 | 1, len };
    };
    // The map often has a corner in the middle of a straight wall. The front goes on past it, or plain windows would stand beside it.
    const way = (i: number) => ring[(i + 1) % n].clone().sub(ring[i]).normalize();
    if (past) for (const step of [1, n - 1]) for (let i = (front + step) % n; i !== front; i = (i + step) % n) {
      const len = ring[i].distanceTo(ring[(i + 1) % n]);
      if (len < 2.8 || Math.floor(free / 2 ** i) % 2 === 0 || way(i).dot(way(front)) < STRAIGHT) break;
      if (!fronts.some((f) => f.i === i)) fronts.push({ i, gap, len });
    }
    return { ...doorOn(front, gap), beside, more: fronts.filter((f) => f.i !== front).map((f) => doorOn(f.i, f.gap)) };
  };

  const plain = (id: string | 0, height: number, outline: number[], number: number, own: Shape, group = 100_000 + number, painted = "", tiled = "") => {
    const { group: itself } = own, block = itself < 0 && number >= (data.joinedFrom ?? Infinity);
    const { name, style, chapel, facing } = styleFor(id, number, own.ring, height, block) ?? {}, ring = style?.roof === "cubes" ? fewer(own.ring) : own.ring, seen = style && !(style.plaster && painted && bright(painted) < PLASTER) && (look(ring, height, own.group, style.roof === "cubes", style.row, facing, style.past) ?? (style.roof === "cubes" ? { front: -1, free: 0, gap: 0, beside: 0, shop: 0 as 0 | 1, len: 0, more: [] } : undefined));
    if (!name || !style || !seen) return;
    const joined = style.alone && block;
    const pick = (list: string[], salt: number) => list[Math.floor(rollOf(number, salt) * list.length)], wall = painted || (style.roof === "cubes" && (chapel || Math.abs(THREE.ShapeUtils.area(ring)) > 400) ? style.walls[0] : pick(style.walls, 31)), tile = tiled || pick(style.roofs, 37), mark = joined ? [-1, seen.free, 0, 0] as const : [seen.front, seen.free, seen.gap, seen.shop] as const;
    if (style.roof === "cubes") {
      // Without a street in front, the first free wall is the front. The builder starts a house on a slope with the wall that faces down.
      const front = seen.front >= 0 ? seen.front : Math.max(0, ring.findIndex((a, i) => Math.floor(seen.free / 2 ** i) % 2 === 1 && a.distanceTo(ring[(i + 1) % ring.length]) > 2.2));
      // Without a street, the open ground in front counts, up to 3 m.
      const { x: ax, y: ay } = ring[front], { x: bx, y: by } = ring[(front + 1) % ring.length], across = Math.hypot(bx - ax, by - ay) || 1, taken = [1, 2, 3].find((out) => [0.15, 0.5, 0.85].some((t) => { const x = ax + (bx - ax) * t + ((by - ay) / across) * out, y = ay + (by - ay) * t - ((bx - ax) / across) * out; return shapes.at(x, y).some((s) => s.group !== itself && inside(x, y, s.ring)); })) ?? 4;
      const gap = Math.min(seen.front >= 0 ? Math.max(0, seen.gap - seen.beside * 10) : 30, taken * 10 - 10);
      const cubes = cubesOf(ring, height, number, front, style.vaults ?? 0, chapel), own: Mark[] = [], way = ring[(front + 1) % ring.length].clone().sub(ring[front]).normalize();
      cubes.forEach((c, nth) => {
        const n = c.ring.length;
        let free = 0, door = -1, up = 0, best = 0;
        c.ring.forEach((a, i) => {
          const b = c.ring[(i + 1) % n], len = a.distanceTo(b);
          if (len < 1 || n > SIDES) return;
          const mx = (a.x + b.x) / 2 + (0.4 * (b.y - a.y)) / len, my = (a.y + b.y) / 2 - (0.4 * (b.x - a.x)) / len, under = cubes.find((o) => o !== c && inside(mx, my, o.ring)), deck = under ? under.top - under.rise : 0;
          if (under && (under.roof !== ROOF.terrace || c.top - c.rise - deck < 2.2)) return;
          if (!under && shapes.at(mx, my).some((s) => s.group !== itself && s.top > c.top - c.rise - 1 && inside(mx, my, s.ring))) return;
          free += 2 ** i;
          const faces = ((b.x - a.x) * way.x + (b.y - a.y) * way.y) / len, score = faces * 2 + len * 0.1 + 2;
          if (len > 1.8 && score > best) { best = score; door = i; up = deck; }
        });
        if (free) own.push([group, nth, door, free, gap, seen.shop, Math.round(up * 10)]);
        split.push([Math.round(c.top * 20) / 10, 0, c.roof, Math.round(c.rise * 20) / 10, c.turn, 3, wall, c.roof === ROOF.vault || wall !== style.walls[0] ? wall : tile, group, id, ...c.ring.flatMap((p) => [Math.round(p.x * 20) / 10, Math.round(p.y * 20) / 10])] as Part);
      });
      if (style.shade) pergolas(cubes, number, style.shade.share).forEach(({ ring: over, deck, base, top }, i) => {
        // Its posts are drawn up close.
        own.push([group, cubes.length + i, 0, 15, 0, 0, Math.round(deck * 10)]);
        split.push([Math.round(top * 20) / 10, Math.round(base * 20) / 10, 0, 0, 0, 3, pick(style.shade!.colors, 33), pick(style.shade!.colors, 33), group, id, ...over.flatMap((p) => [Math.round(p.x * 20) / 10, Math.round(p.y * 20) / 10])] as Part);
      });
      marks.set(group, [name, own]);
      return true;
    }
    // A ridge only fits an outline close to a rectangle.
    const { x, y, length, width } = lie(ring), area = Math.abs(THREE.ShapeUtils.area(ring)), fits = style.roof !== "flat" && area > length * width * 0.72 && Math.min(length, width) < 26;
    // A half-timbered house or a bungalow with a flat top would look wrong, and an odd outline is seldom one.
    if ((style.plaster || (style.within && !style.row)) && !fits) return;
    const a = ring[seen.front], b = ring[(seen.front + 1) % ring.length], beside = Math.abs((b.x - a.x) * x + (b.y - a.y) * y) > seen.len * 0.7, longer = length >= width;
    // The viewer runs the ridge along the longer side, unless `turn` is 1.
    const frontLong = beside === longer, turn = (style.roof === "street") === frontLong ? 1 : 0;
    const run = ((style.roof === "street") === beside ? length : width) / 2;
    const wanted = fits ? Math.max(2, Math.round(2 * Math.min(style.most, style.pitch * run))) : 0, rise = style.within ? Math.max(0, Math.min(wanted, Math.round(2 * (height - style.within)))) : wanted, kind = !rise ? 0 : style.tent && Math.max(length, width) <= style.tent * Math.min(length, width) ? ROOF.point : ROOF.gable;
    const top = Math.round(height * 2) + (style.within ? 0 : rise), set = style.walk && height > 5.5 && seen.len < 14 ? setBack(ring, ring.map((_, i) => i === seen.front), style.walk) : null;
    if (set && area / seen.len > 6) {
      // The upper floors reach over the walkway, and the ground floor stands back from the street.
      split.push([top, 7, kind, rise, turn, 4, wall, tile, group, id, ...outline] as Part, [7, 0, 0, 0, 0, 3, wall, "", group, id, ...set.flatMap((p) => [Math.round(p.x * 20) / 10, Math.round(p.y * 20) / 10])] as Part);
      marks.set(group, [name, [[group, 0, ...mark, Math.round(style.walk! * 10)]]]);
    } else {
      whole.push([top, 0, kind, rise, turn, 4, wall, tile, group, id, ...outline] as Part);
      marks.set(group, [name, [[group, 0, ...mark, 0], ...(joined ? [] : seen.more).map((m): Mark => [group, 0, m.front, m.free, m.gap, m.shop, 0])]]);
    }
    return true;
  };
  data.buildings.forEach(([id, height, ...outline], i) => { if (plain(id, height / 2, outline, numbers[i], houses[i])) taken.add(i); });

  for (const [group, list] of groups) {
    if (group >= CONTRIBUTED) continue;
    const id = list[0][9], tall = Math.max(...list.map((p) => p[0])) / 2, biggest = list.reduce((a, b) => (Math.abs(THREE.ShapeUtils.area(sections.get(b)!.ring)) > Math.abs(THREE.ShapeUtils.area(sections.get(a)!.ring)) ? b : a));
    const { name, style, facing } = styleFor(id, group, sections.get(biggest)!.ring, tall) ?? {};
    if (!name || !style) continue;
    // A single block with a flat top was never measured either, so it gets the style's own roof.
    const [only] = list;
    if (list.length === 1 && !only[1] && !only[2] && plain(id, tall, only.slice(10) as number[], group, sections.get(only)!, group, only[6], only[7])) { gone.add(only); continue; }
    if (style.plaster && list.some((p) => p[6] && bright(p[6]) < PLASTER)) continue;
    // A measured building that is mostly flat on top is newer than a style with pitched roofs.
    const areaOf = (all: Part[]) => all.reduce((sum, p) => sum + Math.abs(THREE.ShapeUtils.area(sections.get(p)!.ring)), 0);
    if (style.roof !== "flat" && areaOf(list.filter((p) => !p[2])) > areaOf(list) / 2) continue;
    // Measured sections keep their shape and roof, and only get the walls and the front.
    const own: Mark[] = [];
    list.forEach((p, nth) => {
      const s = sections.get(p)!, seen = p[1] < 2 && s.top > 3 && look(s.ring, s.top, group, style.around, style.row, facing, style.past);
      if (!p[6] || p[5] !== 4) repaint.set(p, [p[0], p[1], p[2], p[3], p[4], 4, p[6] || style.walls[Math.floor(rollOf(group, 31) * style.walls.length)], ...p.slice(7)] as Part);
      if (seen) for (const m of [seen, ...seen.more]) own.push([group, nth, m.front, m.free, m.gap, m.shop, 0]);
    });
    if (own.length) marks.set(group, [name, own]);
  }
  return { /** Which of the plain buildings have a style now. */ taken, /** The sections that were a whole building, which have one too. */ gone, /** They replace those, one section each. */ whole, /** Houses in more than one section. */ split, /** Measured sections with a new color. */ repaint, /** What to draw on them, by group. */ marks };
}
export type Styled = ReturnType<typeof styleHouses>;
