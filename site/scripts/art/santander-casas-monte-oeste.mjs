// 55 ultra-detailed Cantabrian houses & traditional neighborhood homes across:
// Monte, San Pedro del Mar, Corbanera, La Torre, Barrio Camino, General Dávila Norte,
// Prado San Roque, Cazoña, Albericia & Peñacastillo (Santander).
//   node site/scripts/art/santander-casas-monte-oeste.mjs <key> <out.glb>
// Footprints, LiDAR skirts & roadEdges from OpenStreetMap / IGN Catastro (santander-casas-monte-oeste.json).
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil, atan2 } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-casas-monte-oeste.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-casas-monte-oeste.mjs <casas_monte_oeste_01..55> <out.glb>");
  process.exit(1);
}

// Triangle budget driver: re-runs this same script with progressively coarser facade rhythm
// (CASAS_LEVEL 0..4) until the model fits ~3,200 tris (< 140 KB). The CLI contract is unchanged.
const MAX_TRIS = 3200;
const trisOf = (buf) => {
  const head = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString());
  return head.accessors.reduce((t, a) => t + a.count / 3, 0);
};
if (process.env.CASAS_LEVEL === undefined) {
  for (let level = 0; level <= 4; level++) {
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), which, file], {
      env: { ...process.env, CASAS_LEVEL: String(level) },
      stdio: "inherit",
    });
    if (trisOf(readFileSync(file)) <= MAX_TRIS) break;
  }
  process.exit(0);
}
const LEVEL = Number(process.env.CASAS_LEVEL) || 0;

const s = shape();
// OpenCities coordinates: east (+x), up (+y), south (+z = -north)
const at = (e, n, y) => [e, y, -n];

// ---------- Deterministic Hash & Palette ----------

const hash = (str, seed = 0) => {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const pick = (arr, t) => arr[min(arr.length - 1, floor(t * arr.length))];

// Every material strictly uses "surface #rrggbb" for OpenCities PBR classification (NEVER bare #hex)
const PAL = {
  // Ashlar stone bases, quoins & cortafuegos
  ashlarWarm:   "ashlar #a89d8b",
  ashlarLight:  "ashlar #bcb3a2",
  ashlarDark:   "ashlar #8f8676",
  ashlarMill:   "ashlar #998f7e",
  quoinStone:   "ashlar #d4cab6",
  cortafuegos:  "ashlar #c4b9a5",

  // Molded sandstone / limestone trims, sills, lintels, cornices
  sandstone:    "stone #e2d8c5",
  sandstoneWarm:"stone #d6c3a4",
  limestone:    "stone #eae3d5",
  trimWhite:    "stone #f4f1ea",

  // Authentic Cantabrian stucco & brick walls
  stuccoWhite:  "stucco #f4efe4",
  stuccoCream:  "stucco #efe5d2",
  stuccoSand:   "stucco #e6dac5",
  stuccoOchre:  "stucco #e2c596",
  stuccoPeach:  "stucco #e2bba0",
  stuccoWarm:   "stucco #e8d7be",
  brickRed:     "brick #b26145",
  brickOchre:   "brick #be8156",
  brickChimney: "brick #9a4c38",

  // Roofs (Cantabrian red clay tile & northern slate)
  tileMain:     "roof #9e5135",
  tileLight:    "roof #b16041",
  tileDark:     "roof #86432c",
  slateDark:    "roof #414953",
  slateMed:     "roof #535c67",

  // Exposed dark timber eaves, solanas, doors & porches
  timberDark:   "wood #4a2d1c",
  timberMed:    "wood #633e26",
  timberWarm:   "wood #7d5133",
  doorWood:     "wood #52311d",

  // Shutters, white miradores & traditional shop awnings
  miradorWhite: "paint #f6f4ee",
  shutterGreen: "paint #2c4c3d",
  shutterNavy:  "paint #24405a",
  shutterBrown: "wood #4f3321",
  shutterOx:    "paint #6c322a",
  awningNavy:   "paint #1e3b5a",
  awningGreen:  "paint #264d40",
  awningRust:   "paint #964533",
  awningCream:  "paint #ede6d6",

  // Wrought iron, bronze shop frames & steel canopies
  wroughtIron:  "metal #282d33",
  bronze:       "metal #3d332a",
  steelDark:    "metal #343b42",
  zinc:         "metal #76808a",

  // Glazing (strictly >= +0.18 m proud of backing surface)
  glassMain:    "glass #345064",
  glassCoastal: "glass #446880",
  glassShop:    "glass #243948",
  glassDormer:  "glass #3d5d73",
};

// ---------- 2D Polygon & Geometry Helpers ----------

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

// Enforce CCW orientation, drop zero-length edges, and merge strictly collinear same-road edges
const normalizePart = (part) => {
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
    if (hypot(nxt[0] - cur[0], nxt[1] - cur[1]) < 0.05) continue;
    if (roadSet.has(i)) cleanRoad.add(cleanPts.length);
    cleanPts.push(cur);
  }
  if (cleanPts.length < 3) return { pts, roadSet };

  // Merge strictly collinear consecutive edges with identical road flag
  const edges = cleanPts.map((a, i) => ({
    a,
    b: cleanPts[(i + 1) % cleanPts.length],
    isRoad: cleanRoad.has(i),
  }));
  let changed = true;
  while (changed && edges.length > 3) {
    changed = false;
    for (let i = 0; i < edges.length; i++) {
      const e1 = edges[i], e2 = edges[(i + 1) % edges.length];
      if (e1.isRoad !== e2.isRoad) continue;
      const dx1 = e1.b[0] - e1.a[0], dy1 = e1.b[1] - e1.a[1], l1 = hypot(dx1, dy1);
      const dx2 = e2.b[0] - e2.a[0], dy2 = e2.b[1] - e2.a[1], l2 = hypot(dx2, dy2);
      if (l1 < 1e-4 || l2 < 1e-4) continue;
      const dp = (dx1 * dx2 + dy1 * dy2) / (l1 * l2);
      const cr = abs(dx1 * dy2 - dy1 * dx2) / (l1 * l2);
      if (dp > 0.998 && cr < 0.025) {
        e1.b = e2.b;
        edges.splice((i + 1) % edges.length, 1);
        changed = true;
        break;
      }
    }
  }
  const outPts = edges.map((e) => e.a);
  const outRoad = new Set();
  edges.forEach((e, i) => { if (e.isRoad) outRoad.add(i); });
  return { pts: outPts, roadSet: outRoad };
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

// Pole of inaccessibility (visual center + inscribed circle radius R)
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

// Dominant OBB axis for roofs, pavilions & chimneys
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
  if (lenV > lenU) return { ang: bestAng + PI / 2, major: lenV, minor: lenU };
  return { ang: bestAng, major: lenU, minor: lenV };
};

// Check whether a polygon is strictly convex with safe corner angles
const isConvexPoly = (pts) => {
  const n = pts.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n], p = pts[i], q = pts[(i + 1) % n];
    const ax = p[0] - prev[0], ay = p[1] - prev[1], la = hypot(ax, ay) || 1;
    const bx = q[0] - p[0], by = q[1] - p[1], lb = hypot(bx, by) || 1;
    const sinA = (ax * by - ay * bx) / (la * lb);
    const cosA = (ax * bx + ay * by) / (la * lb);
    if (sinA < 0.08 || cosA < -0.78) return false;
  }
  return true;
};

// Exact mitered outward polygon offset (returns null if non-convex or spiky)
const offsetConvexPoly = (pts, dist) => {
  const n = pts.length;
  if (!isConvexPoly(pts)) return null;
  const normals = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 0.2) return null;
    normals.push([dy / len, -dx / len]);
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const nPrev = normals[(i - 1 + n) % n];
    const nCurr = normals[i];
    const denom = 1 + nPrev[0] * nCurr[0] + nPrev[1] * nCurr[1];
    if (denom < 0.45) return null;
    const k = dist / denom;
    out.push([pts[i][0] + (nPrev[0] + nCurr[0]) * k, pts[i][1] + (nPrev[1] + nCurr[1]) * k]);
  }
  return area2D(out) > area2D(pts) ? out : null;
};

// Strict validation that an inset roof ring stays inside outer with zero self-intersections
const isValidRoofInset = (outer, inner) => {
  const n = outer.length;
  if (n !== inner.length || n < 3 || n > 48) return false;
  const aOut = area2D(outer), aIn = area2D(inner);
  if (aIn < max(2.0, aOut * 0.04) || aIn >= aOut * 0.96) return false;
  for (let i = 0; i < n; i++) {
    const a = outer[i], b = outer[(i + 1) % n];
    const ex = b[0] - a[0], ey = b[1] - a[1], el = hypot(ex, ey);
    if (el < 0.05) return false;
    // Guarantee BOTH triangles of hip roof slope quad (a,b,tb) & (a,tb,ta) tilt strictly upward (ny > 0)
    const ta = inner[i], tb = inner[(i + 1) % n];
    const c0 = (ex * (ta[1] - a[1]) - ey * (ta[0] - a[0])) / el;
    const c1 = (ex * (tb[1] - a[1]) - ey * (tb[0] - a[0])) / el;
    if (c0 < 0.02 || c1 < 0.02) return false;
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

// Verify that an oriented 2D rectangle lies strictly inside polygon `poly`
const rectInsidePoly = (cx, cy, w, l, ang, poly, margin = 0.22) => {
  const ca = cos(ang), sa = sin(ang), hw = w / 2, hl = l / 2;
  const corners = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([u, v]) => [
    cx + u * ca - v * sa,
    cy + u * sa + v * ca,
  ]);
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    if (!pointInPoly(a, poly)) return false;
    if (distToPolyEdges(a[0], a[1], poly) < margin) return false;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!pointInPoly(mid, poly)) return false;
    for (let j = 0; j < poly.length; j++) {
      if (segIntersect(a, b, poly[j], poly[(j + 1) % poly.length])) return false;
    }
  }
  return corners;
};

// ---------- 3D Solid Primitives (Verified Outward Normals, Zero Z-Fighting) ----------

