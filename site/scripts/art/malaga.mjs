// Old landmarks of Málaga, drawn for the map: the walls of the Alcazaba and of Gibralfaro, the Cathedral, the Roman theatre, La Farola and the bullring.
//   node site/scripts/art/malaga.mjs places/es/malaga
// Run it again after the place is built again, and then run `npm run roads -- places/es/malaga`. A second run changes nothing.
// Outlines come from OpenStreetMap. Heights, photos and what is estimated are in places/es/malaga/SOURCES.md.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cross, dot, glb, shape, sub } from "./tools.mjs";

const folder = process.argv[2];
if (!folder) throw new Error("Say which place: node site/scripts/art/malaga.mjs places/es/malaga");
const { PI, cos, floor, hypot, max, min, round, sin } = Math, BY = "gonzalolebron", CHECKED = "2026-12-29", METERS = 111320;
const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), WALLS = JSON.parse(readFileSync(new URL("malaga-walls.json", import.meta.url), "utf8"));
const { center } = json("place.json"), under = groundFrom(json("scene.json").hills);
/** The map's own ground at a spot, in meters above its zero. */
const ground = ([lat, lon]) => under([(lon - center[1]) * 2 * METERS * cos((center[0] * PI) / 180), (lat - center[0]) * 2 * METERS]);
/** Meters east and north of a spot, and back. */
const from = ([lat, lon]) => ({ flat: ([a, o]) => [(o - lon) * METERS * cos((lat * PI) / 180), (a - lat) * METERS], spot: (e, n) => [lat + n / METERS, lon + e / (METERS * cos((lat * PI) / 180))] });

