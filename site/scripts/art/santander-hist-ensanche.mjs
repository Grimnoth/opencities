// 55 museum-grade historic 3D buildings for Santander's Historic Ensanche & Cultural Quarter (`hist-ensanche`):
//   node site/scripts/art/santander-hist-ensanche.mjs <key> <out.glb>
// Covers: Biblioteca Municipal / Calle del Rubio, Gravina, Cisneros, Magallanes, Burgos,
// Alameda de Oviedo, Jesús de Monasterio, Santa Clara, Río de la Pila, Calle del Sol,
// Lope de Vega, Cervantes & Vargas — plus bespoke landmarks:
//   - Convento de Las Reparadoras (hist_ensanche_22)
//   - Edificio Aviche (hist_ensanche_24)
//   - ONCE (hist_ensanche_33)
//   - Consejería de Universidades e Investigación, Medio Ambiente y Política Social (hist_ensanche_37)
//   - CEIP Magallanes (hist_ensanche_43)
//   - Centro Cívico Numancia (hist_ensanche_50)
//
// Zero-z-fighting architectural generator:
// - All glazing strictly >= +0.18 m outward along CCW edge normals from its backing surface.
// - All bands, cornices, modillions, quoins, window pediments, shutters, balconies, pilasters,
//   galerías, awnings, rose windows & bell gables are 3D solids with return faces.
// - Deep rusticated ashlar plinths cleanly extend to min(m.skirt, -1.8) with steep-slope anchoring.
// - Internal buried seam culling, concave-safe roofs, and adaptive LOD (~1,000-3,800 tris, < 160 KB).
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-hist-ensanche.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-hist-ensanche.mjs <hist_ensanche_01..hist_ensanche_55> <out.glb>");
  process.exit(1);
}

const s = shape();
const at = (e, n, y) => [e, y, -n];

// ── Deterministic PRNG / hashing ─────────────────────────────────────────────────────────────────
const hashInt = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
};
const hash01 = (str) => (hashInt(str) % 10000) / 10000;
const pick = (arr, key) => arr[hashInt(key) % arr.length];
const round2 = (v) => Math.round(v * 100) / 100;

// ── 2D Polygon utilities ─────────────────────────────────────────────────────────────────────────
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
    if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
};

const distToSeg = (pt, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  if (l2 < 1e-8) return hypot(pt[0] - a[0], pt[1] - a[1]);
  const t = max(0, min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / l2));
  return hypot(pt[0] - (a[0] + t * dx), pt[1] - (a[1] + t * dy));
};

const minDistToPolyEdge = (pt, poly) => {
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const dist = distToSeg(pt, poly[i], poly[(i + 1) % poly.length]);
    if (dist < d) d = dist;
  }
  return d;
};

const segsIntersect = (a, b, c, d) => {
  const ccw3 = (p, q, r) => (r[1] - p[1]) * (q[0] - p[0]) > (q[1] - p[1]) * (r[0] - p[0]);
  return ccw3(a, c, d) !== ccw3(b, c, d) && ccw3(a, b, c) !== ccw3(a, b, d);
};

// Normalize polygon to CCW while preserving roadEdges indices and removing micro-edges (< 0.05 m)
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

// ── Core 3D Primitives (strictly CCW outward normals, zero coplanar z-fighting) ──────────────────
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

// Build wall quads skipping strictly buried internal seams between adjacent parts
const partWalls = (m, edges, y0, y1, { cullBuried = true } = {}) => {
  if (y1 <= y0 + 0.01) return;
  for (const e of edges) {
    if (e.len < 0.04) continue;
    if (cullBuried && e.fullBuried && e.neighborTop >= y1 - 0.1) continue;
    const startY = cullBuried && e.fullBuried && e.neighborTop > y0 + 0.2 ? min(y1, e.neighborTop - 0.15) : y0;
    if (y1 <= startY + 0.02) continue;
    s.quad(m, at(...e.p, startY), at(...e.q, startY), at(...e.q, y1), at(...e.p, y1));
  }
};

const rawPrism = (m, o, y0, y1, { roof = m, cap = true } = {}) => {
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.04) continue;
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  }
  if (cap) lid(roof, o, y1);
};

// Local edge point helper: edge origin p, tangent u=(ux,uy), outward normal n=(nx,ny)
const ePt = (p, ux, uy, nx, ny, t, d, y) => at(p[0] + ux * t + nx * d, p[1] + uy * t + ny * d, y);

