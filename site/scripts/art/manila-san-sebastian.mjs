// San Sebastian Church, Manila: the steel church of 1891, drawn from OpenStreetMap's outline and the 48 m that engineers give for its bell towers.
// Run with: node site/scripts/art/manila-san-sebastian.mjs places/ph/manila
// GLB=/folder saves only the .glb.
import { box, lift, masonry, sides } from "./masonry.mjs";
import { kit, place } from "./manila-kit.mjs";

const { PI } = Math;
// The surface name "paint" is right: the walls are painted steel plates.
const WALL = "paint #cbd9c6", TRIM = "paint #e3e8dc", PIER = "paint #d3dfce", ROOF = "metal #9fb0a6", GLASS = "glass #4a545a", DOOR = "paint #2f3030", STEEL = "metal #858b90", SEAM = "paint #aab8a6", BASE = "paint #8d9ba1", PORCH = "paint #b4c4cd", BELL = "metal #8a8c80", IRON = "metal #9aa09c";
const AT = [14.59969476875, 120.98897198125];
const k = masonry(), { s } = k, q = kit(k);

// Meters along the church: x toward the front, y across it. Everything is turned to the map at the end.
// Drawn 47 m tall with the crosses, in the proportions of the photo, and brought to the published 48 m at the end.
const BACK = -27, FRONT = 26, SIDE = 11.3, AISLE = 15, NAVE = 5.6, EAVE = 17.5, RIDGE = 20;
const DOME = -12, TOP = 47, HEIGHT = 48, SPIRE = 43.3, FACE = 33.6;
// The bands across the front: over the doors, over the first windows, over the second windows, under the bells and under the spires.
const BANDS = [5.8, 11.7, 16.7, 22.2, 27.5];

const lancet = (f, u, y, wide, tall, o = {}) => q.hole(f, u, y, wide, tall, { fill: GLASS, side: TRIM, trim: TRIM, rise: wide * 0.95, bars: 1, deep: 0.35, ...o });
/** A band of small arches under a thin ledge. */
const band = (f, y, a = -f.long / 2, b = f.long / 2) => { k.block(TRIM, f, a, b, y - 0.08, y + 0.12, 0, 0.3); k.block(TRIM, f, a, b, y - 0.7, y - 0.58, 0, 0.12); k.row(TRIM, f, a, b, 0.55, 0.16, y - 0.58, y - 0.08, 0, 0.12); };
/** A wall drawn bay by bay. A corner inside a pier or the base would come out black, and the whole bay with it, so each bay ends just beside its piers. `piers` lists [middle, half width]. */
function bays(f, y0, y1, holes, piers, base) {
  const half = f.long / 2, cuts = [-half, ...piers.flatMap(([u, w]) => [u - w, u + w]), half].filter((u) => u >= -half && u <= half);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]]; if (b - a < 0.01) continue;
    k.wall(WALL, f, a, b, base ? 1.32 : y0, y1, 0, holes);
    if (base && !holes.some((h) => h.y0 < 1 && h.u0 >= a && h.u1 <= b)) k.block(BASE, f, a, b, 0, 1.3, -0.2, 0.15);
    else if (base) k.wall(WALL, f, a, b, 0, 1.32, 0, holes.filter((h) => h.y0 < 1).map((h) => ({ ...h, y1: 1.32, arch: false, fill: undefined })));
  }
}
/** A flat pier that stands in front of the wall and ends in a small steel spire. */
function pier(f, u, y0, y1, tall, wide = 0.8, out = 0.7) {
  const [x, , z] = f.at(u, 0, out * 0.45);
  k.block(PIER, f, u - wide / 2, u + wide / 2, y0, y1, 0, out);
  k.block(TRIM, f, u - wide * 0.62, u + wide * 0.62, y1, y1 + 0.35, 0, out + 0.12);
  if (tall) pinnacle(x, -z, y1 + 0.35, tall, wide * 0.42);
}
function pinnacle(x, n, y, tall, r) {
  k.square(STEEL, x, n, [[r, y], [r, y + tall * 0.12], [r * 0.85, y + tall * 0.16], [r * 0.28, y + tall * 0.86]], 0);
  k.turned(TRIM, x, n, [[r * 0.3, y + tall * 0.84], [r * 0.5, y + tall * 0.9], [r * 0.2, y + tall * 0.95], [0.02, y + tall]], 6);
}

