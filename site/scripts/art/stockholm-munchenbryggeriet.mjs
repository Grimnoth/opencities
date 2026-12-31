// Münchenbryggeriet in Stockholm, drawn in code: the old brewery on Söder Mälarstrand, with its boiler house on the hill.
// The plan and the height of each part are from OpenStreetMap. Windows, gables, roofs and colors are estimated from the openly licensed photos listed in SOURCES.md in Stockholm's folder.
// Run with: node site/scripts/art/stockholm-munchenbryggeriet.mjs. Run it once after npm run new: the houses' outlines, which stop people who walk, leave the map with the first run.
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { kit, more, plan, spread, turned } from "./stockholm-kit.mjs";

const { max, min, hypot, round, abs } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-munchenbryggeriet.mjs", CREDIT = "Landmark drawings for OpenCities, by jgerell";
const BRICK = "brick #a4553c", PALE = "brick #b4684a", STONE = "ashlar #b5ae9f", TRIM = "stone #cdbfa6", CREAM = "paint #e6ddc8", SLATE = "metal #69727a", LEAD = "metal #7d8a8b", DARK = "metal #3d4347", SASH = "paint #46534f", BAR = "paint #7b8780", PANE = "glass #3a4750", SOOT = "brick #7f4533", BASE = -5;
const O = [-1030, -592], c = kit({ o: O, u: [1, 0], trim: TRIM, pane: PANE }), { s, P, land, front } = c, x = more(c), g = plan(c);
/** Corners in meters from the map's center, on the building's own axes and counterclockwise. */
const at = (flat) => turned(Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] - O[0], flat[i * 2 + 1] - O[1]]));
const U = (e) => e - O[0], V = (n) => n - O[1];

// ---------------------------------------------------------------- The parts, each with the height of its walls and what covers it
const PARTS = [
  { id: "west", z: 22.4, look: "long", ring: at([-1072.5, -593.5, -1097, -593.5, -1102, -593.5, -1108, -591, -1113, -587.5, -1116.5, -582, -1118, -575.5, -1130.5, -575.5, -1150.5, -576, -1172.5, -577.5, -1170.5, -597, -1151, -596, -1148, -595.5, -1145.5, -595.5, -1145.5, -606, -1122, -606.5, -1122, -609, -1119.5, -609, -1119.5, -611.5, -1113, -613.5, -1114.5, -616.5, -1102.5, -620.5, -1099, -609.5, -1085.5, -613.5, -1089.5, -625, -1069.5, -631.5, -1064, -634, -1064, -621.5, -1084, -616, -1082, -609, -1071.5, -611.5, -1071.5, -609, -1063, -609, -1063, -607, -1056, -607, -1056, -593.5]) },
  { id: "tower", z: 25, look: "tower", ring: at([-1181.5, -578.5, -1181, -584.5, -1180.5, -589, -1183.5, -598, -1170.5, -597, -1172.5, -577.5]) },
  { id: "stair", z: 27.5, look: "west", ring: at([-1180.5, -589, -1187, -589.5, -1186.5, -593.5, -1186, -598, -1183.5, -598]) },
  { id: "block", z: 26, look: "block", ring: at([-1051, -622.5, -1048, -622.5, -1048, -621.5, -1039, -621, -1029, -621, -1029.5, -593, -1050.5, -593, -1056, -593.5, -1056, -607, -1051, -607]) },
  { id: "east", z: 19.6, look: "east", attic: true, ring: at([-996.5, -621, -982, -620.5, -943, -621, -943, -605, -963, -605, -963, -600.5, -966.5, -600.5, -966.5, -592.5, -990.5, -592.5, -1014, -593, -1029.5, -593, -1029, -621, -1005, -621]) },
  { id: "hoist", z: 26, look: "plain", ring: at([-1005, -621, -1004.5, -627, -996.5, -627, -996.5, -621]) },
  { id: "step1", z: 10.4, look: "step", ring: at([-943, -592, -948, -592.5, -966.5, -592.5, -966.5, -596, -943, -596.5]) },
  { id: "step2", z: 13.4, look: "step", ring: at([-966.5, -600.5, -943, -601, -943, -596.5, -966.5, -596]) },
  { id: "step3", z: 17.4, look: "step", ring: at([-963, -600.5, -963, -605, -943, -605, -943, -601]) },
  { id: "yard", z: 8, look: "plain", ring: at([-886, -606.5, -889.5, -592, -919, -597.5, -924, -597.5, -936.5, -597, -943, -592, -943, -612, -886, -613]) },
  { id: "south1", z: 16.5, look: "plain", roof: 5, ring: at([-886, -613, -943, -612, -943, -626, -886.5, -627]) },
  { id: "south2", z: 16.5, look: "plain", roof: 5, ring: at([-943.5, -640.5, -913, -642, -886.5, -642.5, -886.5, -627, -943, -626]) },
  { id: "east2", z: 22.5, look: "plain", roof: 3, ring: at([-875.5, -643, -875, -604.5, -879, -604, -886, -606.5, -886, -613, -886.5, -627, -886.5, -642.5]) },
  { id: "east3", z: 16.5, look: "plain", roof: 1.5, ring: at([-879, -604, -881.5, -591, -889.5, -592, -886, -606.5]) },
  { id: "gate", z: 10.5, look: "plain", roof: 2.5, ring: at([-881.5, -591, -884, -582, -920.5, -588, -919, -597.5, -889.5, -592]) },
  { id: "wing", z: 17.5, look: "arched", ring: at([-1151, -596, -1151, -607.5, -1147.5, -611, -1122.5, -611, -1123, -612.5, -1116.5, -615, -1118, -618.5, -1095.5, -626, -1070.5, -634, -1069.5, -631.5, -1089.5, -625, -1102.5, -620.5, -1114.5, -616.5, -1113, -613.5, -1119.5, -611.5, -1119.5, -609, -1145.5, -608.5, -1148.5, -606, -1148, -595.5]) },
  { id: "inner", z: 22.5, look: "plain", ring: at([-1148, -595.5, -1148.5, -606, -1145.5, -608.5, -1122, -609, -1122, -606.5, -1145.5, -606, -1145.5, -595.5]) },
  { id: "loft", z: 29.5, look: "plain", roof: 2.5, ring: at([-1102.5, -620.5, -1089.5, -625, -1085.5, -613.5, -1099, -609.5]) },
  { id: "low", z: 8.5, look: "plain", ring: at([-1066, -635.5, -1071, -642.5, -1064.5, -643, -1047.5, -642.5, -1048, -622.5, -1051, -622.5, -1051, -634, -1064, -634]) },
  { id: "malt", z: 36, look: "malt", ring: at([-1064, -634, -1051, -634, -1051, -607, -1056, -607, -1056.5, -618, -1064, -618]) },
  { id: "rear", z: 29.5, look: "plain", roof: 2.4, ring: at([-1064, -618, -1056.5, -618, -1056, -607, -1063, -607, -1063, -609, -1071.5, -609, -1071.5, -611.5, -1082, -609, -1084, -616, -1064, -621.5]) },
];

