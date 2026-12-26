// Covered walkways along shopping streets, such as Taiwan's 騎樓: the ground floor stands back from the street, and the floors above it rest on pillars at the curb. All lengths are half meters, areas square meters, and heights of houses meters.
import { area, boxOf, middle, tidy } from "./geo.mjs";

/** How deep the walkway is, how high its ceiling, how far a front may stand from the middle of its street, and how deep a house must be to have one. */
const DEEP = 6.5, CEILING = 7, REACH = 30, LEAST = 16;

/** The part of an outline that lies at least `by` behind a line through `m`, where `n` points to the street. */
const behind = (ring, m, n, by) => {
  const off = ([x, y]) => (m[0] - x) * n[0] + (m[1] - y) * n[1] - by, out = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], p = off(a), q = off(b);
    if (p >= 0) out.push(a);
    if (p * q < 0) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return tidy(out.map((p) => p.map(Math.round)));
};

/** For every house of two floors or more that fronts one of `streets` (lines of points): its shop, standing back, and where its pillars are. */
export function arcadesOf(houses, streets) {
  const CELL = 60, grid = new Map(), out = new Map(), pillars = [];
  for (const l of streets) for (let i = 1; i < l.length; i++) {
    const s = [l[i - 1], l[i]], [x0, y0, x1, y1] = boxOf(s);
    for (let a = Math.floor((x0 - REACH) / CELL); a <= Math.floor((x1 + REACH) / CELL); a++) for (let b = Math.floor((y0 - REACH) / CELL); b <= Math.floor((y1 + REACH) / CELL); b++) { const k = `${a},${b}`; (grid.get(k) ?? grid.set(k, []).get(k)).push(s); }
  }
  for (const h of houses) {
    if (h.height < 6 || area(h.ring) < 25) continue;
    let best = null;
    const turn = Math.sign(h.ring.reduce((s, [x, y], i) => { const [a, b] = h.ring[(i + 1) % h.ring.length]; return s + x * b - a * y; }, 0));
    h.ring.forEach((a, i) => {
      const b = h.ring[(i + 1) % h.ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (long < 5) return;
      const m = middle([a, b]), n = [((b[1] - a[1]) / long) * turn, (-(b[0] - a[0]) / long) * turn];
      for (const [p, q] of grid.get(`${Math.floor(m[0] / CELL)},${Math.floor(m[1] / CELL)}`) ?? []) {
        const w = [q[0] - p[0], q[1] - p[1]], all = Math.hypot(...w) || 1, t = Math.max(0, Math.min(1, ((m[0] - p[0]) * w[0] + (m[1] - p[1]) * w[1]) / all ** 2)), to = [p[0] + w[0] * t - m[0], p[1] + w[1] * t - m[1]], far = Math.hypot(...to);
        // The front looks at the street, and runs along it.
        if (far < REACH && far < (best?.far ?? Infinity) && (to[0] * n[0] + to[1] * n[1]) / (far || 1) > 0.85 && Math.abs(w[0] * n[0] + w[1] * n[1]) / all < 0.35) best = { far, m, n, a, b };
      }
    });
    if (!best) continue;
    const { m, n, a, b } = best;
    if (Math.max(...h.ring.map(([x, y]) => (m[0] - x) * n[0] + (m[1] - y) * n[1])) < LEAST) continue;
    const shop = behind(h.ring, m, n, DEEP);
    if (!shop || area(shop) < 10) continue;
    // Neighbors share the pillar between them, and a wide front has more of them.
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), many = Math.max(1, Math.round(long / 10)), posts = [];
    for (let i = 0; i <= many; i++) {
      const t = (0.6 + ((long - 1.2) * i) / many) / long, x = Math.round(a[0] + (b[0] - a[0]) * t - n[0] * 0.8), y = Math.round(a[1] + (b[1] - a[1]) * t - n[1] * 0.8);
      if (pillars.some((q) => Math.hypot(q[0] - x, q[1] - y) < 3)) continue;
      pillars.push([x, y]); posts.push([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]]);
    }
    out.set(h, { shop, posts });
  }
  return out;
}

/** Such a house as sections: the floors above, with a ceiling under them, the shop, and the pillars. */
export function arcadeRows({ ring, height }, { shop, posts }, group, id) {
  const top = Math.round(height * 2), row = (high, low, roof, look, r) => [high, low, roof, 0, 0, look, "", "", group, id, ...r.flat()];
  return [row(top, CEILING, 6, 0, ring), row(CEILING, 0, 0, 0, shop), ...posts.map((r) => row(CEILING, 0, 0, 3, r))];
}
