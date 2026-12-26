// Chiang Mai's chedis and Tha Phae Gate, drawn in code. Outlines come from OpenStreetMap, and heights from the pages in `notes`.
// Tiers, rings, niches and colors are read from openly licensed photos on Wikimedia Commons, so they are estimates.
// Run with: node site/scripts/art/chiang-mai.mjs places/th/chiang-mai GITHUB_USERNAME
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { cos, sin, PI, floor } = Math;
const GOLD = "gold #d3a73f", PALE_GOLD = "gold #dcb95a", WHITE = "stone #e6e2d8", DARK = "paint #2c2622";

/** A shape turned by `degrees` counterclockwise. `p(u, v, y)` is meters to its right, meters to its back, and up. */
function turned(degrees = 0) {
  const g = shape(), a = (degrees * PI) / 180, c = cos(a), d = sin(a), p = (u, v, y) => [u * c - v * d, y, -(u * d + v * c)];
  const circle = (w, y, n = 40) => Array.from({ length: n }, (_, i) => p((w / 2) * cos(((i + 0.5) / n) * 2 * PI), (w / 2) * sin(((i + 0.5) / n) * 2 * PI), y));
  const eight = (w, y) => circle(w / cos(PI / 8), y, 8);
  /** A square whose corners step back `n` times by `s` meters. */
  const square = (w, y, n = 0, s = 0) => {
    const h = w / 2, one = [];
    for (let i = 0; i <= n; i++) { one.push([h - i * s, h - (n - i) * s]); if (i < n) one.push([h - (i + 1) * s, h - (n - i) * s]); }
    return [[1, 0], [0, 1], [-1, 0], [0, -1]].flatMap(([x, z]) => one.map(([u, v]) => p(u * x - v * z, u * z + v * x, y)));
  };
  const stack = (m, ring, levels) => g.skin(m, levels.map(([y, w]) => ring(w, y)));
  const block = (m, u0, u1, v0, v1, y0, y1) => g.skin(m, [y0, y1].map((y) => [p(u0, v0, y), p(u1, v0, y), p(u1, v1, y), p(u0, v1, y)]), { base: true });
  /** Rings that get narrower toward the top, like those on a chedi's spire. */
  const spire = (m, y0, y1, w0, w1, n) => { const l = []; for (let i = 0; i < n; i++) { const a = mix(y0, y1, i / n), b = mix(y0, y1, (i + 1) / n), w = mix(w0, w1, i / n), t = mix(w0, w1, (i + 1) / n); l.push([a, w * 0.82], [mix(a, b, 0.25), w], [mix(a, b, 0.65), w * 0.97], [b, t * 0.8]); } stack(m, (w, y) => circle(w, y, 20), l); };
  /** The tiered metal umbrella at the very top. */
  const crown = (m, y0, y1, w) => { g.skin(m, [circle(w * 0.3, y0, 10), circle(w * 0.12, y1, 10)]); for (let i = 0; i < 4; i++) { const y = mix(y0, y1, 0.12 + i * 0.2), k = w * (1 - i * 0.2); g.skin(m, [circle(k, y, 16), circle(k * 0.45, y + (y1 - y0) * 0.09, 16)], { base: true }); } };
  return { g, p, circle, eight, square, stack, block, spire, crown };
}
/** The same thing on all four sides of a square. */
const sides = (degrees, draw) => [0, 90, 180, 270].map((d) => { const t = turned(degrees + d); draw(t); return t.g; });
const join2 = (g, more) => { for (const o of more) for (const [m, list] of o.sets) { if (!g.sets.has(m)) g.sets.set(m, []); const to = g.sets.get(m); for (const v of list) to.push(v); } return g; };

/** A wall beside a stair, from `a` to `b` across, and with its side view as `r`, a list of [back, up]. `face` is the material of its two sides. */
function rail(s, m, a, b, r, face = m) {
  r.forEach(([v, y], i) => { const [w, z] = r[(i + 1) % r.length]; s.g.quad(m, s.p(a, v, y), s.p(b, v, y), s.p(b, w, z), s.p(a, w, z)); });
  for (let i = 1; i + 1 < r.length; i++) { s.g.tri(face, s.p(a, ...r[0]), s.p(a, ...r[i]), s.p(a, ...r[i + 1])); s.g.tri(face, s.p(b, ...r[0]), s.p(b, ...r[i + 1]), s.p(b, ...r[i])); }
}

