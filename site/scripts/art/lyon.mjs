// Draws Lyon's landmarks: the Basilica of Notre-Dame de Fourvière with the old chapel beside it, Lyon Cathedral, the Hôtel de Ville, the iron tower on Fourvière, the dome of the Grand Hôtel-Dieu as a plain shape and the king's statue on Place Bellecour.
//   node site/scripts/art/lyon.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. Run it again after "npm run new", which takes the models off the map.
// The plans, the roofs and the tops of towers, domes and statues are measured from IGN's LiDAR HD surface model (Licence Ouverte 2.0). Storeys, windows, columns, ornaments, sculptures and colors are estimated by eye from openly licensed photos, listed in places/fr/lyon/SOURCES.md.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { gothic, ngon } from "./gothic.mjs";
import { bow, box, grow, lift, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3]; if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
mkdirSync(folder, { recursive: true });
const PLACE = new URL("../../../places/fr/lyon", import.meta.url).pathname, { PI, cos, sin, hypot, abs, min, max, round } = Math;
const json = (f) => JSON.parse(readFileSync(`${PLACE}/${f}`, "utf8")), { center } = json("place.json"), { hills } = json("scene.json"), ground = groundFrom(hills), spot = project(center);
/** Turns heights above the sea into heights above the map's ground at a spot, where a model stands. */
const above = ([lat, lon]) => { const foot = ground(spot.to({ lat, lon })) + hills.low; return (sea) => sea - foot; };

/** The shared tools, with bars whose faces point outward, and the parts that all three buildings use. */
function kit() {
  const k = gothic(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return Object.assign(k, {
    gap: (u, w, y0, y1, o) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.35, ...o }),
    /** Glass with a cross of thin bars. */
    glass: (f, m = "glass #2b3740", bar = "paint #4a4742", bars = 1, step = 1.3) => (h, d) => { k.pane(m, f, h.u0, h.u1, h.y0, h.y1, d); for (let i = 1; i <= bars; i++) { const u = h.u0 + ((h.u1 - h.u0) * i) / (bars + 1); k.pane(bar, f, u - 0.05, u + 0.05, h.y0, h.y1 - (h.arch ? 0.15 : 0), d + 0.04); } if (step) for (let y = h.y0 + step; y < h.y1 - 0.4; y += step) k.pane(bar, f, h.u0, h.u1, y - 0.04, y + 0.04, d + 0.04); },
    /** Slanted boards in a belfry opening. */
    louvers: (f, m = "paint #3a3631") => (h, d) => { k.pane("paint #201e1c", f, h.u0, h.u1, h.y0, h.y1, d); for (let y = h.y0 + 0.15; y < h.y1 - 0.5; y += 0.62) s.quad(m, f.at(h.u0, y, d + 0.26), f.at(h.u1, y, d + 0.26), f.at(h.u1, y + 0.42, d + 0.02), f.at(h.u0, y + 0.42, d + 0.02)); },
    /** The raised stone band of an arch. */
    band(m, f, u, y, r, wide, d, { rise = r, back = 0, n = 16 } = {}) { const at = (g, i, e) => { const [a, b] = bow(r + g, rise + g * (rise > r * 1.01 ? 1.2 : 1), i / n); return f.at(u + a, y + b, e); }; for (let i = 0; i < n; i++) { s.quad(m, at(0, i, d), at(0, i + 1, d), at(wide, i + 1, d), at(wide, i, d)); s.quad(m, at(wide, i, d), at(wide, i + 1, d), at(wide, i + 1, back), at(wide, i, back)); s.quad(m, at(0, i, back), at(0, i + 1, back), at(0, i + 1, d), at(0, i, d)); } },
    /** A flat shape with a thickness, whichever way its corners run. */
    plate(m, f, points, d0, d1) { const area = points.reduce((t, [a, b], i) => { const [c, d] = points[(i + 1) % points.length]; return t + a * d - b * c; }, 0); k.slab(m, f, area > 0 ? points : [...points].reverse(), d0, d1); },
    column(m, cap, x, n, y0, y1, r, many = 10) { k.turned(cap, x, n, [[r * 1.6, y0], [r * 1.6, y0 + r * 0.8], [r, y0 + r * 1.4]], many); k.turned(m, x, n, [[r, y0 + r * 1.4], [r * 0.9, y1 - r * 2.4]], many); k.turned(cap, x, n, [[r * 0.95, y1 - r * 2.4], [r * 1.75, y1 - r * 0.5], [r * 1.75, y1]], many); },
    /** A row of small teeth along the top of a wall. */
    teeth(m, f, y, tall, d0, d1, pitch, wide) { const n = max(1, round(f.long / pitch)); for (let i = 0; i < n; i++) k.post(m, f, -f.long / 2 + (f.long * (i + 0.5)) / n, wide, y, y + tall, d0, d1); },
    /** A block that people can also see from behind, such as one on the edge of a roof. */
    post(m, f, u, wide, y0, y1, d0, d1) { const [a, b] = [u - wide / 2, u + wide / 2]; k.block(m, f, a, b, y0, y1, d0, d1); s.quad(m, f.at(b, y0, d0), f.at(a, y0, d0), f.at(a, y1, d0), f.at(b, y1, d0)); },
    /** A stone rail with posts. */
    rail(m, f, u0, u1, y, tall, d, pitch = 0.6, thick = 0.3) { const c = (u0 + u1) / 2; k.post(m, f, c, u1 - u0, y, y + 0.16, d - thick, d); k.post(m, f, c, u1 - u0, y + tall - 0.2, y + tall, d - thick - 0.04, d + 0.04); const n = max(1, round((u1 - u0) / pitch)), w = (u1 - u0) / n; for (let i = 0; i <= n; i++) { const wide = i % 6 && i < n ? 0.17 : 0.36, at = u0 + i * w, a = max(u0, at - wide / 2), b = min(u1, at + wide / 2); k.post(m, f, (a + b) / 2, b - a, y + 0.16, y + tall - 0.2, d - thick + 0.05, d - 0.05); } },
    /** A round window: glass, a stone ring, and `petals` with a small wheel in the middle. */
    rose(m, f, u, y, r, d, petals = 12, ring = 0.6, deep = 0.6) {
      const disc = (q, e) => { const c = f.at(u, y, e); for (let i = 0; i < 40; i++) { const at = (j) => f.at(u + q * cos((j / 40) * 2 * PI), y + q * sin((j / 40) * 2 * PI), e); s.tri("glass #26303a", c, at(i), at(i + 1)); } };
      disc(r, d + 0.03); k.hoop(m, f, [u, y], [[r + ring, d], [r + ring, d + deep * 0.6], [r + ring * 0.4, d + deep], [r, d + deep * 0.5], [r, d + 0.03]], 40);
      const spoke = (a, q0, q1, w) => { const c = cos(a), e = sin(a), at = (q, j) => f.at(u + q * c - j * e, y + q * e + j * c, d + 0.22); s.quad(m, at(q0, -w), at(q1, -w), at(q1, w), at(q0, w)); };
      k.hoop(m, f, [u, y], [[r * 0.3, d + 0.03], [r * 0.3, d + 0.24], [r * 0.23, d + 0.24]], 24);
      for (let i = 0; i < petals; i++) { const a = (i / petals) * 2 * PI, q = r * 0.76, w = min(r * 0.2, (PI * q) / petals - 0.05); spoke(a, r * 0.27, r * 0.62, 0.06 + r * 0.012); k.hoop(m, f, [u + q * cos(a), y + q * sin(a)], [[w + 0.1, d + 0.22], [w, d + 0.22]], 12); }
    },
    /** A roof with a ridge along x. `a` and `b` are how far the hips reach in at each end, 0 for a gable. */
    ridge(m, [x0, x1, n0, n1], eave, top, { a = 0, b = 0, wall, thick = 0.18 } = {}) {
      const mid = (n0 + n1) / 2, P = (x, y, n) => [x, y, -n], p = [P(x0, eave, n0), P(x1, eave, n0), P(x1, eave, n1), P(x0, eave, n1)], q = [P(x0 + a, top, mid), P(x1 - b, top, mid)];
      s.quad(m, p[0], p[1], q[1], q[0]); s.quad(m, p[2], p[3], q[0], q[1]);
      if (a) s.tri(m, p[3], p[0], q[0]); else if (wall) s.tri(wall, p[3], p[0], q[0]);
      if (b) s.tri(m, p[1], p[2], q[1]); else if (wall) s.tri(wall, p[1], p[2], q[1]);
      k.ledge(m, box(x0, x1, n0, n1), [[0, eave - thick], [0, eave]]);
    },
    /** A roof along y. */
    across(m, [x0, x1, n0, n1], eave, top, { a = 0, b = 0, wall } = {}) {
      const mid = (x0 + x1) / 2, P = (x, y, n) => [x, y, -n], p = [P(x0, eave, n0), P(x1, eave, n0), P(x1, eave, n1), P(x0, eave, n1)], q = [P(mid, top, n0 + a), P(mid, top, n1 - b)];
      s.quad(m, p[1], p[2], q[1], q[0]); s.quad(m, p[3], p[0], q[0], q[1]);
      if (a) s.tri(m, p[0], p[1], q[0]); else if (wall) s.tri(wall, p[0], p[1], q[0]);
      if (b) s.tri(m, p[2], p[3], q[1]); else if (wall) s.tri(wall, p[2], p[3], q[1]);
    },
    /** A roof that rises in rings over a rectangle: [how far it reaches in, height], from the eave up. */
    swell(m, plan, steps, cap = true) { s.skin(m, steps.map(([e, y]) => lift(grow(plan, -e), y)), { cap }); },
    /** Four plain walls. */
    room(m, plan, y0, y1, skip = []) { sides(plan).forEach((f, i) => { if (!skip.includes(i)) k.pane(m, f, -f.long / 2, f.long / 2, y0, y1, 0); }); },
    /** A rough standing figure. */
    figure(m, x, n, y, tall, many = 8) { k.turned(m, x, n, [[tall * 0.15, y], [tall * 0.13, y + tall * 0.3], [tall * 0.1, y + tall * 0.55], [tall * 0.15, y + tall * 0.74], [tall * 0.05, y + tall * 0.84], [tall * 0.075, y + tall * 0.92], [tall * 0.02, y + tall]], many); },
    crossOn(m, x, n, y, tall, wide, thick, alongX = false) { s.bar(m, [x, y, -n], [x, y + tall, -n], thick); const h = y + tall * 0.66; s.bar(m, alongX ? [x - wide / 2, h, -n] : [x, h, -(n - wide / 2)], alongX ? [x + wide / 2, h, -n] : [x, h, -(n + wide / 2)], thick); },
  });
}

