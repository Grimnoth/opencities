// Castello Maniace in Syracuse, Frederick II's square castle at the southern tip of Ortigia, with the sea walls and the bastion around it:
//   node site/scripts/art/syracuse-maniace.mjs .cache/syracuse/maniace.glb
// syracuse-maniace.json holds the outlines and heights of the castle, its roof houses, the bastion and the sea walls from the Regione Siciliana's 1:2,000 survey (CC BY 4.0), in meters east and north of the spot below, and meters above the sea. Only the outer rampart's outline is OpenStreetMap's.
// Height 0 of the model is the map's own ground at its spot, 5.2 m above the sea. The foot of the walls is at 6.94 m. The courtyard is at 6.7 m and the ground before the gate at 7.1 m in the same survey, so the walls stand about 12 m high and the lighthouse almost 20 m. The sea walls go down to the water, below 0.
// Estimated from photos on Wikimedia Commons (listed in the model's notes): the gate, the windows, the gun ports, the arches around the courtyard, the shape of the lighthouse and the lookouts on the roof, and all colors.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin, abs, hypot, max, round, sqrt } = Math, MAP = JSON.parse(readFileSync(new URL("syracuse-maniace.json", import.meta.url), "utf8"));
export const SPOT = "37.053402, 15.295409";
const GROUND = 5.2, ROOF = MAP.castle.top, YARD = 7.34;
const WALL = "ashlar #cdb48c", TRIM = "stone #dcc8a4", TERRACE = "stone #c9b695", SEA = "ashlar #c4a273", PALE = "stone #ddd9d2", GREY = "stone #7e8488", RED = "stone #8d6a68", GATE = "metal #5d3a28", DARK = "paint #3b3530", GREEN = "paint #3f8c80", GLASS = "glass #55666a";
const s = shape(), at = (e, n, y) => [e, y - GROUND, -n];

const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2, ccw = (p) => (area(p) < 0 ? [...p].reverse() : p), pairs = (p) => p.map((a, i) => [a, p[(i + 1) % p.length]]);
const lid = (m, out, holes, y) => { const v = (p) => p.map(([a, b]) => new Vector2(a, b)), o = ccw(out), h = holes.map((q) => [...ccw(q)].reverse()), all = [...o, ...h.flat()]; for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) { const p = f.map((i) => all[i]); s.tri(m, ...(area(p) < 0 ? p.reverse() : p).map(([a, b]) => at(a, b, y))); } };
const walls = (m, line, y0, y1) => { for (const [p, q] of pairs(line)) s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); };
const prism = (m, out, y0, y1, { holes = [], roof = m } = {}) => { walls(m, ccw(out), y0, y1); for (const h of holes) walls(m, [...ccw(h)].reverse(), y0, y1); lid(roof, out, holes, y1); };
/** Stacked rings around one spot, from [height, radius] pairs. */
const turned = (m, e, n, list, sides = 20) => s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 2 * PI; return at(e + max(r, 0.02) * cos(a), n + max(r, 0.02) * sin(a), y); })));
/** A wall seen from outside, from its left foot: how far to the right, how high above the sea, and how far out. */
const face = ([a, b], [c, d]) => { const l = hypot(c - a, d - b), u = [(c - a) / l, (d - b) / l]; return { l, p: (x, y, z = 0) => at(a + u[0] * x + u[1] * z, b + u[1] * x - u[0] * z, y) }; };
/** Points along a pointed arch, from left to right. `rise` is its height over its feet. */
const arch = (x, half, spring, rise, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = -1 + (2 * i) / n, r = (half * half + rise * rise) / (2 * half), d = abs(t) * half + r - half; return [x + t * half, spring + sqrt(max(0, r * r - d * d))]; });
/** A flat opening with a pointed top, a little in front of the wall. */
const opening = (f, x, w, y0, y1, m, { rise = w * 0.7, z = 0.06, frame = 0 } = {}) => {
  const h = w / 2, spring = y1 - rise, top = arch(x, h, spring, rise);
  s.quad(m, f.p(x - h, y0, z), f.p(x + h, y0, z), f.p(x + h, spring, z), f.p(x - h, spring, z));
  for (let i = 0; i + 1 < top.length; i++) s.tri(m, f.p(x, spring, z), f.p(...top[i + 1], z), f.p(...top[i], z));
  if (frame) { const line = [[x - h, y0], ...top, [x + h, y0]]; for (let i = 0; i + 1 < line.length; i++) s.bar(TRIM, f.p(...line[i], z), f.p(...line[i + 1], z), frame, 0.24); }
};
/** A block on a wall, from `z0` to `z1` meters out. */
const block = (m, f, x0, x1, y0, y1, z0, z1) => { const q = (z) => [f.p(x0, y0, z), f.p(x1, y0, z), f.p(x1, y1, z), f.p(x0, y1, z)], a = q(z0), b = q(z1); s.quad(m, ...b); s.quad(m, ...[...a].reverse()); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(m, a[i], a[j], b[j], b[i]); } };
const hole = (f, x, w, y0, y1, m = DARK, frame = 0.18) => { s.quad(m, f.p(x - w / 2, y0, 0.05), f.p(x + w / 2, y0, 0.05), f.p(x + w / 2, y1, 0.05), f.p(x - w / 2, y1, 0.05)); if (frame) for (const [a, b] of [[[x - w / 2, y0], [x - w / 2, y1]], [[x + w / 2, y0], [x + w / 2, y1]], [[x - w / 2, y1], [x + w / 2, y1]], [[x - w / 2, y0], [x + w / 2, y0]]]) s.bar(TRIM, f.p(...a, 0.05), f.p(...b, 0.05), frame, 0.2); };

