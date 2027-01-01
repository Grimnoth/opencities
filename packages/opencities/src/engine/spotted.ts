import * as THREE from "three";
import { surfaceOf, type Land } from "./explore/landing.ts";
import { meet, type Solid } from "./pick.ts";
import { tallOf } from "./tree-shapes.mjs";

/** What can be at a spot of the map. `light` is a street light or a traffic light, and `item` is anything else that stands in the street, such as a bench or a sign. */
export type SpottedKind = "building" | "road" | "tree" | "light" | "item" | "water" | "ground";
/** A thing in the street: where it stands, how thick and how tall it is. */
type Upright = { x: number; z: number; r: number; tall: number; utility?: boolean };
export type Found = { kind: SpottedKind; x: number; y: number; z: number; /** The building's map id. */ id?: string; /** The road's place in `roads`, or in `decks`. */ road?: number; deck?: number };

/** How far along a ray it passes an upright thing, or infinity. `low` and `high` are heights above its foot, and `r` is how close counts. */
function past({ origin: o, direction: d }: THREE.Ray, x: number, foot: number, z: number, low: number, high: number, r: number) {
  const flat = d.x * d.x + d.z * d.z;
  // From straight above, the top of the thing decides.
  const t = flat > 1e-6 ? ((x - o.x) * d.x + (z - o.z) * d.z) / flat : (foot + high - o.y) / d.y;
  const middle = d.y < -1e-6 ? Math.min(Math.max(t, (foot + high - o.y) / d.y), (foot + low - o.y) / d.y) : t;
  if (!(middle > 0) || Math.hypot(o.x + d.x * middle - x, o.z + d.z * middle - z) > r) return Infinity;
  const y = o.y + d.y * middle - foot;
  return y >= low - r * 0.3 && y <= high + r * 0.3 ? middle : Infinity;
}

/** Says what a ray meets first. `ground` is the height of the ground, and `data` the map's own lists, in half meters. Nothing here changes the map. */
export function spotter(data: Land, ground: (x: number, z: number) => number) {
  const { wet, reach, bridge } = surfaceOf(data, ground);
  /** The road at a spot, with its sidewalks. */
  const roadAt = (x: number, z: number) => {
    let best = -1, near = Infinity;
    data.roads.forEach(([wide, ...l], n) => {
      for (let i = 0; i + 3 < l.length; i += 2) {
        const ax = l[i] / 2, az = -l[i + 1] / 2, dx = l[i + 2] / 2 - ax, dz = -l[i + 3] / 2 - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), far = Math.hypot(ax + dx * k - x, az + dz * k - z) - wide / 2 - 2.5;
        if (far <= 0 && far < near) { near = far; best = n; }
      }
    });
    return best;
  };
  return (ray: THREE.Ray, { solids, trees, lights, posts }: { solids: Solid[]; trees: ArrayLike<number> | null; /** Lamps seen from above. */ lights: readonly (readonly [x: number, y: number, z: number, ...rest: number[]])[]; /** What stands in the street around someone who roams. */ posts: readonly Upright[] }): Found | null => {
    const { origin: o, direction: d } = ray, at = (t: number) => ({ x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t });
    const floor = reach(ray), deck = bridge(ray), wall = meet(ray, solids, ground);
    let far = Math.min(floor + 0.5, deck?.t ?? Infinity, wall?.far ?? Infinity), found: Found | null = null;
    for (const p of posts) {
      const t = past(ray, p.x, ground(p.x, p.z), p.z, 0, p.tall, Math.max(p.r, 0.35));
      if (t < far) { far = t; found = { kind: p.tall > 4 && !p.utility ? "light" : "item", x: p.x, y: ground(p.x, p.z), z: p.z }; }
    }
    if (trees) for (let i = 0; i + 2 < trees.length; i += 3) {
      const x = trees[i] / 2, z = -trees[i + 1] / 2, tall = tallOf(trees[i + 2]) / 10, r = Math.max(0.8, tall * 0.25), flat = d.x * d.x + d.z * d.z;
      // The height of the ground is only read for trees that the ray comes near.
      const k = flat > 1e-6 ? ((x - o.x) * d.x + (z - o.z) * d.z) / flat : 0;
      if (Math.hypot(o.x + d.x * k - x, o.z + d.z * k - z) > r) continue;
      const foot = ground(x, z), t = Math.min(past(ray, x, foot, z, tall * 0.45, tall, r), past(ray, x, foot, z, 0, tall * 0.45, Math.max(0.4, tall * 0.03)));
      if (t < far) { far = t; found = { kind: "tree", x, y: foot, z }; }
    }
    // A lamp is small on the map, so a tap close to its glow is enough.
    for (const [x, y, z] of lights) {
      const t = (x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z, p = at(t);
      if (t > 0 && t < far + 12 && Math.hypot(p.x - x, p.y - y, p.z - z) < Math.max(0.8, t * 0.006)) { far = Math.min(far, t); found = { kind: "light", x, y: ground(x, z), z }; }
    }
    if (found) return found;
    if (far === Infinity) return null;
    if (wall && wall.far <= far) return { kind: "building", ...at(wall.far), ...(wall.solid.id && { id: wall.solid.id }) };
    if (deck && deck.t <= far) return { kind: "road", ...at(deck.t), deck: deck.n };
    const spot = at(floor), road = roadAt(spot.x, spot.z);
    return road >= 0 ? { kind: "road", ...spot, road } : { kind: wet(spot.x, spot.z) ? "water" : "ground", ...spot };
  };
}
