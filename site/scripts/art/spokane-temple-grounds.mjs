// The grounds of the Spokane Washington Temple: the iron fence with its rings, hedges, lawns and walks, beds of blue spruce and red shrubs around the building,
// the name wall between two tall junipers on East Belle Terre Avenue, the eastern courtyard with its stone planter and benches, and the parking lot to the south.
// The walks, fences, hedges, gates and lamps have their spots from OpenStreetMap, saved in spokane-temple-grounds.json. Heights of the land are the map's own.
// The planting, the courtyard and the name wall follow openly licensed photos on Wikimedia Commons. Which shrub stands where and which parking spaces are taken is typical, not recorded.
//   node site/scripts/art/spokane-temple-grounds.mjs OUT.glb
import { readFileSync } from "node:fs";
import { gon, roll } from "./temple-kit.mjs";
import { beside, BLOOMS, site, text, walked, within } from "./south-jordan-parts.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, hypot, max, min, sin, floor, atan2 } = Math;
if (!out) throw new Error("Say where to save it.");
const plan = JSON.parse(readFileSync(new URL("spokane-temple-grounds.json", import.meta.url), "utf8")), AT = [47.62031, -117.22072];
const p = site({ place: "us/spokane-valley", at: AT, from: AT }), { k, ground } = p;
const STONE = "stone #cfccc4", CAP = "stone #e2dfd8", IRON = "metal #23221f", MULCH = "dull #6e3b30", PAVE = "concrete #cdc8bd", ASPHALT = "dull #57585a";
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const slab = (m, x, y, w, d, low, high, turn = 0) => k.slab(m, x, y, w, d, low, high, turn);
const circleRing = (x, y, r, n = 28) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);

// ---- Lawns inside the fence, and the beds of red bark around the temple ----
p.lawn([[-31, -41.5], [-26, -46.5], [28, -46.5], [33, -41.5], [33, 26.5], [28.5, 31.8], [-26.8, 31.8], [-31.5, 26.5], [-31, -5], [-26, -5], [-26, -30], [-31, -30]], { h: 0.04 });
for (const ring of [box(-18, -16.4, -39.8, -26), box(-18, -16.4, -10, 17.8), box(-16.4, 18, 13.8, 17.8), box(17.2, 18, -12, 12.5), box(-16.4, 18, -45, -41.4), box(16.3, 18, -39.8, -23), box(-16.4, -14.9, -34, -24), box(-16.4, -14.9, -12, 7)]) p.area(MULCH, ring, 0.07, 6);

// ---- Walks ----
for (const line of plan.walks) p.walk(line, 2.1, { m: PAVE, h: 0.11 });
p.area(PAVE, circleRing(0.2, 19.2, 3), 0.12, 4); p.curb(circleRing(0.2, 19.2, 3), { h: 0.16 });
p.area(PAVE, box(-19, -15.5, -23.5, -12), 0.12, 4); // before the doors

// ---- The eastern courtyard: paving, a square planter of stone, low walls and granite benches ----
p.area(PAVE, box(16.4, 26, -25, -11), 0.13, 5);
{
  const [x, y] = [21.2, -18];
  slab(STONE, x, y, 3.8, 3.8, 0, 0.62); slab(CAP, x, y, 4, 4, 0.62, 0.76); slab(MULCH, x, y, 3.1, 3.1, 0.76, 0.8);
  for (let i = 0; i < 9; i++) { const [bx, by] = [x - 0.95 + (i % 3) * 0.95, y - 0.95 + floor(i / 3) * 0.95], g = ground(x, y); k.skin(i % 2 ? "paint #8a4a34" : "paint #5d6e3a", [[gon(bx, by, 0.48, 7, i * 17), g + 0.78], [gon(bx, by, 0.4, 7, i * 17), g + 1.12], [gon(bx, by, 0.08, 7), g + 1.3]]); }
  for (const [bx, by, turn] of [[25, -13.6, 90], [25, -22.4, 90], [21.2, -12.4, 0], [21.2, -23.6, 0]]) { for (const s of [-1, 1]) { const a = (turn * PI) / 180; slab(STONE, bx + s * 0.7 * cos(a), by + s * 0.7 * sin(a), 0.35, 0.5, 0, 0.42, turn); } slab(CAP, bx, by, 2.1, 0.6, 0.42, 0.56, turn); }
  slab(STONE, 18.2, -13.4, 0.5, 3, 0, 0.55); slab(STONE, 18.2, -22.6, 0.5, 3, 0, 0.55); slab(CAP, 18.2, -13.4, 0.64, 3.1, 0.55, 0.66); slab(CAP, 18.2, -22.6, 0.64, 3.1, 0.55, 0.66);
  for (const [bx, by] of [[17.5, -10.8], [17.5, -25.2], [26.2, -18]]) p.bollard(bx, by, { m: IRON });
}

