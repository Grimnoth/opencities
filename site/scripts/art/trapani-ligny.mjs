// Torre di Ligny, the square watchtower of 1671 on the last rocks of Trapani: sloping walls with orange corner stones, a rounded band below the parapet, and the round feet of four lost corner turrets:
//   node site/scripts/art/trapani-ligny.mjs .cache/trapani/ligny.glb
// The outline of its top (13.1 m a side) and its height (15.1 m above the sea, 11.2 m above the forecourt) are from the Regione Siciliana's 1:10,000 survey of 2012-2013 (CC BY 4.0) and OpenStreetMap's w560977864.
// From openly licensed photos, listed in places/it/trapani/SOURCES.md: the slope of the walls, the band, the feet of the turrets, the front with its door, window, coats of arms and the box over the door. The northeast side has two windows, one over the other, and the two sides toward the sea are drawn like it.
import { DARK, arch, stones } from "./trapani-stone.mjs";

const { PI, cos, sin, atan2 } = Math;
const HOME = [38.019616, 12.496927], TOP = 6.55, FOOT = 7.55, CORDON = 10.6, SLOPE = (FOOT - TOP) / CORDON, MID = [0.83, 0.64];
const PALE = "ashlar #d3c4a0", ORANGE = "ashlar #c79a5e", WHITE = "ashlar #ded5c1", LIGHT = ["stone #dfd5c0", "stone #cfc2a8", "stone #e6dfcf", "stone #c7b99d"], SAND = ["stone #c9b68f", "stone #d8c8a6", "stone #bda981"], TRIM = "stone #d2c19b", FLOOR = "stone #b7a684", WOOD = "paint #7a5140", GLASS = "glass #3b4347", CARVED = "stone #e3dccb";
const k = stones(9), { s, at, random } = k;

/** The front looks down the road to the town, southeast. Each side is seen from outside, with x from its middle. */
const FRONT = atan2(-0.48 + 8.51, 9.99 + 0.34);
const side = (i) => { const a = FRONT + (i * PI) / 2, u = [cos(a), sin(a)], o = [sin(a), -cos(a)]; return { p: (x, y, z = 0) => { const d = FOOT - SLOPE * Math.min(y, CORDON) + z; return at(MID[0] + u[0] * x + o[0] * d, MID[1] + u[1] * x + o[1] * d, y); } }; };
const wide = (y) => FOOT - SLOPE * Math.min(y, CORDON), box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const PANEL = 4.3;

