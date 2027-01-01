// 55 high-detail historic & maritime 3D buildings for Santander's Biblioteca Central (Antigua Tabacalera),
// Castilla-Hermida, Barrio Pesquero, Calle Alta, Cuesta de la Atalaya & Pronillo (`hist-bib-alta`).
// Includes bespoke landmarks: La Caridad de Santander, Asilo de La Caridad, Aduana de la Agencia
// Tributaria de Santander, Friologic Santander & Vodafone Ono, plus all 50 surrounding urban/maritime blocks.
//
// CLI:
//   node site/scripts/art/santander-hist-bib-alta.mjs <key> <out.glb>
//
// Zero-z-fighting & rock-solid terrain-anchoring standards (OpenCities 0.10 m quantization):
// - Materials are strictly `"surface #hex"` (never bare `#hex`).
// - Every glass quad sits >= +0.18 m outward along the CCW edge normal (`+0.96 m` on `+0.78 m` galerías).
// - Every cornice, stringcourse, quoin, arch hood, pediment, balcony, pier & awning is a 3D solid with return faces.
// - Dressed granite/ashlar stone plinths extend solidly down to `<= m.skirt` (down to `-7.9 m` on Calle Alta).
// - Enclosed sub-parts and buried internal shared seams are culled; concave roofs are strictly guarded.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, exp, atan2 } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-hist-bib-alta.json", import.meta.url), "utf8"));
const [, , which, outFile] = process.argv;

if (!which || !MAP[which] || !outFile) {
  console.error("Usage: node site/scripts/art/santander-hist-bib-alta.mjs <key> <out.glb>");
  process.exit(1);
}

// ---------- Coordinate & 2D polygon helpers ----------
// OpenCities meters: east (+X), up (+Y), south (+Z = -north).
const at = (e, n, y) => [e, y, -n];

const signedArea = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    a += x0 * y1 - x1 * y0;
  }
  return a / 2;
};

const polyCentroid = (o) => {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < o.length; i++) {
    const [x0, y0] = o[i], [x1, y1] = o[(i + 1) % o.length];
    const cr = x0 * y1 - x1 * y0;
    a += cr;
    cx += (x0 + x1) * cr;
    cy += (y0 + y1) * cr;
  }
  if (abs(a) < 1e-6) {
    return [o.reduce((t, p) => t + p[0], 0) / o.length, o.reduce((t, p) => t + p[1], 0) / o.length];
  }
  return [cx / (3 * a), cy / (3 * a)];
};

const bboxOf = (o) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of o) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return [x0, y0, x1, y1];
};

const pip = (px, py, pts, bb) => {
  if (bb && (px < bb[0] || px > bb[2] || py < bb[1] || py > bb[3])) return false;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (((yi > py) !== (yj > py)) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const segInt = (a, b, c, d) => {
  const tr = (p, q, r) => (r[1] - p[1]) * (q[0] - p[0]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = tr(a, b, c), d2 = tr(a, b, d), d3 = tr(c, d, a), d4 = tr(c, d, b);
  return ((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
    ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6));
};

const ptSegDist = (px, py, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  if (l2 < 1e-9) return hypot(px - a[0], py - a[1]);
  const t = max(0, min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2));
  return hypot(px - (a[0] + dx * t), py - (a[1] + dy * t));
};

const distToPolyEdge = (px, py, poly) => {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const d = ptSegDist(px, py, poly[i], poly[(i + 1) % poly.length]);
    if (d < best) best = d;
  }
  return best;
};

const hasSelfIntersection = (pts) => {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    for (let j = i + 2; j < pts.length; j++) {
      if (i === 0 && j === pts.length - 1) continue;
      if (segInt(a, b, pts[j], pts[(j + 1) % pts.length])) return true;
    }
  }
  return false;
};

const shrinkTo = (o, c, f) => o.map(([x, y]) => [mix(c[0], x, f), mix(c[1], y, f)]);

// Strictly star-shaped & self-intersection-free check for safe hipped roofs and stepped áticos
const isStarSafe = (o, c) => {
  if (o.length < 3 || hasSelfIntersection(o)) return false;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const cr = (p[0] - c[0]) * (q[1] - c[1]) - (p[1] - c[1]) * (q[0] - c[0]);
    if (cr <= 1e-2) return false;
  }
  const inner = shrinkTo(o, c, 0.56);
  if (signedArea(inner) < 2.0) return false;
  for (const pt of inner) if (!pip(pt[0], pt[1], o)) return false;
  return !hasSelfIntersection(inner);
};

// Pole of inaccessibility: safest interior center & clearance radius inside any concave polygon
const poleOf = (o, bb) => {
  const c = polyCentroid(o);
  let best = { x: c[0], y: c[1], r: pip(c[0], c[1], o, bb) ? distToPolyEdge(c[0], c[1], o) : 0 };
  const steps = 10;
  for (let ix = 0; ix <= steps; ix++) {
    for (let iy = 0; iy <= steps; iy++) {
      const x = mix(bb[0], bb[2], (ix + 0.5) / (steps + 1));
      const y = mix(bb[1], bb[3], (iy + 0.5) / (steps + 1));
      if (!pip(x, y, o, bb)) continue;
      const r = distToPolyEdge(x, y, o);
      if (r > best.r) best = { x, y, r };
    }
  }
  let step = max(bb[2] - bb[0], bb[3] - bb[1]) / (steps * 2.5);
  for (let it = 0; it < 4 && step > 0.15; it++) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) {
      const nx = best.x + dx * step, ny = best.y + dy * step;
      if (!pip(nx, ny, o, bb)) continue;
      const r = distToPolyEdge(nx, ny, o);
      if (r > best.r) best = { x: nx, y: ny, r };
    }
    step *= 0.5;
  }
  return best;
};

const dominantAngle = (o) => {
  let bestLen = 0, ang = 0;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length];
    const len = hypot(b[0] - a[0], b[1] - a[1]);
    if (len > bestLen) { bestLen = len; ang = atan2(b[1] - a[1], b[0] - a[0]); }
  }
  return ang;
};

// Deterministic FNV-1a hash in [0, 1)
const hash = (str, salt = "") => {
  let h = 2166136261;
  const s = salt ? `${str}#${salt}` : str;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

const pick = (arr, t) => arr[min(arr.length - 1, floor(t * arr.length))];

// Smooth monotonic height clamp preserving Catastro stepping while capping extreme spikes cleanly
const clampTop = (t) => {
  if (t < 7.5) return 7.5;
  if (t <= 32.0) return t;
  return +(32.0 + 6.0 * (1 - exp(-(t - 32.0) / 10.0))).toFixed(2);
};

// Removes Catastro fold-back bow-tie spikes cleanly while keeping simple polygons & roadEdges intact
function removeSelfIntersections(pts, roadSet) {
  let curPts = pts;
  let curRoad = new Set(roadSet);
  for (let pass = 0; pass < 6 && hasSelfIntersection(curPts) && curPts.length > 4; pass++) {
    const n = curPts.length;
    const baseA = abs(signedArea(curPts));
    let bestIdx = -1;
    let bestScore = Infinity;
    for (let i = 0; i < n; i++) {
      const cand = curPts.filter((_, k) => k !== i);
      if (hasSelfIntersection(cand)) continue;
      const ca = abs(signedArea(cand));
      if (ca < baseA * 0.75) continue;
      const diff = abs(ca - baseA) + (curRoad.has(i) ? 50 : 0);
      if (diff < bestScore) {
        bestScore = diff;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) {
      // Fall back to removing the vertex with the sharpest crossing spike even if a second crossing remains
      for (let i = 0; i < n; i++) {
        const a = curPts[(i - 1 + n) % n], b = curPts[i], c = curPts[(i + 1) % n];
        const l1 = hypot(b[0] - a[0], b[1] - a[1]), l2 = hypot(c[0] - b[0], c[1] - b[1]);
        const d = ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / max(1e-6, l1 * l2);
        const score = d + (curRoad.has(i) ? 2.0 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
    }
    if (bestIdx < 0) break;
    const nextRoad = new Set();
    const prevEdge = (bestIdx - 1 + n) % n;
    for (const ri of curRoad) {
      if (ri === bestIdx) continue;
      if (ri < bestIdx) nextRoad.add(ri);
      else nextRoad.add(ri - 1);
    }
    if (curRoad.has(bestIdx)) nextRoad.add(bestIdx === 0 ? n - 2 : prevEdge);
    curPts = curPts.filter((_, k) => k !== bestIdx);
    curRoad = nextRoad;
  }
  return { pts: curPts, roadSet: curRoad };
}

// Normalize polygon to CCW, preserving roadEdges indices cleanly
function normalizePart(part, topOverride = null) {
  let pts = part.pts.map(([x, y]) => [+x, +y]);
  let roadSet = new Set(part.roadEdges || []);
  const n = pts.length;
  if (signedArea(pts) < 0) {
    const remapped = new Set();
    for (const ri of roadSet) remapped.add((n - 2 - ri + n) % n);
    pts = [...pts].reverse();
    roadSet = remapped;
  }
  if (hasSelfIntersection(pts)) {
    const fixed = removeSelfIntersections(pts, roadSet);
    pts = fixed.pts;
    roadSet = fixed.roadSet;
    if (signedArea(pts) < 0) {
      const m = pts.length;
      const remapped = new Set();
      for (const ri of roadSet) remapped.add((m - 2 - ri + m) % m);
      pts = [...pts].reverse();
      roadSet = remapped;
    }
  }
  const cleanPts = [];
  const cleanRoad = new Set();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (hypot(b[0] - a[0], b[1] - a[1]) < 0.04) continue;
    if (roadSet.has(i)) cleanRoad.add(cleanPts.length);
    cleanPts.push(a);
  }
  const o = cleanPts.length >= 3 ? cleanPts : pts;
  const c = polyCentroid(o);
  const bb = bboxOf(o);
  const top = topOverride ?? clampTop(part.top);
  const bot = max(0, part.bot || 0);
  const area = abs(signedArea(o));
  const star = area > 12 && isStarSafe(o, c);
  return { o, top, bot, roadSet: cleanRoad, centroid: c, bb, area, star };
}

// ---------- Right-hand-rule verified 3D primitives ----------
const lid = (s, mat, o, y) => {
  const vecs = o.map(([a, b]) => new Vector2(a, b));
  for (const f of ShapeUtils.triangulateShape(vecs, [])) {
    const tri = f.map((i) => o[i]);
    const a = signedArea(tri);
    if (abs(a) < 1e-4) continue;
    const ordered = a < 0 ? [...tri].reverse() : tri;
    s.tri(mat, ...ordered.map(([x, z]) => at(x, z, y)));
  }
};

const rawWalls = (s, mat, o, y0, y1) => {
  if (y1 - y0 < 0.05) return;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.04) continue;
    s.quad(mat, at(p[0], p[1], y0), at(q[0], q[1], y0), at(q[0], q[1], y1), at(p[0], p[1], y1));
  }
};

// Edge-culled watertight walls: omits segments buried inside taller sibling parts (zero internal seams!)
// Note: occ === 0 means NO sibling occlusion (never truncate underground skirt y0 < 0!).
const culledWalls = (s, ctx, partIdx, mat, o, y0, y1) => {
  if (y1 - y0 < 0.05) return;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.04) continue;
    const occ = ctx.seamOcc(partIdx, p, q);
    if (occ >= y1 - 0.05) continue;
    const effY0 = occ > max(0.5, y0 + 0.6) ? max(y0, occ - 0.35) : y0;
    if (y1 - effY0 < 0.05) continue;
    s.quad(mat, at(p[0], p[1], effY0), at(q[0], q[1], effY0), at(q[0], q[1], y1), at(p[0], p[1], y1));
  }
};

// Closed 3D box extruded outward along edge p -> q from normal distance d0 to d1 (d1 > d0)
const edgeBox = (s, mat, p, q, y0, y1, d0, d1, { back = false, ends = true, top = true, bot = true } = {}) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.04 || y1 - y0 < 0.03 || d1 <= d0) return;
  const nx = dy / len, ny = -dx / len;
  const a0 = [p[0] + nx * d0, p[1] + ny * d0];
  const b0 = [q[0] + nx * d0, q[1] + ny * d0];
  const a1 = [p[0] + nx * d1, p[1] + ny * d1];
  const b1 = [q[0] + nx * d1, q[1] + ny * d1];
  s.quad(mat, at(a1[0], a1[1], y0), at(b1[0], b1[1], y0), at(b1[0], b1[1], y1), at(a1[0], a1[1], y1));
  if (back) s.quad(mat, at(b0[0], b0[1], y0), at(a0[0], a0[1], y0), at(a0[0], a0[1], y1), at(b0[0], b0[1], y1));
  if (top) s.quad(mat, at(a1[0], a1[1], y1), at(b1[0], b1[1], y1), at(b0[0], b0[1], y1), at(a0[0], a0[1], y1));
  if (bot) s.quad(mat, at(a0[0], a0[1], y0), at(b0[0], b0[1], y0), at(b1[0], b1[1], y0), at(a1[0], a1[1], y0));
  if (ends) {
    s.quad(mat, at(a0[0], a0[1], y0), at(a1[0], a1[1], y0), at(a1[0], a1[1], y1), at(a0[0], a0[1], y1));
    s.quad(mat, at(b1[0], b1[1], y0), at(b0[0], b0[1], y0), at(b0[0], b0[1], y1), at(b1[0], b1[1], y1));
  }
};

// Sloped 3D commercial / maritime awning wedge projecting outward from wall (0 -> d1)
const edgeAwning = (s, matTop, matUnder, p, q, yBackTop, yFrontBot, yFrontTop, d1) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.25) return;
  const nx = dy / len, ny = -dx / len;
  const a0 = p, b0 = q;
  const a1 = [p[0] + nx * d1, p[1] + ny * d1];
  const b1 = [q[0] + nx * d1, q[1] + ny * d1];
  s.quad(matTop, at(a1[0], a1[1], yFrontTop), at(b1[0], b1[1], yFrontTop), at(b0[0], b0[1], yBackTop), at(a0[0], a0[1], yBackTop));
  s.quad(matTop, at(a1[0], a1[1], yFrontBot), at(b1[0], b1[1], yFrontBot), at(b1[0], b1[1], yFrontTop), at(a1[0], a1[1], yFrontTop));
  s.quad(matUnder, at(a0[0], a0[1], yFrontBot), at(b0[0], b0[1], yFrontBot), at(b1[0], b1[1], yFrontBot), at(a1[0], a1[1], yFrontBot));
  s.quad(matTop, at(a0[0], a0[1], yFrontBot), at(a1[0], a1[1], yFrontBot), at(a1[0], a1[1], yFrontTop), at(a0[0], a0[1], yBackTop));
  s.quad(matTop, at(b1[0], b1[1], yFrontBot), at(b0[0], b0[1], yFrontBot), at(b0[0], b0[1], yBackTop), at(b1[0], b1[1], yFrontTop));
};

