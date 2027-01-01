import type { Ground } from "../hills.ts";
import type { Mover } from "./carry.ts";
import { treeVariation } from "../scenery-format.mjs";
import { OPEN, shapeIn, PALM, SPREADING, tallOf } from "../tree-shapes.mjs";
import type { Roads } from "./roads.ts";

/** An upright post: a trunk, a lamp, a traffic light, a utility pole, a postbox or a street sign. */
export type Post = { x: number; z: number; r: number; tall: number; utility?: boolean; to?: { x: number; z: number }; /** A tree's whole height, the shape of its crown, and which way it is turned. */ high?: number; shape?: number; turn?: number };
/** A hydrant, bin, bench, planter or Wallace fountain. Before it turns, its front faces -z. */
export type Furnishing = { kind: "hydrant" | "bin" | "bench" | "planter" | "wallace"; x: number; y: number; z: number; turn: number; posts: Post[] };
/** A car in traffic. `sin` and `cos` point where it goes. */
export type Block = { x: number; y: number; z: number; sin: number; cos: number; long?: number; wide?: number; tall?: number; pitch?: number; /** How high its top is, by the meters ahead of its middle and to its side. */ top?: Mover["top"] };
type Spot = { x: number; y: number; z: number };
const CELL = 16;
/** Half of a traffic car's width and length, and its height, in meters. */
export const CAR = { wide: 0.95, long: 2.2, tall: 1.4 };

