import * as THREE from "three";
import type { Deck } from "../hills.ts";
import { pick, type Solid } from "../pick.ts";
import { streetNear } from "./street-near.ts";

/** Where someone comes down who is dropped on the map. `street` puts them beside the street nearest to the spot, and otherwise they stand right on it. */
export type Spot = { x: number; z: number; street?: boolean; /** Where the ring shows, on the ground or on a bridge. */ ring: THREE.Vector3 };
export type Land = { reach: number; roads: number[][]; decks?: Deck[]; water: number[][]; land: number[][]; islands: number[][]; piers: number[][]; inland?: boolean };
/** How far off the shore people still come to the nearest street or bridge, in meters. */
const WADE = 60;

/** Whether a spot is in one of the outlines, which count in half meters, north up. Each is first tried by the box around it. */
function within(rings: number[][]) {
  const boxes = rings.map((ring) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let i = 0; i < ring.length; i += 2) { a = Math.min(a, ring[i]); b = Math.max(b, ring[i]); c = Math.min(c, ring[i + 1]); d = Math.max(d, ring[i + 1]); } return [a, b, c, d]; });
  return (x: number, z: number) => {
    const u = x * 2, v = -z * 2;
    return rings.some((ring, n) => {
      const [a, b, c, d] = boxes[n];
      if (u < a || u > b || v < c || v > d) return false;
      let inside = false;
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) if (ring[i + 1] > v !== ring[j + 1] > v && u < ring[i] + ((ring[j] - ring[i]) * (v - ring[i + 1])) / (ring[j + 1] - ring[i + 1])) inside = !inside;
      return inside;
    });
  };
}

/** What the map's own lists say about a spot or a ray: open water, the ground and the bridges. */
export function surfaceOf(data: Land, ground: (x: number, z: number) => number) {
  const coastal = !data.inland && data.land.length > 0, decks = data.decks ?? [], water = within(data.water), shore = within(coastal ? data.land : []), dry = within([...data.islands, ...data.piers]);
  const wet = (x: number, z: number) => (water(x, z) || (coastal && !shore(x, z))) && !dry(x, z);
  /** How far along a ray the ground is, or infinity in the sky. */
  const reach = ({ origin: o, direction: d }: THREE.Ray) => {
    const over = (t: number) => o.y + d.y * t - ground(o.x + d.x * t, o.z + d.z * t), far = data.reach * 4;
    for (let a = 0, t = 10; a < far; a = t, t *= 1.04) {
      if (over(t) > 0) continue;
      for (let i = 0, b = t; i < 24; i++) { const m = (a + b) / 2; if (over(m) > 0) a = m; else b = m; }
      return a;
    }
    return Infinity;
  };
  /** The first bridge on a ray: how far along it is, and the spot in the middle of its road. */
  const bridge = ({ origin: o, direction: d }: THREE.Ray) => {
    let best: { t: number; x: number; z: number; /** Its place in `decks`. */ n: number } | null = null;
    if (d.y < 0) for (const [which, [wide, ...l]] of decks.entries()) for (let i = 0; i + 5 < l.length; i += 3) {
      const ax = l[i] / 2, az = -l[i + 1] / 2, dx = l[i + 3] / 2 - ax, dz = -l[i + 4] / 2 - az, rise = (l[i + 5] - l[i + 2]) / 2, long = dx * dx + dz * dz || 1;
      // The road can climb, so the height is found again at the spot the first guess gives.
      let k = 0.5, t = 0, x = 0, z = 0;
      for (let n = 0; n < 4; n++) { t = (l[i + 2] / 2 + rise * k - o.y) / d.y; x = o.x + d.x * t; z = o.z + d.z * t; k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / long)); }
      if (t > 0 && (!best || t < best.t) && Math.hypot(ax + dx * k - x, az + dz * k - z) <= wide / 2 + 1) best = { t, x: ax + dx * k, z: az + dz * k, n: which };
    }
    return best;
  };
  return { wet, reach, bridge };
}

/** Finds where people land on a map. `ground` is its height, and `ours` says whether a spot belongs to this city and not to the one next to it. */
export function landingsOf(data: Land, ground: (x: number, z: number) => number, ours: (x: number, z: number) => boolean) {
  const decks = data.decks ?? [], { wet, reach, bridge } = surfaceOf(data, ground);
  const here = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) <= data.reach && ours(x, z);
  /** Beside the street nearest to a spot, or null when that is farther than `most` or in the next city. */
  const beside = (x: number, z: number, most = Infinity): Spot | null => {
    const s = streetNear(data.roads, decks, x, z);
    return s && s.far <= most && here(s.x, s.z) ? { x, z, street: true, ring: new THREE.Vector3(s.x, s.y ?? ground(s.x, s.z), s.z) } : null;
  };
  return {
    beside,
    /** A spot people stand on as it is. */
    at: (x: number, z: number): Spot => ({ x, z, ring: new THREE.Vector3(x, ground(x, z), z) }),
    /** Where someone lands who is dropped at what a ray meets first, or null where nobody can: far out on the water, in the next city or the sky, or off the map. */
    under(ray: THREE.Ray, solids: Solid[]): Spot | null {
      const { origin: o, direction: d } = ray, floor = reach(ray), deck = bridge(ray), wall = pick(ray, solids, ground);
      if (wall) {
        const top = (wall.high - o.y) / d.y, flat = new THREE.Vector3(o.x + d.x * top, wall.high, o.z + d.z * top), hit = new THREE.Vector3();
        if (d.y < 0 && wall.box.distanceToPoint(flat) < 0.1) hit.copy(flat); else ray.intersectBox(wall.box, hit);
        const t = hit.distanceTo(o);
        // A hill or a bridge can stand in front of the building.
        if (t < floor + 5 && t < (deck?.t ?? Infinity)) return here(hit.x, hit.z) ? beside(hit.x, hit.z) : null;
      }
      if (deck && deck.t < floor + 1) return here(deck.x, deck.z) ? beside(deck.x, deck.z) : null;
      if (floor === Infinity) return null;
      const x = o.x + d.x * floor, z = o.z + d.z * floor;
      if (!here(x, z)) return null;
      return wet(x, z) ? beside(x, z, WADE) : this.at(x, z);
    },
  };
}

/** The ring on the ground under whoever is about to land. It shows through the houses in front of it. */
export function ringOn(scene: THREE.Object3D) {
  const paint = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const group = new THREE.Group(), parts = [new THREE.Mesh(new THREE.RingGeometry(0.66, 1.1, 48), paint("#0a0a0a", 0.55)), new THREE.Mesh(new THREE.RingGeometry(0.74, 1.02, 48), paint("#ffc93c", 1)), new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), paint("#ffc93c", 1))];
  parts.forEach((m, i) => { m.rotation.x = -Math.PI / 2; m.renderOrder = 30 + i; group.add(m); });
  group.visible = false;
  scene.add(group);
  return {
    /** Moves it, or hides it without a spot. `size` is its radius in meters. */
    show(at: THREE.Vector3 | null, size = 1) { group.visible = at !== null; if (at) { group.position.copy(at); group.scale.setScalar(size); } },
    remove() { group.removeFromParent(); for (const m of parts) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
