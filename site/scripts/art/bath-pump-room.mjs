// Draws the Pump Room: a tall hall over a base of rough stone, with giant columns toward Stall Street and a pediment toward the Abbey.
//   node site/scripts/art/bath-pump-room.mjs places/gb/bath
// Plan and heights: the Environment Agency's laser scan. Fronts: a photo from the northwest in Mowbray Green's The Eighteenth Century Architecture of Bath (1904).
import { M, bath, box, moved, side, spotIn } from "./bath-kit.mjs";

const W = -31.7, E = -4.6, S = 19.6, N = 34.7, STREET = 24.1, BASE = 28.4, HEAD = 34.6, TOP = 36, EDGE = 36.85;

await bath((d) => {
  const { k } = d, [south, east, north, west] = [[[W, S], [E, S]], [[E, S], [E, N]], [[E, N], [W, N]], [[W, N], [W, S]]].map(([a, b]) => side(a, b));
  /** The deep band over the columns, and the parapet with a few balusters. */
  const crown = (f, ends = [1, 1], from = 0) => { d.band(f, 0, f.long, HEAD, HEAD + 0.35, 0.12, M.trim, ends, from); k.pane(M.stone, moved(f, from), 0, f.long, HEAD + 0.3, TOP - 0.6, 0.06); d.cornice(f, 0, f.long, TOP, { from: from + 0.05, out: 0.7, h: 0.6, ends, teeth: 0.32 }); const n = 3, w = f.long / n; for (let i = 0; i < n; i++) { const c = (i + 0.5) * w; d.parapet(f, i * w, c - 1.4, TOP, EDGE); d.parapet(f, c + 1.4, (i + 1) * w, TOP, EDGE); d.balustrade(f, c - 1.4, c + 1.4, TOP, EDGE, { every: 3 }); } };

  // ---------- Stall Street: a rough base with round shields, and three windows between pairs of giant columns ----------
  {
    const f = west, L = f.long, g = moved(f, 0.75), bays = [0.225, 0.5, 0.775].map((t) => t * L), pairs = [0.55, 1.75, ...[0.3625, 0.6375].flatMap((t) => [t * L - 0.6, t * L + 0.6]), L - 1.75, L - 0.55];
    k.pane(M.block, g, 0, L, STREET - 2, BASE - 0.5, 0); d.courses(M.block, g, 0, L, STREET + 0.7, BASE - 0.55, { pitch: 0.46, out: 0.07 }); d.band(g, 0, L, STREET - 2, STREET + 0.65, 0.12); d.band(g, 0, L, BASE - 0.5, BASE, 0.16, M.trim, [1, 1]);
    for (const c of [...bays, 0.06 * L, 0.94 * L]) { k.hoop(M.trim, g, [c, 26.2], [[0.5, 0.05], [0.5, 0.2], [0.34, 0.2], [0.34, 0.1]], 20); k.slab(M.dark, g, Array.from({ length: 16 }, (_, i) => [c + 0.35 * Math.cos((i * Math.PI) / 8), 26.2 + 0.35 * Math.sin((i * Math.PI) / 8)]), 0, 0.11); }
    for (const [a, b] of [[g.at(0, BASE, 0), f.at(0, BASE, 0)]]) k.s.quad(M.trim, a, g.at(L, BASE, 0), f.at(L, BASE, -0.1), b);
    const hs = bays.map((c) => d.hole(f, c, 1.35, BASE + 0.95, 32.4, { arch: true, cols: 3, rows: 5, deep: 0.4 })); k.wall(M.stone, f, 0, L, BASE - 0.2, HEAD + 0.3, 0, hs);
    for (const [i, c] of bays.entries()) { d.dress(f, hs[i], 0, { frame: 0 }); for (const e of [-1, 1]) d.pilaster(f, c + e * 1.02, 0.3, BASE + 0.95, 32.55, { out: 0.16 }); d.cornice(f, c - 1.35, c + 1.35, 32.95, { out: 0.35, h: 0.4 }); d.pediment(f, c, 1.4, 32.95, 0.62, 0, 0.3, { thick: 0.2, out: 0.12 }); d.balustrade(f, c - 1.2, c + 1.2, BASE, BASE + 0.9, { d0: 0, d1: 0.3, every: 3 }); }
    for (const u of pairs) { d.column(f, u, 0.3, BASE, HEAD, 0.4, { cap: "leaf", n: 14 }); }
    crown(f, [1, 1], 0.62); k.s.quad(M.trim, f.at(0, HEAD, 0.65), f.at(L, HEAD, 0.65), f.at(L, HEAD, 0), f.at(0, HEAD, 0));
    k.s.quad(M.lead, f.at(0, TOP + 0.02, 0.7), f.at(L, TOP + 0.02, 0.7), f.at(L, TOP + 0.02, -0.4), f.at(0, TOP + 0.02, -0.4));
    for (const [e, w] of [[side(f.plan(0, 0.75), f.plan(0, 0)), 0], [side(f.plan(L, 0), f.plan(L, 0.75)), 1]]) { k.pane(M.block, w ? e : side(f.plan(0, 0), f.plan(0, 0.75)), 0, 0.75, STREET - 2, BASE, 0); d.face(M.stone, w ? [0, 0, 1] : [0, 0, -1], f.at(w * L, HEAD, 0), f.at(w * L, HEAD, 0.68), f.at(w * L, TOP - 0.5, 0.68), f.at(w * L, TOP - 0.5, 0)); }
  }

  // ---------- The Abbey's side: four columns under a pediment, oval windows, and a tall arched window at either end ----------
  {
    const f = north, L = f.long, m = L / 2, at = [-3.9, -1.35, 1.35, 3.9].map((u) => m + u), bays = [-5.3, -2.62, 0, 2.62, 5.3].map((u) => m + u), z = 32.4;
    const low = bays.map((c, i) => (i === 2 ? d.hole(f, c, 1.5, 24.6, 28.2, { arch: true, deep: 0.5, fill: d.plain(M.door) }) : d.hole(f, c, 1.15, 25.7, 28.1, { cols: 3, rows: 4 }))), tall = [m - 10, m + 10].map((c) => d.hole(f, c, 1.9, 28.2, 33.3, { arch: true, cols: 4, rows: 6, deep: 0.4 }));
    k.wall(M.stone, f, 0, L, STREET - 1, HEAD + 0.3, 0, [...low, ...tall]); for (const h of [...low, ...tall]) d.dress(f, h, 0, { frame: 0.2, sill: h !== low[2], key: h.arch ? 0.3 : 0 }); for (const h of tall) { k.hoop(M.trim, f, [(h.u0 + h.u1) / 2, 32.35], [[1.75, 0], [1.75, 0.1], [1.5, 0.1], [1.5, 0]], 28, 0, 0.5); d.balustrade(f, h.u0 - 0.5, h.u1 + 0.5, 27.1, 28, { d0: 0, d1: 0.25, every: 4 }); }
    const oval = (c, r, q, y, o) => Array.from({ length: 20 }, (_, i) => [c + r * Math.cos((i * Math.PI) / 10), y + q * Math.sin((i * Math.PI) / 10)]).map((p) => [...p, o]);
    for (const c of bays) { k.slab(M.trim, f, oval(c, 0.82, 0.62, 30.6).map(([a, b]) => [a, b]), 0, 0.1); k.slab(M.glass, f, oval(c, 0.6, 0.42, 30.6).map(([a, b]) => [a, b]), 0, 0.13); }
    for (const u of at) d.column(f, u, 0.32, 25, z, 0.42, { cap: "leaf" }); for (const u of at) k.block(M.trim, f, u - 0.6, u + 0.6, STREET - 1, 25, 0, 0.95);
    k.block(M.stone, f, m - 4.5, m + 4.5, z, z + 0.75, 0, 0.72); d.cornice(f, m - 4.5, m + 4.5, z + 1.1, { from: 0.72, out: 0.45, h: 0.4, teeth: 0.28 }); d.pediment(f, m, 4.9, z + 1.1, 2.1, 0, 0.72, { thick: 0.35, out: 0.45, teeth: 0.28 }); k.hoop(M.trim, f, [m, z + 1.85], [[0.45, 0.7], [0.45, 0.84], [0.1, 0.84]], 16);
    d.band(f, 0, L, 28.3, 28.6, 0.1); crown(f); for (const u of [0.45, L - 0.45]) d.pilaster(f, u, 0.75, 24.6, HEAD, { cap: "leaf" });
  }

  // ---------- The side toward the King's Bath, the east end, and the roof ----------
  { const f = south, five = [2.6, 5.4, 8.2, 11, 13.8, 16.6, 19.4, 22.2, 24.6], hs = five.map((c, i) => (i % 2 ? d.hole(f, c, 1.2, 29.6, 32.9, { cols: 3, rows: 5 }) : d.hole(f, c, 1.2, 29.6, 33.4, { arch: true, cols: 3, rows: 5 }))); k.wall(M.stone, f, 0, f.long, 19, HEAD + 0.3, 0, hs); for (const h of hs) d.dress(f, h); crown(f); }
  { const f = east, hs = [4, 11].map((c) => d.hole(f, c, 1.3, 31.2, 33.9, { cols: 3, rows: 4 })); k.wall(M.stone, f, 0, f.long, 23, HEAD + 0.3, 0, hs); for (const h of hs) d.dress(f, h); crown(f); }
  k.lid(M.lead, box(W, E, S, N), TOP + 0.02); d.ridged(M.slate, W + 1.3, E - 1.3, S + 1.3, N - 1.3, TOP + 0.1, 38.8, { hip: 6 });
  for (const [u, v] of [[W + 3.5, S + 1.4], [E - 4, N - 1.6]]) d.chimney(u, v, 1.9, 0.9, TOP, 38.8, { m: M.stone, pots: 4 });
}, {
  id: "pump-room", name: "The Pump Room", at: spotIn([51.38095, -2.35965], 16.3, [0, 0]), turn: 16.3, building: "w500279536",
  notes: "Plan and heights are from the Environment Agency's laser scan. The fronts follow a photo of about 1900 in Mowbray Green's book. The side toward the King's Bath is estimated.",
});
