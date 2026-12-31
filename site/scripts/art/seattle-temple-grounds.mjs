// The grounds of the Seattle Washington Temple in Bellevue: the fountain with its tall jets, round and long flower beds, clipped hedges, the name stone at the street,
// the island before the doors, rhododendrons along the walls, the wide eastern lawn, and the parking lots.
// The fountain, beds, lawns, hedges, walks and steps have their outlines from OpenStreetMap, saved in seattle-temple-grounds.json. The land is the map's own.
// The planting, the hedges of the island, the red curb, the low lamps and the name stone follow photos on Wikimedia Commons: "Couple-bronze" and "SeattleTempleFront" by Rjgalindo (public domain),
//   "Seattle Mormon Temple 01" and "02" by Joe Mabel (CC BY-SA 3.0), "Seattle Temple in Bellevue" by Kpsudeep (CC BY-SA 4.0). Which shrub stands where and which parking spaces are taken is typical, not recorded.
//   node site/scripts/art/seattle-temple-grounds.mjs OUT.glb
import { readFileSync } from "node:fs";
import { gon, rect, roll } from "./temple-kit.mjs";
import { beside, reachTo, site, walked, within } from "./south-jordan-parts.mjs";
import { bold, canopy, levelOf, PLACE, SEATTLE } from "./seattle-temple-level.mjs";

const [out] = process.argv.slice(2), { PI, abs, atan2, cos, floor, hypot, max, min, sin, sqrt } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/seattle-temple-grounds.mjs OUT.glb");
const plan = JSON.parse(readFileSync(new URL("seattle-temple-grounds.json", import.meta.url), "utf8")), p = site({ place: PLACE, at: SEATTLE, from: SEATTLE, land: (g) => g + 0.15 }), { k, ground } = p;
const PAVE = "concrete #c9c4b9", RED = "paint #b3303a", ASPHALT = "dull #55575a", STONE = "stone #d2cdc2", CAP = "stone #e6e2d9", HEDGE = "paint #44602f", BOX = "paint #6c7a35", SOIL = "dull #4a382c", BARK = "dull #54402f", IRON = "metal #2f3436", TEAL = "metal #5d8a80";
// The map draws its own grass and paving up to 24 cm over the bare land, so everything here starts 15 cm higher.
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], open = (r) => (hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 0.05 ? r.slice(0, -1) : r), ccw = (r) => (r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) < 0 ? [...r].reverse() : r), beds = plan.beds.map((r) => ccw(open(r)));
const slab = (m, x, y, w, d, low, high, turn = 0) => k.slab(m, x, y, w, d, low, high, turn);

// ---- Lawns ----
const TONES = ["dull #4f6c3d", "dull #547241", "dull #516f3f"];
for (const r of plan.lawns) p.lawn(ccw(open(r)), { h: 0.05, tones: TONES });
p.lawn([[-55.3, 31.5], [-58.4, 31.5], [-84.2, 31.5], [-87.1, 33.6], [-90.6, 44], [-80, 61], [-63, 71], [-54, 73.6], [-49.2, 69], [-50.6, 54], [-53.8, 38]], { h: 0.045, tones: TONES });

p.lawn(ccw([[-80.4, 12.6], [-74.6, 28.4], [-67.7, 28.3], [-62.9, 12.8]]), { h: 0.05, tones: TONES }); p.lawn(ccw([[-80, -12.4], [-74.6, -28], [-68, -28.1], [-63.3, -12.4]]), { h: 0.05, tones: TONES }); p.lawn(box(-90, -61, -12.4, 12.8), { h: 0.045, tones: TONES });

