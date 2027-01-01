// The stair streets of Calpe's old town, drawn in code and put on the map: Carrer Puchalt with its risers in red and yellow, and the plain ones of Sant Roc, Pescadors and Pare Sant.
// Their lines are OpenStreetMap's, and each stair reaches from wall to wall. The colors of Carrer Puchalt are read by eye from an openly licensed photo (https://commons.wikimedia.org/wiki/File:Calp49.jpg, CC0), the pebble patterns from another (https://commons.wikimedia.org/wiki/File:Carrer_de_Puchalt_de_Calp.JPG, CC BY-SA 3.0), and its white pots come from https://www.valenciabonita.es/2020/05/24/calle-puchalt/.
// Nobody publishes how many steps there are, so the steps follow the map's ground, each about 17 cm high.
// Run with: node --experimental-strip-types site/scripts/art/calpe-stairs.mjs. Run it again after the map's ground or houses change, such as after npm run new.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { along, glb, mix, shape } from "./tools.mjs";

const { PI, abs, ceil, cos, hypot, max, min, sin } = Math, folder = new URL("../../../places/es/calpe/", import.meta.url).pathname;
const read = (f) => JSON.parse(readFileSync(folder + f, "utf8")), { center } = read("place.json"), { to } = project(center);

const STAIRS = [
  { id: "w370770709", name: "Carrer Puchalt", flag: true, line: [[38.6442212, 0.0451426], [38.6443125, 0.0450374], [38.6444092, 0.0449071], [38.6444837, 0.0448003], [38.6445666, 0.0446819]] },
  { id: "w370770710", name: "Carrer de Sant Roc", line: [[38.6443142, 0.0453113], [38.6444227, 0.0451652], [38.6444952, 0.0452316], [38.6445364, 0.045261], [38.6445657, 0.0452006], [38.6446038, 0.0451109], [38.6445717, 0.0450628], [38.6445901, 0.0450042], [38.644712, 0.044809]] },
  { id: "w141180022", name: "Carrer dels Pescadors", line: [[38.6438226, 0.0448583], [38.6440214, 0.0447133], [38.6442132, 0.0445048], [38.6441864, 0.0444642], [38.6443165, 0.0443067]] },
  { id: "w1579312968", name: "Carrer del Pare Sant", line: [[38.6453934, 0.0451559], [38.6450187, 0.044873]] },
];
/** A step's height, how far the stairs stand over the map's ground so the two never flicker, and the most they reach to each side, in meters. */
const RISE = 0.17, OVER = 0.24, WIDEST = 3.4;
const TREAD = "stone #a59e93", PEBBLE = "stone #dcd6ca", STONE = "stone #cfc6b6", WHITE = "paint #e4ddd0", RED = "paint #b81822", YELLOW = "paint #dfa51f", POT = "paint #eeeae2", LEAF = "plain #4f6b3a", SOIL = "plain #5a4636";

const scene = read("scene.json"), ground = groundOf(scene.hills), drawn = ([e, n]) => ground(e, -n);
/** The walls of the houses, in meters east and north of the map's center. */
const walls = [...scene.buildings.map((b) => b.slice(2)), ...(scene.parts ?? []).map((p) => p.slice(10))].flatMap((r) => { const q = Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 2, r[i * 2 + 1] / 2]); return q.map((a, i) => [a, q[(i + 1) % q.length]]); });
/** How far a wall is from a spot in one direction, or `most`. */
function reach([x, y], [dx, dy], most) {
  let far = most;
  for (const [[ax, ay], [bx, by]] of walls) {
    const ex = bx - ax, ey = by - ay, k = dx * ey - dy * ex; if (abs(k) < 1e-9) continue;
    const t = ((ax - x) * ey - (ay - y) * ex) / k, u = ((ax - x) * dy - (ay - y) * dx) / k;
    if (t > 0 && t < far && u >= 0 && u <= 1) far = t;
  }
  return far;
}

