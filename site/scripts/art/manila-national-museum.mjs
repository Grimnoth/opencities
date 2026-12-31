// National Museum of Fine Arts, Manila: the old Legislative Building. Outline, courtyards and 32 m from OpenStreetMap, and the west front compared with an openly licensed photo.
// Run with: node site/scripts/art/manila-national-museum.mjs places/ph/manila
// GLB=/folder saves only the .glb.
import { box, masonry, sides } from "./masonry.mjs";
import { kit, place } from "./manila-kit.mjs";

const WALL = "plaster #e6cfa0", PALE = "plaster #ead9b4", GRAY = "stone #8b9298", PALEGRAY = "stone #aab0b3", GLASS = "glass #343c42", ROOF = "concrete #a9a69e", WHITE = "stone #d5d6d2";
const k = masonry(), { s } = k, q = kit(k);
// The ground floor, the order of columns above it, the gray band over them and the attic.
const BASE = 5, ORDER = 16, BAND = 17.8, TOP = 23;

/** The leafy top of a column or pilaster. */
const capital = (f, u, w, out) => { k.block(GRAY, f, u - w * 0.5, u + w * 0.5, ORDER - 1.5, ORDER - 0.7, 0, out); k.block(GRAY, f, u - w * 0.72, u + w * 0.72, ORDER - 0.7, ORDER, 0, out + 0.2); };
/** One side of a wing. `skip` lists stretches that a portico covers. */
function face(f, { pilasters = true, skip = [], pitch = 4.3 } = {}) {
  const half = f.long / 2, n = Math.max(1, Math.round(f.long / pitch)), step = f.long / n, holes = [], free = (u) => !skip.some(([a, b]) => u > a && u < b), pin = { fill: GLASS, side: PALE };
  for (let i = 0; i < n; i++) {
    const u = -half + step * (i + 0.5); if (!free(u)) continue;
    holes.push(q.hole(f, u, 1.2, 1.6, 2.6, { ...pin, deep: 0.3 }), q.hole(f, u, 6.4, 2, 4.6, { ...pin, trim: PALE, bars: 2, ring: 0.05, deep: 0.35 }), q.hole(f, u, 12, 2, 3, { ...pin, trim: PALE, bars: 2, ring: 0.05, deep: 0.35 }), q.hole(f, u, 19, 1.2, 1.6, { ...pin, deep: 0.3 }));
  }
  k.wall(WALL, f, -half, half, 0, TOP, 0, holes);
  if (pilasters) for (let i = 0; i <= n; i++) { const u = Math.min(half - 0.55, Math.max(-half + 0.55, -half + step * i)); if (!free(u)) continue; k.block(PALE, f, u - 0.55, u + 0.55, BASE, ORDER, 0, 0.35); capital(f, u, 1.1, 0.4); }
}
const bands = (plan) => {
  k.ledge(GRAY, plan, [[0, BASE - 0.35], [0.4, BASE - 0.2], [0.4, BASE], [0, BASE + 0.1]]);
  k.ledge(PALEGRAY, plan, [[0, ORDER], [0.4, ORDER], [0.4, ORDER + 0.9], [0, ORDER + 0.95]]); k.ledge(GRAY, plan, [[0, ORDER + 0.9], [1.1, BAND - 0.5], [1.1, BAND], [0, BAND + 0.1]]);
  k.ledge(GRAY, plan, [[0, 21.9], [0.45, 22.1], [0.45, 22.4], [0, 22.5]]);
};
/** A wing. The sides that touch another wing are drawn too, but nobody sees them. */
const wing = (plan, o = () => ({})) => { for (const f of sides(plan)) face(f, o(f)); bands(plan); k.lid(ROOF, plan, TOP - 0.6); for (const f of sides(plan)) k.block(WALL, f, -f.long / 2, f.long / 2, TOP - 0.6, TOP, -0.5, -0.02); };
const court = () => ({ pilasters: false });
const west = (f) => f.out[0] < -0.9, east = (f) => f.out[0] > 0.9;

