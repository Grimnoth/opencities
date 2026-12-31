import * as THREE from "three";
import { bayOf, facadeOf, rollOf } from "../facades.ts";
import { holds, type Solid } from "../pick.ts";
import { FACADE, type Homes, type HomeShares, type Look } from "../shaders.ts";
import type { World } from "./collide.ts";
import type { Yard } from "./fences.ts";
import type { Roads } from "./roads.ts";
import type { Sign } from "./shops.ts";
import { sidewalkWidth } from "./sidewalk-width.ts";
import { trimFragment, trimVertex } from "./trim.ts";

/** A single house, and the largest block of joined ones, in square meters. Past that it is a hall or a store. */
const ONE = 420, MOST = 6000;
const FADE = 96, FINE = 48, STEP = 8, DEEP = 26;
/** Sizes and spots along a wall: how far along it, how high, how far out, then width, height and depth. */
type Box = [along: number, y: number, out: number, w: number, h: number, d: number, color: THREE.Color];
/** What one house wears. `fine` is iron too thin to see from down the street. */
type Dress = { plain: Float32Array; fine: Float32Array };
const SIZE = 19;

const paint = (hex: string) => { const n = parseInt(hex.slice(1), 16); return new THREE.Color().setRGB((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const STUCCO = "#e9e4d8", GLASS = paint("#3b4146");
const shade = (c: THREE.Color, k: number) => c.clone().multiplyScalar(k);

/** Whether a house may be dressed: a small one of one or two floors or a block of joined ones, whose walls are drawn as ordinary ones. */
export function takesHome({ ring, low, high, flat, house, site, contributed }: Solid) {
  const tall = high - low;
  if (!(flat ?? house) || site || contributed || ring.length > (flat ? 40 : 90) || tall < 2.3 || tall >= (flat ? 8 : 11)) return false;
  const area = Math.abs(THREE.ShapeUtils.area(ring));
  return area >= 24 && area <= (flat ? ONE : MOST);
}

/** The shares for a house here: those of the town it stands in, or else the city's own. */
export function sharesAt(homes: Homes, town: readonly [x: number, z: number] | null, x: number, z: number): HomeShares {
  return homes.town && town && Math.hypot(x - town[0], z - town[1]) < homes.town.reach ? homes.town : homes;
}

/** Whether a line crosses a box that is `wide` and `deep`. The line's corners are measured from the middle of the box. */
function enters(line: readonly (readonly [u: number, v: number])[], wide: number, deep: number) {
  return line.some((b, i) => {
    if (!i) return false;
    const a = line[i - 1];
    let from = 0, to = 1;
    for (const [k, half] of [[0, wide / 2], [1, deep / 2]] as const) {
      const d = b[k] - a[k];
      if (Math.abs(d) < 1e-9) { if (Math.abs(a[k]) > half) return false; continue; }
      const p = (-half - a[k]) / d, q = (half - a[k]) / d;
      from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q));
    }
    return from < to;
  });
}

/** Works out one house. The same house always gets the same things, whoever walks past. `recorded` are the fences on the map, which a porch leaves alone. */
export function dressOf(s: Solid, world: World, roads: Roads, look: Look, town: readonly [x: number, z: number] | null, recorded?: Pick<Yard, "near">): Dress | null {
  const homes = look.homes!, row = (s.flat ?? s.house)!, index = row[0], tall = s.high - s.low, foot = s.low;
  const { ring } = s, joined = !s.flat && Math.abs(THREE.ShapeUtils.area(ring)) > ONE, turn = Math.sign(THREE.ShapeUtils.area(ring)), roll = (salt: number) => rollOf(index, salt);
  const pick = (colors: string[], salt: number) => paint(colors[Math.floor(roll(salt) * colors.length) % colors.length]);
  const share = sharesAt(homes, town, ring[0].x, -ring[0].y);
  // Match the window bays in buildingGeometry, and the panes and floors in the wall shader.
  const punched = facadeOf(row[2] / 2, roll(1), look.glass) === FACADE.punched, bay = bayOf(facadeOf(row[2] / 2, roll(1), look.glass), 0, row[2] / 2, (index * 7.31) % 97, look.front);
  const span = Math.max(2.6, tall - (tall > 7 ? 1.2 : 0.3)), floors = Math.max(1, Math.floor(span / 3.5 + 0.5)), floor = span / floors;
  const sill = (look.front?.sill ?? 0.28) * floor, head = (look.front ? 0.82 : 0.8) * floor, half = bay * (0.53 - (look.front?.inset ?? 0.27));
  const walls: { x: number; z: number; nx: number; nz: number; long: number; from: number; bays: number; room: number; /** Faces the street. */ faces: boolean }[] = [];
  let bays = 0, front = -1, nearest = DEEP;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], long = a.distanceTo(b);
    if (long < 0.05) return;
    const whole = long > bay * 1.5, from = whole ? Math.ceil(bays) : bays, count = whole ? Math.round(long / bay) : long / bay;
    bays = from + count;
    const nx = ((b.y - a.y) / long) * turn, nz = ((b.x - a.x) / long) * turn, x = (a.x + b.x) / 2, z = -(a.y + b.y) / 2;
    const room = roads.edge(x, z);
    if (long < 3 || room >= DEEP + 10 || room < -4) return;
    // A wall against the next house has nothing on it.
    if (world.near(x + nx, z + nz, 1).some((o) => o !== s && holds(o.ring, x + nx, -(z + nz)))) return;
    const faces = room < DEEP && roads.edge(x + nx * 2, z + nz * 2) <= room - 1;
    if (faces && room < nearest - 0.5) { front = walls.length; nearest = room; }
    walls.push({ x, z, nx, nz, long, from, bays: count, room, faces });
  });
  if (front < 0) return null;

  const plain: number[] = [], fine: number[] = [], seat = new THREE.Object3D();
  const put = (into: number[], w: (typeof walls)[number], [along, y, out, wide, high, deep, color]: Box) => {
    seat.position.set(w.x + w.nz * along + w.nx * out, y, w.z - w.nx * along + w.nz * out);
    seat.rotation.y = Math.atan2(w.nx, w.nz);
    seat.scale.set(wide, high, deep);
    seat.updateMatrix();
    into.push(...seat.matrix.elements, color.r, color.g, color.b);
  };
  const coping = pick(homes.coping, 31), iron = pick(homes.iron, 32), base = pick(homes.coping, 34), stucco = paint(STUCCO);
  for (const [k, w] of walls.entries()) {
    const main = k === front, ground = world.ground(w.x + w.nx * 0.5, w.z + w.nz * 0.5);
    /** The street right before a spot on this wall, and the threshold there. On a slope a house stands on its lowest corner, so the street can be higher than its foot. */
    const step = (u: number) => { const under = world.ground(w.x + w.nz * u + w.nx * 0.5, w.z - w.nx * u + w.nz * 0.5); return { under, sill: Math.max(foot, under) }; };
    // Walls over 7 m have a parapet, whose top rooftops.ts paints 3 cm above it and 32 cm deep. This one covers that.
    put(plain, w, tall > 7 ? [0, s.high - 0.05, -0.09, w.long + 0.12, 0.2, 0.5, coping] : [0, s.high - 0.07, 0.05, w.long + 0.12, 0.2, 0.22, coping]);
    put(plain, w, [0, (ground + foot + 0.42) / 2, 0.015, w.long, Math.max(0.2, foot + 0.42 - ground), 0.07, shade(base, 0.82)]);
    // The middle of every whole window on this wall, in meters from the middle of the wall.
    const spots: number[] = [], last = w.from + w.bays;
    for (let n = Math.ceil(w.from - 0.5); n + 0.5 < last; n++) {
      const u = ((n + 0.5 - w.from) / w.bays - 0.5) * w.long * turn;
      if (Math.abs(u) + half < w.long / 2) spots.push(u);
    }
    const free = new Set(spots), wide = (w.long / w.bays) * 0.86;
    // A block of joined houses has a way in for every front of about 9 m, on each of its streets.
    const each = joined ? Math.max(2, Math.round(9 / (w.long / w.bays))) : spots.length;
    if (main || (joined && w.faces)) for (let first = 0, n = 0; first < spots.length; first += each, n++) {
      const own = spots.slice(first, first + each), dice = (salt: number) => roll(salt + 20 * n + 7 * (joined ? k : 0));
      const at = Math.floor(dice(35) * own.length) % own.length, metal = pick(homes.doors, 33 + 20 * n);
      // A car needs a wide bay of its own, beside the way in.
      const gate = own[(at + 1) % own.length], drive = step(gate), clearance = Math.min(2.35, s.high - drive.sill - 0.35);
      if (own.length > 1 && clearance >= 1.9 && dice(36) < share.gates) {
        const u = gate, { under, sill: base } = drive, w2 = Math.min(3, wide), top = base + clearance, solid = dice(37) < 0.55, rib = solid ? shade(metal, 0.78) : iron;
        free.delete(u);
        put(plain, w, [u, (under + top) / 2, 0.05, w2, top - under, 0.1, solid ? metal : shade(iron, 0.35)]);
        put(plain, w, [u, top + 0.07, 0.09, w2 + 0.24, 0.14, 0.2, stucco]);
        // The wall would have a window here, and on a high floor its top would show over the gate.
        if (foot + head > top) put(plain, w, [u, (top + foot + head) / 2 + 0.04, 0.03, half * 2 + 0.16, foot + head - top + 0.08, 0.08, stucco]);
        const bars = solid ? 5 : 11;
        for (let i = 0; i <= bars; i++) put(fine, w, [u + (i / bars - 0.5) * (w2 - 0.08), base + clearance / 2, 0.12, solid ? 0.035 : 0.045, clearance - 0.1, 0.05, rib]);
        put(fine, w, [u, base + clearance / 2, 0.125, w2, 0.07, 0.05, rib]);
      }
      const u = own[at], { under, sill: base } = step(u);
      // Where the street is so high that no door fits under the roof, the wall keeps its window.
      if (base + 2.1 > s.high) continue;
      const top = Math.max(foot + head, base + 2.1);
      free.delete(u);
      // A metal door with a barred light beside it, over the window that the wall would have there.
      put(plain, w, [u, (under + top) / 2, 0.035, half * 2 + 0.16, top - under, 0.09, stucco]);
      put(plain, w, [u - half * 0.32, (under + base + 2.05) / 2, 0.07, half * 1.2, base + 2.05 - under, 0.09, metal]);
      put(plain, w, [u + half * 0.66, base + 1.35, 0.07, half * 0.52, 1.4, 0.07, GLASS]);
      for (let i = 0; i < 3; i++) put(fine, w, [u + half * (0.48 + 0.18 * i), base + 1.35, 0.13, 0.03, 1.4, 0.03, iron]);
    }
    if (punched && roll(38) < share.bars) for (const u of free) for (let f = 0; f < floors; f++) {
      const low = foot + f * floor + sill, high = foot + f * floor + head, mid = (low + high) / 2;
      put(plain, w, [u, low - 0.06, 0.07, half * 2 + 0.16, 0.1, 0.2, stucco]);
      const n = Math.max(4, Math.round((half * 2) / 0.24));
      for (let i = 0; i <= n; i++) put(fine, w, [u + (i / n - 0.5) * half * 2, mid, 0.13, 0.03, high - low, 0.03, iron]);
      for (const y of [low + 0.12, mid, high - 0.12]) put(fine, w, [u, y, 0.13, half * 2, 0.035, 0.035, iron]);
    }
    if (!main || joined) continue;
    // What stands in front of a house leaves the whole sidewalk of every street around it free, also of a wider one at the corner.
    const beyond = (x: number, z: number) => [...roads.near(x, z, 40)].reduce((least, p) => Math.min(least, roads.away(p, x, z) - p.width / 2 - sidewalkWidth(p.width)), 40);
    const yard = Math.min(4.2, beyond(w.x, w.z) - 0.4), clear = (d: number) => [-0.5, -0.25, 0, 0.25, 0.5].every((t) => {
      const x = w.x + w.nz * w.long * t + w.nx * d, z = w.z - w.nx * w.long * t + w.nz * d;
      return beyond(x, z) >= 0.15 && Math.abs(world.ground(x, z) - ground) < 0.35 && !world.near(x, z, 1).some((o) => o !== s && holds(o.ring, x, -z));
    });
    const floorAt = Math.max(foot, ground), under = Math.min(2.75, s.high - floorAt - 0.3);
    const pw = Math.max(3, w.long * (0.55 + 0.4 * roll(40))), size = Math.min(w.long, pw), u = (roll(41) - 0.5) * (w.long - size);
    const fenced = () => recorded?.near(w.x, w.z, w.long).some((f) => f.lines.some((line) => enters(line.map(([x, z]) => [(x - w.x) * w.nz - (z - w.z) * w.nx - u, (x - w.x) * w.nx + (z - w.z) * w.nz - 0.95] as const), size - 0.1, 1.7)));
    if (yard >= 1.7 && under >= 2 && roll(39) < share.porches && clear(1.7) && !fenced()) {
      const y = floorAt + under;
      put(plain, w, [u, y, 0.85, size, 0.16, 1.8, stucco]);
      put(plain, w, [u, y + 0.03, 1.76, size + 0.1, 0.24, 0.12, coping]);
      for (const side of size > 5.5 ? [-1, 0, 1] : [-1, 1]) put(plain, w, [u + side * (size / 2 - 0.14), (y + ground) / 2, 1.6, 0.22, y - ground, 0.22, stucco]);
      put(plain, w, [u, ground + 0.06, 0.9, size, 0.14, 1.8, shade(coping, 0.8)]);
    }
  }
  return { plain: Float32Array.from(plain), fine: Float32Array.from(fine) };
}

