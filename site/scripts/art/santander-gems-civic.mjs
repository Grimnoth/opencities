// 35 high-value named Santander civic, religious & 1929 Valdecilla landmarks (`gems-civic`):
//   node site/scripts/art/santander-gems-civic.mjs <key> <out.glb>
//
// Architectural language:
// - Calm Cantabrian OpenCities aesthetic, strict "surface #hex" materials only (zero bare #hex)
// - Zero z-fighting: glazing >= +0.19 m along CCW outward normal; solid 3D cornices, buttresses
//   (>= +0.35 m), quoins, canopies (+1.05 m), portals, sunshades, loggias & frames with return faces
// - Anchored stone/ashlar plinths down to <= min(m.skirt - 0.15, -2.0) so minY <= m.skirt
// - Multi-part buried internal seam culling & concave-safe roofs (inscribed OBB spines + eaves skirt)
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, abs, max, min, hypot, floor, ceil, round, atan2 } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-gems-civic.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-gems-civic.mjs <civic_01..civic_35> <out.glb>");
  process.exit(1);
}

const s = shape();
const at = (e, n, y) => [e, y, -n];

// ── Deterministic Hash & Utilities ───────────────────────────────────────────────────────────────
const hashInt = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
};
const hash01 = (str) => (hashInt(str) % 10000) / 10000;
const pick = (arr, key) => arr[hashInt(key) % arr.length];
const round2 = (v) => round(v * 100) / 100;

// ── 2D Polygon, OBB & Inscribed Spine Math ───────────────────────────────────────────────────────
const polyArea = (p) => {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
    a += x0 * y1 - x1 * y0;
  }
  return a / 2;
};

const polyCentroid = (pts) => {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    const cr = x0 * y1 - x1 * y0;
    a += cr;
    cx += (x0 + x1) * cr;
    cy += (y0 + y1) * cr;
  }
  if (abs(a) < 1e-4) {
    return [
      pts.reduce((t, p) => t + p[0], 0) / pts.length,
      pts.reduce((t, p) => t + p[1], 0) / pts.length,
    ];
  }
  return [cx / (3 * a), cy / (3 * a)];
};

const pointInPoly = (pt, poly) => {
  const [px, py] = pt;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const distToSeg = (pt, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  if (l2 < 1e-8) return hypot(pt[0] - a[0], pt[1] - a[1]);
  const t = max(0, min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / l2));
  return hypot(pt[0] - (a[0] + t * dx), pt[1] - (a[1] + t * dy));
};

const distToPolyEdges = (pt, poly) => {
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const v = distToSeg(pt, poly[i], poly[(i + 1) % poly.length]);
    if (v < d) d = v;
  }
  return d;
};

const segsIntersect = (a, b, c, d) => {
  const ccw3 = (p, q, r) => (r[1] - p[1]) * (q[0] - p[0]) > (q[1] - p[1]) * (r[0] - p[0]);
  return ccw3(a, c, d) !== ccw3(b, c, d) && ccw3(a, b, c) !== ccw3(a, b, d);
};

// Normalize polygon to CCW while preserving roadEdges indices and merging collinear identical-flag edges
const normalizePart = (part) => {
  let pts = part.pts.map(([x, y]) => [x, y]);
  let roadSet = new Set(part.roadEdges || []);
  if (polyArea(pts) < 0) {
    const n = pts.length;
    pts = [...pts].reverse();
    const mapped = new Set();
    for (const i of roadSet) mapped.add((n - 2 - i + n) % n);
    roadSet = mapped;
  }
  const clean = [];
  const cleanRoad = new Set();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (hypot(b[0] - a[0], b[1] - a[1]) >= 0.05) {
      if (roadSet.has(i)) cleanRoad.add(clean.length);
      clean.push(a);
    }
  }
  if (clean.length < 3) return { pts, roadSet };
  return { pts: clean, roadSet: cleanRoad };
};

// Pole of inaccessibility for safe interior tower/lantern/cupola placement
const findPole = (pts) => {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  let bx = (minX + maxX) / 2, by = (minY + maxY) / 2, bd = -1;
  const c = polyCentroid(pts);
  if (pointInPoly(c, pts)) { bx = c[0]; by = c[1]; bd = distToPolyEdges(c, pts); }
  const steps = 16;
  const wx = max(0.5, maxX - minX), wy = max(0.5, maxY - minY);
  for (let ix = 0; ix <= steps; ix++) {
    for (let iy = 0; iy <= steps; iy++) {
      const x = minX + (wx * (ix + 0.5)) / (steps + 1);
      const y = minY + (wy * (iy + 0.5)) / (steps + 1);
      if (!pointInPoly([x, y], pts)) continue;
      const d = distToPolyEdges([x, y], pts);
      if (d > bd) { bd = d; bx = x; by = y; }
    }
  }
  let step = max(wx, wy) / (steps + 1);
  for (let it = 0; it < 5; it++) {
    step *= 0.5;
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      const nx = bx + ox * step, ny = by + oy * step;
      if (!pointInPoly([nx, ny], pts)) continue;
      const d = distToPolyEdges([nx, ny], pts);
      if (d > bd) { bd = d; bx = nx; by = ny; }
    }
  }
  return { x: bx, y: by, r: max(0, bd), minX, maxX, minY, maxY };
};

// Dominant OBB orientation angle (radians)
const principalAxis = (pts) => {
  const bins = new Map();
  let bestLen = 0, bestAng = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy);
    if (len < 0.7) continue;
    let ang = atan2(dy, dx);
    while (ang < 0) ang += PI;
    while (ang >= PI) ang -= PI;
    const key = round((ang * 180) / PI / 5);
    const cur = bins.get(key) ?? { sumL: 0, sx: 0, sy: 0 };
    cur.sumL += len;
    cur.sx += cos(ang * 2) * len;
    cur.sy += sin(ang * 2) * len;
    bins.set(key, cur);
    if (cur.sumL > bestLen) {
      bestLen = cur.sumL;
      bestAng = atan2(cur.sy, cur.sx) / 2;
    }
  }
  const ca = cos(bestAng), sa = sin(bestAng);
  let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
  for (const [x, y] of pts) {
    const u = x * ca + y * sa, v = -x * sa + y * ca;
    if (u < uMin) uMin = u; if (u > uMax) uMax = u;
    if (v < vMin) vMin = v; if (v > vMax) vMax = v;
  }
  if (vMax - vMin > uMax - uMin) return { ang: bestAng + PI / 2, lenU: vMax - vMin, lenV: uMax - uMin };
  return { ang: bestAng, lenU: uMax - uMin, lenV: vMax - vMin };
};

// Verify every sample point of a UV rectangle lies cleanly inside polygon
const rectFitsInPoly = (ang, u0, u1, v0, v1, pts, edgeMargin = 0.08) => {
  if (u1 - u0 < 1.0 || v1 - v0 < 1.0) return false;
  const ca = cos(ang), sa = sin(ang);
  const toW = (u, v) => [u * ca - v * sa, u * sa + v * ca];
  for (let iu = 0; iu <= 6; iu++) {
    for (let iv = 0; iv <= 4; iv++) {
      const u = mix(u0, u1, iu / 6), v = mix(v0, v1, iv / 4);
      const wp = toW(u, v);
      if (!pointInPoly(wp, pts)) return false;
      if ((iu === 0 || iu === 6 || iv === 0 || iv === 4) && edgeMargin > 0 && distToPolyEdges(wp, pts) < edgeMargin) {
        return false;
      }
    }
  }
  return true;
};

// Exact largest axis-aligned rectangle strictly inscribed inside polygon at angle `ang`
const findInscribedRect = (pts, ang, { edgeMargin = 0.12, uClamp = null, vClamp = null } = {}) => {
  const ca = cos(ang), sa = sin(ang);
  const rot = pts.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]);
  let uMin = Infinity, uMax = -Infinity;
  for (const [u] of rot) { if (u < uMin) uMin = u; if (u > uMax) uMax = u; }
  if (uClamp) { uMin = max(uMin, uClamp[0]); uMax = min(uMax, uClamp[1]); }
  if (uMax - uMin < 1.5) return null;

  const N = 40;
  const sliceIntervals = [];
  for (let i = 0; i < N; i++) {
    const u = mix(uMin, uMax, (i + 0.5) / N);
    const hits = [];
    for (let k = 0; k < rot.length; k++) {
      const [uA, vA] = rot[k], [uB, vB] = rot[(k + 1) % rot.length];
      if ((uA <= u && uB > u) || (uB <= u && uA > u)) {
        hits.push(vA + ((u - uA) / (uB - uA)) * (vB - vA));
      }
    }
    hits.sort((a, b) => a - b);
    const ivs = [];
    for (let k = 0; k + 1 < hits.length; k += 2) {
      let va = hits[k] + edgeMargin, vb = hits[k + 1] - edgeMargin;
      if (vClamp) { va = max(va, vClamp[0]); vb = min(vb, vClamp[1]); }
      if (vb - va >= 1.2) ivs.push([va, vb]);
    }
    sliceIntervals.push({ u, ivs });
  }

  let best = null, bestArea = 0;
  for (let i0 = 0; i0 < N; i0++) {
    if (!sliceIntervals[i0].ivs.length) continue;
    for (const [startA, startB] of sliceIntervals[i0].ivs) {
      let lo = startA, hi = startB;
      for (let i1 = i0; i1 < N; i1++) {
        // Intersect [lo, hi] with any matching interval in slice i1
        let matched = null;
        for (const [a, b] of sliceIntervals[i1].ivs) {
          const nlo = max(lo, a), nhi = min(hi, b);
          if (nhi - nlo >= 1.2 && (!matched || (nhi - nlo) > (matched[1] - matched[0]))) {
            matched = [nlo, nhi];
          }
        }
        if (!matched) break;
        lo = matched[0]; hi = matched[1];
        const u0 = mix(uMin, uMax, i0 / N) + edgeMargin * 0.5;
        const u1 = mix(uMin, uMax, (i1 + 1) / N) - edgeMargin * 0.5;
        const w = u1 - u0, h = hi - lo;
        const ar = w * h;
        if (w >= 2.2 && h >= 2.2 && ar > bestArea) {
          if (rectFitsInPoly(ang, u0, u1, lo, hi, pts, edgeMargin * 0.5)) {
            bestArea = ar;
            best = { ang, u0, u1, v0: lo, v1: hi, w, h, area: ar };
          }
        }
      }
    }
  }
  return best;
};

