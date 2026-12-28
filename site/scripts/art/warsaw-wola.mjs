// Three places in Wola, drawn in code and put on the map with a light far shape and a detailed near one: the Warsaw Rising Museum, Fabryka Norblina, and Browary Warszawskie with Willa Schielego.
// Outlines are from OpenStreetMap, and heights from GUGiK's surface model of 2025 and its LoD2 models. Fronts and colors are read from openly licensed photos, listed with each place.
// Run with: node site/scripts/art/warsaw-wola.mjs [keys], such as museum.
import { readFileSync, writeFileSync } from "node:fs";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { lightShape, packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { ccw, facing, far, lerp, out } from "./tower-kit.mjs";
import { axes, factory, spotOf } from "./wola-kit.mjs";
import { glb, mix } from "./tools.mjs";

const { PI, cos, sin, round } = Math, PLACES = {};
const COMMONS = "All colors, windows and small details are estimated from openly licensed photos on Wikimedia Commons.", LASER = "Roof heights are measured from GUGiK's surface model of 2025.";

// ---------- Warsaw Rising Museum ----------
// Photos: commons.wikimedia.org/wiki/Category:Building_of_the_Warsaw_Uprising_Museum, mainly "Budynek Muzeum Powstania Warszawskiego 2017" and "Muzeum Powstania Warszawskiego 2023" for the street,
// "20220524 Uroczyste obchody Święta Straży Granicznej 005" and "Czyste, Warsaw, Poland - panoramio (10)" for the yard, "The Observation Tower of the Warsaw Uprising Museum", and "Portiernia elektrowni tramwajów warszawskich".
// The banners, flags, murals and the pictures on the walls of the park are left out.
const MUSEUM = [-2041, -867];
PLACES.museum = { id: "warsaw-rising-museum", name: "Warsaw Rising Museum", building: "w167109420", replaces: ["w162916407", "w167109424", "w167109440"], spot: MUSEUM, notes: `Outlines are from OpenStreetMap. ${LASER} The place of the street wall and the far sides of the tower's frame are estimated from photos. ${COMMONS}`, draw(light) {
  const t = factory(1944, light), P = axes([-2068.505, -829.367], 2.3637, MUSEUM), side = (u0, v0, u1, v1) => [P(u0, v0), P(u1, v1)];
  const BRICK = light ? "windows #935040" : "brick #98503f", TRIM = "brick #864437", CREAM = "paint #ddd2bb", PLASTER = "paint #cfc3b6", WHITE = "paint #ded8cc", GLASS = "glass #2f3b41", BARS = "metal #23282b", ROOF = "metal #7d8387", ROOF2 = "metal #8d9396", DARK = "metal #3d4347", STEEL = "metal #474f55", RED = "paint #8d3a35", SLAB = "concrete #a8a39a", GRAY = "concrete #878a8a";
  const big = { rim: TRIM, bars: BARS, sill: TRIM }, small = { rim: TRIM, rimWide: 0.16, sill: TRIM }, plain = { bars: BARS, sill: PLASTER };

  // The long hall along the street, with a raised strip of skylights.
  t.vault(ROOF, null, (u, v) => P(u, v), [[5.9, 14.3], [9.1, 14.9], [9.1, 15.8], [10.4, 16.9], [14.2, 16.8], [15.3, 16], [15.3, 15], [18.4, 14.3]], 7.5, 65, 5);
  t.wall(PLASTER, ...side(18.4, 73.1, 18.4, 44), 0, 14.4); t.wall(PLASTER, ...side(18.4, 44, 18.4, 0.8), 9, 14.4);
  { const [a, b] = side(18.4, 73.1, 18.4, 44); for (let i = 0; i < 5; i++) t.arch(GLASS, a, b, 6 + i * 4.8, 2.1, 3.2, 8.6, plain); t.box(PLASTER, a, b, 0, 29, 13.9, 14.5, 0, 0.25); }

  // The street front between its two terraces: seven bays.
  const [f0, f1] = side(0, 20.8, 0, 52), F = far(f0, f1), bay = F / 7;
  t.wall(BRICK, f0, f1, 0, 13); t.wall(CREAM, f0, f1, 13, 14.1); t.flat(ROOF2, [P(0, 20.8), P(0, 52), P(5.9, 52), P(5.9, 20.8)], 14);
  for (let i = 0; i < 7; i++) {
    const x = (i + 0.5) * bay;
    for (const d of [-0.85, 0.85]) { t.arch(GLASS, f0, f1, x + d, 0.95, 0.8, 2.6, small); t.arch(GLASS, f0, f1, x + d, 0.9, 5.1, 6.5, small); }
    t.arcade(CREAM, f0, f1, x - 1.8, x + 1.8, 5, 3.4, 4.6); t.arch(GLASS, f0, f1, x, 2.3, 7.2, 10.5, big);
    t.arcade(CREAM, f0, f1, x - bay / 2 + 0.3, x + bay / 2 - 0.3, 6, 11, 12.5, 0.55); t.box(TRIM, f0, f1, i * bay - 0.18, i * bay + 0.18, 0, 12.9, 0, 0.2);
  }
  t.frieze(TRIM, BRICK, f0, f1, 12.7, 13.1);
  for (const v of [20.8, 52]) { const e = v < 30 ? side(5.9, v, 0, v) : side(0, v, 5.9, v); t.wall(BRICK, ...e, 0, 14); t.arch(CREAM, ...e, 2.95, 2.4, 6.8, 10.4, { rim: TRIM }); t.arcade(CREAM, ...e, 0.8, 5.1, 5, 11, 12.7); t.box(TRIM, ...e, 0, 5.9, 13.6, 14.4, -0.4, 0.15); }

  // The terraces, with the hall's own wall behind them.
  for (const [v0, v1, n] of [[7.5, 20.8, 4], [52, 64.2, 3]]) {
    const [a, b] = side(0, v0, 0, v1), [c, d] = side(5.9, v0, 5.9, v1), w = far(a, b), one = w / n;
    t.wall(BRICK, a, b, 0, 6); t.flat(SLAB, [P(0, v0), P(0, v1), P(5.9, v1), P(5.9, v0)], 5.3); t.wall(TRIM, b, a, 5.3, 6); t.wall(BRICK, c, d, 5.3, 14.3);
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * one; for (const e of [-0.8, 0.8]) t.arch(GLASS, a, b, x + e, 0.95, 0.8, 2.7, small); t.arcade(CREAM, a, b, x - 1.5, x + 1.5, 5, 3.6, 5, 0.6); t.arch(GLASS, c, d, x, 2.5, 6.3, 10.3, big); t.arcade(CREAM, c, d, x - one / 2 + 0.2, x + one / 2 - 0.2, 6, 10.9, 13, 0.55); if (!light) for (let k = 0; k < 3; k++) t.block("paint #57703f", [P(0.5, v0 + i * one + k + 0.4), P(1.2, v0 + i * one + k + 0.4), P(1.2, v0 + i * one + k + 1.1), P(0.5, v0 + i * one + k + 1.1)], 5.3, 6.3 + 0.25 * k); }
    t.frieze(TRIM, CREAM, c, d, 13.4, 14.3); t.box(TRIM, a, b, 0, w, 5.8, 6.05, -0.3, 0.15);
  }

  // The towers at both ends of the street front.
  const crown = (a, b, h) => { t.wall(CREAM, a, b, h, h + 2); t.frieze(TRIM, CREAM, a, b, h - 1.3, h); };
  const pairs = (a, b, x) => { for (const e of [-0.85, 0.85]) t.arch(GLASS, a, b, x + e, 1, 5.3, 7.6, small); t.arcade(CREAM, a, b, x - 1.3, x + 1.3, 3, 3.6, 4.7); t.arch(GLASS, a, b, x, 1.5, 0.9, 3, small); t.arch(GLASS, a, b, x, 1.4, 9, 11, small); t.arcade(CREAM, a, b, x - 0.7, x + 0.7, 2, 7.9, 8.6); };
  { const [a, b] = side(0, 64.2, 0, 74), [c, d] = side(0, 74, 5.9, 74); t.wall(BRICK, a, b, 0, 14); t.wall(BRICK, c, d, 0, 14); crown(a, b, 14); crown(c, d, 14); pairs(a, b, 3); pairs(a, b, 7.2); t.arcade(CREAM, a, b, 1.4, 8.4, 6, 11.4, 12.2); for (const x of [2.1, 3.9]) t.arch(CREAM, c, d, x, 1.1, 8.6, 10.8, small); t.arch(CREAM, c, d, 3, 1.5, 4.4, 6.8, small); t.arch(GLASS, c, d, 4.4, 1.3, 0.2, 2.6, { ...small, flat: true });
    t.wall(BRICK, ...side(5.9, 64.2, 0, 64.2), 5.3, 16);
    // The south front beside it is plastered, with four floors of windows.
    const [e, g] = side(5.9, 73.2, 18.4, 73.2); t.wall(light ? "windows #ded8cc" : WHITE, e, g, 0, 15.6); for (let i = 0; i < 3; i++) for (const [h0, h1, flat] of [[1, 2.9], [4.7, 6.9], [8.3, 10.5], [11.9, 13.6, true]]) t.arch(GLASS, e, g, 2.3 + i * 4, 1.3, h0, h1, { flat, bars: BARS, sill: WHITE }); t.box(DARK, e, g, 0, 12.5, 15.4, 15.7, 0, 0.4);
    t.wall(PLASTER, ...side(18.4, 73.2, 18.4, 65), 14.3, 16); t.wall(PLASTER, ...side(18.4, 65, 0, 65), 14, 16); t.flat(ROOF, [P(0, 64.2), P(0, 74), P(5.9, 74), P(5.9, 73.2), P(18.4, 73.2), P(18.4, 64.2)], 15.8); }
  { const [a, b] = side(0, 0, 0, 7.6), [c, d] = side(10, 0, 0, 0), [e, g] = side(6.2, 0, 0, 0); t.wall(BRICK, a, b, 0, 14); crown(a, b, 14); pairs(a, b, 3.8); t.arcade(CREAM, a, b, 1.6, 6, 4, 11.4, 12.2); t.wall(BRICK, e, g, 0, 14); crown(e, g, 14); pairs(e, g, 3.1); t.wall(PLASTER, ...side(10, 0.8, 6.2, 0.8), 0, 16); t.wall(PLASTER, ...side(10, 7.6, 10, 0.8), 5, 16); t.wall(BRICK, ...side(0, 7.6, 6, 7.6), 5.3, 14); t.wall(CREAM, ...side(0, 7.6, 10, 7.6), 14, 16); t.flat(ROOF, [P(0, 0), P(0, 7.6), P(10, 7.6), P(10, 0.8), P(6.2, 0)], 15.9); }

  // Low rooms on the north side.
  const low = light ? "windows #cfc3b6" : PLASTER;
  t.wall(low, ...side(18.4, 0.8, 10, 0.8), 0, 5); t.flat(ROOF2, [P(10, 0.8), P(18.4, 0.8), P(18.4, 7), P(10, 7)], 5.2); t.wall(PLASTER, ...side(18.4, 7.6, 5.9, 7.6), 5, 14.3);
  t.vault(ROOF2, PLASTER, (v, u) => P(u, v), [[0.9, 8.7], [8, 10.7]], 18.4, 37, 0); t.wall(low, ...side(37, 0.9, 18.4, 0.9), 0, 8.7);
  t.block(low, [P(37, -0.6), P(52.5, -0.6), P(52.5, 6), P(37, 6)], 0, 8.3, { top: ROOF2 });
  for (const [a, b, w] of [[...side(37, 0.9, 18.4, 0.9), 18.6], [...side(52.5, -0.6, 37, -0.6), 15.5]]) for (let x = 2; x < w - 1; x += 3.4) for (const h of [1, 4.8]) t.arch(GLASS, a, b, x, 1.5, h, h + 1.9, { flat: true, bars: BARS });

  // Two old engine halls behind the street front, each with a cross roof, and the higher passage between them.
  for (const [v0, v1] of [[8, 23], [28.5, 43.6]]) t.vault(ROOF, PLASTER, (u, v) => P(u, v), [[18.4, 12.2], [22, 11.3], [32.5, 14.4], [42.5, 11.1], [43, 13.2]], v0, v1, 5);
  t.vault(ROOF2, PLASTER, (v, u) => P(u, v), [[22.6, 14.3], [25.7, 15.4], [28.6, 14.4]], 18.4, 56.6, 0); t.wall(PLASTER, ...side(18.4, 28.6, 56.6, 28.6), 8, 14.4); t.wall(PLASTER, ...side(56.6, 22.6, 18.4, 22.6), 8, 14.3);
  for (const [v0, v1] of [[5.8, 22.4], [28.2, 45.1]]) t.vault(ROOF, null, (v, u) => P(u, v), [[v0, 13.1], [(v0 + v1) / 2 + 0.3, 15.4], [v1, 13.1]], 43, 57.7, 0);
  t.wall(PLASTER, ...side(57.7, 5.8, 43, 5.8), 8, 14); t.wall(PLASTER, ...side(52.5, 5.8, 57.7, 5.8).reverse(), 0, 14); t.wall(PLASTER, ...side(18.4, 8, 43, 8).reverse(), 8, 13.8);
  // The yard front: tall windows, piers that rise over the edge of the roof, and the lower part beside the tower.
  const [y0, y1] = side(18.4, 44, 37.2, 44), [z0, z1] = side(37.2, 44, 43.1, 44), [q0, q1] = side(43.1, 45.1, 57.7, 45.1);
  t.wall(light ? "windows #cfc3b6" : PLASTER, y0, y1, 0, 14.4); t.wall(PLASTER, y1, y0, 11, 14.4); t.wall(PLASTER, z0, z1, 0, 11.6); t.wall(light ? "windows #cfc3b6" : PLASTER, q0, q1, 0, 14.6); t.wall(PLASTER, q1, q0, 13, 14.6); t.wall(PLASTER, ...side(43.1, 44, 43.1, 45.1), 0, 14.6);
  for (const x of [0.6, 5.4, 9.4, 13.4, 18.2]) t.box(PLASTER, y0, y1, x - 0.5, x + 0.5, 0, 15.6, -0.3, 0.35);
  t.box(PLASTER, y0, y1, 9, 13.8, 14.4, 16.3, -0.3, 0.1); t.box(PLASTER, y0, y1, 0, 18.8, 11.2, 11.5, 0, 0.25);
  t.arch(PLASTER, y0, y1, 3, 2.2, 1.6, 8.6, { rim: "paint #b9ac9f" }); for (const x of [7.4, 11.4, 15.8]) t.arch(GLASS, y0, y1, x, 2.3, 3.4, 9.2, plain);
  for (const x of [2.1, 3.7]) t.arch(GLASS, z0, z1, x, 0.8, 6.2, 8, {}); t.arch(PLASTER, z0, z1, 3, 2.2, 0, 4, { rim: "paint #b9ac9f" });
  for (const x of [2.2, 4.6, 7]) t.arch(GLASS, q0, q1, x, 1.3, 3.4, 8.2, plain); for (const x of [9.6, 11, 12.4]) t.arch(GLASS, q0, q1, x, 0.75, 6.3, 8.3, {}); t.arch(DARK, q0, q1, 11.4, 3.4, 0, 3.8, { flat: true }); t.box(PLASTER, q0, q1, 0, 14.6, 11.3, 11.6, 0, 0.18); t.box(PLASTER, q0, q1, 13.7, 14.75, 0, 15.6, -0.6, 0.15); t.box(PLASTER, q0, q1, -0.1, 0.9, 0, 15.4, -0.6, 0.15);
  // The east front: two gables under a grid of thin red steel.
  for (const [v0, v1] of [[5.8, 22.2], [28.2, 45.1]]) {
    const [a, b] = side(57.7, v1, 57.7, v0), w = far(a, b), m = w / 2 - 0.3, roof = (x) => (x < m ? 13.1 + (2.3 * x) / m : 15.4 - (2.3 * (x - m)) / (w - m));
    t.sheet(PLASTER, a, b, [[0, 0], [w, 0], [w, 13.3], [m, 15.6], [0, 13.3]]);
    if (!light) { for (let i = 0; i <= 6; i++) { const x = 0.15 + (i / 6) * (w - 0.3); t.stroke(RED, a, b, [[x, 0], [x, roof(x)]], 0.12, 0.12); } for (let h = 2.4; h < 13; h += 2.5) t.stroke(RED, a, b, [[0, h], [w, h]], 0.12, 0.14); t.stroke(DARK, a, b, [[0, 13.25], [m, 15.55], [w, 13.25]], 0.35, 0.16); }
  }
  t.wall(PLASTER, ...side(56.6, 28.2, 56.6, 22.2), 0, 14.4); t.wall(PLASTER, ...side(57.7, 28.2, 56.6, 28.2), 0, 13.2); t.wall(PLASTER, ...side(56.6, 22.2, 57.7, 22.2), 0, 13.2);

  // The lookout tower: an open concrete frame with stairs, a leaning wall to the east, and a steel deck that reaches out to the north and west.
  const U0 = 48, U1 = 54.4, V0 = 36.8, V1 = 42.4, FLOOR = 27.3, FOOT = 13;
  const leg = (u, v, h0, h1, w, m = GRAY) => t.bar(m, P(u, v), h0, P(u, v), h1, w);
  for (const u of [U0 + 0.3, (U0 + U1) / 2, U1 - 0.5]) for (const v of [V0 + 0.3, V1 - 0.3]) leg(u, v, FOOT, FLOOR, 0.55);
  for (let h = 16.2; h < FLOOR; h += 2.75) { for (const v of [V0 + 0.3, V1 - 0.3]) t.bar(GRAY, P(U0 + 0.3, v), h, P(U1 - 0.5, v), h, 0.4); t.bar(GRAY, P(U0 + 0.3, V0 + 0.3), h, P(U0 + 0.3, V1 - 0.3), h, 0.4); if (!light) { t.flat(DARK, [P(U0 + 3, V0 + 0.6), P(U1 - 0.6, V0 + 0.6), P(U1 - 0.6, V1 - 0.6), P(U0 + 3, V1 - 0.6)], h); t.bar(DARK, P(U0 + 0.8, V0 + 1.6), h - 2.7, P(U0 + 3, V0 + 1.6), h - 1.3, 1.1, 0.15); t.bar(DARK, P(U0 + 3, V1 - 1.6), h - 1.3, P(U0 + 0.8, V1 - 1.6), h, 1.1, 0.15); } }
  t.block(DARK, [P(U0 + 3.3, V0 + 1.2), P(U1 - 0.8, V0 + 1.2), P(U1 - 0.8, V1 - 1.2), P(U0 + 3.3, V1 - 1.2)], FOOT, FLOOR);
  // The wall narrows downward on its north side.
  { const [a, b] = side(U1, V1, U1, V0 - 1.6), w = far(a, b), shape = [[0, FOOT], [w * 0.42, FOOT], [w * 0.86, 19.5], [w, 28], [0, 28]], back = shape.map(([x, h]) => [w - x, h]); t.sheet(GRAY, a, b, shape, 0.25); t.sheet(GRAY, b, a, back, 0.25);
    const outer = t.on(a, b, 0.25), inner = t.on(a, b, -0.25); shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length]; t.s.quad(GRAY, outer(...q), outer(...p), inner(...p), inner(...q)); });
    // The anchor of 1942: a P that stands on an anchor.
    const X = w * 0.5, H = 22.4, K = 1.12, curve = (cx, cy, r, from, to, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const z = ((from + ((to - from) * i) / n) * PI) / 180; return [X + K * (cx + r * cos(z)), H + K * (cy + r * sin(z))]; }), SIGN = "paint #c9cfd1", line = (pts) => t.stroke(SIGN, a, b, pts, 0.42 * K, 0.31), dot = ([x, y]) => [X + K * x, H + K * y];
    line([dot([0, 0.45]), dot([0, 3.55])]); line([dot([0, 3.35]), dot([0.55, 3.35]), ...curve(0.55, 2.68, 0.67, 90, -90), dot([0, 2.01])]); line([dot([-0.75, 1.75]), dot([0.2, 1.75])]);
    line(curve(-0.62, 0.55, 0.72, 180, 345)); line(curve(0.62, 0.55, 0.72, 195, 360)); line([dot([-1.55, 0.5]), dot([-1.1, 0.62])]); line([dot([1.55, 0.5]), dot([1.1, 0.62])]); }
  // The deck and its cage.
  const deck = [P(44.6, 31.8), P(54.4, 31.8), P(54.4, V0), P(U0, V0), P(U0, V1), P(44.6, V1)]; t.block(STEEL, deck, FLOOR - 0.45, FLOOR, { top: "metal #6b7276", under: true });
  const rail = (a, b) => { const w = far(a, b), n = Math.max(1, round(w / 1.6)); if (light) return; for (let i = 0; i <= n; i++) { const p = lerp(a, b, i / n); t.bar(STEEL, p, FLOOR, p, 29.8, 0.09); } for (const h of [28.4, 29.1, 29.8]) t.bar(STEEL, a, h, b, h, 0.07); };
  rail(P(44.6, V1), P(44.6, 31.8)); rail(P(44.6, 31.8), P(54.4, 31.8)); rail(P(54.4, 31.8), P(54.4, V0)); rail(P(44.6, V1), P(U0, V1));
  for (let i = 0; i < 4 && !light; i++) t.bar(STEEL, P(44.8 + i * 3, 32), FLOOR - 0.55, P(44.8 + i * 3, V0), FLOOR - 0.55, 0.22);
  const cab = [P(U0, V1), P(U1, V1), P(U1, V0), P(U0, V0)]; cab.forEach((a, i) => { const b = cab[(i + 1) % 4], w = far(a, b); t.wall("glass #3b4a55", ...out(a, b, -0.35), FLOOR, 31.6); if (light) return; for (let k = 0; k <= 6; k++) { const p = lerp(a, b, k / 6); t.bar(STEEL, p, FLOOR, p, 31.9, k % 6 ? 0.08 : 0.24); } for (const h of [28.9, 30.4, 31.8]) t.bar(STEEL, a, h, b, h, h > 31 ? 0.28 : 0.08); });
  t.block(STEEL, cab, 31.8, 32.2, { under: true }); if (!light) leg(U0 - 0.1, V0 + 0.6, FLOOR, 38, 0.1, "metal #c5c9cb");

  // The brick office and the two gatehouses in the garden to the north.
  const office = [P(13.2, -33.6), P(16, -20.8), P(37.5, -25.4), P(34.7, -38.4)], TILE = "slate #9c4a35", mid = [lerp(office[0], office[1], 0.5), lerp(office[2], office[3], 0.5)], len = far(...mid);
  office.forEach((a, i) => { const b = office[(i + 1) % 4], w = far(a, b); t.wall(BRICK, a, b, 0, 14.4); if (i % 2) { for (let x = 2.4; x < w - 1; x += 3.4) for (const h of [1, 4.6, 8.2, 11.4]) t.arch(GLASS, a, b, x, 1.2, h, h + 2, { ...small, flat: h > 8 }); }
    else { t.sheet(BRICK, a, b, [[0, 14.4], [w, 14.4], [w * 0.74, 17.4], [w * 0.26, 17.4]]); for (const x of [0.2, 0.32, 0.68, 0.8]) t.arch(CREAM, a, b, w * x, 0.95, 5.2, 13.6, { flat: true }); for (const h of [4.4, 8.4, 12]) for (const x of [0.44, 0.56]) t.arch(GLASS, a, b, w * x, 0.85, h, h + 1.9, { flat: true, sill: TRIM }); t.box(TRIM, a, b, 0, w, 3.4, 3.7, 0, 0.12); } });
  { const e = 0.5, C = (p, h) => t.at(p, h), r0 = lerp(...mid, 3 / len), r1 = lerp(...mid, 1 - 3 / len), [a, b, c, d] = [[0, 1], [1, 0], [2, 3], [3, 2]].map(([i, j]) => { const p = office[i], q = office[j]; return lerp(p, q, -e / far(p, q)); });
    const cut = (p, q) => lerp(p, q, 0.24), A = cut(a, b), B = cut(b, a), G = cut(c, d), D = cut(d, c), L = 14.2, M = 17.5, T = 19.2;
    const up = (...p) => t.up(TILE, ...p);
    up(C(b, L), C(c, L), C(G, M), C(B, M)); up(C(B, M), C(G, M), C(r1, T), C(r0, T)); up(C(d, L), C(a, L), C(A, M), C(D, M)); up(C(D, M), C(A, M), C(r0, T), C(r1, T)); up(C(A, M), C(B, M), C(r0, T)); up(C(G, M), C(D, M), C(r1, T)); }
  for (const [u0, u1, v0, v1, eave, top] of [[44, 50.5, -15, -7.6, 4.4, 6.1], [0.7, 6.1, -17.9, -12, 3.2, 5.1]]) {
    t.vault("metal #6f8290", BRICK, (v, u) => P(u, v), [[v0 - 0.3, eave], [(v0 + v1) / 2, top], [v1 + 0.3, eave]], u0, u1, 0); t.wall(BRICK, ...side(u1, v0, u0, v0), 0, eave); t.wall(BRICK, ...side(u0, v1, u1, v1), 0, eave);
    const w = u1 - u0; for (let i = 0; i < 3; i++) for (const e of [side(u1, v0, u0, v0), side(u0, v1, u1, v1)]) t.arch(GLASS, ...e, (w * (i + 0.5)) / 3, 0.8, 1, 2.6, small);
    for (const u of [u0, u1]) for (const v of [v0, (v0 + v1) / 2, v1]) t.block(TRIM, [P(u - 0.3, v - 0.35), P(u + 0.3, v - 0.35), P(u + 0.3, v + 0.35), P(u - 0.3, v + 0.35)], 0, (v === v0 || v === v1 ? eave : top) + 0.7);
  }
  t.block(BRICK, [P(45.8, -19.1), P(51.5, -19.1), P(51.5, -15), P(45.8, -15)], 0, 3.3, { top: ROOF2 });

  // The wall along the street: brick with piers, and an iron fence on top.
  if (!light) { const [a, b] = side(-4.6, -8, -4.6, 78), n = 19; t.slab(BRICK, a, b, -0.2, 0.2, -0.3, 1.5); t.slab(TRIM, a, b, -0.28, 0.28, 1.5, 1.65); t.wall(BARS, ...out(a, b, 0), 2.45, 2.52); t.wall(BARS, ...out(b, a, 0), 2.45, 2.52);
    for (let i = 0; i <= n; i++) { const p = i / n, w = far(a, b), [c, d] = [lerp(a, b, p - 0.45 / w), lerp(a, b, p + 0.45 / w)]; t.slab(BRICK, c, d, -0.45, 0.45, -0.3, 2.7); t.slab(TRIM, lerp(a, b, p - 0.6 / w), lerp(a, b, p + 0.6 / w), -0.6, 0.6, 2.7, 3); t.arch(CREAM, c, d, 0.45, 0.4, 0.5, 2.3, { flat: true, by: 0.48 }); if (i < n) for (let k = 1; k < 9; k++) { const q = lerp(a, b, p + k / 9 / n); t.bar(BARS, q, 1.6, q, 2.65, 0.05); } } }
  return t;
} };

