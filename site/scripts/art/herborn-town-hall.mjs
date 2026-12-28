// Herborn's town hall on the market square: a square block of quarry stone, a red frieze with coats of arms, two floors hung with slate, and a slate roof that carries an eight-sided clock tower.
// Its walls, roofs and heights are from Hesse's survey office (LoD2, and DOM1 for the clock tower). Windows, doors, frieze and dormers are drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The shields are only colors, not the real coats of arms. The long wings behind have evenly spaced windows, because no photo here shows them.
// Run with: node site/scripts/art/herborn-town-hall.mjs herborn-town-hall.glb
import { readFileSync, writeFileSync } from "node:fs";
import { DARK, FRAME, SLATE, survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("herborn.json", import.meta.url), "utf8")).rathaus, t = survey(Number(process.argv[3]));
const RUBBLE = "stone #857a69", SAND = "stone #b58d6c", RED = "paint #8a2f2a", SHINGLE = "slate #8b8d8c", GREEN = "plant #54753a", FLOWER = "paint #c1272d", DOOR = "wood #42342a";
const A = [-30.4, -0.3], B = [-34.4, 8.9], C = [-25, 12.8], D = [-21, 3.7], mid = [-27.7, 6.28], EAVES = 13.6, TURN = 0.5 + 23.2 / 45;
const red = { trim: RED, wide: 0.12, bars: [2, 2] }, white = { trim: FRAME, wide: 0.1, bars: [2, 3] };
/** Two windows side by side in one frame. */
const pair = (x, w, y0, y1, o) => [[x - w / 2 - 0.08, w, y0, y1, o], [x + w / 2 + 0.08, w, y0, y1, o]];
const sides = [[B, A, "west"], [A, D, "south"], [C, B, "north"], [D, C, "east"]];
for (const [a, b, name] of sides) {
  const f = t.wall(a, b), L = f.long, west = name === "west", south = name === "south", low = [], up = [];
  const boxes = west ? [0.16, 0.42, 0.74] : [0.24, 0.55, 0.88];
  if (name === "east") up.push(...pair(L * 0.3, 0.8, 11.5, 12.8, white), ...pair(L * 0.72, 0.8, 11.5, 12.8, white));
  else {
    for (const k of boxes) low.push(...pair(L * k, 0.72, 4.6, 5.95, red));
    if (west) low.push(...pair(L * 0.13, 0.55, 1.5, 3.1, red), ...pair(L * 0.8, 0.6, 1.5, 3.1, red)); else if (south) low.push(...pair(L * 0.92, 0.55, 1.4, 3, red)); else for (const k of [0.2, 0.5, 0.8]) low.push(...pair(L * k, 0.6, 1.5, 3.1, red));
    if (west) up.push([L * 0.14, 0.95, 7.95, 9.85, white], ...pair(L * 0.44, 0.9, 7.95, 9.85, white), [L * 0.78, 1.05, 7.95, 9.85, white], ...[0.15, 0.36, 0.57, 0.79].map((k) => [L * k, 0.8, 11.5, 12.8, white]));
    else up.push(...pair(L * 0.25, 0.95, 7.95, 9.85, white), ...pair(L * 0.75, 0.95, 7.95, 9.85, white), ...pair(L * 0.3, 0.75, 11.5, 12.8, white), ...pair(L * 0.77, 0.75, 11.5, 12.8, white));
  }
  const base = -3;
  t.facade(f.at, [[0, base], [L, base], [L, EAVES], [0, EAVES]], [[-99, RUBBLE], [6.6, SHINGLE]], [...low, ...up]);
  if (name !== "east") {
    // The frieze, with a shield in every field.
    t.block(RED, f.at, -0.1, L + 0.1, 6.45, 7.7, 0, 0.1); t.block(RED, f.at, -0.16, L + 0.16, 6.4, 6.55, 0, 0.18); t.block(RED, f.at, -0.16, L + 0.16, 7.6, 7.75, 0, 0.18);
    const n = 13, step = L / n, SHIELD = ["paint #d9cfb4", "paint #8fa3b0", "paint #c9a85a", "paint #b9bdb6", "paint #a9b98c"];
    for (let i = 0; i < n; i++) { const x = step * (i + 0.5); t.flat("paint #c9bfae", (p, q) => f.at(p, q, 0.115), [[x - 0.27, 6.68], [x + 0.27, 6.68], [x + 0.27, 7.5], [x - 0.27, 7.5]]); t.flat(SHIELD[(i * 3 + (west ? 1 : 0)) % 5], (p, q) => f.at(p, q, 0.13), [[x, 6.76], [x + 0.2, 7], [x + 0.2, 7.42], [x - 0.2, 7.42], [x - 0.2, 7]]); t.flat(i % 2 ? RED : "paint #3f4a57", (p, q) => f.at(p, q, 0.14), [[x, 6.92], [x + 0.1, 7.1], [x, 7.3], [x - 0.1, 7.1]]); }
    for (const k of boxes) { t.block(GREEN, f.at, L * k - 0.95, L * k + 0.95, 4.2, 4.45, 0.02, 0.32); t.block(FLOWER, f.at, L * k - 0.98, L * k + 0.98, 4.4, 4.62, 0.05, 0.36); }
  }
  // Red ledges under the top floor and the eaves, on little blocks.
  for (const [y, h, d] of [[10.35, 0.6, 0.12], [10.8, 0.2, 0.26], [EAVES - 0.35, 0.35, 0.14]]) t.block(RED, f.at, -d, L + d, y, y + h, 0, d);
  for (let i = 0; i < 24; i++) t.block(RED, f.at, (L * (i + 0.3)) / 24, (L * (i + 0.7)) / 24, 10.6, 10.8, 0.1, 0.22);
}
/** A round-arched stone doorway. */
function portal([a, b], x, w, top, jamb) { const f = t.wall(a, b), at = (p, q, o = 0) => f.at(p, q, o + 0.34); t.window(at, x, w, 0.05, top, { arch: "round", trim: SAND, wide: jamb, out: 0.02, glass: DOOR, frame: "wood #33271f", bars: [2, 4], deep: 0.3, side: SAND }); t.block(SAND, f.at, x - w / 2 - jamb - 0.1, x + w / 2 + jamb + 0.1, 0, 0.22, 0, 0.42); const h = top - w / 2; for (const k of [-1, 1]) t.block(SAND, f.at, x + k * (w / 2 + jamb / 2) - jamb / 2 - 0.06, x + k * (w / 2 + jamb / 2) + jamb / 2 + 0.06, h - 0.1, h + 0.12, 0.3, 0.42); }
portal([B, A], 4.6, 1.5, 3.1, 0.4); t.block(SAND, t.wall(B, A).at, 3.25, 5.95, 3.55, 3.85, 0, 0.45); portal([A, D], 3, 2.5, 3.5, 0.5);
t.block("wood #4a3a2a", t.wall(A, D).at, 5.9, 7.1, 1.4, 2.8, 0, 0.12); t.quad("paint #ddd8c4", ...[[6, 1.5], [7, 1.5], [7, 2.7], [6, 2.7]].map(([x, y]) => t.wall(A, D).at(x, y, 0.13)));

