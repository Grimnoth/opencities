// Se Cathedral, Old Goa: a whitewashed cathedral whose front has one tower left. The other fell in 1776.
//   node --experimental-strip-types site/scripts/art/panaji-se-cathedral.mjs places/in/panaji
import { box, CROSS, DARK, disc, goan, LIME, PAVE, put, SHUTTER, sides, TRIM } from "./panaji-kit.mjs";

const m = goan(), MID = 2.65, FRONT = 42.4;
/** A block with evenly spaced windows. `rows` lists [foot, width, height, arch]; `skip` names sides without any. */
function wing(b, high, rows, { pitch = 6, skip = "", foot = 0, piers = false } = {}) {
  sides(box(...b)).forEach((f, i) => {
    const holes = [], n = Math.max(1, Math.floor((f.long - 1) / pitch)), step = f.long / n, bare = skip.includes("senw"[i]);
    if (!bare) for (const [y, w, h, arch] of rows) for (let j = 0; j < n; j++) holes.push(m.hole(f, -f.long / 2 + step * (j + 0.5), y, w, h, { arch }));
    m.wall(LIME, f, -f.long / 2, f.long / 2, foot, high, 0, holes); m.cornice(TRIM, f, -f.long / 2, f.long / 2, high - 0.5, { h: 0.5, out: 0.3 });
    if (piers && !bare) for (let j = 0; j <= n; j++) m.pilaster(LIME, f, Math.max(-f.long / 2 + 0.5, Math.min(f.long / 2 - 0.5, -f.long / 2 + step * j)), 1, foot, high - 0.5, 0.35);
  });
}

