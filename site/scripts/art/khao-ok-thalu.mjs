// Khao Ok Thalu, the bare limestone rock above Phatthalung. The world's heights blur it to 160 m, so this puts the real rock on the hill.
// Drawn by eye from openly licensed photos on Wikimedia Commons by Peter in s, KOSIN SUKHUM and Dominic Nelson. In meters, y up. Heights here are above the map's zero.
// Run after "npm run new", then run "npm run new" again, so no trees grow through it: node site/scripts/art/khao-ok-thalu.mjs GITHUB_USERNAME
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { abs, both, curve, lighten, max, mesh, noise } from "./sculpt.mjs";
import { glb, shape } from "./tools.mjs";

const by = process.argv[2];
if (!by) throw new Error("Give your GitHub username.");
const AT = [7.6254, 100.09105], folder = new URL("../../../places/th/phatthalung/", import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, folder)));
const FOOT = groundFrom(read("scene.json").hills)(project(read("place.json").center).exact({ lat: AT[0], lon: AT[1] }));

// `u` runs southeast along the rock and `v` southwest, toward the town. Its northwest end is a wall, and its southeast end slopes down like a ramp.
// The rock goes down to LOW, below the lowest ground around its foot, so no side hangs in the air.
const LOW = 40, crest = curve([[-78, 236], [-60, 244], [-28, 247.7], [0, 243], [30, 231], [58, 214], [90, 170], [120, 120]]);
const left = curve([[60, -92], [120, -84], [170, -76], [225, -74], [250, -62]]), right = curve([[60, 146], [110, 118], [150, 92], [190, 72], [215, 60], [250, 40]]), deep = curve([[60, 62], [120, 52], [170, 43], [215, 34], [250, 20]]);
const C = Math.SQRT1_2;
function rock(x, y, z) {
  const u = (x + z) * C, v = (z - x) * C;
  // Upright ribs and grooves in the walls, and broad hollows.
  const rib = abs(noise(u * 0.085, y * 0.006, v * 0.085)) * 7 + abs(noise(u * 0.21 + 9, y * 0.014, v * 0.21)) * 3, lump = noise(u * 0.03 + 3, y * 0.028, v * 0.03) * 6;
  const ends = both(left(y) - u, u - right(y), 30), walls = both(ends, abs(v) - deep(y), 34) + rib - lump - 3;
  return max(both(walls, y - crest(u) - noise(u * 0.06, 1, v * 0.06) * 3, 16), LOW - y) * 0.6;
}
// Bushes hold on to the top and to the ledges. Dark and rust-colored streaks run down the pale stone.
const paint = ([x, y, z], up) => {
  const n = noise(x * 0.13, y * 0.016, z * 0.13), k = noise(x * 0.035 + 7, y * 0.03, z * 0.035);
  return up > 0.62 || (up > 0.34 && k > -0.1) ? (k > 0.25 ? "plain #4d6430" : "plain #3d5428") : n > 0.3 ? "stone #98846c" : n < -0.32 ? "stone #6a6861" : k > 0.25 ? "stone #a39c8d" : "stone #8b867b";
};

const raw = mesh(rock, [-140, LOW - 4, -140, 140, 256, 140], 3.2), light = await lighten({ ...raw, name: "rock", color: Array.from({ length: raw.position.length / 3 }, () => [1, 1, 1]) }, 0.5);
const s = shape(), smooth = new Map(); let top = 0;
for (let i = 0; i < light.index.length; i += 3) {
  const t = [0, 1, 2].map((k) => light.index[i + k] * 3), p = t.map((a) => light.position.slice(a, a + 3)), n = t.map((a) => light.normal.slice(a, a + 3)), mean = (list, k) => (list[0][k] + list[1][k] + list[2][k]) / 3;
  const m = paint([0, 1, 2].map((k) => mean(p, k)), mean(n, 1));
  for (const q of p) top = max(top, q[1]);
  s.tri(m, ...p.map(([x, y, z]) => [x, y - FOOT, z]));
  if (!smooth.has(m)) smooth.set(m, []);
  smooth.get(m).push(...n.flat());
}
const scratch = mkdtempSync(join(tmpdir(), "rock-")), file = join(scratch, "rock.glb");
writeFileSync(file, glb({ sets: s.sets, normals: smooth }));
await addLandmark(fileURLToPath(folder), file, {
  id: "n12066990087", building: "n12066990087", name: "Khao Ok Thalu", by, at: AT, land: true, terrainFit: true, license: "MIT", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/khao-ok-thalu.mjs",
  notes: "The bare rock on top of the hill, about 250 m above the sea, as https://www.phatthalungcity.go.th/travel_top/detail/6/data.html says. Its outline from the southwest, its colors and its bushes are drawn by eye from openly licensed photos on Wikimedia Commons, such as \"Khao Ok Thalu and Phatthalung.JPG\". Its thickness and its exact spot are estimates. The hole that gives it its name isn't drawn yet.",
}, console.log);
rmSync(scratch, { recursive: true });
console.log(`${light.index.length / 3} triangles, top ${top.toFixed(1)} m above the map's zero, which is ${read("scene.json").hills.low} m above the sea. The ground at its middle is ${FOOT.toFixed(1)} m.`);