/** Drawing in a building's own directions: `u` along it, `v` to the left of that, and up. `degrees` turns `u` counterclockwise from east. */
function kit(degrees) {
  const s = shape(), t = (degrees * PI) / 180, P = ([u, v, y]) => [u * cos(t) - v * sin(t), y, -(u * sin(t) + v * cos(t))];
  /** A flat piece with straight edges, seen from the side that `out` points to. */
  const flat = (m, corners, out) => {
    const q = corners.map(P), d = sub(P(out), P([0, 0, 0]));
    if (dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), d) < 0) q.reverse();
    for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]);
  };
  /** Walls up from an outline of [u, v] corners, with a flat top. Heights can differ from corner to corner. */
  const prism = (m, line, y0, y1, top = m) => {
    const area = line.reduce((a, [x, y], i) => { const [p, q] = line[(i + 1) % line.length]; return a + x * q - p * y; }, 0), r = area > 0 ? line : [...line].reverse(), low = (p) => (typeof y0 === "function" ? y0(p) : y0), high = (p) => (typeof y1 === "function" ? y1(p) : y1);
    r.forEach((a, i) => { const b = r[(i + 1) % r.length]; flat(m, [[...a, low(a)], [...b, low(b)], [...b, high(b)], [...a, high(a)]], [b[1] - a[1], a[0] - b[0], 0]); });
    for (const f of ShapeUtils.triangulateShape(r.map(([x, y]) => new Vector2(x, y)), [])) flat(top, f.map((i) => [...r[i], high(r[i])]), [0, 0, 1]);
  };
  const box = (m, u0, u1, v0, v1, y0, y1) => prism(m, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], y0, y1);
  /** A solid with `n` sides around a spot, as [radius, height] from the bottom up. */
  const lathe = (m, list, n, { at: [u, v] = [0, 0], start = 0, cap = true } = {}) => s.skin(m, list.map(([r, y]) => Array.from({ length: n }, (_, i) => P([u + r * cos(start + (i / n) * 2 * PI), v + r * sin(start + (i / n) * 2 * PI), y]))), { cap });
  /** Things on a wall from `a` to `b`, seen from its right side: `s` runs along it, and `d` out of it. */
  const wall = (a, b) => {
    const long = hypot(b[0] - a[0], b[1] - a[1]), c = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = [c[1], -c[0]], at = (q, d, y) => [a[0] + c[0] * q + n[0] * d, a[1] + c[1] * q + n[1] * d, y];
    return { long, plate: (m, d, list) => flat(m, list.map(([q, y]) => at(q, d, y)), [...n, 0]), block: (m, s0, s1, d0, d1, y0, y1) => prism(m, [[s0, d0], [s1, d0], [s1, d1], [s0, d1]].map(([q, d]) => at(q, d, 0).slice(0, 2)), y0, y1) };
  };
  return { s, P, flat, prism, box, lathe, wall };
}
/** The outline of an opening with a round head. */
const arch = (q, half, y0, y1) => [[q - half, y0], [q + half, y0], ...Array.from({ length: 9 }, (_, i) => [q + half * cos((i / 8) * PI), y1 - half + half * sin((i / 8) * PI)])];
const disc = (q, r, y) => Array.from({ length: 12 }, (_, i) => [q + r * cos((i / 12) * 2 * PI), y + r * sin((i / 12) * 2 * PI)]);
const scratch = mkdtempSync(join(tmpdir(), "malaga-"));
async function put(k, o) {
  const file = join(scratch, "model.glb");
  writeFileSync(file, glb(k.s));
  await addLandmark(folder, file, { by: BY, source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/malaga.mjs", license: "MIT", ...o }, console.log);
}

// Both castles: every wall that the map has, as high as the laser scan saw it, on the map's own ground
for (const [name, o] of [
  ["alcazaba", { at: [36.7212, -4.4158], stone: "stone #ae8d6c", crown: "stone #bb9c7a", thick: 1.5, model: { id: "alcazaba", building: "w436786724", name: "Alcazaba of Málaga" } }],
  ["gibralfaro", { at: [36.7234, -4.4117], stone: "stone #a99475", crown: "stone #b8a383", thick: 1.3, teeth: true, model: { id: "gibralfaro", building: "w403541689", name: "Castle of Gibralfaro" } }],
]) {
  const k = kit(0), { flat, spot } = from(o.at), zero = ground(o.at), up = (p) => ground(spot(...p)) - zero, half = o.thick / 2;
  for (const { line } of WALLS[name].walls) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], [p, q] = [flat(a), flat(b)], long = hypot(q[0] - p[0], q[1] - p[1]);
    if (long < 0.3) continue;
    // Each piece reaches a little into the next one, so corners have no gaps.
    const c = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], n = [-c[1] * half, c[0] * half], at = (t, w) => [p[0] + c[0] * t + n[0] * w, p[1] + c[1] * t + n[1] * w], tops = [up(p) + a[2], up(q) + b[2]];
    const share = (r) => max(0, min(1, ((r[0] - p[0]) * c[0] + (r[1] - p[1]) * c[1]) / long)), top = (r) => tops[0] + (tops[1] - tops[0]) * share(r);
    k.prism(o.stone, [at(-half, -1), at(long + half, -1), at(long + half, 1), at(-half, 1)], (r) => up(r) - 1.5, top, o.crown);
    if (o.teeth) for (let t = 0.5; t + 1.1 < long; t += 1.9) { const r = [at(t, -1), at(t + 1.1, -1), at(t + 1.1, -0.2), at(t, -0.2)]; k.prism(o.crown, r, (w) => top(w) - 0.1, (w) => top(w) + 0.9); }
  }
  for (const { ring, up: high } of WALLS[name].towers) {
    const line = ring.map(flat), feet = line.map(up), top = max(...feet.map((f) => f)) * 0.5 + min(...feet) * 0.5 + high;
    k.prism(o.stone, line, (r) => up(r) - 1.5, top, o.crown);
  }
  await put(k, { ...o.model, at: o.at, terrainFit: true, hollow: true, open: true, notes: "Lines of the walls from OpenStreetMap (ODbL), heights from the national laser scan (IGN, CC BY 4.0). The thickness of the walls, the battlements and the colors are estimated." });
}

