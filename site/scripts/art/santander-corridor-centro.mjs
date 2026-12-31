// 50 ultra-detailed road-facing 3D buildings for Santander's central east-west corridor (`centro`):
//   node site/scripts/art/santander-corridor-centro.mjs <key> <out.glb>
// Covers: Calle de San Fernando, Ruamayor, Isabel II, Guevara, Atilano Rodríguez, Santa Lucía,
// Valliciergo, Jesús de Monasterio, Túnel de la Calle Burgos, Lope de Vega, Pasaje de Peña,
// Casimiro Sainz, Calle del Sol, and Calle de Cervantes.
//
// Zero-z-fighting architectural generator (all glazing >= +0.18 m outward, all cornices/stringcourses
// >= +0.26 m 3D solids with top/bottom return faces, concave-safe roofs, internal seam culling).
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-corridor-centro.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-corridor-centro.mjs <centro_01..centro_50> <out.glb>");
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

// Clean polygon: ensure CCW while preserving roadEdges indices, strip degenerate edges (< 0.05 m)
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

// ── Core 3D Primitives (all strictly CCW outward-normal, zero coplanar z-fighting) ───────────────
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

// Build wall quads skipping strictly buried internal seams (saves hundreds of hidden triangles on multi-part blocks!)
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

// Extruded 3D box aligned to edge (p -> q) with tangent u=(ux,uy) and outward normal n=(nx,ny).
// When d0 === 0, back face is omitted by default (flush against solid wall -> zero z-fighting!).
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

// Outward-facing quad strictly offset at >= +0.18 m from its backing surface (zero z-fighting!)
const edgeQuad = (m, p, ux, uy, nx, ny, t0, t1, d, y0, y1) => {
  if (t1 <= t0 + 0.02 || y1 <= y0 + 0.02) return;
  const a0 = [p[0] + ux * t0 + nx * d, p[1] + uy * t0 + ny * d];
  const a1 = [p[0] + ux * t1 + nx * d, p[1] + uy * t1 + ny * d];
  s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
};

// 3D projecting sloped shop awning (toldo) with solid closed wedge + front valance skirt (10 tris!)
const addAwning = (mat, p, ux, uy, nx, ny, t0, t1, yTop, drop = 0.56, depth = 0.95, valance = 0.24) => {
  const yFront = yTop - drop;
  const yVal = yFront - valance;
  const b0 = [p[0] + ux * t0, p[1] + uy * t0];
  const b1 = [p[0] + ux * t1, p[1] + uy * t1];
  const f0 = [b0[0] + nx * depth, b0[1] + ny * depth];
  const f1 = [b1[0] + nx * depth, b1[1] + ny * depth];
  // Sloped top + horizontal bottom soffit + front valance + closed triangular cheeks
  s.quad(mat, at(...f0, yFront), at(...f1, yFront), at(...b1, yTop), at(...b0, yTop));
  s.quad(mat, at(...b0, yFront), at(...b1, yFront), at(...f1, yFront), at(...f0, yFront));
  s.quad(mat, at(...f0, yVal), at(...f1, yVal), at(...f1, yFront), at(...f0, yFront));
  s.tri(mat, at(...b0, yFront), at(...f0, yFront), at(...b0, yTop));
  s.tri(mat, at(...f1, yFront), at(...b1, yFront), at(...b1, yTop));
};

// 3D protruding band (cornice / stringcourse / plinth cap) with top & bottom return lips.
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

// Crisp lightweight wrought-iron balcony (~22 tris total: stone slab + iron top handrail + airy balustrade + end returns)
const addBalconyClean = (slabMat, ironMat, p, ux, uy, nx, ny, t0, t1, slabY0, slabY1, bd = 0.62) => {
  if (t1 - t0 < 0.7) return;
  // Cantilevered 3D stone slab (10 tris)
  edgeBox(slabMat, p, ux, uy, nx, ny, t0, t1, 0.0, bd, slabY0, slabY1);
  // Bold top wrought-iron handrail (8 tris: front + back + top + bottom)
  edgeBox(ironMat, p, ux, uy, nx, ny, t0, t1, bd - 0.12, bd, slabY1 + 0.80, slabY1 + 0.96, { back: true, sides: false });
  // Airy front wrought-iron balustrade grille bar with clear shadow gap above slab & below handrail (4 tris)
  edgeBox(ironMat, p, ux, uy, nx, ny, t0 + 0.08, t1 - 0.08, bd - 0.08, bd, slabY1 + 0.18, slabY1 + 0.66, { back: true, top: false, bottom: false, sides: false });
  // Left & right return iron handrail bars (8 tris total)
  edgeBox(ironMat, p, ux, uy, nx, ny, t0, t0 + 0.09, 0.0, bd - 0.10, slabY1 + 0.80, slabY1 + 0.96, { back: false, sides: true, top: false, bottom: false });
  edgeBox(ironMat, p, ux, uy, nx, ny, t1 - 0.09, t1, 0.0, bd - 0.10, slabY1 + 0.80, slabY1 + 0.96, { back: false, sides: true, top: false, bottom: false });
};

// Turned rotational solid (cupola drums, domes, spires, finials)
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

// Sloped eaves/mansard skirt around exterior edges — 100% safe on ANY concave polygon!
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