// True 3D triangular classical stone pediment with tympanum & raking cornice along edge p -> q
const edgePediment = (s, tympMat, corniceMat, p, q, yBase, rise, d0, d1) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 2.0 || rise < 0.5) return;
  const nx = dy / len, ny = -dx / len;
  const mx = (p[0] + q[0]) * 0.5, my = (p[1] + q[1]) * 0.5;
  const a0 = [p[0] + nx * d0, p[1] + ny * d0];
  const b0 = [q[0] + nx * d0, q[1] + ny * d0];
  const m0 = [mx + nx * d0, my + ny * d0];
  const a1 = [p[0] + nx * d1, p[1] + ny * d1];
  const b1 = [q[0] + nx * d1, q[1] + ny * d1];
  const m1 = [mx + nx * d1, my + ny * d1];
  const yPeak = yBase + rise;
  // Recessed tympanum triangle front & back
  s.tri(tympMat, at(a1[0], a1[1], yBase), at(b1[0], b1[1], yBase), at(m1[0], m1[1], yPeak));
  s.tri(tympMat, at(b0[0], b0[1], yBase), at(a0[0], a0[1], yBase), at(m0[0], m0[1], yPeak));
  // Sloped raking cornice slopes & soffit
  const dC = d1 + 0.22;
  const c0a = [p[0] + nx * d0, p[1] + ny * d0];
  const c0b = [q[0] + nx * d0, q[1] + ny * d0];
  const c0m = [mx + nx * d0, my + ny * d0];
  const c1a = [p[0] + nx * dC, p[1] + ny * dC];
  const c1b = [q[0] + nx * dC, q[1] + ny * dC];
  const c1m = [mx + nx * dC, my + ny * dC];
  const thick = 0.26;
  // Left raking beam
  s.quad(corniceMat, at(c1a[0], c1a[1], yBase + thick), at(c1m[0], c1m[1], yPeak + thick), at(c0m[0], c0m[1], yPeak + thick), at(c0a[0], c0a[1], yBase + thick));
  s.quad(corniceMat, at(c1a[0], c1a[1], yBase), at(c1m[0], c1m[1], yPeak), at(c1m[0], c1m[1], yPeak + thick), at(c1a[0], c1a[1], yBase + thick));
  s.quad(corniceMat, at(c0a[0], c0a[1], yBase), at(c1a[0], c1a[1], yBase), at(c1m[0], c1m[1], yPeak), at(c0m[0], c0m[1], yPeak));
  // Right raking beam
  s.quad(corniceMat, at(c1m[0], c1m[1], yPeak + thick), at(c1b[0], c1b[1], yBase + thick), at(c0b[0], c0b[1], yBase + thick), at(c0m[0], c0m[1], yPeak + thick));
  s.quad(corniceMat, at(c1m[0], c1m[1], yPeak), at(c1b[0], c1b[1], yBase), at(c1b[0], c1b[1], yBase + thick), at(c1m[0], c1m[1], yPeak + thick));
  s.quad(corniceMat, at(c0m[0], c0m[1], yPeak), at(c1m[0], c1m[1], yPeak), at(c1b[0], c1b[1], yBase), at(c0b[0], c0b[1], yBase));
  // Horizontal pediment cornice base
  edgeBox(s, corniceMat, p, q, yBase - 0.24, yBase + 0.04, d0, dC);
};

// Glass quad strictly >= +0.18 m outward from its backing wall/gallery surface
const edgeGlass = (s, mat, p, q, y0, y1, d = 0.18) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.08 || y1 - y0 < 0.08) return;
  const nx = (dy / len) * d, ny = (-dx / len) * d;
  s.quad(
    mat,
    at(p[0] + nx, p[1] + ny, y0),
    at(q[0] + nx, q[1] + ny, y0),
    at(q[0] + nx, q[1] + ny, y1),
    at(p[0] + nx, p[1] + ny, y1)
  );
};

// Sub-segment [m0, m1] along edge p -> q (in meters from p)
const subEdge = (p, ux, uy, m0, m1) => [
  [p[0] + ux * m0, p[1] + uy * m0],
  [p[0] + ux * m1, p[1] + uy * m1]
];

// Classical arched window assembly: crisp 3D sill + arched crown hood + 2-part arched glass (+0.18 m)
const edgeArchedWindow = (s, trimMat, glassMat, p, ux, uy, cm, w, y0, y1, { dWall = 0.0, withApron = false } = {}) => {
  const hw = w * 0.5;
  const [wa, wb] = subEdge(p, ux, uy, cm - hw, cm + hw);
  const [sa, sb] = subEdge(p, ux, uy, cm - hw - 0.14, cm + hw + 0.14);
  const archSpring = y1 - min(0.55, w * 0.34);
  // Sill slab (sill + optional apron merged cleanly)
  edgeBox(s, trimMat, sa, sb, y0 - (withApron ? 0.36 : 0.22), y0, dWall, dWall + 0.28);
  // Tall arched glazing (rectangular body + upper trapezoidal lunette strictly >= +0.18 m outside backing wall!)
  const gD = dWall + 0.18;
  edgeGlass(s, glassMat, wa, wb, y0 + 0.04, archSpring, gD);
  const [la, lb] = subEdge(p, ux, uy, cm - hw * 0.60, cm + hw * 0.60);
  const nx = uy * gD, ny = -ux * gD;
  s.quad(
    glassMat,
    at(wa[0] + nx, wa[1] + ny, archSpring),
    at(wb[0] + nx, wb[1] + ny, archSpring),
    at(lb[0] + nx, lb[1] + ny, y1),
    at(la[0] + nx, la[1] + ny, y1)
  );
  // Classical stone architrave / voussoir hood (+0.32 m) cleanly ABOVE glass!
  const [ha, hb] = subEdge(p, ux, uy, cm - hw - 0.12, cm + hw + 0.12);
  edgeBox(s, trimMat, ha, hb, y1 + 0.02, y1 + 0.28, dWall, dWall + 0.32);
};

// Sloped pitched eaves skirt around concave historic polygons (guaranteed zero self-intersection!)
const pitchedEavesSkirt = (s, roofMat, ctx, partIdx, o, y0, yRise = 1.65, insetD = 1.65) => {
  const minLen = ctx.extreme ? 4.2 : 2.4;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minLen) continue;
    if (ctx.edgeOcc(partIdx, p, q).minOcc >= y0 - 0.5) continue;
    const nx = dy / len, ny = -dx / len;
    // Verify inward-shifted ridge line stays strictly inside this polygon
    const mx = (p[0] + q[0]) * 0.5 - nx * insetD;
    const my = (p[1] + q[1]) * 0.5 - ny * insetD;
    if (!pip(mx, my, o)) continue;
    if (ctx.foreignAt(mx, my) || ctx.foreignAt((p[0] + q[0]) * 0.5 + nx * 0.6, (p[1] + q[1]) * 0.5 + ny * 0.6)) continue;
    const ux = dx / len, uy = dy / len;
    const pad = min(0.55, len * 0.16);
    const a0 = [p[0] + ux * pad + nx * 0.28, p[1] + uy * pad + ny * 0.28];
    const b0 = [q[0] - ux * pad + nx * 0.28, q[1] - uy * pad + ny * 0.28];
    const a1 = [p[0] + ux * min(len * 0.35, pad + insetD * 0.7) - nx * insetD, p[1] + uy * min(len * 0.35, pad + insetD * 0.7) - ny * insetD];
    const b1 = [q[0] - ux * min(len * 0.35, pad + insetD * 0.7) - nx * insetD, q[1] - uy * min(len * 0.35, pad + insetD * 0.7) - ny * insetD];
    if (!pip(a1[0], a1[1], o) || !pip(b1[0], b1[1], o)) continue;
    // Outward sloped roof plane + solid gable end returns & back wall
    s.quad(roofMat, at(a0[0], a0[1], y0), at(b0[0], b0[1], y0), at(b1[0], b1[1], y0 + yRise), at(a1[0], a1[1], y0 + yRise));
    s.quad(roofMat, at(b1[0], b1[1], y0 + yRise), at(a1[0], a1[1], y0 + yRise), at(a1[0], a1[1], y0), at(b1[0], b1[1], y0));
    s.tri(roofMat, at(a0[0], a0[1], y0), at(a1[0], a1[1], y0 + yRise), at(a1[0], a1[1], y0));
    s.tri(roofMat, at(b0[0], b0[1], y0), at(b1[0], b1[1], y0), at(b1[0], b1[1], y0 + yRise));
  }
};

const hipRoof = (s, mat, o, c, y0, y1, inset = 0.52) => {
  const top = shrinkTo(o, c, inset);
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const tp = top[i], tq = top[(i + 1) % top.length];
    s.quad(mat, at(p[0], p[1], y0), at(q[0], q[1], y0), at(tq[0], tq[1], y1), at(tp[0], tp[1], y1));
  }
  lid(s, mat, top, y1);
};

// Local axis-aligned box rotated by angle (radians) in horizontal plane
const rotBox = (s, mat, cx, cy, w, d, y0, y1, ang = 0, { roof = mat } = {}) => {
  const ca = cos(ang), sa = sin(ang), hw = w / 2, hd = d / 2;
  const pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [cx + u * ca - v * sa, cy + u * sa + v * ca]);
  rawWalls(s, mat, pts, y0, y1);
  lid(s, roof, pts, y1);
};

// Chimney stack with overhanging stone/metal cap
const addChimney = (s, bodyMat, capMat, cx, cy, y0, h = 1.85, w = 0.92, ang = 0) => {
  rotBox(s, bodyMat, cx, cy, w, w * 0.78, y0, y0 + h, ang);
  rotBox(s, capMat, cx, cy, w + 0.24, w * 0.78 + 0.24, y0 + h, y0 + h + 0.22, ang);
};

// Polygonal cylinder / turret / cupola with base & cap
const turned = (s, mat, e, n, profile, sides = 8, { turn = 0, cap = true, base = false } = {}) =>
  s.skin(
    mat,
    profile.map(([y, r]) =>
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * 2 * PI + turn, q = max(r, 0.04);
        return at(e + q * cos(a), n + q * sin(a), y);
      })
    ),
    { cap, base }
  );

// ---------- Authentic Santander Historic & Maritime Material Palettes ----------
// STRICTLY "surface #hex" — NEVER bare "#hex"!
const M = {
  // Ashlar / granite / sandstone plinths
  graniteWarm: "ashlar #a8a092",
  graniteDark: "ashlar #948d81",
  granitePale: "ashlar #b8b0a1",
  sandAshlar: "ashlar #b8a890",
  sandPlinth: "stone #b3a795",

  // Heritage Santander brick
  brickCaridad: "brick #a65742",
  brickRed: "brick #a95e47",
  brickOchre: "brick #b87a56",
  brickClinker: "brick #93503e",
  brickTerra: "brick #b56c4c",
  brickGold: "brick #c18a63",

  // Dressed stone, limestone, stucco & concrete
  sandstone: "stone #d6c5a9",
  sandstoneRich: "stone #cdb898",
  limestone: "stone #dfd5c2",
  paleStone: "stone #dad3c6",
  white: "wall #f5f3ee",
  cream: "wall #f0eadc",
  biscuit: "wall #e8dec8",
  ochreWall: "wall #e6d0a6",
  terracottaWall: "wall #dda98c",
  salmonWall: "wall #e2b9a2",
  concreteWhite: "concrete #f3efe7",
  concreteWarm: "concrete #e7e1d6",
  coping: "concrete #cfc9be",
  panelCold: "concrete #ebeff2",

  // Glazing
  shopGlass: "glass #23384a",
  winGlass: "glass #355167",
  marineGlass: "glass #2c4a63",
  skyGlass: "glass #496c84",

  // Metalwork, portals & accents
  anthracite: "metal #293038",
  charcoal: "metal #3a424c",
  navyIron: "metal #223b54",
  bronze: "metal #54463b",
  zinc: "metal #6f7882",
  gilt: "gold #b89852",
  woodDoor: "paint #5c402f",
  navyBand: "paint #24405c",

  // Commercial & tavern awnings
  awnNavy: "paint #24405c",
  awnGreen: "paint #2b4d3e",
  awnBurgundy: "paint #753439",
  awnOchre: "paint #a47c48",
  awnSlate: "paint #49535e",
  awnTerra: "paint #9c4a35",

  // Roofs
  tile: "roof #a6573b",
  tileDark: "roof #914a33",
  slate: "roof #3f4752",
  slateLight: "roof #505966",
  flatRoof: "roof #6d6a64"
};

const AWNINGS = [M.awnNavy, M.awnGreen, M.awnBurgundy, M.awnOchre, M.awnSlate, M.awnTerra];
const MARITIME_AWNINGS = [M.awnNavy, M.awnBurgundy, M.awnGreen, M.awnOchre];