// ---- Walks ----
for (const line of plan.walks) p.walk(line, line.length > 9 ? 3 : 1.7, { m: PAVE, h: 0.065 });
const INNER = [[-50.4, 27.1], [-44.6, 20.6], [-39.4, 13.4], [-37.6, 7], [-36.9, 0.4], [-37.6, -6], [-39.9, -11.8], [-44.4, -19.6], [-49.7, -28]].map(([x, y]) => [x + 2.9, y]);
// The paving under the canopy, and the red curb along the drive.
p.area(PAVE, ccw([...INNER.slice(1, -1), [-32.5, -20.4], [-28.2, -13], [-25.3, -9], [-25.3, 9.4], [-28.2, 13.4], [-31.4, 17.4], [-34.6, 21.4]]), 0.085, 5); p.curb(INNER.slice(1, -1), { m: RED, closed: false, h: 0.17, w: 0.22 });
p.area(PAVE, box(-61, -55.4, -12.4, 12.8), 0.085, 5); p.curb([[-53.6, -34], [-54.5, -12], [-54.7, 0], [-54.8, 12], [-52.8, 27], [-48.8, 46]].map(([x, y]) => [x + 0.2, y]), { m: RED, closed: false, h: 0.18, w: 0.2 });
p.walk([[-33.5, 21], [-37, 27], [-38.4, 35], [-38.8, 43]], 1.8, { m: PAVE, h: 0.065 });

// ---- The fountain ----
{
  const [x0, x1, y0, y1] = [-83, -68.4, -5.9, 7.5], c = 2.1, ring = [[x0, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0, y1]], base = max(...ring.map((q) => ground(...q))) + 0.1, low = min(...ring.map((q) => ground(...q))) - 0.4, inn = k.inset(ring, 0.45), BLUE = "paint #9fd0dc", WATER = "metal #7fbccb", FOAM = "lamp #eef6f8", rim = base + 0.62;
  k.prism(CAP, ring, low, rim, { cap: false }); ring.forEach((a, i) => { const j = (i + 1) % ring.length; k.quad(CAP, [...a, rim], [...ring[j], rim], [...inn[j], rim], [...inn[i], rim]); k.quad(BLUE, [...inn[j], base + 0.1], [...inn[i], base + 0.1], [...inn[i], rim], [...inn[j], rim]); });
  k.flat(WATER, inn, rim - 0.16);
  // An upper basin, from which the water runs down in three steps.
  const up = [[x1 - 5.4, y0 + 2.2], [x1 - 1.6, y0 + 3.2], [x1 - 1.6, y1 - 3.2], [x1 - 5.4, y1 - 2.2]], upIn = k.inset(up, 0.3); k.prism(BLUE, up, base, rim + 0.55, { cap: false }); up.forEach((a, i) => { const j = (i + 1) % 4; k.quad(CAP, [...a, rim + 0.55], [...up[j], rim + 0.55], [...upIn[j], rim + 0.55], [...upIn[i], rim + 0.55]); }); k.flat(WATER, upIn, rim + 0.5);
  for (let i = 0; i < 3; i++) k.box(BLUE, x1 - 5.9 - i * 0.7, (y0 + y1) / 2, 0.72, 7.4 - i * 0.6, base, rim + 0.34 - i * 0.18);
  for (const [i, [x, y, h]] of [[-72.2, 0.8, 6.2], [-79.6, -2.9, 4], [-79.6, 4.5, 4], [-75, -3.2, 3.6], [-75, 4.8, 3.6]].entries()) {
    const f = rim - 0.1 + (i ? 0 : 0.6); for (const [dx, dy, s] of [[0, 0, 1], [0.13, 0.08, 0.86], [-0.11, 0.1, 0.78], [0.04, -0.13, 0.7]]) k.skin(FOAM, [[gon(x + dx, y + dy, 0.05, 6), f], [gon(x + dx * 1.5, y + dy * 1.5, 0.1, 6), f + h * s * 0.55], [gon(x + dx * 1.2, y + dy * 1.2, 0.09, 6), f + h * s * 0.9], [gon(x + dx, y + dy, 0.02, 6), f + h * s]]);
    for (let j = 0; j < 9; j++) { const a = (j / 9) * 2 * PI + i, r = 0.28 + 0.25 * roll(i * 9 + j); k.bar(FOAM, [x + 0.1 * cos(a), y + 0.1 * sin(a), f + h * (0.5 + 0.3 * roll(j + i))], [x + r * cos(a), y + r * sin(a), f + 0.1], 0.035); } k.skin(FOAM, [[gon(x, y, 0.75, 12), f - 0.02], [gon(x, y, 0.5, 12), f + 0.05], [gon(x, y, 0.1, 12), f + 0.12]]);
  }
}

