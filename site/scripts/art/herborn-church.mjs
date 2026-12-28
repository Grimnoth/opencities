// Herborn's town church: a white Gothic choir and a wide white nave under slate roofs, with a square west tower that carries an eight-sided clock stage and a curved cap.
// Its walls, roofs and heights are from Hesse's survey office (LoD2, and DOM1 for the top of the tower and the slate house on the north side). Windows, buttresses and dormers are drawn by eye from two photos on Wikimedia Commons, which SOURCES.md names.
// Run with: node site/scripts/art/herborn-church.mjs herborn-church.glb
import { readFileSync, writeFileSync } from "node:fs";
import { DARK, FRAME, LEAD, SLATE, survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("herborn.json", import.meta.url), "utf8")).kirche, t = survey(Number(process.argv[3]));
const WHITE = "paint #eeebe3", SAND = "stone #a4785c", BLACK = "paint #2a2726", OLD = "slate #7d7b75", RED = "paint #6f3229", [nave, choir1, tower, apse, vestry, corner, choir2, joint] = parts;
const tall = { arch: "pointed", bars: [4, 11], deep: 0.45, side: WHITE, thick: 0.08 }, gothic = { arch: "pointed", bars: [3, 9], deep: 0.45, side: WHITE, frame: SAND, thick: 0.12, glass: "glass #2f363c" }, low = { arch: "round", bars: [4, 4], deep: 0.4, side: WHITE };
const line = ([a, b], [c, d], ks, w, y0, y1, o) => ks.map((k) => [a + (c - a) * k, b + (d - b) * k, w, y0, y1, o]);
const NAVE_S = [[-14.9, -12], [4.4, -8.5]], NAVE_N1 = [[-8.8, 8.3], [-15.6, 7.1]], NAVE_N2 = [[0.8, 11], [-4, 9.9]], CHOIR_N = [[15.1, 9.8], [6.9, 8.3]], CHOIR_S = [[9.5, -5.9], [16.6, -4.5]];

t.walls(nave, [[-99, WHITE]], [
  ...line(...NAVE_S, [0.17, 0.5, 0.83], 1.7, 7, 13.6, tall), ...line(...NAVE_S, [0.17, 0.5, 0.83], 1.6, 4.4, 6.3, low),
  ...line(...NAVE_N1, [0.45], 1.6, 6.6, 13.4, tall), ...line(...NAVE_N2, [0.5], 1.6, 6.8, 13.2, tall), ...line(...NAVE_N2, [0.5], 1.6, 3.9, 5.7, low),
]);
t.walls(corner, [[-99, WHITE]]); t.walls(joint, [[-99, WHITE]]);
t.walls(choir1, [[-99, WHITE]], [[4.8, 7.9, 0.8, 7.9, 8.8, { bars: [1, 1] }], [4.8, 7.9, 1, 3.2, 5, { trim: SAND, bars: [2, 3] }]]);
t.walls(choir2, [[-99, WHITE]], [...line(...CHOIR_N, [0.25, 0.72], 1.5, 6.2, 13.4, gothic), ...line(...CHOIR_S, [0.35], 1.4, 12.2, 14.4, { ...gothic, bars: [3, 3] })]);
t.walls(apse, [[-99, WHITE]], [[16.9, 8.1, 1.5, 6.2, 13.4, gothic], [19.2, 3.55, 1.5, 6.2, 13.4, gothic], [18.3, -1.85, 1.5, 6.2, 13.4, gothic]]);
t.walls(vestry, [[-99, WHITE]], [[14.2, -10.1, 1, 5.4, 7, { arch: "round", side: WHITE }], [16.4, -8.65, 0.9, 5.4, 7, { arch: "round", side: WHITE }]]);
for (const p of [nave, choir1, apse, vestry, corner, choir2, joint]) t.roofs(p, SLATE);

