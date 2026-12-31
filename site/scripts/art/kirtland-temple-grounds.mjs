// The grounds of the Kirtland Temple: the brick court at its doors, the round lawn with its walk, the garden beds, hedges, fences, signs and benches, and the old cemetery to the north.
//   node site/scripts/art/kirtland-temple-grounds.mjs garden OUT.glb     and     ... cemetery OUT.glb
// The walks follow OpenStreetMap. The court, its two beds, the garden beds, the rail fence and the spot of each gravestone follow the US Department of Agriculture's aerial photo of May 26, 2023 (NAIP, public domain). The land is the map's own.
// The clipped hedges, the shrubs along the south wall, the signs, the iron fence and the kinds of gravestones follow photos on Wikimedia Commons:
//   "Kirtland Temple - Kirtland, OH" by Upstateherd (CC BY-SA 4.0), "Kirtland Temple ext 1 (3-26-24)", "ext 2 (3-26-24)", "ext (7-25-18)" and "Kirtland Temple north cemetery" by JonRidinger (CC BY-SA 4.0), "Kirtland Temple 3" by JonRidinger (CC BY 3.0)
// The red flowers at the court, the red berries, the golden foliage and the green of the beds follow the photos of 2018 and "Kirtland Temple 3", and the reddish shrubs south of the lawn the aerial photo.
// Typical, not recorded: where each plant stands in its bed, the benches along the walk, the low lamps, and which kind of stone stands on which grave.
import { readFileSync } from "node:fs";
import { gon, rect, roll } from "./temple-kit.mjs";
import { beside, site, text, walked, within } from "./south-jordan-parts.mjs";

const [part, out] = process.argv.slice(2), { PI, abs, cos, floor, hypot, max, min, sin } = Math;
if (!out || !["garden", "cemetery"].includes(part)) throw new Error("Say which part and where to save it: node site/scripts/art/kirtland-temple-grounds.mjs garden OUT.glb");
/** Every spot below is in meters east and north of FROM. */
const FROM = [41.625288, -81.362147], TEMPLE = [41.625284, -81.362142], CEMETERY = [41.62597, -81.36288];
const p = site({ place: "us/cleveland", at: part === "garden" ? TEMPLE : CEMETERY, from: FROM, land: (g) => g + 0.15 }), { k, ground } = p;
const PAVE = "concrete #cbc5b8", BRICK = "brick #a9826c", EDGE = "stone #b9b09f", SOIL = "dull #4b3a2e", MULCH = "dull #57432f", IRON = "metal #24292a", WOOD = "paint #7d6a55", WOOD2 = "paint #8b7862", TONES = ["lawn #567a3f", "lawn #5c8244", "lawn #597e41"];
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

