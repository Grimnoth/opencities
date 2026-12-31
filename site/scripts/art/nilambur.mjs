// Sights of Nilambur: the rock and water of Adyanpara Falls, the rocky bank of the Chaliyar at Parakkadavu, and the Teak Museum as a simple shape. Photos are listed in SOURCES.md.
// Run it again after places/in/nilambur is built again, because the rocks rest on the map's ground: node --experimental-strip-types site/scripts/art/nilambur.mjs
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { alongFalls, FALLS, LONG, rockTo, waterAt, wetTo } from "../../../packages/opencities/src/builder/cities/in-nilambur.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { onRoads } from "../../../packages/opencities/src/builder/standing.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { noise } from "./crags.mjs";
import { glb, shape } from "./tools.mjs";

const folder = "places/in/nilambur", KY = 111320;
const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { hills } = read("scene.json"), { center } = read("place.json");
const drawn = groundOf(hills), land = (x, y) => drawn(x, -y) + hills.low, kx = (lat) => KY * Math.cos((lat * Math.PI) / 180);
/** Meters east and north of the map's center. */
const onMap = ([lat, lon]) => [(lon - center[1]) * kx(center[0]), (lat - center[0]) * KY];
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const out = mkdtempSync(join(tmpdir(), "nilambur-")), common = { by: "rajivjc", land: true, terrainFit: true, source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/nilambur.mjs", license: "MIT" };
const add = async (id, s, o, simple) => { const [file, plain] = [id, `${id}-simple`].map((n) => join(out, `${n}.glb`)); writeFileSync(file, glb(s)); if (simple) writeFileSync(plain, glb(simple)); await addLandmark(folder, file, { ...common, ...o, ...(simple && { plain }) }, console.log); };

const ROCK = ["rock #93857a", "rock #887a6d", "rock #7c7168"], WET = ["rock #5f5953", "rock #524d4a"], BOULDER = ["rock #837a70", "rock #6f6861", "rock #948a7e"], FOAM = ["paint #f1f4f3", "paint #dfe8e7", "paint #cddad9"], WATER = "glass #4a5f58";
/** A rounded boulder that sits a third deep. */
function boulder(d, m, [x, y, n], r, seed, simple) {
  const LEVELS = simple ? [-0.35, 0.45, 0.85, 1] : [-0.35, -0.08, 0.19, 0.46, 0.73, 1], SIDES = simple ? 6 : 9, RINGS = LEVELS.length - 1, fuller = simple ? 1.08 : 1, at = (i, k) => { const up = LEVELS[i], wide = Math.sqrt(Math.max(0.02, 1 - Math.max(0, up) ** 2)), a = (k / SIDES) * 2 * Math.PI, bump = fuller * (0.8 + 0.4 * noise(seed + Math.cos(a) * 1.3, up * 1.5, Math.sin(a) * 1.3 + 9)); return [x + Math.cos(a) * r * 1.2 * wide * bump, y + up * r * 0.8 * bump, -n - Math.sin(a) * r * wide * bump]; };
  d.skin(m, Array.from({ length: RINGS + 1 }, (_, i) => Array.from({ length: SIDES }, (_, k) => at(i, k))));
}

/** Smooth rock with the river running down it. Photos show the slide, the pool below it, the wide flat rock on the left bank and the boulders farther down. People walk on the `simple` one, which is also what others see from far away, so it has the same heights with fewer corners. */
function falls(simple = false) {
  const d = shape(), AT = FALLS.line[2], [ox, oy] = onMap(AT), base = land(ox, oy);
  const STEP = simple ? 2.8 : 1.4, on = (x, y) => land(ox + x, oy + y) - base;
  const wide = (s, l) => rockTo(s, l) + 9 * (noise(s * 0.07, l > 0 ? 21 : 33) - 0.5), half = (s) => wetTo(s) + 1.6 * (noise(s * 0.08, 3) - 0.5);
  /** The rock lies on the map's ground, which has the slide and the banks already. It adds ledges and bumps, and goes into the grass at its rim, so nobody can get under it. */
  const rock = (s, l, x, y) => {
    const off = Math.abs(l), side = wide(s, l), bank = Math.max(0, off - half(s));
    const bumps = 1.3 * noise(s * 0.16, l * 0.16, 1) * smooth(0, 7, bank) + 0.35 * noise(s * 0.5, l * 0.5, 5) * smooth(0, 2, bank);
    const rim = Math.max(smooth(side - 9, side - 0.5, off), 1 - smooth(1, 10, s), smooth(LONG - 10, LONG - 1, s));
    return on(x, y) + (0.12 + bumps) * (1 - rim) - 0.6 * rim ** 3;
  };
  // A grid of meters east and north, so that bends in the line leave no gaps.
  const X0 = -92, X1 = 82, Y0 = -96, Y1 = 92, spot = (x, y) => { const { off, s, left } = alongFalls([x, y]); return { off, s, left }; };
  const lit = (x, y) => { const { off, s, left } = spot(x, y); return off <= wide(s, left) + 1 && s > 0 && s < LONG ? [x, rock(s, left, x, y), -y] : null; };
  for (let x = X0; x < X1; x += STEP) for (let y = Y0; y < Y1; y += STEP) {
    const q = [lit(x, y), lit(x + STEP, y), lit(x + STEP, y + STEP), lit(x, y + STEP)];
    if (q.some((p) => !p)) continue;
    const { off, s, left } = spot(x + STEP / 2, y + STEP / 2), bank = off - half(s) + 1.6 * (noise(x * 0.3, y * 0.3, 14) - 0.5), streak = noise(left * 0.35, s * 0.03, 2), m = bank < 1.2 || (streak > 0.6 && s > 74 && s < 114) ? WET[streak > 0.8 ? 1 : 0] : ROCK[Math.min(2, Math.floor(noise(x * 0.11, y * 0.11, 8) * 3))];
    d.quad(m, ...q);
  }
  // The water, as strips along the line: clear where it is level, white where it runs down.
  const at = (s) => { let run = 0; const l = FALLS.line.map((p) => { const [x, y] = onMap(p); return [x - ox, y - oy]; }); for (let i = 0; i + 1 < l.length; i++) { const long = Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]); if (s <= run + long || i + 2 === l.length) { const t = (s - run) / long, u = [(l[i + 1][0] - l[i][0]) / long, (l[i + 1][1] - l[i][1]) / long]; return { p: [l[i][0] + u[0] * t * long, l[i][1] + u[1] * t * long], u }; } run += long; } };
  /** The direction is evened out, so the strips turn gently at a bend. */
  const cross = (s, l) => { const a = at(Math.max(0, s - 9)).p, b = at(Math.min(LONG, s + 9)).p, long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], { p } = at(s); return [p[0] - u[1] * l, p[1] + u[0] * l]; };
  const LANES = simple ? 4 : 18, LONGER = simple ? 4 : 1;
  /** How much the water falls over a meter here, which makes it white. The pool below the slide stays white for a few meters. */
  const fall = (s) => waterAt(s - 0.5) - waterAt(s + 0.5);
  /** The water stands level from bank to bank. At both ends it runs out onto the map's own river. */
  const up = (s) => { const [x, y] = cross(s, 0), bed = on(x, y), end = Math.max(1 - smooth(0, 26, s), smooth(LONG - 26, LONG, s)); return Math.max(bed + 0.25, (waterAt(s) - base) * (1 - end) + (bed + 0.35) * end); };
  for (let s = 3; s < LONG - 4; s += LONGER) for (let k = 0; k < LANES; k++) {
    const put = (a, j) => { const l = ((j / LANES) * 2 - 1) * (half(a) + 1.7), [x, y] = cross(a, l), rough = fall(a) > 0.09 ? (0.16 + 0.5 * Math.min(1, fall(a) * 2)) * noise(a * 0.55, j * 0.8, 4) : 0; return [x, up(a) + rough, -y]; };
    const thread = noise(s * 0.24, k * 0.75, 6), white = fall(s) > 0.25 ? 1 : fall(s) > 0.09 ? 0.56 : s > 95 && s < 106 ? 1 - (s - 95) / 12 : 0.1;
    d.quad(thread < white ? FOAM[Math.min(2, Math.floor(noise(s * 0.2 + k * 3.1, k * 2.3, 11) * 3))] : WATER, put(s, k), put(s + LONGER, k), put(s + LONGER, k + 1), put(s, k + 1));
  }
  // Boulders beside the pool and down the rapids.
  for (let i = 0; i < 50; i++) {
    const r = (k) => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, s = i < 12 ? 104 + r(1) * 20 : 122 + r(1) * 44, side = r(2) < 0.5 ? -1 : 1, l = side * (half(s) + 0.5 + r(3) ** 1.5 * 13), size = 0.6 + 1.7 * r(4) ** 2, [x, y] = cross(s, l), here = alongFalls([x, y]);
    boulder(d, BOULDER[i % 3], [x, rock(here.s, here.left, x, y) + size * 0.1, y], size, i * 3.7, simple);
  }
  return d;
}
await add("adyanpara-falls", falls(), {
  building: "n5356356021", name: "Adyanpara Falls", at: FALLS.line[2],
  notes: "Drawn in code after openly licensed photos listed in SOURCES.md. The river's line is OpenStreetMap's (w719900213), and the width of the bare rock is from a Sentinel-2 picture. The heights are estimates, such as 6 m for the main slide, and so is where each ledge and boulder lies. The water is drawn as in the months after the rains.",
}, falls(true));

