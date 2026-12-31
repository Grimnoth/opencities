// For Palermo's landmarks, which stand on streets that slope.
/** Carries every wall that ends at the street on below it, by `down` meters, because the ground falls away along a wide building. Gives the shape back. */
export function deepen(s, down) {
  for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => p.slice(i + k, i + k + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.abs(n[1]) < 0.05 * Math.hypot(...n)) for (const k of [1, 4, 7]) if (Math.abs(p[i + k]) < 0.03) p[i + k] = -down;
  }
  return s;
}
