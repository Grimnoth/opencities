// A wheelchair in Brigham City, life size.
//   node site/scripts/art/brigham-city-wheelchair.mjs .cache/wheelchair.glb
//   npm run landmark -- places/us/brigham-city .cache/wheelchair.glb --scale 0.1 --partly --building w226267687 --name "Wheelchair" --at "41.505496, -112.016188" --by ... --source ... --license MIT
//   node site/scripts/art/brigham-city-wheelchair.mjs .cache/wheelchair.glb places/us/brigham-city
// The second command also names the building in facts.json. Take that line out again afterward.
// The map stores details to 8 mm, so it is drawn 10 times larger, and the last command stores the close-up files in steps 10 times smaller.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { kit } from "./temple-kit.mjs";

const [out, place] = process.argv.slice(2), { cos, hypot, PI, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/brigham-city-wheelchair.mjs OUT.glb");
const k = kit(), BLACK = "paint #1b1c1e", RUBBER = "paint #121314", CLOTH = "paint #242629", STEEL = "metal #a4a8ac", LARGER = 10;
/** A spot is [to its left, forward, up], in meters at life size. It faces south, and stands on the temple plaza, which is 0.11 m over the land. */
const at = ([x, y, z]) => [x * LARGER, -y * LARGER, (z + 0.11) * LARGER];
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
const hoop = (m, x, y, z, R, r, n = 40, parts = 10) => skin(m, Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return Array.from({ length: parts }, (_, j) => { const t = (j / parts) * 2 * PI, d = R + r * cos(t); return at([x + r * sin(t), y + d * cos(a), z + d * sin(a)]); }); }), true);
const slab = (m, [x0, x1], [y0, y1], [z0, z1]) => skin(m, [z0, z1].map((z) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]].map(([x, y]) => at([x, y, z]))));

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
skin(CLOTH, [[0.53, -0.032], [0.7, -0.041], [0.88, -0.053]].map(([z, y]) => [[-0.228, y - 0.008], [-0.228, y + 0.008], [0.228, y + 0.008], [0.228, y - 0.008]].map(([x, d]) => at([x, d, z]))));
k.save(out);

// Both close-up files, packed at the larger size and then marked as 10 times smaller.
if (place) {
  const { soup, ...pictures } = await readGlb(readFileSync(out)), { full, small } = await packNear(soup, pictures);
  for (const [end, file] of [["", full], ["-small", small]]) {
    const all = gunzipSync(file), long = all.readUInt32LE(0), head = JSON.parse(all.subarray(4, 4 + long).toString()), size = Buffer.alloc(4);
    const text = Buffer.from(JSON.stringify({ ...head, low: head.low.map((v) => v / LARGER), step: head.step / LARGER }));
    size.writeUInt32LE(text.length);
    writeFileSync(join(place, "near", `wheelchair${end}.bin`), gzipSync(Buffer.concat([size, text, all.subarray(4 + long)]), { level: 9 }));
    console.log(`wheelchair${end}.bin: ${head.faces} triangles in steps of ${(head.step / LARGER) * 1000} mm`);
  }
}
