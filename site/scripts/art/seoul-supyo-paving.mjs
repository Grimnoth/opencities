// The red paving of Supyo-ro in Seoul, from Jongno to the road beside the Cheonggyecheon stream, with the yellow line along each side.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/seoul-supyo-paving.mjs
// Drawn from two photos that andyszy took there on 2026-12-30. The street's line and width are the map's own. The size of the blocks, about 30 cm, is estimated from the photos. They show the first 60 m or so, and andyszy says that the red goes on to the stream.
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { withPictures } from "./masonry.mjs";
import { glb, shape } from "./tools.mjs";

const by = process.env.BY, folder = "places/kr/seoul";
if (!by) throw new Error("Say whose work this is: BY=your-github-username node --experimental-strip-types site/scripts/art/seoul-supyo-paving.mjs");
const read = (file) => JSON.parse(readFileSync(`${folder}/${file}`, "utf8")), { center } = read("place.json"), scene = read("scene.json"), ground = groundOf(scene.hills);
const KY = 111320, KX = KY * Math.cos((center[0] * Math.PI) / 180), flat = ([lat, lon]) => [(lon - center[1]) * KX, (lat - center[0]) * KY];

// The map's own line of the street, which starts at the middle of Jongno. The paving starts at Jongno's curb and stops at that of Cheonggyecheon-ro.
const [jx, jy] = flat([37.5702, 126.98948]), street = scene.roads.map(([wide, ...p]) => ({ wide, line: Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2] / 2, p[i * 2 + 1] / 2]) })).find(({ wide, line: [a, b] }) => wide === 9 && Math.hypot(a[0] - jx, a[1] - jy) < 6 && b[1] < a[1]);
if (!street) throw new Error("Supyo-ro isn't where it was. Look for it in scene.json again.");
const START = 7, END = 207, WIDE = street.wide / 2, BLOCK = 0.3, TILE = 8 * BLOCK;
/** The point `s` meters down the street and `u` meters to its left, facing south. */
function at(s, u) {
  let from = 0;
  for (let i = 0; ; i++) {
    const [a, b] = [street.line[i], street.line[i + 1]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= from + long || i + 2 === street.line.length) { const d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], t = s - from; return [a[0] + d[0] * t - d[1] * u, a[1] + d[1] * t + d[0] * u]; }
    from += long;
  }
}
// The map stands a model on the builder's ground, in whole decimeters, which can differ from the ground it draws by a few of them.
const [ox, oy] = at((START + END) / 2, 0), foot = Math.round(10 * groundFrom(scene.hills)([ox * 2, oy * 2])) / 10, spot = [center[0] + oy / KY, center[1] + ox / KX];
const put = (s, u, up) => { const [x, y] = at(s, u); return [x - ox, ground(x, -y) - foot + up, oy - y]; };

/** Eight by eight blocks: mottled red concrete with dark joints. */
async function blocks() {
  const N = 512, one = N / 8, data = Buffer.alloc(N * N * 3), hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const edge = Math.min(x % one, one - 1 - (x % one), y % one, one - 1 - (y % one)), tone = 0.93 + 0.14 * hash(Math.floor(x / one), Math.floor(y / one) + 9), speck = hash(x >> 1, (y >> 1) + 500) < 0.16 ? 0.7 : 1, grain = 0.94 + 0.12 * hash(x, y);
    const color = edge < 1.5 ? [82, 48, 44] : [158, 78, 69].map((c) => c * tone * speck * grain);
    color.forEach((c, i) => { data[(y * N + x) * 3 + i] = Math.min(255, Math.round(c)); });
  }
  return sharp(data, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer();
}

