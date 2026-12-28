// Draws St James's Palace: the Tudor gatehouse with its two turrets and clock, and the brick ranges around the courts.
//   node site/scripts/art/london-st-james-palace.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, grow, landmark, moved, side } from "./london-kit.mjs";

const ZERO = 7.37, STREET = 7.5, LOW = STREET - 1.5; // The map's ground, the street, and the foot of the walls.
const B = { ...M, brick: "brick #7f5f50", old: "brick #785848", trim: "stone #cdbb94", slate: "slate #5b5f66", blue: "paint #23303f" };

await landmark((d) => {
  const { k } = d;
  /** A Tudor window: two or three lights with flat arches, in a frame of pale stone. */
  const lights = (n) => (f) => (h, e) => {
    k.pane(B.glass, f, h.u0, h.u1, h.y0, h.y1, e); const w = (h.u1 - h.u0) / n;
    for (let i = 0; i <= n; i++) k.block(B.white, f, h.u0 + i * w - 0.06, h.u0 + i * w + 0.06, h.y0, h.y1, e, e + 0.1);
    for (const y of [h.y0, h.y1 - 0.12]) k.block(B.white, f, h.u0, h.u1, y, y + 0.12, e, e + 0.1); for (let y = h.y0 + 0.6; y < h.y1 - 0.3; y += 0.6) k.pane(B.white, f, h.u0, h.u1, y - 0.02, y + 0.02, e + 0.04);
  };
  const quoins = (f, h, from = 0) => { for (let y = h.y0, i = 0; y < h.y1 - 0.05; y += 0.4, i++) for (const g of [-1, 1]) { const w = i % 2 ? 0.45 : 0.26, u = g < 0 ? h.u0 : h.u1; k.block(B.trim, f, Math.min(u, u + g * w), Math.max(u, u + g * w), y, Math.min(h.y1, y + 0.4), from, from + 0.05); } k.block(B.trim, f, h.u0 - 0.3, h.u1 + 0.3, h.y1, h.y1 + 0.28, from, from + 0.12); k.block(B.trim, f, h.u0 - 0.3, h.u1 + 0.3, h.y0 - 0.22, h.y0, from, from + 0.1); };
  /** A brick range with windows on every side, battlements and a slate roof. */
  const range = (u0, u1, v0, v1, top, ridge = 0, { skip = [], floors = top > 16.5 ? 2 : 1, m = B.brick } = {}) => {
    for (const [i, f] of around(box(u0, u1, v0, v1)).entries()) {
      if (skip.includes(i)) continue; const at = bays(0.6, f.long - 0.6, Math.max(1, Math.round(f.long / 4.2))), holes = at.flatMap((u) => [d.hole(f, u, 1.9, 8.9, 11.2, { fill: lights(3), deep: 0.25 }), ...(floors > 1 ? [d.hole(f, u, 1.9, 13.4, 16, { fill: lights(3), deep: 0.25 })] : [])]);
      k.wall(m, f, 0, f.long, LOW, top, 0, holes); for (const h of holes) quoins(f, h); d.band(f, 0, f.long, top - 0.35, top - 0.15, 0.12, B.trim, [1, 1]); if (floors > 1) d.band(f, 0, f.long, 12.2, 12.4, 0.1, B.trim, [1, 1]); d.battlements(f, 0, f.long, top, { m, cap: B.trim });
    }
    k.lid(B.lead, box(u0, u1, v0, v1), top); if (ridge) d.ridged(B.slate, u0 + 0.9, u1 - 0.9, v0 + 0.9, v1 - 0.9, top + 0.1, ridge, { along: u1 - u0 > v1 - v0 ? "u" : "v", hip: 2.6, cap: B.lead });
  };

  // The ranges around Ambassadors' Court, Engine Court, Colour Court and Friary Court.
  range(-72, -10, 26.4, 39.3, 18, 20.8); range(-72.6, -58, 11, 38.9, 18.4, 21.2, { skip: [2] }); range(-10.2, 12, 34.6, 41.8, 17.6, 19.8); range(11.6, 28.6, -8, 42.4, 16.8, 18.6); range(38.6, 70, 35, 45, 17.6, 20.2); range(61, 70.6, -3, 45, 18.2, 20.9);
  range(31.6, 68, -3.6, 8.9, 16.6, 18.4); range(26, 54, -9, -3.5, 15.6, 17); range(70.4, 73, -7, 23, 11.8, 0, { floors: 1 }); range(9, 26.4, -31.4, -6, 17, 19.6); range(-36, 35.2, -43, -31.2, 19.4, 22.8); range(26.2, 32, -32, -8.6, 11.6, 0); range(35, 50, -45, -36, 13.6, 0); range(50, 67, -45, -36, 11, 0);
  range(-23, -9, -15, 0.6, 18.4, 21); range(-40, -26, -30, 4, 16.8, 18.8); range(-57, -43, -9, 4, 16.6, 19.4); range(-24.6, -8, -1, 7.6, 14.6, 16);
  range(-9, 21.6, -7, 7.2, 20.8, 24); k.turned(B.brick, -9, -13.5, [[11, LOW], [11, 12.4]], 28); k.turned(B.trim, -9, -13.5, [[11.1, 12.3], [11.1, 12.6]], 28); k.turned(B.lead, -9, -13.5, [[10.8, 12.6], [0.1, 13.8]], 28);
  for (const [u, v, w, l] of [[-60, 37, 3, 1.2], [-44, 28, 3, 1.2], [-28, 37, 3, 1.2], [-14, 32, 1.2, 3], [2, 36, 3, 1.2], [20, 30, 1.2, 3], [20, 15, 3, 1.2], [47, 36.4, 3, 1.2], [58, 43.4, 3, 1.2], [69, 24, 1.2, 3], [62.4, 10, 1.2, 3], [45, 1, 3, 1.2], [16, -20, 1.2, 3], [-28, -37, 1.2, 3], [-10, -32.4, 3, 1.2], [6, -32.4, 3, 1.2], [22, -37, 1.2, 3], [-33, -14, 1.2, 3], [-50, -2, 1.2, 3], [-65, 18, 3, 1.2], [15, 4, 3, 1.4]]) d.chimney(u, v, w, l, 16, v < -30 || (u < 20 && Math.abs(v) < 8) ? 26 : 23.4, { m: B.old, cap: B.old, pots: 5 });

  // ---------- The gatehouse, facing up St James's Street ----------
  const front = side([39.2, 43.4], [28.8, 43.4]), c = front.long / 2, gate = d.hole(front, c, 3.7, LOW, 12.6, { arch: true, rise: 1.5, deep: 1, fill: (f) => (h, e) => { k.pane(B.blue, f, h.u0, h.u1, h.y0, h.y1, e); for (let i = 0; i < 6; i++) for (const [y0, y1] of [[7.7, 9.1], [9.3, 10.7], [10.8, 11.6]]) k.block(B.door, f, c - 1.7 + i * 0.58, c - 1.24 + i * 0.58, y0, y1, e, e + 0.05); } });
  const big = d.hole(front, c, 3, 14.2, 17, { fill: lights(3) }), mid = d.hole(front, c, 2.4, 19.6, 21, { fill: lights(3) }), high = d.hole(front, c, 2.4, 22, 23.2, { fill: lights(2) });
  k.wall(B.old, front, 0, front.long, LOW, 25.2, 0, [gate, big, mid, high]); for (const h of [big, mid, high]) quoins(front, h); k.hoop(B.trim, { ...front, at: (u, y, e) => front.at(u, 11.1 + (y - 11.1) * 0.81, e) }, [c, 11.1], [[2.4, 0], [2.4, 0.14], [1.85, 0.14], [1.85, 0]], 14, 0, 0.5); for (const g of [-1, 1]) k.block(B.trim, front, ...(g < 0 ? [c - 2.35, c - 1.86] : [c + 1.86, c + 2.35]), STREET - 1, 11.1, 0, 0.14); d.band(front, 0, front.long, 18.2, 18.45, 0.12, B.trim);
  for (const [w, y] of [[5.2, 26.1], [2.6, 27]]) { d.curb(B.old, front, c - w / 2, c + w / 2, 25.1, y, -0.5, 0); d.curb(B.trim, front, c - w / 2 - 0.06, c + w / 2 + 0.06, y, y + 0.14, -0.56, 0.08); }
  // The clock is a square stood on its corner.
  k.slab(B.door, front, [[c, 23.35], [c + 2.05, 25.2], [c, 27.05], [c - 2.05, 25.2]], 0, 0.14); for (const [a, b] of [[[0, -1.85], [2.05, 0]], [[2.05, 0], [0, 1.85]], [[0, 1.85], [-2.05, 0]], [[-2.05, 0], [0, -1.85]]]) d.k.s.bar(B.gold, front.at(c + a[0], 25.2 + a[1], 0.16), front.at(c + b[0], 25.2 + b[1], 0.16), -0.07, 0.07);
  k.hoop(B.white, front, [c, 25.2], [[1.3, 0.16], [0.01, 0.16]], 24); k.hoop(B.door, front, [c, 25.2], [[1.2, 0.18], [0.9, 0.18]], 24); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; k.slab(B.gold, front, [[-0.04, 0.93], [0.04, 0.93], [0.04, 1.17], [-0.04, 1.17]].map(([x, y]) => [c + x * Math.cos(a) + y * Math.sin(a), 25.2 - x * Math.sin(a) + y * Math.cos(a)]), 0.18, 0.2); } k.block(B.door, front, c - 0.05, c + 0.05, 24.6, 26.2, 0.17, 0.22); k.block(B.door, front, c - 0.05, c + 0.6, 25.15, 25.25, 0.17, 0.22);
  // Two eight-sided turrets, and the block behind them.
  const eight = (u, v, r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 4; return [u + (r / Math.cos(Math.PI / 8)) * Math.cos(a), v + (r / Math.cos(Math.PI / 8)) * Math.sin(a)]; });
  for (const u of [29.4, 38.6]) {
    for (const [i, f] of around(eight(u, 43.2, 2.1)).entries()) {
      const m = f.long / 2, holes = i === 1 ? [d.hole(f, m, 1.15, 7.7, 10, { arch: true, rise: 0.5, fill: d.plain(B.blue) }), ...[[11.6, 12.9], [14.2, 15.6], [17.4, 18.8], [20.2, 21.4], [22.7, 23.8], [25.2, 26.2]].map(([a, b]) => d.hole(f, m, 0.72, a, b, { cols: 2, rows: 3 }))] : [];
      k.wall(B.old, f, 0, f.long, LOW, 27, 0, holes); for (const h of holes) quoins(f, h); for (const y of [12, 18.3, 24.6]) d.band(f, 0, f.long, y, y + 0.22, 0.12, B.trim, [0.41, 0.41]); d.battlements(moved(f, 0.12), 0, f.long, 27, { m: B.old, cap: B.old, w: 0.45, gap: 0.5, d0: -0.4 }); d.band(f, 0, f.long, 26.8, 27, 0.15, B.old, [0.41, 0.41]);
    }
    k.lid(B.lead, eight(u, 43.2, 2.1), 27.05);
  }
  const back = [side([28.8, 43.4], [28.8, 32]), side([28.8, 32], [39.2, 32]), side([39.2, 32], [39.2, 43.4])]; for (const f of back) { const at = f.long > 10 ? bays(0, f.long, 2) : [f.long / 2]; const holes = at.flatMap((u) => [14, 19.4, 22].map((y) => d.hole(f, u, 1.8, y, y + 1.7, { fill: lights(3) }))); k.wall(B.old, f, 0, f.long, LOW, 25, 0, holes); for (const h of holes) quoins(f, h); d.battlements(f, 0, f.long, 25, { m: B.old, cap: B.trim }); }
  k.lid(B.lead, box(28.8, 39.2, 32, 43.4), 25.02); d.pole(34, 40, 25, 33); d.k.lid(B.trim, grow(box(33.9, 34.1, 39.9, 40.1), 0.3), 25.1);
  // The stone posts with lamps in front.
  for (const u of [26.8, 32.1, 35.9, 41.2]) { k.turned(B.trim, u, 46.2, [[0.42, LOW], [0.42, 8.4], [0.28, 8.5], [0.24, 12], [0.34, 12.1], [0.34, 12.3], [0.2, 12.5], [0.18, 13.1], [0.02, 13.5]], 8); d.box(B.lamp, u - 0.15, u + 0.15, 46.6, 46.9, 11, 11.5); d.bar(B.iron, [u, 46.2, 11.6], [u, 46.8, 11.6], 0.04); }
}, {
  zero: ZERO, turn: 30.61, building: "r545040", id: "st-james-palace", name: "St James's Palace", at: [51.504455, -0.137988], hollow: true, notes: "Plan and heights are from the Environment Agency's laser scans. The gatehouse is estimated from photos. The other ranges are simplified, with the same windows and battlements all around.",
});