/** A window with a dark sash, two bars and a light stone over it. */
const pane = (f, t, z0, z1, w, { arch = false, stone = true, out = 0 } = {}) => {
  if (arch) { f.arch(SASH, t, w + 0.24, z0 - 0.12, z1 + 0.12, out + 0.05, 6); f.arch(PANE, t, w, z0, z1, out + 0.1, 6); } else { f.panel(SASH, t - w / 2 - 0.12, t + w / 2 + 0.12, z0 - 0.12, z1 + 0.12, out + 0.05); f.panel(PANE, t - w / 2, t + w / 2, z0, z1, out + 0.1); }
  f.panel(BAR, t - 0.04, t + 0.04, z0, z1 - (arch ? 0.05 : 0), out + 0.14); const m = arch ? z1 - w / 2 : z0 + (z1 - z0) * 0.62; f.panel(BAR, t - w / 2, t + w / 2, m - 0.04, m + 0.04, out + 0.14);
  if (stone) f.panel(TRIM, t - w / 2 - 0.25, t + w / 2 + 0.25, z0 - 0.42, z0 - 0.14, out + 0.08);
};
const set = (f, t, n, step, ...rest) => { for (const d of spread(n, (-n * step) / 2, (n * step) / 2)) pane(f, t + d, ...rest); };
const band = (f, z, t0 = 0, t1 = f.long) => f.slab(TRIM, t0, t1, z, z + 0.28, 0, 0.12);
/** The brick cornice: a frieze of small shaded arches under a ledge. */
const cornice = (f, z, t0 = 0, t1 = f.long) => { const n = round((t1 - t0) / 1.1); for (const t of spread(n, t0, t1)) f.arch(SOOT, t, 0.66, z - 1.15, z - 0.45, 0.09, 4); f.slab(TRIM, t0 - 0.1, t1 + 0.1, z - 0.35, z, 0, 0.5); };
const quoins = (f, t, z0, z1, w = 0.9) => { for (let z = z0, k = 0; z < z1 - 0.3; z += 0.62, k++) { const l = k % 2 ? w * 0.6 : w; f.panel(TRIM, t - l / 2, t + l / 2, z, min(z1, z + 0.6), 0.17); } };
/** A stepped gable over a wall, with a small roof that runs back into the one behind. */
function gable(f, t, w, z0, z1, { mat = BRICK, deep = 7, roof = SLATE, steps = 4, out = 0.14 } = {}) {
  const line = [[t - w / 2, z0], [t + w / 2, z0]], r = [], h = (z1 - z0) / (steps + 0.6); for (let k = 0; k < steps; k++) { const half = (w / 2) * (1 - k / steps), next = (w / 2) * (1 - (k + 1) / steps); r.push([half, z0 + h * (k + 0.75)], [max(next, 0.45), z0 + h * (k + 1.15)]); }
  for (const [d, z] of r) line.push([t + d, z]); line.push([t + 0.45, z1], [t - 0.45, z1]); for (const [d, z] of [...r].reverse()) line.push([t - d, z]);
  f.fan(mat, [[t, z0], ...line.slice(1), line[0]], out); f.fan(mat, [[t, z0], line[0], ...line.slice(1).reverse()].map((p) => p), out - 0.5);
  for (let k = 1; k < line.length; k++) { const a = line[k], b = line[(k + 1) % line.length]; s.quad(TRIM, f.at(...a, out + 0.12), f.at(...a, out - 0.55), f.at(...b, out - 0.55), f.at(...b, out + 0.12)); }
  f.box(TRIM, t, 1.15, z1, z1 + 0.35, out - 0.6, out + 0.2); f.box(TRIM, t, 0.6, z1 + 0.35, z1 + 1.1, out - 0.45, out + 0.05);
  const top = z1 - h * 0.7, a = f.at(t - w / 2, z0, out - 0.5), b = f.at(t + w / 2, z0, out - 0.5), p = f.at(t, top, out - 0.5), q = f.at(t, top, -deep); s.quad(roof, a, p, q, f.at(t - w / 2, z0, -deep)); s.quad(roof, p, b, f.at(t + w / 2, z0, -deep), q);
}
/** A small three-cornered dormer on a slope, `back` meters behind the wall. */
const dormer = (f, t, z, back, w = 1.5, h = 1.45) => { const l = f.at(t - w / 2, z, -back), r = f.at(t + w / 2, z, -back), p = f.at(t, z + h, -back), q = f.at(t, z + h, -back - 2); s.tri(LEAD, l, r, p); f.fan(PANE, [[t - w * 0.27, z + 0.12], [t + w * 0.27, z + 0.12], [t, z + h * 0.72]], -back + 0.05); s.quad(SLATE, l, p, q, f.at(t - w / 2, z, -back - 2)); s.quad(SLATE, p, r, f.at(t + w / 2, z, -back - 2), q); };