function stair({ line, flag }) {
  let pts = line.map(([lat, lon]) => to({ lat, lon }).map((v) => v / 2)), at;
  const measure = () => { at = [0]; pts.forEach((p, i) => i && at.push(at[i - 1] + hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]))); };
  // The map's line starts in the middle of the street that the stairs meet. The first step lies between the houses, so both ends move in until there is a wall on both sides.
  for (let turn = 0; turn < 2; turn++) {
    pts.reverse(); measure();
    const [a, b] = pts, l = at[1], n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], spot = (d) => a.map((v, k) => v + ((b[k] - v) * d) / l);
    let d = 0; while (d < min(5, l - 0.5) && !(reach(spot(d), n, WIDEST) < WIDEST && reach(spot(d), n.map((v) => -v), WIDEST) < WIDEST)) d += 0.1;
    if (d < min(5, l - 0.5)) pts[0] = spot(d);
  }
  measure();
  const long = at.at(-1), on = (s) => [0, 1].map((k) => along(at.map((d, i) => [d, pts[i][k]]), max(0, min(long, s))));
  // The way it faces turns smoothly at a bend, so the steps fan out there.
  const across = (s) => { const a = on(s - 1.2), b = on(s + 1.2), l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const cut = (s) => { const p = on(s), n = across(s), l = reach(p, n, WIDEST), r = reach(p, n.map((v) => -v), WIDEST); return { s, p, n, l: l < WIDEST ? l + 0.12 : 1.6, r: r < WIDEST ? r + 0.12 : 1.6 }; };
  // The highest ground across the street, never falling on the way up.
  const N = ceil(long / 0.25), high = []; let top = -Infinity;
  for (let i = 0; i <= N; i++) { const c = cut((i / N) * long); for (let k = -4; k <= 4; k++) { const v = k < 0 ? (c.r * k) / 4 : (c.l * k) / 4; top = max(top, drawn([c.p[0] + c.n[0] * v, c.p[1] + c.n[1] * v])); } high.push([c.s, top + OVER * min(1, 0.25 + min(c.s, long - c.s) / 4)]); }
  const foot = high[0][1], head = high.at(-1)[1], count = max(2, Math.round((head - foot) / RISE)), rise = (head - foot) / count, starts = [];
  // A step begins where the ground has climbed as high as its own surface.
  for (let k = 0; k < count; k++) { const h = foot + k * rise + 0.001, i = high.findIndex(([, v]) => v >= h); starts.push(high[max(0, i)][0]); }
  for (let k = 1; k < count; k++) starts[k] = max(starts[k], starts[k - 1] + 0.3);
  return { cut, long, foot, rise, count, starts: starts.map((s) => min(s, long)), flag };
}