// Aisles, with a window in each bay between flat buttresses.
const hall = box(BACK, FRONT, -SIDE, SIDE);
for (const f of sides(hall)) {
  const long = f.long > 30, half = f.long / 2, n = long ? 9 : 3, step = f.long / n, holes = [];
  for (let i = 0; i < n; i++) if (long || i !== 1) holes.push(lancet(f, -half + step * (i + 0.5), 5.8, 1.9, 5.6));
  const spots = Array.from({ length: n + 1 }, (_, i) => -half + step * i + (i ? (i < n ? 0 : -0.4) : 0.4));
  bays(f, 0, AISLE, holes, spots.map((u) => [u, 0.43]), true);
  for (const u of spots) pier(f, u, 0, 11.7, 3, 0.8, 0.6);
  band(f, 5); band(f, AISLE - 0.1);
}
// The rounded end behind the altar, drawn with five sides.
const apse = [[BACK, -4.9], [-29.9, -3.3], [-29.7, 2.7], [BACK, 4.6]].reverse();
k.ledge(WALL, apse, [[0, 0], [0, 13]]); s.skin(ROOF, [lift(apse, 13), apse.map(() => [BACK, 14.9, 0.15])], { cap: false });

// Low aisle roofs, then the nave rising through them.
for (const y of [-1, 1]) {
  const p = (x, v, z) => [x, z, -v * y], v = [p(BACK, SIDE, AISLE), p(FRONT, SIDE, AISLE), p(FRONT, NAVE, 16.2), p(BACK, NAVE, 16.2)];
  if (y > 0) s.quad(ROOF, v[1], v[0], v[3], v[2]); else s.quad(ROOF, ...v);
  const end = [v[0], v[3], p(BACK, NAVE, AISLE)];
  if (y > 0) s.tri(WALL, end[0], end[2], end[1]); else s.tri(WALL, ...end);
}
for (const f of sides(box(BACK, FACE - 1, -NAVE, NAVE))) k.wall(WALL, f, -f.long / 2, f.long / 2, 13, EAVE, 0);
q.gable(ROOF, WALL, [BACK, FACE - 1, -NAVE, NAVE], EAVE, RIDGE, "x", 0.3);

