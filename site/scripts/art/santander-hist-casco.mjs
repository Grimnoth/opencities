// 55 museum-grade historic 3D buildings for Santander's historic core (`hist-casco`):
//   node site/scripts/art/santander-hist-casco.mjs <key> <out.glb>
// Covers: entorno Catedral / Somorrostro, Plaza Porticada, Compañía, San Francisco,
// Plaza de Pombo, Hernán Cortés, Daoíz y Velarde, Peña Herbosa, Casimiro Sainz,
// Rualasal, Juan de Herrera, Lealtad, Plaza del Ayuntamiento & Mercado de La Esperanza,
// including bespoke models for Cocina Económica de Santander & Subestación eléctrica de Tantín.
//
// Zero-z-fighting architectural generator:
// - All window/shopfront/galería glass >= +0.18 m outward along CCW normal
// - All stringcourses, cornices, rusticated piers, quoins, pilasters, window pediments,
//   balcony slabs, corbels, balustrades & awnings are 3D solids (+0.22 m .. +0.96 m) with return faces
// - All ashlar foundation plinths extend cleanly down to <= min(m.skirt, -1.8 m);
//   steep uphill blocks (m.uphill > 2.0) elevate the stone podium so shopfronts never sit half-buried
// - Strict OpenCities "surface #hex" materials only (zero bare #hex)
// - Full internal shared-seam culling (including road-tagged seams) & concave-safe roofs
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, round } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-hist-casco.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-hist-casco.mjs <hist_casco_01..hist_casco_55> <out.glb>");
  process.exit(1);
}

const s = shape();
const at = (e, n, y) => [e, y, -n];

// ── Deterministic PRNG / Hashing ─────────────────────────────────────────────────────────────────
const hashInt = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
};
const hash01 = (str) => (hashInt(str) % 10000) / 10000;
const pick = (arr, key) => arr[hashInt(key) % arr.length];
const round2 = (v) => round(v * 100) / 100;

// ── 2D Polygon Utilities ─────────────────────────────────────────────────────────────────────────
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

// Normalize polygon to CCW while preserving roadEdges indices and stripping degenerate <0.05m segments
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

// ── Core 3D Primitives (CCW Outward Normals, Zero Z-Fighting) ────────────────────────────────────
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

// Edge-aligned 3D solid box with optional face culling (default omits back face when flush at d0===0)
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

// Outward-facing quad strictly offset at >= +0.18 m from its backing plane
const edgeQuad = (m, p, ux, uy, nx, ny, t0, t1, d, y0, y1) => {
  if (t1 <= t0 + 0.02 || y1 <= y0 + 0.02) return;
  const a0 = [p[0] + ux * t0 + nx * d, p[1] + uy * t0 + ny * d];
  const a1 = [p[0] + ux * t1 + nx * d, p[1] + uy * t1 + ny * d];
  s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
};

// 3D triangular or segmental projecting pediment (guardapolvo / frontón) with crisp return faces
const addWindowPediment = (mat, p, ux, uy, nx, ny, t0, t1, y0, style = "triangular", d = 0.28) => {
  const w = t1 - t0;
  if (w < 0.7) return;
  const shelfH = 0.14;
  // Horizontal cornice shelf (omit hidden top when capped by gable/arch)
  const hasCrown = style === "triangular" || style === "segmental";
  edgeBox(mat, p, ux, uy, nx, ny, t0 - 0.04, t1 + 0.04, 0.0, d, y0, y0 + shelfH, { top: !hasCrown });
  const y1 = y0 + shelfH;
  const tm = (t0 + t1) / 2;
  const pt = (t, depth) => [p[0] + ux * t + nx * depth, p[1] + uy * t + ny * depth];

  if (style === "triangular") {
    const peak = y1 + min(0.38, w * 0.23);
    const bL = pt(t0, 0), bR = pt(t1, 0), bM = pt(tm, 0);
    const fL = pt(t0, d), fR = pt(t1, d), fM = pt(tm, d);
    s.tri(mat, at(...fL, y1), at(...fR, y1), at(...fM, peak));
    s.quad(mat, at(...bL, y1), at(...fL, y1), at(...fM, peak), at(...bM, peak));
    s.quad(mat, at(...fM, peak), at(...fR, y1), at(...bR, y1), at(...bM, peak));
  } else if (style === "segmental") {
    const rise = min(0.32, w * 0.19);
    const tA = t0 + w * 0.25, tB = t1 - w * 0.25;
    const yA = y1 + rise * 0.84;
    const b0 = pt(t0, 0), bA = pt(tA, 0), bB = pt(tB, 0), b1 = pt(t1, 0);
    const f0 = pt(t0, d), fA = pt(tA, d), fB = pt(tB, d), f1 = pt(t1, d);
    // Crisp 3-facet segmental arch pediment (trapezoidal arch: 10 tris total!)
    s.quad(mat, at(...f0, y1), at(...f1, y1), at(...fB, yA), at(...fA, yA));
    s.quad(mat, at(...b0, y1), at(...f0, y1), at(...fA, yA), at(...bA, yA));
    s.quad(mat, at(...bA, yA), at(...fA, yA), at(...fB, yA), at(...bB, yA));
    s.quad(mat, at(...bB, yA), at(...fB, yA), at(...f1, y1), at(...b1, y1));
  } else {
    // Classic stepped hood molding (8 tris)
    edgeBox(mat, p, ux, uy, nx, ny, t0 + 0.04, t1 - 0.04, 0.0, d - 0.04, y1, y1 + 0.14, { bottom: false });
  }
};

// 3D projecting sloped canvas shop awning (toldo +0.95 m), optionally classic striped!
const addAwning = (matA, matB, p, ux, uy, nx, ny, t0, t1, yTop, { drop = 0.56, depth = 0.95, valance = 0.24, striped = false } = {}) => {
  const yFront = yTop - drop;
  const yVal = yFront - valance;
  const pt = (t, d) => [p[0] + ux * t + nx * d, p[1] + uy * t + ny * d];

  if (striped && t1 - t0 >= 1.8) {
    const stripes = 3;
    const sw = (t1 - t0) / stripes;
    for (let i = 0; i < stripes; i++) {
      const a = t0 + i * sw, b = t0 + (i + 1) * sw;
      const mat = i % 2 === 0 ? matA : matB;
      const b0 = pt(a, 0), b1 = pt(b, 0), f0 = pt(a, depth), f1 = pt(b, depth);
      s.quad(mat, at(...f0, yFront), at(...f1, yFront), at(...b1, yTop), at(...b0, yTop));
      s.quad(mat, at(...f0, yVal), at(...f1, yVal), at(...f1, yFront), at(...f0, yFront));
    }
    const b0 = pt(t0, 0), b1 = pt(t1, 0), f0 = pt(t0, depth), f1 = pt(t1, depth);
    s.quad(matA, at(...b0, yFront), at(...b1, yFront), at(...f1, yFront), at(...f0, yFront));
    s.tri(matA, at(...b0, yFront), at(...f0, yFront), at(...b0, yTop));
    s.tri(matA, at(...f1, yFront), at(...b1, yFront), at(...b1, yTop));
    return;
  }

  const b0 = pt(t0, 0), b1 = pt(t1, 0), f0 = pt(t0, depth), f1 = pt(t1, depth);
  s.quad(matA, at(...f0, yFront), at(...f1, yFront), at(...b1, yTop), at(...b0, yTop));
  s.quad(matA, at(...b0, yFront), at(...b1, yFront), at(...f1, yFront), at(...f0, yFront));
  s.quad(matA, at(...f0, yVal), at(...f1, yVal), at(...f1, yFront), at(...f0, yFront));
  s.tri(matA, at(...b0, yFront), at(...f0, yFront), at(...b0, yTop));
  s.tri(matA, at(...f1, yFront), at(...b1, yFront), at(...b1, yTop));
};

// 3D protruding horizontal band (cornice / stringcourse / plinth imposta) with corner bridging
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

// Modillion brackets (canecillos / modillones) tucked directly under crowning roof cornice
const addCorniceModillions = (mat, e, yBot, yTop, d = 0.42, step = 2.55) => {
  if (e.len < 3.6) return;
  const count = min(10, max(2, floor((e.len - 0.8) / step)));
  const sp = (e.len - 0.8) / count;
  const mw = 0.22;
  for (let k = 0; k <= count; k++) {
    const c = 0.4 + k * sp;
    edgeBox(mat, e.p, e.ux, e.uy, e.nx, e.ny, c - mw / 2, c + mw / 2, 0.0, d, yBot, yTop, { top: false });
  }
};

// Wrought-iron balcony (+0.64 m stone slab + underside corbel brackets + anthracite railing!)
const addBalconyHistoric = (slabMat, ironMat, p, ux, uy, nx, ny, t0, t1, slabY0, slabY1, { bd = 0.64, corbels = true } = {}) => {
  const span = t1 - t0;
  if (span < 0.72) return;
  // Cantilevered molded stone slab (+0.64 m)
  edgeBox(slabMat, p, ux, uy, nx, ny, t0, t1, 0.0, bd, slabY0, slabY1);
  // Underside carved stone corbel brackets (ménsulas)
  if (corbels) {
    const nCorb = span < 3.0 ? 2 : min(4, max(2, floor(span / 2.8) + 1));
    for (let i = 0; i < nCorb; i++) {
      const f = nCorb === 1 ? 0.5 : i / (nCorb - 1);
      const tc = mix(t0 + 0.24, t1 - 0.24, f);
      edgeBox(slabMat, p, ux, uy, nx, ny, tc - 0.11, tc + 0.11, 0.0, bd * 0.78, slabY0 - 0.30, slabY0, { top: false });
    }
  }
  // Bold dark anthracite top wrought-iron handrail
  edgeBox(ironMat, p, ux, uy, nx, ny, t0, t1, bd - 0.11, bd, slabY1 + 0.82, slabY1 + 0.96, { back: true, sides: false });
  // Lower wrought-iron rail + airy balustrade grille
  edgeBox(ironMat, p, ux, uy, nx, ny, t0 + 0.08, t1 - 0.08, bd - 0.08, bd, slabY1 + 0.16, slabY1 + 0.68, { back: true, top: false, bottom: false, sides: false });
  // Left & right return iron handrail bars
  edgeBox(ironMat, p, ux, uy, nx, ny, t0, t0 + 0.09, 0.0, bd - 0.10, slabY1 + 0.82, slabY1 + 0.96, { back: false, sides: true, top: false, bottom: false });
  edgeBox(ironMat, p, ux, uy, nx, ny, t1 - 0.09, t1, 0.0, bd - 0.10, slabY1 + 0.82, slabY1 + 0.96, { back: false, sides: true, top: false, bottom: false });
};

// Turned rotational solid (cupola drums, domes, urn finials, spires)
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

// Sculpted stone urn finial (jarrón / pináculo) perched on balustrade corner pier
const addUrnFinial = (mat, x, y, baseY, scale = 1.0) => {
  turned(mat, x, y, [
    [baseY, 0.22 * scale],
    [baseY + 0.18 * scale, 0.14 * scale],
    [baseY + 0.42 * scale, 0.25 * scale],
    [baseY + 0.72 * scale, 0.05 * scale],
  ], 5, { cap: true, base: false });
};