// Extruded 3D box aligned to edge (p -> q). Back face omitted when d0 <= 0.01 (flush to wall).
const edgeBox = (m, p, ux, uy, nx, ny, t0, t1, d0, d1, y0, y1, { back = d0 > 0.01, top = true, bottom = true, sides = true } = {}) => {
  if (t1 <= t0 + 0.015 || y1 <= y0 + 0.015 || d1 <= d0 + 0.01) return;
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

// Outward-facing quad strictly offset at d >= +0.18 m from its backing surface (zero z-fighting!)
const edgeQuad = (m, p, ux, uy, nx, ny, t0, t1, d, y0, y1) => {
  if (t1 <= t0 + 0.02 || y1 <= y0 + 0.02) return;
  const a0 = [p[0] + ux * t0 + nx * d, p[1] + uy * t0 + ny * d];
  const a1 = [p[0] + ux * t1 + nx * d, p[1] + uy * t1 + ny * d];
  s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
};

// True 3D classical triangular pediment solid (8 tris: front gable, left/right raking cornices, soffit)
const addTriangularPediment = (m, p, ux, uy, nx, ny, t0, t1, d0, d1, yBase, yPeak, { back = d0 > 0.01 } = {}) => {
  if (t1 <= t0 + 0.1 || yPeak <= yBase + 0.05 || d1 <= d0 + 0.01) return;
  const tm = (t0 + t1) / 2;
  const b0 = ePt(p, ux, uy, nx, ny, t0, d0, yBase);
  const b1 = ePt(p, ux, uy, nx, ny, t1, d0, yBase);
  const bm = ePt(p, ux, uy, nx, ny, tm, d0, yPeak);
  const f0 = ePt(p, ux, uy, nx, ny, t0, d1, yBase);
  const f1 = ePt(p, ux, uy, nx, ny, t1, d1, yBase);
  const fm = ePt(p, ux, uy, nx, ny, tm, d1, yPeak);
  s.tri(m, f0, f1, fm);
  if (back) s.tri(m, b1, b0, bm);
  s.quad(m, b0, f0, fm, bm);
  s.quad(m, f1, b1, bm, fm);
  s.quad(m, b0, b1, f1, f0);
};

// 3D semicircular stone arch surround (voussoir ring) + optional keystone + inner glass fanlight at glassD
const addArchedSurround = (stoneMat, glassMat, p, ux, uy, nx, ny, t0, t1, ySpring, archW = 0.24, dArch = 0.32, segs = 4, { keystone = true, d0 = 0, glassD = 0.18 } = {}) => {
  const tm = (t0 + t1) / 2;
  const rIn = (t1 - t0) / 2;
  if (rIn < 0.22) return;
  const rOut = rIn + archW;
  const centerG = ePt(p, ux, uy, nx, ny, tm, glassD, ySpring);

  for (let i = 0; i < segs; i++) {
    const a0 = PI - (i / segs) * PI;
    const a1 = PI - ((i + 1) / segs) * PI;
    const c0 = cos(a0), s0 = sin(a0);
    const c1 = cos(a1), s1 = sin(a1);

    const ti0 = tm + rIn * c0, yi0 = ySpring + rIn * s0;
    const ti1 = tm + rIn * c1, yi1 = ySpring + rIn * s1;
    const to0 = tm + rOut * c0, yo0 = ySpring + rOut * s0;
    const to1 = tm + rOut * c1, yo1 = ySpring + rOut * s1;

    const fi0 = ePt(p, ux, uy, nx, ny, ti0, dArch, yi0);
    const fi1 = ePt(p, ux, uy, nx, ny, ti1, dArch, yi1);
    const fo0 = ePt(p, ux, uy, nx, ny, to0, dArch, yo0);
    const fo1 = ePt(p, ux, uy, nx, ny, to1, dArch, yo1);
    const bi0 = ePt(p, ux, uy, nx, ny, ti0, d0, yi0);
    const bi1 = ePt(p, ux, uy, nx, ny, ti1, d0, yi1);
    const bo0 = ePt(p, ux, uy, nx, ny, to0, d0, yo0);
    const bo1 = ePt(p, ux, uy, nx, ny, to1, d0, yo1);

    // Front arch face + outer extrados + inner intrados soffit
    s.quad(stoneMat, fi0, fi1, fo1, fo0);
    s.quad(stoneMat, bo0, fo0, fo1, bo1);
    s.quad(stoneMat, fi0, bi0, bi1, fi1);

    // Recessed semicircular fanlight / chapel lancet glass cleanly at glassD (>= d0 + 0.18 m)
    if (glassMat) {
      const gi0 = ePt(p, ux, uy, nx, ny, ti0, glassD, yi0);
      const gi1 = ePt(p, ux, uy, nx, ny, ti1, glassD, yi1);
      s.tri(glassMat, centerG, gi1, gi0);
    }
  }
  // Exact bottom end caps of the arch ring at y = ySpring (zero overlap!)
  s.quad(stoneMat, ePt(p, ux, uy, nx, ny, t0 - archW, d0, ySpring), ePt(p, ux, uy, nx, ny, t0, d0, ySpring), ePt(p, ux, uy, nx, ny, t0, dArch, ySpring), ePt(p, ux, uy, nx, ny, t0 - archW, dArch, ySpring));
  s.quad(stoneMat, ePt(p, ux, uy, nx, ny, t1, d0, ySpring), ePt(p, ux, uy, nx, ny, t1 + archW, d0, ySpring), ePt(p, ux, uy, nx, ny, t1 + archW, dArch, ySpring), ePt(p, ux, uy, nx, ny, t1, dArch, ySpring));
  // Carved projecting keystone at crown
  if (keystone) {
    const kw = min(0.28, rIn * 0.34);
    edgeBox(stoneMat, p, ux, uy, nx, ny, tm - kw / 2, tm + kw / 2, dArch, dArch + 0.08, ySpring + rIn - 0.02, ySpring + rOut + 0.12, { back: false });
  }
};

// 3D projecting striped Cantabrian shop awning (toldo +0.95 m) — alternating primary + cream stripes!
const addStripedAwning = (matA, matB, p, ux, uy, nx, ny, t0, t1, yTop, drop = 0.56, depth = 0.95, valance = 0.24, stripes = 3) => {
  const yFront = yTop - drop;
  const yVal = yFront - valance;
  const nStripes = max(1, stripes);
  const w = (t1 - t0) / nStripes;
  for (let i = 0; i < nStripes; i++) {
    const st0 = t0 + i * w;
    const st1 = t0 + (i + 1) * w;
    const mat = i % 2 === 0 ? matA : matB;
    const b0 = [p[0] + ux * st0, p[1] + uy * st0];
    const b1 = [p[0] + ux * st1, p[1] + uy * st1];
    const f0 = [b0[0] + nx * depth, b0[1] + ny * depth];
    const f1 = [b1[0] + nx * depth, b1[1] + ny * depth];
    // Sloped top + front valance
    s.quad(mat, at(...f0, yFront), at(...f1, yFront), at(...b1, yTop), at(...b0, yTop));
    s.quad(mat, at(...f0, yVal), at(...f1, yVal), at(...f1, yFront), at(...f0, yFront));
  }
  // Single clean underside soffit + closed left & right triangular cheeks
  const b0 = [p[0] + ux * t0, p[1] + uy * t0];
  const b1 = [p[0] + ux * t1, p[1] + uy * t1];
  const f0 = [b0[0] + nx * depth, b0[1] + ny * depth];
  const f1 = [b1[0] + nx * depth, b1[1] + ny * depth];
  s.quad(matA, at(...b0, yFront), at(...b1, yFront), at(...f1, yFront), at(...f0, yFront));
  s.tri(matA, at(...b0, yFront), at(...f0, yFront), at(...b0, yTop));
  s.tri(matA, at(...f1, yFront), at(...b1, yFront), at(...b1, yTop));
};

// 3D protruding horizontal band (cornice / stringcourse / plinth cap) with top & bottom return lips
const addBand = (m, edges, y0, y1, d = 0.28, edgeFilter = null, { minLen = 0.4, bridgeCorners = true } = {}) => {
  if (y1 <= y0 + 0.02) return;
  const active = new Map();
  for (const e of edges) {
    if (e.len < minLen) continue;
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
    } else if (bridgeCorners && (e.isRoad || prev.isRoad)) {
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

// Modillion bracket course underneath the crowning +0.46 m cornice along road edges
const addModillions = (m, e, y0, y1, d0 = 0.24, d1 = 0.44, step = 1.65) => {
  if (!e.isRoad || e.len < 3.6) return;
  const count = max(2, min(14, floor((e.len - 0.8) / step)));
  const dx = (e.len - 0.8) / count;
  const bw = 0.20;
  for (let k = 0; k <= count; k++) {
    const c = 0.4 + k * dx;
    edgeBox(m, e.p, e.ux, e.uy, e.nx, e.ny, c - bw / 2, c + bw / 2, d0, d1, y0, y1, { back: false, top: false });
  }
};

// Alternating carved limestone corner quoins (+0.22 m) — lean 14-tri continuous beveled corner stone!
const addCornerQuoins = (m, edges, yBot, yTop, step = 1.30, qD = 0.22, { maxCorners = 4, maxCourses = 9 } = {}) => {
  if (yTop <= yBot + 1.5 || maxCorners <= 0) return;
  const n = edges.length;
  const candidates = [];
  for (let i = 0; i < n; i++) {
    const prev = edges[(i - 1 + n) % n];
    const curr = edges[i];
    if (!prev.isRoad && !curr.isRoad) continue;
    if (prev.buried || curr.buried) continue;
    if (prev.len < 3.2 || curr.len < 3.2) continue;
    const cr = prev.ux * curr.uy - prev.uy * curr.ux;
    if (cr < 0.30) continue;
    const score = (prev.isRoad && curr.isRoad ? 100 : 0) + cr * 25 + min(prev.len, curr.len);
    candidates.push({ prev, curr, score });
  }
  candidates.sort((a, b) => b.score - a.score);
  const chosen = candidates.slice(0, maxCorners);
  const span = yTop - yBot;
  const effStep = max(step, span / maxCourses);
  const stoneH = min(0.72, effStep * 0.62);

  for (const { prev, curr } of chosen) {
    let idx = 0;
    for (let y = yBot; y + stoneH <= yTop + 0.05 && idx < maxCourses; y += effStep, idx++) {
      const y1 = y + stoneH;
      const wCurr = idx % 2 === 0 ? 0.62 : 0.38;
      const wPrev = idx % 2 === 0 ? 0.38 : 0.62;
      const v = curr.p;
      const pStart = [v[0] - prev.ux * wPrev, v[1] - prev.uy * wPrev];
      const pStartOut = [pStart[0] + prev.nx * qD, pStart[1] + prev.ny * qD];
      const pCornerOut = [v[0] + prev.nx * qD, v[1] + prev.ny * qD];
      const cCornerOut = [v[0] + curr.nx * qD, v[1] + curr.ny * qD];
      const cEnd = [v[0] + curr.ux * wCurr, v[1] + curr.uy * wCurr];
      const cEndOut = [cEnd[0] + curr.nx * qD, cEnd[1] + curr.ny * qD];
      // Outer faces: prev cheek + prev face + corner bevel + curr face + curr cheek (10 tris)
      s.quad(m, at(...pStart, y), at(...pStartOut, y), at(...pStartOut, y1), at(...pStart, y1));
      s.quad(m, at(...pStartOut, y), at(...pCornerOut, y), at(...pCornerOut, y1), at(...pStartOut, y1));
      s.quad(m, at(...pCornerOut, y), at(...cCornerOut, y), at(...cCornerOut, y1), at(...pCornerOut, y1));
      s.quad(m, at(...cCornerOut, y), at(...cEndOut, y), at(...cEndOut, y1), at(...cCornerOut, y1));
      s.quad(m, at(...cEndOut, y), at(...cEnd, y), at(...cEnd, y1), at(...cEndOut, y1));
      // Top & bottom return caps (solid closed 3D wrap-around corner stone!)
      s.quad(m, at(...pStart, y1), at(...pStartOut, y1), at(...pCornerOut, y1), at(...v, y1));
      s.tri(m, at(...v, y1), at(...pCornerOut, y1), at(...cCornerOut, y1));
      s.quad(m, at(...v, y1), at(...cCornerOut, y1), at(...cEndOut, y1), at(...cEnd, y1));
      s.quad(m, at(...pStart, y), at(...v, y), at(...pCornerOut, y), at(...pStartOut, y));
      s.tri(m, at(...v, y), at(...cCornerOut, y), at(...pCornerOut, y));
      s.quad(m, at(...v, y), at(...cEnd, y), at(...cEndOut, y), at(...cCornerOut, y));
    }
  }
};

// Wrought-iron Cantabrian balcony (+0.64 m deep, stone slab + underside corbels + handrail + balustrade)
const addBalcony = (slabMat, ironMat, p, ux, uy, nx, ny, t0, t1, slabY0, slabY1, bd = 0.64, { corbels = false } = {}) => {
  const bw = t1 - t0;
  if (bw < 0.72) return;
  // Cantilevered 3D molded stone slab
  edgeBox(slabMat, p, ux, uy, nx, ny, t0, t1, 0.0, bd, slabY0, slabY1);
  // Sculpted underside stone corbel brackets on hero/compact facades
  if (corbels && bw >= 1.3) {
    const nc = max(2, min(4, floor(bw / 2.2) + 1));
    for (let i = 0; i < nc; i++) {
      const cx = mix(t0 + 0.24, t1 - 0.24, nc === 1 ? 0.5 : i / (nc - 1));
      edgeBox(slabMat, p, ux, uy, nx, ny, cx - 0.11, cx + 0.11, 0.0, bd - 0.10, slabY0 - 0.28, slabY0, { top: false });
    }
  }
  // Bold top wrought-iron handrail
  edgeBox(ironMat, p, ux, uy, nx, ny, t0, t1, bd - 0.12, bd, slabY1 + 0.82, slabY1 + 0.96, { back: true, sides: false });
  // Airy front wrought-iron balustrade grille with clear vertical shadow bands
  edgeBox(ironMat, p, ux, uy, nx, ny, t0 + 0.08, t1 - 0.08, bd - 0.08, bd, slabY1 + 0.18, slabY1 + 0.68, { back: true, top: false, bottom: false, sides: false });
  // Left & right return iron handrail bars
  edgeBox(ironMat, p, ux, uy, nx, ny, t0, t0 + 0.09, 0.0, bd - 0.10, slabY1 + 0.82, slabY1 + 0.96, { back: false, sides: true, top: false, bottom: false });
  edgeBox(ironMat, p, ux, uy, nx, ny, t1 - 0.09, t1, 0.0, bd - 0.10, slabY1 + 0.82, slabY1 + 0.96, { back: false, sides: true, top: false, bottom: false });
};

// Turned rotational solid (cupola drums, zinc domes, spires, finials, bell lanterns)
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

// ── Concave-Safe Roofs ───────────────────────────────────────────────────────────────────────────
const shrinkPoly = (pts, f) => {
  const [cx, cy] = polyCentroid(pts);
  return pts.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
};

const isSafeHip = (pts, inset = 0.54) => {
  if (pts.length > 14 || pts.length < 3) return false;
  const origArea = polyArea(pts);
  if (origArea < 24) return false;
  const c = polyCentroid(pts);
  if (!pointInPoly(c, pts)) return false;
  const top = shrinkPoly(pts, inset);
  if (polyArea(top) < origArea * 0.14) return false;
  for (const tp of top) if (!pointInPoly(tp, pts)) return false;
  // Strictly enforce inward half-plane on every edge so NO hip roof slope ever leans outward/downward!
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], l = hypot(dx, dy);
    if (l < 0.05) continue;
    const nx = dy / l, ny = -dx / l;
    const ti = top[i], tj = top[(i + 1) % pts.length];
    const di = (ti[0] - p[0]) * nx + (ti[1] - p[1]) * ny;
    const dj = (tj[0] - p[0]) * nx + (tj[1] - p[1]) * ny;
    if (di > -0.08 || dj > -0.08) return false;
  }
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

// Sloped mansard/eaves skirt around exterior edges — 100% safe on ANY concave polygon!
const addMansardSkirt = (roofMat, trimMat, pts, edges, y0, y1, overhang = 0.38, minNonRoadEave = 1.4) => {
  const active = new Map();
  for (const e of edges) {
    if (e.len < 0.08) continue;
    if (e.buried || (!e.isRoad && e.len < minNonRoadEave)) {
      if (!e.fullBuried || e.neighborTop < y1) {
        s.quad(roofMat, at(...e.p, y0), at(...e.q, y0), at(...e.q, y1), at(...e.p, y1));
      }
      continue;
    }
    active.set(e.i, e);
    const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
    const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
    s.quad(roofMat, at(...p2, y0), at(...q2, y0), at(...e.q, y1), at(...e.p, y1));
    s.quad(trimMat, at(...e.p, y0), at(...e.q, y0), at(...q2, y0), at(...p2, y0));
  }
  const n = edges.length;
  for (const e of active.values()) {
    const prev = edges[(e.i - 1 + n) % n];
    const next = edges[(e.i + 1) % n];
    const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
    const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
    if (!active.has(prev.i)) {
      s.tri(roofMat, at(...e.p, y0), at(...p2, y0), at(...e.p, y1));
    } else if (e.isRoad || prev.isRoad) {
      const cr = prev.ux * e.uy - prev.uy * e.ux;
      if (cr > 0.12) {
        const pp2 = [e.p[0] + prev.nx * overhang, e.p[1] + prev.ny * overhang];
        s.tri(roofMat, at(...pp2, y0), at(...p2, y0), at(...e.p, y1));
        s.tri(trimMat, at(...e.p, y0), at(...p2, y0), at(...pp2, y0));
      }
    }
    if (!active.has(next.i)) {
      s.tri(roofMat, at(...q2, y0), at(...e.q, y0), at(...e.q, y1));
    }
  }
  lid(roofMat, pts, y1);
};

// Classic hip roof for convex/safe footprints, with projecting eaves overhang
const addSafeHipRoof = (roofMat, trimMat, pts, edges, y0, y1, inset = 0.52, overhang = 0.36) => {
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
    s.quad(roofMat, at(...p2, y0), at(...q2, y0), at(...tj, y1), at(...ti, y1));
    s.quad(trimMat, at(...e.p, y0), at(...e.q, y0), at(...q2, y0), at(...p2, y0));
  }
  const n = edges.length;
  for (const e of active.values()) {
    const prev = edges[(e.i - 1 + n) % n];
    const next = edges[(e.i + 1) % n];
    const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
    const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
    const ti = top[e.i], tj = top[(e.i + 1) % top.length];
    if (!active.has(prev.i)) {
      const mCheek = (ti[0] - e.p[0]) * e.ux + (ti[1] - e.p[1]) * e.uy < 0 ? trimMat : roofMat;
      s.tri(mCheek, at(...e.p, y0), at(...p2, y0), at(...ti, y1));
    } else if (e.isRoad || prev.isRoad) {
      const cr = prev.ux * e.uy - prev.uy * e.ux;
      if (cr > 0.12) {
        const pp2 = [e.p[0] + prev.nx * overhang, e.p[1] + prev.ny * overhang];
        s.tri(roofMat, at(...pp2, y0), at(...p2, y0), at(...ti, y1));
        s.tri(trimMat, at(...e.p, y0), at(...p2, y0), at(...pp2, y0));
      }
    }
    if (!active.has(next.i)) {
      const mCheek = (tj[0] - e.q[0]) * e.ux + (tj[1] - e.q[1]) * e.uy > 0 ? trimMat : roofMat;
      s.tri(mCheek, at(...q2, y0), at(...e.q, y0), at(...tj, y1));
    }
  }
  lid(roofMat, top, y1);
};

// ── Santander Historic Ensanche & Cultural Quarter Palettes (strictly "surface #hex") ────────────
const PALETTES = {
  bourgeois_palace: [
    {
      wall: "stone #ece3d2", plinth: "ashlar #9a9182", trim: "stone #f7f3ea", quoin: "stone #f4efe4",
      galeria: "paint #f8f6f0", roof: "slate #3a424d", zinc: "metal #6d7883", iron: "iron #23282e",
      frame: "metal #2d3238", glass: "glass #354f63", galGlass: "glass #4e7087", shopGlass: "glass #213443",
      door: "wood #523624", brass: "brass #c29e4f", chimney: "brick #9d5640", shutter: "wood #2c4a3e",
      awningPairs: [["paint #7d2531", "paint #efe6d4"], ["paint #224b3a", "paint #efe6d4"], ["paint #233c58", "paint #ede4d2"], ["paint #9e6b2e", "paint #f1e8d6"]],
    },
    {
      wall: "stone #e2d3b8", plinth: "ashlar #92897a", trim: "stone #f5efe2", quoin: "stone #f2ead9",
      galeria: "paint #f7f5ef", roof: "slate #363e49", zinc: "metal #74808b", iron: "iron #21262c",
      frame: "metal #332e2a", glass: "glass #385468", galGlass: "glass #53768d", shopGlass: "glass #203341",
      door: "wood #4c3221", brass: "brass #c6a354", chimney: "brick #a45a42", shutter: "wood #354c5e",
      awningPairs: [["paint #233b57", "paint #efe6d4"], ["paint #7b2a34", "paint #f0e7d6"], ["paint #254d3c", "paint #ede4d2"], ["paint #b38137", "paint #f2ead8"]],
    },
    {
      wall: "stucco #f0e8d8", plinth: "ashlar #9f9686", trim: "stone #f8f5ee", quoin: "stone #f4efe3",
      galeria: "paint #f6f5f0", roof: "slate #3f4853", zinc: "metal #697480", iron: "iron #242930",
      frame: "metal #2e333a", glass: "glass #344d61", galGlass: "glass #4d6e84", shopGlass: "glass #1f3240",
      door: "wood #593b28", brass: "brass #bc974b", chimney: "brick #a0553e", shutter: "wood #324f40",
      awningPairs: [["paint #254c3b", "paint #f0e8d7"], ["paint #7a2631", "paint #eee5d2"], ["paint #243c58", "paint #f0e7d6"], ["paint #a67432", "paint #f2ead9"]],
    },
  ],
  cantabrian_warm: [
    {
      wall: "stucco #e4c389", plinth: "ashlar #9a8f7e", trim: "stone #f3ebd9", quoin: "stone #efe5d0",
      galeria: "paint #f6f3eb", roof: "tile #a85539", zinc: "metal #6c7680", iron: "iron #24282e",
      frame: "metal #2e3530", glass: "glass #344e61", galGlass: "glass #4c6d83", shopGlass: "glass #203240",
      door: "wood #583a26", brass: "brass #bc974b", chimney: "brick #9a503a", shutter: "wood #294a3b",
      awningPairs: [["paint #7b2732", "paint #f0e7d5"], ["paint #254c3a", "paint #eee5d3"], ["paint #233b56", "paint #f1e8d6"]],
    },
    {
      wall: "stucco #dc9f82", plinth: "ashlar #978c7c", trim: "stone #f2e9d8", quoin: "stone #eee4d2",
      galeria: "paint #f5f2ea", roof: "tile #9c4c34", zinc: "metal #707983", iron: "iron #25292f",
      frame: "metal #342d29", glass: "glass #365165", galGlass: "glass #4f7086", shopGlass: "glass #213442",
      door: "wood #513523", brass: "brass #c09b4e", chimney: "brick #934a35", shutter: "wood #31485c",
      awningPairs: [["paint #244a39", "paint #f1e8d6"], ["paint #233b57", "paint #efe6d4"], ["paint #7c2833", "paint #f0e7d5"]],
    },
    {
      wall: "stucco #efe5cf", plinth: "ashlar #968c7d", trim: "stone #f7f3ea", quoin: "stone #f3ede0",
      galeria: "paint #e7eee6", roof: "tile #ab593d", zinc: "metal #6b7680", iron: "iron #24292e",
      frame: "metal #2d3834", glass: "glass #334d60", galGlass: "glass #4a6b80", shopGlass: "glass #203342",
      door: "wood #5a3c28", brass: "brass #b89448", chimney: "brick #9e533c", shutter: "wood #2c4c3e",
      awningPairs: [["paint #7a2833", "paint #f2ead8"], ["paint #243b58", "paint #efe6d4"], ["paint #b07d34", "paint #f2ead9"]],
    },
    {
      wall: "brick #b76f4e", plinth: "ashlar #958d7f", trim: "stone #eee5d4", quoin: "stone #ebe1ce",
      galeria: "paint #f6f4ee", roof: "tile #a35237", zinc: "metal #6e7882", iron: "iron #252a30",
      frame: "metal #323438", glass: "glass #365064", galGlass: "glass #4e6f85", shopGlass: "glass #213442",
      door: "wood #523523", brass: "brass #be9a4f", chimney: "brick #944b36", shutter: "wood #523826",
      awningPairs: [["paint #254b39", "paint #f1e8d6"], ["paint #233a55", "paint #efe6d4"], ["paint #792631", "paint #efe6d4"]],
    },
  ],
  ensanche_brick_stone: [
    {
      wall: "brick #a85941", plinth: "ashlar #948c7f", trim: "stone #ede4d3", quoin: "stone #f2eadb",
      galeria: "paint #f6f4ee", roof: "slate #3b434e", zinc: "metal #6e7984", iron: "iron #24292f",
      frame: "metal #30343a", glass: "glass #354f63", galGlass: "glass #4e6f86", shopGlass: "glass #203341",
      door: "wood #533625", brass: "brass #bf9b50", chimney: "brick #8e4935", shutter: "wood #2c4a3d",
      awningPairs: [["paint #233c58", "paint #f0e7d5"], ["paint #254c3b", "paint #f1e8d6"], ["paint #7a2732", "paint #efe6d4"]],
    },
    {
      wall: "brick #bc8155", plinth: "ashlar #978f82", trim: "stone #f1e9da", quoin: "stone #f4ede0",
      galeria: "paint #f7f5ef", roof: "tile #a45439", zinc: "metal #707b86", iron: "iron #252a30",
      frame: "metal #31353b", glass: "glass #365064", galGlass: "glass #4f7087", shopGlass: "glass #213442",
      door: "wood #553826", brass: "brass #bb974c", chimney: "brick #964e38", shutter: "wood #32495b",
      awningPairs: [["paint #7a2832", "paint #f0e7d6"], ["paint #244b3a", "paint #f1e8d6"], ["paint #233b57", "paint #efe6d4"]],
    },
  ],
  convent_stone: {
    wall: "stone #e5d8bf", plinth: "ashlar #938a7a", trim: "stone #f3ece0", quoin: "stone #efe6d4",
    galeria: "paint #f5f2ea", roof: "tile #a35036", zinc: "metal #6d7780", iron: "iron #252a2f",
    frame: "metal #34302c", glass: "glass #2d4c6b", galGlass: "glass #456884", shopGlass: "glass #243b52",
    stained: "glass #28476e", door: "wood #4b2f1f", brass: "brass #bf9846", chimney: "brick #99503a", shutter: "wood #4c3322",
    awningPairs: [["paint #7a2631", "paint #f0e7d5"]],
  },
  school_brick_stone: {
    wall: "brick #ab5941", plinth: "ashlar #9a9182", trim: "stone #f2eadb", quoin: "stone #f4ede0",
    galeria: "paint #f6f4ee", roof: "tile #9e4d35", zinc: "metal #6d7882", iron: "iron #252a30",
    frame: "metal #32363c", glass: "glass #38556a", galGlass: "glass #4e6f86", shopGlass: "glass #253b4d",
    door: "wood #563724", brass: "brass #c19d4f", chimney: "brick #8e4935", shutter: "wood #2c4a3d",
    awningPairs: [["paint #243c58", "paint #f0e7d6"]],
  },
  civic_limestone: {
    wall: "stone #eae0cf", plinth: "ashlar #92897b", trim: "stone #f7f3eb", quoin: "stone #f4eee2",
    galeria: "paint #f7f5ef", roof: "slate #38404b", zinc: "metal #6f7b86", iron: "iron #23282e",
    frame: "metal #2d3238", glass: "glass #344e63", galGlass: "glass #4f7087", shopGlass: "glass #213443",
    door: "wood #4f3322", brass: "brass #c7a354", chimney: "brick #9a523c", shutter: "wood #2d4b3e",
    awningPairs: [["paint #233b57", "paint #f0e7d6"], ["paint #7a2631", "paint #efe6d4"]],
  },
};

// ── Building Classification & Geographic Context ─────────────────────────────────────────────────
const m = MAP[which];
const [lat, lon] = m.at.split(",").map(Number);
const r0 = hash01(m.id);
const r1 = hash01(m.id + ":style");
const r2 = hash01(m.id + ":detail");

const isConvent = which === "hist_ensanche_22";
const isAviche = which === "hist_ensanche_24";
const isOnce = which === "hist_ensanche_33";
const isConsejeria = which === "hist_ensanche_37";
const isSchool = which === "hist_ensanche_43";
const isNumancia = which === "hist_ensanche_50";
const isBespoke = isConvent || isAviche || isOnce || isConsejeria || isSchool || isNumancia;

// Sub-zones in Santander Historic Ensanche & Cultural Quarter
const isEastPalaceZone = lon > -3.8102; // Lealtad / Cervantes / Isabel II / Burgos Este
const isAlamedaVargas = lat < 43.4609 && lon <= -3.8102; // Alameda de Oviedo / Vargas / Jesús de Monasterio
const isBurgosRubio = lon >= -3.8156 && lon <= -3.8102 && lat >= 43.4609 && lat <= 43.4646; // Burgos / Santa Clara / Rubio / Gravina
const isNorthCultural = lat > 43.4645; // Biblioteca Municipal / Rubio Norte / Calle del Sol / Río de la Pila / Aviche

const chooseArchetype = () => {
  if (isConvent) return "convent";
  if (isSchool) return "school";
  if (isNumancia || isConsejeria) return "civic_palace";
  if (isAviche || isOnce) return "bourgeois_palace";
  if (isEastPalaceZone) return r0 < 0.72 ? "bourgeois_palace" : "ensanche_brick_stone";
  if (isAlamedaVargas) return r0 < 0.56 ? "bourgeois_palace" : r0 < 0.84 ? "ensanche_brick_stone" : "cantabrian_warm";
  if (isBurgosRubio) return r0 < 0.45 ? "bourgeois_palace" : r0 < 0.82 ? "cantabrian_warm" : "ensanche_brick_stone";
  if (isNorthCultural) return r0 < 0.62 ? "cantabrian_warm" : r0 < 0.85 ? "bourgeois_palace" : "ensanche_brick_stone";
  // Magallanes / Cisneros / Numancia warm historic blocks mixed with Ensanche bourgeois palaces
  return r0 < 0.58 ? "cantabrian_warm" : r0 < 0.84 ? "bourgeois_palace" : "ensanche_brick_stone";
};

const archetype = chooseArchetype();
let pal;
if (isConvent) pal = PALETTES.convent_stone;
else if (isSchool) pal = PALETTES.school_brick_stone;
else if (isNumancia || isConsejeria || isOnce) pal = PALETTES.civic_limestone;
else if (isAviche) pal = PALETTES.bourgeois_palace[1];
else pal = pick(PALETTES[archetype], m.id + ":pal");

// Gentle monotonic height normalization keeping setbacks faithful & skyline authentic
const isTallTower = m.maxH >= 45;
const clampTop = (rawTop) => {
  const t = max(7.5, rawTop);
  if (t <= 29.0) return t;
  if (isTallTower) return round2(min(38.5, 29.0 + (t - 29.0) * 0.36));
  return round2(min(34.5, 29.0 + (t - 29.0) * 0.38));
};

// Steep-slope ground anchoring: ashlar plinth ALWAYS reaches <= m.skirt (and <= -1.8 m)
const sk = min(m.skirt ?? -2.2, -1.8);
const uphill = m.uphill ?? 0;
const isSteepSlope = uphill > 2.0;

// ── Normalize All Parts & Cull Internal Shared Buried Seams ──────────────────────────────────────
const parts = m.parts.map((raw, pi) => {
  const { pts, roadSet } = normalizePart(raw);
  const top = clampTop(raw.top);
  const bot = max(0, raw.bot || 0);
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
    });
  }
  return { pi, pts, roadSet, top, bot, area, edges };
});

