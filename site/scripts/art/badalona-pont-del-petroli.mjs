// The Pont del Petroli in Badalona, a pier of 1965 where tankers unloaded, and a walk out over the sea since 2009: its deck, slanted piles, railings and the round platform that replaced the old one in October 2026.
// Where it stands follows OpenStreetMap. The width of the deck, the size of the platform, of its hole and its eleven piles follow Àrea Badalona and El Nacional, and the deck's height the laser scan of the ICGC. The platform is a recent design, so it stays a plain ring. The beams, railings and gate were drawn by eye from openly licensed photos on Wikimedia Commons, from before the works.
// The scene also gets a floor on the deck, so people can walk out over the sea. Run this again after npm run new, as often as needed.
// Run with: node site/scripts/art/badalona-pont-del-petroli.mjs places/es/badalona
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { around } from "./scan-ground.mjs";
import { glb, shape } from "./tools.mjs";

const { ceil, hypot, round } = Math;
const [folder, keep] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json");
const SHORE = [41.4413434, 2.2465376], END = [41.4401745, 2.2489684];
const WOOD = "paint #8a6a50", CONCRETE = "concrete #b9b5aa", PILE = "metal #6f5a4c", RAIL = "metal #8d7f70", DARK = "metal #5a5149";
/** The deck's height over the sea, half its width, and how far apart its rows of piles stand, in meters. */
const D = 6.3, W = 1.6, ROW = 15;

// The model counts from the sea end, because the light version that people see from far away lays whatever is lower than its foot flat on the ground. Every spot is `t` meters out from the shore, `v` meters to the left and `h` meters above the sea.
const map = around(END, center), [e, n] = map.from(SHORE).map((d) => -d), LONG = hypot(e, n), u = [e / LONG, n / LONG], side = [-u[1], u[0]], { hills } = read("scene.json"), base = map.land(hills)([0, 0]), s = shape();
const flat = (t, v) => [(t - LONG) * u[0] + v * side[0], (t - LONG) * u[1] + v * side[1]], P = (t, v, h) => { const [x, y] = flat(t, v); return [x, h - base, -y]; };
const block = (m, t0, t1, v0, v1, h0, h1) => s.skin(m, [h0, h1].map((h) => [[t0, v1], [t0, v0], [t1, v0], [t1, v1]].map(([t, v]) => P(t, v, h))), { base: true });
const bar = (m, a, b, w, h) => s.bar(m, P(...a), P(...b), w, h);
/** The platform is a ring, 13 m across with a hole of 4.2 m. */
const R = 6.5, HOLE = 2.1, MID = LONG - R, HEAD = MID - Math.sqrt(R * R - W * W) + 0.05, PARTS = 32;
const on = (r, k) => { const a = (k / PARTS) * 2 * Math.PI; return [MID - r * Math.cos(a), r * Math.sin(a)]; };

// Planks between two edges of concrete, on two beams.
block(CONCRETE, 0, HEAD, -W, W, D - 0.2, D - 0.03);
block(WOOD, 0, HEAD, -W + 0.32, W - 0.32, D - 0.05, D + 0.02);
for (const v of [-0.85, 0.85]) block(CONCRETE, 0, HEAD, v - 0.25, v + 0.25, D - 1.05, D - 0.2);
// Every row is a crosshead on two piles that lean apart along the pier. Two of the rows have four.
for (let i = 1, t = ROW / 2; t < HEAD - 4; i++, t += ROW) {
  block(CONCRETE, t - 0.6, t + 0.6, -W, W, D - 1.75, D - 1.05);
  const leans = i === 6 || i === 11 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[-1, -1], [1, 1]];
  for (const [along, across] of leans) bar(PILE, [t + along * 0.4, across * 1.1, D - 1.7], [t + along * 2, across * 1.35, -2.5], 0.39);
}
// The platform, narrower at its foot, so the waves slide off it.
const ring = (m, levels) => { for (let k = 0; k < PARTS; k++) s.skin(m, levels.map(([inner, outer, h]) => [on(inner, k), on(inner, k + 1), on(outer, k + 1), on(outer, k)].map(([t, v]) => P(t, v, h))), { base: true }); };
ring(CONCRETE, [[HOLE + 0.7, R - 1, D - 1.1], [HOLE, R, D - 0.35], [HOLE, R, D - 0.03]]); ring(WOOD, [[HOLE + 0.3, R - 0.3, D - 0.05], [HOLE + 0.3, R - 0.3, D + 0.02]]);
for (let i = 0; i < 11; i++) { const [t, v] = on(4.3, ((i + 0.5) / 11) * PARTS); bar(PILE, [t, v, D - 1], [t, v, -2.5], 0.8); }