/** Notre-Dame de Fourvière. x runs along the nave toward the city, n to its left. */
function basilica(at) {
  const k = kit(), { s, gap } = k, z = above(at), WALL = "flood #e3dccc", TRIM = "flood #ece5d6", SHADE = "stone #b9b0a0", SLATE = "slate #3f4d63", LEAD = "metal #4c4a44", COPPER = "copper #6f9d8d", GRANITE = "stone #857d76", GLASS = "glass #2a3038", OLD = "stone #cbb893", GOLD = "gold #dda93a", TILE = "clay #9c6a50";
  /** A tower: a plain shaft with round windows, a belfry with one tall opening on each side, and a crown that leans outward. */
  const tower = ([x, n], foot) => {
    const plan = (r) => ngon([x, n], r, 8), stage = (m, steps) => s.skin(m, steps.map(([r, y]) => lift(plan(r), z(y))), { cap: false });
    stage(WALL, [[4.55, foot], [4.5, 301]]); stage(TRIM, [[4.5, 300.6], [4.9, 301.2], [4.9, 301.7], [4.3, 302.4]]); stage(WALL, [[4.3, 302.4], [4.1, 322.4]]);
    stage(TRIM, [[4.1, 322.2], [4.55, 323.4], [4.55, 324.2], [4.2, 324.6], [4.2, 325.2], [3.6, 325.6]]);
    sides(plan(4.15)).forEach((f, i) => { k.row(TRIM, f, -f.long / 2, f.long / 2, 0.6, 0.3, z(321.4), z(322.8), -0.1, 0.3); if (i % 2) return; for (const y of [305.3, 312.7, 319.8]) { k.hoop(TRIM, f, [0, z(y)], [[0.95, -0.2], [0.95, 0.35], [0.62, 0.3], [0.6, 0.02]], 14); const c = f.at(0, z(y), 0.14); for (let j = 0; j < 12; j++) { const p = (q) => f.at(0.62 * cos((q / 12) * 2 * PI), z(y) + 0.62 * sin((q / 12) * 2 * PI), 0.14); s.tri(GLASS, c, p(j), p(j + 1)); } } });
    for (const f of sides(plan(3.75))) {
      const w = f.long / 2;
      k.wall(WALL, f, -w, w, z(325), z(335.2), 0, [gap(0, 1.7, z(326), z(333.6), { arch: true, deep: 0.55, fill: k.louvers(f) })]);
      k.band(TRIM, f, 0, z(333.6) - 0.85, 0.85, 0.32, 0.18); k.block(TRIM, f, -0.8, 0.8, z(326), z(327.5), -0.4, -0.28);
      const [cx, , cn] = f.at(w, 0, 0.12); k.column(TRIM, TRIM, cx, -cn, z(325.4), z(333), 0.3, 8);
    }
    stage(TRIM, [[3.75, 334.6], [4, 335.2], [4, 335.6]]); stage(WALL, [[4, 335.6], [4.6, 337.4]]); stage(TRIM, [[4.6, 337.4], [4.8, 337.6], [4.8, 338], [4.1, 338]]);
    for (const f of sides(plan(4.15))) k.row(TRIM, f, -f.long / 2, f.long / 2, 0.62, 0.32, z(335.7), z(337.3), -0.1, 0.42);
    k.lid(SHADE, plan(4.75), z(337.95)); for (const f of sides(plan(4.75))) k.teeth(TRIM, f, z(337.9), 1.3, -0.4, 0, 0.98, 0.62);
    k.turned(LEAD, x, n, [[1.6, z(337.7)], [1.3, z(339)], [0.85, z(339.9)], [0.8, z(341.4)], [1.15, z(342)], [1.15, z(342.4)], [0.7, z(342.9)], [0.28, z(350)], [0.4, z(350.4)], [0.12, z(350.8)]], 8); k.crossOn(LEAD, x, n, z(350.6), 2.9, 1.9, 0.26);
  };
  for (const [c, foot] of [[[-40.5, 12.8], 291], [[-40.7, -14.4], 291], [[17.2, 12.5], 283], [[17.2, -14.5], 283]]) tower(c, foot);
  // The nave: three tall windows on each side between buttresses that end in small crowned turrets.
  const N = 9.8, S = -11.4, EAVE = 323.4, MID = (N + S) / 2, all = sides(box(-41, 14.6, S, N));
  for (const [f, sign, out] of [[all[0], 1, 2.1], [all[2], -1, 2.1]]) {
    const u = (x) => sign * (x + 13.2), bays = [-27, -11.7, 3.4], wide = [9.6, 9.8, 9.4];
    k.wall(WALL, f, -27.8, 27.8, z(286), z(EAVE), 0, bays.map((x) => gap(u(x), 7.4, z(303.5), z(319.8), { arch: true, deep: 0.9, fill: (h, d) => {
      const c = (h.u0 + h.u1) / 2; k.wall(WALL, f, h.u0, h.u1, h.y0, h.y1, d, [-2.1, 0, 2.1].map((v) => gap(c + v, 1.35, z(305), z(v ? 314 : 315.4), { arch: true, deep: 0.3, fill: k.glass(f, GLASS, SHADE, 0, 1.6) })));
      for (const v of [-3.15, -1.05, 1.05, 3.15]) { const [x, , n] = f.at(c + v, 0, d + 0.25); k.column(TRIM, TRIM, x, -n, z(304), z(314), 0.22, 7); }
      k.hoop(TRIM, f, [c, z(317.4)], [[1, d], [1, d + 0.2], [0.65, d + 0.15], [0.65, d + 0.02]], 16); k.slab(GLASS, f, Array.from({ length: 14 }, (_, i) => [c + 0.65 * cos((i / 14) * 2 * PI), z(317.4) + 0.65 * sin((i / 14) * 2 * PI)]), d, d + 0.03);
    } })));
    bays.forEach((x, i) => { k.band(TRIM, f, u(x), z(319.8) - 3.7, 3.7, 0.6, 0.25, { n: 20 }); k.mould(TRIM, f, u(x) - wide[i] / 2, u(x) + wide[i] / 2, [[0, z(302)], [0.4, z(302.4)], [0.4, z(302.9)], [0, z(303.3)]]); });
    k.row(TRIM, f, -26, 26, 0.75, 0.38, z(321.2), z(322.7), 0, 0.4); k.mould(TRIM, f, -27.8, 27.8, [[0.1, z(322.6)], [0.55, z(322.9)], [0.55, z(323.4)], [-0.3, z(323.4)]]); for (let i = -24; i <= 24; i++) k.post(TRIM, f, i * 1.06, 0.65, z(323.4), z(324.5), 0.05, 0.45);
    for (const [x0, x1] of [[-36, -32], [-22, -17], [-6.6, -1.8], [8.4, 12.6]]) {
      const [a, b] = [u(x0), u(x1)].sort((p, q) => p - q), q = sides(sign > 0 ? box(x0, x1, S - out, S + 0.2) : box(x0, x1, N - 0.2, N + out)), top = z(322.6), plan = sign > 0 ? box(x0, x1, S - out, S + 0.6) : box(x0, x1, N - 0.6, N + out);
      for (const g of q) k.pane(WALL, g, -g.long / 2, g.long / 2, z(286), top, 0);
      k.block(TRIM, f, a - 0.15, b + 0.15, z(301.6), z(302.6), out - 0.2, out + 0.25); k.ledge(TRIM, plan, [[0, top - 0.3], [0.5, top + 0.9], [0.5, top + 1.5], [-0.3, top + 1.5]]); k.lid(SHADE, plan, top + 1.5); for (const g of sides(grow(plan, 0.5))) { k.teeth(TRIM, g, top + 1.5, 1.1, -0.4, 0, 1, 0.62); k.row(TRIM, g, -g.long / 2, g.long / 2, 0.7, 0.34, top - 0.9, top + 0.7, -0.55, 0); }
    }
  }
  k.room(WALL, box(-41, 14.6, S, N), z(286), z(EAVE), [0, 2]); k.ridge(SLATE, [-40, 14.6, S + 0.2, N - 0.2], z(EAVE), z(328.6), { wall: WALL });
  s.bar(LEAD, [-40, z(328.65), -MID], [14.4, z(328.65), -MID], 0.4, 0.3); for (let x = -39.5; x < 14.4; x += 0.9) s.box(LEAD, x, -MID, 0.34, 0.12, z(328.7), z(329.5));
  { const f = all[1]; k.slab(WALL, f, [[-10.6, z(323)], [10.6, z(323)], [10.6, z(325)], [0, z(330)], [-10.6, z(325)]], -0.5, 0.35); }
  // The front: a deep porch on dark columns, a gallery with a row of figures, and a carved gable.
  {
    const x = -43.4, plan = box(x, -39.4, -10.6, 9), f = sides(plan)[3], back = sides(box(-39.6, -39, -10.6, 9))[3], w = 9.8, arcs = [-5.6, 0, 5.6];
    s.box(SHADE, -44, (10.6 - 9) / 2, 11, 19.6, z(291), z(293.8));
    const door = gap(0, 2.6, z(293.8), z(299.6), { deep: 0.5, fill: (h, d) => k.pane("paint #4b3627", back, h.u0, h.u1, h.y0, h.y1, d) }); k.wall(WALL, back, -w, w, z(293), z(313), 0, [door]);
    k.slab(TRIM, back, [[-2.4, z(300)], [2.4, z(300)], [0, z(303)]], 0, 0.5); for (const q of [-1, 1]) { const [cx, , cn] = back.at(q * 2, 0, 0.5); k.column(GRANITE, TRIM, cx, -cn, z(293.8), z(300), 0.26, 8); }
    for (const u of arcs) { k.band(TRIM, back, u, z(306.4), 2.2, 0.35, 0.2); k.block(TRIM, back, u - 2.4, u + 2.4, z(302.6), z(303.6), 0, 0.15); if (u) k.row(SHADE, back, u - 2.2, u + 2.2, 0.6, 0.34, z(300.6), z(302.4), 0, 0.15); }
    k.lid(SHADE, plan, z(312.6), true);
    k.wall(WALL, f, -w, w, z(307.6), z(313.8), 0, arcs.map((u) => gap(u, 4.5, z(307.6), z(311), { arch: true, rise: 2.3, deep: 1.3, open: true })));
    for (const u of arcs) { k.band(TRIM, f, u, z(308.7), 2.3, 0.75, 0.32, { n: 20 }); for (let i = 1; i < 12; i++) { const a = (i / 12) * PI; k.block(TRIM, f, u + 2.95 * cos(a) - 0.14, u + 2.95 * cos(a) + 0.14, z(308.7) + 2.95 * sin(a) - 0.14, z(308.7) + 2.95 * sin(a) + 0.14, 0.3, 0.46); } }
    for (const u of [-8.35, -2.8, 2.8, 8.35]) { const [cx, , cn] = f.at(u, 0, -0.65); s.box(TRIM, cx, -(-cn), 1.7, 1.7, z(293.6), z(295)); k.column(GRANITE, TRIM, cx, -cn, z(295), z(307.7), 0.56, 14); const [gx, , gn] = f.at(u, 0, 0.5); k.figure(TRIM, gx, -gn, z(310.6), 2.6); for (const q of [-1, 1]) k.plate(TRIM, f, [[u + q * 0.2, z(311.4)], [u + q * 1.2, z(313.2)], [u + q * 0.25, z(312.8)]], 0.15, 0.35); }
    k.mould(TRIM, f, -w, w, [[0, z(313.2)], [0.6, z(313.7)], [0.6, z(314.2)], [0, z(314.4)]]);
    k.wall(WALL, f, -w, w, z(314.2), z(320.6), 0, Array.from({ length: 8 }, (_, i) => gap(-7 + i * 2, 1.35, z(314.8), z(319.4), { arch: true, deep: 1.3, fill: (h, d) => k.pane("stone #6b6257", f, h.u0, h.u1, h.y0, h.y1, d) })));
    for (let i = 0; i < 9; i++) { const [gx, , gn] = f.at(-8 + i * 2, 0, 0.12); k.figure(TRIM, gx, -gn, z(314.6), 4, 7); }
    k.mould(TRIM, f, -w, w, [[0, z(319.9)], [0.5, z(320.3)], [0.5, z(320.7)], [0.1, z(320.8)]]); k.row(TRIM, f, -w, w, 0.7, 0.34, z(320.9), z(322), 0, 0.45); k.mould(TRIM, f, -w, w, [[0.2, z(322)], [0.75, z(322.4)], [0.75, z(322.8)], [0, z(322.9)]]);
    const gable = (g, d0, d1, m) => k.slab(m, f, [[-w + g, z(322) + g], [w - g, z(322) + g], [w - g, z(325.4) - g * 0.6], [0, z(330.6) - g * 1.2], [-w + g, z(325.4) - g * 0.6]], d0, d1);
    gable(0, -3.6, 0.1, WALL); for (const q of [-1, 1]) { s.bar(TRIM, f.at(q * w, z(325.4), 0.2), f.at(0, z(330.8), 0.2), 0.7, 0.8); for (let i = 1; i < 12; i++) { const t = i / 12, [bx, by, bn] = f.at(q * w * (1 - t), z(325.8) + 5.4 * t, 0.1); s.box(TRIM, bx, bn, 0.4, 0.4, by, by + 0.8); } }
    for (let i = -6; i <= 6; i++) { const tall = 3.9 - abs(i) * 0.3; const [gx, , gn] = f.at(i * 1.12, 0, 0.2); k.figure(TRIM, gx, -gn, z(323.1), tall, 7); }
    const [gx, , gn] = f.at(0, 0, -0.3); k.turned(TRIM, gx, -gn, [[0.6, z(330.8)], [0.3, z(331.6)]], 8); k.crossOn(TRIM, gx, -gn, z(331.4), 1.7, 1.2, 0.3);
    k.room(WALL, plan, z(313), z(322.4), [1, 3]); k.lid(SHADE, plan, z(322.6));
  }
  // The choir: a flat roof behind the towers, then a round end with tall windows in deep arches under a copper cone.
  {
    const cx = 25.2, cn = -0.9, R = 8.7, ring = (r, many = 7) => [...Array.from({ length: many + 1 }, (_, i) => { const a = -PI / 2 + (i / many) * PI; return [cx + r * cos(a), cn + r * sin(a)]; }), [14.6, cn + r], [14.6, cn - r]], skin = (m, steps, many) => s.skin(m, steps.map(([r, y]) => lift(ring(r, many), z(y))), { cap: false }), LOW = 279;
    skin(WALL, [[R, LOW], [R, 304.6]]); skin(TRIM, [[R, 302.4], [R + 0.4, 302.8], [R + 0.4, 303.4], [R, 303.8]]);
    for (const i of [7, 9]) { const f = sides(ring(R))[i]; k.pane(WALL, f, -f.long / 2, f.long / 2, z(304.6), z(323.4), 0); }
    sides(ring(R)).slice(0, 7).forEach((f) => {
      const w = f.long / 2;
      k.wall(WALL, f, -w, w, z(304.6), z(323.4), 0, [gap(0, 2.75, z(305), z(321), { arch: true, deep: 1.5, fill: (h, d) => { k.wall(WALL, f, h.u0, h.u1, h.y0, h.y1, d, [gap(0, 1.5, z(305.6), z(317), { arch: true, deep: 0.25, fill: k.glass(f, GLASS, SHADE, 0, 1.7) })]); k.hoop(TRIM, f, [0, z(318.6)], [[0.8, d], [0.8, d + 0.2], [0.5, d + 0.15], [0.5, d + 0.02]], 14); } })]);
      k.band(TRIM, f, 0, z(321) - 1.375, 1.375, 0.5, 0.3); for (const q of [-1, 1]) { const [x, , n] = f.at(q * 1.58, 0, 0.22); k.column(TRIM, TRIM, x, -n, z(304.8), z(317.8), 0.36, 9); k.block(TRIM, f, q * 1.58 - 0.4, q * 1.58 + 0.4, z(317.8), z(319.8), 0, 0.6); }
      k.row(TRIM, f, -w, w, 0.72, 0.36, z(322.4), z(324.4), 0, 0.5);
    });
    skin(WALL, [[R, 323.4], [R + 0.1, 324], [R + 0.7, 325.6]], 21); skin(TRIM, [[R + 0.7, 325.4], [R + 0.95, 325.7], [R + 0.95, 326.2], [R - 0.2, 326.2]], 21); for (const f of sides(ring(R + 0.9, 21)).slice(0, 21)) k.post(TRIM, f, 0, 0.84, z(326.2), z(327.2), -0.35, 0);
    k.lid(SHADE, ring(R, 21), z(326.1)); k.turned(COPPER, cx, cn, [[R - 1, z(325.8)], [R - 1.4, z(326.6)], [4.6, z(329.2)], [1.9, z(330.9)], [1.8, z(331.7)], [2.1, z(331.9)], [1.3, z(332)], [0.7, z(332.5)]], 24);
    // Saint Michael on the ridge, with raised wings.
    k.figure(COPPER, cx, cn, z(332.4), 4.7, 10); const g = sides(box(cx - 0.2, cx + 0.2, cn - 1, cn + 1))[1]; for (const q of [-1, 1]) k.plate(COPPER, g, [[q * 0.35, z(335.2)], [q * 1.5, z(337.6)], [q * 1.1, z(335.6)], [q * 0.4, z(334.4)]], -0.45, -0.3); s.bar(COPPER, [cx, z(335.4), -cn], [cx + 0.3, z(337.7), -cn], 0.14);
    // The lower gallery that wraps around the round end, above the slope.
    const low = ring(10.9, 5); sides(low).slice(0, 5).forEach((f, i) => {
      const w = f.long / 2, many = i === 2 ? 0 : 5, step = (f.long - 1.4) / 5, holes = many ? Array.from({ length: many }, (_, j) => gap(-w + 0.7 + step * (j + 0.5), step - 0.38, z(294.8), z(297.4), { arch: true, deep: 1.1, fill: (h, d) => k.pane("stone #6f675c", f, h.u0, h.u1, h.y0, h.y1, d) })) : [gap(0, 2.6, z(294.8), z(299.2), { arch: true, deep: 1.1, fill: (h, d) => k.pane("stone #6f675c", f, h.u0, h.u1, h.y0, h.y1, d) }), gap(0, 3, z(283), z(290.6), { arch: true, deep: 1.3, fill: (h, d) => k.pane("paint #54483d", f, h.u0, h.u1, h.y0, h.y1, d) })];
      k.wall(WALL, f, -w, w, z(LOW), z(many ? 298.4 : 299.8), 0, holes); k.mould(TRIM, f, -w, w, [[0, z(293.2)], [0.35, z(293.6)], [0.35, z(294.2)], [0, z(294.4)]]);
      if (many) { k.mould(TRIM, f, -w, w, [[0, z(297.8)], [0.4, z(298.2)], [0.4, z(298.5)], [-0.2, z(298.5)]]); k.rail(TRIM, f, -w + 0.3, w - 0.3, z(298.5), 1.1, 0.2); } else { k.band(TRIM, f, 0, z(290.6) - 1.5, 1.5, 0.6, 0.35); k.slab(TRIM, f, [[-w, z(299.2)], [w, z(299.2)], [1.4, z(301)], [-1.4, z(301)]], -0.6, 0.35); for (const q of [-2.5, 2.5]) { const [x, , n] = f.at(q, 0, 0.45); k.column(GRANITE, TRIM, x, -n, z(283.4), z(293.4), 0.36, 9); } }
      const [x, , n] = f.at(w, 0, 0.1); s.box(TRIM, x, n, 1.5, 1.5, z(LOW), z(299.9)); k.turned(TRIM, x, -n, [[0.5, z(299.9)], [0.6, z(300.5)], [0.05, z(301.2)]], 8);
    });
    k.lid(SHADE, low, z(298.3));
  }
  // The small round chapel on the south side.
  { const cx = -12, cn = -13, ring = Array.from({ length: 7 }, (_, i) => { const a = PI + (i / 6) * PI; return [cx + 5.4 * cos(a), cn + 5.6 * sin(a)]; }); for (const f of sides(ring).slice(0, 6)) { const w = f.long / 2; k.wall(WALL, f, -w, w, z(291), z(302), 0, [gap(0, 1.5, z(296), z(300.4), { arch: true, deep: 0.4, fill: k.glass(f, GLASS, SHADE, 0) })]); k.mould(TRIM, f, -w, w, [[0, z(301.4)], [0.4, z(301.8)], [0.4, z(302.2)], [-0.4, z(302.2)]]); } const top = ring.map(([x, n]) => [x, z(302.1), -n]); for (let i = 0; i < 6; i++) s.tri(COPPER, top[i], top[i + 1], [cx, z(304.4), -cn]); }
  // The old chapel, with the bell tower that carries the golden statue of Mary.
  {
    const south = box(-17.4, 16, -36, -28), hall = sides(south), r = z(306.8);
    k.room(OLD, box(-16.6, 24, -28.2, -19.4), z(284), z(302.8)); k.lid("stone #a49a86", box(-16.6, 24, -28.2, -19.4), z(302.8));
    k.wall(OLD, hall[0], -16.7, 16.7, z(284), z(303.8), 0, [3.5, 8, 12.5].map((u) => gap(u - 3, 1.5, z(296.6), z(300.6), { arch: true, fill: k.glass(hall[0]) }))); k.room(OLD, south, z(284), z(303.8), [0]); k.ridge(TILE, [-17.4, 16, -36.4, -27.6], z(303.8), r, { wall: OLD });
    k.room(OLD, box(14.4, 23.4, -36.2, -27), z(281), z(305.4)); k.ridge(TILE, [14, 23.8, -36.6, -26.6], z(305.4), z(309), { a: 4.6, b: 4.6 });
    { const f = hall[3]; k.slab(OLD, f, [[-4.3, z(303)], [4.3, z(303)], [4.3, z(304.4)], [0, z(307.8)], [-4.3, z(304.4)]], -0.4, 0.35); k.wall(OLD, f, -4.3, 4.3, z(292), z(303.2), 0.35, [gap(0, 3.4, z(293), z(300.4), { arch: true, deep: 0.9, fill: (h, d) => { k.pane("stone #d9b59b", f, h.u0, h.u1, h.y0, h.y1, d); k.pane("paint #2e2722", f, -1, 1, h.y0, z(297), d + 0.05); } })]); k.band(OLD, f, 0, z(298.7), 1.7, 0.6, 0.65); for (const q of [-1, 1]) k.post(OLD, f, q * 3.95, 0.7, z(284), z(304.4), -0.3, 0.45); }
    const cx = -9, cn = -32, body = box(cx - 3.7, cx + 3.7, cn - 3.7, cn + 3.7);
    for (const f of sides(body)) {
      k.wall(OLD, f, -3.7, 3.7, z(300), z(320.6), 0, [...[-1.05, 1.05].map((u) => gap(u, 1.35, z(308.8), z(312.6), { arch: true, fill: k.louvers(f) })), ...[-0.9, 0, 0.9].map((u) => gap(u, 0.62, z(317), z(319.2), { arch: true, fill: (h, d) => k.pane("paint #26221f", f, h.u0, h.u1, h.y0, h.y1, d) }))]);
      k.hoop(TRIM, f, [0, z(314.4)], [[0.75, 0], [0.75, 0.2], [0.45, 0.15], [0.45, 0.02]], 14); k.slab(GLASS, f, Array.from({ length: 12 }, (_, i) => [0.45 * cos((i / 12) * 2 * PI), z(314.4) + 0.45 * sin((i / 12) * 2 * PI)]), 0, 0.03);
      for (const q of [-1, 1]) k.block(OLD, f, min(q * 3.7, q * 2.9), max(q * 3.7, q * 2.9), z(300), z(316), 0, 0.3);
    }
    for (const y of [308, 316, 320.4]) k.ledge("stone #d8c8a6", body, [[0, z(y)], [0.45, z(y + 0.3)], [0.45, z(y + 0.6)], [-0.2, z(y + 0.6)]]);
    k.lid(OLD, grow(body, 0.3), z(320.9)); for (const f of sides(grow(body, 0.4))) k.rail(OLD, f, -4, 4, z(321), 1.2, 0, 0.5);
    const eight = (q) => ngon([cx, cn], q, 8);
    for (const f of sides(eight(2.95))) { const w = f.long / 2; k.wall(OLD, f, -w, w, z(320.9), z(326.2), 0, [-0.5, 0.5].map((u) => gap(u, 0.72, z(322), z(325), { arch: true, deep: 0.4, fill: (h, d) => k.pane("paint #26221f", f, h.u0, h.u1, h.y0, h.y1, d) }))); k.slab(OLD, f, [[-w, z(326)], [w, z(326)], [0, z(328)]], -0.4, 0.15); const [x, , n] = f.at(w, 0, 0.1); k.turned(OLD, x, -n, [[0.28, z(321)], [0.28, z(327)], [0.02, z(328.8)]], 6); }
    s.skin("lead #747b80", [[2.95, 326], [2.75, 328], [2.2, 330.2], [1.4, 332.2], [0.95, 333]].map(([q, y]) => lift(eight(q), z(y)))); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, p = (q, y) => [cx + (q / cos(PI / 8)) * cos(a), z(y), -(cn + (q / cos(PI / 8)) * sin(a))]; [[2.95, 326], [2.75, 328], [2.2, 330.2], [1.4, 332.2], [0.95, 333]].reduce((a0, b0) => (s.bar("lead #8d9498", p(...a0), p(...b0), 0.22), b0)); }
    k.turned("lead #747b80", cx, cn, [[1.15, z(333)], [1.15, z(333.4)], [0.8, z(333.7)], [0.75, z(335)], [1, z(335.3)], [1, z(335.6)]], 10); k.figure(GOLD, cx, cn, z(335.6), 5.6, 14); for (const q of [-1, 1]) s.bar(GOLD, [cx + 0.1, z(339.6), -(cn + q * 0.5)], [cx + 0.7, z(337.7), -(cn + q * 1.15)], 0.42);
  }
  k.turn(-6.5); return k;
}

