// A trumpet and a camera on the walk beside the ring road of Brigham Young University–Hawaii, in life size. They aren't on OpenStreetMap or in the laser scan.
//   node site/scripts/art/laie-trumpet-camera.mjs OUT.glb
//   npm run landmark -- places/us/laie OUT.glb --building w209305447 --partly --open --name "Trumpet and camera" --at "21.641304, -157.923352" --by ... --source ... --license MIT
//   node site/scripts/art/laie-trumpet-camera.mjs OUT.glb places/us/laie
// The second command also gives the university this name in facts.json. Put its own name back afterward.
// The map stores details to 8 mm, and a trumpet's tubes are 13 mm thick. So the last command stores the close-up files in steps 20 times smaller, 0.4 mm.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { moved } from "../../../packages/opencities/src/builder/landmark.mjs";
import { parts } from "./laie-parts.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out, place] = process.argv.slice(2), LARGER = 20, { cos, hypot, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/laie-trumpet-camera.mjs OUT.glb");
const k = grounds("us/laie", [21.6413 + 0.5 / 111320, -157.9256 + 232.6 / 103470]), p = parts(k), BASE = 0.12, walk = p.frame(0, 0, 96, BASE);
const add = (a, b, t = 1) => a.map((v, i) => v + b[i] * t), sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
/** A soft tube through spots, each [ahead, left, up, thickness]. */
const tube = (f, m, list, n = 16) => { let last = null; const rings = list.map((q, i) => { const d = unit(sub(list[Math.min(list.length - 1, i + 1)].slice(0, 3), list[Math.max(0, i - 1)].slice(0, 3))), first = last ? sub(last, d.map((v) => v * (last[0] * d[0] + last[1] * d[1] + last[2] * d[2]))) : cross(Math.abs(d[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1], d), side = unit(hypot(...first) > 0.05 ? first : cross([0, 1, 0], d)), up = cross(d, side); last = side; return Array.from({ length: n }, (_, j) => { const t = (j / n) * TAU; return f(...add(add(q.slice(0, 3), side, q[3] * cos(t)), up, q[3] * sin(t))); }); }); k.s.skin(m, rings.map((r) => r.map(([x, y, z]) => [x, z, -y])), { base: true }); };

// ---- The trumpet, on its side: a long loop of tubing, three valves, a mouthpiece and a wide bell. It rests on the rim of its bell and on its mouthpiece ----

{ const f = walk.at(-0.22, 0, 24, 0), B = "gold #e0ab3a", S = "metal #dfe1e2", rest = (x) => 0.0128 + ((x + 0.345) * 0.0384) / 0.622, P = (list, m = B, e = 10) => tube(f, m, list.map(([x, y, z, r]) => [x, z, y + rest(x), r]), e);
  P([[-0.27, 0, 0.032, 0.0065], [0.13, 0, 0.032, 0.0065], [0.165, 0, 0.026, 0.0065], [0.18, 0, 0, 0.0065], [0.165, 0, -0.028, 0.0065], [0.13, 0, -0.034, 0.0065], [-0.14, 0, -0.034, 0.0065]]);
  P([[-0.14, 0.012, -0.034, 0.0068], [-0.175, 0.012, -0.028, 0.007], [-0.19, 0.012, 0, 0.0074], [-0.175, 0.012, 0.028, 0.0078], [-0.14, 0.012, 0.034, 0.008], [0.1, 0.012, 0.034, 0.0095], [0.19, 0.012, 0.034, 0.014], [0.235, 0.012, 0.034, 0.024], [0.262, 0.012, 0.034, 0.042], [0.275, 0.012, 0.034, 0.061], [0.277, 0.012, 0.034, 0.063], [0.272, 0.012, 0.034, 0.058], [0.24, 0.012, 0.034, 0.02]], B, 24);
  for (const x of [-0.035, -0.008, 0.019]) { P([[x, 0.004, -0.062, 0.0118], [x, 0.004, 0.056, 0.0118]], B, 14); P([[x, 0.004, 0.055, 0.0126], [x, 0.004, 0.062, 0.0126]], S, 14); P([[x, 0.004, 0.06, 0.0035], [x, 0.004, 0.079, 0.0035]], S, 8); P([[x, 0.004, 0.078, 0.009], [x, 0.004, 0.082, 0.009]], "paint #f5f1e6", 12); P([[x, 0.004, -0.07, 0.009], [x, 0.004, -0.061, 0.0126]], S, 12); }
  P([[-0.27, 0, 0.032, 0.0058], [-0.315, 0, 0.032, 0.005], [-0.335, 0, 0.032, 0.0095], [-0.345, 0, 0.032, 0.0128]], S, 14); for (const x of [-0.1, 0.09]) P([[x, 0.004, -0.032, 0.0035], [x, 0.006, 0.032, 0.0035]], S, 6); }

// ---- The camera, upright beside it: a deep grip, the hump of its finder, a long lens with ridges, a screen on its back, and its strap on the ground ----

{ const f = walk.at(0.3, 0.04, -28, 0), K = "paint #1d1e20", G = "dull #2b2c2f", z = 0.05;
  f.box(K, 0, 0, 0.056, 0.138, z - 0.05, z + 0.036); f.box(G, 0.02, -0.056, 0.072, 0.034, z - 0.05, z + 0.03); f.box(K, -0.002, 0.004, 0.066, 0.062, z + 0.034, z + 0.064); f.box(G, 0, 0.004, 0.044, 0.022, z + 0.064, z + 0.07); f.box("glass #3a4752", -0.0295, -0.004, 0.004, 0.062, z - 0.036, z + 0.012); f.box(G, -0.035, 0.004, 0.012, 0.03, z + 0.038, z + 0.058);
  tube(f, "metal #8f9396", [[0.02, -0.052, z + 0.03, 0.009], [0.02, -0.052, z + 0.041, 0.008]], 12); tube(f, K, [[0, 0.05, z + 0.036, 0.015], [0, 0.05, z + 0.048, 0.014]], 14);
  const L = (list, m, n = 24) => tube(f, m, list.map(([u, r]) => [u, 0.006, z - 0.008, r]), n); L([[0.024, 0.037], [0.045, 0.037], [0.046, 0.034], [0.085, 0.035], [0.086, 0.038], [0.112, 0.039]], K); for (const q of [0.052, 0.06, 0.068, 0.076, 0.092, 0.1]) L([[q, 0.0395], [q + 0.004, 0.0395]], G); L([[0.1122, 0.031], [0.1135, 0.024]], "glass #33466a", 20);
  tube(f, G, [[0, 0.071, z + 0.026, 0.005], [-0.01, 0.095, 0.03, 0.006], [-0.05, 0.13, 0.008, 0.008], [-0.13, 0.15, 0.008, 0.009], [-0.21, 0.1, 0.008, 0.009], [-0.22, 0, 0.008, 0.009], [-0.17, -0.09, 0.008, 0.009], [-0.08, -0.12, 0.008, 0.008], [-0.02, -0.095, 0.03, 0.006], [0, -0.071, z + 0.026, 0.005]], 9); }
k.save(out);

// Both close-up files, packed 20 times larger and then marked as 20 times smaller.
if (place) {
  const { soup, ...pictures } = await readGlb(readFileSync(out)), { full, small } = await packNear(moved(soup, { scale: LARGER }), pictures);
  for (const [end, file] of [["", full], ["-small", small]]) {
    const all = gunzipSync(file), long = all.readUInt32LE(0), head = JSON.parse(all.subarray(4, 4 + long).toString()), size = Buffer.alloc(4);
    const text = Buffer.from(JSON.stringify({ ...head, low: head.low.map((v) => v / LARGER), step: head.step / LARGER }));
    size.writeUInt32LE(text.length);
    writeFileSync(join(place, "near", `trumpet-and-camera${end}.bin`), gzipSync(Buffer.concat([size, text, all.subarray(4 + long)]), { level: 9 }));
    console.log(`trumpet-and-camera${end}.bin: ${head.faces} triangles in steps of ${(head.step / LARGER) * 1000} mm`);
  }
}
