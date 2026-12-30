// Draws a street's paving as a picture that repeats along it, for the scripts that use paving.mjs.
import sharp from "sharp";

const mix = (a, b, t) => a + (b - a) * t;
/** The same number between 0 and 1 for the same two whole numbers. */
export const roll = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
export const wrap = (v, n) => ((v % n) + n) % n;

/**
 * A picture `long` by `wide` meters. `color(s, u)` says what is `s` meters along the street and `u` meters across it, as red, green and blue up to 255. It takes the middle of four spots for each pixel, so edges are smooth.
 * The builder shrinks a picture to 1024 pixels, so a wide one is cut into bands that lie side by side.
 */
export async function picture({ long, wide, pixels: [W, H], color, surface = "stone" }) {
  const n = Math.ceil(H / 1024), one = Math.round(H / n), tall = one * n;
  return { long, wide, bands: await Promise.all(Array.from({ length: n }, async (_, band) => {
    const data = Buffer.alloc(W * one * 3);
    for (let y = 0; y < one; y++) for (let x = 0; x < W; x++) {
      const sum = [0, 0, 0];
      for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) color(((x + a) / W) * long, ((band * one + y + b) / tall) * wide).forEach((v, i) => { sum[i] += v / 4; });
      sum.forEach((v, i) => { data[(y * W + x) * 3 + i] = Math.max(0, Math.min(255, Math.round(v))); });
    }
    return { png: await sharp(data, { raw: { width: W, height: one, channels: 3 } }).png().toBuffer(), surface, lit: false };
  })) };
}

/**
 * Lays that picture along a line from `along`, between two distances and from `u0` meters across it to `u1`. It follows the ground every 2 m along the street, and at every step across.
 * Every triangle faces out: up on top, and away from the middle at the sides. The builder works out from that how much sky a spot sees, and paving that faced down got dark patches.
 * `edge` paints its two sides and ends down to the ground, and `plain` is its color from far away.
 */
export function ribbon({ near, far, pictures, put }, line, look, { from, to, u0, u1, up, across = 6, edge, plain, start = 0 }) {
  const at = (s, u, h) => put(...line.at(s, u), h), lay = (step, parts, h, [v0, v1], add) => {
    const n = Math.max(1, Math.ceil((to - from) / step));
    for (let i = 0; i < n; i++) for (let j = 0; j < parts; j++) {
      const s = [mix(from, to, i / n), mix(from, to, (i + 1) / n)], v = [j / parts, (j + 1) / parts], c = [[s[0], v[0]], [s[0], v[1]], [s[1], v[1]], [s[1], v[0]]];
      for (const t of [[0, 1, 2], [0, 2, 3]]) add(t.map((q) => at(c[q][0], mix(v0, v1, c[q][1]), h)), t.map((q) => c[q]));
    }
  };
  look.bands.forEach((band, k, { length: n }) => {
    let one = pictures.find((p) => p.band === band);
    if (!one) pictures.push(one = { ...band, band, position: [], uv: [] });
    lay(2, Math.ceil(across / n), up, [mix(u0, u1, k / n), mix(u0, u1, (k + 1) / n)], (p, c) => { one.position.push(...p.flat()); one.uv.push(...c.flatMap(([s, v]) => [(s - start) / look.long, v])); });
  });
  lay(12, 2, up + 0.08, [u0, u1], (p) => far.tri(plain, ...p));
  if (!edge) return;
  const wall = (a, b) => { const [p, q, r, t] = [at(...a, up), at(...b, up), at(...b, -0.05), at(...a, -0.05)]; near.tri(edge, p, q, r); near.tri(edge, p, r, t); }, n = Math.ceil((to - from) / 4), s = (i) => mix(from, to, i / n);
  for (let i = 0; i < n; i++) { wall([s(i + 1), u1], [s(i), u1]); wall([s(i), u0], [s(i + 1), u0]); }
  for (let j = 0; j < across; j++) { const u = (k) => mix(u0, u1, k / across); wall([from, u(j + 1)], [from, u(j)]); wall([to, u(j)], [to, u(j + 1)]); }
}

/** Where streets with cars cross a line, as `[from, to]` in meters along it, each widened by `more`. `half` is how far to its sides to look. */
export function crossings(roads, line, half, more) {
  const [p0, p1] = [line.at(0, 0), line.at(line.long, 0)], [ex, ey] = [(p1[0] - p0[0]) / line.long, (p1[1] - p0[1]) / line.long], out = [];
  // Good for a street that is nearly straight.
  const flat = ([x, y]) => [(x - p0[0]) * ex + (y - p0[1]) * ey, (x - p0[0]) * ey - (y - p0[1]) * ex];
  for (const [wide, ...v] of roads) for (let i = 0; i + 3 < v.length; i += 2) {
    const a = flat([v[i] / 2, v[i + 1] / 2]), b = flat([v[i + 2] / 2, v[i + 3] / 2]), low = Math.min(a[1], b[1]), high = Math.max(a[1], b[1]);
    if (Math.abs(b[0] - a[0]) * 1.2 > high - low || low > half || high < -half) continue;
    const s = (a[0] + b[0]) / 2;
    if (s > -wide && s < line.long + wide) out.push([s - wide / 2 - more, s + wide / 2 + more]);
  }
  return out.sort((a, b) => a[0] - b[0]).reduce((all, g) => { if (all.length && g[0] <= all.at(-1)[1]) all.at(-1)[1] = Math.max(all.at(-1)[1], g[1]); else all.push([...g]); return all; }, []);
}
/** The pieces of a line between those crossings, cut again where they are longer than `most`. */
export function between(gaps, from, to, most = Infinity) {
  const out = [];
  let s = from;
  for (const [a, b] of [...gaps, [to, to]]) { if (Math.min(a, to) - s > 3) out.push([s, Math.min(a, to)]); s = Math.max(s, b); }
  return out.flatMap(([a, b]) => { const n = Math.max(1, Math.ceil((b - a) / most)); return Array.from({ length: n }, (_, i) => [mix(a, b, i / n), mix(a, b, (i + 1) / n)]); });
}
/** Groups those pieces into models no longer than `most`, because detail loads near a model's middle. */
export function groups(pieces, most = 500) {
  const out = [];
  for (const p of pieces) if (out.length && p[1] - out.at(-1)[0][0] <= most) out.at(-1).push(p); else out.push([p]);
  return out;
}
