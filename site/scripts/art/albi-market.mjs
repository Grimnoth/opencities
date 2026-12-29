// The covered market in Albi: a triangle of patterned brick and iron, with tall shuttered arches and a roof in two steps.
//   BY=your-github-username node site/scripts/art/albi-market.mjs FOLDER
// The plan comes from OpenStreetMap, and the heights from IGN's laser scan, LiDAR HD (Licence Ouverte 2.0).
// The arches, patterns and colors are estimated from an open photo of the front on Wikimedia Commons, which SOURCES.md lists. The other two short sides are drawn like it.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { grow, masonry, sides } from "./masonry.mjs";

const folder = process.argv[2], BY = process.env.BY; if (!folder || !BY) { console.error("Name a folder for the model, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/albi", import.meta.url).pathname, k = masonry(), { s } = k;
const BRICK = "brick #b86f4e", PALE = "brick #d8bd8a", STONE = "ashlar #d3c09b", IRON = "metal #7f8d99", LOUVER = "metal #46525a", ROOF = "metal #8b8f90", GLASS = "glass #56636a", CLAY = "plaster #cf8748", DOOR = "metal #3a4247";
const PLAN = [[17, -24.5], [23.5, -18.1], [14.9, 21.5], [4, 24.6], [-23.9, -4.6], [-21.5, -14.1]];
// Heights above the street, which the scan has at 172 m on average.
const BASE = 2.3, SILL = 4.7, EAVE = 8.4, STEP = 10.1, CLEAR = 11.9, PEAK = 16.1, APEX = [0.8, -3.2];
/** Louvers in an opening that `h` describes, on a dark pane. */
const shutters = (h, e, y0, y1, u0, u1, gap) => { k.pane(LOUVER, h.f, h.u0, h.u1, h.y0, h.y1, e); for (let y = y0 + gap; y < y1; y += gap) { const mid = (h.u0 + h.u1) / 2, r = (h.u1 - h.u0) / 2, over = y - (h.y1 - r), half = over > 0 ? Math.sqrt(Math.max(0, r * r - over * over)) : r; if (half > 0.3) k.block(IRON, h.f, mid - half, mid + half, y, y + 0.05, e, e + 0.06); } };
sides(PLAN).forEach((f, i) => {
  const h = f.long / 2;
  k.wall(STONE, f, -h, h, -2, BASE, 0.25); k.mould(STONE, f, -h, h, [[0.25, BASE - 0.25], [0.42, BASE - 0.15], [0.42, BASE], [0, BASE + 0.05]]);
  if (i % 2) { // A long side: a bay of brick and a shuttered arch between iron columns.
    const n = Math.round(f.long / 3.3), wide = (f.long - 1.2) / n, at = (j) => -h + 0.6 + wide * j;
    k.wall(BRICK, f, -h, h, BASE, EAVE, 0, Array.from({ length: n }, (_, j) => ({ f, u0: at(j) + 0.3, u1: at(j + 1) - 0.3, y0: SILL, y1: EAVE - 0.7, deep: 0.3, arch: true, fill: (q, e) => shutters(q, e, SILL, EAVE - 0.7, q.u0, q.u1, 0.4) })));
    for (let j = 0; j <= n; j++) { k.block(IRON, f, at(j) - 0.13, at(j) + 0.13, BASE, EAVE - 0.3, 0, 0.26); k.block(IRON, f, at(j) - 0.22, at(j) + 0.22, SILL + 1.1, SILL + 1.35, 0, 0.36); }
    for (let j = 0; j < n; j++) {
      const m = (at(j) + at(j + 1)) / 2, y = (BASE + SILL) / 2; k.hoop(IRON, f, [m, EAVE - 0.7 - (wide - 0.6) / 2], [[wide / 2 - 0.12, 0], [wide / 2 - 0.12, 0.12], [wide / 2 - 0.3, 0.12]], 14, 0, 0.5);
      // Diamonds of pale brick under each window
      for (const u of [-wide * 0.22, wide * 0.22]) k.slab(PALE, f, [[m + u - 0.55, y], [m + u, y - 0.8], [m + u + 0.55, y], [m + u, y + 0.8]], 0, 0.02);
      k.block("glass #39424a", f, m - 0.45, m + 0.45, 0.5, 1.4, 0.25, 0.27);
    }
    k.block(IRON, f, -h, h, SILL - 0.18, SILL, 0, 0.16); k.block(CLAY, f, -h, h, EAVE - 0.5, EAVE - 0.15, 0, 0.06);
    k.block(IRON, f, -h, h, EAVE - 0.15, EAVE + 0.1, -0.3, 0.5); k.row(IRON, f, -h, h, 0.8, 0.12, EAVE + 0.1, EAVE + 0.4, 0.3, 0.4);
    return;
  }
  // A short side: one great arch between two brick piers, with a curved iron gable over it.
  const r = h - 1.75, y = 7.1, top = y + r;
  k.wall(BRICK, f, -h, h, BASE, y, 0, [{ f, u0: -r, u1: r, y0: 5.1, y1: y, deep: 0.35, fill: (q, e) => { k.pane(LOUVER, f, -r, r, 5.1, y, e); for (let a = 5.4; a < y; a += 0.3) k.block(IRON, f, -r, r, a, a + 0.05, e, e + 0.06); } }]);
  { // The round part over it, as a fan of louvers behind an iron hoop
    const N = 24, fan = (R, d) => Array.from({ length: N + 1 }, (_, j) => { const a = (j / N) * Math.PI; return [R * Math.cos(a), y + R * Math.sin(a)]; });
    k.slab(LOUVER, f, fan(r), -0.5, -0.35); for (let a = y + 0.05; a < top - 0.25; a += 0.3) { const half = Math.sqrt(r * r - (a - y) ** 2) - 0.02; k.block(IRON, f, -half, half, a, a + 0.05, -0.35, -0.29); }
    k.hoop(CLAY, f, [0, y], [[r + 0.75, -0.5], [r + 0.75, 0.1], [r + 0.15, 0.1]], N, 0, 0.5); k.hoop(IRON, f, [0, y], [[r + 0.2, 0], [r + 0.2, 0.24], [r, 0.24], [r, -0.35]], N, 0, 0.5); k.hoop(IRON, f, [0, y], [[r + 1.15, -0.5], [r + 1.15, 0.4], [r + 0.75, 0.4], [r + 0.75, 0.1]], N, 0, 0.5);
    k.block(IRON, f, -1.1, 1.1, top + 0.75, top + 1.7, -0.5, 0.45); k.block(IRON, f, -1.35, 1.35, top + 1.7, top + 1.9, -0.6, 0.6); k.slab(CLAY, f, [[-0.6, top + 0.1], [0.6, top + 0.1], [0.75, top + 1.1], [0, top + 1.5], [-0.75, top + 1.1]], 0.4, 0.55);
  }
  for (const e of [-1, 1]) {
    const c = e * (h - 0.85), a = c - 0.85, b = c + 0.85, high = y + 2.6;
    k.block(BRICK, f, a, b, BASE, high, -0.7, 0.22); for (let q = BASE + 0.5; q < y + 1.2; q += 0.9) k.block(PALE, f, a + 0.02, b - 0.02, q, q + 0.42, 0.2, 0.235);
    for (const u of [a, b]) k.block(IRON, f, u - 0.14, u + 0.14, BASE, high, 0.1, 0.34);
    k.block(CLAY, f, a + 0.3, b - 0.3, high - 0.95, high - 0.35, 0.22, 0.28); k.block(IRON, f, a - 0.2, b + 0.2, high, high + 0.3, -0.85, 0.5);
    const [x, , z] = f.at(c, 0, -0.2); k.turned(IRON, x, -z, [[0.35, high + 0.3], [0.25, high + 0.55], [0.55, high + 0.95], [0.5, high + 1.3], [0.12, high + 1.6], [0, high + 1.8]], 10);
  }
  // Doors at the top of a flight of steps, with brick panels beside them
  k.block(DOOR, f, -1.9, 1.9, BASE, 4.9, 0.02, 0.08); k.block(IRON, f, -r, r, 4.75, 5.2, 0, 0.2); for (const u of [-1, 1]) k.slab(PALE, f, [[u * (r + 1.9) / 2 - 0.6, 3.5], [u * (r + 1.9) / 2, 2.6], [u * (r + 1.9) / 2 + 0.6, 3.5], [u * (r + 1.9) / 2, 4.4]], 0, 0.02);
  for (let j = 0; j < 12; j++) k.block(STONE, f, -2.4, 2.4, -1.5, BASE - (j * BASE) / 12, 0.2 + j * 0.3, 0.5 + j * 0.3);
});
// The low roof all around, the clerestory above it, and the roof that rises to one point.
const at = (plan, y) => plan.map(([x, n]) => [x, y, -n]), INNER = grow(PLAN, -6.2), OVER = grow(PLAN, -5.7);
s.skin(ROOF, [at(PLAN, EAVE), at(INNER, STEP)]);
for (const f of sides(INNER)) { const h = f.long / 2; k.wall(IRON, f, -h, h, STEP - 0.4, CLEAR, 0, h > 1.2 ? [{ f, u0: -h + 0.3, u1: h - 0.3, y0: STEP + 0.35, y1: CLEAR - 0.3, deep: 0.1, fill: (q, e) => { k.pane(GLASS, f, q.u0, q.u1, q.y0, q.y1, e); k.row(IRON, f, q.u0, q.u1, 1.2, 0.1, q.y0, q.y1, e, e + 0.08); } }] : []); }
k.ledge(IRON, OVER, [[-0.6, CLEAR - 0.1], [0, CLEAR], [0, CLEAR + 0.15]]);
OVER.forEach((a, i) => { const b = OVER[(i + 1) % OVER.length]; s.tri(ROOF, [a[0], CLEAR + 0.15, -a[1]], [b[0], CLEAR + 0.15, -b[1]], [APEX[0], PEAK, -APEX[1]]); });

k.turn(0.7256 * (3 - 2.1449));
fs.mkdirSync(folder, { recursive: true }); const file = `${folder}/albi-market.glb`; fs.writeFileSync(file, k.save());
await addLandmark(PLACE, file, { building: "w75161563", name: "Marché couvert", by: BY, at: [43.928997, 2.144910], source: "https://www.openstreetmap.org/way/75161563", license: "ODbL-1.0", credit: "OpenStreetMap contributors",
  notes: "Drawn in code by site/scripts/art/albi-market.mjs. The plan comes from OpenStreetMap, and the heights of its eaves and roofs are measured in the laser scan of IGN, LiDAR HD. The arches, patterns, ornaments and colors are estimated from an open photo of its front. The other two short sides are drawn like it, which is a guess." }, console.log);
