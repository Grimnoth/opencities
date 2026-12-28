// Samson and Goliath, the two yellow gantry cranes of the Harland & Wolff shipyard in Belfast, drawn in code.
// Samson was measured from the points of the 2021 coastal laser scan, about 40 on every square meter: the twin girder, the box leg, the leg of two tubes, the winch house, the driver's cab and the small crane on top are where the scan has them, to about 10 cm.
// The scan of 2006 has both cranes. It shows that Goliath has the same girder and leg spacing 10 m lower, as the shipyard's own scale drawing says too: https://commons.wikimedia.org/wiki/File:Scale_drawing_of_the_Goliath_Crane,_Harland_and_Wolff_shipyard,_Belfast,_c.1979.jpg
// Colors come from the scan's own aerial photo and from https://commons.wikimedia.org/wiki/File:SAMSON_AND_GOLIATH_CRANES_IN_BELFAST_REF-102916_(16757945940).jpg, and so do the letters.
// Estimated: everything thinner than about 30 cm, how the wheels are hung, and where the hooks are, because they move.
// Run with: node site/scripts/art/belfast-cranes.mjs places/gb/belfast [samson | goliath]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COAST } from "../../../packages/opencities/src/builder/belfast.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cross, glb, mix, plus, shape, sub, unit } from "./tools.mjs";

const { PI, abs, cos, sin, hypot } = Math;
const YELLOW = "paint #f3c00c", SEAM = "paint #c2980f", RUST = "paint #8f7010", DECK = "paint #d3b440", WALK = "paint #5d4d38", RED = "paint #c23f2d", HOUSE = "paint #b83c31", ROOF = "paint #c24a44", DARK = "paint #2c2e31", STEEL = "metal #55585b", PALE = "paint #dcdcd6", GLASS = "glass #39444c", WARN = "neon #ff2a1a";