// ---------------------------------------------------------------- Walls
/** The wall of the granite ground floor, with a pointed or round window in each bay. */
const ground = (f, n, w = 2) => { f.slab(STONE, 0, f.long, BASE, 7, 0, 0.22); f.slab(TRIM, 0, f.long, 6.9, 7.25, 0, 0.35); for (const t of spread(n, 0.3, f.long - 0.3)) { f.arch(TRIM, t, w + 0.9, 1.4, 5.9, 0.26, 8); pane(f, t, 1.6, 5.4, w, { arch: true, stone: false, out: 0.24 }); } };
const LOOKS = {
  /** The long wing: arched windows at the bottom, threes above and a row of small arches under the cornice. */
  long(f) {
    const n = max(1, round(f.long / 4.3)), w = f.long / n; ground(f, n, min(2, w * 0.45));
    for (const t of spread(n, 0, f.long)) { pane(f, t, 8, 11, min(1.9, w * 0.42), { arch: true }); set(f, t, 3, min(1.05, w * 0.26), 12.6, 14.3, min(0.75, w * 0.2), {}); set(f, t, 3, min(1.05, w * 0.26), 15.9, 17.6, min(0.75, w * 0.2), {}); set(f, t, 3, min(1.05, w * 0.26), 19.1, 20.6, min(0.7, w * 0.19), { arch: true, stone: false }); }
    for (const z of [11.7, 15, 18.3]) band(f, z); cornice(f, 22.4);
  },
  tower(f) { const n = max(1, round(f.long / 5)); ground(f, n, 1.5); for (const t of spread(n, 0.6, f.long - 0.6)) { set(f, t, 2, 1.7, 8, 10.8, 1.1, { arch: true }); set(f, t, 3, 1.15, 12.6, 14.3, 0.8, {}); set(f, t, 3, 1.15, 15.9, 17.6, 0.8, {}); set(f, t, 4, 0.95, 19.4, 21, 0.65, { arch: true }); set(f, t, 3, 1.3, 22.6, 24, 0.85, {}); } for (const z of [11.7, 18.3, 21.8]) band(f, z); quoins(f, 0.5, 7.3, 24.6); quoins(f, f.long - 0.5, 7.3, 24.6); cornice(f, 25); },
  /** The tower's sides over the hill: rows of arches, light bands and corner stones. */
  west(f, low, z) {
    const n = max(1, round(f.long / 4.6)); for (const t of spread(n, 0.8, f.long - 0.8)) { const e = max(low, land(...f.mid(t))); for (const a of [8.6, 12.4, 15.7]) if (a > e + 0.5) set(f, t, 2, 1.7, a, a + 1.8, 1.1, {}); if (e < 19) set(f, t, 4, 0.98, 19.4, 21, 0.66, { arch: true }); if (e < 22 && z < 26) set(f, t, 3, 1.35, 22.6, 24, 0.9, { stone: false }); }
    for (const a of [18.3, 21.8]) if (a > low) band(f, a); for (const t of [0.5, f.long - 0.5]) quoins(f, t, max(low, 0), z - 0.4); cornice(f, z);
  },
  block(f) {
    if (f.long < 8) return LOOKS.plain(f, BASE, 26); ground(f, 6, 1.9);
    for (const t of spread(6, 0.8, f.long - 0.8)) { set(f, t, 2, 1.45, 8, 9.9, 0.95, {}); set(f, t, 2, 1.45, 10.4, 12.4, 0.95, { arch: true }); set(f, t, 2, 1.45, 14, 15.8, 0.95, {}); set(f, t, 2, 1.45, 17.4, 19.2, 0.95, {}); set(f, t, 2, 1.45, 21.4, 24, 0.95, {}); }
    for (const z of [13, 20.4]) band(f, z); quoins(f, 0.5, 7.3, 25); quoins(f, f.long - 0.5, 7.3, 25); cornice(f, 26);
  },
  east(f) {
    const n = max(1, round(f.long / 8.6)); ground(f, n, 2.7);
    for (const t of spread(n, 0, f.long)) { set(f, t, 3, 1.7, 7.9, 9.5, 1.05, {}); set(f, t, 3, 1.7, 9.95, 10.75, 1.05, { stone: false }); set(f, t, 3, 1.7, 11.2, 13.1, 1.05, { arch: true, stone: false }); for (const d of [-1.9, 1.9]) { set(f, t + d, 2, 1.6, 14.6, 16.2, 1.05, {}); set(f, t + d, 2, 1.6, 17.2, 18.7, 1.05, { stone: false }); } }
    for (const z of [9.6, 14]) band(f, z); band(f, 19.1);
  },
  /** The glazed terraces at the east end: brick below, and long rows of glass above. */
  step(f, low, z) { if (low < 1) { f.slab(STONE, 0, f.long, BASE, 4.6, 0, 0.2); for (const t of spread(max(1, round(f.long / 4)), 0.2, f.long - 0.2)) { pane(f, t, 1.4, 3.8, 1.5, { stone: false, out: 0.2 }); pane(f, t, 5.4, 7, 1.4, { arch: true }); } } const a = max(low, z - 2.6), n = max(1, round(f.long / 1.5)); f.slab(DARK, 0, f.long, a, z, 0, 0.12); for (const t of spread(n, 0.15, f.long - 0.15)) f.panel(PANE, t - 0.6, t + 0.6, a + 0.5, z - 0.5, 0.16); },
  /** The wing at the yard: tall arches, and pointed ones over them. */
  arched(f, low, z) { const n = max(1, round(f.long / 4.6)); for (const t of spread(n, 0, f.long)) { const [e, m] = [land(...f.mid(t)), max(low, land(...f.mid(t)))]; if (e < 8 && low < 3) pane(f, t, max(m + 0.8, 6.4), 11.4, 2.1, { arch: true }); if (m < 11.6) pane(f, t, 12.6, 15.6, 1.3, { arch: true }); } cornice(f, z); },
  malt(f, low, z) { for (const t of spread(max(1, round(f.long / 5)), 0, f.long)) { const e = max(low, land(...f.mid(t))); for (const a of [10, 14, 18, 22, 26.5]) if (a > e + 1) set(f, t, 2, 1.8, a, a + 1.9, 1.15, {}); if (e < 29) { f.arch(TRIM, t, 3.4, 29.8, 33.4, 0.08, 9); pane(f, t, 30.2, 32.9, 2.6, { arch: true, stone: false, out: 0.06 }); } } for (const a of [12.8, 25, 29]) if (a > low) band(f, a); cornice(f, z); },
  plain(f, low, z) { if (f.long < 2.6) return; const n = max(1, round(f.long / 4.4)); for (const t of spread(n, 0, f.long)) { const e = max(low, land(...f.mid(t))); for (let a = 1.6; a < z - 2.4; a += 3.5) if (a > e + 0.6) set(f, t, 2, 1.6, a, a + 1.8, 1.05, { stone: false }); } if (z > low + 2) f.slab(TRIM, 0, f.long, z - 0.35, z, 0, 0.4); },
};

