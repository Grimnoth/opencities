// Landmarks of Valdivia, in code: the submarine O'Brien, Torreón Los Canelos, the roofs of the river market, the tower of Hotel Dreams, the bridges Pedro de Valdivia, Calle-Calle, Cau Cau and Río Cruces, the riverfront with its boats and sea lions, and the old center: Torreón del Barro and two houses of the German settlers. The Plaza de la República is in valdivia-plaza.mjs.
// node site/scripts/art/valdivia.mjs OUT_FOLDER [places/cl/valdivia]
// With the place's folder it also puts the hotel, the bridges and the riverfront on the map. Then run npm run new again, as LESSONS.md says, so the ground and the roads follow the bridges.
// Outlines are OpenStreetMap's. Shapes and colors come from openly licensed photos, listed in places/cl/valdivia/SOURCES.md. Heights are estimated.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, mix, round, shape } from "./tools.mjs";

const [out, folder] = process.argv.slice(2), SOURCE = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/valdivia.mjs";
if (!out) throw new Error("Usage: node site/scripts/art/valdivia.mjs OUT_FOLDER");
mkdirSync(out, { recursive: true });
const { PI, cos, sin, sign, abs } = Math, rad = (d) => (d * PI) / 180;
/** Meters forward, to the right and up, for something that faces a compass direction, as east, up and south. */
const facing = (degrees) => { const c = cos(rad(degrees)), s = sin(rad(degrees)); return (f, r, u) => [f * s + r * c, u, -(f * c - r * s)]; };

// The submarine, 90 m long. The bow points north. Height 0 is the water.
{
  const s = shape(), p = facing(11), black = "metal #22262a", deck = "metal #30353a", rust = "paint #5a3b31";
  // Along the hull: half its width at the water, and how high its round back and the flat casing on it stand.
  const half = [[-45, 0.25], [-40, 1.4], [-32, 2.8], [-22, 3.7], [-10, 4.05], [26, 4.05], [34, 3.4], [40, 2.1], [44, 0.7], [45, 0.3]];
  const back = [[-45, 0.3], [-38, 0.9], [-24, 1.9], [-10, 2.3], [30, 2.3], [38, 2.8], [45, 3.2]];
  const spots = [-45, -43, -40, -36, -32, -27, -22, -16, -10, 0, 10, 18, 26, 30, 34, 37, 40, 42, 44, 45], N = 14;
  const rings = spots.map((f) => Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * PI, w = along(half, f), h = along(back, f); return p(f, w * cos(a), -1.2 + (h + 1.2) * sin(a) ** 0.8); }));
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < N; k++) s.quad(black, rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]);
  for (const [r, turn] of [[rings[0], 0], [rings.at(-1), 1]]) for (let k = 1; k < N; k++) s.tri(black, ...(turn ? [r[0], r[k], r[k + 1]] : [r[0], r[k + 1], r[k]]));
  // The casing that people walk on.
  const wide = [[-40, 0.3], [-34, 1], [-20, 1.5], [30, 1.6], [40, 1.3], [44.6, 0.5]], high = [[-40, 1.4], [-30, 2.6], [-15, 3.3], [44.6, 3.5]];
  const walk = [-40, -34, -28, -20, -10, 0, 10, 20, 30, 36, 40, 44.6];
  for (let i = 0; i + 1 < walk.length; i++) {
    const [a, b] = [walk[i], walk[i + 1]], [wa, wb, ha, hb] = [along(wide, a), along(wide, b), along(high, a), along(high, b)];
    s.quad(deck, p(a, -wa, ha), p(a, wa, ha), p(b, wb, hb), p(b, -wb, hb));
    s.quad(black, p(a, wa * 1.25, 0.6), p(b, wb * 1.25, 0.6), p(b, wb, hb), p(a, wa, ha));
    s.quad(black, p(b, -wb * 1.25, 0.6), p(a, -wa * 1.25, 0.6), p(a, -wa, ha), p(b, -wb, hb));
  }
  s.quad(black, p(44.6, 0.6, 0.6), p(44.6, -0.6, 0.6), p(44.6, -0.5, 3.5), p(44.6, 0.5, 3.5));
  // An upright shape with rounded ends: the sail, and the sonar dome over the bow.
  const loaf = (m, mid, long, w, levels) => s.skin(m, levels.map(([u, k, shift = 0]) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * PI; return p(mid + shift + (long / 2) * k * sign(sin(a)) * abs(sin(a)) ** 0.8, w * (0.35 + 0.65 * k) * cos(a), u); })));
  loaf(black, 7.5, 9, 0.95, [[3, 1.04], [6, 1], [8.4, 0.97], [8.7, 0.9]]);
  loaf(black, 40.3, 10.5, 1.75, [[3.3, 0.88], [3.9, 1], [4.9, 1], [5.5, 0.9], [5.9, 0.68], [6.05, 0.35]]);
  // Bow planes, folded up beside the casing, and the rudder.
  for (const side of [-1, 1]) s.bar(black, p(30, side * 2.1, 2.6), p(30, side * 2.1, 6.2), 0.3, 2.3);
  s.bar(black, p(-42.6, 0, 0), p(-42.6, 0, 2.2), 0.3, 2);
  // Masts on the sail, and the rail along the casing.
  for (const [f, u] of [[9.2, 10.6], [7.6, 11.2], [6.2, 10.1]]) s.bar(deck, p(f, 0, 8.6), p(f, 0, u), 0.22);
  for (const side of [-1, 1]) for (let f = -16; f <= 32; f += 4) {
    if (f > 1 && f < 13) continue;
    s.bar(deck, p(f, side * 1.35, 3.2), p(f, side * 1.35, 4.5), 0.07);
    if (f + 4 <= 32 && f !== 0) s.bar(deck, p(f, side * 1.35, 4.45), p(f + 4, side * 1.35, 4.45), 0.05);
  }
  for (const side of [-1, 1]) s.bar(rust, p(-20, side * 4.02, 0.12), p(26, side * 4.1, 0.12), 0.12, 0.3);
  writeFileSync(`${out}/obrien.glb`, glb(s));
}

