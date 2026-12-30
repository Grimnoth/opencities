import * as THREE from "three";
import type { cornersOf } from "./corners.ts";
import { pairs, rollOf } from "./facades.ts";
import { footing, type Ground } from "./hills.ts";
import type { Look } from "./shaders.ts";
import type { Rows } from "./squares.ts";

// What stands on flat roofs. The map doesn't say, so all of it is an estimate, chosen by the building's number and the same on every visit.

/** Whether a spot is inside an outline. */
export const holds = (ring: THREE.Vector2[], x: number, y: number) => {
  let inside = false;
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside; }
  return inside;
};
const AROUND = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]];
/** Whether a box that is turned along the building fits inside its outline. */
const fits = (ring: THREE.Vector2[], along: THREE.Vector2, x: number, y: number, a: number, b: number) => AROUND.every(([i, j]) => holds(ring, x + (along.x * i * a - along.y * j * b) / 2, y + (along.y * i * a + along.x * j * b) / 2));

type Box = [x: number, y: number, long: number, wide: number, high: number];
/** The lift housing and the air handlers of a large roof, which are part of the building itself. The housing comes first, when there is one. */
export function plantOf(index: number, ring: THREE.Vector2[], area: number, h: number, units = true) {
  const along = new THREE.Vector2(1, 0), boxes: Box[] = [];
  let longest = 0, left = Infinity, low = Infinity, right = -Infinity, top = -Infinity, sx = 0, sy = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], dx = q.x - p.x, dy = q.y - p.y, len = Math.sqrt(dx * dx + dy * dy);
    if (len > longest) { longest = len; along.set(dx, dy).normalize(); }
    left = Math.min(left, p.x); right = Math.max(right, p.x); low = Math.min(low, p.y); top = Math.max(top, p.y); sx += p.x; sy += p.y;
  }
  if (h <= 7 || area < 260) return { along, boxes };
  const size = Math.sqrt(area), cx = sx / ring.length, cy = sy / ring.length;
  const long = Math.min(34, size * (0.34 + 0.2 * rollOf(index, 2))), wide = Math.min(20, size * (0.2 + 0.14 * rollOf(index, 3)));
  const housed = fits(ring, along, cx, cy, long + 3, wide + 3);
  if (housed) boxes.push([cx, cy, long, wide, h > 60 ? 5.5 : 3.6]);
  if (units) for (let i = 0; i < Math.min(9, Math.round(area / 260)); i++) {
    const x = left + (right - left) * rollOf(index, 10 + i), y = low + (top - low) * rollOf(index, 30 + i), a = 2.4 + 3 * rollOf(index, 50 + i), b = 2 + 1.6 * rollOf(index, 70 + i);
    if (fits(ring, along, x, y, a + 2.4, b + 2.4) && !(housed && Math.hypot(x - cx, y - cy) < (long + a) / 2 + 1)) boxes.push([x, y, a, b, 1.3 + rollOf(index, 90 + i)]);
  }
  return { along, boxes };
}

/** Only roofs this close get the small things, in meters, and the nearest ones first. */
const WITHIN = 260, MOST = 9000;
const rgb = (c: string) => new THREE.Color(c).toArray(), TANKS = { colors: ["#b7bbbb", "#a9adaa"], share: 0.06 };
/** Made when first needed: the viewer turns three.js's color conversion off, and that must come first. */
const paints = () => ({
  coping: ["#c9c4b8", "#d3cdbf", "#b3b0a8"].map(rgb), huts: ["#c6bfb0", "#b5afa4", "#d2ccbe", "#a08d7c"].map(rgb), door: rgb("#5a6063"), unit: rgb("#d3d4d0"), grille: rgb("#858989"),
  soil: ["#8a6d53", "#99958d", "#a86f56"].map(rgb), leaves: ["#64803f", "#768f4c", "#587640", "#879a5a", "#9a8f5e"].map(rgb),
});
let known: ReturnType<typeof paints> | undefined;
/** The paint of the roof itself, which the shader picks. */
const SAME = [-1, -1, -1];
/** The share of roofs with something green on them. */
const PLANTED = 0.14;

