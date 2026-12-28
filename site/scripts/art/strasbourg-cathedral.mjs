// Strasbourg Cathedral, drawn in code: its west front, tower and spire in detail, and plainer shapes toward the choir.
//   node site/scripts/art/strasbourg-cathedral.mjs cathedral.glb
//   npm run landmark -- places/fr/strasbourg cathedral.glb --building r3541088 --name "Cathédrale Notre-Dame" --at "48.5816139, 7.7503180" --by ThomasBuu --license ODbL-1.0 --source "https://www.openstreetmap.org/copyright"
// The plan follows OpenStreetMap's, and the roofs were measured in IGN's laser scan (LiDAR HD). The levels of the front come from an elevation to scale:
// https://commons.wikimedia.org/wiki/File:Cathédrale_de_Strasbourg_élévation_du_massif_occidental.jpg
// The stonework follows open photos, with sizes estimated from them: https://commons.wikimedia.org/wiki/File:11-2024_Cathédrale_de_Strasbourg.jpg and File:Cathedral_Spire.jpg
// u runs along the church from the west front toward the choir, v to the north. Heights are meters above the square in front.
import { writeFileSync } from "node:fs";
import { bow } from "./masonry.mjs";
import { around, bays, box, M, mix, ring, side, york } from "./york-kit.mjs";

// The kit draws in York's limestone. This is pink sandstone from the Vosges, under copper.
Object.assign(M, { stone: "ashlar #b27c71", trim: "stone #c59488", worn: "ashlar #a16d64", dark: "stone #66443f", pane: "slate #352f33", lead: "copper #7d9c8a", oak: "paint #51382c" });
// The rose, the stair turrets and the spire glow from inside after dark.
const glow = "lamp #40343a";
const { stone, trim, worn, dark, lead, pane, oak } = M, { abs, cos, sin, max, min, PI, tan } = Math, BOTH = [-1, 1];
const d = york(), { k } = d;