/** The bare rock on the bank below the old palace quarter. */
function parakkadavu() {
  const d = shape(), [ox, oy] = onMap(PARA), base = land(ox, oy), ring = [[11.2822558, 76.2243077], [11.282492, 76.2243195], [11.2827166, 76.2243549], [11.2829157, 76.2245273], [11.2828764, 76.2246477], [11.2826008, 76.2245816], [11.2823716, 76.2245887], [11.2822165, 76.224617], [11.2820034, 76.2246123], [11.2820799, 76.2244376]].map((p) => { const [x, y] = onMap(p); return [x - ox, y - oy]; });
  const inside = ([x, y]) => ring.reduce((c, [a, b], i) => { const [e, f] = ring[(i + 1) % ring.length]; return b > y !== f > y && x < ((e - a) * (y - b)) / (f - b) + a ? !c : c; }, false);
  const edge = ([x, y]) => Math.min(...ring.map(([a, b], i) => { const [e, f] = ring[(i + 1) % ring.length], t = Math.max(0, Math.min(1, ((x - a) * (e - a) + (y - b) * (f - b)) / ((e - a) ** 2 + (f - b) ** 2))); return Math.hypot(x - a - t * (e - a), y - b - t * (f - b)); }));
  const STEP = 1.5, q = (x, y) => { const off = edge([x, y]) * (inside([x, y]) ? 1 : -1); return off < -2 ? null : [x, land(ox + x, oy + y) - base + 1.5 * smooth(-2, 9, off) * (0.55 + 0.9 * noise(x * 0.13, y * 0.13, 3)) + 0.3 * noise(x * 0.5, y * 0.5, 5) - 0.35, -y]; };
  for (let x = -45; x < 45; x += STEP) for (let y = -65; y < 65; y += STEP) { const c = [q(x, y), q(x + STEP, y), q(x + STEP, y + STEP), q(x, y + STEP)]; if (c.every(Boolean)) d.quad(ROCK[Math.min(2, Math.floor(noise(x * 0.12, y * 0.12, 8) * 3))], ...c); }
  return d;
}
const PARA = [11.28245, 76.22445];
await add("parakkadavu", parakkadavu(), {
  building: "n11083898836", name: "Chaliyar Parakkadavu", at: PARA,
  notes: "The outline of the bare rock is OpenStreetMap's (w1194043438). How high it rises, about 1.5 m, and its bumps are estimates.",
});

