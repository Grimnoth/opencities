// A trumpet on a stand in the middle of the football field at Green Valley High School in Henderson, life size.
// The field was measured in the public-domain NAIP aerial photo.
//   node site/scripts/art/henderson-trumpet.mjs .cache/trumpet.glb
//   npm run landmark -- places/us/henderson .cache/trumpet.glb --scale 0.05 --partly --building w549661145 --name "Trumpet on the field" --at "36.059131, -115.057394" --by ... --source ... --license MIT
//   node site/scripts/art/henderson-trumpet.mjs .cache/trumpet.glb places/us/henderson
// The second command also gives the school the trumpet's name in facts.json. Put "Green Valley High School" and its height of 7.4 back afterward.
// The map stores details to 8 mm, and a real trumpet's tubes are 12 mm thick. So it is drawn 20 times larger, and the last command stores the close-up files in steps 20 times smaller, 0.4 mm.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { kit } from "./temple-kit.mjs";

const [out, place] = process.argv.slice(2), { cos, hypot, PI, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/henderson-trumpet.mjs OUT.glb");
const k = kit(), BRASS = "gold #d9a441", SILVER = "metal #d6d8da", BLACK = "paint #1e1f21", PEARL = "paint #f1eee6", UP = 0.11, LARGER = 20;
/** The trumpet stands on its bell. A spot is [across the tubes, to their side, up from the bell's rim], in meters at life size. */
const at = ([d, s, z]) => [d * LARGER, s * LARGER, (z + UP) * LARGER];
/** Joins rings of spots into one closed skin. */
const skin = (m, rings) => { for (let i = 0; i + 1 < rings.length; i++) rings[i].forEach((p, j) => { const q = (j + 1) % rings[i].length; k.quad(m, p, rings[i][q], rings[i + 1][q], rings[i + 1][j]); }); for (const [r, back] of [[rings[0], true], [rings.at(-1), false]]) { const c = [0, 1, 2].map((v) => r.reduce((t, p) => t + p[v], 0) / r.length); r.forEach((p, j) => { const q = r[(j + 1) % r.length]; k.tri(m, c, ...(back ? [q, p] : [p, q])); }); } };
/** A round tube through spots, each [across, side, up, radius]. */
function tube(m, list, n = 16) {
  let side = null;
  skin(m, list.map((q, i) => {
    const a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)], v = [0, 1, 2].map((j) => b[j] - a[j]), l = hypot(...v) || 1, dir = v.map((x) => x / l), was = side ?? (Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    const dot = was.reduce((t, x, j) => t + x * dir[j], 0), flat = was.map((x, j) => x - dot * dir[j]), f = hypot(...flat); side = flat.map((x) => x / f);
    const up = [dir[1] * side[2] - dir[2] * side[1], dir[2] * side[0] - dir[0] * side[2], dir[0] * side[1] - dir[1] * side[0]];
    return Array.from({ length: n }, (_, j) => { const t = (j / n) * 2 * PI; return at([0, 1, 2].map((c) => q[c] + q[3] * (cos(t) * side[c] + sin(t) * up[c]))); });
  }));
}
/** A half circle that takes a tube from one side to the other. */
const bend = (s0, s1, z, up, r, d = 0.052, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [d * cos(a), s0 + ((s1 - s0) * i) / n, z + up * d * sin(a), r]; });