// ── Core 3D Primitives (Outward CCW Normals, Zero Coplanar Z-Fighting) ──────────────────────────
const lid = (m, out, y) => {
  const o = polyArea(out) < 0 ? [...out].reverse() : out;
  if (o.length < 3 || abs(polyArea(o)) < 0.01) return;
  const v = o.map(([a, b]) => new Vector2(a, b));
  for (const f of ShapeUtils.triangulateShape(v, [])) {
    const p = f.map((i) => o[i]);
    if (!p[0] || !p[1] || !p[2]) continue;
    const tri = polyArea(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

const culledWalls = (m, edges, y0, y1, { cullBuried = true } = {}) => {
  if (y1 <= y0 + 0.01) return;
  for (const e of edges) {
    if (e.len < 0.04) continue;
    if (cullBuried && e.fullBuried && e.neighborTop >= y1 - 0.08) continue;
    const startY = cullBuried && e.fullBuried && e.neighborTop > y0 + 0.2 ? min(y1, e.neighborTop - 0.14) : y0;
    if (y1 <= startY + 0.02) continue;
    s.quad(m, at(...e.p, startY), at(...e.q, startY), at(...e.q, y1), at(...e.p, y1));
  }
};

const rawPrism = (m, o, y0, y1, { roof = m, cap = true } = {}) => {
  const ccw = polyArea(o) < 0 ? [...o].reverse() : o;
  for (let i = 0; i < ccw.length; i++) {
    const p = ccw[i], q = ccw[(i + 1) % ccw.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue;
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  }
  if (cap) lid(roof, ccw, y1);
};

// Edge-aligned 3D solid box with return faces (omits back face when flush at d0 === 0)
const edgeBox = (m, p, ux, uy, nx, ny, t0, t1, d0, d1, y0, y1, { back = d0 > 0.01, top = true, bottom = true, sides = true } = {}) => {
  if (t1 <= t0 + 0.02 || y1 <= y0 + 0.02 || d1 <= d0 + 0.01) return;
  const b0 = [p[0] + ux * t0 + nx * d0, p[1] + uy * t0 + ny * d0];
  const b1 = [p[0] + ux * t1 + nx * d0, p[1] + uy * t1 + ny * d0];
  const f0 = [p[0] + ux * t0 + nx * d1, p[1] + uy * t0 + ny * d1];
  const f1 = [p[0] + ux * t1 + nx * d1, p[1] + uy * t1 + ny * d1];
  s.quad(m, at(...f0, y0), at(...f1, y0), at(...f1, y1), at(...f0, y1));
  if (back) s.quad(m, at(...b1, y0), at(...b0, y0), at(...b0, y1), at(...b1, y1));
  if (top) s.quad(m, at(...b0, y1), at(...f0, y1), at(...f1, y1), at(...b1, y1));
  if (bottom) s.quad(m, at(...b0, y0), at(...b1, y0), at(...f1, y0), at(...f0, y0));
  if (sides) {
    s.quad(m, at(...b0, y0), at(...f0, y0), at(...f0, y1), at(...b0, y1));
    s.quad(m, at(...f1, y0), at(...b1, y0), at(...b1, y1), at(...f1, y1));
  }
};

// Outward-facing quad strictly offset at >= +0.19 m from its supporting wall
const edgeQuad = (m, p, ux, uy, nx, ny, t0, t1, d, y0, y1) => {
  if (t1 <= t0 + 0.02 || y1 <= y0 + 0.02) return;
  const a0 = [p[0] + ux * t0 + nx * d, p[1] + uy * t0 + ny * d];
  const a1 = [p[0] + ux * t1 + nx * d, p[1] + uy * t1 + ny * d];
  s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
};

// Outward arched/lancet quad strictly offset >= +0.19 m (for church stained glass & arched portals!)
const edgeArchQuad = (m, p, ux, uy, nx, ny, tc, hw, d, yBot, ySpring, archRise, { pointed = false, segs = 5 } = {}) => {
  if (hw < 0.14 || ySpring < yBot + 0.15) return;
  edgeQuad(m, p, ux, uy, nx, ny, tc - hw, tc + hw, d, yBot, ySpring);
  const c = [p[0] + ux * tc + nx * d, p[1] + uy * tc + ny * d];
  const cPt = at(...c, ySpring);
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * PI, a1 = ((i + 1) / segs) * PI;
    const x0 = pointed ? cos(a0) * (1 - 0.18 * sin(a0)) : cos(a0);
    const x1 = pointed ? cos(a1) * (1 - 0.18 * sin(a1)) : cos(a1);
    const y0 = pointed ? Math.pow(sin(a0), 0.72) : sin(a0);
    const y1 = pointed ? Math.pow(sin(a1), 0.72) : sin(a1);
    const p0 = [p[0] + ux * (tc + hw * x0) + nx * d, p[1] + uy * (tc + hw * x0) + ny * d];
    const p1 = [p[0] + ux * (tc + hw * x1) + nx * d, p[1] + uy * (tc + hw * x1) + ny * d];
    s.tri(m, cPt, at(...p0, ySpring + archRise * y0), at(...p1, ySpring + archRise * y1));
  }
};

// 3D horizontal band (plinth water-table, belt course, cornice) with corner miters
const addBand = (m, edges, y0, y1, d = 0.28, edgeFilter = null, { minLen = 0.6, bridgeCorners = true } = {}) => {
  if (y1 <= y0 + 0.02) return;
  const active = new Map();
  for (const e of edges) {
    if (e.len < minLen || e.buried) continue;
    if (edgeFilter && !edgeFilter(e)) continue;
    active.set(e.i, e);
    const p2 = [e.p[0] + e.nx * d, e.p[1] + e.ny * d];
    const q2 = [e.q[0] + e.nx * d, e.q[1] + e.ny * d];
    s.quad(m, at(...p2, y0), at(...q2, y0), at(...q2, y1), at(...p2, y1));
    s.quad(m, at(...e.p, y1), at(...p2, y1), at(...q2, y1), at(...e.q, y1));
    s.quad(m, at(...e.p, y0), at(...e.q, y0), at(...q2, y0), at(...p2, y0));
  }
  const n = edges.length;
  for (const e of active.values()) {
    const prev = edges[(e.i - 1 + n) % n];
    const next = edges[(e.i + 1) % n];
    const p2 = [e.p[0] + e.nx * d, e.p[1] + e.ny * d];
    const q2 = [e.q[0] + e.nx * d, e.q[1] + e.ny * d];
    if (!active.has(prev.i)) {
      s.quad(m, at(...e.p, y0), at(...p2, y0), at(...p2, y1), at(...e.p, y1));
    } else if (bridgeCorners) {
      const cr = prev.ux * e.uy - prev.uy * e.ux;
      if (cr > 0.14) {
        const pp2 = [e.p[0] + prev.nx * d, e.p[1] + prev.ny * d];
        s.quad(m, at(...pp2, y0), at(...p2, y0), at(...p2, y1), at(...pp2, y1));
        s.tri(m, at(...e.p, y1), at(...pp2, y1), at(...p2, y1));
        s.tri(m, at(...e.p, y0), at(...p2, y0), at(...pp2, y0));
      }
    }
    if (!active.has(next.i)) {
      s.quad(m, at(...q2, y0), at(...e.q, y0), at(...e.q, y1), at(...q2, y1));
    }
  }
};

// Turned rotational solid (cupola drums, domes, bells, spires)
const turned = (m, e, n, list, sides = 8, { turn = 0, cap = true, base = true } = {}) =>
  s.skin(
    m,
    list.map(([y, r]) =>
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * 2 * PI + turn;
        const q = max(r, 0.02);
        return at(e + q * cos(a), n + q * sin(a), y);
      })
    ),
    { cap, base }
  );

// Local rotated UV coordinate frame
const frameOf = (deg, ox = 0, oy = 0, isRadians = false) => {
  const rad = isRadians ? deg : (deg * PI) / 180;
  const ca = cos(rad), sa = sin(rad);
  const xy = (u, v) => [ox + u * ca - v * sa, oy + u * sa + v * ca];
  const P = (u, v, y) => at(ox + u * ca - v * sa, oy + u * sa + v * ca, y);
  const rectUV = (u0, u1, v0, v1) => [xy(u0, v0), xy(u1, v0), xy(u1, v1), xy(u0, v1)];
  const box = (m, u0, u1, v0, v1, y0, y1, { roof = m, cap = true } = {}) => {
    if (u1 <= u0 + 0.01 || v1 <= v0 + 0.01 || y1 <= y0 + 0.01) return;
    rawPrism(m, rectUV(u0, u1, v0, v1), y0, y1, { roof, cap });
  };
  const hipBox = (roofMat, u0, u1, v0, v1, y0, y1, { ridgeRatio = 0.55 } = {}) => {
    const du = u1 - u0, dv = v1 - v0;
    if (du < 0.8 || dv < 0.8 || y1 <= y0 + 0.1) return;
    const bot = rectUV(u0, u1, v0, v1);
    let ru0, ru1, rv0, rv1;
    if (du >= dv) {
      const inset = min(du * 0.42, dv * 0.48 * ridgeRatio + dv * 0.08);
      ru0 = u0 + inset; ru1 = u1 - inset; rv0 = (v0 + v1) / 2 - 0.12; rv1 = (v0 + v1) / 2 + 0.12;
    } else {
      const inset = min(dv * 0.42, du * 0.48 * ridgeRatio + du * 0.08);
      ru0 = (u0 + u1) / 2 - 0.12; ru1 = (u0 + u1) / 2 + 0.12; rv0 = v0 + inset; rv1 = v1 - inset;
    }
    const top = rectUV(ru0, ru1, rv0, rv1);
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4;
      s.quad(roofMat, at(...bot[i], y0), at(...bot[n], y0), at(...top[n], y1), at(...top[i], y1));
    }
    lid(roofMat, top, y1);
  };
  const gableBox = (wallMat, roofMat, u0, u1, v0, v1, y0, y1, rise, { alongU = true, overhang = 0.22, walls = true } = {}) => {
    if (walls && y1 > y0 + 0.02) box(wallMat, u0, u1, v0, v1, y0, y1, { roof: wallMat, cap: false });
    if (alongU) {
      const vm = (v0 + v1) / 2, eu0 = u0 - overhang, eu1 = u1 + overhang, ev0 = v0 - overhang, ev1 = v1 + overhang;
      s.quad(roofMat, P(eu0, ev0, y1), P(eu1, ev0, y1), P(eu1, vm, y1 + rise), P(eu0, vm, y1 + rise));
      s.quad(roofMat, P(eu1, ev1, y1), P(eu0, ev1, y1), P(eu0, vm, y1 + rise), P(eu1, vm, y1 + rise));
      s.tri(wallMat, P(u0, v1, y1), P(u0, v0, y1), P(u0, vm, y1 + rise));
      s.tri(wallMat, P(u1, v0, y1), P(u1, v1, y1), P(u1, vm, y1 + rise));
    } else {
      const um = (u0 + u1) / 2, eu0 = u0 - overhang, eu1 = u1 + overhang, ev0 = v0 - overhang, ev1 = v1 + overhang;
      s.quad(roofMat, P(eu0, ev1, y1), P(eu0, ev0, y1), P(um, ev0, y1 + rise), P(um, ev1, y1 + rise));
      s.quad(roofMat, P(eu1, ev0, y1), P(eu1, ev1, y1), P(um, ev1, y1 + rise), P(um, ev0, y1 + rise));
      s.tri(wallMat, P(u0, v0, y1), P(u1, v0, y1), P(um, v0, y1 + rise));
      s.tri(wallMat, P(u1, v1, y1), P(u0, v1, y1), P(um, v1, y1 + rise));
    }
  };
  return { rad, ca, sa, xy, P, rectUV, box, hipBox, gableBox };
};