/** A piece of a round wall, between two directions and two distances from the middle. */
const arc = (s, a0, a1, r0, r1, y0, y1, m) => {
  const q = (a, r, y) => [r * cos(a), y, -r * sin(a)];
  s.quad(m, q(a0, r1, y0), q(a1, r1, y0), q(a1, r1, y1), q(a0, r1, y1)); s.quad(m, q(a1, r0, y0), q(a0, r0, y0), q(a0, r0, y1), q(a1, r0, y1));
  s.quad(m, q(a0, r0, y1), q(a0, r1, y1), q(a1, r1, y1), q(a1, r0, y1)); s.quad(m, q(a0, r0, y0), q(a0, r1, y0), q(a0, r1, y1), q(a0, r0, y1)); s.quad(m, q(a1, r1, y0), q(a1, r0, y0), q(a1, r0, y1), q(a1, r1, y1));
};

// Torreón Los Canelos: a dark round tower that narrows upward, with a stone band, square gun ports and battlements, on a low planted terrace.
{
  const s = shape(), stone = "stone #57504a", dark = "stone #2a2725", red = "paint #97432f", grass = "paint #5f7d42", n = 32, foot = 1.2;
  s.skin(red, [round(6.4, -1, 8), round(6.4, foot, 8)], { cap: false });
  s.skin(grass, [round(6.4, foot, 8), round(5.6, foot + 0.05, 8)]);
  s.skin(stone, [[2.95, foot - 0.2], [2.9, foot + 0.3], [2.65, foot + 0.35], [2.45, foot + 4.1], [2.56, foot + 4.15], [2.56, foot + 4.4], [2.4, foot + 4.45], [2.33, foot + 7]].map(([r, u]) => round(r, u, n)));
  const teeth = 9;
  for (let i = 0; i < teeth; i++) { const a = (i / teeth) * 2 * PI, w = (2 * PI) / teeth * 0.72; for (let k = 0; k < 3; k++) arc(s, a + (w * k) / 3, a + (w * (k + 1)) / 3, 1.95, 2.34, foot + 6.9, foot + 7.75, stone); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + 0.35; arc(s, a - 0.13, a + 0.13, 2.2, 2.42, foot + 5.05, foot + 5.65, dark); }
  writeFileSync(`${out}/canelos.glb`, glb(s));
}

// The river market: colored awnings in a long row along the water, hung from pairs of white masts.
{
  const s = shape(), p = facing(195.4), white = "paint #e9e9e4", wood = "paint #6b5a49", steel = "metal #9aa0a2", floor = "concrete #8d8b84";
  const colors = ["#c8404a", "#ece8dd", "#d9a53a", "#4f6d86", "#c8404a", "#3f5f4e", "#d9a53a", "#ece8dd", "#c8404a", "#4f6d86", "#d9a53a"], long = 78, bay = long / colors.length, side = 6.4;
  colors.forEach((c, i) => {
    const a = -long / 2 + i * bay, b = a + bay, m = `paint ${c}`, arch = 6;
    for (const r of [-1, 1]) for (let k = 0; k < arch; k++) {
      // Each awning sags a little between the middle of the market and its edge.
      const at = (t) => [r * side * t, 4.7 - 1.7 * t - 0.35 * sin(PI * t)], [r0, u0] = at(k / arch), [r1, u1] = at((k + 1) / arch), top = [p(a + 0.08, r0, u0), p(b - 0.08, r0, u0), p(b - 0.08, r1, u1), p(a + 0.08, r1, u1)];
      const l = r > 0 ? top : [...top].reverse(); s.quad(m, ...l); s.quad(m, ...[...l].reverse());
    }
    for (const r of [-side, side]) s.bar(wood, p(a, r, 0), p(a, r, 3), 0.18);
    for (const r of [-0.7, 0.7]) { s.bar(white, p(a, r, 0), p(a, r, 8.6), 0.16); s.bar(steel, p(a, r, 8.3), p(a, sign(r) * side, 3.05), 0.04); }
    // Stalls on both sides of the walkway.
    for (const r of [-4.6, 4.6]) { const y = 0.95, q = [p(a + 0.9, r - 0.7, y), p(a + 0.9, r + 0.7, y), p(b - 0.9, r + 0.7, y), p(b - 0.9, r - 0.7, y)]; s.quad(white, ...q); s.quad(white, ...[...q].reverse()); s.bar(wood, p(a + 0.9, r, 0.45), p(b - 0.9, r, 0.45), 1.2, 0.9); }
  });
  for (const r of [-side, side]) s.bar(steel, p(-long / 2, r, 3), p(long / 2, r, 3), 0.1);
  s.bar(steel, p(-long / 2, 0, 4.72), p(long / 2, 0, 4.72), 0.12);
  s.bar(floor, p(-long / 2, 0, -0.45), p(long / 2, 0, -0.45), 13.4, 1);
  writeFileSync(`${out}/feria.glb`, glb(s));
}

/** Saves a model, and puts it on the map when the place's folder is given. */
async function add(file, s, o, plain) {
  writeFileSync(`${out}/${file}.glb`, glb(s));
  if (plain) writeFileSync(`${out}/${file}-plain.glb`, glb(plain));
  if (folder) await addLandmark(folder, `${out}/${file}.glb`, { by: "luisns", source: SOURCE, license: "MIT", ...(plain && { plain: `${out}/${file}-plain.glb` }), ...o }, console.log);
}

