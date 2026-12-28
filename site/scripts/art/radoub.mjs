// The dry docks on the Canal du Midi in Toulouse. garonne.mjs digs them out of the ground, and toulouse-monuments.mjs lines them with stone and draws the halls.
// The outlines are read off IGN's aerial photo (BD ORTHO, Licence Ouverte 2.0), in pixels, 5 to a meter. The floors are measured in IGN's laser scan of the bare ground.
export const RIM = 145.95, O = [43.5891, 1.4592], C = [425, 500], PER = 5;
export const DOCKS = [
  { floor: 143.9, gate: 3, ring: [[198, 407], [256, 434], [305, 460], [324, 484], [320, 520], [299, 549], [262, 547], [228, 538], [146, 499]] },
  { floor: 144.3, gate: 0, ring: [[474, 622], [494, 592], [540, 602], [586, 622], [631, 648], [629, 690], [600, 720], [560, 698], [480, 652]] },
  // Under the covered hall.
  { floor: 144, gate: 0, ring: [[245, 646], [219, 680], [100, 616], [120, 580]] },
];
export const fromPixel = (scan, [x, y]) => { const o = scan.local(...O); return scan.earth([o[0] + (x - C[0]) / PER, o[1] + (C[1] - y) / PER]); };
export const toPixel = (scan, spot) => { const o = scan.local(...O), q = scan.local(...spot); return [C[0] + (q[0] - o[0]) * PER, C[1] - (q[1] - o[1]) * PER]; };
const inside = (r, [x, y]) => { let is = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) is = !is; return is; };
const far = (r, [x, y]) => Math.min(...r.map(([a, b], i) => { const [c, d] = r[(i + 1) % r.length], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t); }));
/** The ground by a dock: its floor as far as 2.2 m past its edge, where the paving hides the step, then the yard. Null means it stays as it is. */
export const pit = (scan, spot, v) => { const p = toPixel(scan, spot); if (Math.hypot(p[0] - 380, p[1] - 560) > 340) return null; let near = false; for (const d of DOCKS) { const is = inside(d.ring, p), e = is ? 0 : far(d.ring, p); if (e < 2.2 * PER) return d.floor - 0.1; if (e < 9 * PER) near = true; } return near ? Math.max(v, RIM - 0.1) : null; };