// Detect shared internal edges between parts so buried walls/windows are culled cleanly
for (const pa of parts) {
  for (const ea of pa.edges) {
    if (ea.isRoad || ea.len < 0.08) continue;
    let maxNTop = 0;
    let coveredLen = 0;
    for (const pb of parts) {
      if (pb.pi === pa.pi) continue;
      for (const eb of pb.edges) {
        if (eb.len < 0.08) continue;
        const dp = ea.ux * eb.ux + ea.uy * eb.uy;
        if (dp > -0.82) continue;
        const d1 = distToSeg(ea.mid, eb.p, eb.q);
        const d2 = distToSeg(eb.mid, ea.p, ea.q);
        if (d1 < 0.48 || d2 < 0.48) {
          const tB0 = (eb.q[0] - ea.p[0]) * ea.ux + (eb.q[1] - ea.p[1]) * ea.uy;
          const tB1 = (eb.p[0] - ea.p[0]) * ea.ux + (eb.p[1] - ea.p[1]) * ea.uy;
          const ov = min(ea.len, max(tB0, tB1)) - max(0, min(tB0, tB1));
          if (ov > 0.4) {
            coveredLen += ov;
            if (pb.top > maxNTop) maxNTop = pb.top;
          }
        }
      }
    }
    ea.neighborTop = maxNTop;
    if (coveredLen >= ea.len * 0.55 && maxNTop >= pa.top - 0.6) ea.buried = true;
    if (coveredLen >= ea.len * 0.90 && maxNTop >= pa.top - 0.2) ea.fullBuried = true;
  }
}

// ── 4-Tier Adaptive LOD (strictly ~1,000–3,800 tris, < 160 KB for EVERY building!) ───────────────
const totalRoadLen = parts.reduce((t, p) => t + p.edges.filter((e) => e.isRoad).reduce((u, e) => u + e.len, 0), 0);
const totalRoadArea = parts.reduce((t, p) => t + p.edges.filter((e) => e.isRoad).reduce((u, e) => u + e.len * p.top, 0), 0);
const totalRoadEdges = parts.reduce((t, p) => t + p.edges.filter((e) => e.isRoad).length, 0);
const totalVerts = parts.reduce((t, p) => t + p.pts.length, 0);
const totalParts = parts.length;
const maxPartTopGlobal = max(...parts.map((p) => p.top));
const complexity = totalRoadArea / 12 + totalVerts * 1.15 + totalParts * 12;

const lod =
  isConvent || isSchool ? 0 :
  totalVerts > 200 || totalRoadLen > 185 || totalParts >= 15 || complexity > 420 ? 3 :
  totalVerts > 95 || totalRoadLen > 102 || totalRoadEdges >= 14 || totalParts >= 8 || complexity > 235 ? 2 :
  totalVerts > 52 || totalRoadLen > 64 || totalParts >= 4 || complexity > 145 ? 1 : 0;