// The Cathedral. Its south tower was never finished.
{
  const at = [36.7201, -4.4197], k = kit(3.8), STONE = "stone #d2ba94", LEDGE = "stone #dfcaa6", PALE = "stone #e6dcc6", DARK = "stone #453a30", GLASS = "glass #4f5a62", BRICK = "brick #b9805f", ROOF = "stone #c4a884", ROSE = "stone #c7977c";
  const N = [-29.3, -14.9, 21, 35.2], S = [-29.4, -14.9, -34.5, -20.2];
  /** Pairs of half columns, windows and a ledge around one floor of a tower. */
  const floor = ([u0, u1, v0, v1], y0, y1, { inset = 0, window = true, bell = false } = {}) => {
    const c = [[u0 + inset, v0 + inset], [u1 - inset, v0 + inset], [u1 - inset, v1 - inset], [u0 + inset, v1 - inset]];
    k.prism(STONE, c, y0, y1);
    k.prism(LEDGE, [[u0 + inset - 0.8, v0 + inset - 0.8], [u1 - inset + 0.8, v0 + inset - 0.8], [u1 - inset + 0.8, v1 - inset + 0.8], [u0 + inset - 0.8, v1 - inset + 0.8]], y1 - 1.3, y1 + 0.25);
    c.forEach((a, i) => {
      const w = k.wall(a, c[(i + 1) % 4]), mid = w.long / 2;
      for (const q of [1, 2.6, w.long - 2.6, w.long - 1]) { w.block(LEDGE, q - 0.55, q + 0.55, 0, 0.55, y0 + 0.2, y1 - 1.3); w.block(LEDGE, q - 0.75, q + 0.75, 0, 0.75, y1 - 2.2, y1 - 1.2); }
      if (bell) { w.plate(DARK, 0.05, arch(mid, 1.7, y0 + 2, y1 - 3)); w.block(LEDGE, mid - 2.4, mid + 2.4, 0, 0.7, y0 + 1.5, y0 + 2); }
      else if (window) for (const y of [y0 + 3, (y0 + y1) / 2 + 1]) { w.plate(LEDGE, 0.05, [[mid - 1.7, y - 0.4], [mid + 1.7, y - 0.4], [mid + 1.7, y + 4.6], [mid - 1.7, y + 4.6]]); w.plate(DARK, 0.1, [[mid - 1, y], [mid + 1, y], [mid + 1, y + 3.6], [mid - 1, y + 3.6]]); w.block(LEDGE, mid - 1.6, mid + 1.6, 0, 0.8, y - 0.5, y - 0.2); }
    });
  };
  for (const t of [N, S]) { floor(t, -2, 20.5); floor(t, 20.5, 38.5, { inset: 0.5 }); }
  floor(N, 38.5, 54, { inset: 1.1, bell: true });
  const top = [(N[0] + N[1]) / 2, (N[2] + N[3]) / 2], turn = PI / 8;
  k.lathe(STONE, [[6.2, 54], [6.2, 67.6]], 8, { at: top, start: turn }); k.lathe(LEDGE, [[6.9, 67], [6.9, 68.2]], 8, { at: top, start: turn }); k.lathe(LEDGE, [[6.7, 54], [6.7, 55.4]], 8, { at: top, start: turn });
  for (let i = 0; i < 8; i++) {
    const p = (j) => [top[0] + 6.2 * cos(turn + (j / 4) * PI), top[1] + 6.2 * sin(turn + (j / 4) * PI)], w = k.wall(p(i), p(i + 1));
    w.plate(DARK, 0.06, arch(w.long / 2, 1.05, 57, 64)); w.block(LEDGE, 0.1, 0.8, 0, 0.4, 55.4, 67); w.block(LEDGE, w.long - 0.8, w.long - 0.1, 0, 0.4, 55.4, 67);
  }
  k.lathe(ROOF, [[5.6, 68.2], [5.5, 70], [4.9, 72.3], [3.7, 74.4], [2, 75.8], [1.5, 76]], 16, { at: top }); k.lathe(LEDGE, [[1.4, 75.8], [1.4, 79.6], [1.8, 79.7], [1.8, 80.1], [1, 80.8], [0.5, 82.2], [0.12, 84]], 8, { at: top });
  k.lathe("metal #4a4a42", [[0.09, 83.8], [0.07, 90]], 5, { at: top }); k.box("metal #4a4a42", top[0] - 0.8, top[0] + 0.8, top[1] - 0.05, top[1] + 0.05, 88.6, 88.75);
  // The unfinished tower, with the stumps of its next columns
  k.box(STONE, S[0] + 1.1, S[1] - 1.1, S[2] + 1.1, S[3] - 1.1, 38.5, 43); for (const u of [S[0] + 2, S[0] + 3.6, S[1] - 3.6, S[1] - 2]) for (const v of [S[2] + 2, S[3] - 2]) k.lathe(LEDGE, [[0.65, 43], [0.65, 47]], 8, { at: [u, v] });

  // The front between the towers, with three great arches
  k.prism(STONE, [[-21, -20.5], [-14, -20.5], [-14, 21.3], [-21, 21.3]], -2, 39.5); k.prism(LEDGE, [[-22, -20.4], [-20, -20.4], [-20, 21.2], [-22, 21.2]], 20, 21.5); k.prism(LEDGE, [[-21.8, -20.4], [-20, -20.4], [-20, 21.2], [-21.8, 21.2]], 38.3, 39.9);
  const front = k.wall([-21, 21.2], [-21, -20.4]);
  for (const [q, h] of [[7.2, 4.1], [20.8, 5.2], [34.4, 4.1]]) {
    front.plate(PALE, 0.05, arch(q, h, 1.6, 18.8)); front.plate(ROSE, 0.1, arch(q, h - 0.9, 1.6, 17.9)); front.plate(PALE, 0.15, [[q - 1.6, 11], [q + 1.6, 11], [q + 1.6, 15.4], [q - 1.6, 15.4]]); front.plate(DARK, 0.2, arch(q, h * 0.46, 1.6, 9)); front.block(LEDGE, q - h + 0.9, q + h - 0.9, 0.1, 0.5, 10, 10.6);
    for (const o of [-1, 0, 1]) front.plate(DARK, 0.08, arch(q + (o * h) / 1.9, h / 5, 23, 28.6 + (o ? 0 : 0.8))); front.plate(DARK, 0.08, arch(q, h / 5, 31, 35)); for (const o of [-1, 1]) front.plate(DARK, 0.08, disc(q + (o * h) / 1.9, h / 6, 33)); front.block(LEDGE, q - h, q + h, 0, 0.6, 22, 22.4);
  }
  for (const q of [1, 12.4, 14.4, 27.2, 29.2, 40.6]) { front.block(LEDGE, q - 0.8, q + 0.8, 0, 1.3, -2, 20); front.block(LEDGE, q - 0.65, q + 0.65, 0, 1, 21.5, 38.3); }
  k.prism(PALE, [[-32, -20], [-21, -20], [-21, 21], [-32, 21]], -3, 0.6); for (let i = 0; i < 4; i++) k.box(PALE, -34.5 + i * 0.6, -31.5, -9.5, 8.5, -3, 0.15 * (i + 1) - 0.1);

  // Nave and choir, and around them the lower ring of chapels
  const HIGH = 36.5, body = [[-15, -17.5], [51, -17.5], [64, -16], [74, -8], [77, 2.5], [74, 12], [66, 20.5], [51, 24.5], [-15, 24.5]], choir = [[51, -28], [60.6, -28], [74.8, -22.9], [85.4, -8.5], [85.5, 10.2], [74.9, 24.4], [63.2, 27.7], [51, 28]];
  k.prism(STONE, body, -2, HIGH, ROOF); k.prism(STONE, choir, -2, 17.5, ROOF); k.box(STONE, -15, 51, -24, -17.4, -2, 18.5); k.box(STONE, -15, 27, 24.4, 27, -2, 17.5); k.box(STONE, 49, 63, 27, 41, -2, 18); k.box(STONE, 13.5, 27, 26.9, 39.5, -2, 10); k.box(STONE, 19.5, 28, 39.4, 52, -2, 10.5);
  k.box(STONE, 27, 51, -29, 35.5, -2, 38, ROOF); k.prism(LEDGE, [[26.4, -29.6], [51.6, -29.6], [51.6, 36.1], [26.4, 36.1]], 36.6, 37.8);
  // Round stair towers at the four corners of the transept
  for (const [u, v] of [[29.6, -29.5], [48.4, -29.5], [29.6, 36], [48.4, 36]]) { k.lathe(STONE, [[3.3, -2], [3.3, 40.5]], 16, { at: [u, v] }); for (const y of [12, 21, 30, 39.6]) k.lathe(LEDGE, [[3.3, y], [3.8, y + 0.2], [3.8, y + 0.9], [3.3, y + 1]], 16, { at: [u, v], cap: false }); }
  for (const [a, b] of [[[27, -29], [51, -29]], [[51, 35.5], [27, 35.5]]]) { const w = k.wall(a, b), mid = w.long / 2; w.plate(PALE, 0.05, arch(mid, 4.6, 0, 16)); w.plate(ROSE, 0.1, arch(mid, 3.6, 0, 14.6)); w.plate(DARK, 0.15, arch(mid, 1.9, 0, 8)); for (const o of [-3.2, 0, 3.2]) w.plate(GLASS, 0.06, arch(mid + o, 1.1, 21, 28)); w.plate(GLASS, 0.06, arch(mid, 1.1, 30, 34.4)); for (const o of [-3.2, 3.2]) w.plate(GLASS, 0.06, disc(mid + o, 1, 32.4)); }
  /** Bays with three windows, and above them one between two round ones. */
  const bays = (a, b, n, low) => { const w = k.wall(a, b); w.block(LEDGE, -0.3, w.long + 0.3, 0, 0.7, HIGH - 1.4, HIGH + 0.5); for (let i = 0; i <= n; i++) { const q = (w.long * i) / n; w.block(STONE, q - 1, q + 1, 0, 1.5, low, HIGH + 1.6); } for (let i = 0; i < n; i++) { const q = (w.long * (i + 0.5)) / n, h = min(1, w.long / n / 9); for (const o of [-2.4, 0, 2.4]) w.plate(GLASS, 0.06, arch(q + o * h, 0.95 * h, 20.4, 26.6)); w.plate(GLASS, 0.06, arch(q, 0.95 * h, 28.6, 33)); for (const o of [-2.4, 2.4]) w.plate(GLASS, 0.06, disc(q + o * h, 0.9 * h, 31)); } };
  bays([-14.5, -17.5], [27, -17.5], 5, -2); bays([27, 24.5], [-14.5, 24.5], 5, -2);
  for (let i = 1; i < 7; i++) bays(body[i], body[i + 1], 1, -2);
  choir.forEach((a, i) => { if (i === choir.length - 1) return; const w = k.wall(a, choir[i + 1]); w.block(LEDGE, -0.2, w.long + 0.2, 0, 0.7, 16.3, 18); for (const q of [0.8, w.long - 0.8]) w.block(LEDGE, q - 0.7, q + 0.7, 0, 0.6, -2, 16.3); for (const o of [-1.6, 1.6]) w.plate(GLASS, 0.06, arch(w.long / 2 + o, 0.8, 11, 15)); });
  // Low brick domes over the three naves
  const dome = (u, v, r, y) => k.lathe(BRICK, [[r, y], [r * 0.92, y + r * 0.22], [r * 0.7, y + r * 0.42], [r * 0.38, y + r * 0.55], [r * 0.1, y + r * 0.6]], 12, { at: [u, v] });
  for (let i = 0; i < 5; i++) for (const v of [-10.5, 3.5, 17.5]) dome(-9.5 + i * 8.1, v, 3.6, HIGH); for (const v of [-22, -10.5, 17.5, 29]) dome(39, v, 5, 38); dome(39, 3.5, 6.2, 38); for (const [u, v] of [[58, -9], [66, -4], [69, 3], [66, 10], [58, 16], [57, 3.5]]) dome(u, v, 3.5, HIGH);
  await put(k, { id: "malaga-cathedral", building: "w1015333951", name: "Málaga Cathedral", at, notes: "The outline is OpenStreetMap's, and the heights of the body, the choir and the south tower are the national laser scan's (IGN, CC BY 4.0). The north tower is 84 m high. Its floors, the windows, the domes and the colors are estimated from open photos." });
}