const BROWN = "stone #7d6250", H1 = 9, H2 = 18.6;
const ball = (x, n, y, h) => m.ball(LIME, x, n, y, h);
/** A window or door in brown stone, with a small gable or a round top over it. */
const framed = (f, u, y, w, h, o = {}) => { const top = y + h + 0.35; m.pediment(BROWN, f, u, w + 1.1, top, w * 0.55, 0.35); return m.hole(f, u, y, w, h, { frame: BROWN, line: 0.32, out: 0.18, back: SHUTTER, deep: 0.5, ...o }); };
// The front: three bays, a thin ledge at half its height, balustrades on both corners and a tall middle gable with a niche.
{
  const b = box(39.6, FRONT, MID - 15.2, MID + 15.2), f = sides(b)[1], half = f.long / 2, L = [0, H1, H2], holes = [];
  holes.push(m.hole(f, 0, 1.1, 2.9, 5.2, { arch: true, back: SHUTTER, deep: 0.9, line: 0.4, frame: BROWN, sill: false }));
  for (const e of [-1, 1]) holes.push(m.hole(f, e * 9.6, 1.1, 2.1, 4, { back: SHUTTER, deep: 0.7, line: 0.4, frame: BROWN, sill: false }));
  for (const e of [-1, 0, 1]) holes.push(framed(f, e * 9.6, 9.7, e ? 1.9 : 2.2, e ? 3.6 : 4, { bars: true }));
  m.wall(LIME, f, -half, half, 0, H2, 0, holes); for (const g of sides(b).filter((_, i) => i !== 1)) m.wall(LIME, g, -g.long / 2, g.long / 2, 0, H2, 0); m.lid(LIME, b, H2);
  // The middle door between two pairs of columns, and curved tops with an urn over the outer doors.
  for (const e of [-1, -0.68, 0.68, 1]) { m.block(BROWN, f, e * 3 - 0.5, e * 3 + 0.5, 0, 2, 0, 0.9); m.column(BROWN, f, e * 3, 2, 7.2, 0.3, 0.5); }
  m.block(BROWN, f, -3.7, 3.7, 7.2, 7.8, 0, 0.95); m.pediment(BROWN, f, 0, 5.2, 7.8, 1.3, 0.6);
  for (const e of [-1, 1]) { const u = e * 9.6; m.block(BROWN, f, u - 1.7, u + 1.7, 5.5, 5.8, 0, 0.45); m.slab(BROWN, f, [[u - 1.5, 5.8], [u + 1.5, 5.8], [u + 1.2, 6.6], [u + 0.45, 7.05], [u, 7.5], [u - 0.45, 7.05], [u - 1.2, 6.6]], 0, 0.3); }
  for (const u of [-9.6, 9.6]) { m.hoop(TRIM, f, [u, 16.2], [[0.75, 0], [0.7, 0.14], [0.52, 0.14], [0.48, 0.03]], 18); m.slab(DARK, f, disc(u, 16.2, 0.5), 0, 0.03); }
  m.cornice(TRIM, f, -half, half, H1 - 0.45, { h: 0.45, out: 0.3 }); m.cornice(TRIM, f, -half, half, H2 - 0.85, { h: 0.9, out: 0.75 });
  for (const u of [-14.6, -12.9, -6.4, -4.7, 4.7, 6.4, 12.9, 14.6]) { m.pilaster(LIME, f, u, 1, 0, H1 - 0.45, 0.34); m.pilaster(LIME, f, u, 0.95, H1, H2 - 0.85, 0.3); }
  // The gable.
  const G = 7.2, y = H2 + 0.05, back = -1.6, c = y + 9, niche = framed(f, 0, y + 3.1, 1.5, 3, { arch: true, back: TRIM });
  m.wall(LIME, f, -G, G, y, c, 0, [niche]); m.slab(LIME, f, [[-G, y], [G, y], [G, c], [-G, c]], back, back + 0.2);
  for (const e of [-1, 1]) { const u = e * G, q = [f.at(u, y, 0), f.at(u, y, back), f.at(u, c, back), f.at(u, c, 0)]; m.s.quad(LIME, ...(e > 0 ? q : q.reverse())); }
  for (const u of [-6.5, 6.5]) m.pilaster(TRIM, f, u, 1, y, c - 0.8, 0.32);
  m.hoop(TRIM, f, [0, y + 1.5], [[0.95, 0], [0.9, 0.16], [0.68, 0.16], [0.62, 0.03]], 20); m.slab(DARK, f, disc(0, y + 1.5, 0.65), 0, 0.03);
  m.cornice(TRIM, f, -G, G, c - 0.8, { h: 0.85, out: 0.7 });
  m.slab(LIME, f, [[-6.8, c], [6.8, c], [0, c + 4.1]], back, 0.05); for (const [p, q] of [[[-7.4, c], [0, c + 4.3]], [[0, c + 4.3], [7.4, c]]]) m.s.bar(TRIM, f.at(...p, -0.4), f.at(...q, -0.4), 1.6, 0.45);
  m.hoop(TRIM, f, [0, c + 1.6], [[0.95, 0.05], [0.9, 0.17], [0.75, 0.17], [0.7, 0.05]], 20);
  // Small scrolls beside the gable, then a balustrade and two pointed stones at each corner.
  const curl = Array.from({ length: 9 }, (_, i) => [G + 3.4 * (i / 8), y + 1.6 + 5.2 * (1 - Math.sin(((i / 8) * Math.PI) / 2))]), pt = (u, d = -0.7) => { const [x, , z] = f.at(u, 0, d); return [x, -z]; };
  for (const e of [-1, 1]) {
    m.slab(LIME, f, [[G, y], [G + 3.4, y], ...curl.slice().reverse()].map(([a, h]) => [e * a, h]), back + 0.4, -0.2);
    for (let i = 0; i < 8; i++) m.s.bar(TRIM, f.at(e * curl[i][0], curl[i][1], -0.7), f.at(e * curl[i + 1][0], curl[i + 1][1], -0.7), 1.2, 0.34);
    m.block(LIME, f, ...(e < 0 ? [-half, -G - 3.3] : [G + 3.3, half]), y, y + 0.7, -1, -0.2); m.railing(LIME, f, ...(e < 0 ? [-half + 0.1, -G - 3.3] : [G + 3.3, half - 0.1]), y + 0.7, y + 0.7, { h: 1.3, d: -0.6, pitch: 0.6 });
    for (const u of [half - 0.6, half - 2.4]) m.pinnacle(LIME, ...pt(e * u), y + 1.7, 3.1, 0.42);
    ball(...pt(e * 6.7), c, 2.6);
  }
  { const [x, n] = pt(0, -0.6); m.square(LIME, x, n, [[0.65, c + 3.7], [0.5, c + 5], [0.7, c + 5.1], [0.7, c + 5.3], [0.15, c + 6]]); }
  m.cross(CROSS, f, 0, c + 5.9, 35.05 - c - 5.9, -0.6, 0.16);
  for (let i = 0; i < 5; i++) m.block(PAVE, f, -half + i * 0.2, half - i * 0.2, -0.2, 1 - i * 0.2, 0, 1.6 + i * 0.4);
}

// The south tower: plain below, a tall window above, then arches for the bells and a flat top with a balustrade. And what is left of the north tower.
{
  const x0 = 33.4, x1 = 42.1, y0 = -19.8, y1 = -12, b = box(x0, x1, y0, y1), L = [0, H2, 27.4, 36.2];
  sides(b).forEach((f, i) => {
    const h = f.long / 2, wide = i % 2 === 0, holes = [m.hole(f, 0, 2, 1.1, 2, {}), framed(f, 0, 9.6, 1.2, 2.2, { frame: TRIM }), m.hole(f, 0, H2 + 1.3, 1.6, wide ? 3 : 4.6, { back: SHUTTER, bars: true })];
    if (wide) m.pediment(TRIM, f, 0, 2.6, H2 + 4.6, 0.9, 0.3);
    for (const u of wide ? [-2.1, 0, 2.1] : [0]) holes.push(m.hole(f, u, 28.6, wide ? 1.3 : 1.7, 4.4, { arch: true, deep: 0.9 }));
    m.wall(LIME, f, -h, h, 0, L[3], 0, holes);
    for (const y of L.slice(1)) m.cornice(TRIM, f, -h, h, y - 0.8, { h: 0.85, out: 0.55 });
    for (const e of [-1, 1]) for (const i of [1, 2]) m.pilaster(LIME, f, e * (h - 0.75), 1.1, L[i], L[i + 1] - 0.8, 0.28);
    m.block(LIME, f, -h, h, L[3], L[3] + 0.4, -0.7, -0.1); m.railing(LIME, f, -h + 0.3, h - 0.3, L[3] + 0.4, L[3] + 0.4, { h: 1.15, d: -0.4, pitch: 0.6 }); 
    const [x, , z] = f.at(0, 0, -0.4); ball(x, -z, L[3] + 1.5, 1);
  });
  m.lid(LIME, b, L[3] + 0.05);
  for (const [x, y] of [[x0 + 0.4, y0 + 0.4], [x1 - 0.4, y0 + 0.4], [x1 - 0.4, y1 - 0.4], [x0 + 0.4, y1 - 0.4]]) ball(x, y, L[3] + 1.4, 1.3);
  // Broken walls that fall away from the front.
  wing([32, 41.3, 17.5, 24.9], 10.9, [[4, 1.4, 2.6]], { skip: "sw", pitch: 5 }); { const f = sides(box(32, 41.3, 17.5, 24.9))[1], h = f.long / 2; m.slab("stone #9a9488", f, [[-h, 10.8], [h, 10.8], [h - 0.5, 11.6], [-h + 1.8, 14.2], [-h, 14.6]], -1.4, 0); } m.lean([32, 39.8, 17.5, 24.9], 10.9, 13, "s");
}

