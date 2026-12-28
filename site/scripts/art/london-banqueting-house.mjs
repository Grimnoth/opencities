// Draws the Banqueting House on Whitehall: two orders of columns over a rough basement, with a balustrade around the roof.
//   node site/scripts/art/london-banqueting-house.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, box, landmark, mix, moved, side } from "./london-kit.mjs";

const ZERO = 4.01, STREET = 4, U = [-12, 9.4], V = [-21, 16.2]; // The map's ground, the street, and the plan.
const B = { ...M, stone: "stone #d8d3c7", trim: "stone #e2ddd1", block: "ashlar #cfc9bb" };

await landmark((d) => {
  const { k } = d, base = 7.9, mid = 17.2, top = 26.1;
  // The long fronts: seven bays, with columns around the middle three and flat piers beside the others.
  const front = (f, round) => {
    const inset = 2.6, bay = (f.long - 2 * inset) / 7, at = Array.from({ length: 7 }, (_, i) => inset + bay * (i + 0.5)), lines = Array.from({ length: 8 }, (_, i) => inset + bay * i);
    const small = d.front(f, 0, f.long, STREET - 1.5, base - 0.3, [{ y: [5.1, 6.4], w: 1.1, at, frame: 0, cols: 3, rows: 2, deep: 0.45 }], { m: B.stone });
    d.courses(B.block, f, 0, f.long, STREET, base - 0.3, { pitch: 0.62, holes: small, out: 0.12 });
    d.band(f, 0, f.long, base - 0.3, base, 0.3, B.trim, [1, 1]);
    d.front(f, 0, f.long, base, mid - 1.1, [{ y: [9.5, 13.6], w: 1.75, at, cols: 4, rows: 6, m: B.trim, frame: 0.24 }], { m: B.stone });
    d.front(f, 0, f.long, mid, top - 1.2, [{ y: [18.4, 22.2], w: 1.75, at, cols: 4, rows: 6, m: B.trim, frame: 0.24, hood: "flat" }], { m: B.stone });
    at.forEach((u, i) => d.dress(f, { u0: u - 0.88, u1: u + 0.88, y0: 9.5, y1: 13.6 }, 0, { m: B.trim, frame: 0, sill: false, hood: i % 2 ? "seg" : "tri" }));
    for (const u of at) d.balustrade(moved(f, 0.35), u - 1.15, u + 1.15, base, 9.3, { every: 9, d0: -0.3 });
    // The entablatures, which step forward over every column.
    k.pane(B.trim, f, 0, f.long, mid - 1.1, mid, 0.06); d.cornice(f, 0, f.long, mid, { out: 0.5, h: 0.55, m: B.trim, teeth: 0.42, ends: [1, 1] });
    k.pane(B.stone, f, 0, f.long, top - 1.3, top, 0.06); d.cornice(f, 0, f.long, top, { out: 0.75, h: 0.75, m: B.trim, teeth: 0.5, ends: [1, 1] });
    for (const [i, u] of lines.entries()) {
      const col = round && i > 1 && i < 6, out = col ? 0.72 : 0.26, w = 0.5;
      for (const [y0, y1, e, cap] of [[base, mid - 1.1, 0.75, "ionic"], [mid, top - 1.2, 0.95, "leaf"]]) {
        k.block(B.stone, f, u - 0.66, u + 0.66, y0, y0 + e, 0, out + 0.2);
        if (col) d.column(f, u, 0.32, y0 + e, y1, 0.44, { cap, m: B.stone, trim: B.trim, n: 16 }); else d.pilaster(f, u, 0.86, y0 + e, y1, { cap, m: B.stone, trim: B.trim, out: 0.2 });
      }
      for (const [y, h] of [[mid, 1.1], [top, 1.2]]) { k.block(B.trim, f, u - w, u + w, y - h, y - h * 0.45, 0, out + 0.04); d.cornice(f, u - w, u + w, y + 0.01, { from: out, out: 0.5, h: 0.5, m: B.trim }); k.block(B.trim, f, u - w, u + w, y - 0.5, y, 0, out); }
    }
    for (const u of [0.55, f.long - 0.55]) for (const [y0, y1, e, cap] of [[base, mid - 1.1, 0.75, "ionic"], [mid, top - 1.2, 0.95, "leaf"]]) { k.block(B.stone, f, u - 0.55, u + 0.55, y0, y0 + e, 0, 0.4); d.pilaster(f, u, 0.86, y0 + e, y1, { cap, m: B.stone, trim: B.trim, out: 0.2 }); }
    // Swags between the capitals of the upper order.
    for (const u of at) for (let j = 0; j < 8; j++) { const y = (t) => 24.35 - 0.62 * (1 - (2 * t - 1) ** 2), x = (t) => mix(u - 1.35, u + 1.35, t); d.k.slab(B.trim, f, [[x(j / 8), y(j / 8) - 0.14], [x((j + 1) / 8), y((j + 1) / 8) - 0.14], [x((j + 1) / 8), y((j + 1) / 8) + 0.14], [x(j / 8), y(j / 8) + 0.14]], 0, 0.16); }
  };
  const [u0, u1] = U, [v0, v1] = V;
  front(side([u0, v1], [u0, v0]), true); front(side([u1, v0], [u1, v1]), false);
  for (const [a, b] of [[[u0, v0], [u1, v0]], [[u1, v1], [u0, v1]]]) { const f = side(a, b); k.pane(B.stone, f, 0, f.long, STREET - 1.5, top, 0); d.cornice(f, 0, f.long, mid, { out: 0.5, h: 0.55, m: B.trim, ends: [1, 1] }); d.cornice(f, 0, f.long, top, { out: 0.75, h: 0.75, m: B.trim, ends: [1, 1] }); d.band(f, 0, f.long, base - 0.3, base, 0.3, B.trim, [1, 1]); }
  for (const [a, b] of [[[u0, v1], [u0, v0]], [[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]]]) { const f = side(a, b); d.balustrade(f, 0, f.long, top, 27.35, { every: f.long / 7, d0: -0.4, gap: 0.42 }); }
  k.lid(B.lead, box(u0, u1, v0, v1), top + 0.02);
  d.mansard(B.lead, B.lead, box(u0 + 1.4, u1 - 1.4, v0 + 1.4, v1 - 1.4), top + 0.3, 29.7, 6.2);
  // The entrance wing at the north end.
  const n = [side([8, v1], [8, 22]), side([8, 22], [-6.4, 22]), side([-6.4, 22], [-6.4, v1])];
  for (const f of n) { const c = f.long / 2, at = f.long > 10 ? [2.4, c, f.long - 2.4] : [c]; d.front(f, 0, f.long, STREET - 1.5, 25, [{ y: [9.5, 13], w: 1.4, at, m: B.trim, rows: 5 }, { y: [18.4, 21.4], w: 1.4, at, m: B.trim, rows: 5 }, { y: [4.6, 7], w: 1.4, at, m: B.trim }], { m: B.stone }); d.band(f, 0, f.long, base - 0.3, base, 0.2, B.trim, [1, 1]); d.band(f, 0, f.long, mid - 0.5, mid, 0.25, B.trim, [1, 1]); d.cornice(f, 0, f.long, 25.4, { out: 0.5, h: 0.6, m: B.trim, ends: [1, 1] }); }
  k.lid(B.lead, box(-6.4, 8, v1, 22), 25.42);
  // The railings on the street side.
  const w = side([u0, v1], [u0, v0]); for (let u = 0.2; u < w.long; u += 0.45) k.block(B.iron, w, u - 0.025, u + 0.025, STREET, STREET + 1.2, 1.9, 1.95); k.block(B.iron, w, 0.2, w.long, STREET + 1.05, STREET + 1.12, 1.88, 1.96);
}, { zero: ZERO, turn: 9.3, building: "w140470549", id: "banqueting-house", name: "Banqueting House", at: [51.504577, -0.12592], notes: "Plan and heights are from the Environment Agency's laser scans. The fronts are estimated from photos, and the carved swags are simplified." });
