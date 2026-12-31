// Old landmarks of Seville, drawn for the map: the Giralda, the Torre del Oro, the Triana Bridge and the bullring. It also names the Real Alcázar.
//   node site/scripts/art/seville.mjs places/es/seville
// Run it again after the place is built again, and then run `npm run roads -- places/es/seville`. A second run changes nothing.
// Outlines come from OpenStreetMap. Heights, photos and what is estimated are in places/es/seville/SOURCES.md.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cross, dot, glb, shape, sub } from "./tools.mjs";

const folder = process.argv[2];
if (!folder) throw new Error("Say which place: node site/scripts/art/seville.mjs places/es/seville");
const { PI, ceil, cos, max, min, sin, sqrt } = Math, BY = "gonzalolebron", CHECKED = "2026-12-29", METERS = 111320;
const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), six = (n) => Math.round(n * 1e6) / 1e6;
const from = ([lat, lon]) => (east, north) => [six(lat + north / METERS), six(lon + east / (METERS * cos((lat * PI) / 180)))];

/** Drawing in a building's own directions: `u` along it, `v` to the left of that, and up. `degrees` turns `u` counterclockwise from east. */
function kit(degrees) {
  const s = shape(), t = (degrees * PI) / 180, P = ([u, v, y]) => [u * cos(t) - v * sin(t), y, -(u * sin(t) + v * cos(t))];
  /** A flat piece with straight edges, seen from the side that `out` points to. */
  const flat = (m, corners, out) => {
    const q = corners.map(P), o = [0, 0, 0], d = sub(P(out), P(o));
    if (dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), d) < 0) q.reverse();
    for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]);
  };
  const box = (m, u0, u1, v0, v1, y0, y1) => {
    for (const [u, w] of [[u0, -1], [u1, 1]]) flat(m, [[u, v0, y0], [u, v1, y0], [u, v1, y1], [u, v0, y1]], [w, 0, 0]);
    for (const [v, w] of [[v0, -1], [v1, 1]]) flat(m, [[u0, v, y0], [u1, v, y0], [u1, v, y1], [u0, v, y1]], [0, w, 0]);
    for (const [y, w] of [[y0, -1], [y1, 1]]) flat(m, [[u0, v0, y], [u1, v0, y], [u1, v1, y], [u0, v1, y]], [0, 0, w]);
  };
  /** A solid with `n` sides around the middle, as [radius, height] from the bottom up. */
  const lathe = (m, list, n, { at: [u, v] = [0, 0], start = 0, cap = true } = {}) => s.skin(m, list.map(([r, y]) => Array.from({ length: n }, (_, i) => P([u + r * cos(start + (i / n) * 2 * PI), v + r * sin(start + (i / n) * 2 * PI), y]))), { cap });
  return { s, P, flat, box, lathe };
}
const scratch = mkdtempSync(join(tmpdir(), "seville-"));
async function put(k, o) {
  const file = join(scratch, "model.glb");
  writeFileSync(file, glb(k.s));
  await addLandmark(folder, file, { by: BY, source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/seville.mjs", license: "MIT", ...o }, console.log);
}

// The Giralda. The map already has its six bodies as plain blocks, so this one stands a hand's breadth outside them.
{
  const k = kit(6.3), BRICK = "brick #cda67c", PANEL = "brick #a87f59", NET = "brick #dcbd95", STONE = "stone #dccdaa", DARK = "stone #43362b", IRON = "metal #4a4a42", BRONZE = "copper #6f6b4c", TILE = "tile #7d8f96";
  const R = 6.95;
  /** One wall after another. `a` runs to the right along the wall, and `d` out of it. */
  const walls = (r, draw) => { for (let i = 0; i < 4; i++) { const c = [1, 0, -1, 0][i], n = [0, 1, 0, -1][i], at = (a, d, y) => [c * (r + d) - n * a, n * (r + d) + c * a, y]; draw({
    plate: (m, d, corners) => k.flat(m, corners.map(([a, y]) => at(a, d, y)), [c, n, 0]),
    block: (m, a0, a1, d0, d1, y0, y1) => { const [p, q] = [at(a0, d0), at(a1, d1)]; k.box(m, ...[p[0], q[0]].sort((x, y) => x - y), ...[p[1], q[1]].sort((x, y) => x - y), y0, y1); },
  }); } };
  const ledge = (m, r, y0, y1) => k.box(m, -r, r, -r, r, y0, y1);
  /** The outline of an opening with a round head. */
  const arch = (a, half, y0, y1) => [[a - half, y0], [a + half, y0], ...Array.from({ length: 9 }, (_, i) => [a + half * cos((i / 8) * PI), y1 - half + half * sin((i / 8) * PI)])];
  ledge(BRICK, R, 0, 50.6);
  walls(R, ({ plate, block }) => {
    // Nets of crossed brick, four on each side of the windows
    for (const side of [-1, 1]) for (const [y0, y1] of [[27, 37], [38.2, 47.6]]) {
      const a0 = side > 0 ? 1.95 : -5.45, a1 = a0 + 3.5, base = y0 + 2.6;
      plate(PANEL, 0.03, [[a0, y0], [a1, y0], [a1, y1], [a0, y1]]);
      const step = (a1 - a0) / 3, rise = 1.25;
      // Each line of the net is cut where it meets the edge of its panel.
      for (const way of [-1, 1]) for (let i = -12; i < 15; i++) {
        const u = (y) => (way > 0 ? a0 : a1) + way * ((y - base) * (step / rise) / 2 + (i * step)), low = way > 0 ? a0 : a1, y = (a) => base + ((way * (a - low) - i * step) * 2 * rise) / step;
        const [p, q] = [max(base, min(y(a0), y(a1))), min(y1, max(y(a0), y(a1)))];
        if (q - p > 0.2) plate(NET, 0.08, [[u(p) - 0.09, p], [u(p) + 0.09, p], [u(q) + 0.09, q], [u(q) - 0.09, q]].map(([a, h]) => [min(a1, max(a0, a)), h]));
      }
      for (const a of [a0, (a0 + a1) / 2, a1]) block(STONE, a - 0.11, a + 0.11, 0, 0.12, y0, base);
      block(NET, a0 - 0.15, a1 + 0.15, 0, 0.12, y1, y1 + 0.18);
    }
    // The windows of the ramp inside, with their balconies
    for (const y of [27.2, 32.6, 38, 43.2]) { plate(NET, 0.03, [[-1.35, y], [1.35, y], [1.35, y + 4.2], [-1.35, y + 4.2]]); plate(DARK, 0.06, arch(0, 0.85, y + 0.2, y + 3.4)); block(STONE, -1.2, 1.2, 0, 0.45, y - 0.1, y + 0.12); block(STONE, -1.2, 1.2, 0.3, 0.45, y + 0.12, y + 0.95); }
    plate(DARK, 0.05, arch(0, 0.6, 22.6, 25)); block(STONE, -1, 1, 0, 0.6, 22.3, 22.5); block(STONE, -1, 1, 0.45, 0.6, 22.5, 23.3);
    for (const a of [-1.15, 1.15]) { plate(NET, 0.03, [[a - 0.95, 15.4], [a + 0.95, 15.4], [a + 0.95, 21.4], [a - 0.95, 21.4]]); plate(DARK, 0.06, arch(a, 0.6, 15.8, 19)); }
    plate(NET, 0.03, arch(0, 1.7, 8.6, 14)); plate(DARK, 0.06, arch(0, 0.85, 8.8, 12.2)); block(STONE, -1.9, 1.9, 0, 0.8, 8.2, 8.5); block(STONE, -1.9, 1.9, 0.62, 0.8, 8.5, 9.5);
    // A row of small arches under the bells
    for (let i = 0; i < 11; i++) plate(PANEL, 0.04, arch(-5.5 + i * 1.1, 0.4, 48.5, 50.1));
  });
  // The bells, behind five openings on each side
  ledge(STONE, R + 0.4, 50.6, 51.3); ledge(BRICK, R, 51.3, 58.4);
  walls(R, ({ plate, block }) => {
    for (const [a, half, top] of [[-5, 0.6, 56.4], [-2.75, 0.6, 56.4], [0, 1.15, 57.5], [2.75, 0.6, 56.4], [5, 0.6, 56.4]]) plate(DARK, 0.05, a ? [[a - half, 52.4], [a + half, 52.4], [a + half, top], [a - half, top]] : arch(a, half, 52.4, top));
    for (const a of [-6.45, -3.9, -1.65, 1.65, 3.9, 6.45]) block(STONE, a - 0.3, a + 0.3, 0, 0.22, 51.3, 58.4);
    block(STONE, -6.9, 6.9, 0, 0.15, 51.9, 52.4);
  });
  ledge(STONE, R + 0.45, 58.4, 59.2);
  walls(R, ({ block }) => { block(STONE, -R, R, -0.35, 0, 60.3, 60.55); for (let i = 0; i <= 18; i++) block(STONE, -R + 0.2 + i * 0.75 - 0.12, -R + 0.2 + i * 0.75 + 0.12, -0.28, -0.08, 59.2, 60.3); });
  // The four bunches of iron lilies
  for (const u of [-6.4, 6.4]) for (const v of [-6.4, 6.4]) { k.box(STONE, u - 0.5, u + 0.5, v - 0.5, v + 0.5, 59.2, 61.4); k.lathe(IRON, [[0.3, 61.4], [0.55, 62], [0.2, 62.4], [0.12, 63.2], [0.75, 64], [0.35, 64.4], [0.04, 65.2]], 8, { at: [u, v] }); }
  // Clock, stars, the round body and the dome under the statue
  const tier = (r, y0, y1, half, sides) => { ledge(BRICK, r, y0, y1 - 0.7); ledge(STONE, r + 0.35, y1 - 0.7, y1 + 0.06); walls(r, ({ plate, block }) => { for (const a of sides) plate(DARK, 0.05, arch(a, half, y0 + 0.9, y1 - 1.4)); for (const a of [-r + 0.3, r - 0.3]) block(STONE, a - 0.28, a + 0.28, 0, 0.18, y0, y1 - 0.7); }); };
  tier(3.95, 60.4, 65.3, 0.75, [-1.7, 0, 1.7]); tier(3.15, 65.36, 74.4, 0.9, [0]);
  k.lathe(BRICK, [[2.8, 74.4], [2.8, 79.9]], 24); k.lathe(STONE, [[3.15, 79.9], [3.2, 80.5], [2.9, 81.1]], 24);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; k.lathe(STONE, [[0.24, 74.4], [0.24, 80]], 6, { at: [2.95 * cos(a), 2.95 * sin(a)] }); }
  k.lathe(STONE, [[1.85, 81], [1.85, 83.8], [2.05, 83.9], [2.05, 84.3]], 20); k.lathe(TILE, [[1.95, 84.3], [1.8, 85.3], [1.3, 86.3], [0.75, 87.05]], 20);
  // The weathervane: a woman with a shield and a palm, cast in 1568. Plain here, 7.5 m with its foot.
  k.lathe(BRONZE, [[0.35, 87], [0.3, 88.6], [0.72, 89.2], [0.72, 89.8], [0.2, 90.4], [0.62, 90.7], [0.5, 92], [0.3, 92.6], [0.42, 93.4], [0.14, 93.8], [0.24, 94.1], [0.22, 94.4], [0.03, 94.69]], 12);
  k.box(BRONZE, 0.3, 1.5, -0.05, 0.05, 91.6, 93.2); k.box(BRONZE, -0.75, -0.65, -0.05, 0.05, 90.8, 94.2);
  await put(k, { id: "giralda", building: "r5641600", name: "Cathedral of Seville", partly: true, at: [37.386188, -5.992553], notes: "The Giralda alone. The rest of the cathedral is the map's own. Its bodies stand where OpenStreetMap has them, at the heights that Wikipedia lists: 50.85, 60.45, 65.30, 74.40, 81 and 87 m, and 94.69 m with the statue. The nets, windows, balconies, lilies, statue and colors are estimated from an open photo." });
}

// The Torre del Oro: twelve sides, a turret with twelve more, and a round lantern under a golden dome.
{
  const k = kit(0), STONE = "ashlar #cdb893", TRIM = "stone #dccaa6", BRICK = "brick #c79f74", DARK = "stone #453a30", GOLD = "gold #d2a63f", start = PI / 12, side = 2 * PI / 12;
  const ring = (m, list) => k.lathe(m, list, 12, { start });
  /** Something on each of the twelve sides. `flat` is how far a side is from the middle. */
  const sides = (r, draw) => { const near = r * cos(side / 2); for (let i = 0; i < 12; i++) { const a = start + (i + 0.5) * side, c = cos(a), n = sin(a), at = (w, d, y) => [c * (near + d) - n * w, n * (near + d) + c * w, y]; draw({ i, half: r * sin(side / 2), plate: (m, d, q) => k.flat(m, q.map(([w, y]) => at(w, d, y)), [c, n, 0]),
    block: (m, w0, w1, d0, d1, y0, y1) => { const q = (w, d) => at(w, d, 0).slice(0, 2), up = (p, y) => [...p, y]; for (const [p, r2, o] of [[q(w0, d1), q(w1, d1), [c, n, 0]], [q(w0, d0), q(w1, d0), [-c, -n, 0]], [q(w0, d0), q(w0, d1), [n, -c, 0]], [q(w1, d0), q(w1, d1), [-n, c, 0]]]) k.flat(m, [up(p, y0), up(r2, y0), up(r2, y1), up(p, y1)], o); k.flat(m, [q(w0, d0), q(w1, d0), q(w1, d1), q(w0, d1)].map((p) => up(p, y1)), [0, 0, 1]); } }); } };
  const pointed = (half, y0, y1, w = 0) => [[w - half, y0], [w + half, y0], ...Array.from({ length: 7 }, (_, i) => [w + half * cos((i / 6) * PI), y1 - half + half * sin((i / 6) * PI)])];
  ring(STONE, [[8.3, 0], [8.3, 1], [8, 1.3], [8, 17.6]]); ring(TRIM, [[8, 17.6], [8.2, 17.7], [8.2, 18], [8, 18.1]]); ring(STONE, [[8, 18.1], [8, 21.3]]); ring(TRIM, [[8, 21.3], [8.25, 21.4], [8.25, 21.7]]);
  sides(8, ({ i, half, plate, block }) => {
    if (i % 2 === 0) { plate(DARK, 0.03, pointed(0.45, 12.6, 14.8)); plate(DARK, 0.03, pointed(0.25, 6.4, 7.8)); }
    for (const w of [-half * 0.55, half * 0.55]) plate(DARK, 0.03, pointed(0.4, 18.7, 20.6, w));
    block(STONE, -half, half, -0.5, 0.1, 21.7, 22.2);
    for (const w of [-0.66, 0, 0.66]) { block(STONE, w * half - 0.42, w * half + 0.42, -0.5, 0.1, 22.2, 23.1); }
  });
  ring(BRICK, [[2.75, 21.6], [2.75, 29.3]]); ring(TRIM, [[2.75, 29.3], [2.95, 29.4], [2.95, 29.7]]);
  sides(2.75, ({ half, plate, block }) => { plate(TRIM, 0.03, pointed(half * 0.72, 23, 28.6)); plate(DARK, 0.05, pointed(half * 0.4, 24.5, 27.6)); block(BRICK, -half * 0.55, half * 0.55, -0.35, 0.05, 29.7, 30.6); });
  k.lathe(TRIM, [[1.55, 29.6], [1.55, 33.3], [1.75, 33.4], [1.75, 33.8]], 20);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, c = cos(a), n = sin(a); k.flat(DARK, [[-0.32, 31], [0.32, 31], [0.32, 32.8], [-0.32, 32.8]].map(([w, y]) => [c * 1.58 - n * w, n * 1.58 + c * w, y]), [c, n, 0]); }
  k.lathe(GOLD, [[1.6, 33.8], [1.55, 34.5], [1.25, 35.3], [0.7, 35.85], [0.22, 36.05], [0.22, 36.3], [0.05, 36.75]], 20);
  await put(k, { id: "torre-del-oro", building: "w28112279", name: "Torre del Oro", at: [37.382403, -5.996316], notes: "The twelve sides and both upper bodies stand where OpenStreetMap has them, up to the 36.75 m that it and Wikipedia give. The heights of the lower walls, the battlements, openings and colors are estimated from an open photo and from the national laser scan." });
}