// ---------- Geographic Zone & Architectural Style Selector ----------
function selectStyle(m) {
  const [lat, lon] = m.at.split(",").map(Number);
  const name = m.name || "";
  const r0 = hash(m.id, "arch");
  const r1 = hash(m.id, "pal");
  const r2 = hash(m.id, "det");
  const r3 = hash(m.id, "roof");

  // 1. BESPOKE HEROES
  if (name.includes("La Caridad") || name.includes("Asilo de La Caridad")) {
    return {
      hero: name.includes("Asilo") ? "asilo_caridad" : "la_caridad",
      zone: "calle_alta",
      archetype: "caridad",
      wall: M.brickCaridad,
      accentWall: M.sandstone,
      plinth: M.sandAshlar,
      trim: M.sandstone,
      frame: M.cream,
      metal: M.bronze,
      glass: M.winGlass,
      shopGlass: M.shopGlass,
      roof: M.tile,
      altRoof: M.slate,
      awning: M.awnBurgundy,
      floorH: 3.35,
      gfH: 4.4,
      hasAtico: false,
      hasPergola: false,
      hipCap: true,
      hasQuoins: true,
      allowCornerTower: false
    };
  }

  if (name.includes("Aduana de la Agencia Tributaria")) {
    return {
      hero: "aduana",
      zone: "bib_central",
      archetype: "aduana",
      wall: M.sandstone,
      plinth: M.sandAshlar,
      trim: M.cream,
      frame: M.sandstoneRich,
      metal: M.bronze,
      glass: M.marineGlass,
      shopGlass: M.marineGlass,
      roof: M.slate,
      awning: M.awnNavy,
      floorH: 3.5,
      gfH: 4.3,
      hasAtico: false,
      hasPergola: false,
      hipCap: true,
      hasQuoins: true,
      allowCornerTower: false
    };
  }

  if (name.includes("Friologic")) {
    return {
      hero: "friologic",
      zone: "barrio_pesquero",
      archetype: "port_facility",
      wall: M.panelCold,
      plinth: M.graniteDark,
      trim: M.concreteWhite,
      frame: M.navyBand,
      metal: M.charcoal,
      glass: M.skyGlass,
      shopGlass: M.shopGlass,
      roof: M.flatRoof,
      awning: M.awnNavy,
      floorH: 3.6,
      gfH: 3.8,
      hasAtico: false,
      hasPergola: false,
      hipCap: false,
      hasQuoins: false,
      allowCornerTower: false
    };
  }

  if (name.includes("Vodafone Ono")) {
    return {
      hero: "vodafone",
      zone: "barrio_pesquero",
      archetype: "modern_pavilion",
      wall: M.paleStone,
      plinth: M.graniteDark,
      trim: M.concreteWhite,
      frame: M.charcoal,
      metal: M.anthracite,
      glass: M.marineGlass,
      shopGlass: M.shopGlass,
      roof: M.flatRoof,
      awning: M.awnSlate,
      floorH: 3.4,
      gfH: 4.0,
      hasAtico: false,
      hasPergola: false,
      hipCap: false,
      hasQuoins: false,
      allowCornerTower: false
    };
  }

  // Historic large railway/industrial heritage complex tucked under Calle Alta (w45748164, area=3996, H=12.5)
  if (m.id === "w45748164") {
    return {
      hero: "industrial_heritage",
      zone: "calle_alta",
      archetype: "industrial_heritage",
      wall: M.brickRed,
      plinth: M.sandAshlar,
      trim: M.sandstone,
      frame: M.cream,
      metal: M.anthracite,
      glass: M.winGlass,
      shopGlass: M.shopGlass,
      roof: M.tileDark,
      awning: M.awnSlate,
      floorH: 3.5,
      gfH: 4.2,
      hasAtico: false,
      hasPergola: false,
      hipCap: false,
      hasQuoins: true,
      allowCornerTower: false
    };
  }

  // 2. GEOGRAPHIC ZONE CLASSIFICATION
  // Barrio Pesquero: southern maritime waterfront blocks (lat < 43.4545)
  if (lat < 43.4545) {
    const palettes = [
      { wall: M.white, plinth: M.granitePale, trim: M.concreteWhite, frame: M.white, metal: M.navyIron, glass: M.marineGlass, roof: M.tile },
      { wall: M.ochreWall, plinth: M.graniteWarm, trim: M.cream, frame: M.white, metal: M.navyIron, glass: M.marineGlass, roof: M.tile },
      { wall: M.cream, plinth: M.sandPlinth, trim: M.white, frame: M.white, metal: M.navyIron, glass: M.skyGlass, roof: M.tileDark }
    ];
    const p = pick(palettes, r1);
    const isTall = m.maxH >= 28;
    return {
      hero: null,
      zone: "barrio_pesquero",
      archetype: "pesquero",
      ...p,
      shopGlass: M.shopGlass,
      awning: pick(MARITIME_AWNINGS, r2),
      floorH: 3.1,
      gfH: 4.2,
      hasAtico: isTall,
      hasPergola: isTall,
      hipCap: !isTall,
      hasQuoins: false,
      allowCornerTower: isTall
    };
  }

  // Calle Alta, Cuesta de la Atalaya & Pronillo historic ridge:
  // Upper ridge north of Tabacalera/Castilla (lat >= 43.4576) or western Pronillo/Alta slopes (lon <= -3.8185)
  // plus immediate steep Atalaya hillside blocks (skirt <= -5.2 & uphill >= 1.5)
  const isRidge = lat >= 43.4576 || lon <= -3.8185 || (m.skirt <= -5.2 && m.uphill >= 1.5);
  if (isRidge) {
    const palettes = [
      { wall: M.ochreWall, plinth: M.sandAshlar, trim: M.cream, frame: M.white, metal: M.anthracite, glass: M.winGlass, roof: M.tile },
      { wall: M.cream, plinth: M.graniteWarm, trim: M.sandstone, frame: M.white, metal: M.anthracite, glass: M.winGlass, roof: M.tileDark },
      { wall: M.terracottaWall, plinth: M.graniteWarm, trim: M.cream, frame: M.white, metal: M.anthracite, glass: M.winGlass, roof: M.tile },
      { wall: M.salmonWall, plinth: M.sandAshlar, trim: M.cream, frame: M.white, metal: M.bronze, glass: M.winGlass, roof: M.slate },
      { wall: M.biscuit, plinth: M.graniteDark, trim: M.concreteWhite, frame: M.white, metal: M.anthracite, glass: M.marineGlass, roof: M.tile },
      { wall: M.brickRed, plinth: M.graniteWarm, trim: M.sandstone, frame: M.white, metal: M.anthracite, glass: M.winGlass, roof: M.slate }
    ];
    const p = pick(palettes, r1);
    return {
      hero: null,
      zone: "calle_alta",
      archetype: "ridge_historic",
      ...p,
      shopGlass: M.shopGlass,
      awning: pick([M.awnBurgundy, M.awnGreen, M.awnOchre, M.awnNavy], r2),
      floorH: 3.15,
      gfH: 4.2,
      hasAtico: m.maxH >= 32 && r3 > 0.55,
      hasPergola: false,
      hipCap: m.maxH < 32 || r3 <= 0.55,
      hasQuoins: true,
      allowCornerTower: m.maxH >= 17
    };
  }

  // Entorno inmediato Biblioteca Central (Antigua Tabacalera), Ruiz de Alda & Castilla-Hermida blocks:
  // Cohesive 1920s-60s industrial-port & maritime brick/limestone apartment blocks!
  const isPortBrick = r0 < 0.58;
  if (isPortBrick) {
    const palettes = [
      { wall: M.brickRed, plinth: M.graniteWarm, trim: M.concreteWhite, frame: M.white, metal: M.anthracite, glass: M.marineGlass, roof: M.tile },
      { wall: M.brickOchre, plinth: M.sandPlinth, trim: M.concreteWhite, frame: M.cream, metal: M.anthracite, glass: M.winGlass, roof: M.tileDark },
      { wall: M.brickTerra, plinth: M.graniteDark, trim: M.limestone, frame: M.white, metal: M.charcoal, glass: M.marineGlass, roof: M.flatRoof },
      { wall: M.brickGold, plinth: M.granitePale, trim: M.concreteWhite, frame: M.white, metal: M.navyIron, glass: M.marineGlass, roof: M.flatRoof },
      { wall: M.brickClinker, plinth: M.graniteWarm, trim: M.sandstone, frame: M.cream, metal: M.anthracite, glass: M.winGlass, roof: M.slate }
    ];
    const p = pick(palettes, r1);
    return {
      hero: null,
      zone: "bib_central",
      archetype: "port_brick",
      ...p,
      shopGlass: M.shopGlass,
      awning: pick(AWNINGS, r2),
      floorH: 3.1,
      gfH: 4.2,
      hasAtico: m.maxH >= 16,
      hasPergola: r2 > 0.3,
      hipCap: m.maxH < 18 && r3 < 0.5,
      hasQuoins: r3 > 0.65,
      allowCornerTower: m.maxH >= 16,
      terraceEvery: r2 > 0.45 ? 1 : 2
    };
  }

  // Maritime limestone & white-galería apartment blocks around Biblioteca Central & Marqués de la Hermida
  const palettes = [
    { wall: M.limestone, plinth: M.granitePale, trim: M.concreteWhite, frame: M.white, metal: M.navyIron, glass: M.marineGlass, roof: M.slate },
    { wall: M.cream, plinth: M.graniteWarm, trim: M.white, frame: M.white, metal: M.anthracite, glass: M.marineGlass, roof: M.tile },
    { wall: M.paleStone, plinth: M.graniteDark, trim: M.concreteWhite, frame: M.white, metal: M.navyIron, glass: M.skyGlass, roof: M.flatRoof },
    { wall: M.biscuit, plinth: M.sandPlinth, trim: M.concreteWhite, frame: M.white, metal: M.charcoal, glass: M.marineGlass, roof: M.tile }
  ];
  const p = pick(palettes, r1);
  return {
    hero: null,
    zone: "bib_central",
    archetype: "port_maritime",
    ...p,
    shopGlass: M.shopGlass,
    awning: pick(MARITIME_AWNINGS, r2),
    floorH: 3.15,
    gfH: 4.2,
    hasAtico: m.maxH >= 17,
    hasPergola: r2 > 0.35,
    hipCap: m.maxH < 19 || r3 < 0.42,
    hasQuoins: false,
    allowCornerTower: m.maxH >= 17
  };
}

// ---------- Cross-model anti-z-fighting helper for Asilo de La Caridad (08) vs La Caridad (03) ----------
// `hist_bib_alta_08` (r7035452, 15.5m) shares outer boundary walls with `hist_bib_alta_03` (w478610238, 24.5m/17.5m).
// Nudging strictly coplanar outer vertices of `08` inward by 0.28 m along their inward bisector eliminates
// any cross-model z-fighting on the shared perimeter while keeping `08`'s courtyard cloister wings at full precision!
function prepareAsiloFootprint(m) {
  const m3 = MAP.hist_bib_alta_03;
  if (!m3) return { pts: m.parts[0].pts, sharedEdges: new Set() };
  const [lat3, lon3] = m3.at.split(",").map(Number);
  const [lat8, lon8] = m.at.split(",").map(Number);
  const offE = (lon3 - lon8) * 111320 * cos(lat8 * PI / 180);
  const offN = (lat3 - lat8) * 111320;
  const polys3 = m3.parts.map((p) => p.pts.map(([x, y]) => [x + offE, y + offN]));
  const distTo3 = (px, py) => {
    let best = Infinity;
    for (const poly of polys3) {
      const d = distToPolyEdge(px, py, poly);
      if (d < best) best = d;
    }
    return best;
  };

  const orig = m.parts[0].pts.map(([x, y]) => [+x, +y]);
  const n = orig.length;
  const sharedEdges = new Set();
  for (let i = 0; i < n; i++) {
    const a = orig[i], b = orig[(i + 1) % n];
    const mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5;
    if (distTo3(mx, my) < 0.45) sharedEdges.add(i);
  }

  // Gently inset vertices adjacent to shared edges along inward normal bisector by 0.28 m
  const nudged = orig.map((p, i) => {
    const prevE = (i - 1 + n) % n;
    if (!sharedEdges.has(prevE) && !sharedEdges.has(i)) return p;
    const prev = orig[prevE], next = orig[(i + 1) % n];
    const dx1 = p[0] - prev[0], dy1 = p[1] - prev[1], l1 = hypot(dx1, dy1) || 1;
    const dx2 = next[0] - p[0], dy2 = next[1] - p[1], l2 = hypot(dx2, dy2) || 1;
    // Inward normals for CCW polygon: (-dy/l, dx/l)
    const inx = (-dy1 / l1) + (-dy2 / l2);
    const iny = (dx1 / l1) + (dx2 / l2);
    const il = hypot(inx, iny);
    if (il < 0.2) return p;
    const cand = [p[0] + (inx / il) * 0.28, p[1] + (iny / il) * 0.28];
    return cand;
  });

  const foreignAt = (x, y) => polys3.some((poly) => pip(x, y, poly));
  if (signedArea(nudged) > 100 && !hasSelfIntersection(nudged)) {
    return { pts: nudged, sharedEdges, foreignAt };
  }
  return { pts: orig, sharedEdges, foreignAt };
}

// ---------- Occlusion, Sub-part Pruning & Complexity Context ----------
function makeContext(m, st) {
  let rawParts = m.parts;
  let sharedAsiloEdges = new Set();
  let foreignAt = () => false;

  if (st.hero === "asilo_caridad") {
    const prep = prepareAsiloFootprint(m);
    sharedAsiloEdges = prep.sharedEdges;
    foreignAt = prep.foreignAt;
    rawParts = [{ ...m.parts[0], pts: prep.pts }];
  }

  const allNormalized = rawParts.map((p, idx) => {
    // Aduana main pavilion (part 0) stands cleanly at 9.2 m classical customs height; wings stay 7.5 m
    const override = (st.hero === "aduana" && idx === 0) ? 9.2 : (st.hero === "friologic" ? 7.8 : null);
    return normalizePart(p, override);
  });

  // Prune any sub-part strictly enclosed inside a taller/equal sibling part (removes hidden Catastro artifacts)
  const parts = allNormalized.filter((pi, i) => {
    for (let j = 0; j < allNormalized.length; j++) {
      if (i === j) continue;
      const pj = allNormalized[j];
      if (pj.top < pi.top) continue;
      let allInside = true;
      for (let v = 0; v < pi.o.length; v++) {
        const a = pi.o[v], b = pi.o[(v + 1) % pi.o.length];
        if (!pip((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, pj.o, pj.bb)) {
          allInside = false;
          break;
        }
      }
      if (allInside) return false;
    }
    return true;
  });

  const totalVerts = parts.reduce((t, p) => t + p.o.length, 0);
  const totalRoadEdges = parts.reduce((t, p) => t + p.roadSet.size, 0);
  let roadArea = 0, roadLen = 0;
  for (const p of parts) {
    for (const ri of p.roadSet) {
      const a = p.o[ri], b = p.o[(ri + 1) % p.o.length];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      roadLen += l;
      roadArea += l * p.top;
    }
  }

  // Adaptive detail tier keeps all 55 buildings crisp (~1,000-3,800 tris, < 160 KB)
  const extreme = totalRoadEdges >= 16 || roadLen >= 135 || totalVerts >= 100;
  const tier = (extreme || parts.length >= 9 || roadArea >= 2400 || roadLen >= 110) ? 2
    : ((parts.length >= 5 || totalVerts >= 60 || roadArea >= 1350 || roadLen >= 72) ? 1 : 0);

  // Guaranteed rock-solid ground skirt strictly <= m.skirt (always <= -2.0 m, down to -7.9 m on Calle Alta!)
  const sk = +(min(m.skirt - 0.15, -2.0)).toFixed(2);

  // Max height of any sibling part occupying world point (x, y)
  const occAt = (skipIdx, x, y) => {
    let h = 0;
    for (let j = 0; j < parts.length; j++) {
      if (j === skipIdx) continue;
      const sp = parts[j];
      if (sp.top > h && pip(x, y, sp.o, sp.bb)) h = sp.top;
    }
    return h;
  };

  // Strict seam occlusion probe (+0.18 m outside edge) for buried internal wall culling
  const seamOcc = (partIdx, p, q) => {
    if (parts.length < 2) return 0;
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 0.05) return 0;
    const ux = dy / len, uy = -dx / len;
    const h1 = occAt(partIdx, mix(p[0], q[0], 0.15) + ux * 0.18, mix(p[1], q[1], 0.15) + uy * 0.18);
    const h2 = occAt(partIdx, mix(p[0], q[0], 0.50) + ux * 0.18, mix(p[1], q[1], 0.50) + uy * 0.18);
    const h3 = occAt(partIdx, mix(p[0], q[0], 0.85) + ux * 0.18, mix(p[1], q[1], 0.85) + uy * 0.18);
    return min(h1, h2, h3);
  };

  // Facade projection clearance probe (+0.25 m and +0.75 m outside edge)
  const edgeOcc = (partIdx, p, q) => {
    if (parts.length < 2) return { minOcc: 0, midOcc: 0, maxOcc: 0 };
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 0.05) return { minOcc: 999, midOcc: 999, maxOcc: 999 };
    const ux = dy / len, uy = -dx / len;
    const probe = (t) => max(
      occAt(partIdx, mix(p[0], q[0], t) + ux * 0.25, mix(p[1], q[1], t) + uy * 0.25),
      occAt(partIdx, mix(p[0], q[0], t) + ux * 0.75, mix(p[1], q[1], t) + uy * 0.75)
    );
    const h1 = probe(0.22), h2 = probe(0.50), h3 = probe(0.78);
    return { minOcc: min(h1, h2, h3), midOcc: h2, maxOcc: max(h1, h2, h3) };
  };

  return { m, sk, uphill: m.uphill || 0, parts, totalVerts, totalRoadEdges, roadLen, tier, extreme, occAt, seamOcc, edgeOcc, sharedAsiloEdges, foreignAt };
}

