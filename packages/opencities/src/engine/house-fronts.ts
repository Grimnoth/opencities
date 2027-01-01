// Draws the fronts of styled houses near the camera. Each style has its own file in fronts/.
import * as THREE from "three";
import { cornersOf } from "./corners.ts";
import { ARCH } from "./cubes.ts";
import { pairs, rollOf } from "./facades.ts";
import { footing, type Ground } from "./hills.ts";
import { HOUSES, type Mark } from "./houses.ts";
import { ROOF, type Part } from "./parts.ts";
import { artDeco } from "./fronts/art-deco.ts";
import { brownstone } from "./fronts/brownstone.ts";
import { craftsman, plantation } from "./fronts/bungalow.ts";
import { halfTimbered } from "./fronts/half-timbered.ts";
import { canalHouse } from "./fronts/canal-house.ts";
import { flats } from "./fronts/chicago.ts";
import { cycladic } from "./fronts/cycladic.ts";
import { georgian } from "./fronts/georgian.ts";
import { machiya } from "./fronts/machiya.ts";
import { queenslander } from "./fronts/queenslander.ts";
import { spanishRevival, whitewashed } from "./fronts/spanish.ts";
import { steppedGable } from "./fronts/stepped-gable.ts";
import type { ShopSpace } from "./explore/shops.ts";
import { type House, kit, rgb, type Space } from "./fronts/kit.ts";
import { littleBox } from "./fronts/little-box.ts";
import { cottage, quarter, shotgun } from "./fronts/new-orleans.ts";
import { italianate, queenAnne, stick, sunset } from "./fronts/san-francisco.ts";
import { shophouse } from "./fronts/shophouse.ts";
import { tokyoConcrete } from "./fronts/tokyo.ts";
import type { Rows, Spot as Square } from "./squares.ts";

/** How far from the middle of the view houses get their fronts, in meters, and how many triangles all of them may have. */
export const REACH = { walking: 150, above: 240 }, MOST = { small: 50_000, large: 160_000 };
/** Up to this far a front gets its smallest parts, in meters. */
const FINE = 90;
/** One mesh holds about this many triangles, so none takes long to finish. */
const BATCH = 12_000;

const FRONTS: { [style: string]: (house: House) => void } = { brownstone, "half-timbered": halfTimbered, shophouse, italianate, stick, "queen-anne": queenAnne, "sunset-row": sunset, "little-box": littleBox, "french-quarter": quarter, "creole-cottage": cottage, shotgun, "art-deco": artDeco, craftsman, plantation, "tokyo-concrete": tokyoConcrete, "two-flat": flats, georgian, "canal-house": canalHouse, "stepped-gable": steppedGable, machiya, "spanish-revival": spanishRevival, whitewashed, cycladic, queenslander };
/** The styles whose fronts exist, for the tests. */
export const DRAWN = Object.keys(FRONTS);

/** The line of a pitched roof above this wall, from left to right. The same sums as in parts.ts. */
function gableOn(ring: THREE.Vector2[], part: Part, i: number, eaves: number): [number, number][] | undefined {
  const rise = part[3] / 2, a = ring[i], b = ring[(i + 1) % ring.length], len = a.distanceTo(b);
  const reach = (dx: number, dy: number) => { const at = ring.map((p) => p.x * dx + p.y * dy); return [Math.min(...at), Math.max(...at)]; };
  let line: [number, number][];
  if (part[2] === ROOF.slope) {
    const way = (part[4] * Math.PI) / 180, [dx, dy] = [Math.sin(way), Math.cos(way)], [low, high] = reach(dx, dy), up = (p: THREE.Vector2) => eaves + (rise * (high - p.x * dx - p.y * dy)) / (high - low || 1);
    line = [[0, up(a)], [len, up(b)]];
  } else if (part[2] === ROOF.gable || part[2] === ROOF.vault) {
    let x = 1, y = 0, longest = 0;
    ring.forEach((c, n) => { const d = ring[(n + 1) % ring.length], l = c.distanceTo(d); if (l > longest) { longest = l; x = (d.x - c.x) / l; y = (d.y - c.y) / l; } });
    let [ax, ay] = [-y, x];
    const [l0, l1] = reach(x, y), [w0, w1] = reach(ax, ay);
    if ((w1 - w0 > l1 - l0) !== (part[4] === 1)) [ax, ay] = [x, y];
    const [low, high] = reach(ax, ay), ridge = (low + high) / 2, half = (high - low) / 2 || 1, p = a.x * ax + a.y * ay - ridge, q = b.x * ax + b.y * ay - ridge, up = (off: number) => eaves + rise * (1 - Math.abs(off) / half);
    if (part[2] === ROOF.vault) return Math.abs(p - q) < half ? undefined : ARCH.map(([s, h]) => [s * len, eaves + rise * h]);
    line = [[0, up(p)], ...(p * q < 0 ? [[(len * p) / (p - q), eaves + rise] as [number, number]] : []), [len, up(q)]];
  } else return;
  return line.some(([, h]) => h > eaves + 0.3) ? line : undefined;
}