// Crowning stone roof balustrade along road-facing roofline + corner urn finials!
const addRoofBalustrade = (stoneMat, darkMat, edges, baseY, { urns = true, maxUrns = 4 } = {}) => {
  const bh = 0.88;
  let urnCount = 0;
  const active = new Map();
  for (const e of edges) {
    if (!e.isRoad || e.buried || e.len < 4.0) continue;
    active.set(e.i, e);
    // Stone coping rail at top of balustrade (+0.34 m proud, flush with upper roof edge)
    edgeBox(stoneMat, e.p, e.ux, e.uy, e.nx, e.ny, 0.0, e.len, -0.04, 0.32, baseY + bh - 0.16, baseY + bh, { back: true });
    // Recessed open-feel baluster screen band below coping
    edgeBox(darkMat, e.p, e.ux, e.uy, e.nx, e.ny, 0.16, e.len - 0.16, 0.02, 0.22, baseY + 0.10, baseY + bh - 0.16, { back: true, top: false, bottom: false, sides: false });
    // Rhythmic stone pedestal piers breaking the balustrade into classical bays
    const nPiers = min(5, max(2, floor(e.len / 6.2) + 1));
    for (let k = 0; k < nPiers; k++) {
      const f = k / (nPiers - 1);
      const tc = mix(0.24, e.len - 0.24, f);
      edgeBox(stoneMat, e.p, e.ux, e.uy, e.nx, e.ny, tc - 0.22, tc + 0.22, -0.06, 0.34, baseY, baseY + bh + 0.06, { back: true, bottom: false });
    }
  }
  if (urns) {
    const n = edges.length;
    for (const e of active.values()) {
      if (urnCount >= maxUrns) break;
      const prev = edges[(e.i - 1 + n) % n];
      const cr = prev.ux * e.uy - prev.uy * e.ux;
      if (cr > 0.22 && (prev.isRoad || !prev.buried)) {
        const bx = e.p[0] + (e.nx + prev.nx) * 0.06;
        const by = e.p[1] + (e.ny + prev.ny) * 0.06;
        addUrnFinial(stoneMat, bx, by, baseY + bh + 0.06, 0.92);
        urnCount++;
      }
    }
  }
};

// Alternating corner stone quoins (esquinales de sillería +0.22 m) on prominent convex corners!
const addCornerQuoins = (mat, edges, yBot, yTop, { maxCorners = 3, stepY = 1.65 } = {}) => {
  if (yTop - yBot < 3.0 || maxCorners <= 0) return new Set();
  const quoinCorners = new Set();
  const n = edges.length;
  const cands = [];
  for (let i = 0; i < n; i++) {
    const prev = edges[(i - 1 + n) % n];
    const curr = edges[i];
    if (prev.buried || curr.buried) continue;
    if (!prev.isRoad && !curr.isRoad) continue;
    if (prev.len < 2.6 || curr.len < 2.6) continue;
    const cr = prev.ux * curr.uy - prev.uy * curr.ux;
    if (cr < 0.28) continue;
    const score = (prev.isRoad && curr.isRoad ? 100 : 0) + min(prev.len, curr.len) + cr * 20;
    cands.push({ i, prev, curr, score });
  }
  cands.sort((a, b) => b.score - a.score);
  const picked = cands.slice(0, maxCorners);
  const bh = 0.52;
  const qd = 0.22;

  for (const { i, prev, curr } of picked) {
    quoinCorners.add(i);
    let idx = 0;
    const startY = max(yBot, prev.neighborTop + 0.3, curr.neighborTop + 0.3);
    for (let y = startY; y + bh <= yTop - 0.15; y += stepY, idx++) {
      // Alternate long/short quoin on the two faces wrapping the corner (each block omits hidden corner-internal side -> crisp & lightweight!)
      const lenCurr = idx % 2 === 0 ? 0.74 : 0.42;
      const lenPrev = idx % 2 === 0 ? 0.42 : 0.74;
      edgeBox(mat, curr.p, curr.ux, curr.uy, curr.nx, curr.ny, 0.0, min(lenCurr, curr.len * 0.22), 0.0, qd, y, y + bh, { sides: true });
      edgeBox(mat, prev.p, prev.ux, prev.uy, prev.nx, prev.ny, max(prev.len * 0.78, prev.len - lenPrev), prev.len, 0.0, qd, y, y + bh, { sides: true });
    }
  }
  return quoinCorners;
};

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

const addMansardSkirt = (roofMat, trimMat, pts, edges, y0, y1, overhang = 0.36, minNonRoadEave = 1.4) => {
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
      s.tri(roofMat, at(...e.p, y0), at(...p2, y0), at(...ti, y1));
    } else if (e.isRoad || prev.isRoad) {
      const cr = prev.ux * e.uy - prev.uy * e.ux;
      if (cr > 0.12) {
        const pp2 = [e.p[0] + prev.nx * overhang, e.p[1] + prev.ny * overhang];
        s.tri(roofMat, at(...pp2, y0), at(...p2, y0), at(...ti, y1));
        s.tri(trimMat, at(...e.p, y0), at(...p2, y0), at(...pp2, y0));
      }
    }
    if (!active.has(next.i)) {
      s.tri(roofMat, at(...q2, y0), at(...e.q, y0), at(...tj, y1));
    }
  }
  lid(roofMat, top, y1);
};

// ── Historic Santander Architectural Palettes (Strict "surface #hex" Only) ───────────────────────
const PALETTES = {
  porticada_stone: [
    {
      wall: "stone #e9dfd0", plinth: "ashlar #9d9384", trim: "stone #f6f1e7",
      galeria: "paint #f7f5ef", roof: "slate #3a434e", iron: "iron #24292f",
      frame: "metal #302b26", glass: "glass #354f63", galGlass: "glass #4d6e84", shopGlass: "glass #233747",
      shutter: "paint #3a5248", door: "wood #533624", brass: "brass #bf9b50", chimney: "brick #9d5742",
      awnings: ["paint #7a2631", "paint #244a3a", "paint #243b57", "paint #8d6834"],
      awningCream: "paint #ebe3d0",
    },
    {
      wall: "stone #dfd2bc", plinth: "ashlar #938a7c", trim: "stone #f2ece0",
      galeria: "paint #f6f4ee", roof: "slate #363f4a", iron: "iron #22272d",
      frame: "metal #342f2a", glass: "glass #385368", galGlass: "glass #51738a", shopGlass: "glass #213443",
      shutter: "paint #38495c", door: "wood #4e3322", brass: "brass #c4a054", chimney: "brick #a45940",
      awnings: ["paint #233b58", "paint #7c2b35", "paint #254c3b", "paint #9e7337"],
      awningCream: "paint #ede6d5",
    },
    {
      wall: "stucco #efe7d8", plinth: "ashlar #a09788", trim: "stone #f7f4ec",
      galeria: "paint #f7f6f1", roof: "tile #a45238", iron: "iron #252a30",
      frame: "metal #2f3339", glass: "glass #344d60", galGlass: "glass #4c6d83", shopGlass: "glass #203240",
      shutter: "paint #445c4b", door: "wood #583a27", brass: "brass #ba964c", chimney: "brick #9e533c",
      awnings: ["paint #264d3b", "paint #7a2732", "paint #263d58", "paint #b2823a"],
      awningCream: "paint #efe8d8",
    },
  ],
  pombo_bourgeois: [
    {
      wall: "stucco #eadbc0", plinth: "ashlar #9a9080", trim: "stone #f6f1e6",
      galeria: "paint #f8f6f0", roof: "slate #3a424d", iron: "iron #24292e",
      frame: "metal #312c27", glass: "glass #365064", galGlass: "glass #51738a", shopGlass: "glass #223646",
      shutter: "paint #355446", door: "wood #543725", brass: "brass #c29e52", chimney: "brick #9f553e",
      awnings: ["paint #7a2531", "paint #244b3a", "paint #233a56", "paint #a87b39"],
      awningCream: "paint #f0e8d6",
    },
    {
      wall: "stucco #e3b996", plinth: "ashlar #968c7d", trim: "stone #f4ede0",
      galeria: "paint #f6f4ed", roof: "tile #a24f35", iron: "iron #252a30",
      frame: "metal #342e29", glass: "glass #354f63", galGlass: "glass #4d6e85", shopGlass: "glass #213443",
      shutter: "paint #364e5c", door: "wood #503423", brass: "brass #be9a4e", chimney: "brick #974e38",
      awnings: ["paint #244c3b", "paint #233a56", "paint #7b2732", "paint #b3843c"],
      awningCream: "paint #eee5d2",
    },
    {
      wall: "stone #e3d6c0", plinth: "ashlar #92897a", trim: "stone #f4eee2",
      galeria: "paint #e7eee6", roof: "slate #3b444f", iron: "iron #23282e",
      frame: "metal #2f3338", glass: "glass #375266", galGlass: "glass #52748c", shopGlass: "glass #223545",
      shutter: "paint #4a3a2f", door: "wood #563926", brass: "brass #c09c50", chimney: "brick #a2573f",
      awnings: ["paint #792631", "paint #233b57", "paint #264d3b", "paint #9b7035"],
      awningCream: "paint #ece4d2",
    },
  ],
  catedral_historic: [
    {
      wall: "stucco #e4c48e", plinth: "ashlar #9b907f", trim: "stone #f2ead9",
      galeria: "paint #f5f2ea", roof: "tile #a65439", iron: "iron #24282e",
      frame: "metal #312d28", glass: "glass #344e61", galGlass: "glass #4c6d83", shopGlass: "glass #203240",
      shutter: "paint #385447", door: "wood #563826", brass: "brass #ba964b", chimney: "brick #9b513a",
      awnings: ["paint #7a2631", "paint #264e3b", "paint #233b56", "paint #a67838"],
      awningCream: "paint #ece3cf",
    },
    {
      wall: "brick #a75c43", plinth: "ashlar #948b7e", trim: "stone #eae0ce",
      galeria: "paint #f4efe4", roof: "tile #9c4c34", iron: "iron #262b30",
      frame: "metal #332d29", glass: "glass #354e62", galGlass: "glass #4d6e84", shopGlass: "glass #203240",
      shutter: "paint #3c5145", door: "wood #503423", brass: "brass #be9b50", chimney: "brick #8e4834",
      awnings: ["paint #233a55", "paint #254b39", "paint #792731", "paint #b0823a"],
      awningCream: "paint #ede4d2",
    },
    {
      wall: "stucco #dca386", plinth: "ashlar #978d7e", trim: "stone #f2e9d8",
      galeria: "paint #f5f3ec", roof: "tile #a04e34", iron: "iron #25292f",
      frame: "metal #352e2a", glass: "glass #365064", galGlass: "glass #4f7087", shopGlass: "glass #213442",
      shutter: "paint #364d59", door: "wood #523524", brass: "brass #bf9b4f", chimney: "brick #954c36",
      awnings: ["paint #254c3a", "paint #243b57", "paint #7c2934", "paint #b6873d"],
      awningCream: "paint #efe7d5",
    },
    {
      wall: "stone #d9c5a3", plinth: "ashlar #8f8678", trim: "stone #efe7d7",
      galeria: "paint #f6f4ed", roof: "slate #3d4550", iron: "iron #24292e",
      frame: "metal #303338", glass: "glass #365064", galGlass: "glass #4e6e84", shopGlass: "glass #213442",
      shutter: "paint #415549", door: "wood #513523", brass: "brass #c09c50", chimney: "brick #9c523c",
      awnings: ["paint #782630", "paint #244b3a", "paint #223a55", "paint #a87c39"],
      awningCream: "paint #ede5d4",
    },
  ],
  rualasal_historic: [
    {
      wall: "brick #b6754e", plinth: "ashlar #948b7e", trim: "stone #ede4d4",
      galeria: "paint #f6f4ee", roof: "tile #a55439", iron: "iron #252a30",
      frame: "metal #323438", glass: "glass #354f63", galGlass: "glass #4e6f86", shopGlass: "glass #213442",
      shutter: "paint #385144", door: "wood #543725", brass: "brass #ba964c", chimney: "brick #964e38",
      awnings: ["paint #233c58", "paint #7a2832", "paint #264d3b", "paint #a87b39"],
      awningCream: "paint #eee6d5",
    },
    {
      wall: "stucco #e8d2ab", plinth: "ashlar #92897b", trim: "stone #f3ecde",
      galeria: "paint #f7f5ef", roof: "tile #9e4f36", iron: "iron #24292e",
      frame: "metal #312d28", glass: "glass #365064", galGlass: "glass #507188", shopGlass: "glass #213443",
      shutter: "paint #3b4f5c", door: "wood #503423", brass: "brass #be9a4f", chimney: "brick #984f39",
      awnings: ["paint #7b2732", "paint #244b3a", "paint #233a55", "paint #b2823a"],
      awningCream: "paint #efe8d8",
    },
    {
      wall: "stucco #e2c7b3", plinth: "ashlar #90877a", trim: "stone #f2ebe0",
      galeria: "paint #e6ece4", roof: "slate #3c444f", iron: "iron #24292f",
      frame: "metal #2f3338", glass: "glass #375266", galGlass: "glass #517289", shopGlass: "glass #223544",
      shutter: "paint #395447", door: "wood #533625", brass: "brass #c09c50", chimney: "brick #9a513b",
      awnings: ["paint #254c3a", "paint #7a2631", "paint #243b57", "paint #9f7436"],
      awningCream: "paint #ede5d4",
    },
  ],
  cocina_economica: {
    wall: "brick #ab5d43", plinth: "ashlar #9d9281", trim: "stone #efe5d3",
    galeria: "paint #f5f1e6", roof: "tile #9b4a31", iron: "iron #252a30",
    frame: "metal #322c27", glass: "glass #344d60", galGlass: "glass #4b6c82", shopGlass: "glass #263b4b",
    shutter: "paint #365748", door: "wood #4c3120", brass: "brass #c4a052", chimney: "brick #8e4632",
    awnings: ["paint #244a3a"], awningCream: "paint #efe8d8",
  },
  subestacion_tantin: {
    wall: "brick #9c4734", plinth: "ashlar #868077", trim: "stone #e2d6c1",
    galeria: "stone #d8ccb6", roof: "slate #3c4550", iron: "iron #22262c",
    frame: "metal #292e35", glass: "glass #2d465a", galGlass: "glass #46657c", shopGlass: "glass #243848",
    shutter: "metal #374049", door: "metal #333a42", brass: "brass #b89448", chimney: "brick #873d2c",
    copper: "metal #68737d", awnings: ["paint #233a55"], awningCream: "paint #e6decb",
  },
};

