import * as THREE from "three";
import { postOf } from "../postbox-kinds.mjs";
import type { World } from "./collide.ts";
import { join, paintOf } from "./posts.ts";
import type { Piece, Roads } from "./roads.ts";
import type { Post } from "./things.ts";

export type Kind = "usual" | "pillar" | "oval" | "smooth" | "hexagon" | "parcel" | "lamp" | "wall";
/** `postboxes.json`, which the builder writes. */
export type BoxFile = { boxes: [id: string, lat: number, lon: number, kind?: Kind, paint?: string][] };
type Part = [shape: THREE.BufferGeometry, color: string];
/** One kind of postbox. It stands on 0, 0 and its front faces south, toward +z. `wide` and `deep` are its size on the ground, in meters. */
export type Look = { wide: number; deep: number; tall: number; /** It also hangs on a wall, when it is right beside one. `up` is how high its underside hangs. */ hang?: { up: number; make: (paint: string) => Part[] }; /** It is only ever on a wall, or in a small pier of its own. */ built?: boolean; make: (paint: string) => Part[] };
const REACH = 280, AGAIN = 70, MOST = 256;
const DARK = "#1d1f21", PLATE = "#c4c2b8", STEEL = "#8d9294", BRICK = "#8a5a45";

const block = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const drum = (r: number, h: number, y: number, top = r, sides = 20) => new THREE.CylinderGeometry(top, r, h, sides).rotateY(Math.PI / sides).translate(0, y + h / 2, 0);
/** A box whose top is an arch seen from the front. `rise` is how much of its height is arch. */
const arched = (w: number, h: number, d: number, rise: number, y: number) => {
  const s = new THREE.Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, h - rise);
  s.absellipse(0, h - rise, w / 2, rise, 0, Math.PI, false, 0);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }).translate(0, y, -d / 2);
};
/** A box whose top slopes down toward the front, by `drop`. */
const sloped = (w: number, h: number, d: number, drop: number, y: number) => {
  const s = new THREE.Shape().moveTo(-d / 2, 0).lineTo(d / 2, 0).lineTo(d / 2, h - drop).lineTo(-d / 2, h);
  return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(w / 2, y, 0);
};
/** The slot and the plate with collection times, on a front that is `z` ahead of the middle. */
const face = (w: number, y: number, z: number, plate = PLATE): Part[] => [[block(w * 0.62, 0.045, 0.02, 0, y, z), DARK], [block(w * 0.42, 0.17, 0.02, 0, y - 0.3, z), plate]];

