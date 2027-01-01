// 36 high-value named Santander landmarks — Historic Villas, Palacetes, Hotels & Bayfront Architectural Gems:
//   node site/scripts/art/santander-gems-villas.mjs <key> <out.glb>
// Footprints, LiDAR skirts & road-facing metadata from santander-gems-villas.json.
//
// Craft & invariants:
// - Calm Cantabrian OpenCities graphic language; strictly "surface #rrggbb" materials (zero bare #hex).
// - Zero z-fighting: all glass planes strictly >= +0.18 m outward along CCW normals (turrets/cupolas >= +0.20 m perp).
// - Terrain anchoring: dressed plinths, piers & steps extend solidly down to min(m.skirt - 0.15, -2.0).
// - Multi-part buried internal seam culling, collinear edge merging, strict upward-normal concave-safe roofs, 0 NaNs.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil, atan2 } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-gems-villas.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-gems-villas.mjs <villas_01..villas_36> <out.glb>");
  process.exit(1);
}

const s = shape();
// OpenCities coordinates: east (+x), up (+y), south (+z = -north)
const at = (e, n, y) => [e, y, -n];

// ---------- Deterministic Hash ----------

const hashInt = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
};
const hash01 = (str) => (hashInt(str) % 10000) / 10000;

// ---------- 2D Polygon, Geometry & Visibility Helpers ----------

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

// Normalize polygon to CCW in (e, n), remap roadEdges cleanly, remove tiny slivers & merge strictly collinear segments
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

// Pole of inaccessibility (visual center + inscribed radius R)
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

// Strict validation that an inset roof ring stays inside outer with ZERO inverted/folded slope triangles
const isValidRoofInset = (outer, inner) => {
  const n = outer.length;
  if (n !== inner.length || n < 3 || n > 32) return false;
  const aOut = area2D(outer), aIn = area2D(inner);
  if (aIn < max(2.2, aOut * 0.05) || aIn >= aOut * 0.94) return false;
  for (let i = 0; i < n; i++) {
    const a = outer[i], b = outer[(i + 1) % n];
    const ex = b[0] - a[0], ey = b[1] - a[1], el = hypot(ex, ey);
    if (el < 0.05) return false;
    const ta = inner[i], tb = inner[(i + 1) % n];
    // Guarantee BOTH triangles of hip slope quad (a,b,tb) & (a,tb,ta) tilt strictly upward (+y)
    const c0 = (ex * (ta[1] - a[1]) - ey * (ta[0] - a[0])) / el;
    const c1 = (ex * (tb[1] - a[1]) - ey * (tb[0] - a[0])) / el;
    if (c0 < 0.04 || c1 < 0.04) return false;
    const t2Area = (tb[0] - a[0]) * (ta[1] - a[1]) - (tb[1] - a[1]) * (ta[0] - a[0]);
    if (t2Area < -0.005) return false;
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
      if (segIntersect(a, b, outer[j], outer[(j + 1) % n])) return false;
    }
  }
  return true;
};

// Verify oriented rectangle fits strictly inside polygon `poly`
const boxFitsInPoly = (cx, cy, hw, hl, ang, poly, minEdgeDist = 0.22) => {
  if (!pointInPoly([cx, cy], poly)) return false;
  const ca = cos(ang), sa = sin(ang);
  const corners = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([u, v]) => [
    cx + u * ca - v * sa,
    cy + u * sa + v * ca,
  ]);
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    if (!pointInPoly(a, poly)) return false;
    if (minEdgeDist > 0 && distToPolyEdges(a[0], a[1], poly) < minEdgeDist) return false;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!pointInPoly(mid, poly)) return false;
    for (let j = 0; j < poly.length; j++) {
      if (segIntersect(a, b, poly[j], poly[(j + 1) % poly.length])) return false;
    }
  }
  return true;
};

// ---------- 3D Solid Primitives (Verified Outward Normals, Zero Z-Fighting) ----------

const lid = (m, out, y) => {
  if (out.length < 3) return;
  const o = area2D(out) < 0 ? [...out].reverse() : out;
  if (abs(area2D(o)) < 0.01) return;
  const tris = ShapeUtils.triangulateShape(o.map(([a, b]) => new Vector2(a, b)), []);
  for (const f of tris) {
    const p = f.map((i) => o[i]);
    if (!p[0] || !p[1] || !p[2]) continue;
    const a = area2D(p);
    if (abs(a) < 1e-4) continue;
    const tri = a < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([u, v]) => at(u, v, y)));
  }
};

// Wall extrusion with automatic culling of buried internal shared seams across multi-part buildings
const culledWalls = (m, edges, y0, y1) => {
  if (y1 - y0 < 0.02) return;
  for (const e of edges) {
    if (e.len < 0.03) continue;
    let drawY0 = y0;
    if (e.fullBuried && e.minAdjH > 0) {
      if (e.minAdjH >= y1 - 0.04) continue;
      drawY0 = max(y0, e.minAdjH - 0.08);
    }
    if (y1 - drawY0 < 0.02) continue;
    s.quad(m, at(...e.p, drawY0), at(...e.q, drawY0), at(...e.q, y1), at(...e.p, y1));
  }
};

const rawPrism = (m, out, y0, y1, { roof = m, capTop = true, capBase = false } = {}) => {
  const o = area2D(out) < 0 ? [...out].reverse() : out;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue;
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  }
  if (capTop) lid(roof, o, y1);
  if (capBase) {
    const tris = ShapeUtils.triangulateShape(o.map(([a, b]) => new Vector2(a, b)), []);
    for (const f of tris) {
      const p = f.map((i) => o[i]);
      const a = area2D(p);
      if (abs(a) < 1e-4) continue;
      const tri = a > 0 ? [...p].reverse() : p;
      s.tri(m, ...tri.map(([u, v]) => at(u, v, y0)));
    }
  }
};

// Local edge point helper along edge (p -> q)
const edgePt = (p, q, t, d, y) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
  return at(p[0] + ux * t + nx * d, p[1] + uy * t + ny * d, y);
};

// Watertight 3D solid extruded outward along CCW edge (p -> q)
const edgeBox = (m, p, q, t0, t1, d0, d1, y0, y1, { back = false, top = true, bottom = true, sides = true } = {}) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.05 || t1 - t0 < 0.025 || d1 - d0 < 0.02 || y1 - y0 < 0.02) return;
  const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
  const b0 = [p[0] + ux * t0 + nx * d0, p[1] + uy * t0 + ny * d0];
  const b1 = [p[0] + ux * t1 + nx * d0, p[1] + uy * t1 + ny * d0];
  const f0 = [p[0] + ux * t0 + nx * d1, p[1] + uy * t0 + ny * d1];
  const f1 = [p[0] + ux * t1 + nx * d1, p[1] + uy * t1 + ny * d1];
  s.quad(m, at(...f0, y0), at(...f1, y0), at(...f1, y1), at(...f0, y1));
  if (top) s.quad(m, at(...b0, y1), at(...f0, y1), at(...f1, y1), at(...b1, y1));
  if (bottom) s.quad(m, at(...b0, y0), at(...b1, y0), at(...f1, y0), at(...f0, y0));
  if (sides) {
    s.quad(m, at(...b0, y0), at(...f0, y0), at(...f0, y1), at(...b0, y1));
    s.quad(m, at(...f1, y0), at(...b1, y0), at(...b1, y1), at(...f1, y1));
  }
  if (back) s.quad(m, at(...b1, y0), at(...b0, y0), at(...b0, y1), at(...b1, y1));
};

// Outward-facing single quad (STRICTLY for glass planes >= +0.18 m off supporting face!)
const edgeQuad = (m, p, q, t0, t1, d, y0, y1) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.05 || t1 - t0 < 0.04 || y1 - y0 < 0.04) return;
  const ux = dx / len, uy = dy / len, nx = (dy / len) * d, ny = (-dx / len) * d;
  const a0 = [p[0] + ux * t0 + nx, p[1] + uy * t0 + ny];
  const a1 = [p[0] + ux * t1 + nx, p[1] + uy * t1 + ny];
  s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
};

// True 3D classical triangular pediment solid (front gable, raking slopes, horizontal soffit)
const edgePediment = (m, p, q, t0, t1, d0, d1, yBase, yPeak, { back = false } = {}) => {
  if (t1 - t0 < 0.14 || yPeak - yBase < 0.06 || d1 - d0 < 0.02) return;
  const tm = (t0 + t1) / 2;
  const b0 = edgePt(p, q, t0, d0, yBase), b1 = edgePt(p, q, t1, d0, yBase), bm = edgePt(p, q, tm, d0, yPeak);
  const f0 = edgePt(p, q, t0, d1, yBase), f1 = edgePt(p, q, t1, d1, yBase), fm = edgePt(p, q, tm, d1, yPeak);
  s.tri(m, f0, f1, fm);
  if (back) s.tri(m, b1, b0, bm);
  s.quad(m, b0, f0, fm, bm);
  s.quad(m, f1, b1, bm, fm);
  s.quad(m, b0, b1, f1, f0);
};

// Closed 3D sloped lean-to wedge (porch roofs, awnings, mirador caps)
const edgeSlopeWedge = (topMat, soffitMat, cheekMat, p, q, t0, t1, yTop, yBot, dIn, dOut, { valanceMat = null, valanceDrop = 0 } = {}) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.1 || t1 - t0 < 0.22 || dOut - dIn < 0.1 || yTop - yBot < 0.06) return;
  const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
  const b0 = [p[0] + ux * t0 + nx * dIn, p[1] + uy * t0 + ny * dIn];
  const b1 = [p[0] + ux * t1 + nx * dIn, p[1] + uy * t1 + ny * dIn];
  const f0 = [p[0] + ux * t0 + nx * dOut, p[1] + uy * t0 + ny * dOut];
  const f1 = [p[0] + ux * t1 + nx * dOut, p[1] + uy * t1 + ny * dOut];
  s.quad(topMat, at(...b0, yTop), at(...f0, yBot), at(...f1, yBot), at(...b1, yTop));
  s.quad(soffitMat, at(...b0, yBot), at(...b1, yBot), at(...f1, yBot), at(...f0, yBot));
  s.tri(cheekMat, at(...b0, yBot), at(...f0, yBot), at(...b0, yTop));
  s.tri(cheekMat, at(...f1, yBot), at(...b1, yBot), at(...b1, yTop));
  if (valanceMat && valanceDrop > 0.04) {
    edgeBox(valanceMat, p, q, t0, t1, dOut - 0.06, dOut, yBot - valanceDrop, yBot, { back: true });
  }
};

// 3D Semicircular Stone/Iron Arch Surround (voussoir ring) + optional keystone + recessed glass fanlight at glassD
const addArchSurround = (archMat, glassMat, p, q, t0, t1, ySpring, archW = 0.22, dArch = 0.28, segs = 4, { keystone = true, d0 = 0, glassD = 0.18 } = {}) => {
  const tm = (t0 + t1) / 2;
  const rIn = (t1 - t0) / 2;
  if (rIn < 0.20) return;
  const rOut = rIn + archW;
  const centerG = edgePt(p, q, tm, glassD, ySpring);

  for (let i = 0; i < segs; i++) {
    const a0 = PI - (i / segs) * PI;
    const a1 = PI - ((i + 1) / segs) * PI;
    const c0 = cos(a0), s0 = sin(a0), c1 = cos(a1), s1 = sin(a1);
    const fi0 = edgePt(p, q, tm + rIn * c0, dArch, ySpring + rIn * s0);
    const fi1 = edgePt(p, q, tm + rIn * c1, dArch, ySpring + rIn * s1);
    const fo0 = edgePt(p, q, tm + rOut * c0, dArch, ySpring + rOut * s0);
    const fo1 = edgePt(p, q, tm + rOut * c1, dArch, ySpring + rOut * s1);
    const bi0 = edgePt(p, q, tm + rIn * c0, d0, ySpring + rIn * s0);
    const bi1 = edgePt(p, q, tm + rIn * c1, d0, ySpring + rIn * s1);
    const bo0 = edgePt(p, q, tm + rOut * c0, d0, ySpring + rOut * s0);
    const bo1 = edgePt(p, q, tm + rOut * c1, d0, ySpring + rOut * s1);

    s.quad(archMat, fi0, fi1, fo1, fo0);
    s.quad(archMat, bo0, fo0, fo1, bo1);
    s.quad(archMat, fi0, bi0, bi1, fi1);
    if (glassMat) {
      const gi0 = edgePt(p, q, tm + rIn * c0, glassD, ySpring + rIn * s0);
      const gi1 = edgePt(p, q, tm + rIn * c1, glassD, ySpring + rIn * s1);
      s.tri(glassMat, centerG, gi1, gi0);
    }
  }
  // Exact bottom end caps of arch ring at ySpring
  s.quad(archMat, edgePt(p, q, t0 - archW, d0, ySpring), edgePt(p, q, t0, d0, ySpring), edgePt(p, q, t0, dArch, ySpring), edgePt(p, q, t0 - archW, dArch, ySpring));
  s.quad(archMat, edgePt(p, q, t1, d0, ySpring), edgePt(p, q, t1 + archW, d0, ySpring), edgePt(p, q, t1 + archW, dArch, ySpring), edgePt(p, q, t1, dArch, ySpring));
  if (keystone) {
    edgeBox(archMat, p, q, tm - 0.14, tm + 0.14, d0, dArch + 0.06, ySpring + rIn - 0.04, ySpring + rOut + 0.10);
  }
};

// Oriented 3D box in world (e, n) plane
const worldBox = (m, cx, cy, w, l, ang, y0, y1, { roof = m, capTop = true, capBase = false } = {}) => {
  const ca = cos(ang), sa = sin(ang), hw = w / 2, hl = l / 2;
  const pts = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([u, v]) => [
    cx + u * ca - v * sa,
    cy + u * sa + v * ca,
  ]);
  rawPrism(m, pts, y0, y1, { roof, capTop, capBase });
  return pts;
};

// Turned octagonal/circular prism/cupola/spire (verified CCW rings)
const turned = (m, e, n, list, sides = 8, { turn = 0, cap = true, base = true } = {}) =>
  s.skin(
    m,
    list.map(([y, r]) =>
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02);
        return at(e + q * cos(a), n + q * sin(a), y);
      })
    ),
    { cap, base }
  );

// Protruding 3D perimeter belt course / cornice band along exposed exterior edges
const perimeterBand = (m, edges, y0, y1, d, { minLen = 0.7 } = {}) => {
  for (const e of edges) {
    if (e.len < minLen) continue;
    if ((e.fullBuried && e.minAdjH >= y1 - 0.12) || e.adjH >= y1 - 0.12) continue;
    const ext0 = e.convexStart ? min(d * 0.55, 0.18) : 0;
    const ext1 = e.convexEnd ? min(d * 0.55, 0.18) : 0;
    edgeBox(m, e.p, e.q, -ext0, e.len + ext1, 0, d, y0, y1);
  }
};

// ---------- Multi-Part Visibility & Edge Metadata ----------

const buildPartEdges = (part, partIdx, allParts) => {
  const { pts, roadSet } = part;
  const n = pts.length;
  const edges = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const prev = pts[(i - 1 + n) % n], next = pts[(i + 2) % n];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    const ux = len > 1e-4 ? dx / len : 1, uy = len > 1e-4 ? dy / len : 0;
    const nx = len > 1e-4 ? dy / len : 0, ny = len > 1e-4 ? -dx / len : 0;

    const cStart = (p[0] - prev[0]) * dy - (p[1] - prev[1]) * dx;
    const cEnd = dx * (next[1] - q[1]) - dy * (next[0] - q[0]);
    const lPrev = hypot(p[0] - prev[0], p[1] - prev[1]) || 1;
    const lNext = hypot(next[0] - q[0], next[1] - q[1]) || 1;
    const sinStart = len > 1e-4 ? cStart / (lPrev * len) : 0;
    const sinEnd = len > 1e-4 ? cEnd / (len * lNext) : 0;

    // 5-point outward probe (+0.08 m & +0.26 m along normal) to cull buried internal shared seams & thin-gap overlaps
    let adjH = 0, minAdjH = Infinity, fullBuried = false;
    if (allParts.length > 1 && len >= 0.15) {
      let coveredCount = 0, hitSumMin = Infinity;
      const probes = [0.12, 0.30, 0.50, 0.70, 0.88];
      for (const f of probes) {
        let hitH = 0;
        for (const off of [0.08, 0.26]) {
          const px = mix(p[0], q[0], f) + nx * off;
          const py = mix(p[1], q[1], f) + ny * off;
          for (let j = 0; j < allParts.length; j++) {
            if (j === partIdx) continue;
            if (pointInPoly([px, py], allParts[j].pts)) {
              hitH = max(hitH, allParts[j].clampedTop);
            }
          }
        }
        if (hitH > 0) {
          coveredCount++;
          if (hitH < hitSumMin) hitSumMin = hitH;
        }
      }
      if (coveredCount === probes.length) {
        fullBuried = true;
        minAdjH = hitSumMin;
        adjH = hitSumMin;
      } else if (coveredCount >= 3) {
        adjH = hitSumMin;
      }
    }

    edges.push({
      i, p, q, dx, dy, len, ux, uy, nx, ny,
      isRoad: roadSet.has(i),
      adjH,
      minAdjH: fullBuried ? minAdjH : 0,
      fullBuried,
      convexStart: sinStart > 0.32,
      convexEnd: sinEnd > 0.32,
      sinStart,
      sinEnd,
    });
  }

  // Fallback for parts/buildings with zero tagged roadEdges: promote longest exposed facades!
  const exposedRoads = edges.filter((e) => e.isRoad && !e.fullBuried && e.adjH < part.clampedTop - 0.5);
  if (exposedRoads.length === 0) {
    const candidates = edges
      .filter((e) => !e.fullBuried && e.adjH < part.clampedTop - 0.5 && e.len >= 2.8)
      .sort((a, b) => b.len - a.len);
    for (let k = 0; k < min(3, candidates.length); k++) {
      candidates[k].isRoad = true;
      candidates[k].promotedRoad = true;
    }
  }
  return edges;
};

// ---------- Authentic Calm Cantabrian Material Palette ("surface #rrggbb" ONLY) ----------

const PAL = {
  // Dressed Cantabrian Ashlar, Sandstone & Limestone
  ashlarWarm:    "ashlar #a89c88",
  ashlarMed:     "ashlar #988f80",
  ashlarLight:   "ashlar #bcb3a2",
  ashlarDark:    "ashlar #7c7569",
  graniteDark:   "ashlar #5b5955",
  quoinCream:    "ashlar #d8ceba",
  quoinWarm:     "ashlar #ccbda4",
  limestone:     "stone #eae3d4",
  limestoneLt:   "stone #f2ede2",
  sandstone:     "stone #e2d1b4",
  sandstoneWarm: "stone #d7c19e",
  trimWhite:     "stone #f6f4ee",
  concreteWhite: "stone #efece4",

  // Heritage Stucco, Whitewash & Cantabrian Brick
  whitewash:     "stucco #f6f3ec",
  ivoryVilla:    "stucco #f3ece0",
  warmCream:     "stucco #ede2ce",
  paleSand:      "stucco #e7d8bf",
  cantabrianOch: "stucco #e2c89c",
  softApricot:   "stucco #e5c6ab",
  redBrick:      "brick #b25d42",
  ochreBrick:    "brick #c28356",
  chimneyBrick:  "brick #9c4c37",

  // Cantabrian Terracotta Clay Tile, Coastal Slate & Zinc Roofs
  terracotta:    "roof #a25337",
  terracottaLt:  "roof #b46243",
  terracottaDk:  "roof #87432b",
  slateDark:     "roof #3a424c",
  slateBlue:     "roof #475361",
  zincDark:      "metal #4e565e",
  zincLight:     "metal #79848f",

  // Timber, Heritage Shutters & Awnings
  oakDark:       "wood #452a19",
  oakMed:        "wood #623d25",
  oakWarm:       "wood #825434",
  chestnutDoor:  "wood #54311c",
  shutterGreen:  "paint #284c3c",
  shutterNavy:   "paint #233f59",
  shutterChest:  "wood #4d2f1d",
  awningBurg:    "paint #7c2d31",
  awningNavy:    "paint #1f3c5a",
  awningCream:   "paint #f2ead9",
  awningGreen:   "paint #244a3a",

  // Architectural Metals & Glazing
  ironGreen:     "metal #224436",
  ironDark:      "metal #2c3138",
  steelDark:     "metal #323942",
  bronze:        "metal #41352b",
  brass:         "gold #c8a65a",
  glassMain:     "glass #314d62",
  glassCoastal:  "glass #436780",
  glassBright:   "glass #6894ae",
  glassMuseum:   "glass #3b637c",
  glassEntry:    "glass #223747",
  glassBalcony:  "glass #6c93ab",
};

// ---------- Classify Building & Build Normalized Parts ----------

const m = MAP[which];
const r0 = hash01(m.id);
const r1 = hash01(m.id + ":pal");
const r2 = hash01(m.id + ":roof");
const r3 = hash01(m.id + ":accent");

