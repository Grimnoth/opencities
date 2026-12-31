// 32 High-Value Named Santander Landmarks — Historic Railway & Bus Depots,
// Regional Shopping Centers, Civic Anchors & Major Skyline Residential Towers (`gems-towers-transit`):
//   node site/scripts/art/santander-gems-towers-transit.mjs <key> <out.glb>
//
// Calm Cantabrian OpenCities graphic language:
// - Strictly "surface #rrggbb" PBR material names (NEVER bare #hex).
// - Zero z-fighting under OpenCities 0.10 m decimeter quantization:
//     * All glazing strictly >= +0.18 m outward along CCW edge normals from its backing surface.
//     * All piers, fins, stringcourses, balcony slabs, canopies, awnings, cornices & lanterns are 3D solids.
// - Terrain anchoring: all perimeter plinths & columns descend cleanly to min(m.skirt - 0.18, -2.0).
// - Multi-part buried internal seam culling, sibling occlusion checks, concave-safe roofs & adaptive LOD.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil, atan2 } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-gems-towers-transit.json", import.meta.url), "utf8"));
const [, , which, outFile] = process.argv;

if (!which || !MAP[which] || !outFile) {
  console.error("Usage: node site/scripts/art/santander-gems-towers-transit.mjs <towers_transit_01..towers_transit_32> <out.glb>");
  process.exit(1);
}

// OpenCities coordinates: east (+x), up (+y), south (+z = -north)
const at = (e, n, y) => [e, y, -n];

// ── Deterministic Hash ───────────────────────────────────────────────────────────────────────────
const hashInt = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
};
const hash01 = (str) => (hashInt(str) % 10000) / 10000;
const pick = (arr, key) => arr[hashInt(key) % arr.length];

// ── Calm Cantabrian Material Palette (STRICTLY "surface #rrggbb") ────────────────────────────────
const PAL = {
  // Dressed granite & ashlar stone plinths / retaining walls
  graniteDark:    "ashlar #7c766d",
  graniteMed:     "ashlar #948d82",
  graniteWarm:    "ashlar #a89f90",
  ashlarLight:    "ashlar #bdb4a4",
  quoinStone:     "ashlar #d4cab6",

  // Architectural limestone, sandstone & concrete
  sandstone:      "stone #e2d8c5",
  sandstoneWarm:  "stone #d8c8ae",
  sandstoneLight: "stone #ece4d6",
  limestone:      "stone #ebe5da",
  limestoneWarm:  "stone #e0d5c3",
  concreteLight:  "concrete #dedbd4",
  concreteMed:    "concrete #c4c1ba",
  concreteDark:   "concrete #8e9094",
  stuccoIvory:    "stucco #f0eadc",
  stuccoWarm:     "stucco #e7d9c2",
  stuccoOchre:    "stucco #dfb982",

  // Cantabrian face-brick (caravista) & historic industrial railway brick
  brickRail:      "brick #9c4d39",
  brickRailDark:  "brick #843f2f",
  brickRed:       "brick #ad5a41",
  brickTerracotta:"brick #b86849",
  brickOchre:     "brick #c28757",
  brickSalmon:    "brick #c78366",

  // Roofs: corrugated zinc, Cantabrian terracotta tile, slate, flat gravel deck
  zincRoof:       "roof #6c7782",
  zincLight:      "roof #8b96a1",
  zincDark:       "roof #4f5963",
  slateRoof:      "slate #434c57",
  tileMain:       "roof #9e5236",
  tileWarm:       "roof #b16041",
  deckGravel:     "concrete #9d9991",
  deckLight:      "concrete #b8b3aa",

  // Metals: dark bronze, anthracite railings, steel canopies, maritime fascia, brushed aluminum
  steelDark:      "metal #323942",
  steelMed:       "metal #4d5864",
  steelLight:     "metal #aeb7c0",
  steelSilver:    "metal #cfd6dc",
  steelWhite:     "metal #e5e9ed",
  bronzeDark:     "metal #3b322a",
  bronzeMed:      "metal #56483c",
  ironRail:       "iron #272c33",
  alsaBlue:       "metal #2b4a67",
  eciGreen:       "metal #264d3e",
  portSlate:      "metal #3c4b5c",
  correosGold:    "gold #cca03a",

  // Paints, miradores, awnings & accents
  miradorWhite:   "paint #f5f2eb",
  awningNavy:     "paint #1f3c5a",
  awningGreen:    "paint #274f41",
  awningRust:     "paint #944432",
  awningBurgundy: "paint #6b2e34",
  awningCream:    "paint #ece5d5",
  stationRed:     "paint #b24433",
  stationBlue:    "paint #27486a",
  timberWarm:     "wood #6b452a",
  timberDark:     "wood #4a2e1c",

  // Glazing (ALWAYS >= +0.18 m proud of backing surface!)
  glassMain:      "glass #324f64",
  glassTower:     "glass #3c5d74",
  glassShop:      "glass #213646",
  glassSkylight:  "glass #547b94",
  glassOffice:    "glass #385970",
  glassWarmLit:   "lamp #e8d9b8",
  lampCanopy:     "lamp #f2e8cf",
};

// ── 2D Polygon & Geometry Helpers ────────────────────────────────────────────────────────────────
const area2D = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
};

const perimeter2D = (pts) => {
  let p = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    p += hypot(b[0] - a[0], b[1] - a[1]);
  }
  return p;
};

const pointInPoly = (pt, poly) => {
  let inside = false;
  const px = pt[0], py = pt[1];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const distToSeg = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  if (l2 < 1e-9) return hypot(px - ax, py - ay);
  const t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return hypot(px - (ax + t * dx), py - (ay + t * dy));
};

const distToPolyEdges = (px, py, poly) => {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const d = distToSeg(px, py, a[0], a[1], b[0], b[1]);
    if (d < best) best = d;
  }
  return best;
};

const segIntersect = (a, b, c, d) => {
  const ccw3 = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = ccw3(a, b, c), d2 = ccw3(a, b, d), d3 = ccw3(c, d, a), d4 = ccw3(c, d, b);
  return ((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
         ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6));
};

const polyHasSelfIntersection = (pts) => {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segIntersect(a, b, pts[j], pts[(j + 1) % n])) return true;
    }
  }
  return false;
};

// Normalize CCW, drop zero/micro edges, and safely simplify near-collinear Catastro jitter
const normalizePart = (part, simplifyEps = 0.08) => {
  let pts = part.pts.map(([x, y]) => [x, y]);
  let roadSet = new Set(part.roadEdges ?? []);
  if (area2D(pts) < 0) {
    const n = pts.length;
    pts.reverse();
    const mapped = new Set();
    for (const idx of roadSet) mapped.add((n - 2 - idx + n) % n);
    roadSet = mapped;
  }
  const cleanPts = [];
  const cleanRoad = new Set();
  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i], nxt = pts[(i + 1) % pts.length];
    if (hypot(nxt[0] - cur[0], nxt[1] - cur[1]) < 0.06) continue;
    if (roadSet.has(i)) cleanRoad.add(cleanPts.length);
    cleanPts.push(cur);
  }
  if (cleanPts.length < 3) return { pts, roadSet };

  const origArea = abs(area2D(cleanPts));
  let nodes = cleanPts.map((pt, i) => ({ pt, isRoad: cleanRoad.has(i) }));

  // Pass 1: merge strictly collinear consecutive edges
  let changed = true;
  while (changed && nodes.length > 3) {
    changed = false;
    for (let i = 0; i < nodes.length; i++) {
      const prev = nodes[(i - 1 + nodes.length) % nodes.length];
      const cur = nodes[i];
      const nxt = nodes[(i + 1) % nodes.length];
      const ax = cur.pt[0] - prev.pt[0], ay = cur.pt[1] - prev.pt[1], la = hypot(ax, ay);
      const bx = nxt.pt[0] - cur.pt[0], by = nxt.pt[1] - cur.pt[1], lb = hypot(bx, by);
      if (la < 1e-4 || lb < 1e-4) continue;
      const dPerp = distToSeg(cur.pt[0], cur.pt[1], prev.pt[0], prev.pt[1], nxt.pt[0], nxt.pt[1]);
      const dp = (ax * bx + ay * by) / (la * lb);
      const allowSimplify = (dp > 0.997 && dPerp < 0.06) ||
        (simplifyEps > 0.08 && nodes.length > 16 && dPerp < simplifyEps && (la < 3.5 || lb < 3.5 || dp > 0.96));
      if (!allowSimplify) continue;

      const candPts = nodes.filter((_, idx) => idx !== i).map((n) => n.pt);
      if (candPts.length < 3) continue;
      const candArea = area2D(candPts);
      if (candArea <= 0.5 || abs(candArea - origArea) > max(1.5, origArea * 0.02)) continue;
      if (polyHasSelfIntersection(candPts)) continue;

      prev.isRoad = prev.isRoad || cur.isRoad;
      nodes.splice(i, 1);
      changed = true;
      break;
    }
  }

  const outPts = nodes.map((n) => n.pt);
  const outRoad = new Set();
  nodes.forEach((n, i) => { if (n.isRoad) outRoad.add(i); });
  return { pts: outPts, roadSet: outRoad };
};

// Pole of inaccessibility (deepest interior point + inscribed radius)
const findPole = (pts) => {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  let bestX = (minX + maxX) / 2, bestY = (minY + maxY) / 2, bestD = -1;
  const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
  const cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  if (pointInPoly([cx, cy], pts)) {
    bestX = cx; bestY = cy; bestD = distToPolyEdges(cx, cy, pts);
  }
  const steps = 16;
  const wx = max(0.5, maxX - minX), wy = max(0.5, maxY - minY);
  for (let ix = 0; ix <= steps; ix++) {
    for (let iy = 0; iy <= steps; iy++) {
      const x = minX + (wx * (ix + 0.5)) / (steps + 1);
      const y = minY + (wy * (iy + 0.5)) / (steps + 1);
      if (!pointInPoly([x, y], pts)) continue;
      const d = distToPolyEdges(x, y, pts);
      if (d > bestD) { bestD = d; bestX = x; bestY = y; }
    }
  }
  let step = max(wx, wy) / (steps + 1);
  for (let iter = 0; iter < 5; iter++) {
    step *= 0.5;
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      const nx = bestX + ox * step, ny = bestY + oy * step;
      if (!pointInPoly([nx, ny], pts)) continue;
      const d = distToPolyEdges(nx, ny, pts);
      if (d > bestD) { bestD = d; bestX = nx; bestY = ny; }
    }
  }
  return { x: bestX, y: bestY, r: max(0, bestD), minX, maxX, minY, maxY };
};

// Dominant OBB orientation & extents
const principalAxis = (pts) => {
  let bestLen = 0, bestAng = 0;
  const bins = new Map();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy);
    if (len < 0.8) continue;
    let ang = atan2(dy, dx);
    while (ang < 0) ang += PI;
    while (ang >= PI) ang -= PI;
    const key = Math.round((ang * 180) / PI / 5);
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
  const lenU = uMax - uMin, lenV = vMax - vMin;
  if (lenV > lenU) {
    const ang = bestAng + PI / 2;
    const c2 = cos(ang), s2 = sin(ang);
    let um = Infinity, uM = -Infinity, vm = Infinity, vM = -Infinity;
    for (const [x, y] of pts) {
      const u = x * c2 + y * s2, v = -x * s2 + y * c2;
      if (u < um) um = u; if (u > uM) uM = u;
      if (v < vm) vm = v; if (v > vM) vM = v;
    }
    return { ang, major: uM - um, minor: vM - vm, uMin: um, uMax: uM, vMin: vm, vMax: vM };
  }
  return { ang: bestAng, major: lenU, minor: lenV, uMin, uMax, vMin, vMax };
};

const rotRect = (cx, cy, lenU, lenV, ang) => {
  const ca = cos(ang), sa = sin(ang), hu = lenU / 2, hv = lenV / 2;
  return [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([u, v]) => [
    cx + u * ca - v * sa,
    cy + u * sa + v * ca,
  ]);
};

// Strictly verify oriented rectangle fits inside polygon with margin
const rectInsidePoly = (cx, cy, lenU, lenV, ang, poly, margin = 0.45) => {
  if (lenU < 1.2 || lenV < 1.2) return null;
  const corners = rotRect(cx, cy, lenU, lenV, ang);
  if (!pointInPoly([cx, cy], poly)) return null;
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    if (!pointInPoly(a, poly)) return null;
    if (distToPolyEdges(a[0], a[1], poly) < margin) return null;
    for (let k = 1; k <= 3; k++) {
      const t = k / 4;
      const p = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
      if (!pointInPoly(p, poly) || distToPolyEdges(p[0], p[1], poly) < margin * 0.7) return null;
    }
    for (let j = 0; j < poly.length; j++) {
      if (segIntersect(a, b, poly[j], poly[(j + 1) % poly.length])) return null;
    }
  }
  return corners;
};