// The castle: one block with round towers at its corners and an open courtyard, as measured. A low lip runs around the roof.
const [outline, yard] = MAP.castle.rings, lip = (ring, inward) => { const r = ccw(ring); return r.map((p, i) => { const a = r.at(i - 1), b = r[(i + 1) % r.length], q = (u, v) => { const l = hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; }, [x, y] = q(a, p), [u, v] = q(p, b), l = hypot(x + u, y + v) || 1; return [p[0] + ((x + u) / l) * inward, p[1] + ((y + v) / l) * inward]; }); };
prism(WALL, outline, GROUND - 5, ROOF - 0.55, { holes: [yard], roof: TERRACE });
prism(WALL, outline, ROOF - 0.6, ROOF, { holes: [lip(outline, 0.7)], roof: TRIM });
lid(TERRACE, yard, [], YARD);

// The four fronts between the towers, each from its left end seen from outside.
const NW = face([-3.65, 33.43], [-33.99, 5.81]), SW = face([-34.36, -0.66], [-7.26, -31.49]), SE = face([-1.11, -30.95], [29.52, -3.42]), NE = face([29.37, 2.23], [2.02, 33.4]);
// The gate: four rings of light and dark marble step back into the wall, over columns, with the emperor's shield above.
{
  const x = NW.l / 2, y0 = 7.1, spring = y0 + 4.1;
  for (let k = 0; k < 4; k++) {
    const half = 2.62 - k * 0.42, rise = half * 1.18, z = 0.62 - k * 0.12, a = arch(x, half, spring, rise, 18), b = arch(x, half - 0.42, spring, rise - 0.48, 18);
    for (let i = 0; i < 18; i++) { const m = (i + k) % 2 ? PALE : GREY; s.quad(m, NW.p(...b[i], z), NW.p(...b[i + 1], z), NW.p(...a[i + 1], z), NW.p(...a[i], z)); s.quad(m, NW.p(...b[i], z - 0.14), NW.p(...b[i + 1], z - 0.14), NW.p(...b[i + 1], z), NW.p(...b[i], z)); if (!k) s.quad(m, NW.p(...a[i], z), NW.p(...a[i + 1], z), NW.p(...a[i + 1], 0), NW.p(...a[i], 0)); }
    for (const e of [-1, 1]) { const c = x + e * (half - 0.21); s.bar([RED, GREY, GREY, PALE][k], NW.p(c, y0, z - 0.17), NW.p(c, spring - 0.45, z - 0.17), 0.34, 0.34); s.bar(PALE, NW.p(c, spring - 0.45, z - 0.17), NW.p(c, spring, z - 0.17), 0.44, 0.44); }
  }
  opening(NW, x, 1.96, y0, spring + 1.15, DARK, { rise: 1.1, z: 0.1 });
  for (let i = 0; i <= 8; i++) s.bar(GATE, NW.p(x - 0.96 + i * 0.24, y0 + 0.1, 0.16), NW.p(x - 0.96 + i * 0.24, y0 + 3.4, 0.16), 0.1, 0.06);
  for (let i = 0; i <= 12; i++) s.bar(GATE, NW.p(x - 0.98, y0 + 0.12 + i * 0.27, 0.17), NW.p(x + 0.98, y0 + 0.12 + i * 0.27, 0.17), 0.06, 0.1);
  for (const e of [-1, 1]) { s.bar(GREY, NW.p(x + e * 2.95, y0, 0.3), NW.p(x + e * 2.95, spring, 0.3), 0.6, 0.6); s.bar(PALE, NW.p(x + e * 2.95, spring - 0.3, 0.34), NW.p(x + e * 2.95, spring + 0.1, 0.34), 0.75, 0.75); block(PALE, NW, x + e * 1.16 - 0.2, x + e * 1.16 + 0.2, spring + 3.2, spring + 4.7, 0, 0.25); }
  block(PALE, NW, x - 0.9, x + 0.9, spring + 3.25, spring + 3.65, 0, 0.12); block(PALE, NW, x - 0.44, x + 0.44, spring + 3.75, spring + 5.6, 0, 0.2); block(PALE, NW, x - 1.25, x - 0.5, spring + 4.8, spring + 5.25, 0, 0.12);
  // Narrow slits on both sides of the gate, and in the towers.
  for (const e of [-1, 1]) hole(NW, x + e * 9.2, 0.75, 12.6, 15.6);
}
// Tall windows toward the sea, some with a pointed top.
for (const t of [0.2, 0.4, 0.62]) opening(SW, SW.l * t, 1.5, 12.2, 15.6, DARK, { frame: 0.24 });
hole(SW, SW.l * 0.83, 1, 13.2, 15.2);
for (const t of [0.12, 0.23, 0.34, 0.45, 0.56, 0.67, 0.78]) opening(SE, SE.l * t, 1.3, 14.2, 16.2, DARK, { frame: 0.2 });
for (const t of [0.25, 0.5, 0.75]) hole(NE, NE.l * t, 0.9, 12.8, 15.2);
const towers = [[-0.6, 36.8], [-37.2, 2.8], [-4.2, -34.4], [32.6, -0.5]];
/** How far the measured wall is from a tower's middle in one direction. */
const reach = ([e, n], a) => { let far = 0; for (const [p, q] of pairs(outline)) { const dx = q[0] - p[0], dy = q[1] - p[1], k = cos(a) * dy - sin(a) * dx; if (abs(k) < 1e-9) continue; const t = ((p[0] - e) * dy - (p[1] - n) * dx) / k, u = ((p[0] - e) * sin(a) - (p[1] - n) * cos(a)) / k; if (u >= 0 && u <= 1 && t > 0 && t < 6) far = t; } return far; };
towers.forEach(([e, n], i) => { for (const d of [-40, 40]) { const a = ((90 + i * 90 + d) * PI) / 180, r = reach([e, n], a), u = [-sin(a), cos(a)], c = [e + r * cos(a), n + r * sin(a)]; if (r) hole(face([c[0] - u[0], c[1] - u[1]], [c[0] + u[0], c[1] + u[1]]), 1, 0.35, 12.4, 14.4, DARK, 0.12); } });
// Around the courtyard the arches of the old hall show in the walls.
for (const [a, b] of pairs([...ccw(yard)].reverse())) { const f = face(a, b); if (f.l < 5) continue; const n = max(1, round(f.l / 6.4)), w = f.l / n; for (let i = 0; i < n; i++) opening(f, (i + 0.5) * w, w * 0.62, YARD, YARD + 7.2, i % 2 ? TRIM : DARK, { rise: w * 0.4, frame: 0.4 }); s.bar(TRIM, f.p(0, ROOF, -0.2), f.p(f.l, ROOF, -0.2), 0.45, 0.5); }

