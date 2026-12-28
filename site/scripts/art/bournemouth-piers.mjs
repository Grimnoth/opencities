// The piers of Bournemouth and Boscombe, as simple shapes: their decks, posts and railings, and plain blocks for what stands on them.
// Where they stand follows OpenStreetMap, and their heights the Environment Agency's laser scan. The posts, railings and colors are estimates.
// The scene also gets floors on the decks, so people can walk out over the sea. Run this again after npm run new, as often as needed.
// Run with: node site/scripts/art/bournemouth-piers.mjs places/gb/bournemouth-and-poole
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { around } from "./scan-ground.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, ceil, cos, hypot, round, sin } = Math;
const [folder, keep] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json");
const DECK = "paint #a08d74", UNDER = "paint #5d564c", POST = "paint #6d675c", RAIL = "metal #e4e7e6", WHITE = "plaster #eeeeea", GLASS = "glass #46565c", GREEN = "metal #7fa294", GREY = "metal #b9c0c2", BLUE = "paint #2f5f8f", STEEL = "metal #7d8588";

/** A pier from its shore end to its sea end. The model counts from the sea end, because the light version that people see from far away lays whatever is lower than its foot flat on the ground. Every spot is `t` meters out from the shore, `v` meters to the left and `h` meters above the sea. */
function pier(shore, end) {
  const map = around(end, center), [e, n] = map.from(shore).map((d) => -d), long = hypot(e, n), u = [e / long, n / long], side = [-u[1], u[0]], { hills } = read("scene.json"), base = map.land(hills)([0, 0]), s = shape();
  const flat = (t, v) => [(t - long) * u[0] + v * side[0], (t - long) * u[1] + v * side[1]], P = (t, v, h) => { const [x, y] = flat(t, v); return [x, h - base, -y]; };
  const block = (m, t0, t1, v0, v1, h0, h1) => s.skin(m, [h0, h1].map((h) => [[t0, v1], [t0, v0], [t1, v0], [t1, v1]].map(([t, v]) => P(t, v, h))), { base: true });
  /** A slab with any outline, listed as [t, v] with the sea on the right. */
  const slab = (m, ring, h0, h1) => s.skin(m, [h0, h1].map((h) => ring.map(([t, v]) => P(t, v, h))), { base: true });
  const bar = (m, a, b, w, h) => s.bar(m, P(...a), P(...b), w, h);
  const rail = (line, h, m = RAIL) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], k = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 3); for (const up of [0.55, 1.1]) bar(m, [...a, h + up], [...b, h + up], 0.07); for (let j = 0; j <= k; j++) { const t = a[0] + ((b[0] - a[0]) * j) / k, v = a[1] + ((b[1] - a[1]) * j) / k; bar(m, [t, v, h], [t, v, h + 1.1], 0.08); } } };
  /** Rows of posts in the water, with a beam over each row. */
  const posts = (from, to, step, vs, h) => { for (let t = from; t <= to; t += step) { for (const v of vs) bar(POST, [t, v, -2], [t, v, h], 0.5); bar(UNDER, [t, vs[0], h - 0.3], [t, vs.at(-1), h - 0.3], 0.35, 0.6); } };
  /** Where people walk: a line of [t, v] and the height of the deck. */
  const floor = (width, line, h) => [width, ...line.flatMap(([t, v]) => { const [x, y] = flat(t, v); return [round(2 * (x + map.offset[0])), round(2 * (y + map.offset[1])), +(2 * (h - (hills.low ?? 0))).toFixed(1)]; })];
  return { s, P, block, slab, bar, rail, posts, floor, long };
}