// The front between the towers: three doors, a rose window under a tall niche with Our Lady of Mount Carmel, and a low gable.
{
  const p = box(FRONT, FACE - 0.2, -4.7, 4.5), f = sides(p)[1], half = f.long / 2, doors = [-3.75, 3.75];
  bays(f, 0, 18.6, [
    lancet(f, 0, 0, 3.6, 7.2, { fill: DOOR, deep: 1 }), ...doors.flatMap((u) => [lancet(f, u, 0, 1.3, 4.3, { fill: DOOR, deep: 0.8, rise: 0.02, bars: 0 }), lancet(f, u, 6.4, 1.25, 2.5)])], [[-2.6, 0.4], [2.6, 0.4]]);
  for (const u of doors) { k.slab(TRIM, f, [[u - 0.95, 4.3], [u + 0.95, 4.3], [u, 5.95]], 0, 0.22); k.slab(WALL, f, [[u - 0.6, 4.45], [u + 0.6, 4.45], [u, 5.5]], 0.2, 0.26); }
  k.slab(WALL, f, [[-half, 18.6], [half, 18.6], [0, 20.1]], -0.8, 0);
  for (const e of [-1, 1]) { s.bar(TRIM, f.at(e * half, 18.7, -0.1), f.at(0, 20.25, -0.1), 0.9, 0.3); s.bar(TRIM, f.at(e * half, 18, 0.05), f.at(0, 19.5, 0.05), 0.16, 0.14); for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, at = (y) => f.at(e * half * t, 20.35 - 1.55 * t + y, -0.1); s.bar(TRIM, at(0), at(0.55), 0.13); } }
  { const [x, , z] = f.at(0, 0, -0.1); s.bar(TRIM, [x, 20.2, z], [x, 21.2, z], 0.14); s.bar(TRIM, f.at(-0.35, 20.85, -0.1), f.at(0.35, 20.85, -0.1), 0.14); }
  k.hoop(TRIM, f, [0, 18.95], [[0.62, 0], [0.62, 0.14], [0.42, 0.14], [0.42, 0.04], [0, 0.04]], 16);
  for (const y of [BANDS[0], BANDS[2]]) for (const e of [-1, 1]) band(f, y, Math.min(e * 2.4, e * half), Math.max(e * 2.4, e * half));
  // The rose is round once the whole church is brought to 48 m.
  const tall = TOP / HEIGHT, ring = (m, r0, r1, d0, d1, n = 40) => { const at = (r, i, d) => f.at(r * Math.cos((i / n) * 2 * PI), 11.2 + r * tall * Math.sin((i / n) * 2 * PI), d); for (let i = 0; i < n; i++) { s.quad(m, at(r0, i, d1), at(r1, i, d1), at(r1, i + 1, d1), at(r0, i + 1, d1)); s.quad(m, at(r1, i, d1), at(r1, i, d0), at(r1, i + 1, d0), at(r1, i + 1, d1)); } };
  ring(GLASS, 0, 1.75, 0, 0.06); ring(TRIM, 1.7, 2.1, 0, 0.35); ring(STEEL, 0.28, 0.42, 0.06, 0.14, 16); ring(STEEL, 1.1, 1.18, 0.06, 0.12);
  for (let i = 0; i < 12; i++) { const a = (i * PI) / 6, at = (r, b = 0) => f.at(r * Math.cos(a + b), 11.2 + r * tall * Math.sin(a + b), 0.1); s.bar(STEEL, at(0.4), at(1.1), 0.09); s.bar(STEEL, at(1.1), at(1.72, 0.2), 0.08); s.bar(STEEL, at(1.1), at(1.72, -0.2), 0.08); }
  for (const e of [-1, 1]) k.block(TRIM, f, e * 2.05 - 0.12, e * 2.05 + 0.12, 5.8, 16.7, 0, 0.18);
  { const at = (r, i) => f.at(r * Math.cos((i / 20) * PI), 16.7 + r * Math.sin((i / 20) * PI), 0.18); for (let i = 0; i < 20; i++) s.quad(TRIM, at(1.93, i), at(2.17, i), at(2.17, i + 1), at(1.93, i + 1)); }
  { const [x, , z] = f.at(0, 0, 0.35); k.hoop(TRIM, f, [0, 14.2], [[0.7, 0], [0.7, 0.3], [0, 0.3]], 14); q.figure(STEEL, x, -z, 14.8, 2.7, 0.36); }
  for (const e of [-1, 1]) { pier(f, e * 2.6, 0, 11.7, 3, 0.75, 0.6); pier(f, e * 2.6, 11.7, 16.4, 3, 0.7, 0.35); }
  // A steel porch with a round roof before the middle door.
  const porch = 2.6, out = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI; return [2.75 * Math.cos(a), 5.3 + 1.7 * Math.sin(a)]; });
  k.wall(PORCH, f, -2.75, 2.75, 0, 5.3, porch, [{ u0: -2.35, u1: 2.35, y0: 0, y1: 5.2, deep: 0.25, arch: true, rise: 2.2, side: PORCH, open: true }]); k.slab(PORCH, f, out, porch - 0.25, porch);
  for (let i = 0; i < 12; i++) s.quad(PORCH, f.at(...out[i], porch), f.at(...out[i], 0), f.at(...out[i + 1], 0), f.at(...out[i + 1], porch));
  k.hoop(TRIM, f, [0, 6.1], [[0.42, porch], [0.42, porch + 0.08], [0.3, porch + 0.08], [0.3, porch + 0.02], [0, porch + 0.02]], 14);
  for (const e of [-1, 1]) s.bar(TRIM, f.at(e * 1.5, 6.9, 0.15), f.at(0, 8.5, 0.15), 0.3, 0.3);
  }

