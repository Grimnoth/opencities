// Draws Covent Garden Market: three low ranges with granite columns, and two iron and glass halls that people can walk through.
//   node site/scripts/art/london-covent-garden.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, side } from "./london-kit.mjs";

const ZERO = 21.28, STREET = 23.4, LOW = 22, CAP = 26.1, LEDGE = 27, RAIL = 27.9; // The map's ground, the square, the top of the columns, and the beam and railing over them.
const B = { ...M, stone: "stone #c0a987", trim: "stone #c9b594", granite: "stone #aaa69d", brick: "brick #a88d62", iron: "metal #41635d", slate: "slate #6a6e70", white: "paint #e9e6dc", sky: "metal #5b6a70", floor: "lamp #b9b3a6" };

await landmark((d) => {
  const { k } = d;
  /** A row of granite columns with a stone beam and a railing, and lamps between them. */
  const colonnade = (f, { n = Math.round(f.long / 3.6), e = [1, 1], deep = 3.4 } = {}) => {
    for (let i = 0; i <= n; i++) d.column(f, 0.55 + ((f.long - 1.1) * i) / n, -0.55, STREET, CAP, 0.44, { cap: "plain", m: B.granite, trim: B.granite, n: 14, plinth: false });
    k.block(B.stone, f, 0, f.long, CAP, LEDGE - 0.3, -1.1, 0); d.cornice(f, 0, f.long, LEDGE, { out: 0.35, h: 0.35, m: B.trim, ends: e }); d.balustrade(f, 0, f.long, LEDGE, RAIL, { every: 3.6, m: B.trim });
    k.s.quad(B.trim, f.at(0, CAP + 0.1, -deep), f.at(f.long, CAP + 0.1, -deep), f.at(f.long, CAP + 0.1, 0), f.at(0, CAP + 0.1, 0)); k.s.quad(B.lead, f.at(0, LEDGE, 0), f.at(f.long, LEDGE, 0), f.at(f.long, LEDGE, -deep), f.at(0, LEDGE, -deep));
    for (const u of bays(0.55, f.long - 0.55, n).filter((_, i) => i % 2)) { const [x, , z] = f.at(u, 0, -1.8); k.turned(B.lamp, x, -z, [[0.1, 25.1], [0.22, 25.6], [0.05, 25.9]], 6); }
  };
  /** Brick shops with tall arched windows. */
  const shops = (f, top, { gap = 3.6, m = B.brick } = {}) => {
    const n = Math.max(1, Math.round(f.long / gap)), tall = top > 29, at = bays(0, f.long, n), holes = at.map((u, i) => d.hole(f, u, tall ? 2 : 1.7, STREET + (i % 2 ? 0.1 : 0.7), tall ? 25.9 : 25, { arch: true, cols: 3, rows: 3, deep: 0.25 })); if (tall) holes.push(...at.map((u) => d.hole(f, u, 1.3, 28, 29.5, { cols: 2, rows: 2 })));
    k.wall(m, f, 0, f.long, LOW, top, 0, holes); for (const h of holes) d.dress(f, h, 0, { m: B.trim, sill: false }); if (tall) { d.band(f, 0, f.long, 27.3, 27.55, 0.12, B.trim, [0, 0]); const g = side(f.plan(f.long, -0.6), f.plan(0, -0.6)); k.pane(m, g, 0, g.long, 27, top + 0.2, 0); }
  };
  k.lid(B.floor, box(-34, 40, -23.8, 23.8), STREET + 0.03);

  for (const s of [1, -1]) {
    // Everything here is written for the north side, and mirrored for the south.
    const wall = (a, b) => (s > 0 ? side(a, b) : side([b[0], -b[1]], [a[0], -a[1]])), plan = (p) => (s > 0 ? p : p.map(([u, v]) => [u, -v]).reverse()), roof = (m, ...q) => d.roof(m, ...(s > 0 ? q : q.map(([u, v, z]) => [u, -v, z]).reverse())), yard = (u0, u1, v0, v1) => (s > 0 ? [u0, u1, v0, v1] : [u0, u1, -v1, -v0]);

    // ---------- The outer range, with a gate in the middle and a lodge at each end ----------
    for (const [a, b] of [[40.3, 4.6], [-4.6, -40.4]]) {
      colonnade(wall([a, 33], [b, 33]), { e: [1, 1] }); shops(wall([a, 29.6], [b, 29.6]), LEDGE); const [u0, u1] = [b, a];
      roof(B.slate, [u1, 30, LEDGE + 0.2], [u0, 30, LEDGE + 0.2], [u0, 26, 29], [u1, 26, 29]); roof(B.slate, [u0, 23.7, 28.2], [u1, 23.7, 28.2], [u1, 26, 29], [u0, 26, 29]); { const f = wall([u1, 30], [u0, 30]); k.pane(B.stone, f, 0, f.long, LEDGE, LEDGE + 0.2, 0); }
      for (let u = u0 + 6; u < u1 - 4; u += 8.4) { const [c0, c1, c2, c3] = yard(u - 0.9, u + 0.9, 25.6, 26.5); d.box(B.brick, c0, c1, c2, c3, 28, 30.4); d.box(B.trim, c0 - 0.1, c1 + 0.1, c2 - 0.1, c3 + 0.1, 30.4, 30.6); for (const g of [-0.5, 0, 0.5]) k.turned(B.pot, u + g, s * 26.05, [[0.14, 30.6], [0.12, 31.1]], 6); }
      const inner = wall([u0, 23.8], [u1, 23.8]); shops(inner, 30.4);
    }
    { // The gate: a stone front with an arch, a gable and a slate roof.
      const f = wall([4.6, 34.2], [-4.6, 34.2]), c = f.long / 2, arch = { ...d.hole(f, c, 3.2, LOW, 26.2, { arch: true, fill: false, deep: 0.9 }) }; k.wall(B.stone, f, 0, f.long, LOW, 29.2, 0, [arch]); k.pane(B.door, f, c - 1.7, c + 1.7, LOW, 28.2, -0.9); d.dress(f, arch, 0, { m: B.trim, sill: false, key: 0.4 }); d.courses(B.trim, f, 0, f.long, STREET, 26, { pitch: 0.65, joint: 0.1, out: 0.05, holes: [arch] }); for (const g of [-1, 1]) d.pilaster(f, c + g * 3.6, 0.9, STREET, 28.4, { m: B.stone, trim: B.trim });
      d.cornice(f, 0, f.long, 29.4, { out: 0.4, h: 0.45, m: B.trim, ends: [1, 1] }); d.pediment(f, c, 4.6, 29.4, 1.8, -0.4, 0.05, { m: B.stone, trim: B.trim, thick: 0.35, out: 0.45 }); for (const [a, b] of [[[-4.6, 34.2], [-4.6, 24]], [[4.6, 24], [4.6, 34.2]]]) { const g = wall(a, b); k.pane(B.stone, g, 0, g.long, LOW, 29.4, 0); }
      roof(B.slate, [4.9, 34.2, 29.35], [0, 34.2, 31.2], [0, 23, 31.2], [4.9, 23, 29.35]); roof(B.slate, [0, 34.2, 31.2], [-4.9, 34.2, 29.35], [-4.9, 23, 29.35], [0, 23, 31.2]);
    }
    for (const [u0, u1] of [[36.6, 43.6], [-43.6, -36.8]]) { // Corner lodges.
      const p = plan(box(u0, u1, 23.4, 30.6)); for (const f of around(p)) { const c = f.long / 2, holes = [d.hole(f, c, 1.3, STREET + 0.9, 25.7, { cols: 2, rows: 3 }), d.hole(f, c, 1.1, 27, 28.2, { cols: 2, rows: 2 })]; k.wall(B.stone, f, 0, f.long, LOW, 28.9, 0, holes); for (const h of holes) d.dress(f, h, 0, { m: B.trim }); d.courses(B.trim, f, 0, f.long, STREET, 26, { pitch: 0.55, joint: 0.1, out: 0.05, holes }); d.band(f, 0, f.long, 26.2, 26.6, 0.15, B.trim, [1, 1]); d.cornice(f, 0, f.long, 29.1, { out: 0.45, h: 0.4, m: B.trim, ends: [1, 1] }); }
      const [r0, r1, r2, r3] = yard(u0 - 0.3, u1 + 0.3, 23.1, 30.9); d.ridged(B.slate, r0, r1, r2, r3, 29.05, 30.5, { hip: 3.4 }); const m = [(u0 + u1) / 2, s * 27]; d.box(B.brick, m[0] - 0.8, m[0] + 0.8, m[1] - 0.4, m[1] + 0.4, 29.5, 31.6); for (const g of [-0.4, 0, 0.4]) k.turned(B.pot, m[0] + g, m[1], [[0.14, 31.6], [0.12, 32.1]], 6);
    }
    { const p = plan(box(-40.4, -32.8, 20.6, 23.7)); for (const f of around(p)) k.pane(B.stone, f, 0, f.long, CAP, LEDGE, 0); k.lid(B.lead, p, LEDGE); for (const u of [-39.8, -36.6, -33.4]) k.turned(B.granite, u, s * 21.2, [[0.44, STREET], [0.4, CAP]], 14); d.balustrade(wall([-40.4, 23.6], [-40.4, 20.6]), 0, 3, LEDGE, RAIL, { m: B.trim }); d.balustrade(wall([-40.4, 20.6], [-32.8, 20.6]), 0, 7.6, LEDGE, RAIL, { m: B.trim }); }

    // ---------- The hall: iron columns and arches, slate slopes and a raised glass roof ----------
    const [U0, U1, V0, V1, C] = [-32.4, 31.4, 7.6, 24, 15.8], step = (U1 - U0) / 12;
    const tier = (m, a, za, b, zb) => { roof(m, [a[0], a[2], za], [a[1], a[2], za], [b[1], b[2], zb], [b[0], b[2], zb]); roof(m, [a[1], a[2], za], [a[1], a[3], za], [b[1], b[3], zb], [b[1], b[2], zb]); roof(m, [a[1], a[3], za], [a[0], a[3], za], [b[0], b[3], zb], [b[1], b[3], zb]); roof(m, [a[0], a[3], za], [a[0], a[2], za], [b[0], b[2], zb], [b[0], b[3], zb]); };
    const low = [U0 - 0.5, U1 + 0.5, V0 - 0.4, V1 + 0.4], mid = [-28.6, 28.8, 10, 21.6], top = [-26, 26, 12.5, 19.1], ridge = [-24.4, 24.4, C - 0.02, C + 0.02];
    tier(B.slate, low, 30.7, mid, 32.3); tier(B.sky, mid, 32.32, top, 33.6); tier(B.sky, [top[0] - 0.3, top[1] + 0.3, top[2] - 0.3, top[3] + 0.3], 34.3, ridge, 36.8); for (const f of around(plan(box(...top)))) { k.pane(B.white, f, 0, f.long, 33.5, 34.4, 0); for (let u = 0.6; u < f.long; u += 1.2) k.block(B.iron, f, u - 0.35, u + 0.35, 33.75, 34.2, 0, 0.03); }
    { const line = (a, b, r = 0.06) => k.s.bar(B.iron, [a[0], a[2] + 0.06, -s * a[1]], [b[0], b[2] + 0.06, -s * b[1]], -r, r); for (let i = 0; i <= 26; i++) { const u = -26 + i * 2; for (const v of [top[2] - 0.3, top[3] + 0.3]) line([u, v, 34.3], [Math.max(-24.4, Math.min(24.4, u)), C, 36.8]); for (const [v, w] of [[mid[2], top[2]], [mid[3], top[3]]]) line([u, v, 32.32], [u, w, 33.6]); } line([-24.4, C, 36.8], [24.4, C, 36.8], 0.14); d.box(B.lead, ...yard(-24.4, 24.4, C - 0.4, C + 0.4), 36.7, 37); }
    // Undersides, so that the hall has a ceiling, and the lamps that hang in it.
    k.s.quad(B.white, ...[[low[0], low[2]], [low[0], low[3]], [low[1], low[3]], [low[1], low[2]]].map(([u, v]) => [u, 30.62, -v * s])[s > 0 ? "slice" : "reverse"]()); for (let i = 1; i < 12; i += 2) { const u = U0 + step * i; k.turned(B.iron, u, s * C, [[0.02, 28.4], [0.02, 30.6]], 4); k.turned(B.lamp, u, s * C, [[0.15, 27.3], [0.42, 27.9], [0.2, 28.3], [0.05, 28.5]], 8); }
    for (let i = 0; i <= 12; i++) { const u = U0 + step * i; for (const [v, g] of [[V0 + 0.6, 1], [V1 - 0.8, -1]]) { k.turned(B.iron, u, s * v, [[0.22, STREET], [0.22, 24.2], [0.13, 24.4], [0.12, 28.4], [0.24, 28.6], [0.12, 28.8], [0.12, 30.6]], 8); const p = (t) => [u, 28.6 + 2 * Math.sin((t * Math.PI) / 2), -s * (v + g * 5 * (1 - Math.cos((t * Math.PI) / 2)))]; for (let j = 0; j < 5; j++) k.s.bar(B.iron, p(j / 5), p((j + 1) / 5), -0.08, 0.08); } }
    // Open ends: slats high up between iron columns.
    for (const [a, b] of [[[U0, V1], [U0, V0]], [[U1, V0], [U1, V1]]]) { const f = wall(a, b); for (const u of [0.3, 4.4, 8.2, 12, f.long - 0.3]) { const [x, , z] = f.at(u, 0, 0); if (u < 1 || u > f.long - 1 || u === 8.2) { if (u !== 8.2) k.turned(B.iron, x, -z, [[0.26, STREET], [0.26, 24.4], [0.17, 24.6], [0.16, 30.6]], 10); } else k.turned(B.iron, x, -z, [[0.26, STREET], [0.26, 24.4], [0.17, 24.6], [0.16, 30.6]], 10); } for (let y = 28.2; y < 30.5; y += 0.34) k.block(B.iron, f, 0, f.long, y, y + 0.16, -0.12, 0.08); k.block(B.iron, f, 0, f.long, 27.4, 27.55, -0.1, 0.1); for (let u = 0; u + 1 < f.long; u += 1.02) { k.s.bar(B.iron, f.at(u, 27.5), f.at(u + 1, 28.2), -0.04, 0.04); k.s.bar(B.iron, f.at(u, 28.2), f.at(u + 1, 27.5), -0.04, 0.04); } }
    shops(wall([31, 7.6], [-31.8, 7.6]), 30.4); roof(B.lead, [-25.4, 3.4, 28.9], [31, 3.4, 28.9], [31, 7.6, 28.7], [-25.4, 7.6, 28.7]);
  }

  // ---------- The middle range, with a raised roof and a white front to the west ----------
  for (const f of [side([-25.4, -3.4], [31, -3.4]), side([31, 3.4], [-25.4, 3.4])]) { const n = 18; k.wall(B.white, f, 0, f.long, 28.6, 30.6, 0, bays(0, f.long, n).map((u) => d.hole(f, u, 2.2, 29.1, 30.2, { cols: 4, rows: 1, deep: 0.1 }))); } d.ridged(B.slate, -25.6, 31.4, -3.8, 3.8, 30.5, 31.9, { along: "u", wall: B.white });
  { const f = side([-31.8, 7.6], [-31.8, -7.6]), c = f.long / 2; shops(f, LEDGE, { m: B.stone }); k.wall(B.white, f, 0, f.long, LEDGE, 29.7, 0, bays(0.6, f.long - 0.6, 5).map((u) => d.hole(f, u, 2.1, LEDGE + 0.2, 29.3, { cols: 4, rows: 3, deep: 0.12 }))); d.cornice(f, 0, f.long, 29.9, { out: 0.35, h: 0.3, m: B.white, ends: [1, 1] }); d.pediment(f, c, 4.4, 29.9, 2.2, -0.4, 0.05, { m: B.white, trim: B.white, thick: 0.3, out: 0.35 }); k.hoop(B.trim, f, [c, 30.1], [[1.5, 0.06], [1.5, 0.2], [1.2, 0.2], [1.2, 0.08], [0.01, 0.08]], 20, 0, 0.5); }
  for (const f of [side([-31.8, -7.6], [-25.4, -7.6]), side([-25.4, 7.6], [-31.8, 7.6]), side([-25.4, -7.6], [-25.4, 7.6])]) k.pane(B.white, f, 0, f.long, 28.6, 29.8, 0); k.lid(B.lead, box(-31.8, -25.4, -7.6, 7.6), 29.8); d.ridged(B.slate, -31.8, -25, -4.6, 4.6, 29.8, 32, { along: "u", wall: B.white });
  colonnade(side([-34.6, 7.6], [-34.6, -7.6]), { n: 6, deep: 2.8 }); for (const f of [side([-34.6, -7.6], [-31.8, -7.6]), side([-31.8, 7.6], [-34.6, 7.6])]) { k.block(B.stone, f, 0, f.long, CAP, LEDGE, -0.8, 0); d.balustrade(f, 0, f.long, LEDGE, RAIL, { m: B.trim }); } for (const v of [-6, 6]) { d.box(B.brick, -30, -28.4, v - 0.5, v + 0.5, 29.6, 32.6); for (const g of [-0.4, 0.4]) k.turned(B.pot, -29.2 + g, v, [[0.15, 32.6], [0.12, 33.2]], 6); }

  // ---------- The east front: a long row of columns with glass houses on the terrace above ----------
  colonnade(side([40.4, -23.2], [40.4, 23.2]), { deep: 9 }); for (const [a, b] of [[-23.4, -8], [-7.6, 7.6], [8, 23.4]]) { const g = side([38.4, a], [38.4, b]); k.pane(B.sky, g, 0, g.long, LEDGE, 28.7, 0); for (let u = 0; u <= g.long; u += 1.28) k.block(B.white, g, u - 0.05, u + 0.05, LEDGE, 28.7, 0, 0.06); for (const w of [side([31.6, a], [38.4, a]), side([38.4, b], [31.6, b])]) k.pane(B.sky, w, 0, w.long, LEDGE, 28.7, 0); d.ridged(B.sky, 31.6, 38.6, a - 0.1, b + 0.1, 28.7, 30.7, { along: "v", hip: 1.6, wall: B.white, cap: B.white }); }
  { const f = side([31.2, -7.6], [31.2, 7.6]); shops(f, 30.4, { m: B.stone }); }
}, {
  zero: ZERO, turn: 35.46, building: "w633369346", id: "covent-garden-market", name: "Covent Garden Market", at: [51.511978, -0.12274], ways: [[6.6, 3.6, [-35, 15.8], [42, 15.8]], [6.6, 3.6, [-35, -15.8], [42, -15.8]]],
  notes: "Plan and heights are from the Environment Agency's laser scans. Fronts and halls are estimated from photos. The sunken yard in the south hall is drawn level, and the shops inside are simplified. Names are left out.",
});