// On the roof: the keeper's house with the green lighthouse, a turret and a small open lookout.
{
  const { house, lantern, lookout, turret, turretLow } = MAP;
  prism(TRIM, house.rings[0], ROOF - 0.6, house.top, { holes: [lip(house.rings[0], 0.35)] }); lid(TERRACE, house.rings[0], [], house.top - 0.5);
  for (const [a, b] of pairs(ccw(house.rings[0]))) { const f = face(a, b); if (f.l > 5) for (const t of [0.3, 0.7]) hole(f, f.l * t, 0.8, ROOF + 0.8, ROOF + 2.2); }
  const [e, n] = [-3.9, -31.7], top = lantern.top;
  turned(GREEN, e, n, [[ROOF - 0.6, 1.05], [top - 2.6, 1], [top - 2.5, 1.5], [top - 2.3, 1.5], [top - 2.29, 0.7], [top - 1.9, 0.7]]); turned(GLASS, e, n, [[top - 1.9, 0.66], [top - 0.95, 0.66]]); turned(GREEN, e, n, [[top - 0.95, 0.85], [top - 0.5, 0.6], [top - 0.3, 0.16], [top, 0.05]]);
  for (let i = 0; i < 12; i++) { const p = (k, y) => { const a = (k / 12) * 2 * PI; return at(e + 1.42 * cos(a), n + 1.42 * sin(a), y); }; s.bar(GREEN, p(i, top - 2.3), p(i, top - 1.5), 0.07); s.bar(GREEN, p(i, top - 1.5), p(i + 1, top - 1.5), 0.07); }
  prism(WALL, turret.rings[0], ROOF - 0.6, turret.top - 0.9); turned(WALL, 33.1, 1.6, [[turret.top - 0.9, 1.1], [turret.top - 0.4, 0.85], [turret.top, 0.1]], 12); prism(WALL, turretLow.rings[0], ROOF - 0.6, turretLow.top);
  // Four corners with an arch on each side.
  for (const [a, b] of pairs(ccw(lookout.rings[0]))) { const f = face(a, b), y = lookout.top, posts = f.l > 4 ? [0, f.l / 2 - 0.35, f.l - 0.7] : [0, f.l - 0.7]; for (const x of posts) block(TRIM, f, x, x + 0.7, ROOF - 0.6, y - 0.6, -0.7, 0); block(TRIM, f, 0, f.l, y - 0.6, y, -0.7, 0.05); }
}