const lid = (m, out, y) => {
  if (out.length < 3) return;
  const o = area2D(out) < 0 ? [...out].reverse() : out;
  const tris = ShapeUtils.triangulateShape(o.map(([a, b]) => new Vector2(a, b)), []);
  for (const f of tris) {
    const p = f.map((i) => o[i]);
    const a = area2D(p);
    if (abs(a) < 1e-4) continue;
    const tri = a < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

// Culled exterior walls: skips fully buried internal seams between touching parts!
const culledWalls = (m, edges, y0, y1) => {
  for (const e of edges) {
    if (e.len < 0.03) continue;
    const startY = e.fullCullH > 0 ? max(y0, e.fullCullH) : y0;
    if (y1 - startY < 0.02) continue;
    s.quad(m, at(...e.p, startY), at(...e.q, startY), at(...e.q, y1), at(...e.p, y1));
  }
};

// Watertight 3D box extruded outward along CCW edge (p -> q)
// t0..t1 along edge (m); d0..d1 outward along CCW normal; y0..y1 vertical elevation
const edgeBox = (m, p, q, t0, t1, d0, d1, y0, y1, { back = false } = {}) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.05 || t1 - t0 < 0.03 || d1 - d0 < 0.02 || y1 - y0 < 0.02) return;
  const ux = dx / len, uy = dy / len;
  const nx = dy / len, ny = -dx / len;
  const b0 = [p[0] + ux * t0 + nx * d0, p[1] + uy * t0 + ny * d0];
  const b1 = [p[0] + ux * t1 + nx * d0, p[1] + uy * t1 + ny * d0];
  const f0 = [p[0] + ux * t0 + nx * d1, p[1] + uy * t0 + ny * d1];
  const f1 = [p[0] + ux * t1 + nx * d1, p[1] + uy * t1 + ny * d1];
  // Front (+n)
  s.quad(m, at(...f0, y0), at(...f1, y0), at(...f1, y1), at(...f0, y1));
  // Top (+Y)
  s.quad(m, at(...b0, y1), at(...f0, y1), at(...f1, y1), at(...b1, y1));
  // Bottom (-Y)
  s.quad(m, at(...b0, y0), at(...b1, y0), at(...f1, y0), at(...f0, y0));
  // Start cap (-u)
  s.quad(m, at(...b0, y0), at(...f0, y0), at(...f0, y1), at(...b0, y1));
  // End cap (+u)
  s.quad(m, at(...f1, y0), at(...b1, y0), at(...b1, y1), at(...f1, y1));
  // Back (-n) when detached from wall
  if (back) s.quad(m, at(...b1, y0), at(...b0, y0), at(...b0, y1), at(...b1, y1));
};

// Outward-facing single quad (ONLY for glass strictly >= +0.18 m off backing surface!)
const edgeQuad = (m, p, q, t0, t1, d, y0, y1) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.05 || t1 - t0 < 0.05 || y1 - y0 < 0.05) return;
  const ux = dx / len, uy = dy / len, nx = (dy / len) * d, ny = (-dx / len) * d;
  const a0 = [p[0] + ux * t0 + nx, p[1] + uy * t0 + ny];
  const a1 = [p[0] + ux * t1 + nx, p[1] + uy * t1 + ny];
  s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
};

// Watertight 3D sloped canopy / shop awning (top slope, flat soffit underside, side cheeks, front valance)
const edgeAwning = (m, valanceMat, p, q, t0, t1, yTop, yBot, dIn, dOut, valanceH = 0.22) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.1 || t1 - t0 < 0.4) return;
  const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
  const b0 = [p[0] + ux * t0 + nx * dIn, p[1] + uy * t0 + ny * dIn];
  const b1 = [p[0] + ux * t1 + nx * dIn, p[1] + uy * t1 + ny * dIn];
  const f0 = [p[0] + ux * t0 + nx * dOut, p[1] + uy * t0 + ny * dOut];
  const f1 = [p[0] + ux * t1 + nx * dOut, p[1] + uy * t1 + ny * dOut];
  // Top slope (+up/+n)
  s.quad(m, at(...b0, yTop), at(...f0, yBot), at(...f1, yBot), at(...b1, yTop));
  // Underside soffit (-up)
  s.quad(m, at(...b0, yBot), at(...b1, yBot), at(...f1, yBot), at(...f0, yBot));
  // Closed triangular side cheeks (-u and +u)
  s.tri(m, at(...b0, yBot), at(...f0, yBot), at(...b0, yTop));
  s.tri(m, at(...f1, yBot), at(...b1, yBot), at(...b1, yTop));
  // Thickened front valance lip
  if (valanceH > 0.03) {
    edgeBox(valanceMat, p, q, t0, t1, dOut - 0.07, dOut, yBot - valanceH, yBot, { back: true });
  }
};

// Oriented 3D box in world (e, n) plane
const worldBox = (m, cx, cy, w, l, ang, y0, y1, { roof = m, capTop = true } = {}) => {
  const ca = cos(ang), sa = sin(ang), hw = w / 2, hl = l / 2;
  const pts = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([u, v]) => [
    cx + u * ca - v * sa,
    cy + u * sa + v * ca,
  ]);
  for (let i = 0; i < 4; i++) {
    const p = pts[i], q = pts[(i + 1) % 4];
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  }
  if (capTop) lid(roof, pts, y1);
  return pts;
};

// Turned cylinder/prism/spire (verified CCW)
const turned = (m, e, n, list, sides = 8, { turn = 0 } = {}) =>
  s.skin(
    m,
    list.map(([y, r]) =>
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02);
        return at(e + q * cos(a), n + q * sin(a), y);
      })
    ),
    { cap: true, base: true }
  );

// ---------- Multi-Part Visibility, Occlusion & Seam Culling ----------

const m = MAP[which];
const [lat, lon] = m.at.split(",").map(Number);

const parts = m.parts.map((raw, idx) => {
  const norm = normalizePart(raw);
  const clampedTop = min(28.0, max(6.5, raw.top));
  const pole = findPole(norm.pts);
  const axis = principalAxis(norm.pts);
  const area = area2D(norm.pts);
  const perim = perimeter2D(norm.pts);
  const compactness = (4 * PI * area) / max(1, perim * perim);
  return { ...norm, idx, rawTop: raw.top, clampedTop, pole, axis, area, perim, compactness };
});

// Check if an interval [t0, t1] along edge at elevation yBottom is occluded by another building part
const isIntervalOccluded = (edge, t0, t1, yBottom) => {
  if (parts.length <= 1) return false;
  const { p, q, len, nx, ny, partIdx } = edge;
  const ux = (q[0] - p[0]) / max(1e-4, len), uy = (q[1] - p[1]) / max(1e-4, len);
  for (const t of [t0 + 0.15, (t0 + t1) / 2, t1 - 0.15]) {
    const tc = max(0.05, min(len - 0.05, t));
    const px = p[0] + ux * tc + nx * 0.48;
    const py = p[1] + uy * tc + ny * 0.48;
    for (let j = 0; j < parts.length; j++) {
      if (j === partIdx) continue;
      if (parts[j].clampedTop > yBottom + 0.25 && pointInPoly([px, py], parts[j].pts)) {
        return true;
      }
    }
  }
  return false;
};

const buildPartEdges = (part, partIdx) => {
  const { pts, roadSet } = part;
  const n = pts.length;
  const edges = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const prev = pts[(i - 1 + n) % n], next = pts[(i + 2) % n];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    const nx = len > 1e-4 ? dy / len : 0, ny = len > 1e-4 ? -dx / len : 0;

    const cStart = (p[0] - prev[0]) * dy - (p[1] - prev[1]) * dx;
    const cEnd = dx * (next[1] - q[1]) - dy * (next[0] - q[0]);
    const lPrev = hypot(p[0] - prev[0], p[1] - prev[1]) || 1;
    const lNext = hypot(next[0] - q[0], next[1] - q[1]) || 1;
    const sinStart = len > 1e-4 ? cStart / (lPrev * len) : 0;
    const sinEnd = len > 1e-4 ? cEnd / (len * lNext) : 0;

    // 5-sample probe at +0.20 m outside edge:
    // - fullCullH: minimum adjacent height if ALL 5 probes are covered (safe to cull internal wall seam!)
    // - adjH: minimum adjacent height if >= 3 probes are covered (skip perimeter bands/details)
    let fullCullH = 0, adjH = 0;
    if (parts.length > 1 && len >= 0.2) {
      let covered = 0, minCover = Infinity;
      const samples = [0.08, 0.28, 0.50, 0.72, 0.92];
      for (const f of samples) {
        const px = mix(p[0], q[0], f) + nx * 0.20;
        const py = mix(p[1], q[1], f) + ny * 0.20;
        let hitH = 0;
        for (let j = 0; j < parts.length; j++) {
          if (j === partIdx) continue;
          if (pointInPoly([px, py], parts[j].pts)) {
            hitH = max(hitH, parts[j].clampedTop);
          }
        }
        if (hitH > 0) {
          covered++;
          if (hitH < minCover) minCover = hitH;
        }
      }
      if (covered === samples.length) fullCullH = minCover;
      if (covered >= 3) adjH = minCover;
    }

    edges.push({
      i, partIdx, p, q, dx, dy, len, nx, ny,
      isRoad: roadSet.has(i),
      fullCullH,
      adjH,
      convexStart: sinStart > 0.35,
      convexEnd: sinEnd > 0.35,
      sinStart,
      sinEnd,
    });
  }
  return edges;
};

for (let i = 0; i < parts.length; i++) {
  parts[i].edges = buildPartEdges(parts[i], i);
}

// ---------- Complexity Budget (Target: ~800–3,200 tris, < 140 KB per .glb) ----------

const totalVerts = parts.reduce((t, p) => t + p.pts.length, 0);
const totalExposedPerim = parts.reduce(
  (t, p) => t + p.edges.reduce((acc, e) => acc + (e.adjH < p.clampedTop - 0.3 ? e.len : 0), 0),
  0
);
const maxClampedTop = parts.reduce((t, p) => max(t, p.clampedTop), 6.5);
const facadeArea = totalExposedPerim * maxClampedTop;
const isVeryComplex = LEVEL >= 3 || totalVerts > 34 || facadeArea > 1850 || totalExposedPerim > 135;
const isComplex = isVeryComplex || LEVEL >= 1 || totalVerts > 18 || facadeArea > 1100 || totalExposedPerim > 98;
const isCompact = totalExposedPerim <= 74 && maxClampedTop <= 8.0;

const spacingScale = (
  facadeArea > 2100 ? 1.58 :
  isVeryComplex ? 1.38 :
  facadeArea > 1300 ? 1.24 :
  isComplex ? 1.14 :
  isCompact ? 0.88 : 0.98
) * (1 + 0.20 * LEVEL);

const minBandEdge = isVeryComplex ? 2.2 : isComplex ? 1.35 : 0.75;
const minDetailEdge = isVeryComplex ? 3.8 : isComplex ? 2.9 : 2.2;

// ---------- Authentic Cantabrian House Archetype & Style Selection ----------

const r0 = hash(m.id, 11);
const r1 = hash(m.id, 29);
const r2 = hash(m.id, 53);
const r3 = hash(m.id, 97);

const nm = m.name;
const isWorkshop = /Talleres|Taller\b|Autoluz|Revalora|Carrocerías|Gimnasio|Saiper|Fremap|Jardinería|Burger King/i.test(nm);
const isMolino = /Molino de Aldama/i.test(nm);
const isMolinuco = /Molinuco/i.test(nm);
const isLasOlas = /Las Olas/i.test(nm);
const isQuinta = /Quinta Jonají/i.test(nm);
const isAteca = /Fernando Ateca/i.test(nm);
const isConsultorio = /Consultorio/i.test(nm);
const isSalesas = /Salesas/i.test(nm);
const isMonteVillageZone = lat >= 43.4670 || (lat >= 43.464 && lon < -3.834 && !isWorkshop);