// Find largest oriented rectangle along principal axis inside any polygon (convex or concave)
const bestInteriorRect = (poly, ang, { aspectMin = 0.15, aspectMax = 6.0, margin = 1.0, maxU = 120, maxV = 45 } = {}) => {
  const pole = findPole(poly);
  if (pole.r < margin + 1.0) return null;
  const ca = cos(ang), sa = sin(ang);
  const candidates = [[pole.x, pole.y]];
  // Also sample grid centers for elongated concave buildings (e.g., L/T/U halls)
  const wx = pole.maxX - pole.minX, wy = pole.maxY - pole.minY;
  for (let ix = 0; ix < 7; ix++) {
    for (let iy = 0; iy < 7; iy++) {
      const x = pole.minX + wx * (ix + 0.5) / 7;
      const y = pole.minY + wy * (iy + 0.5) / 7;
      if (pointInPoly([x, y], poly) && distToPolyEdges(x, y, poly) > margin + 1.2) {
        candidates.push([x, y]);
      }
    }
  }
  let best = null, bestArea = 0;
  for (const [cx, cy] of candidates) {
    const r = distToPolyEdges(cx, cy, poly);
    // Grow lenV first, then lenU
    let bestV = max(2.0, min(maxV, (r - margin) * 1.8));
    // Binary search max lenU at this lenV
    let lo = 2.0, hi = min(maxU, max(wx, wy));
    if (!rectInsidePoly(cx, cy, lo, bestV, ang, poly, margin)) {
      bestV = max(1.6, (r - margin) * 1.2);
      if (!rectInsidePoly(cx, cy, lo, bestV, ang, poly, margin)) continue;
    }
    for (let it = 0; it < 10; it++) {
      const mid = (lo + hi) / 2;
      if (rectInsidePoly(cx, cy, mid, bestV, ang, poly, margin)) lo = mid; else hi = mid;
    }
    let lenU = lo;
    // Try expanding lenV slightly
    let vLo = bestV, vHi = min(maxV, min(wx, wy));
    for (let it = 0; it < 8; it++) {
      const mid = (vLo + vHi) / 2;
      if (rectInsidePoly(cx, cy, lenU, mid, ang, poly, margin)) vLo = mid; else vHi = mid;
    }
    let lenV = vLo;
    const ratio = lenU / lenV;
    if (ratio < aspectMin) lenV = lenU / aspectMin;
    if (ratio > aspectMax) lenU = lenV * aspectMax;
    if (!rectInsidePoly(cx, cy, lenU, lenV, ang, poly, margin)) continue;
    const a = lenU * lenV;
    if (a > bestArea) {
      bestArea = a;
      best = { cx, cy, lenU, lenV, ang, corners: rotRect(cx, cy, lenU, lenV, ang), ca, sa };
    }
  }
  return best;
};

// Strict validation for hipped / mansard roof inset ring (guarantees zero folded/tilted-down tris)
const isValidRoofInset = (outer, inner) => {
  const n = outer.length;
  if (n !== inner.length || n < 3 || n > 32) return false;
  const aOut = area2D(outer), aIn = area2D(inner);
  if (aIn < max(2.0, aOut * 0.04) || aIn >= aOut * 0.96) return false;
  for (let i = 0; i < n; i++) {
    const a = outer[i], b = outer[(i + 1) % n];
    const ex = b[0] - a[0], ey = b[1] - a[1], el = hypot(ex, ey);
    if (el < 0.05) return false;
    const ta = inner[i], tb = inner[(i + 1) % n];
    const c0 = (ex * (ta[1] - a[1]) - ey * (ta[0] - a[0])) / el;
    const c1 = (ex * (tb[1] - a[1]) - ey * (tb[0] - a[0])) / el;
    if (c0 < 0.04 || c1 < 0.04) return false;
    const t2Area = (tb[0] - a[0]) * (ta[1] - a[1]) - (tb[1] - a[1]) * (ta[0] - a[0]);
    if (t2Area < -0.01) return false;
    if (!pointInPoly(inner[i], outer)) return false;
    const mid = [(inner[i][0] + inner[(i + 1) % n][0]) / 2, (inner[i][1] + inner[(i + 1) % n][1]) / 2];
    if (!pointInPoly(mid, outer)) return false;
  }
  for (let i = 0; i < n; i++) {
    const a = inner[i], b = inner[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segIntersect(a, b, inner[j], inner[(j + 1) % n])) return false;
    }
    for (let j = 0; j < n; j++) {
      if (j === i || j === (i - 1 + n) % n) continue;
      if (segIntersect(outer[i], inner[i], outer[j], outer[(j + 1) % n])) return false;
    }
  }
  return true;
};

const shrinkToward = (pts, cx, cy, f) => pts.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);

// Compute clean inward polygon inset for concave/convex polygons (simple centroid shrink checked by isValidRoofInset)
const safeInset = (pts, frac = 0.65) => {
  const pole = findPole(pts);
  const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
  const cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  for (const [ox, oy] of [[cx, cy], [pole.x, pole.y]]) {
    const cand = shrinkToward(pts, ox, oy, frac);
    if (isValidRoofInset(pts, cand)) return cand;
  }
  return null;
};

// ── Building Builder Context (in-process multi-level LOD) ────────────────────────────────────────
function makeCtx() {
  const s = shape();

  // Horizontal cap lid (+Y normal) with degenerate sliver guard
  const lid = (m, out, y) => {
    if (!out || out.length < 3) return;
    const o = area2D(out) < 0 ? [...out].reverse() : out;
    if (abs(area2D(o)) < 0.02) return;
    const tris = ShapeUtils.triangulateShape(o.map(([a, b]) => new Vector2(a, b)), []);
    for (const f of tris) {
      const p = f.map((i) => o[i]);
      if (!p[0] || !p[1] || !p[2]) continue;
      const a = area2D(p);
      if (abs(a) < 1e-4) continue;
      const tri = a < 0 ? [...p].reverse() : p;
      s.tri(m, ...tri.map(([x, z]) => at(x, z, y)));
    }
  };

  // Bottom horizontal cap (-Y normal) for cantilevered soffits / undersides
  const lidDown = (m, out, y) => {
    if (!out || out.length < 3) return;
    const o = area2D(out) < 0 ? [...out].reverse() : out;
    if (abs(area2D(o)) < 0.02) return;
    const tris = ShapeUtils.triangulateShape(o.map(([a, b]) => new Vector2(a, b)), []);
    for (const f of tris) {
      const p = f.map((i) => o[i]);
      if (!p[0] || !p[1] || !p[2]) continue;
      const a = area2D(p);
      if (abs(a) < 1e-4) continue;
      const tri = a > 0 ? [...p].reverse() : p;
      s.tri(m, ...tri.map(([x, z]) => at(x, z, y)));
    }
  };

  const rawWalls = (m, out, y0, y1) => {
    if (y1 - y0 < 0.02) return;
    const o = area2D(out) < 0 ? [...out].reverse() : out;
    for (let i = 0; i < o.length; i++) {
      const p = o[i], q = o[(i + 1) % o.length];
      if (hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue;
      s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
    }
  };

  const prism = (m, out, y0, y1, { roof = m, bot = null } = {}) => {
    rawWalls(m, out, y0, y1);
    if (roof) lid(roof, out, y1);
    if (bot) lidDown(bot, out, y0);
  };

  // Culled exterior walls skipping buried internal seams between touching parts!
  // Guard: fullCullH === 0 MUST NOT clip negative skirt y0!
  const culledWalls = (m, edges, y0, y1) => {
    if (y1 - y0 < 0.02) return;
    for (const e of edges) {
      if (e.len < 0.04) continue;
      const startY = e.fullCullH > 0 ? max(y0, e.fullCullH - 0.15) : y0;
      if (y1 - startY < 0.02) continue;
      s.quad(m, at(...e.p, startY), at(...e.q, startY), at(...e.q, y1), at(...e.p, y1));
    }
  };

  // Watertight 3D solid extruded outward along CCW edge (p -> q)
  const edgeBox = (m, e, t0, t1, d0, d1, y0, y1, { back = d0 > 0.02, topMat = m, botMat = m, top = true, bot = true, caps = true } = {}) => {
    if (t1 - t0 < 0.025 || d1 - d0 < 0.02 || y1 - y0 < 0.02) return;
    const { p, ux, uy, nx, ny } = e;
    const b0 = [p[0] + ux * t0 + nx * d0, p[1] + uy * t0 + ny * d0];
    const b1 = [p[0] + ux * t1 + nx * d0, p[1] + uy * t1 + ny * d0];
    const f0 = [p[0] + ux * t0 + nx * d1, p[1] + uy * t0 + ny * d1];
    const f1 = [p[0] + ux * t1 + nx * d1, p[1] + uy * t1 + ny * d1];
    // Front (+n)
    s.quad(m, at(...f0, y0), at(...f1, y0), at(...f1, y1), at(...f0, y1));
    // Top (+Y)
    if (top) s.quad(topMat, at(...b0, y1), at(...f0, y1), at(...f1, y1), at(...b1, y1));
    // Bottom (-Y)
    if (bot) s.quad(botMat, at(...b0, y0), at(...b1, y0), at(...f1, y0), at(...f0, y0));
    // End caps (-u, +u)
    if (caps) {
      s.quad(m, at(...b0, y0), at(...f0, y0), at(...f0, y1), at(...b0, y1));
      s.quad(m, at(...f1, y0), at(...b1, y0), at(...b1, y1), at(...f1, y1));
    }
    if (back) s.quad(m, at(...b1, y0), at(...b0, y0), at(...b0, y1), at(...b1, y1));
  };

  // Outward-facing glass quad strictly offset >= +0.18 m from backing surface
  const edgeQuad = (m, e, t0, t1, d, y0, y1) => {
    if (t1 - t0 < 0.04 || y1 - y0 < 0.04) return;
    const { p, ux, uy, nx, ny } = e;
    const a0 = [p[0] + ux * t0 + nx * d, p[1] + uy * t0 + ny * d];
    const a1 = [p[0] + ux * t1 + nx * d, p[1] + uy * t1 + ny * d];
    s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
  };

  // 3D sloped shop awning / toldo (+0.90 m) with valance & side cheeks
  const edgeAwning = (m, valanceMat, e, t0, t1, yTop, depth = 0.90, drop = 0.36, valance = 0.18) => {
    if (t1 - t0 < 0.4) return;
    const { p, ux, uy, nx, ny } = e;
    const yBackBot = yTop - 0.14;
    const yFrontTop = yTop - drop;
    const yFrontBot = yFrontTop - valance;
    const b0 = [p[0] + ux * t0, p[1] + uy * t0];
    const b1 = [p[0] + ux * t1, p[1] + uy * t1];
    const f0 = [b0[0] + nx * depth, b0[1] + ny * depth];
    const f1 = [b1[0] + nx * depth, b1[1] + ny * depth];
    // Top slope (+Y/+n)
    s.quad(m, at(...f0, yFrontTop), at(...f1, yFrontTop), at(...b1, yTop), at(...b0, yTop));
    // Front valance (+n)
    s.quad(valanceMat, at(...f0, yFrontBot), at(...f1, yFrontBot), at(...f1, yFrontTop), at(...f0, yFrontTop));
    // Underside soffit (-Y)
    s.quad(PAL.steelDark, at(...b0, yBackBot), at(...b1, yBackBot), at(...f1, yFrontBot), at(...f0, yFrontBot));
    // Side cheeks (-u, +u)
    s.quad(m, at(...b0, yBackBot), at(...f0, yFrontBot), at(...f0, yFrontTop), at(...b0, yTop));
    s.quad(m, at(...f1, yFrontBot), at(...b1, yBackBot), at(...b1, yTop), at(...f1, yFrontTop));
  };

  // True 3D semicircular stone/brick arch surround + inner fanlight glass strictly at glassD >= 0.18 m
  const edgeArch = (archMat, glassMat, e, t0, t1, ySpring, archW = 0.24, dArch = 0.34, segs = 4, { d0 = 0, glassD = 0.18 } = {}) => {
    const rIn = (t1 - t0) / 2;
    if (rIn < 0.25) return;
    const tm = (t0 + t1) / 2;
    const rOut = rIn + archW;
    const pt = (t, d, y) => at(e.p[0] + e.ux * t + e.nx * d, e.p[1] + e.uy * t + e.ny * d, y);
    const centerG = pt(tm, glassD, ySpring);
    for (let i = 0; i < segs; i++) {
      const a0 = PI - (i / segs) * PI;
      const a1 = PI - ((i + 1) / segs) * PI;
      const c0 = cos(a0), s0 = sin(a0), c1 = cos(a1), s1 = sin(a1);
      const fi0 = pt(tm + rIn * c0, dArch, ySpring + rIn * s0);
      const fi1 = pt(tm + rIn * c1, dArch, ySpring + rIn * s1);
      const fo0 = pt(tm + rOut * c0, dArch, ySpring + rOut * s0);
      const fo1 = pt(tm + rOut * c1, dArch, ySpring + rOut * s1);
      const bi0 = pt(tm + rIn * c0, d0, ySpring + rIn * s0);
      const bi1 = pt(tm + rIn * c1, d0, ySpring + rIn * s1);
      const bo0 = pt(tm + rOut * c0, d0, ySpring + rOut * s0);
      const bo1 = pt(tm + rOut * c1, d0, ySpring + rOut * s1);
      s.quad(archMat, fi0, fi1, fo1, fo0);
      s.quad(archMat, bo0, fo0, fo1, bo1);
      s.quad(archMat, fi0, bi0, bi1, fi1);
      if (glassMat) {
        const gi0 = pt(tm + rIn * c0, glassD, ySpring + rIn * s0);
        const gi1 = pt(tm + rIn * c1, glassD, ySpring + rIn * s1);
        s.tri(glassMat, centerG, gi1, gi0);
      }
    }
    // Bottom ring caps at ySpring
    s.quad(archMat, pt(t0 - archW, d0, ySpring), pt(t0, d0, ySpring), pt(t0, dArch, ySpring), pt(t0 - archW, dArch, ySpring));
    s.quad(archMat, pt(t1, d0, ySpring), pt(t1 + archW, d0, ySpring), pt(t1 + archW, dArch, ySpring), pt(t1, dArch, ySpring));
  };

  // Oriented 3D pitched gable roof prism (ridge along lenU axis)
  const pitchedHallRoof = (roofMat, gableMat, cx, cy, lenU, lenV, ang, yEave, yRidge, { overU = 0, overV = 0 } = {}) => {
    const ca = cos(ang), sa = sin(ang);
    const hu = lenU / 2 + overU, hv = lenV / 2 + overV;
    const toW = (u, v, y) => at(cx + u * ca - v * sa, cy + u * sa + v * ca, y);
    // 4 eave corners: (-hu,-hv), (hu,-hv), (hu,hv), (-hu,hv) in CCW
    const e00 = toW(-hu, -hv, yEave), e10 = toW(hu, -hv, yEave);
    const e11 = toW(hu, hv, yEave),   e01 = toW(-hu, hv, yEave);
    const r0 = toW(-hu, 0, yRidge),   r1 = toW(hu, 0, yRidge);
    // Two upward-sloping roof faces (+Y & outward normal)
    s.quad(roofMat, e00, e10, r1, r0);
    s.quad(roofMat, e11, e01, r0, r1);
    // Two vertical gable end triangles (-u and +u)
    s.tri(gableMat, e01, e00, r0);
    s.tri(gableMat, e10, e11, r1);
  };

  // Raised glazed clerestory roof lantern (ridge monitor along lenU with glass side walls & zinc pitched roof)
  const roofClerestoryLantern = (wallMat, glassMat, roofMat, cx, cy, lenU, lenV, ang, yBase, yEave, yRidge) => {
    const basePoly = rotRect(cx, cy, lenU, lenV, ang);
    rawWalls(wallMat, basePoly, yBase, yEave);
    // Outward glazing on both long sides strictly +0.18 m proud of lantern walls
    const ca = cos(ang), sa = sin(ang);
    const hu = max(0.5, lenU / 2 - 0.5), hv = lenV / 2 + 0.18;
    const toW = (u, v, y) => at(cx + u * ca - v * sa, cy + u * sa + v * ca, y);
    const yg0 = yBase + 0.25, yg1 = yEave - 0.22;
    if (yg1 > yg0 + 0.18) {
      s.quad(glassMat, toW(-hu, -hv, yg0), toW(hu, -hv, yg0), toW(hu, -hv, yg1), toW(-hu, -hv, yg1));
      s.quad(glassMat, toW(hu, hv, yg0), toW(-hu, hv, yg0), toW(-hu, hv, yg1), toW(hu, hv, yg1));
    }
    pitchedHallRoof(roofMat, wallMat, cx, cy, lenU + 0.5, lenV + 0.6, ang, yEave, yRidge);
  };

  // Sawtooth industrial roof array (nBays along lenU, steep glazed northlight face + gentle corrugated zinc back slope)
  const sawtoothRoofs = (roofMat, gableMat, glassMat, cx, cy, lenU, lenV, ang, yBase, rise, nBays) => {
    const ca = cos(ang), sa = sin(ang);
    const toW = (u, v, y) => at(cx + u * ca - v * sa, cy + u * sa + v * ca, y);
    const bayU = lenU / nBays;
    const hv = lenV / 2;
    for (let i = 0; i < nBays; i++) {
      const u0 = -lenU / 2 + i * bayU;
      const u1 = u0 + bayU;
      const uPeak = u0 + bayU * 0.22; // steep northlight glaze on u0..uPeak, gentle zinc slope on uPeak..u1
      const a0 = toW(u0, -hv, yBase), a1 = toW(u0, hv, yBase);
      const b0 = toW(u1, -hv, yBase), b1 = toW(u1, hv, yBase);
      const p0 = toW(uPeak, -hv, yBase + rise), p1 = toW(uPeak, hv, yBase + rise);
      // Steep glazed face (facing -u, upward tilted)
      s.quad(glassMat, a1, a0, p0, p1);
      // Gentle corrugated zinc slope (facing +u, upward tilted)
      s.quad(roofMat, p0, b0, b1, p1);
      // Side end triangles (-v and +v)
      s.tri(gableMat, a0, b0, p0);
      s.tri(gableMat, b1, a1, p1);
    }
  };

  // Glazed pitched skylight galleria spine (for shopping malls & civic atriums)
  const skylightSpine = (frameMat, glassMat, cx, cy, lenU, lenV, ang, yBase, curbH, ridgeRise) => {
    const curb = rotRect(cx, cy, lenU, lenV, ang);
    rawWalls(frameMat, curb, yBase, yBase + curbH);
    pitchedHallRoof(glassMat, frameMat, cx, cy, lenU, lenV, ang, yBase + curbH, yBase + curbH + ridgeRise);
    // Crisp transverse frame ribs along skylight
    const ca = cos(ang), sa = sin(ang);
    const nRibs = max(2, min(7, floor(lenU / 11)));
    for (let i = 1; i < nRibs; i++) {
      const u = mix(-lenU / 2, lenU / 2, i / nRibs);
      const rx = cx + u * ca, ry = cy + u * sa;
      pitchedHallRoof(frameMat, frameMat, rx, ry, 0.42, lenV + 0.36, ang, yBase + curbH, yBase + curbH + ridgeRise + 0.18);
    }
  };

  // True hipped roof (ONLY when isValidRoofInset passes!)
  const hipRoof = (roofMat, pts, yEave, yRidge, insetFrac = 0.56) => {
    const topPts = safeInset(pts, insetFrac);
    if (!topPts) {
      lid(roofMat, pts, yEave);
      return false;
    }
    const o = area2D(pts) < 0 ? [...pts].reverse() : pts;
    const t = area2D(topPts) < 0 ? [...topPts].reverse() : topPts;
    for (let i = 0; i < o.length; i++) {
      const j = (i + 1) % o.length;
      s.quad(roofMat, at(...o[i], yEave), at(...o[j], yEave), at(...t[j], yRidge), at(...t[i], yRidge));
    }
    lid(roofMat, t, yRidge);
    return true;
  };

  // Rooftop mechanical louver penthouse / elevator core
  const roofScreen = (wallMat, capMat, cx, cy, lenU, lenV, ang, y0, y1) => {
    const r = rotRect(cx, cy, lenU, lenV, ang);
    prism(wallMat, r, y0, y1, { roof: capMat });
    // Crisp coping lip around screen top
    const lip = rotRect(cx, cy, lenU + 0.36, lenV + 0.36, ang);
    prism(capMat, lip, y1 - 0.24, y1 + 0.08, { roof: capMat });
  };

  // Simple vertical cylinder / column (for service station canopy columns & ventilators)
  const cylinder = (m, cx, cy, r, y0, y1, sides = 8) => {
    const ring = (y) => Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * 2 * PI;
      return at(cx + r * cos(a), cy + r * sin(a), y);
    });
    s.skin(m, [ring(y0), ring(y1)], { cap: true, base: true });
  };

  const triCount = () => {
    let n = 0;
    for (const arr of s.sets.values()) n += arr.length / 9;
    return Math.round(n);
  };

  return {
    s, lid, lidDown, rawWalls, prism, culledWalls, edgeBox, edgeQuad, edgeAwning,
    edgeArch, pitchedHallRoof, roofClerestoryLantern, sawtoothRoofs, skylightSpine,
    hipRoof, roofScreen, cylinder, triCount,
  };
}