// The Roman theatre: thirteen rows of seats in the slope under the Alcazaba, and the stage of boards in front of them
{
  const at = [36.721194, -4.416903], k = kit(-11.8), SEAT = "stone #cdb58e", RISE = "stone #b39a75", RUIN = "stone #b09a78", FLOOR = "stone #d8c6a4", BOARD = "wood #7a5f49", zero = ground(at), { spot } = from(at), t = (-11.8 * PI) / 180;
  const up = ([u, v]) => ground(spot(u * cos(t) - v * sin(t), u * sin(t) + v * cos(t))) - zero, INNER = 10.5, DEEP = 0.85, HIGH = 0.47, ROWS = 13, first = -86, last = 60, p = (r, a) => [r * cos((a * PI) / 180), r * sin((a * PI) / 180)];
  const steps = Array.from({ length: 37 }, (_, i) => first + ((last - first) * i) / 36);
  // The hill rises about as fast as the rows, but starts higher. So every flat piece stands just clear of the highest ground under it.
  const CLEAR = 0.15, highest = (r0, r1) => max(...steps.flatMap((a) => [0, 0.25, 0.5, 0.75, 1].map((f) => up(p(r0 + (r1 - r0) * f, a))))), over = (u0, u1, v0, v1) => max(...Array.from({ length: 21 * 9 }, (_, i) => up([u0 + ((u1 - u0) * (i % 9)) / 8, v0 + ((v1 - v0) * floor(i / 9)) / 20])));
  const base = CLEAR + max(...Array.from({ length: ROWS }, (_, i) => highest(INNER + i * DEEP, INNER + (i + 1) * DEEP) - (i + 1) * HIGH));
  for (let i = 0; i < ROWS; i++) {
    const [r0, r1, y] = [INNER + i * DEEP, INNER + (i + 1) * DEEP, base + (i + 1) * HIGH], foot = i ? y - HIGH - 0.3 : -0.5;
    for (let j = 1; j < steps.length; j++) { const [a, b] = [steps[j - 1], steps[j]], way = p(1, (a + b) / 2), stair = [6, 18, 30].includes(j); k.flat(RISE, [[...p(r0, a), foot], [...p(r0, b), foot], [...p(r0, b), y], [...p(r0, a), y]], [-way[0], -way[1], 0]); k.flat(stair ? RISE : SEAT, [[...p(r0, a), y], [...p(r0, b), y], [...p(r1, b), y], [...p(r1, a), y]], [0, 0, 1]); }
    for (const [a, w] of [[first, -1], [last, 1]]) { const n = p(1, a); k.flat(RISE, [[...p(r0, a), -1.5], [...p(r1, a), -1.5], [...p(r1, a), y], [...p(r0, a), y]], [-n[1] * w, n[0] * w, 0]); }
  }
  // The walk behind the seats, and the low wall that holds the slope
  const R = INNER + ROWS * DEEP, seats = base + ROWS * HIGH, top = max(seats, highest(R, R + 2.2) + CLEAR);
  for (let j = 1; j < steps.length; j++) { const [a, b] = [steps[j - 1], steps[j]], way = p(1, (a + b) / 2), y = max(top + 0.6, highest(R + 2.2, R + 3.2) + CLEAR); k.flat(RISE, [[...p(R, a), seats - 0.3], [...p(R, b), seats - 0.3], [...p(R, b), top], [...p(R, a), top]], [-way[0], -way[1], 0]); k.flat(SEAT, [[...p(R, a), top], [...p(R, b), top], [...p(R + 2.2, b), top], [...p(R + 2.2, a), top]], [0, 0, 1]); k.flat(RISE, [[...p(R + 2.2, a), top - 0.1], [...p(R + 2.2, b), top - 0.1], [...p(R + 2.2, b), y], [...p(R + 2.2, a), y]], [-way[0], -way[1], 0]); k.flat(SEAT, [[...p(R + 2.2, a), y], [...p(R + 2.2, b), y], [...p(R + 3.2, b), y], [...p(R + 3.2, a), y]], [0, 0, 1]); k.flat(RISE, [[...p(R + 3.2, a), -1], [...p(R + 3.2, b), -1], [...p(R + 3.2, b), y], [...p(R + 3.2, a), y]], [...way, 0]); }
  // Worn blocks where the northern seats fell down
  for (let i = 0; i < 26; i++) { const r = INNER + 1 + ((i * 7) % 11), a = 63 + ((i * 11) % 24), [u, v] = p(r, a), s = 0.6 + ((i * 5) % 7) / 10, y = max(up([u, v]), 0); k.box(RUIN, u - s, u + s, v - s * 0.7, v + s * 0.7, y - 1, y + 0.5 + ((i * 3) % 5) / 6); }
  k.s.skin(FLOOR, [Array.from({ length: 24 }, (_, i) => k.P([...p(INNER, -90 + (i / 23) * 180), 0.55]))], { cap: true });
  // The scan has the stage about 1.2 m high, between the two ends of the slope.
  const boards = over(-9.4, -1.2, -16, 20) + CLEAR; k.box(BOARD, -9.4, -1.2, -16, 20, -1, boards); k.box(RUIN, -11.2, -9.6, -16, 20, -1, boards + 0.55);
  await put(k, { id: "roman-theatre", building: "r9932909", name: "Roman Theatre of Málaga", at, terrainFit: true, open: true, notes: "The outline and radius of 31 m are OpenStreetMap's, and the slope is the national laser scan's (IGN, CC BY 4.0). The rows were counted on open photos, and they start where the map's ground lets them. Their size, the fallen blocks and the colors are estimated." });
}

