// Run with node site/scripts/art/brisbane-southbank-frame.mjs [lookout]
// Industrial equipment at Newstead, and the lookout on Mount Coot-tha with its terraces, hedges, trees and floors.
// The trees of the lookout need the finished trees.bin, so run it with `lookout` once more after brisbane-planting.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { BANYAN, OPEN, OVAL, PALM, SLENDER, USUAL, shapeIn, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { along, rect, round } from "./tools.mjs";
import { folder, put, rad, read, structure, terrain, track } from "./brisbane-southbank-kit.mjs";

const iron = "metal #98a1a6", silver = "paint #c6cacc", blue = "neon #475ee2";
const tank = [-27.450486, 153.043464], mount = [-27.485005, 152.958952];
function frame(far) {
  const s = structure(), r = 24.9, n = 16;
  const p = (i, h, depth = 0) => {
    const a = (i + 0.2) * 2 * Math.PI / n;
    return [(r + depth) * Math.cos(a), h, -(r + depth) * Math.sin(a)];
  };
  for (let i = 0; i < n; i++) {
    const at = (z) => p(i, z), next = (z) => p(i + 1, z);
    const [x,,z] = at(0);
    if (!far) s.box("ashlar #917364", x, z, 1.4, 1.4, -3.3, 0.52);
    if (far) s.bar(iron, at(-2), at(21.7), 0.57);
    else {
      for (const d of [-0.3, 0.3]) s.bar(d > 0 ? blue : silver, p(i, 0.4, d), p(i, 21.4, d), 0.18);
      for (let j = 0; j < 12; j++) {
        const side = j % 2 ? 0.3 : -0.3;
        s.bar(iron, p(i, j * 1.7 + 0.5, side), p(i, j * 1.7 + 2.2, -side), 0.11);
      }
      s.bar(iron, at(21), at(22.08), 0.18);
      s.box(silver, x, z, 0.86, 0.86, 20.99, 21.34);
    }
    for (const h of [10.5, 20.9]) {
      s.bar(silver, at(h), next(h), far ? 0.43 : 0.15);
      s.bar(iron, at(h - 10.1), next(h - 0.64), far ? 0.15 : 0.083);
      s.bar(iron, next(h - 10.1), at(h - 0.64), far ? 0.15 : 0.083);
      if (!far) {
        const chord = (j, v) => at(v).map((t, k) => t + j / 8 * (next(v)[k] - t));
        s.bar(blue, at(h - 0.68), next(h - 0.68), 0.12);
        for (let j = 0; j < 8; j++) s.bar(iron, chord(j, h - (j % 2) * 0.68), chord(j + 1, h - (1 - j % 2) * 0.68), 0.094);
      }
    }
  }
  s.skin("lawn #638444", [round(24, -1.82, 32), round(24, 0.12, 32)]);
  return s;
}
// The lookout on Mount Coot-tha: the octagon of 1918 on its mound, the terrace with the view, the outdoor seats of the
// cafe, the round platform and the lawn. Plans are meters east and north of `mount`. Heights are above the model's foot.
// The map's hill is smoother than the real one, so `view` stands as high above the lawn as it does in photos.
const view = 1.3, cafe = -0.4, seats = -2.45, ring = 2.4, stage = -2.05;
const edge = [[10.7,-18.8],[15.1,-18.9],[19.9,-17.8],[24.2,-15.7],[29.1,-12],[32.7,-6.7],[33.5,-4.7],[33.9,-2.6],[33.2,-0.2],[31.3,1],[28.9,1.9],[27.8,3.6],[26.7,6.9]];
const inner = [[23.1,5.2],[24.7,2.6],[24.7,1.3],[23.6,-0.6],[21.6,-2],[19.1,-2],[14.4,0.2],[13.6,-0.4],[10.6,-1.6],[10.8,-4.5],[9.7,-6.1],[8.9,-6.6],[8.8,-9.8],[12.3,-10.1],[14,-10.6],[14.9,-12],[15,-14.2],[14,-15.3],[10.6,-15.6]];
const lower = [[31.3,5.4],[30.9,8.2],[31.3,10.3],[34,12.1],[36.1,13.4],[37.7,15],[38.6,17.5],[38.9,20.2],[38.8,22.6]];
const planted = [[31,12.7],[32.3,13],[33.5,13.9],[34.1,14.9],[34.2,16.4],[34.2,18.6],[34.8,20.2],[34.8,21.6],[33.8,22.6],[32.3,23.3]];
const shaded = [[36.6,25.3],[38.3,23.9],[41,23.6],[44.5,24.1],[47.2,24.8],[49.6,25.7],[51.6,27.5],[53,30.2],[53.7,33.4],[53.9,36.6]];
const disc = [43.5,16.5];