const tops = (p) => { let best = null; for (const q of PARTS) if (inside(p, q.ring)) best = max(best ?? 0, q.z); return best; };
for (const part of PARTS) {
  const { ring, z, look } = part;
  ring.forEach((a, i) => {
    // A side is cut where another part's corner touches it, since each piece can have another neighbor
    const b = ring[(i + 1) % ring.length], long = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], cuts = [0, long];
    for (const q of PARTS) if (q !== part) for (const p of q.ring) { const t = (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]; if (t > 0.6 && t < long - 0.6 && abs((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) < 0.6) cuts.push(t); }
    cuts.sort((p, q) => p - q); const runs = [];
    for (let k = 0; k + 1 < cuts.length; k++) { if (cuts[k + 1] - cuts[k] < 0.05) continue; const m = (cuts[k] + cuts[k + 1]) / 2, low = tops([a[0] + d[0] * m + d[1] * 0.9, a[1] + d[1] * m - d[0] * 0.9]) ?? BASE, last = runs.at(-1); if (last?.low === low) last.t1 = cuts[k + 1]; else runs.push({ t0: cuts[k], t1: cuts[k + 1], low }); }
    for (const { t0, t1, low } of runs) {
      if (low >= z) continue; const spot = (t) => [a[0] + d[0] * t, a[1] + d[1] * t], f = front(spot(t0), spot(t1)); f.mid = (t) => [a[0] + d[0] * (t0 + t) + d[1] * 1.2, a[1] + d[1] * (t0 + t) - d[0] * 1.2];
      f.panel(look === "step" || part.id === "stair" ? PALE : BRICK, 0, f.long, max(BASE, low), z);
      const north = -d[0] > 0.2, main = ["long", "tower", "block", "east"].includes(look), high = land(...f.mid(f.long / 2)) > 4.5; if (f.long < 1.4) continue;
      if (main && low === BASE && !high && (north || look === "long" && d[1] > 0.2 && spot(t0)[0] < U(-1095))) LOOKS[look](f); else LOOKS[look === "tower" ? "west" : main ? "plain" : look](f, low, z);
    }
  });
  if (part.roof) g.roof(SLATE, ring, [[z, -0.3], [z + part.roof, 5.2]].map(([h, i]) => [h, part.id === "gate" || part.id === "east3" || part.id === "rear" ? min(i, 3) : i])); else g.top(look === "step" ? DARK : LEAD, ring, z);
}