/** The Teak Museum opened in 1995, so it is only a simple shape: the map's outline, plain walls in the color of its brick, a low dark roof and the small red roof on top. */
{
  const ring = [[11.2999971, 76.250468], [11.2999581, 76.250447], [11.2999756, 76.2504132], [11.2999394, 76.2503937], [11.2999934, 76.2502898], [11.3000296, 76.2503094], [11.300046, 76.2502778], [11.300085, 76.2502988], [11.3001015, 76.2502669], [11.3001986, 76.2503193], [11.300182, 76.2503512], [11.3002194, 76.2503714], [11.300203, 76.250403], [11.3002367, 76.2504213], [11.3001827, 76.2505251], [11.300149, 76.2505069], [11.3001315, 76.2505406], [11.3000941, 76.2505204], [11.3000773, 76.2505528], [11.2999802, 76.2505004]];
  const mid = [11.300088, 76.250409], turn = 28 * Math.PI / 180, square = (h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const x = (a * Math.cos(turn) - b * Math.sin(turn)) * h, y = (a * Math.sin(turn) + b * Math.cos(turn)) * h; return [mid[0] + y / KY, mid[1] + x / kx(mid[0])].map((v) => Math.round(v * 1e7) / 1e7); });
  mkdirSync(join(folder, "buildings"), { recursive: true });
  writeFileSync(join(folder, "buildings/w863003761.json"), JSON.stringify({
    id: "w863003761", name: "Nilambur Teak Museum", by: "rajivjc",
    shapeSources: ["https://www.openstreetmap.org/way/863003761", "https://commons.wikimedia.org/wiki/File:Teak_Museum_Nilambur_04200.JPG"],
    notes: "A simple shape, because the building is recent. The outline is OpenStreetMap's. Colors, the low dark roof and the small red roof on top are after the photo. The heights are estimated from the people in it. The open porch at the entrance is left out, because no source says which side it is on.",
    sections: [
      { outline: ring, top: 7.6, roof: "pointed", roofHeight: 1.4, wall: "#93796b", windows: "none", roofColor: "#4c4a48" },
      { outline: square(2.6), base: 6, top: 8.4, wall: "#e6dfd0", windows: "none", roofColor: "#a6503f" },
      { outline: square(3.4), base: 8.4, top: 10, roof: "pointed", roofHeight: 1.5, wall: "#a6503f", windows: "none", roofColor: "#a6503f" },
    ],
  }, null, 1) + "\n");
}