/** A wall across the church that faces west (-1) or east (1), and one along it that faces south (-1) or north (1). `x` finds a spot on it by its v or u. */
const across = (g, u, half) => { const f = g > 0 ? side([u, -half], [u, half]) : side([u, half], [u, -half]); return Object.assign(f, { x: (v) => half + g * v }); };
const along = (g, v, u0, u1) => { const f = g < 0 ? side([u0, g * v], [u1, g * v]) : side([u1, g * v], [u0, g * v]); return Object.assign(f, { x: (u) => (g < 0 ? u - u0 : u1 - u) }); };
/** The same wall, `e` meters farther out. */
const out = (f, e) => ({ ...f, at: (s, y, z = 0) => f.at(s, y, z + e), plan: (s, z = 0) => f.plan(s, z + e) });
const arch = (c, y, r, rise, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const [a, b] = bow(r, rise, i / n); return [c + a, y + b]; });
const circle = (c, y, r, n = 12) => Array.from({ length: n + 1 }, (_, i) => [c + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);

/** Knobs of stone leaves along a sloping edge. */
const crockets = (f, a, b, n, e, r = 0.16) => { for (let i = 1; i <= n; i++) { const t = i / (n + 1), x = mix(a[0], b[0], t), y = mix(a[1], b[1], t); k.block(trim, f, x - r, x + r, y, y + r * 2.2, e - r, e + r); } };
/** A steep gable over an opening, with knobs up its edges. */
const gable = (f, c, half, y0, y1, e, { w = 0.3, thick = 0.35, knobs = 5 } = {}) => {
  d.rib(trim, f, [[c - half, y0], [c, y1], [c + half, y0]], w, e, thick);
  if (knobs) for (const g of BOTH) crockets(f, [c + g * (half + w * 0.7), y0], [c, y1 + w], knobs, e + thick / 2, 0.13);
  k.block(trim, f, c - 0.1, c + 0.1, y1, y1 + 1.1, e, e + 0.2); k.block(trim, f, c - 0.32, c + 0.32, y1 + 0.55, y1 + 0.8, e, e + 0.2);
};
/** Someone in stone, on a small base. */
const figure = (m, [x, y], z, tall = 2) => { k.turned(m, x, y, [[0.36, z], [0.36, z + 0.15], [0.3, z + 0.2], [0.27, z + tall * 0.55], [0.31, z + tall * 0.76], [0.1, z + tall * 0.82], [0.17, z + tall * 0.9], [0.05, z + tall]].map(([r, h]) => [(r * tall) / 2, h]), 6); };
/** The "harp strings": thin shafts standing free before the wall, joined by pointed arches. `foot(x)` is where each one starts. */
const strings = (f, a, b, n, foot, top, e, { gables = 0, w = 0.15 } = {}) => {
  const one = (b - a) / n, rise = one * 0.95, y = top - rise;
  for (let i = 0; i <= n; i++) { const x = a + i * one, z = foot(x); if (z < y) k.block(trim, f, x - w / 2, x + w / 2, z, y, e, e + w); }
  for (let i = 0; i < n; i++) {
    const c = a + (i + 0.5) * one; if (min(foot(c - one / 2), foot(c + one / 2)) > y) continue;
    d.rib(trim, f, arch(c, y, one / 2, rise, 6), w, e, w); d.rib(trim, f, circle(c, y + rise * 0.3, one * 0.2, 6), w * 0.6, e, w * 0.7);
    if (gables) gable(f, c, one * 0.46, top - 0.1, top + gables, e, { w: 0.16, thick: 0.18, knobs: 0 });
  }
};
/** A pierced parapet, with small rings between two rails. */
const parapet = (f, a, b, y, h, e = 0) => {
  k.block(trim, f, a, b, y, y + 0.25, e - 0.3, e + 0.1); k.block(trim, f, a, b, y + h - 0.25, y + h, e - 0.3, e + 0.1); k.pane(dark, f, a, b, y + 0.25, y + h - 0.25, e - 0.25); d.back(stone, f, a, b, y, y + h, e - 0.3);
  const n = max(1, Math.round((b - a) / (h * 1.05))), w = (b - a) / n; for (let i = 0; i < n; i++) { d.rib(trim, f, circle(a + (i + 0.5) * w, y + h / 2, h * 0.3, 6), 0.11, e - 0.22, 0.2); k.pane(trim, f, a + i * w - 0.07, a + i * w + 0.07, y + 0.25, y + h - 0.25, e); }
};
/** A tall window with stone bars, a deep frame and a molding. */
const window = (f, c, w, y0, y1, lights, o = {}) => { const h = d.gothic(f, c, w, y0, y1, { lights, deep: 1, rise: w * 1.05, ...o }); d.hood(f, h, trim, 0.32, 0.22); return h; };

/** A doorway in five steps, each with an arch and figures beside the door, a carved field above it and a gable. */
function portal(f, c, half, tip, rise, door, gableTop, gableFoot) {
  const steps = 5, by = 0.52, deep = 0.62, foot = 1.5, spring = tip - rise, r = (i) => half - i * by, up = (i) => rise * (r(i) / half) ** 0.9;
  const line = (i) => [[c - r(i), 0], ...arch(c, spring, r(i), up(i)), [c + r(i), 0]];
  for (let i = 0; i < steps; i++) {
    const a = line(i), b = line(i + 1), e = -i * deep, g = e - deep;
    for (let j = 0; j + 1 < a.length; j++) {
      k.s.quad(worn, f.at(...a[j], g), f.at(...a[j + 1], g), f.at(...a[j + 1], e), f.at(...a[j], e));
      k.s.quad(stone, f.at(...b[j], g), f.at(...b[j + 1], g), f.at(...a[j + 1], g), f.at(...a[j], g));
    }
    // A round molding on each step, small carved figures in the arch, and a tall one on each side.
    d.rib(trim, f, a.slice(1, -1), 0.2, e - 0.05, 0.2);
    const mid = arch(c, spring, r(i) - by * 0.5, up(i) - by * 0.45, 12); for (let j = 1; j < 12; j++) if (j !== 6) k.block(trim, f, mid[j][0] - 0.13, mid[j][0] + 0.13, mid[j][1] - 0.2, mid[j][1] + 0.24, g, g + 0.3);
    for (const s of BOTH) { const x = c + s * (r(i) - by * 0.5); k.block(worn, f, x - by * 0.5, x + by * 0.5, 0, foot, g, g + deep); figure(trim, f.plan(x, g + 0.32), foot + 0.35, 2.3); k.block(trim, f, x - 0.24, x + 0.24, foot + 2.8, foot + 3.3, g, g + 0.5); }
  }
  const e = -steps * deep, w = r(steps), field = [[c + w, door], ...arch(c, spring, w, up(steps)).reverse().filter(([, y]) => y > door), [c - w, door]];
  for (let j = 1; j + 1 < field.length; j++) k.s.tri(stone, f.at(...field[0], e), f.at(...field[j], e), f.at(...field[j + 1], e));
  k.pane(oak, f, c - w, c + w, 0, door, e); k.block(trim, f, c - w, c + w, door - 0.15, door + 0.3, e, e + 0.25);
  const high = spring + up(steps) - door, wide = (y) => w * max(0, 1 - ((y - door) / high) ** 1.6);
  for (let y = door + 0.45; y < door + high * 0.8; y += 1.15) { const a = wide(y + 1) * 0.92, n = max(1, Math.round((a * 2) / 0.45)); for (let i = 0; i < n; i++) { const x = c - a + ((i + 0.5) * 2 * a) / n; k.block(trim, f, x - 0.14, x + 0.14, y, y + 0.62 + (i % 3) * 0.1, e, e + 0.18); } k.block(trim, f, c - a, c + a, y - 0.12, y, e, e + 0.22); }
  if (half > 4.8) { k.block(trim, f, c - 0.25, c + 0.25, 0, door, e, e + 0.45); figure(trim, f.plan(c, e + 0.6), 2, 2.4); }
  else k.block(dark, f, c - 0.04, c + 0.04, 0, door, e, e + 0.05);
  d.rib(trim, f, arch(c, spring, half + 0.2, rise + 0.25), 0.4, 0, 0.55); gable(f, c, half + 0.35, gableFoot, gableTop, 0.45, { w: 0.42, thick: 0.45, knobs: 9 });
}

// The block behind the front: 16.5 m deep and 42 m wide, with buttresses all around, in three levels.
const WEST = 5, EAST = 21.5, HALF = 21, FLOORS = [23.3, 43.2, 66], SIDE = 14.05;
const inBay = (v) => abs(abs(v) - 7.9) > 1.2 && abs(v) < 18.9;
/** A buttress as deep as `reach` on each level, with a ledge on top, and a horseman or a saint under a canopy where it steps back. */
function pier(f, x, w, reach = [4.7, 3.4, 2.3], canopy = true) {
  const tops = [19.2, 41.4, 66.2], a = x - w / 2, b = x + w / 2; let y = 0;
  tops.forEach((top, i) => {
    const e = reach[i], n = 2, one = (w - 0.3) / n;
    k.block(i ? stone : worn, f, a, b, y, top, -0.2, e);
    k.block(trim, f, a - 0.32, b + 0.32, top - 0.45, top + 0.15, -0.2, e + 0.36); k.block(trim, f, a - 0.18, b + 0.18, top - 0.85, top - 0.45, -0.2, e + 0.2);
    if (i) { k.block(trim, f, a - 0.32, b + 0.32, top + 0.15, top + 1.15, e - 0.1, e + 0.3); for (const g of BOTH) { const q = g < 0 ? a - 0.32 : b; k.block(trim, f, q, q + 0.32, top + 0.15, top + 1.15, 0, e + 0.3); } }
    // Blind tracery on the front of each level.
    const from = i ? top - 6.5 : 11; for (let j = 0; j <= n; j++) k.block(trim, f, a + 0.15 + j * one - 0.07, a + 0.15 + j * one + 0.07, from, top - 1.9, e, e + 0.12);
    for (let j = 0; j < n; j++) d.rib(trim, f, arch(a + 0.15 + (j + 0.5) * one, top - 2, one / 2, one, 6), 0.12, e, 0.12);
    y = top;
  });
  k.block(worn, f, a - 0.25, b + 0.25, 0, 1.4, 0, reach[0] + 0.25);
  if (!canopy) return;
  // Three slim gables at the foot.
  for (const g of [-0.62, 0.62]) { const c = x + (g * w) / 2; k.pane(dark, f, c - 0.38, c + 0.38, 2, 6.4, reach[0] + 0.03); d.rib(trim, f, [[c - 0.45, 2], [c - 0.45, 6.2], ...arch(c, 6.2, 0.45, 0.8, 6), [c + 0.45, 2]], 0.14, reach[0], 0.2); gable(f, c, 0.6, 6.6, 9.4, reach[0], { w: 0.16, thick: 0.25, knobs: 3 }); }
  for (const g of [-1, 0, 1]) d.pinnacle(trim, f.plan(x + g * w * 0.5, reach[0] + 0.12), 1.4, 10.6 + (g ? 0 : 1), 0.16, { shaft: 0.62, knobs: 3 });
  for (const [i, foot, tip] of [[0, 19.4, 32], [1, 42.4, 52.8]]) {
    const e = (reach[i] + reach[i + 1]) / 2 + 0.1, c = f.plan(x, e), head = mix(foot, tip, 0.5);
    for (const g of BOTH) { k.block(trim, f, x + g * w * 0.4 - 0.11, x + g * w * 0.4 + 0.11, foot, head, reach[i] - 0.4, reach[i] - 0.18); d.pinnacle(trim, f.plan(x + g * w * 0.42, reach[i] - 0.3), head, tip - 2.6, 0.17, { shaft: 0.35, knobs: 2 }); }
    k.block(dark, f, x - w * 0.32, x + w * 0.32, foot + 0.3, head, reach[i + 1], reach[i + 1] + 0.04);
    k.block(stone, f, x - w * 0.42, x + w * 0.42, head - 0.2, head + 0.25, reach[i + 1], reach[i] - 0.1); gable(f, x, w * 0.44, head - 0.6, head + 2.4, reach[i] - 0.3, { w: 0.2, thick: 0.25, knobs: 3 });
    d.pinnacle(trim, c, head, tip, 0.45, { shaft: 0.3, knobs: 5 });
    if (i) figure(trim, c, foot + 0.6, 2.6);
    else { const [a0, b0] = [x - 0.85, x + 0.75], z = foot + 0.4; k.block(trim, f, a0, b0, z + 1.1, z + 1.9, e - 0.3, e + 0.3); for (const q of [a0 + 0.1, b0 - 0.35]) k.block(trim, f, q, q + 0.22, z, z + 1.1, e - 0.22, e + 0.22); k.block(trim, f, a0 - 0.3, a0 + 0.2, z + 1.7, z + 2.6, e - 0.15, e + 0.15); figure(trim, c, z + 1.5, 1.9); }
  }
}
/** The upper windows of a tower on one side: a wide one between two narrow ones, under gables. */
const belfry = (f, c, y0 = 45.1) => {
  strings(out(f, 0.35), c - 4.75, c + 4.75, 8, () => 44, 58.4, 0, { w: 0.12 });
  for (const [x, w, top] of [[0, 4, 64.4], [-3.7, 2.2, 62.3], [3.7, 2.2, 62.3]]) gable(f, c + x, w * 0.56, top - w * 1.55 - 1, top, 0.35, { w: 0.24, thick: 0.3, knobs: 5 });
  return [window(f, c, 3.8, y0, 60.6, 4, { deep: 1.4 }), window(f, c - 3.7, 1.95, y0, 58.8, 2, { deep: 1.4 }), window(f, c + 3.7, 1.95, y0, 58.8, 2, { deep: 1.4 })];
};

{
  // The west front.
  const low = across(-1, WEST - 0.8, HALF), mid = across(-1, WEST, HALF), high = across(-1, WEST + 0.5, HALF), x = low.x;
  const doors = [[SIDE, 4.15, 11.6, 6.6, 6, 17, 6.2], [0, 5.1, 14, 7.6, 6.2, 22.6, 7.6], [-SIDE, 4.15, 11.6, 6.6, 6, 17, 6.2]];
  k.wall(stone, low, 0, low.long, 0, 23.3, 0, doors.map(([v, half, tip, rise]) => ({ u0: x(v) - half, u1: x(v) + half, y0: 0, y1: tip, rise, arch: true, deep: 0, open: true })));
  for (const [v, half, tip, rise, door, top, foot] of doors) {
    portal(low, x(v), half, tip, rise, door, top, foot);
    const wide = v ? 4.85 : 6.65, slope = (s) => (abs(s - x(v)) > half + 0.35 ? 1.4 : top + 0.6 - (abs(s - x(v)) * (top - foot)) / (half + 0.35));
    strings(low, x(v) - wide, x(v) + wide, v ? 8 : 12, slope, 21.4, 0.75); strings(low, x(v) - wide, x(v) + wide, v ? 8 : 12, (s) => max(1.4, slope(s) - 0.5), 15.4, 0.3, { gables: 1.6, w: 0.12 });
    d.band(trim, low, x(v) - wide, x(v) + wide, 21.8, 0.5, 0.95); parapet(low, x(v) - wide, x(v) + wide, 22, 1.4, 0.85);
    k.lid(stone, box(WEST - 1.6, WEST + 0.6, v - wide, v + wide), 22);
    for (const g of BOTH) d.pinnacle(trim, low.plan(x(v) + g * (half + 0.55), 0.6), 1.4, 11.6, 0.24, { shaft: 0.6, knobs: 4 });
  }
  // The Virgin in the middle gable, and the thin pinnacles that rise from it before the rose.
  figure(trim, low.plan(x(0), 0.6), 15.2, 2.6); figure(trim, low.plan(x(0), 0.6), 18.6, 1.9); for (const g of BOTH) for (const [q, y0, y1] of [[1.15, 19, 27.4], [2.3, 16, 25.6], [3.45, 12.6, 23.6]]) d.pinnacle(trim, low.plan(x(g * q), 1.05), y0, y1, 0.15, { shaft: 0.35, knobs: 4 });
  for (const g of BOTH) { const c = x(g * SIDE); for (const [q, y, r] of [[0, 13.3, 0.95], [-1.05, 11.9, 0.5], [1.05, 11.9, 0.5]]) { d.rib(trim, low, circle(c + q, y, r, 14), 0.2, 0.5, 0.3); for (const t of [0, 1, 2]) d.rib(trim, low, circle(c + q + r * 0.42 * cos((t * 2 * PI) / 3 + PI / 2), y + r * 0.42 * sin((t * 2 * PI) / 3 + PI / 2), r * 0.38, 8), 0.1, 0.55, 0.15); } }

  // The second level: a tall window on each side, and the rose in its square.
  const square = { u0: x(0) - 6.65, u1: x(0) + 6.65, y0: 23.6, y1: 37 , deep: 1.1, fill: (h, e) => k.pane(worn, mid, h.u0, h.u1, h.y0, h.y1, e) };
  k.wall(stone, mid, 0, mid.long, 22, 43.4, 0, [...BOTH.map((g) => window(mid, x(g * SIDE), 5, 24, 36.8, 4, { deep: 1.5 })), square]);
  for (const g of BOTH) { const c = x(g * SIDE), h = { u0: c - 2.95, u1: c + 2.95, y1: 37.4, rise: 5.7 }; d.hood(mid, h, trim, 0.3, 0.35); strings(mid, c - 4.85, c + 4.85, 6, () => 23.4, 40.2, 0.95, { gables: 2.5, w: 0.18 }); d.band(trim, mid, c - 4.9, c + 4.9, 41.4, 0.5, 0.6); }
  {
    const f = out(mid, -1.1), c = x(0), y = 30.3, at = (r, a) => [c + r * cos(a), y + r * sin(a)], turn = 2 * PI;
    const disc = circle(c, y, 5.7, 48); for (let i = 0; i < 48; i++) k.s.tri(glow, f.at(c, y, 0.05), f.at(...disc[i], 0.05), f.at(...disc[i + 1], 0.05));
    k.hoop(trim, f, [c, y], [[6.55, 0], [6.55, 0.75], [6.2, 0.75], [6.05, 0.4], [5.75, 0.4], [5.6, 0.05]], 48); k.hoop(trim, f, [c, y], [[0.95, 0.05], [0.95, 0.4], [0.55, 0.4], [0.55, 0.05]], 16); d.rib(trim, f, circle(c, y, 0.3, 8), 0.12, 0.05, 0.25);
    for (let i = 0; i < 32; i++) { const a = (i / 32) * turn; d.rib(trim, f, [at(i % 2 ? 1.6 : 0.9, a), at(4.3, a)], i % 2 ? 0.09 : 0.15, 0.05, i % 2 ? 0.2 : 0.3); }
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * turn, one = turn / 32;
      // Each petal ends in a round arch, with two smaller ones in it and a ring between it and the next.
      d.rib(trim, f, Array.from({ length: 9 }, (_, j) => { const t = (j / 8) * PI, q = [4.3 + 0.95 * sin(t), a - one * cos(t)]; return at(...q); }), 0.15, 0.05, 0.3);
      for (const g of BOTH) d.rib(trim, f, Array.from({ length: 6 }, (_, j) => { const t = (j / 5) * PI; return at(4.05 + 0.42 * sin(t), a + g * one * 0.5 - one * 0.5 * cos(t)); }), 0.09, 0.05, 0.2);
      d.rib(trim, f, circle(...at(4.78, a), 0.24, 8), 0.08, 0.05, 0.2); d.rib(trim, f, circle(...at(5.3, a + one), 0.33, 8), 0.1, 0.05, 0.25);
    }
    // The fringe of small arches that stands free before the glass, and the corners of the square.
    for (let i = 0; i < 32; i++) { const a = (i / 32) * turn, one = turn / 32; d.rib(trim, f, Array.from({ length: 5 }, (_, j) => at(6.1 - 0.5 * sin((j / 4) * PI), a + one * (j / 4))), 0.09, 0.62, 0.14); }
    for (const g of BOTH) for (const h of BOTH) { for (const [q, r] of [[5.3, 1.2]]) { const p = [c + g * q, y + h * q + 0]; d.rib(trim, f, circle(...p, r, 16), 0.2, 0, 0.5); for (let t = 0; t < 4; t++) d.rib(trim, f, circle(p[0] + r * 0.45 * cos((t * PI) / 2 + PI / 4), p[1] + r * 0.45 * sin((t * PI) / 2 + PI / 4), r * 0.36, 8), 0.1, 0, 0.35); } for (const [p, q] of [[3.4, 6.15], [6.15, 3.4]]) d.rib(trim, f, circle(c + g * p, y + h * q, 0.42, 8), 0.1, 0, 0.35); }
    for (const [a, b] of [[23.6, 24], [36.6, 37]]) k.block(trim, mid, c - 6.65, c + 6.65, a, b, -1.1, 0.25); for (const g of BOTH) k.block(trim, mid, c + g * 6.5 - 0.18, c + g * 6.5 + 0.18, 24, 36.6, -1.1, 0.2);
  }
  // The gallery of the apostles, with the ascended Christ above it.
  { const c = x(0), n = 11, a = c - 6.5, one = 13 / n; k.pane(dark, mid, a, a + 13, 37.4, 41.2, 0.04); for (let i = 0; i < n; i++) figure(trim, mid.plan(a + (i + 0.5) * one, 0.45), 37.5, 2.5); strings(mid, a, a + 13, n, () => 37.2, 41.4, 0.85, { gables: 1.9, w: 0.17 }); d.band(trim, mid, a, a + 13, 37.4, 0.4, 1.05); k.lid(stone, box(WEST - 1, WEST, -6.5, 6.5), 41.5); d.rib(trim, mid, circle(c, 44, 1.15, 14).map(([p, q]) => [c + (p - c) * 0.75, 44 + (q - 44) * 1.5]), 0.22, 0.5, 0.3); k.pane(worn, mid, c - 0.7, c + 0.7, 42.7, 45.3, 0.55); figure(trim, mid.plan(c, 0.8), 42.9, 2.2); }

  // The third level: the two towers, and the belfry that filled the gap between them.
  const c = x(0), pair = BOTH.map((g) => window(high, c + g * 2.55, 3, 45.4, 55.4, 3, { deep: 1.2 }));
  k.wall(stone, high, 0, high.long, 41.4, 66.2, 0, [...belfry(high, x(SIDE)), ...pair, ...belfry(high, x(-SIDE))]);
  for (const g of BOTH) { const q = c + g * 2.55; d.hood(high, { u0: q - 1.85, u1: q + 1.85, y1: 56, rise: 3.7 }, trim, 0.26, 0.4); gable(high, q, 2.2, 53.4, 61.6, 0.4, { w: 0.3, thick: 0.35, knobs: 7 }); figure(trim, high.plan(q, 0.6), 57.4, 1.9); figure(trim, high.plan(q, 0.5), 62.8, 1.7); }
  for (const g of [-5, 0, 5]) { for (const y of g ? [46.5, 50.8, 55] : [51.4, 55.4]) { figure(trim, high.plan(c + g, 0.5), y, 2); k.block(trim, high, c + g - 0.3, c + g + 0.3, y - 0.5, y, 0, 0.8); } d.pinnacle(trim, high.plan(c + g, 0.45), 58, 62.6, 0.24, { shaft: 0.3, knobs: 3 }); }
  for (const q of [-SIDE, 0, SIDE]) { const w = q ? 4.85 : 6.65; parapet(high, x(q) - w, x(q) + w, 42.6, 1.3, 0.75); k.lid(stone, box(WEST - 0.4, WEST + 0.6, q - w, q + w), 42.6); d.band(trim, high, x(q) - w, x(q) + w, 65.4, 0.6, 0.6); parapet(high, x(q) - w, x(q) + w, 66.1, 1.3, 0.5); }
  for (const v of [-20, -7.9, 7.9, 20]) pier(mid, x(v), abs(v) > 10 ? 2.7 : 2.5);
}
// The north and south sides of the block, with the same three levels, and its back over the nave.
for (const g of BOTH) {
  const f = along(g, HALF, WEST, EAST), c = f.x(12.9), n = [window(f, c, 5.4, 7, 19.4, 4, { deep: 1.3 }), window(f, c, 5.4, 24.4, 37.6, 4, { deep: 1.3 })];
  k.wall(stone, f, 0, f.long, 0, 66.2, 0, [...n, ...belfry(f, c)]);
  for (const y of [22, 41.8, 66.1]) { d.band(trim, f, c - 4.9, c + 4.9, y, 0.5, 0.55); parapet(f, c - 4.9, c + 4.9, y + 0.1, 1.3, 0.45); }
  strings(f, c - 4.8, c + 4.8, 6, () => 23.4, 40.2, 0.7, { w: 0.15 });
  for (const u of [6.4, 19.6]) pier(f, f.x(u), 2.6, [4.6, 3.4, 2.3]);
}
{
  const f = across(1, EAST, HALF), two = BOTH.map((g) => window(f, f.x(g * 2.6), 2.8, 48, 57, 3));
  k.wall(stone, f, 0, f.long, 0, 66.2, 0, [...belfry(f, f.x(SIDE)), ...two, ...belfry(f, f.x(-SIDE))]);
  d.band(trim, f, 0, f.long, 65.4, 0.6, 0.6); parapet(f, 0, f.long, 66.1, 1.3, 0.4); for (const y of [23, 42.6]) d.band(trim, f, 0, f.long, y, 0.5, 0.4);
  for (const v of [-20, -8.6, 8.6, 20]) pier(f, f.x(v), 2.5, [3.6, 3.1, 2.2], false);
}
k.lid(worn, box(WEST, EAST, -HALF, HALF), 66.3);
// The keeper's house on the platform, where the second tower was never built.
{ const plan = box(6.2, 20.6, -20, -7.6), top = box(11.4, 15.4, -14.8, -12.8); d.prism(stone, null, plan, 66.3, 69.4); d.slopes(lead, plan, 69.4, top, 71.8); k.lid(lead, top, 71.8); }