// ---------- Corner Stone Quoins along Exposed Convex Corners (Calle Alta / Caridad / Aduana) ----------
function buildCornerQuoins(s, ctx, partIdx, part, st, yFrom, yTo) {
  if (!st.hasQuoins || yTo - yFrom < 2.2) return;
  const { o } = part;
  const quoinStep = st.hero ? 2.2 : (ctx.tier === 2 ? 3.4 : (ctx.tier === 1 ? 2.8 : 2.3));
  const quoinH = 0.78;
  let placedCorners = 0;
  const maxCorners = st.hero ? 5 : (ctx.tier === 2 ? 2 : (ctx.tier === 1 ? 3 : 4));

  for (let i = 0; i < o.length && placedCorners < maxCorners; i++) {
    const prevIdx = (i - 1 + o.length) % o.length;
    if (st.hero === "asilo_caridad" && (ctx.sharedAsiloEdges.has(prevIdx) || ctx.sharedAsiloEdges.has(i))) continue;
    const prev = o[prevIdx], cur = o[i], next = o[(i + 1) % o.length];
    const e1x = cur[0] - prev[0], e1y = cur[1] - prev[1], l1 = hypot(e1x, e1y);
    const e2x = next[0] - cur[0], e2y = next[1] - cur[1], l2 = hypot(e2x, e2y);
    if (l1 < 3.2 || l2 < 3.2) continue;
    const u1x = e1x / l1, u1y = e1y / l1, u2x = e2x / l2, u2y = e2y / l2;
    const turn = u1x * u2y - u1y * u2x;
    if (turn < 0.45) continue; // only crisp convex corners
    const nx = (u1y + u2y) * 0.5, ny = (-u1x - u2x) * 0.5;
    if (ctx.occAt(partIdx, cur[0] + nx * 0.6, cur[1] + ny * 0.6) > yFrom + 1.0) continue;

    // Only emphasize corners touching at least one road edge or main landmark corner
    if (!part.roadSet.has(prevIdx) && !part.roadSet.has(i) && !st.hero) continue;

    placedCorners++;
    let toggle = 0;
    for (let y = yFrom + 0.35; y + quoinH < yTo - 0.55; y += quoinStep) {
      const len1 = toggle % 2 === 0 ? 0.62 : 0.36;
      const len2 = toggle % 2 === 0 ? 0.36 : 0.62;
      const q1a = [cur[0] - u1x * len1, cur[1] - u1y * len1];
      const q2b = [cur[0] + u2x * len2, cur[1] + u2y * len2];
      edgeBox(s, st.trim, q1a, cur, y, y + quoinH, 0.0, 0.22);
      edgeBox(s, st.trim, cur, q2b, y, y + quoinH, 0.0, 0.22);
      toggle++;
    }
  }
}

// ---------- BESPOKE HERO 1: Aduana de la Agencia Tributaria de Santander (hist_bib_alta_41) ----------
function buildAduanaHero(s, ctx, st) {
  for (let pi = 0; pi < ctx.parts.length; pi++) {
    const part = ctx.parts[pi];
    const { o, top, roadSet, centroid: c, area, star, bb } = part;
    const isMain = pi === 0;
    const plinthH = isMain ? 4.35 : 3.6;

    // Watertight dressed sandstone ashlar base + upper classical sandstone walls + lid
    rawWalls(s, st.plinth, o, ctx.sk, plinthH);
    rawWalls(s, st.wall, o, plinthH, top);
    lid(s, st.roof, o, top);

    buildCornerQuoins(s, ctx, pi, part, st, plinthH, top - 0.5);

    // Every exposed exterior face >= 5 m on the Aduana gets classical rustication, arches & deep cornice!
    for (let i = 0; i < o.length; i++) {
      const p = o[i], q = o[(i + 1) % o.length];
      const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
      if (len < 2.2) continue;
      const ux = dx / len, uy = dy / len;
      const isPrincipal = roadSet.has(i) || len >= 10.0;

      // Ground-floor classical water-table plinth ledge + rusticated ashlar horizontal courses
      edgeBox(s, st.trim, p, q, 0.0, 0.45, 0.0, 0.28);
      if (isPrincipal) {
        for (const ry of [1.15, 2.05, 2.95]) {
          edgeBox(s, st.frame, p, q, ry, ry + 0.16, 0.0, 0.20, { ends: false });
        }
      }
      // Classical belt entablature above rusticated base
      edgeBox(s, st.trim, p, q, plinthH - 0.22, plinthH + 0.24, 0.0, 0.42);
      // Deep classical modillioned cornice crowning the customs house (+0.62 m overhang!)
      edgeBox(s, st.trim, p, q, top - 0.55, top - 0.22, 0.0, 0.40);
      edgeBox(s, st.trim, p, q, top - 0.24, top + 0.18, 0.0, 0.62);

      // Rhythmic stone modillion brackets under cornice on principal facades
      if (isPrincipal && len >= 7.0) {
        const mods = min(8, max(3, floor(len / 2.4)));
        for (let k = 0; k < mods; k++) {
          const mx = mix(0.65, len - 0.65, k / max(1, mods - 1));
          const [ma, mb] = subEdge(p, ux, uy, mx - 0.16, mx + 0.16);
          edgeBox(s, st.trim, ma, mb, top - 0.52, top - 0.24, 0.36, 0.58, { back: true, top: false });
        }
      }

      if (!isPrincipal || len < 4.5) continue;

      // Classical bay cadence: tall arched ground windows + upper framed windows + fluted pilasters
      const spacing = isMain ? 3.8 : 3.5;
      const bays = max(1, floor((len - 1.2) / spacing));
      const step = (len - 1.0) / bays;
      const centerBay = floor(bays / 2);
      const hasPediment = isMain && len >= 9.0;

      // Projecting pedimented central bay (avant-corps + triangular stone pediment + gilt escutcheon!)
      if (hasPediment) {
        const pedW = min(len * 0.46, max(5.6, step * (bays >= 5 ? 2.4 : 1.5)));
        const cMid = len * 0.5;
        const [pa, pb] = subEdge(p, ux, uy, cMid - pedW * 0.5, cMid + pedW * 0.5);
        // Projecting classical avant-corps pilasters framing central bay
        const [la, lb] = subEdge(p, ux, uy, cMid - pedW * 0.5, cMid - pedW * 0.5 + 0.55);
        const [ra, rb] = subEdge(p, ux, uy, cMid + pedW * 0.5 - 0.55, cMid + pedW * 0.5);
        edgeBox(s, st.trim, la, lb, 0.0, top - 0.24, 0.0, 0.46);
        edgeBox(s, st.trim, ra, rb, 0.0, top - 0.24, 0.0, 0.46);
        // Monumental triangular sandstone pediment rising cleanly above the cornice!
        edgePediment(s, st.wall, st.trim, pa, pb, top + 0.16, min(2.35, pedW * 0.26), 0.0, 0.46);
        // Central gilt customs shield / medallion inside pediment tympanum
        const [ga, gb] = subEdge(p, ux, uy, cMid - 0.48, cMid + 0.48);
        edgeBox(s, M.gilt, ga, gb, top + 0.52, top + 1.32, 0.46, 0.68);
      }

      // Classical pilasters between bays
      for (let k = 0; k <= bays; k++) {
        const px = 0.5 + k * step;
        const [pa, pb] = subEdge(p, ux, uy, max(0.1, px - 0.24), min(len - 0.1, px + 0.24));
        edgeBox(s, st.trim, pa, pb, plinthH + 0.24, top - 0.55, 0.0, 0.30, { top: false, bot: false });
      }

      // Tall arched ground windows & upper customs hall windows
      for (let k = 0; k < bays; k++) {
        const cm = 0.5 + (k + 0.5) * step;
        const ww = min(1.85, step - 1.15);
        if (ww < 0.7) continue;

        if (k === centerBay && len >= 9.0 && roadSet.has(i)) {
          // Grand recessed arched customs portal with dark hardwood doors & glazed arched fanlight
          const [da, db] = subEdge(p, ux, uy, cm - ww * 0.55, cm + ww * 0.55);
          edgeBox(s, M.woodDoor, da, db, 0.0, 2.55, 0.0, 0.16, { top: false, bot: false });
          edgeArchedWindow(s, st.trim, st.glass, p, ux, uy, cm, ww * 1.05, 2.65, plinthH - 0.45);
        } else {
          // Tall arched ground-floor window with classical stone sill apron
          edgeArchedWindow(s, st.trim, st.glass, p, ux, uy, cm, ww, 1.05, plinthH - 0.45, { withApron: true });
        }

        // Upper piano-nobile classical window on main pavilion (or mezzanine clerestory on wings)
        if (isMain) {
          const [ua, ub] = subEdge(p, ux, uy, cm - ww * 0.46, cm + ww * 0.46);
          const [ha, hb] = subEdge(p, ux, uy, cm - ww * 0.58, cm + ww * 0.58);
          edgeBox(s, st.trim, ha, hb, plinthH + 0.78, plinthH + 1.00, 0.0, 0.32);
          edgeGlass(s, st.glass, ua, ub, plinthH + 1.02, top - 1.25, 0.18);
          edgeBox(s, st.trim, ha, hb, top - 1.22, top - 0.96, 0.0, 0.36);
        } else {
          const [ua, ub] = subEdge(p, ux, uy, cm - ww * 0.45, cm + ww * 0.45);
          edgeGlass(s, st.glass, ua, ub, plinthH + 0.65, top - 0.85, 0.18);
        }
      }
    }

    // Roof balustrade parapet + dark slate hip roof & central glazed skylight lantern!
    for (let i = 0; i < o.length; i++) {
      const p = o[i], q = o[(i + 1) % o.length];
      if (hypot(q[0] - p[0], q[1] - p[1]) < 1.5) continue;
      edgeBox(s, st.trim, p, q, top + 0.18, top + (isMain ? 0.92 : 0.68), 0.0, 0.28);
    }

    if (isMain) {
      if (star) {
        hipRoof(s, st.roof, o, c, top + 0.20, top + 2.45, 0.50);
      } else {
        pitchedEavesSkirt(s, st.roof, ctx, pi, o, top + 0.20, 1.85, 2.2);
      }
      // Classical central skylight lantern perched safely at pole of inaccessibility
      const pole = poleOf(o, bb);
      if (pole.r >= 3.2) {
        const ang = dominantAngle(o);
        const lw = min(7.2, pole.r * 1.1), ld = min(4.6, pole.r * 0.78);
        rotBox(s, st.trim, pole.x, pole.y, lw, ld, top + 0.2, top + 2.85, ang, { roof: st.roof });
        rotBox(s, st.glass, pole.x, pole.y, lw + 0.38, ld - 0.7, top + 1.1, top + 2.45, ang);
        rotBox(s, st.glass, pole.x, pole.y, lw - 0.7, ld + 0.38, top + 1.1, top + 2.45, ang);
        rotBox(s, st.roof, pole.x, pole.y, lw + 0.5, ld + 0.5, top + 2.75, top + 3.25, ang);
      }
    } else if (star && area >= 25) {
      hipRoof(s, st.roof, o, c, top + 0.18, top + 1.45, 0.48);
    }
  }
}

