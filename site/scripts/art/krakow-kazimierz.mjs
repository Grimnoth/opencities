// Parts that the old synagogues of Kazimierz share: broken stone on a wall, leaning stone piers, deep windows, and roofs of tiles or metal with an underside.
const { PI, cos, min, max } = Math;
export const COLORS = { STONE: "stone #b7ac98", CHIP: "stone #cfc7b6", DARK: "stone #a99c86", TILE: "tile #9a5038", LINE: "tile #7f4130", GLASS: "glass #353e45", GRID: "metal #3a3c3e", IRON: "metal #2d3033", BLACK: "paint #232629" };

/** `b` comes from `fabric`. */
export function kazimierz(b, { stone = COLORS.STONE, chip = COLORS.CHIP, dark = COLORS.DARK } = {}) {
  const { g, s, xyz } = b;
  const k = {
    /** Broken stones laid in rough rows on a wall. `line(u, y, d)` may bend them onto a leaning face. */
    rubble(f, u0, u1, y0, y1, d = 0.05, seed = 1) { g.pane(stone, f, u0, u1, y0, y1, d); let q = seed * 7.13; const next = () => (q = (q * 16807.7 + 11.3) % 1000) / 1000; for (let y = y0 + 0.04; y < y1 - 0.2; y += 0.42) for (let u = u0 + 0.05 + next() * 0.3; u < u1 - 0.35;) { const w = 0.34 + next() * 0.42, h = 0.24 + next() * 0.12, e = min(u + w, u1 - 0.04); if (next() > 0.12) { const c = 0.05 + next() * 0.07; g.face(next() > 0.3 ? chip : dark, f, [[u + c, y], [e - c * 0.6, y + 0.02], [e, y + h * 0.5], [e - c, min(y + h, y1)], [u + c * 0.7, min(y + h - 0.02, y1)], [u, y + h * 0.45]], d + 0.035); } u = e + 0.06; } },
    /** A stone pier that leans on a wall: `d0` meters deep at its foot and `d1` at its top. `lean` moves its left and right side in, on the way up. */
    pier(f, u0, u1, y0, y1, d0, d1, { m = stone, top = m, lean = [0, 0], stones = true, seed = 3 } = {}) {
      const at = (t, v, e) => { const a = u0 + lean[0] * t, z = u1 - lean[1] * t; return f.at(a + (z - a) * v, y0 + (y1 - y0) * t, (d0 + (d1 - d0) * t) * e); }; s.quad(m, at(0, 0, 1), at(0, 1, 1), at(1, 1, 1), at(1, 0, 1)); s.quad(m, at(0, 1, 1), at(0, 1, 0), at(1, 1, 0), at(1, 1, 1)); s.quad(m, at(0, 0, 0), at(0, 0, 1), at(1, 0, 1), at(1, 0, 0)); s.quad(top, at(1, 0, 1), at(1, 1, 1), at(1, 1, 0), at(1, 0, 0));
      if (!stones) return; let q = seed * 5.31; const next = () => (q = (q * 16807.7 + 11.3) % 1000) / 1000, rows = max(3, Math.round((y1 - y0) / 0.42)); for (let i = 0; i < rows; i++) for (let v = 0.02 + next() * 0.1; v < 0.9;) { const e = min(0.98, v + 0.5 / (u1 - u0) + (next() * 0.45) / (u1 - u0)), t0 = (i + 0.08) / rows, t1 = (i + 0.9) / rows; s.quad(next() > 0.35 ? chip : dark, at(t0, v, 1 + 0.03 / d0), at(t0, e, 1 + 0.03 / d0), at(t1, e, 1 + 0.03 / d0), at(t1, v, 1 + 0.03 / d0)); v = e + 0.05 / (u1 - u0); }
    },
    /** A window at the back of a deep, wider recess. `rise` is how far its head curves up, in parts of its width. */
    deep(f, u, w, y0, y1, { wide = 0.3, rise = 0.5, back = 0.5, side = "plaster #d6ccb6", glass = COLORS.GLASS, bar = COLORS.GRID, lights = 4, cross = 0.45, sill } = {}) { const W = w + 2 * wide, T = y1 + wide; return { u0: u - W / 2, u1: u + W / 2, y0: y0 - 0.1, y1: T, deep: back, arch: true, rise: W * rise, side, fill: (h, e) => { g.pane(side, f, h.u0, h.u1, h.y0, T, e); g.glazing(f, { u, w, y0, y1, rise: w * rise }, e + 0.02, { glass, bar, lights, cross, thick: 0.045, ring: false }); if (sill) g.block(sill, f, h.u0 - 0.06, h.u1 + 0.06, y0 - 0.2, y0 - 0.08, e, 0.1); } }; },
    /** A flat piece of roof with ribs, and an underside a little lower. The first two corners lie on the eave. */
    slope(m, line, corners, { pitch = 0.34, under = 0.2, seam } = {}) { g.deck(m, corners, { seam: seam ?? line, pitch, thick: 0.07 }); const n = corners.map((c) => xyz(c, c[2] - under)).reverse(); for (let i = 1; i + 1 < n.length; i++) s.tri(line, n[0], n[i], n[i + 1]); const [a, c] = corners; s.bar(line, xyz(a, a[2] - under / 2), xyz(c, c[2] - under / 2), 0.1, under); },
    /** A half-round field, for a window or a frame. */
    half: (u, y, r, n = 14, tall = 1) => Array.from({ length: n + 1 }, (_, i) => [u + r * cos((i / n) * PI), y + r * tall * Math.sin((i / n) * PI)]),
  };
  return k;
}