// Hotel Dreams: a plain slab on purpose, because the building is recent. Its leaning walls and the open ribs above its roof are left out.
{
  const p = facing(151), white = "paint #e6e6df", glass = "glass #2f5f5a", roof = 57, s = shape(), corner = [[11.5, -18], [11.5, 18], [-11, 18], [-11, -18]];
  corner.forEach(([f, r], i) => { const [g, q] = corner[(i + 1) % 4]; s.quad(glass, p(f, r, 0), p(g, q, 0), p(g, q, roof), p(f, r, roof)); });
  s.quad(white, ...corner.map(([f, r]) => p(f, r, roof)));
  // Plain bands stand for the floors.
  for (let u = 4; u < roof; u += 3.8) corner.forEach(([f, r], i) => { const [g, q] = corner[(i + 1) % 4]; s.bar(white, p(f, r, u), p(g, q, u), 0.4, 1.3); });
  await add("dreams", s, { building: "w1054267102", name: "Hotel Dreams Pedro de Valdivia", at: [-39.811474, -73.246613], notes: "A plain slab on purpose, because the building is recent. Its leaning walls and the open ribs above its roof are left out. The roof at 57 m is estimated from openly licensed photos and OpenStreetMap's 75.5 m, which is the height of the ribs. Google's Open Buildings 2.5D Temporal reads a roof of 48 m." });
}

// The bridges. Each is a girder that is deep over its two river piers and thin in the middle of its spans, between two thick piers near the banks.
/** `ends` are OpenStreetMap's, with the road's height above the map's zero. `s` runs from the first to the second, and `m` to the right. */
async function bridge(file, { ends, rise, piers, left, right, face, soffit, stone, water, walks, lamps, thin = 1.7, deep = 6.8, thick = [4.5, 6.5], ...o }) {
  const s = shape(), KY = 111320, KX = KY * cos(rad(ends[0][0])), [A, B] = ends, dx = (B[1] - A[1]) * KX, dy = (B[0] - A[0]) * KY, long = Math.hypot(dx, dy), e = dx / long, n = dy / long;
  const road = (t) => mix(A[2], B[2], t / long) + rise * 4 * (t / long) * (1 - t / long), base = Math.round(road(long / 2) * 10) / 10;
  const p = (t, m, h) => { const k = t - long / 2; return [k * e + m * n, h - base, -(k * n - m * e)]; };
  // How far the girder reaches under the road.
  const [a, b, c, d] = piers, bow = (x) => thin + (deep - thin) * (1 - Math.min(1, x)) ** 2;
  const depth = (t) => (t <= a || t >= d ? 1.6 : t < b ? bow((b - t) / (b - a)) : t > c ? bow((t - c) / (d - c)) : bow(Math.min(t - b, c - t) / ((c - b) / 2)));
  const stops = [...new Set([0, a / 2, a, ...[[a, b], [b, c], [c, d]].flatMap(([x, y]) => Array.from({ length: 16 }, (_, i) => mix(x, y, (i + 1) / 16))), (d + long) / 2, long])];
  /** A long solid between two sides, from `top` down to `low`. */
  const run = (m, l, r, top, low, under = m) => {
    const rows = stops.map((t) => [p(t, l, low(t)), p(t, r, low(t)), p(t, r, top(t)), p(t, l, top(t))]);
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 4; k++) s.quad(k ? m : under, rows[i][(k + 1) % 4], rows[i][k], rows[i + 1][k], rows[i + 1][(k + 1) % 4]);
    s.quad(m, ...rows[0]); s.quad(m, ...rows.at(-1).toReversed());
  };
  run(soffit, left + 0.3, right - 0.3, (t) => road(t) - 0.35, (t) => road(t) - 0.9);
  for (const [l, r] of [[left + 0.9, left + 1.7], [right - 1.7, right - 0.9]]) run(face, l, r, (t) => road(t) - 0.6, (t) => road(t) - depth(t), soffit);
  for (const [l, r] of walks) run("concrete #a9a79f", l, r, (t) => road(t) + 0.1, (t) => road(t) - 0.8);
  const block = (t, thick, l, r, top) => s.skin(stone, [water - 3, top].map((h) => [p(t - thick / 2, l, h), p(t - thick / 2, r, h), p(t + thick / 2, r, h), p(t + thick / 2, l, h)].toReversed()));
  for (const t of [a, d]) block(t, thick[0], left + 0.3, right - 0.3, road(t) - 0.6);
  for (const t of [b, c]) block(t, thick[1], left - 0.2, right + 0.2, road(t) - deep + 0.3);
  // Railings, with a post every 4 m, and lamps.
  for (const m of [left + 0.12, right - 0.12]) {
    for (let t = 1; t < long; t += 4) s.bar("metal #4a5356", p(t, m, road(t)), p(t, m, road(t) + 1.15), 0.1);
    for (const u of [0.4, 0.75, 1.12]) for (let i = 0; i + 1 < stops.length; i++) s.bar("metal #4a5356", p(stops[i], m, road(stops[i]) + u), p(stops[i + 1], m, road(stops[i + 1]) + u), 0.08);
  }
  for (let t = 14; t < long; t += 28) for (const m of lamps) { const h = road(t), k = m > 0 ? -1 : 1; s.bar("metal #b9bdbb", p(t, m, h), p(t, m, h + 8.5), 0.16); s.bar("metal #b9bdbb", p(t, m, h + 8.5), p(t, m + k * 1.8, h + 8.8), 0.12); s.bar("lamp #ffe2ad", p(t, m + k * 1.4, h + 8.72), p(t, m + k * 2.1, h + 8.82), 0.3, 0.14); }
  const six = (v) => Math.round(v * 1e6) / 1e6, spot = (t) => [six(mix(A[0], B[0], t / long)), six(mix(A[1], B[1], t / long))];
  await add(file, s, { ...o, at: spot(long / 2), road: { height: base, width: o.width, ends: [spot(0), spot(long)], along: Array.from({ length: 9 }, (_, i) => [...spot((i / 8) * long), Math.round(road((i / 8) * long) * 10) / 10]) } });
}
const guess = "The spots of the piers, the depths, the colors and the road's height over the water are estimated from openly licensed photos.";
const concrete = { face: "concrete #b7b1a2", soffit: "concrete #a39c8b", stone: "concrete #8f897b" };
await bridge("pedro", { ends: [[-39.811238, -73.25046, 8], [-39.8117886, -73.2474653, 7.4]], rise: 3.8, piers: [42, 102, 172, 226], left: -6, right: 6, walks: [[-6, -4.4], [4.4, 6]], lamps: [-5.7, 5.7], water: 0, width: 12, ...concrete, building: "w434943015", name: "Puente Pedro de Valdivia", notes: `The ends and the 12 m width are OpenStreetMap's. ${guess}` });
await bridge("calle-1", { ends: [[-39.8175496, -73.227932, 6], [-39.8188907, -73.229873, 7.5]], rise: 3.6, piers: [22, 78, 148, 202], left: -3.7, right: 4.9, walks: [[-3.7, -3.4], [3.3, 4.9]], lamps: [4.6], water: 0, width: 7.4, face: "concrete #d3d1c8", soffit: "concrete #b5b2a8", stone: "concrete #958f82", building: "w38063073", name: "Puente Calle-Calle 1", notes: `The bridge of 1945. Its ends are OpenStreetMap's. ${guess}` });
await bridge("calle-2", { ends: [[-39.818972, -73.2298, 7.5], [-39.8175924, -73.2278634, 6]], rise: 3.6, piers: [23, 78, 148, 203], left: -3.7, right: 4.9, walks: [[-3.7, -3.4], [3.3, 4.9]], lamps: [4.6], water: 0, width: 7.4, face: "metal #7f97ae", soffit: "metal #c9ced0", stone: "concrete #958f82", building: "w103424341", name: "Puente Calle-Calle 2", notes: `The steel and concrete bridge of 1997, beside the older one. Its ends are OpenStreetMap's. ${guess}` });

