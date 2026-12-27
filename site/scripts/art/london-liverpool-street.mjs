// Draws Liverpool Street station: the Victorian train shed of 1875 with its iron columns, trusses and crossing roof. The parts from 1985 to 1992 are plain shapes.
//   node site/scripts/art/london-liverpool-street.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scan. The ironwork is estimated. See SOURCES.md in the place's folder.
import { M, bays, box, landmark, mix, side } from "./london-kit.mjs";
import { pave } from "./london-floors.mjs";

// The real platforms lie about 3 meters below the street, but the map's ground can't dip that much, so the floor is a little higher here.
const ZERO = 10.84, LOW = 9.5, TRACK = 12.7, DECK = 13.6;
const PLACE = { at: [51.518614, -0.081496], turn: 71, zero: ZERO }, PLATFORMS = [[43.2, 50], [27, 33], [12, 20], [-4.8, 3.6], [-24, -14], [-37, -33], [-43, -40]]; // The platforms, from one side to the other.
const B = { ...M, iron: "metal #d9d4c4", dark: "metal #4a5660", roof: "metal #7d868a", glass: "glass #414c54", sky: "metal #b3b1a8", floor: "lamp #cfc6b3", bed: "stone #6e6a64", brick: "brick #b39a6c", red: "brick #9c5a45", trim: "stone #d6cbb0", rail: "metal #55504b", plain: "brick #b5a27c" };
const { sqrt, max, min, abs, cos, sin, PI } = Math;
const WEST = 50.2, EAST = -46, NORTH = 113.6, OLD = -14.9, SOUTH = -106.5, BAY = (NORTH - OLD) / 14; // The old shed runs from OLD to NORTH.
const NAVES = [19.6, -15.4], HALF = 11.2, CROSS = [-5.6, -87.2], ARM = 9.3, COLUMNS = [36.6, 2.1, -32.2]; // Ridges of the two halls and of the two roofs across them.
const LINE = [[0, 33.2], [3, 31.9], [6, 30.6], [9.3, 29.3], [11.2, 28.3]], up = (t) => { const i = LINE.findIndex((p, j) => j && t <= p[0] + 1e-6), [a, b] = [LINE[i - 1], LINE[i]]; return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0])); };