// ---- Flowers ----
const PINK = "paint #c9527f", PURPLE = "paint #8d5aa8", CREAM = "paint #efe9cf", GOLDEN = "paint #c9b83a", ROSE = "paint #b52f45", WHITE = "paint #f3f1ea", ORANGE = "paint #d9803a", LEAF = "paint #4f7038", SILVER = "paint #a9b5a5";
/** A flowering kale that has shot up into a cone of ruffles, as in the island before the doors. */
const spire = (x, y, h, m) => { const g = ground(x, y) + 0.1, t = roll(x * 3 + y) * 60; for (let i = 0; i < 5; i++) { const z = g + (h * i) / 5.6, r = 0.3 * (1 - i / 5.6); k.skin(m, [[gon(x, y, r * 0.55, 7, t + i * 26), z], [gon(x, y, r, 7, t + i * 26), z + h * 0.09], [gon(x, y, r * 0.35, 7, t + i * 26), z + h * 0.24]]); } };
/** Low flowers in drifts of color. */
const drift = (ring, colors, { step = 0.62, high = 0.32, edge = 0.5, from = 0, to = 99 } = {}) => { const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); let row = 0; for (let x = min(...xs); x < max(...xs); x += step, row++) for (let y = min(...ys) + (row % 2) * step * 0.5; y < max(...ys); y += step) { const q = [x + (roll(x * 7 + y) - 0.5) * 0.25, y + (roll(y * 5 + x) - 0.5) * 0.25], r = within(q, ring) ? reachTo(q, ring) : 0; if (r < edge || r < from || r > to) continue; const g = ground(...q) + 0.1, h = high * (0.75 + 0.5 * roll(x * 3 + y * 11)), c = colors[floor((sin(x * 0.55) + cos(y * 0.6) + 2) * 0.25 * colors.length * 0.999 + roll(x + y * 3) * 0.7) % colors.length], t = roll(x + y) * 90; k.skin(LEAF, [[gon(...q, step * 0.36, 5, t), g - 0.05], [gon(...q, step * 0.42, 5, t), g + h * 0.6]], { cap: false }); k.skin(c, [[gon(...q, step * 0.43, 5, t), g + h * 0.58], [gon(...q, step * 0.33, 5, t), g + h], [gon(...q, step * 0.06, 5, t), g + h * 1.12]]); } };
const isIsland = (r) => r.every(([x]) => x > -49 && x < -36) && r.length > 5 && r.some(([, y]) => y < -10);
for (const r of beds) {
  p.area(SOIL, r, 0.12, 4); if (isIsland(r)) continue;
  const small = r.every(([x]) => x > -40), oval = r.length > 9;
  p.curb(r, { m: "concrete #c6c2b8", h: 0.17 });
  if (oval) { drift(r, [PINK, PURPLE, WHITE, PINK], { from: 0.4, to: 1.5 }); drift(r, [GOLDEN, ORANGE, SILVER], { from: 1.5, to: 2.5, high: 0.45 }); const c = r.reduce((t, q) => [t[0] + q[0] / r.length, t[1] + q[1] / r.length], [0, 0]); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; p.bush(c[0] + 0.9 * cos(a), c[1] + 2.4 * sin(a), 0.5, 0.75, { m: i % 3 ? "paint #5f7a45" : "paint #7d3f4d", luck: roll(i) }); } }
  else if (small) drift(r, [PURPLE, WHITE, PINK, GOLDEN], { step: 0.55, high: 0.36 });
  else { const [x0, x1, y0, y1] = [min(...r.map((q) => q[0])), max(...r.map((q) => q[0])), min(...r.map((q) => q[1])), max(...r.map((q) => q[1]))]; for (let x = x0 + 0.7, i = 0; x < x1 - 0.4; x += 0.95) for (let y = y0 + 0.7; y < y1 - 0.4; y += 0.95, i++) p.bush(x + (roll(i) - 0.5) * 0.3, y + (roll(i * 3) - 0.5) * 0.3, 0.6, 0.7 + roll(i * 7) * 0.25, { m: i % 3 ? "paint #3d5a31" : "paint #4b6638", luck: roll(i * 1.7), bloom: [ROSE, PINK, ROSE, undefined, "paint #d98aa0"][i % 5] }); }
}
// The island: clipped hedges around it, golden shrubs and spires of kale inside, and drifts of flowers toward the street.
{
  const r = beds.find(isIsland), inner = k.inset(r, 0.7), long = [...inner, inner[0]];
  p.curb(r, { m: "concrete #c6c2b8", h: 0.2 }); k.hedge(k.inset(r, 0.55), { wide: 0.6, high: 0.5, m: HEDGE, closed: true });
  const bed = k.inset(r, 1.2); drift(bed, [PURPLE, WHITE, PINK, SILVER, ROSE], { step: 0.48, from: 0.2, to: 1.5 }); drift(bed, [GOLDEN, LEAF, SILVER, ORANGE], { step: 0.58, from: 1.6, high: 0.42 });
  for (const [i, { at: [x, y] }] of walked([[-42.6, 12], [-40.6, 5], [-39.8, -1], [-41, -7], [-43.6, -12.4]], 0.75).entries()) spire(x + (roll(i * 3) - 0.5) * 0.9, y, 0.85 + roll(i) * 0.5, i % 5 < 3 ? PURPLE : CREAM);
  for (const [i, [x, y]] of [[-44.6, 9.4], [-42.5, 3.4], [-42.6, -3.8], [-45, -9.6], [-45.6, 0]].entries()) { p.bush(x, y, 0.85, 1.25, { m: i % 2 ? "paint #a8a23c" : "paint #bfb045", luck: roll(i + 5) }); }
  for (const [x, y] of [[-46.2, 13.4], [-46.3, -14.2], [-41.8, 8.8], [-42, -9.4]]) k.post(BOX, x, y, [[0.55, 0], [0.72, 0.4], [0.62, 0.85], [0.3, 1.12], [0.03, 1.2]], 10);
}