// ---------- Fabryka Norblina ----------
// Photos: commons.wikimedia.org/wiki/Category:Norblin_Factory_in_Warsaw, mainly "2025 Warszawa - widok z Varso na Zakład Platerniczy Norblinów (1)" from above and the series "2026 Warszawa, Zakład Platerniczy Norblinów" from the streets.
// Business signs, neon and the painting on the corner house are left out.
const NORBLIN = [-1386, -853];
PLACES.norblin = { id: "norblin-factory", name: "Fabryka Norblina", building: "w977512063", replaces: ["w977512064", "w947219675", "w227922115", "w227922497", "w1487001845", "w977512065", "w824677078", "w1095128868", "w449542145", "w449542146"], spot: NORBLIN, notes: `Outlines are from OpenStreetMap. ${LASER} Floor heights, the north side and the roof machines are estimated. ${COMMONS}`, draw(light) {
  const t = factory(1819, light), P = axes([-1469.089, -831.187], 20.935, NORBLIN), H = (u, v, h) => t.at(P(u, v), h);
  const RUST = "stone #7d402f", PANEL = "metal #a58a78", FRAME = "metal #77716a", FIN = "metal #837b72", DEEP = "metal #55514d", GLASS = "glass #3c5552", GLASS2 = "glass #31454a", DECK = "concrete #9b9890", ROOF = "metal #6d7276", UNIT = "metal #9ba3a8", WHITE = light ? "windows #e6e3dc" : "paint #ebe8e1", TRIM = "paint #dad6cd", PANE = "glass #27333a", BARS = "metal #23282b", BRICK = light ? "windows #8f5e4a" : "brick #94614c", CAP = "brick #7f4f3e", STEEL = "metal #4c5357", GREEN = ["paint #55703c", "paint #64803f", "paint #48632f"];
  const FLOORS = [0, 4.4, 8.7, 13, 17.2, 21, 24.8, 28.6, 32.4], SIDES = { S: (a, b, c, d) => [[a, d], [b, d]], E: (a, b, c, d) => [[b, d], [b, c]], N: (a, b, c, d) => [[b, c], [a, c]], W: (a, b, c, d) => [[a, c], [a, d]] };
  const line = (key, r) => SIDES[key](...r).map((p) => P(...p)), rect = (a, b, c, d) => [P(a, c), P(b, c), P(b, d), P(a, d)], shrink = ([a, b, c, d], s, by) => [a + (s.W ? by : 0), b - (s.E ? by : 0), c + (s.N ? by : 0), d - (s.S ? by : 0)];
  const ribs = (m, a, b, h0, h1, step, wide, deep) => { if (light) return; const w = far(a, b), n = Math.max(1, round(w / step)); for (let i = 0; i <= n; i++) { const c = Math.min(w - wide / 2, Math.max(wide / 2, (i / n) * w)); t.box(m, a, b, c - wide / 2, c + wide / 2, h0, h1, -0.05, deep); } };
  /** One front of an office block: glass between slabs and posts, on a rust-red base or behind tall fins. */
  const front = (a, b, kind, low, top) => {
    if (kind === "fins") { t.wall(light ? "bands #77716a" : DEEP, a, b, low, top); return ribs(FIN, a, b, low, top, 1.15, 0.5, 0.4); }
    let from = low; if (kind === "rust") { t.wall(RUST, a, b, low, 17.2); from = 17.2; const w = far(a, b); for (const f of [0.17, 0.24, 0.5, 0.68, 0.9]) t.box(PANEL, a, b, w * f, w * f + 1.8, low, 17, 0, 0.08); }
    t.wall(light ? "bands #5d6a69" : GLASS, a, b, from, top); if (light) return;
    for (const h of FLOORS) if (h >= from - 0.1 && h <= top + 0.1) t.box(FRAME, a, b, 0, far(a, b), Math.max(from, h - 0.55), Math.min(top, h + 0.45), 0, 0.3);
    ribs(FRAME, a, b, from, top, 1.4, 0.2, 0.22);
  };
  /** A wing from u0 to u1 and v0 to v1. Sides that aren't named touch another wing. Its last floor stands back behind a ledge. */
  const wing = (r, s, { low = 0, top = 32.4, last = 36 } = {}) => {
    for (const [key, kind] of Object.entries(s)) front(...line(key, r), kind, kind === "rust" ? 8 : low, top);
    t.flat(DECK, rect(...r), top); if (!last) return;
    const q = shrink(r, s, 1.3); t.flat(DECK, rect(...q), last);
    for (const key of Object.keys(s)) { const [a, b] = line(key, q); t.wall(light ? "bands #6b6a66" : GLASS2, a, b, top, last); ribs(FIN, a, b, top, last, 1.05, 0.42, 0.3); t.box(FRAME, a, b, 0, far(a, b), last - 0.3, last + 0.15, -0.3, 0.35); const [c, d] = line(key, shrink(r, s, 0.12)); if (!light) t.wall("glass #7f9a96", c, d, top, top + 1); }
  };
  /** A box of upright fins on the roof, floating over a floor of glass, with machines in its open top. */
  const crown = (r, top, from = 39.4) => {
    const s = { N: 1, E: 1, S: 1, W: 1 }, q = shrink(r, s, 1), ring = rect(...r), inner = rect(...shrink(r, s, 0.5)), [a, b, c, d] = r;
    if (from > 36.5) { for (const k in s) t.wall(GLASS2, ...line(k, q), 36, from); t.flat(DEEP, ring, from, true); }
    for (const k in s) { const [i, j] = line(k, r); t.wall(light ? "bands #7d766d" : DEEP, i, j, from, top); ribs(FIN, i, j, from, top, 0.95, 0.5, 0.35); t.box(FIN, i, j, 0, far(i, j), top - 0.2, top + 0.1, -0.5, 0.38); const [x, y] = line(k, shrink(r, s, 0.5)); t.wall(DEEP, y, x, top - 2, top); }
    t.flat(light ? UNIT : ROOF, light ? ring : inner, light ? top : top - 2); if (light) return;
    for (let u = a + 2; u < b - 4; u += 4.6) for (let v = c + 2; v < d - 3.5; v += 4.4) if (t.chance() < 0.72) { const w = 2 + t.chance() * 1.8, l = 1.8 + t.chance() * 1.7, h = top - 1.2 + t.chance() * 1.1; t.block(UNIT, rect(u, u + w, v, v + l), top - 2, h); if (t.chance() < 0.4) t.turned(DEEP, P(u + w / 2, v + l / 2), [[h, 0.7], [h + 0.15, 0.7]], 10); }
  };
  const garden = (r, h, n, high) => { t.flat("paint #6f7f52", rect(...shrink(r, { N: 1, E: 1, S: 1, W: 1 }, 1.2)), h + 0.12); for (let i = 0; i < n; i++) { const p = P(mix(r[0] + 2, r[1] - 2, t.chance()), mix(r[2] + 2, r[3] - 2, t.chance())), k = high * (0.45 + 0.55 * t.chance()); t.bar("paint #5c4a3a", p, h, p, h + k * 0.5, 0.2); t.bush(t.pick(GREEN), p, h + k * 0.25, k * 0.3, k * 0.4); } };
  const g = "glass";
  // Galwan, the west block, around a planted court.
  wing([8.4, 31, 2.4, 45], { N: g, W: g, E: g }); wing([29, 54, 2.8, 23], { N: g, S: g, E: g }); wing([46.5, 56, 20, 37], { W: g, E: g }); wing([2, 30.4, 43, 78.3], { W: "fins", N: g, E: g }, { low: 5.6 }); wing([28, 48.5, 54, 78.3], { N: g }); wing([46.5, 69.7, 34.6, 78.3], { N: g, E: g, W: g });
  front(...line("S", [2, 69.7, 0, 78.3]), "rust", 8, 32.4); { const [a, b] = line("S", [3.3, 68.4, 0, 77]); t.wall(light ? "bands #6b6a66" : GLASS2, a, b, 32.4, 36); ribs(FIN, a, b, 32.4, 36, 1.05, 0.42, 0.3); const [c, d] = line("S", [2, 69.7, 0, 78.2]); if (!light) t.wall("glass #7f9a96", c, d, 32.4, 33.5); }
  for (const [v0, v1, top] of [[9.5, 15, 17.4], [15, 18.6, 21.3], [18.6, 26.5, 25], [26.5, 31, 29.5], [31, 35, 32.4]]) wing([54, 69.5, v0, v1], { N: g, E: g }, { top, last: 0 });
  crown([10, 26.7, 13.5, 35], 40.6, 36); crown([2.05, 27.4, 44, 76.6], 44.4); crown([46.8, 69.6, 36, 76.6], 44.4); garden([30.4, 46.5, 23, 54], 17.4, 16, 5); garden([29, 45.5, 58, 75], 36, 18, 6);
  // Plater, the east block. Its street front is all fins above a white wall.
  wing([81.7, 103.5, 7.6, 14.5], { W: g, N: g, E: g }, { top: 25, last: 0 }); wing([81.7, 112, 14, 78.3], { W: g, N: g, E: g }); wing([103, 134.6, 10.8, 35.5], { N: g, E: g, S: g }); wing([110, 137, 54, 78.3], { N: g }); wing([134.6, 159.3, 31.3, 78.3], { N: g, W: g, E: "fins" }, { low: 8 });
  front(...line("S", [81.7, 159.3, 0, 78.3]), "rust", 8, 32.4); { const [a, b] = line("S", [83, 158, 0, 77]); t.wall(light ? "bands #6b6a66" : GLASS2, a, b, 32.4, 36); ribs(FIN, a, b, 32.4, 36, 1.05, 0.42, 0.3); const [c, d] = line("S", [81.7, 159.3, 0, 78.2]); if (!light) t.wall("glass #7f9a96", c, d, 32.4, 33.5); }
  crown([91, 107, 22.6, 31], 40.6, 36); crown([90.4, 110.4, 31, 54], 47.7); crown([90.4, 118.6, 58, 76.6], 44.4); crown([109.5, 134.4, 14, 34.4], 40.6, 36); crown([135.3, 156.3, 39, 76.6], 44.4); garden([112, 134.6, 35.5, 54], 17.5, 14, 5); garden([119.5, 134, 57, 75], 36, 16, 6);
  { const [a, b] = line("E", [0, 159.4, 31.3, 79.4]); t.wall(WHITE, a, b, 0, 8); for (const x of [4, 10, 16, 22, 28, 34]) t.box(TRIM, a, b, x, x + 4, 1.4, 5.6, 0, 0.1); for (const x of [40, 43.6]) t.box(PANE, a, b, x, x + 2.6, 0.2, 5.2, 0, 0.08); t.box(TRIM, a, b, 0, far(a, b), 7.6, 8.1, 0, 0.3); }
  // The glass street between the two blocks.
  t.flat(light ? "glass #6f8587" : "glass #7c9294", rect(69.7, 81.7, 9.5, 78.2), 17.2); for (let v = 10; v < 79 && !light; v += 2.4) t.bar(STEEL, P(69.7, v), 17.3, P(81.7, v), 17.3, 0.22); for (let u = 70; u < 82 && !light; u += 2.35) t.bar(STEEL, P(u, 9.5), 17.32, P(u, 78.2), 17.32, 0.12);
  for (const e of [line("S", [69.7, 81.7, 0, 78.2]), line("N", [69.7, 81.7, 9.5, 0])]) { t.wall("glass #51676a", ...e, 0, 17.2); ribs(STEEL, ...e, 0, 17.2, 1.5, 0.14, 0.15); for (let h = 4; h < 17.3 && !light; h += 1.65) t.box(STEEL, ...e, 0, 12, h - 0.07, h + 0.07, 0, 0.14); }

  // The old brick workshop under the west block, with three gables on the street.
  { const [a, b] = line("S", [0, 42.3, 0, 82.4]); t.wall(BRICK, a, b, 0, 7.2); t.s.quad(ROOF, H(0, 82.7, 7.2), H(42.3, 82.7, 7.2), H(42.3, 78.2, 8.4), H(0, 78.2, 8.4)); t.wall(BRICK, P(42.3, 82.4), P(42.3, 78.2), 0, 8);
    for (let x = 2.2; x < 24; x += 3.1) t.arch(PANE, a, b, x, 1.7, 1, 4.6, { rim: CAP, bars: BARS, sill: CAP }); t.arch(PANE, a, b, 27, 3.2, 0, 5.4, { rim: CAP, bars: BARS }); for (const x of [36, 39.5]) t.arch(PANE, a, b, x, 2.2, 0.6, 4.8, { rim: CAP, bars: BARS });
    t.box(CAP, a, b, 0, 42.3, 6.7, 7.2, 0, 0.25); for (const x of [30, 33.2]) t.box(BRICK, a, b, x, x + 1.3, 0, 8.6, 0, 0.9);
    for (const [v0, v1, eave, top] of [[70.2, 82.4, 6, 9], [57.2, 70.2, 5.6, 8.2], [44, 57.2, 5.2, 7.4]]) { const [c, d] = [P(0, v0), P(0, v1)], w = v1 - v0; t.sheet(BRICK, c, d, [[0, 0], [w, 0], [w, eave], [w / 2, top], [0, eave]]); t.up(ROOF, H(0, v0, eave), H(0, v0 + w / 2, top), H(2.2, v0 + w / 2, top), H(2.2, v0, eave)); t.up(ROOF, H(0, v1, eave), H(0, v0 + w / 2, top), H(2.2, v0 + w / 2, top), H(2.2, v1, eave)); t.stroke(CAP, c, d, [[0, eave], [w / 2, top], [w, eave]], 0.35, 0.12); for (const x of [0.15, w / 2 - 0.35]) t.box(CAP, c, d, x, x + 0.7, 0, x > 1 ? eave - 0.4 : eave, 0, 0.3); for (const x of [0.17, 0.32, 0.68, 0.83]) t.arch(PANE, c, d, w * x, 1.35, 1.1, 4, { flat: true, bars: BARS, sill: CAP }); for (const x of [0.25, 0.75]) t.box("concrete #a39c90", c, d, w * x - 2, w * x + 2, 4, 4.4, 0, 0.1); } }

  // The white houses along the inner street, and the steel frames between them.
  const face = (a, b, x0, x1, step) => { const n = Math.max(1, round((x1 - x0) / step)), w = far(a, b); for (let i = 0; i < n; i++) { const x = mix(x0, x1, (i + 0.5) / n); t.arch(PANE, a, b, x, 1.4, 5.5, 7.3, { flat: true, bars: BARS, sill: TRIM }); t.arch(PANE, a, b, x, 1.7, 0.2, 3.3, { flat: true, bars: BARS }); } for (const h of [4.2, 4.7, 8.2]) t.box(TRIM, a, b, 0, w, h, h + (h > 8 ? 0.4 : 0.15), 0, h > 8 ? 0.35 : 0.12); };
  for (const [u0, u1] of [[42.4, 73.6], [80.8, 104.5], [116.8, 159.4]]) { t.vault(ROOF, WHITE, (v, u) => P(u, v), [[78.4, 9.3], [84.6, 11.4], [91.5, 8.6]], u0, u1, 0); const e = line("S", [u0, Math.min(u1, 150.6), 0, 91]); t.wall(WHITE, ...e, 0, 8.7); face(...e, 0.4, far(...e) - 0.4, 3.75); }
  { const r = [150.6, 159.4, 84.6, 97.1]; for (const k of ["S", "E", "W"]) { const e = line(k, k === "W" ? [150.6, 159.4, 91, 97.1] : r), w = far(...e); t.wall(WHITE, ...e, 0, 9.2); face(...e, 0.4, w - 0.4, 2.8); } t.up(ROOF, H(150.3, 84.6, 9.2), H(155, 84.6, 11.5), H(155, 93, 11.5), H(150.3, 97.4, 9.2)); t.up(ROOF, H(159.7, 84.6, 9.2), H(155, 84.6, 11.5), H(155, 93, 11.5), H(159.7, 97.4, 9.2)); t.up(ROOF, H(150.3, 97.4, 9.2), H(155, 93, 11.5), H(159.7, 97.4, 9.2)); }
  for (const [u0, u1, vine] of [[73.6, 80.8, true], [104.5, 116.8, false]]) { if (light) { t.flat(STEEL, rect(u0, u1, 79, 91), 4.6); continue; }
    t.block(STEEL, rect(u0, u1, 79, 91), 4.3, 4.6, { under: true }); const n = round((u1 - u0) / 0.95); for (let i = 0; i <= n; i++) { const u = mix(u0 + 0.1, u1 - 0.1, i / n); t.bar(STEEL, P(u, 91.2), 4, P(u, 91.2), 9.6, 0.13, 0.35); t.bar(STEEL, P(u, 91.2), 9.4, P(u, 79), 10.8, 0.12, 0.3); } for (let v = 80; v < 91; v += 2.6) t.bar(STEEL, P(u0, v), 10.5 - (v - 80) * 0.11, P(u1, v), 10.5 - (v - 80) * 0.11, 0.14); for (const h of [4.5, 9.5]) t.bar(STEEL, P(u0, 91.2), h, P(u1, 91.2), h, 0.2); for (const u of [u0 + 0.4, u1 - 0.4]) t.bar(STEEL, P(u, 90.6), 0, P(u, 90.6), 4.4, 0.3);
    if (vine) for (let i = 0; i < 14; i++) t.bush(t.pick(GREEN), P(i % 2 ? u0 + 0.5 + t.chance() : u1 - 0.5 - t.chance(), 91.1), 0.6 + (i >> 1) * 1.25, 0.65, 0.6); }

  // The halls along Prosta. `hall` stands on four corners, and its roof line runs from the north or west side to the other.
  const hall = (c, prof, end) => { const Q = (x, y) => { const [a, b] = [lerp(P(...c[0]), P(...c[1]), y), lerp(P(...c[3]), P(...c[2]), y)]; return lerp(a, b, x); }; t.vault(ROOF, end, Q, prof, 0, 1, 0); return [[Q(1, 0), Q(1, 1)], [Q(0, 1), Q(0, 0)]]; };
  const glazed = (a, b, h, step = 1.6) => { t.wall(light ? "bands #55706a" : "glass #3f5e55", a, b, 0, h); ribs(STEEL, a, b, 0, h, step, 0.12, 0.14); for (const y of [0.2, 3.9, h - 0.15]) t.box(STEEL, a, b, 0, far(a, b), y - 0.18, y + 0.18, 0, 0.16); };
  { const [s, n] = hall([[46.7, 105], [99.2, 105], [98.6, 120.5], [46.1, 118.1]], [[0, 8.6], [0.5, 11.7], [1, 8.2]], RUST); glazed(...s, 8.2); t.wall(WHITE, ...n, 0, 8.6); for (let x = 2; x < far(...n) - 2; x += 3.7) { t.arch(PANE, ...n, x, 2.2, 5.6, 7.4, { flat: true, bars: BARS }); t.arch(PANE, ...n, x, 2.2, 0.3, 3.4, { flat: true, bars: BARS }); } }
  { const [s, n] = hall([[107.7, 102.2], [138.8, 102.5], [138.1, 121.5], [107.4, 121]], [[0, 8.6], [0.52, 11.6], [1, 8.4]], WHITE); for (const e of [s, n]) { t.wall(WHITE, ...e, 0, 8.5); const w = far(...e); for (let i = 0; i < 9; i++) { const x = 1.6 + ((i + 0.5) / 9) * (w - 3.2); t.arch(PANE, ...e, x, 2.3, 2.2, 4.2, { flat: true, bars: BARS, sill: TRIM }); t.arch(PANE, ...e, x, 2.6, 6.2, 7.3, { flat: true, bars: BARS }); } t.box(TRIM, ...e, 0, w, 5, 5.2, 0, 0.12); }
    const r = [113.7, 134.6, 109.9, 114.2]; t.block(ROOF, rect(...r), 10.8, 14.3); for (const k of ["S", "N"]) t.box(PANE, ...line(k, r), 1, 19.9, 12, 13.7, 0, 0.08); for (const k of ["S", "N"]) ribs(STEEL, ...line(k, r), 12, 13.7, 2, 0.12, 0.14); }
  t.block(light ? "glass #46585c" : "glass #46585c", rect(99, 107.6, 108.9, 118.1), 0, 6.5, { top: ROOF });
  { const [s, n] = hall([[-10.4, 100.8], [4, 101.4], [3.6, 110.7], [-10.6, 110]], [[0, 6.9], [0.5, 8.1], [1, 6.9]], light ? "bands #55706a" : "glass #3f5e55"); glazed(...s, 6.9); glazed(...n, 6.9); }
  { const [s, n] = hall([[7.5, 118], [7.5, 93.2], [34.2, 96.5], [38.9, 118]].map(([u, v]) => [u, v]), [[0, 6.2], [0.27, 9], [0.54, 6.4], [0.78, 9], [1, 6.2]], light ? "bands #55706a" : "glass #3f5e55"); t.wall(RUST, ...s, 0, 6.2); glazed(...n, 6.2); const e = [P(7.5, 118), P(38.9, 118)]; ribs(STEEL, ...e, 0, 6.2, 1.6, 0.12, 0.16); for (const y of [0.3, 3.4, 6.1]) t.box(STEEL, ...e, 0, 31.4, y - 0.15, y + 0.15, 0, 0.18); }
  t.block("glass #3a4a4e", rect(14.2, 22, 98.4, 109.6), 6, 15.1, { top: ROOF }); for (const k of ["N", "E", "S", "W"]) { const e = line(k, [14.2, 22, 98.4, 109.6]); ribs(STEEL, ...e, 6, 15.1, 1.5, 0.14, 0.14); t.box(STEEL, ...e, 0, far(...e), 14.6, 15.2, 0, 0.2); t.box(STEEL, ...e, 0, far(...e), 11.6, 11.9, 0, 0.16); }
  t.block(DECK, rect(22, 31.6, 97, 110), 6, 9.2); if (!light) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const u = 22.4 + i * 4.6, v = 97.2 + j * 4.2, m = "paint #eeebe3", top = H(u + 2.3, v + 2.1, 14.4), c = [H(u, v, 11.8), H(u + 4.6, v, 11.8), H(u + 4.6, v + 4.2, 11.8), H(u, v + 4.2, 11.8)]; c.forEach((p, k) => { const q = c[(k + 1) % 4]; t.up(m, p, q, top); t.s.tri(m, ...[p, top, q]); t.s.tri(m, ...[q, top, p]); }); t.bar(STEEL, P(u + 2.3, v + 2.1), 9.2, P(u + 2.3, v + 2.1), 14.6, 0.14); }
  t.block(STEEL, rect(39.4, 45.5, 104.6, 114.8), 3.9, 4.25, { under: true }); t.turned("brick #a65b42", P(41.6, 116.6), [[0, 1.5], [1.6, 1.4], [1.7, 1.2], [5.2, 1.1], [5.3, 1.35], [6.1, 1.35]], 14);
  // The white corner house.
  { const r = [149.6, 159.2, 102.1, 119.7]; t.block(WHITE, rect(...r), 0, 9.7, { top: ROOF }); for (const k of ["N", "E", "S", "W"]) { const e = line(k, r), w = far(...e); t.box(TRIM, ...e, -0.3, w + 0.3, 9.3, 9.95, -0.3, 0.45); t.box(TRIM, ...e, 0, w, 4.7, 5, 0, 0.15); if (k === "S") { t.sheet(WHITE, ...e, [[0, 9.9], [w, 9.9], [w / 2, 11.4]], 0.1); continue; } const n = round(w / 2.6); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * w; for (const h of [1.2, 5.9]) t.arch(PANE, ...e, x, 1.1, h, h + 2.3, { flat: true, bars: BARS, sill: TRIM }); } for (let i = 0; i <= n; i++) t.box(TRIM, ...e, (i / n) * w - 0.2, (i / n) * w + 0.2, 0, 9.3, 0, 0.12); }
    t.up(ROOF, H(149.3, 101.8, 9.95), H(159.5, 101.8, 9.95), H(154.4, 106, 10.9)); t.up(ROOF, H(149.3, 101.8, 9.95), H(154.4, 106, 10.9), H(154.4, 119.8, 11.4), H(149.3, 119.8, 9.95)); t.up(ROOF, H(159.5, 101.8, 9.95), H(154.4, 106, 10.9), H(154.4, 119.8, 11.4), H(159.5, 119.8, 9.95)); }
  return t;
} };

