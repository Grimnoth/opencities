// 55 ultra-detailed Cantabrian houses, villas, chalets & casonas for Santander's
// El Sardinero, Ciudad Jardín, Piquío, Valdenoja, La Pereda, Cueto, Mataleñas & Cabo Mayor:
//   node site/scripts/art/santander-casas-sardinero-cueto.mjs <key> <out.glb>
// Footprints, LiDAR skirts & road-facing metadata from santander-casas-sardinero-cueto.json.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil, atan2 } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-casas-sardinero-cueto.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-casas-sardinero-cueto.mjs <key> <out.glb>");
  process.exit(1);
}

const s = shape();
// OpenCities coordinates: east (+x), up (+y), south (+z = -north)
const at = (e, n, y) => [e, y, -n];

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

// Preserve CCW orientation in (e, n) and remap roadEdges cleanly when deduplicating tiny edges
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
  return { pts: cleanPts, roadSet: cleanRoad };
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
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  let bestX = (minX + maxX) / 2, bestY = (minY + maxY) / 2, bestD = -1;
  const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
  const cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  if (pointInPoly([cx, cy], pts)) {
    bestX = cx; bestY = cy; bestD = distToPolyEdges(cx, cy, pts);
  }
  const steps = 14;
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

// Dominant edge angle (OBB principal direction) for roofs, pavilions & chimneys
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

// Strict concave-safe check: inset roof ring stays inside outer with zero self/spoke intersections
const isValidRoofInset = (outer, inner) => {
  const n = outer.length;
  if (n !== inner.length || n < 3 || n > 24) return false;
  const aOut = area2D(outer), aIn = area2D(inner);
  if (aIn < max(3.5, aOut * 0.08) || aIn >= aOut * 0.94) return false;
  for (let i = 0; i < n; i++) {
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
    for (let j = 0; j < n; j++) {
      if (segIntersect(a, b, outer[j], outer[(j + 1) % n])) return false;
    }
  }
  return true;
};

// Check whether a box centered at (cx, cy) with half-extents (hw, hl) and angle ang fits strictly inside poly
const boxFitsInPoly = (cx, cy, hw, hl, ang, poly, minEdgeDist = 0.25) => {
  if (!pointInPoly([cx, cy], poly)) return false;
  const ca = cos(ang), sa = sin(ang);
  for (const [u, v] of [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]]) {
    const px = cx + u * ca - v * sa, py = cy + u * sa + v * ca;
    if (!pointInPoly([px, py], poly)) return false;
    if (minEdgeDist > 0 && distToPolyEdges(px, py, poly) < minEdgeDist) return false;
  }
  return true;
};

// ---------- 3D Solid Primitives (Verified Outward Normals, Zero Z-Fighting) ----------

const lid = (m, out, y) => {
  const o = area2D(out) < 0 ? [...out].reverse() : out;
  const tris = ShapeUtils.triangulateShape(o.map(([a, b]) => new Vector2(a, b)), []);
  for (const f of tris) {
    const p = f.map((i) => o[i]);
    const tri = area2D(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

// Wall extrusion with automatic culling of buried internal shared seams across multi-part buildings
const culledWalls = (m, edges, y0, y1) => {
  if (y1 - y0 < 0.02) return;
  for (const e of edges) {
    if (e.len < 0.03) continue;
    let drawY0 = y0;
    if (e.fullBuried) {
      if (e.minAdjH >= y1 - 0.04) continue; // completely buried internal shared seam -> cull!
      if (e.minAdjH > y0 + 0.15) drawY0 = max(y0, e.minAdjH - 0.08);
    }
    s.quad(m, at(...e.p, drawY0), at(...e.q, drawY0), at(...e.q, y1), at(...e.p, y1));
  }
};

const rawPrism = (m, out, y0, y1, { roof = m, capTop = true } = {}) => {
  const o = area2D(out) < 0 ? [...out].reverse() : out;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue;
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  }
  if (capTop) lid(roof, o, y1);
};

// Watertight 3D solid extruded outward along CCW edge (p -> q)
// t0..t1 along edge; d0..d1 outward along edge normal (dy/len, -dx/len); y0..y1 height
const edgeBox = (m, p, q, t0, t1, d0, d1, y0, y1, { back = false } = {}) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.05 || t1 - t0 < 0.025 || d1 - d0 < 0.02 || y1 - y0 < 0.02) return;
  const ux = dx / len, uy = dy / len;
  const nx = dy / len, ny = -dx / len;
  const b0 = [p[0] + ux * t0 + nx * d0, p[1] + uy * t0 + ny * d0];
  const b1 = [p[0] + ux * t1 + nx * d0, p[1] + uy * t1 + ny * d0];
  const f0 = [p[0] + ux * t0 + nx * d1, p[1] + uy * t0 + ny * d1];
  const f1 = [p[0] + ux * t1 + nx * d1, p[1] + uy * t1 + ny * d1];
  // Front (+n)
  s.quad(m, at(...f0, y0), at(...f1, y0), at(...f1, y1), at(...f0, y1));
  // Top (+up)
  s.quad(m, at(...b0, y1), at(...f0, y1), at(...f1, y1), at(...b1, y1));
  // Bottom (-up)
  s.quad(m, at(...b0, y0), at(...b1, y0), at(...f1, y0), at(...f0, y0));
  // Start cap (-u)
  s.quad(m, at(...b0, y0), at(...f0, y0), at(...f0, y1), at(...b0, y1));
  // End cap (+u)
  s.quad(m, at(...f1, y0), at(...b1, y0), at(...b1, y1), at(...f1, y1));
  // Back (-n) when detached from wall
  if (back) s.quad(m, at(...b1, y0), at(...b0, y0), at(...b0, y1), at(...b1, y1));
};

// Outward-facing single quad (STRICTLY for glass planes >= +0.18 m off supporting face!)
const edgeQuad = (m, p, q, t0, t1, d, y0, y1) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.05 || t1 - t0 < 0.05 || y1 - y0 < 0.05) return;
  const ux = dx / len, uy = dy / len, nx = (dy / len) * d, ny = (-dx / len) * d;
  const a0 = [p[0] + ux * t0 + nx, p[1] + uy * t0 + ny];
  const a1 = [p[0] + ux * t1 + nx, p[1] + uy * t1 + ny];
  s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
};

// Closed 3D sloped lean-to wedge (for porch roofs, mirador bay caps & coastal awnings)
const edgeSlopeWedge = (topMat, soffitMat, cheekMat, p, q, t0, t1, yTop, yBot, dIn, dOut, { valanceMat = null, valanceDrop = 0 } = {}) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.1 || t1 - t0 < 0.25 || dOut - dIn < 0.1 || yTop - yBot < 0.06) return;
  const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
  const b0 = [p[0] + ux * t0 + nx * dIn, p[1] + uy * t0 + ny * dIn];
  const b1 = [p[0] + ux * t1 + nx * dIn, p[1] + uy * t1 + ny * dIn];
  const f0 = [p[0] + ux * t0 + nx * dOut, p[1] + uy * t0 + ny * dOut];
  const f1 = [p[0] + ux * t1 + nx * dOut, p[1] + uy * t1 + ny * dOut];
  // Top sloped roof (+up / +n)
  s.quad(topMat, at(...b0, yTop), at(...f0, yBot), at(...f1, yBot), at(...b1, yTop));
  // Horizontal underside return (-up)
  s.quad(soffitMat, at(...b0, yBot), at(...b1, yBot), at(...f1, yBot), at(...f0, yBot));
  // Closed triangular side cheeks (-u and +u)
  s.tri(cheekMat, at(...b0, yBot), at(...f0, yBot), at(...b0, yTop));
  s.tri(cheekMat, at(...f1, yBot), at(...b1, yBot), at(...b1, yTop));
  if (valanceMat && valanceDrop > 0.04) {
    edgeBox(valanceMat, p, q, t0, t1, dOut - 0.06, dOut, yBot - valanceDrop, yBot, { back: true });
  }
};

// Oriented 3D box in world (e, n) plane (for chimneys, roof pavilions, ridge caps)
const worldBox = (m, cx, cy, w, l, ang, y0, y1, { roof = m } = {}) => {
  const ca = cos(ang), sa = sin(ang), hw = w / 2, hl = l / 2;
  const pts = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([u, v]) => [
    cx + u * ca - v * sa,
    cy + u * sa + v * ca,
  ]);
  rawPrism(m, pts, y0, y1, { roof });
  return pts;
};

// Turned octagonal/circular prism/spire (verified CCW rings)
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