// ── Multi-part Edge Preparation & Sibling Occlusion Analysis ─────────────────────────────────────
function prepareParts(rawParts, heightMapFn, simplifyEps = 0.08) {
  const parts = rawParts.map((raw, idx) => {
    const eps = raw.pts.length > 75 ? max(simplifyEps, 0.30)
      : raw.pts.length > 35 ? max(simplifyEps, 0.16)
      : simplifyEps;
    const { pts, roadSet } = normalizePart(raw, eps);
    const top = heightMapFn ? heightMapFn(raw, idx) : raw.top;
    const a = abs(area2D(pts));
    return { idx, pts, roadSet, rawTop: raw.top, top, bot: raw.bot ?? 0, area: a, edges: [] };
  });

  // For each edge, compute unit tangent, outward normal, and buried seam height from sibling parts
  for (const part of parts) {
    const { pts, roadSet, idx: selfIdx } = part;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
      if (len < 0.05) continue;
      const ux = dx / len, uy = dy / len;
      const nx = dy / len, ny = -dx / len;

      // Sample along edge nudged +0.26 m outward to detect sibling part occlusion
      let fullCullH = parts.length > 1 ? Infinity : 0;
      let anyOccludedH = 0;
      if (parts.length > 1) {
        const samples = max(3, min(9, ceil(len / 3.0)));
        for (let k = 0; k < samples; k++) {
          const t = (k + 0.5) / samples;
          const sx = p[0] + dx * t + nx * 0.26;
          const sy = p[1] + dy * t + ny * 0.26;
          let maxH = 0;
          for (const other of parts) {
            if (other.idx === selfIdx) continue;
            if (pointInPoly([sx, sy], other.pts)) {
              if (other.top > maxH) maxH = other.top;
            }
          }
          if (maxH < fullCullH) fullCullH = maxH;
          if (maxH > anyOccludedH) anyOccludedH = maxH;
        }
        if (!Number.isFinite(fullCullH)) fullCullH = 0;
      }

      part.edges.push({
        i, p, q, dx, dy, len, ux, uy, nx, ny,
        isRoad: roadSet.has(i),
        fullCullH,
        anyOccludedH,
      });
    }
  }
  return parts;
}

// Check whether a facade element along edge `e` at [t0..t1], elevation `y`, protruding `clearDist` is free of sibling parts
function isSpanExposed(e, t0, t1, y, parts, selfIdx, clearDist = 0.85) {
  if (parts.length <= 1) return true;
  if (e.anyOccludedH < y - 0.3) return true;
  for (const frac of [0.2, 0.5, 0.8]) {
    const t = mix(t0, t1, frac);
    for (const d of [0.30, clearDist]) {
      const px = e.p[0] + e.ux * t + e.nx * d;
      const py = e.p[1] + e.uy * t + e.ny * d;
      for (const other of parts) {
        if (other.idx === selfIdx) continue;
        if (other.top >= y - 0.35 && pointInPoly([px, py], other.pts)) return false;
      }
    }
  }
  return true;
}

// ── Shared Architectural Builders ────────────────────────────────────────────────────────────────