/** Edges, stair huts, water tanks, air conditioners and plants on the ordinary flat roofs near the camera. It stops often, so it never holds up a picture. Says whether it drew any. */
export function* furnishRoofs(mesh: ReturnType<typeof cornersOf>, rows: Rows[], ground: Ground, x: number, z: number, look: Look) {
  const near: { row: Rows["b"][number]; d: number }[] = [];
  for (const { b } of rows) {
    yield;
    for (const row of b) { const d = Math.hypot(row[3] / 2 - x, row[4] / 2 + z); if (d < WITHIN && row[2] >= 6) near.push({ row, d }); }
  }
  near.sort((a, b) => a.d - b.d);
  const { coping, huts, door: doors, unit, grille, soil: soils, leaves } = (known ??= paints());
  const tanks = look.tanks ?? TANKS, tankColors = tanks.colors.map(rgb);
  let left = MOST;
  for (const { row: [index, , height, ...flat] } of near) {
    yield;
    if (left < 200) break;
    const ring = pairs(flat), signed = THREE.ShapeUtils.area(ring), area = Math.abs(signed);
    if (area < 40 || ring.length > 60) continue;
    const under = footing(ground, ring), h = height / 2 + under.rise, walled = h > 7, deck = under.foot + (walled ? h - 1 : h), about = [(index * 7.31) % 97, 0, 5, h];
    const { along, boxes } = plantOf(index, ring, area, h), roll = (salt: number) => rollOf(index, salt), one = <T>(list: T[], salt: number) => list[Math.floor(roll(salt) * list.length)];
    const quad = (a: number[], b: number[], c: number[], d: number[], n: number[], paint: number[]) => { left--; for (const p of [a, b, c, a, c, d]) mesh.put(p[0], p[1], p[2], n[0], n[1], n[2], 0, -1, about, paint); };
    /** A spot beside a middle, `u` along the building and `v` across it. */
    const spot = (cx: number, cy: number, u: number, v: number, y: number) => [cx + along.x * u - along.y * v, y, -(cy + along.y * u + along.x * v)];
    /** A box that may get narrower toward its top. */
    const box = (cx: number, cy: number, long: number, wide: number, from: number, to: number, side: number[], lid = side, taper = 1) => {
      const at = (i: number, j: number, up: boolean) => spot(cx, cy, (i * long * (up ? taper : 1)) / 2, (j * wide * (up ? taper : 1)) / 2, up ? to : from);
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [a, b] = i ? [[i, -i], [i, i]] : [[j, j], [-j, j]];
        quad(at(a[0], a[1], false), at(b[0], b[1], false), at(b[0], b[1], true), at(a[0], a[1], true), [along.x * i - along.y * j, 0, -(along.y * i + along.x * j)], side);
      }
      quad(at(-1, -1, true), at(1, -1, true), at(1, 1, true), at(-1, 1, true), [0, 1, 0], lid);
    };
    /** An upright tank with eight sides. */
    const tank = (cx: number, cy: number, r: number, from: number, to: number, paint: number[]) => {
      const at = (i: number, y: number, wide = r) => spot(cx, cy, wide * Math.cos((i * Math.PI) / 4), wide * Math.sin((i * Math.PI) / 4), y);
      for (let i = 0; i < 8; i++) {
        const [nx, , nz] = spot(0, 0, Math.cos(((i + 0.5) * Math.PI) / 4), Math.sin(((i + 0.5) * Math.PI) / 4), 0);
        quad(at(i, from), at(i + 1, from), at(i + 1, to), at(i, to), [nx, 0, nz], paint);
        quad(at(i, to), at(i + 1, to), at(i + 1, to + r * 0.3, r * 0.35), at(i, to + r * 0.3, r * 0.35), [nx * 0.4, 0.9, nz * 0.4], paint);
      }
      for (const i of [0, 4]) quad(at(i, to + r * 0.3, r * 0.35), at(i + 1, to + r * 0.3, r * 0.35), at(i + 2, to + r * 0.3, r * 0.35), at(i + 4, to + r * 0.3, r * 0.35), [0, 1, 0], paint);
    };
    // The top of the wall around the roof.
    const paint = one(coping, 101);
    if (walled) ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], len = a.distanceTo(b), y = under.foot + h + 0.03, turn = signed > 0 ? 0.32 : -0.32;
      if (len < 0.6) return;
      const ix = (-(b.y - a.y) / len) * turn, iy = ((b.x - a.x) / len) * turn;
      quad([a.x, y, -a.y], [b.x, y, -b.y], [b.x + ix, y, -(b.y + iy)], [a.x + ix, y, -(a.y + iy)], [0, 1, 0], paint);
    });
    // Everything else stands along the walls, where it leaves the middle free.
    const taken = boxes.map(([bx, by, long, wide]) => [bx, by, Math.hypot(long, wide) / 2]);
    const seat = (long: number, wide: number, salt: number, gap = 0.5): [number, number] | undefined => {
      for (let tries = 0; tries < 6; tries++) {
        const edge = Math.floor(roll(salt + tries) * ring.length), a = ring[edge], b = ring[(edge + 1) % ring.length], len = a.distanceTo(b);
        if (len < 2) continue;
        const dx = (b.x - a.x) / len, dy = (b.y - a.y) / len, side = signed > 0 ? 1 : -1, t = len * (0.15 + 0.7 * roll(salt + 7 + tries));
        // How deep the box reaches from this wall, whichever way the wall runs.
        const lean = Math.abs(dx * along.x + dy * along.y), deep = (wide * lean + long * Math.sqrt(1 - lean * lean)) / 2 + gap;
        const cx = a.x + dx * t - dy * side * deep, cy = a.y + dy * t + dx * side * deep, r = Math.hypot(long, wide) / 2;
        if (!fits(ring, along, cx, cy, long + 0.6, wide + 0.6) || taken.some(([ox, oy, far]) => Math.hypot(ox - cx, oy - cy) < far + r)) continue;
        taken.push([cx, cy, r]);
        return [cx, cy];
      }
    };
    const watered = roll(110) < tanks.share && h < 40, color = one(tankColors, 111);
    let hut: [number, number] | undefined;
    if (walled && !(boxes[0]?.[4] >= 3) && roll(120) < 0.8) {
      const long = 2.8 + 1.4 * roll(121), wide = 2.2 + 0.6 * roll(122);
      hut = seat(long, wide, 123, 0.4);
      if (hut) {
        const [cx, cy] = hut, wall = one(huts, 137), side = roll(138) < 0.5 ? 1 : -1, n = [-along.y * side, 0, -along.x * side];
        box(cx, cy, long, wide, deck, deck + 2.5, wall);
        box(cx, cy, long + 0.3, wide + 0.3, deck + 2.5, deck + 2.66, paint, SAME);
        const door = (u: number, y: number) => spot(cx, cy, u, side * (wide / 2 + 0.03), y);
        quad(door(-0.45, deck), door(0.45, deck), door(0.45, deck + 2), door(-0.45, deck + 2), n, doors);
      }
    }
    if (watered) {
      const r = 0.62 + 0.25 * roll(112), on = hut && roll(113) < 0.5, at = on ? hut : seat(2 * r, 2 * r, 114, 0.6), from = on ? deck + 2.66 : deck + 0.35;
      if (at) { if (!on) box(at[0], at[1], 1.5 * r, 1.5 * r, deck, from, grille); tank(at[0], at[1], r, from, from + 1.9 * r, color); }
    }
    // Outdoor units of air conditioners, each with its fan to one side.
    if (walled) for (let i = 0; i < Math.min(4, Math.round(area / 90)); i++) {
      if (roll(140 + i) > 0.6) continue;
      const at = seat(1, 0.45, 150 + 15 * i);
      if (at) { box(at[0], at[1], 0.95, 0.4, deck + 0.12, deck + 0.98, unit); for (const v of [-0.22, 0.22]) quad(spot(at[0], at[1], -0.36, v, deck + 0.24), spot(at[0], at[1], 0.2, v, deck + 0.24), spot(at[0], at[1], 0.2, v, deck + 0.86), spot(at[0], at[1], -0.36, v, deck + 0.86), [-along.y * Math.sign(v), 0, -along.x * Math.sign(v)], grille); }
    }
    // A few roofs have boxes with plants.
    if (h < 45 && roll(210) < PLANTED) {
      const soil = one(soils, 211);
      for (let i = 0; i < 2 + Math.min(4, Math.floor(area / 120)); i++) {
        const long = 1.6 + 2.6 * roll(212 + i), at = seat(long, 0.8, 220 + 15 * i, 0.35);
        if (!at) continue;
        box(at[0], at[1], long, 0.8, deck, deck + 0.45, soil);
        for (let u = -long / 2 + 0.4, j = 0; u < long / 2 - 0.2; u += 0.62, j++) {
          const [px, , pz] = spot(at[0], at[1], u, 0.12 * (roll(300 + 9 * i + j) - 0.5), 0), tall = 0.35 + 0.75 * roll(400 + 9 * i + j);
          box(px, -pz, 0.72, 0.66, deck + 0.42, deck + 0.45 + tall, leaves[Math.floor(roll(500 + 9 * i + j) * leaves.length)], undefined, 0.55);
        }
      }
    }
  }
  return left < MOST;
}