// Concave-safe overhanging pitched perimeter eaves skirt + watertight deck cap
const addEavesSkirt = (roofMat, eaveMat, pts, edges, yEave, { overhang = 0.44, rise = 0.45, minEdge = 0.9 } = {}) => {
  const active = new Map();
  const yTop = yEave + rise;
  const yBot = yEave - 0.14;
  for (const e of edges) {
    if (e.len < minEdge || e.buried) continue;
    active.set(e.i, e);
    const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
    const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
    s.quad(roofMat, at(...p2, yBot), at(...q2, yBot), at(...e.q, yTop), at(...e.p, yTop));
    s.quad(eaveMat, at(...e.p, yBot), at(...e.q, yBot), at(...q2, yBot), at(...p2, yBot));
  }
  const n = edges.length;
  for (const e of active.values()) {
    const prev = edges[(e.i - 1 + n) % n];
    const next = edges[(e.i + 1) % n];
    const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
    const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
    if (!active.has(prev.i)) {
      s.tri(eaveMat, at(...e.p, yBot), at(...p2, yBot), at(...e.p, yTop));
    } else {
      const cr = prev.ux * e.uy - prev.uy * e.ux;
      if (cr > 0.12) {
        const pp2 = [e.p[0] + prev.nx * overhang, e.p[1] + prev.ny * overhang];
        s.tri(roofMat, at(...pp2, yBot), at(...p2, yBot), at(...e.p, yTop));
        s.tri(eaveMat, at(...e.p, yBot), at(...p2, yBot), at(...pp2, yBot));
      }
    }
    if (!active.has(next.i)) {
      s.tri(eaveMat, at(...q2, yBot), at(...e.q, yBot), at(...e.q, yTop));
    }
  }
  lid(roofMat, pts, yTop);
  return yTop;
};

// Check convex/star-convex roof safety before calling shrink hip roof
const shrinkPoly = (pts, f) => {
  const [cx, cy] = polyCentroid(pts);
  return pts.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
};

const isSafeHip = (pts, inset = 0.48) => {
  if (pts.length > 10 || pts.length < 3) return false;
  const origArea = polyArea(pts);
  if (origArea < 24) return false;
  const c = polyCentroid(pts);
  if (!pointInPoly(c, pts)) return false;
  const top = shrinkPoly(pts, inset);
  if (polyArea(top) < origArea * 0.12) return false;
  for (const tp of top) if (!pointInPoly(tp, pts)) return false;
  for (let i = 0; i < top.length; i++) {
    const a = top[i], b = top[(i + 1) % top.length];
    for (let j = i + 2; j < top.length; j++) {
      if (i === 0 && j === top.length - 1) continue;
      if (segsIntersect(a, b, top[j], top[(j + 1) % top.length])) return false;
    }
    for (let j = 0; j < pts.length; j++) {
      if (segsIntersect(a, b, pts[j], pts[(j + 1) % pts.length])) return false;
    }
  }
  return true;
};

const addSafeHipRoof = (roofMat, eaveMat, pts, edges, y0, y1, inset = 0.46, overhang = 0.40) => {
  const top = shrinkPoly(pts, inset);
  const active = new Map();
  for (const e of edges) {
    if (e.len < 0.08) continue;
    const ti = top[e.i], tj = top[(e.i + 1) % top.length];
    if (e.buried) {
      s.quad(roofMat, at(...e.p, y0), at(...e.q, y0), at(...tj, y1), at(...ti, y1));
      continue;
    }
    active.set(e.i, e);
    const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
    const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
    s.quad(roofMat, at(...p2, y0 - 0.12), at(...q2, y0 - 0.12), at(...tj, y1), at(...ti, y1));
    s.quad(eaveMat, at(...e.p, y0 - 0.12), at(...e.q, y0 - 0.12), at(...q2, y0 - 0.12), at(...p2, y0 - 0.12));
  }
  const n = edges.length;
  for (const e of active.values()) {
    const prev = edges[(e.i - 1 + n) % n];
    const next = edges[(e.i + 1) % n];
    const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
    const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
    const ti = top[e.i], tj = top[(e.i + 1) % top.length];
    if (!active.has(prev.i)) {
      s.tri(eaveMat, at(...e.p, y0 - 0.12), at(...p2, y0 - 0.12), at(...ti, y1));
    } else {
      const cr = prev.ux * e.uy - prev.uy * e.ux;
      if (cr > 0.12) {
        const pp2 = [e.p[0] + prev.nx * overhang, e.p[1] + prev.ny * overhang];
        s.tri(roofMat, at(...pp2, y0 - 0.12), at(...p2, y0 - 0.12), at(...ti, y1));
        s.tri(eaveMat, at(...e.p, y0 - 0.12), at(...p2, y0 - 0.12), at(...pp2, y0 - 0.12));
      }
    }
    if (!active.has(next.i)) {
      s.tri(eaveMat, at(...q2, y0 - 0.12), at(...e.q, y0 - 0.12), at(...tj, y1));
    }
  }
  lid(roofMat, top, y1);
};

// ── Reusable Architectural Detail Helpers (Zero Z-Fighting) ──────────────────────────────────────

// Corner quoins (esquinales +0.23 m) on convex exposed corners
const addCornerQuoins = (mat, edges, yBot, yTop, { maxCorners = 4, stepY = 1.45, bh = 0.48, qd = 0.23 } = {}) => {
  if (yTop - yBot < 2.2 || maxCorners <= 0) return new Set();
  const cands = [];
  const n = edges.length;
  for (let i = 0; i < n; i++) {
    const prev = edges[(i - 1 + n) % n];
    const curr = edges[i];
    if (prev.buried || curr.buried) continue;
    if (prev.len < 2.2 || curr.len < 2.2) continue;
    const cr = prev.ux * curr.uy - prev.uy * curr.ux;
    if (cr < 0.25) continue;
    const score = (prev.isRoad ? 40 : 0) + (curr.isRoad ? 40 : 0) + min(prev.len, curr.len) + cr * 15;
    cands.push({ i, prev, curr, score });
  }
  cands.sort((a, b) => b.score - a.score);
  const picked = cands.slice(0, maxCorners);
  const set = new Set();
  for (const { i, prev, curr } of picked) {
    set.add(i);
    const startY = max(yBot, prev.neighborTop + 0.25, curr.neighborTop + 0.25);
    let idx = 0;
    for (let y = startY; y + bh <= yTop - 0.15; y += stepY, idx++) {
      const lC = idx % 2 === 0 ? 0.68 : 0.38;
      const lP = idx % 2 === 0 ? 0.38 : 0.68;
      edgeBox(mat, curr.p, curr.ux, curr.uy, curr.nx, curr.ny, 0.0, min(lC, curr.len * 0.22), 0.0, qd, y, y + bh);
      edgeBox(mat, prev.p, prev.ux, prev.uy, prev.nx, prev.ny, max(prev.len * 0.78, prev.len - lP), prev.len, 0.0, qd, y, y + bh);
    }
  }
  return set;
};

// Stepped masonry church buttress (>= +0.35 m outward projection!)
const addButtress = (mat, capMat, e, tc, yBot, yTop, { width = 0.66, depth = 0.42 } = {}) => {
  const hw = width / 2;
  if (tc - hw < 0.15 || tc + hw > e.len - 0.15 || yTop - yBot < 2.2) return;
  const midY = mix(yBot, yTop, 0.52);
  // Lower heavy stage (+depth)
  edgeBox(mat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw, tc + hw, 0.0, depth, yBot, midY);
  // Sloped stone drip cap on lower stage
  edgeBox(capMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.04, tc + hw + 0.04, 0.0, depth + 0.04, midY - 0.08, midY + 0.14);
  // Upper stepped stage (+depth*0.74, still >= 0.31 m)
  edgeBox(mat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw * 0.84, tc + hw * 0.84, 0.0, max(0.35, depth * 0.84), midY + 0.14, yTop);
};

// Framed window with 3D stone sill & lintel (strictly non-overlapping with glass at d = +0.19 m!)
const addFramedWindow = (glassMat, frameMat, e, tc, hw, y0, y1, { sill = true, lintel = true, jambs = false } = {}) => {
  if (hw < 0.25 || y1 <= y0 + 0.35) return;
  edgeQuad(glassMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw, tc + hw, 0.19, y0, y1);
  if (sill) edgeBox(frameMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.12, tc + hw + 0.12, 0.0, 0.26, y0 - 0.14, y0);
  if (lintel) edgeBox(frameMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.12, tc + hw + 0.12, 0.0, 0.26, y1, y1 + 0.16);
  if (jambs) {
    edgeBox(frameMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.12, tc - hw, 0.0, 0.22, y0, y1, { top: false, bottom: false });
    edgeBox(frameMat, e.p, e.ux, e.uy, e.nx, e.ny, tc + hw, tc + hw + 0.12, 0.0, 0.22, y0, y1, { top: false, bottom: false });
  }
};