// ---------------------------------------------------------------- The long slate roof, which follows the bend of the street
{
  const N = [[-1056, -593.5], [-1072.5, -593.5], [-1097, -593.5], [-1102, -593.5], [-1108, -591], [-1113, -587.5], [-1116.5, -582], [-1118, -575.5], [-1130.5, -575.5], [-1150.5, -576], [-1172.5, -577.5]], R = [[-1056, -600.6], [-1072.5, -601], [-1098, -601.4], [-1105, -601.2], [-1112.5, -598.6], [-1119, -594], [-1124, -588], [-1126.5, -585], [-1131, -585], [-1150.5, -585.4], [-1172, -586.6]], B = [[-1056, -607], [-1072.5, -609], [-1099, -609.8], [-1108, -611.5], [-1118, -608.5], [-1122, -606.5], [-1128, -606], [-1134, -606], [-1145, -599], [-1150.5, -596], [-1171, -597]];
  const q = ([e, n], z) => P(U(e), V(n), z), E = 22.4, T = 29.3; for (let i = 0; i + 1 < N.length; i++) { s.quad(SLATE, q(N[i + 1], E), q(N[i], E), q(R[i], T), q(R[i + 1], T)); s.quad(SLATE, q(B[i], E + 0.02), q(B[i + 1], E + 0.02), q(R[i + 1], T), q(R[i], T)); }
  const seg = (i, j) => front([U(N[i][0]), V(N[i][1])], [U(N[j][0]), V(N[j][1])]);
  const gables = [-1076.6, -1134], near = (e, r) => gables.some((k) => abs(k - e) < r);
  for (const [i, j] of [[0, 3], [3, 4], [4, 5], [5, 6], [7, 9], [9, 10]]) { const f = seg(i, j), n = max(1, round(f.long / 3.4)); for (const t of spread(n, 0, f.long)) { const e = N[i][0] + ((N[j][0] - N[i][0]) * t) / f.long; if (near(e, 6.4)) continue; dormer(f, t, E + 1.35, 1.35); if (f.long > 12) dormer(f, t + 1.5 > f.long ? t : t + 1.5, E + 4, 4.1, 1.2, 1.1); } }
  // The narrow gable with its quoins, and the wide one with three tall windows
  { const f = front([U(-1072.5), V(-593.5)], [U(-1080.7), V(-593.5)]), m = f.long / 2; f.slab(BRICK, 0, f.long, 21, 23, 0, 0.12); for (const t of [0.4, f.long - 0.4]) quoins(f, t, 7.3, 22.8); gable(f, m, 8, 22.8, 31.4); pane(f, m, 24.4, 27, 0.9, { arch: true, out: 0.14 }); }
  { const f = front([U(-1128), V(-575.5)], [U(-1140), V(-575.75)]), m = f.long / 2; f.slab(BRICK, 0, f.long, 21, 23, 0, 0.12); gable(f, m, 12, 22.8, 32.4, { deep: 9, steps: 5 }); for (const d of [-2.4, 0, 2.4]) pane(f, m + d, 23.4, 26, 1.5, { arch: true, out: 0.16 }); set(f, m, 2, 1.1, 27.6, 29, 0.6, { arch: true, stone: false, out: 0.16 }); }
  // Two round turrets on stone feet
  for (const [e, n] of [[-1118, -575.4], [-1150.5, -575.9]]) { const [u, v] = [U(e), V(n)]; x.turned(TRIM, u, v, [[8, 0.15], [9.6, 0.7], [10.2, 0.75], [11.6, 1.35], [12.4, 1.4]], 10); x.turned(BRICK, u, v, [[12.4, 1.25], [24.4, 1.25]], 10); for (const z of [15, 18.3, 21.8]) x.turned(TRIM, u, v, [[z, 1.32], [z + 0.28, 1.32]], 10); x.turned(TRIM, u, v, [[24.3, 1.35], [24.9, 1.65], [25.2, 1.65]], 10); x.turned(DARK, u, v, [[25.2, 1.6], [26.4, 1.05], [31, 0.06]], 10); s.bar(DARK, P(u, v, 30.8), P(u, v, 33.2), 0.1); }
}

