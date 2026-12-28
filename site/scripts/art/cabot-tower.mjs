// Cabot Tower on Brandon Hill in Bristol, drawn in code: rock-faced red sandstone with cream Bath stone, a balcony on each side, and a stone lantern under a winged figure.
// The plan and the heights of the gallery and the spire are from the Environment Agency's 1 m laser scan (LIDAR Composite, 2022). Everything else is estimated from openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/cabot-tower.mjs places/gb/bristol
// Or save it as a file: node site/scripts/art/cabot-tower.mjs --save out.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, mix, plus, round, shape } from "./tools.mjs";

const { PI, cos, sin, sqrt, max, min, floor } = Math, g = shape();
const REDS = ["ashlar #8d5c4b", "ashlar #97665a", "ashlar #85594a", "ashlar #a17460"], BATH = "stone #bba67f", PALE = "ashlar #b5a07c", GRAY = "stone #96886d", SPIRE = "ashlar #85785f", DARK = "stone #241f1b", IRON = "metal #2f3336", LAMP = "lamp #ffe3ae", FIGURE = "stone #8d8468";
const roll = (n) => { const v = sin(n * 12.9898 + 4.1) * 43758.5453; return v - floor(v); };
/** A spot on side `k`: `a` meters to the right of its middle seen from outside, `out` from the tower's center, and `h` up. */
const at = (k, a, out, h) => { const c = cos((k * PI) / 2), s = sin((k * PI) / 2); return [c * out - s * a, h, -(s * out + c * a)]; };
const quad = (mat, k, a0, a1, out, h0, h1) => g.quad(mat, at(k, a0, out, h0), at(k, a1, out, h0), at(k, a1, out, h1), at(k, a0, out, h1));
/** A block on side `k`, from `o0` to `o1` out. */
const box = (mat, k, a0, a1, o0, o1, h0, h1) => g.skin(mat, [h0, h1].map((h) => [at(k, a0, o1, h), at(k, a1, o1, h), at(k, a1, o0, h), at(k, a0, o0, h)]), { base: true });
/** Rings around the tower's middle, as [half its width, height]. */
const square = (mat, ...rings) => g.skin(mat, rings.map(([r, h]) => [[-r, h, r], [r, h, r], [r, h, -r], [-r, h, -r]]), { base: true });
const post = (mat, x, z, n, ...rings) => g.skin(mat, rings.map(([r, h]) => round(r, h, n, x, z)));
const line = (mat, w, ...points) => points.slice(1).forEach((p, i) => g.bar(mat, points[i], p, w));
/** A pointed arch from its foot to its tip, as [right of the middle, up] on one side. */
const arch = (half, foot, spring, top, n = 7) => [[half, foot], ...Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [half * sqrt(max(0, 1 - t * t)) * (1 - 0.12 * t) , spring + (top - spring) * t ** 0.92]; })];

