// Draws the Guildhall: a great medieval hall with corner turrets and buttresses, and the pale, fancy porch on Guildhall Yard.
//   node site/scripts/art/london-guildhall.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, mix, side } from "./london-kit.mjs";

const ZERO = 15.04, STREET = 17.6, LOW = 15.5, EAVES = 31.2; // The map's ground, the yard, and the edge of the hall's roof.
const B = { ...M, stone: "stone #a89c86", trim: "stone #bcb19a", rough: "ashlar #978b76", pale: "stone #d6cfbf", white: "stone #e0dacb", roof: "slate #8f7550", red: "paint #9b3f35" };

await landmark((d) => {
  const { k } = d;
  /** The outline of a pointed arch: `w` wide, from y0 to its tip at y1. */
  const pointed = (c, w, y0, y1, grow = 0) => { const h = w / 2 + grow, wide = h * 2, spring = y1 - w * 0.866, left = Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * (Math.PI / 3); return [c + h - wide * Math.cos(a), spring + wide * Math.sin(a)]; }); return [[c - h, y0], [c + h, y0], ...left.map(([u, y]) => [2 * c - u, y]).slice(0, 7), ...left.reverse()]; };
  /** A pointed window with stone bars and tracery. */
  const gothic = (f, c, w, y0, y1, { n = 3, m = B.trim, frame = 0.22, tiers = 1 } = {}) => {
    const spring = y1 - w * 0.866; k.slab(m, f, pointed(c, w, y0, y1, frame), 0, 0.1); k.slab(B.glass, f, pointed(c, w, y0, y1), 0.1, 0.12); const top = (u) => spring + Math.sqrt(Math.max(0, w * w - (Math.abs(u - c) + w / 2) ** 2));
    for (let i = 1; i < n; i++) { const u = c - w / 2 + (w * i) / n; k.block(m, f, u - 0.06, u + 0.06, y0, top(u), 0.1, 0.2); } for (let i = 1; i < tiers; i++) k.block(m, f, c - w / 2, c + w / 2, mix(y0, spring, i / tiers) - 0.08, mix(y0, spring, i / tiers) + 0.08, 0.1, 0.22); for (let i = 0; i < n; i++) { const a = c - w / 2 + (w * i) / n, b = a + w / n, y = spring; for (const [p, q] of [[a, (a + b) / 2], [b, (a + b) / 2]]) k.s.bar(m, f.at(p, y - 0.3, 0.16), f.at(q, y + w / n * 0.6, 0.16), -0.05, 0.05); }
    k.block(m, f, c - w / 2 - frame - 0.1, c + w / 2 + frame + 0.1, y0 - 0.25, y0, 0, 0.3);
  };
  /** A stone spike with small bumps along its edges. */
  const spike = (u, v, z, r, h, m = B.trim) => { k.turned(m, u, v, [[r, z], [r * 1.25, z + 0.08], [r * 1.25, z + 0.25], [r * 0.85, z + 0.3], [0.04, z + h * 0.93], [r * 0.3, z + h * 0.95], [0.01, z + h]], 8); for (let i = 1; i < 6; i++) { const t = i / 6.4, q = r * 0.85 * (1 - t) + 0.05; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) k.turned(m, u + a * q, v + b * q, [[0.02, z + 0.3 + t * h * 0.63 - 0.05], [r * 0.22, z + 0.3 + t * h * 0.63 + 0.08], [0.02, z + 0.3 + t * h * 0.63 + 0.22]], 4); } };

  // ---------- The hall ----------
  const [U0, U1, V0, V1, C] = [-24.8, 22.8, -2.4, 13.8, 5.7], n = 8, plan = box(U0, U1, V0, V1);
  for (const [i, f] of around(plan).entries()) {
    const gable = i % 2; k.wall(B.stone, f, 0, f.long, LOW, EAVES, 0); d.band(f, 0, f.long, LOW, STREET + 1, 0.25, B.rough, [1, 1]); d.courses(B.rough, f, 0, f.long, STREET + 1, 22, { pitch: 0.9, joint: 0.05, out: 0.03 }); d.band(f, 0, f.long, 22.2, 22.5, 0.2, B.trim, [1, 1]);
    if (gable) { k.slab(B.stone, f, [[0, EAVES], [f.long, EAVES], [f.long / 2, 40.9]], -0.8, 0); gothic(f, f.long / 2, 7.4, 24, 34, { n: 7, tiers: 3, frame: 0.4 }); k.hoop(B.trim, f, [f.long / 2, 37], [[0.95, 0], [0.95, 0.2], [0.65, 0.2], [0.65, 0.08]], 14); k.hoop(B.glass, f, [f.long / 2, 37], [[0.66, 0.08], [0.01, 0.08]], 14); for (const g of [-1, 1]) k.s.bar(B.trim, f.at(f.long / 2 + (g * f.long) / 2, EAVES + 0.25, -0.35), f.at(f.long / 2, 41.1, -0.35), -0.42, 0.42); const [x, , z] = f.at(f.long / 2, 0, -0.4); spike(x, -z, 41, 0.35, 2.6); }
    else {
      for (const u of bays(0, f.long, n)) gothic(f, u, 2.7, 23.6, 29.6, { n: 3, tiers: 2 }); for (let j = 0; j <= n; j++) { const u = (f.long * j) / n; if (j % n) { k.block(B.trim, f, u - 0.5, u + 0.5, LOW, 23, 0, 1.6); k.block(B.trim, f, u - 0.45, u + 0.45, 23, 28.4, 0, 1.1); k.slab(B.trim, f, [[u - 0.45, 28.4], [u + 0.45, 28.4], [u, 29.3]], 0, 1.1); const [x, , z] = f.at(u, 0, 0.1); k.block(B.trim, f, u - 0.35, u + 0.35, 29, 32.8, -0.25, 0.45); spike(x, -z, 32.8, 0.38, 2.8); } }
      d.band(f, 0, f.long, 30.4, 30.8, 0.25, B.trim, [0, 0]); d.battlements(f, 0, f.long, EAVES - 0.4, { h: 1.1, low: 0.5, w: 0.8, gap: 0.6, d0: -0.35, d1: 0.05, m: B.trim });
    }
  }
  d.ridged(B.roof, U0 + 0.6, U1 - 0.6, V0 + 0.3, V1 - 0.3, EAVES, 40.7, { along: "u", wall: B.stone, cap: B.lead }); for (let i = 1; i < n * 2; i++) { const u = mix(U0, U1, i / (n * 2)); for (const v of [V0 + 0.3, V1 - 0.3]) k.s.bar(B.roof, [u, EAVES + 0.03, -v], [u, 40.73, -C], -0.06, 0.06); }
  // Eight-sided turrets at the corners, and the thin spire in the middle of the roof.
  for (const [u, v] of [[U0 - 0.4, V0 - 0.6], [U1 - 0.3, V0 - 0.6], [U0 - 0.4, V1 + 0.6], [U1 - 0.3, V1 + 0.6]]) {
    const ring = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 4; return [u + (r / Math.cos(Math.PI / 8)) * Math.cos(a), v + (r / Math.cos(Math.PI / 8)) * Math.sin(a)]; });
    for (const f of around(ring(1.65))) { k.wall(B.stone, f, 0, f.long, LOW, 35, 0); for (const y of [22.2, 27, 30.6]) d.band(f, 0, f.long, y, y + 0.3, 0.12, B.trim, [0.4, 0.4]); gothic(f, f.long / 2, 0.65, 31.4, 34, { n: 1, frame: 0.12 }); d.band(f, 0, f.long, 34.6, 35, 0.22, B.trim, [0.4, 0.4]); d.battlements(f, 0, f.long, 35, { h: 0.9, low: 0.35, w: 0.45, gap: 0.45, d0: -0.25, d1: 0.1, m: B.trim }); } for (const [a, b] of ring(1.6)) spike(a, b, 35.6, 0.16, 1.7); spike(u, v, 35, 1.25, 7);
  }
  { const p = box(-6, -4.2, C - 0.9, C + 0.9); d.prism(B.lead, B.lead, p, 39, 42); for (const f of around(p)) { k.block(B.dark, f, 0.35, 1.45, 41, 43, -0.1, 0.02); k.block(B.lead, f, 0, 0.25, 42, 43.6, -0.25, 0); k.block(B.lead, f, 1.55, 1.8, 42, 43.6, -0.25, 0); k.slab(B.lead, f, [[-0.1, 43.4], [1.9, 43.4], [0.9, 45]], -0.3, 0.1); } d.box(B.dark, -5.7, -4.5, C - 0.6, C + 0.6, 42, 43.6); k.turned(B.lead, -5.1, C, [[1.1, 43.6], [0.35, 46], [0.03, 50.4]], 8); d.ball(-5.1, C, 50.2, 0.16, B.gold); }

  // ---------- The porch on the yard: nine windows between tall ribbed piers with spikes ----------
  { const [a, b, v0, v1] = [-13, 4.4, -12.6, V0], TOP = 29.6, f = side([a, v0], [b, v0]), piers = [0.55, 5.85, f.long - 5.85, f.long - 0.55];
    for (const g of [f, side([b, v0], [b, v1]), side([a, v1], [a, v0])]) { k.wall(B.pale, g, 0, g.long, LOW, TOP, 0); for (const y of [21.8, 25.8]) d.band(g, 0, g.long, y, y + 0.35, 0.2, B.white, [1, 1]); d.band(g, 0, g.long, TOP - 0.35, TOP, 0.3, B.white, [1, 1]); if (g !== f) for (const y of [18.6, 22.8, 26.6]) for (const u of [2.8, 7]) gothic(g, u, 1.2, y, y + 2.5, { n: 2, m: B.white, frame: 0.16 }); d.battlements(g, 0, g.long, TOP, { h: 1.1, low: 0.5, w: 0.5, gap: 0.4, d0: -0.3, d1: 0.1, m: B.white }); }
    k.lid(B.lead, box(a, b, v0, v1), TOP); const mids = [(piers[0] + piers[1]) / 2, f.long / 2, (piers[2] + piers[3]) / 2];
    for (const [i, c] of mids.entries()) for (const [y0, y1] of [[18.8, 21.4], [22.8, 25.4], [26.8, 29]]) { if (i === 1 && y0 < 19) continue; for (const g of i === 1 ? [-1.55, 0, 1.55] : [-1.05, 1.05]) gothic(f, c + g, i === 1 ? 1.05 : 1.25, y0, y1, { n: 2, m: B.white, frame: 0.14 }); }
    k.slab(B.white, f, pointed(mids[1], 3.6, LOW, 21.5, 0.35), 0, 0.3); k.slab(B.door, f, pointed(mids[1], 3.6, LOW, 21.5), 0.3, 0.32); k.slab(B.white, f, pointed(mids[1], 2.5, LOW, 20.5, 0.15), 0.32, 0.4); k.slab(B.dark, f, pointed(mids[1], 2.5, LOW, 20.5), 0.4, 0.42);
    for (const u of piers) { k.block(B.white, f, u - 0.55, u + 0.55, LOW, 31.4, -0.2, 0.75); for (const g of [-0.33, 0, 0.33]) k.block(B.pale, f, u + g - 0.09, u + g + 0.09, STREET + 1, 31, 0.75, 0.88); for (const y of [21.8, 25.8, 29.4, 31.2]) k.block(B.white, f, u - 0.68, u + 0.68, y, y + 0.35, -0.2, 0.98); const [x, , z] = f.at(u, 0, 0.27); k.turned(B.white, x, -z, [[0.5, 31.5], [0.62, 32.2], [0.35, 32.6], [0.3, 33.4], [0.5, 33.7], [0.42, 34.1], [0.12, 35.2], [0.02, 35.9]], 8); }
    const c = mids[1]; k.slab(B.white, f, [[c - 2.4, TOP], [c + 2.4, TOP], [c + 2.1, 31.6], [c + 1, 32.2], [c, 32.5], [c - 1, 32.2], [c - 2.1, 31.6]], -0.3, 0.25); k.slab(B.red, f, [[c - 0.7, 31.6], [c - 0.7, 30.7], [c, 30], [c + 0.7, 30.7], [c + 0.7, 31.6]], 0.25, 0.32); for (const g of [-1.5, 1.5]) k.hoop(B.pale, f, [c + g, 30.9], [[0.5, 0.25], [0.45, 0.4], [0.01, 0.42]], 10); }
}, {
  zero: ZERO, turn: -0.76, building: "w539317283", id: "guildhall", name: "Guildhall", at: [51.515854, -0.091931], notes: "Plan and heights are from the Environment Agency's laser scans. The hall and porch are estimated from photos. The coat of arms is simplified, and the newer offices around the hall aren't part of this model.",
});