function rail(far) {
  const s = structure(), g = terrain(mount), black = "metal #33383a", porphyry = ["ashlar #93898a", "ashlar #a3917f", "ashlar #857d86", "ashlar #a08482"];
  const stone = "stone #a79d93", paver = "concrete #b09a84", grit = "concrete #a7a59f", white = "paint #e6e2d8", leaf = "planting #4f7234", fresh = "planting #6d8f35", wine = "planting #5c2b2f", rust = "planting #78412d", grass = "planting #7f9152";
  const put = ([x, y], h) => [x, h, -y], over = (up) => ([x, y]) => g(x, y) + up;
  const height = (h, p, t) => typeof h === "function" ? h(p, t) : h;
  /** Draws a profile of [distance to the left, height] along a line, from its right foot over the top to its left foot. */
  function sweep(m, line, profile, step = 2, ends = false) {
    const way = track(line), n = Math.max(1, Math.ceil(way.length / (far ? step * 3.5 : step)));
    const at = (i) => profile.map(([d, h]) => { const p = way.at(way.length * i / n, d); return put(p, height(h, p, i / n)); });
    for (let i = 0; i < n; i++) {
      const a = at(i), b = at(i + 1);
      for (let j = 0; j + 1 < a.length; j++) { const c = Array.isArray(m) ? m[j] : m; if (c) s.quad(typeof c === "string" ? c : c[i % c.length], a[j], b[j], b[j + 1], a[j + 1]); }
    }
    if (ends) for (const [i, turned] of [[0, true], [n, false]]) {
      const c = at(i), m0 = Array.isArray(m) ? m.find(Boolean) : m, color = typeof m0 === "string" ? m0 : m0[0];
      for (let j = 1; j + 1 < c.length; j++) s.tri(color, c[0], ...(turned ? [c[j + 1], c[j]] : [c[j], c[j + 1]]));
    }
  }
  /** A flat floor of any outline, with a wall down to the ground around it. */
  function floor(top, side, outline, h) {
    const p = ShapeUtils.area(outline.map((q) => new Vector2(...q))) < 0 ? [...outline].reverse() : outline;
    for (const t of ShapeUtils.triangulateShape(p.map((q) => new Vector2(...q)), [])) {
      const [a, b, c] = t.map((i) => p[i]), left = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      s.tri(top, ...(left ? [a, b, c] : [a, c, b]).map((q) => put(q, height(h, q))));
    }
    if (side) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s.quad(side, put(a, g(...a) - 0.4), put(b, g(...b) - 0.4), put(b, height(h, b)), put(a, height(h, a))); });
  }
  /** Ground between two lines, such as the lawn between the path and the hedge. */
  function between(m, left, right, n, across, up) {
    const a = track(left), b = track(right), at = (i, j) => { const p = a.at(a.length * i / n), q = b.at(b.length * i / n); return p.map((v, k) => v + (q[k] - v) * j / across); };
    for (let i = 0; i < n; i++) for (let j = 0; j < across; j++) s.quad(m, ...[at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)].map((p) => put(p, g(...p) + up)));
  }
  const clipped = (wide, top, foot) => far ? [[-wide, foot], [-wide, top], [wide, top], [wide, foot]] : [[-wide, foot], [-wide * 1.04, (p, t) => height(top, p, t) - 0.16], [-wide * 0.8, top], [wide * 0.8, top], [wide * 1.04, (p, t) => height(top, p, t) - 0.16], [wide, foot]];
  const hedge = (m, line, wide, top, foot = over(-0.2)) => sweep(m, line, clipped(wide, top, foot), 1.6, true);
  const circle = (r, n, [x, y] = [0, 0], from = 0, turn = 360) => Array.from({ length: turn === 360 ? n : n + 1 }, (_, i) => { const a = (from + turn * i / n) * Math.PI / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
  const drum = (m, r, n, c, low, high, top = r) => s.skin(m, [circle(r, n, c).map((p) => put(p, low)), circle(top, n, c).map((p) => put(p, high))]);
  /** Straight steps with closed sides. */
  function steps(a, b, wide, low, high, n) {
    const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), side = [-d[1] / l * wide, d[0] / l * wide];
    const q = (t, e, h) => put([a[0] + d[0] * t + side[0] * e, a[1] + d[1] * t + side[1] * e], h);
    if (far) return;
    for (let i = 0; i < n; i++) {
      const [t, u] = [i / n, (i + 1) / n], h = low + (high - low) * (i + 1) / n, under = h - (high - low) / n;
      s.quad(stone, q(t, 1, under), q(t, -1, under), q(t, -1, h), q(t, 1, h));
      s.quad(stone, q(t, -1, h), q(u, -1, h), q(u, 1, h), q(t, 1, h));
      for (const e of [-1, 1]) { const w = [q(t, e, low - 1), q(u, e, low - 1), q(u, e, h), q(t, e, h)]; s.quad(porphyry[i % 4], ...(e < 0 ? w : w.reverse())); }
    }
    for (const e of [-0.94, 0.94]) {
      s.bar(black, q(0, e, low + 0.95), q(1, e, high + 0.95), 0.05);
      for (const t of [0.02, 0.98]) s.bar(black, q(t, e, low + (high - low) * t), q(t, e, low + (high - low) * t + 0.95), 0.045);
    }
  }
  /** A black rail along a line: a thick top rail, a thin one below it, posts and balusters. */
  function guard(line, h, posts, thin) {
    const way = track(line), n = Math.round(way.length / (far ? 6 : posts)), at = (t, up) => { const p = way.at(way.length * t); return put(p, height(h, p, t) + up); };
    for (let i = 0; i < n; i++) {
      s.bar(black, at(i / n, 1.08), at((i + 1) / n, 1.08), 0.058);
      if (far) continue;
      s.bar(black, at(i / n, 0), at(i / n, 1.06), 0.055);
      for (const up of [0.94, 0.1]) s.bar(black, at(i / n, up), at((i + 1) / n, up), 0.03);
      for (let k = 1; k < thin; k++) s.bar(black, at((i + k / thin) / n, 0.1), at((i + k / thin) / n, 0.94), 0.02);
    }
    if (!far) s.bar(black, at(1, 0), at(1, 1.06), 0.055);
  }
  /** An umbrella with eight sides and a short valance. */
  function umbrella(c, r, floorAt, rim = floorAt + 2.2, tip = rim + r * 0.37) {
    const cloth = "paint #c0ccbf", low = circle(r, 8, c, 22.5).map((p) => put(p, rim)), top = put(c, tip);
    low.forEach((p, i) => {
      const q = low[(i + 1) % 8], [a, b] = [p, q].map(([x, y, z]) => [x, y - 0.13, z]);
      s.tri(i % 2 ? cloth : "paint #b8c5b7", p, q, top);
      if (far) return;
      s.quad(cloth, a, b, q, p);
    });
    if (!far) drum(white, 0.16, 6, c, tip - 0.07, tip + 0.06, 0.05);
    s.bar(white, put(c, floorAt), top, far ? 0.16 : 0.085);
  }
  /** A bush: three low domes of planting that grow into each other. The pale kind is a tuft of long leaves that bend outwards. */
  function bush(m, [x, y], r, h, n = 7, b = g(x, y) - 0.1) {
    const roll = (i) => { const v = Math.sin(i * 12.9 + x * 7.1 + y * 3.3) * 4375.5; return v - Math.floor(v); };
    if (m === grass) for (let i = 0; i < 38; i++) {
      const a = i * 2.4 + x, lean = 0.2 + 0.8 * roll(i), long = r * (0.85 + 0.4 * roll(i + 50)), high = h * (0.85 + 0.35 * roll(i + 90)), [u, v] = [Math.cos(a), Math.sin(a)], wide = 0.03 + 0.02 * r;
      const at = (d, e, up) => put([x + u * d - v * e, y + v * d + u * e], b + up), [p, q] = [-wide, wide].map((e) => at(0.1 + long * lean * 0.5, e, high * (1 - 0.35 * lean)));
      s.quad(m, at(0.08, -wide * 0.7, 0), at(0.08, wide * 0.7, 0), q, p);
      s.tri(m, p, q, at(0.1 + long * lean * 1.1, 0, high * (1.1 - 0.75 * lean)));
    }
    else for (let i = 0; i < 3; i++) {
      const a = (i * 120 + 90 * roll(i)) * Math.PI / 180, c = [x + r * 0.42 * Math.cos(a), y + r * 0.42 * Math.sin(a)], wide = r * (0.55 + 0.15 * roll(i + 9)), high = h * (0.78 + 0.27 * roll(i + 20));
      s.skin(m, [[0.85, 0], [1, 0.35], [0.85, 0.75], [0.42, 0.97]].map(([d, up], k) => circle(wide * d, n, c, i * 31 + k * 180 / n).map((p, l) => put(p, b + high * (up + 0.06 * Math.sin(l * 2.4 + i))))));
    }
  }

  // The octagon stands on a mound, with a ring path and low beds around it.
  const heart = [-0.25, 0.6], side = far ? 10 : 24;
  drum("ashlar #93898a", 7.35, side, heart, -1, ring - 0.02, 7.2);
  drum(paver, 7.05, side, heart, ring - 0.1, ring);
  for (const [r, up] of [[3.9, 0.14], [3.35, 0.28], [2.8, 0.42]]) if (!far || up > 0.4) drum(up > 0.4 ? "concrete #b3a594" : stone, r, 8, [0, 0], ring - 0.1, ring + up);
  const roof = ring + 3.35;
  s.skin("concrete #c8c0b1", [[3.5, roof], [3.7, roof + 0.05], [3.7, roof + 0.19], [0.4, roof + 0.4]].map(([r, h]) => circle(r, 8, [0, 0], 22.5).map((p) => put(p, h))), { base: true });
  for (const p of circle(2.5, far ? 4 : 8, [0, 0], 22.5)) s.bar(white, put(p, ring + 0.3), put(p, roof + 0.05), far ? 0.16 : 0.1);
  if (!far) {
    for (const [from, turn] of [[-20, 165], [170, 130]]) {
      const bed = circle(4.75, 10, heart, from, turn);
      sweep([stone, leaf, leaf, stone], bed, [[-0.42, ring], [-0.42, ring + 0.3], [0, ring + 0.75], [0.42, ring + 0.3], [0.42, ring]], 1.5, true);
    }
    // A planted bank around the mound, except where the steps are.
    const bank = circle(8.6, 20, heart, 5, 185);
    sweep([leaf, leaf], bank, [[-1.5, over(-0.1)], [0.1, (p) => g(...p) + 1.1], [1.5, ring - 0.5]], 2, true);
  }
  // The ramp from the south, the path up from the car park, and the steps to the octagon.
  const ramp = (line, a, b, wide, m = paver) => sweep([porphyry, m, porphyry], line, [[-wide, over(-0.3)], [-wide, (_, t) => a + (b - a) * t], [wide, (_, t) => a + (b - a) * t], [wide, over(-0.3)]], 2);
  ramp([[-3.2,-10.2],[0.9,-14.2],[3.4,-15.7],[6.5,-17],[10.8,-17.3]], 0.75, view, 1.2);
  ramp([[8.9,6.7],[10.5,3.2],[12.1,-1]], 0.16, view, 1.25);
  steps([-2.6,-10.9], [-4.3,-8.9], 0.9, 0.75, 1.53, 6);
  ramp([[-4.3,-8.9],[-6.7,-3.9]], 1.53, 1.62, 0.9);
  steps([-6.7,-3.9], [-7.1,-1.9], 0.9, 1.62, ring, 6);
  steps([9,-8.2], [6.2,-7.9], 1.1, view, view + 0.66, 6);
  ramp([[6.2,-7.9],[4.3,-6.9]], view + 0.66, view + 0.66, 1.1);
  steps([4.3,-6.9], [3.4,-5.2], 1, view + 0.66, ring, 4);
  // The low bed between the ramp, the steps and the terrace.
  floor(leaf, "ashlar #93898a", [[-1.7,-9.9],[1,-12.3],[4,-14.4],[6.7,-15.6],[10.6,-15.5],[14,-15.2],[14.9,-12.1],[14,-10.6],[9.1,-9.3],[5.9,-9.1],[3.7,-8.2],[2.7,-6.3],[0,-6.6],[-3.6,-6.2]], 1.05);

  // The one between the mound and the terrace falls towards the car park.
  floor(leaf, "ashlar #a08482", [[5,-4.5],[5.6,-6],[6.9,-6.7],[8.9,-6.9],[9.7,-6.1],[10.8,-4.5],[10.6,-1.6],[10.3,0.4],[8.7,4.1],[7.4,5.9],[5.6,5],[6.9,1.5],[6.4,-2]], ([, y]) => view - 0.1 - Math.max(0, y + 1.5) * 0.14);
  if (!far) for (const [x, y, r, h, b, m] of [[9.2,-3.8,0.9,0.9,1.1,leaf],[8.5,-1,0.8,0.8,1,grass],[7.9,2.4,0.8,0.9,0.5,fresh],[1,-9.6,1,0.9,1,grass],[3.6,-11.6,0.9,0.8,1,fresh],[6.4,-12.6,1.1,1,1,leaf],[9.6,-13.2,0.9,0.7,1,wine],[12.7,-12.9,1,0.9,1,grass],
    [15.5,3.6,1,0.9,0.2,grass],[18.2,1.2,1,1.1,0.2,leaf],[18.6,4.6,1.1,0.9,0.2,wine],[21.4,1.6,1,1,0.2,leaf],[22.3,3.6,0.8,0.8,0.2,grass],[21,0,0.8,0.9,0.2,fresh],[15.6,6,0.9,0.7,0.2,fresh]]) bush(m, [x, y], r, h, 7, b);

  // The terrace: tan paving, a gray band along its edge and a wall of mixed porphyry, which leans back a little.
  const rim = track(edge), stations = Array.from({ length: far ? 9 : 27 }, (_, i) => rim.at(rim.length * i / (far ? 8 : 26), 1.1));
  floor(paver, null, [...stations, ...inner], view);
  sweep([porphyry, stone, stone, grit], edge, [[-0.45, over(-0.5)], [-0.06, view - 0.16], [-0.1, view + 0.01], [0.25, view + 0.01], [1.1, view]], rim.length / (far ? 27.9 : 25.9));
  for (let i = 0; i + 1 < inner.length; i++) { const [a, b] = [inner[i], inner[i + 1]]; s.quad(porphyry[i % 4], put(a, g(...a) - 0.4), put(b, g(...b) - 0.4), put(b, view), put(a, view)); }
  guard(edge.slice(0, -1), view, 1.75, 7);
  if (!far) {
    guard([[23.1,5.2],[24.7,2.6],[24.7,1.3],[23.6,-0.6],[21.6,-2],[19.1,-2],[16.6,-0.9]], view, 1.75, 7);
    // The stone pillar with the plaque of places, two coin telescopes, and the shelter with a board.
    s.skin(stone, [rect(20, 7.5, 1.35, 1.35, view), rect(20, 7.5, 1.35, 1.35, view + 0.22)]);
    for (let i = 0; i < 4; i++) drum(["ashlar #8b6f68", "ashlar #a59a8e"][i % 2], 0.48, 12, [20,-7.5], view + 0.2 + i * 0.22, view + 0.44 + i * 0.22);
    for (const [x, y, turn] of [[30.6,-5.9,-8],[25.6,-12.3,22]]) {
      const a = turn * Math.PI / 180, u = Math.cos(a), v = Math.sin(a), to = (d, h) => put([x + u * d, y + v * d], view + h);
      drum(black, 0.11, 6, [x, y], view, view + 1.15);
      drum("metal #b9bec0", 0.3, 8, [x, y], view + 1.13, view + 1.3, 0.12);
      s.bar("metal #aab0b2", to(-0.3, 1.43), to(0.34, 1.5), 0.2);
      drum(iron, 0.38, 8, [x - u * 0.55, y - v * 0.55], view + 0.2, view + 0.25);
    }
    for (const x of [13.9, 16.2]) { s.bar(black, [x, view, 1.9], [x, view + 2.25, 1.9], 0.12); s.bar(black, [x, view + 1.9, 1.9], [x, view + 2.45, 3], 0.08); }
    s.quad("paint #7b8d74", [13.95, view + 0.65, 1.9], [16.15, view + 0.65, 1.9], [16.15, view + 1.75, 1.9], [13.95, view + 1.75, 1.9]);
    s.quad("paint #7b8d74", [16.15, view + 0.65, 1.86], [13.95, view + 0.65, 1.86], [13.95, view + 1.75, 1.86], [16.15, view + 1.75, 1.86]);
    for (let i = 0; i < 4; i++) { const arc = (k) => [1.2 + k * 0.55, view + 2.3 + 0.28 * Math.sin((k + 0.6) * 0.62)], [[a, h], [b, k]] = [arc(i), arc(i + 1)]; s.quad("metal #c8ccca", [13.3, k, b], [16.8, k, b], [16.8, h, a], [13.3, h, a]); s.quad(black, [13.3, h - 0.05, a], [16.8, h - 0.05, a], [16.8, k - 0.05, b], [13.3, k - 0.05, b]); }
  }
  // Steps down to the cafe, and the white drum in the bed beside them.
  steps([22.4,10], [25.1,6], 1.75, cafe, view, 10);
  floor(leaf, "ashlar #a3917f", [[13.4,2.2],[14.4,0.3],[19.1,-1.8],[21.6,-1.8],[23.4,-0.5],[24.5,1.4],[24.4,2.6],[22.4,5.4],[20.3,7.5],[16,7],[13.6,7.2],[11.6,8.2]], 0.25);
  floor(leaf, "ashlar #a3917f", [[26.8,6.9],[28.1,4.4],[29.4,2.9],[31.5,1.9],[34.2,0.3],[36.2,0.6],[37.9,2.2],[37.2,3.4],[35.1,4.4],[32.4,4.6],[29.8,5.2],[29.4,8],[29,9.6],[27.6,10.5],[25.6,10.5],[25.4,8.9]], over(0.3));
  drum("paint #e8e6df", 0.95, far ? 8 : 16, [27.1,9.3], -1.2, 1.95);
  if (!far) { drum("paint #e8e6df", 0.46, 12, [27.1,9.3], 1.94, 2.45); drum("paint #d8d9d6", 0.07, 6, [27.1,9.3], 2.4, 3.1); }

  // The outdoor seats: a white curved counter, a dark red hedge on a pink wall, then a green hedge and a low stone curb.
  const sunny = [[12.5,10.2],[12.8,10.9],[19,9.8],[20.6,17.1],[26.3,16],[28.3,24.7],[30.5,24.2],[32.3,23.3],[33.8,22.6],[34.8,21.6],[34.8,20.2],[34.2,18.6],[34.2,16.4],[34.1,14.9],[33.5,13.9],[32.5,13.2],[29.7,12.6],[29.2,11.8],[28.5,11.1],[27.8,10.7],[26,10.9],[24.4,10.8],[21.4,8.9],[18.2,8.2],[15.9,7.9],[14.2,8]];
  floor("concrete #c9ae8c", "stone #c3a596", sunny, (p) => Math.max(cafe, g(...p) + 0.07));
  sweep(["concrete #c6a497", leaf], planted, [[-0.62, over(-0.3)], [-0.6, cafe - 0.15], [0.6, cafe - 0.15]], 1.1, true);
  sweep([wine, wine, wine, wine, null], planted, far ? [[-0.66, cafe - 0.16], [-0.66, 0.42], [0.58, 0.42]] : [[-0.58, cafe - 0.16], [-0.7, 0.28], [-0.48, 0.45], [0.42, 0.45], [0.58, 0.3], [0.58, cafe - 0.16]], 1.1, true);
  sweep(white, planted, [[0.58, cafe], [0.58, 0.55], [1.12, 0.55], [1.12, cafe]], 1.1, true);
  const post = [[28.3,14.3],[29.1,13.5],[30,13],[30.95,12.75]];
  sweep([porphyry, stone, porphyry], post, [[-0.5, over(-0.3)], [-0.45, cafe + 1.05], [0.35, cafe + 1.05], [0.35, over(-0.3)]], 0.7, true);
  // Seven round steps down to the curved path.
  const turn = [27.6, 12.8], bottom = g(31, 10.2) + 0.1, count = 6;
  if (!far) for (let i = 0; i <= count; i++) {
    const r = 2.1 + i * 0.38, h = cafe + (bottom - cafe) * i / count, line = circle(r, 7, turn, -86, 84), next = circle(r + 0.38, 7, turn, -86, 84);
    for (let k = 0; k < 7; k++) {
      if (i) s.quad(stone, put(line[k], h), put(line[k + 1], h), put(line[k + 1], h - (bottom - cafe) / count), put(line[k], h - (bottom - cafe) / count));
      if (i < count) s.quad("concrete #9a8c7c", put(line[k], h), put(next[k], h), put(next[k + 1], h), put(line[k + 1], h));
    }
  }
  if (!far) { const a = put([28.9,11.2], cafe), b = put([31,9.3], bottom); s.bar(iron, [a[0], a[1] + 0.95, a[2]], [b[0], b[1] + 0.95, b[2]], 0.05); for (const p of [a, b]) s.bar(iron, p, [p[0], p[1] + 0.95, p[2]], 0.05); }

  // The curved path of dark gravel between pale bands, and red paving to the platform.
  const lay = (m, line, a, b, up = 0.1) => sweep(m, line, [[a, over(up)], [b, over(up)]], 1.3);
  lay("concrete #75665c", lower, -1.05, 1.05);
  if (!far) for (const [a, b] of [[-1.4, -1.05], [1.05, 1.4]]) lay(grit, lower, a, b);
  lay("brick #a5604c", [[39.6,17.3],[41.4,16.9]], -1.25, 1.25, 0.115);
  const foot = [[33,11.6],[35.1,13.3],[36.3,14.8],[37,16.4],[37.3,18.6],[37.4,20.4],[37.2,21.9]];
  if (!far) {
    sweep([porphyry, stone, null], foot, [[-0.12, over(-0.2)], [-0.12, over(0.42)], [0.2, over(0.42)], [0.2, over(0)]], 1.2, true);
    hedge(fresh, foot.slice(0, 3).map(([x, y]) => [x - 0.75, y + 0.45]), 0.38, over(0.95));
    hedge(fresh, [[36.1,15.6],[36.3,17.1]], 0.62, over(1.35));
    for (const [x, y, r, h] of [[36,18.2,0.7,1],[35.9,19.4,0.75,1.1],[36.3,20.6,0.8,0.9],[35.8,21.6,0.7,0.8],[35.4,16.8,0.6,0.9]]) bush(y > 18 ? grass : leaf, [x, y], r, h);
  }

  // The round platform: three treads and a deck in gray, each with a reddish edge, and a rail around its back.
  const [px, py] = disc, tile = "concrete #80807f", curb = "brick #a8695a";
  [[2.6, 0.45], [2.3, 0.3], [2, 0.15], [1.7, 0]].forEach(([r, down], i) => {
    if (far && i % 3) return;
    const n = far ? 8 : 28, base = i ? stage - down - 0.2 : g(px + 2.6, py) - 0.5;
    drum(tile, r, n, disc, base, stage - down - 0.05);
    if (!far) s.skin(curb, [circle(r + 0.02, n, disc), circle(r + 0.02, n, disc), circle(r - 0.13, n, disc)].map((c, k) => c.map((p) => put(p, stage - down - (k ? 0 : 0.06)))), { cap: false });
    drum(tile, r - 0.13, n, disc, stage - down - 0.05, stage - down);
  });
  umbrella(disc, 2.05, stage, 0.19, 0.95);
  if (!far) {
    const back = circle(1.85, 12, disc, -58, 190), at = (i, up) => put(back[i], stage + up);
    for (let i = 0; i < 12; i++) for (const up of [0.95, 0.5]) s.bar(iron, at(i, up), at(i + 1, up), up > 0.9 ? 0.05 : 0.035);
    for (let i = 0; i <= 12; i += 2) s.bar(iron, at(i, -0.1), at(i, 0.95), 0.045);
    for (const i of [0, 12]) { const [x, y] = back[i], out = [px + (x - px) * 1.42, py + (y - py) * 1.42]; s.bar(iron, at(i, 0.95), put(out, stage + 0.42), 0.05); s.bar(iron, put(out, stage - 0.6), put(out, stage + 0.42), 0.045); }
  }

  // The terrace of the restaurant with its counter, under a tall clipped hedge. The corner pavilion is part of the building.
  const deck = [[33.6,29.4],[36.6,25.9],[38.3,24.5],[41,24.2],[44.5,24.7],[47.2,25.4],[49.6,26.3],[51.3,28.1],[45,27.1],[40.7,27.6],[34.6,31.5]];
  floor("concrete #8f7a66", null, deck, (p) => Math.max(seats, g(...p) + 0.07));
  const tall = (t) => -1.22 - Math.max(0, t - 0.7) * 7, wall = (p, t) => Math.max(g(...p) + 0.15, tall(t) - 1.9), low = (p) => Math.min(seats, g(...p)) - 0.3;
  sweep([porphyry, null, null], shaded, [[-0.95, over(-0.3)], [-0.92, wall], [0.6, wall], [0.6, low]], 1.5, true);
  sweep([rust, rust, rust, rust, null], shaded, [[-0.92, wall], [-1, (_, t) => tall(t) - 0.2], [-0.75, (_, t) => tall(t)], [0.45, (_, t) => tall(t)], [0.6, (_, t) => tall(t) - 0.28], [0.6, wall]], 1.5, true);
  sweep([null, white, white], shaded, [[0.6, low], [0.6, (_, t) => tall(t) - 0.28], [1.05, (_, t) => tall(t) - 0.28], [1.05, low]], 1.5, true);
  umbrella([39.1,25.9], 2.1, seats, -0.32, 0.68);
  umbrella([43.1,26], 1.8, seats, -0.25, 0.6);
  // The open corner pavilion: white posts and a rail under the tiled roof.
  const corner = [[45.3,27.5],[51.1,28.5],[50.3,34.2],[44.5,33.3]], under = -2.3;
  for (let k = 0; k < 4; k++) {
    const a = corner[k], b = corner[(k + 1) % 4], at = (t) => a.map((v, i) => v + (b[i] - v) * t);
    for (const t of far ? [0] : [0, 0.33, 0.67]) s.bar(white, put(at(t), under), put(at(t), 0.1), t ? 0.16 : 0.3);
    if (!far && k < 3) for (const up of [0.5, 1]) s.bar(black, put(a, under + up), put(b, under + up), 0.05);
  }
  // Green boards on the front gable of the restaurant, and small bulbs along the eaves and ridges.
  const gable = [[30.82,31.99], [34.54,29.46], [38.26,26.93]];
  for (const k of [0, 2]) s.bar("paint #2f4b3c", put(gable[k], 0.08), put(gable[1].map((v, i) => v + (v - gable[k][i]) * 0.03), 2.74), 0.1, 0.3);
  if (!far) {
    // The door and the windows along the front, in the plan of the building: x to the city, y to the back.
    const wall = (x, y, h) => put([40.6 + x * 0.8271 + y * 0.5621, 27.7 - x * 0.5621 + y * 0.8271], h);
    for (const [a, b, y, low, high, panes] of [[-6.9,-5.1,-1.5,-2.3,-0.25,2], [-9.5,-7.4,-1.5,-1.55,-0.3,3], [-4.6,-2.5,-1.5,-1.55,-0.3,3], [-12.6,-10.5,-0.08,-1.65,-0.35,3], [-1.6,-0.3,-0.08,-1.65,-0.35,2], [-22.5,-19.8,-3.4,-1.5,-0.65,4], [-19.3,-16.7,-3.4,-1.5,-0.65,4], [-16.2,-13.5,-3.4,-1.5,-0.65,4]]) {
      const sheet = (m, x0, x1, h0, h1, out) => s.quad(m, wall(x0, y - out, h0), wall(x1, y - out, h0), wall(x1, y - out, h1), wall(x0, y - out, h1));
      sheet(white, a - 0.09, b + 0.09, low - 0.09, high + 0.09, 0.05);
      sheet("glass #88b3b8", a, b, low, high, 0.08);
      for (let i = 1; i < panes; i++) { const x = a + (b - a) * i / panes; sheet(white, x - 0.035, x + 0.035, low, high, 0.1); }
      sheet(white, a, b, high - 0.42, high - 0.36, 0.1);
    }
    const eaves = [[45,27.1],[51.6,28.2],[50.7,34.7],[44.1,33.6]], tip = [47.85,30.9], strings = [[gable[0], 0.3, gable[1], 2.9, 8], [gable[1], 2.9, gable[2], 0.3, 9]];
    for (let k = 0; k < 4; k++) strings.push([eaves[k], 0.22, eaves[(k + 1) % 4], 0.22, 9], [eaves[k], 0.25, tip, 2.18, 7]);
    for (const [a, low, b, high, n] of strings) for (let i = 0; i < n; i++) {
      const t = i / n, [x, , z] = put(a.map((v, k) => v + (b[k] - v) * t), 0), y = low + (high - low) * t;
      for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) { const c = [[-0.05, 0.04], [0.05, 0.04], [0, -0.06]]; s.tri("lamp #ffdf9e", [x + c[p][0], y, z + c[p][1]], [x + c[q][0], y, z + c[q][1]], [x, y + 0.1, z]); }
    }
  }
  hedge(wine, [[40.6,19.9],[42.4,20.5],[44.4,20.5]], 0.5, over(0.85));
  // Umbrellas over the seats of the cafe.
  for (const [c, r] of [[[31.9,17.2], 2.15], [[30.9,21.6], 2.05]]) umbrella(c, r, cafe, cafe + 2.15);
  if (!far) umbrella([24.1,13.2], 1.7, cafe, cafe + 2.3);
  // Round tables with dark chairs, clear of the footpath that crosses the cafe's seats.
  if (!far) for (const [x, y, h] of [[23.5,14.4,cafe],[25.5,14.7,cafe],[30.6,15.9,cafe],[30.2,18.4,cafe],[32,19,cafe],[31.5,20.9,cafe],[38.3,26.8,seats],[41.8,26.2,seats],[44.5,25.9,seats]]) {
    drum("paint #c3c0b7", 0.4, 10, [x, y], h + 0.71, h + 0.75);
    s.bar(black, put([x, y], h), put([x, y], h + 0.72), 0.07);
    drum(black, 0.24, 6, [x, y], h, h + 0.03);
    for (let i = 0; i < 3; i++) {
      const a = x * 3 + y + i * 2.09, [u, v] = [Math.cos(a), Math.sin(a)], at = (d, e, up) => put([x + u * d - v * e, y + v * d + u * e], h + up);
      for (const up of [0.42, 0.45]) s.quad(black, at(0.5, -0.2, up), at(0.9, -0.2, up), at(0.9, 0.2, up), at(0.5, 0.2, up));
      s.quad(black, at(0.9, -0.2, 0.55), at(0.9, 0.2, 0.55), at(0.95, 0.2, 0.84), at(0.95, -0.2, 0.84));
      for (const [d, top] of [[0.51, 0.43], [0.89, 0.6]]) for (const e of [-0.19, 0.16]) s.quad(black, at(d, e, 0), at(d, e + 0.03, 0), at(d, e + 0.03, top), at(d, e, top));
    }
  }

  // The lawn falls away to a low clipped hedge with a few white flowers.
  const border = [[43.6,13.6],[44.4,11.4],[43.9,6.8],[43.4,3.5],[41.6,0.9],[41.2,-1.6]];
  hedge(leaf, border.slice(0, 3), 0.85, over(0.95));
  hedge("planting #587c36", border.slice(2), 0.85, over(1));
  between("lawn #7c9044", [[42.9,14.2],[43.5,11.4],[43,6.8],[42.5,3.5],[40.7,0.9],[40.2,-2],[39.4,-5.4],[37.6,-9.5],[34.2,-13.2],[26.3,-18]],
    [[41.9,15.1],[40.3,15.4],[39.2,15.3],[37.2,12.7],[34.7,10.9],[32.6,9.6],[32.3,7],[32.8,4.6],[33.4,2],[34.1,0],[34.4,-3.5],[33.4,-7.1],[29.6,-12.6],[25,-16.2]], far ? 6 : 26, far ? 1 : 3, 0.13);
  if (!far) {
    const flowers = track(border);
    for (let i = 0; i < 70; i++) {
      const roll = (k) => { const v = Math.sin(i * k) * 9973; return v - Math.floor(v); }, p = flowers.at(flowers.length * roll(1.7), roll(2.9) * 1.5 - 0.95), h = g(...p) + 1.01, r = 0.05;
      s.quad("paint #eeeee8", put([p[0] - r, p[1]], h), put([p[0], p[1] - r], h + 0.03), put([p[0] + r, p[1]], h), put([p[0], p[1] + r], h + 0.03));
    }
    for (const [x, y, r, h] of [[40.3,-3.4,1.1,1.2],[39.5,-5.8,1,1.1],[44.9,13.2,0.9,1],[46.4,16,0.8,0.9],[41.4,19,0.6,0.7],[45.8,19,0.8,0.9],[42.9,19,0.6,0.7]]) bush(grass, [x, y], r, h);
    for (const [x, y, r, h, m] of [[29.9,4,0.8,1.3,leaf],[31.5,3.2,0.9,1.2,grass],[33.6,1.6,0.9,1.1,leaf],[35.6,2.2,0.9,0.9,grass],[30.2,6.4,0.7,1.2,leaf],[28.9,7.4,0.7,1.1,leaf],[37.1,2.8,0.7,0.8,leaf],[27.7,7.9,0.6,1,grass]]) bush(m, [x, y], r, h);
    // The white guard rail on the outer side of the drive, and slim lamps along the lawn.
    const outer = [[59.5,2.2],[66,13.5],[74.5,22.6],[86,37],[99,51.5],[112.6,65.6]];
    sweep("metal #e3e5e2", outer, [[0.03, over(0.42)], [-0.03, over(0.55)], [0.03, over(0.72)]], 4);
    sweep("metal #c9ccc9", outer, [[0.05, over(0.72)], [-0.01, over(0.55)], [0.05, over(0.42)]], 4);
    const way = track(outer);
    for (let d = 0; d < way.length; d += 4) { const p = way.at(d, 0.08), h = g(...p); s.bar(iron, put(p, h - 0.2), put(p, h + 0.7), 0.1); }
    for (const [x, y] of [[38.5,-9.5],[50,5],[55.4,18.3],[66,36.5]]) {
      const h = g(x, y);
      s.bar(black, put([x, y], h - 0.2), put([x, y], h + 3.5), 0.09);
      s.bar(black, put([x, y], h + 3.45), put([x + 0.7, y - 0.25], h + 3.55), 0.09, 0.05);
      s.bar("lamp #ffe2b0", put([x + 0.25, y - 0.09], h + 3.4), put([x + 0.7, y - 0.25], h + 3.46), 0.13, 0.04);
    }
  }
  // The car park follows OpenStreetMap w186193085. The drive and the other paths are drawn by the map itself.
  if (!far) {
    between("paint #777a79", [[-55.7,3.9],[-51.1,9.1],[-40.1,14.1],[-34.8,16],[-27.5,17.6],[-21.8,17.8],[-9.7,15.5]], [[-52.6,3.3],[-45.8,1.7],[-16.4,-10.2],[-13.1,2.4]], 16, 9, 0.22);
    for (let x = -41; x < -21; x += 2.74) {
      const y = 7 + (x + 42) * 0.19;
      s.quad("paint #ebe4c8", ...[[x, y], [x + 0.11, y], [x - 0.89, y + 4.69], [x - 1, y + 4.69]].map((p) => put(p, g(...p) + 0.27)));
    }
  }
  return s;
}

