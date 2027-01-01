// Basilica of Bom Jesus, Old Goa: a church of bare laterite with a pale stone front of three stories, and the white Professed House around a cloister.
//   node --experimental-strip-types site/scripts/art/panaji-bom-jesus.mjs places/in/panaji
import { box, DARK, disc, goan, LATERITE, LATERITE2, LIME, put, SHUTTER, sides, TRIM } from "./panaji-kit.mjs";

const m = goan(), roof = { wall: LATERITE }, GREY = "ashlar #ab9c7d", GREY2 = "stone #9a8b6e";
const S = 17.3, N = 40, MID = (S + N) / 2, TOP = 17.2, L = [0, 7.3, 12.9, TOP];
/** A block with evenly spaced windows. `rows` lists [foot, width, height, arch]; `skip` names sides without any. */
function wing(b, high, rows, { pitch = 4.6, skip = "", none = "", name = LATERITE, foot = 0 } = {}) {
  const p = box(...b), white = name === LIME;
  sides(p).forEach((f, i) => {
    if (none.includes("senw"[i])) return;
    const holes = [], n = Math.max(1, Math.floor((f.long - 1.2) / pitch)), step = f.long / n;
    if (!skip.includes("senw"[i])) for (const [y, w, h, arch] of rows) for (let j = 0; j < n; j++) holes.push(m.hole(f, -f.long / 2 + step * (j + 0.5), y, w, h, { arch, frame: white ? TRIM : LATERITE2, back: white ? SHUTTER : DARK, deep: white ? 0.25 : 0.35 }));
    m.wall(name, f, -f.long / 2, f.long / 2, foot, high, 0, holes);
    m.cornice(white ? TRIM : LATERITE2, f, -f.long / 2, f.long / 2, high - 0.5, { h: 0.5, out: 0.3 });
  });
}
const ball = (f, u, y, h, d = -0.3) => { const [x, , z] = f.at(u, 0, d); m.ball(GREY2, x, -z, y, h); };