// La Farola, the lighthouse of 1817 on its house of two floors
{
  const at = [36.714167, -4.414542], k = kit(-16.6), WHITE = "stucco #f1efe9", STONE = "stone #cfc4b2", DARK = "stone #39424a", RAIL = "metal #4d565c", H = 7.05, c = [[-H, -H], [H, -H], [H, H], [-H, H]];
  k.prism(WHITE, c, -1, 9.7); k.prism(STONE, c.map((q) => q.map((v) => v * 1.012)), -1, 0.7); k.prism(STONE, c.map((q) => q.map((v) => v * 1.05)), 8.5, 8.8);
  c.forEach((a, i) => { const w = k.wall(a, c[(i + 1) % 4]); w.plate(STONE, 0.04, [[0, 4.6], [w.long, 4.6], [w.long, 5], [0, 5]]); for (const q of [0.35, w.long - 0.35]) w.plate(STONE, 0.05, [[q - 0.35, 0.7], [q + 0.35, 0.7], [q + 0.35, 8.5], [q - 0.35, 8.5]]); for (const q of [3.2, 7.05, 10.9]) for (const [y0, y1] of [[q === 7.05 ? 0.1 : 1.1, 3.6], [5.2, 7.9]]) { w.plate(STONE, 0.05, arch(q, 0.75, y0 - 0.2, y1 + 0.25)); w.plate(DARK, 0.1, arch(q, 0.5, y0, y1)); } k.lathe(STONE, [[0.12, 9.7], [0.3, 9.9], [0.36, 10.15], [0.25, 10.45]], 8, { at: a.map((v) => v * 0.97) }); });
  k.lathe(WHITE, [[4.25, 9.6], [3.95, 20.6]], 32); k.lathe(STONE, [[3.95, 20.4], [4.5, 21.2], [4.7, 21.4], [4.7, 21.9]], 32); k.lathe(WHITE, [[2.6, 21.9], [2.5, 23.9], [3, 24], [3, 24.3]], 24); k.lathe(WHITE, [[1.75, 24.3], [1.75, 25]], 20); k.lathe("glass #b9c8cf", [[1.6, 25], [1.6, 27.2]], 16); k.lathe(RAIL, [[1.8, 27.1], [1.75, 27.5], [1.2, 28.1], [0.4, 28.5], [0.25, 28.9]], 16);
  for (const [r, y] of [[4.6, 21.9], [2.9, 24.3]]) { const n = r > 4 ? 36 : 24; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, q = (t, h) => k.P([r * cos(t), r * sin(t), h]); k.s.bar(RAIL, q(a, y), q(a, y + 1), 0.05); k.s.bar(RAIL, q(a, y + 1), q(b, y + 1), 0.07); } }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; for (const way of [-1, 1]) k.s.bar(RAIL, k.P([1.63 * cos(a), 1.63 * sin(a), 25]), k.P([1.63 * cos(a + (way * PI) / 5), 1.63 * sin(a + (way * PI) / 5), 27.2]), 0.05); }
  await put(k, { id: "la-farola", building: "w153212848", name: "La Farola", at, notes: "The outline is OpenStreetMap's. The house, the tower and its lantern follow the national laser scan (IGN, CC BY 4.0), which saw them 9, 22 and at least 27 m high. The windows, rails and colors are estimated from an open photo." });
}