if (part === "garden") {
  // ---- The walks ----
  const LOOP = [[-15.5, -16.6], [-11.7, -14.5], [-7.4, -13.7], [-2.2, -13.5], [6, -13.5], [13.2, -13.7], [16.8, -15], [19.3, -18.8], [20.2, -22.7], [20.7, -27.4], [19.6, -32.5], [17.3, -36.6], [14.7, -39.2], [10.9, -41.2], [5.7, -43], [0.3, -44.2], [-7.4, -44.6], [-11.1, -44.1], [-15, -42.6], [-18.3, -40], [-20.2, -36.3], [-21.3, -31.5], [-21.4, -26.8], [-20.7, -23.7], [-19.2, -20.8], [-17.3, -18.1]];
  p.lawn([...LOOP].reverse(), { h: 0.05, tones: TONES });
  p.band(PAVE, LOOP, 2, 0.085, { closed: true }); p.walk([...LOOP, LOOP[0]], 2, { m: PAVE, h: 0.086 });
  p.walk([[-57.8, -13.4], [-35.3, -7.9], [-31.7, -7.9], [-26.6, -9.2], [-16.4, -16.4]], 1.7, { m: PAVE, h: 0.08 });
  p.walk([[-18.3, -40.6], [-18.3, -50.5], [-15.9, -55.6], [-11.5, -59.9], [-6, -63.8], [-2.3, -65.6], [2.2, -65.8], [6.1, -67.8], [12.2, -69.1], [17.3, -70.2], [23.8, -69.1], [33.4, -66.9], [38.9, -66.4], [42.5, -68.7], [46.7, -73.7], [49.1, -79.3], [50.2, -84.4], [53.5, -86.2], [56, -86.8], [65.2, -86.4]], 1.8, { m: PAVE, h: 0.08 });
  p.walk([[2.2, -65], [4.2, -58.8], [5.8, -53.2], [8.4, -46.7], [10.7, -42]], 1.5, { m: PAVE, h: 0.08 });
  p.walk([[4.5, -67.6], [4.1, -73.2], [5.1, -77.2], [8.2, -81.5], [19.9, -94.4], [21.8, -98.3], [23, -103.8], [25.6, -114]], 1.8, { m: PAVE, h: 0.08 }); p.walk([[50.2, -84.4], [51.3, -94.4], [51.6, -100.8], [51.2, -105.2], [49.7, -109.2], [45.8, -112.9], [41, -114]], 1.8, { m: PAVE, h: 0.08 });
  // The sidewalk along the road.
  const SIDE = [[6.5, 29.5], [12.4, 27.5], [18.2, 16], [28.4, -2.7], [41, -30], [53.7, -57.5], [65.7, -86.4]];
  p.walk(SIDE, 1.6, { m: PAVE, h: 0.075, every: 1.6 });

  // ---- The brick court before the two doors, with its two beds ----
  const COURT = [[12.3, -9.4], [21.2, -9.2], [30.2, -8.4], [27.4, -2.3], [19.6, 12.4], [15.6, 11.2], [12.3, 9.6]];
  p.area(BRICK, COURT, 0.09, 5); p.curb(COURT, { m: EDGE, h: 0.1, w: 0.24 });
  p.walk([[19.4, -9.4], [19.3, -13], [18.6, -17]], 2.2, { m: PAVE, h: 0.088 });
  // Bricks laid in a basket pattern: darker bands every 1.2 m.
  for (let x = 13.6; x < 29; x += 1.2) { const y0 = -8.9, y1 = x < 19 ? 9.6 : 12 - (x - 19.6) * 1.85; for (let y = y0; y < y1 - 1; y += 2) if (within([x, y], COURT) && within([x, y + 1], COURT)) p.up("brick #96705c", [[x - 0.05, y], [x + 0.05, y], [x + 0.05, y + 1], [x - 0.05, y + 1]], 0.1); }
  const BEDS = [[[18.2, 9.2], [18.9, 5.4], [22.6, 2.9], [23.3, 3.6], [20.2, 9.3]], [[22.0, -3.0], [23.2, -5.6], [27.6, -5.6], [26.4, -2.9]]];
  for (const b of BEDS) { p.area(SOIL, b, 0.13, 5); p.curb(b, { m: "stone #a69c8b", h: 0.18, w: 0.3 }); drift(b, ["planting #c2343f"], { step: 0.44, high: 0.34 }); }

  // ---- The gardens ----
  // Along the south wall: perennials and low shrubs between the wall and the walk, as in the photos of 2018 and 2024.
  const SOUTH = [[-12.6, -9.6], [-12.6, -12.3], [-8, -12.4], [6, -12.4], [13, -12.5], [17.9, -13.2], [18.1, -9.6]].reverse(), NORTH = [[-12.4, 9.4], [12.2, 9.4], [12.2, 12.6], [15.2, 13.8], [13, 16], [2, 14.6], [-12.4, 13.4]];
  p.area(MULCH, SOUTH, 0.1, 5); p.area(MULCH, NORTH, 0.1, 5);
  for (let x = -12; x < 17.4; x += 0.72) for (const [i, y] of [-10.3, -11.0, -11.7, -12.1].entries()) { if (x > 11.6 && x < 19 && y > -10.4 && x < 12.8) continue; const l = roll(x * 5 + i * 9), c = ["planting #6f8c4c", "planting #8f9a4a", "planting #5f8147", "planting #557540"][(i + floor((x + 13) / 3.6)) % 4]; tuft(x + (l - 0.5) * 0.4, y + (roll(l * 91) - 0.5) * 0.4, 0.34 + l * 0.12, i === 0 ? 0.75 : i === 1 ? 0.52 : 0.34, c, null); }
  for (const [x, y, r, h] of [[-11.8, -10.6, 0.8, 1.1], [-5.4, -10.4, 0.6, 0.9], [2.4, -10.4, 0.7, 0.9], [9.4, -10.5, 0.9, 1.3], [13.6, -10.9, 0.9, 0.7], [15.4, -11.6, 1.0, 0.7], [16.8, -10.6, 0.8, 0.8]]) leafy(x, y, r, h, x > 12 ? "planting #4d6a45" : "planting #4a6b38", null);
  for (let x = -11.4; x < 13; x += 1.7) leafy(x, 10.9 + roll(x) * 0.7, 0.85 + roll(x * 3) * 0.3, 1.2 + roll(x * 7) * 0.8, ["planting #3a5630", "planting #44663a", "planting #55713a"][floor(roll(x * 11) * 3)], null);
  for (const [x, y] of [[-10, 12.8], [-5, 13.2], [0, 13.5], [5, 13.8], [9.6, 14.6], [13.4, 14.6]]) leafy(x, y, 0.7, 0.8, "planting #7e8f3b", null);
  // The curved bed on the east side of the lawn, inside the walk.
  const EAST = [[13.6, -15.6], [16.2, -16.6], [18.1, -19.4], [18.9, -23], [19.3, -27.2], [18.3, -31.8], [16.2, -35.2], [13.4, -37.4], [11.8, -35.6], [13.6, -32], [14.4, -28], [13.2, -24], [11.6, -20.4], [11.7, -17]].reverse();
  p.area(SOIL, EAST, 0.12, 5); p.curb(EAST, { m: "stone #9c9384", h: 0.14, w: 0.2 }); drift(EAST, [null, null, "planting #b5a13c", null, "planting #b23440"], { step: 0.66, high: 0.46 });
  for (const [x, y] of [[16.4, -19.6], [17, -23.8], [16.8, -28.4], [15.6, -32.6], [14, -17.8]]) leafy(x, y, 0.75, 1.15, "planting #4d6e3a", "planting #b5483a");
  // Broad evergreen shrubs in the shade, some with red berries, between the walk and the road.
  const SHADE = [[22.4, -12.6], [29.6, -11.8], [34.6, -21], [40.6, -33.4], [45.4, -44.4], [40, -46.5], [31.6, -45.4], [24, -42.4], [21.4, -37.4], [22.4, -31], [22.4, -24], [21.4, -18]].reverse();
  p.area(MULCH, SHADE, 0.09, 5);
  { const xs = SHADE.map((q) => q[0]), ys = SHADE.map((q) => q[1]); let row = 0; for (let x = min(...xs); x < max(...xs); x += 1.55, row++) for (let y = min(...ys) + (row % 2) * 0.8; y < max(...ys); y += 1.55) { const q = [x + (roll(x * 7 + y) - 0.5) * 0.7, y + (roll(y * 5 + x) - 0.5) * 0.7], l = roll(x * 3.3 + y * 1.7); if (![[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].every(([a, b]) => within([q[0] + a, q[1] + b], SHADE))) continue; if (l < 0.18) { tuft(...q, 0.5, 0.5, row % 2 ? "planting #6f8f45" : "planting #a39a3e", null); continue; } leafy(...q, 0.62 + 0.38 * roll(l * 77), 0.8 + 1.1 * roll(l * 31), ["planting #3c5a31", "planting #48693a", "planting #56763c", "planting #436037"][floor(roll(l * 13) * 4)], l > 0.86 ? "planting #b5483a" : null); } }
  // The garden south of the lawn: low reddish shrubs and a rock garden.
  const REDS = [[9.6, -45.4], [13.8, -42.2], [18.4, -39.4], [23.2, -44], [24.6, -49.4], [20, -52.6], [13, -53.4], [8.8, -51]].reverse(); p.area(SOIL, REDS, 0.11, 5); p.curb(REDS, { m: "stone #a1988a", h: 0.14, w: 0.22 }); drift(REDS, ["planting #8c5a55", "planting #7a5450", null], { step: 0.82, high: 0.62 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.95 * Math.sqrt(i) * 0.72, x = 23.4 + r * 1.75 * cos(a), y = -56.4 + r * 0.75 * sin(a), s = 0.28 + 0.4 * roll(i * 3); k.skin(["stone #a39a8a", "stone #8f877a", "stone #b3aa99"][i % 3], [[gon(x, y, s, 6, i * 31), ground(x, y) - 0.1], [gon(x, y, s * 1.05, 6, i * 31), ground(x, y) + s * 0.5], [gon(x, y, s * 0.6, 6, i * 31 + 14), ground(x, y) + s * 0.95]]); tuft(x + s + 0.25, y + 0.2, 0.26, 0.26, ["planting #6f9150", "planting #8f9a4a", "planting #5f8147"][i % 3], null); }
  // Shrubs along the north side toward Maple Street.
  for (let i = 0; i < 26; i++) { const x = -58 + i * 2.5, y = 34.6 - roll(i * 3) * 2.4; if (x < 5) leafy(x, y, 1 + roll(i) * 0.5, 1.1 + roll(i * 5) * 0.9, i % 3 ? "planting #4b6c39" : "planting #7f8f3b", null); }
  // Clipped yews: the long hedge at the street, and round ones by the walk.
  for (const [a, b, w, h] of [[[21.8, -10.6], [27.6, -10.2], 1.8, 1.55], [[15.6, 13.4], [19.4, 14.6], 1.4, 1.3]]) clipped(a, b, w, h);
  for (const [x, y, r] of [[21.8, -14.6, 1.15], [23.8, -17.8, 1.05], [-22.8, -19.4, 1.0], [-16, -12, 0.9], [24.4, -12.9, 1.0]]) { const g = ground(x, y); k.skin("planting #35532c", [[0.72, 0], [0.98, 0.3], [1, 0.62], [0.84, 0.98], [0.5, 1.22], [0.05, 1.32]].map(([q, z]) => [gon(x, y, r * q, 14), g + z * r * 1.05])); }

  // ---- Fences, signs, benches and lamps ----
  // A split-rail fence between the sidewalk and the garden.
  { const line = beside([[36.6, -24], [41, -33.4], [53.7, -60.6], [63.6, -84]], 2.4), posts = walked(line, 3); posts.forEach(({ at: [x, y] }, i) => { k.slab(WOOD, x, y, 0.16, 0.16, -0.2, 1.18, roll(i) * 40); const n = posts[i + 1]; if (n) for (const z of [0.38, 0.7, 1.02]) p.rod(i % 2 ? WOOD : WOOD2, k.on(x, y, z + (roll(i + z) - 0.5) * 0.05), k.on(...n.at, z + (roll(i * 2 + z) - 0.5) * 0.05), 0.12); }); }
  // The brown state marker on its post, and the sign that welcomes visitors.
  { const x = 24.6, y = -13.4, g = ground(x, y), a = (26 * PI) / 180, P = (u, z, o = 0) => [x + o * cos(a) - u * sin(a), y + o * sin(a) + u * cos(a), g + z], M1 = "paint #4b3526"; k.post("metal #3c2c22", x, y, [[0.05, -0.2], [0.05, 1.35]], 10);
    k.prism(M1, rect(x, y, 0.09, 1.08, 26), g + 1.35, g + 2.45); k.prism(M1, rect(x, y, 0.09, 0.5, 26), g + 2.45, g + 2.62); k.lathe("gold #b8963f", x, y, [[0.02, g + 2.62], [0.12, g + 2.68], [0.12, g + 2.78], [0.02, g + 2.84]], 12);
    for (const s of [1, -1]) { text(k, "gold #c9a64c", "KIRTLAND TEMPLE", 0.085, (u, z) => P(s * u, 2.28 + z, s * 0.05)); for (let i = 0; i < 8; i++) k.quad("gold #a98a3f", ...(s > 0 ? [[-0.42, 0], [0.42 - 0.2 * roll(i), 0], [0.42 - 0.2 * roll(i), 1], [-0.42, 1]] : [[0.42, 0], [-0.42 + 0.2 * roll(i), 0], [-0.42 + 0.2 * roll(i), 1], [0.42, 1]]).map(([u, v]) => P(u, 2.12 - i * 0.09 + v * 0.03, s * 0.05))); } }
  { const x = 18.2, y = -10.9, g = ground(x, y), a = (-62 * PI) / 180, P = (u, z, o = 0) => [x + o * cos(a) - u * sin(a), y + o * sin(a) + u * cos(a), g + z]; for (const u of [-0.62, 0.62]) { const q = P(u, 0); k.slab("metal #2c3a35", q[0], q[1], 0.12, 0.12, -0.2, 2.15, -62); } k.prism("paint #e9e9e2", rect(x, y, 0.07, 1.12, -62), g + 0.75, g + 1.98);
    for (const s of [1, -1]) { text(k, "metal #2c4a3c", "Kirtland Temple", 0.12, (u, z) => P(s * u, 1.76 + z, s * 0.04)); for (let i = 0; i < 7; i++) k.quad("paint #7e8a84", ...(s > 0 ? [[-0.45, 0], [0.45 - 0.25 * roll(i * 3), 0], [0.45 - 0.25 * roll(i * 3), 1], [-0.45, 1]] : [[0.45, 0], [-0.45 + 0.25 * roll(i * 3), 0], [-0.45 + 0.25 * roll(i * 3), 1], [0.45, 1]]).map(([u, v]) => P(u, 1.58 - i * 0.1 + v * 0.03, s * 0.04))); } }
  for (const [x, y, t] of [[-13.4, -18.2, 25], [-19, -30, 90], [-10, -42.4, 170], [4, -41.2, 195], [9.4, -26, 270], [26.4, -14.8, 116], [16.4, 8.6, 150]]) p.seat(x, y, t, { m: "paint #8a6f52", iron: "metal #3b3a36" });
  for (const { at: [x, y] } of walked(beside([...LOOP].reverse(), 1.5), 9.5, { from: 3 })) p.bollard(x, y, { m: "metal #33383a", high: 0.7 });
  for (const [x, y] of [[13.2, -8.8], [13.2, 8.9], [25.6, 3.2], [28.6, -7.2]]) lantern(x, y);
  // Small floodlights in the beds, turned to the walls.
  for (const [x, y] of [[-9, -12], [-3, -12], [3, -12], [9, -12], [-8, 13], [0, 13.8], [8, 14], [16.2, -6], [16.2, 6]]) { k.slab(IRON, x, y, 0.34, 0.24, 0.05, 0.3); k.slab("lamp #fff1d2", x, y, 0.28, 0.2, 0.3, 0.33); }
}

/** A rounded shrub of many small faces, uneven like real leaves, some with berries on it. */
function leafy(x, y, r, h, m, bloom) { const g = ground(x, y), n = 9, ring = (q, z, i) => [Array.from({ length: n }, (_, j) => { const a = ((j + (i % 2) * 0.5) / n) * 2 * PI, e = r * q * (0.84 + 0.32 * roll(x * 13.7 + y * 7.1 + i * 31 + j * 5.3)); return [x + e * cos(a), y + e * sin(a)]; }), g + h * z * (0.95 + 0.1 * roll(i + x))]; k.skin(m, [[0.7, 0], [0.98, 0.22], [1, 0.48], [0.86, 0.74], [0.5, 0.93], [0.08, 1]].map(([q, z], i) => ring(q, z, i))); if (bloom) for (let i = 0; i < 9; i++) { const a = i * 2.4 + x, t = 0.25 + 0.7 * roll(i * 7 + y), q = r * (0.35 + 0.62 * Math.sqrt(1 - (t - 0.35) ** 2)), c = [x + q * cos(a), y + q * sin(a)], z = g + h * t; k.skin(bloom, [[gon(...c, 0.13, 5, i * 20), z - 0.07], [gon(...c, 0.15, 5, i * 20 + 30), z + 0.03], [gon(...c, 0.03, 5, i * 20), z + 0.12]]); } }
/** Low plants in drifts, each a color of its own or only leaves. */
function drift(ring, colors, { step = 0.62, high = 0.34 } = {}) {
  const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); let row = 0;
  for (let x = min(...xs); x < max(...xs); x += step, row++) for (let y = min(...ys) + (row % 2) * step * 0.5; y < max(...ys); y += step) { const q = [x + (roll(x * 7 + y) - 0.5) * 0.25, y + (roll(y * 5 + x) - 0.5) * 0.25]; if (!within(q, ring) || !within([q[0] + 0.3, q[1]], ring) || !within([q[0] - 0.3, q[1]], ring)) continue; const band = floor((sin(q[0] * 0.55) + cos(q[1] * 0.45) + 2) * 1.6) % colors.length; tuft(...q, step * 0.52, high * (0.8 + 0.4 * roll(x + y * 3)), "planting #55783e", colors[band]); }
}
/** One plant: a mound of leaves with a flower head on top. */
function tuft(x, y, r, h, leaf, bloom) { const g = ground(x, y) + 0.12, t = roll(x * 9 + y) * 70; k.skin(leaf, [[gon(x, y, r * 0.7, 5, t), g], [gon(x, y, r, 5, t), g + h * 0.55], [gon(x, y, r * 0.5, 5, t + 20), g + h * 0.85]]); if (bloom) k.skin(bloom, [[gon(x, y, r * 0.8, 5, t + 36), g + h * 0.72], [gon(x, y, r * 0.72, 5, t + 36), g + h], [gon(x, y, r * 0.15, 5, t + 36), g + h * 1.14]]); }
/** A hedge clipped with soft shoulders. */
function clipped(a, b, w, h) { const l = hypot(b[0] - a[0], b[1] - a[1]), t = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI, c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], g = min(ground(...a), ground(...b)); k.skin("planting #35532c", [[0, -0.1], [0.06, 0.4], [0.06, h - 0.25], [-0.08, h - 0.08], [-0.25, h]].map(([o, z]) => [rect(...c, l + o * 2, w + o * 2, t), g + z])); }
/** A low iron post with a lantern. */
function lantern(x, y) { const z = ground(x, y) + 0.1; k.lathe(IRON, x, y, [[0.16, z - 0.1], [0.16, z + 0.12], [0.07, z + 0.24], [0.045, z + 2.3], [0.1, z + 2.36], [0.06, z + 2.42]], 9); k.lathe("lamp #ffe5b4", x, y, [[0.1, z + 2.42], [0.17, z + 2.8]], 6, { cap: false }); k.lathe(IRON, x, y, [[0.2, z + 2.8], [0.2, z + 2.84], [0.05, z + 3.0], [0.01, z + 3.12]], 6); }

