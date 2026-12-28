// Hauptstraße 18 and 20 in Dillenburg: two timber-framed houses with one long front of grey-green beams on pale plaster, painted carvings, round-headed ground floor windows and two rows of dormers.
// Their walls, roofs and heights are from Hesse's survey office (LoD2). The front's timbering, windows, doors, shop front, dormers and lamp are drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/dillenburg-timber-houses.mjs haus20.glb 0 haus20
import { readFileSync, writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const key = process.argv[4] ?? "haus20", { parts } = JSON.parse(readFileSync(new URL("dillenburg.json", import.meta.url), "utf8"))[key], t = survey(Number(process.argv[3] ?? 0)), { abs, atan2, PI } = Math;
const PLASTER = "paint #e6e2d6", BEAM = "paint #59614f", FOOT = "stone #9b8a68", ROOF = "slate #45464b", WOOD = "wood #3f2b23", GREEN = "paint #3f5c49", RED = "paint #a8503a", TEAL = "paint #5f8d77";
const style = { trim: BEAM, wide: 0.1, bars: [2, 3], frame: WOOD };
const door = (x) => [x, 1.15, 0.25, 3.15, { arch: "flat", trim: BEAM, wide: 0.14, glass: "wood #4a2f25", frame: WOOD, bars: [2, 3], deep: 0.25 }];
const bay = (x, w = 1.4) => [x, w, 1.15, 3.15, { arch: "flat", trim: BEAM, wide: 0.16, bars: [2, 2], frame: WOOD, deep: 0.2 }];

// Each front runs from its southeast end to its northwest end, as seen from the street.
const HOUSE = {
  haus20: { ends: [[7.37, 3.9], [-1.4, 10.02]], out: 0.12, upper: [1.35, 4.1, 5.9, 7.9, 9.5], low: [bay(1.3, 1.6), door(3.2), bay(4.8, 1.2), bay(6.3, 1.2), door(8.1), bay(9.75, 0.8)], dormers: [1.5, 4.1, 6.4, 8.3, 9.8] },
  haus18: { ends: [[7.99, 0.97], [0.49, 7.41]], out: 0.3, upper: [0.9, 2.85, 4.8, 6.75, 8.75], low: [door(1.1)], dormers: [2.2, 5, 7.8], shop: [2.6, 8.9] },
}[key];

const f = t.wall(...HOUSE.ends), L = f.long, at = (x, y, o = 0) => f.at(x, y, o + HOUSE.out);
const onFront = (w) => w.every(([e, n]) => (e - HOUSE.ends[0][0]) * f.u[1] - (n - HOUSE.ends[0][1]) * f.u[0] > -0.75);
for (const p of parts) t.walls({ walls: p.walls.filter((w) => !onFront(w)) }, [[-99, FOOT], [0.9, PLASTER]], [], 4, { every: 3, wide: 0.9, style, levels: [[1.3, 3], [4.3, 5.7], [7.3, 8.7]] });
for (const p of parts) t.roofs(p, ROOF);

// The front: a stone foot, the dark ground floor and two floors of timber framing.
t.facade(at, [[0, -4], [L, -4], [L, 9.65], [0, 9.65]], [[-99, FOOT], [0.8, PLASTER]], [...HOUSE.low, ...[4.2, 7.15].flatMap((y) => HOUSE.upper.map((x) => [x, 1.1, y, y + 1.65, style]))]);
for (const [x, w] of HOUSE.low) for (const k of [-1, 1]) t.block(BEAM, at, x + k * (w / 2 + 0.3) - 0.16, x + k * (w / 2 + 0.3) + 0.16, 0.8, 3.4, 0, 0.04);
t.block(BEAM, at, 0, L, 0.75, 0.95, 0, 0.07);
for (const y of [3.5, 6.45, 9.45]) {
  t.block(BEAM, at, -0.05, L + 0.05, y - 0.2, y + 0.18, 0, 0.14);
  for (let x = 0.25, i = 0; x < L; x += 0.42, i++) t.block(i % 2 ? RED : TEAL, at, x, x + 0.16, y - 0.07, y + 0.05, 0.14, 0.16);
}
// Posts beside each window, rails at the sill and lintel, and braces in the wider gaps.
const beams = [];
for (const [y0, y1] of [[3.68, 6.25], [6.63, 9.25]]) {
  const mid = y0 + 0.5, high = y1 - 0.4;
  beams.push([0.12, y0, 0.12, y1], [L - 0.12, y0, L - 0.12, y1], [0, mid, L, mid]);
  const edges = [0.12, ...HOUSE.upper.flatMap((x) => [x - 0.68, x + 0.68]), L - 0.12];
  for (const x of edges.slice(1, -1)) beams.push([x, y0, x, y1]);
  for (let i = 0; i + 1 < edges.length; i += 2) {
    const a = edges[i], b = edges[i + 1], w = b - a;
    if (w < 0.3) continue;
    beams.push([a, high, b, high]);
    if (w > 1) { const c = (a + b) / 2; beams.push([c, y0, c, y1], [a, y0, c - 0.05, y1 - 0.5], [b, y0, c + 0.05, y1 - 0.5]); for (let y = y0 + 0.25, k = 0; y < y1 - 0.3; y += 0.34, k++) t.block(k % 2 ? RED : TEAL, at, c - 0.05, c + 0.05, y, y + 0.2, 0.04, 0.055); }
    else beams.push([a, y0, b, mid], [a, mid, b, y0]);
  }
}
t.beams(BEAM, at, beams, 0.17, 0.035);

// The shop front of number 18, with its little pediment.
if (HOUSE.shop) {
  const [a, b] = HOUSE.shop, top = (x, y, o = 0) => at(x, y, o + 0.25), w = b - a;
  t.facade(top, [[a, 0.1], [b, 0.1], [b, 3.3], [a, 3.3]], [[-99, GREEN]], [[a + w * 0.22, w * 0.28, 0.8, 2.9, { trim: GREEN, bars: [1, 2], frame: GREEN }], [a + w * 0.5, 0.95, 0.2, 2.9, { trim: GREEN, glass: "wood #2f231d", bars: [1, 2], frame: GREEN }], [a + w * 0.78, w * 0.28, 0.8, 2.9, { trim: GREEN, bars: [1, 2], frame: GREEN }]]);
  t.block(GREEN, at, a - 0.05, a, 0.1, 3.3, 0, 0.25, true); t.block(GREEN, at, b, b + 0.05, 0.1, 3.3, 0, 0.25, true);
  t.block(GREEN, at, a - 0.2, b + 0.2, 3.3, 3.55, 0, 0.5, true);
  t.flat(GREEN, (x, y) => at(x, y, 0.5), [[a + w / 2 - 1.3, 3.55], [a + w / 2 + 1.3, 3.55], [a + w / 2, 4.05]]);
  for (const x of [0.9, 2.85, 4.8, 6.75, 8.75]) { t.block(WOOD, at, x - 0.55, x + 0.55, 7, 7.18, 0, 0.28, true); for (let k = 0; k < 6; k++) t.block(k % 2 ? "paint #9d4f8f" : "plant #567a38", at, x - 0.5 + k * 0.17, x - 0.36 + k * 0.17, 7.18, 7.36, 0.1, 0.26, true); }
} else {
  // The lamp at the corner of number 20.
  t.beams("metal #26272a", at, [[0.3, 4.6, 0.3, 5]], 0.08, 0.5); t.block("metal #26272a", at, 0.26, 0.34, 4.9, 4.98, 0, 0.55, true);
  t.block("glass #d9d6c2", at, 0.1, 0.5, 4.98, 5.5, 0.35, 0.75, true); t.block("metal #26272a", at, 0.06, 0.54, 5.5, 5.6, 0.31, 0.79, true);
}

// The roof: a railing along the eaves, and two rows of dormers.
t.beams("metal #55585c", at, [[0, 10.15, L, 10.15], ...Array.from({ length: Math.round(L / 0.5) + 1 }, (_, i) => [(i * L) / Math.round(L / 0.5), 9.7, (i * L) / Math.round(L / 0.5), 10.15])], 0.04, 0.3);
const face = (atan2(-f.u[0], f.u[1]) * 180) / PI, dormer = (x, depth, w, y0, y1) => { const p = at(x, 0, -depth); t.dormer([p[0], p[1]], face, w, y0, y1, 1.7, { wall: ROOF, roof: ROOF, frame: WOOD }); };
for (const x of HOUSE.dormers) dormer(x, 0.55, 1.05, 10.05, 11.35);
for (const x of HOUSE.dormers.slice(0, -1)) dormer(x + 1.2, 2.3, 0.6, 11.9, 12.5);
writeFileSync(process.argv[2] ?? `dillenburg-${key}.glb`, glb(t.s));