// ── Building Classification, Zone Assignment & Height Normalization ──────────────────────────────
const m = MAP[which];
const [lat, lon] = m.at.split(",").map(Number);
const distM = (rl, rlo) => hypot((lat - rl) * 111000, (lon - rlo) * 80700);

const r0 = hash01(m.id);
const r1 = hash01(m.id + ":style");
const r2 = hash01(m.id + ":detail");
const r3 = hash01(m.id + ":crown");

const isCocinaEconomica = which === "hist_casco_20" || /Cocina Econ/i.test(m.name);
const isSubestacionTantin = which === "hist_casco_22" || /Subestaci.*Tant/i.test(m.name);

const dPorticada = distM(43.4622, -3.8054);
const dAyuntamiento = distM(43.4623, -3.8099);
const dEsperanza = distM(43.4625, -3.8112);
const dPombo = distM(43.4629, -3.8012);
const dHernan = distM(43.4631, -3.8004);
const dCasimiro = distM(43.4636, -3.8025);

const zone =
  isCocinaEconomica ? "cocina_economica" :
  isSubestacionTantin ? "subestacion_tantin" :
  (dPorticada < 135 || dAyuntamiento < 130 || dEsperanza < 115) ? "porticada_stone" :
  (lon > -3.8042 || dPombo < 155 || dHernan < 140 || dCasimiro < 130) ? "pombo_bourgeois" :
  lat >= 43.4634 ? "rualasal_historic" :
  "catedral_historic";

const pal =
  isCocinaEconomica ? PALETTES.cocina_economica :
  isSubestacionTantin ? PALETTES.subestacion_tantin :
  pick(PALETTES[zone], m.id + ":pal");

// Authentic stone soportales near Plaza Porticada, Ayuntamiento, Mercado de La Esperanza & selected Compañía/Juan de Herrera blocks
const hasSoportales =
  !isCocinaEconomica &&
  !isSubestacionTantin &&
  m.uphill <= 3.1 &&
  (
    (zone === "porticada_stone" && (dPorticada < 115 || dAyuntamiento < 115 || r1 < 0.68)) ||
    (zone === "catedral_historic" && r1 < 0.28)
  );

// Gentle monotonic height normalization preserving multi-part setbacks (historic 7–9 story proportions)
const clampTop = (rawTop) => {
  const t = max(7.5, rawTop);
  if (t <= 28.0) return round2(t);
  return round2(min(35.0, 28.0 + (t - 28.0) * 0.42));
};

// Deep ashlar stone foundation skirt strictly <= min(m.skirt, -1.8 m)
const sk = round2(min(m.skirt, -1.8));
const uphill = max(0, m.uphill || 0);

// ── Normalize All Parts & Cull Internal Shared Seams (ALL Edges Including Road-Tagged!) ──────────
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