// The eight-sided tower, with a stair in an open turret at each corner.
const TOWER = [12.4, 14.15], R = 6, corner = R / cos(PI / 8);
for (const f of around(ring(TOWER, corner, 8, 22.5))) {
  const c = f.long / 2;
  k.wall(stone, f, 0, f.long, 66, 103.4, 0, [window(f, c, 2.7, 70.5, 90.6, 3, { deep: 1.1 }), window(f, c, 2.9, 95.6, 101, 3, { deep: 1.1, rise: 2.4 })]);
  d.rib(trim, f, [[c - 1.9, 87.4], ...arch(c, 87.8, 1.75, 4, 8).slice(0, 4), [c, 94]], 0.2, 0, 0.3); d.rib(trim, f, [[c + 1.9, 87.4], ...arch(c, 87.8, 1.75, 4, 8).slice(5).reverse(), [c, 94]], 0.2, 0, 0.3);
  strings(f, 0.2, f.long - 0.2, 4, () => 67.6, 86.5, 0.4, { w: 0.1 }); d.band(trim, f, 0, f.long, 69.6, 0.4, 0.35); d.band(trim, f, 0, f.long, 94.4, 0.4, 0.4); parapet(f, 0, f.long, 94.4, 0.95, 0.3); d.band(trim, f, 0, f.long, 102.6, 0.5, 0.45); parapet(f, 0, f.long, 103, 1.1, 0.35);
  gable(f, c, 1.7, 100, 104.6, 0.3, { w: 0.2, thick: 0.25, knobs: 3 });
}
k.lid(worn, ring(TOWER, corner, 8, 22.5), 103.4);
for (const p of ring(TOWER, corner + 0.2, 8, 22.5)) { k.square(trim, ...p, [[0.4, 66], [0.4, 88], [0.3, 88.3], [0.3, 100]], 22.5); d.pinnacle(trim, p, 100, 107, 0.3, { shaft: 0.4, knobs: 3 }); }
for (const a of [45, 135, 225, 315]) {
  const c = ring(TOWER, 8.35, 1, a)[0], turret = around(ring(c, 1.55, 8, 22.5));
  k.turned(glow, ...c, [[1.15, 66], [1.15, 101.6]], 8);
  // Open stone lattice: shafts at its corners, and rails that climb around it with the stair.
  turret.forEach((f, i) => { k.block(stone, f, -0.12, 0.2, 66, 101.6, -0.2, 0.08); for (let y = 67 + (i % 8) * 0.28; y < 100.6; y += 2.25) k.block(trim, f, 0.15, f.long, y, y + 0.55, -0.12, 0.02); d.band(trim, f, 0, f.long, 101.7, 0.5, 0.35); parapet(f, 0, f.long, 101.9, 1.1, 0.3); for (const y of [80, 94.4]) d.band(trim, f, 0, f.long, y, 0.3, 0.2); });
  k.lid(worn, ring(c, 1.55, 8, 22.5), 102); d.prism(stone, null, box(c[0] - 0.9, c[0] + 0.9, c[1] - 0.9, c[1] + 0.9).map(([p, q]) => [mix(p, TOWER[0], 0.25), mix(q, TOWER[1], 0.25)]), 92.6, 95.2);
}
// The spire: eight stairs of small open turrets that climb to a lantern, a crown and a cross.
{
  const half = [5.4, 4.95, 4.45, 3.9, 3.4, 2.9, 2.45, 2.1], foot = 103.4, tall = 3.12;
  k.turned(glow, ...TOWER, [[4.5, foot], [1, foot + 8 * tall]], 8);
  half.forEach((r, i) => {
    const y = foot + i * tall;
    for (const f of around(ring(TOWER, r * 0.95, 8, 22.5))) { k.block(trim, f, 0, f.long, y + tall - 0.3, y + tall, -0.35, 0); d.rib(stone, f, arch(f.long / 2, y + 0.4, f.long / 2 - 0.1, min(tall - 0.9, f.long * 0.9), 6), 0.14, -0.2, 0.18); }
    for (const [reach, turnBy, w] of [[r, 0, 0.36], [r - 0.1, 9 - i * 0.3, 0.26], [r - 0.1, -9 + i * 0.3, 0.26]]) for (const p of ring(TOWER, reach, 8, 22.5 + turnBy)) k.turned(turnBy ? stone : trim, ...p, [[w * 0.6, y], [w * 0.6, y + tall * 0.95], [w, y + tall], [w, y + tall + 0.3], [w * 0.7, y + tall + 0.35], [0.02, y + tall + 0.75]], 6);
  });
  const y = foot + 8 * tall;
  k.turned(stone, ...TOWER, [[1.75, y], [1.75, y + 0.35], [1.1, y + 0.4], [1.1, 131.6], [1.8, 132], [1.8, 133.4], [1.6, 133.5], [1.1, 133.5], [1.1, 136], [1.3, 136.2], [1.3, 136.6], [0.35, 138.4], [0.4, 139], [0.12, 139.4], [0.1, 141.7]], 8);
  for (const f of around(ring(TOWER, 1.12, 8, 22.5))) for (const [a, b] of [[y + 0.8, 131], [133.9, 135.6]]) k.pane(pane, f, f.long * 0.25, f.long * 0.75, a, b, 0.02);
  for (const p of ring(TOWER, 1.75, 8, 22.5)) d.pinnacle(trim, p, 132.6, 135, 0.14, { shaft: 0.45, knobs: 1 }); for (const p of ring(TOWER, 1.25, 8, 22.5)) d.pinnacle(trim, p, 136, 137.7, 0.11, { shaft: 0.4, knobs: 1 });
  const f = side([TOWER[0], TOWER[1] + 1], [TOWER[0], TOWER[1] - 1]); k.block(trim, f, 0, 2, 140.5, 140.75, -0.12, 0.12); k.block(trim, f, 0.88, 1.12, 139.4, 142, -0.12, 0.12); k.block(trim, f, 0.45, 1.55, 141.2, 141.4, -0.12, 0.12);
}