// Choose one of the 4 authentic Cantabrian house archetypes:
//   "casona"   — Casona Cántabra de Monte / San Pedro / Corbanera / La Torre
//   "barrio"   — Casa Tradicional de Barrio (Prado San Roque / General Dávila / Cazoña / Albericia)
//   "chalet"   — Chalet Unifamiliar / Pareado con Porche
//   "workshop" — Local Neighborhood Workshops / Commercial Corner Houses
const archetype = (() => {
  if (isWorkshop) return "workshop";
  if (isMolino || isMolinuco || isLasOlas || isAteca || isConsultorio) return "casona";
  if (isQuinta) return "chalet";
  if (m.maxH >= 11) {
    // Tall Monte/San Pedro homes (38, 47) are grand 3-story Casonas Cántabras; urban 3-4 story homes are Casas de Barrio
    if (lat >= 43.4730) return "casona";
    return "barrio";
  }
  // Low-rise (7.5 m) homes: rich village blend of Casonas Cántabras & Chalets con Porche
  if (isMonteVillageZone) return r0 < 0.56 ? "casona" : "chalet";
  return r0 < 0.42 ? "casona" : "chalet";
})();

const style = (() => {
  if (archetype === "workshop") {
    const isCivicShop = /Fremap|Gimnasio|Jardinería|Burger King/i.test(nm);
    const isGarden = /Jardinería/i.test(nm);
    const isBK = /Burger King/i.test(nm);
    return {
      archetype,
      sub: isCivicShop ? "commercial" : "workshop",
      plinth: pick([PAL.ashlarDark, PAL.ashlarWarm], r1),
      wall: isBK ? PAL.brickRed : isGarden ? PAL.stuccoCream : (r0 < 0.52 ? PAL.brickRed : r0 < 0.78 ? PAL.stuccoSand : PAL.brickOchre),
      trim: PAL.sandstone,
      quoin: PAL.quoinStone,
      roof: isCivicShop && r2 < 0.45 ? PAL.slateDark : pick([PAL.tileMain, PAL.tileDark, PAL.slateMed], r2),
      eave: PAL.steelDark,
      canopy: isGarden ? PAL.awningGreen : isBK ? PAL.awningRust : pick([PAL.steelDark, PAL.awningNavy, PAL.bronze], r3),
      awning: isGarden ? PAL.awningGreen : isBK ? PAL.awningRust : PAL.awningNavy,
      awningAlt: PAL.awningCream,
      shutter: PAL.shutterBrown,
      glass: PAL.glassShop,
      upperGlass: PAL.glassMain,
    };
  }
  if (archetype === "casona") {
    const wall = isMolino
      ? PAL.ashlarMill
      : isAteca
      ? PAL.stuccoCream
      : isConsultorio
      ? PAL.stuccoWhite
      : isMolinuco
      ? PAL.stuccoOchre
      : pick([PAL.stuccoWhite, PAL.stuccoCream, PAL.stuccoOchre, PAL.stuccoSand, PAL.stuccoWarm], r0);
    const shutter = isLasOlas || isMolinuco
      ? PAL.shutterNavy
      : isAteca || isConsultorio
      ? PAL.shutterGreen
      : pick([PAL.shutterGreen, PAL.shutterBrown, PAL.shutterNavy, PAL.shutterOx], r1);
    return {
      archetype,
      sub: isMolino ? "molino" : isAteca ? "civic" : isConsultorio ? "clinic" : isMolinuco || isLasOlas ? "coastal_inn" : "casona",
      plinth: isMolino ? PAL.ashlarDark : pick([PAL.ashlarWarm, PAL.ashlarLight, PAL.ashlarDark], r1),
      wall,
      trim: pick([PAL.sandstone, PAL.sandstoneWarm, PAL.limestone], r2),
      quoin: PAL.quoinStone,
      cortafuegos: PAL.cortafuegos,
      roof: pick([PAL.tileMain, PAL.tileLight, PAL.tileDark], r2),
      eave: r1 < 0.68 ? PAL.timberDark : PAL.timberMed,
      shutter,
      awning: isMolinuco || isLasOlas ? PAL.awningNavy : pick([PAL.awningGreen, PAL.awningRust, PAL.awningNavy], r3),
      awningAlt: PAL.awningCream,
      glass: isLasOlas || isMolinuco ? PAL.glassCoastal : PAL.glassMain,
      hasCommercialGround: isMolinuco || isLasOlas,
      hasPorch: isAteca || isConsultorio,
    };
  }
  if (archetype === "chalet") {
    const isSlate = !isQuinta && r2 < 0.36;
    return {
      archetype,
      sub: isQuinta ? "quinta" : "chalet",
      plinth: pick([PAL.ashlarLight, PAL.ashlarWarm], r1),
      wall: isQuinta ? PAL.stuccoCream : pick([PAL.stuccoWhite, PAL.stuccoCream, PAL.stuccoOchre, PAL.stuccoPeach, PAL.stuccoSand], r0),
      trim: PAL.limestone,
      quoin: PAL.quoinStone,
      roof: isSlate ? pick([PAL.slateDark, PAL.slateMed], r3) : pick([PAL.tileMain, PAL.tileLight, PAL.tileDark], r3),
      eave: isSlate ? PAL.trimWhite : PAL.timberDark,
      shutter: pick([PAL.shutterGreen, PAL.shutterNavy, PAL.shutterBrown], r1),
      canopyRoof: isSlate ? PAL.slateDark : PAL.tileMain,
      porchCol: isSlate ? PAL.limestone : PAL.timberDark,
      glass: PAL.glassCoastal,
    };
  }
  // Archetype 2: Casa Tradicional de Barrio (Prado San Roque / General Dávila / Cazoña / Albericia)
  const useBrick = !isSalesas && r0 >= 0.72;
  const wall = isSalesas
    ? PAL.stuccoSand
    : useBrick
    ? (r1 < 0.58 ? PAL.brickRed : PAL.brickOchre)
    : pick([PAL.stuccoCream, PAL.stuccoPeach, PAL.stuccoOchre, PAL.stuccoSand, PAL.stuccoWhite], r0 / 0.72);
  return {
    archetype,
    sub: useBrick ? "brick_barrio" : "stucco_barrio",
    plinth: pick([PAL.ashlarWarm, PAL.ashlarLight, PAL.ashlarDark], r1),
    wall,
    trim: useBrick ? PAL.limestone : pick([PAL.sandstone, PAL.limestone, PAL.trimWhite], r2),
    quoin: PAL.quoinStone,
    roof: pick([PAL.tileMain, PAL.tileLight, PAL.tileDark], r2),
    eave: PAL.limestone,
    shutter: pick([PAL.shutterBrown, PAL.shutterGreen, PAL.shutterNavy], r1),
    awning: pick([PAL.awningNavy, PAL.awningGreen, PAL.awningRust], r3),
    awningAlt: PAL.awningCream,
    glass: r1 < 0.5 ? PAL.glassMain : PAL.glassCoastal,
    railMetal: PAL.wroughtIron,
    mirador: PAL.miradorWhite,
  };
})();

// ---------- Reusable Architectural Trim & Facade Components ----------

// 3D protruding cornice / belt course / timber eave along exposed exterior edges
const perimeterBand = (mat, edges, y0, y1, d, { minLen = minBandEdge, skipEndExt = false } = {}) => {
  for (const e of edges) {
    if (e.len < minLen) continue;
    if (e.adjH >= y1 - 0.15) continue;
    const ext0 = !skipEndExt && e.convexStart ? min(d * 0.55, 0.22) : 0;
    const ext1 = !skipEndExt && e.convexEnd ? min(d * 0.55, 0.22) : 0;
    edgeBox(mat, e.p, e.q, -ext0, e.len + ext1, 0, d, y0, y1);
  }
};

// Cantabrian alternating 3D ashlar corner stone quoins (+0.22 m to +0.24 m)
const addCornerQuoins = (part, plinthH, topY, maxCorners = 6) => {
  if (isVeryComplex && archetype === "barrio") return;
  const edges = part.edges;
  const n = edges.length;
  let added = 0;
  for (let i = 0; i < n && added < maxCorners; i++) {
    const ePrev = edges[(i - 1 + n) % n];
    const eCurr = edges[i];
    if (!eCurr.convexStart || eCurr.sinStart < 0.50) continue;
    if (ePrev.len < 2.1 || eCurr.len < 2.1) continue;
    if (ePrev.adjH >= topY - 0.5 || eCurr.adjH >= topY - 0.5) continue;
    if (!ePrev.isRoad && !eCurr.isRoad && added >= 4) continue;
    added++;
    const yStart = max(plinthH + 0.22, max(ePrev.adjH, eCurr.adjH) + 0.35);
    const blockH = topY <= 8.5 ? 0.58 : 0.68;
    const stepH = topY <= 8.5 ? 1.16 : (isComplex ? 1.80 : 1.44);
    let idx = 0;
    for (let y = yStart; y + blockH <= topY - 0.48; y += stepH, idx++) {
      const longSide = idx % 2 === 0;
      const wA = longSide ? 0.58 : 0.36;
      const wB = longSide ? 0.36 : 0.58;
      edgeBox(style.quoin, ePrev.p, ePrev.q, ePrev.len - wA, ePrev.len + 0.12, 0, 0.23, y, y + blockH);
      edgeBox(style.quoin, eCurr.p, eCurr.q, -0.12, wB, 0, 0.23, y, y + blockH);
    }
  }
};

// Framed Cantabrian window: glass strictly at +0.18 m, stone sill (+0.24 m), lintel (+0.24 m), optional 3D shutters (+0.21 m)
const addFramedWindow = (edge, centerT, y0, w, h, { shutters = false, lintel = true, sill = true } = {}) => {
  const { p, q } = edge;
  const y1 = y0 + h;
  const t0 = centerT - w / 2, t1 = centerT + w / 2;
  if (isIntervalOccluded(edge, t0 - 0.3, t1 + 0.3, y0)) return;
  // Glazing at +0.18 m
  edgeQuad(style.glass, p, q, t0, t1, 0.18, y0, y1);
  // Stone sill strictly below glass [y0 - 0.15, y0] (+0.24 m)
  if (sill) {
    edgeBox(style.trim, p, q, t0 - 0.11, t1 + 0.11, 0, 0.24, y0 - 0.15, y0);
  }
  // Stone lintel strictly above glass [y1, y1 + 0.17] (+0.24 m)
  if (lintel) {
    edgeBox(style.trim, p, q, t0 - 0.11, t1 + 0.11, 0, 0.24, y1, y1 + 0.17);
  }
  // Flanking open wooden shutters strictly outside [t0, t1] (zero overlap with glass!)
  if (shutters) {
    const shW = min(0.36, w * 0.30);
    if (t0 - shW - 0.05 > 0.15 && t1 + shW + 0.05 < edge.len - 0.15) {
      edgeBox(style.shutter, p, q, t0 - shW - 0.04, t0 - 0.04, 0, 0.21, y0, y1);
      edgeBox(style.shutter, p, q, t1 + 0.04, t1 + shW + 0.04, 0, 0.21, y0, y1);
    }
  }
};