function bournemouth() {
  const p = pier([50.7159, -1.87556], [50.7136, -1.87445]), { s, P, block, slab, bar, rail, posts } = p, D = 5.7, END = p.long;
  // The narrow part from the beach, then the wide head with its corners cut off at the sea end.
  const neck = 6, wide = 14, ring = [[136, wide], [136, -wide], [END - 9, -wide], [END, -6], [END, 6], [END - 9, wide]];
  block(DECK, -6, 136, -neck, neck, D - 0.35, D); slab(DECK, ring, D - 0.35, D); slab(UNDER, ring.map(([t, v]) => [t, v * 0.96]), D - 0.9, D - 0.35); block(UNDER, -6, 136, -neck + 0.4, neck - 0.4, D - 0.9, D - 0.35);
  posts(20, 132, 9, [-4.6, 0, 4.6], D - 0.8); posts(140, END - 8, 8, [-13, -6.5, 0, 6.5, 13], D - 0.8);
  // The old landing stage along the east side lies lower.
  block(UNDER, 142, END - 14, wide + 0.4, wide + 5, 2.3, 2.7); posts(143, END - 15, 6, [wide + 1, wide + 4.6], 3.4);
  for (const v of [-1, 1]) rail([[-6, neck * v * 0.98], [136, neck * v * 0.98], [136, wide * v * 0.99], [END - 9, wide * v * 0.99], [END - 0.2, 6 * v]], D); rail([[END - 0.2, -6], [END - 0.2, 6]], D);
  // A covered walkway runs down the middle of the narrow part.
  block(GREEN, 6, 132, -2.2, 2.2, 7.9, 8.1); for (let t = 7; t <= 131; t += 6.2) for (const v of [-1.9, 1.9]) bar(RAIL, [t, v, D], [t, v, 7.9], 0.14);
  // The hall: white walls under a round green roof.
  const [a, b, w] = [150, 184, 9.5], arch = Array.from({ length: 13 }, (_, i) => { const k = (i / 12) * PI; return [-w * cos(k), 10.6 + 3.6 * sin(k)]; });
  block(WHITE, a, b, -w, w, D, 10.6); for (const v of [-1, 1]) block(GLASS, a + 2, b - 2, ...(v < 0 ? [-w - 0.06, -w] : [w, w + 0.06]), 8, 9.8);
  for (let i = 0; i < 12; i++) { const [v0, h0] = arch[i], [v1, h1] = arch[i + 1]; s.quad(GREEN, P(a, v0, h0), P(b, v0, h0), P(b, v1, h1), P(a, v1, h1)); s.tri(WHITE, P(a, 0, 10.6), P(a, v0, h0), P(a, v1, h1)); s.tri(WHITE, P(b, 0, 10.6), P(b, v1, h1), P(b, v0, h0)); }
  block(WHITE, 184, 194, -9.5, 9.5, D, 11.2); block(WHITE, 185, 192, -4.5, 4.5, 11.2, 17.4);
  // The low restaurant behind it ends in a round room.
  block(WHITE, 194, 216, -6.5, 6.5, D, 8.9); block(GREY, 195, 214, -3.4, 3.4, 8.9, 9.7); block(GLASS, 196, 214, -6.56, 6.56, 7, 8.3);
  const disc = (r, h) => Array.from({ length: 28 }, (_, i) => { const k = (-2 * PI * i) / 28; return P(221 + r * cos(k), r * sin(k), h); });
  s.skin(WHITE, [disc(8, D), disc(8, 6.9)], { cap: false }); s.skin(GLASS, [disc(7.9, 6.9), disc(7.9, 8.4)], { cap: false }); s.skin(GREY, [disc(8.5, 8.4), disc(8.4, 8.8), disc(6.6, 9.8), disc(3.6, 10.6), disc(0.8, 11)], { base: true });
  // The tower at the sea end, where people start down a wire to the beach. Its height is an estimate from a photo.
  for (const [t, v] of [[END - 13, -9], [END - 13, -5], [END - 9, -9], [END - 9, -5]]) bar(STEEL, [t, v, D], [t, v, 21.5], 0.3);
  for (let h = 8.5; h < 21; h += 3) block(STEEL, END - 13.2, END - 8.8, -9.2, -4.8, h, h + 0.15); s.skin(WHITE, [[4, 23.6], [2.6, 24.4], [0.4, 24.8]].map(([r, h]) => Array.from({ length: 20 }, (_, i) => { const k = (-2 * PI * i) / 20; return P(END - 11 + r * cos(k), -7 + r * sin(k), h); })), { base: true }); bar(STEEL, [END - 11, -7, 21.5], [END - 11, -7, 23.8], 0.5);
  return { ...p, floors: [p.floor(4, [[-8, -4], [138, -4]], D), p.floor(4, [[-8, 4], [138, 4]], D), p.floor(3.6, [[136, -11.8], [END - 10, -11.8]], D), p.floor(3.6, [[136, 11.8], [END - 10, 11.8]], D), p.floor(12, [[138, 0], [149, 0]], D), p.floor(12, [[230, 0], [END - 1, 0]], D)] };
}