function doiSuthep() {
  const t = turned(31), { g, square, eight, stack, spire, crown, circle, p } = t, corner = (w, y) => square(w, y, 3, w * 0.075);
  stack(GOLD, (w, y) => square(w, y), [[0, 13], [0.7, 13], [0.7, 12.5], [1.2, 12.5]]);
  stack(GOLD, corner, [[1.2, 12.2], [1.7, 12.2], [2, 11.5], [2.5, 11.5], [2.8, 10.8], [3.4, 10.6], [3.6, 9.8], [5.6, 9.7], [5.8, 10.3], [6.2, 10.4], [6.4, 11], [7, 11.2], [7.3, 11.2], [7.5, 10.4]]);
  const steps = []; for (let i = 0; i < 9; i++) { const a = 7.5 + i * 0.98, w = mix(10, 2.3, (i / 9) ** 0.92), next = mix(10, 2.3, ((i + 1) / 9) ** 0.92); steps.push([a, w], [a + 0.2, w], [a + 0.32, w * 0.965], [a + 0.98, next * 1.02]); }
  stack(PALE_GOLD, eight, steps);
  spire(GOLD, 16.3, 21.4, 2, 0.55, 10); crown(GOLD, 21.4, 24, 0.95);
  // The gilded parasols at the four corners.
  for (const [u, v] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const at = (w, y, n) => circle(w, y, n).map((q) => { const o = p(u * 7.6, v * 7.6, 0); return [q[0] + o[0], q[1], q[2] + o[2]]; }); g.skin(GOLD, [at(0.18, 0, 8), at(0.14, 5.4, 8)]); g.skin(PALE_GOLD, [at(1.7, 3.9, 16), at(1.75, 4.3, 16), at(0.9, 4.75, 16), at(0.2, 5, 16)], { base: true }); }
  return g;
}

function chediLuang() {
  const OLD = "brick #7b6251", BRICK = "brick #ad6b47", EDGE = "brick #96583b", STUCCO = "stone #b5a593", STAIR = "stone #6f665d", TURN = -2;
  const { g, p, square, stack } = turned(TURN), flat = (w, y) => square(w, y), corner = (w, y) => square(w, y, 4, 1.5);
  stack(OLD, flat, [[0, 58.6], [2.8, 57.6], [3, 58.2], [3.4, 58.2], [3.4, 53.5], [6.8, 51.5], [7, 52.2], [7.5, 52.2], [7.5, 48]]);
  stack(BRICK, flat, [[7.5, 47], [11.6, 45.6], [11.8, 46.4], [12.4, 46.4], [12.4, 40.5], [16.6, 40], [16.8, 41], [17.3, 41], [17.3, 40.2], [18, 40.2]]);
  stack(BRICK, corner, [[18, 29.5], [18.8, 29.5], [19.2, 28.4], [20, 28.2], [20.2, 26.6], [29, 26.2], [29.3, 27.2], [30, 27.6], [30.8, 27.6], [31, 26.4]]);
  // What the earthquake of 1545 left of the upper tiers: uneven, and highest a little off the middle.
  const rough = (w, y, seed) => square(w, y, 3, w * 0.07).map((q, i) => { const k = 1 + 0.1 * sin(i * 2.4 + seed) + 0.05 * sin(i * 5.1 + seed * 3); return [q[0] * k + (y - 31) * 0.12, y + 0.5 * sin(i * 1.7 + seed), q[2] * k]; });
  g.skin(EDGE, [rough(24.5, 30.6, 1), rough(22, 33, 1), rough(18.5, 33.6, 2), rough(17, 36.6, 2), rough(13, 37.3, 3), rough(10.5, 39.6, 3), rough(6, 40.4, 4), rough(2.5, 41.5, 4)]);
  return join2(g, sides(TURN, (s) => {
    // Stairs with a naga on each side. `v` is negative toward the viewer.
    const FOOT = 31.5, HEAD = 20, N = 36;
    for (let i = 0; i < N; i++) s.block(STAIR, -3.1, 3.1, -mix(FOOT, HEAD, i / N), -HEAD + 0.4, (i / N) * 18, ((i + 1) / N) * 18);
    for (const k of [-1, 1]) {
      const [a, b] = [k * 3.1, k * 4.3].sort((x, y) => x - y), r = [[-FOOT - 0.6, 0], [-FOOT - 0.6, 1.6], [-HEAD, 19.2], [-HEAD + 0.6, 19.2], [-HEAD + 0.6, 0]];
      rail(s, STUCCO, a, b, r, OLD);
      // The naga's raised heads.
      s.g.skin(STUCCO, [[0, 1.6, -0.9], [2, 1.5, -1], [3.4, 2.3, -1.4], [4.8, 1.8, -1.3], [5.8, 0.3, -1.1]].map(([y, w, v]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => s.p(k * 3.7 + (x * w) / 2, -FOOT + v + z * 0.5, y))));
    }
    // The niche, with its stucco arch.
    s.block(BRICK, -4.6, 4.6, -16.6, -12, 18, 27); s.block(EDGE, -5, 5, -16.9, -12, 27, 27.7);
    s.g.quad(DARK, s.p(-1.9, -16.66, 18.6), s.p(1.9, -16.66, 18.6), s.p(1.9, -16.66, 23.6), s.p(-1.9, -16.66, 23.6)); s.g.tri(DARK, s.p(-1.9, -16.66, 23.6), s.p(1.9, -16.66, 23.6), s.p(0, -16.66, 25.6));
    for (const k of [-1, 1]) { s.block(STUCCO, k * 2.8 - 0.8, k * 2.8 + 0.8, -17.4, -16.5, 18, 24); s.block(STUCCO, k * 2.8 - 1, k * 2.8 + 1, -17.6, -16.5, 24, 24.6); s.g.bar(STUCCO, s.p(k * 3.4, -17, 24.8), s.p(k * 2, -17, 26.9), 0.9); s.g.bar(STUCCO, s.p(k * 2, -17, 26.9), s.p(0, -17, 28.9), 0.9); }
    // Elephants stand out of the wall below the terrace.
    for (const u of [-17.5, -13.2, -8.9, 8.9, 13.2, 17.5]) { s.block(STUCCO, u - 0.8, u + 0.8, -22.4, -20, 12.4, 15.2); s.block(STUCCO, u - 0.55, u + 0.55, -22.9, -22.2, 13.9, 15.5); s.block(STUCCO, u - 0.2, u + 0.2, -23.1, -22.8, 12.5, 14.6); for (const e of [-1, 1]) s.block(STUCCO, u + e * 0.85 - 0.3, u + e * 0.85 + 0.3, -22.5, -22.3, 13.9, 15.3); }
    s.block(EDGE, -20.1, -4.3, -20.1, -19.6, 18, 19); s.block(EDGE, 4.3, 20.1, -20.1, -19.6, 18, 19);
  }));
}