// ---------- BESPOKE HERO 2: La Caridad de Santander (03) & Asilo de La Caridad (08) ----------
function buildCaridadHero(s, ctx, st) {
  const isAsilo = st.hero === "asilo_caridad";

  for (let pi = 0; pi < ctx.parts.length; pi++) {
    const part = ctx.parts[pi];
    const { o, top, roadSet, bb } = part;
    const plinthH = 4.4;

    // Monumental dressed sandstone ashlar base + heritage red brick shaft + roof lid
    culledWalls(s, ctx, pi, st.plinth, o, ctx.sk, plinthH);
    culledWalls(s, ctx, pi, st.wall, o, plinthH, top);
    lid(s, st.roof, o, top);

    buildCornerQuoins(s, ctx, pi, part, st, plinthH, top - 0.55);

    // Track the longest principal road-facing edge on the tall 24.5 m chapel/main wing for central pediment & espadaña!
    let mainEdge = null;
    if (!isAsilo && pi === 0) {
      for (const ei of roadSet) {
        const p = o[ei], q = o[(ei + 1) % o.length], len = hypot(q[0] - p[0], q[1] - p[1]);
        if (ctx.edgeOcc(pi, p, q).minOcc >= top - 2.0) continue;
        if (!mainEdge || len > mainEdge.len) mainEdge = { ei, p, q, len };
      }
    }

    for (let i = 0; i < o.length; i++) {
      // On Asilo (08), skip projecting trim on edges strictly coplanar with La Caridad (03) to guarantee 0 z-fighting!
      if (isAsilo && ctx.sharedAsiloEdges.has(i)) continue;

      const p = o[i], q = o[(i + 1) % o.length];
      const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
      if (len < 2.2) continue;
      const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
      // Asilo edges buried inside, or facing straight into, La Caridad's taller mass stay plain (zero piercing trim)
      if (isAsilo) {
        const emx = (p[0] + q[0]) * 0.5, emy = (p[1] + q[1]) * 0.5;
        if (ctx.foreignAt(emx - nx * 0.3, emy - ny * 0.3) || ctx.foreignAt(emx + nx * 0.9, emy + ny * 0.9)) continue;
      }
      const { minOcc } = ctx.edgeOcc(pi, p, q);
      if (minOcc >= top - 1.0) continue;

      const isRoad = roadSet.has(i);
      const isCourtyard = isAsilo && !ctx.sharedAsiloEdges.has(i);

      // Dressed sandstone plinth cornice + monumental modillioned top eaves cornice
      if (minOcc < plinthH - 0.5) {
        edgeBox(s, st.trim, p, q, plinthH - 0.22, plinthH + 0.24, 0.0, 0.38);
      }
      edgeBox(s, st.trim, p, q, top - 0.48, top + 0.16, 0.0, 0.56);

      if (len < 3.4) continue;

      // Ground-floor arched stone windows / cloister arcade on exposed ground edges
      const startY = max(plinthH + 0.45, minOcc > 0.5 ? minOcc + 1.4 : 0);
      const maxY = top - 0.85;
      const floors = [];
      for (let y = startY; y + 2.2 <= maxY + 0.3; y += st.floorH) floors.push(y);

      const spacing = (isRoad || isCourtyard) ? (ctx.tier === 2 ? (pi === 2 ? 6.2 : 5.4) : 4.4) : 6.4;
      const bays = max(1, floor((len - 1.2) / spacing));
      const step = (len - 1.0) / bays;

      // Dressed sandstone horizontal stringcourses separating principal tiers
      for (let fi = 0; fi < floors.length; fi++) {
        const y = floors[fi];
        if (fi === 0 || fi === floors.length - 1) {
          edgeBox(s, st.trim, p, q, y - 0.20, y + 0.06, 0.0, 0.30);
        }
      }

      // Vertical dressed sandstone pilasters along major historic facades
      if ((isRoad || isCourtyard) && len >= 10.0) {
        const pilStep = bays >= 4 ? 2 : 1;
        for (let k = 0; k <= bays; k += pilStep) {
          const px = 0.5 + k * step;
          const [pa, pb] = subEdge(p, ux, uy, max(0.1, px - 0.22), min(len - 0.1, px + 0.22));
          edgeBox(s, st.trim, pa, pb, startY - 0.2, top - 0.48, 0.0, 0.28, { top: false, bot: false });
        }
      }

      // Ground-floor cloister / institutional arched bays (above uphill ground cleanly!)
      if (minOcc < plinthH - 0.8 && (isRoad || isCourtyard)) {
        const gfMinY = max(0.95, ctx.uphill * 0.45 + 0.55);
        for (let k = 0; k < bays; k++) {
          const cm = 0.5 + (k + 0.5) * step;
          if (ctx.occAt(pi, p[0] + ux * cm + nx * 0.55, p[1] + uy * cm + ny * 0.55) > 1.5) continue;
          const ww = min(1.65, step * 0.46);
          if (k === floor(bays / 2) && isRoad && len >= 10 && pi === 0) {
            // Monumental arched institutional portal with timber double doors + fanlight
            const [da, db] = subEdge(p, ux, uy, cm - ww * 0.62, cm + ww * 0.62);
            edgeBox(s, M.woodDoor, da, db, 0.0, 2.75, 0.0, 0.16, { top: false, bot: false });
            edgeArchedWindow(s, st.trim, st.glass, p, ux, uy, cm, ww * 1.15, 2.80, plinthH - 0.35);
          } else if (plinthH - 0.45 - gfMinY >= 1.2) {
            edgeArchedWindow(s, st.trim, st.glass, p, ux, uy, cm, ww, gfMinY, plinthH - 0.45);
          }
        }
      }

      // Upper floor arched chapel & gallery windows!
      for (let k = 0; k < bays; k++) {
        const cm = 0.5 + (k + 0.5) * step;
        const lOcc = ctx.occAt(pi, p[0] + ux * cm + nx * 0.55, p[1] + uy * cm + ny * 0.55);
        const ww = min(1.55, step * 0.44);
        const [wa, wb] = subEdge(p, ux, uy, cm - ww * 0.5, cm + ww * 0.5);
        for (let fi = 0; fi < floors.length; fi++) {
          const y = floors[fi];
          if (lOcc > 0.5 && y < lOcc + 1.3) continue;
          const wy1 = min(y + 2.32, top - 0.72);
          if (wy1 - (y + 0.32) < 0.9) continue;
          // Principal piano-nobile & top gallery floors receive full 3D arched stone chapel hoods!
          if ((isRoad || isCourtyard) && (fi === 0 || (pi === 0 && fi === floors.length - 1))) {
            edgeArchedWindow(s, st.trim, st.glass, p, ux, uy, cm, ww, y + 0.28, wy1);
          } else if (isRoad || isCourtyard || fi % 2 === 0) {
            // Tall gallery glass (plus crisp sandstone sill on main building/top gallery)
            if (fi === floors.length - 1 || !ctx.tier) edgeBox(s, st.trim, wa, wb, y + 0.14, y + 0.32, 0.0, 0.26);
            edgeGlass(s, st.glass, wa, wb, y + 0.36, wy1, 0.18);
          }
        }
      }

      // Monumental central sandstone pediment + bell-gable (espadaña) on principal chapel front!
      if (mainEdge && i === mainEdge.ei && len >= 9.0) {
        const pedW = min(len * 0.58, 9.6);
        const cMid = len * 0.5;
        const [pa, pb] = subEdge(p, ux, uy, cMid - pedW * 0.5, cMid + pedW * 0.5);
        edgePediment(s, st.accentWall, st.trim, pa, pb, top + 0.16, min(3.1, pedW * 0.30), 0.0, 0.52);
        // Sculpted Cantabrian stone bell-gable (espadaña) crowning the pediment apex!
        const [ea, eb] = subEdge(p, ux, uy, cMid - 1.35, cMid + 1.35);
        const eBase = top + min(3.1, pedW * 0.30) + 0.15;
        edgeBox(s, st.trim, ea, eb, eBase - 0.35, eBase + 2.35, 0.08, 0.52);
        // Recessed arched bell opening + stone cross atop espadaña
        const [ba, bb] = subEdge(p, ux, uy, cMid - 0.52, cMid + 0.52);
        edgeBox(s, M.anthracite, ba, bb, eBase + 0.35, eBase + 1.75, 0.42, 0.62);
        const [ca, cb] = subEdge(p, ux, uy, cMid - 0.16, cMid + 0.16);
        const [xa, xb] = subEdge(p, ux, uy, cMid - 0.62, cMid + 0.62);
        edgeBox(s, M.gilt, ca, cb, eBase + 2.35, eBase + 3.85, 0.18, 0.42);
        edgeBox(s, M.gilt, xa, xb, eBase + 3.12, eBase + 3.38, 0.18, 0.42);
      }
    }

    // Concave-safe pitched terracotta & slate roof treatment + brick chimneys!
    if (part.star && part.area >= 35) {
      hipRoof(s, pi === 0 ? st.altRoof : st.roof, o, part.centroid, top + 0.16, top + 2.8, 0.52);
    } else {
      pitchedEavesSkirt(s, pi === 0 ? st.altRoof : st.roof, ctx, pi, o, top + 0.16, 1.95, 2.1);
      // Interior hipped ridge pavilion safely anchored at pole of inaccessibility (never inside La Caridad for 08)
      const pole = poleOf(o, bb);
      if (pole.r >= 3.2 && !(isAsilo && ctx.foreignAt(pole.x, pole.y))) {
        const ang = dominantAngle(o);
        const rw = min(11.0, pole.r * 1.45), rd = min(7.2, pole.r * 1.15);
        rotBox(s, st.trim, pole.x, pole.y, rw, rd, top, top + 1.55, ang, { roof: pi === 0 ? st.altRoof : st.roof });
        // Octagonal slate cupola crowning the main 24.5 m chapel wing
        if (!isAsilo && pi === 0) {
          turned(s, st.trim, pole.x, pole.y, [[top + 1.5, 2.4], [top + 4.0, 2.4]], 8, { cap: true, base: false });
          turned(s, st.altRoof, pole.x, pole.y, [[top + 3.95, 2.65], [top + 5.8, 1.5], [top + 7.2, 0.12]], 8, { cap: true, base: false });
          turned(s, M.gilt, pole.x, pole.y, [[top + 7.1, 0.16], [top + 8.3, 0.05]], 6, { cap: true, base: false });
        } else {
          addChimney(s, st.wall, st.trim, pole.x, pole.y, top + 1.55, 1.9, 0.95, ang);
        }
      }
    }
  }
}

// ---------- BESPOKE HEROES 3/4/5: Friologic, Vodafone Ono & Industrial Heritage ----------
function buildSpecialtyPavilion(s, ctx, st) {
  const part = ctx.parts[0];
  const { o, top, roadSet, bb } = part;
  const plinthH = st.hero === "friologic" ? 2.4 : (st.hero === "vodafone" ? 3.8 : 4.2);

  rawWalls(s, st.plinth, o, ctx.sk, plinthH);
  rawWalls(s, st.wall, o, plinthH, top);
  lid(s, st.roof, o, top);

  if (st.hasQuoins) buildCornerQuoins(s, ctx, 0, part, st, plinthH, top - 0.5);

  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 2.2) continue;
    const ux = dx / len, uy = dy / len;
    const isRoad = roadSet.has(i);

    // Base plinth ledge & crowning parapet fascia
    edgeBox(s, st.trim, p, q, plinthH - 0.18, plinthH + 0.18, 0.0, 0.30);
    edgeBox(s, st.hero === "friologic" ? st.frame : st.trim, p, q, top - 0.55, top + 0.18, 0.0, 0.42);
    edgeBox(s, st.trim, p, q, top + 0.18, top + 0.78, 0.0, 0.26);

    if (len < 4.5) continue;

    if (st.hero === "friologic") {
      // Maritime cold-storage facility: rhythmic vertical steel ribs, navy fascia, clerestory glass & port loading bays
      const spacing = isRoad ? 4.4 : 6.0;
      const bays = max(1, floor((len - 1.2) / spacing));
      const step = (len - 1.0) / bays;
      // Mid-height maritime navy architectural band + loading platform curb
      edgeBox(s, st.frame, p, q, plinthH + 1.1, plinthH + 1.42, 0.0, 0.24);
      if (isRoad) edgeBox(s, st.plinth, p, q, 0.0, 0.55, 0.0, 0.42);
      for (let k = 0; k <= bays; k++) {
        const px = 0.5 + k * step;
        const [pa, pb] = subEdge(p, ux, uy, max(0, px - 0.22), min(len, px + 0.22));
        edgeBox(s, st.metal, pa, pb, ctx.sk, top - 0.55, 0.0, 0.32, { top: false, bot: false });
      }
      for (let k = 0; k < bays; k++) {
        const m0 = 0.5 + k * step + 0.35, m1 = 0.5 + (k + 1) * step - 0.35;
        if (m1 - m0 < 1.2) continue;
        const [ga, gb] = subEdge(p, ux, uy, m0, m1);
        edgeBox(s, st.metal, ga, gb, top - 2.38, top - 2.22, 0.0, 0.24);
        edgeGlass(s, st.glass, ga, gb, top - 2.20, top - 0.85, 0.18);
        if (isRoad) {
          // Port loading dock bay door + cantilevered navy/white steel canopy (+1.12 m)
          edgeBox(s, st.metal, ga, gb, 0.55, 3.45, 0.0, 0.18, { top: false, bot: false });
          edgeBox(s, st.frame, ga, gb, 3.55, 3.98, 0.0, 1.12);
          edgeBox(s, st.trim, ga, gb, 3.96, 4.14, 0.0, 1.16);
        } else if (len >= 20 && k % 2 === 0) {
          edgeBox(s, st.metal, ga, gb, 0.4, 2.8, 0.0, 0.16, { top: false, bot: false });
        }
      }
    } else if (st.hero === "vodafone") {
      // Crisp contemporary corner technical/commercial pavilion with curtain-wall mullions, brise-soleil & portal canopy
      const spacing = 3.2;
      const bays = max(1, floor((len - 1.0) / spacing));
      const step = (len - 0.8) / bays;
      for (let k = 0; k <= bays; k++) {
        const px = 0.4 + k * step;
        const [pa, pb] = subEdge(p, ux, uy, max(0, px - 0.22), min(len, px + 0.22));
        edgeBox(s, st.metal, pa, pb, ctx.sk, top - 0.55, 0.0, 0.36, { top: false, bot: false });
      }
      // Horizontal aluminum brise-soleil sunshade blades across upper stories
      for (const ly of [plinthH + 0.4, plinthH + 2.0, plinthH + 3.4, plinthH + 4.9, top - 0.95]) {
        if (ly < top - 0.6) edgeBox(s, st.trim, p, q, ly, ly + 0.22, 0.0, 0.46);
      }
      for (let k = 0; k < bays; k++) {
        const m0 = 0.4 + k * step + 0.28, m1 = 0.4 + (k + 1) * step - 0.28;
        if (m1 - m0 < 0.85) continue;
        const [ga, gb] = subEdge(p, ux, uy, m0, m1);
        if (isRoad) {
          edgeBox(s, st.metal, ga, gb, 0.0, 0.34, 0.0, 0.24);
          edgeGlass(s, st.shopGlass, ga, gb, 0.36, plinthH - 0.35, 0.18);
        } else {
          edgeGlass(s, st.glass, ga, gb, 0.95, plinthH - 0.45, 0.18);
        }
        edgeGlass(s, st.glass, ga, gb, plinthH + 0.68, plinthH + 3.25, 0.18);
        edgeGlass(s, st.glass, ga, gb, plinthH + 3.68, top - 1.05, 0.18);
        if (isRoad && (k === floor(bays / 2) || k === floor(bays / 2) - 1) && len >= 14) {
          edgeBox(s, st.metal, ga, gb, plinthH - 0.44, plinthH - 0.04, 0.0, 1.08);
          edgeBox(s, st.trim, ga, gb, plinthH - 0.06, plinthH + 0.12, 0.0, 1.12);
        }
      }
    } else {
      // Historic industrial/railway brick-and-stone hall (w45748164)
      const spacing = isRoad ? 5.0 : 6.4;
      const bays = max(1, floor((len - 1.6) / spacing));
      const step = (len - 1.2) / bays;
      edgeBox(s, st.trim, p, q, plinthH + 3.55, plinthH + 3.85, 0.0, 0.32);
      for (let k = 0; k <= bays; k++) {
        const px = 0.6 + k * step;
        const [pa, pb] = subEdge(p, ux, uy, max(0.1, px - 0.28), min(len - 0.1, px + 0.28));
        edgeBox(s, st.trim, pa, pb, plinthH, top - 0.55, 0.0, 0.34, { top: false, bot: false });
      }
      for (let k = 0; k < bays; k++) {
        const cm = 0.6 + (k + 0.5) * step;
        const ww = min(2.3, step - 1.2);
        if (ww < 0.9) continue;
        // Tall arched industrial-heritage windows on main level + upper clerestory
        edgeArchedWindow(s, st.trim, st.glass, p, ux, uy, cm, ww, plinthH + 0.65, plinthH + 3.25);
        const [ua, ub] = subEdge(p, ux, uy, cm - ww * 0.46, cm + ww * 0.46);
        edgeGlass(s, st.glass, ua, ub, plinthH + 4.15, top - 1.05, 0.18);
      }
    }
  }

  // Rooftop architectural monitor / skylight clerestory safely inside pole of inaccessibility
  const pole = poleOf(o, bb);
  if (pole.r >= 4.0) {
    const ang = dominantAngle(o);
    if (st.hero === "industrial_heritage") {
      pitchedEavesSkirt(s, st.roof, ctx, 0, o, top + 0.18, 1.85, 2.4);
      // Twin heritage clerestory skylight monitors
      for (const off of [-pole.r * 0.35, pole.r * 0.35]) {
        const cx = pole.x - sin(ang) * off, cy = pole.y + cos(ang) * off;
        if (!pip(cx, cy, o, bb)) continue;
        const mw = min(18, pole.r * 1.1), md = min(4.8, pole.r * 0.34);
        rotBox(s, st.trim, cx, cy, mw, md, top, top + 2.35, ang, { roof: st.roof });
        rotBox(s, st.glass, cx, cy, mw - 0.8, md + 0.38, top + 0.45, top + 1.95, ang);
      }
    } else if (st.hero === "friologic") {
      // Three maritime refrigeration/HVAC rooftop penthouses with slatted louver faces along long plant roof
      for (const frac of [-0.55, 0.0, 0.55]) {
        const cx = pole.x + cos(ang) * (pole.r * frac * 0.65), cy = pole.y + sin(ang) * (pole.r * frac * 0.65);
        if (!pip(cx, cy, o, bb)) continue;
        const mw = min(10.5, pole.r * 0.62), md = min(6.2, pole.r * 0.42);
        rotBox(s, st.trim, cx, cy, mw, md, top, top + 1.85, ang, { roof: M.flatRoof });
        rotBox(s, st.metal, cx, cy, mw + 0.36, md - 0.9, top + 0.35, top + 1.45, ang);
        rotBox(s, st.frame, cx, cy, mw + 0.42, md + 0.42, top + 1.75, top + 2.02, ang);
      }
    } else {
      rotBox(s, st.trim, pole.x, pole.y, min(9.5, pole.r * 1.05), min(6.0, pole.r * 0.78), top, top + 2.4, ang, { roof: M.flatRoof });
      rotBox(s, st.glass, pole.x, pole.y, min(9.5, pole.r * 1.05) + 0.36, min(6.0, pole.r * 0.78) - 0.8, top + 0.4, top + 1.85, ang);
      rotBox(s, st.metal, pole.x, pole.y, min(9.5, pole.r * 1.05) - 0.8, min(6.0, pole.r * 0.78) + 0.36, top + 0.4, top + 1.85, ang);
      // Rooftop comms louver screen + slender antenna mast
      rotBox(s, st.metal, pole.x, pole.y, 2.2, 2.2, top + 2.4, top + 3.6, ang, { roof: st.trim });
      rotBox(s, M.zinc, pole.x, pole.y, 0.28, 0.28, top + 3.6, top + 6.4, ang);
    }
  }
}

