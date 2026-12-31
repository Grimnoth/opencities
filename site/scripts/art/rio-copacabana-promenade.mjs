// The seafront promenade of Copacabana and Leme in Rio de Janeiro, with its black and white stone waves.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/rio-copacabana-promenade.mjs
// The waves are drawn from openly licensed photos on Wikimedia Commons, listed in places/br/rio-de-janeiro/SOURCES.md. Nothing is copied from them.
// The promenade follows the map's own line of Avenida Atlântica, on the side of the sea, and is as wide as the sidewalk that people see there when they roam.
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { withPictures } from "./masonry.mjs";
import { glb, shape } from "./tools.mjs";

const by = process.env.BY, folder = "places/br/rio-de-janeiro";
if (!by) throw new Error("Say whose work this is: BY=your-github-username node --experimental-strip-types site/scripts/art/rio-copacabana-promenade.mjs");
const read = (file) => JSON.parse(readFileSync(`${folder}/${file}`, "utf8")), placed = readFileSync(`${folder}/place.json`, "utf8"), { center } = JSON.parse(placed), scene = read("scene.json"), ground = groundOf(scene.hills);
// The map stands a model on the builder's ground, in whole decimeters, which can differ from the ground it draws by a few of them.
const builder = groundFrom(scene.hills), footOf = (x, y) => Math.round(10 * builder([x * 2, y * 2])) / 10;
const KY = 111320, KX = KY * Math.cos((center[0] * Math.PI) / 180), dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// The carriageway beside the sea, from the fort of Copacabana to Leme, as the ends of its pieces on the map.
const ENDS = [[429.5, -4708.5], [342.5, -4308], [867.5, -3113], [1943.5, -2393.5], [1992.5, -2368.5], [2696.5, -2072.5], [2835, -2051]];
const roads = scene.roads.map(([wide, ...p]) => ({ wide, line: Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2] / 2, p[i * 2 + 1] / 2]) })), line = [];
for (let i = 0; i + 1 < ENDS.length; i++) {
  const road = roads.find((r) => dist(r.line[0], ENDS[i]) < 3 && dist(r.line.at(-1), ENDS[i + 1]) < 3);
  if (!road) throw new Error(`Avenida Atlântica isn't where it was near ${ENDS[i]}. Look for it in scene.json again.`);
  for (const p of road.line) if (!line.length || dist(line.at(-1).p, p) > 0.5) line.push({ p, half: road.wide / 2 });
}
let long = 0;
line.forEach((q, i) => { if (i) long += dist(line[i - 1].p, q.p); q.s = long; });
/** The direction to the sea at each corner, so the paving bends without gaps. It reaches as far as the curb of both pieces. */
const seaward = (a, b) => { const l = dist(a.p, b.p); return [(b.p[1] - a.p[1]) / l, -(b.p[0] - a.p[0]) / l]; };
line.forEach((q, i) => {
  const a = seaward(line[Math.max(0, i - 1)], line[Math.max(1, i)]), b = seaward(line[Math.min(line.length - 2, i)], line[Math.min(line.length - 1, i + 1)]), l = Math.hypot(a[0] + b[0], a[1] + b[1]), u = [(a[0] + b[0]) / l, (a[1] + b[1]) / l], bend = u[0] * a[0] + u[1] * a[1];
  q.n = [u[0] / bend, u[1] / bend];
});
const WAVE = 6, PAIR = WAVE / 2, CURB = 0.15, WIDE = 7.35, UP = 0.24, mix = (a, b, t) => a + (b - a) * t;
/** The point `s` meters along the avenue and `u` meters toward the sea from its curb. */
function at(s, u) {
  const i = Math.max(1, line.findIndex((q) => q.s >= s - 1e-6)), a = line[i - 1], b = line[i], t = (s - a.s) / (b.s - a.s), across = mix(a.half, b.half, t) + u;
  return [mix(a.p[0] + a.n[0] * across, b.p[0] + b.n[0] * across, t), mix(a.p[1] + a.n[1] * across, b.p[1] + b.n[1] * across, t)];
}