// ---------------------------------------------------------------- The west tower: a lead-clad attic, a steep roof and two spires
{
  const [u0, u1, v0, v1] = [U(-1181.2), U(-1171.3), V(-597.2), V(-578.4)], m = (u0 + u1) / 2; x.tiers(LEAD, [u0, u1, v0, v1], [[25, 0.2], [29.4, 0.5]]); x.tiers(LEAD, [u0, u1, v0, v1], [[29.3, 0], [33.2, 2.1], [37, 4.1]]);
  const w = front([u0, v1], [u0, v0]); for (const t of spread(3, 4.4, w.long - 3.2)) { pane(w, t, 25.7, 27.3, 1.9, { stone: false, out: 0.05 }); w.slab(LEAD, t - 1.5, t + 1.5, 27.8, 31.2, -3, 0.12); pane(w, t, 28.2, 31, 1.9, { arch: true, stone: false, out: 0.14 }); s.tri(LEAD, w.at(t - 1.7, 31.2, 0.2), w.at(t + 1.7, 31.2, 0.2), w.at(t, 32.7, 0.2)); s.quad(LEAD, w.at(t - 1.7, 31.2, 0.2), w.at(t, 32.7, 0.2), w.at(t, 32.7, -3), w.at(t - 1.7, 31.2, -3)); s.quad(LEAD, w.at(t, 32.7, 0.2), w.at(t + 1.7, 31.2, 0.2), w.at(t + 1.7, 31.2, -3), w.at(t, 32.7, -3)); }
  for (const v of [v0 + 4.6, v1 - 4.6]) { x.tiers(LEAD, [m - 0.9, m + 0.9, v - 0.9, v + 0.9], [[35.5, 0], [38.6, 0]]); x.tiers(DARK, [m - 0.8, m + 0.8, v - 0.8, v + 0.8], [[38.6, 0], [40.4, 0]]); x.tiers(LEAD, [m - 1.1, m + 1.1, v - 1.1, v + 1.1], [[40.4, 0], [43, 1.06]]); } s.bar(DARK, P(m, v0 + 5, 37.8), P(m, v1 - 5, 37.8), 0.07);
  { const f = front([U(-1172.5), V(-577.5)], [U(-1181.5), V(-578.5)]), t = f.long / 2; gable(f, t, 8.8, 25, 35, { deep: 5, roof: LEAD }); set(f, t, 2, 1.6, 26, 27.8, 0.9, { out: 0.16 }); pane(f, t, 29.4, 31.4, 0.7, { arch: true, out: 0.16 }); }
  x.tiers(LEAD, [U(-1187.3), U(-1180.4), V(-598.3), V(-589)], [[27.4, 0], [30.6, 0]]); x.tiers(LEAD, [U(-1187.3), U(-1180.4), V(-598.3), V(-589)], [[30.6, -0.3], [32.2, 2]]); x.turned(SOOT, U(-1184), V(-594), [[31, 0.6], [33.4, 0.55]], 8);
}