/** The painted strip behind a shop's sign: how far it reaches to each side, up to the end of the wall or halfway to the next sign. */
export function stripOf(sign: Sign, others: readonly Sign[]): [from: number, to: number] | null {
  const { x, z, nx, nz, wall, wide } = sign, along = (px: number, pz: number) => (px - x) * nz - (pz - z) * nx;
  let from = -wide / 2 - 2.2, to = wide / 2 + 2.2, found = false;
  for (const [i, a] of wall.ring.entries()) {
    const b = wall.ring[(i + 1) % wall.ring.length];
    if ([a, b].some((p) => Math.abs((p.x - x) * nx + (-p.y - z) * nz) > 0.4)) continue;
    const u = along(a.x, -a.y), v = along(b.x, -b.y);
    if (Math.min(u, v) > 0 || Math.max(u, v) < 0) continue;
    from = Math.max(from, Math.min(u, v)); to = Math.min(to, Math.max(u, v)); found = true;
  }
  if (!found) return null;
  for (const o of others) {
    if (o === sign || o.nx * nx + o.nz * nz < 0.95 || Math.abs((o.x - x) * nx + (o.z - z) * nz) > 0.5) continue;
    const u = along(o.x, o.z), edge = u - Math.sign(u) * Math.max(o.wide / 2, Math.abs(u) / 2);
    if (u > 0) to = Math.min(to, edge); else from = Math.max(from, edge);
  }
  return to - from > 1 && from < 0 && to > 0 ? [from, to] : null;
}