/** Some treetops of the canopy map hang over a street, a railway track, a river, a house or a rock. Those go. Each tree is three numbers in trees.bin: east and north in half meters, and its height. */
{
  const file = join(folder, "trees.bin"), bytes = readFileSync(file), all = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), { roads, decks = [] } = read("scene.json"), [ax, ay] = onMap(FALLS.line[2]), [px, py] = onMap(PARA);
  const lines = (list, step) => list.map(([w, ...l]) => [w + 1, Array.from({ length: l.length / step }, (_, i) => l.slice(i * step, i * step + 2))]);
  // Water, houses and tracks, in half meters like the trees. Tracks are written in decimeters, each corner as the step from the one before it.
  const { water, buildings } = read("scene.json"), pairs = (l) => Array.from({ length: l.length >> 1 }, (_, i) => [l[2 * i], l[2 * i + 1]]), cells = new Map(), CELL = 200;
  for (const ring of [...water.filter((w) => w.length > 5).map(pairs), ...buildings.map(([, , ...r]) => pairs(r))]) { const [xs, ys] = [0, 1].map((k) => ring.map((q) => q[k])); for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.max(...xs) / CELL; i++) for (let j = Math.floor(Math.min(...ys) / CELL); j <= Math.max(...ys) / CELL; j++) { const key = `${i},${j}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(ring); } }
  const within = (ring, x, y) => { let odd = false; ring.forEach(([a, b], i) => { const [c, e] = ring[(i + 1) % ring.length]; if (b > y !== e > y && x < ((c - a) * (y - b)) / (e - b) + a) odd = !odd; }); return odd; };
  const taken = (x, y) => (cells.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []).some((ring) => within(ring, x, y));
  const track = onRoads(read("rails.json").tracks.map(([, ...l]) => { let x = 0, y = 0; return [10, Array.from({ length: Math.floor(l.length / 3) }, (_, i) => [(x += l[3 * i]) / 5, (y += l[3 * i + 1]) / 5])]; }));
  const street = onRoads([...lines(roads, 2), ...lines(decks, 3)]), kept = [];
  const bare = (x, y) => { if (Math.hypot(x - px, y - py) < 16) return true; if (Math.hypot(x - ax, y - ay) > 130) return false; const { off, s, left } = alongFalls([x - ax, y - ay]); return s > 1 && s < 171 && off < (left > 0 ? 39 : 27); };
  for (let i = 0; i < all.length; i += 3) if (!street([all[i], all[i + 1]]) && !track([all[i], all[i + 1]]) && !taken(all[i], all[i + 1]) && !bare(all[i] / 2, all[i + 1] / 2)) kept.push(all[i], all[i + 1], all[i + 2]);
  writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer));
  console.log(`Took ${(all.length - kept.length) / 3} trees off the streets, tracks, rivers, houses and rocks.`);
}