// The bastion that runs out into the sea: a walk behind a parapet, around two sunken yards.
{
  const { rampart, parapet, guard } = MAP, [out, ...yards] = rampart.rings;
  prism(SEA, out, 0, rampart.top, { holes: yards, roof: TERRACE }); prism(SEA, parapet.rings[0], 0, parapet.top, { roof: TRIM }); prism(TRIM, guard.rings[0], rampart.top - 1, guard.top);
  // On the map a hole in the ground can't be drawn here, so the yards lie just below the walk.
  for (const y of yards) lid(TERRACE, y, [], GROUND + 0.4);
  // A lip under the parapet, and gun ports low over the water.
  for (const [a, b, ports] of [[[10.63, -52.91], [57.66, -68.12], 7], [[79.24, -60.43], [36.99, -22.36], 5], [[-3.66, -44.85], [10.63, -52.91], 0], [[57.66, -68.12], [69.16, -76.07], 1], [[33.84, -20.69], [34.66, -4.38], 0], [[89.4, -79.76], [92.21, -75.21], 1], [[81.23, -86.82], [85.93, -83.53], 1]]) { const f = face(a, b); s.bar(TRIM, f.p(0, 10.4, 0.05), f.p(f.l, 10.4, 0.05), 0.3, 0.26); for (let i = 0; i < ports; i++) hole(f, ((i + 0.5) * f.l) / ports, 1.1, 5.2, 6.3, DARK, 0.22); }
}
// The outer rampart before the gate. Its outline is OpenStreetMap's way 281716844. The survey gives the tops of its walls as 10.4 to 12 m above the sea, so one height is used for all of it.
prism(SEA, MAP.outer.rings[0], 3, MAP.outer.top - 1.1, { roof: TERRACE }); prism(SEA, MAP.outer.rings[0], MAP.outer.top - 1.2, MAP.outer.top, { holes: [lip(MAP.outer.rings[0], 0.9)], roof: TRIM });
// The sea walls below the castle, 1.2 m thick, with their measured tops.
for (const line of MAP.seaWalls.map((l, i) => (i === 2 ? l.slice(0, 5) : l))) for (let i = 0; i + 1 < line.length; i++) {
  const [[a, b, y], [c, d, z]] = [line[i], line[i + 1]], l = hypot(c - a, d - b), q = [(-(d - b) / l) * 0.6, ((c - a) / l) * 0.6], k = [[a + q[0], b + q[1]], [a - q[0], b - q[1]], [c - q[0], d - q[1]], [c + q[0], d + q[1]]], up = [y, y, z, z];
  for (let j = 0; j < 4; j++) { const o = (j + 1) % 4; s.quad(SEA, at(...k[j], 0), at(...k[o], 0), at(...k[o], up[o]), at(...k[j], up[j])); }
  s.quad(TRIM, ...k.map((p, j) => at(...p, up[j])));
}

const file = process.argv[2];
if (!file) throw new Error("Say where to save the model, such as .cache/syracuse/maniace.glb");
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, glb(s));