/** The things in the street that stop people and cars, besides buildings. */
export function thingsOf(ground: Ground, roads: Roads) {
  const trees = new Map<number, Post[]>(), posts = new Map<number, Post[]>(), boxes = new Map<number, Post[]>(), signs = new Map<number, Post[]>(), hedges = new Map<number, Post[]>(), fences = new Map<number, Post[]>(), onRoad = new Map<Post, boolean>();
  const furniture = new Map<number, Post[]>(), power = new Map<number, Post[]>();
  let poles: Post[] = [];
  const cars: Block[] = [];
  let lamps: Post[] = [], mail: Post[] = [], named: Post[] = [], furnishings: Furnishing[] = [], revision = 0, changes = 0, planting = 0;
  /** One number for each square. Text took twice as long, and Warsaw has 178,000 trees to sort when someone starts to walk. */
  const square = (i: number, j: number) => i * 65536 + j, key = (x: number, z: number) => square(Math.floor(x / CELL), Math.floor(z / CELL));
  const put = (into: Map<number, Post[]>, p: Post) => { const k = key(p.x, p.z), l = into.get(k); if (l) l.push(p); else into.set(k, [p]); };
  /** A few recorded trees stand in the drawn road, where they would only be in the way. */
  const skip = (p: Post) => { let is = onRoad.get(p); if (is === undefined) onRoad.set(p, (is = roads.edge(p.x, p.z) < 0)); return is; };
  return {
    treesNear(x:number,z:number,far=32){
      const result:Post[]=[]
      for(let i=Math.floor((x-far)/CELL);i<=Math.floor((x+far)/CELL);i++)for(let j=Math.floor((z-far)/CELL);j<=Math.floor((z+far)/CELL);j++)
        for(const t of trees.get(square(i,j))??[])if(Math.hypot(t.x-x,t.z-z)<far)result.push(t)
      return result
    },
    /** The place's trees, three numbers each: east and north in half meters, and height in tenths of a meter with the shape of the crown. The numbers match how trees are drawn. */
    plant(list: Int16Array | null, streamed = false) {
      planting++;
      revision++;
      trees.clear();
      onRoad.clear();
      if (!list) return;
      for (let i = 0; i < list.length; i += 3) {
        const east = list[i], north = list[i + 1], height = tallOf(list[i + 2]) / 10, shape = shapeIn(list[i + 2]);
        // Match the tree vertex shader's fract after multiplying the stored float.
        const grain = streamed ? Math.fround(treeVariation(east, north) * Math.fround(17.3)) : ((i * 0.137) % 1) * 17.3;
        const radius = height * (shape === PALM ? 0.019 : 0.028) * (0.85 + 0.4 * (grain % 1));
        put(trees, { x: east / 2, z: -north / 2, r: radius, tall: height * (shape === PALM ? 0.87 : shape === SPREADING || shape === OPEN ? 0.56 : 0.45), high: height, shape, turn: (grain / 17.3) * 43 });
      }
    },
    /** The lamps, traffic lights and street plate posts that stand now, or with `names` the street signs. Those change more often, and neither replaces the other. */
    stand(list: Post[], names = false) {
      const into = names ? signs : posts;
      if (names) named = list; else { lamps = list; revision++; }
      changes++; into.clear();
      for (const p of list) put(into, p);
    },
    /** The postboxes that stand now. Where they stand is real, so street signs and furniture keep out of their way. */
    box(list: Post[]) { mail = list; revision++; changes++; boxes.clear(); for (const p of list) put(boxes, p); },
    power(list: Post[]) { poles = list; revision++; changes++; power.clear(); for (const p of list) put(power, p); },
    nearPole(x: number, z: number) {
      for (let i = Math.floor((x - 1) / CELL); i <= Math.floor((x + 1) / CELL); i++) for (let j = Math.floor((z - 1) / CELL); j <= Math.floor((z + 1) / CELL); j++)
        for (const p of power.get(square(i, j)) ?? []) if (Math.hypot(p.x - x, p.z - z) < 1) return true;
      return false;
    },
    /** The hedges and shrubs close by, each as a row of posts. */
    hedge(list: Post[]) { hedges.clear(); for (const p of list) put(hedges, p); },
    /** The fences and walls close by, each as short straight pieces. A piece is listed at both of its ends, so it is found from either. */
    fence(list: Post[]) { fences.clear(); for (const p of list) { put(fences, p); if (p.to && key(p.to.x, p.to.z) !== key(p.x, p.z)) { const k = key(p.to.x, p.to.z), l = fences.get(k); if (l) l.push(p); else fences.set(k, [p]); } } },
    /** Goes up for everything that street signs keep clear of. */
    get revision() { return revision; },
    /** Goes up when anything in `standing` may have changed, street signs too. */
    get changes() { return changes; },
    get planting() { return planting; },
    get standing() { return [...lamps, ...mail, ...named, ...poles]; },
    /** The street furniture within about 150 m, farther than it is drawn, so people can plan their way around it. */
    furnish(list: Furnishing[]) { furnishings = list; furniture.clear(); for (const { posts } of list) for (const p of posts) put(furniture, p); },
    get furniture() { return furnishings; },
    /** Leave room for lamps, signals, street plate posts, postboxes and tree trunks, and with `names` for street signs too. */
    clear(x: number, z: number, half = 0, names = false) {
      const room = 1.2 + half;
      for (let i = Math.floor((x - room) / CELL); i <= Math.floor((x + room) / CELL); i++) for (let j = Math.floor((z - room) / CELL); j <= Math.floor((z + room) / CELL); j++) for (const from of names ? [trees, posts, boxes, power, signs] : [trees, posts, boxes, power]) {
        for (const p of from.get(square(i, j)) ?? []) if (Math.hypot(x - p.x, z - p.z) < room) return false;
      }
      return true;
    },
    /** The traffic close enough to touch. */
    drive(list: Block[], at?: Spot) {
      cars.length = 0;
      for (const c of list) {
        const reach = 14 + Math.max(0, (c.long ?? CAR.long) - CAR.long);
        if (!at || (Math.abs(c.x - at.x) < reach && Math.abs(c.z - at.z) < reach)) cars.push(c);
      }
    },
    /** Moves a round body out of anything it is in. Returns whether it touched something. */
    push(p: Spot, radius: number, tall: number) {
      let touched = false;
      for (let i = Math.floor((p.x - 2) / CELL); i <= Math.floor((p.x + 2) / CELL); i++) for (let j = Math.floor((p.z - 2) / CELL); j <= Math.floor((p.z + 2) / CELL); j++) for (const from of [trees, posts, boxes, power, signs, furniture, hedges, fences]) for (const t of from.get(square(i, j)) ?? []) {
        let { x, z } = t;
        // A railing spans the gap between its posts.
        const ex = t.to ? t.to.x - x : 0, ez = t.to ? t.to.z - z : 0, long = Math.hypot(ex, ez);
        if (long) {
          const along = Math.max(0, Math.min(1, ((p.x - x) * ex + (p.z - z) * ez) / long ** 2));
          x += along * ex; z += along * ez;
        }
        const dx = p.x - x, dz = p.z - z, far = Math.hypot(dx, dz), room = radius + t.r;
        if (far >= room) continue;
        const base = ground(t.x, t.z);
        if (p.y > base + t.tall || p.y + tall < base || (from === trees && skip(t))) continue;
        const k = far > 1e-6 ? room / far : 0;
        p.x = k ? x + dx * k : x + (long ? -ez / long : 1) * room;
        p.z = k ? z + dz * k : z + (long ? ex / long : 0) * room;
        touched = true;
      }
      for (const c of cars) {
        if (p.y > c.y + (c.tall ?? CAR.tall) || p.y + tall < c.y) continue;
        const long = c.long ?? CAR.long, wide = c.wide ?? CAR.wide;
        const dx = p.x - c.x, dz = p.z - c.z, along = dx * c.sin + dz * c.cos, side = dx * c.cos - dz * c.sin;
        const a = Math.max(-long, Math.min(long, along)), s = Math.max(-wide, Math.min(wide, side)), off = Math.hypot(along - a, side - s);
        if (off >= radius) continue;
        // Over the hood or the bed of a pickup, people are above the car and not in it.
        const top = c.top?.(a, s);
        if (top !== undefined && top !== null && p.y >= c.y + Math.tan(c.pitch ?? 0) * a + top - 0.1) continue;
        let toA = along, toS = side;
        // Inside a car, the way out is over the nearest side.
        if (off < 1e-6) { if (wide - Math.abs(side) < long - Math.abs(along)) toS = (side < 0 ? -1 : 1) * (wide + radius); else toA = (along < 0 ? -1 : 1) * (long + radius); }
        else { toA = a + ((along - a) / off) * radius; toS = s + ((side - s) / off) * radius; }
        p.x = c.x + toA * c.sin + toS * c.cos; p.z = c.z + toA * c.cos - toS * c.sin;
        touched = true;
      }
      return touched;
    },
  };
}
