// Draws Admiralty Arch: a curved building between Trafalgar Square and The Mall, with three great arches through it.
//   node site/scripts/art/london-admiralty-arch.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, arc, around, bays, landmark, mix, moved, side } from "./london-kit.mjs";

const ZERO = 7, STREET = 7; // The map's ground, and the street.
const B = { ...M, stone: "stone #d2cdc0", trim: "stone #ddd8cc", block: "ashlar #c6c0b2" };
// Both fronts are parts of circles: [middle, radius, the direction of the middle arch, and which way angles run from left to right].
const MALL = { c: [-31.6, -12.6], r: 24.9, mid: 20.4 }, SQUARE = { c: [23.5, 13.3], r: 25.6, mid: 212 };
const BASE = 9, CAP = 18.4, LEDGE = 20.1, ROOF = 24.4, HIGH = 29.2, LOW = STREET - 1.5;
const spot = ({ c, r }, a, more = 0) => [c[0] + (r + more) * Math.cos((a * Math.PI) / 180), c[1] + (r + more) * Math.sin((a * Math.PI) / 180)];

await landmark((d) => {
  const { k } = d, open = () => () => {}, tunnels = [];
  /** One flat piece of a curved front, from angle a to angle b. */
  const piece = (front, a, b) => side(spot(front, a), spot(front, b));
  const ledges = (f, high) => {
    k.pane(B.stone, f, 0, f.long, CAP, LEDGE, 0.04); d.cornice(f, 0, f.long, LEDGE, { out: 0.7, h: 0.75, m: B.trim, teeth: 0.5, ends: [-0.1, -0.1] });
    d.band(f, 0, f.long, 23.2, 23.6, 0.2, B.trim, [-0.1, -0.1]);
    if (high) d.balustrade(f, 0, f.long, 23.6, 24.8, { every: 9, d0: -0.3 }); else { d.parapet(f, 0, f.long, 23.6, 24.6, { m: B.stone, cap: B.trim }); d.balustrade(f, 0, f.long, 24.6, 25.9, { every: 9, d0: -0.3 }); }
  };
  const attic = (f, at) => d.front(f, 0, f.long, LEDGE, 23.2, [{ y: [20.9, 22.6], w: 1.05, at, rows: 3, m: B.trim }], { m: B.stone });

  for (const front of [MALL, SQUARE]) {
    // Three great arches with a round column on each side, and a small arch at both ends.
    const list = [];
    for (const [i, a] of [-1, 0, 1].entries()) {
      const f = piece(front, front.mid - a * 16 + 8, front.mid - a * 16 - 8), m = f.long / 2, h = d.hole(f, m, 5.3, LOW, 16.9, { arch: true, deep: 0.02, fill: open });
      k.wall(B.stone, f, 0, f.long, LOW, CAP, 0, [h]); d.courses(B.block, f, 0, f.long, BASE, CAP - 0.1, { pitch: 0.62, holes: [h] });
      k.hoop(B.stone, f, [m, 14.25], [[3.75, 0.05], [3.75, 0.22], [2.66, 0.22], [2.66, 0]], 18, 0, 0.5); k.slab(B.trim, f, [[m - 0.35, 16.7], [m + 0.35, 16.7], [m + 0.55, 18.5], [m - 0.55, 18.5]], 0, 0.5);
      attic(f, bays(0, f.long, 3)); ledges(f, true); list.push(f); tunnels[i] = [...(tunnels[i] ?? []), [f, m]];
    }
    for (const e of [-1, 1]) {
      const f = e < 0 ? piece(front, front.mid + 38.5, front.mid + 24) : piece(front, front.mid - 24, front.mid - 38.5), m = f.long / 2, h = d.hole(f, m, 2.6, LOW, 11.4, { arch: true, deep: 2, fill: d.plain(B.door) }), w = [d.hole(f, m, 1.2, 12.6, 14.9, { arch: true }), d.hole(f, m, 1.2, 15.9, 17.6, { rows: 3 })];
      k.wall(B.stone, f, 0, f.long, LOW, CAP, 0, [h, ...w]); for (const o of w) d.dress(f, o, 0.08, { m: B.trim }); d.courses(B.block, f, 0, f.long, BASE, CAP - 0.1, { pitch: 0.62, holes: [h, ...w.map((o) => ({ ...o, u0: o.u0 - 0.2, u1: o.u1 + 0.2, y0: o.y0 - 0.2, y1: o.y1 + 0.2 }))] });
      k.hoop(B.stone, f, [m, 10.1], [[2, 0.05], [2, 0.2], [1.3, 0.2], [1.3, 0]], 12, 0, 0.5); attic(f, [m]); ledges(f, true); list.push(f);
    }
    for (const a of [-38.5, -24, -8, 8, 24, 38.5]) {
      const f = piece(front, front.mid + a + 2, front.mid + a - 2), m = f.long / 2;
      k.block(B.stone, f, m - 0.75, m + 0.75, LOW, BASE + 0.3, 0, 1.35); d.column(f, m, 0.65, BASE + 0.3, CAP, 0.55, { cap: "leaf", m: B.stone, trim: B.trim, n: 16 });
      k.block(B.trim, f, m - 0.62, m + 0.62, CAP, LEDGE - 0.55, 0, 1.2); d.cornice(f, m - 0.7, m + 0.7, LEDGE + 0.02, { from: 1.15, out: 0.45, h: 0.6, m: B.trim }); k.block(B.trim, f, m - 0.7, m + 0.7, LEDGE - 0.5, LEDGE, 0, 1.15);
    }
    // The tall wall above, set back a little, with a plain panel where the real one has words.
    const steps = Array.from({ length: 13 }, (_, i) => front.mid + 38 - (76 * i) / 12);
    for (let i = 0; i < 12; i++) {
      const g = side(spot(front, steps[i], 1.1), spot(front, steps[i + 1], 1.1)), end = i < 2 || i > 9;
      k.pane(B.stone, g, 0, g.long, 23.4, HIGH, end ? 0.45 : 0); d.band(g, 0, g.long, 24.9, 25.2, end ? 0.55 : 0.12, B.trim, [-0.06, -0.06]); d.cornice(g, 0, g.long, HIGH - 0.7, { from: end ? 0.45 : 0, out: 0.45, h: 0.6, m: B.trim, ends: [-0.06, -0.06] }); d.parapet(g, 0, g.long, HIGH - 0.7, HIGH, { m: B.stone, cap: B.trim, d1: end ? 0.45 : 0 });
      if (i === 2 || i === 9) { const e = i === 2 ? 0 : g.long; k.block(B.stone, g, e - 0.01, e + 0.01, 23.6, HIGH, -0.2, 0.46); }
      if (!end) k.pane(B.trim, g, 0, g.long, 25.5, 27.9, 0.06);
      if (i === 0 || i === 11) { k.hoop(B.trim, g, [g.long / 2 + (i ? -0.6 : 0.6), 26.6], [[0.85, 0.45], [0.85, 0.65], [0.55, 0.65], [0.01, 0.75]], 16); }
    }
  }
  // Inside the arches.
  for (const [i, [[f, m]]] of tunnels.entries()) {
    const [g, n] = tunnels[2 - i][1], r = 2.65, line = [[-r, LOW], [-r, 14.25], ...Array.from({ length: 17 }, (_, j) => { const a = Math.PI * (1 - j / 16); return [r * Math.cos(a), 14.25 + r * Math.sin(a)]; }), [r, LOW]];
    for (let j = 0; j + 1 < line.length; j++) { const [[u, y], [w, z]] = [line[j], line[j + 1]], at = [f.at(m + u, y), f.at(m + w, z), g.at(n - w, z), g.at(n - u, y)], a = (u + w) / 2, up = (y + z) / 2 - 14.25; d.face(B.stone, [-(f.t[0] * a), up > 0 ? -up : 0, f.t[1] * a], ...at); }
    for (const t of [0.25, 0.75]) { const p = f.at(m, 0), q = g.at(n, 0), x = mix(p[0], q[0], t), z = mix(p[2], q[2], t); k.turned(B.lamp, x, -z, [[0.02, 13.2], [0.28, 13.4], [0.34, 14], [0.05, 14.2]], 8); k.turned(B.iron, x, -z, [[0.03, 14.2], [0.03, 16.8]], 5); }
  }

  // ---------- The wings ----------
  const wing = (f, n, { arched = true } = {}) => {
    const at = bays(0.2, f.long - 0.2, n), gap = (f.long - 0.4) / n;
    d.front(f, 0, f.long, LOW, CAP, [{ y: [9.4, 12.6], w: 1.15, at, arch: arched, rise: 0.25, rows: 5, m: B.trim, key: 0.45 }, { y: [14.1, 17.2], w: 1.15, at, rows: 5, m: B.trim }], { m: B.stone });
    d.band(f, 0, f.long, 8.5, 8.8, 0.25, B.trim, [0, 0]);
    if (gap > 1.6) for (let i = 0; i <= n; i++) d.pilaster(f, Math.min(f.long - 0.3, Math.max(0.3, 0.2 + gap * i)), 0.62, 8.8, CAP, { cap: "leaf", m: B.stone, trim: B.trim, out: 0.22 });
    attic(f, at); ledges(f);
  };
  const curve = (front, from, to, n) => { for (let i = 0; i < n; i++) wing(piece(front, mix(from, to, i / n), mix(from, to, (i + 1) / n)), 2); };
  const edges = [[86, MALL.mid + 38.5], [MALL.mid - 38.5, -53.5]], back = [[284, SQUARE.mid + 38.5], [SQUARE.mid - 38.5, 147]];
  for (const [a, b] of edges) curve(MALL, a, b, 3); for (const [a, b] of back) curve(SQUARE, a, b, 3);
  const south = [spot(MALL, -53.5), [-17.4, -33.4], [-15.6, -39.6], [34.4, -39.6], [34.6, -12.6], spot(SQUARE, 284)], north = [spot(SQUARE, 147), [3.4, 31.6], [-2, 33], [-22.6, 41.4], [-35.6, 18.8], [-34, 12.8], spot(MALL, 86)];
  for (const line of [south, north]) for (let i = 0; i + 1 < line.length; i++) {
    const f = side(line[i], line[i + 1]), m = f.long / 2, end = f.long > 5 && f.long < 7.5 && line[i][0] < -14;
    if (!end) { wing(f, Math.max(1, Math.round(f.long / 2.9))); continue; }
    // The end that faces The Mall: a niche between rough corners, under a pediment.
    k.wall(B.stone, f, 0, f.long, LOW, LEDGE, 0, [d.hole(f, m, 2.2, 9.6, 18, { arch: true, deep: 0.5, fill: d.plain(B.stone) })]); for (const [a, b] of [[0, 1.6], [f.long - 1.6, f.long]]) d.courses(B.block, f, a, b, LOW, CAP, { pitch: 0.62 });
    d.k.block(B.trim, f, m - 1.3, m + 1.3, 9.2, 9.6, 0, 0.5); const [x, , z] = f.at(m, 0, 0); d.figure(x - f.out[0] * 0.1, -z - f.out[1] * 0.1, 9.6, 3, B.trim); k.hoop(B.trim, f, [m, 16.2], [[0.8, -0.4], [0.8, 0.1], [0.4, 0.2], [0.01, 0.2]], 14);
    d.pediment(f, m, m, LEDGE, 1.9, -0.6, 0, { m: B.stone, trim: B.trim, thick: 0.35, out: 0.6, teeth: 0.5 }); d.cornice(f, 0, f.long, LEDGE, { out: 0.7, h: 0.75, m: B.trim, teeth: 0.5, ends: [1, 1] });
    k.pane(B.stone, f, 0, f.long, LEDGE, 26.6, 0); d.band(f, 0, f.long, 23.2, 23.6, 0.2, B.trim, [1, 1]); d.cornice(f, 0, f.long, 26.9, { out: 0.4, h: 0.5, m: B.trim }); k.block(B.stone, f, 0, f.long, 24, 26.9, -2.4, 0);
  }
  // Roofs: lead over the wings, and the higher one behind the tall wall.
  const mallArc = (a, b, n, more) => Array.from({ length: n + 1 }, (_, i) => spot(MALL, mix(a, b, i / n), more)), squareArc = (a, b, n, more) => Array.from({ length: n + 1 }, (_, i) => spot(SQUARE, mix(a, b, i / n), more));
  k.lid(B.lead, [...south.slice(0, -1), ...squareArc(284, SQUARE.mid + 38, 6, 0), ...mallArc(MALL.mid - 38, -53.5, 6, 0)], ROOF); k.lid(B.lead, [...north.slice(0, -1), ...mallArc(86, MALL.mid + 38, 6, 0), ...squareArc(SQUARE.mid - 38, 147, 6, 0)], ROOF);
  const top = [...mallArc(MALL.mid + 38, MALL.mid - 38, 12, 1.1), ...squareArc(SQUARE.mid + 38, SQUARE.mid - 38, 12, 1.1)]; k.lid(B.lead, top, HIGH - 0.6);
  for (const [a, b] of [[top[12], top[13]], [top[25], top[0]]]) { const f = side(a, b); d.prism(B.stone, null, [a, b, f.plan(f.long, -0.01), f.plan(0, -0.01)], ROOF, HIGH); d.cornice(f, 0, f.long, HIGH, { out: 0.3, h: 0.5, m: B.trim }); }
  for (const [u, v, w, l] of [[-22, 27, 2.6, 1.2], [-9, 24, 1.2, 2.8], [-27, 18, 1.2, 2.6], [-15, 33, 2.6, 1.2], [3, -31, 1.2, 2.8], [16, -34, 2.8, 1.2], [26, -18, 1.2, 2.8], [28, -32, 2.8, 1.2], [-7, -31, 2.6, 1.2]]) d.chimney(u, v, w, l, ROOF, 28, { m: B.stone, cap: B.trim, pots: 5 });
  d.pole(-3.3, -2.1, HIGH - 1, 43);
}, {
  zero: ZERO, turn: 13.4, building: "r17074208", id: "admiralty-arch", name: "Admiralty Arch", at: [51.506766, -0.128606],
  ways: [36.4, 20.4, 4.4].map((a, i) => { const p = spot(MALL, a), q = spot(SQUARE, [196, 212, 228][i]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [5, 9.5, [p[0] - e[0] * 2.2, p[1] - e[1] * 2.2], [q[0] + e[0] * 2.2, q[1] + e[1] * 2.2]]; }),
  notes: "Plan and heights are from the Environment Agency's laser scans. The front toward The Mall is estimated from photos, and the one toward Trafalgar Square follows it. The words over the arches are left out, the statues are simple shapes, and the light well in the south wing is roofed over.",
});