// ---- Hedges ----
for (const line of plan.hedges) k.hedge(line, { wide: 0.9, high: 0.8, m: HEDGE });
for (const line of plan.hedges) k.hedge(beside(line, line[0][1] > 0 ? 1.7 : -1.7).slice(1), { wide: 0.8, high: 0.65, m: HEDGE });
k.hedge([[-84.6, 9.4], [-89, 9.4]], { wide: 0.8, high: 0.8, m: HEDGE }); k.hedge([[-84.6, -8.2], [-89, -8.2]], { wide: 0.8, high: 0.8, m: HEDGE });
for (const s of [1, -1]) k.hedge([[-60.4, 1 + s * 7.4], [-60.4, 1 + s * 11]], { wide: 0.7, high: 0.6, m: HEDGE });

// ---- The name stone at the street, on a low white wall with a planter ----
{
  const x = -90.6, y = 0.8, g = ground(x - 1, y), flat = (m, cx, cy, w, d, low, high) => k.prism(m, rect(cx, cy, w, d), g + low, g + high, { base: true });
  const arc = Array.from({ length: 11 }, (_, i) => { const t = -1 + i / 5; return [-93.3 + 1.3 * t * t * -1 + 1.3, y + t * 5.4]; });
  for (let i = 0; i < 10; i++) { const [a, b] = [arc[i], arc[i + 1]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = hypot(b[0] - a[0], b[1] - a[1]) + 0.05, t = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; k.prism("stone #d9d4c8", rect(...m, l, 0.4, t), g - 0.8, g + 0.55); k.prism(CAP, rect(...m, l + 0.04, 0.55, t), g + 0.55, g + 0.66, { base: true }); }
  flat(STONE, x, y, 0.62, 5.2, -0.6, 2.75); flat(CAP, x, y, 0.78, 5.36, 2.75, 2.9); for (let i = 0; i < 26; i++) flat(CAP, x - 0.34, y - 2.5 + i * 0.2, 0.06, 0.1, 2.64, 2.75); flat("stone #8c867c", x - 0.42, y, 0.3, 5.2, 0.62, 0.78);
  // People read it from the street, to the west, so the letters run from north to south.
  const put = (base) => (u, z) => [x - 0.335, y - u, g + base + z];
  for (const [words, high, z] of [["SEATTLE TEMPLE", 0.3, 2.08], ["THE CHURCH OF JESUS CHRIST", 0.2, 1.72], ["OF", 0.17, 1.42], ["LATTER-DAY SAINTS", 0.2, 1.08]]) bold(k, "gold #8a6c35", words, high, put(z));
  drift([[-92.7, y - 4.6], [-91.2, y - 4.4], [-91.2, y + 4.4], [-92.7, y + 4.6]], [PINK, WHITE, PURPLE], { step: 0.5, edge: 0.15 });
}
// Steps at the street and in the north garden.
for (const line of plan.steps) { const [a, b] = [line[0], line.at(-1)], l = hypot(b[0] - a[0], b[1] - a[1]), t = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI, n = max(3, Math.round(l / 0.9)); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; slab(CAP, ...q, l / n, 1.8, -0.2, 0.16, t); } }