// ---------- Browary Warszawskie ----------
// Photos: commons.wikimedia.org/wiki/Category:Browary_Warszawskie_complex, mainly "Biura przy Bramie, 8", "Biura przy warzelni i biura przy willi", "Grzybowska Street in Warsaw, 2025 (1)" and "(2)",
// "Browary Warszawskie complex under construction, 7" for the villa and "Haberbusch i Schiele, plac budowy, lipiec 2018" for the old brewhouse.
// The court between the houses is about 5 m below the street. The map can't cut the ground open there, because its cuts are nearly used up, so only the raised garden beside it is drawn.
const BREWERY = [-1657, -589], brewery = () => axes([-1743.371, -573.022], 19.219, BREWERY);
PLACES.browary = { id: "warsaw-breweries", name: "Browary Warszawskie", building: "w905863484", replaces: ["w697192147", "w697192148", "w1103910179", "w195234208"], spot: BREWERY, notes: `Outlines are from OpenStreetMap, except the old brewhouse, whose outline is measured from GUGiK's surface model. ${LASER} Floor heights, roof machines and the sides that no photo shows are estimated. The court below the street isn't drawn. ${COMMONS}`, draw(light) {
  const t = factory(1846, light), P = brewery(), R = (pts) => ccw(pts.map(([u, v]) => P(u, v))), GLASS = "glass #33424c", PALE = "paint #d3dcd9", WHITE = "paint #e8e8e4", GOLD = "metal #a8966b", GOLD2 = "metal #8f7f59", NIGHT = "glass #2b4660", BLACK = "metal #22282e", DECK = "concrete #a7a59d", UNIT = "metal #9ba3a8", SCREEN = "metal #777b7b", LOW = -1.6;
  const sides = (ring, fn) => ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (far(a, b) > 0.3) fn(a, b, far(a, b)); });
  const ribs = (m, a, b, h0, h1, step, wide, deep, jitter = 0) => { if (light) return; const w = far(a, b), n = Math.max(1, round(w / step)); for (let i = 0; i <= n; i++) { const c = Math.min(w - wide / 2, Math.max(wide / 2, (i / n) * w + (i && i < n ? (t.chance() - 0.5) * jitter : 0))); t.box(m, a, b, c - wide / 2, c + wide / 2, h0, h1, -0.05, deep); } };
  const machines = (ring, h) => { if (light) return; const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), inside = ([x, y]) => ring.every((a, i) => { const b = ring[(i + 1) % ring.length], n = facing(a, b); return (x - a[0]) * n[0] + (y - a[1]) * n[1] < -2.2; }), c = cos(0.3354), d = sin(0.3354); for (let x = Math.min(...xs); x < Math.max(...xs); x += 4.6) for (let y = Math.min(...ys); y < Math.max(...ys); y += 4.3) if (inside([x, y]) && t.chance() < 0.6) { const w = 0.9 + t.chance() * 0.9, l = 0.8 + t.chance() * 0.9, top = h + 0.8 + t.chance() * 1.2; t.block(UNIT, [[-w, -l], [w, -l], [w, l], [-w, l]].map(([i, j]) => [x + i * c - j * d, y + i * d + j * c]), h, top); if (t.chance() < 0.4) t.turned(SCREEN, [x, y], [[top, 0.6], [top + 0.14, 0.6]], 9); } };
  /** Floors of glass between pale bands, with broad posts. */
  const banded = (ring, h0, h1, floor, { band = PALE, high = 0.85, post = 4.6, wide = 0.55, thin = 1.5, plant = true } = {}) => {
    const r = ccw(ring), n = round((h1 - Math.max(0, h0)) / floor), base = Math.max(0, h0);
    sides(r, (a, b, w) => { t.wall(light ? "bands #9aa3a2" : GLASS, a, b, h0 || LOW, h1); if (light) return; for (let i = 0; i <= n; i++) { const h = base + ((h1 - base) * i) / n; t.box(band, a, b, 0, w, i ? h - high / 2 : h - 1.6, i === n ? h + 0.5 : h + high / 2, -0.1, 0.3); } ribs(BLACK, a, b, base, h1, thin, 0.09, 0.08); if (post) ribs(band, a, b, base, h1, post, wide, 0.27, 1.4); });
    t.flat(DECK, r, h1 + 0.05); if (!light) sides(r, (a, b) => t.wall(band, b, a, h1, h1 + 0.5)); if (plant) machines(r, h1);
  };
  /** Upper floors that stand back, behind upright golden blades. */
  const golden = (ring, h0, h1) => { const r = ccw(ring); sides(r, (a, b, w) => { t.wall(light ? "bands #8d8261" : "glass #3b3f3c", a, b, h0, h1); ribs(GOLD, a, b, h0, h1, 1.05, 0.38, 0.35); const mid = (h0 + h1) / 2; for (const h of [h0 + 0.2, mid, h1]) t.box(h === mid ? GOLD2 : GOLD, a, b, 0, w, h - 0.22, h + 0.25, -0.1, 0.38); }); t.flat(DECK, r, h1); machines(r, h1); };
  const screen = (ring, h0, h1) => { const r = ccw(ring); sides(r, (a, b) => { t.wall(light ? SCREEN : "metal #62686a", a, b, h0, h1); ribs(SCREEN, a, b, h0, h1, 0.8, 0.3, 0.12); }); t.flat(UNIT, r, h1 - (light ? 0 : 0.6)); if (!light) sides(r, (a, b) => t.wall(SCREEN, b, a, h1 - 0.6, h1)); };

  // Biura przy Bramie, in four steps of two floors each.
  banded(R([[7.5, 41.9], [22.4, 44.4], [22, 50.9], [47.4, 53], [47.6, 46.9], [75.4, 49.1], [74.4, 60.9], [67, 65.5], [43.6, 63.8], [5.3, 61.4]]), 0, 24.6, 3.52);
  banded(R([[5.3, 61.4], [43.6, 63.8], [41.3, 73], [4.5, 70.9]]), 0, 31.7, 3.52); banded(R([[4.5, 70.9], [41.3, 73], [42.3, 81.6], [3.9, 79.4]]), 0, 38.8, 3.52); banded(R([[3.9, 79.4], [42.3, 81.6], [41.9, 84.7], [36.7, 85.8], [33.9, 92.8], [0, 90.2]]), 0, 45.8, 3.52);
  // Biura przy Willi: dark glass in three steps, with golden north faces and a golden portal on the corner.
  for (const [pts, top] of [[[[93.7, 61.4], [137.2, 64.9], [136.4, 76], [92.6, 72.2]], 32.3], [[[92.6, 72.2], [136.4, 76], [135.5, 86.9], [89, 83.2]], 42.8], [[[89, 83.2], [135.5, 86.9], [134.4, 100.6], [88.1, 97]], 54.2]]) {
    const r = R(pts), n = round(top / 3.65); sides(r, (a, b, w) => { const f = facing(a, b), north = f[0] * sin(-0.3354) + f[1] * cos(0.3354) > 0.8; t.wall(light ? (north ? "bands #7d734f" : "glass #2f4d69") : north ? GOLD2 : NIGHT, a, b, LOW, top); if (light) return; for (let i = 1; i <= n; i++) { const h = (top * i) / n; t.box(BLACK, a, b, 0, w, h - 0.25, h + (i === n ? 0.7 : 0.25), -0.1, 0.12); } if (north) { ribs(GOLD, a, b, LOW, top, 1.4, 0.5, 0.35); return; } ribs(BLACK, a, b, LOW, top, 1.45, 0.12, 0.3); ribs("glass #48708f", a, b, top * 0.3, top, 5.8, 1.1, 0.05, 3); });
    t.flat(DECK, r, top); if (!light) sides(r, (a, b) => t.wall(BLACK, b, a, top, top + 0.7)); machines(r, top);
  }
  { const [a, b] = [P(88.1, 97), P(134.4, 100.6)]; for (const x of [0, 6.2, 12.4]) t.box(GOLD, a, b, x, x + 0.9, LOW, 7.3, 0, 0.7); t.box(GOLD, a, b, 0, 13.3, 6.5, 7.5, 0, 0.75); t.box(GOLD2, a, b, 13.3, far(a, b), 6.9, 7.3, 0, 0.4); }
  // Biura przy Warzelni, around three sides of the court.
  const opts = { band: WHITE, high: 0.75, post: 2.9, wide: 0.45, thin: 1.45, plant: false }, north = [[95.4, 3], [97.1, 0.2], [207.8, 11.9], [207.8, 34.5], [119.5, 25.2], [93.8, 24.9]], west = [[94.6, 14], [118, 16], [116, 25], [113.9, 46.7], [92.2, 45]];
  banded(R(north), 0, 22.6, 3.77, opts); banded(R(west), 0, 22.6, 3.77, opts);
  golden(R([[97.4, 3], [98.4, 2.4], [205, 13.6], [205, 31.8], [119.5, 22.8], [97, 22]]), 22.6, 30.1); golden(R([[94.4, 16], [114.2, 17.4], [111.6, 44.6], [92.9, 43]]), 22.6, 30.1);
  screen(R([[101, 5.2], [142, 9.6], [140.8, 20.4], [101, 18]]), 30.1, 33.9); screen(R([[150, 11], [200, 16.4], [199.4, 26], [170, 23], [170, 18.6], [149.6, 16.4]]), 30.1, 32); screen(R([[99, 20], [110, 20.8], [108.6, 34], [98, 33.2]]), 30.1, 32);
  banded(R([[190.5, 31], [207.8, 32.8], [207.8, 72], [199.6, 72], [187.4, 71.4]]), 0, 15.8, 3.95, opts); banded(R([[190.3, 33], [201, 34], [201, 80], [186.8, 80]]), 0, 19.5, 3.9, opts); banded(R([[187.4, 70.9], [207.8, 72], [207.8, 106.3], [184.8, 104.4]]), 0, 19.5, 3.9, opts);
  golden(R([[192.2, 72.4], [206.6, 73.2], [206.6, 105], [190.8, 103.6]]), 19.5, 26.8);
  // The old brewhouse behind them, with its tall slots of windows.
  { const r = R([[124.8, -17.4], [147, -14.6], [145.4, 0.9], [125, -3.1]]), CREAM = "paint #cdbf9f", STONE = "paint #dccfb2", PANE = "glass #2a3338"; sides(r, (a, b, w) => { t.wall(light ? "windows #cdbf9f" : CREAM, a, b, LOW, 22.3); const n = Math.max(3, round(w / 4.4)), step = w / n; t.box(STONE, a, b, -0.3, w + 0.3, 21.5, 22.4, -0.3, 0.5); t.box(STONE, a, b, 0, w, 5, 5.4, 0, 0.25); t.box(STONE, a, b, 0, w, 19.4, 19.7, 0, 0.2); for (let i = 0; i < n; i++) { const x = (i + 0.5) * step; for (const [h0, h1] of [[6.6, 9.4], [10.8, 13.6], [15, 18.6]]) for (const d of [-0.95, 0, 0.95]) t.arch(PANE, a, b, x + d, 0.55, h0, h1, { flat: true, sill: STONE }); t.arch(PANE, a, b, x, 2.4, 0.2, 3.8, { flat: true, bars: BLACK }); } for (let i = 0; i <= n; i++) t.box(STONE, a, b, i * step - 0.3, i * step + 0.3, 5.4, 19.4, 0, 0.18); }); t.flat("concrete #97948b", r, 22.4); machines(r, 22.4); }
  // The garden on the roof of the old cellars.
  { const pts = [[133, 28.5], [148, 30.1], [182.3, 33.6], [179.4, 64.5], [135.8, 60], [137.4, 44.5], [132.4, 43.6]], r = R(pts); t.block("brick #a5674f", r, LOW, 1.45, { top: "paint #a39c8d" }); if (!light) sides(r, (a, b) => { t.slab("concrete #b9b4a8", a, b, -0.5, 0.06, 1.45, 1.7); t.bar(BLACK, a, 2.6, b, 2.6, 0.07); const n = Math.max(1, round(far(a, b) / 2)); for (let i = 0; i <= n; i++) { const p = lerp(a, b, i / n); t.bar(BLACK, p, 1.6, p, 2.6, 0.06); } });
    for (const [u, v] of [[150, 36], [158, 37], [165, 38], [172, 38], [178, 38.5], [149, 45], [163, 46], [170, 47], [176, 48], [150, 53], [157, 54], [162, 55], [175, 56], [147, 64], [155, 64.5], [161, 65], [167, 66]]) { const p = P(u, v), g = v > 62 ? 0 : 1.45, h = 6 + t.chance() * 2.4; if (v <= 62) t.turned("metal #7b4a35", p, [[g, 1.7], [g + 0.6, 1.7]], 8); t.bar("paint #5c4a3a", p, g, p, g + h * 0.5, 0.22); t.bush(t.pick(["paint #55703c", "paint #64803f", "paint #48632f"]), p, g + h * 0.3, 1.9, h * 0.38); } }
  return t;
} };

