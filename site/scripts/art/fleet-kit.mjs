// Turns the shapes of one vehicle into three levels of detail. Only the left half is made: the site mirrors it.
import { MeshoptSimplifier as S } from "three/examples/jsm/libs/meshopt_simplifier.module.js";
import { abs, hypot, mesh, min, max, mix, openness } from "./sculpt.mjs";

/** What each triangle is made of. engine/explore/vehicles.ts uses the same numbers. */
export const PAINT = 0, GLASS = 1, TIRE = 2, RIM = 3, PLATE = 4, DARK = 5, METAL = 6, HEAD = 7, TAIL = 8, AMBER = 9, HOUSING = 10, SEAM = 11;

const slope = (f, p, e = 0.002) => { const g = [0, 1, 2].map((i) => { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; return f(...a) - f(...b); }), l = hypot(...g) || 1; return [...g.map((v) => v / l), l / (2 * e)]; };

/** Cut a mesh along the zero line of `where`, and give what lies inside another material. */
function stain(m, shape, where, kind) {
  const v = [], n = m.position.length / 3, mids = new Map(), index = [], kinds = [];
  for (let i = 0; i < n; i++) v.push(where(m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2]));
  const cross = (a, b) => {
    const key = a < b ? a * 1e7 + b : b * 1e7 + a;
    if (mids.has(key)) return mids.get(key);
    let lo = 0, hi = 1; const at = (t) => [0, 1, 2].map((k) => mix(m.position[a * 3 + k], m.position[b * 3 + k], t));
    for (let i = 0; i < 12; i++) { const t = (lo + hi) / 2; if (where(...at(t)) < 0 === v[a] < 0) lo = t; else hi = t; }
    const p = at((lo + hi) / 2), g = slope(shape, p), id = m.position.length / 3;
    m.position.push(...p); m.normal.push(g[0], g[1], g[2]); v.push(0); mids.set(key, id);
    return id;
  };
  const put = (a, b, c, k) => { if (a !== b && b !== c && a !== c) { index.push(a, b, c); kinds.push(k); } };
  for (let t = 0; t < m.kinds.length; t++) {
    const q = m.index.slice(t * 3, t * 3 + 3), k = m.kinds[t], inside = q.map((i) => v[i] < 0), count = inside.filter(Boolean).length;
    if (count === 0) put(...q, k); else if (count === 3) put(...q, kind);
    else {
      const lone = inside.findIndex((x) => x === (count === 1)), [a, b, c] = [q[lone], q[(lone + 1) % 3], q[(lone + 2) % 3]], ab = cross(a, b), ac = cross(a, c), one = count === 1 ? kind : k, two = count === 1 ? k : kind;
      put(a, ab, ac, one); put(ab, b, c, two); put(ab, c, ac, two);
    }
  }
  m.index = index; m.kinds = kinds;
}

/** One solid. `stains` are [where, material] in order, and later ones lie on top. */
export function solid(shape, bounds, cell, kind, stains = [], fine = cell * 0.35) {
  const m = mesh(shape, bounds, cell, fine);
  m.kinds = new Array(m.index.length / 3).fill(kind);
  for (const [where, k] of stains) stain(m, shape, where, k);
  return m;
}