// The roof, up to the clock tower.
{
  const out = 0.55, eave = [A, D, C, B].map(([x, y]) => { const k = 1 + (out * Math.SQRT2) / Math.hypot(x - mid[0], y - mid[1]); return [mid[0] + (x - mid[0]) * k, mid[1] + (y - mid[1]) * k, EAVES]; }), top = eave.map(([x, y]) => [mid[0] + (x - mid[0]) * 0.36, mid[1] + (y - mid[1]) * 0.36, 18.4]);
  eave.forEach((a, i) => { const j = (i + 1) % 4; t.quad(SLATE, a, eave[j], top[j], top[i]); const [b, c] = [a, eave[j]].map(([x, y]) => [x, y, EAVES - 0.14]); t.quad(DARK, b, c, eave[j], a); });
  t.quad(RED, ...eave.map(([x, y]) => [x, y, EAVES - 0.14]).reverse());
  for (const [a, b] of sides) { const f = t.wall(a, b), g = (Math.atan2(-f.u[0], f.u[1]) * 180) / Math.PI; for (const k of [0.24, 0.76]) { const [x, y] = f.at(f.long * k, 0, -1); t.dormer([x, y], g, 0.95, 15.3, 16.4, 1.1, { wall: RED, frame: FRAME, bars: [2, 2] }); } }
}
const R = 3.15;
t.turned(SHINGLE, mid, [[R, 15.2], [R, 19.9]], 8, TURN); t.turned(RED, mid, [[R, 19.75], [R + 0.18, 19.9], [R + 0.18, 20.1]], 8, TURN); t.turned(DARK, mid, [[R + 0.35, 20.05], [R + 0.35, 20.15]], 8, TURN); t.turned(SLATE, mid, [[R + 0.35, 20.15], [2.2, 21.4], [1.25, 22.5]], 8, TURN);
t.turned(RED, mid, [[R + 0.35, 20.05], [R - 0.1, 20.05]].reverse(), 8, TURN);
for (let i = 0; i < 8; i++) {
  const f = t.side(mid, R, 8, i, TURN), g = ((i + TURN + 0.5) / 8) * 360;
  // Faces that look straight at a side of the block carry a clock, and those between a round window.
  if (Math.abs(((g - 23.2) / 90) % 1) < 0.1 || Math.abs(((g - 23.2) / 90) % 1) > 0.9) t.clock(f.at, 0, 18.7, 0.85, "paint #8f9a78", "metal #dcc37a");
  else { const o = (q) => Array.from({ length: 16 }, (_, k) => [q * Math.cos((k * Math.PI) / 8), 19 + q * Math.sin((k * Math.PI) / 8)]); t.flat(RED, (x, y) => f.at(x, y, 0.05), o(0.42)); t.flat("glass #39434c", (x, y) => f.at(x, y, 0.06), o(0.28)); }
  if (i % 2) { const a = (g * Math.PI) / 180; t.dormer([mid[0] + 2.75 * Math.cos(a), mid[1] + 2.75 * Math.sin(a)], g, 0.6, 20.5, 21.2, 0.9, { wall: RED }); }
}
// The open lantern: eight red posts under a slate cap.
t.turned(RED, mid, [[1.25, 22.4], [1.25, 23]], 8, TURN); t.turned("paint #2b2624", mid, [[0.95, 22.9], [0.95, 24.2]], 8, TURN); t.turned(RED, mid, [[1.05, 23], [1.25, 23]].reverse(), 8, TURN);
for (let i = 0; i < 8; i++) { const a = ((i + TURN) / 8) * 2 * Math.PI, c = [mid[0] + 1.16 * Math.cos(a), mid[1] + 1.16 * Math.sin(a)]; t.turned(RED, c, [[0.12, 23], [0.12, 24.2]], 4, 0.5); }
t.turned(RED, mid, [[1.2, 24.1], [1.38, 24.2], [1.38, 24.4]], 8, TURN); t.turned(SLATE, mid, [[1.55, 24.35], [1.35, 24.95], [0.7, 25.5], [0.12, 25.85]], 8, TURN); t.turned(RED, mid, [[1.38, 24.36], [1.55, 24.36]], 8, TURN);
t.turned("metal #6c6f72", mid, [[0.05, 25.7], [0.05, 26.1], [0.16, 26.25], [0.05, 26.4], [0.035, 27.7]], 6); t.block("metal #4f5356", (x, y, d) => [mid[0] + x, mid[1] + d, y], -0.55, 0.65, 27.2, 27.45, -0.02, 0.02, true);

