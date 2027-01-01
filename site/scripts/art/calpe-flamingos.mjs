// The flamingos of Las Salinas in Calpe, drawn in code and put on the map.
// The town lists the greater flamingo among the lagoon's most frequent birds (https://calpe.es/en/discover-calpe/birdwatching/las-salinas), and a visitor counted dozens in July 2020 (https://www.valenciabonita.es/2020/07/07/las-salinas-de-calpe/).
// They stand in the water in front of the three viewpoints for birds that OpenStreetMap has around the lagoon. How many stand at each one, and how, is estimated.
// Run with: node site/scripts/art/calpe-flamingos.mjs. Run it again after the map's ground changes.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cross, glb, plus, shape, sub, unit } from "./tools.mjs";

const { PI, cos, sin } = Math, folder = new URL("../../../places/es/calpe/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const AT = [38.6457, 0.0669], KY = 111320, KX = KY * cos((AT[0] * PI) / 180), { to } = project(read("place.json").center), up = groundFrom(read("scene.json").hills);
/** The viewpoints in OpenStreetMap: where people stand, which way they look in degrees, how far away the birds are, and how many. */
const GROUPS = [
  { from: [38.64688, 0.06684], look: 169, far: 48, wide: 17, many: 22 }, // node 9447440692
  { from: [38.64594, 0.06875], look: 248, far: 70, wide: 15, many: 16 }, // node 9458387276
  { from: [38.64491, 0.06462], look: 174, far: 55, wide: 13, many: 14 }, // node 9448171540
];
const PALE = "paint #f3d3cd", BLUSH = "paint #efbdb9", CORAL = "paint #e2697c", LEG = "paint #dc8794", BILL = "paint #efb6b4", DARK = "paint #2b2728", YOUNG = "paint #cfc6bd";

/** Random numbers that are the same on every run. */
let seed = 11;
const roll = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((b - a) * (seed % 100000)) / 100000; };
const s = shape();