const CFG = {
  roadBayStep: [3.35, 4.10, 4.95, 7.60][lod],
  shopBayStep: [3.85, 4.65, 5.65, 9.20][lod],
  nonRoadStep: [4.40, 5.80, 7.60, 13.00][lod],
  nonRoadMinEdge: [4.00, 5.50, 8.00, 18.00][lod],
  bandMinNonRoadLen: [1.0, 2.6, 4.8, 18.0][lod],
  eaveMinNonRoadLen: [1.4, 2.6, 4.5, 18.0][lod],
  doubleCornice: lod <= 1,
  modillions: lod === 0 || (lod === 1 && totalRoadLen < 95),
  modillionStep: max(1.65, totalRoadLen / 24),
  quoins: lod <= 2,
  quoinStep: [1.35, 1.75, 2.25, 3.0][lod],
  quoinMaxCorners: [4, 3, 2, 0][lod],
  quoinMaxCourses: [8, 6, 4, 0][lod],
  pediments: lod <= 1,
  shutters: lod <= 1,
  galeriaMullions: lod <= 2,
  galeriaCorbels: lod === 0,
  balcCorbels: lod === 0 && totalRoadLen < 78,
  awningStripes: [3, 3, 1, 1][lod],
  maxDormersPerEdge: [2, 2, 1, 1][lod],
  maxChimneysTotal: [3, 2, 2, 1][lod],
  galeriaMinEdge: [4.8, 5.8, 7.2, 10.5][lod],
  awningMinEdge: [3.4, 4.4, 5.8, 8.8][lod],
  balcMinEdge: [3.2, 3.8, 4.6, 7.2][lod],
  pilasterMinEdge: [3.2, 4.0, 5.2, 8.0][lod],
  roadBandMinLen: [0.4, 0.9, 1.6, 4.0][lod],
};

// Track portal & chimney quotas across parts
let portalPlaced = false;
let chimneysPlaced = 0;
let bestPortalEdge = null;
for (const pa of parts) {
  if (pa.top < 10.5) continue;
  for (const e of pa.edges) {
    if (e.isRoad && e.len >= 4.8 && (!bestPortalEdge || e.len > bestPortalEdge.len)) bestPortalEdge = e;
  }
}

// Compute slope-aware plinth height so uphill terrain never clips windows/awnings awkwardly
const plinthHeightFor = (top) => {
  if (isConvent) return min(3.4, top * 0.28);
  if (isSchool) return 2.45;
  if (top < 10.5) return min(3.5, top * 0.44);
  const base = archetype === "civic_palace" ? 4.25 : 4.05;
  if (!isSteepSlope) return base;
  // Smoothly raise ashlar socle on steep slopes (Río de la Pila, Sol, Santa Clara, Vargas)
  return round2(min(top * 0.30, base + min(1.50, (uphill - 2.0) * 0.34)));
};

// ── BESPOKE LANDMARK #1: Convento de Las Reparadoras (hist_ensanche_22) ──────────────────────────
const buildConvent = () => {
  // Find primary chapel east gable edge (len ~14.1m on part 1) & long north cloister frontage (~30.8m)
  const mainPart = parts[1] || parts[0];
  let gableEdge = null;
  let longEdge = null;
  for (const e of mainPart.edges) {
    if (!e.isRoad) continue;
    if (e.len > 22 && (!longEdge || e.len > longEdge.len)) longEdge = e;
    if (e.len >= 11 && e.len <= 18 && e.nx > 0.7 && (!gableEdge || e.len > gableEdge.len)) gableEdge = e;
  }
  if (!gableEdge) gableEdge = mainPart.edges.filter((e) => e.isRoad).sort((a, b) => b.len - a.len)[1] || mainPart.edges[0];

  for (const pa of parts) {
    const { pts, edges, top, area } = pa;
    if (pts.length < 3 || area < 3.0) continue;
    const plinthH = 3.15;

    // 1. Heavy hammered-ashlar stone plinth cleanly down to m.skirt + warm golden-limestone convent masonry
    partWalls(pal.plinth, edges, sk, plinthH, { cullBuried: true });
    partWalls(pal.wall, edges, plinthH, top, { cullBuried: true });

    // 2. Horizontal stone water-table belt, upper stringcourse & deep modillioned cornice (+0.46 m)
    const extFilter = (e) => !e.buried && e.neighborTop < top - 0.8 && (e.isRoad || e.len >= 2.2);
    addBand(pal.trim, edges, -0.16, 0.24, 0.24, (e) => e.isRoad && e.len >= 3.0, { bridgeCorners: true });
    addBand(pal.trim, edges, plinthH - 0.20, plinthH + 0.14, 0.30, (e) => !e.buried && (e.isRoad || e.len >= 2.2));
    addBand(pal.trim, edges, top - 0.56, top - 0.28, 0.26, (e) => e.isRoad);
    addBand(pal.trim, edges, top - 0.28, top + 0.18, 0.46, extFilter);
    for (const e of edges) if (e.isRoad && e.len >= 6.0) addModillions(pal.trim, e, top - 0.48, top - 0.26, 0.24, 0.44, 2.15);

    // 3. Alternating cut-limestone corner quoins (+0.22 m)
    addCornerQuoins(pal.quoin, edges, plinthH + 0.16, top - 0.58, 1.25, 0.22, { maxCorners: 5, maxCourses: 7 });

    // 4. Facade details per edge: arched chapel lancets, stone buttresses, rose window & convent portal
    for (const e of edges) {
      if (e.buried || e.len < 2.6) continue;
      const { p, ux, uy, nx, ny, len } = e;

      if (e === gableEdge) {
        // Principal Chapel Facade: carved arched portal + rose window (rosetón) + flanking lancets + espadaña!
        const cm = len / 2;
        // Flanking tall stone buttresses framing the chapel nave
        for (const bt of [1.05, len - 1.05]) {
          edgeBox(pal.plinth, p, ux, uy, nx, ny, bt - 0.38, bt + 0.38, 0.0, 0.44, sk, plinthH + 0.14, { top: false, bottom: false });
          edgeBox(pal.trim, p, ux, uy, nx, ny, bt - 0.32, bt + 0.32, 0.0, 0.36, plinthH + 0.14, top - 0.56, { top: false, bottom: false });
        }

        // Grand carved arched convent portal at center
        const pw = 2.65;
        const p0 = cm - pw / 2, p1 = cm + pw / 2;
        edgeBox(pal.trim, p, ux, uy, nx, ny, p0 - 0.32, p0, 0.0, 0.36, sk, 3.05, { bottom: false });
        edgeBox(pal.trim, p, ux, uy, nx, ny, p1, p1 + 0.32, 0.0, 0.36, sk, 3.05, { bottom: false });
        edgeQuad(pal.door, p, ux, uy, nx, ny, p0 + 0.06, p1 - 0.06, 0.18, 0.06, 2.95);
        edgeBox(pal.brass, p, ux, uy, nx, ny, cm - 0.06, cm + 0.06, 0.18, 0.28, 0.12, 2.92, { back: false });
        addArchedSurround(pal.trim, pal.stained, p, ux, uy, nx, ny, p0, p1, 3.05, 0.30, 0.36, 6, { keystone: true });
        // Classical stone gablet pediment crowning the chapel portal
        edgeBox(pal.trim, p, ux, uy, nx, ny, p0 - 0.50, p1 + 0.50, 0.0, 0.42, 4.72, 4.98);
        addTriangularPediment(pal.trim, p, ux, uy, nx, ny, p0 - 0.52, p1 + 0.52, 0.0, 0.40, 4.98, 6.05);

        // Iconic circular Rose Window (rosetón) centered above the portal (y = 9.2 m)
        const ry = min(top - 3.6, 9.25);
        const rIn = 1.42, rOut = 1.82, rSegs = 12;
        const centerGlass = ePt(p, ux, uy, nx, ny, cm, 0.18, ry);
        for (let k = 0; k < rSegs; k++) {
          const a0 = (k / rSegs) * 2 * PI;
          const a1 = ((k + 1) / rSegs) * 2 * PI;
          const ti0 = cm + rIn * cos(a0), yi0 = ry + rIn * sin(a0);
          const ti1 = cm + rIn * cos(a1), yi1 = ry + rIn * sin(a1);
          const to0 = cm + rOut * cos(a0), yo0 = ry + rOut * sin(a0);
          const to1 = cm + rOut * cos(a1), yo1 = ry + rOut * sin(a1);
          // 3D outer carved stone ring (CCW outward)
          const fi0 = ePt(p, ux, uy, nx, ny, ti0, 0.36, yi0);
          const fi1 = ePt(p, ux, uy, nx, ny, ti1, 0.36, yi1);
          const fo0 = ePt(p, ux, uy, nx, ny, to0, 0.36, yo0);
          const fo1 = ePt(p, ux, uy, nx, ny, to1, 0.36, yo1);
          const bi0 = ePt(p, ux, uy, nx, ny, ti0, 0.0, yi0);
          const bi1 = ePt(p, ux, uy, nx, ny, ti1, 0.0, yi1);
          const bo0 = ePt(p, ux, uy, nx, ny, to0, 0.0, yo0);
          const bo1 = ePt(p, ux, uy, nx, ny, to1, 0.0, yo1);
          s.quad(pal.trim, fi0, fo0, fo1, fi1);
          s.quad(pal.trim, bo0, bo1, fo1, fo0);
          s.quad(pal.trim, fi0, fi1, bi1, bi0);
          // Stained-glass petal cleanly at +0.18 m
          const gi0 = ePt(p, ux, uy, nx, ny, ti0, 0.18, yi0);
          const gi1 = ePt(p, ux, uy, nx, ny, ti1, 0.18, yi1);
          s.tri(pal.stained, centerGlass, gi0, gi1);
        }
        // Central stone tracery cross mullions proud of stained glass (strictly non-overlapping segments!)
        edgeBox(pal.trim, p, ux, uy, nx, ny, cm - 0.10, cm + 0.10, 0.24, 0.34, ry - rIn, ry + rIn, { back: true });
        edgeBox(pal.trim, p, ux, uy, nx, ny, cm - rIn, cm - 0.10, 0.24, 0.34, ry - 0.10, ry + 0.10, { back: true, sides: false });
        edgeBox(pal.trim, p, ux, uy, nx, ny, cm + 0.10, cm + rIn, 0.24, 0.34, ry - 0.10, ry + 0.10, { back: true, sides: false });

        // Flanking tall arched chapel lancet windows on left & right of portal/rose window
        for (const side of [-1, 1]) {
          const lc = cm + side * (len * 0.32);
          const lw = 1.24;
          if (lc - lw / 2 < 1.6 || lc + lw / 2 > len - 1.6) continue;
          edgeBox(pal.trim, p, ux, uy, nx, ny, lc - lw / 2 - 0.14, lc + lw / 2 + 0.14, 0.0, 0.28, 4.30, 4.54);
          edgeQuad(pal.stained, p, ux, uy, nx, ny, lc - lw / 2, lc + lw / 2, 0.18, 4.54, 8.85);
          addArchedSurround(pal.trim, pal.stained, p, ux, uy, nx, ny, lc - lw / 2, lc + lw / 2, 8.85, 0.20, 0.30, 4);
        }

        // Classic Cantabrian Stone Bell Gable (Espadaña) rising above the chapel front cornice!
        const espW = 4.9, espD0 = -0.82, espD1 = 0.22;
        const eb0 = top + 0.16;
        // Solid ashlar bell-gable plinth + stepped shoulders
        edgeBox(pal.wall, p, ux, uy, nx, ny, cm - espW / 2 - 0.45, cm + espW / 2 + 0.45, espD0, espD1, eb0 - 0.2, eb0 + 1.15, { back: true });
        edgeBox(pal.trim, p, ux, uy, nx, ny, cm - espW / 2 - 0.58, cm + espW / 2 + 0.58, espD0 - 0.08, espD1 + 0.12, eb0 + 1.15, eb0 + 1.42, { back: true });
        // Three stone belfry piers framing two open bell arches
        const archW = 1.12, pierW = 0.72;
        const pierCenters = [cm - archW - pierW, cm, cm + archW + pierW];
        for (const pc of pierCenters) {
          edgeBox(pal.wall, p, ux, uy, nx, ny, pc - pierW / 2, pc + pierW / 2, espD0, espD1, eb0 + 1.42, eb0 + 3.65, { back: true });
        }
        // Hanging bronze bells inside the two openings
        for (const bc of [cm - (archW + pierW) / 2, cm + (archW + pierW) / 2]) {
          const bPos = [p[0] + ux * bc + nx * ((espD0 + espD1) / 2), p[1] + uy * bc + ny * ((espD0 + espD1) / 2)];
          turned(pal.brass, bPos[0], bPos[1], [
            [eb0 + 2.18, 0.34],
            [eb0 + 2.38, 0.28],
            [eb0 + 2.92, 0.16],
            [eb0 + 3.12, 0.08],
          ], 6);
          edgeBox(pal.iron, p, ux, uy, nx, ny, bc - archW * 0.46, bc + archW * 0.46, (espD0 + espD1) / 2 - 0.06, (espD0 + espD1) / 2 + 0.06, eb0 + 3.08, eb0 + 3.24, { back: true });
        }
        // Upper belfry lintel cornice + classical stone pediment + crowning cross + flanking pinnacles
        edgeBox(pal.trim, p, ux, uy, nx, ny, cm - espW / 2 - 0.25, cm + espW / 2 + 0.25, espD0 - 0.08, espD1 + 0.12, eb0 + 3.65, eb0 + 4.02, { back: true });
        addTriangularPediment(pal.wall, p, ux, uy, nx, ny, cm - espW / 2, cm + espW / 2, espD0, espD1, eb0 + 4.02, eb0 + 5.45, { back: true });
        // Flanking carved stone pinnacles on shoulders
        for (const side of [-1, 1]) {
          const px = cm + side * (espW / 2 + 0.20);
          edgeBox(pal.trim, p, ux, uy, nx, ny, px - 0.20, px + 0.20, espD0 + 0.15, espD1 - 0.15, eb0 + 1.42, eb0 + 2.35, { back: true });
          addTriangularPediment(pal.trim, p, ux, uy, nx, ny, px - 0.22, px + 0.22, espD0 + 0.12, espD1 - 0.12, eb0 + 2.35, eb0 + 2.95, { back: true });
        }
        // Crowning bronze/gilt Latin cross above the espadaña pediment (non-overlapping arms!)
        const cD0 = (espD0 + espD1) / 2 - 0.08, cD1 = (espD0 + espD1) / 2 + 0.08;
        edgeBox(pal.brass, p, ux, uy, nx, ny, cm - 0.08, cm + 0.08, cD0, cD1, eb0 + 5.38, eb0 + 6.95, { back: true });
        edgeBox(pal.brass, p, ux, uy, nx, ny, cm - 0.56, cm - 0.08, cD0, cD1, eb0 + 6.22, eb0 + 6.38, { back: true });
        edgeBox(pal.brass, p, ux, uy, nx, ny, cm + 0.08, cm + 0.56, cD0, cD1, eb0 + 6.22, eb0 + 6.38, { back: true });
        continue;
      }

      // Cloister & nave road/exterior facades: rhythmic stone buttresses + arched chapel windows!
      const isMainRoad = e.isRoad;
      const step = isMainRoad ? 4.45 : 5.4;
      const count = max(1, floor((len - 1.6) / step));
      const bay = (len - 1.6) / count;
      const winW = min(1.38, bay * 0.44);

      // Vertical stone buttresses between bays on road edges
      if (isMainRoad && count >= 2) {
        for (let k = 0; k <= count; k++) {
          const bt = 0.8 + k * bay;
          edgeBox(pal.trim, p, ux, uy, nx, ny, bt - 0.20, bt + 0.20, 0.0, 0.28, plinthH + 0.14, top - 0.56, { top: false, bottom: false });
        }
      }

      const portalK = e === longEdge ? floor(count / 2) : -1;
      for (let k = 0; k < count; k++) {
        const c = 0.8 + (k + 0.5) * bay;
        const w0 = c - winW / 2, w1 = c + winW / 2;

        // Ground-floor arched convent grille windows or side arched doorway
        if (isMainRoad) {
          if (k === portalK) {
            edgeQuad(pal.door, p, ux, uy, nx, ny, c - 0.95, c + 0.95, 0.18, 0.10, 2.55);
            addArchedSurround(pal.trim, pal.stained, p, ux, uy, nx, ny, c - 0.95, c + 0.95, 2.55, 0.22, 0.30, 4);
          } else {
            edgeBox(pal.trim, p, ux, uy, nx, ny, w0 - 0.10, w1 + 0.10, 0.0, 0.24, 1.02, 1.20, { bottom: false });
            edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, 1.20, 2.48);
          }
        }

        // Upper floor(s): tall arched chapel lancets on road edges, clean windows on side walls
        if (top >= 12.5) {
          if (isMainRoad) {
            edgeBox(pal.trim, p, ux, uy, nx, ny, w0 - 0.12, w1 + 0.12, 0.0, 0.26, 4.10, 4.32);
            edgeQuad(pal.stained, p, ux, uy, nx, ny, w0, w1, 0.18, 4.32, 7.65);
            addArchedSurround(pal.trim, pal.stained, p, ux, uy, nx, ny, w0, w1, 7.65, 0.20, 0.28, 3, { keystone: false });

            edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, 9.95, 11.65);
            edgeBox(pal.trim, p, ux, uy, nx, ny, w0 - 0.12, w1 + 0.12, 0.0, 0.26, 11.65, 11.88);
          } else {
            edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, 4.6, 7.2);
            edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, 9.4, 11.4);
          }
        } else {
          // Lower wing (part 0, top=11 m)
          edgeBox(pal.trim, p, ux, uy, nx, ny, w0 - 0.10, w1 + 0.10, 0.0, 0.24, 4.35, 4.55);
          edgeQuad(pal.stained, p, ux, uy, nx, ny, w0, w1, 0.18, 4.55, 7.75);
          if (isMainRoad) addArchedSurround(pal.trim, pal.stained, p, ux, uy, nx, ny, w0, w1, 7.75, 0.18, 0.26, 3, { keystone: false });
        }
      }
    }

    // 5. Warm Cantabrian terracotta clay-tile roof + cloister lantern / chimneys
    const roofRise = top >= 13 ? 2.85 : 2.15;
    if (isSafeHip(pts, 0.54)) {
      addSafeHipRoof(pal.roof, pal.trim, pts, edges, top + 0.18, top + roofRise, 0.54, 0.42);
    } else {
      addMansardSkirt(pal.roof, pal.trim, pts, edges, top + 0.18, top + roofRise * 0.78, 0.42, 1.6);
    }
    if (pa === mainPart) {
      const c = polyCentroid(pts);
      if (pointInPoly(c, pts) && minDistToPolyEdge(c, pts) >= 1.8) {
        const lBase = top + roofRise * 0.72;
        turned(pal.trim, c[0], c[1], [[lBase - 0.4, 1.65], [lBase + 1.5, 1.55], [lBase + 1.75, 1.75]], 8);
        turned(pal.stained, c[0], c[1], [[lBase + 0.25, 1.78], [lBase + 1.30, 1.78]], 8, { cap: false, base: false });
        turned(pal.roof, c[0], c[1], [[lBase + 1.75, 1.82], [lBase + 3.25, 0.12]], 8);
        turned(pal.brass, c[0], c[1], [[lBase + 3.25, 0.14], [lBase + 4.35, 0.04]], 6);
      }
    }
  }
};

