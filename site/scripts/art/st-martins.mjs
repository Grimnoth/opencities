// St Martin in the Bull Ring in Birmingham, a parish church in brown sandstone. Its spire is from 1855, and the rest from 1875, by J. A. Chatwin.
// The heights of ridges, eaves, aisles and tower, and where each stands, come from the Environment Agency's laser scan (LIDAR Composite 2022, 1 m). The map's own outline is about 2 m farther southwest. The spire is thinner than the scan can see, so its top is the 61 m that OpenStreetMap gives. The parts of the walls are measured in openly licensed photos.
// So parts smaller than about a meter are estimated, and carvings and the lines in the windows are simplified.
// Run with: node site/scripts/art/st-martins.mjs places/gb/birmingham
// Or save it as a file: node site/scripts/art/st-martins.mjs --save out.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, mix } from "./tools.mjs";
import { kit } from "./walls-and-domes.mjs";

const { PI, cos, sin, hypot, round, max } = Math, rad = (d) => (d * PI) / 180;
/** The middle of the map, and the direction from the west front to the altar, in degrees north of east. Heights are from 113.3 m above the sea. "Along" is toward the altar and "across" is toward the north, from the middle line of the nave. */
const AT = [52.4769508, -1.8932326], TURN = 8.9, AXIS = 5.9, LOW = -5;