// Traditional Cantabrian wooden *solana* balcony (+0.78 m deep) with dark timber posts, railing & side stone *cortafuegos* walls!
const addCantabrianSolana = (edge, floorYs, topY) => {
  const { p, q, len, adjH } = edge;
  if (len < 3.5 || floorYs.length === 0) return;

  const depth = 0.78;
  const railH = 0.98;
  const margin = len > 8.5 ? 1.15 : 0.60;
  const segCount = len >= 17 ? 2 : 1;
  const segSpan = (len - margin * 2) / segCount;

  for (let sIdx = 0; sIdx < segCount; sIdx++) {
    const segStart = margin + sIdx * segSpan;
    const solW = min(len < 9.5 ? len - margin * 2 - 0.4 : 7.4, segSpan * 0.64);
    const c = segStart + segSpan / 2;
    const t0 = c - solW / 2, t1 = c + solW / 2;
    if (t1 - t0 < 2.2) continue;
    if (isIntervalOccluded(edge, t0 - 0.4, t1 + 0.4, floorYs[0])) continue;

    // Continuous side stone *cortafuegos* firebreak wing walls framing both ends of the solana (+0.82 m deep!)
    const firstFy = floorYs.find((fy) => fy > adjH + 0.35 && fy + 2.0 <= topY);
    const lastFy = [...floorYs].reverse().find((fy) => fy > adjH + 0.35 && fy + 2.0 <= topY);
    if (firstFy === undefined || lastFy === undefined) continue;
    const cfY0 = firstFy - 0.26;
    const cfY1 = min(topY - 0.14, lastFy + 2.72);
    const cfW = 0.32;
    if (t0 - cfW >= 0.12 && t1 + cfW <= len - 0.12) {
      edgeBox(style.cortafuegos || PAL.cortafuegos, p, q, t0 - cfW, t0, 0, depth + 0.06, cfY0, cfY1);
      edgeBox(style.cortafuegos || PAL.cortafuegos, p, q, t1, t1 + cfW, 0, depth + 0.06, cfY0, cfY1);
      // Molded sandstone corbel cap on cortafuegos
      if (!isVeryComplex) {
        edgeBox(style.trim, p, q, t0 - cfW - 0.04, t0 + 0.04, 0, depth + 0.10, cfY1, cfY1 + 0.12);
        edgeBox(style.trim, p, q, t1 - 0.04, t1 + cfW + 0.04, 0, depth + 0.10, cfY1, cfY1 + 0.12);
      }
    }

    for (const fy of floorYs) {
      if (fy <= adjH + 0.35 || fy + 2.0 > topY) continue;
      const headY = min(topY - 0.26, fy + 2.58);
      // Heavy cantilevered dark timber floor deck (+0.78 m)
      edgeBox(PAL.timberDark, p, q, t0, t1, 0, depth, fy - 0.22, fy);
      // Carved timber corbel brackets supporting floor deck
      if (!isComplex) {
        const corbels = solW >= 4.8 ? 3 : 2;
        for (let ck = 0; ck < corbels; ck++) {
          const cx = mix(t0 + 0.35, t1 - 0.35, corbels === 1 ? 0.5 : ck / (corbels - 1));
          edgeBox(PAL.timberDark, p, q, cx - 0.10, cx + 0.10, 0, depth - 0.16, fy - 0.44, fy - 0.22);
        }
      }
      // Top dark-timber handrail + bottom rail + warm slatted balustrade panel
      edgeBox(PAL.timberDark, p, q, t0, t1, depth - 0.12, depth + 0.01, fy + railH - 0.10, fy + railH, { back: true });
      edgeBox(PAL.timberWarm, p, q, t0 + 0.06, t1 - 0.06, depth - 0.09, depth - 0.02, fy + 0.08, fy + railH - 0.10, { back: true });
      // Upper timber fascia beam connecting solana posts
      edgeBox(PAL.timberDark, p, q, t0, t1, depth - 0.15, depth + 0.02, headY - 0.18, headY, { back: true });
      // Vertical dark-timber structural posts
      const postCount = !isComplex && solW >= 4.6 ? 3 : 2;
      for (let pk = 0; pk < postCount; pk++) {
        const px = mix(t0 + 0.10, t1 - 0.10, pk / (postCount - 1));
        edgeBox(PAL.timberDark, p, q, px - 0.09, px + 0.09, depth - 0.16, depth, fy, headY - 0.18, { back: true });
      }
      // Glazed French balcony doors tucked behind solana (+0.18 m off main wall)
      const doors = solW >= 4.5 ? 2 : 1;
      for (let dk = 0; dk < doors; dk++) {
        const dc = mix(t0 + solW * 0.27, t1 - solW * 0.27, doors === 1 ? 0.5 : dk);
        const dw = min(1.36, (solW / doors) * 0.48);
        const dy1 = min(headY - 0.22, fy + 2.12);
        edgeQuad(style.glass, p, q, dc - dw / 2, dc + dw / 2, 0.18, fy + 0.08, dy1);
        edgeBox(PAL.timberMed, p, q, dc - dw / 2 - 0.08, dc + dw / 2 + 0.08, 0, 0.23, dy1, dy1 + 0.14);
      }
    }

    // Flanking shuttered windows on the wall outside the stone cortafuegos
    for (const [fx0, fx1] of [[segStart + 0.2, t0 - cfW - 0.3], [t1 + cfW + 0.3, segStart + segSpan - 0.2]]) {
      const fw = fx1 - fx0;
      if (fw < 2.0) continue;
      const wCount = max(1, min(3, floor(fw / (3.3 * spacingScale))));
      const wStep = fw / wCount;
      for (let wk = 0; wk < wCount; wk++) {
        const wc = fx0 + (wk + 0.5) * wStep;
        for (const fy of floorYs) {
          if (fy <= adjH + 0.35 || fy + 2.1 > topY) continue;
          addFramedWindow(edge, wc, fy + 0.62, min(1.24, wStep * 0.44), min(1.56, topY - fy - 1.05), {
            shutters: !isVeryComplex,
            lintel: true,
            sill: true,
          });
        }
      }
    }
  }
};

// Traditional Santander wrought-iron balconies (+0.60 m) for Casas de Barrio
const addWroughtIronBalconies = (edge, floorYs, topY, skipZones = []) => {
  const { p, q, len, adjH } = edge;
  if (len < 3.0 || floorYs.length === 0) return;

  const depth = 0.60;
  const railH = 0.98;
  const margin = 0.80;
  const usable = len - margin * 2;
  if (usable < 1.6) return;

  const bayStep = (isVeryComplex ? 4.4 : 3.5) * spacingScale;
  const count = max(1, min(isVeryComplex ? 7 : 10, floor(usable / bayStep)));
  const step = usable / count;
  const balW = min(2.25, step * 0.64);
  const doorW = min(1.32, balW * 0.60);

  for (let k = 0; k < count; k++) {
    const c = margin + (k + 0.5) * step;
    const t0 = c - balW / 2, t1 = c + balW / 2;
    if (skipZones.some(([z0, z1]) => t1 > z0 - 0.25 && t0 < z1 + 0.25)) continue;

    for (const fy of floorYs) {
      if (fy <= adjH + 0.35 || fy + 2.05 > topY) continue;
      if (isIntervalOccluded(edge, t0, t1, fy)) continue;
      // Molded stone balcony slab (+0.60 m)
      edgeBox(style.trim, p, q, t0, t1, 0, depth, fy - 0.20, fy);
      // Wrought-iron top handrail + lower rail + end return rails
      const metal = style.railMetal || PAL.wroughtIron;
      edgeBox(metal, p, q, t0, t1, depth - 0.08, depth, fy + railH - 0.08, fy + railH, { back: true });
      edgeBox(metal, p, q, t0, t1, depth - 0.07, depth - 0.01, fy + 0.08, fy + 0.14, { back: true });
      edgeBox(metal, p, q, t0, t0 + 0.07, 0.02, depth - 0.02, fy + railH - 0.08, fy + railH, { back: true });
      edgeBox(metal, p, q, t1 - 0.07, t1, 0.02, depth - 0.02, fy + railH - 0.08, fy + railH, { back: true });
      // Crisp wrought-iron vertical balusters (2 end + 1-2 interior depending on complexity)
      const bars = isVeryComplex ? 2 : isComplex ? 3 : 4;
      for (let bk = 0; bk < bars; bk++) {
        const bx = mix(t0 + 0.06, t1 - 0.06, bk / (bars - 1));
        edgeBox(metal, p, q, bx - 0.035, bx + 0.035, depth - 0.07, depth - 0.01, fy, fy + railH - 0.08, { back: true });
      }
      // Tall French balcony door at +0.18 m + stone lintel above
      const dy1 = min(topY - 0.50, fy + 2.15);
      edgeQuad(style.glass, p, q, c - doorW / 2, c + doorW / 2, 0.18, fy + 0.06, dy1);
      if (!isVeryComplex) {
        edgeBox(style.trim, p, q, c - doorW / 2 - 0.10, c + doorW / 2 + 0.10, 0, 0.24, dy1, dy1 + 0.16);
      }
    }
  }
};

// Traditional Santander white glazed *miradores* (+0.74 m deep) + wrought-iron balconies between them!
const addBarrioMiradoresAndBalconies = (edge, floorYs, plinthH, topY, floorStep) => {
  const { p, q, len, adjH } = edge;
  const startY = max(plinthH + 0.18, adjH + 0.5);
  const yTop = topY - 0.36;
  const miradorZones = [];

  if (len >= 6.4 && yTop - startY >= 3.2) {
    const depth = 0.74;
    const spacing = (isVeryComplex ? 10.5 : 8.2) * spacingScale;
    const margin = 1.05;
    const count = max(1, min(isVeryComplex ? 4 : 5, floor((len - margin * 2) / spacing) || 1));
    const step = (len - margin * 2) / count;
    const mw = min(2.60, max(1.85, step * 0.36));

    for (let k = 0; k < count; k++) {
      const c = margin + (k + 0.5) * step;
      const t0 = c - mw / 2, t1 = c + mw / 2;
      if (isIntervalOccluded(edge, t0 - 0.2, t1 + 0.2, startY)) continue;
      miradorZones.push([t0 - 0.25, t1 + 0.25]);

      // Main white painted timber mirador enclosure (+0.74 m)
      edgeBox(style.mirador || PAL.miradorWhite, p, q, t0, t1, 0, depth, startY, yTop);
      // Molded lower corbel skirt & projecting top crown cornice
      edgeBox(style.trim, p, q, t0 - 0.08, t1 + 0.08, 0, depth + 0.06, startY - 0.22, startY);
      edgeBox(style.mirador || PAL.miradorWhite, p, q, t0 - 0.10, t1 + 0.10, 0, depth + 0.12, yTop - 0.16, yTop + 0.14);

      // Floor-by-floor panoramic glazing strictly +0.18 m proud of mirador face (= depth + 0.18)
      for (const fy of floorYs) {
        if (fy < startY - 0.25 || fy + 2.05 > yTop + 0.05) continue;
        const gy0 = fy + 0.42;
        const gy1 = min(yTop - 0.24, fy + 2.10);
        if (gy1 - gy0 < 0.85) continue;
        edgeQuad(style.glass, p, q, t0 + 0.18, t1 - 0.18, depth + 0.18, gy0, gy1);
        // Slim white vertical center mullion strictly proud of glass (zero Z-fighting)
        if (!isVeryComplex) {
          edgeBox(style.mirador || PAL.miradorWhite, p, q, c - 0.045, c + 0.045, depth + 0.18, depth + 0.23, gy0, gy1);
        }
      }
    }
  }

  // Fill remaining façade zones cleanly with wrought-iron balconies!
  addWroughtIronBalconies(edge, floorYs, topY, miradorZones);
};

