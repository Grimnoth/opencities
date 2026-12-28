// Draws Horse Guards: a long stone front on the parade ground, the arch through it, the clock tower, and the guardhouses on Whitehall.
//   node site/scripts/art/london-horse-guards.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, moved, side } from "./london-kit.mjs";

const ZERO = 3.97, STREET = 4; // The map's ground, and the street.
const B = { ...M, stone: "stone #d6cdb9", trim: "stone #dfd7c5", block: "ashlar #cdc3ad", slate: "slate #54575c" };
const LOW = STREET - 1.5, FLOOR = 9.2, TOP = 18.6; // The foot of the walls, the ledge over the ground floor, and the cornice.

await landmark((d) => {
  const { k } = d, through = () => () => {};
  /** Rough stone up to the main floor, with arched windows in arched niches. */
  const ground = (f, at, { extra = [], y = FLOOR } = {}) => {
    const holes = at.map((u) => d.hole(f, u, 1.5, 5.4, 8.1, { arch: true, cols: 3, rows: 3, deep: 0.35 }));
    k.wall(B.stone, f, 0, f.long, LOW, y - 0.3, 0, [...holes, ...extra]);
    d.courses(B.block, f, 0, f.long, STREET, y - 0.3, { pitch: 0.55, holes: [...at.map((u) => ({ u0: u - 1.05, u1: u + 1.05, y0: 3, y1: 8.6, arch: true })), ...extra] });
    d.band(f, 0, f.long, y - 0.3, y, 0.16, B.trim, [1, 1]);
  };
  /** A three-part window under an arch, set in a tall niche. */
  const venetian = (f, c, y, s = 1) => {
    const w = 1.25 * s, r = w / 2, side1 = 0.62 * s, gap = 0.28 * s, top = y + 3.1 * s;
    const holes = [d.hole(f, c, w, y, top + r, { arch: true, cols: 3, rows: 5 }), ...[-1, 1].map((g) => d.hole(f, c + g * (r + gap + side1 / 2), side1, y, top - 0.35 * s, { cols: 2, rows: 5 }))];
    const R = 1.75 * s, spring = top + 0.25 * s;
    for (const g of [-1, 1]) { for (const u of [r + gap / 2, r + gap * 1.45 + side1]) k.block(B.trim, f, c + g * u - gap * 0.42, c + g * u + gap * 0.42, y, top - 0.35 * s, 0, 0.12); k.block(B.trim, f, ...(g < 0 ? [c - R - 0.05, c - r - 0.02] : [c + r + 0.02, c + R + 0.05]), top - 0.35 * s, top, 0, 0.2); }
    k.hoop(B.trim, f, [c, spring], [[R + 0.42, 0], [R + 0.42, 0.14], [R, 0.14], [R, 0]], 14, 0, 0.5); k.hoop(B.trim, f, [c, top], [[r + 0.22, 0], [r + 0.22, 0.1], [r, 0.1]], 10, 0, 0.5);
    k.block(B.trim, f, c - R, c + R, y - 0.2, y, 0, 0.22); d.balustrade(moved(f, 0.3), c - R, c + R, y - 1, y - 0.2, { every: 9, d0: -0.28 });
    return holes;
  };
  const upper = (at, o = {}) => [{ y: [10.6, 13.4], w: 1.3, at, rows: 4, m: B.trim, hood: "tri", ...o }, { y: [15.6, 16.6], w: 1.2, at, rows: 2, m: B.trim }];
  const plain = (at, y = [[10.4, 12.8], [14.3, 16.2]]) => y.map((q) => ({ y: q, w: 1.25, at, rows: 4, m: B.trim }));
  const eaves = (f, y = TOP, ends = [1, 1]) => d.cornice(f, 0, f.long, y, { out: 0.6, h: 0.7, m: B.trim, teeth: 0.45, ends });

  // ---------- The middle, toward the parade ground ----------
  const west = side([-24.6, 9], [-24.6, -10]), c = 9.3; // The arch is `c` meters along this front.
  const arches = (f, m, y = 0) => [[m, 3.1, 8.7 + y], [m - 3.6, 1.7, 7.9 + y], [m + 3.6, 1.7, 7.9 + y]].map(([u, w, y1], i) => d.hole(f, u, w, LOW, y1, { arch: true, deep: i ? 2.5 : 12.2, fill: i ? d.plain(B.door) : through }));
  ground(west, [1.4, c + 7.6], { extra: arches(west, c) });
  const main = venetian(west, c, 10.4, 1.1); d.front(west, 0, west.long, FLOOR, TOP, upper([1.4, c - 3.9, c + 3.9, c + 7.6]), { m: B.stone, extra: main });
  eaves(west); d.parapet(west, 0, west.long, TOP, 19.3, { m: B.stone, cap: B.trim }); d.balustrade(west, 0, west.long, 19.3, 20.6, { every: 3.2, m: B.trim });
  // The side toward Whitehall, with the same arch.
  const east = side([-0.8, -9.5], [-0.8, 9.5]); ground(east, [2.2, 16.8], { extra: arches(east, 9.8) });
  d.front(east, 0, east.long, FLOOR, TOP, upper([2.2, 6, 13.6, 16.8]), { m: B.stone, extra: venetian(east, 9.8, 10.4, 1.1) }); eaves(east); d.parapet(east, 0, east.long, TOP, 19.4, { m: B.stone, cap: B.trim });
  d.pediment(east, 9.8, 4.6, TOP, 2, -1.5, 0, { m: B.stone, trim: B.trim, thick: 0.35, out: 0.35 });
  k.lid(B.lead, box(-24.6, -0.8, -16, 16), 18.7);
  for (const [u, v, w, l] of [[-16.5, 7, 1.2, 2.6], [-16.5, -7.6, 1.2, 2.6], [-7, 7.5, 1.2, 2.6], [-7, -7.5, 1.2, 2.6]]) d.chimney(u, v, w, l, 18.6, 21.8, { m: B.stone, cap: B.trim, pots: 5 });
  // The sides of the middle, between the towers.
  for (const [a, b] of [[[-3.6, 15.8], [-18.6, 15.8]], [[-18.6, -15.6], [-3.6, -15.6]]]) { const f = side(a, b); d.front(f, 0, f.long, LOW, TOP, plain(bays(0, f.long, 4)), { m: B.stone }); eaves(f); }

  // Four square corner towers with low pointed roofs.
  for (const [u0, u1, v0, v1] of [[-25.6, -18.6, 9, 16], [-25.6, -18.4, -17, -10], [-3.7, 3.4, 9.6, 16], [-3.6, 3.6, -15.4, -9.2]]) {
    const out = u0 < -10 ? 3 : 1;
    for (const [i, f] of around(box(u0, u1, v0, v1)).entries()) {
      const m = f.long / 2, front = i === out;
      ground(f, front ? [m] : [m]); d.front(f, 0, f.long, FLOOR, TOP, front ? [] : upper([m]), { m: B.stone, extra: front ? venetian(f, m, 10.7) : [] }); eaves(f);
      d.front(f, 0, f.long, TOP, 22, [{ y: [19.7, 21], w: 1.1, at: [m], m: B.trim, rows: 2, cols: 3 }], { m: B.stone }); d.cornice(f, 0, f.long, 22.3, { out: 0.45, h: 0.5, m: B.trim, ends: [1, 1] });
    }
    const p = box(u0 - 0.3, u1 + 0.3, v0 - 0.3, v1 + 0.3), top = [(u0 + u1) / 2, (v0 + v1) / 2]; k.lid(B.trim, box(u0, u1, v0, v1), 22.32); p.forEach((q, i) => d.roof(B.slate, [...q, 22.33], [...p[(i + 1) % 4], 22.33], [...top, 23.9])); d.ball(...top, 23.8, 0.28, B.trim);
  }

  // ---------- The clock tower ----------
  const O = [-13, 0], eight = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 4; return [O[0] + (r / Math.cos(Math.PI / 8)) * Math.cos(a), O[1] + (r / Math.cos(Math.PI / 8)) * Math.sin(a)]; });
  d.prism(B.stone, B.trim, eight(4.3), 18.5, 21); d.prism(B.stone, B.trim, eight(4.1), 21, 21.4);
  for (const [i, f] of around(eight(3.6)).entries()) {
    const m = f.long / 2, square = i % 2 === 1;
    d.front(f, 0, f.long, 21.3, 30.4, square ? [{ y: [22.6, 25.6], w: 1.2, at: [m], arch: true, rows: 5, m: B.trim }] : [{ y: [23, 24.6], w: 0.8, at: [m], rows: 3, m: B.trim }, { y: [27.3, 28.2], w: 0.9, at: [m], arch: true, rise: 0.45, rows: 1, cols: 2, m: B.trim }], { m: B.stone });
    d.band(f, 0, f.long, 26.2, 26.45, 0.15, B.trim, [0.41, 0.41]); d.cornice(f, 0, f.long, 31, { out: 0.45, h: 0.7, m: B.trim, ends: [0.41, 0.41] });
    if (square) { k.hoop(B.trim, f, [m, 28.35], [[1.22, 0], [1.22, 0.16], [1.02, 0.16], [1.02, 0.06]], 24); k.hoop(B.white, f, [m, 28.35], [[1.02, 0.07], [0.01, 0.07]], 24); k.hoop(B.door, f, [m, 28.35], [[0.98, 0.09], [0.72, 0.09]], 24); k.block(B.door, f, m - 0.04, m + 0.04, 28.35, 29.1, 0.07, 0.11); k.block(B.door, f, m, m + 0.5, 28.31, 28.39, 0.07, 0.11); }
  }
  // Corner posts beside the tower's foot, then the dome, the open lantern and its gold ball.
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { d.box(B.stone, O[0] + a * 4 - 0.7, O[0] + a * 4 + 0.7, b * 4 - 0.7, b * 4 + 0.7, 18.5, 23.6); d.box(B.trim, O[0] + a * 4 - 0.85, O[0] + a * 4 + 0.85, b * 4 - 0.85, b * 4 + 0.85, 23.6, 23.9); }
  k.turned(B.stone, ...O, [[3.75, 31], [3.6, 31.35], [3.45, 31.9], [3.05, 32.8], [2.45, 33.6], [1.85, 34.1], [1.8, 34.3]], 32);
  d.drum(B.stone, eight(1.5), 34.3, 37, (f, i) => (i % 2 ? d.hole(f, f.long / 2, 0.8, 34.6, 36.5, { arch: true, fill: d.plain(B.door), deep: 0.3 }) : null));
  k.turned(B.trim, ...O, [[1.55, 36.9], [1.95, 37.1], [1.95, 37.35], [1.6, 37.45], [1.45, 38], [0.95, 38.6], [0.3, 38.9], [0.12, 39]], 24); d.ball(...O, 38.9, 0.42, B.gold); d.k.block(B.gold, side([O[0] - 1, 0], [O[0] + 1, 0]), 0.96, 1.04, 39.8, 41, -0.04, 0.04);

  // ---------- The wings ----------
  const wing = (u0, u1, v0, v1, { top = 17.3, n, rows, roof = 0, along = "v", skip = [] }) => {
    for (const [i, f] of around(box(u0, u1, v0, v1)).entries()) if (!skip.includes(i)) { const at = bays(0.3, f.long - 0.3, n[i % 2]); d.front(f, 0, f.long, LOW, top - 0.3, [{ y: [5.2, 7.8], w: 1.3, at, arch: true, rows: 3, m: B.trim }, ...plain(at, rows)], { m: B.stone }); d.band(f, 0, f.long, FLOOR - 0.3, FLOOR, 0.14, B.trim, [1, 1]); d.cornice(f, 0, f.long, top, { out: 0.45, h: 0.6, m: B.trim, ends: [1, 1], teeth: 0.45 }); }
    k.lid(B.lead, box(u0, u1, v0, v1), top + 0.02); if (roof) d.ridged(B.slate, u0 + 0.3, u1 - 0.3, v0 + 0.3, v1 - 0.3, top, roof, { along, hip: 3.4, cap: B.lead });
  };
  const three = [[10.2, 12.4], [13.8, 15.4]];
  wing(-12, 2.6, 16, 34, { n: [4, 5], rows: three }); wing(-11, 4.4, -33.5, -15.6, { n: [4, 5], rows: three });
  wing(2.6, 12, 19, 34.4, { top: 14, n: [3, 4], rows: [[10.2, 12.4]], skip: [1, 3] }); wing(4.4, 13.8, -33.3, -18, { top: 14, n: [3, 4], rows: [[10.2, 12.4]], skip: [1, 3] });
  wing(11.8, 24, 16, 42.4, { top: 15.4, n: [3, 7], rows: [[10.4, 13]], roof: 18.4 }); wing(13.8, 25.4, -40.3, -14.6, { top: 15.4, n: [3, 7], rows: [[10.4, 13]], roof: 17.8 });
  for (const [u, v] of [[17.5, 24], [17.5, 34], [19, -22], [19, -33]]) d.chimney(u, v, 3, 1.1, 16.5, 20.6, { m: B.stone, cap: B.trim, pots: 5 });
  for (const [u, v] of [[-4, 26], [-4, -27]]) d.chimney(u, v, 3, 1.1, 17, 20, { m: B.stone, cap: B.trim, pots: 5 });
  // Low arcades with a terrace on top, on the parade ground.
  for (const [a, b] of [[[-19.6, 34], [-19.6, 16]], [[-18.6, -17], [-18.6, -34]]]) { const f = side(a, b); ground(f, bays(0, f.long, 5)); d.balustrade(f, 0, f.long, FLOOR, 10.3, { every: 3.5 }); }
  k.lid(B.lead, box(-19.6, -12, 16, 34), FLOOR); k.lid(B.lead, box(-18.6, -11, -34, -16), FLOOR);
  // The end pavilions, each with a pediment.
  for (const [u0, u1, v0, v1] of [[-24.8, -8.8, 33.6, 46.6], [-22.3, -6.6, -46.4, -33.6]]) {
    for (const [i, f] of around(box(u0, u1, v0, v1)).entries()) {
      const m = f.long / 2, at = i === 3 ? [m - 4.4, m + 4.4] : bays(0.6, f.long - 0.6, i % 2 ? 3 : 4); ground(f, i === 3 ? [m - 4.4, m, m + 4.4] : at);
      d.front(f, 0, f.long, FLOOR, 17.4, i === 3 ? [] : plain(at, [[10.4, 12.9], [14.2, 15.8]]), { m: B.stone, extra: i === 3 ? venetian(f, m, 10.5, 1.15) : [] }); d.cornice(f, 0, f.long, 17.7, { out: 0.6, h: 0.7, m: B.trim, teeth: 0.45, ends: [1, 1] });
      if (i % 2) d.pediment(f, m, m, 17.7, 2.9, -1, 0, { m: B.stone, trim: B.trim, thick: 0.4, out: 0.6, teeth: 0.5 });
    }
    d.ridged(B.slate, u0 + 0.6, u1 - 0.6, v0 - 0.4, v1 + 0.4, 17.7, 20.7, { cap: B.lead }); d.chimney((u0 + u1) / 2, (v0 + v1) / 2, 1.2, 3, 19, 22.2, { m: B.stone, cap: B.trim, pots: 5 });
  }
  // The vault of the arch, and the paving under it.
  d.k.lid(B.dark, box(-24.6, -0.8, -1.6, 1.6), STREET + 0.03);
}, {
  zero: ZERO, turn: 9.69, building: "w133153176", id: "horse-guards", name: "Horse Guards", at: [51.5048, -0.127048], ways: [[3, 4.4, [-26, -0.3], [0.8, 0.3]]],
  notes: "Plan and heights are from the Environment Agency's laser scans. The front on the parade ground and the lantern, which the scans miss, are estimated from photos. The side toward Whitehall is simplified.",
});