// ---- Planting around the temple: blue spruce, red and green shrubs, in two rows ----
const BLUE = "paint #5c7a80", RED = "paint #8c4632", OLIVE = "paint #5d6e3a", GREEN = "paint #3f5c36";
function row(a, b, seed) {
  for (const [i, { at: [x, y], n }] of walked([a, b], 1.5, { from: 0.8 }).entries()) {
    const luck = roll(seed + i * 3.7), group = floor((i + seed) / 3) % 3, m = [BLUE, RED, OLIVE][group];
    if (m === BLUE && i % 2) continue;
    p.bush(x + (luck - 0.5) * 0.3, y, m === BLUE ? 1.05 : 0.6, m === BLUE ? 1.05 : 0.65, { m, luck });
    p.bush(x + n[0] * 0.9, y + n[1] * 0.9, 0.42, 0.4, { m: group === 0 ? RED : group === 1 ? GREEN : RED, luck: roll(seed + i) });
  }
}
row([-16.9, 17], [-16.9, -10], 2); row([-16.9, -27], [-16.9, -39], 9); row([17.2, -23], [17.2, -40], 4); row([17.4, 12], [17.4, -11], 7); row([-15, 15.6], [-4, 15.6], 1); row([4.5, 15.6], [16, 15.6], 5); row([-14, -43], [-3, -43], 3); row([3, -43], [16, -43], 8);
// White and purple pansies by the doors.
for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const x = -18.2 + roll(i + s * 40) * 1.8, y = -17.6 + s * (5.2 + roll(i * 3 + s) * 1.3); k.post(i % 3 ? "paint #f2efe6" : "paint #5b3a86", x, y, [[0.14, 0.1], [0.17, 0.26], [0.05, 0.3]], 6); }

// ---- Hedges ----
for (const line of plan.hedges) k.hedge(line, { wide: 0.9, high: 0.85, m: "paint #3b5a31" });

// ---- The iron fence, with a row of rings under its top rail ----
for (const line of plan.fences) {
  k.fence(line, { high: 1.55, iron: IRON, stone: IRON, every: 6, bars: 0.34, postWide: 0.14, postHigh: 1.72, skip: (x, y) => plan.gates.some(([gx, gy]) => hypot(x - gx, y - gy) < 1.8) || (y > 27 && abs(x) < 6) });
  for (const { at: [x, y], d } of walked(line, 0.36, { from: 0.2 })) {
    if (plan.gates.some(([gx, gy]) => hypot(x - gx, y - gy) < 1.8) || (y > 27 && abs(x) < 6)) continue;
    const r = 0.14, z = 1.2; for (let i = 0; i < 10; i++) { const q = (j) => { const a = (j / 10) * 2 * PI; return k.on(x + d[0] * r * cos(a), y + d[1] * r * cos(a), z + r * sin(a)); }; k.bar(IRON, q(i), q(i + 1), 0.025); }
  }
}

// ---- The name wall on East Belle Terre Avenue, between two tall junipers ----
{
  const y = 30.2;
  slab(STONE, 0, y, 8.6, 0.6, -0.2, 1.55); slab(CAP, 0, y, 8.8, 0.74, 1.55, 1.7); slab(CAP, 0, y + 0.31, 7.6, 0.05, 0.4, 1.35);
  for (const s of [-1, 1]) { slab("stone #8d8880", s * 4.75, y, 0.8, 0.8, -0.2, 1.95); slab(CAP, s * 4.75, y, 0.96, 0.96, 1.95, 2.08); p.conifer(s * 6.2, y, 5.2, { r: 0.85, m: "dull #3f5736", thin: true }); }
  // Seen from the avenue, so the letters run from east to west.
  const front = (u, z, base) => [-u, y + 0.345, ground(-u, y) + base + z], put = (base) => (u, z) => front(u, z, base);
  text(k, "paint #33302b", "SPOKANE WASHINGTON TEMPLE", 0.3, put(0.93), { gap: 0.07 });
  text(k, "paint #33302b", "THE CHURCH OF JESUS CHRIST OF LATTER-DAY SAINTS", 0.11, put(0.62), { gap: 0.12 });
  for (let i = -5; i <= 5; i++) p.bush(i * 0.8, y + 1.1, 0.5, 0.42, { m: "paint #2f4a2e", luck: roll(i + 20) });
}

// ---- Lamps, and low black lamps along the walks ----
for (const [x, y] of plan.lamps) p.trumpet(x, y, 3.8, { m: IRON });
for (const line of plan.walks) for (const { at: [x, y], n } of walked(line, 9, { from: 4 })) p.bollard(x + n[0] * 1.4, y + n[1] * 1.4, { m: IRON, high: 0.8 });

// ---- The parking lot to the south ----
p.area(ASPHALT, box(-34, 33, -70, -50), 0.05, 10); p.curb(box(-34, 33, -70, -50), {});
p.row([[-33, -50.4], [32, -50.4]], { sides: [-1], deep: 5.4, full: 0.18 });
p.row([[-33, -69.6], [32, -69.6]], { sides: [1], deep: 5.4, full: 0.25 });
for (const [x, y] of plan.lotLamps) p.lot(x, y, 90, { tall: 6.5, m: IRON });

p.save(out);
