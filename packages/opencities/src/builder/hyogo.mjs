// Hyogo Prefecture's laser scan from the air, which it shares under CC BY 4.0: how high the land stands every meter, with and without what is on it. Kobe uses it, because PLATEAU has no model of the city.
// To add another town in Hyogo, find its squares in the map of files at https://www.geospatial.jp/ckan/dataset/2010-2018-hyogo-geo-dsm and add them to `FILES`.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { settled } from "./canada.mjs";
import { METERS } from "./geo.mjs";
import { remeasured, toUtm, trusted, withoutTrees } from "./lidarbc.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { filesIn } from "./poland.mjs";
import { fitRoofs } from "./prague.mjs";
import { around, EMPTY, lowered, treesIn } from "./scotland.mjs";

export const HYOGO = { name: "Hyogo Prefecture, 1 m DSM and DEM (2010 to 2018), edited by OpenCities", license: "CC BY 4.0", url: "https://www.geospatial.jp/ckan/dataset/2010-2018-hyogo-geo-dsm" };
/** Where the files of each layer are, and which place a square's own number has in `FILES`. `ground` has buildings and trees taken off, and `top` is the highest thing the laser met. */
const LAYERS = { ground: { set: "148368e9-3312-48bf-96d0-0ec83fc0989e", at: 0 }, top: { set: "00f12151-ef5f-4949-b7c4-0898a7b074be", at: 1 } };
/** The squares of Japan's 1:5,000 map around Kobe, 4 km wide and 3 km high, each with the number of its ground file and of its top file. */
const FILES = {
  "05OF68": ["98e1bc78-92ba-4150-a025-f96d70636e75", "86e38d5a-219a-4c58-99f2-76ab015c86a7"],
  "05OF69": ["44909d5a-b74f-4bb8-a100-575e291d51de", "65225aeb-4dd3-437b-a8be-397f4a23fd2c"],
  "05OF78": ["7d3647fb-c558-4ed2-8d25-25abc60ef406", "614505e5-14c4-4778-950f-0bd909e51754"],
  "05OF79": ["61441db9-2ddf-4fb1-b3fc-c56b927ca88c", "7803d63c-a702-427b-99b4-7c6156496dbd"],
  "05OF88": ["691354ec-bb73-4463-9719-7f751a9db2de", "367b113a-797a-4b40-a7b1-5ffa704e3dab"],
  "05OF89": ["fd4d4be7-59d4-406f-98fa-ce144dcceb8e", "aa871220-fd2c-4513-89c7-63c36b5e4558"],
  "05OF98": ["f6e2d0ea-2b1d-4a84-a342-9f20f13e28e8", "aba2679f-5a13-4531-90e0-17066519054a"],
  "05OF99": ["5155f713-be13-4e3e-a6a1-5cd1e0eccaef", "e2a444e3-ad3f-481c-9547-20eee29765b0"],
  "05OG60": ["da66ec87-28ac-4a58-9b29-e958a9a0cb4d", "4a792cf7-f26d-47f5-bd8c-8ff64ffff08c"],
  "05OG61": ["8bb31706-9102-41f7-b840-fd6cbef6cf10", "f123a069-91b7-4e29-a317-3c3b7ce9dc78"],
  "05OG70": ["44e6eef1-e5e5-4cac-bcbe-1ede677d3b49", "b579c629-5ac8-41cd-bee9-065eaa18d097"],
  "05OG71": ["b09f4821-7d0f-4c4c-a3fa-8cb7c299dcac", "7376c328-c31c-4930-b877-134e74469ff3"],
  "05OG80": ["196bf037-b39a-4c9b-8833-5b739de363e3", "12996d8b-46e6-42a7-aa6b-2a63f89c9e42"],
  "05OG81": ["3d065a11-b5c6-426e-8f4d-fd3ba7ec3ffb", "3ad9141f-b538-49d0-9922-23a6d42db56a"],
  "05OG90": ["3f5a717f-c5ee-426d-a139-b9c9126063e8", "77b00e1e-1f59-4f6c-8d30-fa4428be4fd7"],
  "05PF08": ["ed300dae-466d-41f3-ab96-4c864ae69638", "ab2bf807-52e1-43ca-8865-51a879a1195f"],
  "05PG00": ["feec0a48-739a-4f8b-a373-df579c363d2c", "577b62bc-8f0f-4025-9276-7cd805e67e3d"]
};
/** The heights in a zip. One of the prefecture's files, the ground of 05OF98, is a zip in a zip. */
const textsIn = (zip) => filesIn(zip).flatMap((f) => (/\.zip$/i.test(f.name) ? textsIn(f.read()) : /\.txt$/i.test(f.name) ? [f] : []));
const urlOf = (layer, square) => `https://www.geospatial.jp/ckan/dataset/${LAYERS[layer].set}/resource/${FILES[square][LAYERS[layer].at]}/download/${square.toLowerCase()}.zip`;

/** Japan's plane grid number 5 starts at 36° north and 134° 20' east, and is a little less shrunk than the world's grid, which does the sums here. The scan's text gives meters east, meters north and the height. */
const START = [36, 134 + 1 / 3], SHRINK = 0.9999 / 0.9996, ZERO = toUtm(START[0], -3, 30)[1];
export function toPlane(lat, lon) {
  const [east, north] = toUtm(lat, lon - START[1] - 3, 30);
  return [(east - 500000) * SHRINK, (north - ZERO) * SHRINK];
}