// Columned entrance porch canopy for Chalets, Quinta Jonají, Consultorio & Fernando Ateca
// Stoop/plinth is anchored all the way down to `sk` so porches NEVER float on hillsides!
const addColumnedPorch = (edge, sk, plinthH, { wideCivic = false } = {}) => {
  const { p, q, len } = edge;
  if (len < 4.4) return null;

  const pw = wideCivic ? min(6.2, max(3.6, len * 0.46)) : min(3.8, max(2.6, len * 0.36));
  const pd = wideCivic ? 1.38 : 1.18;
  const c = len * 0.5;
  const t0 = c - pw / 2, t1 = c + pw / 2;
  if (isIntervalOccluded(edge, t0 - 0.2, t1 + 0.2, 0)) return null;

  const stoopY = 0.40;
  const beamY0 = min(plinthH - 0.32, 2.86);
  const beamY1 = beamY0 + 0.24;
  const canopyTop = min(plinthH + 0.32, beamY1 + 0.58);

  // Ground-anchored ashlar stone porch stoop (extends cleanly down to sk — zero floating!)
  edgeBox(style.plinth, p, q, t0, t1, 0, pd, sk, stoopY);
  // Crisp overhanging limestone landing slab
  edgeBox(style.trim, p, q, t0 - 0.08, t1 + 0.08, 0, pd + 0.08, stoopY, stoopY + 0.14);

  // Front stone step at mid-porch
  const stepW = min(1.8, pw * 0.55);
  edgeBox(style.trim, p, q, c - stepW / 2, c + stepW / 2, pd + 0.08, pd + 0.44, sk, stoopY - 0.12);

  // Supporting columns (2 for chalet porch, 4 for civic portico)
  const colCount = wideCivic && pw >= 4.8 ? 4 : 2;
  const colMat = style.porchCol || style.trim;
  for (let k = 0; k < colCount; k++) {
    const cx = mix(t0 + 0.24, t1 - 0.24, k / (colCount - 1));
    // Column plinth base
    edgeBox(style.trim, p, q, cx - 0.16, cx + 0.16, pd - 0.32, pd, stoopY + 0.14, stoopY + 0.34, { back: true });
    // Column shaft
    edgeBox(colMat, p, q, cx - 0.10, cx + 0.10, pd - 0.26, pd - 0.06, stoopY + 0.34, beamY0 - 0.16, { back: true });
    // Molded capital
    edgeBox(style.trim, p, q, cx - 0.17, cx + 0.17, pd - 0.33, pd + 0.01, beamY0 - 0.16, beamY0, { back: true });
  }

  // Porch architrave beam & sloped 3D canopy roof
  edgeBox(style.eave, p, q, t0 - 0.06, t1 + 0.06, 0, pd + 0.12, beamY0, beamY1, { back: true });
  edgeAwning(
    style.canopyRoof || style.roof,
    style.eave,
    p, q,
    t0 - 0.18, t1 + 0.18,
    canopyTop, beamY1 - 0.04,
    0.0, pd + 0.28,
    0.14
  );

  // Framed wooden entrance door + stone surround + glazed fanlight transom inside porch
  const dw = wideCivic ? 1.55 : 1.16;
  const doorTop = min(beamY0 - 0.26, stoopY + 2.02);
  edgeBox(style.trim, p, q, c - dw / 2 - 0.16, c - dw / 2, 0, 0.22, stoopY + 0.14, doorTop + 0.16);
  edgeBox(style.trim, p, q, c + dw / 2, c + dw / 2 + 0.16, 0, 0.22, stoopY + 0.14, doorTop + 0.16);
  edgeBox(style.trim, p, q, c - dw / 2 - 0.16, c + dw / 2 + 0.16, 0, 0.24, doorTop, doorTop + 0.18);
  // Dark wood door leaf (0..0.16 m) + glazed transom strictly above door wood at +0.18 m
  const transomY = doorTop - 0.36;
  edgeBox(PAL.doorWood, p, q, c - dw / 2, c + dw / 2, 0, 0.16, stoopY + 0.14, transomY);
  edgeQuad(style.glass, p, q, c - dw / 2 + 0.04, c + dw / 2 - 0.04, 0.18, transomY + 0.02, doorTop - 0.02);

  return [t0 - 0.35, t1 + 0.35];
};

// Ground-floor frontage tailored to each archetype (shopfronts + awnings, stone portals, workshop bays)
const addGroundFrontage = (edge, plinthH, sk, { porchZone = null, isPrimaryRoad = false } = {}) => {
  const { p, q, len, isRoad, adjH } = edge;
  if (adjH >= plinthH - 0.3) return;
  if (len < (isRoad ? 2.8 : 4.6)) return;

  const yFloor = min(1.3, max(0.0, m.uphill * 0.22));
  const yWin0 = archetype === "barrio" || archetype === "workshop" || style.hasCommercialGround
    ? max(0.50, yFloor + 0.35)
    : max(0.95, yFloor + 0.65);
  const yWin1 = min(plinthH - 0.44, archetype === "workshop" ? 3.20 : 2.95);
  if (yWin1 - yWin0 < 0.95) return;

  // --- Archetype 4: Neighborhood Workshop / Commercial Corner Frontage ---
  if (archetype === "workshop" && isRoad) {
    const bayStep = (isComplex ? 4.8 : 4.1) * spacingScale;
    const margin = 0.70;
    const count = max(1, min(7, floor((len - margin * 2) / bayStep)));
    const step = (len - margin * 2) / count;
    const bayW = min(3.15, step * 0.74);

    // Ashlar stone pilasters separating wide commercial bays
    for (let k = 0; k <= count; k++) {
      const cx = margin + k * step;
      if (cx - 0.20 >= 0.05 && cx + 0.20 <= len - 0.05) {
        edgeBox(style.trim, p, q, cx - 0.20, cx + 0.20, 0, 0.26, max(0, yFloor - 0.2), plinthH - 0.08);
      }
    }

    for (let k = 0; k < count; k++) {
      const c = margin + (k + 0.5) * step;
      const t0 = c - bayW / 2, t1 = c + bayW / 2;
      if (isIntervalOccluded(edge, t0, t1, yWin0)) continue;

      // Dark bronze/steel frame header & sill
      edgeBox(PAL.steelDark, p, q, t0 - 0.06, t1 + 0.06, 0, 0.25, yWin1, yWin1 + 0.16);
      edgeBox(style.trim, p, q, t0 - 0.08, t1 + 0.08, 0, 0.26, max(0.05, yWin0 - 0.15), yWin0);

      // Wide arched / stepped voussoir stone-and-brick header crowning each workshop bay!
      const archY0 = yWin1 + 0.16;
      const archY1 = min(plinthH - 0.08, archY0 + 0.24);
      if (archY1 - archY0 >= 0.10) {
        edgeBox(style.quoin, p, q, t0 + bayW * 0.14, t1 - bayW * 0.14, 0, 0.27, archY0, archY1);
        // Raised central keystone (+0.31 m)
        edgeBox(style.trim, p, q, c - 0.18, c + 0.18, 0, 0.31, archY0 - 0.04, archY1 + 0.10);
      }

      // Display / workshop bay glazing at +0.18 m + horizontal dark transom bar (+0.18..0.23 m)
      edgeQuad(PAL.glassShop, p, q, t0, t1, 0.18, yWin0, yWin1);
      const transY = mix(yWin0, yWin1, 0.72);
      edgeBox(PAL.steelDark, p, q, t0, t1, 0.18, 0.23, transY - 0.05, transY + 0.05);

      // Cantilevered dark-steel entrance canopy (+1.12 m) on the primary entrance bay!
      if (isPrimaryRoad && k === floor(count / 2)) {
        const canY0 = min(plinthH + 0.06, yWin1 + 0.36);
        const canY1 = canY0 + 0.22;
        const cT0 = max(0.25, t0 - 0.35), cT1 = min(len - 0.25, t1 + 0.35);
        edgeBox(style.canopy, p, q, cT0, cT1, 0, 1.15, canY0, canY1, { back: true });
        edgeBox(PAL.trimWhite, p, q, cT0 - 0.04, cT1 + 0.04, 1.06, 1.19, canY0 + 0.04, canY1 + 0.05, { back: true });
        // Angled steel tension tie-rods anchoring the cantilevered canopy back to upper wall
        const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
        const nx = dy(p, q, len), ny = -dx(p, q, len);
        for (const rt of [cT0 + 0.22, cT1 - 0.22]) {
          const pOut = at(p[0] + ux * rt + nx * 1.02, p[1] + uy * rt + ny * 1.02, canY1);
          const pIn = at(p[0] + ux * rt + nx * 0.06, p[1] + uy * rt + ny * 0.06, canY1 + 0.92);
          s.bar(PAL.steelDark, pOut, pIn, 0.07, 0.07);
        }
      } else if (style.sub === "commercial" && k % 2 === 0 && bayW >= 1.5) {
        edgeAwning(style.awning, style.awningAlt, p, q, t0 - 0.10, t1 + 0.10, yWin1 + 0.40, yWin1 - 0.02, 0.24, 0.92);
      }
    }
    return;
  }

  // --- Archetype 2 (Casa de Barrio) & Coastal Inns (El Molinuco / Las Olas): Commercial Shopfronts + Awnings (+0.90 m) ---
  if ((archetype === "barrio" || style.hasCommercialGround) && isRoad) {
    const bayStep = (isVeryComplex ? 4.8 : 3.9) * spacingScale;
    const margin = 0.72;
    const count = max(1, min(isVeryComplex ? 6 : 8, floor((len - margin * 2) / bayStep)));
    const step = (len - margin * 2) / count;
    const bayW = min(2.35, step * 0.70);

    if (!isVeryComplex && count <= 6) {
      for (let k = 0; k <= count; k++) {
        const cx = margin + k * step;
        if (cx - 0.16 >= 0.05 && cx + 0.16 <= len - 0.05) {
          edgeBox(style.trim, p, q, cx - 0.16, cx + 0.16, 0, 0.25, 0.0, plinthH - 0.10);
        }
      }
    }

    for (let k = 0; k < count; k++) {
      const c = margin + (k + 0.5) * step;
      const t0 = c - bayW / 2, t1 = c + bayW / 2;
      if (isIntervalOccluded(edge, t0, t1, yWin0)) continue;

      // Ground-floor stone portal on center bay of residential barrio house, shopfronts on flanking bays
      const isPortalBay = isPrimaryRoad && count >= 3 && k === floor(count / 2) && !style.hasCommercialGround;
      if (isPortalBay) {
        const pw = min(1.55, bayW * 0.75);
        const pt0 = c - pw / 2, pt1 = c + pw / 2;
        edgeBox(style.trim, p, q, pt0 - 0.18, pt0, 0, 0.26, 0.0, yWin1 + 0.18);
        edgeBox(style.trim, p, q, pt1, pt1 + 0.18, 0, 0.26, 0.0, yWin1 + 0.18);
        edgeBox(style.trim, p, q, pt0 - 0.20, pt1 + 0.20, 0, 0.28, yWin1, yWin1 + 0.24);
        const transY = yWin1 - 0.42;
        edgeBox(PAL.doorWood, p, q, pt0, pt1, 0, 0.16, 0.05, transY);
        edgeQuad(PAL.glassShop, p, q, pt0 + 0.04, pt1 - 0.04, 0.18, transY + 0.02, yWin1 - 0.02);
      } else {
        edgeBox(PAL.bronze, p, q, t0 - 0.07, t1 + 0.07, 0, 0.25, yWin1, yWin1 + 0.16);
        if (!isComplex) {
          edgeBox(PAL.bronze, p, q, t0 - 0.07, t1 + 0.07, 0, 0.24, max(0.05, yWin0 - 0.14), yWin0);
        }
        edgeQuad(PAL.glassShop, p, q, t0, t1, 0.18, yWin0, yWin1);
        const wantAwning = bayW >= 1.25 && (!isVeryComplex || k % 2 === 0) && (len >= 4.2 || style.hasCommercialGround);
        if (wantAwning && (k % 2 === 0 || count <= 2 || style.hasCommercialGround)) {
          const awnMat = k % 2 === 0 ? style.awning : style.awningAlt;
          edgeAwning(awnMat, PAL.awningCream, p, q, t0 - 0.10, t1 + 0.10, yWin1 + 0.42, yWin1 - 0.03, 0.24, 0.90);
        }
      }
    }
    return;
  }

  // --- Archetype 1 (Casona Cántabra) & Archetype 3 (Chalet): Ground Stone Portal + Framed Windows ---
  const bayStep = (isRoad ? 3.5 : 4.6) * spacingScale;
  const margin = isRoad ? 0.80 : 1.0;
  const usable = len - margin * 2;
  if (usable < 1.2) return;
  const count = max(1, min(7, floor(usable / bayStep)));
  const step = usable / count;
  const w = min(isRoad ? 1.38 : 1.26, step * 0.46);

  for (let k = 0; k < count; k++) {
    const c = margin + (k + 0.5) * step;
    if (porchZone && c + w / 2 > porchZone[0] && c - w / 2 < porchZone[1]) continue;

    // On Casonas without a separate porch, put a classic Cantabrian stone-framed timber portal at center of primary road edge!
    const isCasonaPortal = archetype === "casona" && isPrimaryRoad && !porchZone && k === floor(count / 2);
    if (isCasonaPortal) {
      const dw = min(1.50, step * 0.54);
      const dt0 = c - dw / 2, dt1 = c + dw / 2;
      if (isIntervalOccluded(edge, dt0, dt1, 0.1)) continue;
      const dTop = min(plinthH - 0.42, 2.75);
      // Heavy stone portal jambs & keystone lintel
      edgeBox(style.trim, p, q, dt0 - 0.22, dt0, 0, 0.26, 0.0, dTop + 0.20);
      edgeBox(style.trim, p, q, dt1, dt1 + 0.22, 0, 0.26, 0.0, dTop + 0.20);
      edgeBox(style.trim, p, q, dt0 - 0.26, dt1 + 0.26, 0, 0.28, dTop, dTop + 0.24);
      edgeBox(style.quoin, p, q, c - 0.18, c + 0.18, 0, 0.32, dTop - 0.04, dTop + 0.32);
      const transY = dTop - 0.40;
      edgeBox(PAL.doorWood, p, q, dt0, dt1, 0, 0.16, 0.05, transY);
      edgeQuad(style.glass, p, q, dt0 + 0.04, dt1 - 0.04, 0.18, transY + 0.02, dTop - 0.02);
    } else {
      addFramedWindow(edge, c, yWin0, w, min(1.55, yWin1 - yWin0), {
        shutters: isRoad && !isVeryComplex && (archetype === "casona" || archetype === "chalet"),
        lintel: isRoad || !isComplex,
        sill: true,
      });
    }
  }
};