const made = [], floors = [];
for (const one of STAIRS) {
  const { cut, long, foot, rise, count, starts } = stair(one), s = shape(), origin = cut(long / 2).p, base = groundFrom(scene.hills)(origin.map((q) => q * 2));
  const v = ([e, n], z) => [e - origin[0], z - base, -(n - origin[1])], side = (c, w) => [c.p[0] + c.n[0] * w, c.p[1] + c.n[1] * w];
  const riser = (m, c, a, b, z0, z1) => s.quad(m, v(side(c, a), z0), v(side(c, b), z0), v(side(c, b), z1), v(side(c, a), z1));
  const floor = [];
  for (let k = 0; k < count; k++) {
    const z = foot + (k + 1) * rise, c = cut(starts[k]), d = cut(k + 1 < count ? starts[k + 1] : long), low = k ? z - rise : z - rise - 0.5;
    // Seen from below, `l` is on the left.
    if (one.flag) { const w = min(0.55, (c.l + c.r) / 4), m = (c.l - c.r) / 2; for (const [paint, a, b] of [[WHITE, c.l, m + 1.5 * w], [RED, m + 1.5 * w, m + 0.5 * w], [YELLOW, m + 0.5 * w, m - 0.5 * w], [RED, m - 0.5 * w, m - 1.5 * w], [WHITE, m - 1.5 * w, -c.r]]) riser(paint, c, a, b, low, z); }
    else riser(STONE, c, c.l, -c.r, low, z);
    // Long steps come in short pieces, so their sides follow the houses.
    const parts = max(1, ceil((d.s - c.s) / 0.8)), cuts = Array.from({ length: parts + 1 }, (_, i) => (i === 0 ? c : i === parts ? d : cut(mix(c.s, d.s, i / parts))));
    for (let i = 0; i < parts; i++) {
      const [a, b] = [cuts[i], cuts[i + 1]], [al, ar, bl, br] = [side(a, a.l), side(a, -a.r), side(b, b.l), side(b, -b.r)];
      s.quad(TREAD, v(ar, z), v(br, z), v(bl, z), v(al, z));
      s.quad(STONE, v(al, z - 1), v(al, z), v(bl, z), v(bl, z - 1)); s.quad(STONE, v(ar, z), v(ar, z - 1), v(br, z - 1), v(br, z));
    }
    const mid = cut((c.s + d.s) / 2); floor.push([...mid.p, z]);
    // The pebbles are laid in patterns: a pale edge at the front of every step, and pale diamonds behind it.
    const flat = (points) => { const q = points.map((p) => v(p, z + 0.012)); s.quad(PEBBLE, ...q); }, go = [-mid.n[1], mid.n[0]].map((q) => -q), move = (p, k) => [p[0] + go[0] * k, p[1] + go[1] * k], deepness = d.s - c.s;
    flat([side(c, -c.r + 0.15), move(side(c, -c.r + 0.15), 0.1), move(side(c, c.l - 0.15), 0.1), side(c, c.l - 0.15)]);
    if (one.flag && deepness > 0.45) { const wide = mid.l + mid.r - 1.3, n = max(1, Math.round(wide / 0.9)), half = min(0.32, deepness / 2 - 0.12); for (let i = 0; i < n; i++) { const o = side(mid, -mid.r + 0.65 + (wide * (i + 0.5)) / n), w = 0.3; flat([[o[0] - mid.n[0] * w, o[1] - mid.n[1] * w], move(o, half), [o[0] + mid.n[0] * w, o[1] + mid.n[1] * w], move(o, -half)]); } }
    if (one.flag && k % max(1, Math.round(count / 30)) === 0 && k > 1) {
      const left = k % 2 === 0, w = left ? mid.l - 0.42 : -(mid.r - 0.42), [x, , y] = v(side(mid, w), z), ring = (r, h, n = 10) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), z - base + h, y - r * sin((i / n) * 2 * PI)]);
      s.skin(POT, [ring(0.13, 0), ring(0.2, 0.3)], { cap: false }); s.skin(RED, [ring(0.215, 0.3), ring(0.215, 0.33)], { cap: false }); s.skin(YELLOW, [ring(0.215, 0.33), ring(0.215, 0.38)], { cap: false }); s.skin(RED, [ring(0.215, 0.38), ring(0.215, 0.41)], { cap: false });
      s.skin(SOIL, [ring(0.215, 0.38), ring(0.2, 0.39)]);
      s.skin(LEAF, [ring(0.14, 0.38, 7), ring(0.25, 0.5, 7), ring(0.2, 0.64, 7), ring(0.07, 0.74, 7)]);
    }
  }
  const ends = [cut(0), cut(long)], narrow = min(...Array.from({ length: 30 }, (_, i) => { const c = cut((i / 29) * long); return 2 * min(c.l, c.r); }));
  floors.push([max(2, Math.round((narrow - 1.6) * 10) / 10), ...[[...ends[0].p, foot], ...floor, [...ends[1].p, foot + count * rise]].flatMap((q) => q.map((n) => Math.round(n * 20) / 10))]);
  made.push({ one, s, origin, count, rise, long });
}

const dir = mkdtempSync(join(tmpdir(), "stairs-")), { from } = project(center);
for (const { one, s, origin, count, rise, long } of made) {
  const file = join(dir, `${one.id}.glb`), { lat, lon } = from(origin.map((q) => q * 2)); writeFileSync(file, glb(s));
  await addLandmark(folder, file, {
    id: one.name.toLowerCase().replace(/[^a-z]+/g, "-"), building: one.id, name: one.name, by: "journeysbyjoke", at: [lat, lon], open: true,
    source: "https://github.com/journeysbyjoke/opencities/blob/main/site/scripts/art/calpe-stairs.mjs", license: "MIT",
    notes: one.flag ? "Drawn for OpenCities. The line is OpenStreetMap's. The red and yellow risers follow an openly licensed photo, https://commons.wikimedia.org/wiki/File:Calp49.jpg. The number of steps, their size and where each pot stands are estimated." : "Drawn for OpenCities. The line is OpenStreetMap's. The number of steps, their size and their stone are estimated.",
  });
  console.log(`${one.name}: ${count} steps of ${(rise * 100).toFixed(1)} cm over ${long.toFixed(0)} m`);
}
rmSync(dir, { recursive: true });
// People walk on the steps instead of the ground under them. Floors that others made elsewhere stay.
const now = read("scene.json"), near = (f) => floors.some((g) => hypot(f[1] - g[1], f[2] - g[2]) < 20);
writeFileSync(`${folder}scene.json`, JSON.stringify({ ...now, floors: [...(now.floors ?? []).filter((f) => !near(f)), ...floors] }));