// The shaft, course by course. Four square turrets at the corners stand out from the walls between them.
const WALL = 2.5, turret = (h) => along([[0, 3.08], [5.2, 3.02], [5.3, 2.95], [12.4, 2.93], [12.5, 2.86], [21, 2.84]], h), INNER = 1.62, ROW = 0.42;
square(BATH, [3.35, -1], [3.35, 0.25], [3.22, 0.35]); square(REDS[2], [3.2, 0.2], [3.2, 0.95]); square(BATH, [3.24, 0.95], [3.24, 1.1], [3.1, 1.25]);
for (let h = 1.1, n = 0; h < 21; h += ROW, n++) {
  const top = min(21.05, h + ROW), r = turret(h);
  for (let k = 0; k < 4; k++) {
    const mat = roll(n * 7 + k) > 0.9 ? PALE : REDS[floor(roll(n * 3 + k * 11) * 4)];
    // A few courses of every wall have cream blocks among the red ones.
    quad(mat, k, -INNER, INNER, WALL, h, top);
    if (roll(n * 5 + k) > 0.55) { const a = mix(-1.3, 0.7, roll(n + k * 3)); box(PALE, k, a, a + 0.62, WALL - 0.1, WALL + 0.035, h + 0.02, top - 0.02); }
    const c = roll(n * 13 + k) > 0.88 ? PALE : REDS[floor(roll(n * 17 + k * 5) * 4)], push = 0.05 * roll(n * 19 + k);
    g.skin(c, [h, top].map((y) => [at(k, INNER, r + push, y), at(k, r + push, r + push, y), at(k, r + push, INNER, y), at(k, INNER, INNER, y)]), { cap: true });
  }
}
for (const [h, r, tall] of [[5.05, 0.1, 0.24], [9, 0.07, 0.14], [12.35, 0.1, 0.22], [15.9, 0.06, 0.13], [17.6, 0.06, 0.13], [19.3, 0.06, 0.13]]) for (let k = 0; k < 4; k++) {
  const t = turret(h) + r; box(BATH, k, -INNER, INNER, WALL - 0.1, WALL + r + 0.03, h, h + tall);
  g.skin(BATH, [h, h + tall].map((y) => [at(k, INNER - 0.03, t, y), at(k, t, t, y), at(k, t, INNER - 0.03, y), at(k, INNER, INNER, y)]), { base: true });
}
for (let k = 0; k < 4; k++) {
  /** A row of blind arches: a pale panel with ribs. */
  const panels = (a0, a1, out, h0, h1, n) => { box(BATH, k, a0, a1, out - 0.12, out + 0.05, h0, h1); for (let i = 0; i < n; i++) { const w = (a1 - a0) / n, m = a0 + w * (i + 0.5); box(GRAY, k, m - w * 0.28, m + w * 0.28, out + 0.02, out + 0.065, h0 + 0.18, h1 - 0.22); box(BATH, k, m - w * 0.62, m - w * 0.4, out, out + 0.12, h0, h1); } box(BATH, k, a0, a1, out, out + 0.16, h1 - 0.1, h1 + 0.05); };
  panels(-INNER, INNER, WALL, 4.5, 5.05, 9); panels(-INNER, INNER, WALL, 12.6, 14.35, 8);
  for (const s of [-1, 1]) { const t = turret(13); panels(s < 0 ? -t + 0.12 : INNER + 0.12, s < 0 ? -INNER - 0.12 : t - 0.12, t, 12.65, 14.3, 3); }
  for (const a of [-0.42, 0.42]) box("glass #39434a", k, a - 0.1, a + 0.1, WALL + 0.05, WALL + 0.09, 13, 13.9);
  // Small four-leaved windows up the shaft.
  for (const [a, h] of [[-1, 6.3], [1, 6.3], [0, 7.7], [-1, 9.9], [1, 9.9], [0, 11.2]]) { box(PALE, k, a - 0.33, a + 0.33, WALL - 0.1, WALL + 0.05, h - 0.33, h + 0.33); for (const [u, v] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) box(DARK, k, a + u - 0.085, a + u + 0.085, WALL, WALL + 0.07, h + v - 0.085, h + v + 0.085); }

  /** An arch with a deep pale frame under a steep gable, between two shafts that end in small spires. */
  const portal = (half, foot, spring, tip, gable, fill) => {
    const edge = arch(half, foot, spring, tip);
    for (let i = 0; i + 1 < edge.length; i++) {
      const [[a, h], [b, u]] = [edge[i], edge[i + 1]];
      g.quad(fill, at(k, -a, WALL + 0.03, h), at(k, a, WALL + 0.03, h), at(k, b, WALL + 0.03, u), at(k, -b, WALL + 0.03, u));
      for (const s of [-1, 1]) { g.bar(BATH, at(k, s * (a + 0.09), WALL + 0.1, h), at(k, s * (b + 0.09), WALL + 0.1, u + 0.05), 0.2, 0.24); g.bar(PALE, at(k, s * (a + 0.28), WALL + 0.06, h), at(k, s * (b + 0.28), WALL + 0.06, u + 0.16), 0.2, 0.16); }
    }
    for (const s of [-1, 1]) {
      const wide = half + 0.56, foot2 = spring - 0.1; g.bar(BATH, at(k, s * wide, WALL + 0.14, foot2), at(k, 0, WALL + 0.14, gable), 0.2, 0.16);
      // Leaves climb along the gable.
      for (let i = 1; i < 6; i++) { const t = i / 6; g.bar(BATH, at(k, s * wide * (1 - t), WALL + 0.16, mix(foot2, gable, t)), at(k, s * (wide * (1 - t) + 0.13), WALL + 0.2, mix(foot2, gable, t) + 0.16), 0.12); }
      const [x, , z] = at(k, s * (half + 0.62), WALL + 0.12, 0); post(BATH, x, z, 8, [0.13, foot - 0.1], [0.11, spring + 0.5], [0.17, spring + 0.55], [0.17, spring + 0.72], [0.1, spring + 0.75], [0.13, spring + 1.1], [0.09, spring + 1.35], [0.02, spring + 1.55]);
    }
    g.tri(PALE, at(k, -half - 0.4, WALL + 0.02, spring), at(k, half + 0.4, WALL + 0.02, spring), at(k, 0, WALL + 0.02, gable - 0.12));
    const [x, , z] = at(k, 0, WALL + 0.14, 0); post(BATH, x, z, 6, [0.07, gable - 0.1], [0.06, gable + 0.25], [0.17, gable + 0.38], [0.07, gable + 0.5], [0.1, gable + 0.62], [0.01, gable + 0.78]);
  };
  // Carved arms fill the arch at the foot on three sides, and the door is on the fourth.
  portal(0.62, 1.25, 2.9, 3.75, 4.7, k === 1 ? DARK : GRAY);
  if (k !== 1) { const [x, , z] = at(k, 0, WALL + 0.02, 0); box(BATH, k, -0.36, 0.36, WALL, WALL + 0.13, 1.9, 2.9); box(REDS[1], k, -0.24, 0.24, WALL, WALL + 0.17, 2, 2.75); post(BATH, x, z, 8, [0.2, 2.9], [0.26, 3.1], [0.1, 3.35]); }
  portal(0.62, 15.4, 17.5, 18.6, 19.75, DARK);
  // The round balcony on its stalk, with small columns under a rail.
  const half = (r, h) => Array.from({ length: 13 }, (_, i) => at(k, r * sin(((i - 6) * PI) / 12), WALL - 0.02 + r * cos(((i - 6) * PI) / 12), h)), drum = (mat, ...rings) => { for (let i = 0; i + 1 < rings.length; i++) { const [a, b] = [half(...rings[i]), half(...rings[i + 1])]; for (let j = 0; j < 12; j++) g.quad(mat, a[j], a[j + 1], b[j + 1], b[j]); } const l = half(...rings.at(-1)), c = at(k, 0, WALL, rings.at(-1)[1]); for (let j = 0; j < 12; j++) g.tri(mat, c, l[j], l[j + 1]); };
  drum(BATH, [0.08, 13.7], [0.16, 14.3], [0.26, 14.45], [0.2, 14.55], [0.5, 14.8], [0.8, 15], [0.92, 15.1], [0.92, 15.3], [0.86, 15.35]);
  drum(BATH, [0.84, 16.25], [0.94, 16.28], [0.94, 16.42], [0.84, 16.46]);
  for (let i = 0; i < 11; i++) { const t = ((i - 5) * PI) / 11, [x, , z] = at(k, 0.86 * sin(t), WALL + 0.86 * cos(t), 0); post(BATH, x, z, 6, [0.045, 15.33], [0.085, 15.6], [0.045, 15.95], [0.075, 16.26]); }

  // The cornice under the gallery sweeps out like a bowl, with ribs.
  const sweep = [[2.56, 20.5], [2.6, 20.8], [2.72, 21.15], [2.92, 21.45], [3.12, 21.62]], wide = 2.95;
  for (let i = 0; i + 1 < sweep.length; i++) { const [[a, h], [b, u]] = [sweep[i], sweep[i + 1]]; g.quad(BATH, at(k, -wide, a, h), at(k, wide, a, h), at(k, wide, b, u), at(k, -wide, b, u)); for (let j = -9; j <= 9; j++) g.bar(PALE, at(k, j * 0.27, a + 0.03, h), at(k, j * 0.27, b + 0.03, u), 0.09); }
  // The gallery's stone railing, in two parts on each side.
  box(BATH, k, -2.7, 2.7, 2.98, 3.2, 21.95, 22.15); box(BATH, k, -2.7, 2.7, 2.95, 3.22, 22.92, 23.1); box(BATH, k, -0.16, 0.16, 2.95, 3.22, 22.1, 23);
  for (let j = 0; j < 16; j++) { const a = (j < 8 ? -2.45 : 0.36) + (j % 8) * 0.3, [x, , z] = at(k, a, 3.09, 0); post(BATH, x, z, 6, [0.05, 22.14], [0.095, 22.42], [0.045, 22.72], [0.09, 22.93]); }
  // A spout at the corner, a turret on it, and an arch that props the lantern.
  const d = 2.86, corner = (r, h) => at(k, r, r, h), [x, , z] = corner(d, 0);
  g.bar(GRAY, corner(2.9, 21.5), corner(3.75, 21.42), 0.2, 0.16); box(PALE, k, d - 0.36, d + 0.36, d - 0.36, d + 0.36, 21.9, 23.15);
  post(GRAY, x, z, 8, [0.4, 23.1], [0.4, 23.25], [0.31, 23.3], [0.31, 24.1], [0.42, 24.18], [0.42, 24.32], [0.34, 24.36], [0.07, 25.45], [0.07, 25.5], [0.13, 25.56], [0.14, 25.68], [0.08, 25.8], [0.02, 25.95]);
  for (let i = 0; i < 4; i++) { const t = (i * PI) / 2 + PI / 4, u = [x + 0.3 * cos(t), 23.4, z - 0.3 * sin(t)]; g.bar(DARK, u, plus(u, [0, 0.6, 0]), 0.16); }
  const prop = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return corner(mix(d - 0.25, 1.3, t), 24.25 + 1.5 * t ** 2.2 - 0.3 * sin(t * PI)); });
  for (let i = 0; i < 8; i++) { g.bar(GRAY, prop[i], prop[i + 1], 0.26, 0.24); const low = (q) => plus(q, [0, -0.45 - 0.05 * i, 0]); if (i > 4) g.bar(GRAY, low(prop[i]), low(prop[i + 1]), 0.2, 0.6); }
  // A curling iron lamp on the railing.
  const curl = [[3.1, 23.1], [3.2, 23.7], [3.45, 24.4], [3.5, 25], [3.3, 25.45], [3.02, 25.5], [2.9, 25.3]].map(([o, h]) => at(k, 0, o, h)); line(IRON, 0.06, ...curl);
  for (const [o, h] of [[3.32, 23.5], [3.62, 24.75], [3.2, 25.1]]) line(IRON, 0.035, ...Array.from({ length: 8 }, (_, i) => at(k, 0, o + 0.17 * cos(i * 0.9), h + 0.17 * sin(i * 0.9))));
  { const [u, , w] = at(k, 0, 2.9, 0); post(IRON, u, w, 8, [0.14, 25.05], [0.14, 25.15], [0.05, 25.32]); post(LAMP, u, w, 8, [0.05, 24.72], [0.13, 24.82], [0.13, 25.06]); }
}
square(BATH, [3.12, 21.6], [3.24, 21.68], [3.24, 21.98]); square(PALE, [3, 21.95], [3, 22.02]);