/** A round pillar with a cap, as in the UK and wherever its post once built them. */
const pillar = (base: string, flat = 1): Look => ({
  wide: 0.52 * flat, deep: 0.52, tall: 1.6,
  make: (paint) => {
    const wide = (g: THREE.BufferGeometry) => g.scale(flat, 1, 1), slot = (x: number): Part[] => [[block(0.27, 0.05, 0.05, x, 1.24, 0.215), DARK], [block(0.17, 0.22, 0.03, x, 0.92, 0.222), PLATE]];
    return [[wide(drum(0.26, 0.2, 0, 0.255)), base], [wide(drum(0.23, 1.16, 0.2)), paint], [wide(drum(0.275, 0.05, 1.36)), paint], [wide(drum(0.25, 0.06, 1.41)), paint], [wide(drum(0.275, 0.05, 1.47)), paint], [wide(drum(0.25, 0.08, 1.52, 0.12)), paint],
      // The door's edge.
      [wide(drum(0.236, 0.02, 0.34)), base], ...(flat > 1 ? [...slot(-0.17), ...slot(0.17)] : slot(0))];
  },
});
const smooth: Look = { wide: 0.48, deep: 0.48, tall: 1.6, make: (paint) => [[drum(0.225, 0.22, 0), DARK], [drum(0.235, 1.3, 0.22), paint], [drum(0.235, 0.05, 1.52, 0.19), paint], ...face(0.42, 1.27, 0.225)] };
const hexagon: Look = { wide: 0.6, deep: 0.55, tall: 1.75, make: (paint) => [[drum(0.3, 0.2, 0, 0.28, 6), DARK], [drum(0.25, 1.15, 0.2, 0.25, 6), paint], [drum(0.31, 0.09, 1.35, 0.31, 6), paint], [drum(0.3, 0.14, 1.44, 0.08, 6), paint], [new THREE.SphereGeometry(0.075, 10, 7).translate(0, 1.64, 0), paint], ...face(0.36, 1.18, 0.215)] };
/** A closed box that stands on the ground. */
const cabinet = (w: number, h: number, d: number, base: string, slots = 1): Look => ({ wide: w, deep: d, tall: h, make: (paint) => [[block(w * 0.94, 0.14, d * 0.94, 0, 0, 0), base], [sloped(w, h - 0.14, d, 0.07, 0.14), paint], ...Array.from({ length: slots }, (_, i) => face(w / slots, h - 0.3, d / 2, PLATE).map(([g, c]): Part => [g.translate((i - (slots - 1) / 2) * (w / slots), 0, 0), c])).flat()] });
/** A box that hangs on a wall or stands on one post or two. `rise` is the arch of its top, and 0 is a sloping top. */
const letters = (w: number, h: number, d: number, { rise = 0, top = 1.5, post = STEEL, legs = 1, thick = 0.07, trim }: { rise?: number; top?: number; post?: string; legs?: 1 | 2; thick?: number; trim?: string }): Look => {
  const box = (y: number) => (paint: string): Part[] => [[rise ? arched(w, h, d, rise, y) : sloped(w, h, d, 0.05, y), paint], ...(trim ? [[block(w + 0.05, h * 0.24, d + 0.03, 0, y + h * 0.7, 0), trim] as Part, [block(w + 0.05, 0.03, d + 0.03, 0, y, 0), trim] as Part] : []), ...face(w, y + h * 0.8 - rise * 0.6, d / 2 + (trim ? 0.015 : 0)).map(([g, c], i): Part => [i ? g.scale(1, 0.75, 1).translate(0, (y + h * 0.45) * 0.25 + 0.03, 0) : g, c])];
  const y = top - h;
  return { wide: w, deep: d, tall: top, hang: { up: y, make: box(y) }, make: (paint) => [...box(y)(paint), ...(legs === 1 ? [0] : [-w / 2 + thick, w / 2 - thick]).map((x): Part => [block(thick * (legs === 1 ? 1.4 : 1), y + 0.02, thick, x, 0, 0), post === "" ? paint : post])] };
};
/** A plate in a wall. Where the map has no wall for it, it gets the brick pier that such a box is often built into. */
const wall: Look = { wide: 0.6, deep: 0.45, tall: 1.5, built: true, hang: { up: 0.75, make: (paint) => [[block(0.3, 0.66, 0.05, 0, 0.75, 0), paint], [block(0.33, 0.05, 0.1, 0, 1.38, 0.01), paint], ...face(0.28, 1.27, 0.03)] },
  make: (paint) => [[block(0.6, 1.5, 0.45, 0, 0, 0), BRICK], [block(0.68, 0.08, 0.53, 0, 1.5, 0), "#b9b2a4"], ...wall.hang!.make(paint).map(([g, c]): Part => [g.translate(0, 0, 0.23), c])] };
const british = (base: string): Partial<Record<Kind, Look>> => ({ usual: pillar(base), pillar: pillar(base), oval: pillar(base, 1.65), smooth, hexagon, parcel: cabinet(0.66, 1.52, 0.6, DARK), lamp: letters(0.27, 0.55, 0.2, { rise: 0.07, top: 1.45, post: "#3a3d3f", thick: 0.08 }), wall });

/** The blue box of the US: a rounded top and four short legs. */
const collection: Look = { wide: 0.52, deep: 0.55, tall: 1.27, make: (paint) => [[arched(0.52, 1.07, 0.55, 0.24, 0.2), paint], ...[-1, 1].flatMap((x) => [-1, 1].map((z): Part => [block(0.07, 0.22, 0.07, x * 0.215, 0, z * 0.23), paint])), [block(0.42, 0.24, 0.03, 0, 0.87, 0.28), "#1d3a6b"], [block(0.34, 0.03, 0.05, 0, 1.08, 0.29), "#c9cdd0"], [block(0.2, 0.13, 0.02, 0, 0.62, 0.28), PLATE]] };