// Protruding 3D perimeter belt course / slab band along exposed exterior edges
const perimeterBand = (m, edges, y0, y1, d, { minLen = 0.7 } = {}) => {
  for (const e of edges) {
    if (e.len < minLen) continue;
    if (e.adjH >= y1 - 0.12) continue;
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

    // Convexity check at start vertex p and end vertex q (CCW cross > 0 => convex exterior corner)
    const cStart = (p[0] - prev[0]) * dy - (p[1] - prev[1]) * dx;
    const cEnd = dx * (next[1] - q[1]) - dy * (next[0] - q[0]);
    const lPrev = hypot(p[0] - prev[0], p[1] - prev[1]) || 1;
    const lNext = hypot(next[0] - q[0], next[1] - q[1]) || 1;
    const sinStart = len > 1e-4 ? cStart / (lPrev * len) : 0;
    const sinEnd = len > 1e-4 ? cEnd / (len * lNext) : 0;

    // Probe 5 points slightly outside edge (+0.25 m along normal) to cull buried internal shared seams
    let adjH = 0, minAdjH = Infinity, fullBuried = false;
    if (allParts.length > 1 && len >= 0.15) {
      let coveredCount = 0, hitSumMin = Infinity;
      const probes = [0.12, 0.30, 0.50, 0.70, 0.88];
      for (const f of probes) {
        const px = mix(p[0], q[0], f) + nx * 0.26;
        const py = mix(p[1], q[1], f) + ny * 0.26;
        let hitH = 0;
        for (let j = 0; j < allParts.length; j++) {
          if (j === partIdx) continue;
          if (pointInPoly([px, py], allParts[j].pts)) {
            hitH = max(hitH, allParts[j].clampedTop);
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

  // Fallback for parts/buildings with zero tagged roadEdges (e.g., Pabellón 3): promote longest exposed sides!
  const exposedRoads = edges.filter((e) => e.isRoad && e.adjH < part.clampedTop - 0.5);
  if (exposedRoads.length === 0) {
    const candidates = edges
      .filter((e) => !e.fullBuried && e.adjH < part.clampedTop - 0.5 && e.len >= 3.5)
      .sort((a, b) => b.len - a.len);
    for (let k = 0; k < min(3, candidates.length); k++) {
      candidates[k].isRoad = true;
      candidates[k].promotedRoad = true;
    }
  }
  return edges;
};

// ---------- Deterministic Hash & Authentic Cantabrian Coastal Palettes ----------

const hash = (str) => {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
};

// Strictly "surface #rrggbb" materials ONLY (NEVER bare #hex!)
const PAL = {
  // Dressed Cantabrian Ashlar & Limestone
  ashlarWarm:    "ashlar #a89d8a",
  ashlarMed:     "ashlar #9c9383",
  ashlarLight:   "ashlar #bbb3a2",
  ashlarDark:    "ashlar #8a8274",
  quoinCream:    "ashlar #d5cbb7",
  quoinWarm:     "ashlar #cbbda5",
  limestone:     "stone #e8e1d2",
  sandstone:     "stone #dfd2bc",
  sandstoneWarm: "stone #d5c2a3",
  trimWhite:     "stone #f4f2ec",
  concreteWhite: "stone #f0ede6",

  // Stucco, Whitewash & Face-Brick
  whitewash:     "stucco #f5f2eb",
  warmCream:     "stucco #efe6d5",
  paleSand:      "stucco #e7dac3",
  cantabrianOch: "stucco #e0c79b",
  softApricot:   "stucco #e3c4a8",
  ivoryVilla:    "stucco #f7f4ed",
  redBrick:      "brick #b25e43",
  ochreBrick:    "brick #bf8054",
  deepBrick:     "brick #9c4e38",
  chimneyBrick:  "brick #9a4b37",

  // Cantabrian Terracotta Clay Tile & Dark Coastal Slate Roofs
  terracotta:    "roof #9f5236",
  terracottaLt:  "roof #b16042",
  terracottaDk:  "roof #86432b",
  slateDark:     "roof #3d454f",
  slateBlue:     "roof #495461",
  zincCap:       "metal #747f89",

  // Carved Cantabrian Oak Timber & Louvered Shutters
  oakDark:       "wood #462b1a",
  oakMed:        "wood #5f3b24",
  oakWarm:       "wood #7a4e30",
  chestnutDoor:  "wood #56321d",
  shutterGreen:  "paint #294a3b",
  shutterChest:  "wood #4e301e",
  shutterNavy:   "paint #243f59",
  railingWhite:  "paint #f4f2ec",
  awningRust:    "paint #9c4532",
  awningCream:   "paint #efe7d6",
  awningNavy:    "paint #1f3c5a",

  // Architectural Metals & Coastal Glazing
  bronze:        "metal #3a3028",
  anthracite:    "metal #2d333a",
  silverRail:    "metal #b4bcc4",
  glassMain:     "glass #324e63",
  glassCoastal:  "glass #42667e",
  glassBalcony:  "glass #688fa8",
  glassEntry:    "glass #243a49",
};

// ---------- Parse Input Building & Select Archetype ----------

const m = MAP[which];
const [lat, lon] = m.at.split(",").map(Number);
const r0 = hash(m.id);
const r1 = hash(m.id + ":pal");
const r2 = hash(m.id + ":roof");
const r3 = hash(m.id + ":detail");

const isTresTorres = m.name.includes("Tres Torres");
const isLaDelgada = m.name.includes("La Delgada");
const isMammaMia = m.name.includes("Mamma Mia");
const isBateria = m.name.includes("Telegrafía") || m.name.includes("Batería");
const isCentroSalud = m.name.includes("Centro de Salud");
const isValdecosta = m.name.includes("Valdecosta");
const isHipodromo = m.name.includes("Hipódromo");
const isCostaBella = m.name.includes("Costa Bella");
const isBellaCantabria = m.name.includes("Bella Cantabria");
const isElRecial = m.name.includes("El Recial");
const isPabellon3 = m.name.includes("Pabellón 3");
const isMinisterio = m.name.includes("Ministerio");

// Compute realistic part heights:
// - Edificio Tres Torres A/B/C sit on a steep +5.5..+6.4 m hillside with default OSM 7.5 m -> elevate to authentic 15.2..16.0 m!
// - Any part whose raw top leaves < 6.0 m above its own uphill ground gets a gentle slope-clearance bump so zero houses are buried.
const tresTorresH = m.name.includes("Torre B") ? 16.0 : m.name.includes("Torre A") ? 15.6 : 15.2;

const parts = m.parts.map((raw) => {
  const norm = normalizePart(raw);
  let clampedTop = raw.top;
  if (isTresTorres) {
    clampedTop = tresTorresH;
  } else if (m.uphill > 1.5 && raw.top - m.uphill < 6.0) {
    clampedTop = min(16.5, max(raw.top, ceil((m.uphill + 6.1) * 2) / 2));
  }
  clampedTop = min(20.0, max(7.0, clampedTop));
  const pole = findPole(norm.pts);
  const axis = principalAxis(norm.pts);
  const area = abs(area2D(norm.pts));
  const perim = perimeter2D(norm.pts);
  const compactness = (4 * PI * area) / max(1, perim * perim);
  return { ...norm, rawTop: raw.top, clampedTop, pole, axis, area, perim, compactness };
});

for (let i = 0; i < parts.length; i++) {
  parts[i].edges = buildPartEdges(parts[i], i, parts);
}

// Compute complexity tier so EVERY house hits the crisp ~800–3,200 tris (< 140 KB) sweet spot
const totalVerts = parts.reduce((t, p) => t + p.pts.length, 0);
const totalExposedPerim = parts.reduce(
  (t, p) => t + p.edges.reduce((acc, e) => acc + (!e.fullBuried && e.adjH < p.clampedTop - 0.3 ? e.len : 0), 0),
  0
);
const maxTop = parts.reduce((t, p) => max(t, p.clampedTop), 7.5);
const facadeArea = totalExposedPerim * maxTop;
const isVeryComplex = totalVerts >= 65 || facadeArea > 2300 || parts.length >= 5 || (totalVerts >= 24 && maxTop >= 14);
const isComplex = isVeryComplex || totalVerts >= 24 || facadeArea > 1400 || totalExposedPerim > 105;

const spacingScale =
  totalVerts >= 90 ? 1.58 :
  isVeryComplex ? 1.40 :
  isComplex ? 1.18 :
  totalExposedPerim < 55 ? 0.88 : 1.0;

const minDetailEdge = isVeryComplex ? 3.5 : isComplex ? 2.8 : 2.1;
const minBandEdge = isVeryComplex ? 3.1 : isComplex ? 1.85 : 0.75;

// 4 Distinct Hyper-Realistic Cantabrian House Archetypes (deterministic by name, height, lat/lon & hash)
const archetype = (() => {
  if (isTresTorres || isValdecosta || isCentroSalud || maxTop >= 12.5) return "modern_coastal";
  if (isBateria || isMammaMia || isElRecial) return "casona";
  if (isLaDelgada || isCostaBella || isBellaCantabria || isHipodromo || isPabellon3 || isMinisterio) return "belle_epoque";
  // Geographic + hash weighting:
  // - Cueto / Mataleñas / Cabo Mayor (lat >= 43.482): rich Casonas Montañesas + Belle Époque villas + Adosados
  // - El Sardinero / Piquío / Ciudad Jardín (lat < 43.4775 || lon > -3.796): Belle Époque villas + Casonas + Adosados
  // - Valdenoja / La Pereda (middle belt): Adosados costeros + Casonas + Belle Époque
  if (lat >= 43.482) {
    return r0 < 0.56 ? "casona" : r0 < 0.78 ? "belle_epoque" : "adosado";
  }
  if (lat < 43.4775 || lon > -3.796) {
    return r0 < 0.52 ? "belle_epoque" : r0 < 0.76 ? "casona" : "adosado";
  }
  // Valdenoja / La Pereda coastal residential zone
  return r0 < 0.44 ? "adosado" : r0 < 0.76 ? "casona" : "belle_epoque";
})();

const style = (() => {
  if (archetype === "casona") {
    if (isBateria) {
      return {
        archetype,
        plinth: PAL.ashlarDark,
        wall: PAL.ashlarLight,
        trim: PAL.sandstone,
        quoin: PAL.quoinWarm,
        roof: PAL.terracottaDk,
        ridge: PAL.terracottaDk,
        eave: PAL.oakDark,
        soffit: PAL.oakMed,
        shutter: PAL.shutterChest,
        glass: PAL.glassMain,
        isStoneBody: true,
      };
    }
    const walls = [PAL.whitewash, PAL.warmCream, PAL.paleSand, PAL.cantabrianOch, PAL.softApricot];
    const roofs = [PAL.terracotta, PAL.terracottaLt, PAL.terracottaDk];
    return {
      archetype,
      plinth: r1 < 0.55 ? PAL.ashlarWarm : PAL.ashlarMed,
      wall: isMammaMia ? PAL.cantabrianOch : walls[floor(r1 * walls.length)],
      trim: r2 < 0.5 ? PAL.sandstone : PAL.limestone,
      quoin: r1 < 0.5 ? PAL.quoinCream : PAL.quoinWarm,
      roof: roofs[floor(r2 * roofs.length)],
      ridge: PAL.terracottaDk,
      eave: PAL.oakDark,
      soffit: PAL.oakMed,
      shutter: r3 < 0.55 ? PAL.shutterGreen : PAL.shutterChest,
      glass: PAL.glassMain,
      isStoneBody: false,
    };
  }
  if (archetype === "belle_epoque") {
    const useSlate = isLaDelgada || isPabellon3 || r2 < 0.58;
    const walls = [PAL.ivoryVilla, PAL.whitewash, PAL.warmCream];
    return {
      archetype,
      plinth: r1 < 0.5 ? PAL.ashlarLight : PAL.ashlarWarm,
      wall: isLaDelgada ? PAL.ivoryVilla : walls[floor(r1 * walls.length)],
      trim: PAL.trimWhite,
      stoneTrim: PAL.limestone,
      quoin: PAL.quoinCream,
      roof: useSlate ? (r3 < 0.5 ? PAL.slateDark : PAL.slateBlue) : PAL.terracotta,
      ridge: useSlate ? PAL.zincCap : PAL.terracottaDk,
      eave: PAL.trimWhite,
      soffit: PAL.concreteWhite,
      shutter: useSlate ? PAL.shutterNavy : PAL.shutterGreen,
      glass: PAL.glassCoastal,
      useSlate,
    };
  }
  if (archetype === "adosado") {
    const useSlate = r2 < 0.36;
    const bricks = [PAL.redBrick, PAL.ochreBrick, PAL.deepBrick];
    return {
      archetype,
      plinth: r1 < 0.55 ? PAL.ashlarWarm : PAL.ashlarLight,
      wall: bricks[floor(r1 * bricks.length)],
      trim: PAL.limestone,
      band: PAL.trimWhite,
      roof: useSlate ? PAL.slateDark : (r3 < 0.5 ? PAL.terracotta : PAL.terracottaLt),
      ridge: useSlate ? PAL.zincCap : PAL.terracottaDk,
      eave: PAL.oakDark,
      soffit: PAL.limestone,
      railing: PAL.railingWhite,
      frame: PAL.bronze,
      glass: PAL.glassCoastal,
      useSlate,
    };
  }
  // Archetype 4: Modern Coastal Residence / Tres Torres
  const useSlate = isTresTorres || isCentroSalud || r2 < 0.55;
  const whitePrimary = isTresTorres || isCentroSalud || r1 < 0.65;
  return {
    archetype,
    plinth: isTresTorres ? PAL.ashlarMed : PAL.ashlarLight,
    wall: whitePrimary ? PAL.whitewash : PAL.sandstone,
    accentWall: whitePrimary ? PAL.sandstone : PAL.whitewash,
    trim: PAL.trimWhite,
    roof: useSlate ? (r3 < 0.5 ? PAL.slateDark : PAL.slateBlue) : PAL.terracotta,
    ridge: useSlate ? PAL.zincCap : PAL.terracottaDk,
    eave: PAL.trimWhite,
    soffit: PAL.concreteWhite,
    frame: PAL.bronze,
    railMetal: PAL.bronze,
    glass: PAL.glassCoastal,
    useSlate,
  };
})();

const sk = min(-1.8, m.skirt);

// ---------- Architectural Facade Components (All 3D Solids, Glass >= +0.18 m) ----------

// Framed window with 3D stone sill (+0.24 m), optional 3D stone lintel (+0.24 m) & 3D flanking shutters (+0.21 m)
const addFramedWindow = (p, q, centerT, y0, w, h, {
  withShutters = false,
  withLintel = true,
  bronzeFrame = false,
  shutterMat = style.shutter ?? PAL.shutterGreen,
  trimMat = style.stoneTrim ?? style.trim,
} = {}) => {
  const y1 = y0 + h;
  const t0 = centerT - w / 2, t1 = centerT + w / 2;
  // Glass strictly at +0.18 m
  edgeQuad(style.glass, p, q, t0, t1, 0.18, y0, y1);
  if (bronzeFrame) {
    // Dark bronze 3D perimeter window frame strictly outside glass edges (+0.23 m)
    const fw = 0.09;
    edgeBox(PAL.bronze, p, q, t0 - fw, t1 + fw, 0, 0.23, y0 - fw, y0);
    if (!isVeryComplex) {
      edgeBox(PAL.bronze, p, q, t0 - fw, t1 + fw, 0, 0.23, y1, y1 + fw);
    }
    if (!isComplex) {
      edgeBox(PAL.bronze, p, q, t0 - fw, t0, 0, 0.22, y0, y1);
      edgeBox(PAL.bronze, p, q, t1, t1 + fw, 0, 0.22, y0, y1);
    }
    return;
  }
  // 3D Stone sill strictly below glass (+0.25 m)
  edgeBox(trimMat, p, q, t0 - 0.12, t1 + 0.12, 0, 0.25, y0 - 0.15, y0);
  // 3D Stone lintel strictly above glass (+0.24 m)
  if (withLintel && !isVeryComplex) {
    edgeBox(trimMat, p, q, t0 - 0.12, t1 + 0.12, 0, 0.24, y1, y1 + 0.15);
  }
  // Flanking 3D open louvered shutters strictly outside [t0, t1] (+0.21 m)
  if (withShutters) {
    const shW = min(0.36, w * 0.32);
    edgeBox(shutterMat, p, q, t0 - shW - 0.04, t0 - 0.04, 0, 0.21, y0, y1);
    edgeBox(shutterMat, p, q, t1 + 0.04, t1 + shW + 0.04, 0, 0.21, y0, y1);
  }
};

// Window grid on a given horizontal span [span0, span1] of an edge
const addWindowSpan = (edge, span0, span1, floorYs, topY, opts = {}) => {
  const { p, q, adjH, isRoad } = edge;
  const usable = span1 - span0;
  if (usable < 1.15) return;
  const baseSpacing = (opts.spacing ?? 3.0) * spacingScale * (isRoad ? 1.0 : 1.18);
  const count = max(1, min(isRoad ? 9 : 7, floor(usable / baseSpacing)));
  const step = usable / count;
  const w = min(opts.maxW ?? (isRoad ? 1.38 : 1.24), step * (opts.withShutters ? 0.40 : 0.54));

  for (let fi = 0; fi < floorYs.length; fi++) {
    const fy = floorYs[fi];
    if (fy <= adjH + 0.35) continue;
    const wy0 = fy + 0.68;
    const wy1 = min(topY - 0.52, wy0 + (opts.winH ?? 1.58));
    if (wy1 - wy0 < 0.9) continue;
    const rowShutters = Boolean(opts.withShutters) && !isVeryComplex && (isRoad || fi === 0);
    for (let k = 0; k < count; k++) {
      const c = span0 + (k + 0.5) * step;
      if (isVeryComplex && !isRoad) {
        edgeQuad(style.glass, p, q, c - w / 2, c + w / 2, 0.18, wy0, wy1);
      } else {
        addFramedWindow(p, q, c, wy0, w, wy1 - wy0, {
          withShutters: rowShutters,
          withLintel: opts.withLintel ?? (!isComplex),
          bronzeFrame: opts.bronzeFrame ?? false,
        });
      }
    }
  }
};

// Archetype 1 & 2: Monumental alternating 3D ashlar corner stone quoins (esquinales +0.22 m)
const addCornerQuoins = (part, plinthH, topY) => {
  if (isVeryComplex) return;
  const edges = part.edges;
  const n = edges.length;
  let added = 0;
  const maxCorners = isComplex ? 4 : 6;
  for (let i = 0; i < n && added < maxCorners; i++) {
    const ePrev = edges[(i - 1 + n) % n];
    const eCurr = edges[i];
    if (!eCurr.convexStart || eCurr.sinStart < 0.52) continue;
    if (ePrev.len < 2.4 || eCurr.len < 2.4) continue;
    if (ePrev.adjH >= topY - 0.5 || eCurr.adjH >= topY - 0.5) continue;
    if (!ePrev.isRoad && !eCurr.isRoad && added >= 2) continue;
    added++;
    const yStart = max(plinthH + 0.22, max(ePrev.adjH, eCurr.adjH) + 0.35);
    const stepH = isComplex ? 1.38 : 1.05;
    const blockH = 0.52;
    let idx = 0;
    for (let y = yStart; y + blockH <= topY - 0.48; y += stepH, idx++) {
      const longSide = idx % 2 === 0;
      const wA = longSide ? 0.58 : 0.34;
      const wB = longSide ? 0.34 : 0.58;
      edgeBox(style.quoin, ePrev.p, ePrev.q, ePrev.len - wA, ePrev.len + 0.10, 0, 0.22, y, y + blockH);
      edgeBox(style.quoin, eCurr.p, eCurr.q, -0.10, wB, 0, 0.22, y, y + blockH);
    }
  }
};

// Archetype 1: AUTHENTIC CANTABRIAN WOODEN SOLANA (+0.82 m) with dark-oak columns,
// carved timber railing & cantilevered stone side-wall cortafuegos corbels!
const addCasonaSolana = (edge, floorYs, topY) => {
  const { p, q, len, adjH } = edge;
  if (len < 4.0 || floorYs.length === 0) return false;

  const depth = 0.82;
  const railH = 0.98;
  const cheekW = 0.34;
  const margin = len >= 9.0 ? 1.15 : 0.72;
  const segCount = len >= 18.0 && !isComplex ? 2 : 1;
  const segSpan = (len - margin * 2) / segCount;

  let placed = false;
  for (let sIdx = 0; sIdx < segCount; sIdx++) {
    const segStart = margin + sIdx * segSpan;
    const segEnd = segStart + segSpan;
    const solW = min(len < 8.0 ? segSpan - cheekW * 2 - 0.1 : 6.4, segSpan * 0.62);
    if (solW < 2.2) continue;
    const c = (segStart + segEnd) / 2;
    const t0 = c - solW / 2, t1 = c + solW / 2;
    placed = true;

    const activeFloors = floorYs.filter((fy) => fy > adjH + 0.35 && fy + 2.1 <= topY);
    if (activeFloors.length === 0) continue;

    // Continuous cantilevered stone cortafuegos side-wall corbels framing both ends of the solana!
    const lowFy = activeFloors[0];
    const highHead = min(topY - 0.20, activeFloors[activeFloors.length - 1] + 2.65);
    for (const [ct0, ct1] of [[t0 - cheekW, t0], [t1, t1 + cheekW]]) {
      // Main ashlar cortafuegos cheek wall (+0.84 m deep)
      edgeBox(style.quoin, p, q, ct0, ct1, 0, depth + 0.02, lowFy - 0.24, highHead);
      // Authentic 2-step carved stone corbel profile underneath the cortafuegos!
      edgeBox(style.quoin, p, q, ct0, ct1, 0, depth * 0.68, lowFy - 0.56, lowFy - 0.24);
      edgeBox(style.quoin, p, q, ct0, ct1, 0, depth * 0.36, lowFy - 0.86, lowFy - 0.56);
    }

    for (const fy of activeFloors) {
      const headY = min(topY - 0.22, fy + 2.62);
      // Dark-oak cantilevered balcony deck (+0.82 m)
      edgeBox(PAL.oakDark, p, q, t0, t1, 0, depth, fy - 0.22, fy);
      // Exposed wooden floor joist corbel brackets under the deck
      const corbels = !isComplex && solW >= 4.2 ? 3 : 2;
      for (let ck = 0; ck < corbels; ck++) {
        const cx = mix(t0 + 0.45, t1 - 0.45, corbels === 1 ? 0.5 : ck / (corbels - 1));
        edgeBox(PAL.oakMed, p, q, cx - 0.11, cx + 0.11, 0, depth * 0.78, fy - 0.44, fy - 0.22);
      }
      // Carved timber railing: bottom sill + warm carved wood apron + dark-oak top handrail (all with back faces!)
      edgeBox(PAL.oakDark, p, q, t0, t1, depth - 0.12, depth + 0.01, fy, fy + 0.12, { back: true });
      edgeBox(PAL.oakWarm, p, q, t0 + 0.06, t1 - 0.06, depth - 0.10, depth - 0.02, fy + 0.12, fy + railH - 0.10, { back: true });
      edgeBox(PAL.oakDark, p, q, t0, t1, depth - 0.13, depth + 0.02, fy + railH - 0.10, fy + railH, { back: true });
      // Decorative vertical baluster ribs proud of the carved apron on compact casonas
      if (!isComplex && solW >= 2.8) {
        const ribCount = min(5, max(2, floor(solW / 1.1)));
        for (let rk = 1; rk < ribCount; rk++) {
          const rx = mix(t0 + 0.25, t1 - 0.25, rk / ribCount);
          edgeBox(PAL.oakDark, p, q, rx - 0.045, rx + 0.045, depth - 0.02, depth + 0.03, fy + 0.12, fy + railH - 0.10);
        }
      }
      // Dark-oak vertical chamfered columns rising from deck to timber beam header
      const postCount = !isComplex && solW >= 4.8 ? 3 : 2;
      for (let pk = 0; pk < postCount; pk++) {
        const px = mix(t0 + 0.14, t1 - 0.14, pk / (postCount - 1));
        edgeBox(PAL.oakDark, p, q, px - 0.09, px + 0.09, depth - 0.16, depth, fy, headY - 0.20, { back: true });
      }
      // Upper timber fascia beam + timber soffit ceiling tying solana back into facade
      edgeBox(PAL.oakDark, p, q, t0, t1, depth - 0.16, depth + 0.02, headY - 0.20, headY, { back: true });
      edgeBox(PAL.oakMed, p, q, t0, t1, 0, depth, headY, headY + 0.14);

      // Tall glazed French balcony doors behind the solana strictly at +0.18 m
      const doors = solW >= 4.6 ? 2 : 1;
      for (let dk = 0; dk < doors; dk++) {
        const dc = mix(t0 + solW * 0.27, t1 - solW * 0.27, doors === 1 ? 0.5 : dk);
        const dw = min(1.36, (solW / doors) * 0.50);
        const dTop = min(headY - 0.22, fy + 2.15);
        edgeQuad(style.glass, p, q, dc - dw / 2, dc + dw / 2, 0.18, fy + 0.08, dTop);
        if (!isComplex) {
          edgeBox(PAL.oakDark, p, q, dc - dw / 2 - 0.08, dc + dw / 2 + 0.08, 0, 0.23, dTop, dTop + 0.14);
        }
      }
    }

    // Flanking shuttered windows strictly outside the stone cortafuegos walls
    addWindowSpan(edge, segStart + 0.12, t0 - cheekW - 0.32, floorYs, topY, { withShutters: true, withLintel: true, spacing: 3.1 });
    addWindowSpan(edge, t1 + cheekW + 0.32, segEnd - 0.12, floorYs, topY, { withShutters: true, withLintel: true, spacing: 3.1 });
  }
  return placed;
};

// Archetype 2: COVERED BELLE ÉPOQUE ENTRANCE PORCH (+1.08 m) with paired columns & grounded stone steps!
const addBelleEpoquePorch = (edge, plinthH, centerT) => {
  const { p, q } = edge;
  const porchW = min(3.7, max(2.7, edge.len * 0.28));
  const t0 = centerT - porchW / 2, t1 = centerT + porchW / 2;
  const porchD = 1.08;

  // Grounded stone landing slab & cascading entrance steps (anchored all the way down to sk -> ZERO floating!)
  edgeBox(style.plinth, p, q, t0 - 0.14, t1 + 0.14, 0, porchD + 0.14, sk, 0.46);
  edgeBox(style.stoneTrim, p, q, t0 - 0.16, t1 + 0.16, 0, porchD + 0.18, 0.46, 0.56);
  // Two stepped stone entrance treads grounded to sk
  edgeBox(style.stoneTrim, p, q, t0 + 0.22, t1 - 0.22, porchD + 0.16, porchD + 0.52, sk, 0.32);
  edgeBox(style.stoneTrim, p, q, t0 + 0.22, t1 - 0.22, porchD + 0.52, porchD + 0.86, sk, 0.12);

  // Paired Belle Époque columns on left and right porch corners (pedestal + twin shafts + molded capital)
  const capBot = plinthH - 0.42;
  const pedTop = 1.10;
  for (const side of [t0 + 0.30, t1 - 0.30]) {
    // Grounded corner stone pedestal
    edgeBox(style.trim, p, q, side - 0.26, side + 0.26, porchD - 0.32, porchD + 0.04, 0.56, pedTop, { back: true });
    // Paired slender white columns (twin shafts spaced 0.24 m apart along facade)
    edgeBox(style.trim, p, q, side - 0.20, side - 0.04, porchD - 0.24, porchD - 0.06, pedTop, capBot, { back: true });
    edgeBox(style.trim, p, q, side + 0.04, side + 0.20, porchD - 0.24, porchD - 0.06, pedTop, capBot, { back: true });
    // Molded paired capital block
    edgeBox(style.trim, p, q, side - 0.26, side + 0.26, porchD - 0.30, porchD + 0.02, capBot, plinthH - 0.22, { back: true });
  }

  // Molded white entablature canopy beam + sloped slate/terracotta porch roof with closed cheeks
  edgeBox(style.trim, p, q, t0 - 0.18, t1 + 0.18, 0, porchD + 0.20, plinthH - 0.22, plinthH + 0.10);
  edgeSlopeWedge(style.roof, style.soffit, style.trim, p, q, t0 - 0.20, t1 + 0.20, plinthH + 0.72, plinthH + 0.10, 0, porchD + 0.26);

  // Welcoming villa front entry door (+0.18 m glass/wood) with stone surround jambs & pediment lintel
  const doorW = min(1.42, porchW * 0.45);
  const doorTop = min(plinthH - 0.48, 2.68);
  edgeBox(PAL.chestnutDoor, p, q, centerT - doorW / 2, centerT + doorW / 2, 0, 0.18, 0.56, 1.48);
  edgeQuad(PAL.glassEntry, p, q, centerT - doorW / 2 + 0.14, centerT + doorW / 2 - 0.14, 0.18, 1.48, doorTop);
  edgeBox(style.stoneTrim, p, q, centerT - doorW / 2 - 0.16, centerT - doorW / 2, 0, 0.24, 0.56, doorTop);
  edgeBox(style.stoneTrim, p, q, centerT + doorW / 2, centerT + doorW / 2 + 0.16, 0, 0.24, 0.56, doorTop);
  edgeBox(style.stoneTrim, p, q, centerT - doorW / 2 - 0.20, centerT + doorW / 2 + 0.20, 0, 0.28, doorTop, doorTop + 0.20);

  return [t0 - 0.35, t1 + 0.35];
};

// Archetype 2: WHITE GLAZED BOW-WINDOW / MIRADOR BAY (+0.78 m deep) with mullions & pitched cap!
const addBelleEpoqueMirador = (edge, centerT, y0, y1, bayW) => {
  const { p, q } = edge;
  const depth = 0.78;
  const t0 = centerT - bayW / 2, t1 = centerT + bayW / 2;
  if (y1 - y0 < 2.1 || bayW < 1.7) return;

  // Molded stepped base corbel under the mirador
  edgeBox(style.trim, p, q, t0 - 0.08, t1 + 0.08, 0, depth + 0.08, y0 - 0.24, y0);
  edgeBox(style.stoneTrim, p, q, t0 + 0.10, t1 - 0.10, 0, depth * 0.56, y0 - 0.50, y0 - 0.24);

  // Crisp bright-white painted bay body (+0.78 m)
  edgeBox(style.trim, p, q, t0, t1, 0, depth, y0, y1);

  // Panoramic glazed front per floor STRICTLY +0.18 m proud of mirador face (= depth + 0.18 m)
  const baySpanH = y1 - y0;
  const tiers = baySpanH >= 5.2 ? 2 : 1;
  const tierH = baySpanH / tiers;
  for (let ti = 0; ti < tiers; ti++) {
    const gy0 = y0 + ti * tierH + 0.58;
    const gy1 = y0 + (ti + 1) * tierH - 0.28;
    if (gy1 - gy0 < 1.0) continue;
    edgeQuad(style.glass, p, q, t0 + 0.18, t1 - 0.18, depth + 0.18, gy0, gy1);
    // Crisp white vertical mullions proud of glass (+0.18..+0.24 m)
    const m1 = mix(t0 + 0.18, t1 - 0.18, 0.33);
    const m2 = mix(t0 + 0.18, t1 - 0.18, 0.67);
    edgeBox(style.trim, p, q, m1 - 0.045, m1 + 0.045, depth + 0.18, depth + 0.24, gy0, gy1);
    edgeBox(style.trim, p, q, m2 - 0.045, m2 + 0.045, depth + 0.18, depth + 0.24, gy0, gy1);
    // Horizontal transom bar
    if (!isComplex) {
      const transY = gy1 - 0.38;
      edgeBox(style.trim, p, q, t0 + 0.16, t1 - 0.16, depth + 0.18, depth + 0.24, transY - 0.04, transY + 0.04);
    }
  }

  // Crowning cornice + pitched slate/terracotta mirador mini-roof
  edgeBox(style.trim, p, q, t0 - 0.12, t1 + 0.12, 0, depth + 0.16, y1 - 0.16, y1 + 0.10);
  edgeSlopeWedge(style.roof, style.soffit, style.trim, p, q, t0 - 0.14, t1 + 0.14, y1 + 0.62, y1 + 0.10, 0, depth + 0.22);
};

// Archetype 3: ADOSADO GROUND GARAGE / PORTAL + PORCH CANOPY (+0.90 m)
const addAdosadoGround = (edge, plinthH, isPrimary) => {
  const { p, q, len, adjH, isRoad } = edge;
  if (adjH >= plinthH - 0.3 || len < (isRoad ? 3.2 : 5.0)) return;
  if (!isRoad) {
    addWindowSpan(edge, 0.9, len - 0.9, [0.35], plinthH, { spacing: 4.0, winH: 1.45, withLintel: false });
    return;
  }

  let reserved = [];
  // Primary road edge gets projecting +0.90 m porch canopy over residential portal + garage door!
  if (isPrimary && len >= 6.4) {
    const canW = min(3.1, len * 0.30);
    const canC = len * 0.30;
    const c0 = max(0.75, canC - canW / 2), c1 = c0 + canW;
    // Projecting +0.90 m white/limestone porch canopy slab + sloped cap
    edgeBox(style.band, p, q, c0 - 0.12, c1 + 0.12, 0, 0.90, plinthH - 0.30, plinthH + 0.06);
    edgeSlopeWedge(style.roof, style.soffit, style.trim, p, q, c0 - 0.14, c1 + 0.14, plinthH + 0.48, plinthH + 0.06, 0, 0.96);
    // Grounded slender dark-bronze porch piers anchored cleanly down to sk
    edgeBox(PAL.bronze, p, q, c0, c0 + 0.18, 0.72, 0.88, sk, plinthH - 0.30, { back: true });
    edgeBox(PAL.bronze, p, q, c1 - 0.18, c1, 0.72, 0.88, sk, plinthH - 0.30, { back: true });
    // Glazed & timber portal vestibule behind canopy (+0.18 m)
    const pW = min(1.5, canW * 0.56);
    const pC = (c0 + c1) / 2;
    edgeBox(PAL.chestnutDoor, p, q, pC - pW / 2, pC + pW / 2, 0, 0.18, 0.12, 1.15);
    edgeQuad(PAL.glassEntry, p, q, pC - pW / 2 + 0.12, pC + pW / 2 - 0.12, 0.18, 1.15, min(plinthH - 0.48, 2.55));
    reserved.push([c0 - 0.35, c1 + 0.35]);

    // Adjacent wide residential garage portal bay on right half
    const remStart = c1 + 0.55, remEnd = len - 0.80;
    if (remEnd - remStart >= 3.2) {
      const gW = min(2.9, (remEnd - remStart) * 0.58);
      const gC = remStart + gW / 2 + 0.25;
      const g0 = gC - gW / 2, g1 = gC + gW / 2;
      const gTop = min(plinthH - 0.58, 2.42);
      // Stone garage surround piers & lintel (+0.24 m)
      edgeBox(style.trim, p, q, g0 - 0.18, g0, 0, 0.24, sk, gTop);
      edgeBox(style.trim, p, q, g1, g1 + 0.18, 0, 0.24, sk, gTop);
      edgeBox(style.trim, p, q, g0 - 0.20, g1 + 0.20, 0, 0.26, gTop, gTop + 0.22);
      // Slatted warm timber/bronze garage door panel (+0.18 m solid with crisp horizontal ribs at +0.21 m)
      edgeBox(PAL.oakMed, p, q, g0, g1, 0, 0.18, 0.05, gTop);
      for (let sy = 0.55; sy < gTop - 0.25; sy += 0.55) {
        edgeBox(PAL.oakDark, p, q, g0 + 0.06, g1 - 0.06, 0.18, 0.22, sy, sy + 0.07);
      }
      reserved.push([g0 - 0.35, g1 + 0.35]);
      // Optional window right of garage if room remains
      if (remEnd - (g1 + 0.45) >= 1.6) {
        addWindowSpan(edge, g1 + 0.45, remEnd, [0.35], plinthH, { spacing: 3.0, winH: 1.48, withLintel: true });
      }
    }
    return;
  }

  // Secondary road edges on adosados: compact canopy portal or neat framed ground windows
  if (len >= 4.4 && !isComplex) {
    const c = len * 0.5;
    edgeBox(style.band, p, q, c - 1.1, c + 1.1, 0, 0.78, plinthH - 0.26, plinthH + 0.04);
    edgeQuad(PAL.glassEntry, p, q, c - 0.72, c + 0.72, 0.18, 0.30, min(plinthH - 0.45, 2.45));
    addWindowSpan(edge, 0.75, c - 1.35, [0.35], plinthH, { spacing: 3.2, winH: 1.45, withLintel: true });
    addWindowSpan(edge, c + 1.35, len - 0.75, [0.35], plinthH, { spacing: 3.2, winH: 1.45, withLintel: true });
  } else {
    addWindowSpan(edge, 0.75, len - 0.75, [0.35], plinthH, { spacing: 3.4, winH: 1.45, withLintel: true });
  }
};

// Archetype 3: ADOSADO UPPER-FLOOR RECESSED-LOOK TERRACE BALCONIES (+0.64 m) with crisp white railings!
const addAdosadoBalconies = (edge, floorYs, topY) => {
  const { p, q, len, adjH } = edge;
  if (len < 3.8 || floorYs.length === 0) return false;

  const depth = 0.64;
  const railH = 0.96;
  const margin = len >= 9.0 ? 0.95 : 0.60;
  const segCount = len >= 16.0 ? 2 : 1;
  const segSpan = (len - margin * 2) / segCount;

  for (let sIdx = 0; sIdx < segCount; sIdx++) {
    const segStart = margin + sIdx * segSpan;
    const segEnd = segStart + segSpan;
    const balW = min(len < 7.5 ? segSpan - 0.2 : 5.8, segSpan * 0.64);
    if (balW < 2.1) continue;
    const c = (segStart + segEnd) / 2;
    const t0 = c - balW / 2, t1 = c + balW / 2;

    for (const fy of floorYs) {
      if (fy <= adjH + 0.35 || fy + 2.1 > topY) continue;
      const headY = min(topY - 0.28, fy + 2.48);
      // Cream limestone/white terrace floor slab (+0.64 m)
      edgeBox(style.band, p, q, t0, t1, 0, depth, fy - 0.22, fy);
      // Framed brick/stone side privacy cheek piers creating recessed-terrace pocket look!
      edgeBox(style.trim, p, q, t0 - 0.22, t0, 0, depth, fy - 0.22, headY);
      edgeBox(style.trim, p, q, t1, t1 + 0.22, 0, depth, fy - 0.22, headY);
      // Crisp white painted railing panel + top handrail (with back faces!)
      edgeBox(PAL.railingWhite, p, q, t0, t1, depth - 0.08, depth, fy + 0.08, fy + railH - 0.08, { back: true });
      edgeBox(PAL.railingWhite, p, q, t0 - 0.04, t1 + 0.04, depth - 0.10, depth + 0.02, fy + railH - 0.08, fy + railH, { back: true });
      // Subtle vertical white posts proud of apron
      if (!isComplex && balW >= 3.2) {
        const midT = (t0 + t1) / 2;
        edgeBox(PAL.bronze, p, q, midT - 0.04, midT + 0.04, depth - 0.09, depth + 0.01, fy, fy + railH - 0.08, { back: true });
      }
      // Wide bronze-framed sliding terrace doors behind balcony strictly at +0.18 m
      const doors = balW >= 4.4 ? 2 : 1;
      for (let dk = 0; dk < doors; dk++) {
        const dc = mix(t0 + balW * 0.27, t1 - balW * 0.27, doors === 1 ? 0.5 : dk);
        const dw = min(1.55, (balW / doors) * 0.56);
        const dTop = min(headY - 0.16, fy + 2.12);
        edgeQuad(style.glass, p, q, dc - dw / 2, dc + dw / 2, 0.18, fy + 0.08, dTop);
        edgeBox(PAL.bronze, p, q, dc - dw / 2 - 0.07, dc + dw / 2 + 0.07, 0, 0.22, dTop, dTop + 0.10);
      }
    }
    // Flanking stone-framed windows outside the terrace cheeks
    addWindowSpan(edge, segStart + 0.1, t0 - 0.42, floorYs, topY, { withShutters: false, withLintel: true, spacing: 3.1 });
    addWindowSpan(edge, t1 + 0.42, segEnd - 0.1, floorYs, topY, { withShutters: false, withLintel: true, spacing: 3.1 });
  }
  return true;
};

// Archetype 4: MODERN COASTAL RESIDENCE / TRES TORRES cantilevered balconies (+0.70 m) + bronze window frames!
const addModernCantileverBalconies = (edge, floorYs, topY) => {
  const { p, q, len, adjH } = edge;
  if (len < 3.4 || floorYs.length === 0) return false;

  const pad0 = edge.convexStart ? 0.12 : 0.38;
  const pad1 = edge.convexEnd ? 0.12 : 0.38;
  const t0 = pad0, t1 = len - pad1;
  if (t1 - t0 < 2.2) return false;

  const depth = 0.70;
  const railH = 1.00;
  // On ultra-complex 90+ vert buildings, alternate floors if > 3 floors to keep tris razor-crisp
  const activeFloors = (isVeryComplex && floorYs.length > 3)
    ? floorYs.filter((_, idx) => idx % 2 === 0 || idx === floorYs.length - 1)
    : floorYs;

  for (const fy of activeFloors) {
    if (fy <= adjH + 0.35 || fy + 2.1 > topY) continue;
    // Wide cantilevered crisp white concrete balcony slab (+0.70 m)
    edgeBox(style.trim, p, q, t0, t1, 0, depth, fy - 0.24, fy);
    // Coastal tinted-glass balustrade panel (+0.61..+0.67 m, back face visible!)
    edgeBox(PAL.glassBalcony, p, q, t0 + 0.08, t1 - 0.08, depth - 0.09, depth - 0.03, fy + 0.08, fy + railH - 0.08, { back: true });
    // Continuous dark-bronze top handrail (+0.60..+0.70 m, back face visible!)
    edgeBox(style.railMetal, p, q, t0, t1, depth - 0.10, depth + 0.01, fy + railH - 0.08, fy + railH, { back: true });
    // Return side rails on non-very-complex facades
    if (!isVeryComplex) {
      edgeBox(style.railMetal, p, q, t0, t0 + 0.07, 0.06, depth, fy, fy + railH, { back: true });
      edgeBox(style.railMetal, p, q, t1 - 0.07, t1, 0.06, depth, fy, fy + railH, { back: true });
    }
    // Panoramic sliding glass doors behind terrace at +0.18 m with dark-bronze header beam
    const doorStep = 3.5 * spacingScale;
    const count = max(1, min(isVeryComplex ? 4 : 7, floor((t1 - t0 - 0.5) / doorStep)));
    const step = (t1 - t0 - 0.5) / count;
    const dw = min(1.95, step * 0.65);
    const dTop = min(topY - 0.48, fy + 2.18);
    for (let k = 0; k < count; k++) {
      const dc = t0 + 0.25 + (k + 0.5) * step;
      edgeQuad(style.glass, p, q, dc - dw / 2, dc + dw / 2, 0.18, fy + 0.06, dTop);
      // Dark bronze frame header strictly above glass (+0.23 m)
      edgeBox(PAL.bronze, p, q, dc - dw / 2 - 0.08, dc + dw / 2 + 0.08, 0, 0.23, dTop, dTop + 0.11);
    }
  }
  // Fill non-balcony floors (if alternated on very complex) with bronze-framed windows
  if (activeFloors.length < floorYs.length) {
    const remFloors = floorYs.filter((fy) => !activeFloors.includes(fy));
    addWindowSpan(edge, t0 + 0.2, t1 - 0.2, remFloors, topY, { bronzeFrame: true, spacing: 3.4 });
  }
  // Warm sandstone vertical accent piers framing wide modern elevations (Tres Torres signature!)
  if ((!isVeryComplex || isTresTorres) && len >= 9.0) {
    const pierY0 = max(floorYs[0] ?? 3.5, adjH + 0.3);
    edgeBox(style.accentWall, p, q, 0.05, 0.52, 0, 0.16, pierY0, topY - 0.25);
    edgeBox(style.accentWall, p, q, len - 0.52, len - 0.05, 0, 0.16, pierY0, topY - 0.25);
  }
  return true;
};

// Ground floor treatment for Casona, Belle Époque & Modern Coastal
const addGroundFloor = (edge, plinthH, isPrimaryRoad) => {
  const { p, q, len, adjH, isRoad } = edge;
  if (adjH >= plinthH - 0.3) return;
  if (len < (isRoad ? 2.8 : 4.8)) return;

  if (archetype === "adosado") {
    addAdosadoGround(edge, plinthH, isPrimaryRoad);
    return;
  }

  if (archetype === "belle_epoque" && isPrimaryRoad && len >= 5.0 && !isPabellon3) {
    const porchCenter = len >= 10.5 ? len * 0.38 : len * 0.5;
    const [r0Span, r1Span] = addBelleEpoquePorch(edge, plinthH, porchCenter);
    // Flanking ground-floor framed villa windows outside the porch
    addWindowSpan(edge, 0.80, r0Span, [0.35], plinthH, { spacing: 3.0, winH: 1.55, withLintel: true, withShutters: !isComplex });
    addWindowSpan(edge, r1Span, len - 0.80, [0.35], plinthH, { spacing: 3.0, winH: 1.55, withLintel: true, withShutters: !isComplex });
    return;
  }

  if (archetype === "casona" && isRoad) {
    // Pizzería Mamma Mia gets an authentic warm coastal restaurant awning (+0.92 m) on its road frontage!
    if (isMammaMia && len >= 4.5) {
      const bayStep = 3.8, margin = 0.85;
      const count = max(1, min(5, floor((len - margin * 2) / bayStep)));
      const step = (len - margin * 2) / count;
      const bw = min(2.3, step * 0.70);
      for (let k = 0; k < count; k++) {
        const c = margin + (k + 0.5) * step;
        const y0 = 0.55, y1 = min(plinthH - 0.45, 2.75);
        edgeQuad(PAL.glassEntry, p, q, c - bw / 2, c + bw / 2, 0.18, y0, y1);
        edgeBox(PAL.oakDark, p, q, c - bw / 2 - 0.08, c + bw / 2 + 0.08, 0, 0.25, y1, y1 + 0.16);
        const awnMat = k % 2 === 0 ? PAL.awningRust : PAL.awningCream;
        edgeSlopeWedge(awnMat, PAL.awningCream, awnMat, p, q, c - bw / 2 - 0.12, c + bw / 2 + 0.12, y1 + 0.44, y1 - 0.02, 0.22, 0.92, {
          valanceMat: PAL.awningCream,
          valanceDrop: 0.20,
        });
      }
      return;
    }

    // Traditional Casona Montañesa stone portalada on primary road edge
    if (isPrimaryRoad && len >= 4.8) {
      const pC = len * 0.5;
      const dW = min(1.55, len * 0.24);
      const dTop = min(plinthH - 0.48, 2.65);
      // Heavy dressed limestone portal jambs & deep stone lintel (+0.28 m)
      edgeBox(style.trim, p, q, pC - dW / 2 - 0.26, pC - dW / 2, 0, 0.26, sk, dTop);
      edgeBox(style.trim, p, q, pC + dW / 2, pC + dW / 2 + 0.26, 0, 0.26, sk, dTop);
      edgeBox(style.trim, p, q, pC - dW / 2 - 0.34, pC + dW / 2 + 0.34, 0, 0.30, dTop, dTop + 0.28);
      // Recessed-look oak paneled portal door (+0.18 m solid wood + glazed upper fanlight)
      edgeBox(PAL.chestnutDoor, p, q, pC - dW / 2, pC + dW / 2, 0, 0.18, 0.05, dTop - 0.55);
      edgeQuad(PAL.glassEntry, p, q, pC - dW / 2 + 0.12, pC + dW / 2 - 0.12, 0.18, dTop - 0.55, dTop);
      // Flanking small stone-framed ground windows
      addWindowSpan(edge, 0.85, pC - dW / 2 - 0.55, [0.42], plinthH, { spacing: 3.2, winH: 1.40, withLintel: true, withShutters: !isBateria && !isComplex });
      addWindowSpan(edge, pC + dW / 2 + 0.55, len - 0.85, [0.42], plinthH, { spacing: 3.2, winH: 1.40, withLintel: true, withShutters: !isBateria && !isComplex });
      return;
    }

    addWindowSpan(edge, 0.85, len - 0.85, [0.42], plinthH, { spacing: 3.4, winH: 1.42, withLintel: true, withShutters: !isBateria && !isComplex });
    return;
  }

  if (archetype === "modern_coastal" && isRoad) {
    // Sleek modern residential entrance marquee (+0.95 m) + bronze-framed lobby/podium bays
    const y0 = 0.45, y1 = min(plinthH - 0.45, 2.85);
    if (isPrimaryRoad && len >= 5.2) {
      const mW = min(3.8, len * 0.34);
      const mC = len * 0.5;
      edgeBox(style.trim, p, q, mC - mW / 2, mC + mW / 2, 0, 0.95, plinthH - 0.30, plinthH + 0.08);
      edgeBox(PAL.bronze, p, q, mC - mW / 2 + 0.08, mC - mW / 2 + 0.24, 0.72, 0.88, sk, plinthH - 0.30, { back: true });
      edgeBox(PAL.bronze, p, q, mC + mW / 2 - 0.24, mC + mW / 2 - 0.08, 0.72, 0.88, sk, plinthH - 0.30, { back: true });
      edgeQuad(PAL.glassEntry, p, q, mC - mW * 0.36, mC + mW * 0.36, 0.18, y0, y1);
      edgeBox(PAL.bronze, p, q, mC - mW * 0.38, mC + mW * 0.38, 0, 0.24, y1, y1 + 0.14);
      addWindowSpan(edge, 0.75, mC - mW / 2 - 0.4, [0.40], plinthH, { bronzeFrame: true, spacing: 3.6, winH: 1.65 });
      addWindowSpan(edge, mC + mW / 2 + 0.4, len - 0.75, [0.40], plinthH, { bronzeFrame: true, spacing: 3.6, winH: 1.65 });
      return;
    }
    addWindowSpan(edge, 0.75, len - 0.75, [0.40], plinthH, { bronzeFrame: true, spacing: 3.8, winH: 1.65 });
    return;
  }

  // Non-road ground windows (clean, restrained)
  addWindowSpan(edge, 0.90, len - 0.90, [0.45], plinthH, {
    bronzeFrame: archetype === "modern_coastal",
    withLintel: false,
    spacing: 4.4,
    winH: 1.38,
  });
};

// ---------- Roof Dormers (Buhardillas), Skylights, Chimneys & Concave-Safe Cantabrian Roofs ----------

const addChimney = (cx, cy, baseY, topY, ang, poly) => {
  if (!boxFitsInPoly(cx, cy, 0.55, 0.75, ang, poly, 0.15)) return;
  const w = 0.86, l = 1.24;
  worldBox(PAL.chimneyBrick, cx, cy, w, l, ang, baseY, topY, { roof: PAL.chimneyBrick });
  worldBox(PAL.limestone, cx, cy, w + 0.26, l + 0.26, ang, topY, topY + 0.22, { roof: PAL.limestone });
  worldBox(PAL.anthracite, cx, cy, w * 0.50, l * 0.58, ang, topY + 0.22, topY + 0.42, { roof: PAL.anthracite });
};

// 3D Pitched Roof Dormer (Buhardilla) inset safely inside a road-facing roof slope!
const addRoofDormer = (edge, poly, roofBaseY, roofRise, { isSkylight = false } = {}) => {
  const { p, q, len, ux, uy, nx, ny } = edge;
  if (len < 5.2 || roofRise < 1.35) return;

  const count = len >= 14.5 && !isComplex ? 2 : 1;
  for (let dk = 0; dk < count; dk++) {
    const centerT = count === 1 ? len * 0.5 : mix(len * 0.28, len * 0.72, dk);
    const dw = isSkylight ? 1.35 : 1.62;
    const dFront = -0.36; // inset cleanly inward behind the eave wall line
    const dBack = isSkylight ? -1.45 : -2.05;
    const cx = p[0] + ux * centerT + nx * ((dFront + dBack) / 2);
    const cy = p[1] + uy * centerT + ny * ((dFront + dBack) / 2);
    const ang = atan2(uy, ux);
    // Strict concave guard: dormer must sit completely inside footprint!
    if (!boxFitsInPoly(cx, cy, dw * 0.58, abs(dBack - dFront) * 0.55, ang, poly, 0.20)) continue;

    if (isSkylight) {
      // Modern / Adosado raised bronze-framed skylight box sitting proudly on the roof slope
      const sy0 = roofBaseY + 0.48;
      const sy1 = roofBaseY + min(roofRise - 0.15, 1.32);
      const t0 = centerT - dw / 2, t1 = centerT + dw / 2;
      edgeBox(PAL.bronze, p, q, t0, t1, dBack, dFront, sy0, sy1, { back: true });
      // Sloped glazed skylight pane on front (+0.18 m proud of front face!)
      edgeQuad(PAL.glassCoastal, p, q, t0 + 0.12, t1 - 0.12, dFront + 0.18, sy0 + 0.18, sy1 - 0.12);
      // Sloped dark cap roof
      edgeSlopeWedge(style.roof, PAL.bronze, PAL.bronze, p, q, t0 - 0.08, t1 + 0.08, sy1 + 0.24, sy1, dBack - 0.08, dFront + 0.10);
      continue;
    }

    // Authentic Cantabrian / Belle Époque gabled dormer (Buhardilla)
    const dy0 = roofBaseY + 0.30;
    const dy1 = roofBaseY + min(roofRise + 0.10, 1.85);
    const peakY = dy1 + 0.68;
    const t0 = centerT - dw / 2, t1 = centerT + dw / 2;

    // Dormer cheek box (solid stucco, white for Belle Époque / cream for Casona)
    const bodyMat = archetype === "belle_epoque" ? PAL.trimWhite : style.wall;
    edgeBox(bodyMat, p, q, t0, t1, dBack, dFront, dy0, dy1, { back: true });
    // Framed dormer window STRICTLY +0.18 m proud of dormer front wall!
    const wPad = 0.28;
    edgeQuad(style.glass, p, q, t0 + wPad, t1 - wPad, dFront + 0.18, dy0 + 0.28, dy1 - 0.18);
    edgeBox(style.trim, p, q, t0 + wPad - 0.08, t1 - wPad + 0.08, dFront, dFront + 0.24, dy0 + 0.16, dy0 + 0.28);

    // Gable pediment front triangle + two pitched mini-roof slopes overhanging by +0.20 m!
    const fL = [p[0] + ux * (t0 - 0.18) + nx * (dFront + 0.20), p[1] + uy * (t0 - 0.18) + ny * (dFront + 0.20)];
    const fR = [p[0] + ux * (t1 + 0.18) + nx * (dFront + 0.20), p[1] + uy * (t1 + 0.18) + ny * (dFront + 0.20)];
    const fP = [p[0] + ux * centerT + nx * (dFront + 0.20), p[1] + uy * centerT + ny * (dFront + 0.20)];
    const bL = [p[0] + ux * (t0 - 0.18) + nx * (dBack - 0.10), p[1] + uy * (t0 - 0.18) + ny * (dBack - 0.10)];
    const bR = [p[0] + ux * (t1 + 0.18) + nx * (dBack - 0.10), p[1] + uy * (t1 + 0.18) + ny * (dBack - 0.10)];
    const bP = [p[0] + ux * centerT + nx * (dBack - 0.10), p[1] + uy * centerT + ny * (dBack - 0.10)];
    const pfL = [p[0] + ux * t0 + nx * dFront, p[1] + uy * t0 + ny * dFront];
    const pfR = [p[0] + ux * t1 + nx * dFront, p[1] + uy * t1 + ny * dFront];
    const pfP = [p[0] + ux * centerT + nx * dFront, p[1] + uy * centerT + ny * dFront];

    // Front gable triangle (facing +n outward)
    s.tri(bodyMat, at(...pfL, dy1), at(...pfR, dy1), at(...pfP, peakY));
    // Left roof slope (facing -u and +y)
    s.quad(style.roof, at(...bL, dy1 - 0.04), at(...fL, dy1 - 0.04), at(...fP, peakY), at(...bP, peakY));
    // Right roof slope (facing +u and +y)
    s.quad(style.roof, at(...fR, dy1 - 0.04), at(...bR, dy1 - 0.04), at(...bP, peakY), at(...fP, peakY));
    // Front gable fascia bargeboards (solid 3D bars!)
    s.bar(style.eave, at(...fL, dy1 - 0.04), at(...fP, peakY + 0.04), 0.12, 0.14);
    s.bar(style.eave, at(...fR, dy1 - 0.04), at(...fP, peakY + 0.04), 0.12, 0.14);
  }
};

// Concave-safe overhanging sloped roof skirt with mitered convex corners (100% safe on ANY polygon!)
const addOverhangingRoofSkirt = (roofMat, soffitMat, fasciaMat, pts, edges, y0, y1, overhang, { skipTiny = false } = {}) => {
  const active = new Map();
  for (const e of edges) {
    if (e.len < 0.06) continue;
    if (e.fullBuried || e.adjH >= y1 - 0.15) {
      if (!e.fullBuried || e.minAdjH < y1) {
        s.quad(roofMat, at(...e.p, y0), at(...e.q, y0), at(...e.q, y1), at(...e.p, y1));
      }
      continue;
    }
    const ov = (skipTiny && e.len < 1.2) ? min(overhang, 0.30) : overhang;
    active.set(e.i, { e, ov });
    const p2 = [e.p[0] + e.nx * ov, e.p[1] + e.ny * ov];
    const q2 = [e.q[0] + e.nx * ov, e.q[1] + e.ny * ov];
    // Sloped roof skirt (+up / +outward)
    s.quad(roofMat, at(...p2, y0), at(...q2, y0), at(...e.q, y1), at(...e.p, y1));
    // Horizontal eaves soffit underside (-up)
    s.quad(soffitMat, at(...e.p, y0), at(...e.q, y0), at(...q2, y0), at(...p2, y0));
    // Timber / white fascia lip along outer eave edge on straight edges
    if (e.len >= minBandEdge) {
      edgeBox(fasciaMat, e.p, e.q, 0, e.len, ov - 0.10, ov + 0.02, y0 - 0.20, y0 + 0.04, { back: true });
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

// Build authentic, concave-safe Cantabrian pitched roof (gable, overhanging hip, or overhanging skirt + pitched crown)
const addCantabrianRoof = (part, topY, isMainPart) => {
  const { pts, pole, axis, area, compactness, edges } = part;
  const roofMat = style.roof;
  const overhang =
    archetype === "casona" ? 0.55 :
    archetype === "belle_epoque" ? 0.48 :
    archetype === "adosado" ? 0.44 : 0.46;

  // Exposed timber / stone cornice molding just under eaves
  if (archetype === "casona") {
    perimeterBand(PAL.oakMed, edges, topY - 0.34, topY - 0.08, 0.28, { minLen: minBandEdge * 1.2 });
  } else {
    perimeterBand(style.eave, edges, topY - 0.30, topY + 0.02, 0.32, { minLen: minBandEdge });
  }

  // 1. TRUE PITCHED GABLE ROOF with deep overhanging eaves & carved gable bargeboards on clean 4-vertex houses!
  const allowGable = (archetype === "casona" || archetype === "belle_epoque" || archetype === "adosado");
  if (allowGable && pts.length === 4 && axis.major >= axis.minor * 1.06 && axis.minor <= 22) {
    const eLens = [0, 1, 2, 3].map((i) => hypot(pts[(i + 1) % 4][0] - pts[i][0], pts[(i + 1) % 4][1] - pts[i][1]));
    const eaveA = (eLens[0] + eLens[2]) >= (eLens[1] + eLens[3]) ? 0 : 1;
    const p0 = pts[eaveA], p1 = pts[(eaveA + 1) % 4], p2 = pts[(eaveA + 2) % 4], p3 = pts[(eaveA + 3) % 4];
    const e0 = edges[eaveA], e1 = edges[(eaveA + 1) % 4], e2 = edges[(eaveA + 2) % 4], e3 = edges[(eaveA + 3) % 4];

    const ridgeH = min(archetype === "belle_epoque" ? 3.6 : 3.1, max(2.0, axis.minor * (archetype === "belle_epoque" ? 0.27 : 0.23)));
    const yBase = topY + 0.02;
    const yPeak = yBase + ridgeH;

    // Overhanging eave corners (outward along eave normals + verge overhang along gable ends!)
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

    // Two deep overhanging pitched roof slopes (+up / +outward)
    s.quad(roofMat, at(...o0, yBase), at(...o1, yBase), at(...r1Ov, yPeak), at(...r0Ov, yPeak));
    s.quad(roofMat, at(...o2, yBase), at(...o3, yBase), at(...r0Ov, yPeak), at(...r1Ov, yPeak));
    // Horizontal eaves soffit returns underneath both eaves
    s.quad(style.soffit, at(...p0, yBase), at(...p1, yBase), at(...o1, yBase), at(...o0, yBase));
    s.quad(style.soffit, at(...p2, yBase), at(...p3, yBase), at(...o3, yBase), at(...o2, yBase));
    // Solid outer fascia boards along both eaves
    s.bar(style.eave, at(...o0, yBase - 0.08), at(...o1, yBase - 0.08), 0.14, 0.22);
    s.bar(style.eave, at(...o2, yBase - 0.08), at(...o3, yBase - 0.08), 0.14, 0.22);

    // Solid stucco/brick gable end walls (muros piñón)
    s.tri(style.wall, at(...p1, yBase), at(...p2, yBase), at(...r1Pt, yPeak));
    s.tri(style.wall, at(...p3, yBase), at(...p0, yBase), at(...r0Pt, yPeak));
    // Attic gable windows on both gable ends (+0.18 m proud of gable wall!)
    if (ridgeH >= 2.1 && e1.len >= 5.5) {
      for (const ge of [e1, e3]) {
        if (ge.adjH < yBase) {
          addFramedWindow(ge.p, ge.q, ge.len * 0.5, yBase + 0.42, 1.05, min(1.15, ridgeH * 0.48), {
            withShutters: false,
            withLintel: true,
          });
        }
      }
    }

    // Carved 3D gable verge bargeboards (signature of Belle Époque chalets & Casonas!)
    const bargeMat = archetype === "belle_epoque" ? PAL.trimWhite : PAL.oakDark;
    s.bar(bargeMat, at(...o1, yBase - 0.04), at(...r1Ov, yPeak + 0.04), 0.18, 0.24);
    s.bar(bargeMat, at(...o2, yBase - 0.04), at(...r1Ov, yPeak + 0.04), 0.18, 0.24);
    s.bar(bargeMat, at(...o3, yBase - 0.04), at(...r0Ov, yPeak + 0.04), 0.18, 0.24);
    s.bar(bargeMat, at(...o0, yBase - 0.04), at(...r0Ov, yPeak + 0.04), 0.18, 0.24);

    // Ridge beam cap
    s.bar(style.ridge, at(...r0Ov, yPeak + 0.09), at(...r1Ov, yPeak + 0.09), 0.30, 0.22);

    // Attic dormer (buhardilla) or skylight on road-facing eave slope!
    for (const ev of [e0, e2]) {
      if (ev.isRoad && ev.len >= 5.5) {
        addRoofDormer(ev, pts, yBase, ridgeH, { isSkylight: archetype === "adosado" });
      }
    }

    // Brick chimney with limestone cap
    const chX = mix(r0Pt[0], r1Pt[0], 0.34), chY = mix(r0Pt[1], r1Pt[1], 0.34);
    addChimney(chX, chY, yBase + ridgeH * 0.35, yPeak + 0.85, axis.ang, pts);
    return yPeak;
  }

  // 2. OVERHANGING ANISOTROPIC HIP ROOF for clean convex/mild footprints passing strict inset check!
  const yBase = topY + 0.02;
  const ca = cos(axis.ang), sa = sin(axis.ang);
  const fMajor = archetype === "modern_coastal" ? 0.60 : 0.72;
  const fMinor = archetype === "modern_coastal" ? 0.42 : 0.26;
  const anisoRing = pts.map(([x, y]) => {
    const rx = x - pole.x, ry = y - pole.y;
    const u = (rx * ca + ry * sa) * fMajor;
    const v = (-rx * sa + ry * ca) * fMinor;
    return [pole.x + u * ca - v * sa, pole.y + u * sa + v * ca];
  });
  const uniformRing = pts.map(([x, y]) => [mix(pole.x, x, 0.50), mix(pole.y, y, 0.50)]);
  const chosenTop = isValidRoofInset(pts, anisoRing)
    ? anisoRing
    : isValidRoofInset(pts, uniformRing)
    ? uniformRing
    : null;

  if (chosenTop && compactness >= 0.34 && pole.r >= 2.1) {
    const pitchMul = archetype === "belle_epoque" ? 0.38 : archetype === "casona" ? 0.33 : 0.27;
    const pitchH = min(archetype === "belle_epoque" ? 3.6 : 3.1, max(1.85, pole.r * pitchMul));
    const yPeak = yBase + pitchH;

    // Overhanging hip roof slopes with solid horizontal soffit, timber/stone fascia & mitered convex corners
    const active = new Map();
    for (const e of edges) {
      if (e.len < 0.06) continue;
      const ta = chosenTop[e.i], tb = chosenTop[(e.i + 1) % pts.length];
      if (e.fullBuried || e.adjH >= yPeak - 0.1) {
        s.quad(roofMat, at(...e.p, yBase), at(...e.q, yBase), at(...tb, yPeak), at(...ta, yPeak));
        continue;
      }
      active.set(e.i, e);
      const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
      const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
      s.quad(roofMat, at(...p2, yBase), at(...q2, yBase), at(...tb, yPeak), at(...ta, yPeak));
      s.quad(style.soffit, at(...e.p, yBase), at(...e.q, yBase), at(...q2, yBase), at(...p2, yBase));
      if (e.len >= minBandEdge) {
        edgeBox(style.eave, e.p, e.q, 0, e.len, overhang - 0.10, overhang + 0.02, yBase - 0.20, yBase + 0.04, { back: true });
      }
    }
    const n = edges.length;
    for (const e of active.values()) {
      const prev = edges[(e.i - 1 + n) % n];
      const next = edges[(e.i + 1) % n];
      const p2 = [e.p[0] + e.nx * overhang, e.p[1] + e.ny * overhang];
      const q2 = [e.q[0] + e.nx * overhang, e.q[1] + e.ny * overhang];
      const ti = chosenTop[e.i], tj = chosenTop[(e.i + 1) % n];
      if (!active.has(prev.i)) {
        s.tri(roofMat, at(...e.p, yBase), at(...p2, yBase), at(...ti, yPeak));
      } else {
        const cr = prev.ux * e.uy - prev.uy * e.ux;
        if (cr > 0.12) {
          const pp2 = [e.p[0] + prev.nx * overhang, e.p[1] + prev.ny * overhang];
          s.tri(roofMat, at(...pp2, yBase), at(...p2, yBase), at(...ti, yPeak));
          s.tri(style.soffit, at(...e.p, yBase), at(...p2, yBase), at(...pp2, yBase));
        }
      }
      if (!active.has(next.i)) {
        s.tri(roofMat, at(...q2, yBase), at(...e.q, yBase), at(...tj, yPeak));
      }
    }
    lid(roofMat, chosenTop, yPeak);

    // Road-facing dormers (buhardillas / skylights) on longest road edges!
    if (archetype !== "modern_coastal" && !isBateria) {
      const roadDormerEdges = edges
        .filter((e) => e.isRoad && !e.fullBuried && e.adjH < yBase && e.len >= 5.5)
        .sort((a, b) => b.len - a.len)
        .slice(0, isComplex ? 1 : 2);
      for (const re of roadDormerEdges) {
        addRoofDormer(re, pts, yBase, pitchH, { isSkylight: archetype === "adosado" });
      }
    }

    // Traditional brick chimney(s)
    const off = min(pole.r * 0.28, 2.8);
    addChimney(pole.x + ca * off, pole.y + sa * off, yBase, yPeak + 0.80, axis.ang, pts);
    if (area > 280 && !isComplex) {
      addChimney(pole.x - ca * off, pole.y - sa * off, yBase, yPeak + 0.70, axis.ang, pts);
    }
    return yPeak;
  }

  // 3. CONCAVE-SAFE OVERHANGING SLOPED ROOF SKIRT + INSCRIBED PITCHED HIPPED CROWN
  // Works cleanly on ALL L/U/T/curved/multi-bay footprints (La Delgada, Tres Torres, Valdecosta, Pabellón 3, etc.)!
  const skirtRise = archetype === "belle_epoque" ? 1.85 : archetype === "casona" ? 1.60 : 1.45;
  addOverhangingRoofSkirt(roofMat, style.soffit, style.eave, pts, edges, yBase, yBase + skirtRise, overhang, {
    skipTiny: isVeryComplex || pts.length >= 24,
  });

  // Dormers / skylights on the longest road-facing roof slopes (strictly verified inside footprint)
  if (!isVeryComplex && archetype !== "modern_coastal" && !isBateria) {
    const roadDormerEdges = edges
      .filter((e) => e.isRoad && !e.fullBuried && e.adjH < yBase && e.len >= 5.8)
      .sort((a, b) => b.len - a.len)
      .slice(0, 2);
    for (const re of roadDormerEdges) {
      addRoofDormer(re, pts, yBase, skirtRise + 0.25, { isSkylight: archetype === "adosado" });
    }
  }

  // Inscribed pitched hipped roof crown / ridge pavilion centered cleanly at the pole of inaccessibility!
  if (pole.r >= 2.2 && (isMainPart || area >= 140)) {
    const pw = max(3.0, min(pole.r * 1.26, axis.minor * 0.65));
    const pl = max(3.4, min(pole.r * 1.42, axis.major * 0.62));
    if (boxFitsInPoly(pole.x, pole.y, pl * 0.50, pw * 0.50, axis.ang, pts, 0.15)) {
      const baseH = archetype === "modern_coastal" ? 1.20 : 0.75;
      const hipH = archetype === "belle_epoque" ? 2.15 : 1.65;
      const pavY0 = yBase + skirtRise;
      const pavPts = worldBox(archetype === "modern_coastal" ? style.trim : style.wall, pole.x, pole.y, pl, pw, axis.ang, pavY0, pavY0 + baseH, { roof: roofMat });
      const topPts = pavPts.map(([x, y]) => [mix(pole.x, x, 0.36), mix(pole.y, y, 0.36)]);
      for (let i = 0; i < 4; i++) {
        const a = pavPts[i], b = pavPts[(i + 1) % 4], ra = topPts[i], rb = topPts[(i + 1) % 4];
        s.quad(roofMat, at(...a, pavY0 + baseH), at(...b, pavY0 + baseH), at(...rb, pavY0 + baseH + hipH), at(...ra, pavY0 + baseH + hipH));
      }
      lid(roofMat, topPts, pavY0 + baseH + hipH);
      addChimney(pole.x + ca * (pl * 0.20), pole.y + sa * (pl * 0.20), pavY0 + baseH, pavY0 + baseH + hipH + 1.05, axis.ang, pts);
      return pavY0 + baseH + hipH;
    }
  }

  if (isMainPart && pole.r >= 1.1) {
    addChimney(pole.x, pole.y, yBase + skirtRise * 0.5, yBase + skirtRise + 1.45, axis.ang, pts);
  }
  return yBase + skirtRise;
};

// Optional Belle Époque corner octagonal belvedere turret on select signature corner villas (e.g. La Delgada!)
const addVillaCornerTurret = (mainPart, plinthH, topY) => {
  if (archetype !== "belle_epoque" || isVeryComplex || isPabellon3) return;
  if (!isLaDelgada && !(m.corner && topY >= 9.5 && r3 < 0.42)) return;

  const edges = mainPart.edges;
  const n = edges.length;
  let best = null;
  for (let i = 0; i < n; i++) {
    const ePrev = edges[(i - 1 + n) % n];
    const eCurr = edges[i];
    if (!eCurr.convexStart || eCurr.sinStart < 0.45) continue;
    if (ePrev.adjH >= topY - 0.5 || eCurr.adjH >= topY - 0.5) continue;
    if (!ePrev.isRoad && !eCurr.isRoad) continue;
    const score = (ePrev.isRoad && eCurr.isRoad ? 100 : 45) + min(ePrev.len, eCurr.len);
    if (!best || score > best.score) best = { ePrev, eCurr, score };
  }
  if (!best) return;

  const v = best.eCurr.p;
  const u1x = -best.ePrev.ux, u1y = -best.ePrev.uy;
  const u2x = best.eCurr.ux, u2y = best.eCurr.uy;
  let bx = u1x + u2x, by = u1y + u2y;
  const bl = hypot(bx, by) || 1;
  bx /= bl; by /= bl;
  const inset = min(1.30, max(0.75, mainPart.pole.r * 0.25));
  let tx = v[0] + bx * inset, ty = v[1] + by * inset;
  if (!pointInPoly([tx, ty], mainPart.pts)) {
    tx = mix(v[0], mainPart.pole.x, 0.30);
    ty = mix(v[1], mainPart.pole.y, 0.30);
  }
  const rad = min(1.85, max(1.35, mainPart.pole.r * 0.26));
  const crownH = 2.35;
  const turn = atan2(-by, -bx) + PI / 8;

  // Crisp octagonal Belle Époque turret shaft, glazed lantern ring (+0.19 m proud) & slate/terracotta spire
  turned(style.wall, tx, ty, [[max(plinthH, topY - 3.6), rad], [topY + crownH, rad]], 8, { turn });
  turned(style.trim, tx, ty, [[topY - 0.14, rad + 0.18], [topY + 0.14, rad + 0.18]], 8, { turn });
  turned(style.glass, tx, ty, [[topY + 0.42, rad + 0.19], [topY + crownH - 0.42, rad + 0.19]], 8, { turn });
  turned(style.trim, tx, ty, [[topY + crownH - 0.18, rad + 0.36], [topY + crownH + 0.14, rad + 0.36]], 8, { turn });
  turned(style.roof, tx, ty, [[topY + crownH + 0.14, rad + 0.34], [topY + crownH + 2.30, 0.10]], 8, { turn });
  turned(PAL.zincCap, tx, ty, [[topY + crownH + 2.25, 0.09], [topY + crownH + 3.05, 0.03]], 6);
};

// ---------- Assemble All Parts of the House / Villa ----------

let mainPart = parts[0];
for (const p of parts) {
  if (p.clampedTop > mainPart.clampedTop || (p.clampedTop === mainPart.clampedTop && p.area > mainPart.area)) {
    mainPart = p;
  }
}

for (const part of parts) {
  const topY = part.clampedTop;
  const plinthH = topY <= 8.5 ? 3.15 : archetype === "modern_coastal" ? 3.60 : 3.35;
  const floorStep = topY <= 11.5 ? 3.05 : 3.15;

  // 1. Grounded ashlar limestone plinth (sk -> plinthH) + upper walls (plinthH -> topY) with buried seam culling!
  culledWalls(style.plinth, part.edges, sk, plinthH);
  culledWalls(style.wall, part.edges, plinthH, topY);
  lid(style.roof, part.pts, topY);

  // 2. Molded 3D plinth cap water-table / belt course (+0.25 m)
  const isTinyWing = parts.length >= 4 && part.area < 40 && part.roadSet.size === 0;
  if (!isTinyWing) {
    perimeterBand(style.trim, part.edges, plinthH - 0.16, plinthH + 0.16, 0.25, { minLen: minBandEdge });
  }

  // 3. Upper floor elevations
  const floorYs = [];
  for (let fy = plinthH; fy + 2.05 <= topY - 0.35; fy += floorStep) {
    floorYs.push(fy);
  }

  // Identify primary road edge of this part (longest exposed road edge) for porch / portalada / marquee placement
  const primaryRoadEdge = part.edges
    .filter((e) => e.isRoad && !e.fullBuried && e.adjH < plinthH - 0.3)
    .sort((a, b) => b.len - a.len)[0] ?? null;

  // 4. Street-level ground floor facades
  for (const e of part.edges) {
    if (e.fullBuried) continue;
    addGroundFloor(e, plinthH, e === primaryRoadEdge);
  }

  // 5. Upper floor architectural treatment by archetype
  if (archetype === "casona") {
    addCornerQuoins(part, plinthH, topY);
    const roadCandidates = part.edges
      .filter((e) => e.isRoad && !e.fullBuried && e.adjH < topY - 0.3)
      .sort((a, b) => b.len - a.len);
    const maxSolanas = isComplex ? 1 : 2;
    let solanasPlaced = 0;

    for (const e of part.edges) {
      if (e.fullBuried || e.adjH >= topY - 0.3) continue;
      if (e.isRoad && !isBateria && solanasPlaced < maxSolanas && e.len >= 4.2 && floorYs.length > 0 && roadCandidates.slice(0, maxSolanas).includes(e)) {
        const ok = addCasonaSolana(e, floorYs, topY);
        if (ok) { solanasPlaced++; continue; }
      }
      if (e.isRoad) {
        addWindowSpan(e, 0.85, e.len - 0.85, floorYs, topY, {
          withShutters: !isBateria && !isVeryComplex,
          withLintel: true,
          spacing: 3.1,
        });
      } else if (e.len >= minDetailEdge) {
        addWindowSpan(e, 0.90, e.len - 0.90, floorYs, topY, {
          withShutters: false,
          withLintel: !isComplex,
          spacing: 3.7,
        });
      }
    }
  } else if (archetype === "belle_epoque") {
    addCornerQuoins(part, plinthH, topY);
    // Horizontal cream stringcourse on taller 11 m Belle Époque villas
    if (!isComplex && floorYs.length >= 2) {
      perimeterBand(style.trim, part.edges, floorYs[1] - 0.12, floorYs[1] + 0.10, 0.22, { minLen: minBandEdge * 1.4 });
    }
    const miradorCandidates = part.edges
      .filter((e) => e.isRoad && !e.fullBuried && e.adjH < topY - 0.3 && e.len >= 4.4)
      .sort((a, b) => b.len - a.len);
    const maxMiradores = isComplex ? 1 : 2;
    let miradoresPlaced = 0;

    for (const e of part.edges) {
      if (e.fullBuried || e.adjH >= topY - 0.3) continue;
      if (e.isRoad && floorYs.length > 0 && miradoresPlaced < maxMiradores && miradorCandidates.slice(0, maxMiradores).includes(e)) {
        const mirW = min(2.75, max(1.90, e.len * 0.26));
        // If this edge also has the porch at 0.38, offset mirador gracefully to 0.72!
        const mirCenter = (e === primaryRoadEdge && e.len >= 10.5 && !isPabellon3) ? e.len * 0.72 : e.len * 0.50;
        const mY0 = floorYs[0] + 0.10;
        const mY1 = min(topY - 0.55, floorYs[floorYs.length - 1] + 2.38);
        addBelleEpoqueMirador(e, mirCenter, mY0, mY1, mirW);
        miradoresPlaced++;
        addWindowSpan(e, 0.85, mirCenter - mirW / 2 - 0.42, floorYs, topY, { withShutters: !isComplex, withLintel: true, spacing: 3.0 });
        addWindowSpan(e, mirCenter + mirW / 2 + 0.42, e.len - 0.85, floorYs, topY, { withShutters: !isComplex, withLintel: true, spacing: 3.0 });
      } else if (e.isRoad) {
        addWindowSpan(e, 0.85, e.len - 0.85, floorYs, topY, { withShutters: !isComplex, withLintel: true, spacing: 3.1 });
      } else if (e.len >= minDetailEdge) {
        addWindowSpan(e, 0.90, e.len - 0.90, floorYs, topY, { withShutters: false, withLintel: !isComplex, spacing: 3.8 });
      }
    }
  } else if (archetype === "adosado") {
    // Crisp cream limestone horizontal bandwork between brick stories
    for (let fi = 1; fi < floorYs.length; fi++) {
      perimeterBand(style.trim, part.edges, floorYs[fi] - 0.14, floorYs[fi] + 0.10, 0.24, { minLen: minBandEdge * 1.2 });
    }
    const balCandidates = part.edges
      .filter((e) => e.isRoad && !e.fullBuried && e.adjH < topY - 0.3 && e.len >= 4.0)
      .sort((a, b) => b.len - a.len);
    const maxBals = isComplex ? 1 : 2;
    let balsPlaced = 0;

    for (const e of part.edges) {
      if (e.fullBuried || e.adjH >= topY - 0.3) continue;
      if (e.isRoad && floorYs.length > 0 && balsPlaced < maxBals && balCandidates.slice(0, maxBals).includes(e)) {
        const ok = addAdosadoBalconies(e, floorYs, topY);
        if (ok) { balsPlaced++; continue; }
      }
      if (e.isRoad) {
        addWindowSpan(e, 0.80, e.len - 0.80, floorYs, topY, { withShutters: false, withLintel: true, spacing: 3.1 });
      } else if (e.len >= minDetailEdge) {
        addWindowSpan(e, 0.85, e.len - 0.85, floorYs, topY, { withShutters: false, withLintel: !isComplex, spacing: 3.8 });
      }
    }
  } else {
    // Archetype 4: Modern Coastal Residence / Tres Torres
    // Crisp continuous horizontal concrete slab lines wrapping every upper floor
    const slabFloors = isVeryComplex && floorYs.length > 3 ? floorYs.filter((_, i) => i % 2 === 1) : floorYs.slice(1);
    for (const fy of slabFloors) {
      perimeterBand(style.trim, part.edges, fy - 0.18, fy + 0.08, 0.28, { minLen: minBandEdge * 1.3 });
    }
    // On Tres Torres & Modern Residences, cantilevered +0.70 m balconies grace road edges AND primary wide coastal elevations!
    const balconyMinLen = isVeryComplex ? 4.8 : 3.6;
    for (const e of part.edges) {
      if (e.fullBuried || e.adjH >= topY - 0.3) continue;
      const wantBalcony = !isCentroSalud && floorYs.length > 0 && (
        (e.isRoad && e.len >= balconyMinLen) ||
        (!isVeryComplex && e.len >= 7.2)
      );
      if (wantBalcony) {
        addModernCantileverBalconies(e, floorYs, topY);
      } else if (e.isRoad || e.len >= minDetailEdge) {
        addWindowSpan(e, 0.72, e.len - 0.72, floorYs, topY, {
          bronzeFrame: !isVeryComplex || e.isRoad,
          spacing: e.isRoad ? 3.2 : 3.8,
          winH: 1.68,
        });
      }
    }
  }

  // 6. Roof, overhanging eaves, dormers/skylights & brick chimneys
  if (!isTinyWing) {
    addCantabrianRoof(part, topY, part === mainPart);
  }
}

// 7. Signature Belle Époque octagonal corner turret on select corner villas (e.g. La Delgada)
if (m.corner) {
  const mainPlinth = mainPart.clampedTop <= 8.5 ? 3.15 : 3.35;
  addVillaCornerTurret(mainPart, mainPlinth, mainPart.clampedTop);
}

writeFileSync(file, glb(s));