// The long wing along the street, and the houses behind it around the yard.
const wing = parts[6], rows = { every: 3.1, wide: 1, style: { trim: FRAME, wide: 0.09, bars: [2, 3] }, levels: [[1.3, 2.9, { trim: RED }], [4.9, 6.5], [8.1, 9.7]] };
t.walls(wing, [[-99, RUBBLE], [4.1, SHINGLE]], [], 3, rows); t.roofs(wing, SLATE);
for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const u = [0.9205, 0.3907], k = -13 + i * 3.9, c = [-1.8 + u[0] * k, 16.5 + u[1] * k], n = [u[1] * -s * -1, -u[0] * s * 1]; if (i % 2 === (s > 0 ? 0 : 1)) t.dormer([c[0] + n[0] * 3.4, c[1] + n[1] * 3.4], (Math.atan2(n[1], n[0]) * 180) / Math.PI, 0.9, 12.9, 13.9, 1.7, { wall: RED }); }
for (const i of [0, 1, 2, 3, 4, 5]) { t.walls(parts[i], [[-99, "paint #ded8ca"], [4.1, SHINGLE]], [], 3, { ...rows, levels: [[1.3, 2.9], [4.9, 6.5], [7.9, 9.4]] }); t.roofs(parts[i], SLATE); }
writeFileSync(process.argv[2] ?? "herborn-town-hall.glb", glb(t.s));