// ---------- Ground-Floor Commercial, Arcade (Pesquero) & Hillside Retaining Base ----------
function buildGroundLevel(s, ctx, partIdx, part, st) {
  const { o, top, roadSet } = part;
  const gfH = min(st.gfH, top - 1.2);
  if (gfH < 2.8) return;

  // Steep Calle Alta / Atalaya slopes (uphill > 2.2 m): avoid low hanging shop awnings that could
  // clip into rising uphill sidewalks — present a dignified rusticated ashlar base & arched mezzanine bays!
  const steepSlope = ctx.uphill > 2.2;
  const isPesquero = st.archetype === "pesquero";

  for (const ei of roadSet) {
    const p = o[ei], q = o[(ei + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 2.2) continue;
    const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
    const { minOcc } = ctx.edgeOcc(partIdx, p, q);
    if (minOcc >= gfH - 0.5) continue;

    // Ground-floor entablature / stone cornice separating commercial plinth from upper floors
    edgeBox(s, st.trim, p, q, gfH - 0.22, gfH + 0.20, 0.0, isPesquero ? 0.46 : 0.36);

    const baySpacing = isPesquero ? 4.4 : (ctx.extreme ? 5.8 : (ctx.tier === 2 ? 5.1 : (ctx.tier === 1 ? 4.5 : 3.9)));
    const count = max(1, floor((len - 0.6) / baySpacing));
    const step = (len - 0.4) / count;
    const hasPortal = !steepSlope && len >= 10.5 && count >= 3;
    const portalBay = hasPortal ? floor(count * 0.5) : -1;

    // Stone / granite piers anchoring cleanly down to `ctx.sk` (zero floating!)
    const pierDepth = isPesquero ? 0.44 : 0.32;
    const skipEdgePiers = ctx.extreme && count === 1 && len < 3.6;
    for (let k = 0; k <= count; k++) {
      if (skipEdgePiers && (k === 0 || k === count)) continue;
      const x = 0.2 + k * step;
      if (ctx.occAt(partIdx, p[0] + ux * x + nx * 0.55, p[1] + uy * x + ny * 0.55) > 1.2) continue;
      const pw = (k === 0 || k === count) ? 0.34 : (isPesquero ? 0.30 : 0.25);
      const [pa, pb] = subEdge(p, ux, uy, max(0, x - pw), min(len, x + pw));
      edgeBox(s, isPesquero ? st.trim : st.plinth, pa, pb, ctx.sk, gfH - 0.22, 0.0, pierDepth, { top: false, bot: false });
    }

    // Sheltered maritime arcade header beam on Barrio Pesquero blocks
    if (isPesquero && len >= 4.0) {
      edgeBox(s, st.trim, p, q, gfH - 0.72, gfH - 0.22, 0.0, pierDepth);
    }

    for (let k = 0; k < count; k++) {
      const m0 = 0.2 + k * step + 0.34, m1 = 0.2 + (k + 1) * step - 0.34;
      if (m1 - m0 < 1.05) continue;
      const cm = (m0 + m1) * 0.5;
      if (ctx.occAt(partIdx, p[0] + ux * cm + nx * 0.55, p[1] + uy * cm + ny * 0.55) > 1.2) continue;
      const [ba, bb] = subEdge(p, ux, uy, m0, m1);

      if (steepSlope) {
        // Steep hillside retaining base: crisp stone sill + recessed high ground/entresuelo glazing cleanly above grade
        const sillY = min(gfH - 1.65, max(0.85, ctx.uphill * 0.38));
        edgeBox(s, st.trim, ba, bb, sillY - 0.20, sillY, 0.0, 0.26);
        edgeBox(s, st.metal, ba, bb, gfH - 0.56, gfH - 0.24, 0.0, 0.26);
        if (gfH - 0.58 - (sillY + 0.04) >= 0.75) {
          edgeGlass(s, st.shopGlass, ba, bb, sillY + 0.04, gfH - 0.58, 0.18);
        }
        continue;
      }

      if (k === portalBay) {
        // Recessed residential apartment portal with dressed stone jambs, hardwood doors & transom glazing
        const pw = min(2.35, m1 - m0 - 0.3);
        const [da, db] = subEdge(p, ux, uy, cm - pw * 0.5, cm + pw * 0.5);
        const [la, lb] = subEdge(p, ux, uy, cm - pw * 0.5 - 0.26, cm - pw * 0.5);
        const [ra, rb] = subEdge(p, ux, uy, cm + pw * 0.5, cm + pw * 0.5 + 0.26);
        const [ta, tb] = subEdge(p, ux, uy, cm - pw * 0.5 - 0.32, cm + pw * 0.5 + 0.32);
        edgeBox(s, st.trim, la, lb, 0.0, gfH - 0.22, 0.0, 0.38);
        edgeBox(s, st.trim, ra, rb, 0.0, gfH - 0.22, 0.0, 0.38);
        edgeBox(s, st.trim, ta, tb, gfH - 0.64, gfH - 0.22, 0.0, 0.44);
        edgeBox(s, M.woodDoor, da, db, 0.0, 2.55, 0.0, 0.16, { top: false, bot: false });
        edgeGlass(s, st.glass, da, db, 2.65, gfH - 0.68, 0.18);
      } else {
        // Active street-level shop / café / tavern frontage
        const headBot = isPesquero ? gfH - 0.74 : gfH - 0.64;
        edgeBox(s, st.metal, ba, bb, 0.0, 0.42, 0.0, 0.26);
        if (!isPesquero) edgeBox(s, st.metal, ba, bb, headBot, gfH - 0.24, 0.0, 0.28);
        edgeGlass(s, st.shopGlass, ba, bb, 0.44, headBot - 0.04, 0.18);

        // 3D sloped awnings (+0.90 m) on clean open street fronts (len >= 3.2 m so zero awkward alley protrusion!)
        const bayHash = hash(ctx.m.id, `awn-${partIdx}-${ei}-${k}`);
        const awnProb = isPesquero ? 0.80 : (ctx.tier === 2 ? 0.55 : 0.72);
        if (len >= 3.2 && bayHash < awnProb) {
          const pal = isPesquero ? MARITIME_AWNINGS : AWNINGS;
          const awnColor = bayHash < 0.40 ? st.awning : pick(pal, bayHash);
          edgeAwning(s, awnColor, M.anthracite, ba, bb, headBot + 0.16, headBot - 0.42, headBot - 0.20, 0.90);
        }
      }
    }
  }
}

// ---------- Upper Road-Facing Facades by Santander Neighborhood Archetype ----------
function buildRoadUpperFacade(s, ctx, partIdx, part, st) {
  const { o, top, roadSet } = part;
  const gfH = min(st.gfH, top - 1.2);
  if (top < 9.5) return;

  for (const ei of roadSet) {
    const p = o[ei], q = o[(ei + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < (ctx.extreme ? 2.8 : 2.2)) continue;
    const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
    const { minOcc } = ctx.edgeOcc(partIdx, p, q);
    if (minOcc >= top - 1.0) continue;

    // Start cleanly above ground floor AND above any abutting lower sibling podium + its parapet!
    const startY = max(gfH + 0.35, minOcc > 0.5 ? minOcc + 1.45 : 0);
    const maxY = top - 0.65;
    if (maxY - startY < 1.8) continue;

    // Crowning cornice along every exposed road-facing facade
    edgeBox(s, st.trim, p, q, top - 0.44, top + 0.18, 0.0, st.archetype === "ridge_historic" ? 0.56 : 0.52);

    const floors = [];
    for (let y = startY; y + 2.05 <= maxY + 0.35; y += st.floorH) floors.push(y);
    if (!floors.length) continue;

    // --- Archetype 1: Industrial-Port Brick & Limestone (Entorno Biblioteca Central / Castilla-Hermida) ---
    if (st.archetype === "port_brick") {
      const baySpacing = ctx.extreme ? 5.2 : (ctx.tier === 2 ? 4.8 : (ctx.tier === 1 ? 4.2 : 3.8));
      const bays = max(1, floor((len - 0.8) / baySpacing));
      const step = (len - 0.8) / bays;
      const terraceEvery = ctx.extreme ? 3 : (ctx.tier >= 1 ? 2 : (st.terraceEvery || 1));
      const gTop = top - 0.50;

      // Wide white glazed galería (+0.78 m) on center bay of wide port-brick blocks (>= 9.5 m)
      const hasCenterGal = len >= 9.5 && bays >= 3 && hash(ctx.m.id, `gal-${partIdx}-${ei}`) < 0.65;
      const galBay = hasCenterGal ? floor(bays / 2) : -1;

      for (let fi = 0; fi < floors.length; fi++) {
        const y = floors[fi];
        const hasTerrace = !hasCenterGal && len >= 4.4 && (fi % terraceEvery === 0 || fi === floors.length - 1);
        if (hasTerrace) {
          const [ta, tb] = subEdge(p, ux, uy, 0.24, len - 0.24);
          edgeBox(s, st.trim, ta, tb, y - 0.18, y + 0.10, 0.0, 0.64);
          edgeBox(s, st.metal, ta, tb, y + 0.92, y + 1.06, 0.50, 0.62, { back: true, ends: false });
          if (ctx.tier === 0) {
            edgeBox(s, st.metal, ta, tb, y + 0.44, y + 0.56, 0.52, 0.60, { back: true, ends: false });
            for (const px of [0.26, len - 0.38]) {
              const [sa, sb] = subEdge(p, ux, uy, px, min(len - 0.24, px + 0.14));
              edgeBox(s, st.metal, sa, sb, y + 0.10, y + 1.06, 0.50, 0.62, { back: true, top: false, bot: false });
            }
          }
        } else {
          // Crisp horizontal limestone / concrete floor band (+0.32 m)
          if (!ctx.extreme || fi % 2 === 0) edgeBox(s, st.trim, p, q, y - 0.16, y + 0.14, 0.0, 0.32);
        }

        for (let k = 0; k < bays; k++) {
          if (k === galBay) continue;
          const cm = 0.4 + (k + 0.5) * step;
          const lOcc = ctx.occAt(partIdx, p[0] + ux * cm + nx * 0.55, p[1] + uy * cm + ny * 0.55);
          if (lOcc > 0.5 && y < lOcc + 1.45) continue;
          const ww = min(step * 0.60, 2.15);
          const [wa, wb] = subEdge(p, ux, uy, cm - ww * 0.5, cm + ww * 0.5);
          const wy0 = hasTerrace ? y + 0.18 : y + 0.52;
          const wy1 = min(y + 2.34, top - 0.55);
          if (wy1 - wy0 > 0.6) edgeGlass(s, st.glass, wa, wb, wy0, wy1, 0.18);
          if (hasCenterGal && (fi % (ctx.tier >= 1 ? 3 : 2) === 0 || fi === floors.length - 1)) {
            edgeBox(s, st.trim, wa, wb, y - 0.14, y + 0.10, 0.0, 0.58);
            edgeBox(s, st.metal, wa, wb, y + 0.90, y + 1.04, 0.44, 0.56, { back: true, ends: false });
          }
        }
      }

      if (hasCenterGal) {
        const cm = 0.4 + (galBay + 0.5) * step;
        if (ctx.occAt(partIdx, p[0] + ux * cm + nx * 0.65, p[1] + uy * cm + ny * 0.65) <= startY + 1.0) {
          const gw = min(step * 0.72, 2.95);
          const [ga, gb] = subEdge(p, ux, uy, cm - gw * 0.5, cm + gw * 0.5);
          edgeBox(s, st.frame, ga, gb, startY - 0.12, gTop, 0.0, 0.78);
          const [gla, glb] = subEdge(p, ux, uy, cm - gw * 0.5 + 0.22, cm + gw * 0.5 - 0.22);
          for (const y of floors) {
            const wy0 = y + 0.40, wy1 = min(y + 2.34, gTop - 0.22);
            if (wy1 - wy0 > 0.6) edgeGlass(s, st.glass, gla, glb, wy0, wy1, 0.96);
          }
        }
      }
      continue;
    }

    // --- Archetype 2: Maritime Limestone & Barrio Pesquero (wide white galerías + nautical balconies) ---
    if (st.archetype === "port_maritime" || st.archetype === "pesquero") {
      const bandStep = ctx.tier >= 1 ? 2 : 1;
      for (let fi = 0; fi < floors.length; fi += bandStep) {
        edgeBox(s, st.trim, p, q, floors[fi] - 0.16, floors[fi] + 0.14, 0.0, 0.34);
      }

      if (len >= 5.2) {
        const galSpacing = ctx.tier === 2 ? 9.2 : (ctx.tier === 1 ? 7.6 : 6.4);
        const gCount = max(1, floor((len - 1.2) / galSpacing));
        const gStep = (len - 1.0) / gCount;
        const gTop = top - 0.48;

        for (let k = 0; k < gCount; k++) {
          const cm = 0.5 + (k + 0.5) * gStep;
          if (ctx.occAt(partIdx, p[0] + ux * cm + nx * 0.65, p[1] + uy * cm + ny * 0.65) > startY + 1.0) continue;
          const gw = min(gStep * 0.56, 3.1);
          const [ga, gb] = subEdge(p, ux, uy, cm - gw * 0.5, cm + gw * 0.5);
          // 3D white Santander galería (+0.78 m) + glazing at +0.96 m!
          edgeBox(s, st.frame, ga, gb, startY - 0.12, gTop, 0.0, 0.78);
          const [gla, glb] = subEdge(p, ux, uy, cm - gw * 0.5 + 0.22, cm + gw * 0.5 - 0.22);
          for (const y of floors) {
            const wy0 = y + 0.42, wy1 = min(y + 2.34, gTop - 0.22);
            if (wy1 - wy0 > 0.6) edgeGlass(s, st.glass, gla, glb, wy0, wy1, 0.96);
          }

          // Cantilevered iron balcony & marine door in the bay between galerías
          if (k + 1 < gCount && gStep - gw >= 2.1) {
            const midGap = cm + gStep * 0.5;
            const bw = min(gStep - gw - 0.5, 2.2);
            const [ba, bb] = subEdge(p, ux, uy, midGap - bw * 0.5, midGap + bw * 0.5);
            const balcEvery = ctx.tier >= 1 ? 2 : 1;
            for (let fi = 0; fi < floors.length; fi++) {
              const y = floors[fi];
              if (fi % balcEvery !== 0 && fi !== floors.length - 1) {
                edgeGlass(s, st.glass, ba, bb, y + 0.55, min(y + 2.28, gTop - 0.2), 0.18);
              } else {
                edgeBox(s, st.trim, ba, bb, y - 0.16, y + 0.10, 0.0, 0.62);
                edgeBox(s, st.metal, ba, bb, y + 0.90, y + 1.04, 0.48, 0.60, { back: true, ends: false });
                edgeBox(s, st.metal, ba, bb, y + 0.44, y + 0.56, 0.50, 0.58, { back: true, ends: false });
                edgeGlass(s, st.glass, ba, bb, y + 0.20, min(y + 2.32, gTop - 0.2), 0.18);
              }
            }
          }
        }
      } else {
        const [wa, wb] = subEdge(p, ux, uy, 0.42, len - 0.42);
        const balcEvery = ctx.tier >= 1 ? 2 : 1;
        for (let fi = 0; fi < floors.length; fi++) {
          const y = floors[fi];
          if (fi % balcEvery === 0 || fi === floors.length - 1) {
            edgeBox(s, st.trim, wa, wb, y - 0.16, y + 0.10, 0.0, 0.56);
            edgeBox(s, st.metal, wa, wb, y + 0.90, y + 1.04, 0.42, 0.54, { back: true, ends: false });
          }
          edgeGlass(s, st.glass, wa, wb, y + 0.22, min(y + 2.30, top - 0.55), 0.18);
        }
      }
      continue;
    }

    // --- Archetype 3: Calle Alta & Cuesta de la Atalaya Historic Ridge (balcones corridos + white miradores!) ---
    {
      const baySpacing = ctx.extreme ? 5.6 : (ctx.tier === 2 ? 4.8 : (ctx.tier === 1 ? 3.9 : 3.35));
      const bays = max(1, floor((len - 0.8) / baySpacing));
      const step = (len - 0.8) / bays;
      const gTop = top - 0.52;

      // Subtle limestone belt courses every 2 floors (+0.26 m) on wide/primary fronts
      if (!ctx.extreme || len >= 5.0) {
        for (let fi = 0; fi < floors.length; fi += (ctx.extreme ? 3 : 2)) {
          edgeBox(s, st.trim, p, q, floors[fi] - 0.18, floors[fi] + 0.08, 0.0, 0.26);
        }
      }

      // Traditional white miradores (+0.78 m) framing alternating bays
      const miradorMask = new Set();
      if (len >= (ctx.extreme ? 9.5 : 7.2) && bays >= 3) {
        if (bays <= 4) {
          miradorMask.add(0);
          miradorMask.add(bays - 1);
        } else {
          const mirStep = ctx.extreme ? 4 : 3;
          for (let k = 1; k < bays - 1; k += mirStep) miradorMask.add(k);
        }
      }

      // Wrought-iron balcones corridos on principal & top floors
      const corridoFloors = new Set([0, floors.length - 1]);
      if (floors.length >= 6 && !ctx.extreme) corridoFloors.add(floor(floors.length / 2));

      let runStart = -1;
      const flushRun = (r0, r1) => {
        if (r0 < 0 || r1 < r0) return;
        const m0 = 0.4 + r0 * step + 0.18, m1 = 0.4 + (r1 + 1) * step - 0.18;
        if (m1 - m0 < 1.0) return;
        const [ba, bb] = subEdge(p, ux, uy, m0, m1);
        for (let fi = 0; fi < floors.length; fi++) {
          const y = floors[fi];
          const isBalconyFloor = (len >= (ctx.extreme ? 4.0 : 2.2)) && (corridoFloors.has(fi) || (ctx.tier === 0 && fi % 2 === 0));
          if (isBalconyFloor) {
            edgeBox(s, st.trim, ba, bb, y - 0.16, y + 0.10, 0.0, 0.62);
            edgeBox(s, st.metal, ba, bb, y + 0.90, y + 1.06, 0.48, 0.60, { back: true, ends: false });
            if (ctx.tier === 0) edgeBox(s, st.metal, ba, bb, y + 0.44, y + 0.56, 0.50, 0.58, { back: true, ends: false });
          } else if (!ctx.extreme) {
            edgeBox(s, st.trim, ba, bb, y + 0.04, y + 0.22, 0.0, 0.26);
          }
        }
      };

      for (let k = 0; k < bays; k++) {
        const cm = 0.4 + (k + 0.5) * step;
        const occluded = ctx.occAt(partIdx, p[0] + ux * cm + nx * 0.60, p[1] + uy * cm + ny * 0.60) > startY + 1.0;

        if (occluded || miradorMask.has(k)) {
          flushRun(runStart, k - 1);
          runStart = -1;
          if (!occluded && miradorMask.has(k)) {
            const mw = min(step * 0.68, 2.35);
            const [ma, mb] = subEdge(p, ux, uy, cm - mw * 0.5, cm + mw * 0.5);
            if (!ctx.extreme) edgeBox(s, st.trim, ma, mb, startY - 0.22, startY + 0.04, 0.0, 0.84);
            edgeBox(s, st.frame, ma, mb, startY + 0.04, gTop - 0.12, 0.0, 0.78);
            edgeBox(s, st.trim, ma, mb, gTop - 0.12, gTop + 0.10, 0.0, 0.86);
            const [ga, gb] = subEdge(p, ux, uy, cm - mw * 0.5 + 0.20, cm + mw * 0.5 - 0.20);
            for (const y of floors) {
              const wy0 = y + 0.36, wy1 = min(y + 2.30, gTop - 0.22);
              if (wy1 - wy0 > 0.6) edgeGlass(s, st.glass, ga, gb, wy0, wy1, 0.96);
            }
          }
        } else {
          if (runStart < 0) runStart = k;
          const fw = min(step * 0.48, 1.48);
          const [fa, fb] = subEdge(p, ux, uy, cm - fw * 0.5, cm + fw * 0.5);
          for (const y of floors) {
            const wy1 = min(y + 2.28, gTop - 0.12);
            if (wy1 - (y + 0.24) > 0.6) edgeGlass(s, st.glass, fa, fb, y + 0.24, wy1, 0.18);
          }
        }
      }
      flushRun(runStart, bays - 1);
    }
  }
}

// ---------- Non-Road Exterior Facades (cleanly windowed, zero interior waste!) ----------
function buildNonRoadFacades(s, ctx, partIdx, part, st) {
  const { o, top, roadSet } = part;
  const gfH = min(st.gfH, top - 1.2);
  const minWinEdge = ctx.extreme ? 6.8 : (ctx.tier === 2 ? 5.6 : (ctx.tier === 1 ? 4.0 : 2.8));
  const minBandEdge = ctx.extreme ? 5.5 : (ctx.tier === 2 ? 4.8 : (ctx.tier === 1 ? 2.8 : 1.8));
  const winSpacing = ctx.extreme ? 6.5 : (ctx.tier === 2 ? 5.8 : (ctx.tier === 1 ? 4.4 : 3.5));

  for (let i = 0; i < o.length; i++) {
    if (roadSet.has(i)) continue;
    const p = o[i], q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minBandEdge) continue;

    const { minOcc } = ctx.edgeOcc(partIdx, p, q);
    if (minOcc >= top - 0.8) continue;

    edgeBox(s, st.trim, p, q, top - 0.36, top + 0.14, 0.0, 0.34);

    if (minOcc < gfH - 0.5 && top >= 9.5 && ctx.tier < 2) {
      edgeBox(s, st.trim, p, q, gfH - 0.16, gfH + 0.16, 0.0, 0.26);
    }

    if (len < minWinEdge || top < 9.5) continue;

    const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
    const startY = max(gfH + 0.65, minOcc > 0.5 ? minOcc + 1.45 : 0);
    const maxY = top - 0.75;
    if (maxY - startY < 1.8) continue;

    const count = max(1, floor((len - 1.2) / winSpacing));
    const step = (len - 1.2) / count;
    const w = min(1.42, step * 0.44);
    const rowStep = ctx.tier === 2 ? st.floorH * 2 : st.floorH;

    if (len >= 9.5 && top >= 18 && ctx.tier < 2) {
      const midIdx = floor((maxY - startY) / (2 * st.floorH));
      const midY = startY + midIdx * st.floorH - 0.34;
      if (midIdx >= 1 && midY > startY + 2 && midY < maxY - 2) {
        edgeBox(s, st.trim, p, q, midY, midY + 0.22, 0.0, 0.26);
      }
    }

    for (let k = 0; k < count; k++) {
      const cm = 0.6 + (k + 0.5) * step;
      const localOcc = max(
        ctx.occAt(partIdx, p[0] + ux * cm + nx * 0.25, p[1] + uy * cm + ny * 0.25),
        ctx.occAt(partIdx, p[0] + ux * cm + nx * 0.85, p[1] + uy * cm + ny * 0.85)
      );
      if (localOcc >= top - 1.6) continue;
      const [wa, wb] = subEdge(p, ux, uy, cm - w * 0.5, cm + w * 0.5);
      const yMin = max(startY, localOcc > 0.5 ? localOcc + 1.45 : 0);
      for (let y = startY; y + 1.85 <= maxY + 0.2; y += rowStep) {
        if (y < yMin) continue;
        edgeGlass(s, st.glass, wa, wb, y, y + 1.80, 0.18);
      }
    }
  }
}

// ---------- Roofs, Stepped Áticos, Pergolas, Pitched Tile/Slate Roofs & Chimneys ----------
function buildRoofAndCrown(s, ctx, partIdx, part, st) {
  const { o, top, centroid: c, area, star, roadSet, bb } = part;
  const bw = bb[2] - bb[0], bd = bb[3] - bb[1];

  // Low courtyard / podium parts (<= 9.5 m): flat gravel roof with low coping parapet
  if (top <= 9.5) {
    if (area >= 25 && ctx.tier < 2) {
      for (let i = 0; i < o.length; i++) {
        const p = o[i], q = o[(i + 1) % o.length];
        if (hypot(q[0] - p[0], q[1] - p[1]) < 2.2) continue;
        if (ctx.edgeOcc(partIdx, p, q).minOcc >= top) continue;
        edgeBox(s, M.coping, p, q, top, top + 0.55, 0.0, 0.26);
      }
    }
    return;
  }

  // Pitched terracotta / slate roof on historic ridge, Barrio Pesquero & classic blocks
  if (st.hipCap && area >= 35) {
    const aspect = max(bw, bd) / max(1, min(bw, bd));
    if (star && aspect < 5.5) {
      const rise = min(3.4, max(2.1, min(bw, bd) * 0.14));
      hipRoof(s, st.roof === M.flatRoof ? M.tile : st.roof, o, c, top + 0.16, top + rise, 0.54);
      if (area >= 60 && ctx.tier < 2) {
        const ang = dominantAngle(o);
        const p1 = [mix(c[0], o[0][0], 0.28), mix(c[1], o[0][1], 0.28)];
        const p2 = [mix(c[0], o[floor(o.length / 2)][0], 0.28), mix(c[1], o[floor(o.length / 2)][1], 0.28)];
        if (pip(p1[0], p1[1], o, bb)) addChimney(s, M.brickRed, M.coping, p1[0], p1[1], top + rise * 0.55, 2.0, 0.92, ang);
        if (area >= 160 && pip(p2[0], p2[1], o, bb)) addChimney(s, M.brickRed, M.coping, p2[0], p2[1], top + rise * 0.55, 1.85, 0.86, ang);
      }
      return;
    } else if (ctx.tier < 2 || roadSet.size > 0) {
      // Concave-safe pitched perimeter eaves skirt + interior ridge/chimney core
      pitchedEavesSkirt(s, st.roof === M.flatRoof ? M.tile : st.roof, ctx, partIdx, o, top + 0.16, 1.65, 1.85);
      const pole = poleOf(o, bb);
      if (pole.r >= 2.8) {
        const ang = dominantAngle(o);
        const pw = min(5.8, pole.r * 1.1), pd = min(4.2, pole.r * 0.85);
        rotBox(s, st.trim, pole.x, pole.y, pw, pd, top, top + 2.2, ang, { roof: st.roof === M.flatRoof ? M.tile : st.roof });
        addChimney(s, M.brickRed, M.coping, pole.x, pole.y, top + 2.2, 1.65, 0.88, ang);
      }
      return;
    }
  }

  // Perimeter parapet / roof balustrade
  const parapetH = st.hasAtico ? 0.92 : 0.72;
  for (let i = 0; i < o.length; i++) {
    const isRoad = roadSet.has(i);
    const p = o[i], q = o[(i + 1) % o.length], len = hypot(q[0] - p[0], q[1] - p[1]);
    if (!isRoad && (len < (ctx.tier === 2 ? 7.5 : 2.8) || ctx.edgeOcc(partIdx, p, q).minOcc >= top - 0.3)) continue;
    if (isRoad && (len < (ctx.extreme ? 3.4 : 1.6) || ctx.edgeOcc(partIdx, p, q).minOcc >= top - 0.3)) continue;
    edgeBox(s, st.trim, p, q, top + 0.16, top + parapetH, 0.0, 0.26);
    if (isRoad && st.hasAtico && len >= 4.2 && !ctx.extreme) {
      edgeBox(s, st.metal, p, q, top + parapetH + 0.12, top + parapetH + 0.26, 0.06, 0.20, { back: true, ends: false });
    }
  }

  // Stepped ático penthouse + signature white concrete pergola on star-shaped port/maritime blocks
  if (st.hasAtico && star && area >= 70 && top >= 14.0 && (ctx.tier < 2 || roadSet.size > 0)) {
    const aticoO = shrinkTo(o, c, 0.74);
    const aticoH = 2.85;
    rawWalls(s, st.archetype === "port_brick" ? M.concreteWhite : st.wall, aticoO, top + 0.15, top + aticoH);
    lid(s, st.roof, aticoO, top + aticoH);
    for (let i = 0; i < aticoO.length; i++) {
      const p = aticoO[i], q = aticoO[(i + 1) % aticoO.length], len = hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 1.6) continue;
      edgeBox(s, st.trim, p, q, top + aticoH - 0.22, top + aticoH + 0.14, 0.0, 0.44);
      if (roadSet.has(i) && len >= 2.8) {
        const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
        const [ga, gb] = subEdge(p, ux, uy, 0.4, len - 0.4);
        edgeGlass(s, st.glass, ga, gb, top + 0.42, top + aticoH - 0.34, 0.18);
      }
    }
    if (st.hasPergola && ctx.tier < 2) {
      for (const ei of roadSet) {
        const p = aticoO[ei], q = aticoO[(ei + 1) % aticoO.length], len = hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 4.5) continue;
        const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
        const [fa, fb] = subEdge(p, ux, uy, 0.3, len - 0.3);
        edgeBox(s, st.trim, fa, fb, top + aticoH - 0.24, top + aticoH + 0.06, 0.92, 1.14, { back: true });
        const rafters = min(6, max(2, floor(len / 2.6)));
        for (let r = 0; r <= rafters; r++) {
          const rx = mix(0.35, len - 0.55, r / rafters);
          const [ra, rb] = subEdge(p, ux, uy, rx, rx + 0.20);
          edgeBox(s, st.trim, ra, rb, top + aticoH - 0.22, top + aticoH + 0.04, 0.0, 1.12);
        }
        break;
      }
    }
  } else if (area >= 85 && top >= 14.0 && (roadSet.size > 0 || ctx.tier === 0)) {
    // Concave / multi-part blocks: elevator/ático penthouse core safely placed at pole of inaccessibility
    const pole = poleOf(o, bb);
    if (pole.r >= 2.4) {
      const ang = dominantAngle(o);
      const pw = min(6.2, pole.r * 1.1), pd = min(4.6, pole.r * 0.85);
      if (pw >= 2.0 && pd >= 1.8) {
        rotBox(s, st.archetype === "port_brick" ? M.concreteWhite : st.trim, pole.x, pole.y, pw, pd, top, top + 2.55, ang, { roof: st.roof });
        rotBox(s, st.trim, pole.x, pole.y, pw + 0.52, pd + 0.52, top + 2.38, top + 2.66, ang);
        if (st.archetype === "ridge_historic" || st.archetype === "pesquero") {
          addChimney(s, M.brickRed, M.coping, pole.x, pole.y, top + 2.66, 1.55, 0.86, ang);
        }
      }
    }
  }
}