// The bell, wide at the rim, then up, around, and down to the first valve.
tube(BRASS, [[0.052, 0.014, 0, 0.0615], [0.052, 0.014, 0.003, 0.0615], [0.052, 0.014, 0.008, 0.052], [0.052, 0.014, 0.018, 0.041], [0.052, 0.014, 0.035, 0.03], [0.052, 0.014, 0.06, 0.0215], [0.052, 0.014, 0.1, 0.0155], [0.052, 0.014, 0.16, 0.0112], [0.052, 0.014, 0.25, 0.0083], ...bend(0.014, 0.004, 0.36, 1, 0.0066), [-0.052, 0.004, 0.292, 0.0062]], 24);
// The lead pipe from the mouthpiece, the tuning slide near the bell, and back up to the third valve.
tube(SILVER, [[0.052, -0.014, 0.565, 0.0135], [0.052, -0.014, 0.558, 0.0135], [0.052, -0.014, 0.545, 0.011], [0.052, -0.014, 0.525, 0.006], [0.052, -0.014, 0.48, 0.0052]]);
tube(BRASS, [[0.052, -0.014, 0.49, 0.0072], [0.052, -0.014, 0.44, 0.0068], [0.052, -0.014, 0.18, 0.006], ...bend(-0.014, -0.004, 0.13, -1, 0.0062), [-0.052, -0.004, 0.222, 0.006]]);
// Three valves with their caps, stems and buttons, and a slide on the first and the third.
for (const z of [0.222, 0.257, 0.292]) {
  tube(BRASS, [[-0.078, 0, z, 0.0115], [0.062, 0, z, 0.0115]]); for (const [a, b] of [[-0.086, -0.074], [0.056, 0.068]]) tube(SILVER, [[a, 0, z, 0.0132], [b, 0, z, 0.0132]]);
  tube(SILVER, [[0.068, 0, z, 0.003], [0.093, 0, z, 0.003]], 10); tube(SILVER, [[0.092, 0, z, 0.0085], [0.096, 0, z, 0.0085]]); tube(PEARL, [[0.096, 0, z, 0.0068], [0.0975, 0, z, 0.0062]]);
}
for (const [z, long, up] of [[0.292, 0.035, 1], [0.222, 0.065, -1]]) for (const d of [-0.036, -0.008]) tube(BRASS, [[d, 0, z, 0.0055], [d, -0.02, z + up * 0.012, 0.0055], [d, -0.02, z + up * (0.012 + long), 0.0055]], 12);
for (const [z, long, up] of [[0.292, 0.035, 1], [0.222, 0.065, -1]]) tube(BRASS, [[-0.036, -0.02, z + up * (0.012 + long), 0.0055], [-0.022, -0.02, z + up * (0.024 + long), 0.0055], [-0.008, -0.02, z + up * (0.012 + long), 0.0055]], 12);
// Two braces between the bell and the lead pipe.
for (const z of [0.17, 0.35]) tube(BRASS, [[0.052, -0.014, z, 0.0028], [0.052, 0.014, z, 0.0028]], 8);

// The stand: a peg inside the bell, and four feet.
tube(BLACK, [[0.052, 0.014, -0.075, 0.009], [0.052, 0.014, 0.05, 0.009], [0.052, 0.014, 0.15, 0.005]], 12); tube(BLACK, [[0.052, 0.014, -0.012, 0.03], [0.052, 0.014, -0.002, 0.045]], 20);
for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI + 0.785, p = (r, z) => [0.052 + r * cos(a), 0.014 + r * sin(a), z, 0.0075]; tube(BLACK, [p(0, -0.07), p(0.08, -0.08), p(0.17, -0.102)], 10); }
k.save(out);

// Both close-up files, packed at the larger size and then marked as 20 times smaller.
if (place) {
  const { soup, ...pictures } = await readGlb(readFileSync(out)), { full, small } = await packNear(soup, pictures);
  for (const [end, file] of [["", full], ["-small", small]]) {
    const all = gunzipSync(file), long = all.readUInt32LE(0), head = JSON.parse(all.subarray(4, 4 + long).toString()), size = Buffer.alloc(4);
    const text = Buffer.from(JSON.stringify({ ...head, low: head.low.map((v) => v / LARGER), step: head.step / LARGER }));
    size.writeUInt32LE(text.length);
    writeFileSync(join(place, "near", `trumpet-on-the-field${end}.bin`), gzipSync(Buffer.concat([size, text, all.subarray(4 + long)]), { level: 9 }));
    console.log(`trumpet-on-the-field${end}.bin: ${head.faces} triangles in steps of ${(head.step / LARGER) * 1000} mm`);
  }
}