/**
 * The painted strips behind shop signs, in a place whose style has `awnings`, and small houses up close, where it has `homes`: a coping along the roof, a painted foot, a metal door, a car gate, iron over the windows and a porch.
 * They are typical of the place, not a record of one house. Like the trim, they never stop anyone, and nothing here is made until someone walks.
 */
export function homesOf(scene: THREE.Scene, world: World, roads: Roads, look: Look, uniforms: Record<string, THREE.IUniform>, small: boolean, town: readonly [x: number, z: number] | null, recorded?: Pick<Yard, "near">) {
  if (!look.homes && !look.street?.awnings) return null;
  const limit = small ? 1400 : 5200, material = new THREE.ShaderMaterial({ vertexShader: trimVertex, fragmentShader: trimFragment, uniforms });
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, limit);
  boxes.setColorAt(0, new THREE.Color());
  boxes.count = 0; boxes.frustumCulled = false;
  scene.add(boxes);
  const known = new WeakMap<Solid, Dress | null>();
  let px = Infinity, pz = Infinity, before: Solid[] | undefined, wanted: Solid[] = [], next = 0, taken: ReadonlySet<Solid> = new Set(), signs = -1;
  const add = (rows: Float32Array) => {
    const n = rows.length / SIZE;
    if (boxes.count + n > limit) return false;
    const at = boxes.instanceMatrix.array, color = boxes.instanceColor!.array;
    for (let i = 0; i < n; i++) {
      at.set(rows.subarray(i * SIZE, i * SIZE + 16), (boxes.count + i) * 16);
      color.set(rows.subarray(i * SIZE + 16, (i + 1) * SIZE), (boxes.count + i) * 3);
    }
    boxes.count += n;
    return true;
  };
  const seat = new THREE.Object3D(), cloths = (look.street?.awnings ?? []).map(paint);
  const stripe = (s: Sign, up: readonly Sign[]) => {
    const reach = cloths.length && s.y + 0.6 < s.wall.high ? stripOf(s, up) : null;
    if (!reach) return new Float32Array(0);
    const [from, to] = reach, mid = (from + to) / 2, color = cloths[[...s.shop.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % cloths.length];
    seat.position.set(s.x + s.nz * mid + s.nx * 0.03, s.y, s.z - s.nx * mid + s.nz * 0.03);
    seat.rotation.y = Math.atan2(s.nx, s.nz);
    seat.scale.set(to - from, 1.15, 0.08);
    seat.updateMatrix();
    return Float32Array.from([...seat.matrix.elements, color.r, color.g, color.b]);
  };
  return {
    /** `shops` holds the buildings with a shop sign, which keep their walls free. `revision` says when they changed. */
    follow(x: number, z: number, contact: Solid[], shops?: { revision: () => number; up: () => Sign[] } | null) {
      const revision = shops?.revision() ?? -1;
      if (before !== contact || revision !== signs || Math.hypot(x - px, z - pz) >= STEP) {
        px = x; pz = z; before = contact;
        if (revision !== signs) { signs = revision; taken = new Set(shops!.up().map((s) => s.wall)); }
        const far = new Map<Solid, number>();
        if (look.homes) for (const s of world.near(x, z, FADE)) if (!taken.has(s) && takesHome(s)) far.set(s, Math.hypot(Math.max(s.box.min.x - x, 0, x - s.box.max.x), Math.max(s.box.min.z - z, 0, z - s.box.max.z)));
        wanted = [...far.keys()].filter((s) => far.get(s)! < FADE).sort((a, b) => far.get(a)! - far.get(b)!);
        next = 0; boxes.count = 0;
        const up = shops?.up() ?? [];
        for (const s of up) if (Math.hypot(s.x - x, s.z - z) < FADE) add(stripe(s, up));
        boxes.instanceMatrix.needsUpdate = boxes.instanceColor!.needsUpdate = true;
      }
      if (next >= wanted.length) return;
      // Houses seen before go up at once, and new ones a few at a time, so nobody feels it.
      const until = performance.now() + 1.5;
      while (next < wanted.length) {
        const s = wanted[next];
        let dress = known.get(s);
        if (dress === undefined) {
          if (performance.now() > until) break;
          known.set(s, (dress = dressOf(s, world, roads, look, town, recorded)));
        }
        next++;
        if (!dress) continue;
        if (!add(dress.plain)) { next = wanted.length; break; }
        if (Math.hypot(Math.max(s.box.min.x - x, 0, x - s.box.max.x), Math.max(s.box.min.z - z, 0, z - s.box.max.z)) < FINE) add(dress.fine);
      }
      boxes.instanceMatrix.needsUpdate = boxes.instanceColor!.needsUpdate = true;
    },
    dispose() { boxes.removeFromParent(); boxes.dispose(); boxes.geometry.dispose(); material.dispose(); },
  };
}