const KIND = (() => {
  switch (which) {
    case "villas_05": return "muelles_museum";
    case "villas_09": return "lafuente_floristas";
    case "villas_33": return "el_faro";
    case "villas_11": return "policia_local";
    case "villas_10": return "caballerizas";
    case "villas_08": return "casa_socorro";
    case "villas_35": return "franciscanos";
    case "villas_24": return "musica_cacho";
    case "villas_36": return "hotel_abba";
    case "villas_01":
    case "villas_02":
    case "villas_06":
    case "villas_12":
    case "villas_13": return "hotel";
    case "villas_16":
    case "villas_25":
    case "villas_26":
    case "villas_28":
    case "villas_29": return "residential_gem";
    default: return "villa";
  }
})();

// Grounding skirt strictly below m.skirt
const sk = min(-2.0, m.skirt - 0.15);

// Realistic height normalization per landmark & uphill terrain clearance
const computePartHeight = (rawTop, partIdx) => {
  if (KIND === "muelles_museum") return 4.2;
  if (KIND === "lafuente_floristas") return 4.6; // glass roof + ridge lantern reaches ~7.8 m!
  if (KIND === "el_faro") return 4.5;
  if (KIND === "policia_local") return 4.25; // octagonal spire reaches ~8.1 m!
  if (KIND === "caballerizas") return 6.0;   // clears uphill=2.3 m cleanly!
  if (which === "villas_03") return 6.4;     // Villa Sarita 1.5-story historic cottage villa
  if (which === "villas_18") return rawTop <= 4.5 ? 5.6 : 10.4; // Villa La Mexicanas (uphill=4.32 m!)
  if (which === "villas_25") return 5.8;     // El Parque de Trueba park pavilion
  if (which === "villas_26") return 6.0;     // Edificio Rema coastal pavilion
  if (which === "villas_31") return rawTop <= 4.5 ? 4.6 : 7.8; // Villa Carmen 2
  if (which === "villas_22") return rawTop <= 4.5 ? 4.4 : 11.0; // Villa Blanco + garden wing
  // General uphill protection
  let h = rawTop;
  if (m.uphill > 1.8 && h - m.uphill < 5.5) {
    h = max(h, ceil((m.uphill + 5.6) * 2) / 2);
  }
  return min(26.0, max(4.2, h));
};

const parts = m.parts.map((raw, idx) => {
  const norm = normalizePart(raw);
  const clampedTop = computePartHeight(raw.top, idx);
  const pole = findPole(norm.pts);
  const axis = principalAxis(norm.pts);
  const area = abs(area2D(norm.pts));
  const perim = perimeter2D(norm.pts);
  const compactness = (4 * PI * area) / max(1, perim * perim);
  return { ...norm, rawTop: raw.top, clampedTop, pole, axis, area, perim, compactness, idx };
});

for (let i = 0; i < parts.length; i++) {
  parts[i].edges = buildPartEdges(parts[i], i, parts);
}

let mainPart = parts[0];
for (const p of parts) {
  if (p.clampedTop > mainPart.clampedTop || (p.clampedTop === mainPart.clampedTop && p.area > mainPart.area)) {
    mainPart = p;
  }
}

// Adaptive complexity tiering so ALL 36 gems sit cleanly in ~900–3,550 tris & < 145 KB
const totalVerts = parts.reduce((t, p) => t + p.pts.length, 0);
const totalExposedPerim = parts.reduce(
  (t, p) => t + p.edges.reduce((acc, e) => acc + (!e.fullBuried && e.adjH < p.clampedTop - 0.3 ? e.len : 0), 0),
  0
);
const maxTop = parts.reduce((t, p) => max(t, p.clampedTop), 4.2);
const facadeArea = totalExposedPerim * maxTop;
const isUltra = totalVerts >= 60 || parts.length >= 6 || facadeArea > 2400;
const isVeryComplex = isUltra || totalVerts >= 32 || parts.length >= 5 || facadeArea > 1550;
const isComplex = isVeryComplex || totalVerts >= 20 || facadeArea > 1100 || totalExposedPerim > 88;
const isTallDense = maxTop >= 17.0 && totalExposedPerim >= 52;

const spacingScale =
  isUltra ? 1.56 :
  isVeryComplex ? 1.38 :
  isTallDense ? 1.24 :
  isComplex ? 1.16 :
  totalExposedPerim < 48 ? 0.86 : 1.0;

const minDetailEdge = isUltra ? 3.8 : isVeryComplex ? 3.2 : isTallDense ? 2.8 : isComplex ? 2.5 : 1.9;
const minBandEdge = isUltra ? 2.6 : isVeryComplex ? 1.8 : isComplex ? 1.2 : 0.65;

const edgeExposedAt = (e, y) => !((e.fullBuried && e.minAdjH >= y - 0.25) || e.adjH >= y - 0.25);

// ---------- Shared Reusable Architectural Components ----------

const addChimney = (cx, cy, baseY, topY, ang, poly, { bodyMat = PAL.chimneyBrick, capMat = PAL.limestone } = {}) => {
  if (!boxFitsInPoly(cx, cy, 0.54, 0.72, ang, poly, 0.14)) return;
  const w = 0.84, l = 1.20;
  worldBox(bodyMat, cx, cy, w, l, ang, baseY, topY, { roof: bodyMat });
  worldBox(capMat, cx, cy, w + 0.24, l + 0.24, ang, topY, topY + 0.22, { roof: capMat });
  worldBox(PAL.ironDark, cx, cy, w * 0.48, l * 0.56, ang, topY + 0.22, topY + 0.42, { roof: PAL.ironDark });
};

// Framed French/Villa/Hotel window with sill (+0.25 m), optional pediment (+0.27 m) & louvered shutters (+0.21 m)
const addWindow = (p, q, centerT, y0, w, h, st, {
  pediment = false,
  shutters = false,
  lintel = true,
  bronzeFrame = false,
  archTop = false,
  glassMat = st.glass,
} = {}) => {
  const y1 = y0 + h;
  const t0 = centerT - w / 2, t1 = centerT + w / 2;
  if (archTop && h >= 1.4 && w >= 0.85) {
    const r = w / 2;
    const ySpring = y1 - r * 0.85;
    edgeQuad(glassMat, p, q, t0, t1, 0.18, y0, ySpring);
    addArchSurround(st.stoneTrim ?? st.trim, glassMat, p, q, t0, t1, ySpring, 0.18, 0.26, 4, { keystone: true, glassD: 0.18 });
    edgeBox(st.stoneTrim ?? st.trim, p, q, t0 - 0.14, t1 + 0.14, 0, 0.26, y0 - 0.15, y0);
    if (!isVeryComplex) {
      edgeBox(st.stoneTrim ?? st.trim, p, q, t0 - 0.16, t0, 0, 0.23, y0, ySpring);
      edgeBox(st.stoneTrim ?? st.trim, p, q, t1, t1 + 0.16, 0, 0.23, y0, ySpring);
    }
    return;
  }

  // Main glass strictly at +0.18 m
  edgeQuad(glassMat, p, q, t0, t1, 0.18, y0, y1);

  if (bronzeFrame) {
    const fw = 0.08;
    edgeBox(PAL.bronze, p, q, t0 - fw, t1 + fw, 0, 0.23, y0 - fw, y0);
    if (!isUltra) edgeBox(PAL.bronze, p, q, t0 - fw, t1 + fw, 0, 0.23, y1, y1 + fw);
    if (!isVeryComplex) {
      edgeBox(PAL.bronze, p, q, t0 - fw, t0, 0, 0.22, y0, y1);
      edgeBox(PAL.bronze, p, q, t1, t1 + fw, 0, 0.22, y0, y1);
    }
    return;
  }

  const trimM = st.stoneTrim ?? st.trim;
  edgeBox(trimM, p, q, t0 - 0.13, t1 + 0.13, 0, 0.25, y0 - 0.15, y0);
  if (pediment && !isVeryComplex) {
    edgeBox(trimM, p, q, t0 - 0.15, t1 + 0.15, 0, 0.26, y1, y1 + 0.13);
    edgePediment(trimM, p, q, t0 - 0.13, t1 + 0.13, 0, 0.27, y1 + 0.13, y1 + 0.44);
  } else if (lintel && !isUltra) {
    edgeBox(trimM, p, q, t0 - 0.13, t1 + 0.13, 0, 0.24, y1, y1 + 0.15);
  }
  if (shutters && !isVeryComplex) {
    const shW = min(0.36, w * 0.32);
    edgeBox(st.shutter ?? PAL.shutterGreen, p, q, t0 - shW - 0.04, t0 - 0.04, 0, 0.21, y0, y1);
    edgeBox(st.shutter ?? PAL.shutterGreen, p, q, t1 + 0.04, t1 + shW + 0.04, 0, 0.21, y0, y1);
  }
};

// Window grid on span [span0, span1]
const addWindowSpan = (edge, span0, span1, floorYs, topY, st, opts = {}) => {
  const { p, q, adjH, isRoad } = edge;
  const usable = span1 - span0;
  if (usable < 1.05 || floorYs.length === 0) return;
  const baseSpacing = (opts.spacing ?? 3.0) * spacingScale * (isRoad ? 1.0 : 1.18);
  const count = max(1, min(isUltra ? 6 : isRoad ? 9 : 7, floor(usable / baseSpacing)));
  const step = usable / count;
  const w = min(opts.maxW ?? (isRoad ? 1.36 : 1.22), step * (opts.shutters ? 0.40 : 0.54));

  for (let fi = 0; fi < floorYs.length; fi++) {
    const fy = floorYs[fi];
    if (fy <= adjH + 0.30) continue;
    const wy0 = fy + (opts.sillOff ?? 0.68);
    const wy1 = min(topY - 0.48, wy0 + (opts.winH ?? 1.60));
    if (wy1 - wy0 < 0.85) continue;
    const rowShutters = Boolean(opts.shutters) && !isVeryComplex && (isRoad || fi === 0);
    const rowPediment = Boolean(opts.pediment) && !isVeryComplex && isRoad && (fi === 0 || (!isComplex && fi <= 2));
    const rowArch = Boolean(opts.archTop) && fi === 0 && isRoad;
    for (let k = 0; k < count; k++) {
      const c = span0 + (k + 0.5) * step;
      if (isUltra && !isRoad) {
        edgeQuad(st.glass, p, q, c - w / 2, c + w / 2, 0.18, wy0, wy1);
      } else {
        addWindow(p, q, c, wy0, w, wy1 - wy0, st, {
          pediment: rowPediment,
          shutters: rowShutters,
          lintel: opts.lintel ?? (!isVeryComplex),
          bronzeFrame: opts.bronzeFrame ?? false,
          archTop: rowArch,
        });
      }
    }
  }
};

// Alternating 3D beveled corner stone quoins (+0.22 m)
const addCornerQuoins = (part, yStartBase, topY, quoinMat, { maxCorners = isComplex ? 4 : 6 } = {}) => {
  if (isUltra) return;
  const edges = part.edges, n = edges.length;
  let added = 0;
  for (let i = 0; i < n && added < maxCorners; i++) {
    const ePrev = edges[(i - 1 + n) % n], eCurr = edges[i];
    if (!eCurr.convexStart || eCurr.sinStart < 0.50) continue;
    if (ePrev.len < 2.1 || eCurr.len < 2.1) continue;
    if (ePrev.fullBuried || eCurr.fullBuried) continue;
    if (ePrev.adjH >= topY - 0.5 || eCurr.adjH >= topY - 0.5) continue;
    if (!ePrev.isRoad && !eCurr.isRoad && added >= 2) continue;
    added++;
    const yStart = max(yStartBase + 0.20, max(ePrev.adjH, eCurr.adjH) + 0.30);
    const stepH = isVeryComplex ? 1.55 : isComplex ? 1.25 : 0.98;
    const blockH = 0.48;
    let idx = 0;
    for (let y = yStart; y + blockH <= topY - 0.42; y += stepH, idx++) {
      const longSide = idx % 2 === 0;
      const wA = longSide ? 0.56 : 0.32;
      const wB = longSide ? 0.32 : 0.56;
      edgeBox(quoinMat, ePrev.p, ePrev.q, ePrev.len - wA, ePrev.len + 0.10, 0, 0.22, y, y + blockH);
      edgeBox(quoinMat, eCurr.p, eCurr.q, -0.10, wB, 0, 0.22, y, y + blockH);
    }
  }
};

// White Wooden Cantabrian Galería / Mirador (+0.80 m deep, glass at +0.98 m!)
const addCantabrianGaleria = (edge, centerT, y0, y1, bayW, st, { roofCap = true, depth = 0.80 } = {}) => {
  const { p, q } = edge;
  const t0 = centerT - bayW / 2, t1 = centerT + bayW / 2;
  if (y1 - y0 < 2.0 || bayW < 1.6) return;

  // Stepped stone corbel brackets supporting the galería
  edgeBox(st.stoneTrim ?? st.trim, p, q, t0 - 0.08, t1 + 0.08, 0, depth + 0.08, y0 - 0.24, y0);
  edgeBox(st.stoneTrim ?? st.trim, p, q, t0 + 0.12, t1 - 0.12, 0, depth * 0.54, y0 - 0.50, y0 - 0.24);

  // Crisp bright-white wooden galería body (+0.80 m)
  edgeBox(PAL.trimWhite, p, q, t0, t1, 0, depth, y0, y1);

  const spanH = y1 - y0;
  const tiers = max(1, min(isVeryComplex ? 3 : 4, Math.round(spanH / 3.1)));
  const tierH = spanH / tiers;
  for (let ti = 0; ti < tiers; ti++) {
    const gy0 = y0 + ti * tierH + 0.56;
    const gy1 = y0 + (ti + 1) * tierH - 0.26;
    if (gy1 - gy0 < 0.95) continue;
    // Panoramic glazing STRICTLY +0.18 m proud of galería face (= depth + 0.18 m!)
    edgeQuad(st.glass, p, q, t0 + 0.16, t1 - 0.16, depth + 0.18, gy0, gy1);
    // Crisp white vertical mullions strictly proud of glass (+0.18..+0.24 m)
    const m1 = mix(t0 + 0.16, t1 - 0.16, 0.33);
    const m2 = mix(t0 + 0.16, t1 - 0.16, 0.67);
    edgeBox(PAL.trimWhite, p, q, m1 - 0.045, m1 + 0.045, depth + 0.18, depth + 0.24, gy0, gy1);
    edgeBox(PAL.trimWhite, p, q, m2 - 0.045, m2 + 0.045, depth + 0.18, depth + 0.24, gy0, gy1);
    if (!isVeryComplex) {
      const ty = gy1 - 0.36;
      edgeBox(PAL.trimWhite, p, q, t0 + 0.14, t1 - 0.14, depth + 0.18, depth + 0.24, ty - 0.035, ty + 0.035);
    }
  }

  // Crowning cornice & optional pitched cap roof
  edgeBox(PAL.trimWhite, p, q, t0 - 0.12, t1 + 0.12, 0, depth + 0.16, y1 - 0.16, y1 + 0.10);
  if (roofCap) {
    edgeSlopeWedge(st.roof, PAL.concreteWhite, PAL.trimWhite, p, q, t0 - 0.14, t1 + 0.14, y1 + 0.62, y1 + 0.10, 0, depth + 0.22);
  }
};

// Wrought-iron Balcón Corrido (+0.64 m) with underside stone corbels & pedimented French doors!
const addIronBalcony = (edge, t0, t1, fy, topY, st, { pediment = true, depth = 0.64 } = {}) => {
  const { p, q } = edge;
  const bw = t1 - t0;
  if (bw < 1.35 || fy + 2.0 > topY) return;
  const railH = 0.96;

  // Molded stone slab + decorative underside corbels
  edgeBox(st.stoneTrim ?? st.trim, p, q, t0, t1, 0, depth, fy - 0.20, fy);
  if (!isVeryComplex) {
    const cCount = bw >= 4.0 ? 3 : 2;
    for (let ck = 0; ck < cCount; ck++) {
      const cx = mix(t0 + 0.28, t1 - 0.28, cCount === 1 ? 0.5 : ck / (cCount - 1));
      edgeBox(st.stoneTrim ?? st.trim, p, q, cx - 0.10, cx + 0.10, 0, depth * 0.72, fy - 0.42, fy - 0.20);
    }
  }
  // Crisp wrought-iron railing top bar, bottom bar, end posts & rhythmic pickets (with back faces!)
  edgeBox(PAL.ironDark, p, q, t0, t1, depth - 0.08, depth, fy + railH - 0.08, fy + railH, { back: true });
  edgeBox(PAL.ironDark, p, q, t0, t1, depth - 0.07, depth - 0.01, fy + 0.06, fy + 0.14, { back: true });
  const posts = (isVeryComplex || isTallDense) ? 2 : min(4, max(2, floor(bw / 1.5) + 1));
  for (let pk = 0; pk < posts; pk++) {
    const px = mix(t0 + 0.05, t1 - 0.05, pk / max(1, posts - 1));
    edgeBox(PAL.ironDark, p, q, px - 0.035, px + 0.035, depth - 0.07, depth - 0.01, fy, fy + railH - 0.08, { back: true });
  }
  if (!isComplex && !isTallDense) {
    edgeBox(PAL.ironDark, p, q, t0, t0 + 0.06, 0.06, depth, fy + railH - 0.08, fy + railH, { back: true });
    edgeBox(PAL.ironDark, p, q, t1 - 0.06, t1, 0.06, depth, fy + railH - 0.08, fy + railH, { back: true });
  }

  // Tall French balcony doors strictly at +0.18 m (starting cleanly above any plinth belt course!)
  const doors = max(1, min(isVeryComplex || isTallDense ? 3 : 4, floor(bw / (2.7 * spacingScale))));
  const dStep = bw / doors;
  const dw = min(1.24, dStep * 0.54);
  const dBot = fy + 0.18;
  const dTop = min(topY - 0.45, fy + 2.18);
  for (let dk = 0; dk < doors; dk++) {
    const dc = t0 + (dk + 0.5) * dStep;
    edgeQuad(st.glass, p, q, dc - dw / 2, dc + dw / 2, 0.18, dBot, dTop);
    if (pediment && !isVeryComplex && !isTallDense) {
      edgeBox(st.stoneTrim ?? st.trim, p, q, dc - dw / 2 - 0.12, dc + dw / 2 + 0.12, 0, 0.25, dTop, dTop + 0.12);
      edgePediment(st.stoneTrim ?? st.trim, p, q, dc - dw / 2 - 0.10, dc + dw / 2 + 0.10, 0, 0.26, dTop + 0.12, dTop + 0.40);
    } else if (!isUltra) {
      edgeBox(st.stoneTrim ?? st.trim, p, q, dc - dw / 2 - 0.10, dc + dw / 2 + 0.10, 0, 0.24, dTop, dTop + 0.14);
    }
  }
};

// Cantilevered Contemporary Coastal/Hotel Balcony (+0.70 m) with glass balustrade & bronze handrail
const addModernBalcony = (edge, t0, t1, fy, topY, st, { depth = 0.70 } = {}) => {
  const { p, q } = edge;
  const bw = t1 - t0;
  if (bw < 1.8 || fy + 2.0 > topY) return;
  const railH = 0.98;
  edgeBox(st.trim, p, q, t0, t1, 0, depth, fy - 0.22, fy);
  edgeBox(PAL.glassBalcony, p, q, t0 + 0.08, t1 - 0.08, depth - 0.09, depth - 0.03, fy + 0.08, fy + railH - 0.08, { back: true });
  edgeBox(PAL.bronze, p, q, t0, t1, depth - 0.10, depth + 0.01, fy + railH - 0.08, fy + railH, { back: true });
  if (!isVeryComplex && !isTallDense) {
    edgeBox(PAL.bronze, p, q, t0, t0 + 0.07, 0.06, depth, fy, fy + railH, { back: true });
    edgeBox(PAL.bronze, p, q, t1 - 0.07, t1, 0.06, depth, fy, fy + railH, { back: true });
  }
  const doors = max(1, min(isUltra ? 4 : isTallDense ? 5 : 6, floor((bw - 0.4) / (3.4 * spacingScale))));
  const step = (bw - 0.4) / doors;
  const dw = min(1.85, step * 0.64);
  const dBot = fy + 0.18;
  const dTop = min(topY - 0.45, fy + 2.18);
  for (let k = 0; k < doors; k++) {
    const dc = t0 + 0.2 + (k + 0.5) * step;
    edgeQuad(st.glass, p, q, dc - dw / 2, dc + dw / 2, 0.18, dBot, dTop);
    edgeBox(PAL.bronze, p, q, dc - dw / 2 - 0.08, dc + dw / 2 + 0.08, 0, 0.23, dTop, dTop + 0.11);
  }
};