// Check EVERY edge (including road-tagged ones!) against other parts to cull buried internal seams
for (const pa of parts) {
  for (const ea of pa.edges) {
    if (ea.len < 0.08) continue;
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

// Compute exact exposed facade complexity to keep EVERY .glb strictly ~1,200–3,750 tris (< 155 KB!)
const exposedRoadLen = parts.reduce(
  (t, p) => t + p.edges.filter((e) => e.isRoad && !e.buried).reduce((u, e) => u + e.len, 0),
  0
);
const exposedFacadeArea = parts.reduce(
  (t, p) => t + p.edges.filter((e) => e.isRoad && !e.buried).reduce((u, e) => u + e.len * max(0, p.top - e.neighborTop), 0),
  0
);
const exposedTotalLen = parts.reduce(
  (t, p) => t + p.edges.filter((e) => !e.buried).reduce((u, e) => u + e.len, 0),
  0
);
const exposedRoadEdges = parts.reduce((t, p) => t + p.edges.filter((e) => e.isRoad && !e.buried).length, 0);
const totalVerts = parts.reduce((t, p) => t + p.pts.length, 0);
const totalParts = parts.length;
const maxPartTop = max(...parts.map((p) => p.top));

const lod =
  totalVerts > 145 || exposedRoadLen > 125 || exposedFacadeArea > 2950 || totalParts >= 12 ? 3 :
  totalVerts > 74 || exposedRoadLen > 88 || exposedTotalLen > 205 || exposedFacadeArea > 2000 || exposedRoadEdges >= 14 || totalParts >= 7 ? 2 :
  totalVerts > 52 || exposedRoadLen > 62 || exposedFacadeArea > 1450 || totalParts >= 4 ? 1 : 0;

const CFG = {
  roadBayStep: [3.6, 4.3, 5.1, 6.4][lod],
  shopBayStep: [4.0, 4.8, 5.8, 7.2][lod],
  nonRoadStep: [4.8, 6.2, 7.8, 11.0][lod],
  nonRoadMinEdge: [4.8, 6.4, 8.6, 14.0][lod],
  bandMinNonRoadLen: [1.4, 2.8, 5.2, 14.0][lod],
  eaveMinNonRoadLen: [1.6, 2.8, 4.8, 14.0][lod],
  roadBandMinLen: [0.6, 1.1, 2.0, 3.8][lod],
  pediments: true,
  pedimentFloors: [2, 1, 1, 1][lod],
  shutters: lod <= 1,
  corbels: lod <= 1,
  modillions: lod <= 1,
  stripedAwnings: lod <= 1,
  totalQuoinCorners: [4, 3, 2, 2][lod],
  quoinStepY: [1.65, 2.05, 2.60, 3.20][lod],
  maxDormersPerEdge: [2, 2, 1, 1][lod],
  maxChimneysTotal: [2, 2, 2, 1][lod],
  galeriaMinEdge: [5.0, 5.8, 7.2, 10.0][lod],
  awningMinEdge: [3.4, 4.4, 5.6, 8.4][lod],
  balcMinEdge: [3.2, 4.0, 5.0, 7.0][lod],
  pilasterMinEdge: [3.2, 4.2, 5.4, 7.5][lod],
  balustradeUrns: [4, 3, 2, 2][lod],
};

// ── BESPOKE BUILDER #1: Subestación eléctrica de Tantín (`hist_casco_22`) ────────────────────────
const buildSubestacionTantin = () => {
  const pa = parts[0];
  const { pts, edges, top } = pa;
  const podiumY = 2.65;
  const wallTop = top; // 11.0 m

  // 1. Heavy rusticated granite/ashlar stone plinth down to sk (-3.19 m)
  partWalls(pal.plinth, edges, sk, podiumY, { cullBuried: false });
  // 2. Industrial heritage red-brick main hall walls
  partWalls(pal.wall, edges, podiumY, wallTop, { cullBuried: false });

  // 3. Stepped chamfered limestone water-table & crowning dentilled cornice
  addBand(pal.trim, edges, podiumY - 0.16, podiumY + 0.16, 0.34, null, { minLen: 0.4 });
  addBand(pal.trim, edges, wallTop - 0.62, wallTop - 0.34, 0.28, null, { minLen: 0.4 });
  addBand(pal.trim, edges, wallTop - 0.34, wallTop + 0.14, 0.46, null, { minLen: 0.4 });

  // Corner ashlar quoins on all prominent chamfer corners
  addCornerQuoins(pal.trim, edges, podiumY + 0.25, wallTop - 0.75, { maxCorners: 6, stepY: 0.96 });

  // Rhythmic modillion brackets beneath the heavy industrial roof cornice
  for (const e of edges) {
    if (e.len >= 4.0) addCorniceModillions(pal.trim, e, wallTop - 0.62, wallTop - 0.34, 0.42, 1.85);
  }

  // 4. Industrial facades: giant dressed-stone/brick pilaster buttresses + double-height arched turbine windows!
  for (const e of edges) {
    const { p, ux, uy, nx, ny, len } = e;
    if (len < 2.6) continue;

    if (len >= 18.0) {
      // Long 30m & 33.5m turbine-hall elevations: 6–7 grand arched industrial bays!
      const margin = 1.1;
      const count = max(4, floor((len - margin * 2) / 4.4));
      const step = (len - margin * 2) / count;
      const pilW = 0.64;

      // Full-height projecting pilaster buttresses
      for (let k = 0; k <= count; k++) {
        const c = margin + k * step;
        edgeBox(pal.trim, p, ux, uy, nx, ny, c - pilW / 2, c + pilW / 2, 0.0, 0.34, sk, podiumY + 0.16, { top: false, bottom: false });
        edgeBox(pal.wall, p, ux, uy, nx, ny, c - pilW * 0.44, c + pilW * 0.44, 0.0, 0.30, podiumY + 0.16, wallTop - 0.62, { top: false, bottom: false });
        // Stone capital block on each pilaster
        edgeBox(pal.trim, p, ux, uy, nx, ny, c - pilW * 0.56, c + pilW * 0.56, 0.0, 0.38, wallTop - 0.98, wallTop - 0.62);
      }

      // Tall arched industrial steel-framed turbine windows inside each bay
      const winY0 = podiumY + 0.72;
      const winY1 = wallTop - 1.72;
      for (let k = 0; k < count; k++) {
        const c = margin + (k + 0.5) * step;
        const ww = min(2.35, step - pilW - 0.65);
        const w0 = c - ww / 2, w1 = c + ww / 2;

        // Stone sill & basement vent grille
        edgeBox(pal.trim, p, ux, uy, nx, ny, w0 - 0.16, w1 + 0.16, 0.0, 0.32, winY0 - 0.24, winY0);
        edgeQuad(pal.iron, p, ux, uy, nx, ny, w0 + 0.25, w1 - 0.25, 0.18, 0.85, podiumY - 0.45);

        // Tall industrial glass pane at +0.18 m
        edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, winY0, winY1);

        // Crisp dark steel vertical center mullion + 2 horizontal transoms (strictly proud at +0.20..+0.25 m!)
        edgeBox(pal.iron, p, ux, uy, nx, ny, c - 0.06, c + 0.06, 0.19, 0.25, winY0, winY1, { back: false, top: false, bottom: false });
        const ym1 = mix(winY0, winY1, 0.35), ym2 = mix(winY0, winY1, 0.68);
        edgeBox(pal.iron, p, ux, uy, nx, ny, w0, w1, 0.19, 0.25, ym1 - 0.05, ym1 + 0.05, { back: false, sides: false });
        edgeBox(pal.iron, p, ux, uy, nx, ny, w0, w1, 0.19, 0.25, ym2 - 0.05, ym2 + 0.05, { back: false, sides: false });

        // Semicircular segmental stone & brick archivolt + proud keystone above window!
        addWindowPediment(pal.trim, p, ux, uy, nx, ny, w0 - 0.12, w1 + 0.12, winY1, "segmental", 0.30);
        edgeBox(pal.trim, p, ux, uy, nx, ny, c - 0.18, c + 0.18, 0.0, 0.38, winY1 + 0.18, winY1 + 0.60);
      }
    } else if (len >= 8.5) {
      // Short front/rear gable elevations (9.5 m south & 11.8 m north):
      // Wide arched steel transformer portal + paired upper arched windows + stepped Neo-industrial gable parapet!
      const c = len / 2;
      const dw = min(3.8, len * 0.38);
      const d0 = c - dw / 2, d1 = c + dw / 2;
      const doorTop = 5.1;

      // Monumental stone surround & arched steel transformer bay doors
      edgeBox(pal.trim, p, ux, uy, nx, ny, d0 - 0.38, d0, 0.0, 0.36, sk, doorTop, { top: false, bottom: false });
      edgeBox(pal.trim, p, ux, uy, nx, ny, d1, d1 + 0.38, 0.0, 0.36, sk, doorTop, { top: false, bottom: false });
      addWindowPediment(pal.trim, p, ux, uy, nx, ny, d0 - 0.42, d1 + 0.42, doorTop, "segmental", 0.38);
      edgeBox(pal.trim, p, ux, uy, nx, ny, c - 0.24, c + 0.24, 0.0, 0.46, doorTop + 0.20, doorTop + 0.72);
      edgeQuad(pal.door, p, ux, uy, nx, ny, d0 + 0.06, d1 - 0.06, 0.18, 0.0, doorTop - 0.90);
      edgeBox(pal.brass, p, ux, uy, nx, ny, d0 + 0.04, d1 - 0.04, 0.0, 0.28, doorTop - 0.90, doorTop - 0.76);
      edgeQuad(pal.glass, p, ux, uy, nx, ny, d0 + 0.06, d1 - 0.06, 0.18, doorTop - 0.76, doorTop - 0.04);

      // Upper industrial clerestory trio of windows above transformer doors
      const uy0 = 6.2, uy1 = 9.0;
      const uw = min(1.85, (len - 2.6) / 3.4);
      for (const off of [-uw * 1.35, 0, uw * 1.35]) {
        const wc = c + off;
        if (wc - uw / 2 < 0.85 || wc + uw / 2 > len - 0.85) continue;
        edgeBox(pal.trim, p, ux, uy, nx, ny, wc - uw / 2 - 0.10, wc + uw / 2 + 0.10, 0.0, 0.28, uy0 - 0.20, uy0);
        edgeQuad(pal.glass, p, ux, uy, nx, ny, wc - uw / 2, wc + uw / 2, 0.18, uy0, uy1);
        addWindowPediment(pal.trim, p, ux, uy, nx, ny, wc - uw / 2 - 0.10, wc + uw / 2 + 0.10, uy1, "segmental", 0.28);
      }

      // Stepped Neo-industrial brick & stone pediment parapet crowning the elevation!
      const gw = len * 0.54;
      edgeBox(pal.wall, p, ux, uy, nx, ny, c - gw / 2, c + gw / 2, -0.35, 0.34, wallTop + 0.14, wallTop + 1.55, { back: true });
      edgeBox(pal.trim, p, ux, uy, nx, ny, c - gw / 2 - 0.14, c + gw / 2 + 0.14, -0.40, 0.44, wallTop + 1.55, wallTop + 1.88, { back: true });
      // Central stone date/name plaque medallion on gable
      edgeBox(pal.trim, p, ux, uy, nx, ny, c - 1.35, c + 1.35, 0.34, 0.46, wallTop + 0.48, wallTop + 1.24, { back: false });
    } else if (len >= 4.2) {
      // Secondary 5.1m angled bay with twin arched industrial windows
      const c = len / 2;
      edgeBox(pal.trim, p, ux, uy, nx, ny, c - 1.1, c + 1.1, 0.0, 0.28, podiumY + 0.6, podiumY + 0.82);
      edgeQuad(pal.glass, p, ux, uy, nx, ny, c - 0.95, c + 0.95, 0.18, podiumY + 0.82, wallTop - 1.75);
      addWindowPediment(pal.trim, p, ux, uy, nx, ny, c - 1.05, c + 1.05, wallTop - 1.75, "segmental", 0.28);
    }
  }

  // 5. Pitched slate/zinc industrial hip roof + raised central clerestory monitor skylight (lucernario)!
  const roofBase = wallTop + 0.14;
  const roofTop = wallTop + 2.55;
  addSafeHipRoof(pal.roof, pal.trim, pts, edges, roofBase, roofTop, 0.56, 0.42);

  // Raised central industrial clerestory monitor roof strictly inside hip top ridge
  const [cx, cy] = polyCentroid(pts);
  const monPts = [
    [cx - 2.6, cy - 8.2],
    [cx + 2.6, cy - 8.2],
    [cx + 2.6, cy + 8.2],
    [cx - 2.6, cy + 8.2],
  ].filter((q) => pointInPoly(q, pts));
  if (monPts.length === 4) {
    rawPrism(pal.copper, monPts, roofTop - 0.3, roofTop + 1.45, { cap: false });
    // Continuous clerestory louver glass ribbons on east/west long monitor sides (+0.18 m!)
    const me = [
      { p: monPts[1], q: monPts[2], ux: 0, uy: 1, nx: 1, ny: 0, len: 16.4 },
      { p: monPts[3], q: monPts[0], ux: 0, uy: -1, nx: -1, ny: 0, len: 16.4 },
    ];
    for (const side of me) {
      edgeQuad(pal.glass, side.p, side.ux, side.uy, side.nx, side.ny, 0.9, side.len - 0.9, 0.18, roofTop + 0.25, roofTop + 1.15);
    }
    // Pitched slate monitor cap roof
    const monCap = [
      [cx - 2.95, cy - 8.55],
      [cx + 2.95, cy - 8.55],
      [cx + 2.95, cy + 8.55],
      [cx - 2.95, cy + 8.55],
    ];
    const monCapEdges = monCap.map((p, i) => {
      const q = monCap[(i + 1) % 4];
      const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
      return { i, p, q, len, ux: dx / len, uy: dy / len, nx: dy / len, ny: -dx / len, isRoad: true, buried: false };
    });
    addSafeHipRoof(pal.roof, pal.copper, monCap, monCapEdges, roofTop + 1.45, roofTop + 2.35, 0.42, 0.26);
  }
};

// ── BESPOKE BUILDER #2: Cocina Económica de Santander (`hist_casco_20`) ──────────────────────────
const buildCocinaEconomica = () => {
  // Uphill = 2.12 m: elevate stone plinth cleanly so institutional entrance & windows never sit buried
  const podiumLift = 1.55;
  let portalDone = false;

  for (const pa of parts) {
    const { pts, edges, top, area } = pa;
    if (pts.length < 3 || area < 3.0) continue;
    const plinthH = top >= 13 ? podiumLift + 3.45 : podiumLift + 3.10;
    const isMain = top >= 13.0;

    // 1. Tall rusticated ashlar stone foundation & ground story down to sk (-3.72 m)
    partWalls(pal.plinth, edges, sk, plinthH, { cullBuried: true });
    // 2. Warm historic red-ochre brick institutional upper facade
    partWalls(pal.wall, edges, plinthH, top, { cullBuried: true });

    // 3. Stone water-table, imposta stringcourse, and deep modillioned cornice
    const bandF = (e) => !e.buried && e.neighborTop < plinthH - 0.4 && e.len >= 1.2;
    const topF = (e) => !e.buried && e.neighborTop < top - 0.8 && e.len >= 1.0;
    addBand(pal.trim, edges, podiumLift - 0.16, podiumLift + 0.14, 0.28, bandF);
    addBand(pal.trim, edges, plinthH - 0.18, plinthH + 0.14, 0.34, bandF);
    addBand(pal.trim, edges, top - 0.54, top - 0.28, 0.26, topF);
    addBand(pal.trim, edges, top - 0.28, top + 0.14, 0.44, topF);

    // Alternating limestone corner quoins (concentrated on main corners for crisp silhouette)
    addCornerQuoins(pal.trim, edges, podiumLift + 0.25, top - 0.60, { maxCorners: isMain ? 3 : 1, stepY: 1.55 });

    // 4. Institutional facade articulation on every exposed exterior edge
    for (const e of edges) {
      if (e.buried || e.len < 3.0) continue;
      const { p, ux, uy, nx, ny, len } = e;
      const exposedLow = e.neighborTop < podiumLift + 1.0;

      if (e.isRoad && len >= 5.0) {
        addCorniceModillions(pal.trim, e, top - 0.54, top - 0.28, 0.40, 2.55);
      }

      const bayStep = e.isRoad ? 3.55 : 4.6;
      const usable = len - 1.6;
      if (usable < 1.5) continue;
      const count = max(1, floor(usable / bayStep));
      const step = usable / count;
      const winW = min(1.38, step * 0.46);

      // Ground-floor stone-framed institutional windows + main pedimented entrance portal
      if (exposedLow) {
        const portalIdx = !portalDone && e.isRoad && len >= 14.0 ? floor(count / 2) : -1;
        if (portalIdx >= 0) portalDone = true;

        for (let k = 0; k < count; k++) {
          const c = 0.8 + (k + 0.5) * step;
          if (k === portalIdx) {
            // Monumental pedimented institutional entrance portal (Cocina Económica!)
            const pw = min(2.4, step * 0.72);
            const p0 = c - pw / 2, p1 = c + pw / 2;
            const py0 = podiumLift + 0.08, py1 = plinthH - 0.36;
            edgeBox(pal.trim, p, ux, uy, nx, ny, p0 - 0.28, p0, 0.0, 0.36, py0 - 0.30, py1);
            edgeBox(pal.trim, p, ux, uy, nx, ny, p1, p1 + 0.28, 0.0, 0.36, py0 - 0.30, py1);
            addWindowPediment(pal.trim, p, ux, uy, nx, ny, p0 - 0.34, p1 + 0.34, py1, "triangular", 0.44);
            edgeQuad(pal.door, p, ux, uy, nx, ny, p0 + 0.08, p1 - 0.08, 0.18, py0, py1 - 0.72);
            edgeBox(pal.brass, p, ux, uy, nx, ny, p0 + 0.06, p1 - 0.06, 0.0, 0.28, py1 - 0.72, py1 - 0.58);
            edgeQuad(pal.glass, p, ux, uy, nx, ny, p0 + 0.08, p1 - 0.08, 0.18, py1 - 0.58, py1 - 0.04);
          } else {
            const w0 = c - winW / 2, w1 = c + winW / 2;
            const gy0 = podiumLift + 0.72, gy1 = plinthH - 0.52;
            if (gy1 - gy0 >= 1.1) {
              edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, gy0, gy1);
              if (e.isRoad) {
                edgeBox(pal.trim, p, ux, uy, nx, ny, w0 - 0.10, w1 + 0.10, 0.0, 0.26, gy0 - 0.16, gy0);
                addWindowPediment(pal.trim, p, ux, uy, nx, ny, w0 - 0.10, w1 + 0.10, gy1, "segmental", 0.26);
              }
            }
          }
        }
      }

      // Upper institutional floors with limestone surrounds, dark Cantabrian green shutters & pediments!
      const startY = max(plinthH + 0.58, e.neighborTop + 0.65);
      let fi = 0;
      for (let y = startY; y + 1.85 <= top - 0.65; y += 3.15, fi++) {
        const yTop = y + 1.92;
        // Continuous horizontal limestone sill band across the edge (10 tris for whole floor instead of 10 tris per window!)
        if (e.isRoad) edgeBox(pal.trim, p, ux, uy, nx, ny, 0.7, len - 0.7, 0.0, 0.24, y - 0.18, y);
        for (let k = 0; k < count; k++) {
          const c = 0.8 + (k + 0.5) * step;
          const w0 = c - winW / 2, w1 = c + winW / 2;
          edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, y, yTop);
          // Traditional dark green Cantabrian shutters flanking glass strictly outside w0..w1
          if (e.isRoad && step - winW >= 0.75) {
            const shW = 0.26;
            edgeQuad(pal.shutter, p, ux, uy, nx, ny, w0 - shW - 0.04, w0 - 0.04, 0.19, y + 0.02, yTop - 0.02);
            edgeQuad(pal.shutter, p, ux, uy, nx, ny, w1 + 0.04, w1 + shW + 0.04, 0.19, y + 0.02, yTop - 0.02);
          }
          if (e.isRoad) {
            addWindowPediment(pal.trim, p, ux, uy, nx, ny, w0 - 0.10, w1 + 0.10, yTop, fi === 0 ? "triangular" : "segmental", 0.26);
          }
        }
      }
    }

    // 5. Terracotta roof (concave-safe!) + brick chimneys + institutional zinc cupola lantern on main 14m wing
    const roofBase = top + 0.14;
    if (isSafeHip(pts, 0.54)) {
      addSafeHipRoof(pal.roof, pal.trim, pts, edges, roofBase, roofBase + 2.35, 0.54, 0.36);
      if (area >= 45) addChimneys(pts, roofBase + 2.35, 1);
    } else {
      addMansardSkirt(pal.roof, pal.trim, pts, edges, roofBase, roofBase + 1.85, 0.36, 1.5);
      if (isMain) {
        addChimneys(pts, roofBase + 1.85, 2);
        // Modest historic stone-and-zinc institutional rooftop lantern / belfry skylight
        const c = [-11.0, -1.5];
        if (pointInPoly(c, pts) && minDistToPolyEdge(c, pts) >= 1.8) {
          const bY = roofBase + 1.65;
          turned(pal.trim, c[0], c[1], [
            [bY, 1.35],
            [bY + 1.55, 1.25],
            [bY + 1.78, 1.44],
          ], 8);
          turned(pal.glass, c[0], c[1], [
            [bY + 0.32, 1.48],
            [bY + 1.35, 1.48],
          ], 8, { cap: false, base: false });
          turned("slate #3b444f", c[0], c[1], [
            [bY + 1.78, 1.40],
            [bY + 2.65, 0.78],
            [bY + 3.45, 0.14],
          ], 8);
          turned(pal.brass, c[0], c[1], [
            [bY + 3.45, 0.14],
            [bY + 4.35, 0.03],
          ], 6);
        }
      }
    }
  }
};