// Two wings run along the west and east, joined by three across, with courtyards between them.
wing(box(-26.9, -12, -31, 39), (f) => (west(f) ? { skip: [[f.mid[1] - 14, f.mid[1] + 14]] } : court()));
wing(box(17, 33.5, -31, 39), (f) => (east(f) ? { skip: [[-14 - f.mid[1], 14 - f.mid[1]]] } : court()));
wing(box(-12.5, 17.5, -14.5, 10.8), court);
// The ends stand forward and have round columns.
for (const [a, b] of [[-54, -30.5], [38, 53.6]]) {
  const p = box(-28.5, 34.2, a, b); wing(p, (f) => (f.long > 50 ? {} : { pilasters: false, pitch: 4.4 }));
  for (const f of sides(p)) if (f.long < 50) { const n = 4, step = 3.3; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * step, [x, , z] = f.at(u, 0, 0.75); k.turned(PALE, x, -z, [[0.75, BASE], [0.68, BASE + 0.5], [0.58, ORDER - 1.5]], 14); k.turned(GRAY, x, -z, [[0.6, ORDER - 1.5], [0.95, ORDER - 0.2], [0.95, ORDER]], 10); } k.block(PALE, f, -6.4, 6.4, 0, BASE, 0, 1.6); k.block(PALEGRAY, f, -6.4, 6.4, ORDER, ORDER + 0.9, 0, 1.5); k.block(GRAY, f, -6.7, 6.7, ORDER + 0.9, BAND, 0, 2); }
}
// The higher block at the south end.
{ const p = box(-23.3, 28.7, -48.4, -33.8); for (const f of sides(p)) k.wall(WALL, f, -f.long / 2, f.long / 2, TOP - 0.6, 32, 0, Array.from({ length: Math.round(f.long / 5) }, (_, i, n = Math.round(f.long / 5)) => q.hole(f, (i - (n - 1) / 2) * (f.long / n), 25.4, 1.8, 2.8, { fill: GLASS, side: PALE }))); k.ledge(GRAY, p, [[0, 31], [0.5, 31.3], [0.5, 31.7], [0, 32]]); k.lid(ROOF, p, 32); }