// ── BESPOKE LANDMARK #2: CEIP Magallanes (hist_ensanche_43) ──────────────────────────────────────
const buildMagallanesSchool = () => {
  const pa = parts[0];
  const { pts, edges, top } = pa;
  const plinthH = 2.45;

  // 1. Dressed ashlar limestone socle down to m.skirt + warm red-brick early-20th-c. school masonry
  partWalls(pal.plinth, edges, sk, plinthH, { cullBuried: false });
  partWalls(pal.wall, edges, plinthH, top, { cullBuried: false });

  // 2. Bold limestone horizontal courses (water-table, belt, mid-floor stringcourse, modillioned cornice)
  addBand(pal.trim, edges, -0.14, 0.22, 0.24, (e) => e.isRoad);
  addBand(pal.trim, edges, plinthH - 0.22, plinthH + 0.16, 0.30);
  addBand(pal.trim, edges, 6.20, 6.46, 0.26, (e) => e.isRoad || e.len >= 5.0);
  addBand(pal.trim, edges, top - 0.56, top - 0.28, 0.26, (e) => e.isRoad);
  addBand(pal.trim, edges, top - 0.28, top + 0.16, 0.46);
  for (const e of edges) if (e.isRoad) addModillions(pal.trim, e, top - 0.46, top - 0.26, 0.24, 0.44, 1.35);

  // 3. Alternating limestone corner quoins (+0.22 m)
  addCornerQuoins(pal.quoin, edges, plinthH + 0.18, top - 0.58, 0.88, 0.22, { maxCorners: 10 });

  // 4. Identify the 43.7m main Calle Magallanes facade (longest road edge)
  const mainEdge = edges.filter((e) => e.isRoad).sort((a, b) => b.len - a.len)[0];

  for (const e of edges) {
    if (e.len < 3.2) continue;
    const { p, ux, uy, nx, ny, len } = e;

    if (e === mainEdge) {
      // Tri-partite symmetrical schoolhouse facade: central entrance pavilion + two flanking pavilions!
      const cm = len / 2;
      const pavCenterW = 9.2;
      const pavEndW = 6.2;
      const pavs = [
        { t0: 0.75, t1: 0.75 + pavEndW, d: 0.34, isCenter: false },
        { t0: cm - pavCenterW / 2, t1: cm + pavCenterW / 2, d: 0.44, isCenter: true },
        { t0: len - 0.75 - pavEndW, t1: len - 0.75, d: 0.34, isCenter: false },
      ];

      for (const pv of pavs) {
        const pm = (pv.t0 + pv.t1) / 2;
        const pw = pv.t1 - pv.t0;
        // Projecting stone-trimmed avant-corps volume + classical triangular stone pediment!
        edgeBox(pal.plinth, p, ux, uy, nx, ny, pv.t0, pv.t1, 0.0, pv.d, sk, plinthH + 0.16, { top: false, bottom: false });
        edgeBox(pv.isCenter ? pal.trim : pal.wall, p, ux, uy, nx, ny, pv.t0, pv.t1, 0.0, pv.d, plinthH + 0.16, top + 0.16, { bottom: false });
        // Flanking limestone pilasters on each pavilion
        edgeBox(pal.quoin, p, ux, uy, nx, ny, pv.t0, pv.t0 + 0.56, pv.d, pv.d + 0.12, plinthH + 0.16, top - 0.28, { back: false });
        edgeBox(pal.quoin, p, ux, uy, nx, ny, pv.t1 - 0.56, pv.t1, pv.d, pv.d + 0.12, plinthH + 0.16, top - 0.28, { back: false });
        // Bold cornice entablature & symmetrical classical triangular pediment!
        edgeBox(pal.trim, p, ux, uy, nx, ny, pv.t0 - 0.24, pv.t1 + 0.24, 0.0, pv.d + 0.26, top - 0.26, top + 0.24);
        const pedRise = pv.isCenter ? 2.55 : 1.75;
        addTriangularPediment(pal.trim, p, ux, uy, nx, ny, pv.t0 - 0.22, pv.t1 + 0.22, 0.0, pv.d + 0.22, top + 0.24, top + 0.24 + pedRise);

        if (pv.isCenter) {
          // Grand arched school entrance portal + fanlight + upper tripartite ceremonial windows + clock oculus!
          const dw = 2.85;
          edgeQuad(pal.door, p, ux, uy, nx, ny, pm - dw / 2, pm + dw / 2, pv.d + 0.18, 0.10, 3.05);
          edgeBox(pal.brass, p, ux, uy, nx, ny, pm - 0.06, pm + 0.06, pv.d + 0.18, pv.d + 0.28, 0.12, 3.00, { back: false });
          addArchedSurround(pal.quoin, pal.glass, p, ux, uy, nx, ny, pm - dw / 2, pm + dw / 2, 3.05, 0.28, pv.d + 0.30, 6, { d0: pv.d, glassD: pv.d + 0.18 });
          // Stone balcony above school entrance
          addBalcony(pal.quoin, pal.iron, p, ux, uy, nx, ny, pm - 2.35, pm + 2.35, 6.20, 6.48, pv.d + 0.64, { corbels: true });
          // Three tall piano-nobile arched windows above entrance
          for (const off of [-2.2, 0, 2.2]) {
            const wc = pm + off;
            edgeQuad(pal.glass, p, ux, uy, nx, ny, wc - 0.68, wc + 0.68, pv.d + 0.18, 6.52, 8.95);
            addArchedSurround(pal.quoin, pal.glass, p, ux, uy, nx, ny, wc - 0.68, wc + 0.68, 8.95, 0.18, pv.d + 0.28, 4, { d0: pv.d, glassD: pv.d + 0.18 });
          }
          // Framed school clock medallion in central pediment tympanum (glass strictly +0.18 m proud of pediment face!)
          const pedD = pv.d + 0.22;
          edgeBox(pal.brass, p, ux, uy, nx, ny, pm - 0.62, pm + 0.62, pedD, pedD + 0.22, top + 0.72, top + 0.86, { back: false });
          edgeBox(pal.brass, p, ux, uy, nx, ny, pm - 0.62, pm + 0.62, pedD, pedD + 0.22, top + 1.78, top + 1.92, { back: false });
          edgeBox(pal.brass, p, ux, uy, nx, ny, pm - 0.62, pm - 0.48, pedD, pedD + 0.22, top + 0.86, top + 1.78, { back: false });
          edgeBox(pal.brass, p, ux, uy, nx, ny, pm + 0.48, pm + 0.62, pedD, pedD + 0.22, top + 0.86, top + 1.78, { back: false });
          edgeQuad(pal.galGlass, p, ux, uy, nx, ny, pm - 0.48, pm + 0.48, pedD + 0.18, top + 0.86, top + 1.78);
        } else {
          // End pavilion paired classroom windows with stone sills & pediments
          for (const off of [-1.25, 1.25]) {
            const wc = pm + off;
            for (const [y0, y1] of [[2.85, 5.45], [6.85, 9.45]]) {
              edgeBox(pal.trim, p, ux, uy, nx, ny, wc - 0.88, wc + 0.88, pv.d, pv.d + 0.22, y0 - 0.18, y0, { back: false });
              edgeQuad(pal.glass, p, ux, uy, nx, ny, wc - 0.74, wc + 0.74, pv.d + 0.18, y0, y1);
              edgeBox(pal.trim, p, ux, uy, nx, ny, wc - 0.88, wc + 0.88, pv.d, pv.d + 0.24, y1, y1 + 0.24, { back: false });
            }
          }
        }
      }

      // Recessed red-brick classroom wings between the 3 classical pavilions
      const wings = [
        [pavs[0].t1 + 0.6, pavs[1].t0 - 0.6],
        [pavs[1].t1 + 0.6, pavs[2].t0 - 0.6],
      ];
      for (const [wt0, wt1] of wings) {
        const wLen = wt1 - wt0;
        if (wLen < 2.4) continue;
        const nBays = max(2, floor(wLen / 3.1));
        const bStep = wLen / nBays;
        const ww = min(1.75, bStep * 0.56);
        for (let k = 0; k < nBays; k++) {
          const wc = wt0 + (k + 0.5) * bStep;
          const x0 = wc - ww / 2, x1 = wc + ww / 2;
          // Stone pier pilasters between bays
          if (k > 0) {
            const px = wt0 + k * bStep;
            edgeBox(pal.trim, p, ux, uy, nx, ny, px - 0.18, px + 0.18, 0.0, 0.24, plinthH + 0.16, top - 0.56, { top: false, bottom: false });
          }
          // Ground & upper tall multi-pane school windows with carved stone lintel keystones & sills
          for (const [y0, y1] of [[2.85, 5.48], [6.85, 9.48]]) {
            edgeBox(pal.trim, p, ux, uy, nx, ny, x0 - 0.12, x1 + 0.12, 0.0, 0.26, y0 - 0.18, y0);
            edgeQuad(pal.glass, p, ux, uy, nx, ny, x0, x1, 0.18, y0, y1);
            edgeBox(pal.trim, p, ux, uy, nx, ny, x0 - 0.14, x1 + 0.14, 0.0, 0.26, y1, y1 + 0.24);
            edgeBox(pal.quoin, p, ux, uy, nx, ny, wc - 0.16, wc + 0.16, 0.0, 0.32, y1 - 0.04, y1 + 0.34);
          }
        }
      }
      continue;
    }

    // Secondary road & courtyard facades of CEIP Magallanes
    const step = e.isRoad ? 3.5 : 4.6;
    const count = max(1, floor((len - 1.6) / step));
    const bay = (len - 1.6) / count;
    const ww = min(1.62, bay * 0.50);
    for (let k = 0; k < count; k++) {
      const wc = 0.8 + (k + 0.5) * bay;
      const x0 = wc - ww / 2, x1 = wc + ww / 2;
      for (const [y0, y1] of [[2.90, 5.45], [6.90, 9.45]]) {
        if (e.isRoad) {
          edgeBox(pal.trim, p, ux, uy, nx, ny, x0 - 0.10, x1 + 0.10, 0.0, 0.24, y0 - 0.16, y0);
          edgeBox(pal.trim, p, ux, uy, nx, ny, x0 - 0.12, x1 + 0.12, 0.0, 0.26, y1, y1 + 0.22);
        }
        edgeQuad(pal.glass, p, ux, uy, nx, ny, x0, x1, 0.18, y0, y1);
      }
    }
  }

  // 5. Hipped terracotta clay tile roof + central schoolhouse ridge cupola/ventilator!
  const roofRise = 2.65;
  if (isSafeHip(pts, 0.52)) {
    addSafeHipRoof(pal.roof, pal.trim, pts, edges, top + 0.16, top + roofRise, 0.52, 0.44);
  } else {
    addMansardSkirt(pal.roof, pal.trim, pts, edges, top + 0.16, top + 2.15, 0.44, 1.5);
  }
  const c = polyCentroid(pts);
  if (pointInPoly(c, pts) && minDistToPolyEdge(c, pts) >= 2.0) {
    const baseY = top + roofRise - 0.35;
    turned(pal.trim, c[0], c[1], [[baseY - 0.4, 1.75], [baseY + 1.8, 1.65], [baseY + 2.08, 1.88]], 8);
    turned(pal.glass, c[0], c[1], [[baseY + 0.35, 1.88], [baseY + 1.55, 1.88]], 8, { cap: false, base: false });
    turned(pal.zinc, c[0], c[1], [[baseY + 2.08, 1.92], [baseY + 3.25, 1.15], [baseY + 4.35, 0.12]], 8);
    turned(pal.brass, c[0], c[1], [[baseY + 4.35, 0.14], [baseY + 5.55, 0.04]], 6);
  }
};