/** Lyon Cathedral. x runs along the nave toward the river, n to its left. */
function cathedral(at) {
  const k = kit(), { s, gap } = k, z = above(at), WALL = "ashlar #cdbd9c", TRIM = "stone #d9cbab", SHADE = "stone #a59778", ROOF = "clay #8d8069", GLASS = "glass #252d36", DOOR = "paint #7c3532", DARK = "paint #4a443b", LOW = z(163), M = 8.4;
  const tracery = (f, lights = 2) => (h, d) => k.glazing(f, { u: (h.u0 + h.u1) / 2, w: h.u1 - h.u0, y0: h.y0, y1: h.y1, rise: h.rise }, d, { glass: GLASS, bar: TRIM, lights, cross: 0, thick: 0.13 });
  const pointed = (u, w, y0, y1, o) => gap(u, w, z(y0), z(y1), { arch: true, rise: w * 0.85, deep: 0.5, ...o });
  const parapet = (plan, y, tall = 1.1) => { k.ledge(TRIM, plan, [[0, y - 0.5], [0.4, y - 0.15], [0.4, y + 0.1], [-0.3, y + 0.1]]); for (const f of sides(plan)) k.rail(TRIM, f, -f.long / 2, f.long / 2, y + 0.1, tall, 0.25, 0.62, 0.3); };
  /** A steep carved gable over a doorway, with a ring of tracery. */
  const wimperg = (f, u, half, y0, y1, d) => { k.slab(WALL, f, [[u - half, y0], [u + half, y0], [u, y1]], 0, d - 0.14); for (const q of [-1, 1]) { s.bar(TRIM, f.at(u + q * half, y0, d), f.at(u, y1, d), 0.4, 0.42); for (let i = 1; i < 9; i++) { const t = i / 9; const [x, y, n] = f.at(u + q * half * (1 - t) + q * 0.22, y0 + (y1 - y0) * t, d); s.box(TRIM, x, n, 0.28, 0.28, y, y + 0.34); } } const [x, , n] = f.at(u, 0, d); k.turned(TRIM, x, -n, [[0.14, y1 - 0.2], [0.32, y1 + 0.4], [0.1, y1 + 0.6], [0.28, y1 + 0.9], [0.02, y1 + 1.3]], 6); };
  const wheel = (f, u, y, r, d) => { k.hoop(TRIM, f, [u, y], [[r + 0.14, d], [r + 0.14, d + 0.14], [r - 0.08, d + 0.14], [r - 0.08, d]], 20); for (let i = 0; i < 4; i++) { const a = PI / 4 + (i / 4) * 2 * PI; k.hoop(TRIM, f, [u + r * 0.46 * cos(a), y + r * 0.46 * sin(a)], [[r * 0.44, d + 0.12], [r * 0.32, d + 0.12]], 14); } };
  // The lower front: three deep pointed doorways under carved gables, a blind arcade and a terrace.
  {
    const x = -49.4, half = 17.6, plan = box(x, -45.8, M - half, M + half), f = sides(plan)[3], top = z(190.6);
    s.box(SHADE, x - 0.6, -M, 7, 2 * half + 1.6, LOW, z(169.3));
    const door = (u, w, y1, dw, dh) => gap(u, w, z(169.3), z(y1), { arch: true, rise: w * 0.84, deep: 2.5, side: TRIM, fill: (h, d) => { k.wall(WALL, f, h.u0, h.u1, h.y0, h.y1, d, [gap(u, dw, z(169.3), z(169.3) + dh, { deep: 0.3, arch: dw > 3, rise: 0.8, fill: (q, e) => { k.pane(DOOR, f, q.u0, q.u1, q.y0, q.y1, e); k.pane("paint #5c2624", f, u - 0.05, u + 0.05, q.y0, q.y1, e + 0.03); } })]); } });
    k.wall(WALL, f, -half, half, LOW, top, 0, [door(-10.6, 6, 180.4, 2.3, 5.5), door(0, 8.6, 183.4, 4.1, 6.3), door(10.6, 6, 180.4, 2.3, 5.5)]);
    for (const [u, w, y1] of [[-10.6, 6, 180.4], [0, 8.6, 183.4], [10.6, 6, 180.4]]) for (let i = 1; i < 5; i++) { const r = (w / 2) * (1 - i * 0.075), rise = w * 0.84 * (1 - i * 0.07), spring = z(y1) - w * 0.84, d = -i * 0.52; k.band(i % 2 ? TRIM : SHADE, f, u, spring, r - 0.22, 0.22, d + 0.24, { rise: rise - 0.22, back: d, n: 18 }); for (const q of [-1, 1]) { const [cx, , cn] = f.at(u + q * (r - 0.05), 0, d + 0.12); k.turned(TRIM, cx, -cn, [[0.24, z(169.3)], [0.24, z(170.6)], [0.13, z(170.9)], [0.13, spring - 0.4], [0.26, spring]], 7); } }
    for (const [u, r, y0, y1] of [[-10.6, 3.7, 178.6, 185.6], [0, 5.2, 181, 192], [10.6, 3.7, 178.6, 185.6]]) {
      for (const q of [-1, 1]) { s.bar(TRIM, f.at(u + q * r, z(y0) - 2.6, 0.2), f.at(u, z(y1), 0.2), 0.42, 0.45); for (let i = 1; i < 11; i++) { const t = i / 11, [bx, by, bn] = f.at(u + q * (r * (1 - t) + 0.25), z(y0) - 2.6 + (y1 - y0 + 2.6) * t, 0.2); s.box(TRIM, bx, bn, 0.3, 0.3, by, by + 0.36); } }
      wheel(f, u, z(u ? 182 : 186.2), u ? 0.95 : 1.4, 0.02); const [bx, , bn] = f.at(u, 0, 0.2); k.turned(TRIM, bx, -bn, [[0.15, z(y1)], [0.34, z(y1) + 0.5], [0.02, z(y1) + 1.3]], 6);
      const h = u ? 6 : 8.6; k.band(TRIM, f, u, z(u ? 180.4 : 183.4) - h * 0.84, h / 2, 0.35, 0.2, { rise: h * 0.84, n: 20 });
    }
    k.mould(TRIM, f, -half, half, [[0, z(184.6)], [0.25, z(184.8)], [0.25, z(185.1)], [0, z(185.2)]]);
    const step = 1.17, skip = (u) => abs(u) < 4.4; for (let i = 0; i < 30; i++) { const u = -half + 0.6 + step * (i + 0.5) * 0.985; if (skip(u)) continue; k.band(TRIM, f, u, z(188.3), 0.4, 0.14, 0.2, { rise: 0.55, n: 8 }); const [cx, , cn] = f.at(u + step / 2, 0, 0.12); k.turned(TRIM, cx, -cn, [[0.13, z(185.2)], [0.09, z(185.5)], [0.09, z(187.9)], [0.16, z(188.3)]], 6); k.pane(SHADE, f, u - 0.38, u + 0.38, z(185.3), z(188.3), 0.015); }
    k.mould(TRIM, f, -half, half, [[0, top - 0.9], [0.5, top - 0.5], [0.5, top], [-0.3, top]]); k.rail(TRIM, f, -half, half, top, 1.25, 0.4, 0.62, 0.3); k.lid(SHADE, plan, top); k.room(WALL, plan, LOW, top, [1, 3]);
    for (const u of [-17, -12.9, -6.6, -5, 5, 6.6, 12.9, 17]) { const [cx, , cn] = f.at(u, 0, 0.15); k.pinnacle(TRIM, [cx, -cn], 0.36, top - 0.2, 4.4); }
    for (const u of [-16.6, -15, 15, 16.6]) wimperg(f, u, 0.75, z(176.4), z(180.4), 0.5);
  }
  // The upper front with its rose window, and the open gable above it.
  {
    const x = -46.6, half = 15.9, f = sides(box(x, -45, M - half, M + half))[3], rail = z(206.1);
    k.wall(WALL, f, -half, half, z(190), rail, 0); k.rose(TRIM, f, 0, z(198.6), 3.9, 0, 12, 0.75, 0.55);
    for (const u of [-9.9, 9.9]) { wimperg(f, u - 0.95, 0.9, z(200.6), z(204), 0.45); wimperg(f, u + 0.95, 0.9, z(200.6), z(204), 0.45); k.block(TRIM, f, u - 2, u + 2, z(194.2), z(194.6), 0, 0.6); if (u > 0) for (const v of [-1.5, -0.5, 0.5, 1.5]) k.block(TRIM, f, u + v - 0.12, u + v + 0.12, z(194.6), z(199.6), 0, 0.3); }
    // The clock on the north side of the front is a plain dark case with a gold ring.
    k.block(DARK, f, -11.6, -8.2, z(195.2), z(199.4), 0, 0.55); k.slab(DARK, f, [[-11.9, z(199.4)], [-7.9, z(199.4)], [-9.9, z(200.6)]], 0, 0.7); k.hoop("gold #b88f3a", f, [-9.9, z(197.3)], [[1.35, 0.56], [1.35, 0.62], [1.15, 0.62]], 24);
    k.mould(TRIM, f, -half, half, [[0, rail - 0.6], [0.4, rail - 0.2], [0.4, rail], [-0.2, rail]]); k.rail(TRIM, f, -half + 2.6, half - 2.6, rail, 1.1, 0.35, 0.62, 0.3);
    k.pane(WALL, sides(box(x, -45, M - half, M + half))[1], -8.2, 7.2, z(198), rail, 0); k.lid(SHADE, box(x, -45, M - half, M + half), rail);
    const g = sides(box(x + 0.4, -45.4, M - 6, M + 6))[3], a = 5.7, foot = rail, tip = z(214.6), wide = 0.9, y0 = z(207.2), y1 = z(211.6);
    // Two halves around the opening, so that the sky shows through it.
    for (const q of [-1, 1]) { const line = (u) => foot + (tip - foot) * (1 - abs(u) / a), p = [[q * a, foot], [q * wide, foot], [q * wide, line(wide)]]; k.slab(WALL, g, q > 0 ? p.reverse() : p, -0.7, 0); }
    k.slab(WALL, g, [[-wide, foot], [wide, foot], [wide, y0], [-wide, y0]], -0.7, 0); k.slab(WALL, g, [[-wide, y1], [wide, y1], [wide, foot + (tip - foot) * (1 - wide / a)], [0, tip], [-wide, foot + (tip - foot) * (1 - wide / a)]], -0.7, 0); k.post(TRIM, g, 0, 0.16, y0, y1, -0.5, -0.3);
    for (const q of [-1, 1]) { s.bar(TRIM, g.at(q * a, foot, 0), g.at(0, tip, 0), 0.4, 0.8); for (let i = 1; i < 12; i++) { const t = i / 12, [bx, by, bn] = g.at(q * (a * (1 - t) + 0.25), foot + (tip - foot) * t, 0); s.box(TRIM, bx, bn, 0.32, 0.32, by, by + 0.42); } }
    const [bx, , bn] = g.at(0, 0, -0.3); k.figure(TRIM, bx, -bn, tip - 0.3, 1.9, 7);
  }
  // The two towers of the front, with stair turrets at the outer corners.
  for (const [n0, n1, out] of [[14.8, 24.3, 1], [-7.5, 2, -1]]) {
    const plan = box(-46.2, -37.4, n0, n1), top = z(211.2);
    sides(plan).forEach((f, i) => { const w = f.long / 2; k.wall(WALL, f, -w, w, i === 3 ? z(200) : LOW, top, 0, [pointed(0, 2.1, 206.9, 210.4, { deep: 0.6, fill: (h, d) => { k.pane("paint #26231f", f, h.u0, h.u1, h.y0, h.y1, d); k.block(TRIM, f, (h.u0 + h.u1) / 2 - 0.08, (h.u0 + h.u1) / 2 + 0.08, h.y0, h.y1 - 0.4, d, d + 0.2); } })]); k.band(TRIM, f, 0, z(210.4) - 1.785, 1.05, 0.25, 0.15, { rise: 1.785, n: 12 }); for (const y of [191, 206]) k.mould(TRIM, f, -w, w, [[0, z(y - 0.4)], [0.3, z(y - 0.15)], [0.3, z(y)], [0, z(y + 0.15)]]); });
    parapet(plan, top); k.lid(ROOF, plan, top); k.swell(ROOF, grow(plan, -1.5), [[0, top], [3, z(212.6)]]);
    for (const [cx, cn, r] of [[-45.4, out > 0 ? n1 - 0.2 : n0 + 0.2, 1.75], [-38, out > 0 ? n1 - 0.4 : n0 + 0.4, 1.3]]) { k.lathe(WALL, [cx, cn], 8, [[r + 0.25, LOW], [r + 0.25, z(191)], [r, z(191.6)], [r, z(212)], [r + 0.25, z(212.3)], [r + 0.25, z(212.6)]], 0, true); for (const f of sides(ngon([cx, cn], r + 0.2, 8))) { const [px, , pn] = f.at(f.long / 2, 0, -0.15); k.turned(TRIM, px, -pn, [[0.13, z(212.6)], [0.13, z(213.2)], [0.02, z(214.2)]], 5); } }
    for (const [cx, cn] of [[-46, out > 0 ? n0 + 0.4 : n1 - 0.4], [-37.8, out > 0 ? n0 + 0.4 : n1 - 0.4]]) k.pinnacle(TRIM, [cx, cn], 0.42, z(210), 4.2);
  }
  // The nave, with aisles on both sides and a row of flying buttresses. The buttresses are 6.4 m apart.
  const N = 14.1, S = 0.4, EAVE = z(203), rows = [-32, -25.8, -19.4, -13.1, -6.9, -0.8], bays = [-34.9, ...rows.slice(0, -1).map((x, i) => (x + rows[i + 1]) / 2), 1.8];
  for (const [f, sign] of [[sides(box(-45, 15.6, S, N))[0], 1], [sides(box(-45, 15.6, S, N))[2], -1]]) {
    const u = (x) => sign * (x + 14.7), q = sign > 0 ? -1 : 1, wall = sign > 0 ? S : N, P = (x, out, y) => [x, y, -(wall + q * out)];
    k.wall(WALL, f, -30.3, 30.3, z(184), EAVE, 0, bays.map((x) => pointed(u(x), 3.3, 191.4, 201.2, { fill: tracery(f, 3) })));
    k.mould(TRIM, f, -30.3, 30.3, [[0, EAVE - 0.6], [0.35, EAVE - 0.2], [0.35, EAVE], [-0.2, EAVE]]); k.rail(TRIM, f, -21.6, 21.6, EAVE, 0.95, 0.3, 0.7, 0.24);
    for (const x of rows) {
      // The pier outside, the half arch that leans on the wall, and its sloping top.
      const a = x - 0.55, b = x + 0.55, pier = 8.4;
      const q0 = sides(box(a, b, min(wall + q * (pier - 1.3), wall + q * (pier + 0.6)), max(wall + q * (pier - 1.3), wall + q * (pier + 0.6)))); for (const g of q0) k.pane(WALL, g, -g.long / 2, g.long / 2, z(180), z(194), 0);
      k.pinnacle(TRIM, [x, wall + q * (pier - 0.1)], 0.6, z(193.6), 4.6);
      const steps = 8, top = (t) => z(195.4 + 5.2 * (1 - t)), under = (t) => z(198.6 - 7.6 * t ** 2.1); for (let i = 0; i < steps; i++) { const t = i / steps, v = (i + 1) / steps, p = (e, y, c) => P(c, e * (pier - 1.2), y), A = [p(t, under(t), a), p(v, under(v), a), p(v, top(v), a), p(t, top(t), a)], B = [p(t, under(t), b), p(v, under(v), b), p(v, top(v), b), p(t, top(t), b)], flip = (m, w, x1, y1, z1) => (q > 0 ? s.quad(m, w, x1, y1, z1) : s.quad(m, z1, y1, x1, w)); flip(WALL, A[1], A[0], A[3], A[2]); flip(WALL, B[0], B[1], B[2], B[3]); flip(TRIM, A[2], A[3], B[3], B[2]); flip(WALL, A[0], A[1], B[1], B[0]); }
    }
  }
  k.ridge(ROOF, [-45.4, 15.6, S - 0.1, N + 0.1], EAVE + 0.05, z(205.4), { b: 5.4, wall: WALL }); k.pane(WALL, sides(box(-45, 15.6, S, N))[1], -6.85, 6.85, z(190), EAVE, 0);
  { const f = sides(box(-45, 15.6, S, N))[1]; k.rose(TRIM, f, 0, z(199.6), 1.9, 0, 8, 0.3, 0.3); k.rail(TRIM, f, -6.85, 6.85, EAVE, 0.95, 0.3, 0.7, 0.24); }
  // Each aisle: windows below, a lean-to roof above.
  for (const [n0, n1, high, low] of [[N, 27, 186.4, 181.4], [-9.2, S, 186.4, 183.4]]) {
    const north = n0 === N, plan = box(-37.6, 4.4, n0, n1), f = sides(plan)[north ? 2 : 0], u = (x) => (north ? -1 : 1) * (x + 16.6), y = z(low), P = (x, n, h) => [x, h, -n];
    if (north) k.wall(WALL, f, -21, 21, LOW, y, 0, bays.slice(1).map((x) => pointed(u(x), 3.5, 170.4, 178.6, { fill: tracery(f, 3) }))); else k.pane(WALL, f, -21, 21, LOW, y, 0);
    s.quad(ROOF, ...(north ? [P(-37.6, n1 + 0.3, y), P(4.4, n1 + 0.3, y), P(4.4, n0, z(high)), P(-37.6, n0, z(high))].reverse().map((p) => p) : [P(-37.6, n0 - 0.3, y), P(4.4, n0 - 0.3, y), P(4.4, n1, z(high)), P(-37.6, n1, z(high))]));
    for (const x of [-37.6, 4.4]) { const p = [P(x, n0, LOW), P(x, n1, LOW), P(x, n1, north ? y : z(high)), P(x, n0, north ? z(high) : y)]; s.quad(WALL, ...(x > 0 ? p : p.reverse())); }
    if (north) { k.mould(TRIM, f, -21, 21, [[0, y - 0.6], [0.4, y - 0.2], [0.4, y + 0.1], [0, y + 0.1]]); for (const x of rows) { k.buttress(WALL, TRIM, f, u(x), 1, LOW, [[z(176), 1.3], [z(181), 0.8]]); } }
  }
  // The low chapels along the south side.
  { const plan = box(-34.4, 1.6, -18.6, -9), f = sides(plan)[0]; k.wall(WALL, f, -18, 18, LOW, z(181.8), 0, [-14, -8.5, -3, 2.5, 8].map((u) => pointed(u, 2.4, 171.4, 178.6, { fill: tracery(f, 2) }))); k.room(WALL, plan, LOW, z(181.8), [0]); k.ridge(ROOF, [-34.6, 1.6, -18.9, -8.9], z(181.8), z(184.6), { wall: WALL }); }
  // The two large towers beside the choir, each under a low roof with a cross.
  for (const [n0, n1, north] of [[19.3, 30.4, true], [-17.9, -6.4, false]]) {
    const plan = box(4.4, 16.1, n0, n1), cx = 10.2, cn = (n0 + n1) / 2;
    sides(plan).forEach((f, i) => {
      const w = f.long / 2, outer = i === (north ? 2 : 0), tall = north ? [-2.5, 0, 2.5].map((u) => pointed(u, 1.7, 203, 210.2, { deep: 0.7, fill: k.louvers(f, "paint #6b6153") })) : [-1.95, 1.95].map((u) => pointed(u, 3, 203, 210.4, { deep: 0.7, fill: (h, d) => { k.louvers(f, "paint #6b6153")(h, d); k.block(TRIM, f, u - 0.1, u + 0.1, h.y0, h.y1 - 1.2, d + 0.2, d + 0.45); k.hoop(TRIM, f, [u, h.y1 - 1.35], [[0.75, d + 0.42], [0.55, d + 0.42]], 14); } }));
      k.wall(WALL, f, -w, w, LOW, z(211.4), 0, [...tall, ...[-2.4, 0, 2.4].map((u) => pointed(u, 1.5, 198, 201.6, { deep: 0.6, fill: k.louvers(f, "paint #6b6153") })), ...(outer ? [] : [-1.5, 1.5].map((u) => pointed(u, 1.3, 189.6, 194.4, { fill: tracery(f, 1) }))), ...(outer && north ? [pointed(0, 3.4, 171, 183, { fill: tracery(f, 2) })] : [])]);
      for (const h of tall) k.band(TRIM, f, (h.u0 + h.u1) / 2, h.y1 - h.rise, (h.u1 - h.u0) / 2, 0.24, 0.16, { rise: h.rise, n: 12 });
      if (outer) k.rose(TRIM, f, 0, z(190.4), 3.3, 0, 12, 0.55, 0.45);
      for (const y of [184.8, 196.6, 202.4]) k.mould(TRIM, f, -w, w, [[0, z(y - 0.4)], [0.35, z(y - 0.15)], [0.35, z(y)], [0, z(y + 0.2)]]);
      for (const q of [-1, 1]) k.buttress(WALL, TRIM, f, q * (w - 0.75), 1.5, LOW, [[z(185), 1.2], [z(197), 0.95], [z(208.6), 0.6]]);
      k.row(TRIM, f, -w, w, 0.62, 0.34, z(210.7), z(211.4), 0, 0.3);
    });
    k.swell(ROOF, plan, [[-0.7, z(211.7)], [-0.8, z(211.9)], [2.6, z(212.9)], [5.7, z(213.8)]]); k.lid(DARK, grow(plan, 0.7), z(211.4), true); k.ledge(DARK, plan, [[0.7, z(211.4)], [0.75, z(211.75)]]);
    k.turned(TRIM, cx, cn, [[0.5, z(213.4)], [0.3, z(214.2)]], 8); k.crossOn(TRIM, cx, cn, z(214), 3.6, 2, 0.26);
    // The passage between the tower and the nave.
    const link = north ? [4.8, 15.4, N, n0] : [4.8, 15.4, n1, S]; k.room(WALL, box(...link), z(180), z(199.6)); k.across(ROOF, link, z(199.6), z(201.4)); k.ledge(TRIM, box(...link), [[0, z(199.2)], [0.25, z(199.5)], [0.25, z(199.6)], [-0.2, z(199.61)]]);
  }
  // The choir and its round end: tall windows below, a blind arcade, then a row of deep arches and a pierced rail.
  {
    const cx = 28.6, cn = 7, R = 7.7, ring = (r) => [...Array.from({ length: 8 }, (_, i) => { const a = -PI / 2 + (i / 7) * PI; return [cx + r * cos(a), cn + r * sin(a)]; }), [15.8, cn + r], [15.8, cn - r]], plan = ring(R), top = z(196);
    sides(plan).forEach((f, i) => {
      if (i === 8) return; const w = f.long / 2, holes = [];
      if (i < 7) { holes.push(pointed(0, 1.5, 170.6, 181.6, { fill: tracery(f, 1) })); for (const u of [-0.55, 0.55]) k.band(TRIM, f, u, z(185.4), 0.36, 0.14, 0.18, { n: 8 }); holes.push(pointed(0, 2.5, 188, 194.6, { deep: 1.1, fill: (h, d) => { k.wall(WALL, f, h.u0, h.u1, h.y0, h.y1, d, [pointed(0, 1.9, 188.4, 193.9, { deep: 0.2, fill: tracery(f, 2) })]); } })); }
      else for (const u of [-4.2, 0, 4.2]) holes.push(pointed(i === 7 ? u : -u, 2.5, 188, 194.6, { deep: 0.7, fill: tracery(f, 2) }));
      k.wall(WALL, f, -w, w, LOW, top, 0, holes); for (const y of [183.2, 187.4]) k.mould(TRIM, f, -w, w, [[0, z(y - 0.4)], [0.3, z(y - 0.15)], [0.3, z(y)], [0, z(y + 0.2)]]); k.mould(TRIM, f, -w, w, [[0, top - 0.5], [0.45, top - 0.1], [0.45, top + 0.1], [-0.3, top + 0.1]]); k.rail(TRIM, f, -w, w, top + 0.1, 1.1, 0.35, 0.62, 0.28);
    });
    for (let i = 0; i < 8; i++) { const a = -PI / 2 + (i / 7) * PI, f = sides(ngon([cx, cn], R, 4, (a * 180) / PI))[0]; k.buttress(WALL, TRIM, f, 0, 0.95, LOW, [[z(187), 1.1], [z(195), 0.6]]); k.pinnacle(TRIM, [cx + (R + 0.35) * cos(a), cn + (R + 0.35) * sin(a)], 0.32, z(195), 4); }
    const low = plan.map(([x, n]) => [x, top + 0.1, -n]), c = [cx, z(197.4), -cn], w = [15.8, z(197.4), -cn]; for (let i = 0; i < 7; i++) s.tri(ROOF, low[i], low[i + 1], c); s.quad(ROOF, low[7], low[8], w, c); s.quad(ROOF, low[9], low[0], c, w);
  }
  // Chapels on both sides of the choir, with one flying buttress each.
  for (const [plan, eave, ridge] of [[[16, 27.6, 14.4, 21], 183.4, 185.4], [[16, 21.6, 21, 27.6], 176.6, 178], [[16, 27, -8.6, -0.6], 183, 185.2], [[16, 26.8, -18.2, -8.6], 177.6, 180]]) { const f = sides(box(...plan)); k.room(WALL, box(...plan), LOW, z(eave), [1]); k.wall(WALL, f[1], -f[1].long / 2, f[1].long / 2, LOW, z(eave), 0, [pointed(0, 1.7, 170, min(eave - 2.4, 178), { fill: tracery(f[1], 1) })]); k.ridge(ROOF, plan, z(eave), z(ridge), { b: 2.5, wall: WALL }); k.ledge(TRIM, box(...plan), [[0, z(eave - 0.5)], [0.3, z(eave - 0.15)], [0.3, z(eave)], [-0.2, z(eave) + 0.01]]); }
  for (const q of [1, -1]) { const n = q > 0 ? 14.6 : -0.6, x = 21.4; s.bar(WALL, [x, z(193.6), -n], [x, z(188.6), -(n + q * 6.4)], 0.9, 1.5); s.box(WALL, x, -(n + q * 6.6), 1.1, 1.5, z(182), z(190)); k.pinnacle(TRIM, [x, n + q * 6.6], 0.5, z(189.6), 3.6); }
  k.turn(-23); return k;
}