/** A buttress: a white pier against a wall under a sloping cover. */
function pier([a, b], x, w, top, deep, cover = LEAD) { const f = t.wall(a, b), y = top + deep * 0.8, l = x - w / 2, r = x + w / 2; t.quad(WHITE, f.at(l, -3, deep), f.at(r, -3, deep), f.at(r, top, deep), f.at(l, top, deep)); t.quad(WHITE, f.at(l, -3, 0), f.at(l, -3, deep), f.at(l, top, deep), f.at(l, y, 0)); t.quad(WHITE, f.at(r, -3, deep), f.at(r, -3, 0), f.at(r, y, 0), f.at(r, top, deep)); const e = 0.08; t.quad(cover, f.at(l - e, top, deep + e), f.at(r + e, top, deep + e), f.at(r + e, y + 0.1, 0), f.at(l - e, y + 0.1, 0)); t.quad(cover, f.at(l - e, top - 0.1, deep + e), f.at(r + e, top - 0.1, deep + e), f.at(r + e, top, deep + e), f.at(l - e, top, deep + e)); }
for (const x of [0.3, 4.1, 8]) pier(CHOIR_N, x, 0.9, 12, 0.75);
pier([[18.7, 6.4], [15.1, 9.8]], 0.2, 0.9, 12, 0.75); pier([[19.7, 0.7], [18.7, 6.4]], 0.2, 0.9, 12, 0.75); pier([[19.7, 0.7], [18.7, 6.4]], 5.5, 0.9, 12, 0.75);
pier(NAVE_N2, 0.45, 0.9, 11.2, 0.9); pier(NAVE_N1, 6.3, 1.1, 11.6, 1.3, SLATE); pier(NAVE_N1, 0.5, 1.1, 11.6, 1.3, SLATE);
// White ledges under the eaves of the nave.
for (const w of [NAVE_S, NAVE_N1, NAVE_N2]) { const f = t.wall(...w), y = w === NAVE_N2 ? 14.2 : 14.8; t.block(WHITE, f.at, 0, f.long, y, y + 0.22, 0, 0.14); t.block(WHITE, f.at, 0, f.long, y + 0.22, y + 0.46, 0, 0.26); }
// Dormers: three with little red gables low on the south roof, three small ones higher up, and a row on the north side.
const south = t.wall(...NAVE_S), S = -79.7, N = 100;
for (const k of [0.16, 0.46, 0.76]) { const [x, y] = south.at(south.long * k, 0, -1.7); t.dormer([x, y], S, 1, 16.6, 17.7, 1.6, { wall: OLD, glass: BLACK, frame: RED }); t.turned(LEAD, [x, y + 0.3], [[0.05, 18.1], [0.1, 18.35], [0.02, 18.9]], 5); }
for (const k of [0.1, 0.42, 0.72]) { const [x, y] = south.at(south.long * k, 0, -6.4); t.dormer([x, y], S, 0.75, 20.7, 21.4, 1.3, { glass: BLACK, frame: DARK }); }
for (const [a, k] of [[NAVE_N2, 0.25], [NAVE_N2, 0.75]]) { const f = t.wall(...a), [x, y] = f.at(f.long * k, 0, -1.5); t.dormer([x, y], N, 1, 16.1, 17.2, 1.7, { wall: OLD, glass: "paint #a9aaa4", frame: FRAME }); }
{ const f = t.wall(...CHOIR_N); for (const x of [1.4, 5.8]) { const [e, n] = f.at(x, 0, -1.4); t.dormer([e, n], N, 1, 16.7, 17.8, 1.4, { wall: RED, glass: "paint #a9aaa4", frame: RED }); } }
// The slate house that stands on the north wall beside the tower.
{
  const f = t.wall(...NAVE_N1), w = 5.1, x = f.long - w / 2 + 0.05, at = (p, q, o = 0) => f.at(p, q, o + 0.12), shut = { glass: "paint #b4b4ad", trim: FRAME, wide: 0.06, bars: [2, 4], deep: 0.05 };
  t.gabled(at, x, w, 15.2, 18.2, 21.6, 7.5, [[-1.1, 0.8, 16.1, 17.5, shut], [0, 0.8, 16.1, 17.5, shut], [1.1, 0.8, 16.1, 17.5, shut], [0, 0.5, 19.2, 19.8, { glass: BLACK, bars: [1, 1] }]], { wall: OLD, roof: SLATE, over: 0.35 });
  t.block(FRAME, at, x - w / 2 - 0.1, x + w / 2 + 0.1, 18.1, 18.35, 0, 0.18); t.block(WHITE, at, x - w / 2 - 0.1, x + w / 2 + 0.1, 14.8, 15.2, 0, 0.3);
}