// The nave: seven bays of tall windows over aisles that have a roof of their own, with flying buttresses.
const EDGES = Array.from({ length: 8 }, (_, i) => 23.3 + i * 8.18), END = EDGES[7];
for (const g of BOTH) {
  const high = along(g, 8.3, EAST, END), low = along(g, 19.3, EAST, END), mids = EDGES.slice(1).map((u) => u - 4.09);
  k.wall(stone, low, 0, low.long, 0, 14.6, 0, mids.map((u) => window(low, low.x(u), 4.8, 4.2, 13.4, 4, { deep: 0.9, rise: 4 }))); d.band(trim, low, 0, low.long, 3.6); d.band(trim, low, 0, low.long, 14.6, 0.5, 0.35); parapet(low, 0, low.long, 14.7, 1.2, 0.2);
  k.wall(stone, high, 0, high.long, 16, 33.4, 0, mids.map((u) => window(high, high.x(u), 5.7, 20.4, 32.3, 4, { deep: 0.8, rise: 5 }))); d.band(trim, high, 0, high.long, 33.2, 0.5, 0.4); parapet(high, 0, high.long, 33.3, 1.2, 0.25);
  d.ridged(lead, EAST, END, min(g * 11.2, g * 19), max(g * 11.2, g * 19), 15.2, 20); d.roof(lead, [EAST, g * 8.3, 17.4], [END, g * 8.3, 17.4], [END, g * 11.4, 16.2], [EAST, g * 11.4, 16.2]);
  for (const u of EDGES.slice(1, 7)) {
    d.buttress(stone, low, low.x(u), 1.5, [[4, 2.1], [10, 1.8], [15.4, 1.5]]); d.prism(stone, trim, box(u - 0.75, u + 0.75, min(g * 18.6, g * 20.6), max(g * 18.6, g * 20.6)), 14, 18.6); d.pinnacle(trim, [u, g * 19.6], 18.6, 25.6, 0.62, { knobs: 4 });
    d.flyer(stone, high, high.x(u), 0.75, [10.4, 18.4], [0, 29.6], 0.9); d.buttress(trim, high, high.x(u), 0.9, [[32.4, 0.5]], 17); d.pinnacle(trim, [u, g * 8.7], 33.4, 37.6, 0.3);
  }
}
d.ridged(lead, EAST, END + 0.4, -8.1, 8.1, 33.8, 42);

