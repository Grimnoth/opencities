// Castello di Castelmola, the ruined castle on the crag above the village: its outer walls on the rock, the ruined rooms and tower stumps in the northern corner, and the bare platform inside:
//   node site/scripts/art/taormina-castelmola.mjs .cache/taormina/castelmola.glb
// The line of the walls and the height of their tops at every corner (528.4 to 531.2 m above the sea) are from the Regione Siciliana's 1:2,000 survey (CC BY 4.0), and so is the ground inside (529 m). OpenStreetMap's outline w472238921 follows the same line.
// Estimated from photos on Wikimedia Commons: how thick the walls are, their broken edges, the ruined rooms with their arched door and brick terrace, the way in from the south, and the rock below the walls.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { METERS, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { along, glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, max, min, round } = Math;
/** Everything is in meters east and north of this spot, and meters above the sea. */
const HOME = [37.859, 15.2775], KX = METERS * cos((HOME[0] * PI) / 180), SPOT = [-14.8, 40.5];
export const AT = [HOME[0] + SPOT[1] / METERS, HOME[1] + SPOT[0] / KX].map((v) => v.toFixed(6)).join(", ");
const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/it/taormina/${f}`, import.meta.url), "utf8")), map = project(read("place.json").center);
const hills = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], "utf8")).hills : read("scene.json").hills, up = groundFrom(hills), ground = (e, n) => up(map.to({ lat: HOME[0] + n / METERS, lon: HOME[1] + e / KX })) + (hills.low ?? 0);
/** The map's own ground under the spot is height 0 of the model. Run this again whenever that ground changes. */
const ZERO = ground(...SPOT);

const WALL = "stone #b19c80", WORN = "stone #c2b294", ROCK = "stone #ab9f88", EARTH = "stone #b5a78a", BRICK = "stone #bb7d61";
const s = shape(), at = (e, n, y) => [e - SPOT[0], y - ZERO, SPOT[1] - n];
/** Random numbers that are the same on every run. */
let seed = 11; const roll = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2, ccw = (p) => (area(p) < 0 ? [...p].reverse() : p), pairs = (p) => p.map((a, i) => [a, p[(i + 1) % p.length]]);
const lid = (m, out, y) => { const o = ccw(out); for (const f of ShapeUtils.triangulateShape(o.map(([a, b]) => new Vector2(a, b)), [])) { const p = f.map((i) => o[i]); s.tri(m, ...(area(p) < 0 ? p.reverse() : p).map(([a, b]) => at(a, b, y))); } };

// The walls, clockwise from the northwest: east, north and the measured height of the top.
const TOP = [[-33.3, 49.4, 530.2], [-31.6, 50.8, 529.6], [-28.9, 52.7, 529.7], [-24.7, 53.3, 530.4], [-20.4, 53.9, 530.7], [-12.6, 53.9, 531], [-12.6, 49.6, 530.7], [-4.9, 45.8, 530.7], [-0.2, 46.9, 531.2], [8.1, 44.4, 530.7], [7.4, 32.9, 530.4], [-0.8, 25.7, 530], [-12.7, 30.1, 529.1], [-18.7, 33, 529], [-26.8, 38.3, 529.1], [-29.2, 38, 528.5], [-30.4, 36.5, 528.4], [-36.7, 41.6, 529], [-35.2, 44.5, 529.1]];
const FLOOR = 528.7, THICK = 0.9, GATE = 12;
const flat = TOP.map(([e, n]) => [e, n]);
const prism = (m, ring, y0, y1) => { for (const [p, q] of pairs(ccw(ring))) s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); lid(m, ring, y1); };
/** The corner's way into the castle, so neighboring stretches of wall meet. */
const inward = flat.map((p, i) => { const a = flat.at(i - 1), b = flat[(i + 1) % flat.length], q = (u, v) => { const l = hypot(v[0] - u[0], v[1] - u[1]); return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l]; }, [x, y] = q(a, p), [u, v] = q(p, b), l = max(0.6, 1 + x * u + y * v); return [(x + u) / l, (y + v) / l]; });
/** The lowest ground within a few meters outside a spot. */
const foot = (e, n, [x, y]) => min(...[0, 1.5, 3].map((d) => ground(e - x * d, n - y * d)));

/** How far the rock stands out at each spot, in meters. */
const bulge = Array.from({ length: 97 }, () => roll(0.2, 1.5));
let before = 0;
TOP.forEach(([e0, n0, z0], i) => {
  const j = (i + 1) % TOP.length, [e1, n1, z1] = TOP[j], l = hypot(e1 - e0, n1 - n0), n = max(1, round(l / 1.1)), gate = i === GATE;
  // The broken edge goes up and down in steps of about a meter, never above the measured line.
  const cut = Array.from({ length: n }, (_, k) => (k % 3 === 0 ? 0 : roll(-0.7, 0)));
  for (let k = 0; k < n; k++) {
    const p = (t, d) => { const w = [0, 1].map((q) => mix(inward[i][q], inward[j][q], t)); return [mix(e0, e1, t) + w[0] * d, mix(n0, n1, t) + w[1] * d]; }, [t, u] = [k / n, (k + 1) / n], z = mix(z0, z1, (t + u) / 2) + cut[k];
    const [a, b, c, d] = [p(t, 0), p(u, 0), p(u, THICK), p(t, THICK)], way = inward[i], low = min(foot(...a, way), foot(...b, way)) - 0.6;
    // The way in, from the south.
    if (gate && k > 0 && k < 4) continue;
    // Walls run clockwise, so outside is to the left.
    // Masonry stands on bare rock, which bulges out below it.
    const base = z - 3.6, r0 = bulge[(i * 31 + k) % 97], r1 = bulge[(i * 31 + k + 1) % 97], stone = k ? before : (before = base + r0 - 0.8), next = base + r1 - 0.8, out = (q, d) => [q[0] - way[0] * d, q[1] - way[1] * d];
    if (low < base - 1) { s.quad(WALL, at(...b, next), at(...a, stone), at(...a, z), at(...b, z)); const h = mix(low, base, 0.55); s.quad(ROCK, at(...out(b, r1), h), at(...out(a, r0), h), at(...a, stone), at(...b, next)); s.quad(ROCK, at(...out(b, r1 * 1.6), low), at(...out(a, r0 * 1.6), low), at(...out(a, r0), h), at(...out(b, r1), h)); }
    else s.quad(WALL, at(...b, low), at(...a, low), at(...a, z), at(...b, z));
    before = next; s.quad(WALL, at(...d, FLOOR - 1), at(...c, FLOOR - 1), at(...c, z), at(...d, z)); s.quad(WORN, at(...a, z), at(...d, z), at(...c, z), at(...b, z));
    for (const [q, r, h] of [[a, d, k ? cut[k - 1] : -1], [c, b, k + 1 < n ? cut[k + 1] : -1]]) if (h < cut[k]) s.quad(WORN, at(...q, z - 1.4), at(...r, z - 1.4), at(...r, z), at(...q, z));
  }
});
lid(EARTH, flat.map(([e, n], i) => [e + inward[i][0] * 0.4, n + inward[i][1] * 0.4]), FLOOR);

/** A block turned along the wall, with a broken top. */
const block = (m, e, n, w, d, turn, y0, tops) => { const a = (turn * PI) / 180, r = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => [e + x * cos(a) - y * sin(a), n + x * sin(a) + y * cos(a)]); r.forEach((p, i) => { const j = (i + 1) % 4; s.quad(m, at(...p, y0), at(...r[j], y0), at(...r[j], tops[j]), at(...p, tops[i])); }); s.quad(WORN, ...r.map((p, i) => at(...p, tops[i]))); };
/** A ruined wall between two spots, in pieces with a broken top. `tops` gives heights along it, and `door` a round-headed opening: how far along in meters, its width, its floor and its top. */
const ruin = (from, to, thick, y0, tops, door) => {
  const l = hypot(to[0] - from[0], to[1] - from[1]), u = [(to[0] - from[0]) / l, (to[1] - from[1]) / l], turn = (Math.atan2(u[1], u[0]) * 180) / PI, n = max(2, round(l / 0.75)), line = tops.map((z, i) => [(i / (tops.length - 1)) * l, z]), rough = Array.from({ length: n + 1 }, () => roll(-0.3, 0.15));
  for (let k = 0; k < n; k++) {
    const [x0, x1] = [(k * l) / n, ((k + 1) * l) / n], [z0, z1] = [along(line, x0) + rough[k], along(line, x1) + rough[k + 1]], mid = (x0 + x1) / 2, arch = door && Math.abs(mid - door[0]) < door[1] / 2 ? door[3] - (mid - door[0]) ** 2 / door[1] : null;
    for (const [lo, hi] of arch === null ? [[y0, null]] : [[y0, door[2]], [arch, null]]) block(WALL, from[0] + u[0] * mid, from[1] + u[1] * mid, x1 - x0, thick, turn, lo, hi === null ? [z0, z1, z1, z0] : Array(4).fill(hi));
  }
};
// The ruined rooms in the northern corner stand on a low terrace paved with brick. Its front stub, 531.9 m, is the only one that the survey measured. The others are set against it by eye.
const PAVED = FLOOR + 0.55, deep = FLOOR - 0.6;
prism(BRICK, [[-28.2, 45.4], [-13.4, 45.4], [-13.4, 53.2], [-20.4, 53.2], [-24.6, 52.6], [-28.2, 51.6]], deep, PAVED);
for (const [k, y] of [[1, 0.36], [2, 0.18]]) for (const x of [-25.4, -16.6]) block(BRICK, x, 45.4 - k * 0.35 + 0.17, 2.6, 0.35, 0, deep, Array(4).fill(FLOOR + y));
ruin([-24.6, 52.9], [-13, 53.4], 0.9, deep, [532.4, 533, 533.2, 532.9, 532.6, 533.3], [6.2, 1.3, PAVED + 0.3, PAVED + 2.9]);
ruin([-13, 53.6], [-13, 46.2], 0.9, deep, [534, 533.2, 532.8, 533.1]);
ruin([-13.4, 46], [-15, 46], 0.9, deep, [533.4, 532.2]);
ruin([-22.4, 46.2], [-18.4, 46], 0.9, deep, [531.9, 531.8, 531.6]);
ruin([-28.4, 46.4], [-26.8, 46.4], 0.9, deep, [531.6, 530.9]);
ruin([-28.2, 51.6], [-28.2, 47], 0.8, deep, [531.8, 530.6, 531.2]);
ruin([-32.8, 49], [-35.4, 43.8], 0.8, deep, [531.6, 530.4, 531.4, 530.2]);
ruin([7.2, 43.8], [2.6, 45.2], 0.9, deep, [532.4, 531.8, 531.2]);

const file = process.argv[2];
if (!file) throw new Error("Say where to save the model, such as .cache/taormina/castelmola.glb");
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, glb(s));
console.log(`Place it at "${AT}". The map's ground is ${ZERO.toFixed(1)} m above the sea there.`);