/** One wave, 6 m long, and one pair of bands, 3 m across: small stones, about 9 cm, black and white. Each edge is close to half circles that face up and down in turn, so one band's crest meets the next one's trough. */
async function waves() {
  const W = 1024, H = 512, ROWS = 32, COLS = 64, data = Buffer.alloc(W * H * 3), hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }, wrap = (v, n) => ((v % n) + n) % n;
  const K = 2, HIGH = 1.6, white = (x, y) => wrap(y - ((HIGH / PAIR) * H * Math.tanh(K * Math.sin((x / W) * 2 * Math.PI))) / Math.tanh(K), H) < H / 2;
  // Every stone has its own middle, a little out of line, and takes the color of the band that its middle is in.
  const stone = (c, r) => { const i = wrap(c, COLS), j = wrap(r, ROWS), x = ((c + 0.5 + (r % 2 ? 0.25 : -0.25) + 0.5 * (hash(i, j) - 0.5)) * W) / COLS, y = ((r + 0.5 + 0.5 * (hash(i + 90, j) - 0.5)) * H) / ROWS; return { x, y, i, j }; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = Math.floor((x * COLS) / W), r = Math.floor((y * ROWS) / H);
    let best, one = Infinity, two = Infinity;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const s = stone(c + dc, r + dr), d = Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) * 0.7 + Math.hypot(s.x - x, s.y - y) * 0.3; if (d < one) { two = one; one = d; best = s; } else if (d < two) two = d; }
    // The edge between the bands is cut clean, as the masons do.
    const light = white(x, y), tone = 0.9 + 0.2 * hash(best.i + 7, best.j + 31), joint = two - one < 1.5, color = light ? (joint ? [176, 168, 150] : [222, 216, 202]) : joint ? [96, 94, 90] : [62, 64, 68];
    color.forEach((v, k) => { data[(y * W + x) * 3 + k] = Math.min(255, Math.round(v * (joint ? 1 : tone))); });
  }
  return sharp(data, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
}

const png = await waves(), PIECES = 8, each = long / PIECES, file = ".cache/rio-copacabana.glb", plain = ".cache/rio-copacabana-far.glb";
mkdirSync(".cache", { recursive: true });
try {
  // The detail of a model loads near its middle, so 4 km of paving are eight models.
  for (let k = 0; k < PIECES; k++) {
    const from = k * each, to = from + each, [ox, oy] = at((from + to) / 2, WIDE / 2), foot = footOf(ox, oy), near = shape(), far = shape(), picture = { png, surface: "stone", lit: false, position: [], uv: [] };
    const put = (s, u, up) => { const [x, y] = at(s, u); return [x - ox, ground(x, -y) - foot + up, oy - y]; };
    const strip = (step, u, parts, up, add) => {
      const n = Math.ceil((to - from) / step);
      for (let i = 0; i < n; i++) for (let j = 0; j < parts; j++) {
        const s = [mix(from, to, i / n), mix(from, to, (i + 1) / n)], v = [mix(u[0], u[1], j / parts), mix(u[0], u[1], (j + 1) / parts)], h = [mix(up[0], up[1], j / parts), mix(up[0], up[1], (j + 1) / parts)], c = [[s[0], v[1], h[1]], [s[1], v[1], h[1]], [s[1], v[0], h[0]], [s[0], v[0], h[0]]];
        for (const t of [[0, 1, 2], [0, 2, 3]]) add(t.map((q) => put(...c[q])), t.map((q) => c[q]));
      }
    };
    strip(2, [CURB, WIDE], 4, [UP, UP], (p, c) => { picture.position.push(...p.flat()); picture.uv.push(...c.flatMap(([s, u]) => [s / WAVE, u / PAIR])); });
    // A pale curb beside the road, and an edge down into the sand.
    const pale = (p) => near.tri("stone #c9c1b0", ...p);
    strip(2, [0, CURB], 1, [UP, UP], pale); strip(2, [-0.02, 0], 1, [-0.05, UP], pale); strip(2, [WIDE, WIDE + 0.15], 1, [UP, UP], pale); strip(2, [WIDE + 0.15, WIDE + 0.17], 1, [UP, -0.3], pale);
    strip(12, [0, WIDE + 0.15], 1, [0.3, 0.3], (p) => far.tri("stone #a09d96", ...p));
    writeFileSync(file, withPictures(glb(near), [picture])); writeFileSync(plain, glb(far));
    await addLandmark(folder, file, {
      // The paving follows the ground by itself. Without `terrainFit` the builder would bury the light version, as the foot of a building.
      plain, open: true, partly: true, terrainFit: true, building: "w42292908", id: `copacabana-promenade-${k + 1}`, name: "Copacabana Promenade", at: [center[0] + oy / KY, center[1] + ox / KX], by,
      source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/rio-copacabana-promenade.mjs", credit: by, license: "MIT",
      notes: `Part ${k + 1} of ${PIECES} of the seafront promenade, from Copacabana to Leme. The shape of the black and white waves is from openly licensed photos on Wikimedia Commons. Their size, 6 m from crest to crest, is estimated from a cycle lane, palm trees and the width of the promenade in the photos. The promenade follows the map's line of the avenue. Its width is that of the sidewalk that the viewer draws, 7 m, and the city's aerial photo shows about the same. The cycle lane, kiosks and lifeguard posts are left out.`,
    }, console.log);
  }
} finally { for (const f of [file, plain]) unlinkSync(f); }