// ---- A tall flagpole, planters and low posts ----
{ const [x, y] = [-59.9, 0.5]; k.post("concrete #cfcabf", x, y, [[0.8, 0], [0.8, 0.3], [0.74, 0.36]], 18); k.post("metal #cfd2d3", x, y, [[0.15, 0.3], [0.12, 9], [0.06, 19.6]], 10); k.post("gold #d9b04a", x, y, [[0.02, 19.6], [0.16, 19.72], [0.16, 19.84], [0.02, 19.98]], 12); }
for (const [x, y] of [[-29.6, 6.6], [-29.6, -6.2], [-29.8, 11.6], [-29.8, -11.2]]) p.bowl(x, y, 0.62, { m: "concrete #cbc5b8", blooms: [PURPLE, PINK, GOLDEN, WHITE] });
for (const [x, y] of [[-35, 11.4], [-34.2, 7.6], [-33.7, 4.9], [-33.7, -4.3], [-34.2, -7], [-35, -10.8]]) { slab(CAP, x, y, 0.42, 0.42, 0, 0.95); slab(CAP, x, y, 0.54, 0.54, 0.95, 1.05); }

// ---- Along the walls: rhododendrons and azaleas. The Japanese maples between them are the map's own trees ----
const RHODO = "paint #3e5b30", DEEP = "paint #35502c";
function border(ring, seed, { flowers = [PINK, WHITE, PURPLE], back } = {}) { p.area(BARK, ring, 0.1, 5); const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); let n = 0; for (let x = min(...xs) + 0.7; x < max(...xs); x += 1.35) for (let y = min(...ys) + 0.7; y < max(...ys); y += 1.35) { const q = [x + (roll(x * 5 + y + seed) - 0.5) * 0.5, y + (roll(y * 7 + x + seed) - 0.5) * 0.5]; if (!within(q, ring) || reachTo(q, ring) < 0.5) continue; const near = back(q), luck = roll(seed + n++ * 1.9); if (near < 1.9) p.bush(...q, 0.85, 1.35 + luck * 0.5, { m: luck > 0.5 ? RHODO : DEEP, luck, bloom: luck > 0.72 ? flowers[0] : undefined }); else if (near < 3.4) p.bush(...q, 0.6, 0.7, { m: [LEAF, "paint #7a8a45", "paint #6b3b3d", RHODO][floor(luck * 4)], luck, bloom: luck > 0.6 ? flowers[1] : undefined }); else p.bush(...q, 0.48, 0.42, { m: [SILVER, "paint #8d9a4a", LEAF][floor(luck * 3)], luck, bloom: luck > 0.45 ? flowers[floor(luck * 9) % 3] : undefined }); } }
border(ccw([[-25.4, 10.4], [-25.4, 23.4], [-29.4, 23.4], [-28.9, 14.6]]), 1, { back: ([x]) => -25.3 - x }); border(ccw([[-25.4, -9.8], [-25.4, -22.6], [-31.6, -22.6], [-29.4, -14.4]]), 2, { back: ([x]) => -25.3 - x });
border(box(-25, 33, 23.1, 27.4), 3, { back: ([, y]) => y - 23 }); border(box(-25, 3, -26.6, -22.4), 4, { back: ([, y]) => -22.3 - y });
border(ccw([[35.3, 10.8], [35.3, 23], [44.4, 23], [42.4, 9.2], [38, 9.2], [38, 10.8]]), 5, { back: ([x]) => x - 35.2 }); border(ccw([[38, -8.8], [42.6, -8.8], [46.4, -24], [35.3, -24], [35.3, -10.5], [38, -10.5]]), 6, { back: ([x]) => x - 35.2 });
border(ccw([[38, 8.8], [42.2, 8.8], [40.2, 0], [42.4, -8.4], [38, -8.4], [36.7, -6.4], [35.75, -4], [35.3, 0], [35.75, 4.4], [36.7, 6.8]]), 7, { back: ([x]) => (x - 35.2) * 1.4 + 0.8 });