/** The middle of the west or east front: a bay that stands forward, four columns in a deep recess, a porch and a pediment behind the attic. */
function portico(f, porch) {
  // The wall of the bay, 4 m in front of the wing.
  const half = 13, pin = { fill: GLASS, side: PALE };
  const side = [-1, 1].flatMap((e) => [q.hole(f, e * 9.6, 1.2, 1.3, 2.6, pin), q.hole(f, e * 9.6, 6.4, 1.3, 4.6, pin), q.hole(f, e * 9.6, 12, 1.3, 3, pin)]);
  const attic = [-9.6, -5.8, -2, 2, 5.8, 9.6].map((u) => q.hole(f, u, 19, 1.3, 1.6, pin));
  k.wall(WALL, f, -half, half, 0, TOP, 0, [...side, ...attic, { u0: -7.4, u1: 7.4, y0: BASE + 0.8, y1: ORDER, deep: 2.4, side: PALE, fill(h, d) { k.wall(PALE, f, h.u0, h.u1, h.y0, h.y1, d, [-4.6, 0, 4.6].flatMap((u) => [q.hole(f, u, 6.4, 2, 4.6, { ...pin, trim: PALE, bars: 2, ring: 0.05 }), q.hole(f, u, 12, 2, 3, { ...pin, trim: PALE, bars: 2, ring: 0.05 })])); } }]);
  for (const e of [-1, 1]) { k.block(WALL, f, e > 0 ? half - 0.05 : -half, e > 0 ? half : -half + 0.05, 0, TOP, -4.2, 0); k.block(PALE, f, e * 12.2 - 0.8, e * 12.2 + 0.8, 0, TOP - 0.02, 0, 0.35); }
  for (const u of [-6.8, -2.35, 2.35, 6.8]) { const [x, , z] = f.at(u, 0, -0.85); k.turned(PALE, x, -z, [[0.85, BASE + 0.8], [0.8, BASE + 1.3], [0.66, ORDER - 1.6]], 16); k.turned(GRAY, x, -z, [[0.68, ORDER - 1.6], [1.05, ORDER - 0.25], [1.05, ORDER]], 12); }
  for (const [m, y0, y1, d] of [[GRAY, BASE - 0.3, BASE, 0.4], [PALEGRAY, ORDER, ORDER + 0.9, 0.4], [GRAY, ORDER + 0.9, BAND, 1.1], [GRAY, 22, 22.4, 0.5]]) k.block(m, f, -half - 0.3, half + 0.3, y0, y1, -4, d);
  // The entrance: three round arches under a flat roof.
  const arch = (u) => q.hole(f, u, 0, 2.6, 4, { side: PALE, fill: "glass #2b2f31", rise: 1.3, deep: 1.1, trim: PALE, d: porch, ring: 0.3 });
  k.wall(PALE, f, -7.4, 7.4, 0, BASE + 0.9, porch, [-4.4, 0, 4.4].map(arch)); k.block(GRAY, f, -7.8, 7.8, BASE + 0.1, BASE + 0.5, 0, porch + 0.4);
  for (const e of [-1, 1]) k.block(PALE, f, e > 0 ? 7.35 : -7.4, e > 0 ? 7.4 : -7.35, 0, BASE + 0.9, 0, porch);
  s.quad(ROOF, f.at(-7.4, BASE + 0.85, porch), f.at(7.4, BASE + 0.85, porch), f.at(7.4, BASE + 0.85, 0), f.at(-7.4, BASE + 0.85, 0));
  s.quad(ROOF, f.at(-half, TOP, 0), f.at(half, TOP, 0), f.at(half, TOP, -4.2), f.at(-half, TOP, -4.2));
  // The pediment stands back on the roof, with simple figures in it.
  const w = 11.5, lo = 23.6, hi = 29.4;
  k.block(WALL, f, -w + 0.4, w - 0.4, TOP - 0.2, lo, -12, -4); k.slab(PALEGRAY, f, [[-w, lo], [w, lo], [0, hi]], -12, -4);
  k.block(GRAY, f, -w - 0.5, w + 0.5, lo - 0.3, lo + 0.3, -12, -3.2);
  for (const e of [-1, 1]) s.quad(ROOF, ...(e > 0 ? [f.at(w + 0.5, lo + 0.3, -3.2), f.at(w + 0.5, lo + 0.3, -12), f.at(0, hi + 0.5, -12), f.at(0, hi + 0.5, -3.2)] : [f.at(-w - 0.5, lo + 0.3, -12), f.at(-w - 0.5, lo + 0.3, -3.2), f.at(0, hi + 0.5, -3.2), f.at(0, hi + 0.5, -12)]));
  for (const e of [-1, 1]) s.bar(GRAY, f.at(e * (w + 0.3), lo + 0.1, -3.6), f.at(0, hi + 0.2, -3.6), 0.8, 0.6);
  for (const u of [-6.5, -4.6, -2.9, -1.3, 0, 1.3, 2.9, 4.6, 6.5]) { const [x, , z] = f.at(u, 0, -3.8); q.figure(WHITE, x, -z, lo + 0.3, Math.max(1, 3.9 - Math.abs(u) * 0.42), 0.34); }
}
const bay = (x0, x1) => sides(box(x0, x1, -13, 13));
portico(bay(-30, -26).find(west), 3.5);
portico(bay(33, 36.5).find(east), 3.6);
k.turn(-15);

await place(k, {
  id: "national-museum-of-fine-arts", name: "National Museum of Fine Arts", building: "r61326", at: [14.58691, 120.98122], source: "https://www.openstreetmap.org/relation/61326",
  notes: "Outline, courtyards and the 32 m, drawn as the higher block at the south end, are OpenStreetMap's. The west front, its columns, porch, pediment and cream and gray colors follow a photo by Elmer B. Domingo on Wikimedia Commons (CC BY-SA 3.0), used only as a reference for shape and color. The heights of the floors are estimated in proportion. The east front follows a written description of equal pediments. The north and south ends, the courtyards and the sculpture in the pediment, drawn as plain figures, are estimated.",
});