// ── Shared Quotas & Portal Target Selection ──────────────────────────────────────────────────────
let portalPlaced = false;
let chimneysPlaced = 0;
let bestPortalEdge = null;
for (const pa of parts) {
  if (pa.top < 11) continue;
  for (const e of pa.edges) {
    if (e.isRoad && !e.buried && e.neighborTop < 2.0 && e.len >= 4.8 && (!bestPortalEdge || e.len > bestPortalEdge.len)) {
      bestPortalEdge = e;
    }
  }
}

// ── Historic Ground Floor Builder (Rusticated Piers, Arched Soportales, Portales Señoriales, Toldos) ─
const buildRoadGroundFloor = (e, podiumY, plinthH, partTop, quoinStart, quoinEnd) => {
  const { p, ux, uy, nx, ny, len } = e;
  if (e.buried || len < 2.2) return;
  // Skip ground-floor openings if adjacent part covers the plinth height!
  if (e.neighborTop >= podiumY + 1.6) return;

  // On steep slopes (sk < -3.0 or uphill > 2.0), add a molded stone water-table course near y = 0
  if ((sk < -3.2 || uphill > 2.0) && lod <= 2 && len >= 3.8) {
    edgeBox(pal.trim, p, ux, uy, nx, ny, 0.0, len, 0.0, 0.26, -0.18, 0.22, { sides: false });
  }
  // If podium was raised for uphill slope, articulate the retaining podium with a bold stone imposta & small cellar vents
  if (podiumY >= 1.35) {
    edgeBox(pal.trim, p, ux, uy, nx, ny, 0.0, len, 0.0, 0.30, podiumY - 0.18, podiumY + 0.12, { sides: false });
  }

  // If this low wing sits almost completely below uphill grade (no room for shopfront), keep pure rusticated ashlar podium!
  const clearAbovePodium = plinthH - podiumY;
  if (clearAbovePodium < 2.35) return;

  const leftPad = quoinStart ? 0.78 : 0.42;
  const rightPad = quoinEnd ? 0.78 : 0.42;
  const usable = len - leftPad - rightPad;
  if (usable < 1.5) return;

  const baySpacing = hasSoportales ? CFG.shopBayStep + 0.5 : CFG.shopBayStep;
  const count = max(1, floor(usable / baySpacing));
  const step = usable / count;
  const shopBot = podiumY + 0.42;
  const shopTop = min(plinthH - 0.46, podiumY + 3.40);
  if (shopTop - shopBot < 1.3) return;

  const portalIdx = !portalPlaced && bestPortalEdge === e && count >= 1 ? floor(count / 2) : -1;
  if (portalIdx >= 0) portalPlaced = true;

  // ── A) Stone Soportales / Arcaded Ground Floor (Plaza Porticada, Ayuntamiento, Esperanza!) ──
  if (hasSoportales && usable >= 3.8 && clearAbovePodium >= 3.35) {
    const pierD = 0.66;
    const pierW = min(0.76, step * 0.24);
    const archSpringY = shopTop - 0.45;
    const entabY0 = plinthH - 0.54;

    // Continuous molded stone colonnade entablature beam crowning the arcade (+0.74 m)
    edgeBox(pal.trim, p, ux, uy, nx, ny, 0.0, len, 0.0, pierD + 0.10, entabY0, plinthH + 0.08);
    // Recessed bronze shopfront lintel & sill behind piers (+0.24 m vs +0.66 m piers -> deep realistic shadow!)
    edgeBox(pal.frame, p, ux, uy, nx, ny, leftPad, len - rightPad, 0.0, 0.24, shopTop - 0.22, shopTop + 0.02, { sides: false });
    edgeBox(pal.frame, p, ux, uy, nx, ny, leftPad, len - rightPad, 0.0, 0.24, podiumY + 0.14, shopBot, { sides: false });

    // Rusticated ashlar stone colonnade piers down to sk!
    for (let k = 0; k <= count; k++) {
      const c = leftPad + k * step;
      const t0 = max(0.02, c - pierW / 2), t1 = min(len - 0.02, c + pierW / 2);
      edgeBox(pal.plinth, p, ux, uy, nx, ny, t0, t1, 0.0, pierD, sk, entabY0, { top: false, bottom: false });
      // Molded stone pier base & impost capital
      edgeBox(pal.trim, p, ux, uy, nx, ny, max(0, t0 - 0.06), min(len, t1 + 0.06), 0.0, pierD + 0.08, podiumY - 0.06, podiumY + 0.36);
      edgeBox(pal.trim, p, ux, uy, nx, ny, max(0, t0 - 0.06), min(len, t1 + 0.06), 0.0, pierD + 0.08, archSpringY - 0.22, archSpringY);
    }

    // Arched stone spandrel haunches + proud keystones + recessed shopfronts/portal between piers!
    for (let k = 0; k < count; k++) {
      const a0 = leftPad + k * step + pierW / 2;
      const a1 = leftPad + (k + 1) * step - pierW / 2;
      const span = a1 - a0;
      if (span < 0.95) continue;
      const mid = (a0 + a1) / 2;

      // Left & right sculpted arch haunch spandrels (filling upper corners cleanly to form an arch!)
      const hw = span * 0.24;
      if (entabY0 > archSpringY + 0.18) {
        edgeBox(pal.plinth, p, ux, uy, nx, ny, a0, a0 + hw, 0.0, pierD, archSpringY, entabY0, { top: false });
        edgeBox(pal.plinth, p, ux, uy, nx, ny, a1 - hw, a1, 0.0, pierD, archSpringY, entabY0, { top: false });
        // Proud central stone arch keystone (clave +0.76 m!)
        edgeBox(pal.trim, p, ux, uy, nx, ny, mid - 0.17, mid + 0.17, 0.0, pierD + 0.12, entabY0 - 0.24, entabY0 + 0.14);
      }

      if (k === portalIdx) {
        edgeQuad(pal.door, p, ux, uy, nx, ny, a0 + 0.16, a1 - 0.16, 0.18, podiumY + 0.08, shopTop - 0.72);
        edgeBox(pal.brass, p, ux, uy, nx, ny, a0 + 0.14, a1 - 0.14, 0.0, 0.26, shopTop - 0.72, shopTop - 0.58);
        edgeQuad(pal.glass, p, ux, uy, nx, ny, a0 + 0.16, a1 - 0.16, 0.18, shopTop - 0.58, shopTop - 0.22);
      } else {
        edgeQuad(pal.shopGlass, p, ux, uy, nx, ny, a0 + 0.08, a1 - 0.08, 0.18, shopBot, shopTop - 0.22);
      }
    }
    return;
  }

  // ── B) Historic Rusticated Ashlar Ground-Floor Piers + Bronze Shopfronts + Portales + Toldos ──
  const pilW = min(0.48, step * 0.16);
  const pilD = 0.28;

  // Continuous dark-bronze shopfront fascia & sill (strictly behind +0.28 m stone piers!)
  edgeBox(pal.frame, p, ux, uy, nx, ny, leftPad, len - rightPad, 0.0, 0.24, shopTop - 0.24, shopTop + 0.06, { sides: false });
  if (lod <= 1) edgeBox(pal.frame, p, ux, uy, nx, ny, leftPad, len - rightPad, 0.0, 0.23, podiumY + 0.14, shopBot, { sides: false });

  if (len >= CFG.pilasterMinEdge) {
    for (let k = 0; k <= count; k++) {
      const c = leftPad + k * step;
      const t0 = max(0.02, c - pilW / 2), t1 = min(len - 0.02, c + pilW / 2);
      edgeBox(pal.plinth, p, ux, uy, nx, ny, t0, t1, 0.0, pilD, sk, plinthH - 0.16, { top: false, bottom: false });
      // Molded stone pier capital block on detailed tiers
      if (lod <= 1) {
        edgeBox(pal.trim, p, ux, uy, nx, ny, max(0, t0 - 0.04), min(len, t1 + 0.04), 0.0, pilD + 0.06, plinthH - 0.44, plinthH - 0.18);
      }
    }
  }

  for (let k = 0; k < count; k++) {
    const a0 = leftPad + k * step + pilW / 2 + 0.08;
    const a1 = leftPad + (k + 1) * step - pilW / 2 - 0.08;
    const bw = a1 - a0;
    if (bw < 0.85) continue;

    if (k === portalIdx) {
      // Carved Arched/Pedimented Residential Portal (portal señorial!)
      edgeBox(pal.trim, p, ux, uy, nx, ny, a0 - 0.10, a0 + 0.10, 0.0, 0.34, podiumY, shopTop + 0.08);
      edgeBox(pal.trim, p, ux, uy, nx, ny, a1 - 0.10, a1 + 0.10, 0.0, 0.34, podiumY, shopTop + 0.08);
      addWindowPediment(pal.trim, p, ux, uy, nx, ny, a0 - 0.14, a1 + 0.14, shopTop + 0.06, r1 < 0.5 ? "triangular" : "segmental", 0.38);
      edgeQuad(pal.door, p, ux, uy, nx, ny, a0 + 0.12, a1 - 0.12, 0.18, podiumY + 0.06, shopTop - 0.72);
      edgeBox(pal.brass, p, ux, uy, nx, ny, a0 + 0.10, a1 - 0.10, 0.0, 0.26, shopTop - 0.72, shopTop - 0.58);
      edgeQuad(pal.glass, p, ux, uy, nx, ny, a0 + 0.12, a1 - 0.12, 0.18, shopTop - 0.58, shopTop - 0.12);
    } else {
      edgeQuad(pal.shopGlass, p, ux, uy, nx, ny, a0, a1, 0.18, shopBot, shopTop - 0.24);
      // 3D projecting sloped striped/classic canvas awning (toldo +0.95 m!)
      const awningChance = zone === "pombo_bourgeois" ? 0.78 : 0.68;
      const awSeed = hash01(`${m.id}:aw:${e.pi}:${e.i}:${k}`);
      if (partTop >= 10 && len >= CFG.awningMinEdge && bw >= 1.35 && awSeed < awningChance) {
        const awMat = pick(pal.awnings, `${m.id}:awc:${e.pi}:${k >> 1}`);
        const striped = CFG.stripedAwnings && hash01(`${m.id}:st:${e.pi}:${e.i}:${k}`) < 0.55;
        addAwning(awMat, pal.awningCream, p, ux, uy, nx, ny, a0 - 0.02, a1 + 0.02, shopTop - 0.14, {
          drop: 0.56,
          depth: 0.95,
          valance: 0.24,
          striped,
        });
      }
    }
  }
};