// Two square towers of five stages with paired windows, an open bell stage and a slender four-sided spire.
for (const [y0, y1] of [[-11.55, -4.7], [4.5, 11.25]]) {
  const p = box(25.8, FACE, y0, y1), x = (25.8 + FACE) / 2, y = (y0 + y1) / 2;
  for (const f of sides(p)) {
    const half = f.long / 2, c = half * 0.46, pair = (h, wide, tall, o) => [-c, c].map((u) => lancet(f, u, h, wide, tall, o));
    bays(f, 0, BANDS[4], [...pair(6.6, 1.35, 2.3), ...pair(12.2, 1.4, 2), ...pair(17.4, 1.35, 2.2), ...pair(22.4, 1.55, 3.9, { fill: undefined, open: true, deep: 0.45, ring: 0.28 })], [-1, 0, 1].map((u) => [u * (half - 0.4), 0.38]), true);
    for (const h of BANDS) band(f, h);
    for (const u of [-1, 0, 1]) {
      const at = u * (half - 0.4);
      // The side toward the middle stays flat, or it would hide the side doors.
      const inner = f.out[1] * y < -0.5;
      if (!inner) pier(f, at, 0, BANDS[1], 3, 0.72, 0.6); if (u && !inner) pier(f, at, BANDS[1], BANDS[2], 3.4, 0.72, 0.45); else k.block(PIER, f, at - 0.3, at + 0.3, BANDS[1], BANDS[2], 0, 0.2);
      k.block(PIER, f, at - 0.32, at + 0.32, BANDS[2], BANDS[4], 0, 0.22);
      const [a, , b] = f.at(u * (half - 0.35), 0, -0.35); if (u < 1) pinnacle(a, -b, BANDS[4] + 0.1, 2.9, 0.4);
    }
    for (const u of [-c, c]) { k.block(TRIM, f, u - 0.75, u + 0.75, 23.1, 23.25, -0.3, -0.2); k.row(TRIM, f, u - 0.75, u + 0.75, 0.25, 0.08, 22.4, 23.1, -0.28, -0.2); }
    if (f.out[0] > 0.9) k.hoop(TRIM, f, [0, 20.2], [[0.62, 0.2], [0.62, 0.36], [0, 0.36]], 16);
  }
  k.lid(ROOF, p, 22.3); k.lid(ROOF, p, BANDS[4] - 0.3, true); k.lid(ROOF, p, BANDS[4]);
  for (const u of [-1.6, 1.6]) k.turned(BELL, x + 1.9, y + u, [[0.62, 23.6], [0.5, 23.9], [0.34, 24.7], [0.1, 24.95]], 12);
  // The spire: corrugated steel between ribs with small knobs, then a ball and a wrought cross that ends at the published height.
  const r = 2.6, foot = BANDS[4], ends = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = ([a, b], t) => [x + a * r * (1 - t) + a * 0.12 * t, foot + (SPIRE - foot) * t, -(y + b * r * (1 - t) + b * 0.12 * t)];
  s.skin(WALL, [ends.map((e) => at(e, 0)), ends.map((e) => at(e, 1))]);
  for (const e of ends) {
    s.bar(TRIM, at(e, 0), at(e, 1), 0.22);
    for (let i = 1; i < 18; i++) { const [a, h, b] = at(e, i / 18); k.turned(TRIM, a + e[0] * 0.12, -b + e[1] * 0.12, [[0.05, h - 0.14], [0.15, h], [0.03, h + 0.16]], 5); }
  }
  for (let i = 1; i < 7; i++) for (let j = 0; j < 4; j++) s.bar(SEAM, at(ends[j], i / 7), at(ends[(j + 1) % 4], i / 7), 0.07);
  k.turned(TRIM, x, y, [[0.14, SPIRE - 0.1], [0.3, SPIRE + 0.2], [0.14, SPIRE + 0.5]], 8);
  s.bar(IRON, [x, SPIRE + 0.4, -y], [x, TOP, -y], 0.13); for (const [a, b] of [[1, 0], [0, 1]]) s.bar(IRON, [x - a * 0.8, SPIRE + 2.6, -y - b * 0.8], [x + a * 0.8, SPIRE + 2.6, -y + b * 0.8], 0.12);
}

// The eight-sided dome and its lantern.
{
  const drum = Array.from({ length: 8 }, (_, i) => { const a = PI / 8 + (i * PI) / 4; return [DOME + 4.9 * Math.cos(a), 4.9 * Math.sin(a)]; });
  for (const f of sides(drum)) { k.wall(WALL, f, -f.long / 2, f.long / 2, 16, 22, 0, [lancet(f, 0, 18.6, 1.4, 2.6)]); band(f, 22); }
  k.turned(ROOF, DOME, 0, Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * 1.35; return [5 * Math.cos(a), 22.1 + 4.4 * Math.sin(a)]; }), 16);
  k.turned(TRIM, DOME, 0, [[1.1, 26.2], [1.1, 28], [1.3, 28.1], [0.05, 29.6]], 8);
}
for (const list of s.sets.values()) for (let i = 1; i < list.length; i += 3) list[i] *= HEIGHT / TOP;
k.turn(-24);

await place(k, {
  id: "san-sebastian-church", name: "San Sebastian Church", building: "w119985329", at: AT, source: "https://www.openstreetmap.org/way/119985329",
  notes: "48 m to the tips of the crosses: an engineering study (Structures, 2022) gives the two bell towers 48 m and the dome a width of 10 m. OpenStreetMap and Wikipedia say 32 m, but a photo measured against the mapped front gives about 44 m, give or take 2 m. The front, its bands, windows, piers and spires follow that photo, by Diego Delso on Wikimedia Commons (CC BY-SA 4.0), used only as a reference for shape and color. The sides, the roofs, the height of the dome and the rounded end are estimated.",
});