// ---------- Willa Schielego ----------
PLACES.willa = { id: "schiele-villa", name: "Willa Schielego", building: "w195234209", spot: [-1578, -606], notes: `The outline is from OpenStreetMap. ${LASER} The north side is estimated. ${COMMONS}`, draw(light) {
  const t = factory(1880, light), SPOT = [-1578, -606], P = axes([-1743.371, -573.022], 19.219, SPOT), WALL = light ? "windows #e6e0d1" : "paint #ebe5d7", TRIM = "paint #f3eee3", PANE = "glass #2c363c", BARS = "paint #efeae0", ROOF = "metal #656b70", LOW = -1.2, TOP = 13.2;
  const r = ccw([P(147.6, 82.1), P(178.6, 84.9), P(177, 99), P(146.4, 96.5)]);
  r.forEach((a, i) => { const b = r[(i + 1) % 4], w = far(a, b), long = w > 20;
    t.wall(WALL, a, b, LOW, TOP);
    const bays = long ? [[2.3, 1], [4.3, 1], [7.7, 0], [9.8, 0], [11.9, 0], [w / 2, 2], [w - 11.9, 0], [w - 9.8, 0], [w - 7.7, 0], [w - 4.3, 1], [w - 2.3, 1]] : [[w * 0.14, 1], [w * 0.38, 0], [w * 0.62, 0], [w * 0.86, 1]];
    if (long && !light) for (const [x0, x1] of [[-0.35, 6.4], [w / 2 - 2.1, w / 2 + 2.1], [w - 6.4, w + 0.35]]) t.box(WALL, a, b, x0, x1, LOW, TOP - 1.3, -0.1, 0.4);
    for (const [x, k] of bays) { const by = long && k ? 0.45 : 0.05, wide = k === 2 ? 1.8 : 1.15; if (k === 2 && i === 0) t.arch("paint #7a4526", a, b, x, 1.7, 0.2, 3.9, { by, rim: TRIM, flat: true }); else t.arch(PANE, a, b, x, wide, 1.7, 4.2, { by, rim: TRIM, bars: BARS, sill: TRIM, flat: true }); t.arch(PANE, a, b, x, wide, 6.8, 9.4, { by, rim: TRIM, bars: BARS, sill: TRIM, flat: true }); t.box(TRIM, a, b, x - wide / 2 - 0.4, x + wide / 2 + 0.4, 9.75, 10, 0, by + 0.35); t.box(TRIM, a, b, x - wide / 2 - 0.3, x + wide / 2 + 0.3, 4.5, 4.7, 0, by + 0.25); if (!light && k !== 1) t.sheet(TRIM, a, b, [[x - wide / 2 - 0.4, 10], [x + wide / 2 + 0.4, 10], [x, 10.55]], by + 0.3); }
    for (const [h0, h1, d] of [[LOW, 0.7, 0.5], [5.4, 5.8, 0.6], [6.1, 6.3, 0.5], [10.9, 11.2, 0.55], [11.4, 11.9, 0.85]]) t.box(TRIM, a, b, -d, w + d, h0, h1, -0.05, d);
    if (light) return; t.wall(WALL, b, a, 11.9, TOP); for (let x = 0.3; x < w; x += 0.42) t.box(TRIM, a, b, x, x + 0.2, 12.15, 12.95, 0.25, 0.42); for (let x = 0; x <= w + 0.1; x += w / (long ? 6 : 2)) t.box(TRIM, a, b, x - 0.4, x + 0.4, 11.9, TOP + 0.1, 0.05, 0.5); t.box(TRIM, a, b, -0.5, w + 0.5, 12.95, TOP + 0.05, 0.05, 0.55); for (let x = 0.3; x < w; x += 0.7) t.box(TRIM, a, b, x, x + 0.3, 11.15, 11.4, 0, 0.75);
  });
  // A low hipped roof with two chimneys behind the balustrade.
  const [a, b, c, d] = r, H = (p, h) => t.at(p, h), m0 = lerp(a, d, 0.5), m1 = lerp(b, c, 0.5), k = far(a, d) / 2 / far(m0, m1), e0 = lerp(m0, m1, k), e1 = lerp(m0, m1, 1 - k); t.up(ROOF, H(a, 12.6), H(b, 12.6), H(e1, 15.5), H(e0, 15.5)); t.up(ROOF, H(d, 12.6), H(c, 12.6), H(e1, 15.5), H(e0, 15.5)); t.up(ROOF, H(a, 12.6), H(d, 12.6), H(e0, 15.5)); t.up(ROOF, H(b, 12.6), H(c, 12.6), H(e1, 15.5));
  for (const f of [0.36, 0.64]) { const p = lerp(lerp(a, b, f), lerp(d, c, f), 0.3), q = lerp(p, lerp(d, c, f), 0.12); t.slab(WALL, p, q, -0.5, 0.5, 13, 16.6); t.slab(TRIM, p, q, -0.62, 0.62, 16.6, 16.9); }
  return t;
} };