await bridge("cau-cau", { ends: [[-39.8017649, -73.252586, 7.6], [-39.8004016, -73.2517852, 7.6]], rise: 1.4, piers: [3, 50, 120, 163.5], left: -6.5, right: 6.5, thin: 1.5, deep: 3.2, thick: [2, 13], walks: [[-6.5, -4.4], [4.4, 6.5]], lamps: [-6.2, 6.2], water: 0, width: 13, face: "metal #d5d9da", soffit: "metal #aab1b4", stone: "concrete #7d8b96", building: "w206800855", name: "Puente Cau Cau", notes: "The drawbridge, drawn closed and plain, because it is recent. Its ends are OpenStreetMap's. The 70 m between its two river piers and its 165 m in total are from a forensic engineering study. The 13 m width, the depths, the colors and the road's height over the water are estimated from openly licensed photos." });

// The control tower of Puente Cau Cau: a shaft, a cabin that widens upward under a low roof, and a mast.
{
  const s = shape(), white = "paint #dfe3e4", rows = [[0, 1.3], [14.3, 1.3], [19.4, 4.9]], ring = (u, r) => Array.from({ length: 12 }, (_, i) => [r * cos(rad(i * 30)), u, r * sin(rad(i * 30))]).toReversed();
  s.skin(white, rows.map(([u, r]) => ring(u, r)));
  s.skin("glass #42565f", [[19.4, 4.9], [21.3, 5.7]].map(([u, r]) => ring(u, r)));
  s.skin("metal #aeb6b9", [[21.3, 6.1], [21.7, 6.1], [24.6, 1]].map(([u, r]) => ring(u, r)));
  s.skin(white, [[24.4, 0.95], [50, 0.45], [50, 0.12], [54, 0.08]].map(([u, r]) => ring(u, r)));
  await add("cau-cau-tower", s, { building: "n5065130731", name: "Torre de Control del Puente Cau Cau", at: [-39.8007796, -73.2516494], notes: "A plain shape, because the tower is recent. OpenStreetMap has its place. A travel page gives 54 m, which fits an openly licensed photo. The other sizes are estimated from the photo." });
}