/** The crane in its own directions: x runs along the girder toward the box leg, y is up from the rails, and z runs across. `deck` is the height of the girder's top, `winch` and `low` are the middles of the upper and the lower trolley, and `jib` is where the small crane on top points. */
function crane({ deck, winch, low, jib }) {
  const g = shape(), under = deck - 8.3, near = -71.2, far = 83;
  /** Straight pieces with their faces outward, unlike the bars in tools.mjs. */
  const bar = (m, a, b, w, h = w) => {
    const d = unit(sub(b, a)), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (p, [i, j]) => plus(plus(p, side, (i * w) / 2), up, (j * h) / 2);
    k.forEach((q, n) => g.quad(m, at(a, k[(n + 1) % 4]), at(a, q), at(b, q), at(b, k[(n + 1) % 4])));
    g.quad(m, ...[...k].reverse().map((q) => at(b, q))); g.quad(m, ...k.map((q) => at(a, q)));
  };
  const tube = (m, a, b, r, s = r, n = 24) => {
    const d = unit(sub(b, a)), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), ring = (p, q) => Array.from({ length: n }, (_, i) => plus(plus(p, side, q * cos((i / n) * 2 * PI)), up, q * sin((i / n) * 2 * PI)));
    g.skin(m, [ring(b, s), ring(a, r)], { base: true });
  };
  /** A box between two corners. */
  const box = (m, x0, x1, y0, y1, z0, z1) => g.box(m, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1);
  /** A flat outline of [across, up] corners, given a thickness along the girder. */
  const plate = (m, x0, x1, line) => {
    const round = line.reduce((s, [z, y], i) => { const [a, b] = line[(i + 1) % line.length]; return s + z * b - a * y; }, 0) > 0 ? line : [...line].reverse(), at = (x) => round.map(([z, y]) => [x, y, z]);
    g.skin(m, [at(x1), at(x0)], { base: true });
  };
  /** Handrails with a post every 2.4 m. */
  const rail = (a, b, h = 1.1) => { const n = Math.max(1, Math.round(hypot(...sub(b, a)) / 2.4)); for (const k of [h, h * 0.52]) bar(STEEL, plus(a, [0, k, 0]), plus(b, [0, k, 0]), 0.05); for (let i = 0; i <= n; i++) { const p = a.map((v, j) => mix(v, b[j], i / n)); bar(STEEL, p, plus(p, [0, h, 0]), 0.05); } };
  const fence = (x0, x1, z0, z1, y) => { const c = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]; c.forEach((p, i) => rail(p, c[(i + 1) % 4])); };

  /** Red lights warn planes at night: over both ends, and halfway up the round leg. */
  const lamp = (x, y, z) => g.skin(WARN, [[0.12, y - 0.1], [0.3, y + 0.15], [0.3, y + 0.4], [0.1, y + 0.65]].map(([r, h]) => Array.from({ length: 10 }, (_, i) => [x + r * cos((i / 10) * 2 * PI), h, z - r * sin((i / 10) * 2 * PI)])), { base: true });

  // The twin girder. Its walls lean in a little toward the bottom, and it arches up by 30 cm in the middle.
  const N = 14, arch = (x) => 0.32 * (1 - ((x - 6) / 77.2) ** 2), stations = Array.from({ length: N + 1 }, (_, i) => mix(near, far, i / N)), foot = (x) => (x < -60 ? mix(x, x + 1.1, (-60 - x) / 11.2) : x > 75 ? mix(x, x - 1.1, (x - 75) / 8) : x);
  for (const s of [-1, 1]) {
    const cut = (x) => { const q = [[5.05, deck - 0.12], [4.65, under], [2.33, under], [1.95, deck - 0.12]].map(([z, y]) => [y > under ? x : foot(x), y + arch(x), s * z]); return s > 0 ? q.reverse() : q; };
    g.skin(YELLOW, stations.map(cut).reverse(), { base: true });
    // The deck, with its walkways and the rails that the winch house runs on.
    for (let i = 0; i < N; i++) {
      const [a, b] = [stations[i], stations[i + 1]], strip = (m, z0, z1, up, t = 0.1) => { const at = (x, y) => [[x, deck + arch(x) + y, s * z0], [x, deck + arch(x) + y, s * z1]], [p, q] = at(a, up), [u, v] = at(b, up), [p0, q0] = at(a, up - t), [u0, v0] = at(b, up - t), out = s > 0 ? (...k) => g.quad(m, ...k) : (...k) => g.quad(m, ...k.reverse()); out(p, q, v, u); out(q0, p0, u0, v0); out(q, q0, v0, v); out(p0, p, u, u0); out(p0, q0, q, p); out(u, v, v0, u0); };
      strip(DECK, 1.7, 5.4, 0);
      strip(DARK, 4.55, 4.7, 0.16, 0.14); strip(DARK, 2.3, 2.42, 0.16, 0.14);
      if (s < 0 && b < 60) strip(WALK, 2.75, 4.4, 0.03, 0.03);
      if (s > 0 && a > 0 && b < 62) for (const z of [2.9, 3.3, 3.7]) strip(DARK, z, z + 0.16, 0.2, 0.18);
      rail([a, deck + arch(a), s * 5.36], [b, deck + arch(b), s * 5.36]);
      // The girder was welded from sections, and the joints show.
      if (i) { const lean = (z, y) => [y > deck - 1 ? a : foot(a), y + arch(a), s * (z + 0.02)]; bar(SEAM, lean(4.66, under + 0.05), lean(5.05, deck - 0.2), 0.09, 0.03); }
    }
  }
  // Both ends are closed.
  const end = (x0, x1) => g.skin(YELLOW, [[under, foot(x0), foot(x1)], [deck - 0.1, x0, x1]].map(([y, a, b]) => [[a, y, 2.4], [b, y, 2.4], [b, y, -2.4], [a, y, -2.4]]), { base: true });
  end(near, -67.4); end(70.8, far); box(DECK, near - 0.1, -67.3, deck - 0.1, deck + 0.02, -5.4, 5.4); box(DECK, 70.6, far + 0.1, deck - 0.1, deck + 0.02, -5.4, 5.4);
  rail([near, deck, -5.36], [near, deck, 5.36]); rail([far, deck, -5.36], [far, deck, 5.36]);
  bar(STEEL, [-68.6, deck, 0], [-68.6, deck + 7.8, 0], 0.12); lamp(-68.6, deck + 7.8, 0);

  // H & W, 5 m high, on both sides. The letters stand a little off the wall.
  for (const s of [-1, 1]) {
    const y0 = under + 1.75, tall = 4.9, at = (u, v, o = 0.07) => { const x = 3.5 + s * u, y = y0 + v * tall; return [x, y + arch(x), s * (mix(4.65, 5.05, (y - under) / 8.2) + o)]; };
    const stroke = (line, w) => line.slice(1).forEach(([u, v], i) => {
      const [a, b] = line[i], l = hypot(u - a, (v - b) * tall), [p, q] = [(-(v - b) * tall / l) * (w / 2), ((u - a) / l / tall) * (w / 2)], c = [at(a - p, b - q), at(u - p, v - q), at(u + p, v + q), at(a + p, b + q)];
      g.quad(DARK, ...c);
      // A round joint, so that a bend has no notch.
      if (i) for (let k = 0; k < 10; k++) { const turn = (n) => at(a + (w / 2) * cos((n / 10) * 2 * PI), b + ((w / 2) * sin((n / 10) * 2 * PI)) / tall); g.tri(DARK, at(a, b), turn(k), turn(k + 1)); }
    });
    const H = [-13.8, -9.3], W = [7.7, 13.8];
    for (const u of [H[0] + 0.55, H[1] - 0.55]) stroke([[u, 0], [u, 1]], 1.1);
    stroke([[H[0] + 0.5, 0.52], [H[1] - 0.5, 0.52]], 1);
    stroke([[W[0] + 0.45, 1], [W[0] + 1.75, 0.04], [W[0] + 3.05, 0.8], [W[0] + 4.35, 0.04], [W[0] + 5.65, 1]], 0.95);
    stroke([[2.05, 0.02], [-1.15, 0.62], [-1.2, 0.78], [-0.75, 0.88], [-0.05, 0.9], [0.55, 0.84], [0.6, 0.7], [-1.35, 0.42], [-1.75, 0.26], [-1.4, 0.1], [-0.5, 0.05], [0.5, 0.1], [1.25, 0.24], [1.65, 0.42]].map(([u, v]) => [u, v * 0.86 + 0.03]), 0.72);
  }
  // Krupp's three rings stand out on the end, over its name.
  for (const [z, y] of [[-0.62, 0], [0.62, 0], [0, -1.05]]) { const n = 24, r = 0.85, p = (i, q) => { const a = (i / n) * 2 * PI, h = deck - 3 + y + q * sin(a); return [mix(near + 1.1, near, (h - under) / 8.3) - 0.06, h, z + q * cos(a)]; }; for (let i = 0; i < n; i++) g.quad(RUST, p(i, r - 0.12), p(i, r + 0.12), p(i + 1, r + 0.12), p(i + 1, r - 0.12)); }

  const word = { K: [[0, 0, 0, 1], [0, 0.4, 0.6, 1], [0.2, 0.55, 0.6, 0]], R: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.6, 0.5], [0.6, 0.5, 0, 0.5], [0.25, 0.5, 0.6, 0]], U: [[0, 1, 0, 0], [0, 0, 0.6, 0], [0.6, 0, 0.6, 1]], P: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.6, 0.5], [0.6, 0.5, 0, 0.5]] };
  [..."KRUPP"].forEach((c, i) => { for (const [a, b, u, v] of word[c]) { const p = (q, h) => { const y = deck - 6.6 + h * 0.85; return [mix(near + 1.1, near, (y - under) / 8.3) - 0.05, y, -1.95 + i * 0.82 + q]; }; bar(RUST, p(a, b), p(u, v), 0.13, 0.13); } });

  // The box leg: upright inside, slanting outside, as wide as the girder where they meet.
  const outer = (y) => 71.6 + (y + 3.2) * 0.1255, across = (y, w, o = outer(y)) => [[70.6, y, w], [o, y, w], [o, y, -w], [70.6, y, -w]], neck = under - 4.6, hips = under - 8.7;
  g.skin(YELLOW, [across(9, 3.15), across(hips, 3.15), across(under + 0.05, 4.62)]);
  for (let y = 24; y < hips - 4; y += 12.5) for (const s of [-1, 1]) bar(SEAM, [70.62, y, s * 3.17], [outer(y) - 0.02, y, s * 3.17], 0.03, 0.09);
  // A ladder in its cage, on the inner face.
  for (const z of [-0.3, 0.3]) bar(STEEL, [70.35, 14.6, z - 1.8], [70.35, neck, z - 1.8], 0.06); for (let y = 15; y < neck; y += 0.9) bar(STEEL, [70.35, y, -2.1], [70.35, y, -1.5], 0.04);
  box(WALK, 69.3, 70.7, neck - 0.15, neck, -4.7, 4.7); for (const s of [-1, 1]) box(WALK, 70.6, outer(neck) + 0.2, neck - 0.15, neck, s > 0 ? 3.7 : -4.7, s > 0 ? 4.7 : -3.7); rail([69.35, neck, -4.65], [69.35, neck, 4.65]); for (const s of [-1, 1]) rail([69.35, neck, s * 4.65], [outer(neck) + 0.1, neck, s * 4.65]);
  plate(YELLOW, 70, 73.4, [[-16.6, 6.5], [16.6, 6.5], [16.6, 9.55], [3.15, 14.4], [-3.15, 14.4], [-16.6, 9.55]]);

  // The other leg is hinged under the girder: two tubes that spread from 3 m apart to 30.
  const X = -68.35, tops = under - 5.2;
  for (const s of [-1, 1]) { tube(YELLOW, [X, 7.6, s * 15.15], [X, tops, s * mix(15.15, 1.35, 1)], 1.32); for (const t of [0.33, 0.66]) { const q = [X, mix(7.6, tops, t), s * mix(15.15, 1.35, t)], d = unit([0, tops - 7.6, -s * 13.8]); tube(SEAM, plus(q, d, -0.05), plus(q, d, 0.05), 1.35); } }
  for (const s of [-1, 1]) lamp(X, mix(7.6, tops, 0.52), s * (mix(15.15, 1.35, 0.52) + 1.75));
  const disc = (m, r, y0, y1, s = r) => g.skin(m, [[r, y0], [s, y1]].map(([q, y]) => Array.from({ length: 28 }, (_, i) => [X + q * cos((i / 28) * 2 * PI), y, -q * sin((i / 28) * 2 * PI)])), { base: true });
  g.skin(YELLOW, [[1.35, 2.75, tops - 1.6], [1.5, 2.3, tops], [1.7, 1.9, under - 3]].map(([a, b, y]) => [[X - a, y, b], [X + a, y, b], [X + a, y, -b], [X - a, y, -b]]), { base: true });
  disc(YELLOW, 1.35, under - 3, under + 0.1, 1.75); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, at = (q, y) => [X + q * cos(a), y, q * sin(a)]; bar(SEAM, at(1.6, under - 2.4), at(1.95, under), 0.35); }
  for (const [r, y] of [[3.4, under - 4.6], [2.7, under - 2.5]]) { disc(WALK, r, y - 0.14, y); for (let i = 0; i < 16; i++) { const p = (k) => [X + (r - 0.05) * cos((k / 16) * 2 * PI), y, (r - 0.05) * sin((k / 16) * 2 * PI)]; bar(STEEL, p(i), plus(p(i), [0, 1.1, 0]), 0.05); for (const h of [0.57, 1.1]) bar(STEEL, plus(p(i), [0, h, 0]), plus(p(i + 1), [0, h, 0]), 0.05); } }
  box(YELLOW, X - 1.4, X + 1.4, 6.7, 8.2, -16.6, 16.6);
  // Each tube stands in a boot, which is pinned to the wheels below it. Between them, two struts guard the cable.
  for (const s of [-1, 1]) { plate(YELLOW, X - 1.45, X + 1.45, [[s * 15.5, 5.2], [s * 17.5, 5.2], [s * 17.7, 7.4], [s * 16.2, 11.3], [s * 13.2, 11.3], [s * 13.6, 7.4]]); tube(DARK, [X - 1.52, 5.9, s * 16.5], [X + 1.52, 5.9, s * 16.5], 0.38, 0.38, 14); bar(YELLOW, [X, 6.8, s * 3.3], [X, 1.2, s * 0.5], 0.55); }

  // Red beams share each corner's weight between 16 wheels.
  for (const [x, low] of [[X, 6.7], [71.6, 6.5]]) for (const s of [-1, 1]) {
    const mid = s * 16.6, beam = (c, half, y0, y1, y2, w) => plate(RED, x - w, x + w, [[c - half, y0], [c + half, y0], [c + half, y1], [c + half * 0.22, y2], [c - half * 0.22, y2], [c - half, y1]]);
    beam(mid, 5.8, 4.2, 4.9, low + 0.05, 1);
    for (const a of [-1, 1]) {
      const c = mid + a * 5.15;
      beam(c, 4, 2.15, 2.6, 3.75, 0.85); tube(DARK, [x - 1.12, 4.3, c], [x + 1.12, 4.3, c], 0.32, 0.32, 14);
      for (const b of [-1, 1]) { const k = c + b * 2.35; box(RED, x - 0.75, x + 0.75, 0.75, 2.2, k - 1.95, k + 1.95); for (const w of [-1.3, -0.45, 0.45, 1.3].filter((_, i) => i % 3 === 0)) tube(DARK, [x - 0.82, 0.47, k + w], [x + 0.82, 0.47, k + w], 0.47, 0.47, 16); }
    }
    for (const a of [-1, 1]) { const e = mid + a * 10.1; box(RED, x - 0.7, x + 0.7, 0.5, 2.1, e - 0.55, e + 0.55); bar(STEEL, [x, 2.1, e], [x, 3.7, e], 0.08); box(PALE, x - 0.2, x + 0.2, 3.7, 4, e - 0.35, e + 0.35); }
  }

  // The upper trolley carries the long red winch house across both girders, on dark frames.
  {
    const x0 = winch - 3.7, x1 = winch + 4.1, floor = deck + 6.1, eaves = deck + 9.05;
    g.skin(HOUSE, [floor, eaves].map((y) => [[x0, y, 12.3], [x1, y, 12.3], [x1, y, -14.3], [x0, y, -14.3]]), { base: true });
    plate(ROOF, x0 - 0.35, x1 + 0.1, [[-14.4, eaves], [12.4, eaves], [12.4, eaves + 0.12], [-0.3, eaves + 0.5], [-14.4, eaves + 0.12]]);
    for (const x of [x0 - 0.02, x1 + 0.02]) { for (let i = 0; i < 8; i++) { const z = mix(-12, 10, i / 7); box(GLASS, x - 0.05, x + 0.05, eaves - 1.75, eaves - 0.85, z - 0.45, z + 0.45); } for (let i = 1; i < 9; i++) { const z = mix(-14.3, 12.3, i / 9); bar(ROOF, [x, floor, z], [x, eaves, z], 0.12, 0.12); } }
    fence(x0 - 0.2, x1, -14.3, 12.3, eaves + 0.15);
    for (const x of [x0 + 0.5, x1 - 0.5]) plate(YELLOW, x - 0.45, x + 0.45, [[-14, floor], [12, floor], [12, floor - 0.35], [6.2, floor - 1.7], [-6.2, floor - 1.7], [-14, floor - 0.35]]);
    for (const x of [x0 - 1.1, x1 + 1.1]) for (const s of [-1, 1]) {
      const h = x < winch ? x0 + 0.5 : x1 - 0.5;
      for (const d of [-1.3, 1.3]) bar(DARK, [x + d * 0.6, deck + 1.1, s * 4.7], [h, floor - 0.2, s * 6.6], 0.34); bar(DARK, [x, deck + 1, s * 4.62 - 0.01], [h, floor - 1.6, s * 4.62], 0.4);
      box(DARK, x - 1.5, x + 1.5, deck + 0.75, deck + 1.35, s * 4.62 - 0.35, s * 4.62 + 0.35); for (const d of [-0.95, 0.95]) tube(DARK, [x + d, deck + 0.6, s * 4.62 - 0.2], [x + d, deck + 0.6, s * 4.62 + 0.2], 0.44, 0.44, 14);
      const y = deck + 3.55; box(DARK, x - 1.1, x + 1.1, y - 0.12, y, s > 0 ? 5 : -8.4, s > 0 ? 8.4 : -5); rail([x - 1.05, y, s * 8.35], [x + 1.05, y, s * 8.35]); rail([x - 1.05, y, s * 5], [x - 1.05, y, s * 8.35]); rail([x + 1.05, y, s * 5], [x + 1.05, y, s * 8.35]); box(PALE, x - 0.55, x + 0.55, y, y + 1.1, s * 6.6 - 0.6, s * 6.6 + 0.6);
      bar(DARK, [x, y - 0.1, s * 8.2], [h, floor - 0.3, s * 9.8], 0.22);
    }
    // The driver's cab hangs out over the edge, at the foot of a stair.
    const c = x0 - 0.6; for (const o of [-0.55, 0.55]) bar(YELLOW, [c + o, floor + 0.3, -14.2], [c + o, deck - 3.6, -18.2], 0.16, 0.5); for (let i = 1; i < 13; i++) { const t = i / 13; box(DECK, c - 0.5, c + 0.5, mix(floor, deck - 3.6, t) - 0.04, mix(floor, deck - 3.6, t) + 0.04, -mix(14.2, 18.2, t) - 0.14, -mix(14.2, 18.2, t) + 0.14); }
    for (const o of [-0.6, 0.6]) rail([c + o, floor + 0.3, -14.2], [c + o, deck - 3.6, -18.2], 1);
    box(YELLOW, c - 1.35, c + 1.35, deck - 3.8, deck - 3.6, -20.7, -17.4); box(GLASS, c - 1.2, c + 1.2, deck - 5.1, deck - 3.8, -20.5, -17.7); box(HOUSE, c - 1.25, c + 1.25, deck - 6, deck - 5.1, -20.55, -17.65); for (const a of [-1.22, 1.22]) for (const z of [-20.52, -17.68]) bar(YELLOW, [c + a, deck - 6, z], [c + a, deck - 3.7, z], 0.14);
    // Its two hooks hang outside the girder, one on each side.
    for (const z of [-8.9, 8.7]) hook(winch + 1.6, z, floor - 0.3, under - 6.2);
  }
  /** Eight ropes, a red block and a double hook. */
  function hook(x, z, y, end) {
    for (const a of [-0.9, -0.3, 0.3, 0.9]) for (const b of [-0.35, 0.35]) bar(STEEL, [x + a, end, z + b], [x + a, y, z + b], 0.05);
    box(RED, x - 1.3, x + 1.3, end - 1.1, end + 0.1, z - 0.55, z + 0.55); box(YELLOW, x - 1.32, x + 1.32, end - 0.65, end - 0.35, z - 0.57, z + 0.57); box(RED, x - 0.3, x + 0.3, end - 2, end - 1.1, z - 0.3, z + 0.3);
    for (const s of [-1, 1]) [[0, -2], [0.55, -2.55], [1.05, -2.35], [1.15, -1.75]].reduce((p, q) => (bar(DARK, [x + s * p[0], end + p[1], z], [x + s * q[0], end + q[1], z], 0.32), q));
  }
  // The lower trolley runs between the girders, and passes under the winch house.
  {
    const y = deck + 0.9; box(HOUSE, low - 5.6, low + 5.6, y, deck + 4.2, -3.3, 2.3); g.skin(DECK, [0, 0.18].map((t) => [[low - 5.75, deck + 4.2 + t, 2.45], [low + 5.75, deck + 4.2 + t, 2.45], [low + 5.75, deck + 4.4 + t, -3.45], [low - 5.75, deck + 4.4 + t, -3.45]]), { base: true });
    for (const s of [-1, 1]) { box(HOUSE, low - 5.9, low + 5.9, deck + 0.35, y + 0.1, s * 2.36 - 0.25, s * 2.36 + 0.25); for (const x of [-5, -3.6, 3.6, 5]) tube(DARK, [low + x, deck + 0.55, s * 2.36 - 0.3], [low + x, deck + 0.55, s * 2.36 + 0.3], 0.4, 0.4, 14); for (let i = 0; i < 5; i++) box(GLASS, low - 4.4 + i * 2.2 - 0.45, low - 4.4 + i * 2.2 + 0.45, deck + 2.6, deck + 3.4, s > 0 ? 2.28 : -3.34, s > 0 ? 2.34 : -3.28); }
    hook(low - 1, -0.2, y, under - 5.4);
  }

  // Power: engines, white exhausts and switch boxes above the box leg.
  for (const s of [-1, 1]) {
    box(YELLOW, 73.8, 78.3, deck, deck + 1.55, s > 0 ? 2.2 : -4.5, s > 0 ? 4.5 : -2.2); for (const o of [-0.55, 0.55]) tube(YELLOW, [73.9, deck + 1.5, s * 3.35 + o], [78.2, deck + 1.5, s * 3.35 + o], 0.52, 0.52, 14);
    tube(PALE, [79.6, deck + 1, s * 4.25], [82.6, deck + 1, s * 4.25], 0.55, 0.55, 18); tube(STEEL, [78.3, deck + 1.2, s * 3.9], [79.7, deck + 1, s * 4.25], 0.2, 0.2, 10);
  }
  box(YELLOW, 69.2, 72, deck, deck + 1.9, -3.1, -0.4); box(DECK, 72.2, 73.4, deck, deck + 1.1, 1.4, 4); for (let i = 0; i < 5; i++) box(PALE, 81.6, 82.5, deck, deck + 1.05, -2.3 + i * 1.05, -1.5 + i * 1.05); box(STEEL, 80.2, 81.2, deck, deck + 1.6, -2.6, -1.3);

  // The small crane on top lifts engines and spare parts up to the deck. Its post is yellow and its arm dark red, with a gray top.
  {
    const P = [77.4, 0, 1], a = (jib * PI) / 180, to = (l, w, y) => [P[0] + l * cos(a) + w * sin(a), deck + y, P[2] + l * sin(a) - w * cos(a)], top = 14.45, line = [[18.6, 0.45, 0.55], [9, 0.8, 1.1], [1.2, 1.25, 2.1], [-2.2, 1.3, 2.1]];
    tube(YELLOW, [P[0], deck, P[2]], [P[0], deck + 12.4, P[2]], 0.75, 0.62, 20); tube(WALK, [P[0], deck + 10.5, P[2]], [P[0], deck + 10.62, P[2]], 1.75, 1.75, 20);
    for (let i = 0; i < 12; i++) { const p = (k) => [P[0] + 1.7 * cos((k / 12) * 2 * PI), deck + 10.62, P[2] + 1.7 * sin((k / 12) * 2 * PI)]; bar(STEEL, p(i), plus(p(i), [0, 1.05, 0]), 0.05); bar(STEEL, plus(p(i), [0, 1.05, 0]), plus(p(i + 1), [0, 1.05, 0]), 0.05); }
    for (let i = 0; i + 1 < line.length; i++) for (const s of [-1, 1]) { const [l0, w0, h0] = line[i], [l1, w1, h1] = line[i + 1], cut = (l, w, h) => [[w + 0.2, top - h], [w + 0.2, top], [w - 0.2, top], [w - 0.2, top - h]].map(([q, y]) => to(l, s * q, y)), A = cut(l0, w0, h0), B = cut(l1, w1, h1); A.forEach((p, k) => { const n = (k + 1) % 4, f = [p, A[n], B[n], B[k]]; g.quad(k === 1 ? "paint #4b4f55" : HOUSE, ...(s > 0 ? f.reverse() : f)); }); g.quad(HOUSE, ...(s > 0 ? A : [...A].reverse())); g.quad(HOUSE, ...(s > 0 ? [...B].reverse() : B)); }
    for (const l of [18.3, 15, 11.8, 8.6, 5.4, 2.4]) { const w = l > 9 ? mix(0.8, 0.45, (l - 9) / 9.6) : mix(1.25, 0.8, (l - 1.2) / 7.8); bar(HOUSE, to(l, -w, top - 0.3), to(l, w, top - 0.3), 0.18, 0.25); }
    const hull = (m, l0, l1, w, y0, y1) => g.skin(m, [y0, y1].map((y) => [to(l1, w, y), to(l0, w, y), to(l0, -w, y), to(l1, -w, y)]), { base: true });
    hull(HOUSE, -3.6, -1.1, 1.5, 11.6, 14.9); hull("paint #4b4f55", -1.1, 2.2, 1.05, 12.3, top + 0.05); hull("paint #c4714f", 9.6, 11, 0.45, top - 0.1, top + 0.45);
    for (const s of [-1, 1]) for (const k of [0.55, 1.05]) bar(STEEL, to(1.5, s * 1.3, top + k), to(-3.5, s * 1.4, top + k), 0.05);
    bar(STEEL, to(-1.6, 0, 14.9), to(-1.6, 0, 17.1), 0.1); lamp(...to(-1.6, 0, 17.1)); bar(STEEL, to(16.4, 0, top - 0.5), to(16.4, 0, top - 3.4), 0.05); { const [x, y, z] = to(16.4, 0, top - 3.7); box(RED, x - 0.25, x + 0.25, y - 0.35, y + 0.35, z - 0.25, z + 0.25); }
  }
  return g;
}

