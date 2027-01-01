// Manila Cathedral: outlines and heights of its parts from OpenStreetMap, and the front, the bell tower and the stone compared with an openly licensed photo.
// Run with: node site/scripts/art/manila-cathedral.mjs places/ph/manila
// GLB=/folder saves only the .glb.
import { box, grow, lift, masonry, sides } from "./masonry.mjs";
import { kit, place } from "./manila-kit.mjs";

const STONE = "ashlar #9a9488", TRIM = "stone #aaa498", DARK = "stone #7f7a70", ROOF = "metal #a3b5a9", DOME = "copper #9fbfc0", CAP = "stone #5e5c5f", WHITE = "stone #e6e2d8", GLASS = "glass #39434a", DOOR = "paint #4a3a2f", FLAT = "concrete #a8a59f";
const k = masonry(), { s } = k, q = kit(k), PIN = { fill: GLASS, trim: TRIM, side: TRIM };
const front = (plan) => sides(plan).find((f) => f.out[0] > 0.9);

/** A block with arched windows and a cornice. */
function block(plan, y0, y1, { pitch = 5, y, wide = 1.4, tall = 4, skip = () => false, flat = true, trim = true } = {}) {
  for (const f of sides(plan)) {
    const half = f.long / 2, n = Math.floor(f.long / pitch), holes = [];
    if (y !== undefined && !skip(f)) for (let i = 0; i < n; i++) holes.push(q.hole(f, (i - (n - 1) / 2) * (f.long / n), y, wide, tall, { ...PIN, rise: wide / 2 }));
    k.wall(STONE, f, -half, half, y0, y1, 0, holes);
  }
  if (trim) k.ledge(DARK, plan, [[0, y1 - 0.7], [0.45, y1 - 0.35], [0.45, y1], [0, y1 + 0.02]]);
  if (flat) k.lid(FLAT, plan, y1);
}
const cut = (n, r, x, y, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + (i * 2 * Math.PI) / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });

// Aisles and side chapels, then the nave, transepts and choir rising through them.
block(box(-13, 34, -15, 17), 0, 14, { y: 7.4, tall: 4.2, pitch: 5.6, skip: (f) => f.out[0] > 0.9 });
block(box(-13, 33.6, 17, 26.2), 0, 9, { y: 2.6 }); block(box(24, 33.2, -24.4, -15), 0, 9, { y: 2.6 }); block(box(-13.4, 14, -28.2, -15), 0, 9, { y: 2.6 });
block(box(-44, -13, -13.6, 15.4), 0, 12, { y: 4.5, tall: 4.5 });
block(box(-13, 32, -6.7, 8), 12, 21, { y: 15.6, tall: 3.4, pitch: 5.6, wide: 1.6, flat: false }); q.gable(ROOF, STONE, [-13, 32, -6.7, 8], 21, 25);
block(box(-28.2, -13.2, -14.4, 15.9), 12, 21, { y: 14.5, tall: 4, pitch: 7, wide: 2, flat: false }); q.gable(ROOF, STONE, [-28.2, -13.2, -14.4, 15.9], 21, 25, "n");
{
  const end = [[-28.2, -6.4], [-34.8, -6.3], [-38.1, -6], [-40.5, -4.9], [-42.4, -2.5], [-43.2, 1.2], [-42.3, 4.9], [-40.6, 6.8], [-38.1, 8.1], [-35.7, 8.5], [-28.2, 8.5]].reverse();
  block(end, 12, 21, { y: 15, tall: 4, pitch: 3.2, wide: 1.2, flat: false });
  s.skin(ROOF, [lift(grow(end, 0.4), 20.9), end.map(([x]) => [Math.max(x, -36), 25, -1])], { cap: false });
}
for (const y of [21, -19]) { const p = cut(8, 5.6, -20.7, y, Math.PI / 8); block(p, 0, 18, { y: 13, tall: 3, pitch: 3.4, wide: 1.1, flat: false }); k.turned(ROOF, -20.7, y, [[5.9, 17.9], [0.1, 22]], 8); }

// The main dome on its eight-sided drum.
{
  const X = -20.7, Y = 0.95;
  block(cut(8, 8, X, Y, Math.PI / 8), 21, 33, { y: 26.6, tall: 4, pitch: 5, wide: 1.8 });
  const steps = [[1, 33], [0.99, 34], [0.93, 36.6], [0.8, 39], [0.6, 41], [0.36, 42.4], [0.24, 43]].map(([r, y]) => [r * 7.5, y]);
  k.turned(DOME, X, Y, steps, 24);
  for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; for (let j = 0; j + 1 < steps.length; j++) s.bar(TRIM, ...[steps[j], steps[j + 1]].map(([r, y]) => [X + (r + 0.05) * Math.cos(a), y, -(Y + (r + 0.05) * Math.sin(a))]), 0.35); }
  block(cut(8, 1.7, X, Y, Math.PI / 8), 42.6, 47, { y: 43.6, tall: 2.6, pitch: 1.2, wide: 0.7 });
  k.turned(DOME, X, Y, [[1.7, 47], [1.4, 48], [0.7, 48.8], [0.35, 49], [0.3, 50.2], [0.02, 50.6]], 12); q.cross(CAP, X, Y, 50.2, 2.8, 0.22);
}