// The front: three bays and three stories of pale gray stone between wide laterite pilasters, then a carved gable between two fans.
{
  const b = box(-4.5, -2.4, S, N), f = sides(b)[3], half = f.long / 2, bays = [-7.35, 0, 7.35], holes = [], pil = [-10.65, -4.05, 4.05, 10.65];
  holes.push(m.hole(f, 0, 0.4, 3, 5.7, { frame: GREY2, line: 0.4, arch: true, back: SHUTTER, deep: 0.8, sill: false }));
  for (const e of [-1, 1]) holes.push(m.hole(f, e * 7.35, 0.4, 2, 3.4, { frame: GREY2, line: 0.3, back: SHUTTER, deep: 0.6, sill: false }));
  for (const u of bays) holes.push(m.hole(f, u, 8.6, 1.8, 2.6, { frame: GREY2, line: 0.25, back: SHUTTER, bars: true, out: 0.18 }));
  m.wall(GREY, f, -half, half, 0, TOP, 0, holes);
  for (const g of sides(b).filter((_, i) => i !== 3)) m.wall(LATERITE, g, -g.long / 2, g.long / 2, 0, TOP, 0);
  m.lid(LATERITE2, b, TOP);
  for (const u of bays) {
    // Columns on tall feet, one on each side of the outer doors and two on each side of the middle one.
    for (const at of u ? [-2.45, 2.45] : [-3.05, -2.15, 2.15, 3.05]) { m.block(GREY2, f, u + at - 0.42, u + at + 0.42, 0, 1.7, 0, 0.85); m.column(GREY2, f, u + at, 1.7, L[1] - 0.72, 0.29, 0.45); }
    // A carved panel over the outer doors, here plain.
    if (u) { m.block(GREY2, f, u - 1.25, u + 1.25, 4.25, 5.9, 0, 0.12); m.hoop(GREY2, f, [u, 5.05], [[0.75, 0.1], [0.7, 0.26], [0.5, 0.26], [0.45, 0.12]], 18); }
    // Thin pilasters on both upper stories, and a hood with a crest over the windows.
    for (const e of [-1, 1]) for (const i of [1, 2]) m.pilaster(GREY2, f, u + e * 2.55, 0.42, L[i], L[i + 1] - 0.7, 0.2);
    m.cornice(GREY2, f, u - 1.35, u + 1.35, 11.4, { h: 0.3, out: 0.35 }); m.slab(GREY2, f, [[u - 0.8, 11.7], [u + 0.8, 11.7], [u + 0.35, 12.05], [u, 12.2], [u - 0.35, 12.05]], 0, 0.15);
    // The round windows of the third story, in carved frames.
    m.slab(GREY2, f, disc(u, 14.75, 1.6, 8), 0, 0.12); m.hoop(GREY2, f, [u, 14.75], [[1.25, 0.1], [1.2, 0.34], [0.9, 0.34], [0.82, 0.14]], 24); m.slab(SHUTTER, f, disc(u, 14.75, 0.84), 0, 0.14);
    for (const q of [-0.28, 0.28]) { m.block(GREY2, f, u + q - 0.04, u + q + 0.04, 13.96, 15.54, 0.1, 0.2); m.block(GREY2, f, u - 0.79, u + 0.79, 14.71 + q, 14.79 + q, 0.1, 0.2); }
  }
  for (let i = 1; i < 4; i++) m.cornice(GREY2, f, -half, half, L[i] - 0.7, { h: 0.75, out: i === 3 ? 0.75 : 0.55 });
  for (const u of pil) for (let i = 0; i < 3; i++) m.pilaster(LATERITE, f, u, 1.35, L[i], L[i + 1] - 0.7, 0.4);
  // The gable, with laterite pilasters that carry on from below, and a low pointed top.
  const y = TOP + 0.05, back = -1.5, c = y + 4.55;
  m.slab(GREY, f, [[-4.7, y], [4.7, y], [4.7, c + 0.65], [-4.7, c + 0.65]], back, 0);
  for (const e of [-1, 1]) { m.pilaster(LATERITE, f, e * 4.05, 1.3, y, c, 0.4); m.pilaster(GREY2, f, e * 2.95, 0.42, y, c, 0.22); m.block(LATERITE, f, ...(e < 0 ? [-4.74, -4.7] : [4.7, 4.74]), y, c, back, 0.02); ball(f, e * 4.2, c + 0.6, 1.15, -0.5); }
  m.cornice(GREY2, f, -4.7, 4.7, c, { h: 0.65, out: 0.45 });
  m.slab(GREY, f, [[-3.6, c + 0.65], [3.6, c + 0.65], [0, c + 1.5]], back, 0.05); for (const e of [-1, 1]) m.s.bar(GREY2, f.at(e * 3.7, c + 0.7, -0.6), f.at(0, c + 1.6, -0.6), 1.7, 0.22);
  ball(f, 0, c + 1.45, 23.9 - c - 1.45, -0.5);
  // The carved panel, here a plain oval in a frame.
  m.block(GREY2, f, -2.4, 2.4, y + 0.3, c - 0.35, 0, 0.1); m.slab(GREY, f, disc(0, y + 2.2, 1.35, 24), 0, 0.2); m.hoop(GREY2, f, [0, y + 2.2], [[1.55, 0.05], [1.5, 0.32], [1.25, 0.32], [1.2, 0.18]], 24); m.hoop(GREY2, f, [0, y + 2.2], [[0.6, 0.18], [0.55, 0.3], [0.02, 0.3]], 16);
  // Quarter fans with ribs between the gable and the corners.
  for (const e of [-1, 1]) {
    const q = (t, r = 1) => [e * (4.7 + 5.5 * r * Math.cos(t)), y + 3.05 * r * Math.sin(t)], arc = Array.from({ length: 13 }, (_, i) => (i / 12) * (Math.PI / 2));
    m.slab(GREY, f, [[e * 4.7, y], ...arc.map((t) => q(t))], back + 0.2, -0.15);
    for (let i = 0; i < 12; i++) m.s.bar(GREY2, f.at(...q(arc[i]), -0.6), f.at(...q(arc[i + 1]), -0.6), 1.3, 0.34);
    for (let i = 1; i < 12; i++) m.s.bar(GREY2, f.at(...q(arc[i], 0.25), -0.15), f.at(...q(arc[i], 0.86), -0.15), 0.2, 0.2);
    m.hoop(GREY2, f, [e * 4.95, y + 0.05], [[0.9, -0.15], [0.85, 0.05], [0.02, 0.05]], 12, e > 0 ? 0 : 0.25, e > 0 ? 0.25 : 0.5);
    ball(f, e * 10.75, y, 1.5, -0.4);
  }
  for (let i = 0; i < 3; i++) m.block(GREY2, f, -half - 0.2, half + 0.2, -0.2, 0.4 - i * 0.13, 0, 1 + i * 0.45);
}