function boscombe() {
  const p = pier([50.71983, -1.84322], [50.71818, -1.84282]), { s, P, block, bar, rail, posts } = p, D = 5.75, END = p.long, W = 4.5;
  block(DECK, 0, 160, -W, W, D - 0.35, D); block(DECK, 160, END, -8, 8, D - 0.35, D); block(UNDER, 0, 160, -W + 0.4, W - 0.4, D - 0.8, D - 0.35); block(UNDER, 160, END, -7.6, 7.6, D - 0.8, D - 0.35);
  posts(22, 156, 9, [-3.6, 3.6], D - 0.7); posts(163, END - 2, 7, [-7, 0, 7], D - 0.7);
  for (const v of [-1, 1]) rail([[14, W * v * 0.98], [160, W * v * 0.98], [160, 7.9 * v], [END - 0.1, 7.9 * v]], D, STEEL); rail([[END - 0.1, -7.9], [END - 0.1, 7.9]], D, STEEL);
  // The entrance: a thin roof on a few posts, with a low building on each side.
  block(WHITE, 3, 14, -9, 9, 10, 10.4); for (const v of [-8, -3.6, 3.6, 8]) bar(WHITE, [8, v, D], [8, v, 10], 0.35); for (const v of [-1, 1]) { const q = v < 0 ? [-15, -5] : [5, 15]; block(WHITE, 4, 12, ...q, D - 0.3, 8.6); block(BLUE, 3.94, 12.06, q[0] + 1, q[1] - 1, 6.4, 7.8); }
  // A roof shaped like a wide V shelters the benches down the middle.
  for (const v of [-1, 1]) { const q = [P(24, 0, 8), P(158, 0, 8), P(158, 2.3 * v, 8.7), P(24, 2.3 * v, 8.7)]; s.quad(GREEN, ...q); s.quad(GREEN, ...[...q].reverse()); }
  for (let t = 26; t <= 157; t += 5.4) bar(STEEL, [t, 0, D], [t, 0, 8], 0.2);
  for (let t = 20; t < 158; t += 18) for (const v of [-4.2, 4.2]) { bar(STEEL, [t, v, D], [t, v, 9.2], 0.12); block(WHITE, t - 0.25, t + 0.25, v - 0.25, v + 0.25, 9.2, 9.6); }
  return { ...p, floors: [p.floor(3.6, [[-2, -2.4], [160, -2.4]], D), p.floor(3.6, [[-2, 2.4], [160, 2.4]], D), p.floor(15, [[160, 0], [END - 0.5, 0]], D)] };
}

const PIERS = [
  { id: "bournemouth-pier", name: "Bournemouth Pier", building: "w74859161", at: [50.7136, -1.87445], replaces: ["w93135487", "w392631156", "w591734701"], draw: bournemouth },
  { id: "boscombe-pier", name: "Boscombe Pier", building: "w25555497", at: [50.71818, -1.84282], replaces: [], draw: boscombe },
];
const dir = keep ?? mkdtempSync(join(tmpdir(), "piers-")), floors = [];
try {
  for (const { draw, ...o } of PIERS) {
    const made = draw(), file = join(dir, `${o.id}.glb`);
    writeFileSync(file, glb(made.s)); floors.push(...made.floors);
    await addLandmark(folder, file, { ...o, by: "MrBigleg", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, LIDAR Composite 1 m (2022), edited by OpenCities", notes: "A simple shape drawn in code by site/scripts/art/bournemouth-piers.mjs. Its place follows OpenStreetMap and its heights the Environment Agency's laser scan. The posts, railings, details and colors are estimates." }, console.log);
  }
  const onDeck = (x, y) => floors.some(([width, ax, ay, , bx, by]) => { const e = bx - ax, n = by - ay, long = hypot(e, n), along = ((x - ax) * e + (y - ay) * n) / long, off = Math.abs((x - ax) * n - (y - ay) * e) / long; return along > -2 && along < long + 2 && off < width + 4; });
  // A small nameless block on the deck, a kiosk under the covered walkway, would stick out through its roof. `gone` keeps its number, so no other building changes its look.
  const scene = read("scene.json"), gone = [...(scene.gone ?? [])], old = new Set(gone); let at = -1;
  scene.buildings = scene.buildings.filter(([id, , x, y]) => { do at++; while (old.has(at)); if (id || !onDeck(x, y)) return true; gone.push(at); return false; });
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...scene, ...(gone.length && { gone: gone.sort((a, b) => a - b) }), floors }));
  // The laser scan took parts of the covered walkway for trees, so none may stand on a deck.
  const bytes = readFileSync(join(folder, "trees.bin")), list = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), kept = [];
  for (let i = 0; i < list.length; i += 3) if (!onDeck(list[i], list[i + 1])) kept.push(list[i], list[i + 1], list[i + 2]);
  if (kept.length < list.length) { writeFileSync(join(folder, "trees.bin"), Buffer.from(Int16Array.from(kept).buffer)); console.log(`Trees taken off the decks: ${(list.length - kept.length) / 3}`); }
} finally { if (!keep) rmSync(dir, { recursive: true }); }
