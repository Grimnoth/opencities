// Draws Bordeaux's landmarks: the palaces of Place de la Bourse, the cathedral and its Pey-Berland tower, the Grand Théâtre, Saint-Michel and its spire, Saint-Pierre, the Pont de pierre, the Girondins column and Porte Cailhau.
//   node site/scripts/art/bordeaux.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as theatre, it does only that one. Run all of it again after "npm run new", which takes the models off the map.
// Heights and the shapes of roofs are measured from IGN's LiDAR HD surface model of September 2023 (Licence Ouverte 2.0). bordeaux.json holds the outlines, from OpenStreetMap (ODbL). Windows, ornaments and colors are estimated from openly licensed photos.
import fs from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry as plainMasonry, sides } from "./masonry.mjs";

const folder = process.argv[2]; if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/fr/bordeaux", import.meta.url).pathname, read = (f) => JSON.parse(fs.readFileSync(PLACE + "/" + f + ".json", "utf8"));
const only = process.argv[3], G = JSON.parse(fs.readFileSync(new URL("bordeaux.json", import.meta.url))), { PI, cos, sin, hypot, abs, sign, min, max, sqrt, round: near } = Math, K = 111320;
const { center } = read("place"), { hills } = read("scene");
/** The shared tools, with bars whose faces point outward. The shared ones point inward, so they catch the light on the wrong side. */
function masonry() {
  const k = plainMasonry(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return k;
}
/** Meters east and north of a spot, and the other way around. */
const from = ([la, lo]) => ([a, b]) => [(b - lo) * K * cos((la * PI) / 180), (a - la) * K];
const spot = ([la, lo], [x, y]) => [+(la + y / K).toFixed(6), +(lo + x / (K * cos((la * PI) / 180))).toFixed(6)];
/** The height above the sea that the map gives a spot. */
const sea = (at) => { const [x, y] = from(center)(at); return groundFrom(hills)([x * 2, y * 2]) + hills.low; };
const spin = (p, degrees) => { const c = cos((degrees * PI) / 180), s = sin((degrees * PI) / 180); return p.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
/** An outline in its own axes, counterclockwise, keeping only corners more than `off` meters away from a straight line. */
function plain(ring, at, turn, off) {
  const p = spin(ring.map(from(at)), -turn), far = ([x, y], [a, b], [c, d]) => { const l = hypot(c - a, d - b) || 1; return abs((x - a) * (d - b) - (y - b) * (c - a)) / l; };
  const cut = (list) => { if (list.length < 3) return list; let most = 0, k = 0; list.forEach((q, i) => { const d = far(q, list[0], list.at(-1)); if (i && i < list.length - 1 && d > most) [most, k] = [d, i]; }); return most > off ? [...cut(list.slice(0, k + 1)).slice(0, -1), ...cut(list.slice(k))] : [list[0], list.at(-1)]; };
  let a = 0, b = 0, long = 0; p.forEach((q, i) => p.forEach((r, j) => { const d = hypot(q[0] - r[0], q[1] - r[1]); if (i < j && d > long) [a, b, long] = [i, j, d]; }));
  const out = [...cut(p.slice(a, b + 1)).slice(0, -1), ...cut([...p.slice(b), ...p.slice(0, a + 1)]).slice(0, -1)];
  return out.reduce((t, q, i) => { const r = out[(i + 1) % out.length]; return t + q[0] * r[1] - q[1] * r[0]; }, 0) > 0 ? out : out.reverse();
}
const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd";
async function save(k, id, name, building, at, notes, o = {}) {
  notes = "Drawn in code by site/scripts/art/bordeaux.mjs. " + notes;
  if (notes.length > 600) throw new Error(id + ": the notes have " + notes.length + " characters");
  const file = folder + "/" + id + ".glb";
  fs.writeFileSync(file, k.save());
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, name, building, at, by: "armandParser", credit: "IGN, LiDAR HD surface model", source: SCAN, license: "CC-BY-4.0", ...o, notes }, console.log);
}
const GLASS = "glass #3d464c", SASH = "paint #d9d5c8", STONE = "ashlar #d3c09b", TRIM = "stone #dccba8", SLATE = "slate #6c6963", TILE = "tile #ab7a60", DARK = "paint #37322d", LEAD = "lead #8f959a";
/** A window: dark glass with thin pale bars. */
const sash = (k, f, across, down, bar = 0.06) => (h, d) => {
  k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1 - 0.02, d);
  const w = h.u1 - h.u0, t = h.y1 - h.y0, line = (a, b, c, e) => k.pane(SASH, f, a, b, c, e, d + 0.03), top = h.arch ? h.y1 - w / 2 : h.y1;
  line(h.u0, h.u0 + 0.09, h.y0, top); line(h.u1 - 0.09, h.u1, h.y0, top); line(h.u0, h.u1, h.y0, h.y0 + 0.12); line(h.u0, h.u1, top - 0.09, top);
  for (let i = 1; i < across; i++) line(h.u0 + (w * i) / across - bar / 2, h.u0 + (w * i) / across + bar / 2, h.y0, h.arch ? top + w * 0.3 : top);
  for (let j = 1; j < down; j++) line(h.u0, h.u1, h.y0 + (t * j) / down - bar / 2, h.y0 + (t * j) / down + bar / 2);
};
const hole = (u, w, y0, y1, o) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, ...o });
/** A row of balusters between solid piers, with a rail on top. */
function balusters(k, m, f, u0, u1, y0, y1, d, pitch = 4) {
  const n = max(1, near((u1 - u0) / pitch)), w = (u1 - u0) / n;
  k.block(m, f, u0, u1, y0, y0 + 0.18, d - 0.4, d); k.block(m, f, u0, u1, y1 - 0.2, y1, d - 0.44, d + 0.04);
  for (let i = 0; i < n; i++) { const a = u0 + w * i; k.block(m, f, a, a + 0.38, y0 + 0.18, y1 - 0.2, d - 0.4, d); k.block(m, f, a + w - 0.38, a + w, y0 + 0.18, y1 - 0.2, d - 0.4, d); if (w > 1.4) k.row(m, f, a + 0.45, a + w - 0.45, 0.42, 0.2, y0 + 0.18, y1 - 0.2, d - 0.3, d - 0.1); }
}
/** How far a spot lies from the nearest edge of an outline. */
const awayFrom = (plan, [x, y]) => plan.reduce((least, [a, b], i) => { const [c, d] = plan[(i + 1) % plan.length], u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return min(least, hypot(x - a - u * t, y - b - v * t)); }, Infinity);
/** An outline moved inward by `d` meters. A corner stops where it reaches the middle of a narrow wing, so nothing folds over. The third number is how far each corner came. */
const inward = (plan, d) => { const one = grow(plan, -0.1); return plan.map(([x, y], i) => { const [u, v] = [(one[i][0] - x) * 10, (one[i][1] - y) * 10]; let t = 0; while (t + 0.1 <= d + 1e-6 && awayFrom(plan, [x + u * (t + 0.1), y + v * (t + 0.1)]) >= (t + 0.1) * 0.96) t += 0.1; return [x + u * t, y + v * t, t]; }); };
/** Opens a palace's courtyard to the side where only a thin wall closes it, so its outline is one line. */
function openYard(plan, yard) {
  let best = [Infinity]; yard.forEach((_, j) => plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length], p = yard[j], q = yard[(j + 1) % yard.length], far = max(awayFrom([a, b], p), awayFrom([a, b], q)) - hypot(p[0] - q[0], p[1] - q[1]) * 0.3; if (far < best[0]) best = [far, i, j]; }));
  const [, i, j] = best, foot = (p) => { const a = plan[i], b = plan[(i + 1) % plan.length], u = b[0] - a[0], v = b[1] - a[1], t = ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v); return [a[0] + u * t, a[1] + v * t]; };
  // The yard runs the other way around, from the end of its thin side to the start of it.
  const way = Array.from({ length: yard.length }, (_, n) => yard[(j - n + yard.length) % yard.length]);
  return [...plan.slice(0, i + 1), foot(way[0]), ...way, foot(way.at(-1)), ...plan.slice(i + 1)];
}
/** Closes a roof over corners of different heights. */
function cap(k, m, all) { const v = (l) => l.map(([x, , z]) => new Vector2(x, -z)); for (const t of ShapeUtils.triangulateShape(v(all), [])) { const [a, b, c] = t.map((i) => all[i]), left = (b[0] - a[0]) * (a[2] - c[2]) - (a[2] - b[2]) * (c[0] - a[0]) > 0; k.s.tri(m, ...(left ? [a, b, c] : [a, c, b])); } }
/** A standing figure. */
const figure = (k, m, x, n, y, tall) => k.turned(m, x, n, [[0.17, 0], [0.19, 0.12], [0.15, 0.4], [0.18, 0.62], [0.17, 0.76], [0.06, 0.84], [0.075, 0.9], [0.06, 0.97], [0.01, 1]].map(([r, h]) => [r * tall, y + h * tall]), 9);
/** A round column with a base and a leafy capital. */
function column(k, m, x, n, y0, y1, r) { k.square(m, x, n, [[r * 1.35, y0], [r * 1.35, y0 + r * 0.5]]); k.turned(m, x, n, [[r * 1.3, y0 + r * 0.5], [r * 1.3, y0 + r * 0.75], [r * 1.05, y0 + r], [r, y0 + r * 1.2], [r * 0.99, y0 + (y1 - y0) * 0.4], [r * 0.86, y1 - r * 2.4], [r * 0.95, y1 - r * 2.3], [r * 0.9, y1 - r * 2.1], [r * 1.12, y1 - r * 1.1], [r * 1.3, y1 - r * 0.35]], 18); k.square(m, x, n, [[r * 1.28, y1 - r * 0.35], [r * 1.28, y1]]); }

/* ---- Gothic pieces ---- */
/** A pointed window with a stone frame and thin uprights. */
function lancet(k, f, u, w, y0, y1, { d = 0, trim = TRIM, bars = near(w / 0.75) - 1 } = {}) {
  const r = w / 2, pts = (g) => [[u - r - g, y0 - g], [u + r + g, y0 - g], [u + r + g, y1 - w], [u + r * 0.74 + g * 0.8, y1 - w * 0.45], [u, y1 + g], [u - r * 0.74 - g * 0.8, y1 - w * 0.45], [u - r - g, y1 - w]];
  k.slab(trim, f, pts(0.24), d, d + 0.16); k.slab(GLASS, f, pts(0), d, d + 0.18);
  for (let i = 1; i <= bars; i++) { const x = u - r + (w * i) / (bars + 1); k.pane(trim, f, x - 0.06, x + 0.06, y0, y1 - w * 0.75, d + 0.24); }
  if (w > 1.6) k.hoop(trim, f, [u, y1 - w * 0.72], [[w * 0.27, d + 0.2], [w * 0.27, d + 0.26], [w * 0.2, d + 0.26]], 14);
}
/** A slim stone point with a square foot. */
const pinnacle = (k, m, x, n, r, y0, y1, tip, turn = 0) => { k.square(m, x, n, [[r, y0], [r, y1], [r * 1.25, y1 + r * 0.2], [r * 1.25, y1 + r * 0.5], [r * 0.8, y1 + r * 0.6], [r * 0.42, y1 + (tip - y1) * 0.55], [r * 0.5, y1 + (tip - y1) * 0.58], [0.02, tip]], turn); };
/** Two slopes over a hall, along u or along v. */
function ridge(k, roof, wall, x0, x1, y0, y1, low, high, way = "u", ends = [true, true]) {
  const s = k.s, mid = way === "u" ? (y0 + y1) / 2 : (x0 + x1) / 2;
  const a = way === "u" ? [[x0, low, -y0], [x1, low, -y0], [x1, high, -mid], [x0, high, -mid]] : [[x1, low, -y0], [x1, low, -y1], [mid, high, -y1], [mid, high, -y0]], b = way === "u" ? [[x1, low, -y1], [x0, low, -y1], [x0, high, -mid], [x1, high, -mid]] : [[x0, low, -y1], [x0, low, -y0], [mid, high, -y0], [mid, high, -y1]];
  s.quad(roof, ...a); s.quad(roof, ...b); if (ends[0]) s.tri(wall, b[1], a[0], a[3]); if (ends[1]) s.tri(wall, a[1], b[0], a[2]);
}
/** A leaning stone bar from a buttress up to a wall, with a thin one above it. */
const flyer = (k, m, [x0, n0, y0], [x1, n1, y1]) => { k.s.bar(m, [x0, y0, -n0], [x1, y1, -n1], 0.55, 0.8); k.s.bar(m, [x0, y0 - 2.2, -n0], [x1, y1 - 1.1, -n1], 0.5, 0.45); };
/** A pierced spire with a rough edge, from [radius, height] steps. */
function spire(k, m, x, n, steps, many = 8) {
  k.turned(m, x, n, steps, many);
  const [r0, y0] = steps[0], [r1, y1] = steps.at(-1), rows = near((y1 - y0) / 1.7);
  for (let i = 1; i < rows; i++) { const t = i / rows, y = y0 + (y1 - y0) * t; let r = r1; for (let j = 0; j + 1 < steps.length; j++) if (y >= steps[j][1] && y <= steps[j + 1][1]) r = steps[j][0] + ((steps[j + 1][0] - steps[j][0]) * (y - steps[j][1])) / (steps[j + 1][1] - steps[j][1] || 1); if (r < 0.25) continue; for (let e = 0; e < many; e++) { const a = (e / many) * 2 * PI; k.square(m, x + r * cos(a), n + r * sin(a), [[0.16, y - 0.2], [0.24, y + 0.1], [0.03, y + 0.42]], (a * 180) / PI); } if (i % 2 && r > 0.8) for (let e = 0; e < many; e++) { const a = ((e + 0.5) / many) * 2 * PI, q = r * cos(PI / many) + 0.03, f = { at: (u, h, d = 0) => [x + (q + d) * cos(a) - u * sin(a), h, -(n + (q + d) * sin(a) + u * cos(a))] }; k.pane(DARK, f, -r * 0.16, r * 0.16, y - 0.35, y + 0.45, 0); } }
}