function suanDok() {
  const TURN = -7, { g, p, square, circle, stack, spire, crown } = turned(TURN);
  stack(WHITE, (w, y) => square(w, y), [[0, 20.6], [0.6, 20.6], [0.9, 20], [4.6, 19.8], [4.8, 20.4], [5.2, 20.4]]);
  stack(GOLD, circle, [[5.2, 13.6], [6.4, 13.6], [6.8, 12.8], [8.6, 12.7], [9, 13.2], [9.6, 13.2], [10, 12.2], [11.8, 12], [12.2, 12.5], [12.8, 12.5], [13.2, 11.4], [14.8, 11.2], [15.2, 11.6], [15.8, 11.6], [16.2, 10.5], [17.4, 10.3], [17.8, 10.6], [18.4, 10.5], [18.8, 9.5], [19.6, 9.1], [21.5, 8.7], [24, 8.4], [25.8, 7.9], [26.8, 6.9], [27.4, 5.2]]);
  stack("paint #4f8a78", (w, y) => square(w, y), [[27.4, 3.7], [29.4, 3.7]]); stack("paint #4b4038", (w, y) => square(w, y), [[29.4, 4.5], [30, 4.7], [30.5, 3.6]]);
  stack(GOLD, circle, [[30.5, 2.8], [31.2, 3], [31.3, 4.5], [32.2, 3.8]]); spire(GOLD, 32.2, 42, 3.6, 0.8, 13); crown(GOLD, 42, 48, 1.1);
  return join2(g, sides(TURN, (s) => {
    for (let i = 0; i < 12; i++) s.block(WHITE, -1.7, 1.7, -mix(14.2, 9.9, i / 12), -9.8, (i / 12) * 5.2, ((i + 1) / 12) * 5.2);
    for (const k of [-1, 1]) {
      const [a, b] = [k * 1.7, k * 2.3].sort((x, y) => x - y); rail(s, WHITE, a, b, [[-14.6, 0], [-14.6, 0.9], [-10, 5.9], [-9.7, 5.9], [-9.7, 0]]);
      s.block(WHITE, k * 1.9 - 0.55, k * 1.9 + 0.55, -10, -8.9, 5.2, 8.6); s.block(WHITE, k * 1.9 - 0.75, k * 1.9 + 0.75, -10.1, -8.8, 8.6, 9.1);
      s.g.bar(WHITE, s.p(k * 1.9, -9.45, 9.3), s.p(k * 1.3, -9.45, 10.7), 1); s.g.bar(WHITE, s.p(k * 1.3, -9.45, 10.7), s.p(0, -9.45, 11.7), 1);
      // The balustrade.
      const [c, d] = [k * 2.6, k * 10].sort((x, y) => x - y); s.block(WHITE, c, d, -10.05, -9.8, 6, 6.2); for (let u = 3; u < 10; u += 0.6) s.block(WHITE, k * u - 0.1, k * u + 0.1, -10, -9.85, 5.2, 6);
    }
    s.g.skin(GOLD, [s.circle(0.25, 12, 8), s.circle(0.05, 13.4, 8)].map((r) => r.map((q) => { const o = s.p(0, -9.45, 0); return [q[0] + o[0], q[1], q[2] + o[2]]; })));
  }));
}