// ---- Low lamps with green caps along the walks ----
const glim = (x, y) => { k.post(IRON, x, y, [[0.05, 0], [0.05, 0.5]], 6, { cap: false }); k.post("lamp #ffe5b4", x, y, [[0.08, 0.46], [0.08, 0.56]], 8, { cap: false }); k.post(TEAL, x, y, [[0.3, 0.52], [0.28, 0.57], [0.1, 0.69], [0.02, 0.72]], 12); };
for (const line of plan.walks) for (const { at: [x, y], n } of walked(line, 8, { from: 3 })) glim(x + n[0] * (line.length > 9 ? 2.1 : 1.4), y + n[1] * (line.length > 9 ? 2.1 : 1.4));
for (const [x, y] of [[-47, 9], [-47, -9], [-40.2, 3], [-40.6, -5], [-46.8, 0], [46.4, 26], [50.6, 14], [49.6, -14]]) glim(x, y);

// ---- The parking lots: rows of spaces along the lanes, with cars in some of them ----
for (const [a, b, c, d] of [[-33, 78, 44.2, 50.6], [-33, 78, 57.6, 64], [-33, 76, 73, 79], [-20, 76, 85.4, 91], [-33, 74, -49.2, -43.2], [-33, 82, -61.8, -56.2]]) p.area(ASPHALT, box(a, b, c, d), 0.05, 10);
p.area(ASPHALT, box(77.6, 83.6, -36, 40), 0.05, 10);
for (const [y, s, from, to, full] of [[50.6, -1, -33, 77, 0.55], [57.6, 1, -32, 77, 0.5], [79, -1, -32, 75, 0.35], [85.4, 1, -19, 75, 0.4], [-49.2, 1, -32, 73, 0.4], [-56.2, -1, -32, 81, 0.35]]) p.row([[from, y], [to, y]], { sides: [s], deep: 5.4, wide: 2.85, full });
p.row([[83.6, -35], [83.6, 39]], { sides: [1], deep: 5.4, wide: 2.85, full: 0.2 });
for (const [x, y] of [[-20, 70], [15, 70], [50, 70], [10, -65], [50, -65], [76, 10], [-20, -65]]) p.lot(x, y, 90, { tall: 6.8, m: IRON });

canopy(k, levelOf() - 4);

p.save(out);
