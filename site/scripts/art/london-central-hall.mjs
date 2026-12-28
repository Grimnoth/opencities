// Draws Methodist Central Hall: four heavy corner blocks with columns, high arms between them, and a great square dome.
//   node site/scripts/art/london-central-hall.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, box, landmark, side } from "./london-kit.mjs";

const ZERO = 3.71, STREET = 3.8, LOW = STREET - 1.5, BASE = 9.4, CAP = 17, LEDGE = 19.5, C = [-2, 0.6]; // The map's ground, the street, the columns' foot and top, the main cornice, and the dome's middle.
const B = { ...M, stone: "stone #c9c3b4", trim: "stone #d8d2c4", block: "ashlar #bdb6a6", dome: "lead #9aa1a6" };

await landmark((d) => {
  const { k } = d, sign = [-1, 1];
  const ledge = (f, e) => { k.pane(B.stone, f, 0, f.long, CAP, LEDGE - 0.6, 0.05); d.cornice(f, 0, f.long, LEDGE, { out: 0.85, h: 0.9, m: B.trim, teeth: 0.5, ends: e }); };
  /** A front with columns and tall arched windows between rough stone corners. */
  const front = (f, n = 3, { e = [1, 1], wide = 3.1, round = true } = {}) => {
    const c = f.long / 2, at = Array.from({ length: n }, (_, i) => c + (i - (n - 1) / 2) * wide), low = at.map((u) => d.hole(f, u, 1.7, 4.6, 7.4, { cols: 4, rows: 3 })), high = at.map((u) => d.hole(f, u, 1.8, BASE + 0.7, 14.6, { arch: true, cols: 4, rows: 6, deep: 0.45 })), edge = (n * wide) / 2 + 0.7;
    k.wall(B.stone, f, 0, f.long, LOW, BASE - 0.6, 0, low); d.courses(B.block, f, 0, f.long, STREET, 8, { pitch: 0.7, holes: low }); d.band(f, 0, f.long, 8, 8.3, 0.35, B.trim, e); d.band(f, 0, f.long, BASE - 0.6, BASE, 0.2, B.trim, e);
    k.wall(B.stone, f, 0, f.long, BASE, CAP, 0, high); for (const h of high) d.dress(f, h, 0, { m: B.trim, sill: false, key: 0.5 });
    for (const [a, b] of [[0, c - edge], [c + edge, f.long]]) if (b - a > 0.6) { d.courses(B.block, f, a, b, BASE, CAP, { pitch: 0.55 }); if (b - a > 2.2) { k.hoop(B.trim, f, [(a + b) / 2, 15], [[0.8, 0.05], [0.8, 0.3], [0.01, 0.4]], 12); k.block(B.trim, f, (a + b) / 2 - 0.9, (a + b) / 2 + 0.9, 15.9, 16.4, 0, 0.3); } }
    for (const u of at) { k.block(B.trim, f, u - 0.85, u + 0.85, 15.1, 16.4, 0, 0.22); k.pane(B.glass, f, u - 0.85, u + 0.85, 17.4, 18.2, 0.08); }
    for (let i = 0; i <= n; i++) { const u = c + (i - n / 2) * wide; if (round) { k.block(B.trim, f, u - 0.6, u + 0.6, BASE - 0.6, BASE + 0.1, 0, 1); d.column(f, u, 0.42, BASE + 0.1, CAP, 0.42, { cap: "leaf", m: B.stone, trim: B.trim }); k.block(B.trim, f, u - 0.5, u + 0.5, CAP, LEDGE - 0.6, 0, 0.8); } else d.pilaster(f, u, 0.85, BASE, CAP, { cap: "leaf", m: B.stone, trim: B.trim, out: 0.3 }); }
    ledge(f, e);
  };

  // ---------- The four corner blocks, each with a plain attic that has curved ends ----------
  for (const [u0, u1, v0, v1, skip] of [[4.6, 24.4, 13.4, 28, 0], [4.6, 24.6, -26.6, -13.4, 2], [-28, -8.6, 15, 28, 0], [-28, -8.6, -26.6, -15, 2]]) {
    around(box(u0, u1, v0, v1)).forEach((f, i) => { if (i !== skip) front(f, 3, { wide: f.long > 15 ? 3.3 : 2.6, round: i % 2 === 0 || u0 > 0 }); }); k.lid(B.lead, box(u0, u1, v0, v1), LEDGE + 0.02);
    const [a, b] = [(u0 + u1) / 2 - 5.6, (u0 + u1) / 2 + 5.6], end = skip ? [v0 + 0.7, v1 + 3] : [v0 - 3, v1 - 0.7];
    for (const f of around(box(a, b, ...end))) { k.pane(B.stone, f, 0, f.long, LEDGE, 23, 0); k.pane(B.trim, f, 1, f.long - 1, 20.3, 22.3, 0.08); d.cornice(f, 0, f.long, 23.4, { out: 0.35, h: 0.5, m: B.trim, ends: [1, 1] }); } k.lid(B.lead, box(a, b, ...end), 23.42);
    const g = skip ? side([a, end[0]], [b, end[0]]) : side([b, end[1]], [a, end[1]]); for (const curl of [[[5.6, 0], [7.5, 0], [6.9, 0.7], [6.3, 1.5], [6, 2.6], [5.6, 3.2]], [[-7.5, 0], [-5.6, 0], [-5.6, 3.2], [-6, 2.6], [-6.3, 1.5], [-6.9, 0.7]]]) k.slab(B.trim, g, curl.map(([x, y]) => [g.long / 2 + x, LEDGE + y]), -1.2, -0.1);
  }

  // ---------- The lower fronts between the blocks ----------
  front(side([4.6, 20.4], [-8.6, 20.4]), 3, { wide: 3.2, e: [-1, -1], round: false }); front(side([-8.6, -19.8], [4.6, -19.8]), 3, { wide: 3.2, e: [-1, -1], round: false }); front(side([-29.2, 18.4], [-29.2, -16]), 7, { wide: 3.4 });
  for (const [a, b] of [[[-28, 18.4], [-29.2, 18.4]], [[-29.2, -16], [-28, -16]]]) { const f = side(a, b); k.pane(B.stone, f, 0, f.long, LOW, LEDGE, 0); }
  // The entrance front: a bow in the middle with a tall window and doors under it.
  const bow = [[26, -13.4], [26, -6], [27.8, -4.2], [28.7, 0.6], [27.8, 5.4], [26, 7.2], [26, 13.4]];
  for (let i = 0; i < 6; i++) {
    const f = side(bow[i], bow[i + 1]), c = f.long / 2, mid = i > 0 && i < 5, e = [0.2, 0.2];
    if (!mid) { front(f, 1, { e: [1, 1], wide: 3.2 }); continue; }
    const door = d.hole(f, c, 1.6, STREET + 0.3, 7.4, { fill: d.plain(B.door), deep: 0.5 }), tall = d.hole(f, c, i === 2 || i === 3 ? 2.6 : 1.1, BASE + 0.7, 16.2, { arch: true, cols: 4, rows: 7, deep: 0.45 }); k.wall(B.stone, f, 0, f.long, LOW, BASE, 0, i === 2 || i === 3 ? [door] : []); k.wall(B.stone, f, 0, f.long, BASE, CAP, 0, [tall]); d.dress(f, tall, 0, { m: B.trim, key: 0.4 });
    d.band(f, 0, f.long, 8, 8.3, 0.35, B.trim, e); d.band(f, 0, f.long, BASE - 0.6, BASE, 0.2, B.trim, e); ledge(f, e); d.column(f, 0.1, 0.4, BASE, CAP, 0.42, { cap: "leaf", m: B.stone, trim: B.trim }); if (i === 4) d.column(f, f.long, 0.4, BASE, CAP, 0.42, { cap: "leaf", m: B.stone, trim: B.trim }); d.balustrade(f, 0, f.long, LEDGE, 20.7, { every: 9 }); d.steps(f, 0, f.long, STREET, STREET + 0.4, 0, 0.5);
  }
  for (const [a, b] of [[[24.6, -13.4], [26, -13.4]], [[26, 13.4], [24.4, 13.4]]]) { const f = side(a, b); k.pane(B.stone, f, 0, f.long, LOW, LEDGE, 0); }
  k.lid(B.lead, [...bow, [13, 13.4], [13, -13.4]], LEDGE + 0.02);
  // Attics behind these fronts.
  for (const p of [box(12, 25, -13, 13), box(-28.6, -14, -15.4, 17.8)]) { for (const f of around(p)) { d.front(f, 0, f.long, LEDGE, 23, f.long > 20 ? [{ y: [20.7, 22.1], w: 1.5, at: [3, f.long - 3], rows: 2, m: B.trim }] : [], { m: B.stone }); d.cornice(f, 0, f.long, 23.4, { out: 0.4, h: 0.5, m: B.trim, ends: [1, 1] }); } k.lid(B.lead, p, 23.42); }
  d.prism(B.lead, B.lead, box(-27.6, -23, -7, 7.6), 23.4, 26);

  // ---------- The four high arms, with columns and a curved gable ----------
  const arms = [[box(12, 24.4, -8.8, 9.8), 1], [box(-13.6, 9.2, 13, 21), 2], [box(-21.6, -15, -8.2, 9), 3], [box(-13.6, 9.2, -19.6, -12), 0]];
  for (const [p, out] of arms) {
    around(p).forEach((f, i) => {
      const c = f.long / 2, y = 24.6, top = 30.4, e = [1, 1];
      d.band(f, 0, f.long, 24.3, y, 0.2, B.trim, e); k.pane(B.stone, f, 0, f.long, LEDGE + 0.1, 24.3, 0);
      if (i !== out) k.pane(B.stone, f, 0, f.long, y, 31, 0);
      else {
        const at = [-1, 0, 1].map((g) => c + g * 3.5), holes = at.map((u, j) => d.hole(f, u, 1.7, 25.4, j === 1 ? 29 : 28.4, { arch: j === 1, cols: 3, rows: 5, deep: 0.5 })); k.wall(B.stone, f, 0, f.long, y, top, 0, holes); for (const h of holes) d.dress(f, h, 0, { m: B.trim });
        d.courses(B.block, f, 0, c - 6.2, y, top, { pitch: 0.6 }); d.courses(B.block, f, c + 6.2, f.long, y, top, { pitch: 0.6 }); for (const g of [-5.7, -4.9, -2.15, -1.35, 1.35, 2.15, 4.9, 5.7]) d.column(f, c + g, 0.35, y, top, 0.3, { cap: "ionic", m: B.stone, trim: B.trim, n: 12 }); k.block(B.trim, f, c - 6.2, c + 6.2, top, 31, 0, 0.7);
      }
      d.cornice(f, 0, f.long, 31.6, { out: 0.8, h: 0.8, m: B.trim, teeth: 0.5, ends: e });
      if (i === out) d.pediment(f, c, 7, 31.6, 2.9, -2, 0.35, { curved: true, m: B.stone, trim: B.trim, thick: 0.45, out: 0.55 });
    });
    k.lid(B.lead, p, 31.62); const [u0, u1, v0, v1] = [p[0][0], p[1][0], p[0][1], p[2][1]], along = out % 2 ? "u" : "v", w = 7;
    const line = Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * 2 - 1; return [t * w, 31.6 + 3.3 * (1 - t * t)]; }), mid = along === "u" ? (v0 + v1) / 2 : (u0 + u1) / 2;
    for (let i = 0; i < 8; i++) { const q = (j, s) => (along === "u" ? [s, mid + line[j][0], line[j][1]] : [mid + line[j][0], s, line[j][1]]), [s0, s1] = along === "u" ? [u0 + 0.3, u1 - 0.3] : [v0 + 0.3, v1 - 0.3]; d.roof(B.lead, q(i, s0), q(i, s1), q(i + 1, s1), q(i + 1, s0)); }
  }

  // ---------- The dome: square with rounded corners ----------
  const shape = (r, n = 64, p = 4.5) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, c = Math.cos(a), t = Math.sin(a), q = r / (Math.abs(c) ** p + Math.abs(t) ** p) ** (1 / p); return [C[0] + q * c, C[1] + q * t]; });
  const skin = (m, steps) => k.s.skin(m, steps.map(([r, z, p = 4.5]) => shape(r, 64, p).map(([u, v]) => [u, z, -v])));
  for (const f of around(shape(14.9, 32))) { k.pane(B.stone, f, 0, f.long, 23, 38.6, 0); d.cornice(f, 0, f.long, 39.4, { out: 0.7, h: 0.9, m: B.trim, ends: [0.1, 0.1] }); } k.lid(B.trim, shape(14.9, 32), 39.42);
  skin(B.dome, [[14.5, 39.4], [14.4, 40.6], [14.1, 41.6], [13.4, 43.4], [12.2, 45.6], [10.4, 47.7], [8.2, 49.3], [6.6, 50.2], [6.3, 50.9]]);
  for (let i = 0; i < 64; i++) { const steps = [[14.42, 40.6], [14.12, 41.6], [13.42, 43.4], [12.22, 45.6], [10.42, 47.7], [8.22, 49.3], [6.6, 50.2]], at = steps.map(([r, z]) => [...shape(r + 0.05)[i], z]); if (i % 2) for (let j = 0; j < 6; j++) d.bar(B.lead, at[j], at[j + 1], 0.09, 0.1); }
  skin(B.trim, [[6.3, 50.9], [6.9, 51], [6.9, 51.5], [6.2, 51.6]]); k.lid(B.lead, shape(6.3), 51.5);
  for (let q = 0; q < 4; q++) {
    const a = (q * Math.PI) / 2, [e, n] = [Math.cos(a), Math.sin(a)], f = side([C[0] + e * 13 + n, C[1] + n * 13 - e], [C[0] + e * 13 - n, C[1] + n * 13 + e]);
    k.hoop(B.trim, f, [1, 43.7], [[1.25, -1.6], [1.25, 0.75], [0.8, 0.75], [0.8, 0.6]], 16); k.hoop(B.glass, f, [1, 43.7], [[0.85, 0.6], [0.01, 0.6]], 16);
    // Carved groups at the corners of the dome, and small vases around the lantern.
    const [x, y] = [C[0] + (e - n) * 12.6, C[1] + (n + e) * 12.6]; k.block(B.trim, side([x - 1.3, y], [x + 1.3, y]), 0, 2.6, 39.4, 40.6, -1.3, 1.3); for (const [u, v, h] of [[-0.7, -0.5, 2], [0.7, 0.4, 2.1], [0, 0, 2.7]]) d.figure(x + u, y + v, 40.6, h, B.lead); d.urn(C[0] + (e - n) * 5.4, C[1] + (n + e) * 5.4, 51.5, 2.4, B.lead);
  }
  const tier = (h, z0, z1, holes) => { for (const f of around(box(C[0] - h, C[0] + h, C[1] - h, C[1] + h))) k.wall(B.dome, f, 0, f.long, z0, z1, 0, holes ? [d.hole(f, h, h * 0.95, z0 + 0.8, z1 - 0.6, { arch: true, fill: d.plain(B.door), deep: 0.3 })] : []); };
  tier(3.4, 51.5, 53.4); d.k.lid(B.lead, box(C[0] - 3.4, C[0] + 3.4, C[1] - 3.4, C[1] + 3.4), 53.4); tier(2.4, 53.4, 58, true); for (const e of sign) for (const n of sign) { d.box(B.dome, C[0] + e * 2.55 - 0.4, C[0] + e * 2.55 + 0.4, C[1] + n * 2.55 - 0.4, C[1] + n * 2.55 + 0.4, 53.4, 58); }
  d.box(B.dome, C[0] - 3.2, C[0] + 3.2, C[1] - 3.2, C[1] + 3.2, 58, 58.5); skin(B.dome, [[2.7, 58.5, 8], [2.2, 59.4, 8], [1.9, 60.2, 8], [1.9, 60.8, 8], [1.2, 61.6, 6], [0.5, 62.4, 4], [0.1, 62.6, 2]]); d.ball(...C, 62.4, 0.45, B.gold); k.turned(B.gold, ...C, [[0.1, 63.3], [0.03, 65.4]], 6); d.box(B.gold, C[0] - 0.45, C[0] + 0.45, C[1] - 0.05, C[1] + 0.05, 64.3, 64.5);
}, {
  zero: ZERO, turn: -1.58, building: "w185101970", id: "methodist-central-hall", name: "Methodist Central Hall", at: [51.500011, -0.130039], notes: "Plan and heights are from the Environment Agency's laser scans. The fronts are estimated from photos. The words over the entrance are left out, and the carving is simplified.",
});