if (part === "cemetery") {
  const { stones } = JSON.parse(readFileSync(new URL("kirtland-temple-grounds.json", import.meta.url), "utf8")), KIND = ["stone #c9c6be", "stone #dad7cf", "stone #8c8a86", "stone #6b6a69", "stone #a59d92", "stone #b99c8d"];
  stones.forEach(([x, y, w, d], i) => {
    const g = ground(x, y) + 0.05, m = KIND[floor(roll(i * 3.7) ** 0.8 * KIND.length)], l = roll(i * 1.9 + 4), wide = max(0.45, min(1.3, max(w, d))), turn = 90 + (roll(i) - 0.5) * 7, base = "stone #9b968c", R = (dx, q, e) => rect(x + dx, y, q, e, turn - 90);
    // Everything faces east, in long rows from north to south.
    if (l < 0.07) { k.prism(base, R(0, 1.15, 1.15), g - 0.2, g + 0.4); k.prism(m, R(0, 0.85, 0.85), g + 0.4, g + 1.15); k.prism(m, R(0, 1, 1), g + 1.15, g + 1.28); k.skin(m, [[R(0, 0.52, 0.52), g + 1.28], [R(0, 0.34, 0.34), g + 3.3], [R(0, 0.02, 0.02), g + 3.65]]); return; }
    if (l < 0.09) { k.prism(base, R(0, 1.3, 1.3), g - 0.2, g + 0.5); k.prism(m, R(0, 0.95, 0.95), g + 0.5, g + 1.5); k.prism(m, R(0, 1.1, 1.1), g + 1.5, g + 1.62); k.lathe(m, x, y, [[0.34, g + 1.62], [0.3, g + 1.8], [0.24, g + 4.1], [0.34, g + 4.2], [0.34, g + 4.35], [0.05, g + 4.4]], 14); return; }
    if (l < 0.24) { k.skin(m, [[R(0, 0.55, wide), g - 0.1], [R(0, 0.5, wide), g + 0.22], [R(-0.12, 0.2, wide * 0.96), g + 0.5]]); return; }
    if (l < 0.36) { k.prism(m, R(0, 0.45, wide * 0.8), g - 0.1, g + 0.12); return; }
    k.prism(base, R(0, 0.45, wide + 0.16), g - 0.2, g + 0.16);
    const h = l < 0.62 ? 0.7 + l * 0.5 : 0.95 + l * 0.6, half = wide / 2, a = ((turn - 90) * PI) / 180, P = (u, z, o) => [x + o * cos(a) - u * sin(a), y + o * sin(a) + u * cos(a), z], thick = l > 0.62 ? 0.07 : 0.12;
    // The top is straight, round or pointed.
    const top = l > 0.8 ? Array.from({ length: 9 }, (_, j) => { const t = (j / 8) * PI; return [half * cos(t), g + h + half * 0.55 * sin(t)]; }) : l > 0.62 ? [[half, g + h], [0, g + h + 0.16], [-half, g + h]] : [[half, g + h], [half * 0.8, g + h + 0.07], [-half * 0.8, g + h + 0.07], [-half, g + h]], line = [[half, g + 0.16], ...top, [-half, g + 0.16]];
    for (let j = 1; j + 1 < line.length; j++) { k.tri(m, P(...line[0], thick), P(...line[j], thick), P(...line[j + 1], thick)); k.tri(m, P(...line[0], -thick), P(...line[j + 1], -thick), P(...line[j], -thick)); }
    for (let j = 0; j + 1 < line.length; j++) k.quad(m, P(...line[j], thick), P(...line[j], -thick), P(...line[j + 1], -thick), P(...line[j + 1], thick));
  });
  // The black iron fence along Maple Street and the road, with a gate.
  k.fence([[-104, 45.2], [-2.6, 45.6]], { high: 1.15, every: 3.6, bars: 0.32, postWide: 0.12, stone: IRON, postHigh: 1.3, iron: IRON, skip: (x) => x > -62 && x < -58 }); k.fence([[-2.6, 45.6], [-5.6, 72], [-9.4, 107]], { high: 1.15, every: 3.6, bars: 0.32, postWide: 0.12, stone: IRON, postHigh: 1.3, iron: IRON });
}
p.save(out);