await landmark((d) => {
  const { k } = d;
  /** A piece of roof, seen from above and from below. */
  const skin = (m, ...p) => { d.roof(m, ...p); d.face(m === B.sky ? B.sky : B.iron, [0, -1, 0], ...p.map(([u, v, z]) => [u, z - 0.1, -v])); };

  const under = (m, u0, u1, v0, v1, z) => d.face(m, [0, -1, 0], [u0, z, -v0], [u1, z, -v0], [u1, z, -v1], [u0, z, -v1]), light = (u0, u1, v0, v1, z) => { d.box(B.lamp, u0, u1, v0, v1, z, z + 0.2); under(B.lamp, u0, u1, v0, v1, z); };
  /** The flat top of a wall. */
  const cap = (a, b, w, z) => { const f = side(a, b); d.roof(B.trim, ...[[0, -w], [f.long, -w], [f.long, w], [0, w]].map(([u, e]) => [...f.plan(u, e), z])); };

  // ---------- Roofs ----------
  for (const c of NAVES) for (const g of [-1, 1]) for (let i = 0; i < 4; i++) { // The two halls. Each strip stops where a roof across it is higher.
    const [[s, y], [t, z]] = [LINE[i], LINE[i + 1]], a = min(s, ARM), b = min(t, ARM), m = i < 2 ? B.sky : B.roof;
    for (const [u0, u1, w0, w1] of [[SOUTH + 6, CROSS[1], 0, -1], [CROSS[1], CROSS[0], 1, -1], [CROSS[0], NORTH, 1, 0]]) skin(m, [u0 + w0 * a, c + g * s, y], [u1 + w1 * a, c + g * s, y], [u1 + w1 * b, c + g * t, z], [u0 + w0 * b, c + g * t, z]);
  }
  const LOWS = [[NAVES[0] + HALF, WEST], [NAVES[1] + HALF, NAVES[0] - HALF], [EAST, NAVES[1] - HALF]]; // The low roofs beside the halls.
  for (const c of CROSS) for (const g of [-1, 1]) for (let i = 0; i < 3; i++) { const [[s, y], [t, z]] = [LINE[i], LINE[i + 1]], m = i < 2 ? B.sky : B.roof; const ends = [[NAVES[0], WEST, 1, 0], [NAVES[1], NAVES[0], 1, -1], [c === CROSS[1] ? -66 : EAST, NAVES[1], 0, -1]]; for (const [v0, v1, w0, w1] of ends) skin(m, [c + g * s, v0 + w0 * s, y], [c + g * s, v1 + w1 * s, y], [c + g * t, v1 + w1 * t, z], [c + g * t, v0 + w0 * t, z]); }
  const ridges = (u0, u1, v0, v1, n) => { const w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const a = u0 + i * w, m = a + w / 2, b = a + w; skin(B.sky, [a, v0, 27.4], [m, v0, 25.4], [m, v1, 25.4], [a, v1, 27.4]); skin(B.sky, [m, v0, 25.4], [b, v0, 27.4], [b, v1, 27.4], [m, v1, 25.4]); d.bar(B.roof, [m, v0, 25.45], [m, v1, 25.45], 0.3, 0.15); d.bar(B.iron, [a, v0, 27.45], [a, v1, 27.45], 0.12); if (u0 > OLD) for (let v = v0 + 1.5; v < v1; v += 3) { d.bar(B.iron, [a, v, 27.44], [m, v, 25.44], 0.05); d.bar(B.iron, [m, v, 25.44], [b, v, 27.44], 0.05); } } };
  for (const [a, b] of LOWS) { ridges(CROSS[0] + ARM, NORTH, a, b, 12); ridges(CROSS[1] + ARM, CROSS[0] - ARM, a, b, 7); ridges(SOUTH, CROSS[1] - ARM, a, b, 1); }
  for (const [a, b] of [[SOUTH, CROSS[1] - ARM], [CROSS[1] + ARM, -75]]) skin(B.roof, [a, -66, 26.6], [b, -66, 26.6], [b, EAST, 26.6], [a, EAST, 26.6]);
  // Upright strips between the high and the low roofs.
  const strip = (a, b, y) => { for (const f of [side(a, b), side(b, a)]) { k.pane(B.glass, f, 0, f.long, 25.3, y, 0.05); k.block(B.iron, f, 0, f.long, 25, 25.4, 0, 0.12); } };
  for (const c of NAVES) for (const g of [-1, 1]) for (const [a, b] of [[CROSS[0] + ARM, NORTH], [CROSS[1] + ARM, CROSS[0] - ARM], [SOUTH + 6, CROSS[1] - ARM]]) strip([a, c + g * HALF], [b, c + g * HALF], 28.3); for (const c of CROSS) for (const g of [-1, 1]) for (const [a, b] of c === CROSS[1] ? [...LOWS, [-66, EAST]] : LOWS) strip([c + g * ARM, a], [c + g * ARM, b], 29.3);
  // Bars over the glass, ridges and gutters.
  for (const c of NAVES) { for (let j = 0; j < 14 * 3; j++) { const u = OLD + ((j + 0.5) / 3) * BAY; if (abs(u - CROSS[0]) < ARM + 0.5) continue; for (const g of [-1, 1]) d.bar(B.iron, [u, c, 33.24], [u, c + g * 6, 30.64], 0.06); } d.bar(B.roof, [SOUTH + 6, c, 33.3], [NORTH, c, 33.3], 0.35, 0.25); for (const g of [-1, 1]) d.bar(B.roof, [CROSS[0] + ARM, c + g * 6, 30.66], [NORTH, c + g * 6, 30.66], 0.12); } for (const c of CROSS) d.bar(B.roof, [c, c === CROSS[1] ? -66 : EAST, 33.3], [c, WEST, 33.3], 0.35, 0.25);

  // ---------- The Victorian ironwork: columns with leafy heads, curved girders and trusses ----------
  const post = (u, v, top) => { k.turned(B.dark, u, v, [[0.52, TRACK], [0.52, DECK + 0.5], [0.4, DECK + 0.7], [0.4, 15.1], [0.32, 15.2]], 10); k.turned(B.iron, u, v, [[0.3, 15.2], [0.26, 20.4], [0.36, 20.5], [0.28, 20.7], [0.34, 21.1], [0.62, 21.8], [0.62, 22], [0.27, 22.05], [0.25, top]], 10); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; d.bar(B.iron, [u + 0.3 * cos(a), v + 0.3 * sin(a), 20.9], [u + 0.66 * cos(a), v + 0.66 * sin(a), 21.75], 0.09); } };
  /** Iron lace between a curve and a beam: the curve, two chords, a zigzag and rings in the corners. */
  const lace = (f, a, b, foot, crown, beam, n, { ring = 0.7, r = 0.1 } = {}) => { const c = (a + b) / 2, h = (b - a) / 2, y = (u) => foot + (crown - foot) * sqrt(max(0, 1 - ((u - c) / h) ** 2)) ** 1.15, p = (u, z) => { const [x, v] = f.plan(u, 0); return [x, v, z]; }; for (let i = 0; i < n; i++) { const s = mix(a, b, i / n), t = mix(a, b, (i + 1) / n), z = (u) => (typeof beam === "number" ? beam : beam(u)); d.bar(B.iron, p(s, y(s)), p(t, y(t)), r, r * 1.6); d.bar(B.iron, p(s, z(s)), p(t, z(t)), r, r * 1.6); d.bar(B.iron, i % 2 ? p(s, y(s)) : p(s, z(s)), i % 2 ? p(t, z(t)) : p(t, y(t)), r * 0.55); } for (const g of [-1, 1]) { const u = c + g * (h - ring - 0.35), z = (typeof beam === "number" ? beam : beam(u)) - ring - 0.25; for (const q of [f, side(f.plan(f.long), f.plan(0))]) k.hoop(B.iron, q, [q === f ? u : f.long - u, z], [[ring, -0.04], [ring, 0.08], [ring - 0.13, 0.08], [ring - 0.13, -0.04]], 12); } };
  for (let j = 0; j <= 14; j++) {
    const u = min(NORTH - 0.5, OLD + j * BAY), mid = abs(u - CROSS[0]) < ARM - 1; for (const v of [...COLUMNS.flatMap((v, i) => (i === 1 ? [v - 0.65, v + 0.65] : [v]))]) post(u, v, 26.6); if (!mid) for (const c of NAVES) { const [a, b] = c > 0 ? [COLUMNS[1] + 0.65, COLUMNS[0]] : [COLUMNS[2], COLUMNS[1] - 0.65], f = side([u, a], [u, b]); lace(f, 0, f.long, 21.6, 29.4, (s) => { const t = abs(a + s - c); return t < HALF ? up(t) - 0.35 : 27.2; }, 18, { ring: 1.2, r: 0.12 }); d.bar(B.iron, [u, c, 29.4], [u, c, 32.8], 0.08); }
    for (const [a, b] of [[COLUMNS[0], WEST - 0.4], [EAST + 0.4, COLUMNS[2]]]) { const f = side([u, a], [u, b]); lace(f, 0, f.long, 21.8, 24.6, 25.2, 8); }
    if (j < 14) { const w = min(NORTH - 0.5, u + BAY); for (const v of COLUMNS) { const f = side([u, v], [w, v]); lace(f, 0.3, f.long - 0.3, 21.8, 24.3, 25.1, 8); } }
  }
  // The crossing: two larger trusses on each side of it.
  for (const g of [-1, 1]) for (const v of [30, 9, -5, -26]) { const f = side([CROSS[0] - ARM, v], [CROSS[0] + ARM, v]); lace(f, 0, f.long, 22, 29.5, (s) => up(abs(s - ARM)) - 0.3, 10, { ring: 0.9 }); if (g > 0) break; }

  cap([OLD, WEST - 0.25], [NORTH, WEST - 0.25], 0.3, 27.62); cap([OLD, EAST - 0.3], [NORTH, EAST - 0.3], 0.35, 27.64); under(B.iron, NORTH - 0.2, NORTH + 0.25, EAST, WEST, 24.8);

  // ---------- Glass ends of the halls, over the tracks ----------
  for (const c of NAVES) { const f = side([NORTH, c - 16], [NORTH, c + 16]), h = 16, shape = [[h - HALF, 25.2], [h + HALF, 25.2], [h + HALF, 28.3], [h + ARM, 29.3], [h, 33.2], [h - ARM, 29.3], [h - HALF, 28.3]]; for (const w of [f, side(f.plan(f.long, -0.1), f.plan(0, -0.1))]) k.slab(B.glass, w, shape, -0.03, 0); for (let u = h - HALF; u <= h + HALF + 0.01; u += 1.12) k.block(B.iron, f, u - 0.06, u + 0.06, 25.2, up(min(HALF, abs(u - h))), 0, 0.12); for (const y of [26.8, 28.6, 30.6]) { const w = y < 28.3 ? HALF : ((33.2 - y) / 3.9) * ARM; k.block(B.iron, f, h - w, h + w, y - 0.08, y + 0.08, 0, 0.14); } for (const g of [-1, 1]) for (let i = 0; i < 4; i++) k.s.bar(B.trim, f.at(h + g * LINE[i][0], LINE[i][1], 0.2), f.at(h + g * LINE[i + 1][0], LINE[i + 1][1], 0.2), -0.22, 0.22); k.block(B.iron, f, h - HALF, h + HALF, 24.8, 25.3, -0.2, 0.25); }
  { const f = side([NORTH, EAST], [NORTH, WEST]); for (const [a, b] of LOWS) { k.block(B.trim, f, a - EAST, b - EAST, 24.8, 27.5, -0.15, 0.1); for (let u = a - EAST + 0.6; u < b - EAST; u += 1.2) k.block(B.iron, f, u - 0.05, u + 0.05, 25, 27.5, 0.1, 0.18); } }

  // ---------- Walls of the old shed: pale brick bays with groups of pointed windows ----------
  const wall = (f, n, top, { m = B.brick, inside = false } = {}) => { const w = f.long / n, holes = bays(0, f.long, n).flatMap((c) => [d.hole(f, c, 1.5, 18.2, 23.4, { arch: true, rise: 1.3, cols: 2, rows: 5, deep: 0.35 }), ...[-1, 1].map((g) => d.hole(f, c + g * 2, 1.3, 18.2, 22.2, { arch: true, rise: 1.1, cols: 2, rows: 4, deep: 0.35 }))]); k.wall(m, f, 0, f.long, LOW, top, 0, holes); for (const h of holes) { d.dress(f, h, 0, { m: B.trim }); } for (const c of bays(0, f.long, n)) for (const g of [-1, 1]) { const u = c + g * 1.55; for (const [z0, z1] of [[13.6, 16.4]]) { k.block(B.trim, f, u - 1.2, u + 1.2, z1, z1 + 0.25, 0, 0.12); k.pane(B.red, f, u - 1.1, u + 1.1, z0, z1, 0.03); } } d.band(f, 0, f.long, 17.2, 17.5, 0.16, B.trim); d.band(f, 0, f.long, 15.1, 15.25, 0.06, B.red); if (!inside) for (let i = 0; i <= n; i++) { const u = min(f.long - 0.6, max(0.6, i * w)); k.block(m, f, u - 0.6, u + 0.6, LOW, 24.6, 0, 0.6); k.block(B.trim, f, u - 0.7, u + 0.7, 24.6, 24.9, 0, 0.7); k.block(m, f, u - 0.5, u + 0.5, 24.9, top + 0.3, 0, 0.35); } d.cornice(f, 0, f.long, top, { out: 0.35, h: 0.5, teeth: 0.5, m: B.trim }); };
  wall(side([NORTH, WEST], [OLD, WEST]), 14, 27.6); { const f = side([OLD, WEST - 0.5], [NORTH, WEST - 0.5]); k.pane(B.brick, f, 0, f.long, DECK - 1, 27.4, 0); for (const u of bays(0, f.long, 14)) for (const g of [-2, 0, 2]) k.pane(B.glass, f, u + g - 0.65, u + g + 0.65, 18.2, 22.6, 0.05); d.band(f, 0, f.long, 17.2, 17.5, 0.12, B.trim); }
  wall(side([NORTH, EAST], [OLD, EAST]), 14, 27.6, { inside: true }); { const f = side([OLD, EAST - 0.6], [NORTH, EAST - 0.6]); k.pane(B.red, f, 0, f.long, LOW, 27.6, 0); for (const u of bays(0, f.long, 14)) k.block(B.red, f, u - 0.5, u + 0.5, LOW, 27.2, 0, 0.35); d.band(f, 0, f.long, 27.2, 27.7, 0.4, B.trim, [1, 1]); }
  { // The west gable of the old roof across, with a round window.
    const f = side([CROSS[0] + 10, WEST + 0.3], [CROSS[0] - 10, WEST + 0.3]), c = 10; k.slab(B.brick, f, [[c - ARM, 26], [c + ARM, 26], [c + ARM, 29.5], [c, 33.5], [c - ARM, 29.5]], -0.6, 0.1); for (const g of [-1, 1]) { k.s.bar(B.trim, f.at(c, 33.7, 0), f.at(c + g * (ARM + 0.3), 29.6, 0), -0.4, 0.4); } k.hoop(B.trim, f, [c, 29.4], [[1.9, 0.1], [1.9, 0.35], [1.5, 0.35], [1.5, 0.12]], 22); k.hoop(B.glass, f, [c, 29.4], [[1.5, 0.14], [0.01, 0.14]], 22); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; k.s.bar(B.trim, f.at(c + 0.4 * cos(a), 29.4 + 0.4 * sin(a), 0.18), f.at(c + 1.5 * cos(a), 29.4 + 1.5 * sin(a), 0.18), -0.06, 0.06); } for (const g of [-1, 1]) d.dress(f, { u0: c + g * 5 - 0.6, u1: c + g * 5 + 0.6, y0: 27, y1: 29, arch: true, rise: 1 }, 0.1, { m: B.trim }); }

  // ---------- Tracks and platforms ----------
  k.lid(B.bed, box(-76, NORTH, EAST, WEST), TRACK); { const f = side([NORTH, EAST], [NORTH, WEST]); k.pane(B.bed, f, 0, f.long, LOW, TRACK, 0); }
  for (const [a, b] of PLATFORMS) { d.box(B.floor, -76.5, 107, a, b, TRACK - 1, DECK); for (const v of [a + 0.35, b - 0.35]) d.box(B.white, -76, 107, v - 0.06, v + 0.06, DECK, DECK + 0.02); for (let u = -68; u < 106; u += 18) light(u - 2.4, u + 2.4, (a + b) / 2 - 0.2, (a + b) / 2 + 0.2, 18.4); }
  for (const c of [40.8, 35.4, 25, 21.9, 10, 5.6, -7, -11.7, -26.3, -30.8, -38.5, -44.6]) for (const g of [-0.72, 0.72]) d.box(B.rail, -74, NORTH, c + g - 0.05, c + g + 0.05, TRACK, TRACK + 0.16);

  // ---------- 1985 to 1992: the hall in front of the platforms and the ends toward the streets, all plain ----------
  { const hall = [[SOUTH, -66], [-76, -66], [-76, WEST], [SOUTH, WEST]]; k.lid(B.floor, hall, DECK); k.lid(B.floor, box(-119, SOUTH, 36.4, 44.4), DECK); for (let u = -100; u < -78; u += 9) for (let v = -40; v < 48; v += 12) light(u - 1.2, u + 1.2, v - 0.25, v + 0.25, 24);
    for (let j = 1; j <= 7; j++) for (const v of COLUMNS) d.box(B.iron, OLD - j * BAY - 0.25, OLD - j * BAY + 0.25, v - 0.25, v + 0.25, TRACK, 26.6); for (const v of COLUMNS) d.box(B.iron, SOUTH + 6, OLD, v - 0.2, v + 0.2, 24.6, 25.3);
    const both = (a, b, y0, y1, m = B.plain) => { for (const f of [side(a, b), side(b, a)]) k.pane(m, f, 0, f.long, y0, y1, 0.2); cap(a, b, 0.2, y1); }; both([OLD, WEST - 0.2], [SOUTH, WEST - 0.2], LOW, 27.6); both([-75, -66], [-75, EAST], LOW, 27.8); both([SOUTH, -66], [-75, -66], 20, 28); both([-75, EAST], [OLD, EAST], LOW, 27.6); both([SOUTH, WEST], [SOUTH, 45], LOW, 27.4); both([SOUTH, 36], [SOUTH, 21], LOW, 27.4); both([SOUTH, 45], [SOUTH, 36], 20, 27.4, B.glass); both([SOUTH, 21], [SOUTH, -66], LOW, 27.4);
    for (const v of [WEST + 0.05, -66]) for (const f of [side([CROSS[1] + ARM, v], [CROSS[1] - ARM, v]), side([CROSS[1] - ARM, v], [CROSS[1] + ARM, v])]) k.slab(B.glass, f, [[0, 26.5], [2 * ARM, 26.5], [2 * ARM, 29.3], [ARM, 33.2], [0, 29.3]], 0, 0.06);
    for (const c of NAVES) for (const f of [side([SOUTH + 6, c + HALF], [SOUTH + 6, c - HALF]), side([SOUTH + 6, c - HALF], [SOUTH + 6, c + HALF])]) k.slab(B.glass, f, [[0, 25.2], [2 * HALF, 25.2], [2 * HALF, 28.3], [HALF, 33.2], [0, 28.3]], 0, 0.06); for (const c of NAVES) skin(B.roof, [SOUTH, c - HALF, 27.4], [SOUTH + 6, c - HALF, 27.4], [SOUTH + 6, c + HALF, 27.4], [SOUTH, c + HALF, 27.4]);
    for (const [a, b] of [[31.2, 36.4], [44.4, 49.4]]) { d.prism(B.plain, B.lead, box(-120, -114.6, a, b), LOW, 23.4); d.box(B.trim, -120.2, -114.4, a - 0.2, b + 0.2, 23.4, 23.9); } d.box(B.sky, -124, SOUTH, 36.4, 44.4, 19.4, 19.8); d.prism(B.plain, B.lead, [[-114.6, 21], [SOUTH, 21], [SOUTH, 36.4], [-114.6, 36.4]], LOW, 24.4); }
}, {
  ...PLACE, building: "w4959629", id: "liverpool-street-station", name: "London Liverpool Street",
  // The first gate that holds someone decides, and it stops them at its sides. So each one begins where the next one in the list stops people: the way in from the south, the platforms off the hall, the hall to its open east end, and last the part of the hall and the platforms by the west wall.
  ways: [[6.5, 6, [-128, 40.4], [-105.65, 40.4]], ...[[23.4, 7.8], [7.8, -9.4], [-9.4, -28.5], [-28.5, -45.3]].map(([a, b]) => [a - b, 8, [-78.35, (a + b) / 2], [NORTH + 1, (a + b) / 2]]), [28, 8, [-92, 23.75], [-92, -68]], [26.1, 8, [-105.65, 36.45], [NORTH + 1, 36.45]]],
  notes: "Plan and heights are from the Environment Agency's laser scan. The ironwork, the brick bays and their colors are estimated, with fewer bars than the real roof. The hall in front of the platforms and the entrances from 1985 to 1992 are plain on purpose. The platforms are about 2.5 meters higher than the real ones, because the map's ground can't dip that far. Trains, signs, shops and the balcony are left out.",
});

// Where people walk: the way in, the hall, the platforms, and the tracks between them.
if (process.argv[2] && process.argv[2] !== "--save") {
  const flat = (a, b, v, w, h) => [w, [a, v, h], [b, v, h]], rows = (n, w) => Array.from({ length: n }, (_, i) => WEST - w * (i + 0.5));
  pave(process.argv[2], PLACE, [flat(-117, -104, 40.4, 8, DECK), ...rows(14, 8).map((v) => flat(SOUTH + 4, -79, v, 9, DECK)), ...PLATFORMS.map(([a, b]) => flat(-79, 105, (a + b) / 2, b - a, DECK)), ...rows(12, 8).map((v) => flat(-72, NORTH - 4, v, 9, TRACK))]);
}