function phraSingh() {
  const TURN = -3, { g, square, circle, stack, spire, crown } = turned(TURN), corner = (w, y) => square(w, y, 2, w * 0.07);
  stack(WHITE, (w, y) => square(w, y), [[0, 22.4], [0.8, 22.4]]);
  stack(GOLD, (w, y) => square(w, y), [[0.8, 14.4], [1.2, 14.4], [1.3, 13.9], [5, 13.7], [5.2, 14], [5.5, 14]]);
  stack(GOLD, corner, [[5.5, 12.6], [6.1, 12.6], [6.3, 11.8], [7.6, 11.4], [7.8, 11.9], [8.2, 11.9]]);
  stack(PALE_GOLD, circle, [[8.2, 10.2], [8.8, 10.2], [9, 9.5], [9.8, 9.3], [10, 9.6], [10.4, 9.6], [10.6, 8.6], [11.4, 8.4], [11.6, 8.7], [12, 8.7], [12.2, 7.6], [13, 7.3], [13.2, 7.5], [13.6, 7.3], [13.8, 6.5], [14.6, 6], [16.2, 5.5], [17.2, 4.8], [17.8, 3.4]]);
  stack(GOLD, (w, y) => square(w, y), [[17.8, 2.5], [18.8, 2.5], [18.9, 3], [19.2, 3]]);
  spire(GOLD, 19.2, 24, 2.3, 0.6, 10); crown(GOLD, 24, 26.5, 0.9);
  return join2(g, sides(TURN, (s) => {
    // The front half of an elephant on each side, and the balustrade.
    s.block(GOLD, -0.7, 0.7, -8.6, -6.9, 1.4, 3.4); s.block(GOLD, -0.5, 0.5, -9.2, -8.5, 2.4, 3.7); s.block(GOLD, -0.18, 0.18, -9.5, -9.1, 1.3, 3); for (const k of [-1, 1]) { s.block(GOLD, k * 0.5 - 0.2, k * 0.5 + 0.2, -8.6, -8.1, 0.8, 1.5); s.block(GOLD, k * 0.75 - 0.25, k * 0.75 + 0.25, -8.8, -8.6, 2.5, 3.5); }
    for (const k of [-1, 1]) { const [a, b] = [k * 1.6, k * 11.1].sort((x, y) => x - y); s.block(WHITE, a, b, -11.15, -10.9, 1.6, 1.8); for (let u = 1.9; u < 11; u += 0.7) s.block(WHITE, k * u - 0.1, k * u + 0.1, -11.1, -10.95, 0.8, 1.6); }
  }));
}

