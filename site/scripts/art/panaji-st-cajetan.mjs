// Church of St Cajetan, Old Goa: a domed church of the Theatines, with a columned front, a second story over it and two belfries.
//   node --experimental-strip-types site/scripts/art/panaji-st-cajetan.mjs places/in/panaji
import { box, CROSS, DARK, goan, LIME, PAVE, put, sides, TILE, TRIM, WOOD } from "./panaji-kit.mjs";

const m = goan(), MID = -3.65, GRANITE = "stone #a59d92", C = 1.5;
const wing = (b, high, rows, { pitch = 5, skip = "", foot = 0 } = {}) => sides(box(...b)).forEach((f, i) => {
  const holes = [], n = Math.max(1, Math.floor((f.long - 1) / pitch)), step = f.long / n;
  if (!skip.includes("senw"[i])) for (const [y, w, h, arch] of rows) for (let j = 0; j < n; j++) holes.push(m.hole(f, -f.long / 2 + step * (j + 0.5), y, w, h, { arch }));
  m.wall(LIME, f, -f.long / 2, f.long / 2, foot, high, 0, holes); m.cornice(TRIM, f, -f.long / 2, f.long / 2, high - 0.5, { h: 0.5, out: 0.35 });
});

// The front. Tall columns carry a wide gable over the three middle bays. A second story stands behind it over the whole width, with a belfry at each end.
{
  const b = box(-21.9, -19.4, MID - 14.85, MID + 14.85), f = sides(b)[3], half = f.long / 2, H = 15, TOP = 21, BAY = [-12, -7.6, -3.9, 3.9, 7.6, 12], holes = [], upper = [], RED = "wood #5a2320";
  holes.push(m.hole(f, 0, 0.6, 2.9, 5, { back: RED, sill: false, deep: 0.8, line: 0.35 }));
  for (const u of BAY) {
    if (Math.abs(u) > 7 && Math.abs(u) < 8) holes.push(m.hole(f, u, 0.6, 1.7, 3.4, { arch: true, back: RED, sill: false })); else holes.push(m.hole(f, u, 1.9, 1.2, 2.5, { arch: true, back: TRIM, deep: 0.6 }));
    holes.push(m.hole(f, u, 7, 0.95, 0.95, { arch: true, sill: false, line: 0.18 })); holes.push(m.hole(f, u, 9.7, 1.5, 2.3, { bars: true }));
  }
  holes.push(m.hole(f, 0, 9.7, 2.1, 2.3, { bars: true }));
  for (const u of [-12, 12]) upper.push(m.hole(f, u, H + 1.5, 1.5, 2.4, { bars: true })); for (const u of [-8.2, 8.2]) upper.push(m.hole(f, u, H + 1.6, 1.3, 2.3, { back: LIME, deep: 0.25 })); for (const u of [-4.9, 4.9]) upper.push(m.hole(f, u, H + 3.1, 0.9, 0.9, { arch: true, sill: false, line: 0.18 }));
  m.wall(LIME, f, -half, half, 0, H, 0, holes); m.wall(LIME, f, -half, half, H, TOP, 0, upper);
  for (const g of sides(b).filter((_, i) => i !== 3)) { m.wall(LIME, g, -g.long / 2, g.long / 2, 0, TOP, 0); m.cornice(TRIM, g, -g.long / 2, g.long / 2, TOP - 0.7, { h: 0.7, out: 0.6 }); } m.lid(TRIM, b, TOP);
  for (const u of BAY) { m.railing(LIME, f, u - 1, u + 1, 8.5, 8.5, { d: 0.35, h: 1, ends: false }); m.block(TRIM, f, u - 1.1, u + 1.1, 8.3, 8.55, 0, 0.5); m.pediment(TRIM, f, u, 2.1, 5.1, 0.8, 0.3); }
  m.railing(LIME, f, -1.7, 1.7, 8.5, 8.5, { d: 0.45, h: 1, ends: false }); m.block(TRIM, f, -1.8, 1.8, 8.3, 8.55, 0, 0.6);
  // Four figures stand in the niches.
  for (const u of BAY) if (Math.abs(u) < 7 || Math.abs(u) > 8) m.turned(GRANITE, ...((q) => [q[0], -q[2]])(f.at(u, 0, -0.25)), [[0.32, 1.9], [0.3, 3.1], [0.34, 3.4], [0.14, 3.55], [0.17, 3.8], [0.02, 4]], 8);
  for (const u of [-5.7, -2.4, 2.4, 5.7]) { m.block(LIME, f, u - 0.75, u + 0.75, 0, 0.6, 0, 1.1); m.column(TRIM, f, u, 0.6, H - 1.8, 0.62, 0.35); }
  for (const u of [-14.1, -9.8, 9.8, 14.1]) m.pilaster(TRIM, f, u, 1.2, 0, H - 1.8, 0.4);
  for (const u of [-14.1, -9.8, -6.6, 6.6, 9.8, 14.1]) m.pilaster(TRIM, f, u, 1, H, TOP - 0.7, 0.25);
  m.block(LIME, f, -half, half, H - 1.8, H - 0.8, 0, 0.35); m.cornice(TRIM, f, -half, half, H - 0.8, { h: 0.8, out: 0.8 }); m.block(TRIM, f, -6.7, 6.7, H - 0.8, H, 0, 1.3); m.cornice(TRIM, f, -half, half, TOP - 0.7, { h: 0.7, out: 0.6 });
  m.slab(LIME, f, [[-6.4, H], [6.4, H], [0, H + 3.3]], 0, 0.9); for (const e of [-1, 1]) m.s.bar(TRIM, f.at(e * 6.8, H + 0.05, 0.6), f.at(0, H + 3.5, 0.6), 1.3, 0.4);
  m.pane(DARK, f, -0.5, 0.5, H + 0.7, H + 1.9, 0.92);
  m.railing(LIME, f, -8.8, 8.8, TOP, TOP, { d: -0.2, h: 1.1, pitch: 0.6 });
  for (let i = 0; i < 3; i++) m.block(PAVE, f, -half + 0.5, half - 0.5, -0.2, 0.55 - i * 0.18, 0, 1.6 + i * 0.4);
  for (const e of [-1, 1]) {
    const cy = MID - e * 12, t = box(-21.9, -16.4, cy - 2.75, cy + 2.75), top = 28;
    m.mass(LIME, t, 10.9, TOP + 0.02);
    for (const g of sides(t)) { const h = g.long / 2; m.wall(LIME, g, -h, h, TOP, top, 0, [m.hole(g, 0, TOP + 1.7, 1.9, 3.3, { arch: true })]); for (const u of [-h + 0.6, h - 0.6]) m.pilaster(TRIM, g, u, 0.8, TOP, top - 1.7, 0.2); m.pediment(TRIM, g, 0, 2 * h, top - 1.8, 1.7, 0.4); m.cornice(TRIM, g, -h, h, top - 0.3, { h: 0.45, out: 0.4 }); m.railing(GRANITE, g, -h + 0.2, h - 0.2, top + 0.15, top + 0.15, { d: -0.2, h: 1 }); }
    m.lid(TRIM, t, top + 0.15); m.turned(LIME, -19.15, cy, [[2.1, top + 0.15], [2.1, top + 0.9], ...Array.from({ length: 7 }, (_, i) => { const q = ((i / 6) * Math.PI) / 2.1; return [2 * Math.cos(q), top + 0.9 + 1.9 * Math.sin(q)]; }), [0.25, top + 3.3]], 16);
    for (const [x, y] of [[-21.6, cy - 2.45], [-21.6, cy + 2.45], [-16.7, cy - 2.45], [-16.7, cy + 2.45]]) m.pinnacle(GRANITE, x, y, top + 1.1, 1.5, 0.24);
  }
}