// Everything east of the nave is plainer.
/** A wing with a row of windows on each side, `[width, from, to]`, and a roof that slopes in to a ridge. */
function wing(plan, y0, y1, [w, a, b], high, m = lead) {
  for (const f of around(plan)) {
    const n = Math.floor(f.long / (w * 2.1));
    k.wall(stone, f, 0, f.long, y0, y1, 0, n ? Array.from({ length: n }, (_, i) => window(f, ((i + 0.5) * f.long) / n, w, a, b, 2, { deep: 0.5 })) : []);
    d.band(trim, f, 0, f.long, y1 - 0.3, 0.4, 0.3); d.band(trim, f, 0, f.long, y0 + 1.2, 0.3, 0.2);
  }
  const u = plan.map((p) => p[0]), v = plan.map((p) => p[1]), [u0, u1, v0, v1] = [min(...u), max(...u), min(...v), max(...v)], q = min(u1 - u0, v1 - v0) * 0.48;
  d.slopes(m, box(u0 - 0.2, u1 + 0.2, v0 - 0.2, v1 + 0.2), y1, box(u0 + q, u1 - q, v0 + q, v1 - q), high); k.lid(m, box(u0 + q, u1 - q, v0 + q, v1 - q), high);
}
const CROSS = [80.7, 97.5], tile = "brick #8f5442";
// The transept, with round windows at both ends, over two round doorways in the south.
for (const g of BOTH) {
  const f = along(g, 29, ...CROSS), c = f.long / 2, two = [c - 4, c + 4], arched = (x, w, y0, y1) => ({ u0: x - w / 2, u1: x + w / 2, y0, y1, rise: w / 2, arch: true, deep: 1.3, fill: (h, e) => k.pane(y0 ? pane : oak, f, h.u0, h.u1, h.y0, h.y1, e) });
  const doors = (g < 0 ? two : [c]).map((x) => arched(x, 3, 0, 5.6)), lights = two.flatMap((x) => [x - 1.5, x + 1.5]).map((x) => arched(x, 1.7, 9.4, 14.6));
  k.wall(stone, f, 0, f.long, 0, 25.6, 0, [...doors, ...lights]); for (const h of [...doors, ...lights]) d.hood(f, h, trim, 0.3, 0.25);
  for (const x of two) d.rose(f, [x, 19.8], 2.6);
  if (g < 0) { k.hoop(trim, f, [c, 11.8], [[1.25, 0], [1.25, 0.4], [1, 0.4], [1, 0.1]], 20); const dial = circle(c, 11.8, 1, 20); for (let i = 0; i < 20; i++) k.s.tri("paint #2f4a63", f.at(c, 11.8, 0.12), f.at(...dial[i], 0.12), f.at(...dial[i + 1], 0.12)); for (const [a, r] of [[0.9, 0.85], [2.6, 0.55]]) d.rib("gold #c9a24a", f, [[c, 11.8], [c + r * cos(a), 11.8 + r * sin(a)]], 0.12, 0.14, 0.05); }
  for (const y of [7.6, 16.4, 25.2]) d.band(trim, f, 0, f.long, y, 0.4, 0.35);
  parapet(f, 0, f.long, 25.6, 1.3, 0.2);
  for (const x of [0.9, c, f.long - 0.9]) d.buttress(stone, f, x, 1.5, [[9, 1.6], [17, 1.2], [24, 0.8]]); for (const x of [0.6, f.long - 0.6]) d.pinnacle(trim, f.plan(x, -0.3), 25.6, 34, 0.8, { shaft: 0.5, knobs: 4 });
  // Its long sides, between the crossing and each end.
  for (const h of BOTH) { const q = side(...(h * g > 0 ? [[CROSS[h > 0 ? 1 : 0], g * 8], [CROSS[h > 0 ? 1 : 0], g * 29]] : [[CROSS[h > 0 ? 1 : 0], g * 29], [CROSS[h > 0 ? 1 : 0], g * 8]])); k.wall(stone, q, 0, q.long, 0, 25.6, 0, [0.27, 0.73].map((t) => window(q, q.long * t, 2.6, 13, 22.4, 2, { deep: 0.8, rise: 1.3 }))); d.band(trim, q, 0, q.long, 25.2, 0.4, 0.35); d.buttress(stone, q, q.long / 2, 1.4, [[16, 1.4], [23.5, 0.9]]); }
  d.ridged(lead, ...CROSS, min(g * 6, g * 29), max(g * 6, g * 29), 25.8, 31.3, { along: "v" });
}
// The eight-sided tower over the crossing, with its open gallery under small gables.
{
  const at = [89.1, 0], plan = ring(at, 8.1, 8, 22.5);
  for (const f of around(plan)) {
    k.wall(stone, f, 0, f.long, 24, 46, 0, [0.2, 0.5, 0.8].map((t) => window(f, f.long * t, 1.1, 38.6, 44, 1, { deep: 0.9, rise: 0.55 }))); for (const y of [33, 37.6, 45.4]) d.band(trim, f, 0, f.long, y, 0.4, 0.35);
    d.gablet(f, f.long / 2, 4.6, 46, 50.4, trim, 0.1); parapet(f, 0, f.long, 46, 1, 0.3);
  }
  for (const p of plan) d.pinnacle(trim, p, 44, 51.4, 0.4, { shaft: 0.4, knobs: 3 });
  d.slopes(lead, ring(at, 8, 8, 22.5), 46, at, 57); d.pinnacle(trim, at, 56, 60, 0.3);
}
// The choir, the chapels around it, and the open galleries along both sides of the nave.
{
  const f = across(1, 110.1, 8.5); k.wall(stone, f, 0, f.long, 0, 27, 0, [window(f, 8.5, 4.4, 9, 22.5, 3)]); for (const y of [7, 26.4]) d.band(trim, f, 0, f.long, y, 0.5, 0.35);
  for (const g of BOTH) { const q = along(g, 8.5, 97, 110.1); k.wall(stone, q, 0, q.long, 10, 27, 0, [0.3, 0.72].map((t) => window(q, q.long * t, 2.2, 17, 24.6, 2, { rise: 1.1 }))); d.band(trim, q, 0, q.long, 26.4, 0.5, 0.35); d.pinnacle(trim, [109.6, g * 8], 0, 35, 1.5, { shaft: 0.86, knobs: 4 }); }
  d.ridged(lead, 90, 110.3, -8.7, 8.7, 27, 31.6);
}
wing(box(61.2, 80.8, 19.2, 30.2), 0, 14.6, [3, 4.5, 12.4], 21); wing(box(62, 80.2, -27.5, -19.4), 0, 12.6, [2.8, 4, 10.6], 18);
wing(box(97.4, 110.2, 8.5, 18.9), 0, 10, [1.6, 3, 8], 14, tile); wing(box(97.4, 110.2, -20, -8.5), 0, 10, [1.6, 3, 8], 14, tile); wing(box(97.4, 110.2, -41, -29.2), 0, 11, [1.6, 3, 8.6], 13, tile);
wing(box(56.8, 77.4, -37.2, -30.2), 0, 8, [1.6, 2.6, 6.4], 10, tile); wing(box(98.2, 107.8, 24.2, 33.6), 0, 5, [1.3, 1.6, 4], 6.4); wing(box(82.2, 98.8, 30, 37.8), 0, 5, [1.3, 1.6, 4], 6.2); wing(box(53.4, 61, 19.2, 25.8), 0, 4.6, [1.3, 1.6, 3.8], 5.2); wing(box(45.5, 51.7, -23.2, -19.4), 0, 5, [1.3, 1.6, 4], 6);
for (const [a, b] of [[[59, 28], [20.6, 28]], [[80.6, 35.4], [58.6, 35.4]], [[21, -29.8], [57.4, -29.8]], [[56.4, -38.3], [77, -38.3]]]) for (const f of [side(a, b), side(b, a)]) {
  const n = Math.round(f.long / 3), one = f.long / n; k.wall(stone, f, 0, f.long, 0, 5.2, 0.4, Array.from({ length: n }, (_, i) => ({ u0: (i + 0.14) * one, u1: (i + 0.86) * one, y0: 0.9, y1: 4.7, rise: 1.7, arch: true, deep: 0.4, open: true })));
  k.block(trim, f, 0, f.long, 5.2, 5.45, 0, 0.5); parapet(f, 0, f.long, 5.4, 0.8, 0.4); for (let i = 0; i <= n; i++) d.pinnacle(trim, f.plan(i * one, 0.3), 0.9, 7.6, 0.16, { shaft: 0.66, knobs: 2 });
}

k.turn(29.61);
let count = 0; for (const list of k.s.sets.values()) count += list.length / 9;
console.log(`${count} triangles`);
writeFileSync(process.argv[2], k.save());