// ---------- Corner Building Bay Tower / Cupola Crown (m.corner === true) ----------
function buildCornerBeacon(s, ctx, st) {
  if (!ctx.m.corner || !st.allowCornerTower) return;

  let best = null;
  for (let pi = 0; pi < ctx.parts.length; pi++) {
    const part = ctx.parts[pi];
    const { o, top, roadSet, bb } = part;
    if (top < 15.0 || roadSet.size === 0) continue;

    for (let i = 0; i < o.length; i++) {
      const prevIdx = (i - 1 + o.length) % o.length;
      let cur = o[i], prev = o[prevIdx], next = o[(i + 1) % o.length];
      let inRoad = roadSet.has(prevIdx), outRoad = roadSet.has(i);

      if (hypot(next[0] - cur[0], next[1] - cur[1]) < 1.5 && o.length >= 4) {
        const afterIdx = (i + 1) % o.length;
        cur = [(cur[0] + next[0]) * 0.5, (cur[1] + next[1]) * 0.5];
        next = o[(i + 2) % o.length];
        outRoad = outRoad || roadSet.has(afterIdx);
      }
      if (!inRoad && !outRoad) continue;

      const e1x = cur[0] - prev[0], e1y = cur[1] - prev[1], l1 = hypot(e1x, e1y);
      const e2x = next[0] - cur[0], e2y = next[1] - cur[1], l2 = hypot(e2x, e2y);
      if (l1 < 1.6 || l2 < 1.6) continue;

      const u1x = e1x / l1, u1y = e1y / l1, u2x = e2x / l2, u2y = e2y / l2;
      const turnCross = u1x * u2y - u1y * u2x;
      if (turnCross < 0.32) continue;

      const bx = u1y + u2y, by = -u1x - u2x, bl = hypot(bx, by) || 1;
      const outX = bx / bl, outY = by / bl;

      if (ctx.occAt(pi, cur[0] + outX * 0.85, cur[1] + outY * 0.85) > top - 2.0) continue;

      // Anchor solidly inside the corner so ZERO turret geometry juts awkwardly into the street!
      const rad = min(2.45, max(1.65, min(l1, l2) * 0.34));
      const cx = cur[0] - outX * (rad * 0.52), cy = cur[1] - outY * (rad * 0.52);
      if (!pip(cx, cy, o, bb)) continue;

      const bothRoad = inRoad && outRoad ? 40 : 0;
      const score = top + bothRoad + turnCross * 12 + min(l1, l2) * 0.35;
      if (!best || score > best.score) {
        best = { score, cx, cy, rad, ang: atan2(outY, outX), top };
      }
    }
  }

  if (!best) return;
  const { cx, cy, rad, ang, top } = best;
  const gfH = min(st.gfH, top - 1.5);
  const sides = 8;
  const shaftTop = top + 2.55;

  turned(s, st.frame, cx, cy, [[gfH - 0.15, rad], [shaftTop, rad]], sides, { turn: ang + PI / 8, cap: true, base: true });

  const ringStep = ctx.tier >= 1 ? st.floorH * 2 : st.floorH;
  for (let y = gfH + st.floorH; y < shaftTop - 0.6; y += ringStep) {
    turned(s, st.trim, cx, cy, [[y - 0.16, rad + 0.24], [y + 0.14, rad + 0.24]], sides, { turn: ang + PI / 8, cap: true, base: true });
  }
  turned(s, st.trim, cx, cy, [[shaftTop - 0.28, rad + 0.32], [shaftTop + 0.16, rad + 0.32]], sides, { turn: ang + PI / 8, cap: true, base: true });

  // Corner bay glazing strictly +0.20 m parallel outside octagonal facets (zero z-fighting!)
  const octVert = (k, r) => {
    const a = ang + (k - 0.5) * (PI / 4);
    return [cx + r * cos(a), cy + r * sin(a)];
  };
  for (let y = gfH + 0.50; y + 1.95 <= shaftTop - 0.4; y += st.floorH) {
    const kSpan = y >= top ? 2 : 1;
    for (let k = -kSpan; k <= kSpan; k++) {
      const v0 = octVert(k, rad), v1 = octVert(k + 1, rad);
      const ga = [mix(v0[0], v1[0], 0.14), mix(v0[1], v1[1], 0.14)];
      const gb = [mix(v0[0], v1[0], 0.86), mix(v0[1], v1[1], 0.86)];
      edgeGlass(s, st.glass, ga, gb, y, y + 1.90, 0.20);
    }
  }

  if (st.archetype === "ridge_historic" || st.archetype === "pesquero") {
    // Classic Santander faceted slate/tile turret cupola + zinc finial
    const cupMat = st.roof === M.tile || st.roof === M.tileDark ? st.roof : M.slate;
    turned(s, cupMat, cx, cy, [[shaftTop + 0.14, rad + 0.24], [shaftTop + 1.25, rad * 0.70], [shaftTop + 2.85, 0.12]], sides, { turn: ang + PI / 8, cap: true, base: false });
    turned(s, M.zinc, cx, cy, [[shaftTop + 2.75, 0.16], [shaftTop + 3.60, 0.05]], 6, { cap: true, base: false });
  } else {
    // Stepped maritime-rationalist ático lantern + crisp overhanging white concrete disc
    const lanTop = shaftTop + 2.00;
    const lanR = rad * 0.76;
    turned(s, M.concreteWhite, cx, cy, [[shaftTop + 0.15, lanR], [lanTop, lanR]], sides, { turn: ang + PI / 8, cap: true, base: false });
    turned(s, st.trim, cx, cy, [[lanTop - 0.20, rad + 0.18], [lanTop + 0.14, rad + 0.18]], sides, { turn: ang + PI / 8, cap: true, base: true });
    for (let k = -2; k <= 2; k++) {
      const v0 = octVert(k, lanR), v1 = octVert(k + 1, lanR);
      const ga = [mix(v0[0], v1[0], 0.15), mix(v0[1], v1[1], 0.15)];
      const gb = [mix(v0[0], v1[0], 0.85), mix(v0[1], v1[1], 0.85)];
      edgeGlass(s, st.glass, ga, gb, shaftTop + 0.35, lanTop - 0.28, 0.20);
    }
  }
}