// A cross-shaped church inside a rectangle: the arms are higher than the corners, and the dome stands where they meet.
const S = MID - 14.4, N = MID + 14.4, a = 6.4;
wing([-19.4, 22.1, S, N], 11, [[2.6, 1.4, 2.4], [7, 1.4, 2.2]], { skip: "w" });
wing([-19.4, 22.1, MID - a, MID + a], 14.2, [[11.6, 1.6, 1.8]], { skip: "w", foot: 10.5, pitch: 6 }); m.roof([-19.4, 22.1, MID - a, MID + a], 14.2, 17, { hips: "b" });
wing([C - a, C + a, S, N], 14.2, [[11.6, 1.6, 1.8]], { foot: 10.5 }); m.roof([C - a, C + a, S, N], 14.2, 17, { run: "y", hips: "" });
for (const [x0, x1] of [[-19.4, C - a], [C + a, 22.1]]) { m.lean([x0, x1, S, MID - a], 11, 13, "n"); m.lean([x0, x1, MID + a, N], 11, 13, "s"); }
// The dome.
{
  const r = 6.2, y = 18.2, h = 5.8; m.square(LIME, C, MID, [[6.9, 13.5], [6.9, 16.2]]); m.turned(LIME, C, MID, [[r + 0.2, 16], [r + 0.2, y - 0.5], [r + 0.6, y - 0.35], [r + 0.6, y]], 36);
  m.turned(TILE, C, MID, Array.from({ length: 11 }, (_, i) => { const q = ((i / 10) * Math.PI) / 2.06; return [r * Math.cos(q), y + h * Math.sin(q)]; }), 36);
  m.turned(LIME, C, MID, [[1.1, y + h - 0.35], [1, y + h + 1.5], [1.35, y + h + 1.6], [1.35, y + h + 1.8]], 12); m.turned(TILE, C, MID, [[1.25, y + h + 1.8], [0.95, y + h + 2.4], [0.15, y + h + 2.9]], 12); m.cross(CROSS, sides(box(C - 1, C + 1, MID - 1, MID + 1))[3], 0, y + h + 2.8, 1.4, -1, 0.13);
  for (let i = 0; i < 6; i++) { const q = (i / 6) * 2 * Math.PI; m.square(DARK, C + 1 * Math.cos(q), MID + 1 * Math.sin(q), [[0.17, y + h + 0.2], [0.17, y + h + 1.2]], (q * 180) / Math.PI); }
}
// The passage to the convent on the north.
wing([-21.9, 22.2, N, 18.3], 8.4, [[1.4, 1.3, 2.2], [5, 1.3, 2]], { skip: "s" }); m.lean([-21.9, 22.2, N, 18.3], 8.4, 10.4, "s");

m.turn(15);
await put(process.argv[2], m, {
  id: "st-cajetan", deep: 1.2, name: "Church of St Cajetan", building: "w1467001285", at: [15.505623, 73.915207],
  notes: "The plan follows OpenStreetMap. The front, with its columns, gable, niches, round windows, second story, belfries and colors, was compared with one open photo, taken from the northwest. No published height was found, so all heights are estimated by eye from that photo and the front's width on the map. The statues are rough shapes. The dome, the sides and the back weren't compared with a photo.",
});