/** The Hôtel de Ville. x runs from Place des Terreaux toward the Opera, n to its left. */
function cityHall(at) {
  const k = kit(), { s, gap } = k, z = above(at), WALL = "ashlar #d6c9ae", TRIM = "stone #e2d7bf", SHADE = "stone #b3a78d", SLATE = "slate #4b515b", RIB = "lead #868d93", GLASS = "glass #37424b", FRAME = "paint #d9d4c6", GOLD = "gold #d3a136", DOOR = "paint #4a3426", LOW = z(167), IN = z(171), M = 9.2;
  const glazed = (f) => k.glass(f, GLASS, FRAME, 1, 1.2);
  /** One front of three storeys: arched windows below, tall ones with small pediments above, and an attic where the wall goes on. `us` lists the middles of the windows. */
  const front = (f, us, eave, { attic = 0, foot = LOW, wide = 1.7, skip = [] } = {}) => {
    const w = f.long / 2, low = us.filter((u) => !skip.includes(u));
    k.wall(WALL, f, -w, w, foot, z(eave), 0, [...low.map((u) => gap(u, wide, z(171), z(175.6), { arch: true, rise: wide * 0.42, fill: glazed(f) })), ...us.map((u) => gap(u, wide * 0.94, z(180.2), z(184.9), { fill: glazed(f) })), ...(attic ? us.map((u) => gap(u, wide, z(190.2), z(192.2), { arch: true, rise: wide * 0.25, fill: glazed(f) })) : [])]);
    for (const u of us) {
      k.block(TRIM, f, u - wide * 0.72, u + wide * 0.72, z(185.4), z(185.75), 0, 0.4); k.slab(TRIM, f, [[u - wide * 0.8, z(185.75)], [u + wide * 0.8, z(185.75)], [u, z(186.7)]], 0, 0.42);
      for (const q of [-1, 1]) k.block(TRIM, f, u + q * wide * 0.6 - 0.14, u + q * wide * 0.6 + 0.14, z(180), z(185.4), 0, 0.14); k.block(TRIM, f, u - wide * 0.65, u + wide * 0.65, z(179.75), z(180), 0, 0.3);
      if (low.includes(u)) { k.band(TRIM, f, u, z(175.6) - wide * 0.42, wide / 2, 0.26, 0.14, { rise: wide * 0.42, n: 8 }); k.block(TRIM, f, u - wide * 0.6, u + wide * 0.6, z(170.7), z(170.95), 0, 0.22); }
      if (attic) k.block(TRIM, f, u - wide * 0.65, u + wide * 0.65, z(192.35), z(192.6), 0, 0.2);
    }
    for (const q of [-1, 1]) for (let y = 169.4; y < min(eave, 188) - 0.6; y += 0.95) k.block(TRIM, f, q < 0 ? -w : w - 0.8, q < 0 ? -w + 0.8 : w, z(y), z(y + 0.8), 0, 0.09);
    const belt = (y, out) => k.mould(TRIM, f, -w, w, [[0, z(y - 0.5)], [out, z(y - 0.15)], [out, z(y + 0.1)], [0, z(y + 0.25)]]); belt(178.4, 0.45); if (eave > 189) belt(188.6, 0.6);
    k.mould(TRIM, f, -w, w, [[0, z(eave - 0.9)], [0.25, z(eave - 0.75)], [0.25, z(eave - 0.5)], [0.6, z(eave - 0.2)], [0.6, z(eave)], [-0.3, z(eave)]]); k.row(TRIM, f, -w, w, 0.9, 0.3, z(eave - 0.6), z(eave - 0.25), 0.2, 0.5);
  };
  const spread = (long, n, edge = 1.6) => Array.from({ length: n }, (_, i) => -long / 2 + edge + ((long - 2 * edge) * (i + 0.5)) / n), block = (plan, eave, counts, o = {}) => sides(plan).forEach((f, i) => { if (counts[i]) front(f, Array.isArray(counts[i]) ? counts[i] : spread(f.long, counts[i]), eave, o); else k.pane(WALL, f, -f.long / 2, f.long / 2, LOW, z(eave), 0); });
  const chimney = (x, n, y0, y1, w = 1, d = 2) => { s.box(WALL, x, -n, w, d, z(y0), z(y1)); s.box(TRIM, x, -n, w + 0.3, d + 0.3, z(y1 - 0.5), z(y1)); };
  // The two pavilions of the front, each with a carved pediment and a swelling slate roof.
  for (const [n0, n1] of [[21.4, 33], [-14.5, -3.4]]) {
    const plan = box(-51.2, -34.4, n0, n1), W = sides(plan)[3], w = W.long / 2, [cx, cn] = [-42.8, (n0 + n1) / 2]; block(plan, 194.8, [4, 2, 4, [-2.4, 2.4]], { attic: 1 });
    k.slab(TRIM, W, [[-w - 0.3, z(194.8)], [w + 0.3, z(194.8)], [0, z(198)]], -0.8, 0.35); k.slab(SHADE, W, [[-w + 1.6, z(195.2)], [w - 1.6, z(195.2)], [0, z(197.3)]], 0.3, 0.4); k.hoop(TRIM, W, [0, z(196.1)], [[0.62, 0.36], [0.62, 0.55], [0.42, 0.5]], 14);
    for (const u of [-3.9, -1.5, 1.5, 3.9]) { const [x, , n] = W.at(u, 0, -0.9); k.figure(TRIM, x, -n, z(195.8), 3, 7); }
    k.swell(SLATE, plan, [[0.2, z(194.8)], [0.7, z(194.95)], [0.8, z(196.6)], [1.3, z(198.4)], [2.4, z(199.9)], [3.8, z(200.8)], [4.3, z(200.9)]]); s.box(GOLD, cx, -cn, 7.6, 2.6, z(200.9), z(201.2));
    for (const u of [-2.4, 2.4]) { k.hoop(GOLD, W, [u, z(198.6)], [[0.85, -1.2], [0.85, -0.55], [0.5, -0.55], [0.5, -0.9]], 14); k.slab("glass #26303a", W, Array.from({ length: 12 }, (_, i) => [u + 0.5 * cos((i / 12) * 2 * PI), z(198.6) + 0.5 * sin((i / 12) * 2 * PI)]), -1.2, -0.85); }
    k.turned(GOLD, cx, cn, [[0.5, z(201.1)], [0.25, z(201.6)], [0.5, z(202.2)], [0.2, z(202.8)], [0.32, z(203.2)], [0.02, z(204)]], 8);
    for (const x of [-37.2, -35.8]) chimney(x, n0 < 0 ? n1 - 1.4 : n0 + 1.4, 194, 202.6, 0.9, 1.8);
  }
  // The middle of the front: a flat roof behind a rail, and a tall niche with a man on a horse, a rough shape here.
  {
    const plan = box(-50.4, -34.2, -3.6, 21.6), f = sides(plan)[3], us = [-10.4, -6, 0, 6, 10.4]; front(f, us, 194, { attic: 1, skip: [0] }); k.lid("lead #9a9d9c", plan, z(194));
    k.pane(WALL, sides(plan)[1], -12.6, 12.6, z(186), z(194), 0);
    k.rail(TRIM, f, -12.6, -4.6, z(194), 1.3, 0.3, 0.55); k.rail(TRIM, f, 4.6, 12.6, z(194), 1.3, 0.3, 0.55); for (const u of [-8.3, 8.3]) { const [x, , n] = f.at(u, 0, 0.1); s.box(TRIM, x, n, 1.3, 1.3, z(194), z(195.4)); k.figure(TRIM, x, -n, z(195.4), 3.3, 8); }
    k.rail("gold #b9984d", f, -12.6, 12.6, z(178.7), 1.1, 0.85, 0.5, 0.12); k.block(TRIM, f, -12.6, 12.6, z(178.2), z(178.7), 0, 0.95);
    for (const q of [-1, 1]) { k.post(WALL, f, q * 3.5, 1.6, z(188.8), z(195.3), -1.6, 1); k.block(TRIM, f, q * 3.7 - 0.55, q * 3.7 + 0.55, z(189), z(195.4), 1, 1.45); k.plate(TRIM, f, [[q * 4.3, z(195.6)], [q * 5.6, z(194)], [q * 4.3, z(194)]], -0.4, 0.6); }
    k.band(WALL, f, 0, z(195.3), 2.7, 1.6, 1, { back: -1.6, n: 20 }); k.band(TRIM, f, 0, z(195.3), 2.7, 0.7, 1.3, { back: 1, n: 20 }); k.block(TRIM, f, -2.7, 2.7, z(188.8), z(190.1), 0, 1);
    const dome = (r) => [[-r, z(188.8)], [r, z(188.8)], ...Array.from({ length: 17 }, (_, i) => [r * cos((i / 16) * PI), z(195.3) + r * sin((i / 16) * PI)])]; k.plate(TRIM, f, dome(2.72), -0.2, 0.1); k.plate(WALL, f, dome(4.28), -1.6, -1.4);
    const [hx, , hn] = f.at(0, 0, 0.55); s.box(SHADE, hx, hn, 0.7, 2.6, z(192), z(193.3)); for (const q of [-1.1, -0.7, 0.8, 1.2]) s.box(SHADE, hx, hn + q, 0.3, 0.26, z(190.3), z(192.1)); s.bar(SHADE, f.at(1.1, z(193), 0.55), f.at(1.9, z(194.4), 0.55), 0.55); s.bar(SHADE, f.at(1.8, z(194.4), 0.55), f.at(2.3, z(193.9), 0.55), 0.4); k.figure(SHADE, hx, -hn, z(193), 2.5, 7);
    // The door, between two pairs of columns at the top of a flight of steps.
    k.block(DOOR, f, -1.35, 1.35, z(171), z(175.4), 0, 0.06); for (const q of [-2.1, 2.1]) { const [x, , n] = f.at(q, 0, 0.9); k.column(TRIM, TRIM, x, -n, z(170.9), z(177.4), 0.4, 12); } k.block(TRIM, f, -3.6, 3.6, z(177.4), z(178.3), 0, 1.5); for (let i = 0; i < 7; i++) k.block(TRIM, f, -4 - i * 0.45, 4 + i * 0.45, LOW, z(170.9 - i * 0.27), 0, 1.6 + i * 0.36);
    const back = sides(box(-34.2, -28.8, 1.2, 17.2)); front(back[1], [-5.9, -2.6, 0, 2.6, 5.9], 190.6, { foot: IN - 3, skip: [0] }); k.block(DOOR, back[1], -1.3, 1.3, z(171), z(175.2), 0, 0.05); s.quad(SLATE, [-28.5, z(190.6), -17.2].map((v) => v), [-34.2, z(194), -17.2], [-34.2, z(194), -1.2], [-28.5, z(190.6), -1.2]);
  }
  // The belfry: a square clock tower, a rounder stage, and a ribbed dome with a gold lantern.
  {
    const cx = -33, cn = 9.1, r = 3.7, plan = box(cx - r, cx + r, cn - r, cn + r), top = 209.6;
    for (const f of sides(plan)) {
      k.wall(WALL, f, -r, r, z(190), z(top), 0, [gap(0, 1.7, z(196.4), z(200.6), { fill: k.louvers(f, "paint #cfc8b6") })]); k.mould(TRIM, f, -r, r, [[0, z(202)], [0.4, z(202.4)], [0.4, z(202.8)], [0, z(203)]]); k.mould(TRIM, f, -r, r, [[0, z(top - 0.7)], [0.55, z(top - 0.2)], [0.55, z(top)], [-0.4, z(top)]]);
      const c = f.at(0, z(206), 0.24); for (let i = 0; i < 24; i++) { const p = (j) => f.at(1.6 * cos((j / 24) * 2 * PI), z(206) + 1.6 * sin((j / 24) * 2 * PI), 0.24); s.tri("stone #cdbf9d", c, p(i), p(i + 1)); } k.hoop(TRIM, f, [0, z(206)], [[2.05, 0], [2.05, 0.5], [1.6, 0.4], [1.6, 0.24]], 28); k.hoop(GOLD, f, [0, z(206)], [[1.5, 0.27], [1.36, 0.27]], 28); k.pane(GOLD, f, -0.06, 0.06, z(206), z(207.2), 0.29); s.quad(GOLD, f.at(0, z(205.94), 0.29), f.at(0.8, z(205.5), 0.29), f.at(0.84, z(205.6), 0.29), f.at(0, z(206.06), 0.29));
      for (const q of [-1, 1]) { k.block(TRIM, f, q * 3.1 - 0.55, q * 3.1 + 0.55, z(194), z(202), 0, 0.3); k.block(TRIM, f, q * 3 - 0.5, q * 3 + 0.5, z(203), z(top - 0.7), 0, 0.3); }
      k.slab(TRIM, f, [[-2.4, z(top)], [2.4, z(top)], [1.6, z(top + 1.1)], [0, z(top + 1.6)], [-1.6, z(top + 1.1)]], -0.4, 0.4);
    }
    k.lid(TRIM, plan, z(top)); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.figure(TRIM, cx + i * 3.1, cn + j * 3.1, z(top), 2.8, 7);
    const eight = (q) => ngon([cx, cn], q, 8); s.skin(WALL, [[3.2, top], [3.2, 213]].map(([q, y]) => lift(eight(q), z(y))), { cap: false }); for (const f of sides(eight(3.2))) { k.hoop(TRIM, f, [0, z(211.6)], [[0.85, 0], [0.85, 0.25], [0.5, 0.2], [0.5, 0.04]], 14); k.slab("glass #26303a", f, Array.from({ length: 12 }, (_, i) => [0.5 * cos((i / 12) * 2 * PI), z(211.6) + 0.5 * sin((i / 12) * 2 * PI)]), 0, 0.04); }
    k.ledge(TRIM, eight(3.2), [[0, z(212.7)], [0.5, z(213.1)], [0.5, z(213.5)], [-0.3, z(213.5)]]);
    const dome = [[3.25, 213.5], [3.2, 214.7], [2.85, 216.1], [2.2, 217.4], [1.3, 218.3], [0.7, 218.6]]; k.turned("lead #a9b3b2", cx, cn, dome.map(([q, y]) => [q, z(y)]), 24); for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI, p = ([q, y]) => [cx + q * cos(a), z(y), -(cn + q * sin(a))]; for (let j = 0; j + 1 < dome.length; j++) s.bar(i % 3 ? "lead #cdb679" : GOLD, p(dome[j]), p(dome[j + 1]), 0.2); }
    k.turned(GOLD, cx, cn, [[0.75, z(218.5)], [0.45, z(218.9)], [0.7, z(219.5)], [0.45, z(220)], [0.1, z(220.3)], [0.05, z(222.2)]], 10);
  }
  // Two pavilions behind the front, under hipped roofs.
  for (const [n0, n1] of [[17, 32.2], [-14, 1.3]]) { const plan = box(-34.4, -18, n0, n1), r = grow(plan, 0.5); block(plan, 189.6, [4, 4, 4, 0], { foot: LOW }); k.ridge(SLATE, [r[0][0], r[1][0], r[0][1], r[2][1]], z(189.6), z(197.2), { a: 5, b: 6.4 }); chimney(-21.5, (n0 + n1) / 2 + 2, 193, 199.4); }
  // The long wings on both sides of the courts.
  for (const [n0, n1] of [[20.4, 31.2], [-13.9, -2.8]]) {
    const plan = box(-18, 51.4, n0, n1), r = grow(plan, 0.5); block(plan, 188, [19, 0, 19, 0]); k.ridge(SLATE, [-18.2, 51.6, r[0][1], r[2][1]], z(188), z(193.9), { wall: WALL });
    const mid = (n0 + n1) / 2; s.bar(RIB, [-18, z(193.95), -mid], [51.4, z(193.95), -mid], 0.4, 0.22); for (const x of [-4, 18, 40]) chimney(x, mid - 1.6, 192, 196.4, 0.8, 2.2);
  }
  // The domed pavilions between the two courts, each with an open lantern.
  for (const [n0, n1] of [[15.9, 25], [-8, 1.2]]) {
    const plan = box(22, 31.6, n0, n1), cx = 26.8, cn = (n0 + n1) / 2; block(plan, 196, [2, 2, 2, 2], { attic: 1, foot: LOW });
    k.swell(SLATE, plan, [[-0.5, z(196)], [-0.4, z(197.4)], [0.3, z(199.2)], [1.6, z(200.9)], [3, z(201.8)], [3.5, z(201.9)]]); const q = box(cx - 1.3, cx + 1.3, cn - 1.3, cn + 1.3);
    s.skin(SLATE, [[1.45, 201.8], [1.45, 203]].map(([e, y]) => lift(box(cx - e, cx + e, cn - e, cn + e), z(y)))); for (const f of [...sides(q), ...sides([...grow(q, -0.3)].reverse())]) k.wall("lead #5b636b", f, -f.long / 2, f.long / 2, z(203), z(205.8), 0, [-0.52, 0.52].map((u) => gap(u, 0.8, z(203.2), z(205.4), { arch: true, deep: 0.15, open: true }))); k.swell(SLATE, q, [[-0.3, z(205.8)], [-0.2, z(206.6)], [0.4, z(207.4)], [1.05, z(207.8)]]); k.lid(SLATE, grow(q, 0.3), z(205.8), true);
    k.turned("copper #6d9484", cx, cn, [[0.3, z(207.7)], [0.15, z(208.2)], [0.3, z(208.6)], [0.05, z(209.8)]], 7);
  }
  // The gallery that closes the upper court with a half circle of arches.
  {
    const cx = 23.4, cn = 8.6, R = 7.4, n = 7, arc = Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + (i / n) * PI; return [cx + R * cos(a), cn + R * sin(a)]; }), top = z(179.4);
    const inward = sides([...arc].reverse().concat([[10, cn]])).slice(0, n); for (const [i, f] of inward.entries()) { const w = f.long / 2, open = [2, 3, 4].includes(i); k.wall(WALL, f, -w, w, IN - 3, top, 0, open ? [gap(0, 2.3, z(171), z(176.6), { arch: true, deep: 1, open: true })] : [gap(0, 1.2, z(172.2), z(175.4), { arch: true, deep: 0.45, fill: (h, d) => k.pane(SHADE, f, h.u0, h.u1, h.y0, h.y1, d) })]); if (open) k.band(TRIM, f, 0, z(176.6) - 1.15, 1.15, 0.3, 0.14); k.mould(TRIM, f, -w, w, [[0, top - 0.7], [0.4, top - 0.3], [0.4, top], [-0.2, top]]); k.rail(TRIM, f, -w, w, top, 1.1, 0.2, 0.5); if (i > 0 && i < n - 1) { const g = sides([...arc.map(([x, m]) => [cx + ((x - cx) * (R + 1)) / R, cn + ((m - cn) * (R + 1)) / R]), [10, cn]])[n - 1 - i], v = g.long / 2; k.wall(WALL, g, -v, v, IN - 3, z(177.4), 0, open ? [gap(0, 2.3, z(171), z(176.6), { arch: true, deep: 0.02, open: true })] : []); } }
    const E = sides(box(30.6, 31.6, 1.2, 16)), IE = E[3]; k.wall(WALL, IE, -7.4, 7.4, LOW, z(177.4), 0, [-4.6, 0, 4.6].map((u) => gap(u, 2.6, z(168.6), z(176.4), { arch: true, deep: 0.02, open: true })));
    k.wall(WALL, E[1], -7.4, 7.4, LOW, top, 0, [-4.6, 0, 4.6].map((u) => gap(u, 2.6, z(168.6), z(176.4), { arch: true, deep: 1, open: true }))); k.mould(TRIM, E[1], -7.4, 7.4, [[0, top - 0.7], [0.4, top - 0.3], [0.4, top], [-0.2, top]]); k.rail(TRIM, E[1], -7.4, 7.4, top, 1.1, 0.2, 0.5);
    for (let i = 0; i < n; i++) { const [a, b] = [arc[i], arc[i + 1]], P = ([x, m], y) => [x, y, -m], e = (m) => [31.6, m]; for (const [y, down] of [[top, false], [z(177.4), true]]) { const q = [P(a, y), P(e(a[1]), y), P(e(b[1]), y), P(b, y)]; s.quad(SHADE, ...(down ? q.reverse() : q)); } }
  }
  // The two pavilions on the Opera side, under tall slate roofs with a gold crest, and the gate with three arches between them.
  for (const [n0, n1] of [[18.4, 30.9], [-14.5, -2]]) {
    const plan = box(51.4, 64.8, n0, n1), cn = (n0 + n1) / 2; block(plan, 190, [3, [-2.5, 2.5], 3, 0], { foot: LOW }); k.swell(SLATE, plan, [[-0.6, z(190)], [0.6, z(191.6)], [2, z(194.2)], [3.3, z(196.8)], [4.4, z(198.9)]]); s.box(GOLD, 58.1, -cn, 5, 4, z(198.9), z(199.5)); chimney(56.9, cn + (n0 > 0 ? -0.6 : 0.6), 197, 201.7, 0.9, 2.6);
    for (const i of [0, 1, 2]) { const f = sides(plan)[i]; for (const u of [-2.4, 2.4]) { k.hoop(TRIM, f, [u, z(192.4)], [[0.85, -1.4], [0.85, -0.5], [0.5, -0.5], [0.5, -0.9]], 14); k.slab("glass #26303a", f, Array.from({ length: 12 }, (_, j) => [u + 0.5 * cos((j / 12) * 2 * PI), z(192.4) + 0.5 * sin((j / 12) * 2 * PI)]), -1.4, -0.9); } }
  }
  {
    const plan = box(56.4, 63.8, -2, 18.4), top = z(179.6), all = sides(plan); for (const f of [all[1], all[3]]) { k.wall(TRIM, f, -10.2, 10.2, LOW, top, 0, [-6.9, 0, 6.9].map((u) => gap(u, 4.4, z(168.4), z(177.2), { arch: true, deep: 1.2, open: true }))); for (const u of [-6.9, 0, 6.9]) k.band(TRIM, f, u, z(175), 2.2, 0.5, 0.2, { n: 18 }); for (const u of [-3.45, 3.45]) k.hoop(TRIM, f, [u, z(177)], [[0.9, 0], [0.9, 0.3], [0.6, 0.25], [0.6, 0.05]], 16); k.mould(TRIM, f, -10.2, 10.2, [[0, top - 0.7], [0.5, top - 0.3], [0.5, top], [-0.2, top]]); k.rail(TRIM, f, -10.2, 10.2, top, 1.2, 0.3, 0.5); }
    k.lid(SHADE, plan, top); k.lid(SHADE, plan, z(177.6), true);
    // A vault behind each arch.
    for (const m of [3.45, -3.45]) for (const q of [-1, 1]) { const g = sides(box(57.6, 62.6, 8.2 + m - 1.25, 8.2 + m + 1.25))[q < 0 ? 0 : 2]; k.pane(WALL, g, -2.5, 2.5, LOW, z(177.6), 0); }
    k.pane(WALL, sides(box(57.6, 62.6, 17.3, 18))[0], -2.5, 2.5, LOW, z(177.6), 0); k.pane(WALL, sides(box(57.6, 62.6, -1.6, -0.9))[2], -2.5, 2.5, LOW, z(177.6), 0);
  }
  k.turn(8.5); return k;
}

