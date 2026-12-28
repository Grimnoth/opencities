// Draws All Souls, Langham Place: a round porch, a round tower and a thin spire in front of a plain church.
//   node site/scripts/art/london-all-souls.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, arc, around, bays, landmark, side } from "./london-kit.mjs";

const ZERO = 27.46, C = [-0.8, -13.2]; // The ground, and the middle of the tower.
const B = { ...M, stone: "stone #c9b48f", trim: "stone #d6c6a5", dark: "stone #a8997c" }; // Bath stone.
const { cos, sin, PI } = Math;

await landmark((d) => {
  const { k } = d, [cu, cv] = C, round = (r, n, from = 0) => around(arc(C, r, from, from + 360, n).slice(0, -1));

  // The church, with two rows of windows on its long sides.
  const plan = [[-13.5, -7.3], [11.7, -7.3], [11.7, 16.3], [9.4, 16.3], [9.4, 20.6], [-10.2, 20.6], [-10.2, 16.3], [-13.5, 16.3]], walls = around(plan);
  for (const [i, f] of walls.entries()) {
    const long = i === 1 || i === 7, at = long ? bays(1.2, f.long - 1.2, 5) : [];
    d.front(f, 0, f.long, 26, 37.9, [{ y: [33.3, 36.6], w: 1.7, at, arch: true, cols: 4, rows: 4, m: B.trim }, { y: [29.4, 31.6], w: 1.5, at, cols: 4, rows: 3, m: B.trim }], { m: B.stone });
    d.band(f, 0, f.long, 32.2, 32.5, 0.1, B.trim, [i === 2 || i === 5 || i === 6 ? -1 : 1, i === 1 || i === 4 || i === 5 ? -1 : 1]);
    d.band(f, 0, f.long, 26, 28.6, 0.12, B.dark, [1, 1]);
    d.cornice(f, 0, f.long, 38.7, { out: 0.7, h: 0.9, m: B.trim, teeth: 0.5, ends: [1, 1] });
  }
  k.lid(B.lead, plan, 38.72);
  d.ridged(B.slate, -8.8, 7.2, -4, 20.6, 38.9, 43.4, { along: "v", hip: 2.5, over: 0.3, cap: B.lead });
  // Two doors in the front, on both sides of the porch.
  for (const u of [2.6, 22.6]) { const h = d.hole(walls[0], u, 1.3, 28.7, 31.2, { fill: d.plain(B.door), deep: 0.25 }); d.dress(walls[0], h, 0, { hood: "flat", m: B.trim, sill: false }); k.pane(B.door, walls[0], h.u0, h.u1, h.y0, h.y1, 0.05); }

  // Round steps, and the wall behind the columns.
  for (let i = 0; i < 6; i++) d.prism(B.dark, B.dark, arc(C, 9.3 - i * 0.33, 0, 360, 48).slice(0, -1), 26.5, 27.78 + i * 0.2);
  d.drum(B.stone, arc(C, 4.9, 0, 360, 32).slice(0, -1), 28.7, 36.4, (f, i) => (i % 4 === 1 && i > 14 ? d.hole(f, f.long / 2, 0.86, 29.1, i === 25 || i === 21 ? 31.6 : 31, { cols: 3, rows: 5 }) : null));
  for (const f of round(4.9, 32)) d.band(f, 0, f.long, 32.3, 32.6, 0.1, B.trim, [0.1, 0.1]);

  // The porch: twelve Ionic columns, their entablature and a balustrade.
  const face = (a, r) => side([cu + cos(a) * r + sin(a), cv + sin(a) * r - cos(a)], [cu + cos(a) * r - sin(a), cv + sin(a) * r + cos(a)]);
  for (let i = 0; i < 12; i++) { const f = face(PI * (1 + i / 11), 6.75); d.column(f, 1, 0, 28.75, 36.2, 0.5, { cap: "ionic", m: B.stone, trim: B.trim, n: 16 }); }
  const ring = arc(C, 7.2, 0, 360, 56).slice(0, -1);
  k.lid(B.stone, ring.slice().reverse(), 36.2, false);
  for (const f of around(ring)) { k.pane(B.stone, f, 0, f.long, 36.2, 37.6, 0); d.band(f, 0, f.long, 36.75, 36.88, 0.08, B.trim, [0.06, 0.06]); d.cornice(f, 0, f.long, 38.3, { out: 0.65, h: 0.75, m: B.trim, ends: [0.06, 0.06] }); }
  k.lid(B.lead, ring, 38.32);
  for (const f of round(7.35, 14, 6)) d.balustrade(f, 0, f.long, 38.3, 39.55, { every: 9, m: B.trim, gap: 0.42 });

  // The tower: a plain drum with clocks, a ring of Corinthian columns, and the spire.
  k.turned(B.stone, cu, cv, [[4.3, 38.3], [4.3, 38.9], [4.05, 39.2], [3.95, 43.6], [4.25, 43.8], [4.3, 44.1], [3.6, 44.3]], 40);
  for (let q = 0; q < 4; q++) {
    const f = face((q * PI) / 2, 3.95); k.block(B.trim, f, 0.02, 1.98, 40.7, 43.1, -0.4, 0.12); k.pane(B.door, f, 0.2, 1.8, 41, 42.75, 0.16);
    k.hoop(B.gold, f, [1, 41.87], [[0.74, 0.17], [0.74, 0.19], [0.66, 0.19]], 20); k.block(B.gold, f, 0.97, 1.03, 41.87, 42.4, 0.17, 0.2); k.block(B.gold, f, 1, 1.35, 41.84, 41.9, 0.17, 0.2);
  }
  d.drum(B.stone, arc(C, 2.75, 11.25, 371.25, 16).slice(0, -1), 44.2, 49, (f, i) => (i % 2 ? d.hole(f, f.long / 2, 0.7, 44.7, 48.4, { fill: d.plain(B.door), deep: 0.2 }) : null));
  d.ring(cu, cv, 3.35, 44.3, 49, 12, 0.29, { cap: "leaf", m: B.stone, sides: 12, turn: 0.5 });
  k.turned(B.trim, cu, cv, [[2.7, 49], [3.65, 49], [3.65, 49.55], [3.75, 49.6], [4.15, 49.95], [4.2, 50.2], [2, 50.25]], 40);
  for (const f of round(3.75, 12)) d.balustrade(f, 0, f.long, 50.2, 51.1, { every: 9, m: B.trim, d0: -0.25, gap: 0.33 });
  k.turned(B.stone, cu, cv, [[2.15, 50.2], [2.15, 50.8], [1.95, 51], [0.12, 66.6], [0.16, 66.7], [0.01, 67.2]], 16);
}, { zero: ZERO, turn: -29.3, building: "w27922125", id: "all-souls-langham-place", name: "All Souls, Langham Place", at: [51.518136, -0.143056], notes: "Plan and heights up to the foot of the spire are from the Environment Agency's laser scans. The columns, clocks and the length of the spire are estimated from photos. The sides of the church are simplified." });