// ---------------------------------------------------------------- The tall block: a gabled roof from the east that meets a steep pyramid
{
  const E = 26, [n, h] = [V(-593.3), V(-621.2)], v = (n + h) / 2, [e, w] = [U(-1029.2), U(-1056)];
  s.quad(LEAD, P(U(-1046), h, E), P(e, h, E), P(e, v, 35), P(U(-1046), v, 35)); s.quad(LEAD, P(e, n, E), P(U(-1046), n, E), P(U(-1046), v, 35), P(e, v, 35)); { const f = front([e, h], [e, n]), t = f.long / 2; f.fan(PALE, [[0, E], [f.long, E], [t, 35.2]], 0.1); pane(f, t, 28.4, 31.8, 1.3, { arch: true, out: 0.12 }); for (const d of [-2, 2]) pane(f, t + d, 28.4, 30.8, 0.7, { stone: false, out: 0.12 }); for (const d of [-7, 7]) pane(f, t + d, 27, 28.8, 1, { arch: true, out: 0.12 }); for (const k of [-1, 1]) s.bar(TRIM, f.at(t + (k * f.long) / 2, E, 0.15), f.at(t, 35.3, 0.15), 0.35); }
  const pyramid = [[E, 0], [31, 4], [38, 8.6]]; x.tiers(LEAD, [w, U(-1037.5), h, n], pyramid.map(([z, i]) => [z, min(i, 8.6)])); const m = (w + U(-1037.5)) / 2; x.tiers(DARK, [m - 1.3, m + 1.3, v - 5.4, v + 5.4], [[37.4, 0], [39.6, 0]]); x.tiers(LEAD, [m - 1.6, m + 1.6, v - 5.7, v + 5.7], [[39.6, 0], [40.3, 1.4]]);
  { const f = front([U(-1042.6), n], [U(-1053.4), n]), t = f.long / 2; gable(f, t, 10.8, E, 37, { deep: 8, roof: LEAD, steps: 5 }); f.arch(SOOT, t, 1.7, 26.4, 32.6, 0.17, 8); pane(f, t, 27.6, 30.4, 0.9, { arch: true, out: 0.19 }); }
  { const f = front([e, n], [U(-1037.5), n]); for (const t of [2.4, 5.8]) { f.box(DARK, t, 1.7, 27.2, 29, -3.6, -1.6); f.panel(PANE, t - 0.6, t + 0.6, 27.5, 28.7, -1.54); } } x.turned(LEAD, U(-1034), v, [[34, 0.9], [36.6, 0.9], [36.8, 0.5], [38.6, 0.5], [38.8, 0.85], [39.6, 0.5]], 8);
}

// ---------------------------------------------------------------- The east wing: a glazed attic, and the gable with its balcony
{
  const attic = at([-982, -620.5, -943, -621, -943, -605, -963, -605, -966.5, -600.5, -966.5, -592.5, -990.5, -592.5, -1014, -593, -1029.5, -593, -1029, -621]); s.skin(DARK, [19.6, 23].map((z) => attic.map((p) => P(...p, z))), { cap: false }); g.roof(LEAD, attic, [[23, -0.35], [23.4, -0.35], [24.4, 5]]);
  for (const [a, b] of [[-966.5, -1004.2], [-1013.4, -1029.2]]) { const f = front([U(a), V(-592.6)], [U(b), V(-593)]); for (const t of spread(round(f.long / 5.4), 0, f.long)) set(f, t, 3, 1.5, 20.4, 22.4, 1.25, { stone: false, out: 0.06 }); }
  { const f = front([U(-943), V(-621)], [U(-943), V(-605)]); for (const t of spread(3, 0, f.long)) set(f, t, 3, 1.5, 20.4, 22.4, 1.25, { stone: false, out: 0.06 }); }
  { const f = front([U(-1004.2), V(-592.8)], [U(-1013.4), V(-593)]), t = f.long / 2; f.box(BRICK, t, f.long, 19, 23.6, -7, 0.16); gable(f, t, f.long, 23.6, 29.4, { deep: 7, out: 0.18 }); set(f, t, 2, 1.8, 20.6, 22.8, 1.2, { stone: false, out: 0.18 }); f.box(DARK, t, 7.4, 19.5, 19.8, 0.1, 1.9); f.panel(DARK, t - 3.7, t + 3.7, 20.7, 20.8, 1.88); for (const d of spread(9, -3.7, 3.7)) s.bar(DARK, f.at(t + d, 19.8, 1.85), f.at(t + d, 20.8, 1.85), 0.07); }
  // The big arch of the drive at the terraces
  { const f = front([U(-944), V(-592.1)], [U(-949.5), V(-592.5)]); f.arch(TRIM, f.long / 2, 4.6, -1, 4.4, 0.3, 10); f.arch("paint #26292b", f.long / 2, 3.8, -1, 3.9, 0.34, 10); }
}