/** Thin dark lines pressed onto the paint, for doors, hood and trunk. `way` is the direction they slide in from. */
export function seam(shape, path, way, thick = 0.0032) {
  const line = [], out = { position: [], normal: [], index: [], kinds: [] };
  const land = (p) => { const q = [...p]; for (let i = 0; i < 400; i++) { const d = shape(...q); if (d < 0.0003) return q; const s = max(d * 0.5, 0.0004); for (let k = 0; k < 3; k++) q[k] -= way[k] * s; } return null; };
  // Round the corners.
  for (let k = 0; k < 2; k++) path = [path[0], ...path.slice(1).flatMap((b, i) => { const a = path[i], at = (t) => a.map((v, j) => mix(v, b[j], t)); return [...(i ? [at(0.25)] : []), ...(i < path.length - 2 ? [at(0.75)] : [])]; }), path.at(-1)];
  path.slice(1).forEach((b, i) => { const a = path[i], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.025); for (let k = i ? 1 : 0; k <= n; k++) { const p = land(a.map((v, j) => mix(v, b[j], k / n))); if (p) line.push(p); } });
  line.forEach((p, i) => {
    const n = slope(shape, p), a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], t = b.map((v, k) => v - a[k]), s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], l = hypot(...s) || 1;
    for (const w of [-1, 1]) { out.position.push(...p.map((v, k) => v + n[k] * 0.003 + (s[k] / l) * w * thick)); out.normal.push(n[0], n[1], n[2]); }
    if (i) { const q = i * 2; out.index.push(q - 2, q - 1, q, q, q - 1, q + 1); out.kinds.push(SEAM, SEAM); }
  });
  // Face outward, whichever way the path ran.
  for (let t = 0; t < out.kinds.length; t++) { const [a, b, c] = out.index.slice(t * 3, t * 3 + 3), P = (i) => out.position.slice(i * 3, i * 3 + 3), u = P(b).map((v, k) => v - P(a)[k]), w = P(c).map((v, k) => v - P(a)[k]), f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], n = out.normal.slice(a * 3, a * 3 + 3); if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0) out.index.splice(t * 3, 3, a, c, b); }
  return out;
}

/** Join pieces, keep x >= 0, and split corners where the material changes. */
export function gather(pieces, scene, half = true, reach = 0.35) {
  const open = openness(scene, reach), out = { position: [], normal: [], kind: [], shade: [], index: [] };
  for (const m of pieces) {
    const seen = new Map();
    for (let t = 0; t < m.kinds.length; t++) {
      const q = m.index.slice(t * 3, t * 3 + 3);
      if (half && q.every((i) => m.position[i * 3] <= 1e-5)) continue;
      for (const i of q) {
        const key = i * 16 + m.kinds[t];
        if (!seen.has(key)) {
          const p = m.position.slice(i * 3, i * 3 + 3), n = m.normal.slice(i * 3, i * 3 + 3);
          if (half && p[0] < 0) p[0] = 0;
          seen.set(key, out.kind.length);
          out.position.push(...p); out.normal.push(...n); out.kind.push(m.kinds[t]); out.shade.push(m.shade ?? open(p, n));
        }
        out.index.push(seen.get(key));
      }
    }
  }
  return out;
}

/** The same shape with fewer triangles. The outline of every material in `keep` stays as it is, so round lamps stay round. */
export async function reduce(m, triangles, error, care = 0.12, keep = []) {
  await S.ready;
  const n = m.kind.length, at = Float32Array.from(m.position), size = S.getScale(at, 3), extra = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) extra[i * 5 + k] = m.normal[i * 3 + k]; extra[i * 5 + 3] = m.shade[i]; extra[i * 5 + 4] = m.kind[i]; }
  const kinds = new Map(), spot = (i) => m.position.slice(i * 3, i * 3 + 3).join();
  if (keep.length) for (let i = 0; i < n; i++) kinds.set(spot(i), (kinds.get(spot(i)) ?? new Set()).add(m.kind[i]));
  const fixed = keep.length ? Uint8Array.from(m.kind, (_, i) => { const at = kinds.get(spot(i)); return at.size > 1 && keep.some((k) => at.has(k)) ? 1 : 0; }) : null;
  const from = Uint32Array.from(m.index), [index] = S.simplifyWithAttributes(from, at, 3, extra, 5, [care, care, care, care * 3, 0.5], fixed, triangles * 3, error / size, ["Prune"]);
  const moved = new Map(), out = { position: [], normal: [], kind: [], shade: [], index: [] };
  for (const i of index) {
    if (!moved.has(i)) { moved.set(i, moved.size); for (let k = 0; k < 3; k++) { out.position.push(m.position[i * 3 + k]); out.normal.push(m.normal[i * 3 + k]); } out.kind.push(m.kind[i]); out.shade.push(m.shade[i]); }
    out.index.push(moved.get(i));
  }
  return out;
}