// 1. HISTORIC RAILWAY SHEDS (Depósito material motor, Talleres material remolcado x2, Talleres de Renfe)
function buildRailwayShed(ctx, m, key, level, opts = {}) {
  const { s, culledWalls, lid, edgeBox, edgeQuad, edgeArch, pitchedHallRoof, roofClerestoryLantern, sawtoothRoofs, cylinder } = ctx;
  const skirtY = min(m.skirt - 0.20, -2.0);
  const parts = prepareParts(m.parts, (raw) => opts.forceHeight ?? raw.top, 0.10);
  const part = parts[0];
  const top = part.top;
  const plinthTop = max(1.6, min(2.4, m.uphill * 0.5 + 1.6));

  const brickMat = opts.ochre ? PAL.brickOchre : PAL.brickRail;
  const pierMat = opts.ochre ? PAL.sandstoneWarm : PAL.brickRailDark;
  const trimMat = PAL.sandstone;
  const plinthMat = m.skirt < -6 ? PAL.graniteDark : PAL.graniteMed;

  // Deep ashlar/granite plinth down to skirt
  culledWalls(plinthMat, part.edges, skirtY, plinthTop);
  // Heavy retaining buttress piers on very deep slopes (e.g. towers_transit_16 skirt=-13.73)
  if (m.skirt < -6) {
    for (const e of part.edges) {
      if (e.len < 8) continue;
      const nButt = max(2, floor(e.len / (level >= 2 ? 16 : 11)));
      for (let i = 1; i < nButt; i++) {
        const tc = (i / nButt) * e.len;
        edgeBox(PAL.graniteWarm, e, tc - 0.55, tc + 0.55, 0, 0.45, skirtY, plinthTop);
      }
    }
  }

  // Main brick shed walls + stone water-table & eaves cornice
  culledWalls(brickMat, part.edges, plinthTop, top);
  const axis = principalAxis(part.pts);

  // Identify long flanks vs track-facing gable ends
  const bayPitch = (opts.bayPitch ?? 6.2) * (1 + level * 0.35);
  for (const e of part.edges) {
    if (e.len < 2.2) continue;
    // Stone water-table & top eaves cornice
    edgeBox(trimMat, e, 0, e.len, 0, 0.28, plinthTop - 0.25, plinthTop + 0.14);
    edgeBox(trimMat, e, 0, e.len, 0, 0.36, top - 0.52, top + 0.04);

    // Alignment relative to principal axis
    const eAng = atan2(e.dy, e.dx);
    const diff = abs(sin(eAng - axis.ang)); // ~0 = long flank, ~1 = track end
    const isEndWall = diff > 0.65 && e.len >= 12;

    if (isEndWall && !opts.noRailDoors) {
      // Track-facing end: wide arched/framed locomotive & coach bay doors!
      const nDoors = max(2, min(level >= 2 ? 3 : 4, floor(e.len / 11.5)));
      const slot = e.len / nDoors;
      const doorW = min(5.4, slot * 0.54);
      const doorH = min(top - 2.6, max(5.2, top * 0.54));
      for (let i = 0; i < nDoors; i++) {
        const tc = (i + 0.5) * slot;
        const t0 = tc - doorW / 2, t1 = tc + doorW / 2;
        // Heavy sandstone/brick portal jamb piers
        edgeBox(trimMat, e, t0 - 0.45, t0, 0, 0.36, plinthTop, doorH);
        edgeBox(trimMat, e, t1, t1 + 0.45, 0, 0.36, plinthTop, doorH);
        // Dark steel locomotive bay door recessed at +0.18 m with steel lintel beam & transom glazing
        edgeQuad(PAL.steelDark, e, t0 + 0.04, t1 - 0.04, 0.18, 0.05, doorH - 1.35);
        edgeBox(PAL.steelMed, e, t0 - 0.50, t1 + 0.50, 0, 0.42, doorH - 1.35, doorH - 1.05);
        edgeQuad(PAL.glassMain, e, t0 + 0.08, t1 - 0.08, 0.18, doorH - 1.02, doorH - 0.05);
        // Arched stone/brick lintel crown above each rail bay
        if (doorH + doorW * 0.32 < top - 0.7 && level <= 1) {
          edgeArch(trimMat, PAL.glassSkylight, e, t0 + 0.25, t1 - 0.25, doorH, 0.28, 0.36, 4);
        } else {
          edgeBox(trimMat, e, t0 - 0.52, t1 + 0.52, 0, 0.40, doorH, doorH + 0.35);
        }
      }
      // Corner piers
      edgeBox(pierMat, e, 0, 0.75, 0, 0.34, plinthTop, top - 0.52);
      edgeBox(pierMat, e, e.len - 0.75, e.len, 0, 0.34, plinthTop, top - 0.52);
    } else if (e.len >= 4.5) {
      // Long industrial flanks: rhythmic brick piers + tall arched/framed workshop windows
      const nBays = max(1, min(level >= 2 ? 8 : 14, floor(e.len / bayPitch)));
      const slot = e.len / nBays;
      const winY0 = max(plinthTop + 1.1, top * 0.30);
      const winY1 = top - (level <= 1 ? 1.85 : 1.15);
      for (let i = 0; i <= nBays; i++) {
        const tc = i * slot;
        const p0 = max(0, tc - 0.38), p1 = min(e.len, tc + 0.38);
        edgeBox(pierMat, e, p0, p1, 0, 0.32, plinthTop + 0.14, top - 0.52);
      }
      for (let i = 0; i < nBays; i++) {
        const tc = (i + 0.5) * slot;
        const w = min(3.4, slot * 0.56);
        const t0 = tc - w / 2, t1 = tc + w / 2;
        if (winY1 > winY0 + 1.2) {
          // Stone sill
          edgeBox(trimMat, e, t0 - 0.18, t1 + 0.18, 0, 0.30, winY0 - 0.22, winY0);
          // Multi-pane workshop window glass at +0.18 m
          const archR = min(w / 2, 1.05);
          const rectTop = (level <= 1 && winY1 - winY0 > 2.2) ? winY1 - archR * 0.6 : winY1;
          edgeQuad(PAL.glassMain, e, t0, t1, 0.18, winY0, rectTop);
          // Central vertical industrial mullion
          if (level === 0 && w >= 2.0) {
            edgeBox(PAL.steelDark, e, tc - 0.08, tc + 0.08, 0.16, 0.28, winY0, rectTop, { back: false, caps: false });
          }
          if (level <= 1 && rectTop < winY1) {
            edgeArch(trimMat, PAL.glassMain, e, t0, t1, rectTop, 0.20, 0.30, 3);
          } else {
            edgeBox(trimMat, e, t0 - 0.15, t1 + 0.15, 0, 0.30, rectTop, rectTop + 0.26);
          }
        }
      }
    }
  }

  // Roof structure: flat parapet lid + sawtooth OR twin-ridge pitched zinc roofs with raised glazed clerestory lanterns!
  lid(PAL.zincDark, part.pts, top);
  // Crisp brick/stone parapet coping
  for (const e of part.edges) {
    if (e.len < 0.8) continue;
    edgeBox(brickMat, e, 0, e.len, -0.35, 0.02, top, top + 0.55, { back: true });
    edgeBox(trimMat, e, 0, e.len, -0.42, 0.10, top + 0.55, top + 0.74, { back: true });
  }

  const bestR = bestInteriorRect(part.pts, axis.ang, { margin: 1.0, maxU: 130, maxV: 55 });
  if (bestR) {
    if (opts.sawtooth) {
      const nSaw = max(3, min(level >= 2 ? 4 : 6, floor(bestR.lenU / 11)));
      sawtoothRoofs(PAL.zincRoof, brickMat, PAL.glassSkylight, bestR.cx, bestR.cy, bestR.lenU, bestR.lenV, bestR.ang, top, 2.8, nSaw);
    } else if (bestR.lenV >= 26) {
      // Twin-aisle pitched corrugated zinc roofs + TWO full-length raised glazed clerestory roof lanterns!
      const halfV = bestR.lenV * 0.47;
      const offV = bestR.lenV * 0.255;
      for (const sgn of [-1, 1]) {
        const rx = bestR.cx - sin(bestR.ang) * (sgn * offV);
        const ry = bestR.cy + cos(bestR.ang) * (sgn * offV);
        pitchedHallRoof(PAL.zincRoof, brickMat, rx, ry, bestR.lenU, halfV, bestR.ang, top, top + 3.0);
        roofClerestoryLantern(PAL.zincDark, PAL.glassSkylight, PAL.zincLight, rx, ry, bestR.lenU * 0.88, min(4.2, halfV * 0.24), bestR.ang, top + 2.4, top + 4.0, top + 4.85);
      }
    } else {
      // Single bold pitched corrugated zinc roof + full-length glazed clerestory lantern
      pitchedHallRoof(PAL.zincRoof, brickMat, bestR.cx, bestR.cy, bestR.lenU, bestR.lenV, bestR.ang, top, top + 2.7);
      roofClerestoryLantern(PAL.zincDark, PAL.glassSkylight, PAL.zincLight, bestR.cx, bestR.cy, bestR.lenU * 0.88, min(4.2, bestR.lenV * 0.28), bestR.ang, top + 2.1, top + 3.6, top + 4.35);
    }
    // Classic industrial chimney / roof ventilators along ridge
    if (level <= 1) {
      const ca = cos(bestR.ang), sa = sin(bestR.ang);
      for (const frac of [-0.32, 0.32]) {
        const vx = bestR.cx + ca * bestR.lenU * frac;
        const vy = bestR.cy + sa * bestR.lenU * frac;
        cylinder(PAL.steelDark, vx, vy, 0.45, top + 2.2, top + 5.6, 6);
        cylinder(PAL.steelLight, vx, vy, 0.72, top + 5.5, top + 5.85, 6);
      }
    }
  }

  // Extra wing monitor for multi-wing Talleres de Renfe (towers_transit_06)
  if (opts.complexWings) {
    const pole = findPole(part.pts);
    // Try secondary wing rectangle perpendicular or shifted along opposite end
    const ca = cos(axis.ang), sa = sin(axis.ang);
    for (const [du, dv, lu, lv] of [[-42, -18, 36, 14], [40, 12, 32, 12]]) {
      const cx = du, cy = dv;
      if (rectInsidePoly(cx, cy, lu, lv, axis.ang, part.pts, 0.9)) {
        pitchedHallRoof(PAL.zincRoof, brickMat, cx, cy, lu, lv, axis.ang, top, top + 2.2);
        roofClerestoryLantern(PAL.zincDark, PAL.glassSkylight, PAL.zincLight, cx, cy, lu * 0.82, 3.0, axis.ang, top + 1.7, top + 3.0, top + 3.6);
      }
    }
    void pole;
  }
}

// 2. ESTACIÓN DE SERVICIO VALDECILLA (towers_transit_05) — Shop building + bold cantilevered forecourt canopy + fuel islands!
function buildGasStation(ctx, m, level) {
  const { prism, culledWalls, lid, edgeBox, edgeQuad, cylinder, roofScreen } = ctx;
  const skirtY = min(m.skirt - 0.20, -2.5);
  const parts = prepareParts(m.parts, () => 4.2, 0.05);
  const part = parts[0];
  const axis = principalAxis(part.pts);
  const ca = cos(axis.ang), sa = sin(axis.ang);
  // Outward forecourt normal pointing SSE (toward Av. de Valdecilla at [0, -34])
  let fnx = sa, fny = -ca;
  if (fny > 0) { fnx = -fnx; fny = -fny; } // ensure southward (-n) projection!

  const cx = part.pts.reduce((t, p) => t + p[0], 0) / part.pts.length;
  const cy = part.pts.reduce((t, p) => t + p[1], 0) / part.pts.length;
  const deckY = 0.30;
  const shopTop = 4.15;

  // Deep ashlar retaining plinth under the footprint & forecourt apron
  culledWalls(PAL.graniteMed, part.edges, skirtY, deckY);

  // Forecourt concrete apron slab extending cleanly +6.2 m SSE (anchored down to skirtY!)
  const apronPts = rotRect(cx + fnx * 2.8, cy + fny * 2.8, axis.major + 0.6, axis.minor + 6.2, axis.ang);
  prism(PAL.graniteDark, apronPts, skirtY, deckY, { roof: PAL.concreteMed });

  // Service station convenience shop & office building on footprint
  culledWalls(PAL.limestone, part.edges, deckY, shopTop);
  lid(PAL.deckGravel, part.pts, shopTop);
  for (const e of part.edges) {
    // Crisp metallic shop roof fascia band (stacked cleanly edge-to-edge, no hidden internal seam caps!)
    edgeBox(PAL.steelDark, e, 0, e.len, 0, 0.24, shopTop - 0.62, shopTop - 0.36, { top: false });
    edgeBox(PAL.stationBlue, e, 0, e.len, 0, 0.32, shopTop - 0.36, shopTop - 0.08, { top: true, bot: true });
    edgeBox(PAL.steelDark, e, 0, e.len, 0, 0.26, shopTop - 0.08, shopTop + 0.24, { bot: false });
    if (e.len > 10) {
      // Wide glazed convenience store front + vertical dark bronze mullions & base sill
      const isFront = (e.nx * fnx + e.ny * fny) > 0.3;
      const nBays = isFront ? 7 : 5;
      const margin = 1.2;
      const span = e.len - margin * 2;
      const slot = span / nBays;
      for (let i = 0; i < nBays; i++) {
        const t0 = margin + i * slot + 0.16;
        const t1 = margin + (i + 1) * slot - 0.16;
        const y0 = isFront ? deckY + 0.20 : deckY + 1.45;
        const y1 = shopTop - 0.85;
        edgeQuad(isFront ? PAL.glassShop : PAL.glassMain, e, t0, t1, 0.18, y0, y1);
        edgeBox(PAL.bronzeDark, e, t0 - 0.14, t0, 0, 0.26, y0, y1);
        edgeBox(PAL.bronzeDark, e, t0, t1, 0, 0.24, y0 - 0.16, y0);
        if (i === nBays - 1) edgeBox(PAL.bronzeDark, e, t1, t1 + 0.14, 0, 0.26, y0, y1);
      }
      // Subtle entrance door canopy + framed glazing on front center
      if (isFront) {
        const mid = e.len / 2;
        edgeBox(PAL.steelLight, e, mid - 1.8, mid + 1.8, 0, 0.68, shopTop - 1.05, shopTop - 0.80);
      }
    }
  }
  // Twin rooftop HVAC enclosures & vent cowl on shop roof
  roofScreen(PAL.steelMed, PAL.steelLight, cx - ca * 4.5, cy - sa * 4.5, 3.8, 1.8, axis.ang, shopTop, shopTop + 0.95);
  roofScreen(PAL.steelMed, PAL.steelLight, cx + ca * 4.5, cy + sa * 4.5, 3.0, 1.6, axis.ang, shopTop, shopTop + 0.80);

  // BOLD CANTILEVERED FLAT STEEL FORECOURT CANOPY (y = 5.45..6.55 m, spanning 20.4 m x 8.8 m!)
  const canCx = cx + fnx * 4.2, canCy = cy + fny * 4.2;
  const canL = 20.4, canW = 8.8;
  const yCanBot = 5.45, yCanTop = 6.55;
  const canopyOuter = rotRect(canCx, canCy, canL, canW, axis.ang);
  // Main white-steel cantilevered canopy box with flat underside soffit
  prism(PAL.steelWhite, canopyOuter, yCanBot, yCanTop, { roof: PAL.zincLight, bot: PAL.stuccoIvory });
  // Signature calm crimson & maritime-blue fascia bands cleanly proud by +0.20 m per side
  const stripeRed = rotRect(canCx, canCy, canL + 0.40, canW + 0.40, axis.ang);
  prism(PAL.stationRed, stripeRed, yCanBot + 0.14, yCanBot + 0.50, { roof: PAL.stationRed, bot: PAL.stationRed });
  const stripeCap = rotRect(canCx, canCy, canL + 0.44, canW + 0.44, axis.ang);
  prism(PAL.stationBlue, stripeCap, yCanTop - 0.22, yCanTop + 0.08, { roof: PAL.steelLight, bot: PAL.stationBlue });

  // Structural underside steel cross-beams + recessed illuminated soffit light strips under canopy
  for (const uBeam of [-6.4, 0, 6.4]) {
    const bx = canCx + ca * uBeam, by = canCy + sa * uBeam;
    const beam = rotRect(bx, by, 0.42, canW - 0.8, axis.ang);
    prism(PAL.steelDark, beam, yCanBot - 0.24, yCanBot - 0.02, { roof: null, bot: PAL.steelDark });
  }
  for (const offV of [-1.9, 1.9]) {
    const lx = canCx + fnx * offV, ly = canCy + fny * offV;
    const strip = rotRect(lx, ly, canL - 3.2, 0.72, axis.ang);
    prism(PAL.lampCanopy, strip, yCanBot - 0.20, yCanBot - 0.02, { roof: null, bot: PAL.lampCanopy });
  }

  // Structural steel canopy columns + 3 detailed fuel-pump islands with bollards & dispensers underneath!
  const islandOffsets = [-6.4, 0, 6.4];
  for (const uOff of islandOffsets) {
    const ix = canCx + ca * uOff, iy = canCy + sa * uOff;
    // Raised concrete pump island curb
    const curb = rotRect(ix, iy, 1.65, 5.0, axis.ang);
    prism(PAL.concreteLight, curb, deckY, deckY + 0.24, { roof: PAL.concreteLight });
    // Central structural steel canopy support column + stainless base plinth
    cylinder(PAL.steelDark, ix, iy, 0.34, deckY + 0.24, yCanBot - 0.24, 10);
    cylinder(PAL.steelSilver, ix, iy, 0.46, deckY + 0.24, deckY + 1.30, 10);
    // Protective end bollards at both ends of each fuel island
    for (const bOff of [-2.15, 2.15]) {
      const bpx = ix + fnx * bOff, bpy = iy + fny * bOff;
      cylinder(PAL.steelDark, bpx, bpy, 0.14, deckY + 0.24, deckY + 1.15, 6);
    }
    // Two modern fuel dispenser cabinets flanking each column
    for (const vOff of [-1.25, 1.25]) {
      const px = ix + fnx * vOff, py = iy + fny * vOff;
      const baseCab = rotRect(px, py, 0.96, 0.64, axis.ang);
      prism(PAL.steelWhite, baseCab, deckY + 0.24, deckY + 1.35, { roof: PAL.steelDark });
      const screenCab = rotRect(px, py, 0.90, 0.58, axis.ang);
      prism(PAL.steelDark, screenCab, deckY + 1.35, deckY + 1.88, { roof: PAL.steelDark });
      const cap = rotRect(px, py, 1.06, 0.74, axis.ang);
      prism(PAL.stationRed, cap, deckY + 1.88, deckY + 2.16, { roof: PAL.stationBlue });
    }
  }
  // Slender illuminated fuel-price totem sign + air/water service kiosk at forecourt ends
  const tx = canCx + ca * (canL / 2 + 1.6) + fnx * 2.0;
  const ty = canCy + sa * (canL / 2 + 1.6) + fny * 2.0;
  const totem = rotRect(tx, ty, 1.55, 0.52, axis.ang);
  prism(PAL.stationBlue, totem, skirtY, 6.2, { roof: PAL.steelWhite });
  const totemDisplay = rotRect(tx, ty, 1.35, 0.72, axis.ang);
  prism(PAL.lampCanopy, totemDisplay, 2.2, 4.4, { roof: PAL.steelDark });
  const totemCap = rotRect(tx, ty, 1.72, 0.68, axis.ang);
  prism(PAL.stationRed, totemCap, 4.8, 5.7, { roof: PAL.stationRed });

  const kx = canCx - ca * (canL / 2 + 1.2) + fnx * 1.4;
  const ky = canCy - sa * (canL / 2 + 1.2) + fny * 1.4;
  const kiosk = rotRect(kx, ky, 1.4, 0.85, axis.ang);
  prism(PAL.steelSilver, kiosk, skirtY, 1.95, { roof: PAL.stationBlue });
}