// ---------------------------------------------------------------- The wing at the yard: a slate slope with a glazed top, the round stair tower, and the roof of the malt house
{
  const a = [U(-1118), V(-618.5)], b = [U(-1070.5), V(-634)], f = front(a, b), d = [(b[0] - a[0]) / f.long, (b[1] - a[1]) / f.long], n = round(f.long / 5); s.quad(SLATE, f.at(0, 17.5, 0.3), f.at(f.long, 17.5, 0.3), f.at(f.long, 20.4, -2.4), f.at(0, 20.4, -2.4)); f.panel(DARK, 0, f.long, 20.4, 23, -2.4); s.quad(DARK, f.at(0, 23, -2), f.at(f.long, 23, -2), f.at(f.long, 23.6, -7), f.at(0, 23.6, -7)); for (const t of spread(n, 0, f.long)) set(f, t, 2, 1.7, 20.9, 22.6, 1.5, { stone: false, out: -2.35 });
  const [u, v] = [U(-1067.2), V(-634)]; x.turned(STONE, u, v, [[BASE, 3.5], [8.6, 3.5]], 18); x.turned(BRICK, u, v, [[8.5, 3.3], [24.6, 3.3]], 18); x.turned(TRIM, u, v, [[24.4, 3.35], [25.4, 3.8], [25.7, 3.8]], 18); x.turned(BRICK, u, v, [[25.6, 3.6], [28.4, 3.6]], 18); x.turned(TRIM, u, v, [[28.4, 3.65], [28.8, 3.95], [29.5, 3.95], [29.5, 3.4]], 18);
  const stair = front([u - 3, v - 3.42], [u + 3, v - 3.42]); for (const z of [10, 13.2, 16.4, 20]) for (const t of [2.1, 3.9]) pane(stair, t, z, z + 1.9, 0.9, { arch: z === 20, stone: false }); for (const t of spread(5, 1, 5)) stair.panel(PANE, t - 0.25, t + 0.25, 26.2, 27.6, 0.32);
  const m = [U(-1064), U(-1051), V(-634), V(-618)]; x.tiers(LEAD, m, [[36, -0.4], [39, 3.6]]);
}

// ---------------------------------------------------------------- The boiler house on the hill. The tall chimney beside it is on the map already
{
  const hall = at([-1092, -664, -1081.5, -665.5, -1074.5, -652.5, -1092, -643.5, -1100.5, -659.5]), box = at([-1100.5, -659.5, -1082.4, -668.6, -1074.5, -652.5, -1092, -643.5]), low = at([-1096.5, -641, -1100, -637, -1111, -633.5, -1125, -629, -1126, -633.5, -1123, -635.5, -1100, -645.5]), side = at([-1081.5, -665.5, -1076, -668.5, -1069, -655.5, -1074.5, -652.5]), west = at([-1096.5, -641, -1100, -645.5, -1105.5, -657, -1100.5, -659.5, -1092, -643.5]);
  const foot = (r) => min(...r.map((p) => land(...p))), Z = foot(hall), block = (r, h, draw) => { const z = foot(r); r.forEach((a, i) => { const f = front(a, r[(i + 1) % r.length]); f.panel(PALE, 0, f.long, z - 4, z + h); f.slab(TRIM, 0, f.long, z + h - 0.4, z + h, 0, 0.35); draw?.(f, z, h); }); g.top(LEAD, r, z + h); };
  const holes = (f, z, h) => { for (const t of spread(max(1, round(f.long / 4.2)), 0, f.long)) if (h > 6) pane(f, t, z + h - 4.6, z + h - 1.6, 1.4, { arch: true }); }; block(low, 9); block(side, 25.5, holes); block(west, 30, holes);
  // The hall has a tall white blind arch in each bay and stepped gable ends with a chimney on top
  box.forEach((a, i) => { const f = front(a, box[(i + 1) % 4]); f.panel(PALE, 0, f.long, Z - 4, Z + 32.5); for (const t of spread(max(3, round(f.long / 4.4)), 0.6, f.long - 0.6)) { f.arch(TRIM, t, 2.1, Z + 24.4, Z + 30.4, 0.08, 8); f.arch(CREAM, t, 1.6, Z + 24.7, Z + 30, 0.12, 8); } f.slab(TRIM, 0, f.long, Z + 23, Z + 23.3, 0, 0.15); f.slab(TRIM, -0.2, f.long + 0.2, Z + 32, Z + 32.5, 0, 0.4); });
  const [p, q, r, t] = box, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], longer = hypot(q[0] - p[0], q[1] - p[1]) > hypot(r[0] - q[0], r[1] - q[1]) ? [p, q, r, t] : [q, r, t, p], [a, b, d, e] = longer, m0 = mid(e, a), m1 = mid(b, d), z0 = Z + 32.5, z1 = Z + 38; s.quad(LEAD, P(...a, z0), P(...b, z0), P(...m1, z1), P(...m0, z1)); s.quad(LEAD, P(...d, z0), P(...e, z0), P(...m0, z1), P(...m1, z1)); s.tri(PALE, P(...b, z0), P(...d, z0), P(...m1, z1)); s.tri(PALE, P(...e, z0), P(...a, z0), P(...m0, z1));
  for (const o of [m0, m1]) { x.tiers(PALE, [o[0] - 0.9, o[0] + 0.9, o[1] - 0.9, o[1] + 0.9], [[z0, 0], [z1 + 2.2, 0]]); x.tiers(TRIM, [o[0] - 1.1, o[0] + 1.1, o[1] - 1.1, o[1] + 1.1], [[z1 + 2.2, 0], [z1 + 2.6, 0]]); }
}
await c.save({ far: 900, id: "munchenbryggeriet", name: "Münchenbryggeriet", building: "w17392811", replaces: ["w98493796"], houses: ["w17392811", "w98493796"], source: SELF, credit: CREDIT, notes: "Heights are from OpenStreetMap. Windows, gables and roofs are estimated from photos." });