// Belle Époque Paired-Column Entrance Porch (+1.08 m) with grounded steps anchored to `sk`!
const addVillaPorch = (edge, plinthH, centerT, st) => {
  const { p, q } = edge;
  const porchW = min(3.8, max(2.7, edge.len * 0.30));
  const t0 = centerT - porchW / 2, t1 = centerT + porchW / 2;
  const porchD = 1.08;
  const landingY = max(0.46, min(m.uphill * 0.30, plinthH - 2.65));

  // Grounded stone plinth & cascading steps down to `sk` (zero floating!)
  edgeBox(st.plinth, p, q, t0 - 0.14, t1 + 0.14, 0, porchD + 0.16, sk, landingY);
  edgeBox(st.stoneTrim ?? st.trim, p, q, t0 - 0.16, t1 + 0.16, 0, porchD + 0.20, landingY, landingY + 0.10);
  edgeBox(st.stoneTrim ?? st.trim, p, q, t0 + 0.24, t1 - 0.24, porchD + 0.18, porchD + 0.54, sk, landingY - 0.16);
  edgeBox(st.stoneTrim ?? st.trim, p, q, t0 + 0.24, t1 - 0.24, porchD + 0.54, porchD + 0.88, sk, landingY - 0.36);

  const pedTop = landingY + 0.62;
  const capBot = plinthH - 0.42;
  for (const side of [t0 + 0.30, t1 - 0.30]) {
    edgeBox(st.trim, p, q, side - 0.26, side + 0.26, porchD - 0.32, porchD + 0.04, landingY + 0.10, pedTop, { back: true });
    // Paired slender white Belle Époque columns
    edgeBox(st.trim, p, q, side - 0.20, side - 0.04, porchD - 0.24, porchD - 0.06, pedTop, capBot, { back: true });
    edgeBox(st.trim, p, q, side + 0.04, side + 0.20, porchD - 0.24, porchD - 0.06, pedTop, capBot, { back: true });
    edgeBox(st.trim, p, q, side - 0.26, side + 0.26, porchD - 0.30, porchD + 0.02, capBot, plinthH - 0.22, { back: true });
  }

  // Entablature + pitched slate/terracotta porch canopy
  edgeBox(st.trim, p, q, t0 - 0.18, t1 + 0.18, 0, porchD + 0.22, plinthH - 0.22, plinthH + 0.10);
  edgeSlopeWedge(st.roof, PAL.concreteWhite, st.trim, p, q, t0 - 0.20, t1 + 0.20, plinthH + 0.72, plinthH + 0.10, 0, porchD + 0.28);

  // Welcoming villa doorway behind porch (+0.18 m)
  const doorW = min(1.44, porchW * 0.44);
  const doorTop = min(plinthH - 0.46, landingY + 2.25);
  edgeBox(PAL.chestnutDoor, p, q, centerT - doorW / 2, centerT + doorW / 2, 0, 0.18, landingY + 0.10, landingY + 1.05);
  edgeQuad(PAL.glassEntry, p, q, centerT - doorW / 2 + 0.14, centerT + doorW / 2 - 0.14, 0.18, landingY + 1.05, doorTop);
  edgeBox(st.stoneTrim ?? st.trim, p, q, centerT - doorW / 2 - 0.16, centerT - doorW / 2, 0, 0.24, landingY + 0.10, doorTop);
  edgeBox(st.stoneTrim ?? st.trim, p, q, centerT + doorW / 2, centerT + doorW / 2 + 0.16, 0, 0.24, landingY + 0.10, doorTop);
  edgeBox(st.stoneTrim ?? st.trim, p, q, centerT - doorW / 2 - 0.20, centerT + doorW / 2 + 0.20, 0, 0.28, doorTop, doorTop + 0.20);

  return [t0 - 0.36, t1 + 0.36];
};

// Grand Hotel Cantilevered Entrance Marquee (+1.12 m) with brass/bronze fascia & glazed revolving/double entry!
const addHotelMarquee = (edge, plinthH, centerT, st, { depth = 1.14, width = min(4.8, max(3.2, edge.len * 0.34)), withPiers = true } = {}) => {
  const { p, q } = edge;
  const t0 = centerT - width / 2, t1 = centerT + width / 2;
  const baseFloorY = m.uphill >= 3.5 ? min(plinthH - 3.0, m.uphill * 0.45) : 0.15;
  const canY0 = plinthH - 0.48, canY1 = plinthH - 0.04;

  // Bold cantilevered steel/bronze hotel marquee canopy (+1.14 m) with brass trim band & light underside
  edgeBox(PAL.bronze, p, q, t0 - 0.18, t1 + 0.18, 0, depth, canY0, canY1);
  edgeBox(PAL.brass, p, q, t0 - 0.22, t1 + 0.22, depth - 0.06, depth + 0.06, canY0 + 0.10, canY1 - 0.10, { back: true });
  edgeBox(PAL.limestoneLt, p, q, t0 - 0.08, t1 + 0.08, 0.12, depth - 0.10, canY0 - 0.06, canY0);

  // Diagonal tension rods or grounded stone/bronze portal piers down to `sk`
  if (withPiers) {
    edgeBox(PAL.bronze, p, q, t0 + 0.08, t0 + 0.30, depth - 0.34, depth - 0.12, sk, canY0, { back: true });
    edgeBox(PAL.bronze, p, q, t1 - 0.30, t1 - 0.08, depth - 0.34, depth - 0.12, sk, canY0, { back: true });
  }

  // Glazed hotel entrance vestibule (+0.18 m) framed in bronze & brass
  const dW = min(width * 0.68, 3.2);
  const dTop = min(canY0 - 0.26, baseFloorY + 2.75);
  edgeQuad(PAL.glassEntry, p, q, centerT - dW / 2, centerT + dW / 2, 0.18, baseFloorY, dTop);
  edgeBox(PAL.bronze, p, q, centerT - dW / 2 - 0.14, centerT - dW / 2, 0, 0.25, sk, dTop);
  edgeBox(PAL.bronze, p, q, centerT + dW / 2, centerT + dW / 2 + 0.14, 0, 0.25, sk, dTop);
  edgeBox(PAL.bronze, p, q, centerT - dW / 2 - 0.16, centerT + dW / 2 + 0.16, 0, 0.26, dTop, dTop + 0.16);
  // Central brass mullion
  edgeBox(PAL.brass, p, q, centerT - 0.04, centerT + 0.04, 0.18, 0.24, baseFloorY, dTop);

  return [t0 - 0.38, t1 + 0.38];
};

// ---------- Arched & Gabled Roof Dormers (Buhardillas), Concave-Safe Cantabrian Roofs & Cupolas ----------

// Authentic arched or gabled Belle Époque Buhardilla inset cleanly inside footprint
const addBuhardilla = (edge, poly, roofBaseY, roofRise, st, { arched = true, onSkirt = false } = {}) => {
  const { p, q, len, ux, uy, nx, ny } = edge;
  const minDormerLen = which === "villas_03" ? 3.8 : 4.8;
  if (len < minDormerLen || roofRise < 1.35) return;

  const count = len >= 14.0 && !isComplex ? 2 : 1;
  for (let dk = 0; dk < count; dk++) {
    const centerT = count === 1 ? len * 0.5 : mix(len * 0.28, len * 0.72, dk);
    const dw = 1.56;
    // On overhanging roof skirt (which slopes from +overhang at roofBaseY to 0 at roofBaseY+roofRise),
    // place buhardilla breaking cleanly proud of the roof slope (dFront = +0.26) so glass (+0.44) NEVER clips the skirt!
    const dFront = onSkirt ? 0.26 : -0.36;
    const dBack = onSkirt ? -1.45 : -2.05;
    const checkMidD = onSkirt ? -0.65 : (dFront + dBack) / 2;
    const cx = p[0] + ux * centerT + nx * checkMidD;
    const cy = p[1] + uy * centerT + ny * checkMidD;
    const ang = atan2(uy, ux);
    if (!boxFitsInPoly(cx, cy, dw * 0.56, 0.65, ang, poly, 0.14)) continue;

    const dy0 = roofBaseY + (onSkirt ? 0.35 : 0.25);
    const dy1 = roofBaseY + min(roofRise + (onSkirt ? 0.35 : 0.15), 2.00);
    const t0 = centerT - dw / 2, t1 = centerT + dw / 2;
    const bodyMat = st.useSlate ? PAL.trimWhite : st.wall;

    // Dormer cheek box
    edgeBox(bodyMat, p, q, t0, t1, dBack, dFront, dy0, dy1, { back: true });
    // Dormer glass STRICTLY +0.18 m proud of front wall!
    const wPad = 0.26;
    edgeQuad(st.glass, p, q, t0 + wPad, t1 - wPad, dFront + 0.18, dy0 + 0.26, dy1 - 0.18);
    edgeBox(st.trim, p, q, t0 + wPad - 0.08, t1 - wPad + 0.08, dFront, dFront + 0.24, dy0 + 0.14, dy0 + 0.26);

    if (arched) {
      // Arched zinc/stone Belle Époque dormer hood + barrel roof!
      const hoodR = dw * 0.52;
      const segs = 4;
      for (let i = 0; i < segs; i++) {
        const a0 = PI - (i / segs) * PI, a1 = PI - ((i + 1) / segs) * PI;
        const f0 = edgePt(p, q, centerT + hoodR * cos(a0), dFront + 0.18, dy1 + hoodR * 0.85 * sin(a0));
        const f1 = edgePt(p, q, centerT + hoodR * cos(a1), dFront + 0.18, dy1 + hoodR * 0.85 * sin(a1));
        const b0 = edgePt(p, q, centerT + hoodR * cos(a0), dBack - 0.08, dy1 + hoodR * 0.85 * sin(a0));
        const b1 = edgePt(p, q, centerT + hoodR * cos(a1), dBack - 0.08, dy1 + hoodR * 0.85 * sin(a1));
        const fc = edgePt(p, q, centerT, dFront + 0.12, dy1);
        const pf0 = edgePt(p, q, centerT + (hoodR - 0.08) * cos(a0), dFront + 0.12, dy1 + (hoodR - 0.08) * 0.85 * sin(a0));
        const pf1 = edgePt(p, q, centerT + (hoodR - 0.08) * cos(a1), dFront + 0.12, dy1 + (hoodR - 0.08) * 0.85 * sin(a1));
        s.quad(st.ridge ?? PAL.zincLight, b0, f0, f1, b1);
        s.tri(bodyMat, fc, pf1, pf0);
      }
      // Front arch trim molding
      addArchSurround(st.trim, null, p, q, t0 + 0.08, t1 - 0.08, dy1 - 0.04, 0.14, dFront + 0.24, 4, { keystone: false, d0: dFront });
    } else {
      const peakY = dy1 + 0.66;
      const fL = edgePt(p, q, t0 - 0.16, dFront + 0.18, dy1 - 0.04);
      const fR = edgePt(p, q, t1 + 0.16, dFront + 0.18, dy1 - 0.04);
      const fP = edgePt(p, q, centerT, dFront + 0.18, peakY);
      const bL = edgePt(p, q, t0 - 0.16, dBack - 0.08, dy1 - 0.04);
      const bR = edgePt(p, q, t1 + 0.16, dBack - 0.08, dy1 - 0.04);
      const bP = edgePt(p, q, centerT, dBack - 0.08, peakY);
      s.tri(bodyMat, edgePt(p, q, t0, dFront, dy1), edgePt(p, q, t1, dFront, dy1), edgePt(p, q, centerT, dFront, peakY));
      s.quad(st.roof, bL, fL, fP, bP);
      s.quad(st.roof, fR, bR, bP, fP);
      s.bar(st.eave, fL, fP, 0.11, 0.13);
      s.bar(st.eave, fR, fP, 0.11, 0.13);
    }
  }
};

// Concave-safe overhanging sloped roof skirt (100% safe on ANY L/U/T/courtyard/28-pt polygon!)
const addOverhangingRoofSkirt = (roofMat, soffitMat, fasciaMat, pts, edges, y0, y1, overhang, { skipTiny = false } = {}) => {
  const active = new Map();
  for (const e of edges) {
    if (e.len < 0.05) continue;
    const buriedAtRoof = (e.fullBuried && e.minAdjH >= y0 - 0.15) || e.adjH >= y1 - 0.15;
    if (buriedAtRoof) {
      if (!e.fullBuried || e.minAdjH < y1) {
        s.quad(roofMat, at(...e.p, y0), at(...e.q, y0), at(...e.q, y1), at(...e.p, y1));
      }
      continue;
    }
    const ov = (skipTiny && e.len < 1.2) ? min(overhang, 0.28) : overhang;
    active.set(e.i, { e, ov });
    const p2 = [e.p[0] + e.nx * ov, e.p[1] + e.ny * ov];
    const q2 = [e.q[0] + e.nx * ov, e.q[1] + e.ny * ov];
    s.quad(roofMat, at(...p2, y0), at(...q2, y0), at(...e.q, y1), at(...e.p, y1));
    s.quad(soffitMat, at(...e.p, y0), at(...e.q, y0), at(...q2, y0), at(...p2, y0));
    if (e.len >= minBandEdge) {
      edgeBox(fasciaMat, e.p, e.q, 0, e.len, ov - 0.10, ov + 0.02, y0 - 0.18, y0 + 0.04, { back: true });
    }
  }
  const n = edges.length;
  for (const { e, ov } of active.values()) {
    const prev = edges[(e.i - 1 + n) % n];
    const next = edges[(e.i + 1) % n];
    const p2 = [e.p[0] + e.nx * ov, e.p[1] + e.ny * ov];
    const q2 = [e.q[0] + e.nx * ov, e.q[1] + e.ny * ov];
    if (!active.has(prev.i)) {
      s.tri(roofMat, at(...e.p, y0), at(...p2, y0), at(...e.p, y1));
    } else {
      const cr = prev.ux * e.uy - prev.uy * e.ux;
      if (cr > 0.12) {
        const prevOv = active.get(prev.i).ov;
        const pp2 = [e.p[0] + prev.nx * prevOv, e.p[1] + prev.ny * prevOv];
        s.tri(roofMat, at(...pp2, y0), at(...p2, y0), at(...e.p, y1));
        s.tri(soffitMat, at(...e.p, y0), at(...p2, y0), at(...pp2, y0));
      }
    }
    if (!active.has(next.i)) {
      s.tri(roofMat, at(...q2, y0), at(...e.q, y0), at(...e.q, y1));
    }
  }
  lid(roofMat, pts, y1);
};

// Concave-safe Cantabrian pitched roof (gable, strict upward-normal hip, or overhanging skirt + pitched crown)
const addCantabrianRoof = (part, topY, st, {
  isMain = false,
  overhang = 0.50,
  dormers = true,
  archedDormers = true,
  mansard = false,
  chimneys = true,
  allowGable = true,
} = {}) => {
  const { pts, pole, axis, area, compactness, edges } = part;
  const roofMat = st.roof;

  // Crisp cornice molding beneath eaves
  perimeterBand(st.eave, edges, topY - 0.30, topY, 0.34, { minLen: minBandEdge });

  // 1. True pitched GABLE roof with deep overhanging eaves & bargeboards on clean 4-vertex rectangles
  if (allowGable && !mansard && pts.length === 4 && axis.major >= axis.minor * 1.06 && axis.minor <= 18) {
    const eLens = [0, 1, 2, 3].map((i) => hypot(pts[(i + 1) % 4][0] - pts[i][0], pts[(i + 1) % 4][1] - pts[i][1]));
    const eaveA = (eLens[0] + eLens[2]) >= (eLens[1] + eLens[3]) ? 0 : 1;
    const p0 = pts[eaveA], p1 = pts[(eaveA + 1) % 4], p2 = pts[(eaveA + 2) % 4], p3 = pts[(eaveA + 3) % 4];
    const e0 = edges[eaveA], e1 = edges[(eaveA + 1) % 4], e2 = edges[(eaveA + 2) % 4], e3 = edges[(eaveA + 3) % 4];

    const ridgeH = min(3.7, max(2.1, axis.minor * (st.useSlate ? 0.28 : 0.24)));
    const yBase = topY;
    const yPeak = yBase + ridgeH;
    const vergeOv = 0.36;
    const gDirX = e0.ux, gDirY = e0.uy;
    const r0Pt = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2];
    const r1Pt = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    const r0Ov = [r0Pt[0] - gDirX * vergeOv, r0Pt[1] - gDirY * vergeOv];
    const r1Ov = [r1Pt[0] + gDirX * vergeOv, r1Pt[1] + gDirY * vergeOv];
    const o0 = [p0[0] + e0.nx * overhang - gDirX * vergeOv, p0[1] + e0.ny * overhang - gDirY * vergeOv];
    const o1 = [p1[0] + e0.nx * overhang + gDirX * vergeOv, p1[1] + e0.ny * overhang + gDirY * vergeOv];
    const o2 = [p2[0] + e2.nx * overhang + gDirX * vergeOv, p2[1] + e2.ny * overhang + gDirY * vergeOv];
    const o3 = [p3[0] + e2.nx * overhang - gDirX * vergeOv, p3[1] + e2.ny * overhang - gDirY * vergeOv];

    s.quad(roofMat, at(...o0, yBase), at(...o1, yBase), at(...r1Ov, yPeak), at(...r0Ov, yPeak));
    s.quad(roofMat, at(...o2, yBase), at(...o3, yBase), at(...r0Ov, yPeak), at(...r1Ov, yPeak));
    s.quad(st.soffit, at(...p0, yBase), at(...p1, yBase), at(...o1, yBase), at(...o0, yBase));
    s.quad(st.soffit, at(...p2, yBase), at(...p3, yBase), at(...o3, yBase), at(...o2, yBase));
    s.bar(st.eave, at(...o0, yBase - 0.08), at(...o1, yBase - 0.08), 0.14, 0.22);
    s.bar(st.eave, at(...o2, yBase - 0.08), at(...o3, yBase - 0.08), 0.14, 0.22);
    s.tri(st.wall, at(...p1, yBase), at(...p2, yBase), at(...r1Pt, yPeak));
    s.tri(st.wall, at(...p3, yBase), at(...p0, yBase), at(...r0Pt, yPeak));

    if (ridgeH >= 2.0 && e1.len >= 4.5) {
      for (const ge of [e1, e3]) {
        if (!ge.fullBuried && ge.adjH < yBase) {
          addWindow(ge.p, ge.q, ge.len * 0.5, yBase + 0.42, 1.05, min(1.15, ridgeH * 0.48), st, { lintel: true });
        }
      }
    }
    const bargeMat = st.useSlate ? PAL.trimWhite : PAL.oakDark;
    s.bar(bargeMat, at(...o1, yBase - 0.04), at(...r1Ov, yPeak + 0.04), 0.18, 0.24);
    s.bar(bargeMat, at(...o2, yBase - 0.04), at(...r1Ov, yPeak + 0.04), 0.18, 0.24);
    s.bar(bargeMat, at(...o3, yBase - 0.04), at(...r0Ov, yPeak + 0.04), 0.18, 0.24);
    s.bar(bargeMat, at(...o0, yBase - 0.04), at(...r0Ov, yPeak + 0.04), 0.18, 0.24);
    s.bar(st.ridge, at(...r0Ov, yPeak + 0.09), at(...r1Ov, yPeak + 0.09), 0.28, 0.22);

    if (dormers) {
      for (const ev of [e0, e2]) {
        if (ev.isRoad && !ev.fullBuried && ev.len >= 5.2) addBuhardilla(ev, pts, yBase, ridgeH, st, { arched: archedDormers });
      }
    }
    if (chimneys) {
      const chX = mix(r0Pt[0], r1Pt[0], 0.34), chY = mix(r0Pt[1], r1Pt[1], 0.34);
      addChimney(chX, chY, yBase + ridgeH * 0.35, yPeak + 0.90, axis.ang, pts);
    }
    return yPeak;
  }

  // 2. Strict upward-normal overhanging HIP or MANSARD roof
  const yBase = topY;
  const ca = cos(axis.ang), sa = sin(axis.ang);
  const fMajor = mansard ? 0.78 : 0.70;
  const fMinor = mansard ? 0.68 : 0.30;
  const anisoRing = pts.map(([x, y]) => {
    const rx = x - pole.x, ry = y - pole.y;
    const u = (rx * ca + ry * sa) * fMajor;
    const v = (-rx * sa + ry * ca) * fMinor;
    return [pole.x + u * ca - v * sa, pole.y + u * sa + v * ca];
  });
  const uniformRing = pts.map(([x, y]) => [mix(pole.x, x, mansard ? 0.72 : 0.50), mix(pole.y, y, mansard ? 0.72 : 0.50)]);
  const chosenTop = isValidRoofInset(pts, anisoRing)
    ? anisoRing
    : isValidRoofInset(pts, uniformRing)
    ? uniformRing
    : null;

  if (chosenTop && compactness >= 0.36 && pole.r >= 1.9) {
    const pitchH = mansard
      ? min(2.7, max(2.1, pole.r * 0.34))
      : min(3.7, max(1.9, pole.r * (st.useSlate ? 0.38 : 0.32)));
    const yPeak = yBase + pitchH;

    const active = new Map();
    for (const e of edges) {
      if (e.len < 0.05) continue;
      const ta = chosenTop[e.i], tb = chosenTop[(e.i + 1) % pts.length];
      const buriedAtRoof = (e.fullBuried && e.minAdjH >= yBase - 0.15) || e.adjH >= yPeak - 0.1;
      if (buriedAtRoof) {
        s.quad(roofMat, at(...e.p, yBase), at(...e.q, yBase), at(...tb, yPeak), at(...ta, yPeak));
        continue;
      }
      active.set(e.i, e);
      const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
      const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
      s.quad(roofMat, at(...p2, yBase), at(...q2, yBase), at(...tb, yPeak), at(...ta, yPeak));
      s.quad(st.soffit, at(...e.p, yBase), at(...e.q, yBase), at(...q2, yBase), at(...p2, yBase));
      if (e.len >= minBandEdge) {
        edgeBox(st.eave, e.p, e.q, 0, e.len, overhang - 0.10, overhang + 0.02, yBase - 0.18, yBase + 0.04, { back: true });
      }
    }
    const n = edges.length;
    const upSafeTri = (mMat, pA, pB, pC) => {
      const u = [pB[0] - pA[0], pB[1] - pA[1], pB[2] - pA[2]];
      const w = [pC[0] - pA[0], pC[1] - pA[1], pC[2] - pA[2]];
      const ny = u[2] * w[0] - u[0] * w[2];
      if (ny < 0) s.tri(mMat, pA, pC, pB);
      else s.tri(mMat, pA, pB, pC);
    };
    for (const e of active.values()) {
      const prev = edges[(e.i - 1 + n) % n];
      const next = edges[(e.i + 1) % n];
      const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
      const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
      const ti = chosenTop[e.i], tj = chosenTop[(e.i + 1) % n];
      if (!active.has(prev.i)) {
        upSafeTri(roofMat, at(...e.p, yBase), at(...p2, yBase), at(...ti, yPeak));
      } else {
        const cr = prev.ux * e.uy - prev.uy * e.ux;
        if (cr > 0.12) {
          const pp2 = [e.p[0] + prev.nx * overhang, e.p[1] + prev.ny * overhang];
          upSafeTri(roofMat, at(...pp2, yBase), at(...p2, yBase), at(...ti, yPeak));
          s.tri(st.soffit, at(...e.p, yBase), at(...p2, yBase), at(...pp2, yBase));
        }
      }
      if (!active.has(next.i)) {
        upSafeTri(roofMat, at(...q2, yBase), at(...e.q, yBase), at(...tj, yPeak));
      }
    }
    lid(mansard ? PAL.zincDark : roofMat, chosenTop, yPeak);

    // Zinc deck cresting rail around mansard crown
    if (mansard && !isVeryComplex) {
      for (let i = 0; i < chosenTop.length; i++) {
        const a = chosenTop[i], b = chosenTop[(i + 1) % chosenTop.length];
        if (hypot(b[0] - a[0], b[1] - a[1]) >= 1.5) {
          s.bar(PAL.zincLight, at(...a, yPeak + 0.16), at(...b, yPeak + 0.16), 0.12, 0.24);
        }
      }
    }

    if (dormers) {
      const minRLen = which === "villas_03" ? 3.8 : 5.0;
      const roadEdges = edges
        .filter((e) => e.isRoad && edgeExposedAt(e, yBase) && e.len >= minRLen)
        .sort((a, b) => b.len - a.len)
        .slice(0, isComplex ? 1 : 2);
      for (const re of roadEdges) addBuhardilla(re, pts, yBase, pitchH, st, { arched: archedDormers, onSkirt: false });
    }
    if (chimneys) {
      const off = min(pole.r * 0.28, 2.6);
      addChimney(pole.x + ca * off, pole.y + sa * off, yBase, yPeak + 0.85, axis.ang, pts);
      if (area > 240 && !isComplex) addChimney(pole.x - ca * off, pole.y - sa * off, yBase, yPeak + 0.72, axis.ang, pts);
    }
    return yPeak;
  }

  // 3. Concave-safe overhanging sloped roof skirt + inscribed pitched hipped crown
  const skirtRise = mansard ? 2.20 : st.useSlate ? 1.85 : 1.60;
  addOverhangingRoofSkirt(roofMat, st.soffit, st.eave, pts, edges, yBase, yBase + skirtRise, overhang, {
    skipTiny: isVeryComplex || pts.length >= 20,
  });

  if (dormers && !isUltra) {
    const roadEdges = edges
      .filter((e) => e.isRoad && edgeExposedAt(e, yBase) && e.len >= 5.4)
      .sort((a, b) => b.len - a.len)
      .slice(0, isVeryComplex ? 1 : 2);
    for (const re of roadEdges) addBuhardilla(re, pts, yBase, skirtRise + 0.25, st, { arched: archedDormers, onSkirt: true });
  }

  if (pole.r >= 2.2 && (isMain || area >= 130)) {
    const pw = max(2.8, min(pole.r * 1.24, axis.minor * 0.64));
    const pl = max(3.2, min(pole.r * 1.40, axis.major * 0.60));
    if (boxFitsInPoly(pole.x, pole.y, pl * 0.50, pw * 0.50, axis.ang, pts, 0.15)) {
      const baseH = mansard ? 0.55 : 0.75;
      const hipH = st.useSlate ? 2.15 : 1.65;
      const pavY0 = yBase + skirtRise;
      const pavPts = worldBox(st.wall, pole.x, pole.y, pl, pw, axis.ang, pavY0, pavY0 + baseH, { capTop: false });
      const topPts = pavPts.map(([x, y]) => [mix(pole.x, x, 0.36), mix(pole.y, y, 0.36)]);
      for (let i = 0; i < 4; i++) {
        const a = pavPts[i], b = pavPts[(i + 1) % 4], ra = topPts[i], rb = topPts[(i + 1) % 4];
        s.quad(roofMat, at(...a, pavY0 + baseH), at(...b, pavY0 + baseH), at(...rb, pavY0 + baseH + hipH), at(...ra, pavY0 + baseH + hipH));
      }
      lid(roofMat, topPts, pavY0 + baseH + hipH);
      if (chimneys) {
        addChimney(pole.x + ca * (pl * 0.20), pole.y + sa * (pl * 0.20), pavY0 + baseH, pavY0 + baseH + hipH + 1.0, axis.ang, pts);
      }
      return pavY0 + baseH + hipH;
    }
  }

  if (chimneys && isMain && pole.r >= 1.1) {
    addChimney(pole.x, pole.y, yBase + skirtRise * 0.5, yBase + skirtRise + 1.4, axis.ang, pts);
  }
  return yBase + skirtRise;
};