// Where the wood comes up to the drive, in meters from `mount`. The map's trees stop farther out.
const woods = [
  [[14,-36.5],[26,-37],[36,-33.5],[47,-27.5],[55.5,-18.5],[62.5,-7.5],[77.5,19],[89.5,35],[114.5,61.5],[130,79],[136,92],[150,86],[182,60],[182,-34],[120,-46],[22,-56]],
  [[101,83],[111,75.5],[114.5,82],[110,90],[101,97.5],[86,105.5],[74,111.5],[62,112.5],[52,109],[46,103],[64,103.5],[82,100],[94,92.5]],
  [[14,60],[22,61],[34,54],[42,60],[39.5,69],[42,76],[41.5,97],[38.5,99.5],[10,69.5]], [[68.5,45],[77,41.5],[101,66],[95,65.5]],
];
const tracks = [[[43.2,-69.4],[57.7,-67.8],[68.2,-62.6],[78.3,-55.7],[87.1,-47.4],[99.3,-31.3],[110.5,-15.9],[116.1,-16.5],[118.3,-20.5],[114,-40.6],[114.4,-52.8],[121.4,-46],[139.3,-36.6],[149.2,-29.6],[156.4,-15.1],[161.4,-8.8],[180.9,-4.1]],
  [[186.6,73.8],[189,61.6],[181.2,43.3],[167.1,34.3],[157.4,11.6],[145,-4.8],[144,-33.3]]];