const GATE = [18.787764, 98.993236];
/** The two walls beside the gate, from their outlines on the map (ways 263464174 and 263464175). */
function gate() {
  const BRICK = "brick #b9693f", EDGE = "brick #9c5836", WOOD = "paint #6a4a33", g = shape(), KY = 111320, KX = KY * cos((GATE[0] * PI) / 180);
  const at = ([lat, lon], y) => [(lon - GATE[1]) * KX, y, -(lat - GATE[0]) * KY], TOP = 5.5, WALK = 4.5;
  const walls = [[[18.7877417, 98.9932146], [18.7868867, 98.9931653], [18.7868844, 98.9932098], [18.7877394, 98.9932591]], [[18.7883809, 98.9932545], [18.7877886, 98.9932207], [18.7877865, 98.9932614], [18.7883788, 98.9932952]]];
  for (const w of walls) {
    // Corners run counterclockwise from the northwest: down the west side, and back up the east side.
    g.skin(BRICK, [-0.8, WALK].map((y) => w.map((q) => at(q, y)))); g.skin(EDGE, [WALK - 0.45, WALK - 0.2].map((y) => w.map((q) => { const c = [0, 1].map((k) => (w[0][k] + w[1][k] + w[2][k] + w[3][k]) / 4), o = at(q, y), m = at(c, y); return [o[0] + Math.sign(o[0] - m[0]) * 0.12, y, o[2]]; })), { base: true });
    for (const [a, b, into] of [[w[0], w[1], 1], [w[2], w[3], -1]]) {
      const [s, e] = [at(a, 0), at(b, 0)], long = Math.hypot(e[0] - s[0], e[2] - s[2]), d = [(e[0] - s[0]) / long, (e[2] - s[2]) / long], n = floor(long / 1.9), side = [Math.abs(d[1]) * into, -d[0] * Math.sign(d[1]) * into];
      const piece = (m, u0, u1, y0, y1) => { const r = [[u0, 0], [u1, 0], [u1, 0.55], [u0, 0.55]].map(([u, k]) => [s[0] + d[0] * u + side[0] * k, s[2] + d[1] * u + side[1] * k]); if (r.reduce((t, q, i) => { const z = r[(i + 1) % 4]; return t + q[0] * z[1] - z[0] * q[1]; }, 0) > 0) r.reverse(); g.skin(m, [y0, y1].map((y) => r.map(([x, z]) => [x, y, z])), { base: true }); };
      piece(BRICK, 0, long, WALK, WALK + 0.35); for (let i = 0; i < n; i++) { const u = ((i + 0.5) * long) / n; piece(BRICK, u - 0.6, u + 0.6, WALK + 0.3, TOP - 0.2); piece(EDGE, u - 0.38, u + 0.38, TOP - 0.2, TOP); }
    }
  }
  // The piers beside the opening stand a little higher, with open wooden doors.
  for (const [z, k] of [[-2.55, -1], [2.55, 1]]) { g.box(BRICK, 0, z + k * 0.9, 5.2, 1.8, -0.8, 6); g.box(EDGE, 0, z + k * 0.9, 5.5, 2, 6, 6.3); g.box(WOOD, 3.4, z, 2.4, 0.16, 0.1, 4.2); }
  g.box(WOOD, 2, 0, 0.35, 5.2, 4.2, 4.6);
  return g;
}

const [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");
const osm = (id) => ({ building: id, credit: "OpenStreetMap contributors", source: `https://www.openstreetmap.org/way/${id.slice(1)}`, license: "ODbL-1.0", by }), START = "Drawn in code by site/scripts/art/chiang-mai.mjs, on OpenStreetMap's outline. ";
const LIST = [
  [doiSuthep, { ...osm("w323784892"), name: "Wat Phra That Doi Suthep", notes: `${START}The 24 m height is from https://en.wikipedia.org/wiki/Wat_Phra_That_Doi_Suthep. The tiers, parasols and colors are estimated from https://commons.wikimedia.org/wiki/File:Doi_Suthep_chedi.jpg.` }],
  [chediLuang, { ...osm("w93413945"), name: "Wat Chedi Luang", notes: `${START}It stands 42 m high today, on a base about 60 m wide (https://so16.tci-thaijo.org/index.php/SJ_SS/article/download/349/272). The tiers, stairs, niches, elephants, broken top and colors are estimated from two photos in https://commons.wikimedia.org/wiki/Category:Wat_Chedi_Luang.` }],
  [suanDok, { ...osm("w692140725"), name: "Wat Suan Dok", notes: `${START}The chedi is 24 wa, or 48 m, tall (https://travel.trueid.net/detail/2x4aeJN7Z7RV). The rings, gates and colors are estimated from https://commons.wikimedia.org/wiki/File:021_Gilded_Chedi_(9208033044).jpg and https://commons.wikimedia.org/wiki/File:Chmaiwsuandok050611b.jpg.` }],
  [phraSingh, { ...osm("w378271855"), name: "Wat Phra Singh", notes: `${START}No published height was found, so its 26.5 m is an estimate, like the tiers and colors, from https://commons.wikimedia.org/wiki/File:Chedi_-_Wat_Phra_Singh-2024.jpg.` }],
  [gate, { ...osm("w26766049"), name: "Tha Phae Gate", at: GATE, notes: `${START}The walls are ways 263464174 and 263464175 on the map. The city wall was 5.5 m high (https://chiangmaipao.go.th/ChiangMaiWorldHeritage/?p=87). The battlements, piers, doors and colors are estimated from https://commons.wikimedia.org/wiki/File:Chiang_Mai_-_East_gate_of_the_city_wall_-_0001.jpg.` }],
];
const out = mkdtempSync(join(tmpdir(), "chiang-mai-"));
try { for (const [draw, o] of LIST) { const file = join(out, "model.glb"); writeFileSync(file, glb(draw())); await addLandmark(folder, file, o, console.log); } } finally { rmSync(out, { recursive: true }); }