// 3. MODERN TRANSIT & PORT TERMINALS (ALSA, Terminal Ro-Ro CantabriaSil, Nave R06)
function buildTransitTerminal(ctx, m, key, level, opts = {}) {
  const { prism, culledWalls, lid, edgeBox, edgeQuad, pitchedHallRoof, roofClerestoryLantern, skylightSpine, roofScreen } = ctx;
  const skirtY = min(m.skirt - 0.20, -2.0);
  const parts = prepareParts(m.parts, (raw) => opts.forceHeight ?? raw.top, 0.14);
  const part = parts[0];
  const top = part.top;
  const plinthTop = max(1.4, min(2.2, m.uphill * 0.5 + 1.4));

  const wallMat = opts.wallMat ?? PAL.steelSilver;
  const ribMat = opts.ribMat ?? PAL.steelMed;
  const fasciaMat = opts.fasciaMat ?? PAL.portSlate;
  const accentMat = opts.accentMat ?? PAL.steelLight;

  culledWalls(PAL.graniteMed, part.edges, skirtY, plinthTop);
  culledWalls(wallMat, part.edges, plinthTop, top);
  lid(PAL.zincRoof, part.pts, top);

  const ribStep = (opts.ribStep ?? 9.0) * (1 + level * 0.45);
  const axis = principalAxis(part.pts);

  for (const e of part.edges) {
    if (e.len < 2.0) continue;
    // Bold modern ribbed steel upper fascia & coping (stacked edge-to-edge, no hidden internal caps!)
    edgeBox(fasciaMat, e, 0, e.len, 0, 0.34, top - 1.45, top - 0.26, { top: false });
    edgeBox(accentMat, e, 0, e.len, 0, 0.44, top - 0.26, top + 0.42, { bot: true });
    // Ground-level concrete water-table ledge
    edgeBox(PAL.concreteMed, e, 0, e.len, 0, 0.26, plinthTop - 0.20, plinthTop + 0.12);

    if (e.len < 6.0) continue;

    // Rhythmic vertical structural steel portal ribs
    const nRibs = max(2, min(level >= 2 ? 10 : 18, floor(e.len / ribStep)));
    const slot = e.len / nRibs;
    for (let i = 0; i <= nRibs; i++) {
      const tc = i * slot;
      const p0 = max(0, tc - 0.28), p1 = min(e.len, tc + 0.28);
      edgeBox(ribMat, e, p0, p1, 0, 0.34, plinthTop + 0.12, top - 1.45);
    }

    // Road-facing office glazing OR high industrial clerestory ribbon + cantilevered loading canopies
    const isOfficeFront = (opts.officeOnRoad && e.isRoad && e.len >= 18) || (opts.forceOfficeEdge && e.len > 25 && e.len < 95);
    if (isOfficeFront) {
      // Crisp double-height corporate/terminal office curtain wall with cantilevered canopy
      const yG0 = plinthTop + 0.35, yG1 = top - 1.75;
      if (yG1 > yG0 + 1.4) {
        edgeQuad(PAL.glassOffice, e, 0.8, e.len - 0.8, 0.18, yG0, yG1);
        // Horizontal transom band
        const yMid = mix(yG0, yG1, 0.48);
        edgeBox(fasciaMat, e, 0.5, e.len - 0.5, 0, 0.36, yMid - 0.18, yMid + 0.18);
      }
      // Cantilevered entrance / bus loading canopy along road front
      const canSpan = min(e.len - 2.0, max(12.0, e.len * 0.65));
      const c0 = (e.len - canSpan) / 2, c1 = c0 + canSpan;
      edgeBox(fasciaMat, e, c0, c1, 0, 1.35, min(top - 2.4, 4.4), min(top - 2.0, 4.82), { topMat: PAL.steelLight, botMat: PAL.steelDark });
    } else {
      // High clerestory daylight ribbon glazing (+0.18 m) along upper wall
      const yC0 = max(plinthTop + 2.4, top - 3.6);
      const yC1 = top - 1.70;
      if (yC1 > yC0 + 0.7) {
        edgeQuad(PAL.glassSkylight, e, 0.6, e.len - 0.6, 0.18, yC0, yC1);
      }
      // Wide dock/bus/Ro-Ro loading bay doors + cantilevered steel canopies on long industrial walls
      if (e.len >= 22) {
        const nBays = max(2, min(level >= 2 ? 4 : 7, floor(e.len / (opts.doorSpacing ?? 22))));
        const dSlot = e.len / nBays;
        const doorW = min(6.2, dSlot * 0.42);
        const doorH = min(top - 3.9, 5.0);
        if (doorH > 2.8) {
          for (let i = 0; i < nBays; i++) {
            const tc = (i + 0.5) * dSlot;
            const t0 = tc - doorW / 2, t1 = tc + doorW / 2;
            edgeQuad(PAL.steelDark, e, t0, t1, 0.18, 0.05, doorH);
            // Cantilevered steel loading canopy over bay door (metallic top/bot, zero roof-down!)
            edgeBox(fasciaMat, e, t0 - 0.65, t1 + 0.65, 0, 1.25, doorH + 0.05, doorH + 0.42, { topMat: PAL.steelLight, botMat: PAL.steelDark });
          }
        }
      }
    }
  }

  // Rooftop architecture: pitched corrugated zinc hall roofs, skylight spines & maritime operations office
  const bestR = bestInteriorRect(part.pts, axis.ang, { margin: 1.4, maxU: 210, maxV: 62 });
  if (bestR) {
    if (opts.tripleRoof && bestR.lenV >= 32) {
      // Terminal Ro-Ro CantabriaSil: triple-bay pitched corrugated zinc roof + skylight spines + control head!
      const bayV = bestR.lenV / 3.15;
      for (const sgn of [-1, 0, 1]) {
        const rx = bestR.cx - sin(bestR.ang) * (sgn * bayV * 1.04);
        const ry = bestR.cy + cos(bestR.ang) * (sgn * bayV * 1.04);
        pitchedHallRoof(PAL.zincRoof, fasciaMat, rx, ry, bestR.lenU * 0.94, bayV * 0.94, bestR.ang, top, top + 2.2);
        if (level <= 1) {
          skylightSpine(PAL.steelDark, PAL.glassSkylight, rx, ry, bestR.lenU * 0.72, 3.2, bestR.ang, top + 1.8, 0.45, 0.85);
        }
      }
      // Sculpted glazed port operations & control penthouse at east chamfer (cleanly stacked, zero z-fighting!)
      const ca = cos(bestR.ang), sa = sin(bestR.ang);
      const ox = bestR.cx + ca * (bestR.lenU * 0.34), oy = bestR.cy + sa * (bestR.lenU * 0.34);
      if (rectInsidePoly(ox, oy, 22, 14, bestR.ang, part.pts, 2.0)) {
        const offPoly = rotRect(ox, oy, 22, 14, bestR.ang);
        prism(PAL.steelWhite, offPoly, top + 0.2, top + 4.35, { roof: null });
        const glPoly = rotRect(ox, oy, 22.40, 14.40, bestR.ang);
        prism(PAL.glassOffice, glPoly, top + 1.1, top + 3.4, { roof: null });
        const capPoly = rotRect(ox, oy, 23.2, 15.2, bestR.ang);
        prism(fasciaMat, capPoly, top + 4.35, top + 4.95, { roof: PAL.steelLight, bot: PAL.steelDark });
      }
    } else if (opts.longDockShed) {
      // Nave R06: two strictly disjoint pitched corrugated zinc roof sections + full-length glazed ridge lanterns!
      const ca = cos(axis.ang), sa = sin(axis.ang);
      for (const [uProbe, segL] of [[-46, 86], [76, 88]]) {
        const px = uProbe * ca, py = uProbe * sa;
        if (rectInsidePoly(px, py, segL, 8.2, axis.ang, part.pts, 0.6)) {
          pitchedHallRoof(PAL.zincRoof, fasciaMat, px, py, segL, 8.2, axis.ang, top, top + 2.3);
          roofClerestoryLantern(PAL.steelDark, PAL.glassSkylight, PAL.zincLight, px, py, segL * 0.84, 2.5, axis.ang, top + 1.8, top + 2.95, top + 3.55);
        }
      }
    } else {
      // ALSA bus depot: multi-bay pitched zinc roof + skylight monitors + crisp operations screen
      pitchedHallRoof(PAL.zincRoof, fasciaMat, bestR.cx, bestR.cy, bestR.lenU * 0.92, bestR.lenV * 0.92, bestR.ang, top, top + 2.2);
      skylightSpine(PAL.steelDark, PAL.glassSkylight, bestR.cx, bestR.cy, bestR.lenU * 0.76, min(4.2, bestR.lenV * 0.22), bestR.ang, top + 1.8, 0.55, 1.0);
      if (bestR.lenU > 24 && bestR.lenV > 16) {
        roofScreen(PAL.steelMed, PAL.steelLight, bestR.cx + cos(bestR.ang) * (bestR.lenU * 0.24), bestR.cy + sin(bestR.ang) * (bestR.lenU * 0.24), 10, 6, bestR.ang, top + 0.5, top + 2.6);
      }
    }
  }
}