const near = shape(), far = shape(), picture = { png: await blocks(), surface: "stone", lit: false, position: [], uv: [] };
/** A strip of the street between two distances from its middle, laid on the ground. */
function strip(from, to, step, u0, u1, parts, up, add) {
  const n = Math.round((to - from) / step);
  for (let i = 0; i < n; i++) for (let k = 0; k < parts; k++) {
    const s = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n], u = [u0 + ((u1 - u0) * k) / parts, u0 + ((u1 - u0) * (k + 1)) / parts];
    const c = [[s[0], u[0]], [s[1], u[0]], [s[1], u[1]], [s[0], u[1]]];
    for (const t of [[0, 1, 2], [0, 2, 3]]) add(t.map((j) => put(...c[j], up)), t.map((j) => c[j]));
  }
}
strip(START, END, 1, -WIDE, WIDE, 9, 0.08, (p, c) => { picture.position.push(...p.flat()); picture.uv.push(...c.flatMap(([s, u]) => [(u + WIDE) / TILE, (s - START) / TILE])); });
// The yellow lines stop where a side street comes in, as meters down the street: on the west side, then on the east.
const OPEN = { [-1]: [58.5, 105], 1: [40, 110] };
for (const side of [-1, 1]) for (const [i, from] of [START, ...OPEN[side].map((s) => s + 4)].entries()) strip(from, OPEN[side][i] ? OPEN[side][i] - 4 : END, 1, side * (WIDE - 0.3) - 0.07, side * (WIDE - 0.3) + 0.07, 1, 0.105, (p) => near.tri("paint #d8a23c", ...p));
strip(START, END, 2.5, -WIDE, WIDE, 4, 0.15, (p) => far.tri("stone #9c5047", ...p));

const file = ".cache/seoul-supyo-paving.glb", plain = ".cache/seoul-supyo-paving-far.glb";
mkdirSync(".cache", { recursive: true });
writeFileSync(file, withPictures(glb(near), [picture])); writeFileSync(plain, glb(far));
try {
  await addLandmark(folder, file, {
    // The paving follows the ground by itself. Without `terrainFit` the builder would bury the light version, as the foot of a building.
    plain, open: true, terrainFit: true, paving: true, building: "w215843535", id: "supyo-ro-paving", name: "Supyo-ro", at: spot, by,
    source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/seoul-supyo-paving.mjs", credit: "andyszy", license: "MIT",
    notes: "The red block paving of the street that runs south from Jongno, and the yellow line along each side. Color and pattern are from the author's own photos, taken there on 2026-12-30. The line and width of the street are the map's. The blocks, about 30 cm, are estimated from the photos. The photos show the first 60 m or so, and the author says that the red goes on to the stream. The white lettering, arrows and speed limit on the paving are left out.",
  }, console.log);
} finally { for (const f of [file, plain]) unlinkSync(f); }

// People stand on the map's own ground, 8 cm below the paving, so their shoes would sink into it. Three strips along the street hold them up. The street also leans sideways, so they lie 1.5 cm lower than the paving, and nobody floats or sinks by more than a few centimeters. A strip reaches 1.8 m from its middle line, so the outer two end at the curbs, where the sidewalk has its own height. Its ends are round, so it stops a little early.
const STRIPS = [-2.7, 0, 2.7], EARLY = 1.3, UNDER = 0.065, paved = read("scene.json");
const pieces = Math.ceil((END - START - 2 * EARLY) / 2), strips = STRIPS.map((u) => [2, ...Array.from({ length: pieces + 1 }, (_, i) => {
  const [x, y] = at(START + EARLY + ((END - START - 2 * EARLY) * i) / pieces, u);
  return [+(x * 2).toFixed(1), +(y * 2).toFixed(1), +((ground(x, -y) + UNDER) * 2).toFixed(2)];
}).flat()]);
/** Whether a strip starts and ends on this street, so it is from an earlier run. */
const mine = (f) => [f.slice(1, 3), f.slice(-3, -1)].every(([x, y], i) => { const [a, b] = at(i ? END - EARLY : START + EARLY, 0); return Math.hypot(x / 2 - a, y / 2 - b) < WIDE; });
writeFileSync(`${folder}/scene.json`, JSON.stringify({ ...paved, floors: [...(paved.floors ?? []).filter((f) => !mine(f)), ...strips] }));
