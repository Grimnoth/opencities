// Draws Terrasson-Lavilledieu's landmarks: the Pont Vieux, the church of Saint-Sour, the château du Fraysse and the church of La Villedieu.
//   node site/scripts/art/terrasson.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as bridge, it does only that one. Run all of it again after "npm run new", which takes the models off the map.
// Plans, walls and roofs are measured from IGN's LiDAR HD surface model (Licence Ouverte 2.0). Openings, ornaments and colors are estimated from openly licensed photos on Wikimedia Commons.
// Heights are written in meters above the sea less 100, or less 77.9 for the bridge, which is the map's zero.
import fs from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, box, grow, lift, masonry as plainMasonry, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3]; if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/fr/terrasson-lavilledieu", import.meta.url).pathname, read = (f) => JSON.parse(fs.readFileSync(`${PLACE}/${f}.json`, "utf8"));
const { PI, cos, sin, hypot, abs, sign, min, max, round: near } = Math, K = 111320, { center } = read("place"), { hills } = read("scene");
const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd";
/** The shared tools, with bars whose faces point outward. */
function masonry() {
  const k = plainMasonry(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return k;
}
/** The spot some meters east and north of another. */
const spot = ([la, lo], [x, y]) => [+(la + y / K).toFixed(6), +(lo + x / (K * cos((la * PI) / 180))).toFixed(6)];
const spin = ([x, y], degrees) => { const c = cos((degrees * PI) / 180), s = sin((degrees * PI) / 180); return [x * c - y * s, x * s + y * c]; };
/** The height above the map's zero that the map gives a spot. */
const ground = ([la, lo]) => groundFrom(hills)([(lo - center[1]) * K * cos((center[0] * PI) / 180) * 2, (la - center[0]) * K * 2]);
/** A height above the sea less 100, counted from the ground at a model's own spot. */
const levels = (at) => { const g = ground(at) + hills.low - 100; return (z) => z - g; };
async function save(k, id, name, building, at, notes, o = {}) {
  notes = `Drawn in code by site/scripts/art/terrasson.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  fs.writeFileSync(`${folder}/${id}.glb`, k.save());
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, `${folder}/${id}.glb`, { id, name, building, at, by: "armandParser", credit: "IGN, LiDAR HD", source: SCAN, license: "CC-BY-4.0", ...o, notes }, console.log);
}
const STONE = "ashlar #d8c9a6", PALE = "stone #ded2b4", OLD = "ashlar #bcae90", SLATE = "slate #54585e", GLASS = "glass #3a4046", DARK = "paint #37322d", WOOD = "paint #6b5038", WHITE = "paint #e3e0d6", TIN = "lead #8b9095";

/** A roof over a plan of four corners with a ridge along u: `in0` and `in1` are how far the ridge stops before each end, so 0 is a gable and more is a hip. */
function hip(k, roof, wall, [x0, x1, y0, y1], low, high, in0 = 0, in1 = 0, mid = (y0 + y1) / 2) {
  const { s } = k, a = [x0, low, -y0], b = [x1, low, -y0], c = [x1, low, -y1], d = [x0, low, -y1], p = [x0 + in0, high, -mid], q = [x1 - in1, high, -mid];
  s.quad(roof, a, b, q, p); s.quad(roof, c, d, p, q); s.tri(in1 ? roof : wall, b, c, q); s.tri(in0 ? roof : wall, d, a, p);
}
/** The same with the ridge along v. */
function hipNorth(k, roof, wall, [x0, x1, y0, y1], low, high, in0 = 0, in1 = 0, mid = (x0 + x1) / 2) {
  const { s } = k, a = [x0, low, -y0], b = [x1, low, -y0], c = [x1, low, -y1], d = [x0, low, -y1], p = [mid, high, -(y0 + in0)], q = [mid, high, -(y1 - in1)];
  s.quad(roof, b, c, q, p); s.quad(roof, d, a, p, q); s.tri(in0 ? roof : wall, a, b, p); s.tri(in1 ? roof : wall, c, d, q);
}
/** A pointed window with a stone frame and thin uprights. */
function lancet(k, f, u, w, y0, y1, { d = 0, trim = PALE, bars = near(w / 0.75) - 1, glass = GLASS } = {}) {
  const r = w / 2, pts = (g) => [[u - r - g, y0 - g], [u + r + g, y0 - g], [u + r + g, y1 - w], [u + r * 0.74 + g * 0.8, y1 - w * 0.45], [u, y1 + g], [u - r * 0.74 - g * 0.8, y1 - w * 0.45], [u - r - g, y1 - w]];
  k.slab(trim, f, pts(0.24), d, d + 0.14); k.slab(glass, f, pts(0), d, d + 0.16);
  for (let i = 1; i <= bars; i++) { const x = u - r + (w * i) / (bars + 1); k.pane(trim, f, x - 0.05, x + 0.05, y0, y1 - w * 0.75, d + 0.2); }
}
/** A window with a stone frame: pale bars, or closed white shutters. */
function casement(k, f, u, w, y0, y1, { d = 0, shut = false, trim = PALE } = {}) {
  k.block(trim, f, u - w / 2 - 0.2, u + w / 2 + 0.2, y0 - 0.18, y1 + 0.25, d - 0.1, d + 0.07);
  k.pane(shut ? WHITE : GLASS, f, u - w / 2, u + w / 2, y0, y1, d + 0.1);
  if (!shut) { k.pane(WHITE, f, u - 0.05, u + 0.05, y0, y1, d + 0.12); k.pane(WHITE, f, u - w / 2, u + w / 2, y0 + (y1 - y0) * 0.62, y0 + (y1 - y0) * 0.62 + 0.08, d + 0.12); } else k.pane("paint #b9b6ac", f, u - 0.02, u + 0.02, y0, y1, d + 0.12);
}
/** A flower of stone in a round window, eight petals around a small ring. */
function rose(k, f, u, y, r, { d = 0, trim = PALE, petals = 8 } = {}) {
  k.hoop(trim, f, [u, y], [[r * 1.32, d], [r * 1.32, d + 0.16], [r * 1.18, d + 0.2], [r, d + 0.05]], 40); k.hoop(GLASS, f, [u, y], [[r * 1.02, d + 0.05], [0.01, d + 0.05]], 40);
  k.hoop(trim, f, [u, y], [[r * 0.3, d + 0.07], [r * 0.3, d + 0.14], [r * 0.2, d + 0.14]], 20);
  for (let i = 0; i < petals; i++) { const a = ((i + 0.5) / petals) * 2 * PI; k.s.bar(trim, f.at(u + r * 0.28 * cos(a), y + r * 0.28 * sin(a), d + 0.1), f.at(u + r * 0.68 * cos(a), y + r * 0.68 * sin(a), d + 0.1), 0.12, 0.1); const b = (i / petals) * 2 * PI; k.hoop(trim, f, [u + r * 0.7 * cos(b), y + r * 0.7 * sin(b)], [[r * 0.29, d + 0.07], [r * 0.29, d + 0.14], [r * 0.22, d + 0.14]], 14); }
}
/** A pointed stone roof with rows of small leaves on its edges. */
function spire(k, m, x, n, steps, many = 8) {
  k.turned(m, x, n, steps, many);
  const [r0, y0] = steps[0], [r1, y1] = steps.at(-1), rows = near((y1 - y0) / 0.75);
  for (let i = 1; i < rows; i++) { const t = i / rows, r = r0 + (r1 - r0) * t, y = y0 + (y1 - y0) * t; if (r < 0.2) continue; for (let e = 0; e < many; e++) { const a = (e / many) * 2 * PI; k.square(m, x + r * cos(a), n + r * sin(a), [[0.09, y - 0.1], [0.15, y + 0.08], [0.02, y + 0.26]], (a * 180) / PI); } }
}
/** A flat wall of any outline with holes right through it. `f` is its side, from `d0` to `d1`. */
function pierced(k, m, f, outline, holes, d0, d1) {
  const v = (l) => l.map((p) => new Vector2(...p)), all = [outline, ...holes].flat(), turnOf = (l) => l.reduce((t, a, i) => { const b = l[(i + 1) % l.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0);
  for (const t of ShapeUtils.triangulateShape(v(outline), holes.map(v))) { const [a, b, c] = t.map((i) => all[i]), [p, q, r] = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [a, b, c] : [a, c, b]; k.s.tri(m, f.at(...p, d1), f.at(...q, d1), f.at(...r, d1)); k.s.tri(m, f.at(...p, d0), f.at(...r, d0), f.at(...q, d0)); }
  for (const [i, l] of [outline, ...holes].entries()) { const way = turnOf(l) > 0 === (i === 0) ? l : [...l].reverse(); way.forEach((a, j) => { const b = way[(j + 1) % way.length]; k.s.quad(m, f.at(...a, d0), f.at(...b, d0), f.at(...b, d1), f.at(...a, d1)); }); }
}
/** The outline of an arched opening. */
const arched = (u, w, y0, y1, rise = w / 2) => [[u - w / 2, y0], [u + w / 2, y0], ...Array.from({ length: 9 }, (_, i) => { const [a, b] = bow(w / 2, rise, 1 - i / 8); return [u + a, y1 - rise + b]; })];

const draw = {
  /** Five arches between pointed breakwaters, from the park on the north bank (u = 0) to the quay of the old town. */
  async bridge() {
    // The middle of the road where the scan has the bridge's north end, and the way it runs. The deck's heights are above the map's zero.
    const C = [45.12855, 1.30505], lean = 14.48, base = [-14.83, 42.57], long = 100, k = masonry(), { s } = k, H = 11.3, Y = (z) => z - H, W = 2.85;
    const deck = [[0, 8.7], [4, 9.05], [8, 9.3], [12, 9.65], [16, 9.85], [20, 10], [26, 10.3], [32, 10.55], [38, 10.75], [46, 11], [52, 11.2], [58, 11.3], [66, 11], [74, 10.8], [82, 10.55], [90, 10.25], [96, 9.95], [long, 9.8]];
    const D = (u) => { for (let i = 1; i < deck.length; i++) if (u <= deck[i][0]) { const [[a, p], [b, q]] = [deck[i - 1], deck[i]]; return p + ((q - p) * (max(u, a) - a)) / (b - a); } return deck.at(-1)[1]; };
    const PIERS = [19.4, 36, 55.6, 74.5, 92.9], SPRING = 4.5, WALL = "ashlar #c6b08a", RING = "ashlar #d3c29c", TOP = "stone #c9bea4", FLOOR = "stone #b3a68d";
    // Each arch: its middle, half its width, and how pointed it is.
    const ARCHES = [[9.6, 6.9, 0], [27.7, 6.2, 0], [45.8, 6.5, 0], [65, 6.2, 1], [83.7, 5.8, 1]], x = (u) => u - long / 2, faces = sides(box(-long / 2, long / 2, -W, W));
    const profile = ([, r, point], b, q) => { if (abs(q) >= r) return 0; if (!point) return b * (1 - (abs(q) / r) ** 2.15) ** 0.5; const R = 1.28 * r, g = R - r, full = Math.sqrt(R * R - g * g); return (b * Math.sqrt(max(0, R * R - (abs(q) + g) ** 2))) / full; };
    for (const [i, arch] of ARCHES.entries()) {
      const [mid, r, point] = arch, crown = D(mid) - 1.25, b = crown - SPRING, e = 0.75, N = 26, from0 = i ? (PIERS[i - 1]) : -3, to = PIERS[i], cut = [from0 - mid, ...Array.from({ length: N + 1 }, (_, j) => -r * cos((j / N) * PI)), to - mid];
      const inner = (q) => SPRING + profile(arch, b, q), outer = (q) => SPRING + profile([0, r + e, point], b + e * 0.85, q);
      for (let j = 0; j + 1 < cut.length; j++) {
        const [p, q] = [cut[j], cut[j + 1]], [m, n] = [mid + p, mid + q], T = (u) => Y(D(u) - 0.02), open = j > 0 && j < cut.length - 2, foot = (v) => (open ? inner(v) : -2);
        for (const f of [faces[0], faces[2]]) { const t = f === faces[0] ? 1 : -1, F = (u, y, d) => f.at(t * x(u), y, d), quad = (c, v) => s.quad(c, ...(t > 0 ? v : [v[1], v[0], v[3], v[2]])); quad(WALL, [F(m, Y(foot(p)), 0), F(n, Y(foot(q)), 0), F(n, T(n), 0), F(m, T(m), 0)]); if (open) quad(RING, [F(m, Y(inner(p)), 0.06), F(n, Y(inner(q)), 0.06), F(n, Y(outer(q)), 0.06), F(m, Y(outer(p)), 0.06)]); }
        if (open) s.quad(WALL, [x(m), Y(inner(p)), -W], [x(n), Y(inner(q)), -W], [x(n), Y(inner(q)), W], [x(m), Y(inner(p)), W]);
      }
      // The sides of the piers under the arch.
      for (const [u, way] of [[mid - r, 1], [mid + r, -1]]) { const v = [[x(u), Y(-2), W * way], [x(u), Y(-2), -W * way], [x(u), Y(SPRING), -W * way], [x(u), Y(SPRING), W * way]]; s.quad(WALL, ...v); }
    }
    // The last stretch, up to the quay.
    for (const f of [faces[0], faces[2]]) { const t = f === faces[0] ? 1 : -1, [a, b] = [92.9, long]; k.s.quad(WALL, ...(t > 0 ? [[a, -2], [b, -2], [b, 1], [a, 1]] : [[b, -2], [a, -2], [a, 1], [b, 1]]).map(([u, o]) => f.at(t * x(u), o < 0 ? Y(-2) : Y(D(u) - 0.02), 0))); }
    // Pointed breakwaters upstream, to the east, with a refuge on top of each. Flat ones downstream.
    const refuge = (plan, u, skip) => {
      s.skin(WALL, [-2, D(u) - 0.05].map((z) => lift(plan, Y(z))), { cap: false }); k.lid(FLOOR, plan, Y(D(u) - 0.05));
      plan.forEach((a, i) => { if (skip.includes(i)) return; const b = plan[(i + 1) % plan.length]; s.bar(TOP, [a[0], Y(D(u) + 0.42), -a[1]], [b[0], Y(D(u) + 0.42), -b[1]], 0.42, 1); });
    };
    for (const u of PIERS) { refuge([[x(u) - 2.6, W], [x(u) - 2.6, W + 0.1], [x(u) - 0.35, W + 4.1], [x(u) + 0.35, W + 4.1], [x(u) + 2.6, W + 0.1], [x(u) + 2.6, W]].reverse(), u, [5]); refuge([[x(u) - 2.3, -W], [x(u) - 2.3, -W - 0.95], [x(u) + 2.3, -W - 0.95], [x(u) + 2.3, -W]], u, [3]); }
    // The road, and its walls between the refuges.
    for (let u = -2; u < long; u += 2) s.quad(FLOOR, [x(u), Y(D(u) - 0.05), W], [x(u + 2), Y(D(u + 2) - 0.05), W], [x(u + 2), Y(D(u + 2) - 0.05), -W], [x(u), Y(D(u) - 0.05), -W]);
    for (const e of [-1, 1]) { const half = e > 0 ? 2.6 : 2.3, ends = [-2, ...PIERS.flatMap((u) => [u - half, u + half]), long]; for (let i = 0; i < ends.length; i += 2) for (let a = ends[i]; a < ends[i + 1] - 0.05; ) { const b = min(ends[i + 1], a + 3); s.bar(TOP, [x(a), Y(D(a) + 0.42), -e * (W - 0.2)], [x(b), Y(D(b) + 0.42), -e * (W - 0.2)], 0.42, 1); s.bar(PALE, [x(a), Y(D(a) + 0.95), -e * (W - 0.2)], [x(b), Y(D(b) + 0.95), -e * (W - 0.2)], 0.54, 0.14); a = b; } }
    k.turn(lean - 90);
    const line = (u) => { const [dx, dy] = spin([0, -1], lean); return spot(C, [base[0] + dx * u, base[1] + dy * u]); };
    const at = line(long / 2), along = [0, 6, 12, 20, 32, 46, 58, 66, 82, 92, long].map((u) => [...line(u), +(D(u) + (u < 14 ? 0.16 : 0.02)).toFixed(2)]), past = (u) => { const p = line(u); return [...p, +(ground(p) + 0.1).toFixed(2)]; };
    return save(k, "pont-vieux", "Pont Vieux", "w856427375", at, "The road's height, line and width and the places of the breakwaters are measured from IGN's laser scan and aerial photo. The past few meters at both ends ease down to the map's ground. The arches, which the scan can't see, and the stone, refuges and colors are estimated from openly licensed photos of both sides on Wikimedia Commons.", { road: { height: H, width: 4.6, ends: [along[0].slice(0, 2), along.at(-1).slice(0, 2)], along: [past(-9), ...along, past(long + 7)] } });
  },

  /** A nave, a transept with a door and a rose window, a choir with five sides, and the tall west front with its bells and two turrets. */
  async sour() {
    const at = [45.12702, 1.30553], turn = 5.5, k = masonry(), { s } = k, Y = levels(at), foot = Y(20);
    const wall = (f, top, o = {}) => k.pane(o.wall ?? STONE, f, -f.long / 2, f.long / 2, foot, Y(top), 0), crown = (plan, z, skip = []) => sides(plan).forEach((f, i) => { if (!skip.includes(i)) { k.mould(PALE, f, -f.long / 2, f.long / 2, [[0, Y(z - 0.35)], [0.35, Y(z - 0.05)], [0.45, Y(z)]]); k.row(PALE, f, -f.long / 2, f.long / 2, 0.85, 0.32, Y(z - 0.6), Y(z - 0.2), 0, 0.3); } });
    const band = (f, z, u0 = -f.long / 2, u1 = f.long / 2) => k.block(PALE, f, u0, u1, Y(z), Y(z + 0.25), 0, 0.16);
    const buttress = (f, u, top, w = 1.2, out = 1.3) => { k.block(STONE, f, u - w / 2, u + w / 2, foot, Y(top - 5), 0, out); k.block(STONE, f, u - w / 2, u + w / 2, Y(top - 5), Y(top - 1.8), 0, out * 0.65); k.mould(PALE, f, u - w / 2, u + w / 2, [[out, Y(top - 5)], [out * 0.65, Y(top - 4.3)]]); k.slab(PALE, f, [[u - w / 2, Y(top - 1.8)], [u + w / 2, Y(top - 1.8)], [u + w / 2, Y(top - 0.9)], [u - w / 2, Y(top - 0.9)]], 0, 0.25); k.mould(PALE, f, u - w / 2, u + w / 2, [[out * 0.65, Y(top - 1.8)], [0.2, Y(top - 0.9)]]); };
    // The nave.
    const nave = box(-20.4, -3.7, -7.7, 6.3), N = sides(nave);
    for (const i of [0, 2]) { wall(N[i], 42); band(N[i], 31.5); band(N[i], 38.5); for (const u of [-8, 0]) buttress(N[i], i ? -u : u, 42); for (const u of [-4, 4]) lancet(k, N[i], u, 1.5, Y(33), Y(38), {}); }
    crown(nave, 42, [1, 3]); hip(k, SLATE, STONE, [-20.4, 2, -8.1, 6.7], Y(42), Y(47.9));
    // The transept, with a sloping end over each arm.
    const arm = box(-3.8, 8, -13.6, 14.4), A = sides(arm); A.forEach((f) => { wall(f, 42.2); band(f, 34.6); }); crown(arm, 42.2); hipNorth(k, SLATE, STONE, [-4.2, 8.4, -14, 14.8], Y(42.2), Y(48), 5.6, 5.6);
    for (const i of [0, 2]) { rose(k, A[i], 0, Y(36.6), 1.75); for (const u of [-5.2, 5.2]) k.block(STONE, A[i], u - 0.7, u + 0.7, foot, Y(40), 0, 0.35); }
    for (const i of [1, 3]) { const u = i === 1 ? 9.6 : -9.6; lancet(k, A[i], u, 1.3, Y(30.5), Y(37)); lancet(k, A[i], -u, 1.3, Y(30.5), Y(37)); }
    portal(k, A[0], 0, Y(25.2), 2.1, 3.8, true);
    // The choir and its end of five sides.
    const mid = 0.9, r = 6.5, end = [17.2, mid], turnAt = [-90, -54, -18, 18, 54, 90].map((a) => [end[0] + r * cos((a * PI) / 180), end[1] + r * sin((a * PI) / 180)]), choir = [[8, mid - r], ...turnAt, [8, mid + r]], Q = sides(choir);
    Q.slice(0, 7).forEach((f, i) => { wall(f, 42.2, { wall: OLD }); band(f, 39.2); if (i > 0 && i < 6) lancet(k, f, 0, 1.35, Y(30.6), Y(38.4)); }); lancet(k, Q[0], 3, 1.3, Y(32), Y(38.4)); lancet(k, Q[6], -1, 1.3, Y(34.5), Y(38.4));
    crown(choir, 42.2, [7]);
    turnAt.forEach(([px, py], i) => { const a = ((-90 + i * 36) * PI) / 180, f = { at: (u, y, d) => [px - sin(a) * u + cos(a) * d, y, -(py + cos(a) * u + sin(a) * d)] }; k.block(OLD, f, -0.5, 0.5, foot, Y(35.5), -0.3, 1.5); k.block(OLD, f, -0.5, 0.5, Y(35.5), Y(39.8), -0.3, 0.95); k.mould(PALE, f, -0.5, 0.5, [[1.5, Y(35.5)], [0.95, Y(36.3)]]); k.mould(PALE, f, -0.5, 0.5, [[0.95, Y(39.8)], [0, Y(41)]]); for (const e of [-1, 1]) s.tri(PALE, ...(e > 0 ? [f.at(0.5, Y(39.8), 0.95), f.at(0.5, Y(39.8), -0.1), f.at(0.5, Y(41), -0.1)] : [f.at(-0.5, Y(39.8), -0.1), f.at(-0.5, Y(39.8), 0.95), f.at(-0.5, Y(41), -0.1)])); });
    { const out = grow(choir, 0.42), tip = [17.2, Y(47.7), -mid], p = (q) => [q[0], Y(42.2), -q[1]]; s.quad(SLATE, p([2, mid - r - 0.42]), p(out[1]), tip, [2, Y(47.9), -mid]); s.quad(SLATE, p(out[6]), p([2, mid + r + 0.42]), [2, Y(47.9), -mid], tip); for (let i = 1; i < 6; i++) s.tri(SLATE, p(out[i]), p(out[i + 1]), tip); s.bar(TIN, [2, Y(48), -mid], tip, 0.3, 0.15); }
    s.bar(TIN, [-20, Y(48), 0.7], [2, Y(48), 0.7], 0.3, 0.15); s.bar(TIN, [2.1, Y(48.05), 8.4], [2.1, Y(48.05), -9.2], 0.3, 0.15);
    // Low chapels north of the choir, and the sacristy to the south.
    const lean = (b, low, high, up, m = STONE) => { sides(b).forEach((f) => k.pane(m, f, -f.long / 2, f.long / 2, foot, Y(low), 0)); const [[x0, y0], [x1], [, y1]] = b, l = Y(low), h = Y(high), q = up < 0 ? [[x0 - 0.2, h, -y0], [x1 + 0.2, h, -y0], [x1 + 0.2, l - 0.1, -y1 - 0.3], [x0 - 0.2, l - 0.1, -y1 - 0.3]] : [[x0 - 0.2, l - 0.1, -y0 + 0.3], [x1 + 0.2, l - 0.1, -y0 + 0.3], [x1 + 0.2, h, -y1], [x0 - 0.2, h, -y1]]; s.quad(SLATE, ...q); for (const x of [x0, x1]) { const t = up < 0 ? [[x, l, -y0], [x, h, -y0], [x, l, -y1]] : [[x, l, -y1], [x, h, -y1], [x, l, -y0]]; s.tri(m, ...(x === x0 ? t : [t[0], t[2], t[1]])); s.tri(m, ...(x === x0 ? [t[0], t[2], t[1]] : t)); } };
    lean(box(8, 13, 7.4, 12.6), 33.6, 36.6, -1); lean(box(13, 20.6, 7, 13.4), 29.3, 32.8, -1, OLD); lean(box(8, 15, -10.8, -5.6), 33.9, 38.4, 1); { const f = sides(box(8, 15, -10.8, -5.6)); lancet(k, f[0], 0.4, 0.75, Y(28.4), Y(32.2)); lancet(k, f[1], 0, 0.6, Y(28.4), Y(31)); const g = sides(box(8, 13, 7.4, 12.6)), h = sides(box(13, 20.6, 7, 13.4)); lancet(k, g[2], 0, 0.8, Y(28), Y(31.6)); lancet(k, h[2], 0, 0.8, Y(26.4), Y(28.4)); }
    // The west front: one tall wall between two turrets, a gallery on brackets, and a gable that holds the bells.
    const X0 = -23.1, tower = box(X0, -19.6, -7.2, 5.8), F = sides(tower), W = F[3], M = -0.7;
    F.forEach((f, i) => k.pane(STONE, f, -f.long / 2, f.long / 2, i === 1 ? Y(40) : foot, Y(43.6), 0)); k.lid(TIN, tower, Y(43.6)); band(W, 31.2);
    rose(k, W, 0, Y(38), 2.05); portal(k, W, 0, Y(21.2), 2.7, 4.9);
    k.row(PALE, W, -4.8, 4.8, 0.66, 0.34, Y(42.5), Y(43.5), 0, 0.75); k.block(PALE, W, -4.9, 4.9, Y(43.5), Y(43.75), 0, 0.95); k.block(PALE, W, -4.9, 4.9, Y(44.75), Y(44.95), 0.72, 0.98); k.row(PALE, W, -4.8, 4.8, 0.48, 0.13, Y(43.75), Y(44.75), 0.76, 0.92); for (const e of [-1, 1]) for (let i = 0; i < 10; i++) s.bar(PALE, W.at(-4.8 + i * 0.96 + (e < 0 ? 0 : 0.96), Y(43.8), 0.85), W.at(-4.8 + i * 0.96 + (e < 0 ? 0.96 : 0), Y(44.7), 0.85), 0.1, 0.1);
    const gable = [[-5, Y(43.6)], [5, Y(43.6)], [5, Y(46.6)], [0, Y(52.4)], [-5, Y(46.6)]], bells = [[-3, 1.15, 44.9, 46.9], [0, 1.45, 44.9, 47.4], [3, 1.15, 44.9, 46.9], [0, 1.05, 48.5, 50.6]];
    pierced(k, STONE, W, gable, bells.map(([u, w, a, b]) => arched(u, w, Y(a), Y(b), w * 0.7)), -1.5, -0.3);
    for (const [u, w, a, b] of bells) { const g = w / 2 + 0.28, tip = Y(b + 1.35); for (const e of [-1, 1]) { k.block(PALE, W, u + e * g - 0.12, u + e * g + 0.12, Y(a), Y(b - 0.6), -0.3, -0.12); s.bar(PALE, W.at(u + e * g, Y(b - 0.6), -0.2), W.at(u, tip, -0.2), 0.22, 0.24); } k.square(PALE, X0 + 0.2, M + u * -1, [[0.12, tip - 0.1], [0.2, tip + 0.15], [0.02, tip + 0.5]]); const c = W.at(u, 0, -0.9), y1 = Y(b) - 0.75; k.turned("copper #6f6a4e", c[0], -c[2], [[0.36, y1 - 0.62], [0.27, y1 - 0.4], [0.2, y1 - 0.12], [0.05, y1]], 12); s.bar(DARK, W.at(u - w / 2, y1 + 0.05, -0.9), W.at(u + w / 2, y1 + 0.05, -0.9), 0.12); }
    for (const e of [-1, 1]) { s.bar(PALE, W.at(e * 5.1, Y(46.6), -0.9), W.at(0, Y(52.55), -0.9), 1.5, 0.3); for (let i = 1; i < 8; i++) { const c = W.at(e * 5.1 * (1 - i / 8), 0, -0.9), y = Y(46.75 + (5.95 * i) / 8); k.square(PALE, c[0], -c[2], [[0.12, y], [0.2, y + 0.18], [0.03, y + 0.42]]); } }
    { const c = W.at(0, 0, -0.9), y = Y(52.4); k.square(PALE, c[0], -c[2], [[0.3, y], [0.22, y + 0.35], [0.34, y + 0.45], [0.1, y + 0.6], [0.09, y + 1.5]]); k.s.bar(PALE, W.at(-0.36, y + 1.15, -0.9), W.at(0.36, y + 1.15, -0.9), 0.17); }
    for (const n of [5.9, -7.3]) {
      const x = -21.7, R = 1.85; k.turned(STONE, x, n, [[R + 0.12, foot], [R + 0.12, Y(23)], [R, Y(23.3)], [R, Y(47.1)]], 8);
      for (const z of [31.2, 37.4, 43.5]) k.turned(PALE, x, n, [[R, Y(z)], [R + 0.17, Y(z + 0.12)], [R + 0.17, Y(z + 0.26)], [R, Y(z + 0.4)]], 8);
      k.turned(PALE, x, n, [[R, Y(46.7)], [R + 0.28, Y(47)], [R + 0.28, Y(47.25)], [R - 0.2, Y(47.35)]], 8); spire(k, "ashlar #c3b592", x, n, [[R - 0.15, Y(47.3)], [0.14, Y(52)]]); k.turned(PALE, x, n, [[0.12, Y(51.9)], [0.26, Y(52.15)], [0.1, Y(52.4)], [0.02, Y(52.8)]], 8);
      for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4, q = R * cos(PI / 8), f = { at: (u, y, d = 0) => [x + (q + d) * cos(a) - u * sin(a), y, -(n + (q + d) * sin(a) + u * cos(a))] }; lancet(k, f, 0, 0.5, Y(44.3), Y(46.3), { bars: 0, glass: DARK }); if (i === 3 || i === 4) for (let j = 0; j < 6; j++) { const y = 26 + j * 2.9 + (i - 3) * 1.4; k.pane(DARK, f, -0.16, 0.16, Y(y), Y(y + 0.75), 0.03); } }
    }
    k.turn(turn);
    return save(k, "eglise-saint-sour", "Église Saint-Sour", "w335786954", at, "The plan, walls, roofs, turrets and gable are measured from IGN's laser scan. Its highest point there is 31.9 m above the square in front, and the cross and the tips of the turrets, about 1.5 m more, are estimated. The gallery, bells, rose windows, doors, buttresses and colors are estimated from openly licensed photos of the west, south and east sides on Wikimedia Commons, and the north side copies the south.");
  },
  /** Two old towers and a long house with a steep slate roof, around a court, with the wings to the west and south. */
  async fraysse() {
    const at = [45.127866, 1.312448], k = masonry(), { s } = k, Y = levels(at), foot = Y(16.5), WALL = "ashlar #cdb98f", TRIM = "stone #ddcfae", DARKER = "slate #44484e", floors = [23.1, 26.7];
    const walls = (b, top, m = WALL) => { const f = sides(b); f.forEach((g) => k.pane(m, g, -g.long / 2, g.long / 2, foot, Y(top), 0)); return f; };
    const windows = (f, us, { low = floors, w = 1.15, h = 1.9, shut = false } = {}) => { for (const z of low) us.forEach((u, i) => casement(k, f, u, w, Y(z), Y(z + h), { shut: shut && (i + near(z)) % 3 !== 1, trim: TRIM })); };
    // Rows of small arches on brackets under the roofs of the towers.
    const brackets = (b, z) => { for (const f of sides(b)) { k.row(TRIM, f, -f.long / 2, f.long / 2, 0.72, 0.36, Y(z - 0.95), Y(z - 0.35), 0, 0.42); k.block(TRIM, f, -f.long / 2 - 0.4, f.long / 2 + 0.4, Y(z - 0.35), Y(z), 0, 0.48); } };
    const chimney = (u, v, top, a = 0.6, b = 1.3) => { const c = box(u - a, u + a, v - b, v + b); s.skin(WALL, [Y(30), Y(top)].map((z) => lift(c, z)), { cap: false }); s.skin(TRIM, [Y(top - 0.45), Y(top)].map((z) => lift(grow(c, 0.16), z)), { cap: true }); };
    const [G, over] = [0.4, (b, by) => [b[0][0] - by, b[1][0] + by, b[0][1] - by, b[2][1] + by]];
    // The long house: steep below, flatter above, with dormers.
    const main = box(1, 25, 9.8, 22), F = walls(main, 29.2);
    { const lo = Y(29.2), brk = Y(32.3), top = Y(34.4), [x0, x1] = [1, 25], a = 9.4, b = 22.4, mid = 16; for (const [v, w, way] of [[a, 11.2, 1], [b, 20.6, -1]]) { const q = (l) => (way > 0 ? l : [l[1], l[0], l[3], l[2]]); s.quad(DARKER, ...q([[x0, lo, -v], [x1, lo, -v], [x1, brk, -w], [x0, brk, -w]])); s.quad(SLATE, ...q([[x0, brk, -w], [x1, brk, -w], [x1, top, -mid], [x0, top, -mid]])); } }
    k.block(TRIM, F[0], -12, 12, Y(28.85), Y(29.2), 0, 0.42); k.block(TRIM, F[2], -12, 12, Y(28.85), Y(29.2), 0, 0.42);
    const bays = [-9.5, -5.8, -2, 1.8, 5.6, 9.4]; windows(F[2], bays, { shut: true, low: [21.5, 25.6], h: 2.3 }); windows(F[0], bays.slice(2), { low: [21.7, 25.6], h: 2.2 });
    for (const f of [F[0], F[2]]) for (const u of f === F[2] ? [-7.6, -3.8, 0, 3.8, 7.6] : [-3, 1, 5, 9]) { k.block(WHITE, f, u - 0.85, u + 0.85, Y(29.5), Y(31.7), -2, -0.35); k.pane(GLASS, f, u - 0.5, u + 0.5, Y(29.8), Y(31.5), -0.33); k.pane(WHITE, f, u - 0.04, u + 0.04, Y(29.8), Y(31.5), -0.31); k.hoop(TRIM, f, [u, Y(31.65)], [[0.95, -0.4], [0.95, -0.25], [0.01, -0.22]], 20); k.block(SLATE, f, u - 1, u + 1, Y(31.7), Y(32.15), -2.2, -0.4); }
    for (const [u, v] of [[7, 14.6], [14, 17.4], [20, 17.4]]) chimney(u, v, 35.8, 0.8, 0.45);
    // The tower with the arched way through, at its western end.
    const gate = box(-9.8, 1, 11.4, 22), H = walls(gate, 29); hip(k, SLATE, WALL, over(gate, G), Y(29), Y(35), 5.7, 5.7, 16.6); k.block(TRIM, H[2], -5.4, 5.4, Y(28.7), Y(29), 0, 0.42);
    windows(H[2], [1.2], { low: [21.6, 25.6], shut: true }); k.slab(TRIM, H[2], arched(-2.8, 3.3, Y(20), Y(24.6)), 0, 0.12); k.slab(DARK, H[2], arched(-2.8, 2.7, Y(20), Y(24.2)), 0, 0.15); k.slab(DARK, H[0], arched(-1, 2.7, Y(20.5), Y(24.2)), 0, 0.12);
    // The old towers: the eastern pair, and the one with the stairs in the court.
    const east = box(24.4, 31.3, 10.4, 22.4), E = walls(east, 31.4); brackets(east, 31.4); hipNorth(k, DARKER, WALL, over(east, 0.55), Y(31.4), Y(37), 4.1, 4.1); windows(E[1], [-4.4, -1.4, 1.6, 4.6], { low: [21.8, 26.4], w: 1, h: 2.3 }); windows(E[2], [0], { low: [21.8, 26.4], shut: true }); chimney(30.4, 14, 37.9, 0.55, 0.9); chimney(30.4, 18, 37.9, 0.55, 0.9);
    const corner = box(24.4, 31.3, 4.2, 10.4), C = walls(corner, 31.4); brackets(corner, 31.4); hip(k, DARKER, WALL, over(corner, 0.55), Y(31.4), Y(36.7), 4, 4); windows(C[0], [0], { low: [26.6], w: 0.9, h: 1.3 }); windows(C[1], [0.4], { low: [21.8, 26.4], w: 1, h: 2.3 }); windows(C[3], [0], { low: [22, 26.4], w: 1, h: 2 });
    const stair = box(-0.4, 7, 2.8, 10.2), T = walls(stair, 31); brackets(stair, 31); hip(k, DARKER, WALL, over(stair, 0.5), Y(31), Y(37.1), 4.1, 4.1); windows(T[0], [0], { low: [21.8, 27.6], w: 0.95, h: 1.7 }); windows(T[1], [-1, 2], { low: [24.6], w: 0.6, h: 1 });
    const side = box(-5, -0.2, 2.2, 9), D = walls(side, 29); hip(k, SLATE, WALL, over(side, 0.35), Y(29), Y(32.6), 4.6, 0, 5.6); windows(D[0], [-0.5], { low: [22, 26] });
    // The wings.
    const west = box(-20.6, -9.6, 9.4, 15.8), A = walls(west, 28.8); hip(k, SLATE, WALL, over(west, G), Y(28.8), Y(33.3), 3, 0, 12.4); windows(A[2], [-2.5, 2], { low: [26.1], h: 1.6 }); windows(A[0], [-2, 2.4], { low: [25.6], h: 1.7 });
    const link = box(-20.4, -15.4, 2.8, 9.4); walls(link, 28.6); k.lid(SLATE, grow(link, 0.2), Y(28.7));
    const stable = box(-23.2, -15, -14.8, 2.9), B = walls(stable, 31); hipNorth(k, SLATE, WALL, over(stable, G), Y(31), Y(34.5), 2.6, 2.6); windows(B[1], [-6, -2.2, 2, 6], { low: [22.6, 27.4], h: 1.8 }); windows(B[3], [-5, 0, 5], { low: [27.4], h: 1.8 }); chimney(-19, -4, 35.6, 0.8, 0.45);
    const barnA = box(-15.6, -4, -21.8, -15), P = walls(barnA, 29.6); hip(k, SLATE, WALL, over(barnA, G), Y(29.6), Y(33.4), 0, 2.4); windows(P[2], [-3, 1.5], { low: [23, 26.6], h: 1.5 });
    const barn = box(-7, 30, -29, -19.4), Q = walls(barn, 27.8); hip(k, SLATE, WALL, over(barn, G), Y(27.8), Y(32.6), 3.4, 3.4); windows(Q[2], [-14, -10, -6, -2, 2, 6], { low: [22.2, 25.4], h: 1.5 }); for (const u of [-9, -1, 7]) k.slab(WOOD, Q[0], arched(u, 2.6, Y(20.8), Y(24.4)), 0, 0.12);
    // The wall with a railing on the east side of the court.
    { const c = box(29.6, 30.3, -18, 4.2); s.skin(WALL, [foot, Y(21.9)].map((z) => lift(c, z)), { cap: true }); for (let v = -17.8; v < 4; v += 0.5) s.bar(DARK, [29.95, Y(21.9), -v], [29.95, Y(23.4), -v], 0.05); s.bar(DARK, [29.95, Y(23.2), 17.8], [29.95, Y(23.2), -4], 0.07); }
    k.turn(8);
    return save(k, "chateau-du-fraysse", "Château du Fraysse", "w335780932", at, "The plan, walls, eaves, ridges and points of all roofs are measured from IGN's laser scan. The highest roof stands 15.9 m above the court, and two chimneys about a meter more. Windows, dormers, the brackets under the towers' roofs, chimneys, the arched way, the railing and colors are estimated from two openly licensed photos on Wikimedia Commons, from the north and the southeast. The west and south wings hide from them, so their walls are plain guesses.", { replaces: ["w335785120", "w335786308", "w335787105"], hollow: true });
  },

  /** A small dark church with a wall for its two bells, and the old wing that joins it on the north. */
  async villedieu() {
    const at = [45.136785, 1.273908], k = masonry(), { s } = k, Y = levels(at), foot = Y(3), WALL = "ashlar #8b7f6c", TRIM = "stone #a99a80", GRAY = "slate #5a5c5e";
    const walls = (b, top) => { const f = sides(b); f.forEach((g) => k.pane(WALL, g, -g.long / 2, g.long / 2, foot, Y(top), 0)); return f; }, over = (b, by = 0.35) => [b[0][0] - by, b[1][0] + by, b[0][1] - by, b[2][1] + by];
    const nave = box(-12.4, 5.6, -1.2, 6.1), N = walls(nave, 11.7); hip(k, GRAY, WALL, over(nave, 0.3), Y(11.7), Y(15.6), 0, 0, 2.3); for (const u of [-4, 3]) lancet(k, N[0], u, 0.7, Y(7.2), Y(9.7), { trim: TRIM, bars: 0 }); lancet(k, N[2], 4.5, 0.7, Y(9), Y(11), { trim: TRIM, bars: 0 });
    const choir = box(5.6, 10.3, -2.1, 5.1), C = walls(choir, 10.2); hip(k, GRAY, WALL, over(choir, 0.25), Y(10.2), Y(12.7), 0, 0, 1.6); lancet(k, C[0], 0, 0.7, Y(6.4), Y(8.8), { trim: TRIM, bars: 0 });
    { const b = box(-2.8, 4.8, -4.6, -1.2), f = walls(b, 9), l = Y(9), h = Y(11.4); s.quad(GRAY, [-3, l - 0.1, 4.9], [5, l - 0.1, 4.9], [5, h, 1.2], [-3, h, 1.2]); s.tri(WALL, [-2.8, l, 1.2], [-2.8, l, 4.6], [-2.8, h, 1.2]); s.tri(WALL, [4.8, l, 4.6], [4.8, l, 1.2], [4.8, h, 1.2]); casement(k, f[0], 0, 0.8, Y(6.6), Y(7.8), { trim: TRIM }); }
    // The wing on the north, once a house of the order that owned the village.
    const wing = box(-1.6, 6.2, 5.6, 22.6), W = walls(wing, 12.7); hipNorth(k, GRAY, WALL, over(wing, 0.35), Y(12.7), Y(16.1), 0, 4.2, 2.2); for (const [f, us] of [[W[3], [-5.5, -1.5, 2.5]], [W[1], [-5, -1, 3, 6.5]]]) for (const u of us) casement(k, f, u, 0.9, Y(10), Y(11.4), { trim: TRIM }); casement(k, W[2], 0, 0.9, Y(10), Y(11.4), { trim: TRIM });
    // The wall with the bells: its door, a round window over it, and a sloping top.
    const front = box(-13.9, -12.1, -0.8, 5.6), F = sides(front)[3], half = F.long / 2, line = [[-half, foot], [half, foot], [half, Y(18.1)], [-half, Y(19)]], bells = [[-0.95, 1.05, 15.1, 17.7], [1.15, 1.05, 15.1, 17.4]];
    pierced(k, WALL, F, line, bells.map(([u, w, a, b]) => arched(u, w, Y(a), Y(b))), -1.8, 0); s.bar(GRAY, F.at(-half - 0.2, Y(19.12), -0.9), F.at(half + 0.2, Y(18.2), -0.9), 2.1, 0.2);
    for (const [u, w, , b] of bells) { const c = F.at(u, 0, -0.9), y = Y(b) - 0.95; k.turned("copper #5f5a45", c[0], -c[2], [[0.36, y - 0.62], [0.27, y - 0.4], [0.2, y - 0.12], [0.05, y]], 12); s.bar(DARK, F.at(u - w / 2, y + 0.05, -0.9), F.at(u + w / 2, y + 0.05, -0.9), 0.14); }
    for (const e of [-1, 1]) { const [a, b] = e < 0 ? [-half - 0.6, -half + 0.35] : [half - 0.35, half + 0.6]; k.block(WALL, F, a, b, foot, Y(10.6), -1.8, 0.75); k.block(WALL, F, a, b, Y(10.6), Y(14.2), -1.8, 0.45); k.block(GRAY, F, a - 0.08, b + 0.08, Y(10.55), Y(10.75), 0, 0.85); s.bar(GRAY, F.at((a + b) / 2, Y(14.15), 0.55), F.at((a + b) / 2, Y(15.1), -0.6), 1.1, 0.16); }
    for (const [w, y0, y1, m] of [[2.1, 6, 9, WOOD], [1, 10.8, 12.9, DARK]]) { const point = w > 2 ? 0.62 : 0.5; for (let i = 2; i >= 0; i--) k.slab(i % 2 ? WALL : TRIM, F, arched(0, w + (i + 1) * 0.36, Y(y0), Y(y1) + (i + 1) * 0.18, (w + (i + 1) * 0.36) * point), 0, 0.2 - i * 0.05); k.slab(m, F, arched(0, w, Y(y0), Y(y1), w * point), 0, 0.23); }
    k.block(TRIM, F, -half + 0.35, half - 0.35, Y(10.2), Y(10.4), 0, 0.15);
    k.turn(-27);
    return save(k, "eglise-de-la-villedieu", "Église Notre-Dame-de-l'Assomption de La Villedieu", "w335780783", at, "The plan, walls, roofs and the wall with the bells are measured from IGN's laser scan. That wall's top is 12.5 m above the square in front. The door, windows, bells, buttresses and colors are estimated from two openly licensed photos of the west front on Wikimedia Commons. Windows on the other sides are guesses. The village's town hall at the eastern end stays the map's own building.", { replaces: ["w335785535"] });
  },
};
/** A carved door: round steps in the wall, a tall pointed hood and a slim pinnacle on each side. */
function portal(k, f, u, y, w, tall, pointed = false) {
  const { s } = k; k.pane(WOOD, f, u - w / 2 + 0.1, u + w / 2 - 0.1, y, y + tall - w * 0.3, 0.05); k.pane(DARK, f, u - 0.03, u + 0.03, y, y + tall - w * 0.35, 0.08);
  for (let i = 0; i < 4; i++) { const g = i * 0.24, l = [...arched(u, w + g * 2, y, y + tall + g, (w / 2 + g) * (pointed ? 1.3 : 1.05))].slice(1); for (let j = 0; j + 1 < l.length; j++) s.bar(i % 2 ? PALE : STONE, f.at(...l[j], 0.08 + i * 0.09), f.at(...l[j + 1], 0.08 + i * 0.09), 0.25, 0.25); s.bar(i % 2 ? PALE : STONE, f.at(u - w / 2 - g, y, 0.08 + i * 0.09), f.at(u - w / 2 - g, y + tall - w * 0.5, 0.08 + i * 0.09), 0.25, 0.25); }
  k.pane(PALE, f, u - w / 2, u + w / 2, y + tall - w * 0.42, y + tall - w * 0.3, 0.12);
  const g = w / 2 + 1.05, top = y + tall + w * 0.95; for (const e of [-1, 1]) { s.bar(PALE, f.at(u + e * g, y + tall - 0.4, 0.3), f.at(u + e * 0.35, y + tall + w * 0.5, 0.3), 0.2, 0.2); s.bar(PALE, f.at(u + e * 0.35, y + tall + w * 0.5, 0.3), f.at(u, top, 0.3), 0.2, 0.2); k.block(PALE, f, u + e * (g + 0.35) - 0.2, u + e * (g + 0.35) + 0.2, y, y + tall + 0.6, 0, 0.4); const c = f.at(u + e * (g + 0.35), 0, 0.2); k.square(PALE, c[0], -c[2], [[0.26, y + tall + 0.6], [0.22, y + tall + 0.8], [0.02, y + tall + 2.4]]); }
  const c = f.at(u, 0, 0.3); k.square(PALE, c[0], -c[2], [[0.1, top - 0.1], [0.34, top + 0.35], [0.12, top + 0.6], [0.24, top + 0.85], [0.02, top + 1.2]]);
}

fs.mkdirSync(folder, { recursive: true });
for (const [name, make] of Object.entries(draw)) if (!only || only === name) await make();