/** Where the shops are that belong to the wall from `a` to `b`. A little of the wall around them stays free too. */
export function spacesOn(a: THREE.Vector2, b: THREE.Vector2, foot: number, shops: readonly ShopSpace[]): Space[] {
  const len = a.distanceTo(b), dx = (b.x - a.x) / len, dy = (b.y - a.y) / len, found: Space[] = [];
  for (const s of shops) {
    const x = s.x - a.x, y = -s.z - a.y, u = x * dx + y * dy;
    if (s.nx * dy + s.nz * dx < 0.9 || Math.abs(x * dy - y * dx) > 0.6 || u + s.right < 0.1 || u + s.left > len - 0.1) continue;
    found.push({ u0: u + s.left - 0.08, u1: u + s.right + 0.08, h0: s.low === undefined ? -9 : s.low - foot - 0.04, h1: s.high - foot + 0.04, ...(s.low !== undefined && { sign: true as const }) });
  }
  return found;
}

/** The direction of one wall, or nothing for a section without a door side. */
const side = (ring: THREE.Vector2[], i: number) => (i < 0 ? undefined : ring[(i + 1) % ring.length].clone().sub(ring[i]).normalize());

type Wall = [a: THREE.Vector2, b: THREE.Vector2];
const warned = new Set<string>();
function warnOnce(style: string) {
  if (warned.has(style)) return;
  warned.add(style);
  console.warn(`Skipping ${style} house front: non-finite position.`);
}

/** Draws the fronts of the houses near a spot, nearest first. Give it the squares around the view. It yields each finished batch, and nothing after a step without one. In the end it returns how far away the last house with a front is. */
export function* houseFronts(squares: Rows[], ground: Ground, x: number, z: number, walking: boolean, small: boolean, shops: readonly ShopSpace[] = [], /** Collects the walls that got a front. */ walls: Wall[] = []): Generator<THREE.BufferGeometry | undefined, number> {
  const near: { away: number; style: string; mark: Mark; part: Part; all: Part[] }[] = [], reach = walking ? REACH.walking : REACH.above;
  for (const rows of squares) {
    yield;
    if (!rows.h) continue;
    const groups = new Map<number, Part[]>();
    for (const list of [rows.p, rows.t]) for (const p of list) { const own = groups.get(p[8]); if (own) own.push(p); else groups.set(p[8], [p]); }
    for (const [style, marks] of Object.entries(rows.h)) if (Object.hasOwn(FRONTS, style)) for (const mark of marks) {
      const all = groups.get(mark[0]), part = all?.[mark[1]];
      if (!part) continue;
      const away = Math.hypot((part[10] as number) / 2 - x, (part[11] as number) / 2 + z);
      if (away < reach) near.push({ away, style, mark, part, all: all! });
    }
  }
  near.sort((a, b) => a.away - b.away);
  const fresh = () => cornersOf({ position: 3, normal: 3, aWall: 2, aBuild: 4, aPaint: 3 });
  let mesh = fresh(), left = (small ? MOST.small : MOST.large) * 3;
  for (const { away, style, mark, part, all } of near) {
    yield;
    const [group, , front, free, gap, shop, walk] = mark, ring = pairs(part.slice(10) as number[]), { foot, rise } = footing(ground, all.flatMap((p) => pairs(p.slice(10) as number[]))), eaves = (part[0] - part[3]) / 2 + rise, seed = (group * 7.31) % 97;
    if (!Number.isFinite(foot) || !Number.isFinite(eaves)) { warnOnce(style); continue; }
    const draw = FRONTS[style], way = side(ring, front);
    const sides = ring.map((a, i) => {
      const b = ring[(i + 1) % ring.length], len = a.distanceTo(b), street = !!way && (b.x - a.x) * way.x + (b.y - a.y) * way.y > len * 0.9;
      return { a, b, len, street, free: Math.floor(free / 2 ** i) % 2 === 1 };
    });
    // Where the front steps back, only its widest other wall can have the door.
    const beside = sides.reduce((best, w, i) => (i !== front && w.street && w.free && w.len > (sides[best]?.len ?? 0) ? i : best), -1);
    const keepIfFinite = mesh.checkpoint(), before = walls.length;
    for (let i = 0; i < ring.length; i++) {
      const { a, b, len, street, free: open } = sides[i];
      if (len < 0.4 || (i !== front && (!(HOUSES[style].around || (HOUSES[style].wings && street)) || !open))) continue;
      const spaces = spacesOn(a, b, foot, shops);
      walls.push([a, b]);
      const dx = (b.x - a.x) / len, dy = (b.y - a.y) / len, k = kit(mesh, { a, dx, dy, len, foot }, seed, spaces);
      draw({ k, len, eaves, wall: rgb(part[6] || HOUSES[style].walls[0]), roof: rgb(part[7] || HOUSES[style].roofs[0]), roll: (salt) => rollOf(group, salt), front: i === front, street, beside: i === beside ? sides[front].len : 0, gap: gap / 10, shop: shop === 1 || spaces.length > 0, fine: away < FINE, base: part[1] ? part[1] / 2 + rise : 0, lift: rise, under: (u, v) => ground(a.x + dx * u + dy * v, -(a.y + dy * u - dx * v)) - foot, round: part[2] === ROOF.vault, nth: mark[1] * 9 + i, walk: walk / 10, gable: gableOn(ring, part, i, eaves) });
    }
    if (!keepIfFinite()) { walls.length = before; warnOnce(style); continue; }
    if (mesh.used() < Math.min(left, BATCH * 3)) continue;
    left -= mesh.used();
    yield mesh.done(true);
    mesh = fresh();
    if (left <= 0) return away;
  }
  if (mesh.used()) yield mesh.done(true);
  return reach;
}

