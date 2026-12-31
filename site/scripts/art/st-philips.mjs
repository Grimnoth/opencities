// St Philip's Cathedral in Birmingham, a baroque church by Thomas Archer that opened in 1715, with its domed tower.
// The outline comes from OpenStreetMap, and the heights of walls, roof, tower and dome from the Environment Agency's laser scan (LIDAR Composite 2022, 1 m). The parts of the walls are measured in openly licensed photos, scaled to those heights.
// So parts smaller than about a meter are estimated, and carvings are left out.
// Run with: node site/scripts/art/st-philips.mjs places/gb/birmingham
// Or save it as a file: node site/scripts/art/st-philips.mjs --save out.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { steps, UP } from "./football-ground.mjs";
import { glb, mix } from "./tools.mjs";
import { kit } from "./walls-and-domes.mjs";

const { PI, cos, sin, hypot, round, max } = Math, rad = (d) => (d * PI) / 180;
/** The middle of the church without its chancel, and the direction from the tower to the chancel, in degrees north of east. Heights are from 139.7 m above the sea. */
const AT = [52.4811792, -1.8989469], TURN = 9.9, LOW = -3;

function cathedral() {
  const WALL = "ashlar #b39e81", TRIM = "stone #bca98c", DARK = "ashlar #a08d73", LEAD = "lead #8b959d", GLASS = "glass #39434b", GOLD = "gold #d9ae45", BLACK = "plain #2b2e33", DOOR = "plain #4b3a2c";
  const k = kit({ turn: TURN, STONE: TRIM, GLASS, LEAD }), { g, face, flat, solid, tube, box, pane, dome, ring } = k;
  const grow = (plan, by) => { const n = plan.length, area = plan.reduce((s, p, i) => { const q = plan[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), w = area > 0 ? by : -by, off = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }; return plan.map((p, i) => { const e = off(plan[(i + n - 1) % n], p), f = off(p, plan[(i + 1) % n]), d = max(0.35, 1 + e[0] * f[0] + e[1] * f[1]); return [p[0] + (w * (e[0] + f[0])) / d, p[1] + (w * (e[1] + f[1])) / d]; }); };
  const outward = (a, b, c) => { const n = [b[1] - a[1], a[0] - b[0]], m = [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]]; return n[0] * m[0] + n[1] * m[1] < 0 ? [-n[0], -n[1]] : n; };
  /** A flat pillar on a wall, `at` meters along it. */
  const pillar = (a, b, n, at, w, z0, z1, o = 0.22) => { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = hypot(...n), e = [n[0] / N, n[1] / N], q = (s, d) => [a[0] + t[0] * (at + s) + e[0] * d, a[1] + t[1] * (at + s) + e[1] * d]; solid(TRIM, [q(-w / 2, -0.1), q(w / 2, -0.1), q(w / 2, o), q(-w / 2, o)], z0, z1); for (const [p, r, d] of [[z0, z0 + 0.5, 0.12], [z1 - 0.55, z1, 0.14]]) solid(TRIM, [q(-w / 2 - d, -0.1), q(w / 2 + d, -0.1), q(w / 2 + d, o + d), q(-w / 2 - d, o + d)], p, r); };
  /** A stone railing with little pillars, between two spots. */
  const railing = (a, b, z) => { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], turn = (Math.atan2(t[1], t[0]) * 180) / PI, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = max(1, round(l / 0.55)); box(TRIM, mid, l + 0.3, 0.5, z, z + 0.3, { turn }); box(TRIM, mid, l + 0.3, 0.5, z + 1.25, z + 1.5, { turn }); for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n) * l, c = [a[0] + t[0] * s, a[1] + t[1] * s]; tube(TRIM, [...c, z + 0.3], [...c, z + 0.72], 0.1, 0.17, 5); tube(TRIM, [...c, z + 0.72], [...c, z + 1.25], 0.17, 0.09, 5); } };
  const urn = (c, z) => { box(TRIM, c, 0.95, 0.95, z, z + 1.75); let r0 = 0.2, h = z + 1.75; for (const [dz, r] of [[0.3, 0.16], [0.35, 0.5], [0.45, 0.52], [0.2, 0.34], [0.25, 0.14], [0.2, 0.02]]) { tube(DARK, [...c, h], [...c, h + dz], r0, r, 8); r0 = r; h += dz; } };
  const cornice = (plan, z) => { for (const [by, lo, hi] of [[0.12, -1.7, -1.35], [0.25, -0.55, -0.25], [0.55, -0.25, 0]]) solid(TRIM, grow(plan, by), z + lo, z + hi, TRIM); };
  const round9 = (a, b, n, at, z, w, h) => { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = hypot(...n), e = [n[0] / N, n[1] / N], q = (d, s, o) => [a[0] + t[0] * (at + s * w * cos(d)) + e[0] * o, a[1] + t[1] * (at + s * w * cos(d)) + e[1] * o, z + s * h * sin(d)]; for (const [m, s, o] of [[TRIM, 1.35, 0.1], [GLASS, 1, 0.14]]) for (let i = 0; i < 20; i++) face(m, [q(0, 0, o), q((i / 10) * PI, s, o), q(((i + 1) / 10) * PI, s, o)], [...e, 0]); };
  const door = (a, b, n, at) => { pane(a, b, n, at, 2.1, 0.2, 4.4, { arch: true, m: DOOR }); pillar(a, b, n, at - 1.75, 0.55, 0, 5, 0.3); pillar(a, b, n, at + 1.75, 0.55, 0, 5, 0.3); const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = hypot(...n), e = [n[0] / N, n[1] / N], q = (s, z, o) => [a[0] + t[0] * (at + s) + e[0] * o, a[1] + t[1] * (at + s) + e[1] * o, z], bow = steps(0, 180, 20).map((d) => [-2.3 * cos(rad(d)), 5.5 + 1 * sin(rad(d))]); face(TRIM, [q(-2.3, 5, 0.5), q(2.3, 5, 0.5), q(2.3, 5.5, 0.5), q(-2.3, 5.5, 0.5)], [...e, 0]); face(TRIM, [q(-2.3, 5, 0), q(2.3, 5, 0), q(2.3, 5, 0.5), q(-2.3, 5, 0.5)], [0, 0, -1]); for (let i = 0; i + 1 < bow.length; i++) { face(TRIM, [q(0, 5.5, 0.5), q(...bow[i], 0.5), q(...bow[i + 1], 0.5)], [...e, 0]); face(TRIM, [q(...bow[i], 0), q(...bow[i], 0.5), q(...bow[i + 1], 0.5), q(...bow[i + 1], 0)], UP); } };

  // ---------- The nave and its aisles ----------
  const W = -18.7, E = 18.8, S = 10.4, EAVES = 10.4, body = [[W, -S], [E, -S], [E, S], [W, S]];
  solid(WALL, body, LOW, EAVES, LEAD); solid(TRIM, grow(body, 0.3), LOW, 1.1); cornice(body, EAVES);
  // Low lead roofs over the aisles, and the higher one over the nave.
  for (const s of [-1, 1]) { face(LEAD, [[W + 0.5, s * (S - 0.5), EAVES + 0.2], [E - 0.5, s * (S - 0.5), EAVES + 0.2], [E - 0.5, s * 5.6, 12.2], [W + 0.5, s * 5.6, 12.2]], UP); face(LEAD, [[W + 0.5, s * 5.6, 13], [E + 1, s * 5.6, 13], [E + 1, 0, 14.5], [W + 0.5, 0, 14.5]], UP); face(LEAD, [[W + 0.5, s * 5.6, 12.1], [E, s * 5.6, 12.1], [E, s * 5.6, 13], [W + 0.5, s * 5.6, 13]], [0, s, 0]); }
  face(TRIM, [[E - 0.1, -5.6, 12], [E - 0.1, 5.6, 12], [E - 0.1, 5.6, 13], [E - 0.1, 0, 14.5], [E - 0.1, -5.6, 13]], [1, 0, 0]);
  const BAYS = 6, step = (E - W) / BAYS;
  for (const s of [-1, 1]) { const a = [W, s * S], b = [E, s * S], n = [0, s]; for (let i = 0; i <= BAYS; i++) pillar(a, b, n, Math.min(max(i * step, 0.6), E - W - 0.6), 1, 1.1, EAVES - 1.6); for (let i = 0; i < BAYS; i++) pane(a, b, n, (i + 0.5) * step, 2.3, 2.6, 8, { arch: true, bars: 2 }); for (let i = 0; i < BAYS; i++) railing([W + i * step + 0.45, s * (S - 0.15)], [W + (i + 1) * step - 0.45, s * (S - 0.15)], EAVES); for (let i = 0; i <= BAYS; i++) urn([W + i * step + (i ? (i === BAYS ? -0.15 : 0) : 0.15), s * (S - 0.15)], EAVES); }
  // The four doors at the corners, each below an oval window.
  for (const [x, e] of [[W, -1], [E, 1]]) for (const s of [-1, 1]) { const a = [x, s * 5.9], b = [x, s * S], n = [e, 0]; door(a, b, n, 2.3); round9(a, b, n, 2.3, 7.6, 0.85, 0.7); pillar(a, b, n, 4.05, 0.8, 1.1, EAVES - 1.6); railing([x - e * 0.15, s * 6.3], [x - e * 0.15, s * (S - 0.6)], EAVES); }

  // ---------- The west front, under the tower ----------
  const F = -21.2, H = 5.9, front = [[F, -H], [W + 0.5, -H], [W + 0.5, H], [F, H]], fa = [F, -H], fb = [F, H], fn = [-1, 0];
  solid(WALL, front, LOW, EAVES + 0.2, LEAD); solid(TRIM, grow(front, 0.3), LOW, 1.1); cornice(front, EAVES + 0.2);
  pane(fa, fb, fn, H, 3, 2.2, 8.4, { arch: true, bars: 2 }); for (const s of [0.6, 2, 9.8, 11.2]) pillar(fa, fb, fn, s, 1, 1.1, EAVES - 1.4);
  const bow = steps(0, 180, 12).map((d) => [-(H + 0.5) * cos(rad(d)), EAVES + 0.2 + 2.5 * sin(rad(d))]);
  for (let i = 0; i + 1 < bow.length; i++) { const [p, q] = [bow[i], bow[i + 1]], o = F - 0.55; face(WALL, [[F - 0.1, 0, EAVES + 0.2], [F - 0.1, ...p], [F - 0.1, ...q]], fn); const lo = ([y, z]) => [y * 0.93, max(EAVES + 0.2, z - 0.45)]; face(TRIM, [[o, ...p], [o, ...q], [o, ...lo(q)], [o, ...lo(p)]], fn); face(LEAD, [[o, ...p], [o, ...q], [W + 0.6, ...q], [W + 0.6, ...p]], [0, p[0] + q[0], 3]); }
  round9([F - 0.1, -H], [F - 0.1, H], fn, H, EAVES + 1.35, 0.65, 0.65);

  // ---------- The chancel, with rounded sides and a flat end, of 1884 ----------
  const TOP = 12.4, half = [[E - 0.5, 5.8], [21.6, 5.95], [23.4, 5.75], [24.9, 5.1], [26, 4.1], [26.6, 3.4], [27.7, 3.4]], apse = [...half.map(([x, y]) => [x, -y]), ...[...half].reverse()];
  solid(WALL, apse, LOW, TOP, LEAD); solid(TRIM, grow(apse, 0.3), LOW, 1.4); cornice(apse, TOP); flat(LEAD, grow(apse, -0.6), TOP + 0.5);
  { const a = [27.7, -3.4], b = [27.7, 3.4]; pane(a, b, [1, 0], 3.4, 2.8, 2.6, 9.6, { arch: true, bars: 2 }); for (const s of [0.55, 6.25]) pillar(a, b, [1, 0], s, 1, 1.4, TOP - 1.6); railing([27.5, -2.7], [27.5, 2.7], TOP); }
  for (const s of [-1, 1]) { const at = (i) => [half[i][0], s * half[i][1]], c = [22, 0]; for (const [i, w, o] of [[1, 1.4, 0.95], [3, 1.1, 0.72]]) { const a = at(i), b = at(i + 1), l = hypot(b[0] - a[0], b[1] - a[1]); pane(a, b, outward(a, b, c), l * (i === 1 ? 0.5 : 0.5), w, 2.6, 9.6, { arch: true, frame: o ? TRIM : null, bars: 1 }); } for (let i = 0; i + 1 < half.length - 1; i++) railing([at(i)[0], at(i)[1] - s * 0.15], [at(i + 1)[0], at(i + 1)[1] - s * 0.15], TOP); urn([27.35, s * 3.05], TOP); urn([26.4, s * 3.7], TOP - 0.3); urn([E + 0.3, s * 5.6], TOP); }

  // ---------- The tower ----------
  const c = [-16, 0], quarter = (o, d, e) => [[o, -d], [o - 0.35, -d * 0.5], [o - 0.45, 0], [o - 0.35, d * 0.5], [o, d], [e, d + 0.15], [e, d + 1.1], [d + 1.1, e], [d + 0.15, e]];
  const plan = (o, d, e) => Array.from({ length: 4 }, (_, i) => quarter(o, d, e).map(([x, y]) => { const a = (i * PI) / 2; return [c[0] + x * cos(a) - y * sin(a), c[1] + x * sin(a) + y * cos(a)]; })).flat();
  solid(WALL, plan(4.2, 2.5, 4.9), EAVES, 16.6, TRIM); solid(TRIM, plan(4.4, 2.6, 5.1), 16, 16.6);
  solid(WALL, plan(3.95, 2.4, 4.6), 16.6, 26.4, TRIM); for (const [by, z0, z1] of [[0.12, 24.7, 25], [0.2, 26, 26.4], [0.55, 26.4, 26.9]]) solid(TRIM, plan(3.95 + by, 2.4 + by / 2, 4.6 + by), z0, z1);
  solid(WALL, plan(3.45, 1.9, 3.85), 26.9, 31, TRIM); solid(TRIM, plan(3.7, 2, 4.1), 30.6, 31.1);
  for (let i = 0; i < 4; i++) {
    const w = [cos((i * PI) / 2), sin((i * PI) / 2)], t = [-w[1], w[0]], at = (s, z, o) => [c[0] + w[0] * o + t[0] * s, c[1] + w[1] * o + t[1] * s, z], n = [...w, 0], P = (o) => [at(-2.5, 0, o).slice(0, 2), at(2.5, 0, o).slice(0, 2)];
    // The opening of the belfry with its slats, between flat pillars on the corners.
    const [a, b] = P(3.6); pane(a, b, w, 2.5, 2, 18.2, 23.6, { arch: true, m: BLACK, out: 0.12 }); for (let j = 0; j < 11; j++) face(DARK, [at(-0.95, 18.4 + j * 0.42, 3.9), at(0.95, 18.4 + j * 0.42, 3.9), at(0.95, 18.55 + j * 0.42, 3.8), at(-0.95, 18.55 + j * 0.42, 3.8)], n);
    { const [p, q] = [[1, 1], [1, -1]].map(([x]) => x), d = [(w[0] + t[0]) / Math.SQRT2, (w[1] + t[1]) / Math.SQRT2], e = [-d[1], d[0]], r = (3.5 + 4.6) / Math.SQRT2, m = [c[0] + d[0] * r, c[1] + d[1] * r], l = [m[0] - e[0] * 0.9, m[1] - e[1] * 0.9], h = [m[0] + e[0] * 0.9, m[1] + e[1] * 0.9]; pillar(l, h, d, 0.9 * p, 1.15 * q, 16.9, 24.7, 0.16); solid(TRIM, [[-0.5, -1.6], [0.5, -1.6], [0.5, 0], [-0.5, 0]].map(([s, o]) => [m[0] + e[0] * s + d[0] * (o - 0.4), m[1] + e[1] * s + d[1] * (o - 0.4)]), 26.9, 29.4, TRIM); }
    // The clock.
    const disc = (m, r, o) => { for (let j = 0; j < 28; j++) { const p = (q) => at(r * cos((q / 14) * PI), 28.9 + r * sin((q / 14) * PI), o); face(m, [at(0, 28.9, o), p(j), p(j + 1)], n); } }; disc(TRIM, 1.75, 3.55); disc(GOLD, 1.5, 3.6); disc("plain #33475c", 1, 3.65);
    const right = [-w[1], w[0]], hand = (deg, r0, r1, h, m) => { const x = sin(rad(deg)), y = cos(rad(deg)), p = (r, q) => [c[0] + w[0] * 3.7 + right[0] * (x * r + y * q), c[1] + w[1] * 3.7 + right[1] * (x * r + y * q), 28.9 + y * r - x * q]; face(m, [p(r0, -h), p(r0, h), p(r1, h * 0.6), p(r1, -h * 0.6)], n); }; for (let q = 0; q < 12; q++) hand(q * 30, 1.08, 1.42, 0.07, BLACK); hand(60, -0.2, 1.3, 0.07, GOLD); hand(305, -0.2, 0.85, 0.1, GOLD);
  }
  // The dome with its ribs, the open lantern, and the ball and cross.
  solid(LEAD, ring(c, 3.65, 24), 31.1, 31.6); dome(LEAD, c, 3.5, 31.6, 35.4, 24, 7, 1.2);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, q = (j) => { const p = (j / 6) * (PI / 2), r = mix(1.2, 3.5, cos(p)) + 0.06; return [c[0] + r * cos(a), c[1] + r * sin(a), mix(31.6, 35.4, sin(p))]; }; for (let j = 0; j < 6; j++) tube("lead #a3acb2", q(j), q(j + 1), 0.13, 0.13, 5); }
  solid(LEAD, ring(c, 1.75, 16), 35.2, 35.5); for (let i = 0; i < 16; i++) { const p = (j) => { const a = (j / 16) * 2 * PI; return [c[0] + 1.65 * cos(a), c[1] + 1.65 * sin(a)]; }; tube(LEAD, [...p(i), 35.5], [...p(i), 36.4], 0.05, 0.05, 4); tube(LEAD, [...p(i), 36.4], [...p(i + 1), 36.4], 0.07, 0.07, 4); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, q = [c[0] + 0.95 * cos(a), c[1] + 0.95 * sin(a)]; tube(LEAD, [...q, 35.4], [...q, 38.1], 0.13, 0.13, 6); }
  solid(LEAD, ring(c, 1.35, 16), 38.1, 38.5); dome(LEAD, c, 1.2, 38.5, 39.9, 16, 5); tube(GOLD, [...c, 39.8], [...c, 40.2], 0.12, 0.12, 6); dome(GOLD, c, 0.4, 40.6, 41, 12, 4); tube(GOLD, [...c, 40.2], [...c, 40.6], 0.12, 0.4, 12); tube(GOLD, [...c, 41], [...c, 43], 0.07, 0.05, 5);
  { const t = [0, 1]; tube(GOLD, [c[0] - 0.55 * t[0], c[1] - 0.55 * t[1], 42.3], [c[0] + 0.55 * t[0], c[1] + 0.55 * t[1], 42.3], 0.06, 0.06, 5); }
  return g;
}

const save = process.argv.indexOf("--save");
if (save > 0) writeFileSync(process.argv[save + 1], glb(cathedral()));
else {
  const dir = mkdtempSync(join(tmpdir(), "st-philips-")), file = join(dir, "model.glb");
  writeFileSync(file, glb(cathedral()));
  await addLandmark(process.argv[2], file, { by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, LIDAR Composite", at: AT, building: "w17504663", id: "st-philips", name: "St Philip's Cathedral", notes: "Drawn in site/scripts/art/st-philips.mjs. Outline from OpenStreetMap, heights from the Environment Agency's 1 m laser scan. Windows, pillars and railings read from open photos and simplified, with carvings left out. The cross on top is estimated." }, console.log);
  rmSync(dir, { recursive: true });
}