// Nave and transept: three stories as high as the front's, round windows at the top, pilasters that end in stone balls, and a low roof behind the edge.
function high(b, skip, pitch) {
  sides(box(...b)).forEach((f, i) => {
    if (skip.includes("senw"[i])) return;
    const h = f.long / 2, n = Math.max(1, Math.round(f.long / pitch)), w = f.long / n, holes = [];
    for (let j = 0; j < n; j++) holes.push(m.hole(f, -h + w * (j + 0.5), 8.7, 1.4, 2.7, { frame: LATERITE2, bars: true }));
    m.wall(LATERITE, f, -h, h, 0, TOP, 0, holes);
    for (let j = 0; j < n; j++) { const u = -h + w * (j + 0.5); m.hoop(LATERITE2, f, [u, 14.75], [[1.15, 0], [1.1, 0.24], [0.8, 0.24], [0.74, 0.05]], 20); m.slab(DARK, f, disc(u, 14.75, 0.76), 0, 0.05); }
    for (let k = 1; k < 4; k++) m.cornice(LATERITE2, f, -h, h, L[k] - 0.6, { h: 0.6, out: k === 3 ? 0.6 : 0.4 });
    for (let j = 0; j <= n; j++) { const u = Math.max(-h + 0.55, Math.min(h - 0.55, -h + w * j)); for (let k = 0; k < 3; k++) m.pilaster(LATERITE, f, u, 1.1, L[k], L[k + 1] - 0.6, 0.35); ball(f, u, TOP, 1.5, -0.4); }
    m.block(LATERITE2, f, -h, h, TOP, TOP + 0.45, -0.5, -0.1);
  });
}
high([-2.4, 34.1, S, N], "we", 6.1); m.roof([-2.4, 34.1, S + 0.5, N - 0.5], TOP - 0.3, TOP + 3, { ...roof, hips: "", over: 0 });
high([34.1, 44, S, N + 1], "sw", 5.3); m.roof([34.1, 44, S, N + 0.5], TOP - 0.3, TOP + 2.2, { ...roof, run: "y", hips: "", over: 0 });
m.mass(LATERITE, box(34.1, 35, N - 1, N + 1), 0, TOP); wing([34.1, 43.8, N + 1, 47.7], L[2], [[3, 1.5, 2.4], [8.7, 1.4, 2.4]], { pitch: 4.6, skip: "s" }); m.lean([34.1, 43.8, N + 1, 47.7], L[2] - 0.2, L[2] + 2, "s", { ...roof, over: 0 });
{ // The curved gable of the chapel, against the transept.
  const f = sides(box(34.1, 43.8, N + 1, 47.7))[3], h = f.long / 2, arc = Array.from({ length: 9 }, (_, i) => [-h + f.long * (i / 8), L[2] + 3.6 * (1 - Math.cos(((i / 8) * Math.PI) / 2))]); // Seen from the west, the transept is on the right.
  m.slab(LATERITE, f, [[h, L[2] - 0.1], ...arc.slice().reverse(), [-h, L[2] - 0.1]], -0.6, 0); for (let i = 0; i < 8; i++) m.s.bar(LATERITE2, f.at(...arc[i], -0.3), f.at(...arc[i + 1], -0.3), 0.9, 0.3);
  ball(f, -h + 0.5, L[2], 1.5);
}
const WALL = 14.4;
wing([44, 52.4, 21.2, 35.7], WALL - 0.6, [[8.4, 1.5, 2.4]], { pitch: 6, skip: "wes" }); wing([52.4, 59.3, 21.2, 35.7], WALL - 0.6, [[8.4, 1.5, 2.4]], { pitch: 6, skip: "w" }); m.roof([44, 59.3, 21.2, 35.7], WALL - 0.6, WALL + 2.6, { ...roof, hips: "b" });
// Heavy buttresses along the north, each a solid wall with a passage next to the church.
for (const x of [5, 12.4, 19.8, 27.2]) {
  const g = sides(box(x - 1, x + 1, N, N + 8))[1], arch = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8); return [-2 + 1.05 * Math.cos(a), 3 + 1.05 * Math.sin(a)]; }); // Seen from the east, the church is on the left.
  m.slab(LATERITE, g, [[-4, 0], [-3.05, 0], ...arch, [-0.95, 0], [4, 0], [4, 5.2], [3.2, 5.2], [3.2, 7.1], [-1.2, 8.9], [-4, 10.4]], -2, 0);
  m.s.bar(LATERITE2, g.at(3.4, 7.1, -1), g.at(-1.2, 9, -1), 2.3, 0.25); m.s.bar(LATERITE2, g.at(-1.2, 9, -1), g.at(-4, 10.5, -1), 2.3, 0.25);
  for (const f of sides(box(x - 1, x + 1, N + 7.2, N + 8)).slice(1)) m.cornice(LATERITE2, f, -f.long / 2, f.long / 2, 4.8, { h: 0.4, out: 0.25 });
  ball(g, 3.5, 5.2, 1.3, -1);
}
// The bell tower at the back.
wing([45.2, 51.6, 14.7, 21.2], 19, [[14.6, 1.5, 2.9, true]], { pitch: 6 }); m.roof([45.2, 51.6, 14.7, 21.2], 19, 21.2, roof);