// The Triana Bridge, opened in 1852: three spans of iron arches, with rings that shrink toward the middle of each.
{
  const [WEST, EAST] = [[37.3857263, -6.0029349], [37.3869314, -6.0018488]], wide = METERS * cos((WEST[0] * PI) / 180), [e, n] = [(EAST[1] - WEST[1]) * wide, (EAST[0] - WEST[0]) * METERS], LONG = Math.hypot(e, n), MIDDLE = LONG / 2;
  const k = kit((Math.atan2(n, e) * 180) / PI), IRON = "paint #d6cfba", STONE = "ashlar #b5a484", FOOT = "ashlar #8f7f66", EDGE = "concrete #a08c72", RAIL = "metal #4c4840", LAMP = "lamp #fff0c8", WALK = "stone #a39c8f";
  // Meters above the sea. The road is from the national survey's surface, every 5 m.
  const deck = [[-1, 11.8], [15, 12.5], [35, 13], [130, 13], [150, 12.6], [LONG + 1, 12]], top = (u) => { for (let i = 1; i < deck.length; i++) if (u <= deck[i][0]) { const [[a, p], [b, q]] = [deck[i - 1], deck[i]]; return p + ((q - p) * (u - a)) / (b - a); } return deck.at(-1)[1]; };
  const low = json("scene.json").hills.low, HEIGHT = 13 - low, zero = 13 - 0.2, HALF = 8, SPRING = 6, y = (h) => h - zero, at = (u) => u - MIDDLE;
  const box = (m, u0, u1, v0, v1, h0, h1) => k.box(m, at(u0), at(u1), v0, v1, y(h0), y(h1));
  /** A piece whose top and bottom follow the road. */
  const strip = (m, u0, u1, v0, v1, down, up) => { for (let i = 0, c = ceil((u1 - u0) / 5); i < c; i++) { const [p, q] = [u0 + ((u1 - u0) * i) / c, u0 + ((u1 - u0) * (i + 1)) / c], [a, b] = [top(p), top(q)]; for (const [v, w] of [[v0, -1], [v1, 1]]) k.flat(m, [[at(p), v, y(a + down)], [at(q), v, y(b + down)], [at(q), v, y(b + up)], [at(p), v, y(a + up)]], [0, w, 0]); for (const [h, w] of [[down, -1], [up, 1]]) k.flat(m, [[at(p), v0, y(a + h)], [at(q), v0, y(b + h)], [at(q), v1, y(b + h)], [at(p), v1, y(a + h)]], [0, 0, w]); } };
  const PIERS = [54.4, 100.4], ARCHES = [[9.9, 52.7], [56.1, 98.7], [102.1, 144.9]];
  strip(EDGE, 0, LONG, -HALF, HALF, -1, -0.3); strip(WALK, 0, LONG, -HALF, -HALF + 0.5, -0.3, 0.12); strip(WALK, 0, LONG, HALF - 0.5, HALF, -0.3, 0.12);
  for (const [u0, u1] of [[-1, 9.9], [144.9, LONG + 1]]) box(STONE, u0, u1, -HALF, HALF, -1, 11);
  for (const u of PIERS) {
    // A long foot with round ends, and the pier on it
    const foot = (o, h) => [...Array.from({ length: 9 }, (_, i) => [u + (2.6 + o) * cos((i / 8) * PI), HALF + (2.6 + o) * sin((i / 8) * PI)]), ...Array.from({ length: 9 }, (_, i) => [u - (2.6 + o) * cos((i / 8) * PI), -HALF - (2.6 + o) * sin((i / 8) * PI)])].map(([a, v]) => k.P([at(a), v, y(h)]));
    k.s.skin(FOOT, [foot(0.4, -1), foot(0.2, 3), foot(0, SPRING - 0.4), foot(-0.3, SPRING)]); box(STONE, u - 1.7, u + 1.7, -HALF - 0.15, HALF + 0.15, SPRING - 0.2, 12.05); box(EDGE, u - 1.9, u + 1.9, -HALF - 0.3, HALF + 0.3, 12, 12.5);
  }
  for (const [a, b] of ARCHES) {
    // Part of a circle through both ends and the crown
    const mid = (a + b) / 2, half = (b - a) / 2, crown = 11.35, rise = crown - SPRING, r = (half * half + rise * rise) / (2 * rise), line = (u, up = 0) => crown - r + sqrt(max(0, (r + up) ** 2 - (u - mid) ** 2)), N = 20, under = min(top(a), top(b)) - 1;
    for (const v of [-7.7, -4.6, -1.5, 1.5, 4.6, 7.7]) for (let i = 0; i < N; i++) {
      const [p, q] = [i, i + 1].map((j) => a + ((b - a) * j) / N), thick = 0.6;
      for (const w of [-1, 1]) k.flat(IRON, [[at(p), v + w * 0.18, y(line(p) - thick)], [at(q), v + w * 0.18, y(line(q) - thick)], [at(q), v + w * 0.18, y(line(q))], [at(p), v + w * 0.18, y(line(p))]], [0, w, 0]);
      for (const [o, w] of [[-thick, -1], [0, 1]]) k.flat(IRON, [[at(p), v - 0.18, y(line(p) + o)], [at(q), v - 0.18, y(line(q) + o)], [at(q), v + 0.18, y(line(q) + o)], [at(p), v + 0.18, y(line(p) + o)]], [0, 0, w]);
    }
    for (let i = 1; i < 12; i++) { const u = a + ((b - a) * i) / 12; box(IRON, u - 0.12, u + 0.12, -7.6, 7.6, line(u) - 0.45, line(u) - 0.2); }
    // The rings fill the room between arch and road, each touching the one before it.
    for (const way of [-1, 1]) for (let edge = half - 0.15, c = 0; c < 7; c++) {
      let R = 2.4; for (let j = 0; j < 40; j++) R = (min(top(mid + way * (edge - R)) - 1, under + 0.6) - line(mid + way * (edge - R))) / 2 * 0.97;
      if (!(R > 0.28)) break;
      const u = mid + way * (edge - R), h = line(u) + R * 1.02, M = 20, spot = (q, i, v) => { const t = (i / M) * 2 * PI; return [at(u + q * cos(t)), v, y(h + q * sin(t))]; }, inner = R - 0.2 - R * 0.05;
      for (const v of [-7.7, 7.7]) for (let i = 0; i < M; i++) { const t = ((i + 0.5) / M) * 2 * PI; for (const w of [-1, 1]) k.flat(IRON, [spot(inner, i, v + w * 0.12), spot(R, i, v + w * 0.12), spot(R, i + 1, v + w * 0.12), spot(inner, i + 1, v + w * 0.12)], [0, w, 0]); for (const [q, w] of [[inner, -1], [R, 1]]) k.flat(IRON, [spot(q, i, v - 0.12), spot(q, i + 1, v - 0.12), spot(q, i + 1, v + 0.12), spot(q, i, v + 0.12)], [w * cos(t), 0, w * sin(t)]); }
      edge -= 2 * R;
    }
  }
  for (const v of [-HALF + 0.2, HALF - 0.2]) {
    strip(RAIL, 0, LONG, v - 0.06, v + 0.06, 1.05, 1.15); strip(RAIL, 0, LONG, v - 0.04, v + 0.04, 0.25, 0.31);
    for (let u = 1; u < LONG; u += 1.6) box(RAIL, u - 0.04, u + 0.04, v - 0.04, v + 0.04, top(u) + 0.1, top(u) + 1.05);
    // Lamps with three lights, over the piers, the ends and the middle of each span
    for (const u of [9, 31.3, ...PIERS, 77.4, 123.5, 146]) { const h = top(u), w = v < 0 ? 0.35 : -0.35; k.lathe(RAIL, [[0.28, y(h)], [0.2, y(h + 0.9)], [0.09, y(h + 1.2)], [0.07, y(h + 5.2)]], 8, { at: [at(u), v + w] }); box(RAIL, u - 0.8, u + 0.8, v + w - 0.05, v + w + 0.05, h + 4.5, h + 4.6); for (const [o, up] of [[-0.8, 4.6], [0.8, 4.6], [0, 5.2]]) k.lathe(LAMP, [[0.12, y(h + up)], [0.24, y(h + up + 0.45)], [0.05, y(h + up + 0.7)]], 6, { at: [at(u + o), v + w] }); }
  }
  const place = from(WEST), spot = (u) => place((e * u) / LONG, (n * u) / LONG);
  await put(k, { id: "triana-bridge", building: "w236420470", name: "Triana Bridge", at: spot(MIDDLE), open: true,
    road: { height: HEIGHT, width: 14.6, across: 15, ends: [spot(0), spot(LONG)], along: [0, 15, 35, 60, 82, 105, 130, 150, LONG].map((u) => [...spot(u), +(top(u) - low).toFixed(2)]) },
    notes: "The line, width and piers are OpenStreetMap's, and the road's height is the national survey's. The arches, rings, railing, lamps and colors are estimated from an open photo. Designed by Ferdinand Bernadet and Gustave Steinacher, 1845 to 1852." });
}
// The bullring of 1761 to 1881. The builder takes any open ring for a stadium with grass, 26 m high.
{
  const home = [37.385925, -5.998418], k = kit(0), WALL = "stucco #ebe5d8", TRIM = "stucco #d3a354", TILE = "tile #b4704f", SEATS = "stone #c9b79a", SAND = "stone #d8b472", DARK = "stone #4a3a30", n = 40, R = 54.5;
  const turned = Array.from({ length: n }, (_, i) => [R * cos((i / n) * 2 * PI), R * sin((i / n) * 2 * PI)]);
  /** The ring moved in by some meters, at a height. */
  const ring = (inset, y) => turned.map(([u, v]) => k.P([u * (1 - inset / R), v * (1 - inset / R), y]));
  const band = (m, ...list) => k.s.skin(m, list.map(([i, y]) => ring(i, y)), { cap: false });
  band(WALL, [0, 0], [0, 7.6]); band(TRIM, [-0.15, 7.6], [-0.15, 8.2], [0.4, 8.2]); band(TILE, [0.4, 8.1], [8.5, 13], [12, 10.6]);
  // Dark under the roof of the gallery, then the seats down to the sand and the red fence around it
  band(DARK, [11.6, 10.6], [11.7, 7.4]); band(SEATS, [11.6, 7.4], [22, 2.4]); band("paint #8f3428", [22, 2.4], [22.2, 2.4], [22.2, 0.9]); k.s.skin(SAND, [ring(22.1, 1.15), ring(22.4, 1.2)]);
  for (let i = 0; i < n; i++) { const [a, b] = [turned[i], turned[(i + 1) % n]], d = [b[0] - a[0], b[1] - a[1]], long = Math.hypot(...d), c = ceil(long / 5), out = [d[1] / long, -d[0] / long]; for (let j = 0; j < c; j++) { const at = (o, y) => { const t = ((j + 0.5) / c) * long + o; return [a[0] + (d[0] / long) * t + out[0] * 0.05, a[1] + (d[1] / long) * t + out[1] * 0.05, y]; }; k.flat(TRIM, [at(-0.8, 3.6), at(0.8, 3.6), at(0.8, 6.4), at(-0.8, 6.4)], [...out, 0]); k.flat(DARK, [at(-0.5, 3.9), at(0.5, 3.9), at(0.5, 6.1), at(-0.5, 6.1)].map(([u, v, y]) => [u + out[0] * 0.03, v + out[1] * 0.03, y]), [...out, 0]); } }
  await put(k, { id: "maestranza", building: "w625244894", name: "Plaza de Toros de la Maestranza", at: home, notes: "The survey shows a ring about 109 m wide with its roof up to 13 m high, and sand 65 m wide. The gallery, seats, windows and colors are plain guesses at their usual shape." });
}
rmSync(scratch, { recursive: true });