// 4. REGIONAL SHOPPING CENTERS (El Corte Inglés Santander, Bahía Real)
function buildRegionalMall(ctx, m, key, level, isECI = false) {
  const { prism, culledWalls, lid, edgeBox, edgeQuad, skylightSpine, roofScreen } = ctx;
  const skirtY = min(m.skirt - 0.20, -2.0);

  // Monumental height scaling preserving Catastro multi-level stepping
  const heightFn = isECI
    ? (raw) => (raw.top <= 4.5 ? 6.2 : raw.top <= 8.5 ? 11.2 : 15.8)
    : () => 9.8;
  const simplifyEps = isECI ? (level >= 1 ? 0.45 : 0.32) : (level >= 1 ? 0.25 : 0.14);
  const parts = prepareParts(m.parts, heightFn, simplifyEps);

  const stoneMain = isECI ? PAL.sandstone : PAL.limestone;
  const stoneFin = isECI ? PAL.sandstoneLight : PAL.sandstoneWarm;
  const bronzeMat = isECI ? PAL.bronzeDark : PAL.steelDark;
  const accentMat = isECI ? PAL.eciGreen : PAL.alsaBlue;
  const plinthMat = isECI ? PAL.graniteDark : PAL.graniteMed;

  const finPitch = (isECI ? 9.5 : 8.0) * (1 + level * 0.45);
  const minDecorEdge = isECI ? (level >= 1 ? 9.5 : 6.5) : (level >= 1 ? 7.5 : 5.0);

  for (const part of parts) {
    const top = part.top;
    const isUpperBlock = isECI && top >= 14.5;
    const isLowDeck = isECI && top <= 7.0;
    const plinthTop = max(1.6, min(3.2, m.uphill * 0.6 + 1.4));

    // Ground plinth anchored cleanly to skirtY (deep -15.15 m on El Corte Inglés!)
    culledWalls(plinthMat, part.edges, skirtY, plinthTop);
    // Main sandstone / limestone department-store volume
    culledWalls(isUpperBlock ? PAL.sandstoneWarm : stoneMain, part.edges, plinthTop, top);
    lid(isLowDeck ? PAL.concreteMed : PAL.deckGravel, part.pts, top);

    for (const e of part.edges) {
      if (e.len < 1.2) continue;
      // Skip completely buried seams
      if (e.fullCullH >= top - 0.3) continue;
      const baseVisY = e.fullCullH > 0 ? max(plinthTop, e.fullCullH + 0.1) : plinthTop;

      // Crisp crowning cornice + subtle signature dark-green/slate accent trim (cleanly stacked, zero hidden seam collisions!)
      if (!isLowDeck && e.len >= 5.0) {
        edgeBox(stoneFin, e, 0, e.len, 0, 0.34, top - 0.85, top - 0.48, { top: false });
        edgeBox(accentMat, e, 0, e.len, 0, 0.48, top - 0.48, top - 0.12, { top: true, bot: true });
        edgeBox(stoneFin, e, 0, e.len, 0, 0.36, top - 0.12, top + 0.48, { bot: false });
      } else {
        edgeBox(stoneFin, e, 0, e.len, 0, 0.36, top - 0.85, top + 0.48);
      }

      if (e.len < minDecorEdge) continue;

      // Ground-floor dark bronze arcade & monumental glazed entrance porticoes on roadEdges or long primary fronts
      const showArcade = !isLowDeck && baseVisY <= plinthTop + 0.5 && (e.isRoad || e.len >= (isECI ? 26 : 18));
      const arcadeTop = min(top - 2.4, 5.2);
      if (showArcade && arcadeTop > plinthTop + 1.6 && isSpanExposed(e, e.len * 0.15, e.len * 0.85, plinthTop + 1.5, parts, part.idx, 1.4)) {
        // Dark bronze commercial arcade spandrel lintel + tall shopfront display glass
        edgeBox(bronzeMat, e, 0.3, e.len - 0.3, 0, 0.36, arcadeTop - 0.48, arcadeTop);
        const nShop = max(1, min(level >= 2 ? 4 : 8, floor((e.len - 2) / (isECI ? 14 : 11))));
        const sSlot = (e.len - 1.6) / nShop;
        for (let i = 0; i < nShop; i++) {
          const t0 = 0.8 + i * sSlot + 0.45;
          const t1 = 0.8 + (i + 1) * sSlot - 0.45;
          if (t1 > t0 + 1.2 && isSpanExposed(e, t0, t1, plinthTop + 1.2, parts, part.idx, 1.0)) {
            edgeQuad(PAL.glassShop, e, t0, t1, 0.18, plinthTop + 0.15, arcadeTop - 0.52);
          }
        }
        // Monumental cantilevered entrance portico canopy at center of major road edges!
        if (e.isRoad && e.len >= 14) {
          const entW = min(18.0, e.len * 0.45);
          const c0 = (e.len - entW) / 2, c1 = c0 + entW;
          if (isSpanExposed(e, c0, c1, arcadeTop, parts, part.idx, 1.6)) {
            // Double-height projecting glazed entrance portal for Bahía Real / El Corte Inglés
            if (!isECI) {
              edgeBox(bronzeMat, e, c0, c1, 0, 0.85, plinthTop, top + 2.2, { topMat: PAL.steelLight });
              edgeQuad(PAL.glassSkylight, e, c0 + 0.8, c1 - 0.8, 1.03, plinthTop + 0.25, top + 1.35);
              edgeBox(accentMat, e, c0 - 0.4, c1 + 0.4, 0, 1.45, top + 1.55, top + 2.35, { topMat: PAL.steelLight });
            }
            // Bold cantilevered steel-and-bronze entrance canopy (+1.35 m)
            edgeBox(bronzeMat, e, c0 - 0.5, c1 + 0.5, 0, 1.38, arcadeTop - 0.12, arcadeTop + 0.42, { topMat: PAL.steelLight, botMat: PAL.lampCanopy });
          }
        }
      }

      // Signature rhythmic vertical stone fins (+0.34 m) on El Corte Inglés & structured retail piers on Bahía Real
      const finY0 = showArcade ? arcadeTop + 0.05 : baseVisY + 0.2;
      const finY1 = top - 0.92;
      if (finY1 > finY0 + 1.6) {
        const nFins = max(2, min(level >= 2 ? 8 : 16, floor(e.len / finPitch)));
        const slot = e.len / nFins;
        for (let i = 1; i < nFins; i++) {
          const tc = i * slot;
          if (!isSpanExposed(e, tc - 0.5, tc + 0.5, (finY0 + finY1) / 2, parts, part.idx, 0.6)) continue;
          edgeBox(stoneFin, e, tc - 0.34, tc + 0.34, 0, 0.36, finY0, finY1);
        }
        // Upper clerestory / department-store ribbon glazing between fins
        if (!isLowDeck && (isUpperBlock || !isECI || e.isRoad)) {
          const gY0 = mix(finY0, finY1, isECI ? 0.30 : 0.22);
          const gY1 = mix(finY0, finY1, isECI ? 0.72 : 0.80);
          if (gY1 > gY0 + 0.9 && isSpanExposed(e, 1.5, e.len - 1.5, (gY0 + gY1) / 2, parts, part.idx, 0.5)) {
            for (let i = 0; i < nFins; i++) {
              const t0 = i * slot + 0.55;
              const t1 = (i + 1) * slot - 0.55;
              if (t1 > t0 + 1.0 && isSpanExposed(e, t0, t1, (gY0 + gY1) / 2, parts, part.idx, 0.5)) {
                edgeQuad(PAL.glassOffice, e, t0, t1, 0.18, gY0, gY1);
              }
            }
          }
        }
      }
    }

    // Rooftop glazed mall-galleria skylight spines + louvered mechanical screens!
    if (!isLowDeck && part.area > 1200) {
      const axis = principalAxis(part.pts);
      const bestR = bestInteriorRect(part.pts, axis.ang, { margin: 2.5, maxU: 130, maxV: 35 });
      if (bestR && bestR.lenU >= 16 && bestR.lenV >= 8) {
        // Pitched glazed atrium skylight spine
        const skyL = min(bestR.lenU * 0.76, isECI ? 78 : 92);
        const skyW = min(bestR.lenV * 0.34, isECI ? 9.5 : 8.5);
        skylightSpine(bronzeMat, PAL.glassSkylight, bestR.cx, bestR.cy, skyL, skyW, bestR.ang, top, 0.95, 2.2);
        // Louvered rooftop mechanical screens flanking the atrium
        if (bestR.lenV >= 18) {
          const offV = bestR.lenV * 0.32;
          const sx = bestR.cx - sin(bestR.ang) * offV;
          const sy = bestR.cy + cos(bestR.ang) * offV;
          if (rectInsidePoly(sx, sy, min(22, skyL * 0.38), 6.5, bestR.ang, part.pts, 2.0)) {
            roofScreen(PAL.steelMed, PAL.steelLight, sx, sy, min(22, skyL * 0.38), 6.5, bestR.ang, top, top + 2.3);
          }
        }
      }
    }
  }
}

// 5. CONTEMPORARY CANTABRIAN CIVIC & EDITORIAL ANCHORS (El Diario Montañés, Seguridad Social, Correos, Real de Piasca)
function buildCivicAnchor(ctx, m, key, level, opts = {}) {
  const { culledWalls, lid, edgeBox, edgeQuad, skylightSpine, roofScreen } = ctx;
  const skirtY = min(m.skirt - 0.20, -2.0);
  const parts = prepareParts(m.parts, (raw) => opts.forceHeight ?? raw.top, 0.08);
  const part = parts[0];
  const top = part.top;
  const plinthTop = max(1.3, min(2.2, m.uphill * 0.5 + 1.2));
  const groundTop = min(top - 2.8, max(plinthTop + 2.5, 4.3));

  const stoneMat = opts.stoneMat ?? PAL.sandstone;
  const pierMat = opts.pierMat ?? PAL.sandstoneLight;
  const trimMat = opts.trimMat ?? PAL.steelDark;
  const accentMat = opts.accentMat ?? PAL.steelMed;

  // Granite ground plinth
  culledWalls(PAL.graniteMed, part.edges, skirtY, plinthTop);
  // Main stone/curtain-wall body
  culledWalls(stoneMat, part.edges, plinthTop, top);
  lid(PAL.deckGravel, part.pts, top);

  const nFloors = max(2, Math.round((top - groundTop) / 3.35));
  const floorH = (top - groundTop - 0.7) / nFloors;
  const bayPitch = (opts.bayPitch ?? 4.6) * (1 + level * 0.35);

  for (const e of part.edges) {
    if (e.len < 1.2) continue;
    // Deep architectural overhanging roof cornice + parapet
    edgeBox(pierMat, e, 0, e.len, 0, 0.42, top - 0.72, top + 0.38);
    if (opts.accentBand) {
      edgeBox(opts.accentBand, e, 0, e.len, 0, 0.46, groundTop - 0.46, groundTop - 0.10);
    }
    edgeBox(PAL.concreteLight, e, 0, e.len, 0, 0.32, groundTop - 0.10, groundTop + 0.24);

    if (e.len < 3.6) continue;

    // Ground floor civic glazing + cantilevered steel/glass entrance canopy
    const isMainFront = e.isRoad || e.len >= 24;
    if (isMainFront) {
      const nShop = max(2, min(level >= 2 ? 4 : 8, floor((e.len - 1.5) / 6.2)));
      const slot = (e.len - 1.4) / nShop;
      for (let i = 0; i < nShop; i++) {
        const t0 = 0.7 + i * slot + 0.32;
        const t1 = 0.7 + (i + 1) * slot - 0.32;
        if (t1 > t0 + 0.8) {
          edgeQuad(PAL.glassShop, e, t0, t1, 0.18, plinthTop + 0.12, groundTop - 0.52);
          edgeBox(PAL.graniteWarm, e, t0 - 0.32, t0, 0, 0.28, plinthTop, groundTop - 0.10);
        }
      }
      // Bold cantilevered entrance canopy centered on main facade
      const canW = min(13.0, e.len * 0.42);
      const c0 = (e.len - canW) / 2, c1 = c0 + canW;
      edgeBox(trimMat, e, c0, c1, 0, 1.25, groundTop - 0.18, groundTop + 0.22, { topMat: PAL.steelLight, botMat: PAL.lampCanopy });
    }

    // Upper stories: rhythmic stone piers / brise-soleil + continuous curtain-wall glazing + horizontal sun-breakers!
    const nBays = max(1, min(level >= 2 ? 8 : 15, floor((e.len - 1.0) / bayPitch)));
    const slot = (e.len - 0.8) / nBays;
    for (let i = 0; i <= nBays; i++) {
      const tc = 0.4 + i * slot;
      edgeBox(pierMat, e, tc - 0.26, tc + 0.26, 0, 0.34, groundTop + 0.24, top - 0.72);
    }
    for (let fl = 0; fl < nFloors; fl++) {
      const fy0 = groundTop + 0.24 + fl * floorH;
      const fy1 = fy0 + floorH;
      // Horizontal aluminum brise-soleil / stone spandrel band
      if (fl > 0) {
        edgeBox(opts.briseSoleil ? accentMat : PAL.concreteLight, e, 0.2, e.len - 0.2, 0, 0.36, fy0 - 0.14, fy0 + 0.20);
      }
      const gY0 = fy0 + 0.55;
      const gY1 = fy1 - 0.35;
      if (gY1 > gY0 + 0.6) {
        for (let i = 0; i < nBays; i++) {
          const t0 = 0.4 + i * slot + 0.36;
          const t1 = 0.4 + (i + 1) * slot - 0.36;
          if (t1 > t0 + 0.6) {
            edgeQuad(PAL.glassOffice, e, t0, t1, 0.18, gY0, gY1);
          }
        }
      }
    }
  }

  // Rooftop atrium skylight spine + louvered mechanical penthouse
  const axis = principalAxis(part.pts);
  const bestR = bestInteriorRect(part.pts, axis.ang, { margin: 1.4, maxU: 60, maxV: 24 });
  if (bestR && bestR.lenU >= 8 && bestR.lenV >= 4) {
    if (opts.skylight && bestR.lenV >= 7) {
      skylightSpine(trimMat, PAL.glassSkylight, bestR.cx, bestR.cy, bestR.lenU * 0.68, min(5.5, bestR.lenV * 0.38), bestR.ang, top, 0.75, 1.45);
    } else {
      roofScreen(PAL.steelMed, PAL.steelLight, bestR.cx, bestR.cy, min(14, bestR.lenU * 0.45), min(6.5, bestR.lenV * 0.48), bestR.ang, top, top + 2.1);
    }
  }
}