// Signature Octagonal Corner Turret / Belle Époque Cupola (perpendicular glass clearance >= +0.20 m!)
const addCornerTurret = (part, plinthH, topY, st, { isGrandCupola = false, roofRise = 0 } = {}) => {
  const edges = part.edges, n = edges.length;
  let best = null;
  for (let i = 0; i < n; i++) {
    const ePrev = edges[(i - 1 + n) % n], eCurr = edges[i];
    if (!eCurr.convexStart || eCurr.sinStart < 0.42) continue;
    if (ePrev.fullBuried || eCurr.fullBuried) continue;
    if (ePrev.adjH >= topY - 0.5 || eCurr.adjH >= topY - 0.5) continue;
    const score = (ePrev.isRoad && eCurr.isRoad ? 120 : (ePrev.isRoad || eCurr.isRoad ? 65 : 15)) + min(ePrev.len, eCurr.len);
    if (!best || score > best.score) best = { ePrev, eCurr, score };
  }
  if (!best) return;

  const v = best.eCurr.p;
  const u1x = -best.ePrev.ux, u1y = -best.ePrev.uy;
  const u2x = best.eCurr.ux, u2y = best.eCurr.uy;
  let bx = u1x + u2x, by = u1y + u2y;
  const bl = hypot(bx, by) || 1;
  bx /= bl; by /= bl;
  const inset = min(1.55, max(0.82, part.pole.r * 0.25));
  let tx = v[0] + bx * inset, ty = v[1] + by * inset;
  if (!pointInPoly([tx, ty], part.pts)) {
    tx = mix(v[0], part.pole.x, 0.30);
    ty = mix(v[1], part.pole.y, 0.30);
  }
  const rad = isGrandCupola
    ? min(2.25, max(1.65, part.pole.r * 0.30))
    : min(1.80, max(1.30, part.pole.r * 0.25));
  const drumBase = topY + (roofRise > 0 ? roofRise : 0);
  const crownH = isGrandCupola ? 2.75 : 2.35;
  const turn = atan2(-by, -bx) + PI / 8;

  // Octagonal drum shaft + molded stone collar + glazed belvedere ring (rad + 0.22 => +0.203 m perp!)
  turned(st.wall, tx, ty, [[max(plinthH, topY - 4.0), rad], [drumBase + crownH, rad]], 8, { turn });
  turned(st.trim, tx, ty, [[drumBase - 0.16, rad + 0.20], [drumBase + 0.14, rad + 0.20]], 8, { turn });
  turned(st.glass, tx, ty, [[drumBase + 0.44, rad + 0.22], [drumBase + crownH - 0.44, rad + 0.22]], 8, { turn });
  turned(st.trim, tx, ty, [[drumBase + crownH - 0.18, rad + 0.38], [drumBase + crownH + 0.14, rad + 0.38]], 8, { turn });

  if (isGrandCupola) {
    // Belle Époque domed ogee slate cupola with zinc lantern & brass spire finial (Hotel Abba Santander!)
    const y0 = drumBase + crownH + 0.14;
    turned(PAL.slateDark, tx, ty, [
      [y0, rad + 0.36],
      [y0 + 1.05, rad + 0.16],
      [y0 + 2.15, rad * 0.56],
      [y0 + 2.95, rad * 0.22],
    ], 8, { turn });
    turned(PAL.zincLight, tx, ty, [[y0 + 2.92, rad * 0.26], [y0 + 3.45, rad * 0.22]], 8, { turn });
    turned(PAL.brass, tx, ty, [[y0 + 3.45, 0.14], [y0 + 4.45, 0.03]], 6);
  } else {
    // Steep octagonal villa spire with zinc finial
    const y0 = drumBase + crownH + 0.14;
    turned(st.roof, tx, ty, [[y0, rad + 0.34], [y0 + 2.45, 0.10]], 8, { turn });
    turned(PAL.zincLight, tx, ty, [[y0 + 2.40, 0.10], [y0 + 3.25, 0.03]], 6);
  }
};

// =================================================================================================
// BESPOKE SHOWCASE 1: Centro de Interpretación de los Antiguos Muelles de Santander (villas_05)
// =================================================================================================
const buildMuellesMuseum = () => {
  const part = parts[0];
  const { pts, edges, pole, axis } = part;
  const topY = part.clampedTop; // 4.2 m
  const baseY = 0.52;

  // 1. Dark granite archaeological foundation plinth down to `sk` + crisp outer perimeter museum step
  culledWalls(PAL.graniteDark, edges, sk, baseY);
  perimeterBand(PAL.ashlarLight, edges, sk, 0.22, 0.42, { minLen: 0.5 });
  perimeterBand(PAL.steelDark, edges, baseY - 0.12, baseY + 0.08, 0.24, { minLen: 0.5 });

  // 2. Warm museum interior stone core walls (baseY -> topY) + floor-to-ceiling museum glazing at +0.18 m!
  culledWalls(PAL.limestone, edges, baseY, topY);
  const longestEdge = [...edges].sort((a, b) => b.len - a.len)[0];

  for (const e of edges) {
    const { p, q, len } = e;
    // Heavy structural dark-steel corner piers (+0.30 m)
    edgeBox(PAL.steelDark, p, q, -0.10, 0.34, 0, 0.30, baseY, topY);
    edgeBox(PAL.steelDark, p, q, len - 0.34, len + 0.10, 0, 0.30, baseY, topY);

    const g0 = 0.36, g1 = len - 0.36;
    const gSpan = g1 - g0;
    const isEntry = e === longestEdge;
    // Full-height continuous museum glazing strictly at +0.18 m
    edgeQuad(PAL.glassMuseum, p, q, g0, g1, 0.18, baseY + 0.08, topY - 0.14);

    // Rhythmic vertical dark-steel curtain-wall mullions proud of glazing (+0.18..+0.26 m)
    const bays = max(3, Math.round(gSpan / 1.45));
    for (let k = 1; k < bays; k++) {
      const mt = mix(g0, g1, k / bays);
      edgeBox(PAL.steelDark, p, q, mt - 0.045, mt + 0.045, 0.18, 0.26, baseY + 0.08, topY - 0.12);
    }
    // Crisp horizontal steel transom bars at 2.05 m & 2.95 m + sill & head channels
    edgeBox(PAL.steelDark, p, q, g0, g1, 0.18, 0.25, 2.88, 2.98);
    edgeBox(PAL.steelDark, p, q, g0, g1, 0, 0.26, topY - 0.18, topY);
    if (!isEntry) {
      // Subtle horizontal dark-steel architectural brise-soleil louvers on upper museum clerestory!
      edgeBox(PAL.steelDark, p, q, g0, g1, 0.24, 0.42, 3.28, 3.34, { back: true });
      edgeBox(PAL.steelDark, p, q, g0, g1, 0.24, 0.42, 3.60, 3.66, { back: true });
    }
    // Grounded granite museum viewing plinths / plaza benches flanking the pavilion
    if (len >= 9.0 && !isEntry) {
      edgeBox(PAL.ashlarLight, p, q, 1.4, len - 1.4, 0.45, 0.98, sk, 0.50);
      edgeBox(PAL.oakMed, p, q, 1.5, len - 1.5, 0.48, 0.95, 0.50, 0.58);
    }

    if (isEntry) {
      // Sleek glazed double museum entrance frame + dark-steel entrance header + grounded threshold slab & bollards
      const c = len * 0.5, ew = 2.30;
      edgeBox(PAL.graniteDark, p, q, c - ew / 2 - 0.45, c + ew / 2 + 0.45, 0.40, 1.45, sk, 0.24);
      edgeBox(PAL.zincLight, p, q, c - ew / 2 - 0.10, c + ew / 2 + 0.10, 0.18, 0.34, 2.82, 3.04);
      edgeBox(PAL.zincLight, p, q, c - ew / 2 - 0.10, c - ew / 2, 0.18, 0.30, baseY, 2.86);
      edgeBox(PAL.zincLight, p, q, c + ew / 2, c + ew / 2 + 0.10, 0.18, 0.30, baseY, 2.86);
      edgeBox(PAL.brass, p, q, c - 0.03, c + 0.03, 0.18, 0.27, baseY + 0.10, 2.82);
      // Pair of museum plaza entry bollards anchored to `sk`
      for (const bx of [c - ew / 2 - 0.65, c + ew / 2 + 0.65]) {
        edgeBox(PAL.steelDark, p, q, bx - 0.09, bx + 0.09, 1.10, 1.28, sk, 0.98, { back: true });
        edgeBox(PAL.brass, p, q, bx - 0.10, bx + 0.10, 1.09, 1.29, 0.98, 1.05, { back: true });
      }
    }
  }

  // 3. Dramatic CANTILEVERED FLAT OVERHANGING DARK-ZINC ROOF (+1.28 m overhang!) with warm oak-slat soffit!
  const ov = 1.28;
  const roofBot = topY, roofTop = topY + 0.48;
  const outPts = pts.map((pt, i) => {
    const ePrev = edges[(i - 1 + edges.length) % edges.length], eCurr = edges[i];
    const denom = max(0.5, 1 + ePrev.nx * eCurr.nx + ePrev.ny * eCurr.ny);
    const k = ov / denom;
    return [pt[0] + (ePrev.nx + eCurr.nx) * k, pt[1] + (ePrev.ny + eCurr.ny) * k];
  });
  rawPrism(PAL.zincDark, outPts, roofBot, roofTop, { roof: PAL.zincDark, capTop: true, capBase: false });
  for (let i = 0; i < outPts.length; i++) {
    const a = outPts[i], b = outPts[(i + 1) % outPts.length];
    s.bar(PAL.zincLight, at(...a, roofTop + 0.04), at(...b, roofTop + 0.04), 0.16, 0.10);
    // Subtle dark-zinc recessed drip-edge fascia trim
    s.bar(PAL.steelDark, at(...a, roofBot - 0.04), at(...b, roofBot - 0.04), 0.12, 0.08);
  }
  // Warm Cantabrian oak-slat underside soffit ring + rhythmic exposed dark-steel cantilever beams & oak ceiling slats!
  for (const e of edges) {
    const a = outPts[e.i], b = outPts[(e.i + 1) % pts.length];
    s.quad(PAL.oakWarm, at(...e.p, roofBot), at(...e.q, roofBot), at(...b, roofBot), at(...a, roofBot));
    const ribs = max(4, floor(e.len / 1.45));
    for (let rk = 1; rk < ribs; rk++) {
      const rt = mix(0.45, e.len - 0.45, rk / ribs);
      edgeBox(PAL.steelDark, e.p, e.q, rt - 0.055, rt + 0.055, 0.06, ov - 0.12, roofBot - 0.13, roofBot);
    }
    // Longitudinal oak acoustic slat strips beneath overhanging canopy
    edgeBox(PAL.oakDark, e.p, e.q, 0.15, e.len - 0.15, 0.36, 0.46, roofBot - 0.07, roofBot);
    edgeBox(PAL.oakDark, e.p, e.q, 0.15, e.len - 0.15, 0.78, 0.88, roofBot - 0.07, roofBot);
  }

  // 4. Rooftop raised glazed archaeological skylight well over the ancient docks!
  const sw = min(axis.minor * 0.50, 2.8), sl = min(axis.major * 0.52, 5.2);
  const skyPts = worldBox(PAL.steelDark, pole.x, pole.y, sl, sw, axis.ang, roofTop, roofTop + 0.42, { capTop: false });
  const skyTop = skyPts.map(([x, y]) => [mix(pole.x, x, 0.25), mix(pole.y, y, 0.25)]);
  const skyPeak = roofTop + 0.88;
  for (let i = 0; i < 4; i++) {
    const a = skyPts[i], b = skyPts[(i + 1) % 4], ra = skyTop[i], rb = skyTop[(i + 1) % 4];
    s.quad(PAL.glassBright, at(...a, roofTop + 0.42), at(...b, roofTop + 0.42), at(...rb, skyPeak), at(...ra, skyPeak));
    s.bar(PAL.steelDark, at(...a, roofTop + 0.44), at(...ra, skyPeak + 0.02), 0.10, 0.10);
  }
  lid(PAL.glassBright, skyTop, skyPeak);
  s.bar(PAL.steelDark, at(...skyTop[0], skyPeak + 0.04), at(...skyTop[1], skyPeak + 0.04), 0.10, 0.10);
  s.bar(PAL.steelDark, at(...skyTop[2], skyPeak + 0.04), at(...skyTop[3], skyPeak + 0.04), 0.10, 0.10);
};