// Puente Río Cruces: 13 spans of 35 m on twelve piers like the letter A. The road climbs evenly from both banks to a rounded crown.
{
  const A = [-39.8238441, -73.2635149], B = [-39.8269809, -73.2673578], s = shape(), KY = 111320, KX = KY * cos(rad(A[0])), dx = (B[1] - A[1]) * KX, dy = (B[0] - A[0]) * KY, long = Math.hypot(dx, dy), e = dx / long, n = dy / long;
  const span = 35, first = (long - 13 * span) / 2, crown = first + 8.5 * span, half = span / 2, grade = 0.06, W = 5.2;
  /** The road's height over the river. It is 20.7 m at the two piers beside the crown. */
  const road = (t) => { const x = Math.abs(t - crown); return x < half ? 20.7 + (grade * (half ** 2 - x ** 2)) / span : 20.7 - grade * (x - half); };
  const base = Math.round(road(long / 2) * 10) / 10, p = (t, m, h) => { const k = t - long / 2; return [k * e + m * n, h - base, -(k * n - m * e)]; };
  const stops = [...new Set([0, ...Array.from({ length: 53 }, (_, i) => first + (i * span) / 4), long])];
  const run = (m, l, r, top, low) => stops.slice(1).forEach((t, i) => { const [a, b] = [stops[i], t].map((v) => [p(v, l, road(v) + low), p(v, r, road(v) + low), p(v, r, road(v) + top), p(v, l, road(v) + top)]); for (let k = 0; k < 4; k++) s.quad(m, a[(k + 1) % 4], a[k], b[k], b[(k + 1) % 4]); });
  const slab = "concrete #a8a294", stone = "concrete #a99a7e", green = "metal #3f9068";
  run(slab, -W, W, -0.3, -0.75);
  for (const k of [-1, 1]) { run(slab, ...(k < 0 ? [-W, -4] : [4, W]), 0.1, -0.35); run(green, k * 2.9 - 0.2, k * 2.9 + 0.2, -0.7, -2.7); run(green, k * 2.9 - 0.45, k * 2.9 + 0.45, -2.62, -2.75); }
  const block = (m, t, thick, l, r, low, top) => s.skin(m, [low, top].map((h) => [p(t - thick / 2, l, h), p(t - thick / 2, r, h), p(t + thick / 2, r, h), p(t + thick / 2, l, h)].toReversed()));
  for (let i = 1; i < 13; i++) {
    const t = first + i * span, cap = road(t) - 2.75, wide = 2 + (cap - 4.3) * 0.17, mid = mix(2.7, cap - 1.6, 0.45);
    block(stone, t, 1.9, -3.9, 3.9, cap - 0.8, cap);
    block(stone, t, 1.9, -2.9, 2.9, cap - 1.6, cap - 0.75);
    for (const k of [-1, 1]) {
      s.bar(stone, p(t, k * wide, 2.6), p(t, k * 1.9, cap - 1.5), 1.5);
      block(stone, t, 3, k * (wide - 0.2) - 1.5, k * (wide - 0.2) + 1.5, -3, 1.2);
    }
    if (cap > 7) s.bar(stone, p(t, -mix(wide, 1.9, 0.45), mid), p(t, mix(wide, 1.9, 0.45), mid), 1.1);
    block(stone, t, 4.4, -wide - 2, wide + 2, 1.1, 2.7);
    for (const k of [-1, 1]) block("paint #e4e4dc", t, 0.9, k * (W - 0.15) - 0.15, k * (W - 0.15) + 0.15, road(t), road(t) + 1.35);
  }
  for (const t of [first, long - first]) block(stone, t, 2, -W + 0.2, W - 0.2, -1, road(t) - 0.7);
  for (const k of [-1, 1]) {
    const m = k * (W - 0.15);
    for (let t = first + 1.75; t < long - first; t += 3.5) s.bar(green, p(t, m, road(t)), p(t, m, road(t) + 1.15), 0.16);
    for (const u of [0.45, 0.8, 1.12]) for (let i = 1; i < stops.length; i++) s.bar(green, p(stops[i - 1], m, road(stops[i - 1]) + u), p(stops[i], m, road(stops[i]) + u), 0.09);
  }
  // Lamps stand on both sides in turn.
  for (let t = first + 14, k = 1; t < long - first; t += 28, k = -k) { const m = k * (W - 0.4), h = road(t); s.bar("metal #c3c7c5", p(t, m, h), p(t, m, h + 10), 0.18); s.bar("metal #c3c7c5", p(t, m, h + 10), p(t, m - k * 1.8, h + 10.2), 0.12); s.bar("lamp #ffe2ad", p(t, m - k * 1.3, h + 10.1), p(t, m - k * 2.1, h + 10.18), 0.3, 0.14); }
  const six = (v) => Math.round(v * 1e6) / 1e6, spot = (t) => [six(mix(A[0], B[0], t / long)), six(mix(A[1], B[1], t / long))];
  await add("rio-cruces", s, { building: "w127349995", name: "Puente Río Cruces", at: spot(long / 2), road: { height: base, width: 10.4, ends: [spot(0), spot(long)], along: Array.from({ length: 21 }, (_, i) => [...spot((i / 20) * long), Math.round(road((i / 20) * long) * 10) / 10]) }, notes: "The bridge of 1987. Its ends are OpenStreetMap's. Wikipedia gives 13 spans of 35 m and a width of 10.4 m. The heights are measured against the 35 m spans in an openly licensed photo, where the road is about 21 m over the river. Which span is the highest, the piers' sizes and the colors are estimated from photos." });
}