// Recessed arched entrance portal with flanking pilasters, stone tympanum & gablet!
const addChurchPortal = (stoneMat, doorMat, tympMat, e, tc, yBase, { w = 3.0, h = 4.6, depth = 0.44 } = {}) => {
  if (tc - w / 2 < 0.5 || tc + w / 2 > e.len - 0.5) return;
  const hw = w / 2;
  const pierW = 0.52;
  const ySpring = yBase + h * 0.58;
  // Flanking stone portal jamb piers (+depth)
  edgeBox(stoneMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw, tc - hw + pierW, 0.0, depth, yBase, ySpring + 0.35);
  edgeBox(stoneMat, e.p, e.ux, e.uy, e.nx, e.ny, tc + hw - pierW, tc + hw, 0.0, depth, yBase, ySpring + 0.35);
  // Carved timber door panel (+0.20 m outside main wall, recessed inside +0.44 m portal cheeks!)
  const doorHW = hw - pierW - 0.06;
  edgeQuad(doorMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - doorHW, tc + doorHW, 0.20, yBase + 0.05, ySpring);
  // Semicircular tympanum & stone archivolt hood
  edgeArchQuad(tympMat, e.p, e.ux, e.uy, e.nx, e.ny, tc, doorHW, 0.22, ySpring - 0.05, ySpring, h * 0.28, { segs: 6 });
  // Projecting triangular stone gablet crowning the entrance portal!
  const yG0 = ySpring + h * 0.25;
  const yPeak = yBase + h + 1.15;
  const pt = (t, d) => [e.p[0] + e.ux * t + e.nx * d, e.p[1] + e.uy * t + e.ny * d];
  const gD = depth + 0.14;
  const fL = pt(tc - hw - 0.15, gD), fR = pt(tc + hw + 0.15, gD), fM = pt(tc, gD);
  const bL = pt(tc - hw - 0.15, 0), bR = pt(tc + hw + 0.15, 0), bM = pt(tc, 0);
  s.tri(stoneMat, at(...fL, yG0), at(...fR, yG0), at(...fM, yPeak));
  s.quad(stoneMat, at(...bL, yG0), at(...fL, yG0), at(...fM, yPeak), at(...bM, yPeak));
  s.quad(stoneMat, at(...fM, yPeak), at(...fR, yG0), at(...bR, yG0), at(...bM, yPeak));
  s.quad(stoneMat, at(...bL, yG0), at(...bR, yG0), at(...fR, yG0), at(...fL, yG0));
};

// Double-height glazed civic entrance portal + cantilevered canopy (+1.10 m) + grounded columns!
const addCivicEntryCanopy = (canopyMat, frameMat, glassMat, colMat, e, tc, span, sk, yBot, yTop, { depth = 1.18 } = {}) => {
  const hw = span / 2;
  if (tc - hw < 0.6 || tc + hw > e.len - 0.6) return;
  const canY0 = min(yTop - 0.65, yBot + 4.4);
  const canY1 = canY0 + 0.34;
  // Double-height glazed entrance bay strictly +0.20 m off wall
  edgeQuad(glassMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw + 0.25, tc + hw - 0.25, 0.20, yBot + 0.15, canY0 - 0.05);
  // Flanking vertical lobby stone/metal portal fins (+0.34 m)
  edgeBox(frameMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw, tc - hw + 0.25, 0.0, 0.34, yBot, min(yTop - 0.2, canY1 + 1.8));
  edgeBox(frameMat, e.p, e.ux, e.uy, e.nx, e.ny, tc + hw - 0.25, tc + hw, 0.0, 0.34, yBot, min(yTop - 0.2, canY1 + 1.8));
  // Cantilevered canopy slab (+depth m)
  edgeBox(canopyMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.25, tc + hw + 0.25, 0.0, depth, canY0, canY1);
  // Grounded portico columns supporting the outer corners cleanly down to sk!
  for (const sc of [tc - hw + 0.12, tc + hw - 0.12]) {
    edgeBox(colMat, e.p, e.ux, e.uy, e.nx, e.ny, sc - 0.16, sc + 0.16, depth - 0.36, depth - 0.06, sk, canY0, { back: true });
  }
  // Entrance terrace platform grounded down to sk
  edgeBox(colMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.35, tc + hw + 0.35, 0.0, depth + 0.15, sk, yBot + 0.12);
};

// Traditional Cantabrian stone Espadaña (pierced bell gable with arched belfry, hanging bronze bell & cross)
const addEspadana = (stoneMat, trimMat, roofMat, brassMat, ironMat, cx, cy, ang, baseY, { scale = 1.0, twin = false } = {}) => {
  const f = frameOf(ang, cx, cy, true);
  const w = (twin ? 4.4 : 2.9) * scale;
  const hw = w / 2, d = 0.52 * scale;
  const h1 = 2.6 * scale, h2 = 3.8 * scale;
  if (twin) {
    // Three stone piers forming twin arched bell openings
    for (const u of [-hw, -0.18 * scale, hw - 0.58 * scale]) {
      f.box(stoneMat, u, u + 0.58 * scale, -d, d, baseY - 0.3, baseY + h1, { roof: trimMat });
    }
    f.box(stoneMat, -hw - 0.1, hw + 0.1, -d, d, baseY + h1, baseY + h1 + 0.35, { roof: trimMat });
    f.gableBox(stoneMat, roofMat, -hw * 0.72, hw * 0.72, -d, d, baseY + h1 + 0.35, baseY + h2, 1.3 * scale, { alongU: false, overhang: 0.08 });
    // Twin bronze bells suspended inside the two bays
    for (const bu of [-1.05 * scale, 1.05 * scale]) {
      const [bx, by] = f.xy(bu, 0);
      turned(brassMat, bx, by, [
        [baseY + 0.85 * scale, 0.34 * scale],
        [baseY + 1.15 * scale, 0.24 * scale],
        [baseY + 1.65 * scale, 0.18 * scale],
        [baseY + 1.85 * scale, 0.08 * scale],
      ], 6);
    }
    // Flanking stone pinnacles
    for (const su of [-hw + 0.28 * scale, hw - 0.28 * scale]) {
      const [px, py] = f.xy(su, 0);
      turned(trimMat, px, py, [[baseY + h1 + 0.35, 0.24 * scale], [baseY + h1 + 1.25 * scale, 0.04 * scale]], 4);
    }
  } else {
    // Classic single-arch stone espadaña
    f.box(stoneMat, -hw, -hw + 0.62 * scale, -d, d, baseY - 0.3, baseY + h1, { roof: trimMat });
    f.box(stoneMat, hw - 0.62 * scale, hw, -d, d, baseY - 0.3, baseY + h1, { roof: trimMat });
    f.gableBox(stoneMat, roofMat, -hw, hw, -d, d, baseY + h1, baseY + h1 + 0.45, 1.45 * scale, { alongU: false, overhang: 0.08 });
    const [bx, by] = f.xy(0, 0);
    turned(brassMat, bx, by, [
      [baseY + 0.78 * scale, 0.38 * scale],
      [baseY + 1.12 * scale, 0.26 * scale],
      [baseY + 1.72 * scale, 0.20 * scale],
      [baseY + 1.95 * scale, 0.08 * scale],
    ], 6);
  }
  // Slender crowning cross
  const crossBase = baseY + (twin ? h2 + 1.3 * scale : h1 + 1.85 * scale);
  f.box(ironMat, -0.09 * scale, 0.09 * scale, -0.09 * scale, 0.09 * scale, crossBase - 0.2, crossBase + 1.55 * scale);
  f.box(ironMat, -0.55 * scale, 0.55 * scale, -0.08 * scale, 0.08 * scale, crossBase + 0.92 * scale, crossBase + 1.12 * scale);
};

// Classic Cantabrian square stone Campanario bell tower with belfry arches, bronze bell & spire/cross
const addCampanario = (wallMat, trimMat, roofMat, darkMat, brassMat, ironMat, cx, cy, ang, baseY, topY, { w = 4.6, spireH = 3.2, crossH = 2.1, groundSkirt = null } = {}) => {
  const f = frameOf(ang, cx, cy, true);
  const hw = w / 2;
  const shaftBot = groundSkirt !== null ? groundSkirt : baseY - 0.6;
  const belfryBot = topY - 3.6;
  // Tower stone shaft
  f.box(wallMat, -hw, hw, -hw, hw, shaftBot, belfryBot, { roof: trimMat });
  // Corner pilasters/quoins on upper tower
  for (const su of [-hw, hw]) for (const sv of [-hw, hw]) {
    const pu0 = su < 0 ? su - 0.14 : su - 0.36;
    const pu1 = su < 0 ? su + 0.36 : su + 0.14;
    const pv0 = sv < 0 ? sv - 0.14 : sv - 0.36;
    const pv1 = sv < 0 ? sv + 0.36 : sv + 0.14;
    f.box(trimMat, pu0, pu1, pv0, pv1, max(shaftBot, baseY), topY + 0.15);
  }
  // Belfry cornice ring
  f.box(trimMat, -hw - 0.24, hw + 0.24, -hw - 0.24, hw + 0.24, belfryBot - 0.25, belfryBot + 0.18);
  // Belfry stage piers (4 open corners with recessed dark acoustic void + visible bronze bell!)
  const pw = w * 0.25;
  for (const [u0, u1] of [[-hw, -hw + pw], [hw - pw, hw]]) {
    for (const [v0, v1] of [[-hw, -hw + pw], [hw - pw, hw]]) {
      f.box(wallMat, u0, u1, v0, v1, belfryBot + 0.18, topY);
    }
  }
  // Recessed belfry core (or dark acoustic core) + visible hanging bronze bell!
  f.box(darkMat, -hw * 0.42, hw * 0.42, -hw * 0.42, hw * 0.42, belfryBot + 0.18, topY - 0.45);
  turned(brassMat, cx, cy, [
    [belfryBot + 1.0, 0.54],
    [belfryBot + 1.4, 0.38],
    [belfryBot + 2.1, 0.26],
    [belfryBot + 2.5, 0.10],
  ], 8);
  // Belfry architrave & projecting crowning cornice
  f.box(trimMat, -hw - 0.30, hw + 0.30, -hw - 0.30, hw + 0.30, topY - 0.48, topY + 0.18);
  // Steep pyramidal terracotta/slate spire + slender cross
  turned(roofMat, cx, cy, [
    [topY + 0.18, hw * 1.45],
    [topY + 0.18 + spireH * 0.55, hw * 0.72],
    [topY + 0.18 + spireH, 0.14],
  ], 4, { turn: ang + PI / 4, base: false });
  const c0 = topY + 0.18 + spireH;
  f.box(ironMat, -0.10, 0.10, -0.10, 0.10, c0 - 0.15, c0 + crossH);
  f.box(ironMat, -0.62, 0.62, -0.09, 0.09, c0 + crossH * 0.62, c0 + crossH * 0.74);
};

// Ridge ventilator lantern for 1929 Valdecilla pavilions
const addRidgeVent = (woodMat, roofMat, louverMat, f, u0, u1, vMid, baseY, { h = 1.05, halfW = 0.88 } = {}) => {
  if (u1 - u0 < 3.0) return;
  f.box(louverMat, u0, u1, vMid - halfW * 0.82, vMid + halfW * 0.82, baseY - 0.25, baseY + h * 0.65);
  f.box(woodMat, u0 - 0.15, u1 + 0.15, vMid - halfW - 0.18, vMid + halfW + 0.18, baseY + h * 0.60, baseY + h * 0.72);
  f.gableBox(woodMat, roofMat, u0 - 0.15, u1 + 0.15, vMid - halfW - 0.15, vMid + halfW + 0.15, baseY + h * 0.72, baseY + h * 0.72, 0.48, { alongU: true, overhang: 0.12, walls: false });
};