// The Professed House, white with red shutters: three stories beside the church's front, as the photo shows, and two around the cloister and to the west.
const PH = 8.6, TALL = 13.4, rows = [[0.9, 1.4, 2.4], [5, 1.3, 2.2]], tall = [[1.2, 1.5, 2.2], [5.6, 1.5, 2.2], [10, 1.5, 2.2]], open = [[0.2, 2.6, 3.2, true], [4.9, 1.3, 2.2]], ro = { wall: LIME, over: 0.7 }, W = { name: LIME };
wing([-4.5, 7, -20.7, S], TALL, tall, { ...W, skip: "n", pitch: 4.2 }); m.roof([-4.5, 7, -20.7, S], TALL, TALL + 3.2, { ...ro, run: "y", hips: "a", over: 0.5 });
wing([7, 29.4, -20.7, -5.7], PH, rows, { ...W, none: "ewn" }); wing([7, 29.4, 8.9, S], PH, open, { ...W, none: "ewn" });
{ const f = sides(box(7, 29.4, -20.7, -5.7))[2]; m.wall(LIME, f, -f.long / 2, f.long / 2, 0, PH, 0, Array.from({ length: 5 }, (_, i) => open.map(([y, w, h, arch]) => m.hole(f, -f.long / 2 + (f.long / 5) * (i + 0.5), y, w, h, { arch, deep: 0.8 }))).flat()); }
m.roof([7, 34, -20.7, -5.7], PH, PH + 3.6, { ...ro, hips: "", over: 0.4 }); m.roof([7, 34, 8.9, S - 0.4], PH, PH + 2.2, { ...ro, hips: "", over: 0.3 });
wing([29.4, 40.1, -20.7, S], PH, rows, { ...W, skip: "n" }); m.roof([29.4, 40.1, -20.7, S], PH, PH + 3.1, { ...ro, run: "y", hips: "a" });
wing([40.1, 55.2, -23.8, 14.7], PH + 0.3, rows, { ...W, skip: "w" }); m.roof([40.1, 55.2, -23.8, 14.7], PH + 0.3, PH + 4, { ...ro, run: "y" });
wing([-24.2, -4.5, -3.2, 17], TALL, tall, { ...W, skip: "e", pitch: 4 }); m.roof([-24.2, 1, -3.2, 17], TALL, TALL + 4.6, { ...ro, hips: "a", over: 0.5 });
wing([-48.5, -24.2, -3.2, 8.7], PH, rows, { ...W, skip: "we" }); m.roof([-54, -24.2, -3.2, 8.7], PH, PH + 3.2, { ...ro, hips: "", over: 0.4 });
wing([-59.9, -48.5, -33.7, 8.7], PH, rows, W); m.roof([-59.9, -48.5, -33.7, 8.7], PH, PH + 3.2, { ...ro, run: "y" });
m.mass(LIME, box(-48.5, -44, -16.6, -11.9), 0, 5.4); m.mass(LIME, box(-48.5, -42.1, -8.6, -3.2), 0, 6.4);
m.lid("stone #8f9566", box(7, 29.4, -5.7, 8.9), 0.35);

m.turn(-16.2);
await put(process.argv[2], m, {
  id: "basilica-of-bom-jesus", deep: 2.2, name: "Basilica of Bom Jesus", building: "r3569663", at: [15.500697, 73.911307],
  notes: "The plan follows OpenStreetMap, whose front is 22.7 m wide, against a published 75 ft (22.9 m). The front is 78.5 ft (23.9 m) high. Its stories, columns, windows, fans and gable, the nave as high as the front, the solid buttresses, the white house beside the front and the colors were compared with one open photo, taken from the northwest in June 2012. The heights of the stories are read from it by eye. The south and east sides, the belfry, the cloister and the west wing are not in the photo and are estimated. The carving is left plain.",
});