// Helper for normalized edge vector components (used for tie-rods)
const dx = (p, q, len) => (q[0] - p[0]) / max(1e-4, len);
const dy = (p, q, len) => (q[1] - p[1]) / max(1e-4, len);

// Standard upper-floor window grid (non-road edges, narrow road edges, workshop upper floors, chalet upper floors)
const addWindowGrid = (edge, floorYs, topY, { shutters = false, lintel = true, spacing = 3.2 } = {}) => {
  const { len, adjH, isRoad } = edge;
  if (len < (isRoad ? 2.4 : minDetailEdge)) return;
  const effSpacing = spacing * spacingScale * (isRoad ? 1.0 : 1.22);
  const margin = isRoad ? 0.78 : 0.95;
  const usable = len - margin * 2;
  if (usable < 1.1) return;
  const count = max(1, min(isRoad ? 9 : 7, floor(usable / effSpacing)));
  const step = usable / count;
  const w = min(isRoad ? 1.38 : 1.28, step * (shutters ? 0.42 : 0.50));

  for (let fIdx = 0; fIdx < floorYs.length; fIdx++) {
    const fy = floorYs[fIdx];
    if (fy <= adjH + 0.35) continue;
    const wy0 = fy + 0.62;
    const wy1 = min(topY - 0.52, wy0 + 1.58);
    if (wy1 - wy0 < 0.85) continue;
    const rowShutters = shutters && isRoad && !isVeryComplex && (floorYs.length <= 3 || fIdx % 2 === 0);
    for (let k = 0; k < count; k++) {
      const c = margin + (k + 0.5) * step;
      addFramedWindow(edge, c, wy0, w, wy1 - wy0, {
        shutters: rowShutters,
        lintel: lintel && (isRoad || !isComplex),
        sill: isRoad || !isVeryComplex,
      });
    }
  }
};

// ---------- Roofs, Buhardilla Dormers, Overhanging Timber Eaves & Brick Chimneys ----------

const addChimney = (cx, cy, baseY, topY, ang) => {
  const w = 0.88, l = 1.26;
  worldBox(PAL.brickChimney, cx, cy, w, l, ang, baseY, topY, { roof: PAL.brickChimney });
  worldBox(PAL.limestone, cx, cy, w + 0.26, l + 0.26, ang, topY, topY + 0.22, { roof: PAL.limestone });
  worldBox(PAL.wroughtIron, cx, cy, w * 0.52, l * 0.60, ang, topY + 0.22, topY + 0.40, { roof: PAL.wroughtIron });
};

// Charming attic dormer window (*buhardilla*) emerging cleanly from a pitched roof slope!
const addDormer = (edge, topY, ridgeH, roofMat, poly) => {
  const { p, q, len, nx, ny } = edge;
  if (len < 5.2 || ridgeH < 1.35) return;
  const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
  const dw = min(2.15, max(1.45, len * 0.20));
  const dDepth = 2.0;
  // Center along edge, shifted inward so front face sits 0.35 m inside wall edge and back sits well inside roof
  const midX = (p[0] + q[0]) / 2;
  const midY = (p[1] + q[1]) / 2;
  const frontInset = 0.40;
  const backInset = frontInset + dDepth;

  // Verify dormer footprint is strictly inside the building polygon!
  const checkPts = [
    [midX - ux * (dw / 2) - nx * frontInset, midY - uy * (dw / 2) - ny * frontInset],
    [midX + ux * (dw / 2) - nx * frontInset, midY + uy * (dw / 2) - ny * frontInset],
    [midX + ux * (dw / 2) - nx * backInset, midY + uy * (dw / 2) - ny * backInset],
    [midX - ux * (dw / 2) - nx * backInset, midY - uy * (dw / 2) - ny * backInset],
  ];
  if (!checkPts.every((pt) => pointInPoly(pt, poly))) return;

  const y0 = topY + 0.16;
  const y1 = min(topY + ridgeH - 0.18, topY + 1.58);
  if (y1 - y0 < 0.92) return;
  const yPeak = y1 + 0.56;

  // Dormer body (front wall + 2 side cheeks — back buried in roof)
  const [f0, f1, b1, b0] = checkPts;
  s.quad(style.wall, at(...f0, y0), at(...f1, y0), at(...f1, y1), at(...f0, y1));
  s.quad(style.wall, at(...b0, y0), at(...f0, y0), at(...f0, y1), at(...b0, y1));
  s.quad(style.wall, at(...f1, y0), at(...b1, y0), at(...b1, y1), at(...f1, y1));
  // Front gable triangle
  const fMid = [(f0[0] + f1[0]) / 2, (f0[1] + f1[1]) / 2];
  const bMid = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2];
  s.tri(style.wall, at(...f0, y1), at(...f1, y1), at(...fMid, yPeak));

  // Overhanging mini-gable terracotta/slate dormer roof (+0.22 m overhang!)
  const ov = 0.22;
  const rf0 = [f0[0] - ux * ov + nx * ov, f0[1] - uy * ov + ny * ov];
  const rf1 = [f1[0] + ux * ov + nx * ov, f1[1] + uy * ov + ny * ov];
  const rb0 = [b0[0] - ux * ov, b0[1] - uy * ov];
  const rb1 = [b1[0] + ux * ov, b1[1] + uy * ov];
  const rfMid = [fMid[0] + nx * ov, fMid[1] + ny * ov];
  const yR0 = y1 - 0.04, yRP = yPeak + 0.08;
  // Left & right pitched dormer slopes (verified outward normals)
  s.quad(roofMat, at(...rb0, yR0), at(...rf0, yR0), at(...rfMid, yRP), at(...bMid, yRP));
  s.quad(roofMat, at(...rf1, yR0), at(...rb1, yR0), at(...bMid, yRP), at(...rfMid, yRP));
  // Underside fascia trim on front overhang
  s.bar(style.eave, at(...rf0, yR0), at(...rfMid, yRP), 0.12, 0.14);
  s.bar(style.eave, at(...rf1, yR0), at(...rfMid, yRP), 0.12, 0.14);

  // Dormer window glazing strictly +0.18 m proud of dormer front face + stone sill
  const gw = dw * 0.56;
  const gt0 = len / 2 - gw / 2, gt1 = len / 2 + gw / 2;
  const dFace = -frontInset;
  edgeQuad(PAL.glassDormer, p, q, gt0, gt1, dFace + 0.18, y0 + 0.26, y1 - 0.10);
  edgeBox(style.trim, p, q, gt0 - 0.08, gt1 + 0.08, dFace, dFace + 0.24, y0 + 0.14, y0 + 0.26);
};

