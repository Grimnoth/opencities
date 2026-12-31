// A wheelchair with a tea cup on a saucer on its seat, life size, at the Manti Utah Temple.
//   node --experimental-strip-types site/scripts/art/ephraim-and-manti-wheelchair.mjs .cache/wheelchair.glb
//   npm run landmark -- places/us/ephraim-and-manti .cache/wheelchair.glb --scale 0.1 --partly --building w224426404 --name "Wheelchair with a tea cup" --at "39.2727502, -111.6339369" --by tbrecheisen --source "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/ephraim-and-manti-wheelchair.mjs" --license MIT --notes "Drawn ten times larger and scaled down."
//   node --experimental-strip-types site/scripts/art/ephraim-and-manti-wheelchair.mjs .cache/wheelchair.glb places/us/ephraim-and-manti
// The map stores details to 8 mm, so it is drawn 10 times larger, and the last command stores the close-up files in steps 10 times smaller. It also keeps the temple's own name on the building.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { kit } from "./temple-kit.mjs";

const [out, place] = process.argv.slice(2), { cos, hypot, PI, sin } = Math;
if (!out) throw new Error("Say where to save it: node --experimental-strip-types site/scripts/art/ephraim-and-manti-wheelchair.mjs OUT.glb");
const k = kit(), BLACK = "paint #1b1c1e", RUBBER = "paint #121314", CLOTH = "paint #242629", STEEL = "metal #a4a8ac", LARGER = 10;
/** A spot is [to its left, forward, up], in meters at life size. It faces south, and stands on the walk, which is 0.15 m over the land. */
const at = ([x, y, z]) => [x * LARGER, -y * LARGER, (z + 0.15) * LARGER];
/** Joins rings of spots into a skin, closed at both ends or around to the start again. */
function skin(m, rings, round = false) {
  const last = round ? rings.length : rings.length - 1;
  for (let i = 0; i < last; i++) { const a = rings[i], b = rings[(i + 1) % rings.length]; a.forEach((p, j) => { const q = (j + 1) % a.length; k.quad(m, p, b[j], b[q], a[q]); }); }
  if (!round) for (const [r, back] of [[rings[0], true], [rings.at(-1), false]]) { const c = [0, 1, 2].map((v) => r.reduce((t, p) => t + p[v], 0) / r.length); r.forEach((p, j) => { const q = r[(j + 1) % r.length]; k.tri(m, c, ...(back ? [p, q] : [q, p])); }); }
}
/** A round tube of one thickness through spots. */
function tube(m, list, r, n = 10) {
  let side = null;
  skin(m, list.map((q, i) => {
    const a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)], v = [0, 1, 2].map((j) => b[j] - a[j]), l = hypot(...v), dir = v.map((x) => x / l), was = side ?? (Math.abs(dir[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0]);
    const dot = was.reduce((t, x, j) => t + x * dir[j], 0), flat = was.map((x, j) => x - dot * dir[j]), f = hypot(...flat); side = flat.map((x) => x / f);
    const up = [dir[1] * side[2] - dir[2] * side[1], dir[2] * side[0] - dir[0] * side[2], dir[0] * side[1] - dir[1] * side[0]];
    return Array.from({ length: n }, (_, j) => { const t = (j / n) * 2 * PI; return at([0, 1, 2].map((c) => q[c] + r * (cos(t) * side[c] + sin(t) * up[c]))); });
  }));
}
/** A ring that stands upright and faces sideways, such as a tire. */
const hoop = (m, x, y, z, R, r, n = 40, parts = 10) => skin(m, Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return Array.from({ length: parts }, (_, j) => { const t = -(j / parts) * 2 * PI, d = R + r * cos(t); return at([x + r * sin(t), y + d * cos(a), z + d * sin(a)]); }); }), true);
const slab = (m, [x0, x1], [y0, y1], [z0, z1]) => skin(m, [z0, z1].map((z) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => at([x, y, z]))));