// =================================================================================================
// BESPOKE SHOWCASE 2: Lafuente Floristas (villas_09 — Cast-Iron & Glass Conservatory, Jardines de Pereda)
// =================================================================================================
const buildLafuenteFloristas = () => {
  const part = parts[0];
  const { pts, edges, pole, axis } = part;
  const kneeY = 1.05;
  const wallTop = part.clampedTop; // 4.6 m
  const corniceTop = 5.02;

  // 1. Dressed pale limestone plinth kneewall anchored down to `sk` + molded stone sill cap
  culledWalls(PAL.limestone, edges, sk, kneeY);
  culledWalls(PAL.limestoneLt, edges, kneeY, wallTop); // crisp interior backing behind +0.18 m glass!
  perimeterBand(PAL.ashlarWarm, edges, sk, 0.25, 0.16, { minLen: 0.5 });
  perimeterBand(PAL.limestoneLt, edges, kneeY - 0.14, kneeY + 0.08, 0.26, { minLen: 0.5 });

  // 2. Wrap-around Historic Dark-Green Cast-Iron & Crystal Conservatory Bays on all 4 facades!
  const roadEdge = edges.find((e) => e.isRoad) ?? [...edges].sort((a, b) => b.len - a.len)[0];

  for (const e of edges) {
    const { p, q, len } = e;
    const isLong = len > 5.0;
    // Ornate corner cast-iron columns with stone pedestals (+0.28 m)
    edgeBox(PAL.ironGreen, p, q, -0.08, 0.26, 0, 0.28, kneeY, wallTop);
    edgeBox(PAL.ironGreen, p, q, len - 0.26, len + 0.08, 0, 0.28, kneeY, wallTop);
    // Decorative iron corner capitals
    edgeBox(PAL.ironGreen, p, q, -0.12, 0.30, 0, 0.34, wallTop - 0.24, wallTop);
    edgeBox(PAL.ironGreen, p, q, len - 0.30, len + 0.12, 0, 0.34, wallTop - 0.24, wallTop);

    const g0 = 0.28, g1 = len - 0.28;
    const bays = isLong ? 5 : 2;
    const bayStep = (g1 - g0) / bays;

    for (let bi = 0; bi < bays; bi++) {
      const bt0 = g0 + bi * bayStep + 0.06;
      const bt1 = g0 + (bi + 1) * bayStep - 0.06;
      const isDoor = e === roadEdge && bi === floor(bays / 2);

      // Crystal conservatory glass STRICTLY at +0.18 m (door glass cleanly above 0.25 m ashlar kickplate!)
      edgeQuad(isDoor ? PAL.glassEntry : PAL.glassBright, p, q, bt0, bt1, 0.18, isDoor ? 0.28 : kneeY + 0.08, wallTop - 0.38);

      // Slender cast-iron vertical glazing ribs & arched fanlight iron framing proud of glass (+0.18..+0.25 m)
      const midT = (bt0 + bt1) / 2;
      edgeBox(PAL.ironGreen, p, q, midT - 0.035, midT + 0.035, 0.18, 0.24, isDoor ? 0.28 : kneeY + 0.08, wallTop - 0.48);
      edgeBox(PAL.ironGreen, p, q, bt0, bt1, 0.18, 0.24, wallTop - 1.05, wallTop - 0.97);
      edgeBox(PAL.ironGreen, p, q, bt0, bt1, 0.18, 0.24, kneeY + 1.25, kneeY + 1.32);

      // Arched cast-iron fanlight transom crown in each conservatory bay
      addArchSurround(PAL.ironGreen, PAL.glassBright, p, q, bt0 + 0.04, bt1 - 0.04, wallTop - 0.98, 0.10, 0.25, 4, { keystone: false, d0: 0.12, glassD: 0.18 });

      // Vertical bay divider cast-iron column (+0.26 m)
      if (bi < bays - 1) {
        const divT = g0 + (bi + 1) * bayStep;
        edgeBox(PAL.ironGreen, p, q, divT - 0.07, divT + 0.07, 0, 0.26, kneeY, wallTop);
      }

      if (isDoor) {
        // Grounded stone entrance step + delicate iron-and-glass shop entrance canopy (+0.85 m)
        edgeBox(PAL.limestone, p, q, bt0 - 0.16, bt1 + 0.16, 0, 0.65, sk, 0.14);
        edgeSlopeWedge(PAL.glassBright, PAL.ironGreen, PAL.ironGreen, p, q, bt0 - 0.18, bt1 + 0.18, wallTop - 0.48, wallTop - 0.88, 0.18, 0.90, {
          valanceMat: PAL.ironGreen,
          valanceDrop: 0.14,
        });
      } else if (isLong) {
        // Charming timber & terracotta florist display planter boxes along the kneewall (+0.44 m)!
        edgeBox(PAL.oakMed, p, q, bt0 + 0.06, bt1 - 0.06, 0, 0.42, kneeY - 0.34, kneeY + 0.04);
        edgeBox(PAL.awningGreen, p, q, bt0 + 0.12, bt1 - 0.12, 0.06, 0.36, kneeY + 0.04, kneeY + 0.22);
      }
    }
  }

  // 3. Ornate dark-green cast-iron frieze & overhanging molded cornice
  perimeterBand(PAL.ironGreen, edges, wallTop, corniceTop, 0.36, { minLen: 0.5 });

  // 4. Steep Pitched Glazed Conservatory Hip Roof (corniceTop -> 6.85 m) with proud dark-green cast-iron ribs!
  const ov = 0.38;
  const outPts = pts.map((pt, i) => {
    const ePrev = edges[(i - 1 + edges.length) % edges.length], eCurr = edges[i];
    const denom = max(0.5, 1 + ePrev.nx * eCurr.nx + ePrev.ny * eCurr.ny);
    const k = ov / denom;
    return [pt[0] + (ePrev.nx + eCurr.nx) * k, pt[1] + (ePrev.ny + eCurr.ny) * k];
  });
  const ca = cos(axis.ang), sa = sin(axis.ang);
  const topPts = pts.map(([x, y]) => {
    const rx = x - pole.x, ry = y - pole.y;
    const u = (rx * ca + ry * sa) * 0.68;
    const v = (-rx * sa + ry * ca) * 0.22;
    return [pole.x + u * ca - v * sa, pole.y + u * sa + v * ca];
  });
  const roofPeak = 6.85;

  for (let i = 0; i < 4; i++) {
    const a = outPts[i], b = outPts[(i + 1) % 4];
    const pa = pts[i], pb = pts[(i + 1) % 4];
    const ta = topPts[i], tb = topPts[(i + 1) % 4];
    // Luminous glazed conservatory roof slope + dark-green iron eaves soffit
    s.quad(PAL.glassBright, at(...a, corniceTop), at(...b, corniceTop), at(...tb, roofPeak), at(...ta, roofPeak));
    s.quad(PAL.ironGreen, at(...pa, corniceTop), at(...pb, corniceTop), at(...b, corniceTop), at(...a, corniceTop));
    // Structural dark-green cast-iron hip rafters & eave beam proud of glass (+0.08 m)
    s.bar(PAL.ironGreen, at(...a, corniceTop + 0.04), at(...ta, roofPeak + 0.06), 0.14, 0.16);
    s.bar(PAL.ironGreen, at(...a, corniceTop), at(...b, corniceTop), 0.14, 0.18);
    // Intermediate glazing ribs climbing the pitched glass roof!
    const edgeL = hypot(b[0] - a[0], b[1] - a[1]);
    if (edgeL > 5.0) {
      for (const f of [0.20, 0.40, 0.60, 0.80]) {
        const rb = [mix(a[0], b[0], f), mix(a[1], b[1], f)];
        const rt = [mix(ta[0], tb[0], f), mix(ta[1], tb[1], f)];
        s.bar(PAL.ironGreen, at(...rb, corniceTop + 0.05), at(...rt, roofPeak + 0.05), 0.09, 0.11);
      }
    }
    // Corner cast-iron finial spikes at eaves corners
    turned(PAL.ironGreen, a[0], a[1], [[corniceTop, 0.09], [corniceTop + 0.42, 0.02]], 6);
  }
  lid(PAL.glassBright, topPts, roofPeak);

  // 5. Raised Glazed Ridge Conservatory Lantern (roofPeak -> 7.80 m) + iron cresting & twin finials!
  const lLen = axis.major * 0.56, lWid = max(0.85, axis.minor * 0.28);
  const lanPts = worldBox(PAL.ironGreen, pole.x, pole.y, lLen, lWid, axis.ang, roofPeak - 0.04, roofPeak + 0.42, { capTop: false });
  // Glass louver band strictly proud of lantern sides (handled via raised pitched lantern glass roof!)
  const lanPeak = roofPeak + 0.92;
  const rA = [pole.x - ca * (lLen * 0.36), pole.y - sa * (lLen * 0.36)];
  const rB = [pole.x + ca * (lLen * 0.36), pole.y + sa * (lLen * 0.36)];
  const lanTop = lanPts.map(([x, y]) => [mix(pole.x, x, 0.30), mix(pole.y, y, 0.30)]);
  for (let i = 0; i < 4; i++) {
    const a = lanPts[i], b = lanPts[(i + 1) % 4], ta = lanTop[i], tb = lanTop[(i + 1) % 4];
    s.quad(PAL.glassBright, at(...a, roofPeak + 0.42), at(...b, roofPeak + 0.42), at(...tb, lanPeak), at(...ta, lanPeak));
    s.bar(PAL.ironGreen, at(...a, roofPeak + 0.44), at(...ta, lanPeak + 0.03), 0.08, 0.09);
  }
  lid(PAL.ironGreen, lanTop, lanPeak);
  s.bar(PAL.ironGreen, at(...rA, lanPeak + 0.08), at(...rB, lanPeak + 0.08), 0.14, 0.18);
  turned(PAL.brass, rA[0], rA[1], [[lanPeak + 0.12, 0.08], [lanPeak + 0.62, 0.02]], 6);
  turned(PAL.brass, rB[0], rB[1], [[lanPeak + 0.12, 0.08], [lanPeak + 0.62, 0.02]], 6);
};

// =================================================================================================
// BESPOKE SHOWCASE 3: Café Bar El Faro (villas_33 — Coastal Headland Pavilion at Cabo Mayor)
// =================================================================================================
const buildElFaro = () => {
  const part = parts[0];
  const { edges, pole, axis } = part;
  const plinthH = 1.15;
  const topY = part.clampedTop; // 4.5 m
  const st = {
    plinth: PAL.ashlarDark,
    wall: PAL.whitewash,
    trim: PAL.sandstone,
    stoneTrim: PAL.sandstone,
    quoin: PAL.quoinWarm,
    roof: PAL.terracotta,
    ridge: PAL.terracottaDk,
    eave: PAL.oakDark,
    soffit: PAL.oakWarm,
    shutter: PAL.shutterNavy,
    glass: PAL.glassCoastal,
    useSlate: false,
  };

  // 1. Weathered coastal stone plinth down to `sk` + crisp whitewashed headland walls + sandstone corner quoins
  culledWalls(st.plinth, edges, sk, plinthH);
  culledWalls(st.wall, edges, plinthH, topY);
  perimeterBand(PAL.sandstone, edges, plinthH - 0.14, plinthH + 0.10, 0.25, { minLen: 0.8 });
  addCornerQuoins(part, plinthH, topY, PAL.quoinWarm, { maxCorners: 7 });

  // Identify 2 longest panoramic ocean/approach sides for the wrap-around timber terrace canopy!
  const sortedLong = [...edges].sort((a, b) => b.len - a.len);
  const canopyEdges = new Set(sortedLong.slice(0, 2));

  for (const e of edges) {
    const { p, q, len } = e;
    if (canopyEdges.has(e) && len >= 8.0) {
      // Wide panoramic ocean-view café windows (+0.18 m) framed in warm dark oak
      const t0 = 0.95, t1 = len - 0.95;
      const bays = max(2, min(5, floor((t1 - t0) / 2.6)));
      const step = (t1 - t0) / bays;
      const bw = min(2.05, step * 0.72);
      for (let k = 0; k < bays; k++) {
        const c = t0 + (k + 0.5) * step;
        const isDoor = e === sortedLong[0] && k === floor(bays / 2);
        const wy0 = isDoor ? 0.15 : plinthH + 0.10;
        const wy1 = topY - 0.82;
        edgeQuad(isDoor ? PAL.glassEntry : PAL.glassCoastal, p, q, c - bw / 2, c + bw / 2, 0.18, wy0, wy1);
        // Dark-oak perimeter window framing & vertical mullion proud of glass (+0.23 m)
        edgeBox(PAL.oakDark, p, q, c - bw / 2 - 0.10, c + bw / 2 + 0.10, 0, 0.24, wy1, wy1 + 0.14);
        edgeBox(PAL.oakDark, p, q, c - bw / 2 - 0.08, c - bw / 2, 0, 0.23, wy0, wy1);
        edgeBox(PAL.oakDark, p, q, c + bw / 2, c + bw / 2 + 0.08, 0, 0.23, wy0, wy1);
        edgeBox(PAL.oakDark, p, q, c - 0.04, c + 0.04, 0.18, 0.24, wy0, wy1);
        if (!isDoor) edgeBox(PAL.sandstone, p, q, c - bw / 2 - 0.14, c + bw / 2 + 0.14, 0, 0.26, wy0 - 0.16, wy0);
      }

      // Signature Timber-Eaved Coastal Terrace Pergola / Canopy (+1.35 m deep!)
      const canD = 1.35;
      const ct0 = 0.45, ct1 = len - 0.45;
      // Grounded stone terrace patio deck & low coastal edge parapet down to `sk`
      edgeBox(PAL.ashlarWarm, p, q, ct0 - 0.15, ct1 + 0.15, 0, canD + 0.25, sk, 0.24);
      // Sloped terracotta-and-oak terrace veranda canopy (+1.35 m)
      edgeSlopeWedge(PAL.terracottaLt, PAL.oakWarm, PAL.oakDark, p, q, ct0, ct1, topY - 0.10, topY - 0.66, 0, canD + 0.18);
      // Heavy dark-oak veranda eaves beam + solid oak posts anchored cleanly down to terrace/sk
      edgeBox(PAL.oakDark, p, q, ct0, ct1, canD - 0.14, canD + 0.04, topY - 0.84, topY - 0.64, { back: true });
      const posts = max(3, min(6, floor((ct1 - ct0) / 2.8) + 1));
      for (let pk = 0; pk < posts; pk++) {
        const pt = mix(ct0 + 0.25, ct1 - 0.25, pk / (posts - 1));
        // Stone column base block + chamfered oak post
        edgeBox(PAL.ashlarMed, p, q, pt - 0.18, pt + 0.18, canD - 0.22, canD + 0.06, 0.24, 0.92, { back: true });
        edgeBox(PAL.oakDark, p, q, pt - 0.10, pt + 0.10, canD - 0.16, canD + 0.02, 0.92, topY - 0.84, { back: true });
      }
      // Low timber terrace balustrade between posts (leaving central entry open!)
      for (let pk = 0; pk < posts - 1; pk++) {
        if (e === sortedLong[0] && pk === floor((posts - 1) / 2)) continue;
        const pa = mix(ct0 + 0.25, ct1 - 0.25, pk / (posts - 1)) + 0.18;
        const pb = mix(ct0 + 0.25, ct1 - 0.25, (pk + 1) / (posts - 1)) - 0.18;
        edgeBox(PAL.oakMed, p, q, pa, pb, canD - 0.12, canD - 0.02, 0.92, 1.04, { back: true });
      }
    } else if (len >= 3.2) {
      addWindowSpan(e, 0.85, len - 0.85, [plinthH - 0.45], topY, st, {
        spacing: 2.8, winH: 1.55, shutters: true, lintel: true,
      });
    }
  }

  // Deep overhanging coastal terracotta hipped roof (+0.62 m eaves) & weathered stone chimney
  const peakY = addCantabrianRoof(part, topY, st, {
    isMain: true, overhang: 0.62, dormers: false, chimneys: false, allowGable: false,
  });
  addChimney(pole.x, pole.y, topY + 0.5, peakY + 1.15, axis.ang, part.pts, { bodyMat: PAL.ashlarDark, capMat: PAL.sandstone });
};

// =================================================================================================
// BESPOKE SHOWCASE 4: Policía Local (villas_11 — Octagonal La Magdalena Guardhouse Pavilion)
// =================================================================================================
const buildPoliciaLocal = () => {
  const part = parts[0];
  const { pts, edges, pole } = part;
  const plinthH = 1.15;
  const topY = part.clampedTop; // 4.25 m

  // 1. Dressed Cantabrian ashlar octagonal plinth down to `sk` + cream stucco walls
  culledWalls(PAL.ashlarWarm, edges, sk, plinthH);
  culledWalls(PAL.warmCream, edges, plinthH, topY);
  perimeterBand(PAL.limestone, edges, plinthH - 0.14, plinthH + 0.10, 0.24, { minLen: 0.5 });

  // 2. Dressed sandstone pilasters at all 8 octagonal corners + arched entry & framed guardhouse windows!
  const longestEdge = [...edges].sort((a, b) => b.len - a.len)[0];
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    const { p, q, len } = e;
    // Corner stone pilaster strips (+0.21 m)
    edgeBox(PAL.sandstone, p, q, -0.06, 0.24, 0, 0.21, plinthH, topY);
    edgeBox(PAL.sandstone, p, q, len - 0.24, len + 0.06, 0, 0.21, plinthH, topY);

    if (e === longestEdge) {
      // Arched dressed-stone entrance portal + grounded step + dark-oak door & fanlight
      const c = len * 0.5, dw = min(1.10, len * 0.56);
      edgeBox(PAL.limestone, p, q, c - dw / 2 - 0.22, c + dw / 2 + 0.22, 0, 0.65, sk, 0.18);
      edgeBox(PAL.chestnutDoor, p, q, c - dw / 2, c + dw / 2, 0, 0.18, 0.18, 2.25);
      addArchSurround(PAL.limestone, PAL.glassEntry, p, q, c - dw / 2, c + dw / 2, 2.25, 0.18, 0.28, 4, { keystone: true, glassD: 0.18 });
      edgeBox(PAL.limestone, p, q, c - dw / 2 - 0.18, c - dw / 2, 0, 0.25, 0.18, 2.25);
      edgeBox(PAL.limestone, p, q, c + dw / 2, c + dw / 2 + 0.18, 0, 0.25, 0.18, 2.25);
    } else if (len >= 1.55) {
      // Tall framed octagonal guardhouse windows with stone sill, pediment & heritage-green shutters
      const c = len * 0.5, ww = min(0.86, len * 0.48);
      const wy0 = plinthH + 0.32, wy1 = topY - 0.72;
      edgeQuad(PAL.glassMain, p, q, c - ww / 2, c + ww / 2, 0.18, wy0, wy1);
      edgeBox(PAL.limestone, p, q, c - ww / 2 - 0.12, c + ww / 2 + 0.12, 0, 0.25, wy0 - 0.14, wy0);
      edgeBox(PAL.limestone, p, q, c - ww / 2 - 0.12, c + ww / 2 + 0.12, 0, 0.25, wy1, wy1 + 0.13);
      edgePediment(PAL.limestone, p, q, c - ww / 2 - 0.10, c + ww / 2 + 0.10, 0, 0.26, wy1 + 0.13, wy1 + 0.36);
      // Crisp vertical window muntin proud of glass
      edgeBox(PAL.trimWhite, p, q, c - 0.03, c + 0.03, 0.18, 0.23, wy0, wy1);
      edgeBox(PAL.trimWhite, p, q, c - ww / 2, c + ww / 2, 0.18, 0.23, (wy0 + wy1) / 2 - 0.03, (wy0 + wy1) / 2 + 0.03);
    }
  }

  // 3. Overhanging octagonal timber eaves (+0.52 m) + steep octagonal slate spire roof + cupola finial!
  perimeterBand(PAL.oakDark, edges, topY - 0.26, topY, 0.30, { minLen: 0.5 });
  const ov = 0.52;
  const outPts = pts.map((pt, i) => {
    const ePrev = edges[(i - 1 + edges.length) % edges.length], eCurr = edges[i];
    const denom = max(0.5, 1 + ePrev.nx * eCurr.nx + ePrev.ny * eCurr.ny);
    const k = ov / denom;
    return [pt[0] + (ePrev.nx + eCurr.nx) * k, pt[1] + (ePrev.ny + eCurr.ny) * k];
  });
  const peakY = topY + 2.85;
  const capRing = pts.map(([x, y]) => [mix(pole.x, x, 0.16), mix(pole.y, y, 0.16)]);
  for (let i = 0; i < pts.length; i++) {
    const a = outPts[i], b = outPts[(i + 1) % pts.length];
    const pa = pts[i], pb = pts[(i + 1) % pts.length];
    const ca = capRing[i], cb = capRing[(i + 1) % pts.length];
    s.quad(PAL.slateDark, at(...a, topY), at(...b, topY), at(...cb, peakY), at(...ca, peakY));
    s.quad(PAL.oakWarm, at(...pa, topY), at(...pb, topY), at(...b, topY), at(...a, topY));
    s.bar(PAL.oakDark, at(...a, topY - 0.06), at(...b, topY - 0.06), 0.12, 0.16);
    // Crisp zinc hip ribs meeting at the pinnacle
    s.bar(PAL.zincLight, at(...a, topY + 0.04), at(...ca, peakY + 0.04), 0.08, 0.08);
  }
  lid(PAL.slateDark, capRing, peakY);

  // Octagonal glazed lantern turret + brass spire finial
  turned(PAL.trimWhite, pole.x, pole.y, [[peakY - 0.15, 0.56], [peakY + 0.72, 0.56]], 8);
  turned(PAL.glassBright, pole.x, pole.y, [[peakY + 0.05, 0.78], [peakY + 0.56, 0.78]], 8);
  turned(PAL.slateDark, pole.x, pole.y, [[peakY + 0.70, 0.76], [peakY + 1.48, 0.06]], 8);
  turned(PAL.brass, pole.x, pole.y, [[peakY + 1.44, 0.07], [peakY + 1.98, 0.02]], 6);
};