// Build mathematically safe Cantabrian pitched roof (overhanging gable, ridge-hip, or concave multi-pavilion spine)
const addPartRoof = (part, topY, isMainPart) => {
  const { pts, pole, axis, area, compactness, edges } = part;
  const roofMat = style.roof;
  const overhang = archetype === "casona" || archetype === "chalet" ? 0.52 : 0.44;
  const isTimberEave = archetype === "casona" || (archetype === "chalet" && style.eave === PAL.timberDark);

  // 1. True overhanging (+0.52 m) Cantabrian GABLE roof on clean convex 4-vertex houses!
  if (pts.length === 4 && isConvexPoly(pts) && axis.major >= axis.minor * 1.04 && axis.minor <= 26) {
    const overPts = offsetConvexPoly(pts, overhang);
    if (overPts) {
      const eLens = [0, 1, 2, 3].map((i) => hypot(pts[(i + 1) % 4][0] - pts[i][0], pts[(i + 1) % 4][1] - pts[i][1]));
      const eaveA = eLens[0] + eLens[2] >= eLens[1] + eLens[3] ? 0 : 1;
      const p0 = pts[eaveA], p1 = pts[(eaveA + 1) % 4], p2 = pts[(eaveA + 2) % 4], p3 = pts[(eaveA + 3) % 4];
      const op0 = overPts[eaveA], op1 = overPts[(eaveA + 1) % 4], op2 = overPts[(eaveA + 2) % 4], op3 = overPts[(eaveA + 3) % 4];

      const ir0 = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2];
      const ir1 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
      const or0 = [(op0[0] + op3[0]) / 2, (op0[1] + op3[1]) / 2];
      const or1 = [(op1[0] + op2[0]) / 2, (op1[1] + op2[1]) / 2];

      const ridgeH = min(3.7, max(0.95, axis.minor * 0.25));
      const yF0 = topY - 0.16;
      const yF1 = topY + 0.08;
      const yPeak = yF1 + ridgeH;

      // Exposed dark timber / molded eaves fascia along both overhanging eaves (op0->op1 & op2->op3)
      s.quad(style.eave, at(...op0, yF0), at(...op1, yF0), at(...op1, yF1), at(...op0, yF1));
      s.quad(style.eave, at(...op2, yF0), at(...op3, yF0), at(...op3, yF1), at(...op2, yF1));
      // Downward-facing timber soffits underneath eaves (verified -Y normal: p -> q -> oq -> op)
      s.quad(style.eave, at(...p0, yF0), at(...p1, yF0), at(...op1, yF0), at(...op0, yF0));
      s.quad(style.eave, at(...p2, yF0), at(...p3, yF0), at(...op3, yF0), at(...op2, yF0));
      // Subtle lower cornice molding band on main walls below soffit
      if (isTimberEave && !isVeryComplex) {
        perimeterBand(PAL.timberMed, edges, topY - 0.36, topY - 0.16, 0.24, { minLen: minBandEdge });
      }

      // Two pitched overhanging terracotta / slate roof slopes (verified outward upward normals)
      s.quad(roofMat, at(...op0, yF1), at(...op1, yF1), at(...or1, yPeak), at(...or0, yPeak));
      s.quad(roofMat, at(...op2, yF1), at(...op3, yF1), at(...or0, yPeak), at(...or1, yPeak));
      // Underside sloping roof deck at overhang gables (so looking up from below shows solid dark timber, never hollow!)
      s.quad(style.eave, at(...op1, yF0), at(...op0, yF0), at(...or0, yPeak - 0.18), at(...or1, yPeak - 0.18));
      s.quad(style.eave, at(...op3, yF0), at(...op2, yF0), at(...or1, yPeak - 0.18), at(...or0, yPeak - 0.18));

      // Solid gable end walls (*muros piñón*) rising cleanly up to roof underside
      s.tri(style.wall, at(...p1, topY), at(...p2, topY), at(...ir1, yPeak - 0.12));
      s.tri(style.wall, at(...p3, topY), at(...p0, topY), at(...ir0, yPeak - 0.12));

      // Exposed timber gable verge bargeboards + clay ridge cap beam
      s.bar(style.eave, at(...op1, yF1 - 0.06), at(...or1, yPeak - 0.04), 0.16, 0.20);
      s.bar(style.eave, at(...op2, yF1 - 0.06), at(...or1, yPeak - 0.04), 0.16, 0.20);
      s.bar(style.eave, at(...op3, yF1 - 0.06), at(...or0, yPeak - 0.04), 0.16, 0.20);
      s.bar(style.eave, at(...op0, yF1 - 0.06), at(...or0, yPeak - 0.04), 0.16, 0.20);
      s.bar(roofMat === PAL.slateDark ? PAL.slateMed : PAL.tileDark, at(...or0, yPeak + 0.08), at(...or1, yPeak + 0.08), 0.30, 0.22);

      // Attic dormer (*buhardilla*) on Chalets & selected low-rise Casonas facing the primary road eave!
      if ((archetype === "chalet" || (archetype === "casona" && topY <= 8.5 && r3 < 0.45)) && ridgeH >= 1.45) {
        const eaveEdge0 = edges[eaveA], eaveEdge2 = edges[(eaveA + 2) % 4];
        const targetEave = eaveEdge0.isRoad ? eaveEdge0 : eaveEdge2.isRoad ? eaveEdge2 : eaveEdge0;
        addDormer(targetEave, topY, ridgeH, roofMat, pts);
      }

      // Authentic brick chimney(s)
      if (pole.r >= 1.2) {
        const ch1x = mix(ir0[0], ir1[0], 0.32), ch1y = mix(ir0[1], ir1[1], 0.32);
        addChimney(ch1x, ch1y, topY + ridgeH * 0.3, yPeak + 1.15, axis.ang);
        if (axis.major >= 28 && !isVeryComplex) {
          const ch2x = mix(ir0[0], ir1[0], 0.72), ch2y = mix(ir0[1], ir1[1], 0.72);
          addChimney(ch2x, ch2y, topY + ridgeH * 0.3, yPeak + 1.05, axis.ang);
        }
      }
      return yPeak;
    }
  }

  // 2. Deep overhanging 3D fascia eaves / molded cornice collar around exposed edges
  if (isTimberEave) {
    perimeterBand(style.eave, edges, topY - 0.30, topY + 0.16, overhang, { minLen: minBandEdge });
    if (!isVeryComplex) {
      perimeterBand(PAL.timberMed, edges, topY - 0.50, topY - 0.30, 0.28, { minLen: minBandEdge * 1.4 });
    }
  } else {
    perimeterBand(style.eave, edges, topY - 0.32, topY + 0.18, overhang, { minLen: minBandEdge });
    if (!isVeryComplex) {
      perimeterBand(style.trim, edges, topY - 0.50, topY - 0.32, 0.24, { minLen: minBandEdge * 1.5 });
    }
  }

  // 3. Mathematically guarded anisotropic ridge-hip pitched roof (uses mitered overhang when convex!)
  const yBase = topY + 0.16;
  const baseRing = offsetConvexPoly(pts, overhang * 0.92) ?? pts;
  const ca = cos(axis.ang), sa = sin(axis.ang);
  const fMajor = max(0.55, min(0.90, 1 - (axis.minor * 0.68) / max(axis.major, 1)));
  const fMinor = 0.22;
  const anisoTop = pts.map(([x, y]) => {
    const rx = x - pole.x, ry = y - pole.y;
    const u = (rx * ca + ry * sa) * fMajor;
    const v = (-rx * sa + ry * ca) * fMinor;
    return [pole.x + u * ca - v * sa, pole.y + u * sa + v * ca];
  });
  const uniformTop = pts.map(([x, y]) => [mix(pole.x, x, 0.48), mix(pole.y, y, 0.48)]);
  const chosenTop = isValidRoofInset(baseRing, anisoTop)
    ? anisoTop
    : isValidRoofInset(baseRing, uniformTop)
    ? uniformTop
    : null;

  if (chosenTop && compactness >= 0.26 && pole.r >= 1.8) {
    const pitchH = min(3.6, max(1.55, min(pole.r * 0.34, axis.minor * 0.24)));
    const yPeak = yBase + pitchH;
    for (let i = 0; i < baseRing.length; i++) {
      const a = baseRing[i], b = baseRing[(i + 1) % baseRing.length];
      const ta = chosenTop[i], tb = chosenTop[(i + 1) % baseRing.length];
      s.quad(roofMat, at(...a, yBase), at(...b, yBase), at(...tb, yPeak), at(...ta, yPeak));
    }
    lid(roofMat, chosenTop, yPeak);

    // Add attic *buhardilla* dormer on Chalets with hipped roofs
    if (archetype === "chalet" && pitchH >= 1.5) {
      const bestRoad = edges.filter((e) => e.isRoad && e.len >= 5.2).sort((a, b) => b.len - a.len)[0];
      if (bestRoad) addDormer(bestRoad, topY, pitchH, roofMat, pts);
    }

    if (pole.r >= 1.3) {
      const off = min(axis.major * 0.24, max(pole.r * 0.30, 2.2));
      const c1 = [pole.x + ca * off, pole.y + sa * off];
      if (pointInPoly(c1, pts)) addChimney(c1[0], c1[1], yBase, yPeak + 1.15, axis.ang);
      else addChimney(pole.x, pole.y, yBase, yPeak + 1.15, axis.ang);
      if (axis.major >= 32 && !isVeryComplex) {
        const c2 = [pole.x - ca * off, pole.y - sa * off];
        if (pointInPoly(c2, pts)) addChimney(c2[0], c2[1], yBase, yPeak + 1.05, axis.ang);
      }
    }
    return yPeak;
  }

  // 4. Concave / sawtooth / L-U-C footprint guard: crisp terracotta parapet coping + multi-point inscribed pitched roof spine!
  const parapetMat = archetype === "casona" || archetype === "chalet" ? PAL.tileDark : style.trim;
  for (const e of edges) {
    if (e.len < minBandEdge * 1.15 || e.adjH >= topY - 0.2) continue;
    edgeBox(parapetMat, e.p, e.q, 0, e.len, 0, 0.26, yBase, yBase + 0.56);
  }

  // Build 1 to 3 strictly-inscribed pitched terracotta/slate roof pavilions along the building's interior spine
  const trySpawnPavilion = (cx, cy, wantL, wantW, baseY, addCh) => {
    for (let scale = 1.0; scale >= 0.45; scale -= 0.12) {
      const pl = wantL * scale, pw = wantW * scale;
      if (pl < 2.8 || pw < 2.4) break;
      const pavPts = rectInsidePoly(cx, cy, pl, pw, axis.ang, pts, 0.22);
      if (!pavPts) continue;
      const ph = 0.65;
      const hipH = min(2.4, max(1.25, pw * 0.28));
      for (let i = 0; i < 4; i++) {
        const a = pavPts[i], b = pavPts[(i + 1) % 4];
        s.quad(style.wall, at(...a, baseY), at(...b, baseY), at(...b, baseY + ph), at(...a, baseY + ph));
      }
      const pTop = pavPts.map(([x, y]) => {
        const rx = x - cx, ry = y - cy;
        const u = (rx * ca + ry * sa) * 0.72;
        const v = (-rx * sa + ry * ca) * 0.16;
        return [cx + u * ca - v * sa, cy + u * sa + v * ca];
      });
      for (let i = 0; i < 4; i++) {
        const a = pavPts[i], b = pavPts[(i + 1) % 4], ra = pTop[i], rb = pTop[(i + 1) % 4];
        s.quad(roofMat, at(...a, baseY + ph), at(...b, baseY + ph), at(...rb, baseY + ph + hipH), at(...ra, baseY + ph + hipH));
      }
      lid(roofMat, pTop, baseY + ph + hipH);
      if (addCh) {
        addChimney(cx + ca * (pl * 0.18), cy + sa * (pl * 0.18), baseY + ph, baseY + ph + hipH + 1.05, axis.ang);
      }
      return baseY + ph + hipH;
    }
    return null;
  };

  let peak = yBase + 0.56;
  if (pole.r >= 1.65 && (isMainPart || area >= 90)) {
    const baseW = max(3.0, min(axis.minor * 0.72, pole.r * 1.65));
    const baseL = max(3.6, min(axis.major * 0.55, pole.r * 2.4));
    const h0 = trySpawnPavilion(pole.x, pole.y, baseL, baseW, topY, true);
    if (h0) peak = max(peak, h0);

    // On long sawtooth rowhouses (e.g. 03, 06, 08, 11, 38), try flanking aligned roof pavilions along major axis!
    if (axis.major >= 26 && pole.r >= 2.2) {
      const span = min(axis.major * 0.28, baseL * 0.95 + 2.0);
      for (const sgn of [-1, 1]) {
        const fx = pole.x + ca * sgn * span;
        const fy = pole.y + sa * sgn * span;
        if (pointInPoly([fx, fy], pts) && distToPolyEdges(fx, fy, pts) >= 1.8) {
          const fh = trySpawnPavilion(fx, fy, baseL * 0.78, baseW * 0.88, topY, sgn === 1 && !isVeryComplex);
          if (fh) peak = max(peak, fh);
        }
      }
    }
  } else if (isMainPart && pole.r >= 1.0) {
    addChimney(pole.x, pole.y, topY, topY + 1.7, axis.ang);
  }
  return peak;
};