// ---------- On the map ----------
const folder = new URL("../../../places/pl/warsaw/", import.meta.url).pathname, json = (f) => JSON.parse(readFileSync(`${folder}${f}`, "utf8")), chosen = process.argv.slice(2), place = json("place.json");
for (const [key, o] of Object.entries(PLACES)) {
  if (chosen.length && !chosen.includes(key)) continue;
  const whole = o.draw(false), plain = o.draw(true), read = async (t) => (await readGlb(glb(t.s))).soup, s = await read(whole), { triangles, high } = whole.size(), { corners, faces } = await lightShape(await read(plain));
  const model = { id: o.id, name: o.name, building: o.building, by: "pablo-mano", at: spotOf(o.spot), source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/warsaw-wola.mjs", license: "ODbL-1.0", near: true, ...(o.hollow && { hollow: true }), ...(o.open && { open: true }), replaces: o.replaces ?? [], notes: `Drawn in code by site/scripts/art/warsaw-wola.mjs. ${o.notes}`, corners, faces };
  const scene = json("scene.json"), outlines = outlinesOf(scene);
  if (!outlines.has(o.building)) outlines.set(o.building, []);
  const bad = checkModel(model, `${o.id}.json`, { center: place.center, reach: scene.reach, outlines });
  if (bad.length) throw new Error(bad.join("\n"));
  const { full, small, faces: kept } = await packNear(s, { sheet: null, spots: [] });
  writeFileSync(`${folder}near/${o.id}.bin`, full); writeFileSync(`${folder}near/${o.id}-small.bin`, small);
  saveModel(folder, model);
  writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(scene, model, place.center)));
  console.log(`${o.name}: ${high.toFixed(1)} m, ${triangles} triangles drawn, ${kept} kept in ${round(full.length / 1024)} KB, on a phone ${round(small.length / 1024)} KB, from far away ${faces.reduce((n, f) => n + (f.length - 2) / 3, 0)} in ${round(JSON.stringify(model).length / 1024)} KB`);
}