// =================================================================================================
// BESPOKE SHOWCASE 5: Caballerizas Policía Nacional (villas_10 — La Magdalena Royal Stables)
// =================================================================================================
const buildCaballerizas = () => {
  const part = parts[0];
  const { edges, pole, axis } = part;
  const plinthH = 1.65;
  const topY = part.clampedTop; // 6.0 m (safely clears uphill=2.3 m!)
  const st = {
    plinth: PAL.ashlarMed,
    wall: PAL.warmCream,
    trim: PAL.sandstone,
    stoneTrim: PAL.sandstone,
    quoin: PAL.quoinWarm,
    roof: PAL.terracotta,
    ridge: PAL.terracottaDk,
    eave: PAL.oakDark,
    soffit: PAL.oakWarm,
    shutter: PAL.shutterGreen,
    glass: PAL.glassMain,
    useSlate: false,
  };

  culledWalls(st.plinth, edges, sk, plinthH);
  culledWalls(st.wall, edges, plinthH, topY);
  perimeterBand(PAL.sandstone, edges, plinthH - 0.16, plinthH + 0.12, 0.26, { minLen: 0.9 });
  addCornerQuoins(part, plinthH, topY, PAL.quoinWarm, { maxCorners: 8 });

  // English-Cantabrian Magdalena Royal Stables: arched carriage bays, oak doors, timber pilasters & loft windows!
  const longSides = [...edges].filter((e) => e.len >= 7.0).sort((a, b) => b.len - a.len);
  const carriageSides = new Set(longSides.slice(0, 3));

  for (const e of edges) {
    const { p, q, len } = e;
    if (len < 2.2) continue;

    // Horizontal dark-oak half-timber belt course at loft level (4.15 m)
    edgeBox(PAL.oakDark, p, q, 0.12, len - 0.12, 0, 0.20, 4.10, 4.28);

    if (carriageSides.has(e) && len >= 9.0) {
      const bays = min(4, max(2, floor((len - 2.0) / 4.0)));
      const step = (len - 2.0) / bays;
      for (let k = 0; k < bays; k++) {
        const c = 1.0 + (k + 0.5) * step;
        const isArchBay = k % 2 === 0;
        if (isArchBay) {
          // Wide arched carriage / stable bay door with stone voussoirs, oak double doors & fanlight!
          const bw = min(2.35, step * 0.62);
          const springY = 2.85;
          edgeBox(PAL.chestnutDoor, p, q, c - bw / 2, c + bw / 2, 0, 0.18, 0.12, springY);
          // Oak vertical door center seam & cross rail (+0.22 m)
          edgeBox(PAL.oakDark, p, q, c - 0.05, c + 0.05, 0.18, 0.23, 0.12, springY);
          edgeBox(PAL.oakDark, p, q, c - bw / 2 + 0.08, c + bw / 2 - 0.08, 0.18, 0.22, 1.45, 1.57);
          // Dressed stone jambs + semicircular voussoir arch + glazed fanlight
          edgeBox(PAL.sandstone, p, q, c - bw / 2 - 0.24, c - bw / 2, 0, 0.26, sk, springY);
          edgeBox(PAL.sandstone, p, q, c + bw / 2, c + bw / 2 + 0.24, 0, 0.26, sk, springY);
          addArchSurround(PAL.sandstone, PAL.glassMain, p, q, c - bw / 2, c + bw / 2, springY, 0.22, 0.28, 4, { keystone: true, glassD: 0.18 });
        } else {
          // Ground stable window + upper hayloft shuttered window
          addWindow(p, q, c, plinthH + 0.35, 1.32, 1.50, st, { shutters: true, lintel: true });
        }
        // Upper hayloft clerestory window above each bay
        addWindow(p, q, c, 4.42, 1.15, 0.98, st, { shutters: false, lintel: true });
        // Vertical dark-oak timber framing pilaster between bays
        if (k < bays - 1) {
          const dt = 1.0 + (k + 1) * step;
          edgeBox(PAL.oakDark, p, q, dt - 0.09, dt + 0.09, 0, 0.20, plinthH + 0.12, topY - 0.25);
        }
      }
    } else if (len >= 2.6) {
      addWindowSpan(e, 0.80, len - 0.80, [plinthH - 0.25, 3.82], topY, st, {
        spacing: 3.1, winH: 1.28, shutters: true, lintel: true,
      });
    }
  }

  // Deep overhanging terracotta pitched roof skirt + inscribed hipped crown + stable ventilation cupola!
  const peakY = addCantabrianRoof(part, topY, st, {
    isMain: true, overhang: 0.56, dormers: true, archedDormers: false, chimneys: false, allowGable: false,
  });
  // Square wooden Magdalena stable ridge ventilation cupola with pyramidal slate cap
  if (pole.r >= 1.5) {
    const cw = 1.65;
    const cupBase = peakY - 0.15, cupTop = peakY + 1.25;
    worldBox(PAL.oakMed, pole.x, pole.y, cw, cw, axis.ang, cupBase, cupTop, { capTop: false });
    // Louver bands proud of cupola sides (+0.18 m)
    worldBox(PAL.oakDark, pole.x, pole.y, cw + 0.16, cw + 0.16, axis.ang, cupBase + 0.25, cupBase + 0.36);
    worldBox(PAL.oakDark, pole.x, pole.y, cw + 0.16, cw + 0.16, axis.ang, cupBase + 0.62, cupBase + 0.73);
    worldBox(PAL.oakDark, pole.x, pole.y, cw + 0.16, cw + 0.16, axis.ang, cupTop - 0.12, cupTop + 0.04);
    const pyrBase = worldBox(PAL.slateDark, pole.x, pole.y, cw + 0.44, cw + 0.44, axis.ang, cupTop + 0.04, cupTop + 0.18, { capTop: false });
    const pyrApex = at(pole.x, pole.y, cupTop + 1.35);
    for (let i = 0; i < 4; i++) {
      s.tri(PAL.slateDark, at(...pyrBase[i], cupTop + 0.18), at(...pyrBase[(i + 1) % 4], cupTop + 0.18), pyrApex);
    }
    turned(PAL.brass, pole.x, pole.y, [[cupTop + 1.30, 0.06], [cupTop + 1.90, 0.02]], 6);
  }
};

// =================================================================================================
// BESPOKE SHOWCASE 6: Hotel Abba Santander (villas_36 — Waterfront Sandstone, Slate Mansard & Cupola)
// =================================================================================================
const buildHotelAbba = () => {
  const st = {
    plinth: PAL.ashlarWarm,
    wall: PAL.sandstone,
    trim: PAL.limestoneLt,
    stoneTrim: PAL.limestoneLt,
    quoin: PAL.quoinCream,
    roof: PAL.slateDark,
    ridge: PAL.zincLight,
    eave: PAL.limestoneLt,
    soffit: PAL.limestone,
    shutter: PAL.shutterNavy,
    glass: PAL.glassCoastal,
    useSlate: true,
  };

  for (const part of parts) {
    const topY = part.clampedTop;
    const isCrown = part === mainPart;
    const plinthH = 4.10;
    const floorStep = 3.25;

    culledWalls(st.plinth, part.edges, sk, plinthH);
    culledWalls(st.wall, part.edges, plinthH, topY);
    if (!isCrown) lid(PAL.limestone, part.pts, topY);

    // Rusticated ground belt course + mid-facade sandstone stringcourse + modillioned crown cornice
    perimeterBand(PAL.limestoneLt, part.edges, plinthH - 0.22, plinthH + 0.04, 0.30, { minLen: minBandEdge });
    perimeterBand(PAL.limestoneLt, part.edges, topY - 0.36, topY + 0.02, 0.44, { minLen: minBandEdge });
    if (topY >= 17.5) {
      perimeterBand(PAL.limestoneLt, part.edges, plinthH + floorStep * 2 - 0.16, plinthH + floorStep * 2 + 0.04, 0.24, { minLen: minBandEdge * 1.4 });
    }

    const floorYs = [];
    for (let fy = plinthH; fy + 2.1 <= topY - 0.40; fy += floorStep) floorYs.push(fy);

    const primaryRoad = part.edges
      .filter((e) => e.isRoad && edgeExposedAt(e, plinthH))
      .sort((a, b) => b.len - a.len)[0] ?? null;

    // Ground waterfront arcade: Hotel Abba entrance marquee + striped burgundy/cream café canopies!
    for (const e of part.edges) {
      if (!edgeExposedAt(e, plinthH) || e.len < 2.2) continue;
      if (isCrown && e === primaryRoad && e.len >= 4.2) {
        const [r0s, r1s] = addHotelMarquee(e, plinthH, e.len * 0.5, st, { depth: 1.18, width: min(4.2, e.len * 0.62) });
        if (r0s > 1.2) addWindowSpan(e, 0.4, r0s, [0.5], plinthH, st, { spacing: 2.8, winH: 2.1 });
        if (e.len - r1s > 1.2) addWindowSpan(e, r1s, e.len - 0.4, [0.5], plinthH, st, { spacing: 2.8, winH: 2.1 });
        continue;
      }
      if (e.isRoad && e.len >= 2.6) {
        // Waterfront ground bay with striped burgundy & cream canopy (+1.00 m)!
        const bays = max(1, min(3, floor((e.len - 0.6) / 2.8)));
        const step = (e.len - 0.6) / bays;
        const bw = min(2.0, step * 0.72);
        for (let k = 0; k < bays; k++) {
          const c = 0.3 + (k + 0.5) * step;
          const y0 = 0.40, y1 = plinthH - 0.90;
          edgeQuad(PAL.glassEntry, e.p, e.q, c - bw / 2, c + bw / 2, 0.18, y0, y1);
          edgeBox(PAL.bronze, e.p, e.q, c - bw / 2 - 0.08, c + bw / 2 + 0.08, 0, 0.24, y1, y1 + 0.14);
          const awnMat = (k + e.i) % 2 === 0 ? PAL.awningBurg : PAL.awningCream;
          edgeSlopeWedge(awnMat, PAL.awningCream, awnMat, e.p, e.q, c - bw / 2 - 0.12, c + bw / 2 + 0.12, y1 + 0.52, y1 + 0.04, 0.20, 1.00, {
            valanceMat: PAL.awningCream, valanceDrop: 0.18,
          });
        }
      } else if (e.len >= 3.2) {
        addWindowSpan(e, 0.6, e.len - 0.6, [0.5], plinthH, st, { spacing: 3.4, winH: 1.9 });
      }
    }

    // Upper waterfront facades: alternating white Cantabrian galerías & wrought-iron balconies!
    let galCount = 0;
    for (const e of part.edges) {
      if (!edgeExposedAt(e, topY) || e.len < 2.2) continue;
      if (e.isRoad && e.len >= 4.4 && galCount < (isCrown ? 3 : 1)) {
        const mirW = min(2.55, e.len * 0.42);
        const mY0 = floorYs[0] + 0.10, mY1 = min(topY - 0.55, floorYs[floorYs.length - 1] + 2.45);
        addCantabrianGaleria(e, e.len * 0.5, mY0, mY1, mirW, st, { roofCap: !isCrown, depth: 0.80 });
        galCount++;
        addWindowSpan(e, 0.45, e.len * 0.5 - mirW / 2 - 0.30, floorYs, topY, st, { pediment: true, spacing: 2.6 });
        addWindowSpan(e, e.len * 0.5 + mirW / 2 + 0.30, e.len - 0.45, floorYs, topY, st, { pediment: true, spacing: 2.6 });
      } else if (e.isRoad && e.len >= 2.8) {
        // Rhythmic wrought-iron balcones corridos on piano nobile & top upper floor + pedimented French doors!
        for (let fi = 0; fi < floorYs.length; fi++) {
          const fy = floorYs[fi];
          if (fy <= e.adjH + 0.3) continue;
          if (fi === 0 || fi === floorYs.length - 1) {
            addIronBalcony(e, 0.38, e.len - 0.38, fy, topY, st, { pediment: true, depth: 0.64 });
          } else {
            addWindowSpan(e, 0.42, e.len - 0.42, [fy], topY, st, { pediment: true, spacing: 2.6, winH: 1.75 });
          }
        }
      } else if (e.len >= minDetailEdge) {
        addWindowSpan(e, 0.60, e.len - 0.60, floorYs, topY, st, { spacing: 3.4, winH: 1.65 });
      }
    }

    // Roof treatment: grand dark-slate mansard w/ arched buhardillas on main 21m crown, stone parapet balustrade on 17.5m side pavilions
    if (isCrown) {
      addCantabrianRoof(part, topY, st, {
        isMain: true, overhang: 0.44, dormers: true, archedDormers: true, mansard: true, chimneys: true, allowGable: false,
      });
      // Signature Waterfront Octagonal Belle Époque Cupola Dome!
      addCornerTurret(part, plinthH, topY, st, { isGrandCupola: true });
    } else {
      // Crisp stone roof parapet on recessed 17.5 m corner wings
      for (const e of part.edges) {
        if (e.fullBuried || e.adjH >= topY - 0.2 || e.len < 1.2) continue;
        edgeBox(PAL.limestoneLt, e.p, e.q, 0, e.len, -0.22, 0.08, topY, topY + 0.85, { back: true });
      }
    }
  }
};

// =================================================================================================
// BUILDER A: 5 Named Santander Hotels (Alemar, Puerta Santander, Art, Picos de Europa, Citrea)
// =================================================================================================
const buildHotel = () => {
  const isAlemar = which === "villas_01";
  const isPuerta = which === "villas_02";
  const isArt = which === "villas_06";
  const isPicos = which === "villas_12";
  const isCitrea = which === "villas_13";

  const st = isAlemar ? {
    plinth: PAL.ashlarLight, wall: PAL.whitewash, accent: PAL.sandstone, trim: PAL.trimWhite, stoneTrim: PAL.limestone,
    roof: PAL.terracotta, ridge: PAL.terracottaDk, eave: PAL.trimWhite, soffit: PAL.concreteWhite, glass: PAL.glassCoastal, useSlate: false,
    modernBalcony: true,
  } : isPuerta ? {
    plinth: PAL.ashlarMed, wall: PAL.limestoneLt, accent: PAL.cantabrianOch, trim: PAL.trimWhite, stoneTrim: PAL.limestone,
    roof: PAL.slateDark, ridge: PAL.zincLight, eave: PAL.trimWhite, soffit: PAL.concreteWhite, glass: PAL.glassCoastal, useSlate: true,
    modernBalcony: true,
  } : isArt ? {
    plinth: PAL.graniteDark, wall: PAL.limestone, accent: PAL.sandstone, trim: PAL.trimWhite, stoneTrim: PAL.limestoneLt,
    roof: PAL.slateDark, ridge: PAL.zincLight, eave: PAL.limestoneLt, soffit: PAL.concreteWhite, glass: PAL.glassMain, useSlate: true,
    modernBalcony: true,
  } : isPicos ? {
    plinth: PAL.ashlarWarm, wall: PAL.ochreBrick, accent: PAL.limestone, trim: PAL.limestoneLt, stoneTrim: PAL.limestoneLt,
    roof: PAL.slateBlue, ridge: PAL.zincLight, eave: PAL.limestoneLt, soffit: PAL.concreteWhite, glass: PAL.glassMain, useSlate: true,
    modernBalcony: false,
  } : {
    // Hotel Citrea
    plinth: PAL.ashlarWarm, wall: PAL.ivoryVilla, accent: PAL.sandstone, trim: PAL.limestoneLt, stoneTrim: PAL.limestoneLt,
    roof: PAL.slateDark, ridge: PAL.zincLight, eave: PAL.limestoneLt, soffit: PAL.concreteWhite, glass: PAL.glassCoastal, useSlate: true,
    modernBalcony: false,
  };

  for (const part of parts) {
    const topY = part.clampedTop;
    const isMain = part === mainPart;
    const plinthH = isArt ? 4.60 : 4.05;
    const floorStep = topY >= 20 ? 3.25 : 3.15;

    culledWalls(st.plinth, part.edges, sk, plinthH);
    culledWalls(st.wall, part.edges, plinthH, topY);
    lid(PAL.zincDark, part.pts, topY);

    // Crisp plinth cornice + rhythmic floor cornice bands + deep crowning hotel cornice
    perimeterBand(st.trim, part.edges, plinthH - 0.24, plinthH + 0.02, 0.30, { minLen: minBandEdge });
    perimeterBand(st.trim, part.edges, topY - 0.34, topY + 0.08, 0.42, { minLen: minBandEdge });

    const floorYs = [];
    for (let fy = plinthH; fy + 2.1 <= topY - 0.40; fy += floorStep) floorYs.push(fy);

    // Horizontal hotel cornice ribbons every 2 floors
    for (let fi = 1; fi < floorYs.length; fi++) {
      if ((isUltra || isArt) && fi % 2 === 0) continue;
      perimeterBand(st.trim, part.edges, floorYs[fi] - 0.18, floorYs[fi] + 0.02, 0.26, { minLen: minBandEdge * 1.4 });
    }

    const primaryRoad = part.edges
      .filter((e) => e.isRoad && edgeExposedAt(e, plinthH))
      .sort((a, b) => b.len - a.len)[0] ?? null;

    // Ground hotel facade: grand cantilevered entrance marquee (+1.12 m) + lobby glazing
    for (const e of part.edges) {
      if (!edgeExposedAt(e, plinthH) || e.len < (e.isRoad ? 2.6 : 4.8)) continue;
      if (isMain && e === primaryRoad && e.len >= 4.2) {
        const mW = isPuerta ? 7.6 : min(5.0, max(3.2, e.len * 0.34));
        const mD = isPuerta ? 1.32 : 1.14;
        const [r0s, r1s] = addHotelMarquee(e, plinthH, e.len * 0.5, st, { depth: mD, width: mW });
        addWindowSpan(e, 0.65, r0s, [m.uphill > 3.5 ? plinthH - 2.6 : 0.45], plinthH, st, { bronzeFrame: true, spacing: 3.6, winH: 2.0 });
        addWindowSpan(e, r1s, e.len - 0.65, [m.uphill > 3.5 ? plinthH - 2.6 : 0.45], plinthH, st, { bronzeFrame: true, spacing: 3.6, winH: 2.0 });
        continue;
      }
      if (e.isRoad) {
        addWindowSpan(e, 0.70, e.len - 0.70, [m.uphill > 3.5 ? plinthH - 2.6 : 0.45], plinthH, st, {
          bronzeFrame: true, spacing: 3.8, winH: 2.05,
        });
      } else if (!isUltra) {
        addWindowSpan(e, 0.90, e.len - 0.90, [0.55], plinthH, st, { bronzeFrame: true, spacing: 4.6, winH: 1.7 });
      }
    }

    // Upper hotel floors: rhythmic cantilevered balconies / white galerías + crisp hotel glazing!
    const topRoadEdges = part.edges
      .filter((e) => e.isRoad && edgeExposedAt(e, topY) && e.len >= 4.2)
      .sort((a, b) => b.len - a.len);
    const balEdgeSet = new Set(topRoadEdges.slice(0, isArt ? 3 : 4));
    let galCount = 0;

    for (const e of part.edges) {
      if (!edgeExposedAt(e, topY) || e.len < minDetailEdge) continue;
      const activeFloors = (isUltra || isArt || isCitrea) && floorYs.length > 3
        ? floorYs.filter((_, i) => i % 2 === 0 || i === floorYs.length - 1)
        : floorYs;

      if (st.modernBalcony && (balEdgeSet.has(e) || (isAlemar && e.len >= 9.0)) && e.len >= 4.2) {
        const pad = e.convexStart ? 0.35 : 0.55;
        for (const fy of activeFloors) {
          if (fy <= e.adjH + 0.35) continue;
          addModernBalcony(e, pad, e.len - pad, fy, topY, st, { depth: 0.70 });
        }
        if (activeFloors.length < floorYs.length) {
          const rem = floorYs.filter((f) => !activeFloors.includes(f));
          addWindowSpan(e, pad, e.len - pad, rem, topY, st, { bronzeFrame: true, spacing: 3.8 });
        }
        if ((isAlemar || isPuerta) && e.len >= 10.0) {
          edgeBox(st.accent, e.p, e.q, 0.04, 0.62, 0, 0.18, plinthH, topY - 0.34);
          edgeBox(st.accent, e.p, e.q, e.len - 0.62, e.len - 0.04, 0, 0.18, plinthH, topY - 0.34);
        }
      } else if (!st.modernBalcony && e.isRoad && e.len >= 5.2 && galCount < (isUltra ? 2 : 3)) {
        const mirW = min(2.8, max(2.0, e.len * 0.24));
        const mY0 = floorYs[0] + 0.10, mY1 = min(topY - 0.55, floorYs[floorYs.length - 1] + 2.40);
        addCantabrianGaleria(e, e.len * 0.5, mY0, mY1, mirW, st, { roofCap: false, depth: 0.80 });
        galCount++;
        const leftEnd = e.len * 0.5 - mirW / 2 - 0.38;
        const rightStart = e.len * 0.5 + mirW / 2 + 0.38;
        if (leftEnd > 1.8) {
          for (const fy of activeFloors) {
            if (fy > e.adjH + 0.35) addIronBalcony(e, 0.45, leftEnd, fy, topY, st, { pediment: false, depth: 0.60 });
          }
          const rem = floorYs.filter((f) => !activeFloors.includes(f));
          if (rem.length) addWindowSpan(e, 0.45, leftEnd, rem, topY, st, { lintel: true, spacing: 3.4 });
        }
        if (e.len - rightStart > 1.8) {
          for (const fy of activeFloors) {
            if (fy > e.adjH + 0.35) addIronBalcony(e, rightStart, e.len - 0.45, fy, topY, st, { pediment: false, depth: 0.60 });
          }
          const rem = floorYs.filter((f) => !activeFloors.includes(f));
          if (rem.length) addWindowSpan(e, rightStart, e.len - 0.45, rem, topY, st, { lintel: true, spacing: 3.4 });
        }
      } else {
        addWindowSpan(e, 0.65, e.len - 0.65, floorYs, topY, st, {
          bronzeFrame: st.modernBalcony && !isArt,
          lintel: !st.modernBalcony,
          spacing: e.isRoad ? 3.5 : 4.2,
          winH: 1.68,
        });
      }
    }

    // Crisp hotel rooftop parapet + stepped penthouse ático crown on main part!
    for (const e of part.edges) {
      if (e.fullBuried || e.adjH >= topY - 0.2 || e.len < minBandEdge * 1.1) continue;
      edgeBox(st.trim, e.p, e.q, 0, e.len, -0.22, 0.06, topY, topY + 0.82, { back: true });
    }

    if (isMain && part.pole.r >= 2.2) {
      const { pole, axis, pts } = part;
      const pw = max(3.2, min(pole.r * 1.28, axis.minor * 0.64));
      const pl = max(3.8, min(pole.r * 1.48, axis.major * 0.62));
      if (boxFitsInPoly(pole.x, pole.y, pl * 0.50, pw * 0.50, axis.ang, pts, 0.18)) {
        const pentH = isPuerta ? 2.55 : 2.35;
        const pPts = worldBox(st.trim, pole.x, pole.y, pl, pw, axis.ang, topY, topY + pentH, { roof: PAL.zincDark });
        // Panoramic penthouse glazing strictly at +0.18 m on all 4 sides of the stepped penthouse!
        for (let i = 0; i < 4; i++) {
          const a = pPts[i], b = pPts[(i + 1) % 4], el = hypot(b[0] - a[0], b[1] - a[1]);
          if (el >= 2.4) {
            edgeQuad(st.glass, a, b, 0.45, el - 0.45, 0.18, topY + 0.55, topY + pentH - 0.42);
            edgeBox(PAL.bronze, a, b, 0.40, el - 0.40, 0, 0.24, topY + pentH - 0.42, topY + pentH - 0.30);
          }
        }
        // Overhanging penthouse crown cap / hipped coastal roof on Hotel Alemar & Citrea
        if (isAlemar || isCitrea) {
          const ovPts = pPts.map(([x, y]) => [mix(pole.x, x, 1.14), mix(pole.y, y, 1.14)]);
          const ridgePts = pPts.map(([x, y]) => [mix(pole.x, x, 0.38), mix(pole.y, y, 0.38)]);
          const ry0 = topY + pentH, ry1 = ry0 + 1.85;
          for (let i = 0; i < 4; i++) {
            s.quad(st.roof, at(...ovPts[i], ry0), at(...ovPts[(i + 1) % 4], ry0), at(...ridgePts[(i + 1) % 4], ry1), at(...ridgePts[i], ry1));
            s.quad(st.soffit, at(...pPts[i], ry0), at(...pPts[(i + 1) % 4], ry0), at(...ovPts[(i + 1) % 4], ry0), at(...ovPts[i], ry0));
          }
          lid(st.roof, ridgePts, ry1);
        } else {
          worldBox(PAL.zincLight, pole.x, pole.y, pl + 0.65, pw + 0.65, axis.ang, topY + pentH, topY + pentH + 0.28, { roof: PAL.zincDark });
          // Clean rooftop HVAC louver screen
          worldBox(PAL.steelDark, pole.x, pole.y, pl * 0.45, pw * 0.42, axis.ang, topY + pentH + 0.28, topY + pentH + 1.05, { roof: PAL.zincDark });
        }
      }
    }
  }
};