for (const s of [-1, 1]) {
  // The big wheel with its spokes and the rim to push it by.
  hoop(RUBBER, s * 0.285, 0, 0.305, 0.29, 0.015, 48); hoop(STEEL, s * 0.285, 0, 0.305, 0.271, 0.007, 48, 8); hoop(STEEL, s * 0.318, 0, 0.305, 0.25, 0.008, 48, 8);
  tube(BLACK, [[s * 0.245, 0, 0.305], [s * 0.312, 0, 0.305]], 0.024, 16);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, b = a + (i % 2 ? 0.35 : -0.35), x = s * (i % 2 ? 0.27 : 0.3); tube(STEEL, [[x, 0.02 * cos(b), 0.305 + 0.02 * sin(b)], [s * 0.285, 0.268 * cos(a), 0.305 + 0.268 * sin(a)]], 0.0016, 5); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, p = (x, R) => [s * x, R * cos(a), 0.305 + R * sin(a)]; tube(STEEL, [p(0.29, 0.271), p(0.318, 0.25)], 0.004, 6); }
  // The small wheel in front and its fork.
  hoop(RUBBER, s * 0.232, 0.4, 0.1, 0.082, 0.018, 28); tube(STEEL, [[s * 0.216, 0.4, 0.1], [s * 0.248, 0.4, 0.1]], 0.05, 18);
  for (const x of [0.206, 0.258]) tube(BLACK, [[s * x, 0.4, 0.1], [s * x, 0.41, 0.215]], 0.006, 8); slab(BLACK, s > 0 ? [0.2, 0.264] : [-0.264, -0.2], [0.392, 0.428], [0.212, 0.224]); tube(BLACK, [[s * 0.232, 0.41, 0.22], [s * 0.232, 0.41, 0.26]], 0.012);
  // The frame: the back with its handle, the seat's rail, the lower rail and the front.
  const x = s * 0.232;
  tube(BLACK, [[x, -0.03, 0.2], [x, -0.03, 0.5], [x, -0.05, 0.86], [x, -0.065, 0.9], [x, -0.1, 0.915], [x, -0.2, 0.915]], 0.011, 12); tube(RUBBER, [[x, -0.115, 0.915], [x, -0.215, 0.915]], 0.016, 12);
  tube(BLACK, [[x, -0.03, 0.49], [x, 0.4, 0.49], [x, 0.44, 0.47], [x, 0.46, 0.43], [x * 0.95, 0.56, 0.13]], 0.011, 12); tube(BLACK, [[x, -0.03, 0.225], [x, 0.41, 0.24]], 0.011); tube(BLACK, [[x, 0.41, 0.24], [x, 0.4, 0.49]], 0.011); tube(BLACK, [[x, 0, 0.225], [x, 0, 0.49]], 0.011); tube(BLACK, [[x, 0, 0.305], [s * 0.25, 0, 0.305]], 0.014);
  // The armrest with its pad and side guard.
  tube(BLACK, [[x, -0.035, 0.7], [x, 0.24, 0.7], [x, 0.275, 0.685], [x, 0.285, 0.65], [x, 0.285, 0.49]], 0.01, 12); slab(CLOTH, [x - 0.026, x + 0.026], [-0.02, 0.24], [0.708, 0.735]); slab(CLOTH, [x - 0.003, x + 0.003], [-0.02, 0.275], [0.5, 0.69]);
  // The footplate.
  slab(BLACK, s > 0 ? [0.025, 0.225] : [-0.225, -0.025], [0.5, 0.64], [0.115, 0.129]);
}
// The cross under the seat, the seat and the back.
for (const s of [-1, 1]) tube(BLACK, [[-s * 0.228, 0.18 + s * 0.012, 0.235], [s * 0.228, 0.18 + s * 0.012, 0.48]], 0.01);
slab(CLOTH, [-0.225, 0.225], [-0.02, 0.4], [0.49, 0.512]);
skin(CLOTH, [[0.53, -0.032], [0.7, -0.041], [0.88, -0.053]].map(([z, y]) => [[0.228, y - 0.008], [0.228, y + 0.008], [-0.228, y + 0.008], [-0.228, y - 0.008]].map(([x, d]) => at([x, d, z]))));

// The cup on its saucer, in the middle of the seat: white porcelain with a blue band, a handle and tea.
const CHINA = "paint #fbfaf6", BLUE = "paint #2f5a9b", TEA = "glass #8a4a1c", CUP = [0, 0.19], SEAT = 0.512;
/** Something round on the seat: `line` is a list of [radius, height over the seat]. */
const turned = (m, line, band = false, n = 36) => skin(m, line.map(([r, z]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [CUP[0] + r * cos(a), CUP[1] + r * sin(a), SEAT + z]; }).map(at)), band);
turned(CHINA, [[0.044, 0], [0.046, 0.004], [0.062, 0.009], [0.077, 0.016], [0.079, 0.018], [0.076, 0.0185], [0.06, 0.012], [0.034, 0.008]]);
turned(BLUE, [[0.0705, 0.0176], [0.0745, 0.0189], [0.0745, 0.0196], [0.0705, 0.0183]], true);
turned(CHINA, [[0.023, 0.008], [0.024, 0.014], [0.021, 0.017], [0.03, 0.024], [0.038, 0.037], [0.0425, 0.054], [0.0455, 0.071], [0.0462, 0.0725], [0.044, 0.0725], [0.041, 0.054], [0.036, 0.037], [0.02, 0.025]]);
turned(BLUE, [[0.0441, 0.057], [0.0457, 0.0655], [0.0452, 0.0655], [0.0436, 0.057]], true);
turned(TEA, [[0.0405, 0.0585], [0.0418, 0.0605], [0.002, 0.0606]]);
tube(CHINA, [[0.0425, 0.06], [0.056, 0.0635], [0.067, 0.058], [0.069, 0.047], [0.061, 0.036], [0.046, 0.032], [0.034, 0.032]].map(([x, z]) => [CUP[0] + x, CUP[1], SEAT + z]), 0.0035, 10);
k.save(out);

// Both close-up files, packed at the larger size and then marked as 10 times smaller.
if (place) {
  const { soup, ...pictures } = await readGlb(readFileSync(out)), { full, small } = await packNear(soup, pictures);
  for (const [end, file] of [["", full], ["-small", small]]) {
    const all = gunzipSync(file), long = all.readUInt32LE(0), head = JSON.parse(all.subarray(4, 4 + long).toString()), size = Buffer.alloc(4);
    const text = Buffer.from(JSON.stringify({ ...head, low: head.low.map((v) => v / LARGER), step: head.step / LARGER }));
    size.writeUInt32LE(text.length);
    writeFileSync(join(place, "near", `wheelchair-with-a-tea-cup${end}.bin`), gzipSync(Buffer.concat([size, text, all.subarray(4 + long)]), { level: 9 }));
    console.log(`wheelchair-with-a-tea-cup${end}.bin: ${head.faces} triangles in steps of ${(head.step / LARGER) * 1000} mm`);
  }
  const facts = JSON.parse(readFileSync(join(place, "facts.json"), "utf8"));
  facts.w224426404.name = "Manti Utah Temple";
  writeFileSync(join(place, "facts.json"), `{\n${Object.entries(facts).map(([id, v]) => `${JSON.stringify(id)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
}