const facts = json("facts.json");
facts.r5641600 = { ...facts.r5641600, name: "Cathedral of Seville", height: 94.69 };
facts.r15087276 = { ...facts.r15087276, name: "Real Alcázar", use: "palace", wikidata: "Q498261" };
facts.w625244894 = { ...facts.w625244894, name: "Plaza de Toros de la Maestranza", use: "attraction" };
facts.w236420470 = { name: "Triana Bridge", use: "bridge", wikidata: "Q1862973" };
writeFileSync(join(folder, "facts.json"), `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);

mkdirSync(join(folder, "buildings"), { recursive: true });
const WIKI = "https://es.wikipedia.org/wiki/";
for (const [id, name, value, source, notes] of [
  ["r5641600", "Cathedral of Seville", 94.69, `${WIKI}Giralda`, "The Giralda with its statue. The city's tourist office says 104 m, but the heights of the bodies that Wikipedia lists add up to 94.69 m, and OpenStreetMap has the same ones."],
  ["w28112279", "Torre del Oro", 36.75, `${WIKI}Torre_del_Oro`, "Up to the top of the dome."],
]) writeFileSync(join(folder, "buildings", `${id}.json`), `${JSON.stringify({ id, name, by: BY, facts: { height: { value, source, checked: CHECKED } }, notes }, null, 1)}\n`);