// The bullring of 1876, a ring with sixteen sides
{
  const at = [36.72035, -4.41078], k = kit(11), WALL = "stucco #d9a97f", TRIM = "stone #e8dcc6", TILE = "tile #a9613f", SEATS = "stone #cbbba0", SAND = "stone #d8b472", DARK = "stone #4a3a30", n = 16, R = 48;
  const ring = (r, y) => Array.from({ length: n }, (_, i) => k.P([r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI), y])), band = (m, ...list) => k.s.skin(m, list.map(([r, y]) => ring(r, y)), { cap: false });
  band(WALL, [R, -1], [R, 14.6]); band(TRIM, [R + 0.2, 14.4], [R + 0.2, 15], [R - 0.3, 15]); band(TRIM, [R + 0.1, 7], [R + 0.1, 7.5], [R, 7.5]); band(TILE, [R - 0.3, 14.9], [R - 5, 17.3], [R - 9, 15.2]); band(DARK, [R - 8.8, 15.2], [R - 8.7, 10.4]); band(SEATS, [R - 8.7, 10.4], [28.4, 4]); band("paint #8f3428", [28.4, 4], [28, 4], [28, 2.5]); k.s.skin(SAND, [ring(28.1, 2.4), ring(27.9, 2.5)]);
  for (let i = 0; i < n; i++) { const p = (j) => [R * cos((j / n) * 2 * PI), R * sin((j / n) * 2 * PI)], w = k.wall(p(i), p(i + 1)); for (let j = 0; j < 4; j++) { const q = (w.long * (j + 0.5)) / 4; w.plate(DARK, 0.06, arch(q, 1.1, 1, 5)); w.plate(DARK, 0.06, arch(q, 1, 8.8, 12.6)); } }
  await put(k, { id: "la-malagueta", building: "w34474214", name: "Plaza de Toros de La Malagueta", at, notes: "The outline is OpenStreetMap's, and the ring's height is the national laser scan's (IGN, CC BY 4.0). Windows, seats and colors are plain guesses at their usual shape." });
}
rmSync(scratch, { recursive: true });

const facts = json("facts.json");
for (const [id, more] of Object.entries({
  w436786724: { name: "Alcazaba of Málaga", use: "castle", wikidata: "Q3127243" }, w403541689: { name: "Castle of Gibralfaro", use: "castle", wikidata: "Q1049197" }, w1015333951: { name: "Málaga Cathedral", height: 84, wikidata: "Q1582758" },
  r9932909: { name: "Roman Theatre of Málaga", use: "attraction", wikidata: "Q3849447" }, w153212848: { name: "La Farola", wikidata: "Q5669119" }, w34474214: { name: "Plaza de Toros de La Malagueta", use: "attraction", wikidata: "Q523311" },
})) facts[id] = { ...facts[id], ...more };
writeFileSync(join(folder, "facts.json"), `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
mkdirSync(join(folder, "buildings"), { recursive: true });
writeFileSync(join(folder, "buildings", "w1015333951.json"), `${JSON.stringify({ id: "w1015333951", name: "Málaga Cathedral", by: BY, facts: { height: { value: 84, source: "https://es.wikipedia.org/wiki/Catedral_de_M%C3%A1laga", checked: CHECKED } }, notes: "The north tower, without the rod on its top." }, null, 1)}\n`);