// ── Road-Facing Ground Floor Builder (Rusticated Bajos Comerciales + Arched Portales + Striped Toldos) ──
const buildRoadGroundFloor = (e, plinthH, partTop) => {
  const { p, ux, uy, nx, ny, len } = e;
  if (len < 2.2) return;

  // Deep-slope stone retaining water-table band(s) so steep downhill foundations look authentically rusticated!
  if (sk < -3.2 && lod <= 2 && len >= 3.6) {
    edgeBox(pal.trim, p, ux, uy, nx, ny, 0.0, len, 0.0, 0.26, -0.16, 0.24, { sides: false });
    if (sk < -6.2 && lod <= 1 && len >= 5.0) {
      edgeBox(pal.trim, p, ux, uy, nx, ny, 0.0, len, 0.0, 0.24, -3.55, -3.22, { sides: false });
    }
  }

  const baySpacing = CFG.shopBayStep;
  const count = max(1, floor((len - 0.9) / baySpacing));
  const step = (len - 0.9) / count;
  const shopTop = min(plinthH - 0.44, 3.55);
  // On very steep slopes (Río de la Pila, Calle del Sol, Santa Clara), raise sill cleanly so ground never clips glass
  const shopBot = isSteepSlope ? min(1.15, 0.48 + (uphill - 2.0) * 0.14) : 0.44;
  if (shopTop - shopBot < 1.35) return;

  const portalIdx = !portalPlaced && bestPortalEdge === e && count >= 1 ? floor(count / 2) : -1;
  if (portalIdx >= 0) portalPlaced = true;

  const pilW = min(0.50, step * 0.16);
  const pilD = 0.30;
  const isCivicStyle = archetype === "civic_palace" || isOnce;

  // Continuous dark metal/bronze shopfront fascia header & sill strictly behind +0.30 m stone pilasters
  edgeBox(pal.frame, p, ux, uy, nx, ny, 0.42, len - 0.42, 0.0, 0.24, shopTop - 0.24, shopTop + 0.06, { sides: false });
  if (lod <= 1) {
    edgeBox(pal.frame, p, ux, uy, nx, ny, 0.42, len - 0.42, 0.0, 0.23, max(0.14, shopBot - 0.26), shopBot, { sides: false });
  }

  // Rusticated stone pilasters dividing bays (running cleanly all the way down to m.skirt!)
  if (len >= CFG.pilasterMinEdge) {
    for (let k = 0; k <= count; k++) {
      const c = 0.45 + k * step;
      const t0 = max(0.02, c - pilW / 2), t1 = min(len - 0.02, c + pilW / 2);
      edgeBox(pal.plinth, p, ux, uy, nx, ny, t0, t1, 0.0, pilD, sk, plinthH - 0.18, { top: false, bottom: false });
      // Carved stone pilaster capital on compact/medium buildings
      if (lod === 0 && partTop >= 12) {
        edgeBox(pal.trim, p, ux, uy, nx, ny, max(0.0, t0 - 0.05), min(len, t1 + 0.05), 0.0, pilD + 0.08, plinthH - 0.48, plinthH - 0.18);
      }
    }
  }

  for (let k = 0; k < count; k++) {
    const a0 = 0.45 + k * step + pilW / 2 + 0.08;
    const a1 = 0.45 + (k + 1) * step - pilW / 2 - 0.08;
    const bw = a1 - a0;
    if (bw < 0.92) continue;

    if (k === portalIdx) {
      // Carved Arched Portal (stone arch voussoirs + keystone + carved timber double door + brass transom + fanlight!)
      const d0 = a0 + min(0.18, bw * 0.08), d1 = a1 - min(0.18, bw * 0.08);
      const dw = d1 - d0;
      const archR = min(0.95, dw / 2);
      const springY = max(shopBot + 1.45, shopTop - archR - 0.18);
      edgeQuad(pal.door, p, ux, uy, nx, ny, d0, d1, 0.18, max(0.08, shopBot - 0.30), springY);
      edgeBox(pal.brass, p, ux, uy, nx, ny, d0 - 0.04, d1 + 0.04, 0.0, 0.27, springY - 0.10, springY + 0.04);
      if (lod <= 2 && dw >= 1.1 && springY + archR <= plinthH - 0.10) {
        addArchedSurround(pal.trim, pal.glass, p, ux, uy, nx, ny, d0, d1, springY, 0.22, 0.34, lod === 0 ? 6 : 4, { keystone: true });
      } else {
        edgeBox(pal.trim, p, ux, uy, nx, ny, d0 - 0.10, d1 + 0.10, 0.0, 0.34, shopTop - 0.16, shopTop + 0.16);
        edgeQuad(pal.glass, p, ux, uy, nx, ny, d0, d1, 0.18, springY + 0.04, shopTop - 0.18);
      }
    } else if (isCivicStyle && lod <= 1 && bw >= 1.25 && shopTop >= 3.2) {
      // Arched civic/institutional ground-floor arcade windows
      const w0 = a0 + 0.10, w1 = a1 - 0.10;
      const archR = min(0.85, (w1 - w0) / 2);
      const springY = shopTop - archR - 0.14;
      edgeQuad(pal.shopGlass, p, ux, uy, nx, ny, w0, w1, 0.18, shopBot, springY);
      addArchedSurround(pal.trim, pal.shopGlass, p, ux, uy, nx, ny, w0, w1, springY, 0.20, 0.30, 4, { keystone: true });
    } else {
      // Traditional Santander commercial shopfront + striped 3D toldo (+0.95 m)!
      edgeQuad(pal.shopGlass, p, ux, uy, nx, ny, a0, a1, 0.18, shopBot, shopTop - 0.24);
      const awningChance = isCivicStyle ? 0.0 : archetype === "cantabrian_warm" ? 0.78 : 0.72;
      const awSeed = hash01(`${m.id}:aw:${e.pi}:${e.i}:${k}`);
      const safeAwning = !isSteepSlope || uphill <= 4.2;
      if (safeAwning && partTop >= 10 && len >= CFG.awningMinEdge && bw >= 1.45 && awSeed < awningChance) {
        const [awA, awB] = pick(pal.awningPairs, `${m.id}:awc:${e.pi}:${k >> 1}`);
        addStripedAwning(awA, awB, p, ux, uy, nx, ny, a0 - 0.02, a1 + 0.02, shopTop - 0.14, 0.56, 0.95, 0.24, CFG.awningStripes);
      }
    }
  }
};

