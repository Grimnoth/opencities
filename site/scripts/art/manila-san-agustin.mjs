// San Agustin Church, Manila: outlines and heights of its parts from OpenStreetMap, and the front, tower, stone and tiles compared with an openly licensed photo.
// Run with: node site/scripts/art/manila-san-agustin.mjs places/ph/manila
// GLB=/folder saves only the .glb.
import { box, grow, lift, masonry, sides } from "./masonry.mjs";
import { kit, place } from "./manila-kit.mjs";

const WALL = "stone #999388", TRIM = "stone #a7a196", DARK = "stone #7d776d", TILE = "tile #c0623f", CAP = "stone #77736b", GLASS = "glass #39403f", DOOR = "paint #6a4a35", GOLD = "stone #cfc4a4";
const k = masonry(), { s } = k, q = kit(k), PIN = { fill: GLASS, side: TRIM, trim: TRIM };
const front = (plan) => sides(plan).find((f) => f.out[0] > 0.9);
const plain = (plan, y0, y1, holes = () => []) => { for (const f of sides(plan)) k.wall(WALL, f, -f.long / 2, f.long / 2, y0, y1, 0, holes(f)); };
const row = (f, pitch, y, wide, tall, rise = 0) => { const n = Math.max(1, Math.floor(f.long / pitch)); return Array.from({ length: n }, (_, i) => q.hole(f, (i - (n - 1) / 2) * (f.long / n), y, wide, tall, { ...PIN, rise })); };

// The long nave under one tiled roof, the crossing with its low dome, and the choir with the two wings beside it.
plain(box(-9.8, 23.5, -16.2, 13.9), 0, 14, (f) => (Math.abs(f.out[1]) > 0.9 ? row(f, 6.4, 8.6, 1.7, 2.4) : []));
q.gable(TILE, WALL, [-9.8, 25, -16.2, 13.9], 14, 20);
plain(box(-27.5, -9.8, -15.8, 14.8), 0, 13.5, (f) => row(f, 6, 7.6, 1.5, 2.4)); q.gable(TILE, WALL, [-27.5, -9.8, -15.8, 14.8], 13.5, 17, "n");
plain(box(-27.5, -9.8, -9.7, 7.4), 13, 15); q.gable(TILE, WALL, [-27.5, -9.8, -9.7, 7.4], 15, 19);
for (const [a, b] of [[-14.2, -9.4], [7.7, 13.1]]) { plain(box(-34.7, -27.5, a, b), 0, 10); s.skin(TILE, [lift(grow(box(-34.7, -27.5, a, b), 0.3), 10), Array(4).fill([-31, 13, -(a + b) / 2])], { cap: false }); }
{
  const end = [[-25, -7.9], [-25, 6.2], [-33.4, 6], [-35.2, 4], [-35.4, -5.2], [-34, -7.4]];
  plain(end, 0, 15, (f) => (f.long > 6 && f.out[0] < -0.5 ? row(f, 5, 8, 1.4, 2.6) : [])); k.ledge(DARK, end, [[0, 14.6], [0.35, 14.8], [0.35, 15.1], [0, 15.2]]);
  k.turned(CAP, -30, -0.9, [[6.2, 15], [6, 16.4], [5, 18.6], [3.2, 20.2], [1.2, 20.9], [0.05, 21]], 20);
}
for (const [x, y, low] of [[-17.7, -8, 14], [-18.3, 5.8, 14], [-18.3, -0.9, 17]]) { k.turned(WALL, x, y, [[1.4, low], [1.4, low + 3.2]], 8); k.turned(CAP, x, y, [[1.55, low + 3.2], [1.3, low + 4.1], [0.7, low + 4.8], [0.05, low + 5 - (low > 15 ? 1 : 0)]], 12); }