// ── Building Metadata & Multi-Part Seam Analysis ─────────────────────────────────────────────────
const m = MAP[which];
const [lat, lon] = m.at.split(",").map(Number);
const sk = round2(min(m.skirt - 0.15, -2.0));
const uphill = max(0, m.uphill || 0);

const parts = m.parts.map((raw, pi) => {
  const { pts, roadSet } = normalizePart(raw);
  const pole = findPole(pts);
  const axis = principalAxis(pts);
  const area = polyArea(pts);
  const edges = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    const ux = len > 1e-5 ? dx / len : 1, uy = len > 1e-5 ? dy / len : 0;
    const nx = uy, ny = -ux;
    edges.push({
      pi, i, p, q, len, ux, uy, nx, ny,
      mid: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
      isRoad: roadSet.has(i),
      buried: false,
      fullBuried: false,
      neighborTop: 0,
      top: raw.top, // updated after height normalization
    });
  }
  return { pi, rawTop: raw.top, top: raw.top, pts, roadSet, pole, axis, area, edges };
});

// Determine category for each of the 35 named landmarks
const isValdecilla = /^Pabellón \d+/i.test(m.name);
const isChurch = /Parroquia|Iglesia|Ermita|Capilla/i.test(m.name);
const isOrthodox = /Ortodoxa/i.test(m.name);
const isLds = /Últimos Días/i.test(m.name);
const isHermitage = /Ermita/i.test(m.name);
const isChapel = which === "civic_14" || m.name === "Capilla";
const isMarket = /Mercado/i.test(m.name);
const isHealth = /Centro de [Ss]alud/i.test(m.name);
const isSchool = /Colegio|Instituto|Universidad|Puente I/i.test(m.name);
const isCivic = /Centro Cívico/i.test(m.name);
const isSecurity = /Guardia Civil|Emergencias 112/i.test(m.name);

// Normalize target heights cleanly above uphill slopes & realistic architectural stories
for (const pa of parts) {
  let h = pa.rawTop;
  if (isValdecilla) {
    // 1929 Casa de Salud Valdecilla: 3-story main pavilions (13.2-13.6 m eaves), 2-story connectors (9.4-9.8 m)
    h = pa.rawTop <= 8.0 ? max(9.4, uphill + 6.6) : max(13.2, uphill + 10.6);
  } else if (isChurch) {
    if (isOrthodox) h = 7.6;
    else if (isHermitage) h = 5.8;
    else if (isChapel) h = 7.2;
    else if (isLds) h = pa.rawTop >= 7.0 ? 8.8 : 5.8;
    else if (which === "civic_26") h = pa.pi === 0 ? 7.2 : 10.8; // San Pablo
    else if (which === "civic_13") h = 11.5; // Santa Sofía
    else if (which === "civic_34") h = 17.5; // San Joaquín (tall church!)
    else if (which === "civic_12") h = max(13.8, uphill + 11.0); // Nueva Montaña
    else if (which === "civic_28") h = 11.8; // San Pedro
    else h = max(11.8, pa.rawTop); // Visitación
  } else if (isCivic || isHealth || isSchool || isMarket || isSecurity) {
    if (which === "civic_29") h = max(13.2, uphill + 6.9); // Juan Carlos Calderón (uphill=6.27!)
    else if (which === "civic_08") h = max(8.2, uphill + 5.8); // UNATE
    else if (which === "civic_04") h = max(13.6, uphill + 9.2); // Niño Jesús (uphill=4.24!)
    else if (which === "civic_03") h = max(13.2, uphill + 10.2); // Los Castros (uphill=2.85!)
    else if (which === "civic_27") {
      // Puertochico Health Center (uphill=3.75!): clear slope on all 5 wings
      h = pa.rawTop >= 10 ? 14.2 : (pa.rawTop >= 7 ? 11.2 : 8.2);
    } else if (which === "civic_33") {
      // Castilla Hermida Health Center
      h = pa.rawTop >= 7 ? 9.2 : 6.4;
    } else if (which === "civic_06") h = max(11.8, uphill + 9.2); // Callealtero
    else if (which === "civic_01") h = max(8.4, uphill + 6.6); // Mercado de Cazoña
    else if (which === "civic_10") h = 8.4; // Emergencias 112
    else if (which === "civic_30" || which === "civic_32") h = 8.2; // María Cristina / Juan de Santander
    else h = max(pa.rawTop, uphill + 6.5);
  }
  pa.top = round2(h);
  for (const e of pa.edges) e.top = pa.top;
}

// Multi-part buried seam culling & external clearance check
for (const pa of parts) {
  for (const ea of pa.edges) {
    if (ea.len < 0.08) continue;
    let maxNTop = 0, coveredLen = 0;
    for (const pb of parts) {
      if (pb.pi === pa.pi) continue;
      for (const eb of pb.edges) {
        if (eb.len < 0.08) continue;
        if (ea.ux * eb.ux + ea.uy * eb.uy > -0.82) continue;
        if (distToSeg(ea.mid, eb.p, eb.q) < 0.55 || distToSeg(eb.mid, ea.p, ea.q) < 0.55) {
          const tB0 = (eb.q[0] - ea.p[0]) * ea.ux + (eb.q[1] - ea.p[1]) * ea.uy;
          const tB1 = (eb.p[0] - ea.p[0]) * ea.ux + (eb.p[1] - ea.p[1]) * ea.uy;
          const ov = min(ea.len, max(tB0, tB1)) - max(0, min(tB0, tB1));
          if (ov > 0.35) {
            coveredLen += ov;
            if (pb.top > maxNTop) maxNTop = pb.top;
          }
        }
      }
    }
    // Also probe +0.6 m outward for overlapping sibling polygons (common in OSM multi-part footprints)
    const probeMid = [ea.mid[0] + ea.nx * 0.55, ea.mid[1] + ea.ny * 0.55];
    for (const pb of parts) {
      if (pb.pi === pa.pi) continue;
      if (pointInPoly(probeMid, pb.pts) && pb.top > maxNTop) {
        maxNTop = pb.top;
        coveredLen = max(coveredLen, ea.len * 0.85);
      }
    }
    ea.neighborTop = maxNTop;
    if (coveredLen >= ea.len * 0.50 && maxNTop >= pa.top - 0.5) ea.buried = true;
    if (coveredLen >= ea.len * 0.88 && maxNTop >= pa.top - 0.15) ea.fullBuried = true;
  }
}

// Adaptive LOD keeps EVERY model strictly ~900–3,550 tris (< 150 KB)
const totalVerts = parts.reduce((t, p) => t + p.pts.length, 0);
const exposedPerim = parts.reduce((t, p) => t + p.edges.filter((e) => !e.buried).reduce((u, e) => u + e.len, 0), 0);
const maxTop = max(...parts.map((p) => p.top));
const lod =
  totalVerts >= 34 || exposedPerim >= 182 || parts.length >= 5 ? 2 :
  totalVerts >= 20 || exposedPerim >= 130 ? 1 : 0;

// Helper to pick best exposed street/front edge for main portal/canopy
const pickPrimaryEdges = (part, count = 1) => {
  const exposed = part.edges.filter((e) => !e.buried && e.len >= 3.6);
  const roads = exposed.filter((e) => e.isRoad);
  const pool = roads.length ? roads : exposed;
  return [...pool].sort((a, b) => b.len - a.len).slice(0, count);
};