/** A railing along one edge. Its posts lean out and then back in under a round handrail, with thin wires between them. `out` points away from the deck. */
function rail(a, b, out) {
  const count = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 2.5), at = (k, far, h) => [a[0] + (b[0] - a[0]) * k + out[0] * far, a[1] + (b[1] - a[1]) * k + out[1] * far, D + h];
  for (let i = 0; i <= count; i++) { const k = i / count; bar(RAIL, at(k, -0.1, 0), at(k, 0.02, 0.8), 0.08, 0.05); bar(RAIL, at(k, 0.02, 0.8), at(k, -0.14, 1.1), 0.08, 0.05); }
  bar(RAIL, at(0, -0.16, 1.12), at(1, -0.16, 1.12), 0.09);
  for (const [h, far] of [[0.2, -0.07], [0.4, -0.04], [0.6, -0.01], [0.8, 0.02]]) bar(DARK, at(0, far, h), at(1, far, h), 0.02);
}
for (const v of [-1, 1]) {
  rail([0, v * W], [HEAD, v * W], [0, v]);
  // The gate that closes the pier when the sea is rough: an open frame, wider than the deck.
  bar(DARK, [38, v * W * 0.98, D], [38, v * W * 0.98, D + 2.5], 0.12);
}
// Around the ring, open where the deck comes in, and around its hole.
for (let k = 0; k < PARTS; k++) {
  const out = (r) => { const [t, v] = on(1, k + 0.5); return [(t - MID) * r, v * r]; };
  if (k > 0 && k < PARTS - 1) rail(on(R - 0.05, k), on(R - 0.05, k + 1), out(1));
  if (k % 4 === 0) rail(on(HOLE + 0.05, k), on(HOLE + 0.05, k + 4), out(-1));
}
bar(DARK, [38, -2.3, D + 2.5], [38, 2.3, D + 2.5], 0.14); bar(DARK, [38, -2.3, D + 2.2], [38, 2.3, D + 2.2], 0.08);
const floor = (width, line) => [width, ...line.flatMap(([t, v]) => { const [x, y] = flat(t, v); return [round(2 * (x + map.offset[0])), round(2 * (y + map.offset[1])), +(2 * (D - (hills?.low ?? 0))).toFixed(1)]; })];
// Railings of a model stop nobody, so whoever walks straight on crosses the hole instead of falling into the sea.
const floors = [floor(3, [[-3, 0], [HEAD + 1, 0]]), floor(3, [[MID - HOLE - 1, 0], [MID + HOLE + 1, 0]]), floor(2 * (R - 4.3), Array.from({ length: 25 }, (_, i) => on(4.3, (i / 24) * PARTS)))], dir = keep ?? mkdtempSync(join(tmpdir(), "petroli-"));
try {
  const file = join(dir, "pont-del-petroli.glb");
  writeFileSync(file, glb(s));
  await addLandmark(folder, file, { id: "pont-del-petroli", name: "Pont del Petroli", building: "w27633216", at: END, replaces: [], open: true, by: "xaviviro", source: "https://areabadalona.com/diario/2026/10/07/el-pont-del-petroli-entra-en-la-fase-final-de-reconstruccio-amb-la-instal%C2%B7lacio-de-la-nova-plataforma/", license: "MIT", credit: "OpenCities, drawn in code from published measurements", notes: "A simple shape drawn in code by site/scripts/art/badalona-pont-del-petroli.mjs. Its place follows OpenStreetMap, its size the published figures and its height the ICGC's laser scan. The round platform was put in place in October 2026, and the pier is expected to open again in February 2027. The beams, railings, gate and colors were estimated from photos taken before the works." }, console.log);
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...read("scene.json"), floors }));
} finally { if (!keep) rmSync(dir, { recursive: true }); }