/** The yellow pillar of Correos: a fat cylinder on a wider plinth, under a domed cap that overhangs it. Its door is plain, with the collection plate beside the seam. */
const correos: Look = { wide: 0.74, deep: 0.74, tall: 1.49, make: (paint) => [[drum(0.34, 0.4, 0, 0.325), paint], [drum(0.3, 0.68, 0.4), paint], [drum(0.305, 0.16, 1.08), paint], [drum(0.37, 0.07, 1.24, 0.36), paint], [new THREE.SphereGeometry(0.36, 18, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1).translate(0, 1.31, 0), paint], [block(0.32, 0.045, 0.03, 0, 1.16, 0.305), DARK], [block(0.11, 0.15, 0.02, 0, 0.64, 0).rotateY(0.66).translate(0.185, 0, 0.238), PLATE], [block(0.012, 0.62, 0.015, 0, 0.44, 0).rotateY(0.9).translate(0.235, 0, 0.19), "#c78f00"]] };

/** What postboxes look like in each country, drawn from openly licensed photos on Wikimedia Commons. The sizes are estimates. A kind that isn't listed looks like the usual one. */
export const LOOKS: Record<string, Partial<Record<Kind, Look>> & { usual: Look }> = {
  gb: { ...british(DARK), usual: pillar(DARK) },
  ie: { ...british("#17211b"), usual: pillar("#17211b") },
  za: { ...british(DARK), usual: pillar(DARK) },
  in: { ...british(DARK), usual: pillar(DARK) },
  pt: { ...british(DARK), usual: pillar(DARK), wall: letters(0.36, 0.44, 0.2, {}) },
  hk: { ...british("#413e78"), usual: letters(0.5, 0.85, 0.42, { rise: 0.1, top: 1.5, post: "#413e78", thick: 0.2 }) },
  au: { usual: letters(0.5, 0.85, 0.45, { rise: 0.09, top: 1.35, post: "#3b3f42", thick: 0.09 }) },
  nz: { usual: letters(0.5, 0.7, 0.42, { top: 1.4, post: DARK, thick: 0.12, trim: "#b9bdbf" }) },
  ae: { usual: letters(0.46, 0.75, 0.38, { rise: 0.22, top: 1.45 }) },
  th: { usual: letters(0.46, 0.68, 0.35, { rise: 0.14, top: 1.4, post: "#33373a", thick: 0.1 }), pillar: cabinet(0.46, 1.4, 0.46, DARK) },
  jp: { usual: letters(0.48, 0.72, 0.42, { top: 1.4, post: "#3a3431", thick: 0.17 }), pillar: pillar(DARK) },
  us: { usual: collection },
  ca: { usual: { wide: 0.56, deep: 0.56, tall: 1.35, make: (paint) => [[block(0.54, 0.32, 0.54, 0, 0, 0), "#8b9092"], [sloped(0.56, 1.03, 0.56, 0.12, 0.32), paint], [block(0.5, 0.07, 0.03, 0, 1.08, 0.28), "#c5c8ca"], [block(0.5, 0.12, 0.02, 0, 0.93, 0.28), "#2a4a9a"]] } },
  sg: { usual: cabinet(0.95, 1.3, 0.5, "#c5c9cb", 2) },
  il: { usual: cabinet(0.45, 1.25, 0.42, "#8f2023") },
  de: { usual: letters(0.55, 0.5, 0.34, { top: 1.4 }), pillar: cabinet(0.45, 1.3, 0.42, "#5e6265") },
  fr: { usual: letters(0.48, 0.55, 0.32, { rise: 0.05, top: 1.4, post: "", thick: 0.11 }), pillar: cabinet(0.55, 1.35, 0.5, "#b8931b") },
  nl: { usual: letters(0.72, 0.5, 0.36, { rise: 0.04, top: 1.35, legs: 2 }) },
  se: { usual: letters(0.4, 0.5, 0.3, { rise: 0.08, top: 1.35, thick: 0.13 }) },
  fi: { usual: cabinet(0.36, 1.25, 0.32, "#77797a"), wall: letters(0.36, 0.55, 0.25, {}), lamp: letters(0.4, 0.6, 0.28, {}) },
  cz: { usual: letters(0.5, 0.42, 0.24, { top: 1.4, legs: 2, trim: "#a2a7a8", thick: 0.05 }) },
  pl: { usual: letters(0.5, 0.42, 0.28, { top: 1.4, post: "", thick: 0.08 }), pillar: cabinet(0.42, 1.25, 0.38, "#7d1a18") },
  hu: { usual: letters(0.42, 0.5, 0.26, { top: 1.4, post: "#4a4d4f" }), pillar: cabinet(0.42, 1.2, 0.38, DARK) },
  it: { usual: letters(0.46, 0.68, 0.24, { rise: 0.04, top: 1.45, legs: 2, thick: 0.05 }) },
  es: { usual: correos },
};
const lookOf = (country: string, kind: Kind = "usual") => LOOKS[country][kind] ?? LOOKS[country].usual;