// ── BUILDER 1: 1929 Casa de Salud Valdecilla Historic Pavilions (`Pabellón 12..20`) ──────────────
function buildValdecillaPavilion() {
  const PLINTH = "ashlar #c2b8a5";
  const STUCCO = "paint #dfd3ba";
  const BRICK = "brick #a34f38";
  const TRIM = "stone #eee7d8";
  const WOOD = "wood #4d3829";
  const TILE = "tile #a4563c";
  const GLASS = "glass #384e5d";
  const DARK = "paint #2d3136";

  const pa = parts[0];
  const top = pa.top;
  const plinthH = min(3.95, max(3.2, 3.2 + uphill * 0.25));
  const isTwoStory = pa.rawTop <= 8.0; // Pabellón 14 & 18

  // 1. Anchored ashlar plinth (down to sk) + pale ochre/cream plaster + red-brick frieze band
  culledWalls(PLINTH, pa.edges, sk, plinthH);
  culledWalls(STUCCO, pa.edges, plinthH, top - 0.55);
  culledWalls(BRICK, pa.edges, top - 0.55, top);

  // Limestone water-table belt, upper floor belt & deep timber eaves cornice
  addBand(TRIM, pa.edges, plinthH - 0.16, plinthH + 0.18, 0.26, null, { minLen: 1.2 });
  if (!isTwoStory) addBand(TRIM, pa.edges, top - 4.15, top - 3.92, 0.22, null, { minLen: 1.6 });
  addBand(WOOD, pa.edges, top - 0.35, top + 0.05, 0.32, null, { minLen: 1.2 });

  // 2. Signature Bringas & Riancho red-brick corner quoins (+0.23 m)
  addCornerQuoins(BRICK, pa.edges, plinthH + 0.22, top - 0.65, {
    maxCorners: lod === 0 ? 6 : 4,
    stepY: 1.15,
    bh: 0.42,
    qd: 0.23,
  });

  // 3. Rhythmic framed hospital windows + arched sun-terrace loggias on primary long flanks!
  const longFlanks = pa.edges.filter((e) => !e.buried && e.len >= 12.0).sort((a, b) => b.len - a.len);
  const loggiaEdges = new Set(longFlanks.slice(0, 2).map((e) => e.i));
  const floorRows = isTwoStory
    ? [[plinthH + 0.75, top - 1.15]]
    : [[plinthH + 0.75, plinthH + 2.85], [plinthH + 3.65, plinthH + 5.75], [top - 3.55, top - 1.15]];

  // Ground-floor porch on best road/south front
  const porchEdge = pickPrimaryEdges(pa, 1)[0];

  for (const e of pa.edges) {
    if (e.buried || e.len < 2.2) continue;
    if (lod >= 2 && e.len < 3.0) continue;
    const isLoggia = loggiaEdges.has(e.i) && !isTwoStory && e.len >= 16.0;
    const bayStep = exposedPerim >= 175 ? 5.6 : (lod >= 1 ? 4.65 : 3.3);
    const usable = e.len - 1.8;
    const bays = max(1, floor(usable / bayStep));
    const step = usable / bays;

    // Ground-floor basement/plinth windows (above uphill ground)
    if (e.len >= 4.2 && uphill < plinthH - 1.1) {
      const gfY0 = max(1.0, uphill * 0.45 + 0.75);
      const gfY1 = plinthH - 0.55;
      if (gfY1 - gfY0 >= 1.1) {
        if (porchEdge && e.i === porchEdge.i) {
          addCivicEntryCanopy(TILE, BRICK, GLASS, PLINTH, e, e.len * 0.5, min(4.6, e.len * 0.35), sk, max(0.0, uphill * 0.3), plinthH + 0.25, { depth: 1.25 });
        } else {
          const gCount = min(4, max(1, floor(usable / 4.8)));
          const gStep = usable / gCount;
          for (let k = 0; k < gCount; k++) {
            const tc = 0.9 + (k + 0.5) * gStep;
            addFramedWindow(GLASS, TRIM, e, tc, 0.62, gfY0, gfY1, { sill: true, lintel: true });
          }
        }
      }
    }

    // Upper hospital stories
    for (let k = 0; k < bays; k++) {
      const tc = 0.9 + (k + 0.5) * step;
      const hw = min(0.74, step * 0.28);
      for (let ri = 0; ri < floorRows.length; ri++) {
        const [wy0, wy1] = floorRows[ri];
        const isTopSunLoggia = isLoggia && ri === floorRows.length - 1;
        if (isTopSunLoggia) {
          // Arched sun-terrace loggia bay: stone balustrade base + paired red-brick/stone piers + arched glazed gallery!
          edgeBox(TRIM, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.35, tc + hw + 0.35, 0.0, 0.55, wy0 - 0.45, wy0 + 0.42);
          edgeBox(BRICK, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.34, tc - hw - 0.08, 0.0, 0.48, wy0 + 0.42, wy1 + 0.35, { bottom: false });
          edgeBox(BRICK, e.p, e.ux, e.uy, e.nx, e.ny, tc + hw + 0.08, tc + hw + 0.34, 0.0, 0.48, wy0 + 0.42, wy1 + 0.35, { bottom: false });
          edgeArchQuad(GLASS, e.p, e.ux, e.uy, e.nx, e.ny, tc, hw, 0.20, wy0 + 0.42, wy1 - 0.55, 0.55, { segs: 4 });
        } else {
          addFramedWindow(GLASS, BRICK, e, tc, hw, wy0, wy1, { sill: true, lintel: true, jambs: lod === 0 && k % 2 === 0 });
        }
      }
    }
  }

  // 4. Concave-safe overhanging deep timber eaves skirt + inscribed hipped terracotta roof + central gable pediment + ridge vent!
  const yDeck = addEavesSkirt(TILE, WOOD, pa.pts, pa.edges, top, { overhang: 0.54, rise: 0.40 });
  const spine = findInscribedRect(pa.pts, pa.axis.ang, { edgeMargin: 0.15 });
  if (spine) {
    const f = frameOf(spine.ang, 0, 0, true);
    const roofRise = min(3.8, max(2.2, min(spine.w, spine.h) * 0.26));
    f.hipBox(TILE, spine.u0, spine.u1, spine.v0, spine.v1, yDeck - 0.05, yDeck + roofRise, { ridgeRatio: 0.55 });
    // Central Bringas & Riancho gable pediment intersecting the main ridge
    const um = (spine.u0 + spine.u1) / 2;
    const pedW = min(9.2, spine.w * 0.24);
    if (pedW >= 4.2) {
      f.gableBox(STUCCO, TILE, um - pedW / 2, um + pedW / 2, spine.v0 - 0.1, spine.v1 + 0.1, yDeck - 0.05, yDeck + 0.9, roofRise + 0.45, { alongU: false, overhang: 0.30 });
      // Arched gable pediment window
      const [gx0, gy0] = f.xy(um - 1.1, spine.v0 - 0.28);
      const [gx1, gy1] = f.xy(um + 1.1, spine.v0 - 0.28);
      s.quad(GLASS, at(gx0, gy0, yDeck + 0.2), at(gx1, gy1, yDeck + 0.2), at(gx1, gy1, yDeck + 1.8), at(gx0, gy0, yDeck + 1.8));
      const [hx0, hy0] = f.xy(um + 1.1, spine.v1 + 0.28);
      const [hx1, hy1] = f.xy(um - 1.1, spine.v1 + 0.28);
      s.quad(GLASS, at(hx0, hy0, yDeck + 0.2), at(hx1, hy1, yDeck + 0.2), at(hx1, hy1, yDeck + 1.8), at(hx0, hy0, yDeck + 1.8));
    }
    // Raised slatted ridge ventilator along the central terracotta spine
    const vm = (spine.v0 + spine.v1) / 2;
    if (spine.w >= 16) {
      addRidgeVent(WOOD, TILE, DARK, f, spine.u0 + spine.w * 0.22, spine.u1 - spine.w * 0.22, vm, yDeck + roofRise, { h: 1.0, halfW: 0.85 });
    }
    // Cross-wing hipped roof for wider end pavilions (Pabellón 12, 16, 20)
    const cross = findInscribedRect(pa.pts, spine.ang + PI / 2, { edgeMargin: 0.25 });
    if (cross && cross.area > spine.area * 0.35 && cross.w > spine.h * 1.15) {
      const cf = frameOf(cross.ang, 0, 0, true);
      const cRise = min(3.4, max(2.0, min(cross.w, cross.h) * 0.24));
      cf.hipBox(TILE, cross.u0, cross.u1, cross.v0, cross.v1, yDeck - 0.05, yDeck + cRise, { ridgeRatio: 0.50 });
    }
  }
}