/** Keeps the fronts around the view on the map. `near` works for about a millisecond each time and says whether there is more to do. */
export function frontsOf(scene: THREE.Scene, ground: Ground, paint: () => THREE.Material, small: boolean, /** The middle and the reach of the finished fronts, for walls that have painted openings further out. */ faced = new THREE.Vector3()) {
  // While new fronts are made, the old ones stay. Where both stand they are the same.
  let drawn: THREE.Mesh[] = [], old: THREE.Mesh[] = [], making: ReturnType<typeof houseFronts> | undefined, at = { x: Infinity, z: Infinity, made: -1, walking: false };
  let minded: readonly ShopSpace[] = [], walls: Wall[] = [], started = 0;
  const drop = (list: THREE.Mesh[]) => { for (const m of list.splice(0)) { m.removeFromParent(); m.geometry.dispose(); } };
  return {
    clear() { making = undefined; faced.z = 0; at.x = Infinity; drop(old); drop(drawn); },
    near(squares: { box: Square["box"]; rows: Rows }[], x: number, z: number, made: number, walking: boolean, /** The wall that shops take, while someone walks there. */ shops: readonly ShopSpace[] = []) {
      // Shops go up one after another, so their houses are drawn again at most once a second.
      if (shops !== minded && !making && performance.now() - started > 1000) {
        const before = new Set(minded), fresh = shops.filter((s) => !before.has(s));
        minded = shops;
        if (fresh.length && walls.some(([a, b]) => spacesOn(a, b, 0, fresh).length)) at.made = NaN;
      }
      if (at.made !== made || at.walking !== walking || Math.hypot(x - at.x, z - at.z) > (walking ? 40 : 80)) {
        started = performance.now(); minded = shops; walls = [];
        at = { x, z, made, walking };
        old.push(...drawn);
        drawn = [];
        const far = 2 * REACH.above;
        making = houseFronts(squares.filter(({ box: b }) => b[0] <= 2 * x + far && b[2] >= 2 * x - far && b[1] <= -2 * z + far && b[3] >= -2 * z - far).map((s) => s.rows), ground, x, z, walking, small, shops, walls);
      }
      if (!making) return false;
      const start = performance.now();
      while (performance.now() - start < 1.2) {
        const { done, value } = making.next();
        if (value instanceof THREE.BufferGeometry) { const own = new THREE.Mesh(value, paint()); own.renderOrder = 10; scene.add(own); drawn.push(own); return true; }
        if (!done) continue;
        making = undefined;
        faced.set(at.x, at.z, value ?? 0);
        drop(old);
        return false;
      }
      return true;
    },
  };
}