// ── Road-Facing Upper Floors (Galerías +0.80 m, Balcones Corridos +0.64 m, Pediments, Shutters) ──
const buildRoadUpperFloors = (e, plinthH, top) => {
  const { p, ux, uy, nx, ny, len } = e;
  if (len < 2.5 || top < plinthH + 2.5) return;

  const floorH = 3.22;
  const floors = [];
  for (let y = plinthH + 0.56; y + 1.85 <= top - 0.70; y += floorH) {
    floors.push({ yBot: y, yTop: y + 1.92, floorBase: y - 0.56 });
  }
  if (!floors.length) return;

  const numFloors = floors.length;
  // Leave clean corner clearance >= 0.72 m so alternating corner stone quoins never collide with bays!
  const sidePad = CFG.quoins && len >= 4.2 ? 0.78 : 0.52;
  const usable = len - sidePad * 2;
  if (usable < 1.3) return;
  const count = max(1, floor(usable / CFG.roadBayStep));
  const step = usable / count;
  const winW = min(1.48, step * 0.45);

  const isBourgeois = archetype === "bourgeois_palace" || archetype === "civic_palace";
  const isWarmBlock = archetype === "cantabrian_warm";
  const isBrickEnsanche = archetype === "ensanche_brick_stone";

  // Assign mutually exclusive bay roles ("galeria" | "balcony" | "window") -> zero overlap!
  const bayRoles = [];
  const wantsGalerias =
    !isConsejeria &&
    !isNumancia &&
    numFloors >= 2 &&
    len >= CFG.galeriaMinEdge &&
    (isBourgeois || isBrickEnsanche || isAviche || isOnce || (isWarmBlock && r1 < 0.68));

  for (let k = 0; k < count; k++) {
    let role = "window";
    if (wantsGalerias) {
      if (count === 1) {
        role = len >= CFG.galeriaMinEdge ? "galeria" : "balcony";
      } else if (count === 2) {
        role = (k === 0 && r2 < 0.5) || (k === 1 && r2 >= 0.5) ? "galeria" : "balcony";
      } else if (isAviche || isBrickEnsanche) {
        role = k % 2 === 0 ? "galeria" : "balcony";
      } else if (isBourgeois) {
        const isEnd = k === 0 || k === count - 1;
        const isCenter = count >= 5 && k === floor(count / 2);
        role = isEnd || isCenter ? "galeria" : "balcony";
      } else {
        role = k === floor(count / 2) ? "galeria" : "balcony";
      }
    } else if (isConsejeria || isNumancia) {
      role = count >= 3 && (k === 0 || k === count - 1) ? "window" : "balcony";
    } else {
      role = "balcony";
    }
    bayRoles.push(role);
  }

  // Giant-order classical stone pilasters on Consejería & select grand Ensanche palaces
  if ((isConsejeria || isNumancia || (isBourgeois && r1 < 0.25 && lod === 0)) && count >= 2 && numFloors >= 2 && len >= 5.2) {
    const pilW = min(0.42, step * 0.12);
    const pilStride = lod >= 2 ? 2 : 1;
    for (let k = 0; k <= count; k += pilStride) {
      const c = sidePad + k * step;
      edgeBox(pal.trim, p, ux, uy, nx, ny, c - pilW / 2, c + pilW / 2, 0.0, 0.28, plinthH + 0.14, top - 0.56, { top: false, bottom: false });
    }
  }

  // Group consecutive non-galería bays into continuous wrought-iron balcones corridos (+0.64 m!)
  const runs = [];
  let cur = null;
  for (let k = 0; k < count; k++) {
    if (bayRoles[k] !== "galeria") {
      const c = sidePad + (k + 0.5) * step;
      const a0 = c - step * 0.44, a1 = c + step * 0.44;
      if (!cur) cur = { t0: a0, t1: a1, hasBalcBay: bayRoles[k] === "balcony" };
      else { cur.t1 = a1; cur.hasBalcBay = cur.hasBalcBay || bayRoles[k] === "balcony"; }
    } else if (cur) {
      runs.push(cur);
      cur = null;
    }
  }
  if (cur) runs.push(cur);

  const useBalconCorrido = runs.length > 0 && (isWarmBlock || isBourgeois || isAviche || isOnce || lod >= 1);

  const balcFloorActive = (fi) => {
    if (fi === 0) return true; // Noble floor (planta principal) always carries signature iron balcony!
    if (numFloors >= 4 && fi === numFloors - 1 && lod <= 2) return true; // Crowning balcony!
    if (lod === 0 && numFloors >= 5 && fi === floor(numFloors / 2)) return true; // Mid balcony on tall compact blocks!
    if (isWarmBlock && lod === 0 && numFloors === 3 && fi === 2) return true;
    return false;
  };

  if (useBalconCorrido && len >= CFG.balcMinEdge) {
    for (let fi = 0; fi < numFloors; fi++) {
      const fl = floors[fi];
      if (balcFloorActive(fi)) {
        const slabY0 = fl.floorBase + 0.10, slabY1 = fl.floorBase + 0.34;
        for (const run of runs) {
          if (!run.hasBalcBay) continue;
          addBalcony(pal.trim, pal.iron, p, ux, uy, nx, ny, run.t0, run.t1, slabY0, slabY1, 0.64, { corbels: CFG.balcCorbels && fi === 0 });
        }
      } else if (lod === 0) {
        // Molded continuous stone sill stringcourse on non-balcony floors
        for (const run of runs) {
          edgeBox(pal.trim, p, ux, uy, nx, ny, run.t0, run.t1, 0.0, 0.24, fl.yBot - 0.18, fl.yBot);
        }
      }
    }
  }

  // Build each upper bay cleanly
  for (let k = 0; k < count; k++) {
    const c = sidePad + (k + 0.5) * step;
    const role = bayRoles[k];

    if (role === "galeria") {
      // Multi-story White Cantabrian Galería (+0.80 m deep, mullions, transoms & stone corbels!)
      const gw = min(2.58, step * 0.72);
      const g0 = c - gw / 2, g1 = c + gw / 2;
      const gd = 0.80;
      const gy0 = plinthH + 0.22;
      const gy1 = floors[numFloors - 1].yTop + 0.34;

      // Solid painted wood galería box + molded stone base + crowning cornice cap
      edgeBox(pal.galeria, p, ux, uy, nx, ny, g0, g1, 0.0, gd, gy0, gy1);
      edgeBox(pal.trim, p, ux, uy, nx, ny, g0 - 0.08, g1 + 0.08, 0.0, gd + 0.12, gy0 - 0.22, gy0);
      edgeBox(pal.trim, p, ux, uy, nx, ny, g0 - 0.10, g1 + 0.10, 0.0, gd + 0.16, gy1, gy1 + 0.28);

      // Sculpted underside stone corbel brackets supporting the cantilevered galería
      if (CFG.galeriaCorbels && gw >= 1.5) {
        for (const cx of [g0 + 0.22, (g0 + g1) / 2, g1 - 0.22]) {
          edgeBox(pal.trim, p, ux, uy, nx, ny, cx - 0.11, cx + 0.11, 0.0, gd - 0.08, gy0 - 0.52, gy0 - 0.22, { top: false });
        }
      }

      const splitMullion = CFG.galeriaMullions && gw >= 1.72;
      const hasTransom = lod === 0 && numFloors <= 5 && gw >= 1.85;
      const mid = (g0 + g1) / 2;
      // Single continuous vertical 3D center mullion spanning the whole galería (authentic & super crisp!)
      if (splitMullion) {
        edgeBox(pal.galeria, p, ux, uy, nx, ny, mid - 0.06, mid + 0.06, gd, gd + 0.24, gy0, gy1, { back: false, top: false, bottom: false });
      }
      for (let fi = 0; fi < numFloors; fi++) {
        const fl = floors[fi];
        // Horizontal spandrel molding band between floors (strictly outside window apertures)
        if (fi > 0 && (lod <= 1 || fi % 2 === 0)) {
          edgeBox(pal.trim, p, ux, uy, nx, ny, g0 - 0.04, g1 + 0.04, gd, gd + 0.14, fl.floorBase + 0.08, fl.floorBase + 0.32, { back: false, sides: false });
        }
        const pad = 0.20;
        const paneY0 = fl.yBot - 0.04;
        const paneY1 = fl.yTop + 0.08;

        if (splitMullion) {
          if (hasTransom) {
            const trY0 = paneY1 - 0.52, trY1 = paneY1 - 0.42;
            edgeBox(pal.galeria, p, ux, uy, nx, ny, g0 + pad, g1 - pad, gd, gd + 0.24, trY0, trY1, { back: false, sides: false });
            edgeQuad(pal.galGlass, p, ux, uy, nx, ny, g0 + pad, mid - 0.06, gd + 0.18, paneY0, trY0);
            edgeQuad(pal.galGlass, p, ux, uy, nx, ny, mid + 0.06, g1 - pad, gd + 0.18, paneY0, trY0);
            edgeQuad(pal.galGlass, p, ux, uy, nx, ny, g0 + pad, mid - 0.06, gd + 0.18, trY1, paneY1);
            edgeQuad(pal.galGlass, p, ux, uy, nx, ny, mid + 0.06, g1 - pad, gd + 0.18, trY1, paneY1);
          } else {
            edgeQuad(pal.galGlass, p, ux, uy, nx, ny, g0 + pad, mid - 0.06, gd + 0.18, paneY0, paneY1);
            edgeQuad(pal.galGlass, p, ux, uy, nx, ny, mid + 0.06, g1 - pad, gd + 0.18, paneY0, paneY1);
          }
        } else {
          edgeQuad(pal.galGlass, p, ux, uy, nx, ny, g0 + pad, g1 - pad, gd + 0.18, paneY0, paneY1);
        }
      }
      continue;
    }

    // Window or French-door balcony bay
    const w0 = c - winW / 2, w1 = c + winW / 2;
    // Wooden shutters on historic Cantabrian warm blocks (strictly flanking glass, zero overlap!)
    const wantsShutters = CFG.shutters && isWarmBlock && (step - winW) >= 0.85;
    const shW = min(0.34, (step - winW) * 0.34);

    for (let fi = 0; fi < numFloors; fi++) {
      const fl = floors[fi];
      const hasIndivBalc = !useBalconCorrido && role === "balcony" && balcFloorActive(fi);
      const isBalcFloor = hasIndivBalc || (useBalconCorrido && balcFloorActive(fi) && len >= CFG.balcMinEdge);

      if (hasIndivBalc) {
        const bw0 = c - min(step * 0.42, winW * 0.78);
        const bw1 = c + min(step * 0.42, winW * 0.78);
        const slabY0 = fl.floorBase + 0.10, slabY1 = fl.floorBase + 0.34;
        addBalcony(pal.trim, pal.iron, p, ux, uy, nx, ny, bw0, bw1, slabY0, slabY1, 0.64, { corbels: CFG.balcCorbels && fi === 0 });
      }

      const glassBot = isBalcFloor ? fl.floorBase + 0.38 : fl.yBot;
      const glassTop = isBalcFloor ? fl.yTop + 0.06 : fl.yTop;

      // Glazing strictly at +0.18 m outward
      edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, glassBot, glassTop);

      // Authentic Cantabrian wooden louvered shutters flanking the window glass!
      if (wantsShutters && (fi === 0 || (fi % 2 === 0 && fi < 6))) {
        edgeBox(pal.shutter, p, ux, uy, nx, ny, w0 - shW - 0.02, w0 - 0.02, 0.0, 0.22, glassBot + 0.04, glassTop - 0.02, { top: false, bottom: false });
        edgeBox(pal.shutter, p, ux, uy, nx, ny, w1 + 0.02, w1 + shW + 0.02, 0.0, 0.22, glassBot + 0.04, glassTop - 0.02, { top: false, bottom: false });
      }

      // Sculpted stone lintel / classical triangular pediment (+0.26 m) on piano nobile & top floor!
      if (CFG.pediments && (fi === 0 || (lod === 0 && numFloors <= 5 && fi === numFloors - 1))) {
        edgeBox(pal.trim, p, ux, uy, nx, ny, w0 - 0.12, w1 + 0.12, 0.0, 0.26, glassTop, glassTop + 0.22);
        if (fi === 0 && (isBourgeois || isBrickEnsanche) && lod <= 1) {
          addTriangularPediment(pal.trim, p, ux, uy, nx, ny, w0 - 0.14, w1 + 0.14, 0.0, 0.26, glassTop + 0.22, glassTop + 0.54);
        }
      }
    }
  }
};

// ── Non-Road Exterior Facades (Clean 360° Windowing) ─────────────────────────────────────────────
const buildNonRoadWindows = (e, plinthH, top) => {
  if (e.buried || e.len < CFG.nonRoadMinEdge) return;
  const { p, ux, uy, nx, ny, len } = e;
  const startY = max(plinthH + 0.65, e.neighborTop + 1.4);
  if (startY + 1.8 > top - 0.7) return;

  const count = max(1, floor((len - 1.4) / CFG.nonRoadStep));
  const step = (len - 1.4) / count;
  const winW = min(1.36, step * 0.42);
  const yStep = lod >= 3 ? 6.4 : 3.22;
  for (let y = startY; y + 1.75 <= top - 0.75; y += yStep) {
    for (let k = 0; k < count; k++) {
      const c = 0.7 + (k + 0.5) * step;
      edgeQuad(pal.glass, p, ux, uy, nx, ny, c - winW / 2, c + winW / 2, 0.18, y, y + 1.75);
    }
  }
};

// ── Arched Mansard Dormers (Buhardillas) on Slate Mansards ───────────────────────────────────────
const addRoadDormers = (e, pts, roofBaseY, rise) => {
  if (!e.isRoad || e.len < 6.4 || rise < 1.55) return;
  const { p, ux, uy, nx, ny, len } = e;
  const count = min(CFG.maxDormersPerEdge, max(1, floor((len - 2.2) / 6.2)));
  const step = (len - 2.2) / count;
  const dw = 1.52;
  const dy0 = roofBaseY + 0.18;
  const dy1 = min(roofBaseY + rise - 0.22, dy0 + 1.42);
  if (dy1 <= dy0 + 0.80) return;

  for (let k = 0; k < count; k++) {
    const c = 1.1 + (k + 0.5) * step;
    const backMid = [p[0] + ux * c - nx * 0.9, p[1] + uy * c - ny * 0.9];
    const dBack = pointInPoly(backMid, pts) ? -0.85 : -0.20;
    // Dormer stone/trim cheeks & front face
    edgeBox(pal.trim, p, ux, uy, nx, ny, c - dw / 2, c + dw / 2, dBack, 0.52, dy0, dy1, { back: false, bottom: false });
    // Arched zinc / slate pedimented hood cap
    edgeBox(pal.zinc, p, ux, uy, nx, ny, c - dw / 2 - 0.12, c + dw / 2 + 0.12, dBack - 0.08, 0.64, dy1, dy1 + 0.18);
    if (lod <= 1) {
      addTriangularPediment(pal.zinc, p, ux, uy, nx, ny, c - dw / 2 - 0.10, c + dw / 2 + 0.10, dBack - 0.06, 0.62, dy1 + 0.18, dy1 + 0.58, { back: false });
    }
    // Recessed dormer window strictly at 0.52 + 0.18 = 0.70 m
    edgeQuad(pal.glass, p, ux, uy, nx, ny, c - dw * 0.34, c + dw * 0.34, 0.70, dy0 + 0.18, dy1 - 0.16);
  }
};