for (let i = 0; i < 4; i++) {
  const f = side(i), front = i === 0, holes = front ? [box(-0.5, 0.5, 0, 2.2), arch(0, 0.65, 4.55, 6.75, { n: 6 })] : [box(-0.1, 1.05, 5.6, 7.2), box(0, 0.95, 3.5, 4.5)];
  // Corner piers of pale and orange blocks, and a panel of worn white stone between them.
  for (const q of [-1, 1]) {
    const n = 20;
    for (let j = 0; j < n; j++) {
      const y0 = (j * CORDON) / n, y1 = ((j + 1) * CORDON) / n;
      const cuts = [PANEL, PANEL + 0.8 + random() * 0.6, wide(y0)];
      for (let c = 0; c < 2; c++) { const a0 = cuts[c], b0 = cuts[c + 1], b1 = c ? wide(y1) : b0, m = random() < (c ? 0.45 : 0.3) ? ORANGE : PALE; const pts = [[a0, y0], [b0, y0], [b1, y1], [a0, y1]].map(([v, y]) => f.p(q * v, y)); s.quad(m, ...(q > 0 ? pts : pts.reverse())); }
    }
  }
  k.sheet(front ? WHITE : PALE, f, box(-PANEL, PANEL, 0, CORDON), holes, -0.06);
  for (const q of [-1, 1]) { const e = [f.p(q * PANEL, 0, -0.06), f.p(q * PANEL, 0), f.p(q * PANEL, CORDON), f.p(q * PANEL, CORDON, -0.06)]; s.quad(PALE, ...(q > 0 ? e : e.reverse())); }
  k.rubble(front ? LIGHT : SAND, f, -PANEL + 0.1, PANEL - 0.1, 0.3, 9.4, { each: 0.62, share: front ? 0.75 : 0.6, z: -0.06, clear: (x, y) => (front ? (Math.abs(x) < 1.05 && y < 2.6) || (Math.abs(x) < 1.1 && y > 4.2 && y < 7.1) || (Math.abs(x) < 2.2 && y > 7.2) : x > -0.6 && x < 1.5 && y > 3.1 && y < 7.6) });
  for (const h of holes) k.reveal(TRIM, f, h, -0.75, -0.06);
  if (front) {
    k.sheet(WOOD, f, holes[0], [], -0.35); for (let x = -0.4; x < 0.45; x += 0.2) k.block(WOOD, f, x - 0.08, x + 0.08, 0, 2.15, -0.35, -0.31);
    k.sheet(GLASS, f, holes[1], [], -0.4);
    // The stones around the window, and the marble arms above it: an eagle over a tablet between two shields.
    for (const q of [-1, 1]) k.block(TRIM, f, q * 0.87 - 0.2, q * 0.87 + 0.2, 4.5, 6.4, -0.06, 0.02);
    k.block(TRIM, f, -1.05, 1.05, 4.25, 4.5, -0.06, 0.08);
    k.slab(CARVED, f, box(-0.7, 0.7, 7.35, 7.95), -0.06, 0.08);
    for (const q of [-1, 1]) { k.slab(CARVED, f, k0(q * 1.25, 7.7), -0.06, 0.1); k.slab(CARVED, f, [[q * 0.12, 8.65], [q * 0.9, 9.15], [q * 0.75, 8.75], [q * 0.2, 8.4]], -0.06, 0.12); }
    k.slab(CARVED, f, [[-0.28, 8.1], [0.28, 8.1], [0.3, 8.7], [0, 9.05], [-0.3, 8.7]], -0.06, 0.18);
    for (const q of [-1, 1]) k.block(CARVED, f, q * 1.05 - 0.22, q * 1.05 + 0.22, 1.7, 2, -0.06, 0.02);
    // The box over the door, on two brackets.
    for (const q of [-1, 1]) k.block(TRIM, f, q * 0.82 - 0.13, q * 0.82 + 0.13, 9.55, 10.85, -0.1, 0.75);
    k.block(PALE, f, -0.95, 0.95, 10.85, 11.95, -0.3, 0.8); k.block(TRIM, f, -1.02, 1.02, 11.95, 12.12, -0.35, 0.87);
  } else { for (const h of holes) k.sheet(DARK, f, h, [], -0.7); }
  // The rounded band, and the parapet over it. The parapet rises a little toward the corners.
  const ring = [[-0.06, -0.2], [0.16, -0.16], [0.24, 0], [0.16, 0.16], [-0.06, 0.2]];
  for (let j = 0; j < 4; j++) { const [[z0, a], [z1, b]] = [ring[j], ring[j + 1]], e0 = TOP + Math.max(z0, 0), e1 = TOP + Math.max(z1, 0); s.quad(TRIM, f.p(-e0, CORDON + a, z0), f.p(e0, CORDON + a, z0), f.p(e1, CORDON + b, z1), f.p(-e1, CORDON + b, z1)); }
  const line = [[-TOP, 11.55], [-TOP + 1, 11.5], [-TOP + 1.9, 11.2], [TOP - 1.9, 11.2], [TOP - 1, 11.5], [TOP, 11.55]];
  k.sheet(PALE, f, [[-TOP, CORDON], [TOP, CORDON], ...[...line].reverse()]);
  const T = 0.8, inner = line.map(([x, y]) => [Math.max(-TOP + T, Math.min(TOP - T, x)), y]);
  k.sheet(PALE, { p: (x, y, z) => f.p(-x, y, z) }, [[-TOP + T, 10.2], [TOP - T, 10.2], ...inner.map(([x, y]) => [-x, y])], [], -T);
  for (let j = 0; j < 5; j++) s.quad(TRIM, f.p(line[j][0], line[j][1]), f.p(line[j + 1][0], line[j + 1][1]), f.p(inner[j + 1][0], inner[j + 1][1], -T), f.p(inner[j][0], inner[j][1], -T));
  // The foot of a lost turret, in stepped rings that end in a point.
  const c = f.p(TOP, CORDON), low = [[8.55, 0.02], [8.7, 0.16], [8.95, 0.3], [8.97, 0.42], [9.3, 0.52], [9.32, 0.66], [9.65, 0.74], [9.67, 0.88], [10.05, 0.95], [10.07, 1.06], [10.45, 1.08], [10.62, 1.2], [10.8, 1.2], [10.92, 1.08]];
  k.turned(TRIM, [c[0], -c[2]], low, 18); k.lid(FLOOR, Array.from({ length: 18 }, (_, j) => [c[0] + 1.08 * cos((j / 9) * PI), -c[2] + 1.08 * sin((j / 9) * PI)]), 10.92);
}
/** The outline of a carved shield. */
function k0(x, y) { return Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * PI, r = i % 2 ? 0.52 : 0.4; return [x + r * cos(a), y + r * sin(a)]; }); }
// The gun platform on its roof.
{ const q = side(0), r = TOP - 0.8; s.quad(FLOOR, q.p(-r, 10.2, -0.8), q.p(r, 10.2, -0.8), q.p(r, 10.2, -0.8 - 2 * r), q.p(-r, 10.2, -0.8 - 2 * r)); }

k.save(process.argv[2], ".cache/trapani/ligny.glb");
console.log(`Place it at "${HOME.join(", ")}".`);