// The front: two rows of paired columns, a carved door, windows and a gable with a round window.
{
  const p = box(23, 31.2, -9.1, 5.4), f = front(p), half = f.long / 2;
  for (const g of sides(p)) if (g.out[0] > -0.5) k.wall(WALL, g, -g.long / 2, g.long / 2, 0, 14, 0, g.out[0] > 0.9 ? [
    q.hole(f, 0, 0, 3.6, 5, { fill: DOOR, side: TRIM, trim: TRIM, rise: 1.8, deep: 0.7, ring: 0.45, bars: 1 }),
    q.hole(f, 0, 8.6, 1.9, 2.5, { ...PIN, ring: 0.45, bars: 3 }), ...[-4.55, 4.55].flatMap((u) => [q.hole(f, u, 8.5, 1.15, 2.4, { ...PIN, rise: 0.57, bars: 2 }), q.hole(f, u, 2.4, 0.9, 2.2, { fill: DARK, side: TRIM, trim: TRIM, rise: 0.45, deep: 0.5 })])] : []);
  for (const u of [-1, 1]) { const [x, , z] = f.at(u * 4.55, 0, -0.2); q.figure(GOLD, x, -z, 2.5, 1.7); }
  for (const u of [-6.1, -3.35, 3.35, 6.1]) {
    const [x, , z] = f.at(u, 0, 0.45);
    k.block(TRIM, f, u - 0.6, u + 0.6, 0, 1.1, 0, 1); k.turned(TRIM, x, -z, [[0.46, 1.1], [0.42, 1.5], [0.4, 5.6], [0.52, 5.8], [0.55, 6.1]], 14); k.block(TRIM, f, u - 0.7, u + 0.7, 6.1, 7.3, 0, 1.1); k.block(DARK, f, u - 0.85, u + 0.85, 7, 7.3, 0, 1.25);
    k.block(TRIM, f, u - 0.55, u + 0.55, 7.3, 8, 0, 0.95); k.turned(TRIM, x, -z, [[0.4, 8], [0.36, 8.3], [0.34, 12], [0.42, 12.2], [0.56, 12.9]], 14); k.block(TRIM, f, u - 0.65, u + 0.65, 12.9, 13.6, 0, 1); k.block(DARK, f, u - 0.85, u + 0.85, 13.6, 14, 0, 1.2);
  }
  k.block(TRIM, f, -half, half, 6.2, 6.5, 0, 0.35); k.block(DARK, f, -half, half, 7, 7.3, 0, 0.5); k.block(TRIM, f, -half, half, 12.9, 13.1, 0, 0.3); k.block(DARK, f, -half, half, 13.6, 14, 0, 0.55);
  k.slab(WALL, f, [[-half, 14], [half, 14], [0, 19.6]], -1.2, 0);
  for (const u of [-1, 1]) s.bar(TRIM, f.at(u * (half + 0.2), 14.1, -0.3), f.at(0, 19.8, -0.3), 1.6, 0.55);
  k.hoop(TRIM, f, [0, 15.9], [[1.75, 0], [1.75, 0.22], [1.15, 0.22], [1.15, 0.05]], 28); k.hoop(GLASS, f, [0, 15.9], [[1.15, 0.05], [0, 0.05]], 28);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; s.bar(TRIM, f.at(0.3 * Math.cos(a), 15.9 + 0.3 * Math.sin(a), 0.08), f.at(1.15 * Math.cos(a), 15.9 + 1.15 * Math.sin(a), 0.08), 0.1); }
  const [x, , z] = f.at(0, 0, -0.6); k.square(DARK, x, -z, [[0.95, 19.2], [0.95, 20.2], [0.7, 20.5], [0.5, 21]]); q.cross(DARK, x, -z, 21, 2.3, 0.34);
}
// Two plain blocks beside the front. The left one lost its tower and has a balustrade, the right one carries the tower.
for (const [a, b, u] of [[-16.2, -9.1, 0], [5.4, 13.6, 0.4]]) {
  const p = box(23, 31, a, b);
  plain(p, 0, 14, (f) => (f.out[0] > 0.9 ? [q.hole(f, u, 9, 1.8, 2.3, { ...PIN, fill: a < 0 ? DARK : GLASS, ring: 0.45, bars: 3 })] : [])); k.lid(CAP, p, 14);
  k.ledge(DARK, p, [[0, 13.2], [0.25, 13.4], [0.25, 13.7], [0, 13.9]]);
  if (a > 0) continue;
  for (const f of sides(p)) { const h = f.long / 2; for (const e of [-1, 1]) k.block(WALL, f, Math.min(e * h, e * (h - 1.6)), Math.max(e * h, e * (h - 1.6)), 14, 15.8, -0.7, 0); k.block(TRIM, f, -h + 1.6, h - 1.6, 14, 14.3, -0.5, -0.1); k.block(TRIM, f, -h + 1.6, h - 1.6, 15.4, 15.7, -0.5, -0.1); k.row(GOLD, f, -h + 1.6, h - 1.6, 0.45, 0.22, 14.3, 15.4, -0.4, -0.2); }
}
{
  const stage = (g, y0, y1, bell) => {
    const p = box(23.6 + g, 30.8 - g, 5.9 + g, 13.1 - g);
    for (const f of sides(p)) {
      const h = f.long / 2;
      k.wall(WALL, f, -h, h, y0, y1, 0, [q.hole(f, 0, bell, 1.7, 3, { side: DARK, trim: TRIM, fill: "glass #23282a", rise: 0.85, deep: 1.1, ring: 0.3 })]);
      for (const e of [-1, 1]) k.block(TRIM, f, e * (h - 0.75) - 0.75, e * (h - 0.75) + 0.75, y0, y1 - 0.6, 0, 0.22);
      for (const e of [-1, 1]) k.block(TRIM, f, e * 1.7 - 0.3, e * 1.7 + 0.3, y0, y1 - 0.6, 0, 0.15);
      k.block(GOLD, f, -1, 1, bell, bell + 0.7, -0.5, -0.3);
    }
    k.ledge(DARK, p, [[0, y1 - 0.8], [0.55, y1 - 0.4], [0.55, y1], [0, y1 + 0.1]]); k.lid(CAP, p, y1);
    return p;
  };
  stage(0, 14, 19.6, 15.4); const p = stage(0.35, 19.6, 25.8, 20.6);
  for (const f of sides(p)) { k.hoop(GOLD, f, [0, 24.5], [[0.6, 0.05], [0.6, 0.2], [0, 0.2]], 18); k.slab(WALL, f, [[-3.2, 25.8], [3.2, 25.8], [0, 26.9]], -0.6, 0.4); }
  k.turned(CAP, 27.2, 9.5, [[3.05, 25.8], [2.95, 26.4], [2.4, 27.2], [1.5, 27.8], [0.4, 28], [0.35, 28.3]], 20); q.cross(DARK, 27.2, 9.5, 28.2, 2, 0.14);
}
k.turn(132.8);

await place(k, {
  id: "san-agustin-church", name: "San Agustin Church", building: "w89571506", at: [14.58893, 120.97532], source: "https://www.openstreetmap.org/way/89571506",
  notes: "Outlines and heights of the nave, towers, front and side parts are OpenStreetMap's building parts. The 28 m is the top of the one remaining bell tower, and the thin cross above it is left out of that. The front, the tower, the gray stone and the red roof tiles follow a photo of 2014 by Patrick Roque on Wikimedia Commons (CC BY-SA 3.0), used only as a reference for shape and color. The sides, the back, their windows and the roof slopes there are estimated.",
});