// ── Brick Chimneys Strictly Inside Roof Footprint ────────────────────────────────────────────────
const addChimneys = (pts, roofTopY, wantCount = 1) => {
  if (chimneysPlaced >= CFG.maxChimneysTotal) return;
  const c = polyCentroid(pts);
  const candidates = [c];
  for (let i = 0; i < pts.length && candidates.length < 8; i += max(1, floor(pts.length / 5))) {
    candidates.push([mix(pts[i][0], c[0], 0.52), mix(pts[i][1], c[1], 0.52)]);
  }
  let placed = 0;
  const used = [];
  for (const pt of candidates) {
    if (placed >= wantCount || chimneysPlaced >= CFG.maxChimneysTotal) break;
    if (!pointInPoly(pt, pts)) continue;
    if (minDistToPolyEdge(pt, pts) < 1.35) continue;
    if (used.some((u) => hypot(u[0] - pt[0], u[1] - pt[1]) < 3.2)) continue;
    used.push(pt);
    const [x, y] = pt;
    const hw = 0.42, hd = 0.34;
    const box = [[x - hw, y - hd], [x + hw, y - hd], [x + hw, y + hd], [x - hw, y + hd]];
    const cap = [[x - hw - 0.10, y - hd - 0.10], [x + hw + 0.10, y - hd - 0.10], [x + hw + 0.10, y + hd + 0.10], [x - hw - 0.10, y + hd + 0.10]];
    rawPrism(pal.chimney, box, roofTopY - 0.5, roofTopY + 1.48, { roof: pal.chimney, cap: false });
    rawPrism(pal.trim, cap, roofTopY + 1.48, roofTopY + 1.72, { roof: pal.trim });
    placed++;
    chimneysPlaced++;
  }
};

// ── Main Construction Dispatch ───────────────────────────────────────────────────────────────────
if (isConvent) {
  buildConvent();
} else if (isSchool) {
  buildMagallanesSchool();
} else {
  // Standard + Civic + Ensanche Bourgeois + Historic Cantabrian Multi-Part Construction
  for (const pa of parts) {
    const { pts, edges, top, area } = pa;
    if (pts.length < 3 || area < 3.0) continue;

    const plinthH = plinthHeightFor(top);
    const hasFullRoof = top >= 11.0 && area >= 22;
    const isRoadPart = edges.some((e) => e.isRoad);
    const bandFilterPlinth = (e) => !e.buried && e.neighborTop < plinthH - 0.5 && (e.isRoad ? e.len >= CFG.roadBandMinLen : e.len >= CFG.bandMinNonRoadLen);
    const bandFilterTop = (e) => !e.buried && e.neighborTop < top - 1.2 && (e.isRoad ? e.len >= CFG.roadBandMinLen : e.len >= CFG.bandMinNonRoadLen);

    // 1. Ground-floor rusticated ashlar stone plinth cleanly down to m.skirt
    partWalls(pal.plinth, edges, sk, plinthH, { cullBuried: true });

    // 2. Main upper facade prism
    partWalls(pal.wall, edges, plinthH, top, { cullBuried: true });
    if (!hasFullRoof) lid(pal.roof, pts, top);

    // 3. Molded 3D horizontal courses (plinth imposta + modillioned +0.46 m crowning cornice!)
    addBand(pal.trim, edges, plinthH - 0.20, plinthH + 0.14, 0.30, bandFilterPlinth, { minLen: 0.4, bridgeCorners: lod <= 2 });

    if (CFG.doubleCornice && isRoadPart) {
      addBand(pal.trim, edges, top - 0.58, top - 0.30, 0.26, (e) => e.isRoad && e.len >= CFG.roadBandMinLen, { minLen: 0.4 });
    }
    addBand(pal.trim, edges, top - 0.30, top + 0.16, 0.46, bandFilterTop, { minLen: 0.4, bridgeCorners: lod <= 2 });

    if (CFG.modillions && isRoadPart && top >= 12) {
      for (const e of edges) {
        if (e.isRoad && e.len >= 4.0) addModillions(pal.trim, e, top - 0.48, top - 0.28, 0.24, 0.44, CFG.modillionStep);
      }
    }

    // 4. Alternating cut-limestone corner quoins (+0.22 m)
    if (CFG.quoins && isRoadPart && top >= 12.5) {
      addCornerQuoins(pal.quoin, edges, plinthH + 0.18, top - 0.62, CFG.quoinStep, 0.22, { maxCorners: CFG.quoinMaxCorners, maxCourses: CFG.quoinMaxCourses });
    }

    // 5. Facade articulation per edge
    for (const e of edges) {
      if (e.isRoad) {
        buildRoadGroundFloor(e, plinthH, top);
        buildRoadUpperFloors(e, plinthH, top);
      } else if (area >= 20) {
        buildNonRoadWindows(e, plinthH, top);
      }
    }

    // 6. Roof treatment (concave-safe!)
    if (hasFullRoof) {
      const isSlate = pal.roof.startsWith("slate");
      const safeHip = isSafeHip(pts, 0.54);

      if (safeHip) {
        const rise = isSlate ? 3.25 : 2.65;
        addSafeHipRoof(pal.roof, pal.trim, pts, edges, top + 0.16, top + rise, 0.54, 0.38);
        if (isSlate && isRoadPart) {
          for (const e of edges) addRoadDormers(e, pts, top + 0.16, rise);
        }
        if (area >= 50) addChimneys(pts, top + rise, isRoadPart ? 2 : 1);
      } else {
        const skirtRise = isSlate ? 2.25 : 1.55;
        addMansardSkirt(pal.roof, pal.trim, pts, edges, top + 0.16, top + skirtRise, 0.40, CFG.eaveMinNonRoadLen);
        if (isSlate && isRoadPart) {
          for (const e of edges) addRoadDormers(e, pts, top + 0.16, skirtRise);
        }
        if (area >= 65) addChimneys(pts, top + skirtRise, 1);
      }
    } else if (area >= 16) {
      addBand(pal.trim, edges, top + 0.16, top + 0.64, 0.24, bandFilterTop, { minLen: 1.5, bridgeCorners: false });
    }
  }

  // ── Corner Showcase Torreones & Zinc Cupolas (m.corner === true && maxH >= 14) ─────────────────
  if (m.corner && m.maxH >= 14) {
    let bestCorner = null;
    for (const pa of parts) {
      if (pa.top < max(13.5, maxPartTopGlobal * 0.70) || pa.area < 28) continue;
      const n = pa.edges.length;
      for (let i = 0; i < n; i++) {
        const prev = pa.edges[(i - 1 + n) % n];
        const curr = pa.edges[i];
        if (!prev.isRoad && !curr.isRoad) continue;
        if (prev.buried && curr.buried) continue;
        const cr = prev.ux * curr.uy - prev.uy * curr.ux;
        if (cr <= 0.15) continue;

        const v = curr.p;
        const bx = -(prev.nx + curr.nx), by = -(prev.ny + curr.ny);
        const bl = hypot(bx, by);
        if (bl < 1e-4) continue;
        const ix = bx / bl, iy = by / bl;

        let fitPt = null, fitR = 0;
        for (const dist of [2.9, 2.4, 1.95, 1.55]) {
          const cand = [v[0] + ix * dist, v[1] + iy * dist];
          if (!pointInPoly(cand, pa.pts)) continue;
          const clear = minDistToPolyEdge(cand, pa.pts);
          if (clear >= 1.25) {
            fitPt = cand;
            fitR = min(3.1, clear * 0.92);
            break;
          }
        }
        if (!fitPt) continue;

        const bothRoad = prev.isRoad && curr.isRoad ? 1 : 0;
        const score = bothRoad * 100 + cr * 30 + (pa.top / maxPartTopGlobal) * 25 + fitR * 8 + min(prev.len, curr.len);
        if (!bestCorner || score > bestCorner.score) {
          bestCorner = { pa, pt: fitPt, r: fitR, score };
        }
      }
    }

    if (!bestCorner) {
      const tallRoad = parts
        .filter((pa) => pa.edges.some((e) => e.isRoad) && pa.area >= 35)
        .sort((a, b) => b.top - a.top || b.area - a.area)[0];
      if (tallRoad) {
        const c = polyCentroid(tallRoad.pts);
        if (pointInPoly(c, tallRoad.pts)) {
          const clear = minDistToPolyEdge(c, tallRoad.pts);
          if (clear >= 1.4) bestCorner = { pa: tallRoad, pt: c, r: min(2.9, clear * 0.88), score: 1 };
        }
      }
    }

    if (bestCorner) {
      const { pa, pt: [cx, cy], r } = bestCorner;
      const isSlate = pal.roof.startsWith("slate");
      const baseRoof = pa.top + (isSafeHip(pa.pts, 0.54) ? 0.55 : (isSlate ? 1.95 : 1.38));
      const crownStyle =
        isConsejeria || isNumancia || isOnce || isAviche ? 0 :
        archetype === "bourgeois_palace" ? (r2 < 0.65 ? 0 : 2) :
        archetype === "ensanche_brick_stone" ? (r2 < 0.55 ? 2 : 1) :
        r2 < 0.55 ? 2 : 0;

      if (crownStyle === 0) {
        // Grand 19th-century Santander Corner Rotunda & Ribbed Zinc/Slate Cupola + Lantern + Brass Finial!
        const R = max(1.55, min(3.0, r));
        const drumH = 2.65;
        const domeH = 3.25;
        const domeMat = isNumancia || isConsejeria || r1 < 0.55 ? pal.zinc : "slate #38404b";
        turned(pal.trim, cx, cy, [
          [pa.top - 0.2, R * 1.06],
          [baseRoof + 0.2, R * 0.98],
          [baseRoof + drumH, R * 0.96],
          [baseRoof + drumH + 0.28, R * 1.10],
        ], 8);
        turned(pal.glass, cx, cy, [
          [baseRoof + 0.58, R * 0.97 + 0.22],
          [baseRoof + drumH - 0.35, R * 0.97 + 0.22],
        ], 8, { cap: false, base: false });
        const d0 = baseRoof + drumH + 0.28;
        turned(domeMat, cx, cy, [
          [d0, R * 1.04],
          [d0 + domeH * 0.38, R * 0.88],
          [d0 + domeH * 0.74, R * 0.52],
          [d0 + domeH, 0.22],
        ], 8);
        // Crowning lantern crown & gilt brass finial
        turned(pal.trim, cx, cy, [[d0 + domeH - 0.1, 0.42], [d0 + domeH + 0.55, 0.38]], 6);
        turned(pal.brass, cx, cy, [
          [d0 + domeH + 0.55, 0.20],
          [d0 + domeH + 2.05, 0.04],
        ], 6);
      } else if (crownStyle === 1) {
        // Monumental Corner Torreón Belvedere & Steep Zinc Pavilion Roof!
        const R = max(1.5, min(2.85, r));
        const h1 = baseRoof + 2.75;
        turned(pal.trim, cx, cy, [
          [pa.top - 0.2, R * 1.08],
          [baseRoof + 0.2, R * 1.06],
          [h1, R * 1.02],
          [h1 + 0.32, R * 1.16],
        ], 4, { turn: PI / 4 });
        turned(pal.glass, cx, cy, [
          [baseRoof + 0.58, R * 1.04 + 0.29],
          [h1 - 0.35, R * 1.04 + 0.29],
        ], 4, { turn: PI / 4, cap: false, base: false });
        const h2 = h1 + 0.32;
        turned(pal.zinc, cx, cy, [
          [h2, R * 1.14],
          [h2 + 1.5, R * 0.72],
          [h2 + 2.9, 0.18],
        ], 4, { turn: PI / 4 });
        turned(pal.brass, cx, cy, [
          [h2 + 2.9, 0.20],
          [h2 + 4.2, 0.04],
        ], 6);
      } else {
        // Historic Santander Corner Glazed Mirador Turret with Steep Slate/Zinc Spire!
        const R = max(1.40, min(2.45, r));
        const h1 = baseRoof + 2.45;
        turned(pal.galeria, cx, cy, [
          [pa.top - 0.2, R * 1.02],
          [baseRoof + 0.2, R * 1.00],
          [h1, R * 0.98],
          [h1 + 0.26, R * 1.12],
        ], 8, { turn: PI / 8 });
        turned(pal.galGlass, cx, cy, [
          [baseRoof + 0.52, R * 0.99 + 0.22],
          [h1 - 0.28, R * 0.99 + 0.22],
        ], 8, { turn: PI / 8, cap: false, base: false });
        const h2 = h1 + 0.26;
        turned("slate #363e48", cx, cy, [
          [h2, R * 1.14],
          [h2 + 1.5, R * 0.62],
          [h2 + 3.25, 0.10],
        ], 8, { turn: PI / 8 });
        turned(pal.brass, cx, cy, [
          [h2 + 3.25, 0.12],
          [h2 + 4.25, 0.03],
        ], 6);
      }
    }
  }
}

writeFileSync(file, glb(s));