// The riverfront. Spots are meters east and north of the map's center. Height 0 is the river.
{
  const CENTER = [-39.8142, -73.2459], KY = 111320, KX = KY * cos(rad(CENTER[0])), six = (v) => Math.round(v * 1e6) / 1e6, place = ([x, y]) => [six(CENTER[0] + y / KY), six(CENTER[1] + x / KX)];
  /** A frame at a spot, for something that faces a compass direction, counted from the model's own `home`. */
  const frame = (home, [x, y], heading) => { const p = facing(heading); return (f, r, u) => { const [e, h, t] = p(f, r, u); return [e + x - home[0], h, t - (y - home[1])]; }; };
  /** Rings of points joined into a closed solid. Every side is turned outward from the middle of its two rings. */
  const solid = (s, m, rings) => {
    const mid = (l) => l.reduce((t, q) => t.map((v, i) => v + q[i] / l.length), [0, 0, 0]);
    const out = (c, a, b, d) => { const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], q = mid([a, b, d]); s.tri(m, ...(n.reduce((t, v, i) => t + v * (q[i] - c[i]), 0) < 0 ? [a, d, b] : [a, b, d])); };
    for (let i = 0; i + 1 < rings.length; i++) { const c = mid([...rings[i], ...rings[i + 1]]); rings[i].forEach((a, k) => { const n = (k + 1) % rings[i].length; out(c, a, rings[i][n], rings[i + 1][n]); out(c, a, rings[i + 1][n], rings[i + 1][k]); }); }
    const c = mid(rings.flat()); for (const r of [rings[0], rings.at(-1)]) { const o = mid(r); r.forEach((a, k) => out(c, o, a, r[(k + 1) % r.length])); }
  };
  const block = (s, m, p, f0, f1, w, u0, u1) => solid(s, m, [u0, u1].map((u) => [p(f0, -w, u), p(f1, -w, u), p(f1, w, u), p(f0, w, u)]));
  const white = "paint #ecebe5", red = "paint #a8402f", blue = "paint #2f5f86", glass = "glass #33454d", wood = "paint #8a6a48", steel = "metal #a9afb0", dark = "paint #3b3f40";
  const hull = (s, m, p, long, wide, high) => solid(s, m, [[-0.5, 0.8, 0], [-0.3, 0.97, 0], [0.1, 1, 0], [0.3, 0.8, 0.12], [0.43, 0.42, 0.3], [0.5, 0.06, 0.45]].map(([f, w, up]) => { const h = (wide / 2) * w, t = high * (1 + up); return [p(f * long, -h, t), p(f * long, -h * 0.75, -0.6), p(f * long, h * 0.75, -0.6), p(f * long, h, t)]; }));
  /** A cabin with a strip of windows and a roof. */
  const cabin = (s, p, f0, f1, w, u0, u1, roof) => { block(s, white, p, f0, f1, w, u0, u1); block(s, glass, p, f0 + 0.4, f1 - 0.4, w + 0.04, mix(u0, u1, 0.42), mix(u0, u1, 0.82)); block(s, roof, p, f0 - 0.3, f1 + 0.5, w + 0.25, u1, u1 + 0.16); };
  const boats = {
    // A river cruiser with two decks.
    ship(s, p) { hull(s, white, p, 27, 6.6, 1.5); cabin(s, p, -11.5, 7, 2.75, 1.5, 3.9, white); cabin(s, p, -8, 4.5, 2.4, 4.06, 6.2, red); for (const r of [-2.7, 2.7]) { s.bar(steel, p(-11.5, r, 5), p(-8, r, 5), 0.08); s.bar(steel, p(4.5, r, 5), p(7.2, r, 5), 0.08); } s.bar(steel, p(3, 0, 6.3), p(3, 0, 9.4), 0.14); },
    // An open boat with a flat roof on posts.
    launch(s, p, color = blue) { hull(s, white, p, 13, 3.6, 0.95); block(s, color, p, -5.4, 3.2, 1.65, 2.95, 3.1); for (const r of [-1.5, 1.5]) for (const f of [-5.2, -2.4, 0.4, 3]) s.bar(steel, p(f, r, 0.9), p(f, r, 2.95), 0.08); for (const f of [-4, -2.6, -1.2, 0.2]) s.bar(wood, p(f, -1.2, 1.25), p(f, 1.2, 1.25), 0.4, 0.1); },
    small(s, p, color = red) { hull(s, white, p, 7.5, 2.5, 0.75); cabin(s, p, -1.4, 1.3, 0.85, 0.75, 2.3, color); },
    // A wooden fishing boat, with its wheelhouse behind the middle.
    fishing(s, p) { hull(s, blue, p, 14, 4.4, 1.5); cabin(s, p, -5, -0.6, 1.4, 1.5, 4.1, red); s.bar(wood, p(1.4, 0, 1.5), p(1.4, 0, 7.6), 0.18); s.bar(wood, p(1.4, 0, 3), p(5.2, 0, 5.8), 0.12); },
  };
  /** A sea lion, lying down or with its head up. */
  const lion = (s, p, size, up, m) => solid(s, m, [[-1.15, 0.1, 0.05], [-0.85, 0.16, 0.17], [-0.3, 0.3, 0.32], [0.25, 0.32, 0.4], [0.6, 0.35, 0.36], [0.85, 0.45, 0.26], [1.05, 0.5, 0.19], [1.25, 0.47, 0.08]].map(([f, u, r], i) => { const lift = up && i > 3 ? [0.22, 0.52, 0.8, 0.86][i - 4] : 0, back = up && i > 4 ? 0.2 : 0; return Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * 2 * PI; return p((f - back) * size, r * cos(a) * size, Math.max(0, u + lift + r * 0.85 * sin(a)) * size); }); }));
  const FUR = ["paint #5d4838", "paint #6f5745", "paint #47372c", "paint #82684f"];
  const raft = (s, p, f, w) => { block(s, wood, p, -f, f, w, 0.35, 0.6); for (const r of [-w * 0.65, w * 0.65]) block(s, dark, (a, b, u) => p(a, b + r, u), -f + 0.2, f - 0.2, 0.35, -0.4, 0.35); };
  /** Sea lions at [along, across, turn, size, head up] on something at a height. */
  const herd = (s, home, at, heading, up, list) => list.forEach(([f, r, turn, size, high], i) => { const [e, , t] = facing(heading)(f, r, 0), q = frame(home, [at[0] + e, at[1] - t], heading + turn); lion(s, (a, b, u) => q(a, b, u + up), size, high, FUR[i % 4]); });

  // Their raft beside the bridge. OpenStreetMap has its outline.
  {
    const s = shape(), home = [-344.8, 291], p = frame(home, home, 18.4);
    raft(s, p, 7.8, 1.9);
    herd(s, home, home, 18.4, 0.6, [[-6.2, 0.2, 80, 1.25, true], [-4.3, -0.4, 95, 1, false], [-2.4, 0.3, 70, 0.9, false], [-0.4, -0.2, 100, 1.3, true], [1.9, 0.3, 85, 1, false], [3.7, -0.3, -80, 0.9, false], [5.6, 0.1, 60, 1.2, true]]);
    await add("lobos", s, { id: "lobos-marinos", building: "w410346878", name: "Lobos Marinos", at: place(home), open: true, terrainFit: true, notes: "The raft's outline is OpenStreetMap's. The sea lions on it are an example, because they come and go." });
  }

  // Along the Costanera: the wall, railing and lamps, the boats at their usual moorings, and the ledges under the market where sea lions wait for fish.
  {
    const s = shape(), shore = [[-157, -263.5], [-153, -278], [-110, -273], [-48, -263], [79, -238], [116, -229], [272, -185]], edge = (y) => along(shore, y), home = [-262, 60];
    const slope = (y) => (Math.atan2(edge(y + 2) - edge(y - 2), 4) * 180) / PI, by = (y, off) => { const a = rad(slope(y)); return [edge(y) - off * cos(a), y + off * sin(a)]; }, moor = (y, off, turn = 0) => frame(home, by(y, off), slope(y) + turn);
    boats.fishing(s, moor(246, 3.6)); boats.ship(s, moor(216, 4.6)); boats.launch(s, moor(134, 14.5)); boats.launch(s, moor(98, 3.2, 180), red); boats.ship(s, moor(74, 4.6, 180)); boats.launch(s, moor(51, 3.2)); boats.small(s, moor(39, 2.8, 180), blue); boats.small(s, moor(28, 2.7)); boats.small(s, moor(6, 2.9), dark);
    for (let i = 0; i < 6; i++) { const y = 124 + i * 11.6, at = by(y, 4.4); block(s, wood, frame(home, at, slope(y)), -2.6, 2.6, 0.9, 0.25, 0.45); if (i !== 2) herd(s, home, at, slope(y), 0.45, [[i % 2 ? 0.6 : -0.7, 0, i % 2 ? 10 : 170, 1.05 + (i % 3) * 0.12, i % 2 === 0]]); }
    // The railing leaves the market out, which has its own edge.
    const top = 2.3, rows = [[-108, 112], [196, 262]];
    for (const [a, b] of rows) {
      const n = Math.round((b - a) / 3), q = Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)), spot = (y, off, u) => frame(home, by(y, off), 0)(0, 0, u);
      for (let i = 0; i <= n; i++) { s.bar(steel, spot(q[i], -0.4, top - 0.4), spot(q[i], -0.4, top + 1.05), 0.08); if (i === n) break; for (const u of [0.4, 0.72, 1.05]) s.bar(steel, spot(q[i], -0.4, top + u), spot(q[i + 1], -0.4, top + u), 0.06); s.bar("concrete #a39f94", spot(q[i], -0.3, top - 1.55), spot(q[i + 1], -0.3, top - 1.55), 0.6, 3.1); }
      for (let y = a + 8; y < b; y += 26) { s.bar(dark, spot(y, -1.3, top - 0.4), spot(y, -1.3, top + 4.2), 0.13); s.bar("lamp #ffe2ad", spot(y, -1.3, top + 4.2), spot(y, -1.3, top + 4.6), 0.4); }
    }
    // The dark wall under the market.
    for (let i = 0; i < 28; i++) { const [a, b] = [i, i + 1].map((k) => frame(home, by(mix(112, 196, k / 28), -0.3), 0)(0, 0, 0.6)); s.bar("concrete #6f6a60", a, b, 0.6, 3.1); }
    await add("costanera", s, { id: "costanera-boats", building: "w1160924878", name: "Costanera de Valdivia", at: place(home), open: true, terrainFit: true, notes: "The shoreline and the pier are OpenStreetMap's. The boats are typical ones in the places where openly licensed photos show them moored, without names. The railing, the lamps and the wall's height are estimated." });
  }

  // Puerto Solar: a floating pontoon with a solar boat beside it.
  {
    const s = shape(), home = [-285, -122], p = frame(home, [0, 0], 0), at = (x, y, u) => p(y, x, u), box = (m, x0, y0, x1, y1, u0, u1) => solid(s, m, [u0, u1].map((u) => [at(x0, y0, u), at(x1, y0, u), at(x1, y1, u), at(x0, y1, u)]));
    box(wood, -293.5, -135.5, -290.5, -112.5, -0.3, 0.6); box(wood, -280.3, -136.5, -277, -114, -0.3, 0.6); box(wood, -293.5, -115.4, -277, -112.6, -0.3, 0.6);
    for (const [x, y] of [[-293.8, -136], [-293.8, -112.3], [-276.7, -136.8], [-280.6, -136.8]]) s.bar(dark, at(x, y, -1), at(x, y, 3), 0.28);
    const q = frame(home, [-287.2, -126.5], 0); for (const r of [-1.7, 1.7]) hull(s, white, (f, w, u) => q(f, w + r, u), 12, 1.1, 0.8); block(s, white, q, -5, 4, 2.2, 0.8, 1); block(s, glass, q, -4.4, 3, 1.9, 1.9, 2.6); block(s, "glass #1f2c44", q, -5, 3.8, 2.3, 2.9, 3.05); for (const r of [-1.95, 1.95]) for (const f of [-4.7, -0.6, 3.5]) s.bar(steel, q(f, r, 1), q(f, r, 2.9), 0.09);
    await add("solar", s, { id: "puerto-solar", building: "w513092594", name: "Puerto Solar Valdivia", at: place(home), open: true, terrainFit: true, notes: "The pontoon follows OpenStreetMap's outline. No open photo was found, so the boat is a typical solar catamaran and the heights are estimated." });
  }
}