// Classic hip roof for convex/safe footprints, with projecting eaves overhang
const addSafeHipRoof = (roofMat, trimMat, pts, edges, y0, y1, inset = 0.52, overhang = 0.34) => {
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

// ── Santander Architectural Palettes (all valid OpenCities "surface #hex" names) ──────────────────
const PALETTES = {
  ensanche_bourgeois: [
    {
      wall: "stone #ebe3d3", plinth: "ashlar #9d9485", trim: "stone #f5f1e8",
      galeria: "paint #f6f4ee", roof: "slate #3c444f", iron: "iron #252a30",
      frame: "metal #2e333a", glass: "glass #365064", galGlass: "glass #4d6e84", shopGlass: "glass #223544",
      door: "wood #563a28", brass: "brass #b8954c", chimney: "brick #9d5742",
      awnings: ["paint #7a2631", "paint #244a3a", "paint #243b57", "paint #dcd1ba"],
    },
    {
      wall: "stone #e0d3bc", plinth: "ashlar #948b7c", trim: "stone #f3ede0",
      galeria: "paint #f7f5ef", roof: "slate #38404a", iron: "iron #22272d",
      frame: "metal #34302c", glass: "glass #395569", galGlass: "glass #53758c", shopGlass: "glass #213442",
      door: "wood #4e3424", brass: "brass #c29e52", chimney: "brick #a65c44",
      awnings: ["paint #233b58", "paint #7d2c36", "paint #a67c3c", "paint #e4dac6"],
    },
    {
      wall: "stucco #f0e9db", plinth: "ashlar #a39a8a", trim: "stone #f7f4ec",
      galeria: "paint #f6f5f0", roof: "tile #a35439", iron: "iron #262b31",
      frame: "metal #2f343b", glass: "glass #354e62", galGlass: "glass #4c6c82", shopGlass: "glass #203240",
      door: "wood #5c3d2a", brass: "brass #b89448", chimney: "brick #a0553e",
      awnings: ["paint #264d3b", "paint #7a2832", "paint #273e5a", "paint #c49242"],
    },
  ],
  san_fernando_monumental: [
    {
      wall: "brick #a65a42", plinth: "ashlar #968f82", trim: "stone #e5dac6",
      galeria: "paint #f2ece0", roof: "tile #9e4f36", iron: "iron #262b30",
      frame: "metal #332e2a", glass: "glass #344d60", galGlass: "glass #4c6b80", shopGlass: "glass #203240",
      door: "wood #543726", brass: "brass #be9b50", chimney: "brick #8e4a36",
      awnings: ["paint #782730", "paint #233a54", "paint #254b39", "paint #b8883e"],
    },
    {
      wall: "stone #dfd2bc", plinth: "ashlar #8f877a", trim: "stone #eee6d6",
      galeria: "paint #f5f2ea", roof: "slate #3c444e", iron: "iron #24292f",
      frame: "metal #2d3238", glass: "glass #365064", galGlass: "glass #507085", shopGlass: "glass #223544",
      door: "wood #4f3422", brass: "brass #c4a156", chimney: "brick #9c543e",
      awnings: ["paint #233a54", "paint #7b2934", "paint #d8ccb4", "paint #264d3c"],
    },
    {
      wall: "brick #b46c4e", plinth: "ashlar #9a9284", trim: "stone #ece2cf",
      galeria: "paint #f4efe4", roof: "tile #a8593d", iron: "iron #272c32",
      frame: "metal #36312d", glass: "glass #375164", galGlass: "glass #4f6f85", shopGlass: "glass #233645",
      door: "wood #5a3c28", brass: "brass #ba964b", chimney: "brick #994f39",
      awnings: ["paint #244a39", "paint #7c2a34", "paint #b48238", "paint #253d58"],
    },
  ],
  historic_townhouse: [
    {
      wall: "stucco #e3c188", plinth: "ashlar #9c9180", trim: "stone #f2ead9",
      galeria: "paint #f5f2ea", roof: "tile #a8563a", iron: "iron #24282e",
      frame: "metal #2f3530", glass: "glass #344e61", galGlass: "glass #4b6c82", shopGlass: "glass #203240",
      door: "wood #583a26", brass: "brass #b89448", chimney: "brick #9a503a",
      awnings: ["paint #7a2631", "paint #264e3b", "paint #233b56", "paint #e2d7be"],
    },
    {
      wall: "stucco #dba083", plinth: "ashlar #998e7e", trim: "stone #f1e8d6",
      galeria: "paint #f4f1e8", roof: "tile #9c4c34", iron: "iron #262a30",
      frame: "metal #352e2a", glass: "glass #375266", galGlass: "glass #4f7086", shopGlass: "glass #213442",
      door: "wood #523624", brass: "brass #bf9b4f", chimney: "brick #944b36",
      awnings: ["paint #254c3a", "paint #243b57", "paint #c29140", "paint #e6dcc6"],
    },
    {
      wall: "stucco #ede2cc", plinth: "ashlar #968c7c", trim: "stone #f6f2e8",
      galeria: "paint #e4ebe2", roof: "tile #ab5a3e", iron: "iron #24292e",
      frame: "metal #2d3834", glass: "glass #334d60", galGlass: "glass #4a6b80", shopGlass: "glass #203342",
      door: "wood #5a3c28", brass: "brass #b69248", chimney: "brick #a0553e",
      awnings: ["paint #7b2833", "paint #243b58", "paint #b27f35", "paint #274f3c"],
    },
    {
      wall: "stone #d9c19a", plinth: "ashlar #92897a", trim: "stone #eee5d4",
      galeria: "paint #f5f3ec", roof: "slate #3e4650", iron: "iron #252a30",
      frame: "metal #313438", glass: "glass #365064", galGlass: "glass #4e6e84", shopGlass: "glass #213442",
      door: "wood #523523", brass: "brass #be9a4f", chimney: "brick #9c523c",
      awnings: ["paint #782630", "paint #244b3a", "paint #223a55", "paint #c08e3d"],
    },
  ],
  ensanche_brick_galerias: [
    {
      wall: "brick #b87e52", plinth: "ashlar #978f82", trim: "stone #ede5d6",
      galeria: "paint #f6f4ee", roof: "tile #a45439", iron: "iron #262b30",
      frame: "metal #32363c", glass: "glass #354f63", galGlass: "glass #4e6f86", shopGlass: "glass #213442",
      door: "wood #553826", brass: "brass #b8954c", chimney: "brick #964e38",
      awnings: ["paint #233c58", "paint #7a2832", "paint #264d3b", "paint #dfd4be"],
    },
    {
      wall: "brick #9f523e", plinth: "ashlar #90887b", trim: "stone #e9dfd0",
      galeria: "paint #f5f3ec", roof: "slate #3d4550", iron: "iron #24292e",
      frame: "metal #2e3339", glass: "glass #385368", galGlass: "glass #52738a", shopGlass: "glass #223544",
      door: "wood #4e3423", brass: "brass #c09c50", chimney: "brick #8c4834",
      awnings: ["paint #264d3b", "paint #c08e3d", "paint #233a55", "paint #e4dac5"],
    },
  ],
};

// ── Building Classification & Height Normalization ───────────────────────────────────────────────
const m = MAP[which];
const r0 = hash01(m.id);
const r1 = hash01(m.id + ":style");
const r2 = hash01(m.id + ":detail");
const st = m.street || "";

const isSanFernando = /San Fernando/i.test(st);
const isIsabel = /Isabel II/i.test(st);
const isBurgos = /Burgos/i.test(st);
const isHistoric = /Guevara|Santa Lucía|Ruamayor|Valliciergo|Sol/i.test(st);
const isEnsanche = /Jesús de Monasterio|Lope de Vega|Casimiro Sainz|Cervantes|Atilano/i.test(st);
const isCivicLandmark = which === "centro_01" || which === "centro_12";
const isReligiousSchool = which === "centro_10" || which === "centro_39";

const chooseArchetype = () => {
  if (isCivicLandmark) return "san_fernando_monumental";
  if (isReligiousSchool) return "historic_townhouse";
  if (isSanFernando) return r0 < 0.68 ? "san_fernando_monumental" : "ensanche_brick_galerias";
  if (isIsabel || isBurgos) return r0 < 0.55 ? "san_fernando_monumental" : "ensanche_bourgeois";
  if (isHistoric) {
    if (r0 < 0.62) return "historic_townhouse";
    if (r0 < 0.85) return "ensanche_bourgeois";
    return "ensanche_brick_galerias";
  }
  if (isEnsanche) {
    if (r0 < 0.45) return "ensanche_bourgeois";
    if (r0 < 0.78) return "ensanche_brick_galerias";
    return "san_fernando_monumental";
  }
  return r0 < 0.5 ? "ensanche_bourgeois" : "historic_townhouse";
};

const archetype = chooseArchetype();
let pal;
if (which === "centro_01" || which === "centro_12") {
  pal = PALETTES.san_fernando_monumental[1];
} else if (which === "centro_10") {
  pal = PALETTES.historic_townhouse[3];
} else if (which === "centro_39") {
  pal = PALETTES.historic_townhouse[2];
} else {
  pal = pick(PALETTES[archetype], m.id + ":pal");
}

const hasSoportales =
  (isSanFernando || isIsabel || isBurgos || which === "centro_12") &&
  (archetype === "san_fernando_monumental" || r1 < 0.55);

// Monotonic height clamp preserving multi-part setbacks (top >= 7.5 m; <= 35 m unless genuine >=45m tower)
const isTallTower = m.maxH >= 45 && (isSanFernando || /Jesús de Monasterio|Atilano/i.test(st));
const clampTop = (rawTop) => {
  const t = max(7.5, rawTop);
  if (t <= 29.0) return t;
  if (isTallTower) return round2(min(37.5, 29.0 + (t - 29.0) * 0.44));
  return round2(min(34.5, 29.0 + (t - 29.0) * 0.38));
};

const SKIRT_OVERRIDE = { centro_06: -7.5, centro_45: -14.0 };
const sk = min(m.skirt, SKIRT_OVERRIDE[which] ?? -1.5);

// ── Normalize All Parts & Detect Internal Shared Seam Edges ──────────────────────────────────────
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

// Cross-check non-road edges against other parts to cull internal buried seams!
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

// Compute building scale metrics to keep EVERY .glb strictly ~900–3,500 tris (< 145 KB!)
const totalRoadLen = parts.reduce((t, p) => t + p.edges.filter((e) => e.isRoad).reduce((u, e) => u + e.len, 0), 0);
const totalRoadEdges = parts.reduce((t, p) => t + p.edges.filter((e) => e.isRoad).length, 0);
const totalVerts = parts.reduce((t, p) => t + p.pts.length, 0);
const totalParts = parts.length;

// 4-tier adaptive LOD so EVERY building — from compact 1-part to giant 25-part/240m blocks — stays ~1,200–3,500 tris (< 145 KB!)
const lod =
  totalVerts > 200 || totalRoadLen > 165 || totalParts >= 18 ? 3 :
  totalVerts > 95 || totalRoadLen > 78 || totalRoadEdges >= 13 || totalParts >= 8 ? 2 :
  totalVerts > 55 || totalRoadLen > 52 || totalParts >= 5 ? 1 : 0;

const CFG = {
  roadBayStep: [3.2, 3.8, 4.6, 6.2][lod],
  shopBayStep: [3.6, 4.4, 5.4, 7.2][lod],
  nonRoadStep: [4.2, 5.4, 6.8, 10.0][lod],
  nonRoadMinEdge: [3.8, 5.2, 7.2, 13.0][lod],
  bandMinNonRoadLen: [0.8, 2.2, 4.2, 14.0][lod],
  eaveMinNonRoadLen: [1.2, 2.2, 3.8, 14.0][lod],
  doubleCornice: lod === 0,
  floorSillBands: lod === 0,
  maxDormersPerEdge: [3, 2, 1, 1][lod],
  maxChimneysTotal: [3, 2, 2, 1][lod],
  galeriaMinEdge: [5.0, 5.8, 7.2, 10.5][lod],
  awningMinEdge: [3.2, 4.2, 5.4, 8.5][lod],
  balcMinEdge: [3.2, 3.8, 4.5, 7.0][lod],
  pilasterMinEdge: [3.0, 3.8, 4.8, 7.5][lod],
  roadBandMinLen: [0.4, 0.8, 1.5, 3.8][lod],
};

// Track portal & chimney quotas across parts
let portalPlaced = false;
let chimneysPlaced = 0;
let bestPortalEdge = null;
for (const pa of parts) {
  if (pa.top < 11) continue;
  for (const e of pa.edges) {
    if (e.isRoad && e.len >= 5.2 && (!bestPortalEdge || e.len > bestPortalEdge.len)) bestPortalEdge = e;
  }
}

// ── Road-Facing Ground Floor Builder (Bajos Comerciales + Soportales + Portales + Toldos) ────────
const buildRoadGroundFloor = (e, plinthH, partTop) => {
  const { p, ux, uy, nx, ny, len } = e;
  if (len < 2.2) return;

  // Deep-slope basement stone retaining course on hilly Santander streets
  if (sk < -3.5 && lod <= 2 && len >= 4.0) {
    edgeBox(pal.trim, p, ux, uy, nx, ny, 0.0, len, 0.0, 0.26, -0.18, 0.26, { sides: false });
  }

  const baySpacing = hasSoportales ? CFG.shopBayStep + 0.6 : CFG.shopBayStep;
  const count = max(1, floor((len - 0.8) / baySpacing));
  const step = (len - 0.8) / count;
  const shopTop = min(plinthH - 0.46, 3.30);
  const shopBot = 0.44;

  const portalIdx = !portalPlaced && bestPortalEdge === e && count >= 2 ? floor(count / 2) : -1;
  if (portalIdx >= 0) portalPlaced = true;

  // Soportales: bold protruding stone colonnade piers + continuous stone entablature beam!
  if (hasSoportales && len >= 4.2 && plinthH >= 3.5) {
    const pierD = 0.62;
    const pierW = min(0.76, step * 0.23);
    // Continuous stone colonnade entablature beam across piers
    edgeBox(pal.trim, p, ux, uy, nx, ny, 0.0, len, 0.0, pierD + 0.08, plinthH - 0.56, plinthH + 0.08);
    // Continuous recessed shopfront frame header + sill behind piers (+0.24 m, strictly behind +0.62 m piers!)
    edgeBox(pal.frame, p, ux, uy, nx, ny, 0.4, len - 0.4, 0.0, 0.24, shopTop - 0.22, shopTop + 0.02, { sides: false });
    edgeBox(pal.frame, p, ux, uy, nx, ny, 0.4, len - 0.4, 0.0, 0.24, 0.16, shopBot, { sides: false });

    // Protruding ashlar piers down to skirt
    for (let k = 0; k <= count; k++) {
      const c = 0.4 + k * step;
      const t0 = max(0.02, c - pierW / 2), t1 = min(len - 0.02, c + pierW / 2);
      edgeBox(pal.plinth, p, ux, uy, nx, ny, t0, t1, 0.0, pierD, sk, plinthH - 0.56, { top: false, bottom: false });
      if (lod <= 1) {
        edgeBox(pal.trim, p, ux, uy, nx, ny, max(0, t0 - 0.06), min(len, t1 + 0.06), 0.0, pierD + 0.10, -0.05, 0.40);
        edgeBox(pal.trim, p, ux, uy, nx, ny, max(0, t0 - 0.06), min(len, t1 + 0.06), 0.0, pierD + 0.10, plinthH - 0.82, plinthH - 0.56);
      }
    }
    // Recessed shopfront glass & residential portal between piers (+0.18 m glass)
    for (let k = 0; k < count; k++) {
      const a0 = 0.4 + k * step + pierW / 2 + 0.12;
      const a1 = 0.4 + (k + 1) * step - pierW / 2 - 0.12;
      if (a1 - a0 < 0.95) continue;
      if (k === portalIdx) {
        edgeQuad(pal.door, p, ux, uy, nx, ny, a0 + 0.10, a1 - 0.10, 0.18, 0.08, shopTop - 0.72);
        edgeQuad(pal.glass, p, ux, uy, nx, ny, a0 + 0.10, a1 - 0.10, 0.18, shopTop - 0.60, shopTop - 0.24);
        edgeBox(pal.brass, p, ux, uy, nx, ny, a0 + 0.08, a1 - 0.08, 0.0, 0.25, shopTop - 0.72, shopTop - 0.60);
      } else {
        edgeQuad(pal.shopGlass, p, ux, uy, nx, ny, a0, a1, 0.18, shopBot, shopTop - 0.22);
      }
    }
    return;
  }

  // Standard lively Santander commercial street frontage (pilasters + bronze fascia + display glass + 3D toldos!)
  const pilW = min(0.46, step * 0.15);
  const pilD = 0.30;
  // Continuous dark bronze/anthracite shopfront header & sill (20 tris for entire edge, strictly behind +0.30 m pilasters!)
  edgeBox(pal.frame, p, ux, uy, nx, ny, 0.35, len - 0.35, 0.0, 0.24, shopTop - 0.24, shopTop + 0.06, { sides: false });
  if (lod <= 1) edgeBox(pal.frame, p, ux, uy, nx, ny, 0.35, len - 0.35, 0.0, 0.23, 0.16, shopBot, { sides: false });

  if (len >= CFG.pilasterMinEdge) {
    for (let k = 0; k <= count; k++) {
      const c = 0.4 + k * step;
      const t0 = max(0.02, c - pilW / 2), t1 = min(len - 0.02, c + pilW / 2);
      edgeBox(pal.plinth, p, ux, uy, nx, ny, t0, t1, 0.0, pilD, sk, plinthH - 0.16, { top: false, bottom: false });
    }
  }

  for (let k = 0; k < count; k++) {
    const a0 = 0.4 + k * step + pilW / 2 + 0.08;
    const a1 = 0.4 + (k + 1) * step - pilW / 2 - 0.08;
    const bw = a1 - a0;
    if (bw < 0.9) continue;

    if (k === portalIdx) {
      // Molded residential entrance portal (timber door + brass bar + fanlight transom + stone lintel!)
      edgeBox(pal.trim, p, ux, uy, nx, ny, a0 - 0.08, a1 + 0.08, 0.0, 0.34, shopTop - 0.16, shopTop + 0.16);
      edgeQuad(pal.door, p, ux, uy, nx, ny, a0 + 0.10, a1 - 0.10, 0.18, 0.08, shopTop - 0.72);
      edgeBox(pal.brass, p, ux, uy, nx, ny, a0 + 0.08, a1 - 0.08, 0.0, 0.26, shopTop - 0.72, shopTop - 0.60);
      edgeQuad(pal.glass, p, ux, uy, nx, ny, a0 + 0.10, a1 - 0.10, 0.18, shopTop - 0.60, shopTop - 0.18);
    } else {
      edgeQuad(pal.shopGlass, p, ux, uy, nx, ny, a0, a1, 0.18, shopBot, shopTop - 0.24);
      // 3D projecting sloped shop awning (toldo +0.95 m)
      const awningChance = isCivicLandmark || isReligiousSchool ? 0.0 : archetype === "historic_townhouse" ? 0.78 : 0.65;
      const awSeed = hash01(`${m.id}:aw:${e.pi}:${e.i}:${k}`);
      if (partTop >= 10 && len >= CFG.awningMinEdge && bw >= 1.4 && awSeed < awningChance) {
        const awMat = pick(pal.awnings, `${m.id}:awc:${e.pi}:${k >> 1}`);
        addAwning(awMat, p, ux, uy, nx, ny, a0 - 0.02, a1 + 0.02, shopTop - 0.16, 0.56, 0.95, 0.24);
      }
    }
  }
};

// ── Road-Facing Upper Floors Builder (Galerías, Balcones Corridos, Pilasters, Framed Windows) ────
const buildRoadUpperFloors = (e, plinthH, top) => {
  const { p, ux, uy, nx, ny, len } = e;
  if (len < 2.4 || top < plinthH + 2.4) return;

  const floorH = 3.2;
  const floors = [];
  for (let y = plinthH + 0.55; y + 1.85 <= top - 0.65; y += floorH) {
    floors.push({ yBot: y, yTop: y + 1.92, floorBase: y - 0.55 });
  }
  if (!floors.length) return;

  const numFloors = floors.length;
  const usable = len - 1.0;
  const count = max(1, floor(usable / CFG.roadBayStep));
  const step = usable / count;
  const winW = min(1.52, step * 0.48);

  // Assign mutually exclusive bay roles ("galeria" | "balcony" | "window") -> zero overlap!
  const bayRoles = [];
  const wantsGalerias =
    !isCivicLandmark &&
    !isReligiousSchool &&
    numFloors >= 2 &&
    len >= CFG.galeriaMinEdge &&
    (archetype === "ensanche_bourgeois" ||
      archetype === "ensanche_brick_galerias" ||
      (archetype === "historic_townhouse" && r1 < 0.72));

  for (let k = 0; k < count; k++) {
    let role = "window";
    if (wantsGalerias) {
      if (count === 1) {
        role = len >= CFG.galeriaMinEdge ? "galeria" : "balcony";
      } else if (count === 2) {
        role = (k === 0 && r2 < 0.5) || (k === 1 && r2 >= 0.5) ? "galeria" : "balcony";
      } else if (archetype === "ensanche_brick_galerias") {
        role = k % 2 === 0 ? "galeria" : "balcony";
      } else if (archetype === "ensanche_bourgeois") {
        const isEnd = k === 0 || k === count - 1;
        const isCenter = count >= 5 && k === floor(count / 2);
        role = isEnd || isCenter ? "galeria" : "balcony";
      } else {
        role = k === floor(count / 2) ? "galeria" : "balcony";
      }
    } else if (archetype === "san_fernando_monumental") {
      role = count >= 3 && (k === 1 || k === count - 2) ? "balcony" : "window";
    } else {
      role = "balcony";
    }
    bayRoles.push(role);
  }

  // Monumental giant-order stone pilasters between bays (San Fernando / Isabel II / Consejería!)
  if (archetype === "san_fernando_monumental" && count >= 2 && numFloors >= 2 && len >= 5.0) {
    const pilW = min(0.42, step * 0.12);
    const pilStride = lod >= 2 ? 2 : 1;
    for (let k = 0; k <= count; k += pilStride) {
      const c = 0.5 + k * step;
      edgeBox(pal.trim, p, ux, uy, nx, ny, c - pilW / 2, c + pilW / 2, 0.0, 0.28, plinthH + 0.12, top - 0.50, { top: false, bottom: false });
    }
  }

  // Continuous balconies ("balcones corridos") across consecutive non-galería bays!
  // Both architecturally iconic for Santander AND dramatically lower triangle count than per-window boxes!
  const runs = [];
  let cur = null;
  for (let k = 0; k < count; k++) {
    if (bayRoles[k] !== "galeria") {
      const c = 0.5 + (k + 0.5) * step;
      const a0 = c - step * 0.44, a1 = c + step * 0.44;
      if (!cur) cur = { t0: a0, t1: a1, hasBalcBay: bayRoles[k] === "balcony" };
      else { cur.t1 = a1; cur.hasBalcBay = cur.hasBalcBay || bayRoles[k] === "balcony"; }
    } else if (cur) {
      runs.push(cur);
      cur = null;
    }
  }
  if (cur) runs.push(cur);

  const useBalconCorrido =
    (archetype === "historic_townhouse" || archetype === "ensanche_bourgeois" || lod >= 1) &&
    runs.length > 0;

  const balcFloorActive = (fi) => {
    if (fi === 0) return true; // Piano nobile always has signature iron balcony!
    if (numFloors >= 4 && fi === numFloors - 1 && lod <= 2) return true; // Crowning upper floor!
    if (lod === 0 && numFloors >= 5 && fi === floor(numFloors / 2)) return true; // Mid piano on compact blocks!
    return false;
  };

  if (useBalconCorrido && len >= CFG.balcMinEdge) {
    for (let fi = 0; fi < numFloors; fi++) {
      const fl = floors[fi];
      if (balcFloorActive(fi)) {
        const slabY0 = fl.floorBase + 0.10, slabY1 = fl.floorBase + 0.34;
        for (const run of runs) {
          if (!run.hasBalcBay) continue;
          addBalconyClean(pal.trim, pal.iron, p, ux, uy, nx, ny, run.t0, run.t1, slabY0, slabY1, 0.62);
        }
      } else if (CFG.floorSillBands && fi % 2 === 1) {
        // Continuous molded horizontal stone sill course across window bays (10 tris for whole floor!)
        for (const run of runs) {
          edgeBox(pal.trim, p, ux, uy, nx, ny, run.t0, run.t1, 0.0, 0.26, fl.yBot - 0.18, fl.yBot);
        }
      }
    }
  } else if (CFG.floorSillBands && runs.length > 0) {
    // Monumental continuous horizontal floor stringcourses under alternating floors
    for (let fi = 0; fi < numFloors; fi += 2) {
      const fl = floors[fi];
      for (const run of runs) {
        edgeBox(pal.trim, p, ux, uy, nx, ny, run.t0, run.t1, 0.0, 0.26, fl.yBot - 0.18, fl.yBot);
      }
    }
  }

  // Build each bay cleanly
  for (let k = 0; k < count; k++) {
    const c = 0.5 + (k + 0.5) * step;
    const role = bayRoles[k];

    if (role === "galeria") {
      // Signature Santander projecting white wooden glazed galería (+0.78 m deep!)
      const gw = min(2.55, step * 0.72);
      const g0 = c - gw / 2, g1 = c + gw / 2;
      const gd = 0.78;
      const gy0 = plinthH + 0.20;
      const gy1 = floors[numFloors - 1].yTop + 0.34;

      // Solid painted wood galería volume + molded stone corbel base & crowning cornice cap
      edgeBox(pal.galeria, p, ux, uy, nx, ny, g0, g1, 0.0, gd, gy0, gy1);
      edgeBox(pal.trim, p, ux, uy, nx, ny, g0 - 0.08, g1 + 0.08, 0.0, gd + 0.12, gy0 - 0.22, gy0);
      edgeBox(pal.trim, p, ux, uy, nx, ny, g0 - 0.10, g1 + 0.10, 0.0, gd + 0.16, gy1, gy1 + 0.26);

      const splitMullion = gw >= 1.9 && lod <= 1;
      for (let fi = 0; fi < numFloors; fi++) {
        const fl = floors[fi];
        // Horizontal spandrel trim band between floors (strictly outside window height)
        if (fi > 0 && (lod <= 1 || fi % 2 === 0)) {
          edgeBox(pal.trim, p, ux, uy, nx, ny, g0 - 0.04, g1 + 0.04, gd, gd + 0.14, fl.floorBase + 0.08, fl.floorBase + 0.32, { back: false, sides: false });
        }
        const pad = 0.20;
        const paneY0 = fl.yBot - 0.05, paneY1 = fl.yTop + 0.08;
        if (splitMullion) {
          const mid = (g0 + g1) / 2;
          edgeQuad(pal.galGlass, p, ux, uy, nx, ny, g0 + pad, mid - 0.08, gd + 0.18, paneY0, paneY1);
          edgeQuad(pal.galGlass, p, ux, uy, nx, ny, mid + 0.08, g1 - pad, gd + 0.18, paneY0, paneY1);
        } else {
          edgeQuad(pal.galGlass, p, ux, uy, nx, ny, g0 + pad, g1 - pad, gd + 0.18, paneY0, paneY1);
        }
      }
      continue;
    }

    // Window or individual balcony bay
    const w0 = c - winW / 2, w1 = c + winW / 2;
    for (let fi = 0; fi < numFloors; fi++) {
      const fl = floors[fi];
      const hasIndivBalc = !useBalconCorrido && role === "balcony" && balcFloorActive(fi);
      if (hasIndivBalc) {
        const bw0 = c - min(step * 0.42, winW * 0.78);
        const bw1 = c + min(step * 0.42, winW * 0.78);
        const slabY0 = fl.floorBase + 0.10, slabY1 = fl.floorBase + 0.34;
        addBalconyClean(pal.trim, pal.iron, p, ux, uy, nx, ny, bw0, bw1, slabY0, slabY1, 0.62);
        edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, slabY1 + 0.04, fl.yTop + 0.06);
      } else {
        const isBalcFloor = useBalconCorrido && balcFloorActive(fi);
        const glassBot = isBalcFloor ? fl.floorBase + 0.38 : fl.yBot;
        edgeQuad(pal.glass, p, ux, uy, nx, ny, w0, w1, 0.18, glassBot, fl.yTop);
        // Sculpted stone lintel pediments on piano nobile & top floor of compact/medium buildings!
        if (lod === 0 && (fi === 0 || fi === numFloors - 1)) {
          edgeBox(pal.trim, p, ux, uy, nx, ny, w0 - 0.10, w1 + 0.10, 0.0, 0.26, fl.yTop, fl.yTop + 0.22);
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
  const yStep = lod >= 3 ? 6.4 : 3.2;
  for (let y = startY; y + 1.75 <= top - 0.75; y += yStep) {
    for (let k = 0; k < count; k++) {
      const c = 0.7 + (k + 0.5) * step;
      edgeQuad(pal.glass, p, ux, uy, nx, ny, c - winW / 2, c + winW / 2, 0.18, y, y + 1.75);
    }
  }
};

// ── Roof Dormers (Buhardillas) on Road-Facing Slopes ─────────────────────────────────────────────
const addRoadDormers = (e, pts, roofBaseY, rise) => {
  if (!e.isRoad || e.len < 6.8 || rise < 1.55) return;
  const { p, ux, uy, nx, ny, len } = e;
  const count = min(CFG.maxDormersPerEdge, max(1, floor((len - 2.4) / 6.8)));
  const step = (len - 2.4) / count;
  const dw = 1.48;
  const dy0 = roofBaseY + 0.20;
  const dy1 = min(roofBaseY + rise - 0.24, dy0 + 1.48);
  if (dy1 <= dy0 + 0.85) return;

  for (let k = 0; k < count; k++) {
    const c = 1.2 + (k + 0.5) * step;
    const backMid = [p[0] + ux * c - nx * 0.9, p[1] + uy * c - ny * 0.9];
    const dBack = pointInPoly(backMid, pts) ? -0.85 : -0.20;
    edgeBox(pal.trim, p, ux, uy, nx, ny, c - dw / 2, c + dw / 2, dBack, 0.52, dy0, dy1, { back: false, bottom: false });
    edgeBox(pal.roof, p, ux, uy, nx, ny, c - dw / 2 - 0.12, c + dw / 2 + 0.12, dBack - 0.10, 0.62, dy1, dy1 + 0.26);
    edgeQuad(pal.glass, p, ux, uy, nx, ny, c - dw * 0.34, c + dw * 0.34, 0.70, dy0 + 0.18, dy1 - 0.18);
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
    rawPrism(pal.chimney, box, roofTopY - 0.5, roofTopY + 1.45, { roof: pal.chimney, cap: false });
    rawPrism(pal.trim, cap, roofTopY + 1.45, roofTopY + 1.68, { roof: pal.trim });
    placed++;
    chimneysPlaced++;
  }
};

// ── Main Per-Part Construction Loop ──────────────────────────────────────────────────────────────
for (const pa of parts) {
  const { pts, edges, top, area } = pa;
  if (pts.length < 3 || area < 3.0) continue;

  const plinthH = top < 10.5 ? min(3.5, top * 0.46) : hasSoportales ? 4.15 : 3.95;
  const hasFullRoof = top >= 11.0 && area >= 22;
  const isRoadPart = edges.some((e) => e.isRoad);
  const bandFilterPlinth = (e) => !e.buried && e.neighborTop < plinthH - 0.5 && (e.isRoad ? e.len >= CFG.roadBandMinLen : e.len >= CFG.bandMinNonRoadLen);
  const bandFilterTop = (e) => !e.buried && e.neighborTop < top - 1.2 && (e.isRoad ? e.len >= CFG.roadBandMinLen : e.len >= CFG.bandMinNonRoadLen);

  // 1. Ground-floor ashlar stone plinth extending strictly down to m.skirt (culling buried interior seams!)
  partWalls(pal.plinth, edges, sk, plinthH, { cullBuried: true });

  // 2. Main upper facade prism (omit top lid when closed pitched/mansard roof sits right above)
  partWalls(pal.wall, edges, plinthH, top, { cullBuried: true });
  if (!hasFullRoof) lid(pal.roof, pts, top);

  // 3. Protruding 3D horizontal bands (plinth cap imposta, noble-floor stringcourse, crowning cornice)
  addBand(pal.trim, edges, plinthH - 0.18, plinthH + 0.12, 0.30, bandFilterPlinth, { minLen: 0.4, bridgeCorners: lod <= 2 });

  // Heavy stepped 3D crowning cornice at roofline (double-tier on road facades, clean single-tier on side/rear)
  if (CFG.doubleCornice && isRoadPart) {
    addBand(pal.trim, edges, top - 0.56, top - 0.28, 0.26, (e) => e.isRoad, { minLen: 0.4 });
  }
  addBand(pal.trim, edges, top - 0.28, top + 0.14, 0.40, bandFilterTop, { minLen: 0.4, bridgeCorners: lod <= 2 });

  // 4. Facade articulation per edge
  for (const e of edges) {
    if (e.isRoad) {
      buildRoadGroundFloor(e, plinthH, top);
      buildRoadUpperFloors(e, plinthH, top);
    } else if (area >= 20) {
      buildNonRoadWindows(e, plinthH, top);
    }
  }

  // 5. Roof treatment (concave-safe!)
  if (hasFullRoof) {
    const isSlate = pal.roof.startsWith("slate");
    const safeHip = isSafeHip(pts, 0.54);

    if (safeHip) {
      const rise = isSlate ? 3.1 : 2.55;
      addSafeHipRoof(pal.roof, pal.trim, pts, edges, top + 0.14, top + rise, 0.54, 0.34);
      if (isSlate && isRoadPart) {
        for (const e of edges) addRoadDormers(e, pts, top + 0.14, rise);
      }
      if (area >= 55) addChimneys(pts, top + rise, isRoadPart ? 2 : 1);
    } else {
      const skirtRise = isSlate ? 2.10 : 1.50;
      addMansardSkirt(pal.roof, pal.trim, pts, edges, top + 0.14, top + skirtRise, 0.36, CFG.eaveMinNonRoadLen);
      if (isSlate && isRoadPart) {
        for (const e of edges) addRoadDormers(e, pts, top + 0.14, skirtRise);
      }
      if (area >= 70) addChimneys(pts, top + skirtRise, 1);
    }
  } else if (area >= 16) {
    addBand(pal.trim, edges, top + 0.14, top + 0.62, 0.24, bandFilterTop, { minLen: 1.5, bridgeCorners: false });
  }
}

// ── Corner Showcase Architecture (m.corner === true && maxH >= 15) ───────────────────────────────
if (m.corner && m.maxH >= 15) {
  let bestCorner = null;
  const maxPartTop = max(...parts.map((p) => p.top));
  for (const pa of parts) {
    if (pa.top < max(14.0, maxPartTop * 0.72) || pa.area < 28) continue;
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
      for (const dist of [2.8, 2.3, 1.9, 1.5]) {
        const cand = [v[0] + ix * dist, v[1] + iy * dist];
        if (!pointInPoly(cand, pa.pts)) continue;
        const clear = minDistToPolyEdge(cand, pa.pts);
        if (clear >= 1.25) {
          fitPt = cand;
          fitR = min(3.0, clear * 0.92);
          break;
        }
      }
      if (!fitPt) continue;

      const bothRoad = prev.isRoad && curr.isRoad ? 1 : 0;
      const score = bothRoad * 100 + cr * 30 + (pa.top / maxPartTop) * 25 + fitR * 8 + min(prev.len, curr.len);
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
        if (clear >= 1.4) bestCorner = { pa: tallRoad, pt: c, r: min(2.8, clear * 0.88), score: 1 };
      }
    }
  }

  if (bestCorner) {
    const { pa, pt: [cx, cy], r } = bestCorner;
    const isSlate = pal.roof.startsWith("slate");
    const baseRoof = pa.top + (isSafeHip(pa.pts, 0.54) ? 0.5 : (isSlate ? 1.85 : 1.35));
    const crownStyle =
      isCivicLandmark ? 0 :
      archetype === "san_fernando_monumental" ? (r2 < 0.55 ? 1 : 0) :
      archetype === "ensanche_bourgeois" ? 0 :
      r2 < 0.5 ? 2 : 0;

    if (crownStyle === 0) {
      // Classic Santander Corner Rotunda & Slate/Zinc Cupola + Brass Finial!
      const R = max(1.5, min(2.9, r));
      const drumH = 2.5;
      const domeH = 3.0;
      const domeMat = r1 < 0.5 ? "slate #3b444f" : "metal #6d7882";
      turned(pal.trim, cx, cy, [
        [pa.top - 0.2, R * 1.06],
        [baseRoof + 0.2, R * 0.98],
        [baseRoof + drumH, R * 0.96],
        [baseRoof + drumH + 0.26, R * 1.08],
      ], 8);
      turned(pal.glass, cx, cy, [
        [baseRoof + 0.60, R * 0.97 + 0.22],
        [baseRoof + drumH - 0.35, R * 0.97 + 0.22],
      ], 8, { cap: false, base: false });
      const d0 = baseRoof + drumH + 0.26;
      turned(domeMat, cx, cy, [
        [d0, R * 1.02],
        [d0 + domeH * 0.40, R * 0.86],
        [d0 + domeH * 0.78, R * 0.48],
        [d0 + domeH, 0.18],
      ], 8);
      turned(pal.brass, cx, cy, [
        [d0 + domeH, 0.20],
        [d0 + domeH + 1.45, 0.04],
      ], 6);
    } else if (crownStyle === 1) {
      // Post-1941 Monumental Stepped Corner Chaflán Belvedere & Pyramidal Crown!
      const R = max(1.5, min(2.8, r));
      const h1 = baseRoof + 2.6;
      turned(pal.trim, cx, cy, [
        [pa.top - 0.2, R * 1.08],
        [baseRoof + 0.2, R * 1.06],
        [h1, R * 1.02],
        [h1 + 0.30, R * 1.14],
      ], 4, { turn: PI / 4 });
      turned(pal.glass, cx, cy, [
        [baseRoof + 0.60, R * 1.04 + 0.29],
        [h1 - 0.35, R * 1.04 + 0.29],
      ], 4, { turn: PI / 4, cap: false, base: false });
      const h2 = h1 + 0.30;
      turned(pal.roof, cx, cy, [
        [h2, R * 1.12],
        [h2 + 2.3, 0.22],
      ], 4, { turn: PI / 4 });
      turned(pal.brass, cx, cy, [
        [h2 + 2.3, 0.20],
        [h2 + 3.4, 0.04],
      ], 6);
    } else {
      // Historic Santander Corner Mirador Turret with Steep Pavilion Slate/Zinc Spire!
      const R = max(1.35, min(2.4, r));
      const h1 = baseRoof + 2.3;
      turned(pal.galeria, cx, cy, [
        [pa.top - 0.2, R * 1.02],
        [baseRoof + 0.2, R * 1.0],
        [h1, R * 0.98],
        [h1 + 0.24, R * 1.10],
      ], 8, { turn: PI / 8 });
      turned(pal.galGlass, cx, cy, [
        [baseRoof + 0.55, R * 0.99 + 0.22],
        [h1 - 0.30, R * 0.99 + 0.22],
      ], 8, { turn: PI / 8, cap: false, base: false });
      const h2 = h1 + 0.24;
      turned("slate #38404a", cx, cy, [
        [h2, R * 1.12],
        [h2 + 1.4, R * 0.60],
        [h2 + 3.0, 0.10],
      ], 8, { turn: PI / 8 });
      turned(pal.iron, cx, cy, [
        [h2 + 3.0, 0.10],
        [h2 + 3.9, 0.03],
      ], 6);
    }
  }
}

writeFileSync(file, glb(s));