// 6. NAMED SANTANDER SKYLINE TOWERS & RESIDENCIALES (11 m to 45 m!)
function buildResidentialTower(ctx, m, key, level, theme) {
  const { prism, culledWalls, lid, edgeBox, edgeQuad, edgeAwning, hipRoof, roofScreen } = ctx;
  const skirtY = min(m.skirt - 0.20, -2.0);
  const simplifyEps = min(0.42, 0.12 + level * 0.08);
  const parts = prepareParts(m.parts, (raw) => raw.top, simplifyEps);

  // Determine tower tier & floor height
  const maxH = max(...parts.map((p) => p.top));
  const isHighRise = maxH >= 28;
  const isComplexMulti = parts.length >= 4;

  // Theme materials
  const wallMat = theme.wall;
  const upperAccentMat = theme.upperAccent ?? theme.wall;
  const pierMat = theme.pier;
  const bandMat = theme.band;
  const plinthMat = theme.plinth ?? PAL.graniteMed;
  const awningMat = theme.awning ?? PAL.awningNavy;
  const railMat = PAL.ironRail;
  const miradorMat = PAL.miradorWhite;

  // Adaptive bay rhythm & edge thresholds so EVERY tower (up to 45 m & 10-part complexes) lands cleanly <= 3,650 tris!
  const basePitch = (isHighRise ? 4.4 : 4.1) * (1 + level * 0.38);
  const minWinEdge = level >= 3 ? 4.8 : level === 2 ? 3.8 : level === 1 ? 3.0 : 2.4;
  const minBandEdge = level >= 3 ? 3.2 : level === 2 ? 2.4 : 1.5;

  for (const part of parts) {
    const top = part.top;
    const isLowWing = top <= 8.5;
    const isTopCrown = top >= maxH - 0.5;
    const plinthTop = max(1.1, min(2.4, m.uphill * 0.55 + 0.9));
    const groundTop = isLowWing ? min(top - 0.8, 3.6) : min(top - 3.2, max(plinthTop + 2.6, 4.4));

    // Deep granite/ashlar commercial base down to skirtY
    culledWalls(plinthMat, part.edges, skirtY, groundTop);
    // Main residential shaft
    const shaftMat = (theme.steppedCrownBrick && isTopCrown && parts.length > 2) ? upperAccentMat : wallMat;
    culledWalls(shaftMat, part.edges, groundTop, top);

    // Roof treatment: hipped terracotta on clean convex 4-edge mid-rise blocks, crisp parapet terrace on high-rises & complex footprints
    let usedHip = false;
    if (theme.hipRoof && part.pts.length <= 6 && !isHighRise && !isLowWing && parts.length === 1) {
      usedHip = hipRoof(theme.roofMat ?? PAL.tileMain, part.pts, top, top + 2.2, 0.58);
    }
    if (!usedHip) {
      lid(isLowWing ? PAL.deckLight : PAL.deckGravel, part.pts, top);
    }

    // Floor subdivision
    const shaftH = max(0, top - groundTop - 0.65);
    const floorH = isHighRise ? 3.15 : 3.05;
    const nFloors = shaftH >= 2.2 ? max(1, Math.round(shaftH / floorH)) : 0;
    const actualFH = nFloors > 0 ? shaftH / nFloors : 3.0;
    // On tall 31–45 m towers or complex multi-part blocks at higher LOD levels, group alternate balconies cleanly!
    const balconyStep = level >= 3 ? 2 : ((isHighRise || isComplexMulti) && level >= 2 ? 2 : 1);
    const bandStep = level >= 3 ? 2 : 1;

    for (const e of part.edges) {
      if (e.len < 0.7) continue;
      if (e.fullCullH >= top - 0.25) continue;

      // Crowning parapet / roof cornice
      if (!usedHip && e.len >= (level >= 2 ? 2.0 : 1.2)) {
        edgeBox(bandMat, e, 0, e.len, 0, 0.36, top - 0.45, top + 0.52, { caps: level <= 1 });
      } else if (usedHip) {
        edgeBox(bandMat, e, 0, e.len, 0, 0.42, top - 0.42, top + 0.06, { caps: level <= 1 });
      }

      // Ground-floor commercial cornice band
      if (e.len >= minBandEdge && e.fullCullH < groundTop - 0.2) {
        edgeBox(bandMat, e, 0, e.len, 0, 0.34, groundTop - 0.28, groundTop + 0.14, { caps: level <= 1 });
      }

      // Ground-floor commercial bajos: dark-bronze shopfronts, granite piers & 3D sloped awnings!
      if (!isLowWing && e.len >= 4.4 && e.fullCullH < plinthTop + 0.2 && isSpanExposed(e, 0.8, e.len - 0.8, plinthTop + 1.2, parts, part.idx, 1.05)) {
        const showAwnings = (e.isRoad || e.len >= 8.5) && theme.awnings !== false;
        const nShops = max(1, min(level >= 2 ? 2 : 5, floor((e.len - 1.2) / 5.4)));
        const slot = (e.len - 1.0) / nShops;
        for (let i = 0; i < nShops; i++) {
          const t0 = 0.5 + i * slot + 0.35;
          const t1 = 0.5 + (i + 1) * slot - 0.35;
          if (t1 <= t0 + 1.0 || !isSpanExposed(e, t0, t1, plinthTop + 1.1, parts, part.idx, 1.0)) continue;
          edgeQuad(PAL.glassShop, e, t0, t1, 0.18, plinthTop + 0.12, groundTop - 0.48);
          if (level <= 2) {
            edgeBox(PAL.graniteWarm, e, t0 - 0.30, t0, 0, 0.28, plinthTop, groundTop - 0.28, { bot: false, top: false });
          }
          if (showAwnings && level <= 2 && (i % 2 === 0 || nShops <= 2)) {
            edgeAwning(awningMat, PAL.awningCream, e, t0 - 0.08, t1 + 0.08, groundTop - 0.35, 0.88, 0.34, 0.18);
          }
        }
      }

      // Skip upper detail on narrow bevels or low wings
      if (nFloors === 0 || e.len < minWinEdge) continue;

      // Vertical architectural piers / modern sun-fins flanking bays
      const nBays = max(1, min(level >= 3 ? 3 : level === 2 ? 4 : 8, floor((e.len - 0.8) / basePitch)));
      const slot = (e.len - 0.8) / nBays;
      const pierStartY = max(groundTop + 0.14, e.fullCullH > 0 ? e.fullCullH + 0.15 : groundTop + 0.14);
      if (top - 0.45 > pierStartY + 1.5 && e.len >= 4.0) {
        const stepP = level >= 3 ? max(2, nBays) : (nBays > 3 && level >= 1 ? 2 : 1);
        for (let i = 0; i <= nBays; i += stepP) {
          const tc = 0.4 + i * slot;
          if (!isSpanExposed(e, max(0, tc - 0.3), min(e.len, tc + 0.3), mix(pierStartY, top, 0.5), parts, part.idx, 0.5)) continue;
          edgeBox(pierMat, e, max(0, tc - 0.22), min(e.len, tc + 0.22), 0, theme.deepFins ? 0.38 : 0.28, pierStartY, top - 0.45, { bot: false, top: false });
        }
      }

      // Decide facade treatment for this edge: cantilevered balconies, white glazed mirador, or crisp window bays
      const edgeHash = hash01(`${key}_${part.idx}_${e.i}`);
      const hasBalcony = !theme.noBalconies && e.len >= (level >= 3 ? 5.6 : 4.4) && (e.isRoad || edgeHash < (isHighRise ? 0.68 : 0.55));
      const hasMirador = !theme.noMiradores && e.len >= 6.8 && nBays >= 2 && (edgeHash > 0.38);
      const miradorBay = hasMirador ? floor(nBays / 2) : -1;

      // Vertical white glazed Cantabrian mirador column (+0.76 m box, glass strictly at +0.94 m -> +0.18 m proud!)
      if (miradorBay >= 0 && nFloors >= 2) {
        const mt0 = 0.4 + miradorBay * slot + 0.32;
        const mt1 = 0.4 + (miradorBay + 1) * slot - 0.32;
        const my0 = max(groundTop + 0.25, e.fullCullH > 0 ? e.fullCullH + 0.3 : groundTop + 0.25);
        const my1 = top - 0.65;
        if (mt1 > mt0 + 1.1 && my1 > my0 + 2.4 && isSpanExposed(e, mt0, mt1, (my0 + my1) / 2, parts, part.idx, 1.15)) {
          edgeBox(miradorMat, e, mt0, mt1, 0, 0.76, my0, my1);
          edgeBox(bandMat, e, mt0 - 0.14, mt1 + 0.14, 0, 0.90, my1, my1 + 0.24);
          for (let fl = 0; fl < nFloors; fl++) {
            const fy0 = groundTop + 0.24 + fl * actualFH;
            if (fy0 < my0 - 0.1) continue;
            const gy0 = fy0 + 0.85, gy1 = min(my1 - 0.25, fy0 + actualFH - 0.35);
            if (gy1 > gy0 + 0.55) {
              edgeQuad(PAL.glassTower, e, mt0 + 0.24, mt1 - 0.24, 0.94, gy0, gy1);
            }
          }
        }
      }

      // Per-floor cantilevered concrete balcony slabs (+0.68 m) + dark railings + rhythmic recessed windows (+0.18 m)!
      for (let fl = 0; fl < nFloors; fl++) {
        const fy0 = groundTop + 0.14 + fl * actualFH;
        const fy1 = fy0 + actualFH;
        if (e.fullCullH >= fy1 - 0.25) continue;

        const doBalc = hasBalcony && (fl % balconyStep === 0) && isSpanExposed(e, 0.6, e.len - 0.6, fy0 + 0.5, parts, part.idx, 0.95);
        if (doBalc) {
          const segs = miradorBay >= 0
            ? [[0.45, 0.4 + miradorBay * slot - 0.05], [0.4 + (miradorBay + 1) * slot + 0.05, e.len - 0.45]]
            : [[0.45, e.len - 0.45]];
          for (const [bt0, bt1] of segs) {
            if (bt1 - bt0 < 1.4 || !isSpanExposed(e, bt0, bt1, fy0 + 0.5, parts, part.idx, 0.95)) continue;
            // Cantilevered concrete slab (+0.68 m)
            edgeBox(bandMat, e, bt0, bt1, 0, 0.68, fy0, fy0 + 0.24);
            // Sleek dark anthracite railing parapet bar (detached front rail + end returns at lower LODs)
            edgeBox(railMat, e, bt0, bt1, 0.56, 0.66, fy0 + 0.86, fy0 + 1.02, { back: true, caps: level <= 1 });
            if (level <= 1) {
              edgeBox(railMat, e, bt0, bt0 + 0.10, 0.02, 0.66, fy0 + 0.24, fy0 + 1.02, { back: false, bot: false });
              edgeBox(railMat, e, bt1 - 0.10, bt1, 0.02, 0.66, fy0 + 0.24, fy0 + 1.02, { back: false, bot: false });
            }
            if (level === 0) {
              edgeBox(railMat, e, bt0 + 0.10, bt1 - 0.10, 0.59, 0.63, fy0 + 0.54, fy0 + 0.62, { back: true, caps: false });
            }
          }
        } else if (theme.strongBands && e.len >= minBandEdge && fl > 0 && (fl % bandStep === 0) && isSpanExposed(e, 0.3, e.len - 0.3, fy0, parts, part.idx, 0.5)) {
          edgeBox(bandMat, e, 0.1, e.len - 0.1, 0, 0.34, fy0 - 0.08, fy0 + 0.22, { caps: level <= 1 });
        }

        // Window glazing strictly at +0.18 m between piers
        const gy0 = fy0 + (doBalc ? 0.32 : 0.82);
        const gy1 = min(top - 0.65, fy1 - 0.38);
        if (gy1 > gy0 + 0.65) {
          if (level >= 3 && miradorBay < 0) {
            // Lean continuous floor window ribbon strictly at +0.18 m (clear of piers at +0.28..+0.38 m!)
            if (isSpanExposed(e, 0.7, e.len - 0.7, (gy0 + gy1) / 2, parts, part.idx, 0.5)) {
              edgeQuad(isHighRise ? PAL.glassTower : PAL.glassMain, e, 0.65, e.len - 0.65, 0.18, gy0, gy1);
            }
          } else {
            for (let i = 0; i < nBays; i++) {
              if (i === miradorBay) continue;
              const t0 = 0.4 + i * slot + 0.38;
              const t1 = 0.4 + (i + 1) * slot - 0.38;
              if (t1 <= t0 + 0.55 || !isSpanExposed(e, t0, t1, (gy0 + gy1) / 2, parts, part.idx, 0.5)) continue;
              edgeQuad(isHighRise ? PAL.glassTower : PAL.glassMain, e, t0, t1, 0.18, gy0, gy1);
              if (!doBalc && level === 0) {
                edgeBox(bandMat, e, t0 - 0.10, t1 + 0.10, 0, 0.26, gy0 - 0.16, gy0);
              }
            }
          }
        }
      }
    }

    // Stepped ático penthouse + architectural rooftop crown frame on top/tallest part(s)!
    if (!usedHip && isTopCrown && top >= 13.5) {
      const axis = principalAxis(part.pts);
      const insetPoly = safeInset(part.pts, isHighRise ? 0.68 : 0.62);
      const aticoH = isHighRise ? 3.2 : 2.6;
      if (insetPoly && area2D(insetPoly) >= 35) {
        prism(theme.aticoMat ?? PAL.stuccoIvory, insetPoly, top, top + aticoH, { roof: PAL.deckGravel });
        // Glazed penthouse ribbon band around ático
        const inNorm = prepareParts([{ pts: insetPoly, top: top + aticoH, bot: top, roadEdges: [] }], null, 0.12)[0];
        for (const ae of inNorm.edges) {
          if (ae.len < 2.2) continue;
          edgeQuad(PAL.glassTower, ae, 0.45, ae.len - 0.45, 0.18, top + 0.55, top + aticoH - 0.55);
          edgeBox(bandMat, ae, 0, ae.len, 0, 0.42, top + aticoH - 0.38, top + aticoH + 0.16);
        }
        // Elevator core / rooftop crown frame atop the ático on 31–45 m skyline towers!
        const rTop = bestInteriorRect(insetPoly, axis.ang, { margin: 0.7, maxU: 12, maxV: 8 });
        if (rTop && isHighRise) {
          roofScreen(PAL.steelMed, bandMat, rTop.cx, rTop.cy, min(8.5, rTop.lenU), min(5.5, rTop.lenV), rTop.ang, top + aticoH, top + aticoH + 2.2);
        }
      } else {
        // Concave tower (e.g. pinwheel Los Cántabros / Brañavieja / micampus / Tolteca):
        // Place crisp oriented stepped ático & rooftop crown frame strictly inside footprint!
        const bestR = bestInteriorRect(part.pts, axis.ang, { margin: 1.0, maxU: 28, maxV: 18 });
        if (bestR && bestR.lenU >= 4.5 && bestR.lenV >= 4.0) {
          const aw = bestR.lenU * 0.84, ad = bestR.lenV * 0.84;
          const aticoRect = rotRect(bestR.cx, bestR.cy, aw, ad, bestR.ang);
          prism(theme.aticoMat ?? PAL.stuccoIvory, aticoRect, top, top + aticoH, { roof: PAL.deckGravel });
          // Crown frame overhang + elevator core
          const crownRect = rotRect(bestR.cx, bestR.cy, aw + 0.9, ad + 0.9, bestR.ang);
          prism(bandMat, crownRect, top + aticoH - 0.35, top + aticoH + 0.25, { roof: PAL.deckLight, bot: bandMat });
          if (isHighRise && aw >= 6 && ad >= 5) {
            roofScreen(PAL.steelMed, bandMat, bestR.cx, bestR.cy, min(7.5, aw * 0.55), min(5.2, ad * 0.55), bestR.ang, top + aticoH + 0.25, top + aticoH + 2.35);
          }
        }
      }
    }
  }
}