// ── BUILDER 2: 10 Churches, Chapels & Hermitages ─────────────────────────────────────────────────
function buildChurch() {
  // Distinct material palettes per religious landmark
  const churchStyle =
    isOrthodox ? {
      plinth: "ashlar #9e9381", wall: "paint #efe7d5", trim: "brick #a6523b",
      stone: "stone #ebe2cf", roof: "slate #46505b", cupola: "copper #4e8072",
      glass: "glass #365268", door: "wood #523624", brass: "brass #bf9544", iron: "metal #2d3238",
    } :
    isLds ? {
      plinth: "ashlar #9c9488", wall: "brick #a4513c", trim: "stone #ede7da",
      stone: "stone #f2ede2", roof: "slate #3e4650", cupola: "copper #508174",
      glass: "glass #385164", door: "wood #543724", brass: "brass #b89448", iron: "metal #e8e4da",
    } :
    isHermitage || which === "civic_28" ? {
      plinth: "ashlar #988d7a", wall: "ashlar #cfc2aa", trim: "stone #e5dcc8",
      stone: "stone #e5dcc8", roof: "tile #a7583d", cupola: "tile #a7583d",
      glass: "glass #364d5e", door: "wood #4e3322", brass: "brass #ba9040", iron: "metal #2b3035",
    } :
    which === "civic_34" ? {
      plinth: "ashlar #9a9082", wall: "brick #9f523e", trim: "ashlar #dad0be",
      stone: "stone #e5ddd0", roof: "slate #454f5a", cupola: "slate #454f5a",
      glass: "glass #3a5b75", door: "wood #523523", brass: "brass #bd9344", iron: "metal #2e3338",
    } :
    which === "civic_13" || which === "civic_14" ? {
      plinth: "ashlar #9d927f", wall: "paint #e4d8c1", trim: "brick #a3513a",
      stone: "stone #ede4d4", roof: "tile #a25238", cupola: "tile #a25238",
      glass: "glass #3b5870", door: "wood #503423", brass: "brass #bd9344", iron: "metal #2c3136",
    } : {
      plinth: "ashlar #9a8f7c", wall: "ashlar #d8cdb8", trim: "stone #ebe3d3",
      stone: "stone #ebe3d3", roof: "tile #a4543a", cupola: "tile #a4543a",
      glass: "glass #3c5972", door: "wood #513423", brass: "brass #bd9344", iron: "metal #2b3036",
    };

  const { plinth, wall, trim, stone, roof, cupola, glass, door, brass, iron } = churchStyle;
  const DARK = "paint #26292d";

  // Pick main tallest nave part for primary belfry/portal anchor
  let mainPart = parts[0];
  for (const p of parts) if (p.top > mainPart.top || (p.top === mainPart.top && p.area > mainPart.area)) mainPart = p;

  for (const pa of parts) {
    const top = pa.top;
    const plinthH = min(2.6, max(1.6, 1.8 + uphill * 0.28));
    culledWalls(plinth, pa.edges, sk, plinthH);
    culledWalls(wall, pa.edges, plinthH, top);

    // Water-table stone belt & upper eaves cornice
    addBand(stone, pa.edges, plinthH - 0.14, plinthH + 0.16, 0.24, null, { minLen: 0.9 });
    addBand(trim, pa.edges, top - 0.36, top + 0.04, 0.28, null, { minLen: 0.9 });

    // Corner quoins on hermitage / stone churches / chapel
    if (isHermitage || isChapel || which === "civic_28" || which === "civic_12") {
      addCornerQuoins(stone, pa.edges, plinthH + 0.2, top - 0.45, { maxCorners: 4, stepY: 1.15, bh: 0.42, qd: 0.22 });
    }

    // Primary entrance edge on main nave
    const portalEdge = pa === mainPart ? pickPrimaryEdges(pa, 1)[0] : null;
    const bayStep = isLds ? 5.8 : (lod >= 1 ? 4.5 : 3.5);

    for (const e of pa.edges) {
      if (e.buried) continue;
      if (portalEdge && e.i === portalEdge.i && e.len >= 4.0) {
        // Recessed arched stone entrance portal with tympanum & gablet + flanking lancets
        const pW = min(3.2, e.len * 0.38);
        addChurchPortal(stone, door, trim, e, e.len * 0.5, max(0.0, uphill * 0.25), { w: pW, h: min(4.8, top * 0.68), depth: 0.44 });
        if (isHermitage || isOrthodox) {
          // Sheltered stone/brick porch canopy with grounded columns for Ermita & Orthodox church
          addCivicEntryCanopy(roof, stone, glass, plinth, e, e.len * 0.5, min(3.6, e.len * 0.45), sk, max(0.0, uphill * 0.2), min(top - 0.6, 3.8), { depth: 1.05 });
        }
        if (e.len >= 8.5) {
          for (const sideT of [e.len * 0.16, e.len * 0.84]) {
            edgeArchQuad(glass, e.p, e.ux, e.uy, e.nx, e.ny, sideT, 0.42, 0.19, plinthH + 0.9, top - 1.9, 0.65, { pointed: !isOrthodox });
          }
        }
        continue;
      }

      // Faceted apse/chapel bays (Santa Sofía 1.6m bays, Orthodox apse 2..3m bays)
      if (e.len >= 1.45 && e.len < 3.6 && (which === "civic_13" || isOrthodox || which === "civic_12")) {
        const yWinBot = plinthH + 0.85;
        const yWinTop = top - 1.5;
        if (yWinTop > yWinBot + 1.0) {
          const hw = min(0.36, e.len * 0.24);
          edgeArchQuad(glass, e.p, e.ux, e.uy, e.nx, e.ny, e.len * 0.5, hw, 0.19, yWinBot, yWinTop - 0.5, 0.45, { pointed: !isOrthodox });
          if (isOrthodox) {
            edgeBox(stone, e.p, e.ux, e.uy, e.nx, e.ny, e.len * 0.5 - hw - 0.1, e.len * 0.5 + hw + 0.1, 0.0, 0.25, yWinBot - 0.14, yWinBot);
          }
        }
        continue;
      }

      if (e.len < 3.6) continue;
      const bays = max(1, floor((e.len - 1.4) / bayStep));
      const step = (e.len - 1.4) / bays;
      // Stepped masonry wall buttresses (>= +0.35 m!) between lancet bays (on chapel/main nave)
      if (!isLds || pa === mainPart) {
        const nBut = min(5, bays + 1);
        for (let b = 0; b <= bays; b++) {
          if (bays > 4 && b % 2 === 1 && b < bays) continue;
          if (b > nBut && b < bays) continue;
          const tc = 0.7 + b * step;
          addButtress(trim, stone, e, tc, sk, top - 0.45, { width: 0.64, depth: 0.40 });
        }
      }
      // Arched stained-glass lancet windows (+0.19 m) + Cantabrian eaves corbels on hermitages
      const yWin0 = max(plinthH + 0.8, uphill * 0.25 + 1.2);
      const yWinSpring = top - 1.95;
      if (yWinSpring > yWin0 + 0.7) {
        for (let b = 0; b < bays; b++) {
          const tc = 0.7 + (b + 0.5) * step;
          const hw = min(0.54, step * 0.20);
          edgeArchQuad(glass, e.p, e.ux, e.uy, e.nx, e.ny, tc, hw, 0.19, yWin0, yWinSpring, min(0.85, hw * 1.4), { pointed: !isOrthodox });
          edgeBox(stone, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.12, tc + hw + 0.12, 0.0, 0.26, yWin0 - 0.15, yWin0);
          if (isHermitage || isOrthodox) {
            edgeBox(stone, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.12, tc - hw, 0.0, 0.24, yWin0, yWinSpring, { top: false, bottom: false });
            edgeBox(stone, e.p, e.ux, e.uy, e.nx, e.ny, tc + hw, tc + hw + 0.12, 0.0, 0.24, yWin0, yWinSpring, { top: false, bottom: false });
          }
        }
      }
      if (isHermitage && e.len >= 8.0) {
        for (let k = 0; k < 5; k++) {
          const tc = mix(1.0, e.len - 1.0, k / 4);
          edgeBox(stone, e.p, e.ux, e.uy, e.nx, e.ny, tc - 0.14, tc + 0.14, 0.0, 0.34, top - 0.42, top - 0.14, { top: false });
        }
      }
    }

    // Pitched roof over each part (convex safe hip or eaves skirt + inscribed gable nave roof!)
    if (isSafeHip(pa.pts, 0.46) && pa.pts.length <= 6 && pa.area < 450) {
      const f = frameOf(pa.axis.ang, 0, 0, true);
      const rect = findInscribedRect(pa.pts, pa.axis.ang, { edgeMargin: 0.08 });
      if (rect && rect.area > pa.area * 0.80) {
        const yDeck = addEavesSkirt(roof, stone, pa.pts, pa.edges, top, { overhang: 0.42, rise: 0.32 });
        const rise = min(3.6, max(2.0, rect.h * 0.32));
        f.gableBox(wall, roof, rect.u0, rect.u1, rect.v0, rect.v1, yDeck - 0.05, yDeck, rise, { alongU: true, overhang: 0.28, walls: false });
      } else {
        addSafeHipRoof(roof, stone, pa.pts, pa.edges, top, top + min(3.4, max(2.0, pa.pole.r * 0.45)), 0.46, 0.42);
      }
    } else {
      const yDeck = addEavesSkirt(roof, stone, pa.pts, pa.edges, top, { overhang: 0.42, rise: 0.36 });
      const rect = findInscribedRect(pa.pts, pa.axis.ang, { edgeMargin: 0.15 });
      if (rect) {
        const rf = frameOf(rect.ang, 0, 0, true);
        const rise = min(4.0, max(2.0, min(rect.w, rect.h) * 0.28));
        rf.gableBox(wall, roof, rect.u0, rect.u1, rect.v0, rect.v1, yDeck - 0.05, yDeck, rise, { alongU: true, overhang: 0.24, walls: false });
        // Crossing transept roof for larger cruciform churches
        if (pa.area > 350) {
          const cross = findInscribedRect(pa.pts, rect.ang + PI / 2, { edgeMargin: 0.25 });
          if (cross && cross.area > rect.area * 0.38 && cross.w > rect.h * 1.15) {
            const cf = frameOf(cross.ang, 0, 0, true);
            cf.hipBox(roof, cross.u0, cross.u1, cross.v0, cross.v1, yDeck - 0.05, yDeck + rise * 0.88);
          }
        }
      }
    }
  }

  // Distinct Vertical Bell Tower (Campanario), Cantabrian Espadaña, Orthodox Cupola, or LDS Steeple!
  const mp = mainPart;
  const ang = mp.axis.ang;
  const f = frameOf(ang, 0, 0, true);
  const pole = mp.pole;

  if (isOrthodox) {
    // Modest traditional copper/slate sanctuary cupola centered over the nave + cross!
    const baseC = mp.top + 2.2;
    const tx = pole.x, ty = pole.y;
    turned(wall, tx, ty, [[mp.top - 0.4, 2.2], [baseC + 1.4, 2.15]], 8, { turn: PI / 8 });
    turned(trim, tx, ty, [[baseC + 1.25, 2.32], [baseC + 1.55, 2.32]], 8, { turn: PI / 8 });
    // Arched drum windows
    turned(glass, tx, ty, [[baseC + 0.1, 2.28], [baseC + 1.05, 2.28]], 8, { turn: PI / 8, cap: false, base: false });
    // Traditional Orthodox bulbous patinated copper dome + lantern + cross
    const d0 = baseC + 1.55;
    turned(cupola, tx, ty, [
      [d0, 2.18],
      [d0 + 0.65, 2.38],
      [d0 + 1.65, 1.95],
      [d0 + 2.55, 0.95],
      [d0 + 3.15, 0.24],
    ], 10, { base: false });
    // Orthodox cross centered on the copper sanctuary cupola
    const cf = frameOf(ang, tx, ty, true);
    cf.box(brass, -0.07, 0.07, -0.07, 0.07, d0 + 3.05, d0 + 4.85);
    cf.box(brass, -0.45, 0.45, -0.06, 0.06, d0 + 4.05, d0 + 4.20);
    // Modest secondary apse copper sanctuary turret over eastern apse
    turned(cupola, 0, -2.1, [[mp.top - 0.2, 0.95], [mp.top + 1.0, 0.85], [mp.top + 1.9, 0.14]], 8, { base: false });
  } else if (isHermitage || isChapel || which === "civic_26") {
    // Cantabrian pierced stone Espadaña bell-gable positioned near front gable!
    const pe = pickPrimaryEdges(mp, 1)[0];
    let ex = pole.x, ey = pole.y, eAng = ang;
    if (pe) {
      const cand = [pe.mid[0] - pe.nx * 1.1, pe.mid[1] - pe.ny * 1.1];
      if (pointInPoly(cand, mp.pts)) { ex = cand[0]; ey = cand[1]; eAng = atan2(pe.uy, pe.ux); }
    }
    addEspadana(stone, trim, roof, brass, iron, ex, ey, eAng, mp.top + 1.8, {
      scale: which === "civic_26" ? 1.18 : 0.95,
      twin: which === "civic_26",
    });
  } else if (isLds) {
    // Classic stepped square white limestone belfry lantern & slender copper spire
    const tx = pole.x, ty = pole.y;
    const sf = frameOf(ang, tx, ty, true);
    const b0 = mp.top + 1.4;
    sf.box(stone, -1.65, 1.65, -1.65, 1.65, mp.top - 0.5, b0 + 2.8, { roof: stone });
    sf.box(stone, -1.85, 1.85, -1.85, 1.85, b0 + 2.6, b0 + 3.05);
    // Louvered square lantern
    sf.box(stone, -1.25, 1.25, -1.25, 1.25, b0 + 3.05, b0 + 5.6, { roof: stone });
    sf.box(glass, -0.75, 0.75, -1.44, 1.44, b0 + 3.4, b0 + 5.2);
    sf.box(glass, -1.44, 1.44, -0.75, 0.75, b0 + 3.4, b0 + 5.2);
    turned(cupola, tx, ty, [[b0 + 5.6, 1.45], [b0 + 9.8, 0.22], [b0 + 11.4, 0.05]], 8, { turn: PI / 8, base: false });
  } else {
    // Monumental Cantabrian Parish Campanario Bell Tower strictly contained inside footprint!
    const pe = pickPrimaryEdges(mp, 1)[0];
    let tx = pole.x, ty = pole.y;
    const towerW = min(5.0, max(3.4, pole.r * 1.12));
    const minMargin = towerW * 0.74;
    if (pe) {
      for (const fStep of [0.55, 0.35, 0.18]) {
        const cand = [mix(pole.x, pe.mid[0], fStep), mix(pole.y, pe.mid[1], fStep)];
        if (pointInPoly(cand, mp.pts) && distToPolyEdges(cand, mp.pts) >= minMargin) {
          tx = cand[0]; ty = cand[1];
          break;
        }
      }
    }
    const towerTop = mp.top + (which === "civic_34" ? 9.4 : 9.8);
    addCampanario(wall, stone, roof, DARK, brass, iron, tx, ty, ang, mp.top, towerTop, {
      w: towerW,
      spireH: which === "civic_34" ? 3.8 : 3.4,
      crossH: 2.2,
    });
  }
}