/** The iron tower on the hill. The scan shows only the building at its foot, so the outline above it is measured in a photo and set to the published height. */
function ironTower(at) {
  const k = kit(), { s } = k, z = above(at), IRON = "metal #756b62", PALE = "stone #d3cabb", LOW = z(279), FOOT = 289, WIDE = [[FOOT, 7.6], [292.5, 6.7], [296.5, 5.9], [301, 5.25], [306, 4.7], [311.5, 4.25], [317, 3.9], [322.5, 3.6], [328, 3.35], [333.5, 3.15], [339.5, 3]];
  const plan = box(-8.6, 8.6, -8.6, 8.6); for (const f of sides(plan)) k.wall(PALE, f, -8.6, 8.6, LOW, z(288.4), 0, [-5.4, 0, 5.4].map((u) => gapIn(k, f, u, z)));
  k.ledge("stone #a59c8f", plan, [[0, z(287.6)], [0.7, z(288.4)], [0.7, z(FOOT)]]); k.lid("stone #a59c8f", grow(plan, 0.7), z(FOOT));
  const corner = (i, [y, r]) => { const [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return [a * r, z(y), -b * r]; }, mix = (p, q, t = 0.5) => p.map((v, i) => v + (q[i] - v) * t);
  WIDE.slice(1).forEach((hi, j) => {
    const lo = WIDE[j], leg = 0.75 - j * 0.035; for (let i = 0; i < 4; i++) {
      const [a, b, c, d] = [corner(i, lo), corner(i + 1, lo), corner(i + 1, hi), corner(i, hi)]; s.bar(IRON, a, d, leg); s.bar(IRON, d, c, 0.34); s.bar(IRON, a, c, 0.26); s.bar(IRON, b, d, 0.26);
      const m = [mix(a, b), mix(b, c), mix(c, d), mix(d, a)]; m.forEach((p, n) => s.bar(IRON, p, m[(n + 1) % 4], 0.16));
    }
  });
  // The lift shaft in the middle, the balcony on brackets, and the mast.
  for (const [x, n] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.bar(IRON, [x, z(FOOT), -n], [x, z(340), -n], 0.22); for (let y = 293; y < 340; y += 4) for (const f of sides(box(-1, 1, -1, 1))) s.bar(IRON, f.at(-1, z(y), 0), f.at(1, z(y), 0), 0.14);
  const deck = box(-3.1, 3.1, -3.1, 3.1); s.skin(IRON, [[0, 339.3], [1.15, 341], [1.15, 341.5]].map(([e, y]) => lift(grow(deck, e), z(y)))); k.lid(IRON, grow(deck, 1.15), z(341.5));
  for (const f of sides(grow(deck, 1.1))) { for (const y of [342, 342.6]) s.bar(IRON, f.at(-4.2, z(y), 0), f.at(4.2, z(y), 0), 0.1); for (let u = -4.2; u < 4.3; u += 1.4) s.bar(IRON, f.at(u, z(341.4), 0), f.at(u, z(342.6), 0), 0.1); }
  s.skin(IRON, [[1.9, 341.4], [1.9, 344.4], [2.3, 344.7], [2.3, 345]].map(([e, y]) => lift(box(-e, e, -e, e), z(y))));
  const mast = [[345, 1.7], [348, 1.45], [351, 1.2], [354, 1], [357.5, 0.8]]; mast.slice(1).forEach((hi, j) => { for (let i = 0; i < 4; i++) { const [a, b, c, d] = [corner(i, mast[j]), corner(i + 1, mast[j]), corner(i + 1, hi), corner(i, hi)]; s.bar(IRON, a, d, 0.26); s.bar(IRON, d, c, 0.2); s.bar(IRON, a, c, 0.16); s.bar(IRON, b, d, 0.16); } });
  k.turned("paint #e4e2dc", 0, 0, [[0.62, z(357.4)], [0.62, z(368.6)], [0.4, z(368.9)]], 12); k.turned(IRON, 0, 0, [[0.09, z(368.8)], [0.06, z(370.4)]], 5);
  k.turn(9.5); return k;
}
const gapIn = (k, f, u, z) => k.gap(u, 2, z(284.6), z(287), { arch: true, deep: 0.3, fill: (h, d) => k.pane("glass #2b3740", f, h.u0, h.u1, h.y0, h.y1, d) });

/** The great dome of the Grand Hôtel-Dieu, kept to its measured outline without ornaments: a square block on the roof, a dome with four curved sides, and a lantern. x runs across the wing along the river. */
function greatDome(at) {
  const k = kit(), { s } = k, z = above(at), WALL = "stone #c6b99f", ROOF = "lead #6c747b", plan = box(-10.8, 10.8, -11.4, 11.4), small = box(-1.7, 1.7, -1.7, 1.7);
  k.room(WALL, plan, z(190.5), z(196.6)); k.ledge(WALL, plan, [[0, z(196)], [0.5, z(196.6)], [0.5, z(197.2)]]);
  k.swell(ROOF, plan, [[-0.5, z(197.2)], [0.4, z(200.4)], [1.6, z(203.2)], [3.2, z(205.8)], [5, z(208)], [7, z(210)], [8.6, z(212)], [9.1, z(213)]]);
  k.room(WALL, small, z(212.4), z(218)); k.ledge(WALL, small, [[0, z(217.6)], [0.4, z(218)], [0.4, z(218.4)]]); k.swell(ROOF, small, [[-0.4, z(218.4)], [0.1, z(220.4)], [0.9, z(222.4)], [1.55, z(225.2)]]);
  k.turn(-15); return k;
}
/** The king on his horse in the middle of Place Bellecour. */
function rider(at) {
  const k = kit(), { s } = k, z = above(at), BRONZE = "copper #55635f", MARBLE = "ashlar #ddd8cc", Y = 168.1, BIG = 1.8, foot = z(Y) + 5.1;
  for (const [a, b, y0, y1] of [[6.2, 3.5, -0.5, 0.35], [5.9, 3.2, 0.35, 0.7], [5.4, 2.7, 0.7, 4.35], [5.7, 3, 4.35, 4.6], [6, 3.3, 4.6, 4.85], [5.5, 2.8, 4.85, 5.1]]) s.box(MARBLE, 0, 0, a, b, z(Y) + y0, z(Y) + y1);
  // Bodies are drawn facing east in meters of a living horse: [forward, up, left, radius].
  const put = ([f, h, l]) => [f * BIG, foot + h * BIG, -l * BIG], minus = (a, b) => a.map((v, i) => v - b[i]), unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  const limb = (points, n = 9) => { const p = points.map(put); s.skin(BRONZE, p.map((c, i) => { const d = unit(minus(p[min(i + 1, p.length - 1)], p[max(i - 1, 0)])), a = unit(cross(d, abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), b = cross(d, a), r = points[i][3] * BIG; return Array.from({ length: n }, (_, j) => c.map((v, m) => v + r * (a[m] * cos((j / n) * 2 * PI) + b[m] * sin((j / n) * 2 * PI)))); }), { base: true }); };
  const lump = (at, [a, b, c], n = 10, rows = 6) => { const [x, y, w] = put(at); s.skin(BRONZE, Array.from({ length: rows + 1 }, (_, j) => { const t = -PI / 2 + (j / rows) * PI, r = max(cos(t), 0.02) * BIG; return Array.from({ length: n }, (_, i) => { const q = (i / n) * 2 * PI; return [x + a * r * cos(q), y + b * BIG * sin(t), w - c * r * sin(q)]; }); })); };
  // The horse: body, arched neck, head, ears, mane, legs with the near front and the far hind foot lifted, and the long tail.
  limb([[-1.02, 1.42, 0, 0.12], [-0.82, 1.42, 0, 0.34], [-0.5, 1.36, 0, 0.38], [-0.1, 1.28, 0, 0.36], [0.35, 1.3, 0, 0.37], [0.68, 1.42, 0, 0.34], [0.86, 1.52, 0, 0.16]], 14); limb([[0.55, 1.5, 0, 0.32], [0.8, 1.86, 0, 0.25], [0.93, 2.16, 0, 0.18], [0.98, 2.36, 0, 0.12]], 12);
  limb([[0.9, 2.33, 0, 0.12], [1.08, 2.24, 0, 0.15], [1.24, 2, 0, 0.1], [1.34, 1.82, 0, 0.075], [1.37, 1.76, 0, 0.05]]); for (const l of [-0.07, 0.07]) limb([[0.92, 2.4, l, 0.045], [0.94, 2.56, l, 0.01]], 5); for (const [f, h] of [[0.42, 1.78], [0.52, 2], [0.63, 2.2], [0.78, 2.38]]) lump([f, h, 0], [0.13, 0.17, 0.09], 8, 4);
  limb([[0.62, 1.28, 0.2, 0.17], [0.98, 1.1, 0.21, 0.1], [1.14, 1.04, 0.21, 0.075], [1.1, 0.68, 0.21, 0.052], [0.98, 0.5, 0.21, 0.08]]); limb([[0.6, 1.25, -0.2, 0.17], [0.66, 0.76, -0.2, 0.09], [0.67, 0.62, -0.2, 0.075], [0.7, 0.14, -0.2, 0.052], [0.62, 0, -0.2, 0.1]]);
  limb([[-0.74, 1.3, 0.2, 0.24], [-0.62, 0.92, 0.2, 0.14], [-0.86, 0.66, 0.2, 0.08], [-0.98, 0.14, 0.2, 0.055], [-0.92, 0, 0.2, 0.1]]); limb([[-0.7, 1.3, -0.2, 0.24], [-0.44, 0.9, -0.2, 0.14], [-0.52, 0.62, -0.2, 0.08], [-0.3, 0.3, -0.2, 0.055], [-0.28, 0.2, -0.2, 0.08]]);
  limb([[-1, 1.6, 0, 0.07], [-1.2, 1.5, 0, 0.12], [-1.34, 1.1, 0, 0.12], [-1.44, 0.7, 0, 0.1], [-1.6, 0.5, 0, 0.02]]);
  // The rider in a short Roman dress and a cloak, holding the reins.
  limb([[-0.12, 1.55, 0, 0.3], [-0.12, 1.85, 0, 0.21], [-0.1, 2.15, 0, 0.26], [-0.09, 2.32, 0, 0.1], [-0.08, 2.42, 0, 0.08]], 11); lump([-0.05, 2.54, 0], [0.13, 0.17, 0.12]); lump([-0.12, 2.58, 0], [0.14, 0.16, 0.15], 8, 5); limb([[-0.22, 2.22, 0, 0.2], [-0.42, 1.85, 0, 0.26], [-0.5, 1.5, 0, 0.32], [-0.52, 1.4, 0, 0.12]], 11);
  for (const l of [-1, 1]) { limb([[-0.05, 1.62, l * 0.2, 0.17], [0.2, 1.42, l * 0.4, 0.13], [0.16, 1.05, l * 0.43, 0.09], [0.08, 0.84, l * 0.43, 0.06], [0.26, 0.78, l * 0.43, 0.055]]); limb([[-0.1, 2.18, l * 0.24, 0.11], [-0.04, 1.88, l * 0.38, 0.08], [0.26, 1.86, l * 0.16, 0.055]]); }
  k.turn(68); return k;
}

const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd", MEASURED = "Drawn in code by site/scripts/art/lyon.mjs. ";
const ALL = {
  "notre-dame-de-fourviere": [basilica, { name: "Notre-Dame de Fourvière", building: "w29179429", at: [45.7623, 4.8226], replaces: ["w60752859", "w167592991", "w167592993", "w167592998", "w167593000"], notes: `${MEASURED}The plan, the four towers with their crosses, the roofs, the round end and the bell tower of the old chapel are measured from the laser scan, which puts the crosses 353 to 354 m above the sea and the top of the golden statue at 341 m. Windows, columns, sculptures and colors are estimated by eye from openly licensed photos, and the sculptures are rough shapes.` }],
  "lyon-cathedral": [cathedral, { name: "Lyon Cathedral", building: "w136200148", at: [45.76065, 4.8275], replaces: ["w1461797216", "w1461797217", "w1461797218"], notes: `${MEASURED}The plan, the four towers, the roofs and the flying buttresses are measured from the laser scan, which puts the roofs of the two large towers 212 m above the sea, about 45 m over the street. Doorways, windows, rose windows, rails and colors are estimated by eye from openly licensed photos. The clock on the front is a plain dark case.` }],
  "hotel-de-ville": [cityHall, { name: "Hôtel de Ville", building: "w10063012", at: [45.76755, 4.83497], open: true, replaces: ["w186866995", "w186866996"], notes: `${MEASURED}The plan with both courts, the roofs, the belfry, the domes and the terraces are measured from the laser scan, which puts the top of the belfry 222 m above the sea, 53 m over the square. Storeys, windows, sculptures and colors are estimated by eye from openly licensed photos, and the sculptures are rough shapes.` }],
  "metallic-tower": [ironTower, { name: "Tour métallique de Fourvière", building: "w45144233", at: [45.763904, 4.822347], replaces: [], notes: `${MEASURED}The plan and the building at the foot are measured from the map and the laser scan. The scan leaves the iron tower out, so its outline is measured in an openly licensed photo and set to its published height of 85.9 m. Braces, balcony and mast are simplified, and the dishes are left out.` }],
  "grand-hotel-dieu": [greatDome, { name: "Grand Hôtel-Dieu", building: "r300128", at: [45.75882, 4.836941], partly: true, replaces: [], notes: `${MEASURED}Only the great dome, as a plain shape: its outline is measured from the laser scan, which puts the top 225 m above the sea, 57 m over the quay. Colors are estimated, and windows and ornaments are left out.` }],
  "louis-xiv": [rider, { name: "Place Bellecour", source: "https://www.openstreetmap.org/copyright", building: "n236376643", at: [45.7578371, 4.8321925], replaces: [], notes: `${MEASURED}A simple shape of the horse, the rider and the marble base. Its position is from OpenStreetMap. The laser scan leaves it out, so its height of about 10 m is estimated from openly licensed photos. The low walls around it are left out.` }],
};
for (const [id, [draw, o]] of Object.entries(ALL)) {
  if (only && only !== id) continue;
  const file = `${folder}/${id}.glb`;
  writeFileSync(file, draw(o.at).save());
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, by: "trxphxle", credit: "IGN, LiDAR HD surface model", source: SCAN, license: "ODbL-1.0", ...o }, console.log);
}