const drive = [[-16.6,-18.3],[-0.1,-25.5],[9.6,-28.7],[19,-29.6],[31,-27.9],[43.1,-20.6],[54.1,-7.4],[70.4,22.6],[82.4,39.3],[109.2,68]];
const south = [[-3.2,-10.2],[0.9,-14.2],[6.5,-17],[10.8,-17.3]];
const parking = [[-56.7,3.9],[-51.6,10.3],[-40.4,15.3],[-27.5,18.7],[-21.8,19],[-8.5,16.5],[-12,2.4],[-15.4,-11.6],[-46,0.5],[-52.6,2]];
const gap = ([x, y], [a, b], [c, d]) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v))); return Math.hypot(x - a - u * t, y - b - v * t); };
const away = (p, line) => Math.min(...line.slice(1).map((q, i) => gap(p, line[i], q)));

/** Trees and floors to walk on. Running it again gives the same files. */
function surroundings() {
  const file = join(folder, "trees.bin"), about = join(folder, "place.json"), { center } = read("place"), g = terrain(mount);
  const x0 = (mount[1] - center[1]) * 111320 * Math.cos(center[0] * rad), y0 = (mount[0] - center[0]) * 111320, half = (v, o) => Math.round(2 * (v + o));
  const data = readFileSync(file), old = new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length)), trees = [], here = [];
  const clear = (p) => woods.some((w) => inside(p, w)) || inside(p, parking) || away(p, drive) < 4 || away(p, south) < 6.5;
  for (let i = 0; i < old.length; i += 3) {
    const p = [old[i] / 2 - x0, old[i + 1] / 2 - y0], close = Math.hypot(p[0] - 60, p[1] - 20) < 160;
    if (close && (clear(p) || single.some(([x, y]) => Math.hypot(p[0] - x, p[1] - y) < 2.5))) continue;
    // No survey tells how tall the trees around the octagon are. They stay low, so it can be seen over them.
    const reach = Math.hypot(...p), size = old[i + 2];
    trees.push([old[i], old[i + 1], reach < 45 && shapeIn(size) === USUAL ? Math.min(size, Math.round(50 + 1.5 * reach)) : size]);
    if (close) here.push(p);
  }
  const before = old.length / 3, kept = trees.length, plant = ([x, y], tall, kind) => { trees.push([half(x, x0), half(y, y0), withShape(Math.round(tall * 10), kind)]); here.push([x, y]); };
  for (const [x, y, tall, kind] of single) plant([x, y], tall, kind);
  // From the terrace the tree tops lie along a line that falls to the right, so the towers of the city stay free.
  const eye = [26.9, 3.6], fall = [[40, 0.012], [46, 0.02], [50, 0.036], [57, 0.066], [66, 0.088], [75, 0.108], [82, 0.124], [90, 0.15], [180, 0.15]];
  const dice = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let row = 0; row < 40; row++) for (let i = 0; i < 46; i++) {
    const step = 5.4, p = [10 + (i + (row % 2) / 2 + dice(row, i) * 0.55) * step, -56 + (row + dice(i, row) * 0.5) * step * 0.87], out = Math.hypot(p[0] - eye[0], p[1] - eye[1]);
    if (!woods.some((w) => inside(p, w)) || (out > 80 && dice(i * 3, row * 5) < 0.56) || tracks.some((t) => away(p, t) < 2) || here.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 3.7)) continue;
    const bearing = (Math.atan2(p[0] - eye[0], p[1] - eye[1]) / rad + 360) % 360, top = view + 1.65 - out * along(fall, bearing), roll = dice(row * 7, i * 11);
    plant(p, Math.max(5.5, Math.min(17, (top - g(...p)) * (0.86 + 0.17 * dice(i, row * 2)))), roll < 0.2 ? OPEN : roll < 0.32 ? SLENDER : roll < 0.44 ? OVAL : USUAL);
  }
  trees.sort(([x, y, t], [a, b, u]) => x - a || y - b || t - u);
  writeFileSync(file, Buffer.from(Int16Array.from(trees.flat()).buffer));
  const said = readFileSync(about, "utf8");
  writeFileSync(about, said.replace(/("trees": ?)\d+/, `$1${trees.length}`));
  console.log(`Trees at the lookout: ${before - kept} out, ${trees.length - kept} in, ${trees.length} in all.`);

  // People stand on the paving, not on the map's hill under it. Widths are meters, and a floor reaches 0.8 m past each side.
  const scene = read("scene"), deck = ring + 0.42, rows = [
    [10, [19.5,-9,view], [23.5,-8,view]], [6, [25.5,-11,view], [28.3,-6,view], [28.2,-3.4,view]], [4, [16,-4.2,view], [20.5,-5,view], [26,-3.5,view]], [2, [11.5,-17,view], [15,-17,view], [19.3,-16,view], [23.3,-14,view], [27.7,-10.8,view], [31,-6,view], [32,-2.9,view], [31,-0.9,view], [28.4,0.2,view], [26.4,2.2,view], [25.3,5.2,view]],
    [4, [13.6,-7.6,view], [13.6,-3.4,view]], [2, [13.5,-8,view], [10,-8,view]], [2, [-3.2,-10.2,0.75], [0.9,-14.2,0.97], [6.5,-17,1.18], [11.5,-17.2,view]], [2, [8.9,6.7,0.16], [10.5,3.2,0.62], [12.1,-1.1,view], [13,-3,view]],
    [2, [-2.6,-10.9,0.75], [-4.3,-8.9,1.53]], [2, [-4.3,-8.9,1.53], [-6.7,-3.9,1.62]], [2, [-6.7,-3.9,1.62], [-7.1,-1.9,ring]], [2, [9,-8.2,view], [6.2,-7.9,1.96]], [2, [6.2,-7.9,1.96], [4.3,-6.9,1.96]], [2, [4.3,-6.9,1.96], [3.4,-5.2,ring]],
    [2, ...Array.from({ length: 13 }, (_, i) => [-0.25 + 6 * Math.cos(i * Math.PI / 6), 0.6 + 6 * Math.sin(i * Math.PI / 6), ring])], [4, [-0.4,0,deck], [0.4,0,deck]],
    [2, [25,6.1,view], [22.4,10,cafe]], [2, [14.2,9.4,-0.16], [18.4,8.9,-0.26], [21.6,10,cafe]], [2.4, [22.4,10.6,cafe], [23.4,13.8,cafe]], [5, [24,13.4,cafe], [30,14.8,cafe]], [3, [31,15.5,cafe], [31.4,20,cafe]], [2, [29.4,20,cafe], [30.2,22.4,cafe]], [2, [28.4,12.1,cafe], [30.9,10.2,g(30.9,10.2) + 0.1]],
    [2, [43.3,16.5,stage], [43.7,16.5,stage]], [2, [41,16.8,g(41,16.8) + 0.12], [42.2,16.6,stage]], [2, [37.8,26.8,seats], [41.5,25.9,seats], [45.2,26.2,seats], [48.6,27,seats]], [4, [47.4,29.8,-2.3], [47.9,31.8,-2.3]],
  ].map(([wide, ...spots]) => [wide, ...spots.flatMap(([x, y, h]) => [Math.round(2 * (x0 + x)), Math.round(2 * (y0 + y)), Math.round(20 * (foot() + h)) / 10])]);
  const mine = (row) => row.slice(1).every((v, i) => i % 3 === 2 || (i % 3 ? Math.abs(v / 2 - y0 - 8) < 40 : Math.abs(v / 2 - x0 - 22) < 45));
  scene.floors = [...(scene.floors ?? []).filter((row) => !mine(row)), ...rows];
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  function foot() { return Math.round(10 * groundFrom(scene.hills)([2 * x0, 2 * y0])) / 10; }
}
// A large fig behind the restaurant, palms beside the cafe, and tall trees that stand above the roofs from the terrace.
const single = [[31,62,18,BANYAN],[14.5,34.8,11,PALM],[17,35.3,12,PALM],[57,63.3,16,OPEN],[61,62,12,USUAL],[74,77.3,15,OPEN]];
const add = (draw, data) => put("brisbane-southbank-frame", draw, { land: true, hollow: true, open: true, terrainFit: true, ...data });
if (!process.argv.includes("lookout")) await add(frame, { at: tank, id:"newstead-gasometer", building:"w19316994", name:"Newstead Gasometer", notes:"The diameter of the open frame comes from OpenStreetMap. The height, iron supports, bracing and lighting are estimated from photos." });
await add(rail, { at: mount, id:"mount-coot-tha-lookout", building:"w1363783443", name:"Mount Coot-tha Lookout", notes:"The paths, steps, beds, lawn, outdoor seats and car park follow OpenStreetMap, and the octagonal terrace follows the heritage register. The heights, colors, walls, hedges, trees, umbrellas, tables and rails are estimated from photos. The owner's own photos (jernejk) helped. The viewpoint stands a little higher than the map's hill, which is smoother than the real one." });
surroundings();