/** Calls `keep` with each line's three numbers, the first two in decimeters and the height in centimeters. A file has three million lines, so it reads them byte by byte. */
export function readLines(b, keep) {
  const three = [0, 0, 0], places = [1, 1, 2];
  let i = 0;
  while (i < b.length) {
    let field = 0;
    while (field < 3 && i < b.length && b[i] !== 10) {
      while (b[i] === 32 || b[i] === 9 || b[i] === 44 || b[i] === 13) i++;
      const down = b[i] === 45;
      if (down) i++;
      let v = 0, left = places[field], dot = false, any = false;
      for (; (b[i] >= 48 && b[i] <= 57) || b[i] === 46; i++) { if (b[i] === 46) { dot = true; continue; } any = true; if (!dot) v = v * 10 + b[i] - 48; else if (left > 0) { v = v * 10 + b[i] - 48; left--; } }
      if (!any) break;
      three[field++] = (down ? -v : v) * 10 ** left;
    }
    if (field === 3) keep(three[0], three[1], three[2]);
    while (i < b.length && b[i] !== 10) i++;
    i++;
  }
}

/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest. The grid is kept on disk. `moved` is how many meters east and north the map lies from the scan. */
export async function heights(layer, center, half, moved = [0, 0]) {
  const n = half * 2, file = join(cacheDir, `hyogo-${createHash("sha256").update(JSON.stringify([layer, center, half, moved])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  const out = new Int16Array(n * n).fill(EMPTY), kx = METERS * Math.cos((center[0] * Math.PI) / 180), STEP = 100, W = Math.ceil(n / STEP) + 1;
  // The two grids are turned against each other, but hardly curved over 100 m, so only every 100 m is worked out in full.
  const knots = Array.from({ length: W * W }, (_, k) => toPlane(center[0] + (half - Math.floor(k / W) * STEP - 0.5 - moved[1]) / METERS, center[1] + ((k % W) * STEP + 0.5 - half - moved[0]) / kx));
  const WIDE = 2000, HIGH = 1500;
  for (const square of Object.keys(FILES)) for (const { read } of textsIn(await getBytes(urlOf(layer, square), { timeout: 300_000, tries: 6 }))) {
    // Each file holds a quarter of the square, and says nothing where there is only sea.
    const up = new Int16Array(WIDE * HIGH).fill(EMPTY);
    let west = null, north = null;
    readLines(read(), (e, m, z) => {
      if (west === null) { west = Math.floor(e / 10 / WIDE) * WIDE; north = Math.ceil(m / 10 / HIGH) * HIGH; }
      const x = Math.floor(e / 10) - west, y = north - Math.ceil(m / 10);
      if (x >= 0 && y >= 0 && x < WIDE && y < HIGH && z > -2000 && z < 200000) up[y * WIDE + x] = Math.round(z / 10);
    });
    if (west === null) continue;
    for (let j = 0; j + 1 < W; j++) for (let i = 0; i + 1 < W; i++) {
      const [a, b, c, d] = [j * W + i, j * W + i + 1, (j + 1) * W + i, (j + 1) * W + i + 1].map((q) => knots[q]), es = [a, b, c, d].map((q) => q[0]), ns = [a, b, c, d].map((q) => q[1]);
      if (Math.max(...es) < west || Math.min(...es) > west + WIDE || Math.min(...ns) > north || Math.max(...ns) < north - HIGH) continue;
      for (let r = j * STEP; r < Math.min(n, (j + 1) * STEP); r++) for (let q = i * STEP; q < Math.min(n, (i + 1) * STEP); q++) {
        const u = q / STEP - i, v = r / STEP - j, on = (m) => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (c[m] * (1 - u) + d[m] * u) * v, x = Math.floor(on(0) - west), y = Math.floor(north - on(1));
        if (x >= 0 && y >= 0 && x < WIDE && y < HIGH && up[y * WIDE + x] !== EMPTY) out[r * n + q] = up[y * WIDE + x];
      }
    }
  }
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(out.buffer));
  return { up: out, n, half };
}

/** The bare ground, roofs and trees of one town, for `ground`, `roofs` and `trees.read` in its file. `moved` is how many meters east and north OpenStreetMap lies there from the scan. */
export function hyogo({ moved = [0, 0] } = {}) {
  const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
  const ground = (center, half) => once(`ground ${center} ${half}`, () => heights("ground", center, half, moved));
  /** What stands above the ground, in decimeters. */
  const above = (center, half) => once(`above ${center} ${half}`, async () => {
    const low = (await ground(center, half)).up, { up, n } = await heights("top", center, half, moved);
    // Written over the grid it no longer needs, because a map this wide has 135 million spots.
    for (let k = 0; k < up.length; k++) up[k] = up[k] === EMPTY || low[k] === EMPTY ? EMPTY : Math.max(0, up[k] - low[k]);
    return { up, n, half };
  });
  return {
    above,
    async ground(box, say = () => {}) {
      say("Reading bare ground from Hyogo's laser scan...");
      const { center, half } = around(box), { up, n } = await ground(center, half), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
      return (lat, lon, world) => {
        const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS), seen = [];
        for (let j = r - 2; j <= r + 2; j += 2) for (let i = c - 2; i <= c + 2; i += 2) if (i >= 0 && j >= 0 && i < n && j < n && up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
        // It has nothing out at sea.
        return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : world < 20 ? null : undefined;
      };
    },
    /** The scan has no colors, so roofs keep the ones of the city's style. */
    async roofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
      say("Reading roofs from Hyogo's laser scan...");
      const grid = { ...(await above(center, around(box).half)), center };
      remeasured(drawn, grid);
      const back = trusted(buildings, grid), fitted = lowered(buildings, fitRoofs(buildings, { ...grid, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true }));
      back(fitted.sections);
      return { ...fitted, sections: withoutTrees(fitted.sections, buildings, grid) };
    },
    settled: async (pieces, box, center) => settled(pieces, await above(center, around(box).half), center),
    trees: (options) => async (box) => { const { center, half } = around(box); return treesIn(await above(center, half), center, options); },
  };
}