// The old center.
{
  /** A box from one spot to another: forward, to the right, and up. */
  const block = (s, m, p, f0, f1, r0, r1, u0, u1) => { const q = (f, r, u) => p(f, r, u), side = (a, b) => s.quad(m, q(...a, u0), q(...b, u0), q(...b, u1), q(...a, u1)); side([f1, r1], [f1, r0]); side([f1, r0], [f0, r0]); side([f0, r0], [f0, r1]); side([f0, r1], [f1, r1]); s.quad(m, q(f1, r1, u1), q(f1, r0, u1), q(f0, r0, u1), q(f0, r1, u1)); };
  /** A gable roof whose ridge runs forward, with its two end walls. `over` is how far it hangs over. */
  const gable = (s, wall, roof, p, f0, f1, r0, r1, u0, u1, over = 0.7) => {
    const mid = (r0 + r1) / 2, drop = ((u1 - u0) / (mid - r0)) * over, [a, b] = [f0 - over, f1 + over];
    s.tri(wall, p(f1, r1, u0), p(f1, r0, u0), p(f1, mid, u1)); s.tri(wall, p(f0, r0, u0), p(f0, r1, u0), p(f0, mid, u1));
    for (const [side, r] of [[-1, r0 - over], [1, r1 + over]]) { const low = u0 - drop, q = [p(b, mid, u1 + 0.12), p(a, mid, u1 + 0.12), p(a, r, low + 0.12), p(b, r, low + 0.12)], under = [p(b, mid, u1), p(b, r, low), p(a, r, low), p(a, mid, u1)]; if (side < 0) { s.quad(roof, ...q); s.quad(roof, ...under); } else { s.quad(roof, ...q.toReversed()); s.quad(roof, ...under.toReversed()); } }
  };
  /** A window with a frame, on a wall that faces forward or to a side. */
  const pane = (s, frame, glass, p, f, r, u, w, h, turn = 0) => { const at = (x, y, out) => (turn ? p(f + x, r + turn * out, y) : p(f + out, r + x, y)); s.bar(frame, at(0, u, 0.04), at(0, u + h, 0.04), ...(turn ? [w + 0.3, 0.1] : [0.1, w + 0.3])); s.bar(glass, at(0, u + 0.15, 0.08), at(0, u + h - 0.15, 0.08), ...(turn ? [w, 0.1] : [0.1, w])); s.bar(frame, at(0, u + 0.1, 0.14), at(0, u + h - 0.1, 0.14), 0.08); };
  const glass = "glass #3d4d54";

  // Torreón del Barro: stouter than Los Canelos, on a flower bed at street level.
  {
    const s = shape(), stone = "stone #5b554e", dark = "stone #262422", n = 32;
    s.skin("paint #4f7040", [round(4.9, -0.6), round(4.9, 0.3), round(3.7, 0.55)], { cap: false });
    s.skin(stone, [[3.75, -0.6], [3.6, 0.4], [3.1, 5.1], [3.22, 5.15], [3.22, 5.45], [3.05, 5.5], [2.9, 9.4]].map(([r, u]) => round(r, u, n)));
    const teeth = 8;
    for (let i = 0; i < teeth; i++) { const a = (i / teeth) * 2 * PI, w = ((2 * PI) / teeth) * 0.7; for (let k = 0; k < 4; k++) arc(s, a + (w * k) / 4, a + (w * (k + 1)) / 4, 2.45, 2.92, 9.3, 10.3, stone); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + 0.2; arc(s, a - 0.15, a + 0.15, 2.8, 3.07, 6.3, 7, dark); }
    await add("barro", s, { building: "n1361051272", name: "Torreón del Barro", at: [-39.817697, -73.23247], notes: "OpenStreetMap has its place, but not its outline. No published size was found, so its 10.3 m and its width of 7.2 m at the foot are estimated from openly licensed photos." });
  }

  // Centro Cultural El Austral: a gabled house of boards beside a square tower with a green spire.
  {
    const s = shape(), p = facing(112.5), wall = "paint #dcd9d2", trim = "paint #f1efe9", roof = "metal #5a4f4b", green = "metal #2f5d4b";
    block(s, wall, p, -14.6, 14, -8, -0.4, -1.5, 5.4); gable(s, wall, roof, p, -14.6, 14, -8, -0.4, 5.4, 9.6, 0.9);
    block(s, wall, p, -14.6, 8.5, -0.4, 7.7, -1.5, 5); gable(s, wall, roof, p, -14.6, 8.5, -0.4, 7.7, 5, 8, 0.5);
    block(s, wall, p, 9, 14, 3.1, 8, -1.5, 7.6);
    // The glazed entrance between them.
    block(s, trim, p, 8, 13.2, -0.4, 3.1, -1.5, 3.9); block(s, roof, p, 8, 13.6, -0.5, 3.2, 3.9, 4.1); for (const r of [0.2, 1.35, 2.5]) pane(s, trim, glass, p, 13.2, r, 0.7, 0.85, 2.7);
    const square = (h, u) => [[11.5 - h, 5.55 - h], [11.5 - h, 5.55 + h], [11.5 + h, 5.55 + h], [11.5 + h, 5.55 - h]].map(([f, r]) => p(f, r, u)).toReversed();
    s.skin(roof, [square(3.5, 7.45), square(3.5, 7.65), square(2.1, 8.3)], { base: true });
    s.skin(green, [square(2.1, 8.3), square(1.05, 10)]); s.skin(trim, [square(0.8, 10), square(0.8, 10.7)]); s.skin(green, [square(1.15, 10.7), square(0.35, 11.4), square(0.04, 13.4)], { base: true });
    for (const u of [0.8, 4.6]) for (const r of [4.4, 6.7]) pane(s, trim, glass, p, 14, r, u, 0.95, 2);
    for (const r of [-6.1, -2.4]) pane(s, trim, glass, p, 14, r, 0.9, 1.1, 2.1); pane(s, trim, glass, p, 14, -4.2, 5.9, 1.1, 1.6);
    for (const f of [-12, -8, -4, 0, 4, 8, 11.6]) pane(s, trim, glass, p, f, -8, 1, 1, 2, -1);
    for (const f of [-12, -8, -4, 0, 4]) pane(s, trim, glass, p, f, 7.7, 1, 1, 2, 1);
    for (const u of [0.9, 4.6]) pane(s, trim, glass, p, 11.5, 8, u, 1, 2, 1);
    await add("austral", s, { building: "w125669824", name: "Centro Cultural El Austral", at: [-39.816338, -73.248589], notes: "The outline is OpenStreetMap's. The front follows openly licensed photos, and its heights are estimated from them. The sides and the back aren't in the photos and are plain." });
  }

  // The house beside Casa Plumas: a closed ground floor, a veranda with orange posts, and a green floor on top.
  {
    const s = shape(), p = facing(280.4), plain = "paint #8d9190", pale = "paint #e2ddd0", orange = "paint #c2683c", green = "paint #3f6b4a", roof = "metal #6d6a66";
    block(s, plain, p, -9.8, 10, -8.2, 8.2, -2, 3); block(s, pale, p, -9.8, 7.9, -8.2, 8.2, 3, 6.4); block(s, pale, p, 7.8, 10.1, -8.3, 8.3, 6.2, 6.5); block(s, green, p, -9.8, 8.4, -7.6, 7.6, 6.4, 9.1); block(s, roof, p, -10.1, 8.9, -8, 8, 9.1, 9.4);
    s.quad(pale, p(7.8, 8.2, 6.19), p(10.1, 8.2, 6.19), p(10.1, -8.2, 6.19), p(7.8, -8.2, 6.19));
    for (let i = 0; i < 6; i++) { const r = mix(-7.95, 7.95, i / 5); s.bar(orange, p(9.75, r, 3), p(9.75, r, 6.2), 0.28); }
    s.bar(orange, p(9.75, -8, 3.95), p(9.75, 8, 3.95), 0.08); for (let r = -7.8; r < 8; r += 0.4) s.bar(orange, p(9.75, r, 3), p(9.75, r, 3.95), 0.04);
    for (const r of [-6.3, -3.2, 3.2, 6.3]) pane(s, pale, glass, p, 7.9, r, 3.7, 1.1, 1.9); pane(s, orange, "paint #a4522c", p, 7.9, 0, 3.05, 1.5, 2.7);
    for (const r of [-5.7, -2.9, 0, 2.9, 5.7]) pane(s, pale, glass, p, 8.4, r, 7.1, 2, 1.4);
    await add("verde", s, { building: "w775810846", id: "casona-yungay", name: "Casona de la calle Yungay", at: [-39.817117, -73.248396], notes: "The outline is OpenStreetMap's. The front follows an openly licensed photo, and its heights are estimated from it. The sides and the back aren't in it and are plain." });
  }
}