/** One bird, about 1.4 m tall when it looks up. Its own axes are ahead, up and to its right. */
function flamingo([x, y], how, size, turn, young) {
  const c = cos(turn), d = sin(turn), base = up(to({ lat: AT[0] + y / KY, lon: AT[1] + x / KX })) - zero, at = ([a, h, r]) => [x + (a * c + r * d) * size, base + h * size, -(y + (a * d - r * c) * size)];
  /** A round limb along a line of [ahead, up, radius, to the right]. `flat` squeezes it from side to side. */
  const limb = (m, line, n = 6, flat = 1) => {
    const p = line.map(([a, h, , r = 0]) => [a, h, r]);
    s.skin(m, p.map((q, i) => {
      const way = unit(sub(p[Math.min(i + 1, p.length - 1)], p[Math.max(i - 1, 0)])), over = unit(cross(way, [0, 0, 1])), side = cross(way, over), r = line[i][2];
      return Array.from({ length: n }, (_, k) => { const a = (k / n) * 2 * PI; return at(plus(plus(q, over, r * cos(a)), side, r * flat * sin(a))); });
    }), { base: true });
  };
  const body = young ? YOUNG : roll() < 0.4 ? BLUSH : PALE, neck = young ? YOUNG : PALE;
  limb(body, [[-0.36, 0.79, 0.012], [-0.27, 0.83, 0.06], [-0.13, 0.88, 0.125], [0.03, 0.9, 0.15], [0.15, 0.9, 0.12], [0.24, 0.92, 0.055]], 8, 0.85);
  // The folded wings show their coral feathers along the lower edge.
  for (const r of [-1, 1]) limb(young ? YOUNG : CORAL, [[-0.31, 0.79, 0.012, r * 0.03], [-0.16, 0.82, 0.045, r * 0.085], [0.02, 0.84, 0.05, r * 0.105], [0.12, 0.87, 0.015, r * 0.09]], 5);
  const leg = (r, step) => { limb(young ? YOUNG : LEG, [[0, 0.8, 0.02, r], [-0.02 + step * 0.4, 0.44, 0.013, r], [step, -0.25, 0.011, r]], 4); };
  /** The head, with the bent bill and its black tip. `down` tips it forward. */
  const head = ([a, h], down) => {
    const q = (u, v) => [a + u * cos(down) + v * sin(down), h - u * sin(down) + v * cos(down)], one = (list, m, n) => limb(m, list.map(([u, v, r]) => [...q(u, v), r]), n);
    one([[-0.045, 0, 0.015], [-0.01, 0.005, 0.043], [0.035, 0, 0.036], [0.06, -0.005, 0.02]], neck, 6);
    one([[0.05, -0.004, 0.024], [0.1, -0.012, 0.024], [0.125, -0.03, 0.021]], young ? YOUNG : BILL, 5);
    one([[0.122, -0.027, 0.0215], [0.14, -0.06, 0.017], [0.138, -0.09, 0.005]], DARK, 5);
  };
  if (how === "feeds") { leg(-0.05, 0.06); leg(0.05, -0.08); limb(neck, [[0.2, 0.92, 0.05], [0.33, 0.9, 0.038], [0.42, 0.76, 0.032], [0.43, 0.52, 0.029], [0.37, 0.28, 0.027], [0.32, 0.13, 0.026]], 6); head([0.3, 0.09], 2.3); }
  else if (how === "rests") { leg(0.02, 0.01); limb(neck, [[0.2, 0.93, 0.05], [0.3, 1, 0.038], [0.27, 1.1, 0.033], [0.15, 1.12, 0.03], [0.04, 1.07, 0.028]], 6); head([0.02, 1.05], PI - 0.5); }
  else { leg(-0.05, how === "walks" ? 0.16 : 0.01); leg(0.05, how === "walks" ? -0.14 : -0.02); limb(neck, [[0.2, 0.92, 0.05], [0.3, 0.98, 0.038], [0.31, 1.08, 0.032], [0.25, 1.2, 0.029], [0.24, 1.31, 0.027], [0.28, 1.39, 0.026]], 6); head([0.31, 1.41], 0.1); }
}

const zero = up(to({ lat: AT[0], lon: AT[1] })), birds = [];
for (const { from, look, far, wide, many } of GROUPS) {
  const a = (look * PI) / 180, middle = [(from[1] - AT[1]) * KX + far * sin(a), (from[0] - AT[0]) * KY + far * cos(a)], facing = roll(0, 2 * PI);
  for (let n = 0, tries = 0; n < many && tries < 4000; tries++) {
    // Loosely together, denser toward the middle.
    const b = roll(0, 2 * PI), r = wide * roll() ** 0.75, q = [middle[0] + r * cos(b) * 1.3, middle[1] + r * sin(b) * 0.8];
    if (birds.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < 1.1)) continue;
    birds.push(q); n++;
    const k = roll();
    flamingo(q, k < 0.45 ? "feeds" : k < 0.62 ? "rests" : k < 0.78 ? "walks" : "looks", roll(0.92, 1.08), facing + roll(-1, 1) * (roll() < 0.25 ? 3 : 0.9), roll() < 0.12);
  }
}

const dir = mkdtempSync(join(tmpdir(), "flamingos-")), file = join(dir, "flamingos.glb");
try {
  writeFileSync(file, glb(s));
  await addLandmark(folder, file, {
    id: "flamingos", name: "Flamingos of Las Salinas", building: "n9447440692", at: AT, open: true, by: "journeysbyjoke", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/calpe-flamingos.mjs", license: "ODbL-1.0", credit: "OpenCities, with viewpoints from OpenStreetMap contributors",
    notes: `Drawn in code by site/scripts/art/calpe-flamingos.mjs. The town lists the flamingo among the most frequent birds of the lagoon. The ${birds.length} birds stand in front of the three bird viewpoints in OpenStreetMap. Their number, spots and poses are estimated.`,
  }, console.log);
} finally { rmSync(dir, { recursive: true }); }