// Tasteful Cantabrian corner mirador *torreón* ONLY on select stately corner houses (3-4 story or Quinta Jonají)
const addCornerTorreon = (mainPart, plinthH, topY) => {
  const wantTorreon = isSalesas || isQuinta || (archetype === "barrio" && m.corner && topY >= 11 && mainPart.area >= 300 && r3 < 0.42);
  if (!wantTorreon || mainPart.pole.r < 3.2 || isVeryComplex) return;

  const edges = mainPart.edges;
  const n = edges.length;
  let best = null;
  for (let i = 0; i < n; i++) {
    const ePrev = edges[(i - 1 + n) % n], eCurr = edges[i];
    if (!eCurr.convexStart || eCurr.sinStart < 0.45) continue;
    if (ePrev.adjH >= topY - 0.5 || eCurr.adjH >= topY - 0.5) continue;
    if (!ePrev.isRoad || !eCurr.isRoad) continue;
    const score = min(ePrev.len, eCurr.len);
    if (score >= 4.0 && (!best || score > best.score)) best = { ePrev, eCurr, score };
  }
  if (!best) return;

  const v = best.eCurr.p;
  const u1x = -best.ePrev.dx / best.ePrev.len, u1y = -best.ePrev.dy / best.ePrev.len;
  const u2x = best.eCurr.dx / best.eCurr.len, u2y = best.eCurr.dy / best.eCurr.len;
  let bx = u1x + u2x, by = u1y + u2y;
  const bl = hypot(bx, by) || 1;
  bx /= bl; by /= bl;

  const inset = min(1.3, max(0.8, mainPart.pole.r * 0.22));
  let tx = v[0] + bx * inset, ty = v[1] + by * inset;
  if (!pointInPoly([tx, ty], mainPart.pts)) return;

  const rad = min(1.95, max(1.35, mainPart.pole.r * 0.25));
  const crownH = topY <= 8.5 ? 2.1 : 2.5;
  const ang = atan2(-by, -bx) + PI / 8;

  turned(style.wall, tx, ty, [[max(plinthH, topY - 4.2), rad], [topY + crownH, rad]], 8, { turn: ang });
  turned(style.eave, tx, ty, [[topY - 0.14, rad + 0.22], [topY + 0.16, rad + 0.22]], 8, { turn: ang });
  turned(style.glass, tx, ty, [[topY + 0.42, rad + 0.19], [topY + crownH - 0.40, rad + 0.19]], 8, { turn: ang });
  turned(style.eave, tx, ty, [[topY + crownH - 0.18, rad + 0.44], [topY + crownH + 0.16, rad + 0.44]], 8, { turn: ang });
  turned(style.roof, tx, ty, [[topY + crownH + 0.16, rad + 0.40], [topY + crownH + 2.25, 0.10]], 8, { turn: ang });
  turned(PAL.wroughtIron, tx, ty, [[topY + crownH + 2.20, 0.08], [topY + crownH + 2.95, 0.03]], 6);
};

// ---------- Assemble All Parts of the Cantabrian House ----------

// Anchor ashlar limestone plinth cleanly down to m.skirt (always <= -1.85 m AND <= m.skirt - 0.12 m)
const sk = min(-1.85, m.skirt - 0.12);

let mainPart = parts[0];
for (const p of parts) {
  if (p.clampedTop > mainPart.clampedTop || (p.clampedTop === mainPart.clampedTop && p.area > mainPart.area)) {
    mainPart = p;
  }
}

for (const part of parts) {
  const topY = part.clampedTop;
  const plinthH = topY <= 8.5
    ? min(3.75, max(3.25, 3.20 + m.uphill * 0.20))
    : min(4.40, max(3.50, 3.45 + m.uphill * 0.20));
  const floorStep = topY <= 8.5 ? 3.05 : 3.15;

  // 1. Base ashlar stone plinth (sk -> plinthH) + upper stucco/brick walls (plinthH -> topY) with buried seam culling
  culledWalls(style.plinth, part.edges, sk, plinthH);
  culledWalls(style.wall, part.edges, plinthH, topY);
  lid(style.roof, part.pts, topY);

  // 2. Protruding molded stone belt course at plinth top (+0.25 m)
  perimeterBand(style.trim, part.edges, plinthH - 0.16, plinthH + 0.16, 0.25, { minLen: minBandEdge });

  // 3. Upper floor elevation levels
  const floorYs = [];
  for (let fy = plinthH; fy + 1.95 <= topY - 0.28; fy += floorStep) {
    floorYs.push(fy);
  }

  // Identify primary road-facing edge on this part (longest unobstructed road edge)
  const primaryRoadEdge = part.edges
    .filter((e) => e.isRoad && e.adjH < plinthH - 0.3 && e.len >= 3.2)
    .sort((a, b) => b.len - a.len)[0] ?? null;

  // 4. Columned entrance porch canopy for Chalets, Quinta Jonají, Consultorio & Fernando Ateca
  let porchEdgeIdx = -1;
  let porchZone = null;
  if ((archetype === "chalet" || style.hasPorch) && part === mainPart && primaryRoadEdge && primaryRoadEdge.len >= 4.4) {
    porchZone = addColumnedPorch(primaryRoadEdge, sk, plinthH, { wideCivic: isAteca || isConsultorio });
    if (porchZone) porchEdgeIdx = primaryRoadEdge.i;
  }

  // 5. Ground-floor portals, shopfronts/awnings, workshop arched bays & ground windows
  for (const e of part.edges) {
    addGroundFrontage(e, plinthH, sk, {
      porchZone: e.i === porchEdgeIdx ? porchZone : null,
      isPrimaryRoad: primaryRoadEdge !== null && e.i === primaryRoadEdge.i,
    });
  }

  // 6. Corner stone quoins (+0.23 m) on Casonas, Chalets, Workshops & Stucco Casas de Barrio
  if (archetype === "casona" || archetype === "chalet") {
    addCornerQuoins(part, plinthH, topY, isComplex ? 4 : 6);
  } else if (archetype === "workshop" || (archetype === "barrio" && style.sub === "stucco_barrio" && !isComplex)) {
    addCornerQuoins(part, plinthH, topY, 4);
  }

  // 7. Upper-floor architectural articulation by archetype
  if (archetype === "casona") {
    const manyRoad = part.roadSet.size >= 6;
    const minSolanaLen = manyRoad ? 5.2 : 3.6;
    for (const e of part.edges) {
      if (e.adjH >= topY - 0.3) continue;
      if (e.isRoad) {
        if (e.len >= minSolanaLen && floorYs.length > 0 && !isConsultorio) {
          const solFloors = floorYs.length <= 2 ? floorYs : [floorYs[0], floorYs[floorYs.length - 1]];
          addCantabrianSolana(e, solFloors, topY);
          const otherFloors = floorYs.filter((fy) => !solFloors.includes(fy));
          if (otherFloors.length > 0) {
            addWindowGrid(e, otherFloors, topY, { shutters: !isVeryComplex, lintel: true, spacing: 3.3 });
          }
        } else {
          addWindowGrid(e, floorYs, topY, { shutters: !isVeryComplex, lintel: true, spacing: 3.1 });
        }
      } else {
        addWindowGrid(e, floorYs, topY, { shutters: false, lintel: !isComplex, spacing: 3.8 });
      }
    }
  } else if (archetype === "barrio") {
    // Crisp horizontal floor molding bands on taller 4-story neighborhood houses
    if (!isVeryComplex && topY >= 13 && floorYs.length >= 2) {
      perimeterBand(style.trim, part.edges, floorYs[1] - 0.12, floorYs[1] + 0.08, 0.22, { minLen: minBandEdge * 1.6 });
    }
    const manyRoad = part.roadSet.size >= 7;
    const minBalcLen = manyRoad ? 4.8 : 3.2;
    for (const e of part.edges) {
      if (e.adjH >= topY - 0.3) continue;
      if (e.isRoad) {
        if (e.len >= 6.4 && floorYs.length >= 2) {
          // Signature Santanderino combination: white glazed *miradores* (+0.74 m) + wrought-iron balconies (+0.60 m)!
          addBarrioMiradoresAndBalconies(e, floorYs, plinthH, topY, floorStep);
        } else if (e.len >= minBalcLen && floorYs.length >= 1) {
          addWroughtIronBalconies(e, floorYs, topY);
        } else {
          addWindowGrid(e, floorYs, topY, { shutters: false, lintel: true, spacing: 3.1 });
        }
      } else {
        addWindowGrid(e, floorYs, topY, { shutters: false, lintel: !isComplex, spacing: 3.8 });
      }
    }
  } else if (archetype === "chalet") {
    for (const e of part.edges) {
      if (e.adjH >= topY - 0.3) continue;
      if (e.isRoad) {
        // Framed windows with crisp stone lintels & sills (+0.24 m), plus shutters on primary/garden sides
        addWindowGrid(e, floorYs, topY, { shutters: !isVeryComplex && e.len >= 3.8, lintel: true, spacing: 3.1 });
      } else {
        addWindowGrid(e, floorYs, topY, { shutters: false, lintel: true, spacing: 3.6 });
      }
    }
  } else {
    // Archetype 4: Neighborhood Workshop / Commercial Corner House upper clerestory / office bays
    for (const e of part.edges) {
      if (e.adjH >= topY - 0.3) continue;
      addWindowGrid(e, floorYs, topY, { shutters: false, lintel: e.isRoad, spacing: e.isRoad ? 3.2 : 4.2 });
    }
  }

  // 8. Overhanging (+0.52 m) terracotta/slate roof, *buhardilla* dormers & brick chimneys
  addPartRoof(part, topY, part === mainPart);
}

// 9. Select stately corner mirador *torreón*
addCornerTorreon(mainPart, mainPart.clampedTop <= 8.5 ? 3.3 : 3.6, mainPart.clampedTop);

writeFileSync(file, glb(s));