/** The nearest wall that faces the open air: its foot, which way it faces, and how far off it is. Below zero, the spot is inside the building. */
export function wallBy(world: World, x: number, z: number, far: number, room = 0.3) {
  const y = world.ground(x, z), solids = world.near(x, z, far).filter((s) => !s.rough && !s.open && !s.site && s.low <= y + 0.6 && s.high >= y + 2);
  const inside = (px: number, pz: number) => solids.some(({ ring: r, box: b }) => { if (px < b.min.x || px > b.max.x || pz < b.min.z || pz > b.max.z) return false; let is = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const p = r[i], q = r[j]; if (p.y > -pz !== q.y > -pz && px < ((q.x - p.x) * (-pz - p.y)) / (q.y - p.y) + p.x) is = !is; } return is; });
  const within = inside(x, z), sides: { x: number; z: number; nx: number; nz: number; away: number }[] = [];
  for (const { ring } of solids) {
    const turn = Math.sign(ring.reduce((sum, a, i) => { const b = ring[(i + 1) % ring.length]; return sum + a.x * b.y - b.x * a.y; }, 0)) || 1;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], dx = b.x - a.x, dz = a.y - b.y, long = Math.hypot(dx, dz);
      if (long < 0.05) return;
      const edge = Math.min(room, long / 2), t = Math.max(edge, Math.min(long - edge, ((x - a.x) * dx + (z + a.y) * dz) / long)), px = a.x + (dx / long) * t, pz = -a.y + (dz / long) * t, away = Math.hypot(px - x, pz - z);
      if (away <= far) sides.push({ x: px, z: pz, nx: (-dz / long) * turn, nz: (dx / long) * turn, away: within ? -away : away });
    });
  }
  // A wall shared with the next house faces nothing.
  return { within, wall: sides.sort((a, b) => Math.abs(a.away) - Math.abs(b.away)).find((s) => !inside(s.x + s.nx * 0.4, s.z + s.nz * 0.4)) };
}

export type Seat = { x: number; z: number; turn: number; hung: boolean };
/** Where a postbox goes, from its spot on the map. A spot on the drawn road moves to the curb, and one in a wall moves in front of it. It gives null for one that is deep inside a building, or that has no room. */
export function seatOf(world: World, roads: Roads, x: number, z: number, look: Look): Seat | null {
  const { within, wall: beside } = wallBy(world, x, z, look.built ? 4 : 3, look.wide / 2);
  if (within && !beside) return null;
  if (beside && look.hang && (look.built || beside.away < 0.7)) {
    const off = look.built ? 0.03 : look.deep / 2 + 0.01, px = beside.x + beside.nx * off, pz = beside.z + beside.nz * off;
    if (roads.edge(px, pz) > 0.1) return { x: px, z: pz, turn: Math.atan2(beside.nx, beside.nz), hung: true };
    if (within) return null;
  }
  const half = Math.max(look.wide, look.deep) / 2;
  let px = x, pz = z;
  if (beside && beside.away < half + 0.05) { px = beside.x + beside.nx * (half + 0.05); pz = beside.z + beside.nz * (half + 0.05); }
  /** The street that comes closest, and the way to its middle. */
  const street = () => {
    let by: Piece | null = null, edge = 40;
    for (const p of roads.near(px, pz, 40)) { const e = roads.away(p, px, pz) - p.width / 2; if (e < edge) { edge = e; by = p; } }
    if (!by) return null;
    const p: Piece = by, t = Math.max(0, Math.min(p.long, (px - p.ax) * p.dx + (pz - p.az) * p.dz)), mx = p.ax + p.dx * t, mz = p.az + p.dz * t, d = Math.hypot(px - mx, pz - mz);
    // Exactly in the middle, either side is as good.
    return { edge, mx, mz, half: p.width / 2, ox: d > 1e-3 ? (px - mx) / d : -p.dz, oz: d > 1e-3 ? (pz - mz) / d : p.dx };
  };
  let by = street();
  for (let i = 0; by && by.edge < half + 0.1 && i < 3; i++) { px = by.mx + by.ox * (by.half + half + 0.3); pz = by.mz + by.oz * (by.half + half + 0.3); by = street(); }
  if ((by && by.edge < half) || Math.hypot(px - x, pz - z) > 9 || world.push({ x: px, y: world.ground(px, pz), z: pz }, half * 0.9, 1.6)) return null;
  // At the curb it faces the sidewalk, and farther back it faces the street, so there is room to stand in front of it.
  const way = by ? (by.edge < 1.6 ? 1 : -1) : 0;
  return { x: px, z: pz, turn: way ? Math.atan2(by!.ox * way, by!.oz * way) : beside ? Math.atan2(beside.nx, beside.nz) : 0, hung: false };
}