// The lantern: eight sides, an arch with a gable on every other one, slim shafts at its corners, and a spire in stone courses.
const eight = (r, h) => Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) * PI) / 4; return [r * cos(t), h, -r * sin(t)]; });
g.skin(GRAY, [eight(1.86, 22), eight(1.86, 25.35)]); g.skin(BATH, [eight(1.9, 25.3), eight(2.05, 25.42), eight(2.05, 25.62), eight(1.92, 25.7)]);
for (let i = 0; i < 8; i++) {
  const t = ((i + 0.5) * PI) / 4, [x, z] = [1.95 * cos(t), -1.95 * sin(t)];
  post(GRAY, x, z, 7, [0.16, 22], [0.13, 24.1], [0.2, 24.18], [0.13, 24.3], [0.13, 25.4], [0.2, 25.5], [0.2, 25.66], [0.12, 25.75], [0.17, 26.05], [0.13, 26.3], [0.03, 26.6]);
}
for (let k = 0; k < 4; k++) {
  const face = 1.86 * cos(PI / 8), edge = arch(0.42, 22, 23.5, 24.15, 5);
  for (let i = 0; i + 1 < edge.length; i++) { const [[a, h], [b, u]] = [edge[i], edge[i + 1]]; g.quad(DARK, at(k, -a, face + 0.03, h), at(k, a, face + 0.03, h), at(k, b, face + 0.03, u), at(k, -b, face + 0.03, u)); for (const s of [-1, 1]) g.bar(BATH, at(k, s * (a + 0.07), face + 0.06, h), at(k, s * (b + 0.07), face + 0.06, u), 0.14, 0.16); }
  for (const s of [-1, 1]) g.bar(BATH, at(k, s * 0.66, face + 0.1, 23.6), at(k, 0, face + 0.1, 24.95), 0.13, 0.16);
  g.tri(PALE, at(k, -0.6, face + 0.02, 23.6), at(k, 0.6, face + 0.02, 23.6), at(k, 0, face + 0.02, 24.85));
  // A small pinnacle stands on the ledge above each arch.
  const [x, , z] = at(k, 0, 1.72, 0); post(GRAY, x, z, 6, [0.24, 25.6], [0.24, 26.15], [0.3, 26.2], [0.05, 26.95], [0.1, 27.02], [0.02, 27.2]);
}
const slope = [[25.7, 1.86], [26.3, 1.5], [26.9, 1.17], [27.5, 0.9], [27.95, 0.74], [28, 0.84], [28.15, 0.84], [28.2, 0.66], [28.5, 0.6], [28.55, 0.64], [28.65, 0.5], [28.95, 0.42], [29, 0.36], [29.25, 0.26]];
g.skin(SPIRE, slope.map(([h, r]) => eight(r, h)));
for (let i = 0; i < 8; i++) { const t = ((i + 0.5) * PI) / 4; line(GRAY, 0.1, ...slope.slice(0, 5).map(([h, r]) => [r * cos(t), h, -r * sin(t)])); }