// ── Historic Upper Floors Builder (Galerías, Balcones Corridos, Pediments, Shutters) ─────────────
const buildRoadUpperFloors = (e, plinthH, top, quoinStart, quoinEnd) => {
  const { p, ux, uy, nx, ny, len } = e;
  if (e.buried || len < 2.4) return;

  const baseY = max(plinthH, e.neighborTop + 0.35);
  if (top < baseY + 2.4) return;

  const floorH = 3.2;
  const floors = [];
  for (let y = baseY + 0.55; y + 1.85 <= top - 0.70; y += floorH) {
    floors.push({ yBot: y, yTop: y + 1.96, floorBase: y - 0.55 });
  }
  if (!floors.length) return;

  const numFloors = floors.length;
  const leftPad = quoinStart ? 0.86 : 0.52;
  const rightPad = quoinEnd ? 0.86 : 0.52;
  const usable = len - leftPad - rightPad;
  if (usable < 1.4) return;

  const count = max(1, floor(usable / CFG.roadBayStep));
  const step = usable / count;
  const winW = min(1.48, step * 0.46);

  // Assign mutually exclusive bay roles ("galeria" | "balcony" | "window") -> zero overlap!
  const bayRoles = [];
  const wantsGalerias =
    numFloors >= 2 &&
    len >= CFG.galeriaMinEdge &&
    (zone === "pombo_bourgeois" ||
      zone === "rualasal_historic" ||
      (zone === "catedral_historic" && r1 < 0.78) ||
      (zone === "porticada_stone" && r1 < 0.58));

  for (let k = 0; k < count; k++) {
    let role = "balcony";
    if (wantsGalerias) {
      if (count === 1) {
        role = len >= CFG.galeriaMinEdge ? "galeria" : "balcony";
      } else if (count === 2) {
        role = (k === 0 && r2 < 0.5) || (k === 1 && r2 >= 0.5) ? "galeria" : "balcony";
      } else if (zone === "pombo_bourgeois") {
        // Signature Plaza de Pombo / Hernán Cortés: corner + central white wood galerías!
        const isEnd = k === 0 || k === count - 1;
        const isCenter = count >= 5 && k === floor(count / 2);
        role = isEnd || isCenter ? "galeria" : "balcony";
      } else if (zone === "rualasal_historic") {
        role = k % 2 === 0 ? "galeria" : "balcony";
      } else {
        role = k === floor(count / 2) || (count >= 4 && (k === 0 || k === count - 1) && r2 < 0.45) ? "galeria" : "balcony";
      }
    } else if (zone === "porticada_stone" && count >= 3) {
      role = k % 2 === 1 ? "balcony" : "window";
    }
    bayRoles.push(role);
  }

  // Classical giant-order pilasters between bays on grand Plaza Porticada / Ayuntamiento blocks
  if (zone === "porticada_stone" && !wantsGalerias && count >= 2 && numFloors >= 2 && len >= 5.5) {
    const pilW = min(0.40, step * 0.12);
    const pilStride = lod >= 2 ? 2 : 1;
    for (let k = 0; k <= count; k += pilStride) {
      const c = leftPad + k * step;
      edgeBox(pal.trim, p, ux, uy, nx, ny, c - pilW / 2, c + pilW / 2, 0.0, 0.26, baseY + 0.12, top - 0.55, { top: false, bottom: false });
    }
  }

  // Continuous balconies (balcones corridos) across consecutive non-galería bays!
  const runs = [];
  let cur = null;
  for (let k = 0; k < count; k++) {
    if (bayRoles[k] !== "galeria") {
      const c = leftPad + (k + 0.5) * step;
      const a0 = c - step * 0.44, a1 = c + step * 0.44;
      if (!cur) cur = { t0: a0, t1: a1, hasBalcBay: bayRoles[k] === "balcony" };
      else { cur.t1 = a1; cur.hasBalcBay = cur.hasBalcBay || bayRoles[k] === "balcony"; }
    } else if (cur) {
      runs.push(cur);
      cur = null;
    }
  }
  if (cur) runs.push(cur);

  const balcFloorActive = (fi) => {
    if (fi === 0) return true; // Piano nobile always has wrought-iron balcony!
    if (numFloors >= 3 && fi === numFloors - 1 && lod <= 2) return true; // Crowning balcony!
    if (lod <= 1 && numFloors >= 5 && fi === floor(numFloors / 2)) return true; // Mid balcony!
    return false;
  };

  if (runs.length > 0 && len >= CFG.balcMinEdge) {
    for (let fi = 0; fi < numFloors; fi++) {
      const fl = floors[fi];
      if (balcFloorActive(fi)) {
        const slabY0 = fl.floorBase + 0.08, slabY1 = fl.floorBase + 0.32;
        for (const run of runs) {
          if (!run.hasBalcBay) continue;
          addBalconyHistoric(pal.trim, pal.iron, p, ux, uy, nx, ny, run.t0, run.t1, slabY0, slabY1, {
            bd: 0.64,
            corbels: CFG.corbels && (fi === 0 || lod === 0),
          });
        }
      } else if (lod === 0 && fi % 2 === 1) {
        for (const run of runs) {
          edgeBox(pal.trim, p, ux, uy, nx, ny, run.t0, run.t1, 0.0, 0.24, fl.yBot - 0.18, fl.yBot);
        }
      }
    }
  }

  // Build each bay cleanly
  for (let k = 0; k < count; k++) {
    const c = leftPad + (k + 0.5) * step;
    const role = bayRoles[k];

    if (role === "galeria") {
      // Traditional Cantabrian White Wooden Galería / Mirador (+0.80 m deep!)
      // Wood backing carcass extends to +0.62 m; glass panes sit strictly at +0.80 m (+0.18 m offset -> ZERO z-fighting!);
      // side wood cheeks & subdivided mullions extend to +0.84 m so oblique views see solid framed joinery!
      const gw = min(2.58, step * 0.72);
      const g0 = c - gw / 2, g1 = c + gw / 2;
      const gBack = 0.62;
      const gGlass = 0.80;
      const gTrim = 0.84;
      const gy0 = baseY + 0.22;
      const gy1 = floors[numFloors - 1].yTop + 0.34;

      // Backing white wood volume (0 .. 0.62 m)
      edgeBox(pal.galeria, p, ux, uy, nx, ny, g0, g1, 0.0, gBack, gy0, gy1);
      // Full-depth left & right white wood corner frame cheeks (0 .. 0.84 m) — closes side gap cleanly!
      const cheekW = 0.15;
      edgeBox(pal.galeria, p, ux, uy, nx, ny, g0, g0 + cheekW, gBack, gTrim, gy0, gy1, { back: false });
      edgeBox(pal.galeria, p, ux, uy, nx, ny, g1 - cheekW, g1, gBack, gTrim, gy0, gy1, { back: false });
      // Molded stone base slab (+0.88 m) + underside stone corbel brackets!
      edgeBox(pal.trim, p, ux, uy, nx, ny, g0 - 0.08, g1 + 0.08, 0.0, gTrim + 0.06, gy0 - 0.22, gy0);
      if (CFG.corbels) {
        edgeBox(pal.trim, p, ux, uy, nx, ny, g0 + 0.14, g0 + 0.38, 0.0, gTrim - 0.08, gy0 - 0.56, gy0 - 0.22, { top: false });
        edgeBox(pal.trim, p, ux, uy, nx, ny, g1 - 0.38, g1 - 0.14, 0.0, gTrim - 0.08, gy0 - 0.56, gy0 - 0.22, { top: false });
      }
      // Overhanging molded cap cornice (+0.96 m!)
      edgeBox(pal.trim, p, ux, uy, nx, ny, g0 - 0.12, g1 + 0.12, 0.0, gTrim + 0.12, gy1, gy1 + 0.26);

      const splitMullion = gw >= 1.85 && lod <= 1;
      for (let fi = 0; fi < numFloors; fi++) {
        const fl = floors[fi];
        // Molded horizontal wooden spandrel panel between floors (strictly outside glass Y range!)
        if (fi > 0) {
          edgeBox(pal.galeria, p, ux, uy, nx, ny, g0 + cheekW, g1 - cheekW, gBack, gTrim + 0.02, fl.floorBase + 0.02, fl.yBot - 0.08, { back: false, sides: false });
        }
        const paneY0 = fl.yBot - 0.06, paneY1 = fl.yTop + 0.08;
        if (splitMullion) {
          const mid = (g0 + g1) / 2;
          // Center wooden mullion post (strictly between left & right panes in t!)
          edgeBox(pal.galeria, p, ux, uy, nx, ny, mid - 0.07, mid + 0.07, gBack, gTrim, paneY0, paneY1, { back: false, top: false, bottom: false });
          edgeQuad(pal.galGlass, p, ux, uy, nx, ny, g0 + cheekW + 0.02, mid - 0.08, gGlass, paneY0, paneY1);
          edgeQuad(pal.galGlass, p, ux, uy, nx, ny, mid + 0.08, g1 - cheekW - 0.02, gGlass, paneY0, paneY1);
        } else {
          edgeQuad(pal.galGlass, p, ux, uy, nx, ny, g0 + cheekW + 0.02, g1 - cheekW - 0.02, gGlass, paneY0, paneY1);
        }
      }
      continue;
    }

    // Tall French balcony door or stone-framed window bay with pediments & shutters!
    const w0 = c - winW / 2, w1 = c + winW / 2;
    const pedStyle = (k + (r2 < 0.5 ? 0 : 1)) % 2 === 0 ? "triangular" : "segmental";
    const canShutters = CFG.shutters && step - winW >= 0.72 && (zone !== "porticada_stone" || r2 < 0.5);

    for (let fi = 0; fi < numFloors; fi++) {
      const fl = floors[fi];
      const isBalcFloor = balcFloorActive(fi) && len >= CFG.balcMinEdge;
      const glassBot = isBalcFloor ? fl.floorBase + 0.34 : fl.yBot;

      // Glass strictly at +0.18 m outward
      edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, glassBot, fl.yTop);

      // Decorative flanking wooden shutters strictly outside glass t-range (+0.19 m)
      if (canShutters && (fi === 0 || fi === 1 || lod === 0)) {
        const shW = min(0.28, (step - winW) * 0.28);
        edgeQuad(pal.shutter, p, ux, uy, nx, ny, w0 - shW - 0.04, w0 - 0.04, 0.19, glassBot + 0.04, fl.yTop - 0.02);
        edgeQuad(pal.shutter, p, ux, uy, nx, ny, w1 + 0.04, w1 + shW + 0.04, 0.19, glassBot + 0.04, fl.yTop - 0.02);
      }

      // Projecting 3D window pediments (guardapolvos / frontones +0.26 m) on noble & crowning floors!
      if (CFG.pediments) {
        if (fi === 0) {
          addWindowPediment(pal.trim, p, ux, uy, nx, ny, w0 - 0.10, w1 + 0.10, fl.yTop, pedStyle, 0.26);
        } else if (CFG.pedimentFloors >= 2 && fi === numFloors - 1) {
          addWindowPediment(pal.trim, p, ux, uy, nx, ny, w0 - 0.08, w1 + 0.08, fl.yTop, "cornice", 0.26);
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
  if (startY + 1.8 > top - 0.75) return;

  const count = max(1, floor((len - 1.4) / CFG.nonRoadStep));
  const step = (len - 1.4) / count;
  const winW = min(1.36, step * 0.42);
  const yStep = lod >= 3 ? 6.4 : 3.2;
  for (let y = startY; y + 1.75 <= top - 0.75; y += yStep) {
    for (let k = 0; k < count; k++) {
      const c = 0.7 + (k + 0.5) * step;
      edgeQuad(pal.glass, p, ux, uy, nx, ny, c - winW / 2, c + winW / 2, 0.18, y, y + 1.75);
    }
  }
};

// ── Arched Parisian Roof Dormers (Buhardillas) on Slate Mansards ─────────────────────────────────
const addRoadDormers = (e, pts, roofBaseY, rise) => {
  if (!e.isRoad || e.buried || e.len < 6.4 || rise < 1.55) return;
  const { p, ux, uy, nx, ny, len } = e;
  const count = min(CFG.maxDormersPerEdge, max(1, floor((len - 2.4) / 6.6)));
  const step = (len - 2.4) / count;
  const dw = 1.52;
  const dy0 = roofBaseY + 0.22;
  const dy1 = min(roofBaseY + rise - 0.22, dy0 + 1.48);
  if (dy1 <= dy0 + 0.85) return;

  for (let k = 0; k < count; k++) {
    const c = 1.2 + (k + 0.5) * step;
    const backMid = [p[0] + ux * c - nx * 0.9, p[1] + uy * c - ny * 0.9];
    const dBack = pointInPoly(backMid, pts) ? -0.85 : -0.20;
    // Stone/zinc dormer body
    edgeBox(pal.trim, p, ux, uy, nx, ny, c - dw / 2, c + dw / 2, dBack, 0.50, dy0, dy1, { back: false, bottom: false });
    // Arched/segmental dormer pediment hood cap (+0.62 m)
    addWindowPediment(pal.roof, p, ux, uy, nx, ny, c - dw / 2 - 0.10, c + dw / 2 + 0.10, dy1, "segmental", 0.62);
    // Dormer glass strictly +0.18 m outward from dormer front (0.50 + 0.18 = 0.68 m!)
    edgeQuad(pal.glass, p, ux, uy, nx, ny, c - dw * 0.34, c + dw * 0.34, 0.68, dy0 + 0.16, dy1 - 0.16);
  }
};

// ── Stone-Capped Brick Chimneys Strictly Inside Roof Footprint ───────────────────────────────────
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
    const hw = 0.44, hd = 0.36;
    const box = [[x - hw, y - hd], [x + hw, y - hd], [x + hw, y + hd], [x - hw, y + hd]];
    const cap = [[x - hw - 0.12, y - hd - 0.12], [x + hw + 0.12, y - hd - 0.12], [x + hw + 0.12, y + hd + 0.12], [x - hw - 0.12, y + hd + 0.12]];
    rawPrism(pal.chimney, box, roofTopY - 0.5, roofTopY + 1.50, { roof: pal.chimney, cap: false });
    rawPrism(pal.trim, cap, roofTopY + 1.50, roofTopY + 1.74, { roof: pal.trim });
    placed++;
    chimneysPlaced++;
  }
};

// ── Execute Bespoke or General Historic Core Generation ──────────────────────────────────────────
if (isSubestacionTantin) {
  buildSubestacionTantin();
} else if (isCocinaEconomica) {
  buildCocinaEconomica();
} else {
  // General museum-grade historic Santander core builder across all parts
  let quoinCornersRemaining = CFG.totalQuoinCorners;
  // Sort parts tallest-first so corner quoin quota goes to the grandest street-facing volumes!
  const sortedParts = [...parts].sort((a, b) => b.top - a.top || b.area - a.area);
  for (const pa of sortedParts) {
    const { pts, edges, top, area } = pa;
    if (pts.length < 3 || area < 3.0) continue;

    // Uphill-safe stone podium calculation so ground-floor shopfronts NEVER sit half-buried!
    let podiumY = 0.0;
    if (uphill > 2.0) {
      if (top >= uphill + 6.8) {
        podiumY = round2(min(uphill * 0.80, 4.1));
      } else if (top >= 11.0) {
        podiumY = round2(min(uphill * 0.65, max(0, top - 6.6)));
      } else {
        // Low annex on steep hill -> keep as solid rusticated ashlar stone base!
        podiumY = round2(min(uphill, top - 1.2));
      }
    }

    const plinthH =
      top < 10.5
        ? min(top - 0.4, max(podiumY + 0.6, min(3.7, top * 0.48)))
        : min(top - 3.0, podiumY + (hasSoportales ? 4.30 : 4.00));

    const hasFullRoof = top >= 11.0 && area >= 22;
    const isRoadPart = edges.some((e) => e.isRoad && !e.buried);
    const bandFilterPlinth = (e) =>
      !e.buried && e.neighborTop < plinthH - 0.5 && (e.isRoad ? e.len >= CFG.roadBandMinLen : e.len >= CFG.bandMinNonRoadLen);
    const bandFilterTop = (e) =>
      !e.buried && e.neighborTop < top - 1.2 && (e.isRoad ? e.len >= CFG.roadBandMinLen : e.len >= CFG.bandMinNonRoadLen);

    // 1. Deep ashlar stone foundation plinth strictly down to sk (<= -1.8 m)
    partWalls(pal.plinth, edges, sk, plinthH, { cullBuried: true });

    // 2. Main upper facade prism
    partWalls(pal.wall, edges, plinthH, top, { cullBuried: true });
    if (!hasFullRoof) lid(pal.roof, pts, top);

    // 3. 3D horizontal moldings: plinth cap imposta + deep modillioned roof cornice (+0.46 m!)
    addBand(pal.trim, edges, plinthH - 0.18, plinthH + 0.14, 0.32, bandFilterPlinth, { minLen: 0.4, bridgeCorners: lod <= 2 });

    // Double-stepped frieze & deep overhanging crown cornice (+0.46 m!)
    if (isRoadPart && lod <= 1) {
      addBand(pal.trim, edges, top - 0.58, top - 0.30, 0.28, (e) => e.isRoad && !e.buried, { minLen: 0.5 });
    }
    addBand(pal.trim, edges, top - 0.30, top + 0.14, 0.46, bandFilterTop, { minLen: 0.4, bridgeCorners: lod <= 2 });

    // Rhythmic modillion brackets under cornice on road-facing facades
    if (CFG.modillions && isRoadPart && top >= 11.0) {
      for (const e of edges) {
        if (e.isRoad && !e.buried && e.len >= 4.2) {
          addCorniceModillions(pal.trim, e, top - 0.58, top - 0.30, 0.42, 2.55);
        }
      }
    }

    // 4. Corner stone quoins (esquinales de sillería +0.22 m!) on prominent exterior corners (building-wide quota!)
    const quoinCorners =
      isRoadPart && top >= 11.0 && quoinCornersRemaining > 0
        ? addCornerQuoins(pal.trim, edges, plinthH + 0.28, top - 0.65, {
            maxCorners: min(2, quoinCornersRemaining),
            stepY: CFG.quoinStepY,
          })
        : new Set();
    quoinCornersRemaining = max(0, quoinCornersRemaining - quoinCorners.size);

    // 5. Facade articulation per edge
    const nEdges = edges.length;
    for (const e of edges) {
      if (e.buried) continue;
      if (e.isRoad) {
        const qStart = quoinCorners.has(e.i);
        const qEnd = quoinCorners.has((e.i + 1) % nEdges);
        buildRoadGroundFloor(e, podiumY, plinthH, top, qStart, qEnd);
        buildRoadUpperFloors(e, plinthH, top, qStart, qEnd);
      } else if (area >= 20) {
        buildNonRoadWindows(e, plinthH, top);
      }
    }

    // 6. Crowning stone roof balustrade + corner urn finials on classic stately blocks!
    const isSlate = pal.roof.startsWith("slate");
    const wantsBalustrade =
      hasFullRoof &&
      isRoadPart &&
      top >= 17.5 &&
      (zone === "porticada_stone" || (zone === "pombo_bourgeois" && r3 < 0.6) || (zone === "catedral_historic" && r3 < 0.45));

    if (wantsBalustrade) {
      addRoofBalustrade(pal.trim, pal.plinth, edges, top + 0.14, {
        urns: lod <= 2,
        maxUrns: CFG.balustradeUrns,
      });
    }

    // 7. Concave-safe roof: Parisian slate mansard with arched buhardillas OR terracotta hip roof with chimneys
    if (hasFullRoof) {
      const roofStartY = top + 0.14;
      const safeHip = isSafeHip(pts, 0.54);
      if (safeHip) {
        const rise = isSlate ? 3.15 : 2.60;
        addSafeHipRoof(pal.roof, pal.trim, pts, edges, roofStartY, roofStartY + rise, 0.54, wantsBalustrade ? 0.14 : 0.38);
        if (isSlate && isRoadPart && !wantsBalustrade) {
          for (const e of edges) addRoadDormers(e, pts, roofStartY, rise);
        }
        if (area >= 50) addChimneys(pts, roofStartY + rise, isRoadPart ? 2 : 1);
      } else {
        const skirtRise = isSlate ? 2.20 : 1.55;
        addMansardSkirt(pal.roof, pal.trim, pts, edges, roofStartY, roofStartY + skirtRise, wantsBalustrade ? 0.14 : 0.38, CFG.eaveMinNonRoadLen);
        if (isSlate && isRoadPart && !wantsBalustrade) {
          for (const e of edges) addRoadDormers(e, pts, roofStartY, skirtRise);
        }
        if (area >= 65) addChimneys(pts, roofStartY + skirtRise, 1);
      }
    } else if (area >= 16) {
      addBand(pal.trim, edges, top + 0.14, top + 0.60, 0.24, bandFilterTop, { minLen: 1.5, bridgeCorners: false });
    }
  }

  // ── 8. Sculpted Octagonal Corner Torreones / Zinc Cupolas with Finials on Showcase Corner Blocks ─
  if (m.corner && maxPartTop >= 21.0) {
    let bestCorner = null;
    for (const pa of parts) {
      if (pa.top < max(17.5, maxPartTop * 0.78) || pa.area < 32) continue;
      const n = pa.edges.length;
      for (let i = 0; i < n; i++) {
        const prev = pa.edges[(i - 1 + n) % n];
        const curr = pa.edges[i];
        if (!prev.isRoad && !curr.isRoad) continue;
        if (prev.buried || curr.buried) continue;
        const cr = prev.ux * curr.uy - prev.uy * curr.ux;
        if (cr <= 0.18) continue;

        const v = curr.p;
        const bx = -(prev.nx + curr.nx), by = -(prev.ny + curr.ny);
        const bl = hypot(bx, by);
        if (bl < 1e-4) continue;
        const ix = bx / bl, iy = by / bl;

        let fitPt = null, fitR = 0;
        for (const dist of [2.9, 2.4, 2.0, 1.6]) {
          const cand = [v[0] + ix * dist, v[1] + iy * dist];
          if (!pointInPoly(cand, pa.pts)) continue;
          const clear = minDistToPolyEdge(cand, pa.pts);
          if (clear >= 1.35) {
            fitPt = cand;
            fitR = min(3.0, clear * 0.90);
            break;
          }
        }
        if (!fitPt) continue;

        const bothRoad = prev.isRoad && curr.isRoad ? 1 : 0;
        const score = bothRoad * 100 + cr * 32 + (pa.top / maxPartTop) * 28 + fitR * 10 + min(prev.len, curr.len);
        if (!bestCorner || score > bestCorner.score) {
          bestCorner = { pa, pt: fitPt, r: fitR, score };
        }
      }
    }

    // Reserve grand corner torreones / zinc cupolas for genuine corner showcase blocks (high score or prestige zones)
    const isShowcase = bestCorner && (bestCorner.score >= 130 || zone === "porticada_stone" || zone === "pombo_bourgeois" || r0 < 0.62);

    if (isShowcase) {
      const { pa, pt: [cx, cy], r } = bestCorner;
      const isSlate = pal.roof.startsWith("slate");
      const baseRoof = pa.top + (isSafeHip(pa.pts, 0.54) ? 0.55 : isSlate ? 1.95 : 1.35);
      const crownStyle =
        zone === "porticada_stone" ? (r3 < 0.55 ? 0 : 1) :
        zone === "pombo_bourgeois" ? (r3 < 0.65 ? 0 : 2) :
        r3 < 0.45 ? 0 : r3 < 0.75 ? 2 : 1;

      if (crownStyle === 0) {
        // Sculpted Octagonal Corner Torreón + Curved Zinc/Slate Cupola + Lantern + Brass Finial!
        const R = max(1.55, min(2.9, r));
        const drumH = 2.65;
        const domeH = 3.25;
        const domeMat = r1 < 0.52 ? "metal #6b7782" : "slate #39424d";
        turned(pal.trim, cx, cy, [
          [pa.top - 0.2, R * 1.08],
          [baseRoof + 0.18, R * 0.98],
          [baseRoof + drumH, R * 0.96],
          [baseRoof + drumH + 0.28, R * 1.12],
        ], 8, { turn: PI / 8 });
        // Recessed clerestory drum windows strictly +0.20 m outside drum wall
        turned(pal.glass, cx, cy, [
          [baseRoof + 0.62, R * 0.97 + 0.22],
          [baseRoof + drumH - 0.34, R * 0.97 + 0.22],
        ], 8, { turn: PI / 8, cap: false, base: false });
        // Curved bell-profile octagonal zinc/slate cupola
        const d0 = baseRoof + drumH + 0.28;
        turned(domeMat, cx, cy, [
          [d0, R * 1.05],
          [d0 + domeH * 0.36, R * 0.90],
          [d0 + domeH * 0.72, R * 0.50],
          [d0 + domeH, 0.24],
        ], 8, { turn: PI / 8 });
        // Lantern collar + tall brass finial spire
        turned(pal.brass, cx, cy, [
          [d0 + domeH, 0.26],
          [d0 + domeH + 0.34, 0.16],
          [d0 + domeH + 1.65, 0.04],
        ], 6);
      } else if (crownStyle === 1) {
        // Monumental Stone Belvedere Pavilion + Stepped Pyramidal Slate/Zinc Crown + Brass Finial!
        const R = max(1.55, min(2.8, r));
        const h1 = baseRoof + 2.75;
        turned(pal.trim, cx, cy, [
          [pa.top - 0.2, R * 1.08],
          [baseRoof + 0.20, R * 1.04],
          [h1, R * 1.00],
          [h1 + 0.30, R * 1.16],
        ], 8, { turn: PI / 8 });
        turned(pal.glass, cx, cy, [
          [baseRoof + 0.64, R * 1.02 + 0.22],
          [h1 - 0.34, R * 1.02 + 0.22],
        ], 8, { turn: PI / 8, cap: false, base: false });
        const h2 = h1 + 0.30;
        turned(pal.roof, cx, cy, [
          [h2, R * 1.14],
          [h2 + 1.35, R * 0.62],
          [h2 + 2.75, 0.20],
        ], 8, { turn: PI / 8 });
        turned(pal.brass, cx, cy, [
          [h2 + 2.75, 0.22],
          [h2 + 4.10, 0.04],
        ], 6);
      } else {
        // Cantabrian White-Wood Corner Mirador Turret + Steep Octagonal Slate Spire + Iron Finial!
        const R = max(1.40, min(2.45, r));
        const h1 = baseRoof + 2.45;
        turned(pal.galeria, cx, cy, [
          [pa.top - 0.2, R * 1.04],
          [baseRoof + 0.20, R * 1.00],
          [h1, R * 0.98],
          [h1 + 0.26, R * 1.12],
        ], 8, { turn: PI / 8 });
        turned(pal.galGlass, cx, cy, [
          [baseRoof + 0.56, R * 0.99 + 0.22],
          [h1 - 0.30, R * 0.99 + 0.22],
        ], 8, { turn: PI / 8, cap: false, base: false });
        const h2 = h1 + 0.26;
        turned("slate #38414c", cx, cy, [
          [h2, R * 1.12],
          [h2 + 1.45, R * 0.58],
          [h2 + 3.25, 0.12],
        ], 8, { turn: PI / 8 });
        turned(pal.iron, cx, cy, [
          [h2 + 3.25, 0.12],
          [h2 + 4.30, 0.03],
        ], 6);
      }
    }
  }
}

writeFileSync(file, glb(s));