// The tower.
const SW = [-22.8, -7.8], SE = [-15.8, -6.5], NE = [-17.1, 1.4], NW = [-24.2, 0.1], mid = [-20, -3.2], TURN = 0.5 + 10.4 / 45, EAVES = 24.1;
for (const [a, b] of [[SW, SE], [SE, NE], [NE, NW], [NW, SW]]) {
  const f = t.wall(a, b), m = f.long / 2;
  t.facade(f.at, [[0, -3], [f.long, -3], [f.long, EAVES], [0, EAVES]], [[-99, WHITE]], [-0.95, 0.95].flatMap((k) => [[m + k, 0.95, 21.5, 23, { arch: "round", glass: "wood #3e2f28", frame: "wood #33261f", bars: [1, 6], deep: 0.25, trim: "stone #8e8a84", wide: 0.06, out: 0.02 }], [m + k, 0.95, 18.7, 20.3, { arch: "round", bars: [2, 3], deep: 0.25, glass: "paint #cfd0cb", trim: "stone #8e8a84", wide: 0.06, out: 0.02 }]]));
  for (const y of [18.55, 21.2]) t.block(WHITE, f.at, 0, f.long, y, y + 0.12, 0, 0.07); t.block(WHITE, f.at, -0.2, f.long + 0.2, EAVES - 0.35, EAVES, 0, 0.2);
}
{ const eave = [SW, SE, NE, NW].map(([x, y]) => [mid[0] + (x - mid[0]) * 1.13, mid[1] + (y - mid[1]) * 1.13, EAVES]); eave.forEach((a, i) => { const b = eave[(i + 1) % 4], low = (p) => [p[0], p[1], EAVES - 0.12], in2 = (p) => [mid[0] + (p[0] - mid[0]) * 0.4, mid[1] + (p[1] - mid[1]) * 0.4, 26]; t.quad(SLATE, a, b, in2(b), in2(a)); t.quad(DARK, low(a), low(b), b, a); }); t.quad(WHITE, ...eave.map(([x, y]) => [x, y, EAVES - 0.12]).reverse()); }
const R = 2.55;
t.turned(SLATE, mid, [[R, 24.8], [R, 29.6]], 8, TURN); t.turned(FRAME, mid, [[R + 0.02, 29.3], [R + 0.28, 29.6], [R + 0.28, 29.85]], 8, TURN); t.turned(FRAME, mid, [[R - 0.2, 29.5], [R + 0.28, 29.6]], 8, TURN);
t.turned(DARK, mid, [[R + 0.4, 29.8], [R + 0.4, 29.95]], 8, TURN); t.turned(SLATE, mid, [[R + 0.4, 29.95], [2.6, 30.7], [2.3, 31.5], [1.7, 32.2], [0.9, 32.7], [0.5, 33.1], [0.32, 33.9], [0.26, 34.8]], 8, TURN); t.turned(RED, mid, [[0.26, 34.7], [0.42, 34.95], [0.3, 35.2], [0.1, 35.5]], 8, TURN);
t.turned("metal #5b4038", mid, [[0.06, 35.4], [0.3, 35.8], [0.06, 36.2], [0.03, 37.6]], 8); t.block("metal #4b4d50", (x, y, d) => [mid[0] + x, mid[1] + d, y], -0.7, 0.7, 36.7, 36.8, -0.03, 0.03, true); t.block("metal #4b4d50", (x, y, d) => [mid[0] + x, mid[1] + d, y], 0.35, 0.85, 36.6, 36.95, -0.02, 0.02, true);
for (let i = 0; i < 8; i++) {
  const f = t.side(mid, R, 8, i, TURN), g = (i + TURN + 0.5) * 45 - 10.4, main = Math.round(g / 45) % 2 === 0;
  if (main) t.clock(f.at, 0, 27.6, 0.88, "paint #1f2124", "metal #e0c878"); else t.window((x, y, d) => f.at(x, y, d + 0.2), 0, 0.95, 25.8, 28.7, { arch: "flat", glass: RED, frame: BLACK, bars: [1, 12], deep: 0.14, side: DARK });
  for (const k of [-1, 1]) t.beams(FRAME, f.at, [[k * (f.half - 0.07), 25, k * (f.half - 0.07), 29.4]], 0.14, 0.02);
}
// Steps lead along the tower to a door in the nave.
{ const f = t.wall(SW, SE); for (let i = 0; i < 9; i++) t.block("stone #8f8d88", f.at, 3.3 + i * 0.3, 7, 3, 4.7 + i * 0.2, 0, 1.2); t.beams("metal #55585b", (x, y, o) => f.at(x, y, o + 1.15), [[3.3, 5.6, 6, 7.4], [6, 7.4, 7, 7.4], [3.35, 4.6, 3.35, 5.6], [4.7, 5.5, 4.7, 6.5], [6, 6.3, 6, 7.4]], 0.05); const g = t.wall([-15.8, -6.5], [-14.9, -12]); t.window((x, y, d) => g.at(x, y, d + 0.2), 0.62, 0.95, 6.3, 8.3, { glass: "wood #6b4a35", frame: "wood #553a2a", bars: [1, 1] }); t.block(SLATE, g.at, 0, 1.4, 8.6, 8.75, 0, 1); }
writeFileSync(process.argv[2] ?? "herborn-church.glb", glb(t.s));