const draw = {
  /** Twelve tall columns with statues above, arcades along both sides, and the high roof over the hall and stage. */
  async theatre() {
    const at = [44.84258, -0.57364], turn = 7.58, g = sea(at), k = masonry(), { s } = k, Y = (z) => z - g, WALL = "ashlar #cdba96", PALE = "stone #d8c8a7", ROOF = "slate #6f6a66";
    const V = 23.2, E = 40.6, W = -35.3, body = [[W, -V], [E, -V], [E, -9.3], [36.4, -9.3], [36.4, 8.9], [E, 8.9], [E, V], [W, V]];
    for (const f of sides(body)) {
      const h = f.long / 2, west = f.out[0] < -0.7 && f.long > 40, long = f.long > 60, n = west ? 11 : max(1, near(f.long / 4.1)), w = f.long / n, holes = [];
      for (let i = 0; i < n; i++) {
        const u = -h + w * (i + 0.5); if (w < 2.6) continue;
        holes.push(hole(u, long ? 2.3 : 2, Y(west ? 12.3 : 9.6), Y(17.6), { deep: long ? 1.1 : 0.4, arch: true, fill: (q, d) => (long ? (k.pane("paint #574c3f", f, q.u0, q.u1, q.y0, q.y1 - 0.02, d), k.pane(GLASS, f, u - 0.75, u + 0.75, q.y0, q.y1 - 1.2, d + 0.03)) : sash(k, f, 3, 4)(q, d)) }));
        holes.push(hole(u, 1.45, Y(19.9), Y(23.4), { deep: 0.35, fill: sash(k, f, 2, 4) }));
        k.block(PALE, f, u - 1.05, u + 1.05, Y(18.5), Y(18.75), 0, 0.4); k.row(PALE, f, u - 0.95, u + 0.95, 0.3, 0.15, Y(18.75), Y(19.6), 0.12, 0.28); k.block(PALE, f, u - 1.05, u + 1.05, Y(19.6), Y(19.8), 0, 0.42); k.block(PALE, f, u - 1, u + 1, Y(23.55), Y(23.8), 0, 0.22);
      }
      k.wall(WALL, f, -h, h, Y(4), Y(26.4), 0, holes);
      // Flat columns the full height of the wall, with leafy tops.
      if (w >= 2.6) for (let i = 0; i <= n; i++) { const u = min(h - 0.55, max(-h + 0.55, -h + w * i)); k.block(PALE, f, u - 0.75, u + 0.75, Y(4), Y(13.6), 0, 0.42); k.block(WALL, f, u - 0.55, u + 0.55, Y(13.6), Y(24.9), 0, 0.28); k.slab(PALE, f, [[u - 0.55, Y(24.9)], [u + 0.55, Y(24.9)], [u + 0.85, Y(26.3)], [u - 0.85, Y(26.3)]], 0, 0.42); }
    }
    // The open front: steps, twelve columns and the ceiling behind them.
    const FX = -39.7, front = box(-41.1, W + 0.1, -V, V), whole = [[-41.1, -V], ...body.slice(1, 7), [-41.1, V]];
    for (let i = 0; i < 6; i++) s.box("stone #b9ad97", -38.6 - (6 - i) * 0.19, 0, 7 + (6 - i) * 0.38, 2 * V + 0.6 + (6 - i) * 0.5, -3, Y(11.2 + i * 0.2));
    for (let i = 0; i < 12; i++) { const n = -V + 1.45 + ((2 * V - 2.9) * i) / 11; s.box(PALE, FX, -n, 2.1, 2.1, Y(11.5), Y(13.5)); column(k, PALE, FX, n, Y(13.5), Y(26.3), 0.8); }
    k.lid(PALE, front, Y(26.35), true);
    k.ledge(PALE, whole, [[-0.15, Y(26.3)], [-0.15, Y(27)], [-0.05, Y(27.05)], [-0.05, Y(28.2)], [0.25, Y(28.35)], [0.3, Y(28.6)], [1, Y(28.8)], [1.1, Y(29.25)], [-0.3, Y(29.35)]]); k.lid(LEAD, whole, Y(29.34));
    for (const f of sides(whole)) { if (f.long < 6) continue; k.row(PALE, f, -f.long / 2, f.long / 2, 0.85, 0.34, Y(28.36), Y(28.78), 0, 0.85); balusters(k, PALE, f, -f.long / 2, f.long / 2, Y(29.35), Y(30.55), -0.2); }
    for (let i = 0; i < 12; i++) figure(k, "stone #c9c0ac", -41.5, -V + 1.2 + ((2 * V - 2.4) * i) / 11, Y(30.55), 2.35);
    k.hoop(PALE, sides(whole).find((f) => f.out[0] < -0.7), [0, Y(27.7)], [[0.9, 0], [0.9, 0.35], [0.05, 0.5]], 20);
    // The attic, its shallow roof around a low court, and the flagpole.
    const attic = box(-37.4, -1.5, -19.6, 19.6), back = box(-1.5, 36, -19.4, 19.4);
    for (const f of sides(attic)) { const n = near(f.long / 4), w = f.long / n; k.wall(WALL, f, -f.long / 2, f.long / 2, Y(29.3), Y(31.6), 0, Array.from({ length: n }, (_, i) => hole(-f.long / 2 + w * (i + 0.5), 1, Y(29.9), Y(31.2), { deep: 0.2, fill: sash(k, f, 2, 2) }))); if (f.out[0] < 0.5) balusters(k, PALE, f, -f.long / 2, f.long / 2, Y(31.75), Y(32.6), -0.1); }
    k.ledge(PALE, attic, [[0, Y(31.5)], [0.35, Y(31.65)], [0.35, Y(31.8)], [-0.6, Y(31.8)]]); k.ledge(ROOF, attic, [[-0.6, Y(31.8)], [-4.6, Y(33.6)], [-6.4, Y(33.3)], [-7.4, Y(30.9)]]); k.lid(LEAD, grow(attic, -7.4), Y(30.9));
    for (const x of [-22, -18, -14]) for (const n of [-7, 0, 7]) s.skin("glass #8d999c", [lift(box(x - 1.1, x + 1.1, n - 1.6, n + 1.6), Y(30.9)), lift(box(x - 0.9, x + 0.9, n - 0.2, n + 0.2), Y(32))]);
    k.ledge(WALL, back, [[0, Y(29.3)], [0, Y(30.6)]]); k.lid(LEAD, back, Y(30.6)); s.bar("paint #e8e6df", [-38.6, Y(29.3), 0], [-38.6, Y(41), 0], 0.16);
    // The high roof: round toward the front, square at the back, with a gable before it.
    const hall = (b, e, w, y) => [[e, y, b], [e, y, -b], [6, y, -b], ...Array.from({ length: 13 }, (_, i) => { const a = PI / 2 + (PI * (i + 1)) / 14; return [6 + w * cos(a), y, -b * sin(a)]; }), [6, y, b]];
    s.skin(WALL, [[16.2, 34.3, 12, 30.5], [16.2, 34.3, 12, 34.4], [16.7, 34.8, 12.5, 34.6], [16.7, 34.8, 12.5, 34.9]].map(([b, e, w, z]) => hall(b, e, w, Y(z))), { cap: false }); s.skin(ROOF, [[16.7, 34.8, 12.5, 34.9], [13, 32.6, 9.6, 37.2], [9, 30.4, 6.6, 40], [4.6, 28, 3.4, 42.6], [1.6, 26.4, 1.4, 43.4]].map(([b, e, w, z]) => hall(b, e, w, Y(z))));
    { const f = sides(box(-12.6, -3, -9.4, 9.4))[3], r = "slate #6f6a66"; k.pane(WALL, f, -9.4, 9.4, Y(30.8), Y(34.6), 0); k.slab(WALL, f, [[-9.4, Y(34.6)], [9.4, Y(34.6)], [0, Y(38.3)]], -0.6, 0); for (const e of [-1, 1]) s.bar(PALE, f.at(e * 9.9, Y(34.6), -0.2), f.at(0, Y(38.5), -0.2), 0.9, 0.4); k.hoop(DARK, f, [0, Y(36.2)], [[0.6, 0.05], [0.01, 0.05]], 16); ridge(k, r, WALL, -12.6, 4, -9.4, 9.4, Y(34.6), Y(38.3), "u", [false, false]); for (const e of [0, 2]) { const q = sides(box(-12.6, -1, -9.4, 9.4))[e]; k.pane(WALL, q, -5.8, 5.8, Y(30.8), Y(34.6), 0); } }
    k.turn(turn);
    return save(k, "grand-theatre", "Grand Théâtre", "w79734107", at, "The outline is from OpenStreetMap, and the terraces, roofs, court and stage house are measured from IGN's laser scan. Columns, statues, arcades, windows and colors are estimated from openly licensed photos of the front and sides on Wikimedia Commons. No clear photo of the back was found, so its windows copy the sides'.");
  },
  /** The palace of the Bourse north of the square, the pavilion in the middle, and the curved wing to the south. */
  async bourse() { return palaces("place-de-la-bourse", "Place de la Bourse", "w79758303", [44.84135, -0.5702], [
    { ring: "bourse", off: 0.9, tower: { at: [-4.6, 81.6], turn: 17, half: 8.8 }, gables: [[-3, 72], [4.5, 84]], hall: { at: [-29.5, 98], turn: 17, wide: 6.5, long: 11 } },
    { ring: "bourseMid", off: 1.4, thin: true, tower: { at: [-44.4, -3.5], turn: 16, half: 4.6 }, gables: [[-40, -1.6]] },
    { ring: "bourseWing", off: 0.8, thin: true },
  ], { replaces: ["w79758838", "w79758733"] }, "The outlines are from OpenStreetMap, and the height and slope of the roofs are measured from IGN's laser scan. The lanterns, about 11 m above the roofs, aren't in the scan. They, the windows, columns, balconies, dormers and colors are estimated from openly licensed photos of the square on Wikimedia Commons. The back and the courtyards copy the front, and the carved faces and coats of arms are left out."); },
  /** A plain nave, a transept with two tall spires to the north and two square towers to the south, and a high choir inside a ring of chapels. */
  async cathedral() {
    const at = [44.8377, -0.5775], turn = 7.8, g = sea(at), k = masonry(), { s } = k, Y = (z) => z - g, WALL = "ashlar #cfc0a2", NEW = "stone #dbceb2", ROOF = "slate #6b6760", c0 = Y(3), own = (p) => spin([p], -turn)[0];
    const wall = (f, top, o = {}) => { k.pane(o.wall ?? WALL, f, -f.long / 2, f.long / 2, c0, Y(top), 0); if (!o.n) return; const w = f.long / o.n; for (let i = 0; i < o.n; i++) lancet(k, f, -f.long / 2 + w * (i + 0.5), min(o.w, w * 0.6), Y(o.y0), Y(o.y1), { trim: NEW }); };
    const parapet = (plan, z, skip = []) => sides(plan).forEach((f, i) => { if (skip.includes(i)) return; k.mould(NEW, f, -f.long / 2, f.long / 2, [[0, Y(z - 0.5)], [0.35, Y(z - 0.2)], [0.35, Y(z)], [-0.3, Y(z)]]); k.block(NEW, f, -f.long / 2, f.long / 2, Y(z + 0.95), Y(z + 1.15), -0.2, 0.1); k.row(NEW, f, -f.long / 2, f.long / 2, 0.8, 0.28, Y(z), Y(z + 0.95), -0.15, 0.05); });
    // The nave: a lower western half and a higher eastern one.
    const west = box(-82.9, -63.5, -11.6, 12.4), east = box(-63.5, -26, -12.2, 12.8);
    sides(west).forEach((f, i) => { if (i === 0 || i === 2) { wall(f, 33.2, { n: 2, w: 2.2, y0: 20, y1: 29 }); for (const u of [-9.3, 0]) { k.block(WALL, f, u - 0.9, u + 0.9, c0, Y(26), 0, 1.6); k.slab(WALL, f, [[u - 0.9, Y(26)], [u + 0.9, Y(26)], [u + 0.9, Y(29)], [u - 0.9, Y(29)]], 0, 0.7); } } });
    ridge(k, ROOF, WALL, -82.4, -63.5, -11.9, 12.7, Y(33.2), Y(37.6), "u", [false, false]); sides(east).forEach((f, i) => { if (i % 2 === 0) { wall(f, 37.8, { n: 4, w: 3, y0: 25, y1: 35 }); for (let j = 0; j <= 4; j++) { const u = -f.long / 2 + (f.long / 4) * j; k.block(WALL, f, u - 0.6, u + 0.6, c0, Y(35), 0, 0.9); } } }); ridge(k, ROOF, WALL, -63.5, -25, -12.4, 13, Y(37.8), Y(41.5), "u", [true, false]); parapet(east, 37.8, [1, 3]);
    { const f = sides(west)[3], h = f.long / 2; k.slab(WALL, f, [[-h, c0], [h, c0], [h, Y(34.6)], [h - 3, Y(34.6)], [0, Y(38.4)], [-h + 3, Y(34.6)], [-h, Y(34.6)]], -0.7, 0); for (const [u, w, a, b] of [[-2.9, 1.5, 21.8, 28.2], [0, 1.7, 21.8, 29.6], [2.9, 1.5, 21.8, 28.2]]) { k.pane(DARK, f, u - w / 2, u + w / 2, Y(a), Y(b - w / 2), 0.03); k.hoop(DARK, f, [u, Y(b - w / 2)], [[w / 2, 0.03], [0.01, 0.03]], 16, 0, 0.5); k.hoop(NEW, f, [u, Y(b - w / 2)], [[w / 2 + 0.25, 0], [w / 2 + 0.25, 0.12], [w / 2, 0.12]], 16, 0, 0.5); } for (const u of [-11, -5.4, 5.4, 9.4]) { k.block(WALL, f, u - 0.75, u + 0.75, c0, Y(25.5), 0, 0.7); k.slab(WALL, f, [[u - 0.85, Y(25.5)], [u + 0.85, Y(25.5)], [u + 0.85, Y(26.7)], [u - 0.85, Y(26.7)]], 0, 0.45); } k.block(NEW, f, -h, h, Y(21.2), Y(21.5), 0, 0.15); k.pane("paint #3a2f28", f, -1.7, 1.7, Y(8.8), Y(14), 0.04); k.block(NEW, f, -2.1, 2.1, Y(14), Y(14.4), 0, 0.25); const [x, , z] = f.at(0, 0, -0.3); s.bar(NEW, [x, Y(38.2), z], [x, Y(40.2), z], 0.2); s.bar(NEW, [x, Y(39.5), z - 0.6], [x, Y(39.5), z + 0.6], 0.18); }
    // Buttresses north of the nave, chapels, and the low sacristy to the south.
    for (const u of [-50.8, -38.6]) { k.square(WALL, u, 18.5, [[1.5, c0], [1.5, Y(27)]]); pinnacle(k, NEW, u, 18.5, 1, Y(26.5), Y(28.5), Y(34)); flyer(k, WALL, [u, 17, Y(27)], [u, 12.6, Y(33)]); }
    { const p = box(-45, -30, 12.6, 21.4); sides(p).forEach((f, i) => { if (i) wall(f, 23.4, { n: i === 2 ? 3 : 1, w: 2.6, y0: 12, y1: 20.5 }); }); k.lid(TILE, p, Y(23.4)); parapet(p, 23.4, [0]); }
    for (const [a, b, m, n, z, r] of [[-82, -73.5, -33, -21, 14.6, 17], [-73, -62, -35.5, -13, 14.5, 18.4], [-61.5, -51, -35.5, -13, 14.5, 18.4], [-50.5, -42, -34, -12.5, 14.5, 18]]) { const p = box(a, b, m, n); sides(p).forEach((f, i) => wall(f, z, i === 2 ? {} : { n: max(1, near(f.long / 5)), w: 1.5, y0: 10.2, y1: 13.6 })); ridge(k, ROOF, WALL, a, b, m, n, Y(z), Y(r), "v"); }
    // The transept, with a door and a round window at each end.
    const cross = box(-22.6, -11.4, -22.4, 24); sides(box(-25.6, -9.4, -22, 23)).forEach((f, i) => { if (i % 2) wall(f, 39.5); }); ridge(k, ROOF, WALL, -26, -9, -22.4, 24, Y(39.5), Y(43.4), "v");
    for (const i of [0, 2]) { const f = sides(cross)[i], h = f.long / 2; k.pane(WALL, f, -h, h, c0, Y(39.5), 0); k.slab(NEW, f, [[-3.5, c0], [3.5, c0], [3.5, Y(14)], [2.4, Y(17)], [0, Y(18.8)], [-2.4, Y(17)], [-3.5, Y(14)]], 0, 0.5); k.slab(DARK, f, [[-2.1, c0], [2.1, c0], [2.1, Y(13)], [1.4, Y(15.2)], [0, Y(16.4)], [-1.4, Y(15.2)], [-2.1, Y(13)]], 0, 0.55); for (const u of [-3, -1, 1, 3]) lancet(k, f, u, 1.4, Y(21), Y(26.4), { trim: NEW, bars: 0 }); k.hoop(NEW, f, [0, Y(32.6)], [[4.1, 0], [4.1, 0.45], [3.5, 0.45], [3.4, 0.1]], 32); k.hoop(GLASS, f, [0, Y(32.6)], [[3.45, 0.12], [0.01, 0.12]], 32); for (let j = 0; j < 12; j++) { const a = (j * PI) / 6; s.bar(NEW, f.at(0.7 * cos(a), Y(32.6) + 0.7 * sin(a), 0.2), f.at(3.5 * cos(a), Y(32.6) + 3.5 * sin(a), 0.2), 0.16); } k.hoop(NEW, f, [0, Y(32.6)], [[0.85, 0.2], [0.85, 0.3], [0.5, 0.3]], 16); balusters(k, NEW, f, -h, h, Y(19.4), Y(20.4), 0.3, 2.8); balusters(k, NEW, f, -h, h, Y(38.6), Y(39.8), 0.3, 2.8); }
    // Two spires to the north, two square towers to the south.
    for (const [x, n] of [[-25.1, 19.3], [-8.2, 19.2]]) { const p = box(x - 4, x + 4, n - 4, n + 4); for (const f of sides(p)) { wall(f, 50.6); for (const u of [-3.7, 3.7]) { k.block(WALL, f, u - 0.6, u + 0.6, c0, Y(30), 0, 1.1); k.block(WALL, f, u - 0.5, u + 0.5, Y(30), Y(49), 0, 0.6); } for (const u of [-2, -0.7, 0.7, 2]) lancet(k, f, u, 0.95, Y(38), Y(48.6), { trim: NEW, bars: 0 }); lancet(k, f, 0, 2.6, Y(24), Y(34), { trim: NEW }); for (const z of [21.5, 36.4]) k.mould(NEW, f, -4, 4, [[0, Y(z)], [0.3, Y(z + 0.15)], [0.3, Y(z + 0.45)], [0, Y(z + 0.6)]]); } parapet(p, 50.6); k.lid(WALL, p, Y(50.6)); spire(k, WALL, x, n, [[3.35, Y(50.5)], [3.05, Y(55)], [2.65, Y(60)], [2.25, Y(65)], [1.85, Y(70)], [1.45, Y(75)], [1.1, Y(80)], [0.65, Y(85)], [0.2, Y(88.6)], [0.42, Y(88.9)], [0.05, Y(89.6)]]); for (const a of [-1, 1]) for (const b of [-1, 1]) { pinnacle(k, NEW, x + a * 3.6, n + b * 3.6, 0.6, Y(50), Y(54.5), Y(60.5)); } }
    for (const [x, n] of [[-24.8, -18.4], [-9.4, -18.2]]) { const p = box(x - 4.2, x + 4.2, n - 4.4, n + 4.4); for (const f of sides(p)) { wall(f, 45); lancet(k, f, 0, 3.6, Y(23), Y(32.6), { trim: NEW }); for (const u of [-1.5, 1.5]) lancet(k, f, u, 1.8, Y(35.4), Y(42.6), { trim: NEW }); for (const u of [-3.8, 3.8]) { k.block(WALL, f, u - 0.6, u + 0.6, c0, Y(28), 0, 1.3); k.block(WALL, f, u - 0.5, u + 0.5, Y(28), Y(44.4), 0, 0.65); } for (const z of [20.6, 33.8]) k.mould(NEW, f, -4.2, 4.2, [[0, Y(z)], [0.3, Y(z + 0.15)], [0.3, Y(z + 0.45)], [0, Y(z + 0.6)]]); } k.lid(LEAD, p, Y(45)); parapet(p, 45); }
    // The high choir, rounded to the east.
    const [cx, r] = [19.6, 7.7], apse = Array.from({ length: 6 }, (_, i) => { const a = -PI / 2 + (PI * i) / 5; return [cx + r * cos(a), 0.2 + r * sin(a)]; }), choir = [[-9.4, 0.2 - r], ...apse, [-9.4, 0.2 + r]];
    for (const f of sides(choir)) { if (f.out[0] < -0.7) continue; const n = max(1, near(f.long / 5.8)); wall(f, 38.8, { n, w: 2.9, y0: 27.6, y1: 37, wall: NEW }); } parapet(choir, 38.8, [7]);
    for (let i = 0; i < choir.length; i++) { const a = choir[i], b = choir[(i + 1) % choir.length]; if (a[0] < -9 && b[0] < -9) continue; const top = (p) => [min(max(p[0], -9.4), cx), Y(43.4), -0.2], q = [[a[0], Y(38.8), -a[1]], [b[0], Y(38.8), -b[1]]], [t, v] = [top(a), top(b)]; if (hypot(t[0] - v[0]) < 0.05) s.tri(ROOF, ...q, t); else s.quad(ROOF, ...q, v, t); }
    // The ring of chapels, under tiles, with a tall window between every two buttresses.
    const ring = [[-6.6, 23.2], [3, 24.6], [12.8, 24.2], [18.8, 26], [24.6, 23.2], [30, 20.6], [33.4, 14.6], [36.6, 13.4], [40, 11.6], [43.4, 7.6], [43.6, 3.6], [40.5, -0.2], [38.4, -3.4], [36.2, -7.4], [33.6, -11.6], [29.6, -15], [26.2, -18.9], [18.8, -21], [9.4, -22.6], [-0.6, -23.8], [-6.2, -24.4]].reverse().map(own), chapels = [...ring, [-9.4, 21], [-9.4, -21]];
    for (const [i, f] of sides(chapels).entries()) { if (i >= ring.length - 1) continue; wall(f, 24.4, { n: f.long > 8 ? 2 : 1, w: 2.5, y0: 12.6, y1: 22.4, wall: NEW }); k.block(NEW, f, -f.long / 2, f.long / 2, c0, Y(11.4), 0, 0.35); }
    k.lid(TILE, chapels, Y(24.4)); parapet(chapels, 24.4, [ring.length - 1, ring.length, ring.length + 1]); for (const [x, n, q] of [[-1, 15.6, 5.4], [9, 15.8, 5.4], [18.6, 16.4, 5.6], [27.4, 12.6, 5.6], [33.6, 5.4, 6], [31.4, -5.4, 5.4], [24.4, -12.4, 5.6], [14, -15, 5.4], [3.4, -15.6, 5.4]]) k.turned(TILE, x, n, [[q, Y(24.4)], [0.1, Y(27.8)]], 8);
    for (const [i, p] of ring.entries()) { const [x, n] = p, a = Math.atan2(n - 0.2, x - min(x, cx)); k.square(NEW, x, n, [[0.85, c0], [0.85, Y(23)], [0.6, Y(24.2)]], (a * 180) / PI); if (i % 2 === 0) pinnacle(k, NEW, x, n, 0.55, Y(23.6), Y(26.4), Y(30.6), (a * 180) / PI); }
    for (const [x, n] of [[-3.6, 1], [3, 1], [9.6, 1], [16, 1], [-3.6, -1], [3, -1], [9.6, -1], [16, -1]]) { k.square(NEW, x, n * 15.4, [[0.75, Y(24)], [0.75, Y(30.4)]]); pinnacle(k, NEW, x, n * 15.4, 0.7, Y(30), Y(31.6), Y(36.4)); flyer(k, NEW, [x, n * 15, Y(30)], [x, 0.2 + n * r, Y(35.6)]); }
    for (const a of [-54, -18, 18, 54]) { const c = cos((a * PI) / 180), d = sin((a * PI) / 180), P = (q) => [cx + q * c, 0.2 + q * d]; const [x, n] = P(14.6); k.square(NEW, x, n, [[0.75, Y(24)], [0.75, Y(30.4)]], a); pinnacle(k, NEW, x, n, 0.7, Y(30), Y(31.6), Y(36.4), a); flyer(k, NEW, [...P(14.2), Y(30)], [...P(r), Y(35.6)]); }
    k.turn(turn);
    return save(k, "bordeaux-cathedral", "Bordeaux Cathedral", "w80181137", at, "The spires, towers, ridges, eaves and chapels are measured from IGN's laser scan, and the outline is from OpenStreetMap. Windows, doors, flying buttresses, pinnacles and colors are estimated from openly licensed photos of the west front, the north side and the choir on Wikimedia Commons. The south side is only partly visible in photos, so the low buildings there are simple.", { replaces: [] });
  },
  /** The cathedral's own bell tower, standing apart, with a gilded statue on top. */
  async peyberland() {
    const at = spot([44.8377, -0.5775], [69.7, -10.4]), g = sea(at), k = masonry(), { s } = k, Y = (z) => z - g, WALL = "ashlar #cbbb9a", PALE = "stone #d8caac";
    const stage = (r, z0, z1, wide) => { for (const f of sides(box(-r, r, -r, r))) { k.pane(WALL, f, -r, r, Y(z0), Y(z1), 0); for (const u of [-r + 0.2, r - 0.2]) { k.block(WALL, f, u - wide, u + wide, Y(z0), Y(z1 - 1.4), 0, wide * 1.5); k.slab(PALE, f, [[u - wide, Y(z1 - 1.4)], [u + wide, Y(z1 - 1.4)], [u, Y(z1 + 1.6)]], 0, wide * 0.9); } k.mould(PALE, f, -r, r, [[0, Y(z1 - 0.5)], [0.35, Y(z1 - 0.3)], [0.35, Y(z1)], [-0.6, Y(z1 + 0.5)]]); } };
    stage(5.1, 4, 24, 1.05); stage(4.8, 24, 38, 0.95); stage(4.5, 38, 52, 0.85); stage(4.2, 52, 59.4, 0.7);
    for (const [i, f] of sides(box(-5.1, 5.1, -5.1, 5.1)).entries()) if (i === 3 || i === 2) { k.slab("paint #7a3b34", f, [[-1, Y(5)], [1, Y(5)], [1, Y(11.4)], [0, Y(12.8)], [-1, Y(11.4)]], 0, 0.06); } else k.pane(DARK, f, -0.35, 0.35, Y(16), Y(18.4), 0.04);
    for (const f of sides(box(-4.8, 4.8, -4.8, 4.8))) { k.slab(PALE, f, [[-2.4, Y(25)], [2.4, Y(25)], [2.4, Y(32)], [1.6, Y(34.6)], [0, Y(36.4)], [-1.6, Y(34.6)], [-2.4, Y(32)]], 0, 0.2); lancet(k, f, 0, 3.4, Y(26), Y(35.2), { d: 0.1, trim: WALL }); }
    for (const f of sides(box(-4.5, 4.5, -4.5, 4.5))) for (const u of [-1.35, 1.35]) { lancet(k, f, u, 1.7, Y(39), Y(44), { trim: PALE }); lancet(k, f, u, 1.7, Y(45.4), Y(50.6), { trim: PALE }); }
    for (const f of sides(box(-4.2, 4.2, -4.2, 4.2))) { for (const u of [-2, 0, 2]) k.slab(PALE, f, [[u - 0.9, Y(53)], [u + 0.9, Y(53)], [u + 0.9, Y(55.4)], [u, Y(57.4)], [u - 0.9, Y(55.4)]], 0, 0.22); balusters(k, PALE, f, -4.2, 4.2, Y(59.4), Y(60.5), 0.1, 2.8); }
    k.lid(WALL, box(-4.2, 4.2, -4.2, 4.2), Y(59.4)); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pinnacle(k, PALE, a * 4.1, b * 4.1, 0.85, Y(52), Y(61.4), Y(67.4)); k.square(PALE, a * 2.9, b * 2.9, [[0.4, Y(59.4)], [0.4, Y(62.4)], [0.02, Y(65)]]); s.bar(PALE, [a * 3.9, Y(61), -b * 3.9], [a * 1.9, Y(63.4), -b * 1.9], 0.35, 0.5); }
    k.turned(WALL, 0, 0, [[2.7, Y(59.4)], [2.7, Y(63.2)], [2.95, Y(63.4)], [2.95, Y(63.8)], [1.5, Y(64.2)], [1.15, Y(67.4)], [0.75, Y(69.6)], [0.95, Y(69.9)], [0.7, Y(70.3)]], 8); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4, q = 2.7 * cos(PI / 8), f = { at: (u, y, d = 0) => [(q + d) * cos(a) - u * sin(a), y, -((q + d) * sin(a) + u * cos(a))] }; k.slab(DARK, f, [[-0.55, Y(59.8)], [0.55, Y(59.8)], [0.55, Y(62)], [0, Y(62.9)], [-0.55, Y(62)]], 0, 0.05); }
    figure(k, "gold #cfa748", 0, 0, Y(70.2), 5.2); for (const e of [-1, 1]) s.bar("gold #cfa748", [0, Y(74), 0], [e * 0.8, Y(73.4), 0.4], 0.3);
    k.turn(7.8);
    return save(k, "pey-berland-tower", "Pey-Berland Tower", "w79978925", at, "The width and height of every stage, the terrace and the top of the statue are measured from IGN's laser scan. Windows, buttresses, pinnacles and colors are estimated from openly licensed photos of two sides on Wikimedia Commons, and the other two sides copy them. The statue is a simple stand-in.");
  },
  /** A cross-shaped Gothic church with gabled chapels along both sides. Its own axes start near the middle. */
  async michel() {
    const at = [44.8344, -0.5653], turn = -6.2, g = sea(at), k = masonry(), { s } = k, Y = (z) => z - g, WALL = "ashlar #b9ab8d", PALE = "stone #c6b897", ROOF = "slate #6b6760", c0 = Y(2), M = 0.3;
    const top = (f, z) => { const h = f.long / 2; k.mould(PALE, f, -h, h, [[0, Y(z - 0.5)], [0.35, Y(z - 0.2)], [0.35, Y(z)], [-0.3, Y(z)]]); k.block(PALE, f, -h, h, Y(z + 0.85), Y(z + 1.05), -0.2, 0.1); k.row(PALE, f, -h, h, 0.75, 0.26, Y(z), Y(z + 0.85), -0.15, 0.05); };
    const pier = (x, n, z, tip, r = 0.85, t = 0) => { k.square(WALL, x, n, [[r * 1.15, c0], [r * 1.15, Y(z * 0.6 + 3)], [r, Y(z * 0.6 + 3.6)], [r, Y(z)]], t); pinnacle(k, PALE, x, n, r * 0.7, Y(z), Y(z + 2), Y(tip), t); };
    // Nave and choir under one ridge.
    for (const e of [-1, 1]) { const f = sides(box(-18.4, 53, M - 6.3, M + 6.3))[e < 0 ? 0 : 2], n = 12, w = f.long / n; k.pane(WALL, f, -f.long / 2, f.long / 2, c0, Y(33), 0); for (let i = 0; i < n; i++) lancet(k, f, -f.long / 2 + w * (i + 0.5), 2.6, Y(26.8), Y(32.2), { trim: PALE }); top(f, 33); }
    ridge(k, ROOF, WALL, -18, 53, M - 6.4, M + 6.4, Y(33.1), Y(39.8), "u"); k.pane(WALL, sides(box(-18, 53, M - 6.3, M + 6.3))[1], -6.3, 6.3, c0, Y(33.1), 0);
    const arm = box(20.2, 30.6, -21.8, 21); for (const i of [1, 3]) { const f = sides(arm)[i]; k.pane(WALL, f, -f.long / 2, f.long / 2, c0, Y(35), 0); for (const u of [-15.5, -10, 10, 15.5]) lancet(k, f, u, 2.4, Y(27.6), Y(34), { trim: PALE }); top(f, 35); } ridge(k, ROOF, WALL, 20, 30.8, -21.4, 20.6, Y(35.1), Y(40.8), "v", [false, false]);
    // Three fronts, each with a deep pointed door, a round window, a gable and two turrets.
    const front = (f, eave, high, half) => {
      k.slab(WALL, f, [[-half, c0], [half, c0], [half, Y(eave)], [0, Y(high)], [-half, Y(eave)]], -0.7, 0);
      for (const [w, d, m] of [[3.9, 0.7, PALE], [3.2, 0.78, WALL], [2.5, 0.86, PALE]]) k.slab(m, f, [[-w, c0], [w, c0], [w, Y(12.6)], [w * 0.72, Y(12.6 + w * 0.95)], [0, Y(12.6 + w * 1.5)], [-w * 0.72, Y(12.6 + w * 0.95)], [-w, Y(12.6)]], 0, d); k.slab(DARK, f, [[-1.7, c0], [1.7, c0], [1.7, Y(12.8)], [-1.7, Y(12.8)]], 0, 0.92);
      balusters(k, PALE, f, -half + 1, half - 1, Y(20), Y(21), 0.5, 3); k.hoop(PALE, f, [0, Y(26.6)], [[3.5, 0], [3.5, 0.4], [2.9, 0.4], [2.8, 0.1]], 32); k.hoop(GLASS, f, [0, Y(26.6)], [[2.85, 0.12], [0.01, 0.12]], 32); for (let j = 0; j < 10; j++) { const a = (j * PI) / 5; s.bar(PALE, f.at(0.6 * cos(a), Y(26.6) + 0.6 * sin(a), 0.2), f.at(2.9 * cos(a), Y(26.6) + 2.9 * sin(a), 0.2), 0.15); }
      k.block(PALE, f, -half, half, Y(eave - 1.6), Y(eave - 1.2), 0, 0.3); balusters(k, PALE, f, -half + 1, half - 1, Y(eave - 1.2), Y(eave - 0.2), 0.3, 3);
      for (const e of [-1, 1]) { const [x, , z] = f.at(e * (half - 0.2), 0, -0.6); k.turned(WALL, x, -z, [[1.75, c0], [1.75, Y(24)], [1.5, Y(24.5)], [1.5, Y(high - 2.6)], [1.75, Y(high - 2.3)], [1.75, Y(high - 1.7)], [1.3, Y(high - 1.6)], [0.55, Y(high + 1.8)], [0.05, Y(high + 4.6)]], 8); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4 + PI / 8; k.square(PALE, x + 1.55 * cos(a), -z + 1.55 * sin(a), [[0.2, Y(high - 2)], [0.2, Y(high - 0.9)], [0.02, Y(high + 0.4)]]); } }
      const [x, , z] = f.at(0, 0, -0.35); s.bar(PALE, [x, Y(high - 0.2), z], [x, Y(high + 1.7), z], 0.22);
    };
    front(sides(box(-18.6, -17, M - 7.4, M + 7.4))[3], 33.6, 40.8, 6.6); front(sides(box(20, 30.8, 20, 21.2))[2], 35.4, 41.8, 5.6); front(sides(box(20, 30.8, -22, -21))[0], 35.4, 41.8, 5.6);
    // Chapels: gables between buttresses west of the transept, flat roofs east of it.
    for (const e of [-1, 1]) {
      const out = e < 0 ? -18.6 : 20; for (const [a, b, z] of [[-16.6, -7.8, 29], [-7.8, 1, 28.6], [1, 9.8, 28.8], [9.8, 18.4, 27.2]]) { const p = box(a, b, min(M + e * 6, out), max(M + e * 6, out)), f = sides(p)[e < 0 ? 0 : 2], h = f.long / 2; k.pane(WALL, f, -h, h, c0, Y(24.8), 0); lancet(k, f, 0, 4, Y(13), Y(22.6), { trim: PALE }); k.block(PALE, f, -h, h, c0, Y(11.6), 0, 0.3); top(f, 24.8); k.slab(WALL, f, [[-h * 0.62, Y(24.8)], [h * 0.62, Y(24.8)], [0, Y(z + 0.7)]], -0.9, -0.4); ridge(k, ROOF, WALL, a, b, min(M + e * 6, out), max(M + e * 6, out), Y(24.8), Y(z), "v", [false, false]); if (a < -16) k.pane(WALL, sides(p)[3], -(abs(out) - 6) / 2 - 0.4, (abs(out) - 6) / 2 + 0.4, c0, Y(24.8), 0); }
      for (const x of [-16.6, -7.8, 1, 9.8]) pier(x, out + e * 0.7, 26.4, 35);
    }
    const east = [[30.6, -18.4], [50.4, -18.6], [51.6, -13.6], [56.2, -10.6], [58, -6.4], [58.4, -1.4], [58.6, 4.4], [56.4, 8.6], [54.2, 13], [48, 14.6], [40.4, 16], [30.6, 16.8]]; for (const [i, f] of sides(east).entries()) { if (i === east.length - 1) continue; const n = max(1, near(f.long / 6.6)), w = f.long / n; k.pane(WALL, f, -f.long / 2, f.long / 2, c0, Y(24.4), 0); for (let j = 0; j < n; j++) lancet(k, f, -f.long / 2 + w * (j + 0.5), min(3, w * 0.5), Y(12.6), Y(22), { trim: PALE }); for (let j = 1; j < n; j++) { const [x, , z] = f.at(-f.long / 2 + w * j, 0, 0.6); pier(x, -z, 26, 33.6, 0.75); } top(f, 24.4); } k.lid(LEAD, east, Y(24.4)); for (const p of east.slice(1, -1)) pier(...p, 26, 33.6, 0.75, (Math.atan2(p[1], p[0] - 44) * 180) / PI);
    for (const x of [35.5, 42.5, 49.5]) for (const e of [-1, 1]) { const n = e < 0 ? -12.6 : 11.8; k.square(WALL, x, n, [[0.6, Y(24)], [0.6, Y(28.4)]]); pinnacle(k, PALE, x, n, 0.55, Y(28), Y(29.4), Y(33.4)); flyer(k, WALL, [x, n, Y(28)], [x, M + e * 6.3, Y(31.6)]); }
    k.turn(turn);
    return save(k, "basilica-of-st-michael", "Basilica of St. Michael", "w116379269", at, "Ridges, eaves, chapels and the transept are measured from IGN's laser scan, and the outline is from OpenStreetMap. Doors, round windows, tracery, turrets, pinnacles and colors are estimated from openly licensed photos of the west and north fronts and the south side on Wikimedia Commons. The south front copies the north one, and the east end's windows are guesses.");
  },
  /** A Gothic church with aisles, low chapels to the south, a square tower at the northwest corner and a many-sided east end. Its long axis is u, from west to east. */
  async pierre() {
    const at = [44.8397935, -0.5701835], k = masonry(), { s } = k, c0 = -3, WALL = "ashlar #cbb995", PALE = "stone #d6c7a5", ROOF = "slate #6b6760";
    const rail = (f, a, b, y) => { k.mould(PALE, f, a, b, [[0, y - 0.5], [0.3, y - 0.2], [0.3, y], [-0.3, y]]); balusters(k, PALE, f, a, b, y, y + 0.95, 0.2, 3.4); };
    const pier = (x, n, r, y, tip, t = 0) => { k.square(WALL, x, n, [[r * 1.3, c0], [r * 1.3, y * 0.45], [r, y * 0.45 + 0.6], [r, y]], t); pinnacle(k, PALE, x, n, r * 0.72, y, y + (tip - y) * 0.4, tip, t); };
    const cross = (f, u, y, d, h) => { s.bar(PALE, f.at(u, y, d), f.at(u, y + h, d), 0.2); s.bar(PALE, f.at(u - h * 0.3, y + h * 0.68, d), f.at(u + h * 0.3, y + h * 0.68, d), 0.18); };
    const thorns = (f, [u0, y0], [u1, y1], d) => { const n = near(hypot(u1 - u0, y1 - y0) / 0.95); for (let i = 1; i < n; i++) { const [x, y, z] = f.at(u0 + ((u1 - u0) * i) / n, y0 + ((y1 - y0) * i) / n, d); k.square(PALE, x, -z, [[0.09, y - 0.1], [0.17, y + 0.2], [0.03, y + 0.42]]); } };
    // A pointed door in steps, each ring of stone set deeper than the one around it.
    const door = (f, u, w, spring, rings, leaf, high) => {
      const line = (r) => [[-r, c0], [-r, spring], [-r * 0.9, spring + r * 0.4], [-r * 0.62, spring + r * 0.78], [0, spring + r * 1.16], [r * 0.62, spring + r * 0.78], [r * 0.9, spring + r * 0.4], [r, spring], [r, c0]];
      for (let j = 0; j < rings; j++) { const l = line(w - j * 0.46), d = 0.16 + (rings - 1 - j) * 0.2; l.slice(1).forEach((p, i) => s.bar(j % 2 ? WALL : PALE, f.at(u + l[i][0], l[i][1], d), f.at(u + p[0], p[1], d), 0.5)); }
      k.slab(PALE, f, line(w - rings * 0.46 + 0.3).reverse().map(([x, y]) => [u - x, y]).reverse(), 0, 0.06);
      for (const [a, b] of leaf) k.pane(DARK, f, u + a, u + b, 0, high, 0.12);
    };
    // The nave, its two aisles and the east end.
    const plan = [[11.8, -5.9], [16.8, -5.9], [21.6, -2.6], [21.6, 2.2], [16.8, 5.8], [11.8, 5.8]], tip = [16.2, 23, 0];
    for (const i of [0, 2]) { const f = sides(box(-21, 16.8, -5.9, 5.8))[i]; k.pane(WALL, f, -f.long / 2, f.long / 2, c0, 17, 0); k.mould(PALE, f, -f.long / 2, f.long / 2, [[0, 16.4], [0.3, 16.7], [0.3, 17], [-0.3, 17]]); }
    ridge(k, ROOF, WALL, -21, 16.2, -6.2, 6.1, 17, 23, "u", [false, false]);
    { const e = [[16.2, -6.2], [16.9, -6.2], [21.9, -2.7], [21.9, 2.3], [16.9, 6.1], [16.2, 6.1]].map(([x, n]) => [x, 17, -n]); for (let i = 0; i + 1 < e.length; i++) s.tri(ROOF, e[i], e[i + 1], tip); }
    for (const [i, f] of sides(plan).entries()) { if (i > 4) continue; const h = f.long / 2; k.pane(WALL, f, -h, h, c0, 17, 0); k.mould(PALE, f, -h, h, [[0, 4.6], [0.25, 4.7], [0.25, 4.95], [0, 5.3]]); lancet(k, f, 0, min(2.9, f.long * 0.56), 6.2, 15.4, { trim: PALE }); rail(f, -h, h, 17); }
    for (const [x, n, t] of [[17.3, -6.6, -65], [22.5, -3.2, -28], [22.5, 2.8, 28], [17.3, 6.5, 65]]) pier(x, n, 0.62, 16.4, 21.4, t);
    for (const e of [-1, 1]) {
      const end = e < 0 ? 11.8 : 13.6, f = sides(e < 0 ? box(-20.6, end, -12, -6) : box(-20.6, end, 6, 12)), wall = f[e < 0 ? 0 : 2], h = wall.long / 2, mid = (end - 20.6) / 2, U = (x) => -e * (x - mid);
      k.pane(WALL, wall, -h, h, c0, 13.6, 0); rail(wall, -h, h, 13.6);
      s.quad(ROOF, ...(e < 0 ? [[-20.6, 13.7, 12], [end, 13.7, 12], [end, 15.9, 5.9], [-20.6, 15.9, 5.9]] : [[end, 13.7, -12], [-20.6, 13.7, -12], [-20.6, 15.9, -5.8], [end, 15.9, -5.8]]));
      k.slab(WALL, f[1], e < 0 ? [[-3, c0], [3, c0], [3, 16.1], [-3, 14.1]] : [[-3, c0], [3, c0], [3, 14.1], [-3, 16.1]], -0.4, 0);
      for (const x of [-8.15, -1.05, 6.05]) lancet(k, wall, U(x), 3, 7.9, 12.6, { trim: PALE });
      for (const x of [-11.7, -4.6, 2.5, 9.6]) pier(x, e * 12.4, 0.5, 13.4, 17.4);
      if (e < 0) { door(wall, U(-16.4), 2, 4.2, 3, [[-1.05, 1.05]], 4.4); for (const q of [-1, 1]) { s.bar(PALE, wall.at(U(-16.4) + q * 2.3, 6, 0.3), wall.at(U(-16.4), 11.4, 0.3), 0.3); thorns(wall, [U(-16.4) + q * 2.3, 6.1], [U(-16.4), 11.5], 0.3); const [x, , z] = wall.at(U(-16.4) + q * 2.7, 0, 0.3); pinnacle(k, PALE, x, -z, 0.24, c0, 6.4, 9.2); } cross(wall, U(-16.4), 11.4, 0.3, 1.1); pier(-20.3, -12.3, 0.62, 12.6, 17); }
    }
    // Low chapels south of the aisle, and the plain sacristy north of it.
    const chapels = box(-11.7, 9.6, -18, -12), low = box(-12, 12, 12, 18);
    for (const [i, f] of sides(chapels).entries()) { if (i === 2) continue; const h = f.long / 2; k.pane(WALL, f, -h, h, c0, 6.1, 0); k.mould(PALE, f, -h, h, [[0.3, c0], [0.3, 1.1], [0, 1.6]]); rail(f, -h, h, 6.1); if (!i) for (const u of [-7.1, 0, 7.1]) { k.hoop(PALE, f, [u, 3.9], [[1.25, 0], [1.25, 0.18], [0.98, 0.18], [0.95, 0.04]], 24); k.hoop(GLASS, f, [u, 3.9], [[0.96, 0.06], [0.01, 0.06]], 24); for (let j = 0; j < 6; j++) { const a = (j * PI) / 3; s.bar(PALE, f.at(u + 0.3 * cos(a), 3.9 + 0.3 * sin(a), 0.1), f.at(u + 0.97 * cos(a), 3.9 + 0.97 * sin(a), 0.1), 0.09); } } }
    k.lid(LEAD, chapels, 6.1); for (const x of [-11.5, -4.6, 2.5, 9.4]) pier(x, -18.4, 0.45, 6.1, 9);
    for (const [i, f] of sides(low).entries()) if (i) { k.pane(WALL, f, -f.long / 2, f.long / 2, c0, 5, 0); k.mould(PALE, f, -f.long / 2, f.long / 2, [[0, 4.6], [0.2, 4.8], [0.2, 5], [-0.2, 5]]); } k.lid(LEAD, low, 5);
    // The west front: a tall gable with the clock, a great window and the main door between two lower halves.
    const f = sides(box(-22, -21, -6.4, 6.4))[3], g = sides(box(-20.9, -20, -12.4, 12.4))[3];
    k.slab(WALL, f, [[-6.4, c0], [6.4, c0], [6.4, 17.6], [0, 23.8], [-6.4, 17.6]], -1, 0); k.mould(PALE, f, -6.4, 6.4, [[0, 17], [0.28, 17.2], [0.28, 17.5], [0, 17.8]]); k.mould(PALE, f, -5.6, 5.6, [[0, 8.9], [0.2, 9], [0.2, 9.2], [0, 9.4]]);
    for (const q of [-1, 1]) { s.bar(PALE, f.at(q * 6.6, 17.6, -0.4), f.at(0, 24, -0.4), 0.9, 0.3); thorns(f, [q * 6.4, 17.9], [0, 24.1], -0.2); cross(f, q * 6.4, 19.6, -0.3, 1.3); const [x, , z] = f.at(q * 6.2, 0, 0.3); k.square(WALL, x, -z, [[0.95, c0], [0.95, 8.6], [0.72, 9.4], [0.72, 14.6], [0.5, 15.6], [0.5, 18.4], [0.62, 18.6], [0.3, 19.6]]); }
    cross(f, 0, 24, -0.4, 1.8); lancet(k, f, 0, 4.7, 9.6, 16.2, { trim: PALE, bars: 5 });
    k.hoop(PALE, f, [0, 20], [[1.35, 0], [1.35, 0.22], [1.08, 0.22], [1.04, 0.05]], 28); k.hoop(GLASS, f, [0, 20], [[1.06, 0.07], [0.01, 0.07]], 28); for (let j = 0; j < 7; j++) { const a = PI / 2 + (j * 2 * PI) / 7; s.bar(PALE, f.at(0.6 * cos(a), 20 + 0.6 * sin(a), 0.1), f.at(1.06 * cos(a), 20 + 1.06 * sin(a), 0.1), 0.1); }
    k.hoop("paint #4b5257", f, [0, 20], [[0.62, 0.16], [0.01, 0.16]], 28); k.hoop("paint #e8e2d2", f, [0, 20], [[0.64, 0.18], [0.54, 0.18]], 28); s.bar("gold #c9a14a", f.at(0, 20, 0.2), f.at(0.08, 20.46, 0.2), 0.06); s.bar("gold #c9a14a", f.at(0, 20, 0.2), f.at(0.28, 20.16, 0.2), 0.07);
    door(f, 0, 3.9, 4.3, 4, [[-1.55, -0.16], [0.16, 1.55]], 4.2); figure(k, PALE, -22.25, 0, 4.3, 1.7); cross(f, 0, 8.9, 0.6, 1);
    k.slab(WALL, g, [[6, c0], [12.4, c0], [12.4, 14.6], [6, 16.6]], -0.8, 0); k.slab(WALL, g, [[-10.6, c0], [-6, c0], [-6, 16.6], [-10.6, 15.2]], -0.8, 0);
    s.bar(PALE, g.at(6, 16.7, -0.4), g.at(12.6, 14.65, -0.4), 0.9, 0.26); s.bar(PALE, g.at(-6, 16.7, -0.4), g.at(-10.6, 15.3, -0.4), 0.9, 0.26); thorns(g, [6.8, 16.6], [12.2, 14.9], -0.2); cross(g, 12.3, 14.8, -0.4, 1.3);
    for (const u of [-8.5, 9.4]) { lancet(k, g, u, 2.1, 7, 12, { trim: PALE }); door(g, u, 1.65, 3.7, 2, [[-1.1, 1.1]], 3.7); }
    k.square(WALL, -19.3, 10.2, [[1.3, c0], [1.3, 14.9]]);
    // The tower.
    const [tx, tn] = [-15.05, 13.3], stage = (r) => sides(box(tx - r, tx + r, tn - r, tn + r));
    for (const [r, y0, y1] of [[3.3, c0, 17.4], [3.1, 17.4, 21], [3, 21, 27.7]]) for (const [i, q] of stage(r).entries()) {
      k.pane(WALL, q, -r, r, y0, y1, 0); k.mould(PALE, q, -r, r, [[0, y1 - 0.4], [0.3, y1 - 0.15], [0.3, y1 + 0.1], [-0.3, y1 + 0.4]]);
      if (y0 < 0) { if (i === 3 || i === 2) { lancet(k, q, 0, 0.95, 5.4, 8.6, { trim: PALE, bars: 0 }); lancet(k, q, 0, 1.1, 10.8, 15.2, { trim: PALE, bars: 0 }); } continue; }
      for (const u of [-0.85, 0.85]) { const [w, a, b] = y0 < 20 ? [0.9, 18.1, 20.5] : [1.15, 21.7, 26.8]; lancet(k, q, u, w, a, b, { trim: PALE, bars: 0 }); if (y0 > 20) for (let y = a + 0.4; y < b - 0.9; y += 0.55) k.block(PALE, q, u - w / 2, u + w / 2, y, y + 0.14, 0.12, 0.3); }
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.square(WALL, tx + a * 3, tn + b * 3, [[0.75, c0], [0.75, 9], [0.6, 9.8], [0.6, 16.6], [0.45, 17.6], [0.45, 27.6]]);
    for (const q of stage(3.15)) k.pane(PALE, q, -3.15, 3.15, 27.7, 28.4, 0); k.lid(LEAD, box(tx - 3.15, tx + 3.15, tn - 3.15, tn + 3.15), 28.4);
    k.turn(-8.2);
    return save(k, "church-of-saint-pierre", "Église Saint-Pierre", "w79758629", at, "Ridge, eaves, aisles, chapels and the 28.4 m tower are measured from IGN's laser scan, and the outline is from OpenStreetMap. The doors, clock, windows, balustrades, pinnacles and colors are estimated from openly licensed photos of the west front, south side and east end on Wikimedia Commons. The north side, hidden by houses, copies the south aisle.");
  },
  /** The six-sided bell tower: an open porch, two tall storeys with windows, and a spire. */
  async spire() {
    const at = spot([44.8344, -0.5653], [-50.5, -4.3]), g = sea(at), k = masonry(), { s } = k, Y = (z) => z - g, H = (y) => y, WALL = "ashlar #bfae8a", PALE = "stone #ccbd9a";
    const six = (r) => Array.from({ length: 6 }, (_, i) => [r * cos((i * PI) / 3), r * sin((i * PI) / 3)]);
    for (const f of sides(six(8.4))) { const h = f.long / 2; k.wall(WALL, f, -h, h, -4, 20, 0, [{ u0: -2.6, u1: 2.6, y0: -4, y1: 15.5, deep: 2, arch: true, fill: (q, d) => k.pane(DARK, f, q.u0, q.u1, q.y0, q.y1 - 0.02, d) }]); k.mould(PALE, f, -h, h, [[0, 19.4], [0.5, 19.8], [0.5, 20.3], [-0.6, 21]]); balusters(k, PALE, f, -h, h, 21, 22, -0.4, 4); }
    for (const [r, y0, y1, w] of [[7.7, 20, 40, 2], [7.2, 40, 60, 1.8]]) for (const f of sides(six(r))) { const h = f.long / 2; k.pane(WALL, f, -h, h, y0, y1, 0); for (const u of [-1.45, 1.45]) { lancet(k, f, u, w, y0 + 3, y0 + 9.4, { trim: PALE }); lancet(k, f, u, w, y0 + 10.6, y0 + 17.4, { trim: PALE }); } k.slab(PALE, f, [[-3, y1 - 2.4], [3, y1 - 2.4], [0, y1 + 2]], 0, 0.25); k.mould(PALE, f, -h, h, [[0, y1 - 0.6], [0.4, y1 - 0.3], [0.4, y1], [-0.6, y1 + 0.3]]); }
    for (const f of sides(six(7.2))) balusters(k, PALE, f, -f.long / 2, f.long / 2, 60.2, 61.3, -0.1, 3.6); k.lid(WALL, six(7.3), 60.2);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3, d = i * 60, P = (r) => [r * cos(a), r * sin(a)];
      for (const [r, w, y0, y1] of [[9.6, 1.35, -4, 20], [8.9, 1.15, 20, 34], [8.2, 1, 34, 52]]) { k.square(WALL, ...P(r), [[w, y0], [w, y1], [w * 0.4, y1 + 2.6]], d); for (const e of [-1, 1]) { const [x, n] = P(r + w * 0.6); pinnacle(k, PALE, x - e * w * 0.7 * sin(a), n + e * w * 0.7 * cos(a), 0.32, y1 - 1, y1 + 1.6, y1 + 4.4, d); } }
      pinnacle(k, PALE, ...P(7.4), 0.85, 52, 63, 71, d); { const [x, n] = P(7), [z, m] = P(4.2); s.bar(PALE, [x, 62.4, -n], [z, 67, -m], 0.4, 0.6); }
      { const b = a + PI / 6, q = 5.3 * cos(PI / 6), f = { at: (u, y, e = 0) => [(q + e) * cos(b) - u * sin(b), y, -((q + e) * sin(b) + u * cos(b))] }; k.slab(DARK, f, [[-1, 61.6], [1, 61.6], [1, 66], [0, 68], [-1, 66]], 0, 0.1); k.slab(PALE, f, [[-1.6, 67], [1.6, 67], [0, 71.6]], -0.8, 0.2); }
    }
    k.turned(WALL, 0, 0, [[5.5, 60.2], [5.3, 66]], 6); spire(k, WALL, 0, 0, [[5.3, 66], [0.5, 107.6], [0.8, 108.2], [0.3, 109]], 6); s.bar("metal #4a4740", [0, 108.6, 0], [0, 114, 0], 0.18); s.bar("metal #4a4740", [-0.7, 112.6, 0], [0.7, 112.6, 0], 0.16);
    k.turn(-9.2);
    return save(k, "spire-of-st-michael", "Spire of St. Michael", "w116379139", at, "The cross reaches the 114 m that the city gives; IGN's laser scan measures 111.8 m and misses its thin tip. The outline with six buttresses is from OpenStreetMap. The scan blurs the slim storeys, so their heights are estimated, with the windows, porch, pinnacles and colors, from openly licensed photos on Wikimedia Commons.");
  },
  /** Seventeen brick and stone arches with a lamp over every pier. Its own axis runs from the old town to La Bastide. */
  async bridge() {
    const C = [44.8385, -0.5631], raw = [[-164.8, -168.9], [205.1, 150]], at = spot(C, [20.15, -9.45]), turn = (Math.atan2(318.9, 369.9) * 180) / PI, k = masonry(), { s } = k, H = 17.8, Y = (z) => z - hills.low - H, SPANS = [24.6, 26.2, 27.6, 28.7, 30.3, 30.8, 30.5, 30.8, 30.7, 30.7, 30.7, 30.6, 29.5, 29.4, 27.4, 26.5, 23.7], long = SPANS.reduce((a, b) => a + b), w = 9.1;
    // Road heights above the sea every few meters from the old town, measured in the scan.
    const deck = [[0, 10.7], [22, 11.1], [52, 11.3], [82, 11.7], [112, 12.1], [142, 12.55], [157, 12.7], [262, 12.8], [337, 12.9], [352, 12.7], [382, 12.3], [412, 12], [442, 11.6], [472, 11.2], [long, 10.8]], D = (u) => { for (let i = 1; i < deck.length; i++) if (u <= deck[i][0]) { const [[a, p], [b, q]] = [deck[i - 1], deck[i]]; return p + ((q - p) * (u - a)) / (b - a); } return deck.at(-1)[1]; };
    const BRICK = "brick #ad6b4f", RING = "ashlar #cbb78f", PIER = "ashlar #b3a27e", TOP = "stone #cdbf9f", IRON = "metal #2c3132", SPRING = 3.2, x = (u) => u - long / 2, faces = sides(box(-long / 2, long / 2, -w, w));
    let from0 = 0;
    for (const [i, span] of SPANS.entries()) {
      const mid = from0 + span / 2, a = span / 2 - 2.1, crown = D(mid) - 1.9, b = crown - SPRING, N = 22, cut = [-span / 2, ...Array.from({ length: N + 1 }, (_, j) => -a * cos((j / N) * PI)), span / 2], e = 1.25;
      const inner = (q) => SPRING + (abs(q) < a ? b * sqrt(max(0, 1 - (q / a) ** 2)) : 0), outer = (q) => SPRING + (abs(q) < a + e ? (b + e) * sqrt(max(0, 1 - (q / (a + e)) ** 2)) : 0);
      for (let j = 0; j + 1 < cut.length; j++) {
        const [p, q] = [cut[j], cut[j + 1]], [m, n] = [mid + p, mid + q], T = (u) => Y(D(u) - 0.15);
        for (const f of [faces[0], faces[2]]) { const t = f === faces[0] ? 1 : -1, F = (u, y, d) => f.at(t * x(u), y, d), quad = (c, v) => s.quad(c, ...(t > 0 ? v : [v[1], v[0], v[3], v[2]])); quad(BRICK, [F(m, Y(outer(p)), 0), F(n, Y(outer(q)), 0), F(n, T(n), 0), F(m, T(m), 0)]); quad(RING, [F(m, Y(inner(p)), 0.12), F(n, Y(inner(q)), 0.12), F(n, Y(outer(q)), 0.12), F(m, Y(outer(p)), 0.12)]); }
        if (j && j < cut.length - 2) s.quad(RING, [x(m), Y(inner(p)), -w - 0.1], [x(n), Y(inner(q)), -w - 0.1], [x(n), Y(inner(q)), w + 0.1], [x(m), Y(inner(p)), w + 0.1]);
      }
      // A pier with a round nose at both ends, a round stone frame above it, and the lamps.
      const end = from0 + span;
      if (i < SPANS.length - 1) {
        const n = 10, shape = (r, z, o) => [...Array.from({ length: n + 1 }, (_, j) => { const t = -PI + (j / n) * PI; return [x(end) + r * cos(t), Y(z), -(-w - o + r * 0.95 * sin(t))]; }), ...Array.from({ length: n + 1 }, (_, j) => { const t = (j / n) * PI; return [x(end) + r * cos(t), Y(z), -(w + o + r * 0.95 * sin(t))]; })];
        s.skin(PIER, [[2.7, -3, 0.6], [2.7, 1.6, 0.6], [2.4, 1.8, 0.5], [2.4, 4.4, 0.5], [2.7, 4.5, 0.5], [2.7, 4.9, 0.5], [1.6, 5.7, 0]].map((q) => shape(...q)));
        for (const f of [faces[0], faces[2]]) { const u = (f === faces[0] ? 1 : -1) * x(end), y = Y(D(end) - 3.7); k.hoop(TOP, f, [u, y], [[1.25, 0], [1.25, 0.3], [0.9, 0.3], [0.85, 0.1]], 22); k.hoop(RING, f, [u, y], [[0.88, 0.1], [0.01, 0.14]], 22); }
      }
      for (const [u, tall] of [[end, true], [mid, false]]) {
        if (u > long - 1) continue;
        for (const e of [-1, 1]) {
          const n = e * (w - 0.1), y = Y(D(u)); if (tall) { s.box(TOP, x(u), -n, 3.4, 0.9, y - 0.4, y + 1.35); s.box(IRON, x(u), -n, 0.8, 0.8, y + 1.35, y + 2.1); } else s.box(IRON, x(u), -n, 0.6, 0.6, y, y + 1.4);
          const b0 = tall ? y + 2.1 : y + 1.4, h = tall ? 6.4 : 4.6; k.turned(IRON, x(u), n, [[0.3, b0], [0.16, b0 + 0.5], [0.22, b0 + 0.9], [0.1, b0 + 1.2], [0.08, b0 + h], [0.13, b0 + h + 0.15], [0.02, b0 + h + 1.1]], 8);
          for (let j = 0; j < (tall ? 4 : 3); j++) { const t = (j * 2 * PI) / (tall ? 4 : 3) + PI / 4, X = x(u) + 0.95 * cos(t), M = n + 0.95 * sin(t), z = b0 + h - (tall ? 1.5 : 0.9); s.bar(IRON, [x(u), z - 0.5, -n], [X, z - 0.1, -M], 0.07); k.turned("lamp #ffe2a6", X, M, [[0.13, z], [0.24, z + 0.6]], 6); k.turned(IRON, X, M, [[0.28, z + 0.6], [0.05, z + 0.95]], 6); }
        }
      }
      from0 = end;
    }
    // The cornice, the railing and the road.
    for (let i = 0, n = 98; i < n; i++) { const [a, b] = [(long * i) / n, (long * (i + 1)) / n], [p, q] = [Y(D(a)), Y(D(b))]; s.quad("stone #8f8a7f", [x(a), p - 0.12, w], [x(b), q - 0.12, w], [x(b), q - 0.12, -w], [x(a), p - 0.12, -w]); for (const e of [-1, 1]) { const n0 = -e * (w + 0.2); s.bar(TOP, [x(a), p - 0.15, n0], [x(b), q - 0.15, n0], 0.95, 0.45); for (const o of [0.25, 1.1]) s.bar(IRON, [x(a), p + o, -e * (w - 0.1)], [x(b), q + o, -e * (w - 0.1)], 0.09, 0.09); for (let j = 0; j < 12; j++) { const u = a + ((b - a) * j) / 12, y = Y(D(u)); s.bar(IRON, [x(u), y + 0.1, -e * (w - 0.1)], [x(u), y + 1.1, -e * (w - 0.1)], 0.05); if (j % 2 === 0) s.box(TOP, x(u), -e * (w + 0.32), 0.42, 0.7, y - 0.75, y - 0.38); } } }
    k.turn(turn);
    const along = [0, 22, 52, 82, 112, 142, 157, 210, 262, 337, 352, 382, 412, 442, 472, long].map((u) => { const t = u / long; return [...spot(C, [raw[0][0] + (raw[1][0] - raw[0][0]) * t, raw[0][1] + (raw[1][1] - raw[0][1]) * t]), +(D(u) - hills.low).toFixed(2)]; });
    // The map's ground is smoothed over the quays, so the road eases down to it past both ends.
    const past = (t, m) => { const p = spot(C, [raw[0][0] + (raw[1][0] - raw[0][0]) * t, raw[0][1] + (raw[1][1] - raw[0][1]) * t]); return [...p, +(sea(p) - hills.low + m).toFixed(2)]; };
    const road = [past(-0.055, 0.1), ...along, past(1.052, 0.1)];
    return save(k, "pont-de-pierre", "Pont de Pierre", "w119097731", at, "The road's height, line and width are measured from IGN's laser scan, and the 17 arches stand where OpenStreetMap's outline has its corners. The first meters past both ends ease down to the map's ground. The curve of the arches, the brick and stone, round frames, railing, lamps and colors are estimated from openly licensed photos of both sides on Wikimedia Commons.", { road: { height: H, width: 19, ends: [along[0].slice(0, 2), along.at(-1).slice(0, 2)], along: road } });
  },
  /** A tall column with a winged figure, on a stepped marble base. The bronze horses in its two basins aren't drawn. */
  async girondins() {
    const at = [44.845396, -0.574855], k = masonry(), { s } = k, MARBLE = "stone #ded6c6", WARM = "stone #d3c3a9", BRONZE = "copper #55705f";
    for (let i = 0; i < 8; i++) s.box("stone #c9c1b1", 0, 0, 21 - i * 0.7, 17 - i * 0.7, -1, 0.22 * (i + 1)); for (const x of [-9.4, 9.4]) for (const e of [-1, 1]) { s.box(MARBLE, x, e * 8, 1.6, 1.6, 0, 3); s.bar("metal #30343a", [x, 3, e * 8], [x, 6.4, e * 8], 0.2); for (const [a, b] of [[-0.8, 0], [0.8, 0], [0, 0.8], [0, -0.8], [0, 0]]) k.turned("lamp #ffe7b8", x + a, -(e * 8 + b), [[0.15, 6 + (a || b ? 0 : 0.7)], [0.27, 6.6 + (a || b ? 0 : 0.7)]], 6); }
    k.square(WARM, 0, 0, [[6.2, 1.6], [6.2, 5], [6.4, 5.1], [6.4, 5.5], [5, 5.6], [5, 9], [5.2, 9.1], [5.2, 9.5], [4, 9.6], [4, 13], [4.2, 13.1], [4.2, 13.5], [3, 13.7], [2.9, 18.4], [3.3, 18.7], [3.3, 19.2], [2.6, 19.3], [2.5, 20.4]]);
    for (const [x, n] of [[-5.4, 0], [5.4, 0], [0, -5.4], [0, 5.4]]) figure(k, MARBLE, x, n, 5.5, 3.6); for (const [x, n] of [[-5.2, -5.2], [5.2, -5.2], [5.2, 5.2], [-5.2, 5.2]]) figure(k, MARBLE, x, n, 5.5, 2.6);
    k.turned(MARBLE, 0, 0, [[2.35, 20.4], [2.35, 20.9], [2, 21.2], [1.78, 21.6], [1.78, 26.4], [2.05, 26.6], [2.05, 27.5], [1.74, 27.7], [1.6, 41], [1.75, 41.1], [1.7, 41.5], [2.1, 43], [2.35, 43.5]], 28); k.square(MARBLE, 0, 0, [[2.2, 43.5], [2.2, 44.1]]); k.turned(BRONZE, 0, 0, [[1.4, 44.1], [1.2, 44.6], [0.75, 45.2], [0.7, 45.7]], 16);
    figure(k, BRONZE, 0, 0, 45.6, 6.6); s.bar(BRONZE, [0, 50.8, 0], [1.5, 53.8, 0.2], 0.3); s.bar(BRONZE, [0, 50.8, 0], [-1.3, 52.4, -0.3], 0.3); for (const e of [-1, 1]) { const w = [[e * 0.3, 49.6, -0.5], [e * 2.7, 53.6, -1.1], [e * 1.9, 50.6, -1], [e * 0.5, 48.4, -0.6]]; s.quad(BRONZE, ...w); s.quad(BRONZE, ...[...w].reverse()); }
    k.turn(8.4);
    return save(k, "monument-aux-girondins", "Monument aux Girondins", "w568436009", at, "IGN's scan leaves the column out, so the shape is estimated from openly licensed photos on Wikimedia Commons and scaled to the height that the city's sources give. The outline of the base is from OpenStreetMap. Statues are simple stand-ins, and the bronze horses and fountains in the two basins aren't drawn.", { credit: "OpenStreetMap contributors", source: "https://www.openstreetmap.org/way/568436009", license: "ODbL-1.0" });
  },
  /** An old city gate with a crown of slate cones. */
  async cailhau() {
    const c = G.cailhau, at = [0, 1].map((j) => +((min(...c.map((p) => p[j])) + max(...c.map((p) => p[j]))) / 2).toFixed(6)), k = masonry(), { s } = k, WALL = "ashlar #c4b48f", PALE = "stone #d3c5a4", ROOF = "slate #55585c", lead = "lead #8b9196";
    const oval = (a, b, y) => Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * 2 * PI, e = 0.72; return [a * sign(cos(t)) * abs(cos(t)) ** e, y, -b * sign(sin(t)) * abs(sin(t)) ** e]; });
    s.skin(WALL, [[6.2, 4.4, -1], [6.2, 4.4, 1.6], [6, 4.2, 1.8], [6, 4.2, 14.8]].map((q) => oval(...q)), { cap: false }); s.skin(PALE, [[6, 4.2, 14.8], [6.5, 4.7, 15.8], [6.5, 4.7, 17.6], [6.6, 4.8, 17.7], [6.6, 4.8, 17.95], [6.1, 4.3, 18]].map((q) => oval(...q))); for (let i = 0; i < 40; i++) { const t = (i / 40) * 2 * PI, e = 0.72, [x, n] = [6.25 * sign(cos(t)) * abs(cos(t)) ** e, 4.45 * sign(sin(t)) * abs(sin(t)) ** e]; k.square(WALL, x, n, [[0.12, 14.6], [0.3, 15.7]], (t * 180) / PI); }
    s.skin(ROOF, [[6.1, 4.3, 18], [5.2, 3.5, 20.2], [3.4, 0.5, 23.4]].map((q) => oval(...q))); for (const x of [-3.5, 3.5]) k.turned(ROOF, x, 1, [[2.5, 18.2], [2.35, 20], [1.2, 24.2], [0.1, 27.6], [0.12, 28.1]], 20);
    k.square(ROOF, 0, 0, [[2.1, 18.4], [1.5, 22.6], [0.95, 26.4]]); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.square(lead, a * 0.85, b * 0.85, [[0.1, 26.3], [0.1, 29]]); for (const f of sides(box(-0.9, 0.9, -0.9, 0.9))) { k.block(lead, f, -0.9, 0.9, 27.2, 27.3, -0.05, 0.05); k.row(lead, f, -0.85, 0.85, 0.25, 0.05, 26.4, 27.2, -0.03, 0.03); } k.square(ROOF, 0, 0, [[1.45, 28.9], [1.15, 29.5], [0.55, 32], [0.06, 34.2]]); s.bar("metal #3c3f42", [0, 34, 0], [0, 35, 0], 0.08);
    k.turned(WALL, -6, -2.4, [[1.5, -1], [1.5, 20], [1.7, 20.2], [1.7, 20.5]], 18); k.turned(ROOF, -6, -2.4, [[1.85, 20.4], [1, 23.4], [0.06, 26]], 18); s.box(WALL, 5.6, 1.6, 0.9, 1.7, 17, 24.4);
    for (const e of [-1, 1]) {
      const f = sides(box(-6, 6, -4.25, 4.25))[e < 0 ? 0 : 2]; k.slab(DARK, f, [[-1.9, -0.5], [1.9, -0.5], [1.9, 3.6], [1.3, 5], [0, 5.9], [-1.3, 5], [-1.9, 3.6]], -0.4, 0.05); k.slab(PALE, f, [[-1.3, 7.4], [1.3, 7.4], [0, 10.6]], -0.3, 0.12);
      for (const u of e < 0 ? [0] : [-2.6, 2.6]) { k.pane(PALE, f, u - 1, u + 1, 11, 14.2, 0.04); sash(k, f, 2, 2)(hole(u, 1.4, 11.4, 13.8), 0.07); }
      k.block(PALE, f, -1.2, 1.2, 18, 21.4, -2.6, -0.5); sash(k, f, 2, 2)(hole(0, 1.3, 18.8, 20.8), -0.46); k.slab(PALE, f, [[-1.35, 21.4], [1.35, 21.4], [0, 24]], -1.6, -0.45);
    }
    k.turn(-63.6);
    return save(k, "porte-cailhau", "Porte Cailhau", "w1093782523", at, "IGN's scan leaves the gate out, so its height of 35 m and its outline are from OpenStreetMap. The oval walls, cones, lantern, windows and colors are estimated from openly licensed photos of both sides on Wikimedia Commons.", { credit: "OpenStreetMap contributors", source: "https://www.openstreetmap.org/way/1093782523", license: "ODbL-1.0" });
  },
  /** The palace on the south side of the square. It was wrapped in scaffolding when the scan was made. */
  async customs() { return palaces("hotel-des-douanes", "Hôtel des Douanes", "r1201118", [44.84075, -0.56985], [{ ring: "customs", yard: "customsCourt", off: 0.9, thin: true, tower: { at: [36.3, -51.6], turn: 17, half: 8.7 }, gables: [[34, -39.5], [47.6, -48]] }], { replaces: ["w79757860"] }, "The outline and courtyard are from OpenStreetMap. This palace was under a scaffold roof when IGN scanned it, so its heights are copied from its twin across the square, which the scan measures. The lantern, windows, columns, balconies, dormers and colors are estimated from openly licensed photos of the square on Wikimedia Commons. The back and the courtyard copy the front, and the thin wall west of the courtyard is left out."); },
};