// =================================================================================================
// BUILDER B: Civic & Ecclesiastical Heritage Gems (Casa de Socorro, Franciscanos, Fuente de Cacho)
// =================================================================================================
const buildCivicHeritage = () => {
  const isSocorro = KIND === "casa_socorro";
  const isFranciscanos = KIND === "franciscanos";
  const isMusica = KIND === "musica_cacho";

  const st = isSocorro ? {
    plinth: PAL.ashlarWarm, wall: PAL.limestone, trim: PAL.limestoneLt, stoneTrim: PAL.limestoneLt,
    quoin: PAL.quoinCream, roof: PAL.slateDark, ridge: PAL.zincLight, eave: PAL.limestoneLt, soffit: PAL.limestone,
    shutter: PAL.shutterGreen, glass: PAL.glassMain, useSlate: true,
  } : isFranciscanos ? {
    plinth: PAL.ashlarWarm, wall: PAL.paleSand, trim: PAL.sandstone, stoneTrim: PAL.sandstone,
    quoin: PAL.quoinWarm, roof: PAL.terracotta, ridge: PAL.terracottaDk, eave: PAL.oakDark, soffit: PAL.oakMed,
    shutter: PAL.shutterChest, glass: PAL.glassMain, useSlate: false,
  } : {
    // Escuela de Música Fuente de Cacho
    plinth: PAL.ashlarLight, wall: PAL.ivoryVilla, trim: PAL.trimWhite, stoneTrim: PAL.limestone,
    quoin: PAL.quoinCream, roof: PAL.slateBlue, ridge: PAL.zincLight, eave: PAL.trimWhite, soffit: PAL.concreteWhite,
    shutter: PAL.shutterNavy, glass: PAL.glassCoastal, useSlate: true,
  };

  for (const part of parts) {
    const topY = part.clampedTop;
    const isMain = part === mainPart;
    const plinthH = isMusica ? 3.35 : 3.95;
    const floorStep = isMusica ? 3.15 : 3.25;

    culledWalls(st.plinth, part.edges, sk, plinthH);
    culledWalls(st.wall, part.edges, plinthH, topY);
    perimeterBand(st.stoneTrim, part.edges, plinthH - 0.22, plinthH + 0.04, 0.28, { minLen: minBandEdge });
    addCornerQuoins(part, plinthH, topY, st.quoin, { maxCorners: isSocorro ? 4 : 6 });

    const floorYs = [];
    for (let fy = plinthH; fy + 2.05 <= topY - 0.40; fy += floorStep) floorYs.push(fy);

    if (floorYs.length >= 2) {
      perimeterBand(st.stoneTrim, part.edges, floorYs[1] - 0.14, floorYs[1] + 0.02, 0.22, { minLen: minBandEdge * 1.2 });
    }

    const primaryRoad = part.edges
      .filter((e) => e.isRoad && edgeExposedAt(e, plinthH))
      .sort((a, b) => b.len - a.len)[0] ?? null;

    // Ground floor: monumental arched stone portal (Socorro / Franciscanos) or paired-column portico (Música)
    for (const e of part.edges) {
      if (!edgeExposedAt(e, plinthH) || e.len < 2.2) continue;
      if (isMain && e === primaryRoad && e.len >= 3.5) {
        if (isMusica) {
          const [r0s, r1s] = addVillaPorch(e, plinthH, e.len * 0.5, st);
          addWindowSpan(e, 0.55, r0s, [0.40], plinthH, st, { archTop: true, spacing: 2.8, winH: 1.85 });
          addWindowSpan(e, r1s, e.len - 0.55, [0.40], plinthH, st, { archTop: true, spacing: 2.8, winH: 1.85 });
        } else {
          // Monumental arched dressed-stone civic/parish portal with carved pediment!
          const c = e.len * 0.5, dw = min(1.85, e.len * 0.28);
          const springY = 2.40;
          edgeBox(PAL.limestone, e.p, e.q, c - dw / 2 - 0.38, c + dw / 2 + 0.38, 0, 0.65, sk, 0.18);
          edgeBox(PAL.chestnutDoor, e.p, e.q, c - dw / 2, c + dw / 2, 0, 0.18, 0.18, springY);
          edgeBox(PAL.oakDark, e.p, e.q, c - 0.05, c + 0.05, 0.18, 0.23, 0.18, springY);
          edgeBox(st.stoneTrim, e.p, e.q, c - dw / 2 - 0.28, c - dw / 2, 0, 0.28, sk, springY);
          edgeBox(st.stoneTrim, e.p, e.q, c + dw / 2, c + dw / 2 + 0.28, 0, 0.28, sk, springY);
          addArchSurround(st.stoneTrim, PAL.glassEntry, e.p, e.q, c - dw / 2, c + dw / 2, springY, 0.24, 0.30, 4, { keystone: true, glassD: 0.18 });
          const pedY = springY + dw / 2 + 0.30;
          edgeBox(st.stoneTrim, e.p, e.q, c - dw / 2 - 0.38, c + dw / 2 + 0.38, 0, 0.34, pedY, pedY + 0.16);
          edgePediment(st.stoneTrim, e.p, e.q, c - dw / 2 - 0.34, c + dw / 2 + 0.34, 0, 0.35, pedY + 0.16, pedY + 0.62);
          addWindowSpan(e, 0.65, c - dw / 2 - 0.55, [0.45], plinthH, st, { archTop: isSocorro, lintel: true, spacing: 3.1, winH: 1.85 });
          addWindowSpan(e, c + dw / 2 + 0.55, e.len - 0.65, [0.45], plinthH, st, { archTop: isSocorro, lintel: true, spacing: 3.1, winH: 1.85 });
        }
        continue;
      }
      if (e.isRoad) {
        addWindowSpan(e, 0.65, e.len - 0.65, [0.45], plinthH, st, { archTop: false, lintel: true, shutters: isFranciscanos, spacing: 3.3, winH: 1.80 });
      } else if (e.len >= 3.5) {
        addWindowSpan(e, 0.80, e.len - 0.80, [0.50], plinthH, st, { lintel: true, spacing: 4.0, winH: 1.55 });
      }
    }

    // Upper civic / parish / conservatory floors
    const socorroBalEdges = new Set(part.edges.filter((e) => e.isRoad && edgeExposedAt(e, topY) && e.len >= 4.0).sort((a, b) => b.len - a.len).slice(0, 2));
    for (const e of part.edges) {
      if (!edgeExposedAt(e, topY) || e.len < 2.1) continue;
      if (isSocorro && socorroBalEdges.has(e)) {
        for (let fi = 0; fi < floorYs.length; fi++) {
          const fy = floorYs[fi];
          if (fy <= e.adjH + 0.3) continue;
          if (fi === 0 || fi === 2) {
            addIronBalcony(e, 0.55, e.len - 0.55, fy, topY, st, { pediment: true, depth: 0.64 });
          } else {
            addWindowSpan(e, 0.60, e.len - 0.60, [fy], topY, st, { pediment: false, lintel: true, spacing: 3.1, winH: 1.72 });
          }
        }
      } else if (isFranciscanos && e.isRoad && e.len >= 3.6) {
        for (let fi = 0; fi < floorYs.length; fi++) {
          const fy = floorYs[fi];
          if (fy <= e.adjH + 0.3) continue;
          if (fi === 0 || fi === floorYs.length - 1) {
            addIronBalcony(e, 0.60, e.len - 0.60, fy, topY, st, { pediment: false, depth: 0.60 });
          } else {
            addWindowSpan(e, 0.65, e.len - 0.65, [fy], topY, st, { shutters: true, lintel: true, spacing: 3.0, winH: 1.68 });
          }
        }
      } else if (isMusica && e.isRoad) {
        addWindowSpan(e, 0.55, e.len - 0.55, floorYs, topY, st, { archTop: true, pediment: true, shutters: true, spacing: 2.6, winH: 1.85 });
      } else {
        addWindowSpan(e, 0.70, e.len - 0.70, floorYs, topY, st, {
          shutters: isFranciscanos && !isComplex,
          lintel: true,
          spacing: e.isRoad ? 3.2 : 4.0,
          winH: 1.62,
        });
      }
    }

    // Authentic pitched heritage roofs + civic/parish/music roof crowns!
    const peakY = addCantabrianRoof(part, topY, st, {
      isMain, overhang: isFranciscanos ? 0.54 : 0.48, dormers: true, archedDormers: true, mansard: isSocorro, chimneys: true, allowGable: false,
    });

    if (isMain && part.pole.r >= 1.8) {
      const { pole } = part;
      if (isSocorro || isMusica) {
        // Octagonal glazed civic / acoustic music cupola lantern!
        const rad = isSocorro ? 1.55 : 1.25;
        const baseL = peakY - 0.15;
        turned(st.trim, pole.x, pole.y, [[baseL, rad], [baseL + 1.45, rad]], 8);
        turned(st.glass, pole.x, pole.y, [[baseL + 0.25, rad + 0.22], [baseL + 1.18, rad + 0.22]], 8);
        turned(st.trim, pole.x, pole.y, [[baseL + 1.38, rad + 0.24], [baseL + 1.56, rad + 0.24]], 8);
        turned(st.roof, pole.x, pole.y, [[baseL + 1.56, rad + 0.22], [baseL + 2.75, 0.08]], 8);
        turned(PAL.brass, pole.x, pole.y, [[baseL + 2.70, 0.08], [baseL + 3.45, 0.02]], 6);
      } else if (isFranciscanos && primaryRoad) {
        // Dignified Franciscan parish stone rooftop gablet & gilt cross finial!
        const { p, q, len } = primaryRoad;
        const c = len * 0.5;
        edgeBox(PAL.sandstone, p, q, c - 1.15, c + 1.15, -0.30, 0.15, topY - 0.10, topY + 1.15, { back: true });
        edgePediment(PAL.sandstone, p, q, c - 1.25, c + 1.25, -0.30, 0.20, topY + 1.15, topY + 2.15, { back: true });
        // Delicate gilt cross atop gablet
        const crossBase = edgePt(p, q, c, -0.05, topY + 2.12);
        const crossTop = edgePt(p, q, c, -0.05, topY + 3.25);
        const crossL = edgePt(p, q, c - 0.36, -0.05, topY + 2.86);
        const crossR = edgePt(p, q, c + 0.36, -0.05, topY + 2.86);
        s.bar(PAL.brass, crossBase, crossTop, 0.10, 0.10);
        s.bar(PAL.brass, crossL, crossR, 0.10, 0.10);
      }
    }
  }
};

// =================================================================================================
// BUILDER C: 17 Historic Santander Villas & Palacetes (Belle Époque / Cantabrian Palacete Craft)
// =================================================================================================
const buildHistoricVilla = () => {
  // Tailored curated palettes per named villa so neighboring villas contrast harmoniously!
  const presets = {
    villas_03: { wall: PAL.warmCream,    roof: PAL.terracotta,   shutter: PAL.shutterGreen, slate: false, turret: false }, // Villa Sarita
    villas_04: { wall: PAL.ivoryVilla,   roof: PAL.slateDark,    shutter: PAL.shutterNavy,  slate: true,  turret: false }, // Villa Concepción
    villas_07: { wall: PAL.sandstone,    roof: PAL.slateDark,    shutter: PAL.shutterNavy,  slate: true,  turret: true  }, // Villa Carmen Santander
    villas_14: { wall: PAL.softApricot,  roof: PAL.slateBlue,    shutter: PAL.shutterGreen, slate: true,  turret: false }, // Villa Soledad (has own 14m spire tower part!)
    villas_15: { wall: PAL.limestoneLt,  roof: PAL.terracotta,   shutter: PAL.shutterGreen, slate: false, turret: false }, // Villa Amelia
    villas_17: { wall: PAL.cantabrianOch,roof: PAL.slateDark,    shutter: PAL.shutterNavy,  slate: true,  turret: true  }, // Villa Conchita
    villas_18: { wall: PAL.whitewash,    roof: PAL.terracottaLt, shutter: PAL.shutterGreen, slate: false, turret: false }, // Villa La Mexicanas (Indiano!)
    villas_19: { wall: PAL.ivoryVilla,   roof: PAL.slateDark,    shutter: PAL.shutterNavy,  slate: true,  turret: false }, // Villa Patricia
    villas_20: { wall: PAL.softApricot,  roof: PAL.terracotta,   shutter: PAL.shutterGreen, slate: false, turret: false }, // Villa Marina
    villas_21: { wall: PAL.paleSand,     roof: PAL.terracotta,   shutter: PAL.shutterGreen, slate: false, turret: true  }, // Villa Miguela
    villas_22: { wall: PAL.whitewash,    roof: PAL.slateDark,    shutter: PAL.shutterNavy,  slate: true,  turret: true  }, // Villa Blanco
    villas_23: { wall: PAL.warmCream,    roof: PAL.terracottaLt, shutter: PAL.shutterGreen, slate: false, turret: false }, // Villa Irene
    villas_27: { wall: PAL.limestone,    roof: PAL.slateBlue,    shutter: PAL.shutterNavy,  slate: true,  turret: true  }, // Villa Lines
    villas_30: { wall: PAL.cantabrianOch,roof: PAL.terracotta,   shutter: PAL.shutterGreen, slate: false, turret: false }, // Villa Carrito
    villas_31: { wall: PAL.ivoryVilla,   roof: PAL.terracotta,   shutter: PAL.shutterGreen, slate: false, turret: false }, // Villa Carmen 2
    villas_32: { wall: PAL.paleSand,     roof: PAL.terracottaDk, shutter: PAL.shutterChest, slate: false, turret: true  }, // Villa Lojondo
    villas_34: { wall: PAL.whitewash,    roof: PAL.slateDark,    shutter: PAL.shutterNavy,  slate: true,  turret: false }, // Villa Zamara
  };
  const pr = presets[which] ?? { wall: PAL.ivoryVilla, roof: PAL.slateDark, shutter: PAL.shutterNavy, slate: true, turret: false };

  const st = {
    plinth: pr.slate ? PAL.ashlarLight : PAL.ashlarWarm,
    wall: pr.wall,
    trim: PAL.trimWhite,
    stoneTrim: PAL.limestone,
    quoin: pr.slate ? PAL.quoinCream : PAL.quoinWarm,
    roof: pr.roof,
    ridge: pr.slate ? PAL.zincLight : PAL.terracottaDk,
    eave: pr.slate ? PAL.trimWhite : PAL.oakDark,
    soffit: pr.slate ? PAL.concreteWhite : PAL.oakWarm,
    shutter: pr.shutter,
    glass: PAL.glassCoastal,
    useSlate: pr.slate,
  };

  for (const part of parts) {
    const topY = part.clampedTop;
    const isMain = part === mainPart;
    const isSoledadTower = which === "villas_14" && part.clampedTop >= 13.5;
    const isMexicanasVeranda = which === "villas_18" && part.clampedTop <= 6.0;
    const isBlancoConservatory = which === "villas_22" && part.clampedTop <= 5.0;
    const isSmallLowWing = parts.length >= 2 && topY <= 5.2 && part.area < 55;

    const plinthH = topY <= 6.6 ? 2.85 : topY >= 15.0 ? 3.85 : 3.30;
    const floorStep = topY <= 11.5 ? 3.05 : 3.20;

    culledWalls(st.plinth, part.edges, sk, min(plinthH, topY));
    if (topY > plinthH + 0.2) {
      culledWalls(st.wall, part.edges, plinthH, topY);
    }

    // Dressed limestone water-table belt course (skip mid-height on glass conservatory wing!)
    if (!isBlancoConservatory) {
      perimeterBand(st.stoneTrim, part.edges, min(plinthH, topY) - 0.22, min(plinthH, topY) + 0.04, 0.26, { minLen: minBandEdge });
    }
    if (topY > plinthH + 1.5 && !isVeryComplex) {
      addCornerQuoins(part, plinthH, topY, st.quoin, { maxCorners: isComplex ? 4 : 6 });
    }

    // Special Indiano Colonnaded Veranda Wing on Villa La Mexicanas!
    if (isMexicanasVeranda) {
      for (const e of part.edges) {
        if (!edgeExposedAt(e, topY) || e.len < 4.0) continue;
        // White Indiano veranda columns & balustrade terrace over the +4.32 m hillside!
        const bays = max(3, floor((e.len - 1.0) / 2.6));
        const step = (e.len - 1.0) / bays;
        for (let k = 0; k <= bays; k++) {
          const pt = 0.5 + k * step;
          edgeBox(PAL.trimWhite, e.p, e.q, pt - 0.14, pt + 0.14, 0.22, 0.36, plinthH, topY - 0.25, { back: true });
        }
        edgeQuad(st.glass, e.p, e.q, 0.65, e.len - 0.65, 0.18, plinthH + 0.90, topY - 0.55);
        edgeBox(PAL.trimWhite, e.p, e.q, 0.40, e.len - 0.40, 0.24, 0.34, plinthH + 0.04, plinthH + 0.86, { back: true });
      }
      addCantabrianRoof(part, topY, st, { isMain: false, overhang: 0.44, dormers: false, chimneys: false, allowGable: false });
      continue;
    }

    // Special Glazed Garden Conservatory Wing on Villa Blanco!
    if (isBlancoConservatory) {
      perimeterBand(st.stoneTrim, part.edges, 0.96, 1.14, 0.24, { minLen: 0.8 });
      for (const e of part.edges) {
        if (!edgeExposedAt(e, topY) || e.len < 2.0) continue;
        edgeQuad(PAL.glassBright, e.p, e.q, 0.35, e.len - 0.35, 0.18, 1.16, topY - 0.45);
        edgeBox(PAL.trimWhite, e.p, e.q, 0.25, e.len - 0.25, 0, 0.24, topY - 0.45, topY - 0.32);
      }
      addCantabrianRoof(part, topY, st, { isMain: false, overhang: 0.40, dormers: false, chimneys: false, allowGable: false });
      continue;
    }

    const floorYs = [];
    for (let fy = plinthH; fy + 1.95 <= topY - 0.35; fy += floorStep) floorYs.push(fy);

    if (!isComplex && floorYs.length >= 2) {
      perimeterBand(st.trim, part.edges, floorYs[1] - 0.12, floorYs[1] + 0.04, 0.22, { minLen: minBandEdge * 1.3 });
    }

    const primaryRoad = part.edges
      .filter((e) => e.isRoad && edgeExposedAt(e, plinthH) && e.len >= (which === "villas_03" ? 3.2 : 4.0))
      .sort((a, b) => b.len - a.len)[0] ?? null;

    // Ground floor: Belle Époque paired-column entrance porch (+1.08 m) + shuttered ground windows!
    for (const e of part.edges) {
      if (!edgeExposedAt(e, plinthH) || e.len < 2.0) continue;
      if (isMain && e === primaryRoad && !isSoledadTower) {
        const porchCenter = e.len >= 10.5 ? e.len * 0.38 : e.len * 0.50;
        const [r0s, r1s] = addVillaPorch(e, plinthH, porchCenter, st);
        addWindowSpan(e, 0.65, r0s, [0.40], plinthH, st, { shutters: true, lintel: true, spacing: 2.9, winH: 1.50 });
        addWindowSpan(e, r1s, e.len - 0.65, [0.40], plinthH, st, { shutters: true, lintel: true, spacing: 2.9, winH: 1.50 });
        continue;
      }
      if (e.isRoad) {
        addWindowSpan(e, 0.65, e.len - 0.65, [0.40], plinthH, st, { shutters: !isComplex, lintel: true, spacing: 3.1, winH: 1.48 });
      } else if (e.len >= minDetailEdge) {
        addWindowSpan(e, 0.80, e.len - 0.80, [0.45], plinthH, st, { lintel: !isComplex, spacing: 3.8, winH: 1.40 });
      }
    }

    // Upper palacete floors: White wooden galerías / miradores (+0.80 m) + shuttered pedimented French windows + iron balconies!
    const mirMinLen = which === "villas_03" ? 3.2 : 4.2;
    const mirCandidates = part.edges
      .filter((e) => e.isRoad && edgeExposedAt(e, topY) && e.len >= mirMinLen)
      .sort((a, b) => b.len - a.len);
    const maxMir = isVeryComplex ? 1 : 2;
    let mirPlaced = 0;

    for (const e of part.edges) {
      if (!edgeExposedAt(e, topY) || e.len < 1.9) continue;
      if (floorYs.length === 0) continue;

      if (e.isRoad && mirPlaced < maxMir && mirCandidates.slice(0, maxMir).includes(e) && !isSoledadTower) {
        const mirW = min(2.75, max(1.75, e.len * (which === "villas_03" ? 0.38 : 0.28)));
        const mirCenter = (e === primaryRoad && e.len >= 10.5) ? e.len * 0.72 : e.len * 0.50;
        const mY0 = floorYs[0] + 0.10;
        const mY1 = min(topY - 0.45, floorYs[floorYs.length - 1] + 2.38);
        addCantabrianGaleria(e, mirCenter, mY0, mY1, mirW, st, { roofCap: true, depth: 0.80 });
        mirPlaced++;
        addWindowSpan(e, 0.55, mirCenter - mirW / 2 - 0.35, floorYs, topY, st, {
          pediment: true, shutters: true, spacing: 2.9, winH: 1.62,
        });
        addWindowSpan(e, mirCenter + mirW / 2 + 0.35, e.len - 0.55, floorYs, topY, st, {
          pediment: true, shutters: true, spacing: 2.9, winH: 1.62,
        });
      } else if (e.isRoad && topY >= 13.0 && e.len >= 4.2 && !isVeryComplex) {
        addIronBalcony(e, 0.55, e.len - 0.55, floorYs[0], topY, st, { pediment: true, depth: 0.64 });
        addWindowSpan(e, 0.65, e.len - 0.65, floorYs.slice(1), topY, st, {
          pediment: true, shutters: true, spacing: 2.9, winH: 1.62,
        });
      } else if (e.isRoad) {
        addWindowSpan(e, 0.55, e.len - 0.55, floorYs, topY, st, {
          pediment: true, shutters: true, spacing: 2.8, winH: 1.62,
        });
      } else if (e.len >= minDetailEdge) {
        addWindowSpan(e, 0.75, e.len - 0.75, floorYs, topY, st, {
          shutters: !isComplex && floorYs.length <= 2,
          lintel: !isVeryComplex,
          spacing: 3.5,
          winH: 1.52,
        });
      }
    }

    // Extra carved oak eaves brackets on charming compact Villa Sarita
    if (which === "villas_03") {
      for (const e of part.edges) {
        if (e.len < 2.2) continue;
        const nB = max(2, floor(e.len / 1.4));
        for (let bk = 0; bk < nB; bk++) {
          const bt = mix(0.45, e.len - 0.45, nB === 1 ? 0.5 : bk / (nB - 1));
          edgeBox(PAL.oakDark, e.p, e.q, bt - 0.06, bt + 0.06, 0, 0.44, topY - 0.48, topY - 0.24);
        }
      }
    }

    // Villa Soledad 14 m square tower gets a soaring pyramidal slate belvedere spire!
    if (isSoledadTower) {
      perimeterBand(st.eave, part.edges, topY - 0.28, topY, 0.36, { minLen: 0.5 });
      const ov = 0.45;
      const outPts = part.pts.map((pt, i) => {
        const ePrev = part.edges[(i - 1 + part.edges.length) % part.edges.length], eCurr = part.edges[i];
        const denom = max(0.5, 1 + ePrev.nx * eCurr.nx + ePrev.ny * eCurr.ny);
        const k = ov / denom;
        return [pt[0] + (ePrev.nx + eCurr.nx) * k, pt[1] + (ePrev.ny + eCurr.ny) * k];
      });
      const apex = at(part.pole.x, part.pole.y, topY + 3.45);
      for (let i = 0; i < part.pts.length; i++) {
        const a = outPts[i], b = outPts[(i + 1) % part.pts.length];
        s.tri(st.roof, at(...a, topY), at(...b, topY), apex);
        s.quad(st.soffit, at(...part.pts[i], topY), at(...part.pts[(i + 1) % part.pts.length], topY), at(...b, topY), at(...a, topY));
        s.bar(PAL.zincLight, at(...a, topY + 0.04), apex, 0.09, 0.09);
      }
      turned(PAL.brass, part.pole.x, part.pole.y, [[topY + 3.35, 0.08], [topY + 4.25, 0.02]], 6);
    } else if (!isSmallLowWing) {
      addCantabrianRoof(part, topY, st, {
        isMain, overhang: 0.50, dormers: true, archedDormers: true, mansard: topY >= 16.5 && pr.slate, chimneys: true, allowGable: true,
      });
    } else {
      addCantabrianRoof(part, topY, st, {
        isMain: false, overhang: 0.42, dormers: false, chimneys: false, allowGable: false,
      });
    }
  }

  // Signature Belle Époque octagonal corner turret on select grand palacetes!
  if (pr.turret && !isUltra) {
    const mainPlinth = mainPart.clampedTop >= 15.0 ? 3.85 : 3.30;
    const isMansardVilla = mainPart.clampedTop >= 16.5 && pr.slate;
    addCornerTurret(mainPart, mainPlinth, mainPart.clampedTop, st, { isGrandCupola: false, roofRise: isMansardVilla ? 1.85 : 0 });
  }
};