// The winged figure of commerce, on a globe.
post(FIGURE, 0, 0, 16, ...Array.from({ length: 11 }, (_, i) => { const t = -PI / 2 + (i * PI) / 10; return [max(0.02, 0.43 * cos(t)), 29.62 + 0.43 * sin(t)]; }));
post(FIGURE, 0, 0, 10, [0.24, 29.98], [0.27, 30.1], [0.19, 30.6], [0.15, 30.85], [0.2, 31.1], [0.19, 31.28], [0.07, 31.38], [0.07, 31.43], [0.12, 31.5], [0.12, 31.62], [0.05, 31.7]);
line(FIGURE, 0.09, [0.12, 31.25, 0.05], [0.33, 31.45, 0.1], [0.22, 31.9, 0.05]); line(FIGURE, 0.09, [-0.05, 31.25, 0.14], [0.12, 31.05, 0.3], [0.2, 31.25, 0.25]);
for (const s of [-1, 1]) { const wing = [[-0.1, 31.2, s * 0.08], [-0.42, 32, s * 0.36], [-0.62, 31.5, s * 0.46], [-0.4, 30.75, s * 0.24]]; g.quad(FIGURE, ...wing); g.quad(FIGURE, ...wing.map(([x, y, z]) => [x - 0.05, y - 0.02, z]).toReversed()); line(FIGURE, 0.07, wing[0], wing[1], wing[2]); }

g.turn(37.77);
const [folder, out] = process.argv.slice(2);
if (folder === "--save") writeFileSync(out, glb(g));
else if (folder) {
  const dir = mkdtempSync(join(tmpdir(), "cabot-")), file = join(dir, "cabot.glb");
  try {
    writeFileSync(file, glb(g));
    await addLandmark(folder, file, {
      id: "cabot-tower", name: "Cabot Tower", building: "w22751075", at: [51.45402895, -2.6068181], by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, LIDAR Composite 1 m (2022), edited by OpenCities",
      notes: "Drawn in code by site/scripts/art/cabot-tower.mjs. The plan and the heights of the gallery and spire are from the Environment Agency's laser scan, which reaches 31.3 m, just below the top of the figure. Balconies, carving, lamps, windows and colors are estimated from openly licensed photos. Which side has the door is a guess.",
    }, console.log);
  } finally { rmSync(dir, { recursive: true }); }
}