// ── BUILDER 3: 16 Civic Centers, Health Centers, Market & Schools ────────────────────────────────
function buildCivicInstitutional() {
  const isZinc = isMarket || isHealth || which === "civic_05" || which === "civic_10" || which === "civic_32" || which === "civic_29";
  const pal =
    which === "civic_10" ? {
      plinth: "ashlar #8f969e", wall: "concrete #d9dde2", accent: "brick #b54233",
      trim: "metal #606a74", roof: "metal #6f7a84", glass: "glass #304c61", louver: "metal #5a636d",
    } :
    isHealth ? {
      plinth: "ashlar #a8a296", wall: "stone #ebe6da", accent: "brick #a8563f",
      trim: "metal #69727b", roof: "metal #78828c", glass: "glass #355066", louver: "metal #7c858e",
    } :
    isSchool || which === "civic_06" || which === "civic_30" ? {
      plinth: "ashlar #a59b88", wall: "paint #e6dcc7", accent: "brick #a3523b",
      trim: "stone #f2ece0", roof: which === "civic_07" ? "slate #3f4854" : "tile #a3553b",
      glass: "glass #364e62", louver: "metal #5a544c",
    } :
    isMarket ? {
      plinth: "ashlar #9d9484", wall: "stone #e3dcd0", accent: "brick #a2513a",
      trim: "metal #535c66", roof: "metal #747e88", glass: "glass #38586f", louver: "metal #606972",
    } : {
      plinth: "ashlar #9c9589", wall: "stone #e4ded2", accent: "paint #c79a6b",
      trim: "metal #5d6670", roof: isZinc ? "metal #727c86" : "tile #a2543c",
      glass: "glass #344f63", louver: "metal #636b74",
    };

  const { plinth, wall, accent, trim, roof, glass, louver } = pal;
  let mainPart = parts[0];
  for (const p of parts) if (p.top > mainPart.top || (p.top === mainPart.top && p.area > mainPart.area)) mainPart = p;

  for (const pa of parts) {
    const top = pa.top;
    const plinthH = min(3.8, max(2.2, 2.3 + uphill * 0.30));
    const floorStep = top >= 18 ? 3.2 : 3.4;

    culledWalls(plinth, pa.edges, sk, plinthH);
    culledWalls(wall, pa.edges, plinthH, top);
    addBand(trim, pa.edges, plinthH - 0.14, plinthH + 0.18, 0.26, null, { minLen: lod >= 2 ? 2.5 : 1.0 });
    addBand(trim, pa.edges, top - 0.36, top + 0.06, 0.34, null, { minLen: lod >= 2 ? 2.5 : 1.0 });

    if (which === "civic_30" || which === "civic_04" || which === "civic_11") {
      addCornerQuoins(accent, pa.edges, plinthH + 0.2, top - 0.45, { maxCorners: 4, stepY: 1.35, bh: 0.42, qd: 0.22 });
    }

    // Floor tiers
    const floors = [];
    for (let fy = plinthH + 0.55; fy + 1.85 <= top - 0.45; fy += floorStep) floors.push(fy);
    if (!floors.length && top - plinthH >= 2.2) floors.push(plinthH + 0.45);

    const entryEdge = (pa === mainPart || (which === "civic_27" && pa.pi === 2)) ? pickPrimaryEdges(pa, 1)[0] : null;
    const bayStep = lod === 2 ? 6.2 : (lod === 1 ? 4.6 : 3.6);

    for (const e of pa.edges) {
      if (e.buried) continue;
      if (lod === 2 && e.len < 3.4) continue;
      if (e.len < 2.2) continue;

      const isEntry = entryEdge && e.i === entryEdge.i && e.len >= 4.2;
      const gfStart = max(0.25, uphill * 0.32 + 0.35);

      if (isEntry) {
        const canSpan = min(7.2, max(3.6, e.len * 0.32));
        addCivicEntryCanopy(roof, trim, glass, plinth, e, e.len * 0.5, canSpan, sk, max(0.0, uphill * 0.25), top, { depth: 1.25 });
      } else if (e.len >= 4.8 && plinthH - gfStart >= 1.35) {
        // Ground-floor glazing bays
        const gBays = min(6, max(1, floor((e.len - 2.0) / (bayStep * 1.15))));
        const gStep = (e.len - 2.0) / gBays;
        for (let k = 0; k < gBays; k++) {
          const tc = 1.0 + (k + 0.5) * gStep;
          const hw = min(1.05, gStep * 0.34);
          edgeQuad(glass, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw, tc + hw, 0.19, gfStart, plinthH - 0.45);
          edgeBox(louver, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.1, tc + hw + 0.1, 0.0, 0.38, plinthH - 0.45, plinthH - 0.28);
        }
      }

      if (!floors.length) continue;
      const usable = e.len - 1.4;
      if (usable < 1.4) continue;
      const bays = max(1, floor(usable / bayStep));
      const step = usable / bays;

      // Vertical architectural pilasters between bays
      if (e.len >= 6.0 && (lod < 2 || e.isRoad)) {
        for (let k = 0; k <= bays; k++) {
          if (lod >= 1 && bays > 4 && k % 2 === 1 && k < bays) continue;
          const tc = 0.7 + k * step;
          if (isEntry && abs(tc - e.len * 0.5) < min(3.8, e.len * 0.18)) continue;
          edgeBox(accent, e.p, e.ux, e.uy, e.nx, e.ny, tc - 0.18, tc + 0.18, 0.0, 0.30, plinthH + 0.18, top - 0.38, { top: false, bottom: false });
        }
      }

      for (const fy of floors) {
        const wy0 = fy;
        const wy1 = min(fy + 1.88, top - 0.52);
        if (wy1 - wy0 < 0.7) continue;
        for (let k = 0; k < bays; k++) {
          const tc = 0.7 + (k + 0.5) * step;
          if (isEntry && abs(tc - e.len * 0.5) < min(3.8, e.len * 0.18) && wy0 < plinthH + 2.8) continue;
          const hw = min(1.02, step * 0.34);
          // Aluminum/bronze window + horizontal louver sunshade blade (+0.40 m!)
          edgeQuad(glass, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw, tc + hw, 0.19, wy0, wy1);
          edgeBox(trim, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.08, tc + hw + 0.08, 0.0, 0.25, wy0 - 0.12, wy0);
          edgeBox(louver, e.p, e.ux, e.uy, e.nx, e.ny, tc - hw - 0.10, tc + hw + 0.10, 0.0, 0.40, wy1, wy1 + 0.16);
        }
      }
    }

    // Civic roofs: standing-seam zinc or terracotta pitched roofs + clerestory/monitor roofs!
    if (isSafeHip(pa.pts, 0.52) && pa.pts.length <= 6 && pa.area < 650) {
      addSafeHipRoof(roof, trim, pa.pts, pa.edges, top, top + min(3.0, max(1.8, pa.pole.r * 0.34)), 0.52, 0.42);
    } else {
      const yDeck = addEavesSkirt(roof, trim, pa.pts, pa.edges, top, { overhang: 0.42, rise: 0.32 });
      const spine = findInscribedRect(pa.pts, pa.axis.ang, { edgeMargin: 0.25 });
      if (spine) {
        const rf = frameOf(spine.ang, 0, 0, true);
        if (isMarket || which === "civic_05" || which === "civic_32" || which === "civic_10") {
          // Low standing-seam pitched roof + raised glazed clerestory monitor skylight!
          const pitchH = min(2.4, max(1.4, spine.h * 0.10));
          rf.hipBox(roof, spine.u0, spine.u1, spine.v0, spine.v1, yDeck - 0.04, yDeck + pitchH, { ridgeRatio: 0.65 });
          const monU0 = mix(spine.u0, spine.u1, 0.16), monU1 = mix(spine.u0, spine.u1, 0.84);
          const monV0 = mix(spine.v0, spine.v1, 0.34), monV1 = mix(spine.v0, spine.v1, 0.66);
          if (monU1 - monU0 >= 8.0 && monV1 - monV0 >= 3.2) {
            const monBot = yDeck + pitchH - 0.35;
            const monTop = monBot + 2.35;
            rf.box(glass, monU0, monU1, monV0, monV1, monBot, monTop, { roof: roof });
            rf.box(trim, monU0 - 0.2, monU1 + 0.2, monV0 - 0.2, monV1 + 0.2, monTop - 0.25, monTop + 0.12);
            rf.gableBox(trim, roof, monU0 - 0.2, monU1 + 0.2, monV0 - 0.2, monV1 + 0.2, monTop + 0.12, monTop + 0.12, 1.15, { alongU: true, overhang: 0.25, walls: false });
            // External skylight structural mullion ribs
            const ribs = min(6, max(2, floor((monU1 - monU0) / 5.5)));
            for (let ri = 0; ri <= ribs; ri++) {
              const ru = mix(monU0 + 0.4, monU1 - 0.4, ri / ribs);
              rf.box(trim, ru - 0.14, ru + 0.14, monV0 - 0.26, monV1 + 0.26, monBot, monTop);
            }
          }
        } else if (which === "civic_07" || which === "civic_09") {
          // Tall urban school/institute stepped ático + hipped roof
          rf.box(wall, spine.u0 + 0.8, spine.u1 - 0.8, spine.v0 + 0.8, spine.v1 - 0.8, yDeck - 0.04, yDeck + 2.1, { roof: roof });
          rf.hipBox(roof, spine.u0 + 0.8, spine.u1 - 0.8, spine.v0 + 0.8, spine.v1 - 0.8, yDeck + 2.1, yDeck + 3.8);
        } else {
          // Clean institutional pitched zinc or terracotta roof
          const pitchH = min(2.8, max(1.6, min(spine.w, spine.h) * 0.18));
          rf.hipBox(roof, spine.u0, spine.u1, spine.v0, spine.v1, yDeck - 0.04, yDeck + pitchH, { ridgeRatio: 0.55 });
        }
      }
    }
  }

  // Discreet communications mast & rooftop operations louver on Emergencias 112
  if (which === "civic_10") {
    const mp = mainPart;
    const f = frameOf(mp.axis.ang, mp.pole.x, mp.pole.y, true);
    f.box(trim, -0.14, 0.14, -0.14, 0.14, mp.top + 1.5, mp.top + 7.2);
    f.box(accent, -0.45, 0.45, -0.45, 0.45, mp.top + 5.8, mp.top + 6.4);
  }
}

// ── Dispatch by Landmark Type ────────────────────────────────────────────────────────────────────
if (isValdecilla) buildValdecillaPavilion();
else if (isChurch) buildChurch();
else buildCivicInstitutional();

writeFileSync(file, glb(s));
let tris = 0, minY = Infinity, maxY = -Infinity;
for (const p of s.sets.values()) {
  tris += p.length / 9;
  for (let i = 1; i < p.length; i += 3) {
    if (p[i] < minY) minY = p[i];
    if (p[i] > maxY) maxY = p[i];
  }
}
console.log(`${which}: ${tris} tris, y=[${minY.toFixed(2)}..${maxY.toFixed(2)}], ${m.name}`);