// =================================================================================================
// BUILDER D: 5 Tailored Cantabrian Residential & Park Gems (Altamira, Trueba, Rema, Altabrisa, El Candil)
// =================================================================================================
const buildResidentialGem = () => {
  const isAltamira = which === "villas_16";
  const isTrueba = which === "villas_25";
  const isRema = which === "villas_26";
  const isAltabrisa = which === "villas_28";
  const isCandil = which === "villas_29";

  // El Parque de Trueba (villas_25): charming park garden pavilion / timber-veranda chalet!
  if (isTrueba) {
    const part = parts[0];
    const { edges, pole, axis } = part;
    const plinthH = 1.25, topY = part.clampedTop; // 5.8 m
    const st = {
      plinth: PAL.ashlarWarm, wall: PAL.warmCream, trim: PAL.limestoneLt, stoneTrim: PAL.limestone,
      quoin: PAL.quoinWarm, roof: PAL.terracotta, ridge: PAL.terracottaDk, eave: PAL.oakDark, soffit: PAL.oakWarm,
      shutter: PAL.shutterGreen, glass: PAL.glassCoastal, useSlate: false,
    };
    culledWalls(st.plinth, edges, sk, plinthH);
    culledWalls(st.wall, edges, plinthH, topY);
    perimeterBand(PAL.limestone, edges, plinthH - 0.14, plinthH + 0.12, 0.26, { minLen: 0.9 });
    addCornerQuoins(part, plinthH, topY, PAL.quoinWarm, { maxCorners: 6 });

    const longest2 = [...edges].sort((a, b) => b.len - a.len).slice(0, 2);
    for (const e of edges) {
      if (longest2.includes(e) && e.len >= 9.0) {
        // Park timber veranda pergola (+1.15 m) + tall glazed garden doors & shuttered windows!
        const cD = 1.15, ct0 = 0.95, ct1 = e.len - 0.95;
        edgeBox(PAL.ashlarLight, e.p, e.q, ct0 - 0.15, ct1 + 0.15, 0, cD + 0.20, sk, 0.22);
        edgeSlopeWedge(PAL.terracottaLt, PAL.oakWarm, PAL.oakDark, e.p, e.q, ct0, ct1, topY - 1.35, topY - 1.85, 0, cD + 0.16);
        edgeBox(PAL.oakDark, e.p, e.q, ct0, ct1, cD - 0.14, cD + 0.02, topY - 2.02, topY - 1.85, { back: true });
        const posts = max(3, min(6, floor((ct1 - ct0) / 3.0) + 1));
        for (let pk = 0; pk < posts; pk++) {
          const pt = mix(ct0 + 0.25, ct1 - 0.25, pk / (posts - 1));
          edgeBox(PAL.oakDark, e.p, e.q, pt - 0.10, pt + 0.10, cD - 0.14, cD + 0.02, 0.22, topY - 2.02, { back: true });
        }
        addWindowSpan(e, ct0 + 0.4, ct1 - 0.4, [plinthH + 0.20], topY - 1.95, st, { spacing: 2.8, winH: 1.95, lintel: true, sillOff: 0.0 });
        addWindowSpan(e, ct0 + 0.5, ct1 - 0.5, [topY - 1.60], topY, st, { spacing: 3.1, winH: 1.05, shutters: true, sillOff: 0.12 });
      } else if (e.len >= 2.8) {
        addWindowSpan(e, 0.75, e.len - 0.75, [plinthH + 0.20, 3.55], topY, st, { spacing: 3.0, winH: 1.45, shutters: true, lintel: true, sillOff: 0.0 });
      }
    }
    addCantabrianRoof(part, topY, st, { isMain: true, overhang: 0.56, dormers: true, archedDormers: false, chimneys: true, allowGable: false });
    return;
  }

  // Edificio Rema (villas_26): crisp coastal white & sandstone pavilion-residence!
  if (isRema) {
    const part = parts[0];
    const { edges } = part;
    const plinthH = 1.40, topY = part.clampedTop; // 6.0 m
    const st = {
      plinth: PAL.ashlarMed, wall: PAL.whitewash, trim: PAL.trimWhite, stoneTrim: PAL.sandstone,
      roof: PAL.slateBlue, ridge: PAL.zincLight, eave: PAL.trimWhite, soffit: PAL.concreteWhite,
      glass: PAL.glassCoastal, useSlate: true,
    };
    culledWalls(st.plinth, edges, sk, plinthH);
    culledWalls(st.wall, edges, plinthH, topY);
    perimeterBand(PAL.sandstone, edges, plinthH - 0.20, plinthH + 0.04, 0.28, { minLen: 0.9 });
    perimeterBand(PAL.trimWhite, edges, 3.35, 3.52, 0.26, { minLen: 1.2 });

    const longest2 = [...edges].sort((a, b) => b.len - a.len).slice(0, 2);
    for (const e of edges) {
      if (e.len < 2.2) continue;
      if (longest2.includes(e) && e.len >= 10.0) {
        // Cantilevered upper coastal loggia terrace (+0.76 m) + ground bronze-framed panoramic glazing!
        addModernBalcony(e, 0.85, e.len - 0.85, 3.55, topY, st, { depth: 0.74 });
        addWindowSpan(e, 0.95, e.len - 0.95, [0.85], 3.32, st, { bronzeFrame: true, spacing: 3.4, winH: 1.65 });
        // Coastal stone entrance canopy on longest facade
        if (e === longest2[0]) {
          addHotelMarquee(e, 3.55, e.len * 0.5, st, { depth: 1.05, width: 4.0, withPiers: true });
        }
      } else {
        addWindowSpan(e, 0.65, e.len - 0.65, [plinthH + 0.12, 3.65], topY, st, { bronzeFrame: true, spacing: 3.4, winH: 1.48, sillOff: 0.0 });
      }
    }
    addCantabrianRoof(part, topY, st, { isMain: true, overhang: 0.50, dormers: false, chimneys: true, allowGable: false });
    return;
  }

  // Edificio Altamira (villas_16), Edificio Altabrisa (villas_28) & Edificio El Candil (villas_29)
  const st = isAltamira ? {
    plinth: PAL.ashlarWarm, wall: PAL.sandstone, accent: PAL.limestoneLt, trim: PAL.trimWhite, stoneTrim: PAL.limestoneLt,
    quoin: PAL.quoinCream, roof: PAL.slateDark, ridge: PAL.zincLight, eave: PAL.limestoneLt, soffit: PAL.concreteWhite,
    shutter: PAL.shutterNavy, glass: PAL.glassCoastal, useSlate: true, styleMode: "bourgeois",
  } : isAltabrisa ? {
    plinth: PAL.ashlarLight, wall: PAL.whitewash, accent: PAL.sandstone, trim: PAL.trimWhite, stoneTrim: PAL.limestone,
    roof: PAL.slateBlue, ridge: PAL.zincLight, eave: PAL.trimWhite, soffit: PAL.concreteWhite,
    glass: PAL.glassCoastal, useSlate: true, styleMode: "coastal",
  } : {
    // Edificio El Candil (6 parts, 85 verts -> warm Cantabrian brick & crisp white concrete slabs!)
    plinth: PAL.ashlarWarm, wall: PAL.ochreBrick, accent: PAL.limestoneLt, trim: PAL.trimWhite, stoneTrim: PAL.limestone,
    roof: PAL.terracotta, ridge: PAL.terracottaDk, eave: PAL.trimWhite, soffit: PAL.concreteWhite,
    glass: PAL.glassCoastal, useSlate: false, styleMode: "candil",
  };

  for (const part of parts) {
    const topY = part.clampedTop;
    const isMain = part === mainPart;
    const plinthH = 3.85;
    const floorStep = topY >= 17.5 ? 3.25 : 3.15;

    culledWalls(st.plinth, part.edges, sk, plinthH);
    culledWalls(st.wall, part.edges, plinthH, topY);
    if (isCandil && topY >= 20.5) lid(PAL.zincDark, part.pts, topY);

    perimeterBand(st.trim, part.edges, plinthH - 0.22, plinthH + 0.04, 0.28, { minLen: minBandEdge });

    const floorYs = [];
    for (let fy = plinthH; fy + 2.1 <= topY - 0.40; fy += floorStep) floorYs.push(fy);

    // Continuous horizontal slabs on coastal/candil facades
    const bandFloors = (isUltra || isAltamira) ? floorYs.filter((_, i) => i % 2 === 1) : floorYs.slice(1);
    for (const fy of bandFloors) {
      perimeterBand(st.trim, part.edges, fy - 0.18, fy + 0.02, 0.26, { minLen: minBandEdge * 1.3 });
    }
    if (isAltamira) addCornerQuoins(part, plinthH, topY, st.quoin, { maxCorners: 4 });

    const primaryRoad = part.edges
      .filter((e) => e.isRoad && edgeExposedAt(e, plinthH) && e.len >= 4.0)
      .sort((a, b) => b.len - a.len)[0] ?? null;

    // Ground portals & shop/lobby bays
    for (const e of part.edges) {
      if (!edgeExposedAt(e, plinthH) || e.len < (e.isRoad ? 3.0 : 5.2)) continue;
      if (isMain && e === primaryRoad) {
        const [r0s, r1s] = addHotelMarquee(e, plinthH, e.len * 0.5, st, { depth: 0.98, width: min(3.8, e.len * 0.34), withPiers: true });
        addWindowSpan(e, 0.70, r0s, [0.45], plinthH, st, { bronzeFrame: !isAltamira, spacing: 3.6, winH: 1.85 });
        addWindowSpan(e, r1s, e.len - 0.70, [0.45], plinthH, st, { bronzeFrame: !isAltamira, spacing: 3.6, winH: 1.85 });
        continue;
      }
      if (e.isRoad) {
        addWindowSpan(e, 0.75, e.len - 0.75, [0.45], plinthH, st, { bronzeFrame: !isAltamira, spacing: 3.8, winH: 1.85 });
      } else if (!isUltra) {
        addWindowSpan(e, 0.90, e.len - 0.90, [0.50], plinthH, st, { bronzeFrame: !isAltamira, spacing: 4.8, winH: 1.65 });
      }
    }

    // Upper residential floors
    let galCount = 0;
    for (const e of part.edges) {
      if (!edgeExposedAt(e, topY) || e.len < minDetailEdge) continue;
      const activeFloors = isUltra && floorYs.length > 3
        ? floorYs.filter((_, i) => i % 2 === 0 || i === floorYs.length - 1)
        : floorYs;

      if (st.styleMode === "bourgeois" && e.isRoad && e.len >= 5.2 && galCount < 2) {
        const mirW = min(2.7, e.len * 0.30);
        const mY0 = floorYs[0] + 0.10, mY1 = min(topY - 0.50, floorYs[floorYs.length - 1] + 2.40);
        addCantabrianGaleria(e, e.len * 0.5, mY0, mY1, mirW, st, { roofCap: false, depth: 0.80 });
        galCount++;
        addWindowSpan(e, 0.55, e.len * 0.5 - mirW / 2 - 0.35, floorYs, topY, st, { pediment: false, lintel: true, spacing: 3.2 });
        addWindowSpan(e, e.len * 0.5 + mirW / 2 + 0.35, e.len - 0.55, floorYs, topY, st, { pediment: false, lintel: true, spacing: 3.2 });
      } else if (st.styleMode === "bourgeois" && e.isRoad && e.len >= 3.4) {
        for (let fi = 0; fi < floorYs.length; fi++) {
          const fy = floorYs[fi];
          if (fy <= e.adjH + 0.3) continue;
          if (fi === 0 || fi === floorYs.length - 1) addIronBalcony(e, 0.50, e.len - 0.50, fy, topY, st, { pediment: false, depth: 0.64 });
          else addWindowSpan(e, 0.55, e.len - 0.55, [fy], topY, st, { pediment: false, lintel: true, spacing: 3.3, winH: 1.72 });
        }
      } else if ((st.styleMode === "coastal" || st.styleMode === "candil") && (e.isRoad || (isAltabrisa && e.len >= 9.0)) && e.len >= 4.8) {
        const pad = 0.45;
        for (const fy of activeFloors) {
          if (fy > e.adjH + 0.35) addModernBalcony(e, pad, e.len - pad, fy, topY, st, { depth: 0.68 });
        }
        if (activeFloors.length < floorYs.length) {
          const rem = floorYs.filter((f) => !activeFloors.includes(f));
          addWindowSpan(e, pad, e.len - pad, rem, topY, st, { bronzeFrame: true, spacing: 3.8 });
        }
      } else {
        addWindowSpan(e, 0.70, e.len - 0.70, floorYs, topY, st, {
          bronzeFrame: st.styleMode !== "bourgeois",
          lintel: !isAltamira,
          spacing: e.isRoad ? 3.5 : 4.6,
          winH: 1.66,
        });
      }
    }

    // Roofs: overhanging Cantabrian roof or stepped ático parapet on tallest El Candil towers!
    if (isCandil && topY >= 20.5) {
      perimeterBand(st.trim, part.edges, topY - 0.30, topY + 0.12, 0.38, { minLen: minBandEdge * 1.3 });
      for (const e of part.edges) {
        if (e.fullBuried || e.adjH >= topY - 0.2 || e.len < minBandEdge * 1.4) continue;
        edgeBox(st.trim, e.p, e.q, 0, e.len, -0.20, 0.06, topY, topY + 0.85, { back: true });
      }
      if (part.pole.r >= 2.2) {
        const { pole, axis, pts } = part;
        const pw = max(2.8, min(pole.r * 1.15, axis.minor * 0.55));
        const pl = max(3.4, min(pole.r * 1.35, axis.major * 0.52));
        if (boxFitsInPoly(pole.x, pole.y, pl * 0.5, pw * 0.5, axis.ang, pts, 0.18)) {
          const pPts = worldBox(st.trim, pole.x, pole.y, pl, pw, axis.ang, topY, topY + 2.2, { roof: PAL.terracotta });
          for (let i = 0; i < 4; i++) {
            const a = pPts[i], b = pPts[(i + 1) % 4], el = hypot(b[0] - a[0], b[1] - a[1]);
            if (el >= 2.4) edgeQuad(st.glass, a, b, 0.45, el - 0.45, 0.18, topY + 0.5, topY + 1.85);
          }
          worldBox(PAL.terracotta, pole.x, pole.y, pl + 0.55, pw + 0.55, axis.ang, topY + 2.2, topY + 2.55, { roof: PAL.terracotta });
        }
      }
    } else {
      addCantabrianRoof(part, topY, st, {
        isMain, overhang: 0.46, dormers: !isUltra && isAltamira, archedDormers: true, mansard: isAltamira, chimneys: !isCandil || isMain, allowGable: false,
      });
    }
  }
};

// ---------- Dispatch Builder & Write GLB ----------

switch (KIND) {
  case "muelles_museum":     buildMuellesMuseum(); break;
  case "lafuente_floristas": buildLafuenteFloristas(); break;
  case "el_faro":            buildElFaro(); break;
  case "policia_local":      buildPoliciaLocal(); break;
  case "caballerizas":       buildCaballerizas(); break;
  case "hotel_abba":         buildHotelAbba(); break;
  case "hotel":              buildHotel(); break;
  case "casa_socorro":
  case "franciscanos":
  case "musica_cacho":       buildCivicHeritage(); break;
  case "residential_gem":    buildResidentialGem(); break;
  default:                   buildHistoricVilla(); break;
}

writeFileSync(file, glb(s));
