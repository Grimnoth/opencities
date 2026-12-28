// Draws St Bride's Church, Fleet Street: Christopher Wren's tallest steeple, four open octagons on top of each other, and the church behind it.
//   node site/scripts/art/london-st-brides.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, arc, around, bays, box, landmark, side } from "./london-parts.mjs";

const ZERO = 11.2, C = [-12.9, 7.25]; // The churchyard, and the middle of the tower.
const B = { ...M, stone: "stone #d3cdbf", trim: "stone #e0dbce", foot: "ashlar #c4bdad" };

await landmark((d) => {
  const { k } = d, [cu, cv] = C, square = (h) => around(box(cu - h, cu + h, cv - h, cv + h)), eight = (r) => around(arc(C, r / Math.cos(Math.PI / 8), 22.5, 382.5, 8).slice(0, -1)), sq = (h) => box(cu - h, cu + h, cv - h, cv + h);
  const wheel = (f, c, y, r) => { k.hoop(B.trim, f, [c, y], [[r + 0.35, 0], [r + 0.35, 0.18], [r, 0.18], [r, 0.02]], 18); k.hoop(B.glass, f, [c, y], [[r, 0.02], [0.01, 0.02]], 18); for (const a of [0, 1, 2]) { const x = Math.cos((a * Math.PI) / 3) * r, z = Math.sin((a * Math.PI) / 3) * r; k.s.bar(B.white, f.at(c - x, y - z, 0.04), f.at(c + x, y + z, 0.04), -0.04, 0.04); } };

  // ---------- The tower ----------
  for (const [i, f] of square(5.15).entries()) {
    const c = f.long / 2, door = i === 3; k.wall(B.stone, f, 0, f.long, 8, 32, 0, [{ u0: c - 1.1, u1: c + 1.1, y0: 11.6, y1: door ? 16.2 : 15.6, arch: true, deep: 0.5, side: B.trim, fill: (h, e) => k.pane(B.door, f, h.u0, h.u1, h.y0, h.y1, e) }]);
    d.courses(B.foot, f, 0, f.long, 11.8, 18.6, { pitch: 0.75, holes: [{ u0: c - 1.7, u1: c + 1.7, y0: 0, y1: 17.2, arch: true }] }); if (door) { for (const u of [c - 1.9, c + 1.9]) d.pilaster(f, u, 0.6, 11.6, 17.4, { out: 0.35, m: B.stone, trim: B.trim }); d.pediment(f, c, 2.4, 18.2, 1.1, 0, 0.3, { m: B.stone, trim: B.trim, curved: true, thick: 0.3, out: 0.3 }); }
    d.band(f, 0, f.long, 18.6, 19, 0.2, B.trim, [1, 1]); wheel(f, c, 28.4, 0.75); if (i !== 1) k.block(B.door, f, c - 0.3, c + 0.3, 22, 23.6, 0, 0.03); d.cornice(f, 0, f.long, 32.8, { out: 0.65, h: 0.9, m: B.trim, teeth: 0.7, ends: [1, 1] });
  }
  k.lid(B.stone, sq(5.2), 32.8);
  for (const f of square(4.75)) { const c = f.long / 2; k.pane(B.stone, f, 0, f.long, 32.7, 37, 0); wheel(f, c, 35, 0.65); for (const u of [1.15, f.long - 1.15]) k.block(B.trim, f, u - 1.15, u + 1.15, 32.8, 37, 0, 0.18); d.courses(B.foot, f, 0, f.long, 32.8, 34, { pitch: 0.6, out: 0.06 }); d.cornice(f, 0, f.long, 37.4, { out: 0.45, h: 0.5, m: B.trim, ends: [1, 1] }); }
  k.lid(B.stone, sq(4.8), 37.4);
  // The bell stage: an arched opening with slats, flat piers, and round columns at the corners.
  for (const f of square(4.35)) {
    const c = f.long / 2; k.wall(B.stone, f, 0, f.long, 37.3, 45.6, 0, [{ u0: c - 1.35, u1: c + 1.35, y0: 38.9, y1: 43.6, arch: true, deep: 0.5, side: B.trim, fill: (h, e) => { k.pane(B.door, f, h.u0, h.u1, h.y0, h.y1, e); for (let y = h.y0 + 0.3; y < h.y1; y += 0.42) k.block("metal #4a4d4c", f, h.u0, h.u1, y, y + 0.14, e, e + 0.25); } }]);
    k.hoop(B.trim, f, [c, 42.25], [[1.7, 0], [1.7, 0.16], [1.35, 0.16], [1.35, 0]], 16, 0, 0.5); for (const g of [-1, 1]) { k.block(B.trim, f, c + g * 1.53 - 0.17, c + g * 1.53 + 0.17, 38.6, 42.25, 0, 0.16); k.block(B.trim, f, c + g * 1.55 - 0.3, c + g * 1.55 + 0.3, 42.05, 42.4, 0, 0.24); d.pilaster(f, c + g * 2.45, 0.7, 37.4, 45.5, { cap: "leaf", m: B.stone, trim: B.trim }); d.column(f, c + g * 3.85, 0.2, 37.4, 45.5, 0.42, { cap: "leaf", m: B.stone, trim: B.trim, n: 14 }); }
    k.block(B.trim, f, c - 1.9, c + 1.9, 38.4, 38.7, 0, 0.3); k.block(B.stone, f, -0.25, f.long + 0.25, 45.5, 46.8, 0, 0.25); d.cornice(f, 0, f.long, 47.6, { from: 0.25, out: 0.7, h: 0.9, m: B.trim, teeth: 0.45, ends: [1, 1] });
    d.pediment(f, c, 2.9, 47.7, 1.35, -0.6, 0.25, { m: B.stone, trim: B.trim, curved: true, thick: 0.32, out: 0.35 });
  }
  k.lid(B.lead, sq(4.7), 47.6);
  // The step above it, with an urn at each corner.
  for (const f of square(3.75)) { k.pane(B.stone, f, 0, f.long, 47.6, 51.4, 0); d.band(f, 0, f.long, 51, 51.4, 0.2, B.trim, [1, 1]); } k.lid(B.stone, sq(3.8), 51.4);
  for (const [a, b] of sq(4)) { d.box(B.stone, a - 0.55, a + 0.55, b - 0.55, b + 0.55, 47.6, 50.2); d.box(B.trim, a - 0.65, a + 0.65, b - 0.65, b + 0.65, 50.2, 50.45); d.urn(a, b, 50.45, 1.9, B.trim); }

  // ---------- The spire: four octagons with arches, each smaller, then a thin obelisk ----------
  k.turned(B.trim, cu, cv, [[4, 51.4], [4, 52], [3.6, 52.2], [3.55, 54], [3.75, 54.2], [3.75, 54.4], [2, 54.45]], 32);
  for (const [r, y0, y1, w] of [[3.15, 54.4, 61.2, 1.65], [2.5, 61.2, 66.5, 1.3], [1.85, 66.5, 71, 0.95], [1.25, 71, 74.4, 0.62]]) {
    const h = y1 - y0; for (const f of eight(r)) {
      const L = f.long, c = L / 2; k.wall(B.stone, f, 0, L, y0, y1 - 0.4, 0, [{ u0: c - w / 2, u1: c + w / 2, y0: y0 + h * 0.13, y1: y0 + h * 0.72, arch: true, deep: r * 0.32, side: B.trim, fill: (o, e) => k.pane(B.door, f, o.u0, o.u1, o.y0, o.y1, e) }]);
      k.hoop(B.trim, f, [c, y0 + h * 0.72 - w / 2], [[w / 2 + 0.14, 0], [w / 2 + 0.14, 0.1], [w / 2, 0.1], [w / 2, 0]], 10, 0, 0.5); d.band(f, 0, L, y0, y0 + h * 0.1, 0.14, B.trim, [0.4, 0.4]); d.cornice(f, 0, L, y1, { out: 0.12 * r + 0.12, h: h * 0.16, m: B.trim, ends: [0.41, 0.41] });
      // Doubled piers at the corners, which carry small blocks of the ledge forward.
      const p = r * 0.115; for (const [u, g] of [[p, 1], [L - p, -1]]) { k.block(B.stone, f, u - p, u + p, y0 + h * 0.1, y1 - h * 0.15, 0, 0.13); k.block(B.trim, f, u - p * 1.2 + g * 0.02, u + p * 1.2, y1 - h * 0.21, y1 - h * 0.13, 0, 0.2); }
    }
    k.lid(B.trim, arc(C, (r + 0.05) / Math.cos(Math.PI / 8), 22.5, 382.5, 8).slice(0, -1), y1); for (const [a, b] of arc(C, r * 1.05, 22.5, 382.5, 8).slice(0, -1)) d.ball(a, b, y1, r * 0.075, B.trim, 6);
  }
  k.turned(B.trim, cu, cv, [[1.05, 74.4], [1.05, 74.8], [0.72, 75], [0.68, 75.5], [0.6, 75.6], [0.16, 79.5], [0.02, 79.6]], 8); d.ball(cu, cv, 79.5, 0.2, B.gold); d.bar(B.gold, [cu, cv, 79.9], [cu, cv, 80.9], 0.05); d.bar(B.gold, [cu - 0.55, cv, 80.4], [cu + 0.55, cv, 80.4], 0.09, 0.14);

  // ---------- The church: a high middle and two lower aisles ----------
  const E = 21.4, W = -7.8, nave = [side([W, 2.6], [E + 0.8, 2.6]), side([E + 0.8, 12.9], [W, 12.9])], aisles = [side([-15.7, -2.1], [E - 0.4, -2.1]), side([E - 0.4, 17.3], [-15.7, 17.3])];
  for (const f of nave) { k.pane(B.stone, f, 0, f.long, 19, 24.3, 0); for (const u of bays(0.6, f.long - 1, 5)) { k.hoop(B.trim, f, [u, 22.5], [[1.25, 0], [1.25, 0.14], [1, 0.14], [1, 0.02]], 18, 0, 1, 0.75); k.hoop(B.glass, f, [u, 22.5], [[1, 0.02], [0.01, 0.02]], 18, 0, 1, 0.75); } d.cornice(f, 0, f.long, 24.8, { out: 0.45, h: 0.55, m: B.trim }); }
  d.ridged(B.lead, W, E + 0.8, 2.5, 13, 24.8, 27.1, { wall: B.stone, cap: B.lead });
  for (const f of aisles) { const at = bays(1, f.long - 0.6, 6); d.front(f, 0, f.long, 8, 19.8, [{ y: [13.6, 18.2], w: 1.9, at, arch: true, cols: 4, rows: 6, frame: 0.22, key: 0.3 }], { m: B.stone }); d.band(f, 0, f.long, 11.6, 12.8, 0.15, B.foot, [1, 1]); d.cornice(f, 0, f.long, 20.4, { out: 0.4, h: 0.6, m: B.trim, ends: [1, 1] }); d.parapet(f, 0, f.long, 20.4, 21.3, { m: B.stone, cap: B.trim }); }
  for (const [a, b] of [[-2.1, 2.6], [12.9, 17.3]]) { d.roof(B.lead, [-15.7, a, 20.4], [E - 0.4, a, 20.4], [E - 0.4, b, 20.8], [-15.7, b, 20.8]); for (const f of [side([E - 0.4, a], [E - 0.4, b]), side([-15.7, b], [-15.7, a])]) { d.front(f, 0, f.long, 8, 20.4, [{ y: [12.2, 15.6], w: 1.3, at: [f.long / 2], arch: true, cols: 3, rows: 4 }], { m: B.stone }); d.cornice(f, 0, f.long, 20.4, { out: 0.4, h: 0.6, m: B.trim, ends: [1, 1] }); d.parapet(f, 0, f.long, 20.4, 21.3, { m: B.stone, cap: B.trim }); wheel(f, f.long / 2, 18, 0.6); } }
  { const f = side([E + 0.8, 2.6], [E + 0.8, 12.9]), c = f.long / 2; d.front(f, 0, f.long, 6, 24.8, [{ y: [15, 21.6], w: 2.8, at: [c], arch: true, cols: 5, rows: 7, frame: 0.3, key: 0.4 }, { y: [15, 19], w: 1.3, at: [1.8, f.long - 1.8], arch: true, cols: 3, rows: 5, frame: 0.2 }], { m: B.stone }); d.pediment(f, c, f.long / 2, 24.9, 2.2, -0.2, 0.1, { m: B.stone, trim: B.trim, thick: 0.35, out: 0.4 }); d.band(f, 0, f.long, 12, 13, 0.15, B.foot, [1, 1]); wheel(f, c, 25.9, 0.5); }
  // Low rooms on the south side.
  for (const [a, b, c, e, z] of [[-15.6, -6.5, -11.5, -2.1, 18.2], [3.3, 13.2, -11.4, -2.1, 17.5]]) { for (const [i, f] of around(box(a, b, c, e)).entries()) if (i !== 2) { d.front(f, 0, f.long, 8, z, [{ y: [13.2, 15.6], w: 1.1, at: bays(0.8, f.long - 0.8, 3), cols: 3, rows: 4 }], { m: B.stone }); d.band(f, 0, f.long, z - 0.35, z + 0.05, 0.18, B.trim, [1, 1]); } k.lid(B.lead, box(a, b, c, e), z); }
}, {
  zero: ZERO, turn: 0, building: "w4076420", id: "st-brides-church", name: "St Bride's Church", at: [51.51372, -0.10553], notes: "Plan and heights are from the Environment Agency's laser scans, and the top is set to the scan's highest point and photos. The steeple is estimated from photos taken from below. The sides and the east end of the church are estimated.",
});