/** What people bump into. A wide box, such as a pillar with two slots, is two round posts side by side, so nobody walks into its ends. */
export function bodyOf(s: Seat, look: Look): Post[] {
  const r = Math.min(look.wide, look.deep) / 2, out = Math.max(0, look.wide / 2 - r);
  return (out > 0.05 ? [-out, out] : [0]).map((o) => ({ x: s.x + Math.cos(s.turn) * o, z: s.z - Math.sin(s.turn) * o, r, tall: look.tall }));
}

/** The real postboxes near a person. `stand` hears which ones people can bump into. */
export function postboxesOf(scene: THREE.Scene, roads: Roads, world: World, uniforms: Record<string, THREE.IUniform>, place: string, file: BoxFile, spot: (at: [number, number]) => readonly [x: number, z: number], stand: (list: Post[]) => void) {
  const country = place.split("/")[0], usual = postOf(place)?.paint, boxes = usual && LOOKS[country] ? file.boxes.map(([, lat, lon, kind, paint = usual]) => { const [x, z] = spot([lat, lon]); return { x, z, look: lookOf(country, kind), paint }; }) : [];
  const material = paintOf(uniforms), drawn = new Map<Look, Map<string, THREE.InstancedMesh>>(), seat = new THREE.Object3D();
  /** Each shape in each color is drawn at once, and made when the first one comes near. */
  const meshOf = (look: Look, paint: string, hung: boolean) => {
    const own = drawn.get(look) ?? new Map<string, THREE.InstancedMesh>(), key = `${paint}${hung}`;
    drawn.set(look, own);
    let m = own.get(key);
    if (!m) {
      m = new THREE.InstancedMesh(join((hung ? look.hang!.make : look.make)(paint)), material, MOST);
      m.frustumCulled = false; m.renderOrder = 10; m.count = 0;
      own.set(key, m); scene.add(m);
    }
    return m;
  };
  const all = () => [...drawn.values()].flatMap((own) => [...own.values()]);
  let cx = Infinity, cz = Infinity, walls: unknown;
  return {
    /** `contact` changes when walls around the person arrive or change. */
    follow(x: number, z: number, contact?: unknown) {
      if (Math.hypot(x - cx, z - cz) < AGAIN && contact === walls) return;
      cx = x; cz = z; walls = contact;
      for (const m of all()) m.count = 0;
      const solid: Post[] = [];
      for (const b of boxes) {
        if (Math.hypot(b.x - x, b.z - z) > REACH) continue;
        const s = seatOf(world, roads, b.x, b.z, b.look), m = s && meshOf(b.look, b.paint, s.hung);
        if (!s || !m || m.count >= MOST) continue;
        seat.position.set(s.x, world.ground(s.x, s.z), s.z); seat.rotation.y = s.turn; seat.updateMatrix();
        m.setMatrixAt(m.count++, seat.matrix);
        // One on a wall is as thin as the shop signs beside it, so nobody bumps into it.
        if (!s.hung) solid.push(...bodyOf(s, b.look));
      }
      for (const m of all()) m.instanceMatrix.needsUpdate = true;
      stand(solid);
    },
    dispose() { for (const m of all()) { m.removeFromParent(); m.dispose(); m.geometry.dispose(); } material.dispose(); drawn.clear(); stand([]); },
  };
}