function church() {
  const WALL = "ashlar #8f7362", TRIM = "stone #a18f78", SPIRE = "stone #857c69", TILE = "slate #7a5447", GLASS = "glass #30363c", BRICK = "brick #8a5a48", GREEN = "copper #7fa08c", GOLD = "gold #d9ae45", BLACK = "plain #26282b";
  const k = kit({ turn: TURN, STONE: TRIM, GLASS }), { g, face, solid, tube, box, ring } = k;
  /** From meters east and north of the middle to along and across. */
  const from = ([x, y]) => [x * cos(rad(TURN)) + y * sin(rad(TURN)), y * cos(rad(TURN)) - x * sin(rad(TURN))];
  const unit = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); }, along = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return { l, t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; };
  /** A pointed window with a stone frame, upright bars, and a round opening above them. */
  const lancet = (a, b, n, at, w, z0, z1, { bars = 1, m = GLASS, deep = 0.08 } = {}) => {
    const { t } = along(a, b), e = unit(n), spot = (s, z, o) => [a[0] + t[0] * (at + s) + e[0] * o, a[1] + t[1] * (at + s) + e[1] * o, z];
    const plate = (mat, half, lo, spring, o) => { const arc = []; for (let i = 0; i <= 6; i++) { const q = rad(i * 10); arc.push([half - 2 * half * (1 - cos(q)), spring + 2 * half * sin(q)]); } const pts = [[-half, lo], [half, lo], ...arc, ...arc.slice(0, -1).reverse().map(([s, z]) => [-s, z])]; for (let i = 1; i + 1 < pts.length; i++) face(mat, [pts[0], pts[i], pts[i + 1]].map(([s, z]) => spot(s, z, o)), [...e, 0]); };
    const spring = z1 - w * 0.866; plate(TRIM, w / 2 + 0.32, z0 - 0.32, spring, deep); plate(m, w / 2, z0, spring, deep + 0.05);
    for (let i = 1; i <= bars; i++) { const s = -w / 2 + (w * i) / (bars + 1); face(TRIM, [[s - 0.09, z0], [s + 0.09, z0], [s + 0.09, spring + w * 0.25], [s - 0.09, spring + w * 0.25]].map(([x, z]) => spot(x, z, deep + 0.09)), [...e, 0]); }
    if (bars) for (let i = 0; i < 12; i++) { const q = (j, r) => spot(r * cos((j / 6) * PI), spring + w * 0.4 + r * sin((j / 6) * PI), deep + 0.09); face(TRIM, [q(i, w * 0.13), q(i, w * 0.2), q(i + 1, w * 0.2), q(i + 1, w * 0.13)], [...e, 0]); }
  };
  /** A buttress in two steps, each with a sloping top. */
  const buttress = (a, b, n, at, top, w = 0.9, out = 1.2) => { const { t } = along(a, b), e = unit(n), p = (s, o) => [a[0] + t[0] * (at + s) + e[0] * o, a[1] + t[1] * (at + s) + e[1] * o]; for (const [z0, z1, o] of [[LOW, top * 0.55, out], [top * 0.55, top, out * 0.6]]) { solid(WALL, [p(-w / 2, -0.1), p(w / 2, -0.1), p(w / 2, o), p(-w / 2, o)], z0, z1); const q = [[...p(-w / 2, o), z1], [...p(w / 2, o), z1], [...p(w / 2, 0), z1 + o], [...p(-w / 2, 0), z1 + o]]; face(TRIM, q, [...e, 1]); for (const s of [-1, 1]) face(WALL, [[...p((s * w) / 2, o), z1], [...p((s * w) / 2, 0), z1], [...p((s * w) / 2, 0), z1 + o]], [t[0] * s, t[1] * s, 0]); } };
  /** A slender stone cone with knobs on its edges, on a post. */
  const pinnacle = (c, z, h, r, post = h * 0.35) => { solid(TRIM, ring(c, r, 8), z, z + post); solid(TRIM, ring(c, r * 1.2, 8), z + post - 0.25, z + post); tube(SPIRE, [...c, z + post], [...c, z + h], r * 1.08, 0.05, 8); for (let j = 1; j < 5; j++) for (let i = 0; i < 4; i++) { const f = j / 5, a = (i * PI) / 2, q = r * (1 - f) + 0.08; box(TRIM, [c[0] + q * cos(a), c[1] + q * sin(a)], 0.16, 0.16, z + mix(post, h, f), z + mix(post, h, f) + 0.2); } tube(TRIM, [...c, z + h - 0.1], [...c, z + h + 0.35], 0.14, 0.03, 5); };
  /** A block with a gabled roof. `run` is along the ridge: from, to, and which way it goes. */
  const gabled = ([s0, s1], [c0, c1], eaves, ridge, way, ends = [1, 1], lift = 0.7) => {
    const P = way === "along" ? (s, c, z) => [s, c, z] : (s, c, z) => [c, s, z], N = way === "along" ? (s, c) => [s, c, 0] : (s, c) => [c, s, 0], m = (c0 + c1) / 2;
    solid(WALL, [[s0, c0], [s1, c0], [s1, c1], [s0, c1]].map(([s, c]) => P(s, c, 0).slice(0, 2)), LOW, eaves);
    for (const [c, d] of [[c0, -1], [c1, 1]]) { const f = 0.3; face(TILE, [P(s0, c + d * f, eaves - f), P(s1, c + d * f, eaves - f), P(s1, m, ridge), P(s0, m, ridge)], [...N(0, d).slice(0, 2), 1]); const q = way === "along" ? [[s0, c + d * 0.12], [s1, c + d * 0.12]] : [[c + d * 0.12, s0], [c + d * 0.12, s1]]; box(TRIM, [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], way === "along" ? s1 - s0 : 0.35, way === "along" ? 0.35 : s1 - s0, eaves - 0.75, eaves - 0.3); }
    ends.forEach((on, i) => { if (!on) return; const s = i ? s1 : s0, d = i ? 1 : -1; face(WALL, [P(s, c0, eaves), P(s, c1, eaves), P(s, m, ridge)], N(d, 0)); for (const c of [c0, c1]) { const o = s - d * 0.45, e = c + (c < m ? -0.2 : 0.2); face(TRIM, [P(s + d * 0.15, e, eaves + lift - 0.2), P(o, e, eaves + lift - 0.2), P(o, m, ridge + lift), P(s + d * 0.15, m, ridge + lift)], [...N(0, c - m).slice(0, 2), 4]); for (const [q, w] of [[s + d * 0.15, d], [o, -d]]) face(TRIM, [P(q, e, eaves - 0.35), P(q, e, eaves + lift - 0.2), P(q, m, ridge + lift), P(q, m, ridge - 0.25)], N(w, 0)); } const x = P(s - d * 0.15, m, 0); tube(TRIM, [x[0], x[1], ridge + lift], [x[0], x[1], ridge + lift + 1.3], 0.1, 0.07, 5); box(TRIM, x, 0.6, 0.6, ridge + lift + 0.75, ridge + lift + 0.95); });
  };
  const C = (list) => list.map(([a, c]) => [a, c + AXIS]), Y = (c) => c + AXIS;

  // ---------- The nave, the transepts and the chancel, all with steep roofs of brown tiles ----------
  const W = -21, X = 9.7, E = 28.6, H = 4.9;
  gabled([W, X], [Y(-H), Y(H)], 13.4, 18.4, "along", [1, 0]); gabled([X, E], [Y(-H), Y(H)], 13.4, 18.6, "along", [0, 1]);
  gabled([Y(-17.2), Y(17.4)], [X - 5.3, X + 5.3], 9.2, 14.2, "across");
  // Aisles with lean-to roofs, and the chapels east of the transepts with gables of their own.
  const lean = (s0, s1, d, out, lo, hi) => { solid(WALL, C([[s0, d * H], [s1, d * H], [s1, d * out], [s0, d * out]]), LOW, lo); face(TILE, [[s0, Y(d * (out + 0.3)), lo - 0.1], [s1, Y(d * (out + 0.3)), lo - 0.1], [s1, Y(d * H), hi], [s0, Y(d * H), hi]], [0, d, 1.4]); for (const s of [s0, s1]) face(WALL, [[s, Y(d * out), lo], [s, Y(d * H), lo], [s, Y(d * H), hi]], [s === s0 ? -1 : 1, 0, 0]); box(TRIM, [(s0 + s1) / 2, Y(d * (out + 0.05))], s1 - s0, 0.4, lo - 0.5, lo + 0.35); };
  lean(W, X - 5, -1, 11.9, 7.6, 10.4); lean(-12, X - 5, 1, 12.1, 7.8, 10.4);
  for (const d of [-1, 1]) { gabled([X + 5, 21.6], d < 0 ? [Y(-11.2), Y(-H)] : [Y(H), Y(11.8)], 7.6, 11.8, "along", [0, 1], 0.5); lancet([21.6, Y(d * H)], [21.6, Y(d * 11.5)], [1, 0], 3.3, 2.6, 2.6, 7.6, { bars: 2 }); }

  // Windows: two for each bay high in the nave, one in each bay of the aisles.
  for (const d of [-1, 1]) {
    const from0 = d > 0 ? -12 : W, a = [from0, Y(d * H)], b = [X - 5, Y(d * H)], n = [0, d], L = X - 5 - from0, bays = round(L / 5.1);
    for (let i = 0; i < bays * 2; i++) lancet(a, b, n, ((i + 0.5) * L) / (bays * 2), 1.5, 10.8, 12.7, { bars: 1 });
    const out = d > 0 ? 12.1 : 11.9, c = [from0, Y(d * out)], e = [X - 5, Y(d * out)]; for (let i = 0; i < bays; i++) lancet(c, e, n, ((i + 0.5) * L) / bays, 2.3, 2.4, 6.7, { bars: 2 }); for (let i = 0; i <= bays; i++) buttress(c, e, n, Math.min(max((i * L) / bays, 0.5), L - 0.5), 6);
    for (let i = 1; i < bays * 2; i += 2) pinnacle([from0 + (i * L) / (bays * 2) + L / (bays * 4), Y(d * (H + 0.1))], 13, 2.2, 0.22, 0.9);
    // The front of the transept with its big window, between buttresses with pinnacles.
    const y = Y(d < 0 ? -17.2 : 17.4), p = [X - 5.3, y], q = [X + 5.3, y]; lancet(p, q, n, 5.3, 4.6, 2.8, 10.2, { bars: 4, deep: 0.12 }); lancet(p, q, n, 5.3, 0.9, 11.3, 12.6, { bars: 0 }); for (const s of [0.5, 10.1]) { buttress(p, q, n, s, 8.6, 1, 1.4); pinnacle([X - 5.3 + s, y - d * 0.3], 9, 4.4, 0.5); }
    for (const [x, w] of [[X - 5.3, -1], [X + 5.3, 1]]) if (d < 0 || w > 0) lancet([x, Y(d * 12)], [x, Y(d * 17)], [w, 0], 2.6, 1.7, 2.8, 7.4, { bars: 1 });
    // The high windows of the chancel.
    for (const s of [X + 6.6, X + 9.6, X + 13.6, X + 16.8]) lancet([0, Y(d * H)], [E, Y(d * H)], n, s, 1.6, s > 22 ? 5 : 10.8, 12.7, { bars: 1 }); buttress([0, Y(d * H)], [E, Y(d * H)], n, 21.9, 11); buttress([0, Y(d * H)], [E, Y(d * H)], n, E - 0.6, 11.5);
    // The two tall turrets where the chancel starts, and the smaller ones at both ends.
    pinnacle([X + 5.2, Y(d * (H + 0.2))], 12, 14.2, 1, 6.6); pinnacle([E - 0.5, Y(d * H)], 13, 6.2, 0.6);
  }
  pinnacle([W + 0.5, Y(-H)], 13, 6, 0.6); buttress([W, Y(-H)], [W, Y(H)], [-1, 0], 0.3, 12, 1, 1.4);
  { const a = [W, Y(-H)], b = [W, Y(H)]; lancet(a, b, [-1, 0], H, 5.2, 5.4, 14.6, { bars: 5, deep: 0.12 }); lancet(a, b, [-1, 0], H, 2, 0.4, 4, { bars: 0, m: "plain #3c2c22" }); lancet([W, Y(-11.9)], [W, Y(-H)], [-1, 0], 3.4, 2.2, 2.4, 6.8, { bars: 2 }); }
  { const a = [E, Y(-H)], b = [E, Y(H)]; lancet(a, b, [1, 0], H, 5.2, 4.6, 14.2, { bars: 5, deep: 0.12 }); for (const s of [0.3, 9.5]) buttress(a, b, [1, 0], s, 12, 1, 1.4); }

  // ---------- The tower and its spire, on the north side of the west front ----------
  const c = [-16.6, Y(8)], R = 4.4, sq = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, y]) => [c[0] + x, c[1] + y]);
  solid(WALL, sq(R), LOW, 24.4); solid(TRIM, sq(R + 0.25), LOW, 1); for (const z of [9.4, 16.4]) solid(TRIM, sq(R + 0.16), z, z + 0.4); solid(TRIM, sq(R + 0.3), 24, 24.5);
  for (let i = 0; i < 4; i++) {
    const w = [round(cos((i * PI) / 2)), round(sin((i * PI) / 2))], t = [-w[1], w[0]], at = (s, z, o) => [c[0] + w[0] * o + t[0] * s, c[1] + w[1] * o + t[1] * s, z], a = at(-R, 0, R).slice(0, 2), b = at(R, 0, R).slice(0, 2);
    // Pairs of buttresses at the corners, which get thinner in steps.
    for (const s of [0.55, 2 * R - 0.55]) { const p = (x, o) => [a[0] + t[0] * (s + x) + w[0] * o, a[1] + t[1] * (s + x) + w[1] * o]; for (const [z0, z1, o] of [[LOW, 9, 1.7], [9, 16, 1.25], [16, 23, 0.75]]) { solid(WALL, [p(-0.6, -0.1), p(0.6, -0.1), p(0.6, o), p(-0.6, o)], z0, z1); face(TRIM, [[...p(-0.6, o), z1], [...p(0.6, o), z1], [...p(0.6, 0), z1 + o * 1.3], [...p(-0.6, 0), z1 + o * 1.3]], [...w, 0.8]); for (const x of [-0.6, 0.6]) face(WALL, [[...p(x, o), z1], [...p(x, 0), z1], [...p(x, 0), z1 + o * 1.3]], [t[0] * x, t[1] * x, 0]); } }
    lancet(a, b, w, R, 2.6, 2.6, 8.4, { bars: 2 }); lancet(a, b, w, R, 1.1, 10.6, 14.6, { bars: 0, m: "stone #7c6a58" }); lancet(a, b, w, R, 1.9, 17, 20.4, { bars: 1 });
    // The clock.
    const disc = (m, r, o) => { for (let j = 0; j < 28; j++) { const p = (q) => at(r * cos((q / 14) * PI), 22.4 + r * sin((q / 14) * PI), o); face(m, [at(0, 22.4, o), p(j), p(j + 1)], [...w, 0]); } }; disc(GOLD, 1.35, R + 0.36); disc(BLACK, 1.25, R + 0.4); disc("plain #d8dcda", 0.95, R + 0.44);
    const right = [-w[1], w[0]], hand = (deg, r0, r1, h, m) => { const x = sin(rad(deg)), y = cos(rad(deg)), p = (r, q) => [c[0] + w[0] * (R + 0.48) + right[0] * (x * r + y * q), c[1] + w[1] * (R + 0.48) + right[1] * (x * r + y * q), 22.4 + y * r - x * q]; face(m, [p(r0, -h), p(r0, h), p(r1, h * 0.6), p(r1, -h * 0.6)], [...w, 0]); }; for (let q = 0; q < 12; q++) hand(q * 30, 0.98, 1.2, 0.06, GOLD); hand(60, -0.2, 1, 0.06, GOLD); hand(305, -0.2, 0.65, 0.08, GOLD);
    // A pierced railing along the top, a tall opening in the spire under its own gable, and a smaller one high above.
    const mid = at(0, 0, R + 0.05), turn = (Math.atan2(t[1], t[0]) * 180) / PI; box(TRIM, mid, 2 * R, 0.35, 24.5, 24.7, { turn }); box(TRIM, mid, 2 * R, 0.35, 25.3, 25.5, { turn }); for (let j = 0; j < 14; j++) { const s = mix(-R, R, (j + 0.5) / 14); tube(TRIM, [mid[0] + t[0] * s, mid[1] + t[1] * s, 24.7], [mid[0] + t[0] * s, mid[1] + t[1] * s, 25.3], 0.09, 0.09, 4); }
    const louver = (z0, z1, z2, half, o) => { const wall0 = at(-half, 0, o).slice(0, 2), wall1 = at(half, 0, o).slice(0, 2); solid(SPIRE, [at(-half, 0, o), at(half, 0, o), at(half, 0, o - 2), at(-half, 0, o - 2)].map((p) => p.slice(0, 2)), z0, z1); face(SPIRE, [at(-half - 0.1, z1, o + 0.05), at(half + 0.1, z1, o + 0.05), at(0, z2, o + 0.05)], [...w, 0]); for (const s of [-1, 1]) face(SPIRE, [at(s * (half + 0.15), z1, o + 0.1), at(0, z2 + 0.15, o + 0.1), at(0, z2 + 0.15, o - 2.4), at(s * (half + 0.15), z1, o - 2.4)], [t[0] * s, t[1] * s, 1]); lancet(wall0, wall1, w, half, half * 1.15, z0 + 0.4, z1 + half * 0.7, { bars: 1, m: BLACK }); tube(TRIM, at(0, z2, o), at(0, z2 + 1, o), 0.14, 0.05, 5); };
    louver(24.6, 28.4, 31.6, 1.35, 3.65); louver(38.6, 40.4, 42.2, 0.62, 2.35);
  }
  for (const [x, y] of sq(R - 0.35)) pinnacle([x, y], 24.4, 8.4, 0.78, 2.8);
  tube(SPIRE, [...c, 24.4], [...c, 61], 4.05, 0.16, 8);
  for (const z of [36, 48, 55]) { const r = mix(4.05, 0.16, (z - 24.4) / 36.6); tube(TRIM, [...c, z], [...c, z + 0.35], r + 0.1, r + 0.07, 8); }
  tube(TRIM, [...c, 60.7], [...c, 61.3], 0.3, 0.38, 8); tube(GOLD, [...c, 61.3], [...c, 63.6], 0.07, 0.05, 5); tube(GOLD, [c[0], c[1] - 0.6, 62.8], [c[0], c[1] + 0.6, 62.8], 0.06, 0.06, 5);

  // ---------- The low hall on the south side, in brick under a green roof ----------
  const hall = [[-12.5, -13.5], [6.5, -10.5], [7, -12.5], [12.5, -11.5], [13.5, -18], [8, -18.5], [8.5, -21], [-10, -24]].map(([x, y]) => from([x + 1.5, y + 2]));
  solid(BRICK, hall, LOW, 3.2, GREEN); { const p = [[-11.5, -14], [6, -11.3], [8, -20.5], [-9.6, -23.2]].map(([x, y]) => from([x + 1.5, y + 2])), m = [[(p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2], [(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2]]; for (const [a, b, d] of [[p[0], p[1], 1], [p[3], p[2], -1]]) face(GREEN, [[...a, 3.2], [...b, 3.2], [...m[1], 5.6], [...m[0], 5.6]], [0, d, 1.5]); for (const [a, b, q, d] of [[p[0], p[3], m[0], -1], [p[1], p[2], m[1], 1]]) face(BRICK, [[...a, 3.2], [...b, 3.2], [...q, 5.6]], [d, 0, 0]); k.panes(hall[7], hall[6], [0, -1], 3, 1.4, -0.8, 1.8); }
  return g;
}

const save = process.argv.indexOf("--save");
if (save > 0) writeFileSync(process.argv[save + 1], glb(church()));
else {
  const dir = mkdtempSync(join(tmpdir(), "st-martins-")), file = join(dir, "model.glb");
  writeFileSync(file, glb(church()));
  await addLandmark(process.argv[2], file, { by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, LIDAR Composite", at: AT, building: "w72877220", id: "st-martins", name: "St Martin in the Bull Ring", notes: "Drawn in site/scripts/art/st-martins.mjs. Position and heights from the Environment Agency's 1 m laser scan, and the top of the spire from OpenStreetMap. Windows, buttresses and pinnacles read from open photos and simplified." }, console.log);
  rmSync(dir, { recursive: true });
}