// ── Per-Landmark Architectural Dispatch (All 32 Named Santander Landmarks) ───────────────────────
function buildLandmark(key, m, level) {
  const ctx = makeCtx();

  switch (key) {
    // ── Historic Railway, Bus & Maritime Transit Depots ──
    case "towers_transit_01": // Depósito y taller de material motor (13.5 m, 4v)
      buildRailwayShed(ctx, m, key, level, { ochre: false, bayPitch: 6.4 });
      break;
    case "towers_transit_15": // Talleres de material remolcado (14 m, 5v)
      buildRailwayShed(ctx, m, key, level, { ochre: true, sawtooth: true, bayPitch: 6.8 });
      break;
    case "towers_transit_16": // Talleres de material remolcado Santander (12.5 m, 4v, skirt=-13.73)
      buildRailwayShed(ctx, m, key, level, { ochre: false, bayPitch: 6.6 });
      break;
    case "towers_transit_06": // Talleres de Renfe (15v complex, raw top=4 -> 9.2 m)
      buildRailwayShed(ctx, m, key, level, { forceHeight: 9.2, ochre: false, bayPitch: 8.5, complexWings: true });
      break;
    case "towers_transit_05": // Estación de Servicio Valdecilla (8 m, 4v + bold forecourt canopy)
      buildGasStation(ctx, m, level);
      break;
    case "towers_transit_04": // ALSA (8v U-hall, raw top=4 -> 8.6 m)
      buildTransitTerminal(ctx, m, key, level, {
        forceHeight: 8.6,
        wallMat: PAL.concreteLight,
        ribMat: PAL.steelMed,
        fasciaMat: PAL.alsaBlue,
        accentMat: PAL.steelSilver,
        officeOnRoad: true,
        ribStep: 9.5,
        doorSpacing: 18,
      });
      break;
    case "towers_transit_02": // Terminal Ro-Ro CantabriaSil (6v 239x69m, raw top=4 -> 9.2 m)
      buildTransitTerminal(ctx, m, key, level, {
        forceHeight: 9.2,
        wallMat: PAL.steelSilver,
        ribMat: PAL.portSlate,
        fasciaMat: PAL.portSlate,
        accentMat: PAL.steelWhite,
        tripleRoof: true,
        ribStep: 14.5,
        doorSpacing: 28,
      });
      break;
    case "towers_transit_14": // Nave R06 (12v 246x14m port warehouse, 13.5 m)
      buildTransitTerminal(ctx, m, key, level, {
        wallMat: PAL.concreteLight,
        ribMat: PAL.steelMed,
        fasciaMat: PAL.portSlate,
        accentMat: PAL.steelLight,
        longDockShed: true,
        ribStep: 13.5,
        doorSpacing: 26,
      });
      break;

    // ── Major Commercial & Civic Anchors ──
    case "towers_transit_22": // Centro Comercial El Corte Inglés Santander (44,328 m², 4 parts, skirt=-14.97)
      buildRegionalMall(ctx, m, key, level, true);
      break;
    case "towers_transit_12": // Bahía Real (11,290 m², 24v)
      buildRegionalMall(ctx, m, key, level, false);
      break;
    case "towers_transit_07": // El Diario Montañés (4v 63x33m, raw top=4 -> 11.5 m)
      buildCivicAnchor(ctx, m, key, level, {
        forceHeight: 11.5,
        stoneMat: PAL.sandstone,
        pierMat: PAL.limestone,
        trimMat: PAL.steelDark,
        accentMat: PAL.steelLight,
        briseSoleil: true,
        skylight: true,
        bayPitch: 5.2,
      });
      break;
    case "towers_transit_17": // Oficina integral de la Seguridad Social (4v 75x20m, raw top=7.5 -> 10.8 m)
      buildCivicAnchor(ctx, m, key, level, {
        forceHeight: 10.8,
        stoneMat: PAL.limestone,
        pierMat: PAL.sandstoneLight,
        trimMat: PAL.bronzeDark,
        accentMat: PAL.bronzeMed,
        skylight: true,
        bayPitch: 4.8,
      });
      break;
    case "towers_transit_13": // Unidad de reparto número 2 de Correos (4v 67x12m, 20.5 m)
      buildCivicAnchor(ctx, m, key, level, {
        stoneMat: PAL.sandstoneWarm,
        pierMat: PAL.limestone,
        trimMat: PAL.steelDark,
        accentMat: PAL.concreteLight,
        accentBand: PAL.correosGold,
        bayPitch: 5.0,
      });
      break;
    case "towers_transit_03": // Parque empresarial Real de Piasca (12v, 11 m)
      buildCivicAnchor(ctx, m, key, level, {
        stoneMat: PAL.limestone,
        pierMat: PAL.concreteLight,
        trimMat: PAL.portSlate,
        accentMat: PAL.steelLight,
        briseSoleil: true,
        bayPitch: 4.2,
      });
      break;

    // ── Tall Named Santander Skyline Towers (31 m – 45 m) ──
    case "towers_transit_29": // micampus Santander (45 m, 5 parts)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.limestone,
        pier: PAL.brickTerracotta,
        band: PAL.concreteLight,
        plinth: PAL.graniteDark,
        aticoMat: PAL.steelWhite,
        awning: PAL.awningNavy,
        deepFins: true,
        strongBands: true,
        noMiradores: true,
      });
      break;
    case "towers_transit_21": // Edificio Los Cántabros (45 m, 14v pinwheel tower)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.brickRed,
        pier: PAL.brickTerracotta,
        band: PAL.concreteLight,
        plinth: PAL.graniteDark,
        aticoMat: PAL.stuccoIvory,
        awning: PAL.awningBurgundy,
        strongBands: true,
      });
      break;
    case "towers_transit_19": // Edificio Brañavieja (45 m, 17v twin pinwheel tower)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.brickOchre,
        pier: PAL.sandstoneWarm,
        band: PAL.limestone,
        plinth: PAL.graniteMed,
        aticoMat: PAL.stuccoIvory,
        awning: PAL.awningGreen,
        strongBands: true,
      });
      break;
    case "towers_transit_24": // Edificio Los Brezos (41.5 m, 18v tower)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.sandstone,
        pier: PAL.brickRed,
        band: PAL.concreteLight,
        plinth: PAL.graniteDark,
        aticoMat: PAL.stuccoIvory,
        awning: PAL.awningNavy,
        strongBands: true,
      });
      break;
    case "towers_transit_10": // Edificio Gorostegui (31 m, 16v coastal/bay tower)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.stuccoIvory,
        pier: PAL.limestoneWarm,
        band: PAL.concreteLight,
        plinth: PAL.graniteMed,
        aticoMat: PAL.miradorWhite,
        awning: PAL.awningNavy,
        strongBands: true,
      });
      break;
    case "towers_transit_25": // Edificio Bolado (31 m, 33v urban tower)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.brickRed,
        pier: PAL.sandstone,
        band: PAL.concreteLight,
        plinth: PAL.graniteDark,
        aticoMat: PAL.stuccoIvory,
        awning: PAL.awningRust,
        strongBands: true,
      });
      break;

    // ── Mid-High & Named Residenciales (11 m – 24.5 m) ──
    case "towers_transit_27": // Residencial Las Llamas (24.5 m, 7 stepped parts)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.sandstoneLight,
        upperAccent: PAL.brickOchre,
        pier: PAL.limestoneWarm,
        band: PAL.concreteLight,
        plinth: PAL.graniteMed,
        aticoMat: PAL.stuccoIvory,
        awning: PAL.awningGreen,
        steppedCrownBrick: true,
        strongBands: true,
      });
      break;
    case "towers_transit_11": // Edificio Azaleas (22 m, 4v)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.brickSalmon,
        pier: PAL.sandstone,
        band: PAL.concreteLight,
        plinth: PAL.graniteDark,
        aticoMat: PAL.stuccoIvory,
        awning: PAL.awningGreen,
        strongBands: true,
      });
      break;
    case "towers_transit_26": // Edificio Rodas (21 m, 2 parts)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.sandstone,
        pier: PAL.limestone,
        band: PAL.concreteLight,
        plinth: PAL.graniteMed,
        aticoMat: PAL.stuccoIvory,
        awning: PAL.awningNavy,
        strongBands: true,
      });
      break;
    case "towers_transit_18": // Edificio Ensenada (17.5 m, 4v)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.brickTerracotta,
        pier: PAL.sandstoneLight,
        band: PAL.concreteLight,
        plinth: PAL.graniteMed,
        awning: PAL.awningRust,
        hipRoof: true,
        roofMat: PAL.tileMain,
        strongBands: true,
      });
      break;
    case "towers_transit_20": // Edificio Campoo (17.5 m, 24v)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.brickOchre,
        pier: PAL.sandstone,
        band: PAL.concreteLight,
        plinth: PAL.graniteMed,
        aticoMat: PAL.stuccoIvory,
        awning: PAL.awningBurgundy,
        strongBands: true,
      });
      break;
    case "towers_transit_28": // Centro Residencial Virgen del Faro (17.5 m, 7 stepped parts)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.stuccoIvory,
        upperAccent: PAL.sandstoneWarm,
        pier: PAL.limestoneWarm,
        band: PAL.concreteLight,
        plinth: PAL.graniteDark,
        aticoMat: PAL.miradorWhite,
        awning: PAL.awningNavy,
        strongBands: true,
      });
      break;
    case "towers_transit_08": // Edificio Europa (11 m, 13v)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.sandstone,
        pier: PAL.quoinStone,
        band: PAL.limestone,
        plinth: PAL.graniteMed,
        awning: PAL.awningNavy,
        strongBands: true,
      });
      break;
    case "towers_transit_09": // Edificio Lagunilla (11 m, 7v)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.brickRed,
        pier: PAL.sandstone,
        band: PAL.concreteLight,
        plinth: PAL.graniteMed,
        awning: PAL.awningGreen,
        strongBands: true,
      });
      break;
    case "towers_transit_23": // Edificio San Luis (11 m, 4v)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.limestone,
        pier: PAL.sandstoneWarm,
        band: PAL.concreteLight,
        plinth: PAL.graniteMed,
        awning: PAL.awningBurgundy,
        hipRoof: true,
        roofMat: PAL.tileWarm,
        strongBands: true,
      });
      break;
    case "towers_transit_30": // Residencial Tolteca. Bloque I (17.5 m, 7 parts)
    case "towers_transit_31": // Residencial Tolteca. Bloque III (17.5 m, 7 parts)
    case "towers_transit_32": // Residencial Tolteca. Bloque II (17.5 m, 10 parts)
      buildResidentialTower(ctx, m, key, level, {
        wall: PAL.limestone,
        upperAccent: PAL.brickOchre,
        pier: PAL.sandstoneWarm,
        band: PAL.concreteLight,
        plinth: PAL.graniteMed,
        aticoMat: PAL.stuccoIvory,
        awning: PAL.awningGreen,
        steppedCrownBrick: true,
        strongBands: true,
      });
      break;

    default:
      buildResidentialTower(ctx, m, key, level, {
        wall: pick([PAL.sandstone, PAL.brickRed, PAL.limestone], key),
        pier: PAL.sandstoneLight,
        band: PAL.concreteLight,
        plinth: PAL.graniteMed,
        awning: PAL.awningNavy,
        strongBands: true,
      });
      break;
  }

  return ctx;
}

// ── Adaptive Triangle Budget & GLB Export ────────────────────────────────────────────────────────
const m = MAP[which];
// Keep very large malls crisp so lightShape stays well under 200 KB!
const maxTris = (which === "towers_transit_22" || which === "towers_transit_12") ? 3300 : 3750;

let chosen = null;
for (let level = 0; level <= 4; level++) {
  const ctx = buildLandmark(which, m, level);
  chosen = ctx;
  if (ctx.triCount() <= maxTris) break;
}

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, glb(chosen.s));