const ALL = [
  { id: "samson", name: "Samson", building: "r13361844", replaces: ["w995882499"], at: [54.6096138, -5.8979298], bearing: 130.24, draw: { deck: 88.55, winch: 54.9, low: 55.7, jib: 163 }, notes: "Measured from the points of the 2021 coastal laser scan." },
  { id: "goliath", name: "Goliath", building: "r13361890", replaces: ["w995885639"], at: [54.6047398, -5.9050262], bearing: 130.06, draw: { deck: 78.6, winch: 51.6, low: -47, jib: 270 }, notes: "Place, length and heights of the deck, the winch house and the small crane come from the 2006 laser scan, and the rest from Samson and the shipyard's scale drawing." },
];
if (process.argv[1]?.endsWith("belfast-cranes.mjs")) {
  const [folder, ...only] = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "belfast-"));
  try {
    for (const { draw, bearing, notes, ...o } of ALL.filter(({ id }) => !only.length || only.includes(id))) {
      const file = join(dir, `${o.id}.glb`);
      writeFileSync(file, glb(crane(draw).turn(90 - bearing)));
      if (process.env.KEEP) writeFileSync(join(process.env.KEEP, `${o.id}.glb`), glb(crane(draw).turn(90 - bearing)));
      if (folder) await addLandmark(folder, file, { ...o, open: true, by: "jasoncartwright", source: COAST.url, license: "ODbL-1.0", credit: COAST.name, notes: `Drawn in code by site/scripts/art/belfast-cranes.mjs. ${notes} Colors come from the survey's aerial photo and open photos. The hooks, the wheels and everything thinner than about 30 cm are estimated.` }, console.log);
    }
  } finally { rmSync(dir, { recursive: true }); }
}