// ---------- Main Building Assembly ----------
function buildBuilding(m) {
  const s = shape();
  const st = selectStyle(m);
  const ctx = makeContext(m, st);

  if (st.hero === "aduana") {
    buildAduanaHero(s, ctx, st);
    return s;
  }
  if (st.hero === "la_caridad" || st.hero === "asilo_caridad") {
    buildCaridadHero(s, ctx, st);
    return s;
  }
  if (st.hero === "friologic" || st.hero === "vodafone" || st.hero === "industrial_heritage") {
    buildSpecialtyPavilion(s, ctx, st);
    return s;
  }

  for (let pi = 0; pi < ctx.parts.length; pi++) {
    const part = ctx.parts[pi];
    const { o, top } = part;
    const gfH = min(st.gfH, top - 1.2);

    // 1. Watertight base shell with buried internal seams culled & deep granite/ashlar plinth down to ctx.sk
    if (top <= 9.5) {
      culledWalls(s, ctx, pi, st.plinth, o, ctx.sk, top);
      lid(s, M.flatRoof, o, top);
    } else {
      culledWalls(s, ctx, pi, st.plinth, o, ctx.sk, gfH);
      culledWalls(s, ctx, pi, st.wall, o, gfH, top);
      lid(s, st.roof, o, top);
    }

    // 2. Corner stone quoins on historic ridge / brick blocks
    if (top > 9.5) buildCornerQuoins(s, ctx, pi, part, st, gfH, top - 0.5);

    // 3. Ground-floor shops/cafés, Barrio Pesquero arcades or steep hillside stone retaining base
    buildGroundLevel(s, ctx, pi, part, st);

    // 4. Upper road-facing facades tailored to Biblioteca Central / Castilla-Hermida / Calle Alta / Barrio Pesquero
    buildRoadUpperFacade(s, ctx, pi, part, st);

    // 5. Cleanly windowed non-road exterior facades (internal party seams automatically culled)
    buildNonRoadFacades(s, ctx, pi, part, st);

    // 6. Roof treatment: pitched terracotta/slate roofs, concave-safe eaves skirts, stepped áticos, pergolas & chimneys
    buildRoofAndCrown(s, ctx, pi, part, st);
  }

  // 7. Prominent corner bay tower / cupola crown on corner === true blocks
  buildCornerBeacon(s, ctx, st);

  return s;
}

const mesh = buildBuilding(MAP[which]);
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, glb(mesh));