// Nave and aisles, the chapels along both sides, transept and chancel.
const A0 = -12.4, A1 = 17.8, N0 = -5.6, N1 = 10.9;
wing([-9, 39.6, A0, A1], 13.2, [[8.6, 2.6, 3.4, true]], { skip: "we", piers: true }); for (const i of [0, 2]) { const f = sides(box(-9, 39.6, A0, A1))[i], h = f.long / 2; m.railing(LIME, f, ...(i ? [-h + 6.4, h] : [-h, h - 6.4]), 13.2, 13.2, { h: 1.3, d: -0.3, pitch: 0.7 }); } m.lean([-9, 39.6, A0, N0], 13.2, 16, "n"); m.lean([-9, 39.6, N1, A1], 13.2, 16, "s");
wing([-9, 39.6, N0, N1], 18.4, [[16.3, 1.3, 1.3]], { skip: "we", foot: 13 }); m.roof([-20, 39.6, N0, N1], 18.4, 22.4, { hips: "" });
wing([-7, 30.4, A1, 27], 7.6, [[3, 1.3, 2.4]], { skip: "s" }); m.lean([-7, 30.4, A1, 27], 7.6, 9.6, "s");
wing([-9, 33.4, -21.6, A0], 7.6, [[3, 1.3, 2.4]], { skip: "ne" }); m.lean([-9, 33.4, -21.6, A0], 7.6, 9.6, "n");
wing([-20, -9, -21.6, A1], 18.4, [[4, 1.4, 2.8], [11.5, 1.5, 3]], { skip: "e", pitch: 7 }); m.roof([-20, -9, -21.6, A1], 18.4, 22, { run: "y", hips: "", over: 0 });
// The transept's ends rise above its roof, with a molding and an urn.
for (const i of [0, 2]) { const f = sides(box(-20, -9, -21.6, A1))[i], h = 5.5; m.slab(LIME, f, [[-h, 18.3], [h, 18.3], [h, 18.9], [0, 22.7], [-h, 18.9]], -0.5, 0.05); for (const e of [-1, 1]) m.s.bar(TRIM, f.at(e * 5.8, 18.9, -0.2), f.at(0, 22.9, -0.2), 0.9, 0.35); const [x, , z] = f.at(0, 0, -0.2); ball(x, -z, 22.7, 1.8); }
wing([-42.8, -20, -6.6, 12.6], 16.8, [[4, 1.4, 2.8], [10.4, 1.5, 3]], { skip: "e", pitch: 7, piers: true }); m.roof([-42.8, -20, -6.6, 12.6], 16.8, 21, { hips: "a" });
wing([-35, -24.6, 12.6, 38], 7.4, [[2.6, 1.3, 2.4]], { skip: "s", pitch: 5 }); m.roof([-35, -24.6, 12.6, 38], 7.4, 10.4, { run: "y", hips: "b" });
wing([-5.6, 14.7, -36.5, -21.6], 7.4, [[2.6, 1.3, 2.4]], { skip: "n", pitch: 5 }); m.roof([-5.6, 14.7, -36.5, -21.6], 7.4, 11, {});

m.turn(18);
await put(process.argv[2], m, {
  id: "se-cathedral", deep: 1.3, name: "Se Cathedral", building: "w201243945", at: [15.503761, 73.912195],
  notes: "The plan follows OpenStreetMap. Goa's government gives the front as 115 ft (35 m) high, used here for the tip of the cross on its gable. The front's ledges, doors, windows, gable and balustrades, the south tower and the colors were compared with one open photo, taken from the southeast. In it the tower stands a little above the gable, so it is drawn 38 m high, which is read by eye and not published. The north and west sides, the nave's windows and the chapels are not clear in the photo and are estimated. The coat of arms and other carving are left out.",
});