/** Palaces of one design: arches below, two rows of windows between flat columns, a balustrade, and a slate roof with dormers. Spots in `parts` count from [44.84135, -0.5702]. */
async function palaces(id, name, building, at, parts, o, notes) {
  const g = sea(at), k = masonry(), { s } = k, base = from(at)([44.84135, -0.5702]), Y = (z) => z - g, move = ([x, y]) => [x + base[0], y + base[1]], WALL = STONE, G0 = 5.7;
  const [GUT, STEEP, TOP] = [22.6, 27.4, 29.3];
  const facade = (f, court) => {
    const h = f.long / 2, n = near(f.long / 3.7), w = f.long / max(1, n), holes = [], mid = f.at(0, 0);
    if (n < 1 || w < 2.4) { k.pane(WALL, f, -h, h, Y(3), Y(GUT), 0); return; }
    for (let i = 0; i < n; i++) {
      const u = -h + w * (i + 0.5), wide = min(1.5, w * 0.44);
      holes.push(hole(u, wide + 0.75, Y(G0 + 0.25), Y(11.4), { deep: 0.45, arch: true, fill: sash(k, f, 2, 4) }), hole(u, wide, Y(13.5), Y(16.9), { deep: 0.32, fill: sash(k, f, 2, 5) }), hole(u, wide * 0.92, Y(18.5), Y(20.4), { deep: 0.3, fill: sash(k, f, 2, 3) }));
      k.block(TRIM, f, u - wide / 2 - 0.3, u + wide / 2 + 0.3, Y(17), Y(17.25), 0, 0.28); k.block(TRIM, f, u - 0.24, u + 0.24, Y(11.2), Y(11.95), 0, 0.3); k.block(TRIM, f, u - wide / 2 - 0.25, u + wide / 2 + 0.25, Y(18.2), Y(18.4), 0, 0.18);
      if (!court) { k.block(TRIM, f, u - 1.1, u + 1.1, Y(13.05), Y(13.25), 0, 0.7); k.row("metal #2f3131", f, u - 1.05, u + 1.05, 0.22, 0.045, Y(13.25), Y(14.15), 0.6, 0.65); k.block("metal #2f3131", f, u - 1.08, u + 1.08, Y(14.15), Y(14.22), 0.57, 0.67); }
      // A dormer over every other window.
      if (i % 2 === 0 && f.long > 9) { const e = 0.85, d0 = -3.1, d1 = -1.15; k.block(TRIM, f, u - e, u + e, Y(23.4), Y(25.5), d0, d1); k.pane(GLASS, f, u - 0.5, u + 0.5, Y(23.8), Y(25.2), d1 + 0.03); k.slab(LEAD, f, [[u - e - 0.15, Y(25.5)], [u + e + 0.15, Y(25.5)], [u + 0.5, Y(26.05)], [u - 0.5, Y(26.05)]], d0, d1 + 0.15); }
    }
    k.wall(WALL, f, -h, h, Y(3), Y(GUT - 1), 0, holes);
    for (let i = 0; i <= n; i++) { const u = min(h - 0.4, max(-h + 0.4, -h + w * i)); k.block(TRIM, f, u - 0.4, u + 0.4, Y(12.9), Y(20.8), 0, 0.24); k.block(TRIM, f, u - 0.5, u + 0.5, Y(20.8), Y(21.5), 0, 0.36); k.block(WALL, f, u - 0.5, u + 0.5, Y(3), Y(12), 0, 0.2); }
    if (!court) balusters(k, TRIM, f, -h, h, Y(GUT), Y(GUT + 1.05), 0.1, 3.7);
  };
  for (const p of parts) {
    const whole = plain(G[p.ring], at, 0, p.off), yard = p.yard && plain(G[p.yard], at, 0, 0.9), plan = yard ? openYard(whole, yard) : whole;
    for (const f of sides(plan)) facade(f, false);
    k.ledge(TRIM, plan, [[0, Y(12)], [0.22, Y(12.08)], [0.22, Y(12.4)], [0, Y(12.5)]]); k.ledge(TRIM, plan, [[0, Y(21.4)], [0.12, Y(21.5)], [0.12, Y(21.9)], [0.6, Y(22.2)], [0.7, Y(22.5)], [-0.5, Y(GUT)]]);
    const roof = p.thin ? [[-0.5, GUT], [-2.3, STEEP], [-3.6, TOP - 0.9]] : [[-0.5, GUT], [-2.9, STEEP], [-5.6, TOP]], end = roof.at(-1)[1];
    const rise = (t) => { for (let i = 1; i < roof.length; i++) { const [[a, p], [b, q]] = [roof[i - 1], roof[i]].map(([d, z]) => [-d, z]); if (t <= b) return p + ((q - p) * max(0, t - a)) / (b - a); } return end; }, rings = roof.map(([d]) => inward(plan, -d).map(([x, y, t]) => [x, Y(rise(t)), -y]));
    s.skin(SLATE, rings, { cap: false });
    cap(k, SLATE, rings.at(-1)); if (yard) k.lid("stone #aaa08c", whole, Y(6.1));
    for (const f of sides(plan)) if (f.long > 16) for (let u = -f.long / 2 + 9; u < f.long / 2 - 6; u += 15) k.block(TRIM, f, u - 1.1, u + 1.1, Y(STEEP - 0.5), Y(TOP + 1.7), -5.9, -5);
    if (p.hall) { const q = spin(box(-p.hall.wide, p.hall.wide, -p.hall.long, p.hall.long), p.hall.turn).map(([x, y]) => move([x + p.hall.at[0], y + p.hall.at[1]])); s.skin("glass #87959a", [[0, TOP - 0.2], [0, TOP + 0.5], [-5.5, TOP + 2.2]].map(([d, z]) => lift(grow(q, d), Y(z)))); }
    if (p.tower) {
      // The raised roof of a pavilion, and the lantern on it.
      const { half, turn } = p.tower, [x, n] = move(p.tower.at), q = spin(box(-half, half, -half, half), turn).map(([a, b]) => [a + x, b + n]);
      s.skin(SLATE, [[0, STEEP - 2.2], [-half * 0.22, 29.2], [-half * 0.5, 31], [-half * 0.68, 31.6]].map(([d, z]) => lift(grow(q, d), Y(z)))); const r = half * 0.32, f0 = 31.6;
      for (const f of sides(grow(q, -half * 0.68))) k.row("metal #6b7072", f, -f.long / 2, f.long / 2, 0.3, 0.06, Y(f0), Y(f0 + 0.9), -0.1, 0);
      k.turned(LEAD, x, n, [[r * 0.8, Y(f0)], [r * 0.8, Y(f0 + 0.9)], [r * 0.7, Y(f0 + 1)]], 8); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4; k.square(LEAD, x + r * 0.6 * cos(a), n + r * 0.6 * sin(a), [[0.15, Y(f0 + 0.9)], [0.13, Y(f0 + 3.6)]], (a * 180) / PI); }
      k.turned(LEAD, x, n, [[r * 0.72, Y(f0 + 3.5)], [r * 0.88, Y(f0 + 3.7)], [r * 0.86, Y(f0 + 3.95)], [r * 0.66, Y(f0 + 4.05)], [r * 0.64, Y(f0 + 4.8)], [r * 0.46, Y(f0 + 5.6)], [r * 0.18, Y(f0 + 6)], [0.12, Y(f0 + 6.6)]], 16); s.bar("metal #5b6062", [x, Y(f0 + 6.4), -n], [x, Y(f0 + 10.8), -n], 0.09);
    }
    // Pediments on the nearest wall to each spot.
    for (const q of p.gables ?? []) { const [x, n] = move(q), f = sides(plan).filter((e) => e.long > 7).sort((a, b) => hypot(a.mid[0] - x, a.mid[1] - n) - hypot(b.mid[0] - x, b.mid[1] - n))[0], w = min(6.6, f.long / 2 - 0.4); k.block(TRIM, f, -w, w, Y(21.4), Y(22.7), -0.4, 0.75); k.slab(WALL, f, [[-w, Y(22.7)], [w, Y(22.7)], [0, Y(25.6)]], -1.4, 0.35); for (const e of [-1, 1]) s.bar(TRIM, f.at(e * (w + 0.35), Y(22.75), -0.2), f.at(0, Y(25.85), -0.2), 1.8, 0.36); for (const u of [-w + 0.7, -w * 0.36, w * 0.36, w - 0.7]) { const [a, , b] = f.at(u, 0, 0.45); column(k, TRIM, a, -b, Y(12.6), Y(21.4), 0.42); } }
  }
  return save(k, id, name, building, at, notes, o);
}

fs.mkdirSync(folder, { recursive: true });
for (const [name, make] of Object.entries(draw)) if (!only || only === name) await make();