// The lower front: three round portals set back in steps, four piers with saints, a row of corbels and a balustrade.
{
  const p = box(34, 37, -16, 17.1), f = front(p), at = (u) => -(f.mid[1] - 0.55) + u, half = f.long / 2;
  const back = (w, tall, sign) => (h, e) => { const c = (h.u0 + h.u1) / 2; k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1, e - 0.02); k.block(DOOR, f, c - w / 2, c + w / 2, 0.4, tall, e, e + 0.06); k.pane(TRIM, f, c - 0.05, c + 0.05, 0.4, tall, e + 0.1); if (sign) k.block(TRIM, f, c - w / 2, c + w / 2, tall + 0.3, tall + 1.6, e, e + 0.12); };
  k.wall(STONE, f, -half, half, 0, 13, 0, [
    q.portal(TRIM, f, at(0), 0, 5.7, [4.6, 3.9, 3.2, 2.5], 0.55, back(3.2, 4.3, true)),
    ...[-10.1, 10.1].map((u) => q.portal(TRIM, f, at(u), 0, 5.6, [2.9, 2.35, 1.8], 0.6, back(2.7, 4.6)))]);
  for (const [u, r] of [[0, 4.6], [-10.1, 2.9], [10.1, 2.9]]) k.hoop(DARK, f, [at(u), 5.7 - (u ? 0.1 : 0)], [[r + 0.55, 0.02], [r + 0.55, 0.22], [r, 0.22], [r, 0]], 28, 0, 0.5);
  for (const g of sides(p)) if (Math.abs(g.out[1]) > 0.9) k.wall(STONE, g, -g.long / 2, g.long / 2, 0, 13, 0);
  for (const u of [-15.4, -6, 6, 15.4]) {
    const c = at(u), w = Math.abs(u) > 10 ? 1.05 : 1.15, [x, , z] = f.at(c, 0, 0.75);
    k.block(TRIM, f, c - w, c + w, 0, 5.3, 0, 1.4); k.block(DARK, f, c - w - 0.15, c + w + 0.15, 5.3, 5.8, 0, 1.6); k.block(STONE, f, c - w * 0.75, c + w * 0.75, 5.8, 11.4, 0, 0.35);
    q.figure(WHITE, x, -z, 5.8, 3.7); k.block(DARK, f, c - w, c + w, 11.4, 14.2, 0, 0.8);
  }
  k.mould(DARK, f, -half, half, [[0, 12.4], [0.8, 12.6], [0.8, 13], [0, 13.05]]);
  k.row(TRIM, f, -half + 1, half - 1, 1.15, 0.34, 11.2, 12.5, 0, 0.45);
  k.block(TRIM, f, -half, half, 13.8, 14.05, -0.1, 0.3); k.block(TRIM, f, -half, half, 13, 13.15, -0.1, 0.3); k.row(TRIM, f, -half, half, 0.42, 0.2, 13.15, 13.8, 0, 0.2);
  k.lid(FLAT, p, 13);
}
// The upper front: a half-round window under an arch, two more saints and a stepped top with a cross.
{
  const p = box(31.8, 34, -6.9, 8), f = front(p), half = f.long / 2;
  for (const g of sides(p)) k.wall(STONE, g, -g.long / 2, g.long / 2, 12.9, 24, 0, g.out[0] > 0.9 ? [q.hole(f, 0, 14, 5, 2.6, { fill: GLASS, trim: TRIM, side: TRIM, rise: 2.5, deep: 0.5, ring: 0.5 })] : []);
  k.hoop(DARK, f, [0, 14], [[5.4, 0.02], [5.4, 0.2], [4.6, 0.2], [4.6, 0.02]], 28, 0, 0.5);
  for (let i = 1; i < 8; i++) { const a = (i * Math.PI) / 8; s.bar(TRIM, f.at(0, 14.1, -0.42), f.at(2.45 * Math.cos(a), 14.1 + 2.45 * Math.sin(a), -0.42), 0.14); }
  k.ledge(DARK, p, [[0, 21], [0.7, 21.5], [0.7, 22], [0, 22.1]]); k.row(TRIM, f, -half + 1.6, half - 1.6, 1.15, 0.32, 19.4, 21, 0, 0.4);
  for (const u of [-1, 1]) { const [x, , z] = f.at(u * (half - 0.9), 0, 0.8); k.block(STONE, f, u * (half - 0.9) - 0.9, u * (half - 0.9) + 0.9, 12.9, 24.4, -1, 0.35); q.figure(WHITE, x, -z, 14.2, 4); k.block(DARK, f, u * (half - 0.9) - 1.1, u * (half - 0.9) + 1.1, 24.4, 24.8, -1.2, 0.5); }
  k.block(STONE, f, -4, 4, 24, 25, -1.6, 0); k.block(DARK, f, -4.2, 4.2, 25, 25.25, -1.7, 0.2); k.block(STONE, f, -2.3, 2.3, 25, 26.6, -1.6, 0.05); k.block(DARK, f, -2.5, 2.5, 26.6, 26.9, -1.7, 0.25);
  k.hoop(WHITE, f, [0, 24.6], [[1.1, 0.06], [1.1, 0.3], [0, 0.3]], 20); k.lid(FLAT, p, 24);
  const [x, , z] = f.at(0, 0, -0.7); q.cross(DARK, x, -z, 26.9, 4.2, 0.5); for (const u of [-1, 1]) { const [a, , b] = f.at(u * 0.9, 0, -0.7); q.figure(WHITE, a, -b, 26.9, 1.8, 0.45); }
}
// The bell tower: a square shaft, an eight-sided bell stage with clocks, a dark dome and a small lantern.
{
  const p = box(14, 24, -24.4, -15), X = 19, Y = -19.7;
  for (const f of sides(p)) {
    const half = f.long / 2, slit = (y) => q.hole(f, 0, y, 0.75, 1.3, { fill: GLASS, trim: WHITE, side: TRIM });
    k.wall(STONE, f, -half, half, 0, 34.6, 0, [slit(17), slit(23), slit(29)]);
    for (const u of [-1, 1]) k.block(TRIM, f, u * (half - 0.9) - 0.9, u * (half - 0.9) + 0.9, 0, 33.4, 0, 0.35);
  }
  k.ledge(DARK, p, [[0, 33.2], [0.5, 33.5], [0.5, 34.4], [1.1, 35], [1.1, 35.6], [0, 36]]); k.lid(FLAT, p, 36);
  const o = cut(8, 4.35, X, Y, Math.PI / 8);
  for (const f of sides(o)) {
    k.wall(STONE, f, -f.long / 2, f.long / 2, 36, 42.4, 0, [q.hole(f, 0, 38, 1.35, 3.4, { trim: TRIM, side: DARK, fill: "glass #20262a", rise: 0.67, deep: 0.8 })]);
    for (const u of [-1, 1]) k.block(DARK, f, u * (f.long / 2 - 0.2) - 0.3, u * (f.long / 2 - 0.2) + 0.3, 36, 42.4, 0, 0.3);
  }
  for (const f of sides(p)) { k.hoop(WHITE, f, [0, 36.9], [[1.15, -1.2], [1.15, 0.3], [0, 0.3]], 20); s.bar(CAP, f.at(0, 36.9, 0.36), f.at(0, 37.75, 0.36), 0.12); s.bar(CAP, f.at(0, 36.9, 0.36), f.at(0.6, 36.7, 0.36), 0.12); }
  k.ledge(DARK, o, [[0, 41.8], [0.6, 42.1], [0.6, 42.6], [0, 42.8]]);
  const steps = [[4.3, 42.7], [4.2, 43.6], [3.7, 45], [2.8, 46.3], [1.9, 47.1], [1.7, 47.2]]; k.turned(CAP, X, Y, steps, 8);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; for (let j = 0; j + 1 < steps.length; j++) s.bar(TRIM, ...[steps[j], steps[j + 1]].map(([r, y]) => [X + (r + 0.05) * Math.cos(a), y, -(Y + (r + 0.05) * Math.sin(a))]), 0.4); }
  k.turned(TRIM, X, Y, [[1.7, 47.1], [1.6, 48], [1.75, 48.1], [1.1, 48.3], [1, 49.3], [1.15, 49.4], [0.3, 50.2], [0.12, 50.4], [0.03, 52]], 8);
}
k.turn(133);

await place(k, {
  id: "manila-cathedral", name: "Manila Cathedral", building: "w331777144", at: [14.59155, 120.97355], source: "https://www.openstreetmap.org/way/331777144",
  notes: "Outlines and heights of the nave, transepts, chapels, dome and bell tower are OpenStreetMap's building parts. Its 53 m for the whole church is drawn as the cross on the dome, above a mapped lantern. The front, the bell tower and the gray stone follow a photo by Diego Delso on Wikimedia Commons (CC BY-SA 4.0), used only as a reference for shape and color. The roof colors are OpenStreetMap's. Windows on the sides and back, the ribs on the main dome and all depths are estimated, and statues are plain figures.",
});