// People stand on the paving instead of sinking into it. Three strips hold them up, each 3.6 m wide, and stay inside the promenade.
const FLOORS = [1.95, 3.7, 5.4], paved = read("scene.json"), height = (s, u) => { const [x, y] = at(s, u); return [x, y, ground(x, -y) + UP - 0.01]; };
const strips = FLOORS.map((u) => {
  // A spot every 2 m, without those that a straight line between their neighbors replaces.
  const all = Array.from({ length: Math.floor((long - 4) / 2) + 1 }, (_, i) => height(2 + i * 2, u)), keep = [0];
  for (let a = 0; a < all.length - 1; ) {
    let b = a + 1;
    const fits = (e) => { for (let i = a + 1; i < e; i++) { const t = (i - a) / (e - a); if (Math.abs(mix(all[a][2], all[e][2], t) - all[i][2]) > 0.015 || Math.hypot(mix(all[a][0], all[e][0], t) - all[i][0], mix(all[a][1], all[e][1], t) - all[i][1]) > 0.1) return false; } return true; };
    while (b + 1 < all.length && b - a < 30 && fits(b + 1)) b++;
    keep.push(a = b);
  }
  return [2, ...keep.flatMap((i) => [+(all[i][0] * 2).toFixed(1), +(all[i][1] * 2).toFixed(1), +(all[i][2] * 2).toFixed(2)])];
});
/** Whether a strip starts and ends where these do, so it is from an earlier run. */
const mine = (f) => [f.slice(1, 3), f.slice(-3, -1)].every(([x, y], i) => dist([x / 2, y / 2], at(i ? long - 3 : 2, WIDE / 2)) < 6);
writeFileSync(`${folder}/scene.json`, JSON.stringify({ ...paved, floors: [...(paved.floors ?? []).filter((f) => !mine(f)), ...strips] }));
// The landmark command lays place.json out anew, so this puts it back as it was, with one more source.
const url = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/rio-copacabana-promenade.mjs";
writeFileSync(`${folder}/place.json`, placed.includes(url) ? placed : placed.replace(/\n {2}\]\n\}\s*$/, `,\n    ${JSON.stringify({ name: by, license: "MIT", url, used: "Shape of the Copacabana Promenade" })}\n  ]\n}\n`));
