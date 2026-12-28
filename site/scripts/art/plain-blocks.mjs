// Plain blocks that touch or overlap, drawn as one shape: walls only where the air is, and roofs only where no higher block stands. Corners hidden inside a neighbor would get no light and turn walls and roofs dark.
//   blocks(k, { wall, roof, low }, [[west, south, east, north, top], ...])

/** Draws boxes, given in meters, with `k` from temple-kit.mjs. `cuts` are more lines east and north where walls may be divided, and `open(x, y)` is false where another model hides a wall. */
export function blocks(k, { wall, roof, low, long = 4.5, cuts = [[], []], open = () => true }, boxes) {
  const lines = (a, b, more) => { const all = [...new Set([...boxes.flatMap((r) => [r[a], r[b]]), ...more])].sort((p, q) => p - q), out = []; all.forEach((v, i) => { out.push(v); const next = all[i + 1]; if (next === undefined) return; const n = Math.ceil((next - v) / long - 1e-6); for (let j = 1; j < n; j++) out.push(v + ((next - v) * j) / n); }); return out; };
  const X = lines(0, 2, cuts[0]), Y = lines(1, 3, cuts[1]), top = (i, j) => { const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2; return Math.max(-Infinity, ...boxes.filter((r) => x > r[0] && x < r[2] && y > r[1] && y < r[3]).map((r) => r[4])); };
  for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Y.length; j++) {
    const high = top(i, j), [x0, x1, y0, y1] = [X[i], X[i + 1], Y[j], Y[j + 1]]; if (high === -Infinity) continue; k.quad(roof, [x0, y0, high], [x1, y0, high], [x1, y1, high], [x0, y1, high]);
    for (const [a, b, u, v] of [[[x0, y0], [x1, y0], 0, -1], [[x1, y0], [x1, y1], 1, 0], [[x1, y1], [x0, y1], 0, 1], [[x0, y1], [x0, y0], -1, 0]]) {
      const from = Math.max(low, i + u < 0 || i + u > X.length - 2 || j + v < 0 || j + v > Y.length - 2 ? low : top(i + u, j + v)); if (from >= high || !open((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
      const n = Math.max(1, Math.ceil((high - from) / long)); for (let s = 0; s < n; s++) { const [z0, z1] = [s, s + 1].map((q) => from + ((high - from) * q) / n); k.quad(wall, [...a, z0], [...b, z0], [...b, z1], [...a, z1]); }
    }
  }
}
