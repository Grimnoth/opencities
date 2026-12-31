// 50 road-facing 3D buildings for Santander's northern coastal & Sardinero–Valdenoja–Cueto corridors:
//   node site/scripts/art/santander-corridor-sardinero-roads.mjs <key> <out.glb>
// Covers: Calle Repuente (11), Av. de Cantabria (8), Calle de la Gloria (6), Calle de Valdenoja (6),
// Calle de Gerardo Diego (4), Calle de San Pedro del Mar (3), Av. de Pontejos (2), Calle de Arriba (2),
// Av. del Faro Pintor Eduardo Sanz (1), Calle de Aviche & Cueto/Monte coastal fronts.
// Footprints & LiDAR skirts from OpenStreetMap / IGN Catastro (santander-corridor-sardinero-roads.json).
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil, atan2 } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-corridor-sardinero-roads.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-corridor-sardinero-roads.mjs <key> <out.glb>");
  process.exit(1);
}

const s = shape();
// OpenCities coordinates: east (+x), up (+y), south (+z = -north)
const at = (e, n, y) => [e, y, -n];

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

// Preserve CCW orientation and remap roadEdges cleanly when deduplicating near-zero edges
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
  // Seed with vertex centroid if inside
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
  // Local hill-climb refinement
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
    if (len < 1.0) continue;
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

// Check if a radial/anisotropic shrunken roof ring stays strictly inside outer with zero self-intersections
const isValidRoofInset = (outer, inner) => {
  const n = outer.length;
  if (n !== inner.length || n < 3) return false;
  const aOut = area2D(outer), aIn = area2D(inner);
  if (aIn < max(4.0, aOut * 0.06) || aIn >= aOut * 0.96) return false;
  for (let i = 0; i < n; i++) {
    if (!pointInPoly(inner[i], outer)) return false;
    const mid = [(inner[i][0] + inner[(i + 1) % n][0]) / 2, (inner[i][1] + inner[(i + 1) % n][1]) / 2];
    if (!pointInPoly(mid, outer)) return false;
  }
  // Check non-adjacent inner edges for self-intersection (guard O(n^2) for huge polygons)
  if (n > 60) return false;
  for (let i = 0; i < n; i++) {
    const a = inner[i], b = inner[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segIntersect(a, b, inner[j], inner[(j + 1) % n])) return false;
    }
    // Check spoke outer[i]->inner[i] does not cross any non-incident outer edge
    for (let j = 0; j < n; j++) {
      if (j === i || j === (i - 1 + n) % n) continue;
      if (segIntersect(outer[i], inner[i], outer[j], outer[(j + 1) % n])) return false;
    }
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

const rawWalls = (m, out, y0, y1) => {
  const o = area2D(out) < 0 ? [...out].reverse() : out;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue;
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  }
};

const prism = (m, out, y0, y1, { roof = m, capTop = true } = {}) => {
  rawWalls(m, out, y0, y1);
  if (capTop) lid(roof, out, y1);
};

// Watertight 3D solid extruded outward along CCW edge (p -> q)
// t0, t1 in meters along edge; d0, d1 outward along edge normal (dy/len, -dx/len); y0..y1 height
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

// Outward-facing single quad (ONLY for glass planes >= +0.18 m off supporting wall!)
const edgeQuad = (m, p, q, t0, t1, d, y0, y1) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.05 || t1 - t0 < 0.05 || y1 - y0 < 0.05) return;
  const ux = dx / len, uy = dy / len, nx = (dy / len) * d, ny = (-dx / len) * d;
  const a0 = [p[0] + ux * t0 + nx, p[1] + uy * t0 + ny];
  const a1 = [p[0] + ux * t1 + nx, p[1] + uy * t1 + ny];
  s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
};

// 3D sloped shop/café awning with solid top, underside, front valance lip, and triangular side cheeks
const edgeAwning = (m, valanceMat, p, q, t0, t1, yTop, yBot, dIn, dOut) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.1 || t1 - t0 < 0.4) return;
  const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
  const b0 = [p[0] + ux * t0 + nx * dIn, p[1] + uy * t0 + ny * dIn];
  const b1 = [p[0] + ux * t1 + nx * dIn, p[1] + uy * t1 + ny * dIn];
  const f0 = [p[0] + ux * t0 + nx * dOut, p[1] + uy * t0 + ny * dOut];
  const f1 = [p[0] + ux * t1 + nx * dOut, p[1] + uy * t1 + ny * dOut];
  const valY = yBot - 0.22;
  // Top sloped roof (+up/+n)
  s.quad(m, at(...b0, yTop), at(...f0, yBot), at(...f1, yBot), at(...b1, yTop));
  // Underside return (-up)
  s.quad(m, at(...b0, yBot), at(...b1, yBot), at(...f1, yBot), at(...f0, yBot));
  // Closed triangular cheeks (-u and +u)
  s.tri(m, at(...b0, yBot), at(...f0, yBot), at(...b0, yTop));
  s.tri(m, at(...f1, yBot), at(...b1, yBot), at(...b1, yTop));
  // Hanging front valance (thickened strip from dOut-0.06 to dOut so visible from all angles)
  edgeBox(valanceMat, p, q, t0, t1, dOut - 0.06, dOut, valY, yBot, { back: true });
};

// Oriented 3D box in world (e, n) plane (for chimneys, turrets, stepped áticos, pergolas)
const worldBox = (m, cx, cy, w, l, ang, y0, y1, { roof = m } = {}) => {
  const ca = cos(ang), sa = sin(ang), hw = w / 2, hl = l / 2;
  const pts = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([u, v]) => [
    cx + u * ca - v * sa,
    cy + u * sa + v * ca,
  ]);
  prism(m, pts, y0, y1, { roof });
  return pts;
};

// Turned cylinder/prism/spire (verified CCW rings)
const turned = (m, e, n, list, sides = 10, { turn = 0 } = {}) =>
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

// 3D protruding perimeter cornice / belt course / timber eave along exposed exterior edges
const perimeterBand = (m, edges, y0, y1, d, { minLen = 0.7 } = {}) => {
  for (const e of edges) {
    if (e.len < minLen) continue;
    if (e.adjH >= y1 - 0.15) continue;
    // Slight start/end overhang (+0.08 on convex corners, 0 on concave) keeps joints crisp without spikes
    const ext0 = e.convexStart ? min(d * 0.6, 0.22) : 0;
    const ext1 = e.convexEnd ? min(d * 0.6, 0.22) : 0;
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
    const nx = len > 1e-4 ? dy / len : 0, ny = len > 1e-4 ? -dx / len : 0;

    // Convexity check at start vertex p and end vertex q (CCW cross > 0 => convex exterior corner)
    const cStart = (p[0] - prev[0]) * dy - (p[1] - prev[1]) * dx;
    const cEnd = dx * (next[1] - q[1]) - dy * (next[0] - q[0]);
    const lPrev = hypot(p[0] - prev[0], p[1] - prev[1]) || 1;
    const lNext = hypot(next[0] - q[0], next[1] - q[1]) || 1;
    const sinStart = len > 1e-4 ? cStart / (lPrev * len) : 0;
    const sinEnd = len > 1e-4 ? cEnd / (len * lNext) : 0;

    // Probe 3 points slightly outside edge (+0.38 m along normal) to detect adjacent touching parts
    let adjH = 0;
    if (allParts.length > 1 && len >= 0.25) {
      let coveredCount = 0, minCoverH = Infinity;
      for (const f of [0.25, 0.5, 0.75]) {
        const px = mix(p[0], q[0], f) + nx * 0.38;
        const py = mix(p[1], q[1], f) + ny * 0.38;
        let hitH = 0;
        for (let j = 0; j < allParts.length; j++) {
          if (j === partIdx) continue;
          if (pointInPoly([px, py], allParts[j].pts)) {
            hitH = max(hitH, allParts[j].clampedTop);
          }
        }
        if (hitH > 0) {
          coveredCount++;
          if (hitH < minCoverH) minCoverH = hitH;
        }
      }
      if (coveredCount >= 2) adjH = minCoverH;
    }

    edges.push({
      i, p, q, dx, dy, len, nx, ny,
      isRoad: roadSet.has(i),
      adjH,
      convexStart: sinStart > 0.35,
      convexEnd: sinEnd > 0.35,
      sinStart,
      sinEnd,
    });
  }
  return edges;
};

// ---------- Deterministic Hash & Authentic Santander Coastal Palettes ----------

const hash = (str) => {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
};

const PAL = {
  // Plinths, Ashlar & Stonework
  plinthAshlar: "ashlar #a89f8e",
  plinthLight:  "ashlar #beb6a6",
  plinthDark:   "ashlar #8f887a",
  quoinStone:   "ashlar #d4cab7",
  sandstone:    "stone #e3dac8",
  sandstoneWarm:"stone #d7c5a8",
  limestone:    "stone #e9e2d4",
  concrete:     "stone #efece5",
  trimWhite:    "stone #f5f3ed",

  // Walls, Stucco & Brick
  coastalWhite: "wall #f5f3ed",
  warmCream:    "wall #efe7d8",
  paleSand:     "wall #e8ddc9",
  ochre:        "wall #e1c89d",
  softTerracotta:"wall #dfbda0",
  coastalBrick: "brick #b26448",
  ochreBrick:   "brick #be8359",
  chimneyBrick: "brick #9e4f3b",

  // Roofs
  terracotta:   "roof #9e5438",
  terracottaLt: "roof #b26243",
  terracottaDk: "roof #8a472f",
  slate:        "roof #424a54",
  slateLight:   "roof #555e69",
  zinc:         "metal #76808a",

  // Timber, Shutters & Coastal Awnings
  timberDark:   "wood #4a2e1d",
  timberMed:    "wood #633e27",
  timberWarm:   "wood #7a4f32",
  shutterGreen: "paint #2d4c3e",
  shutterNavy:  "paint #26415c",
  shutterBrown: "wood #4e3322",
  awningNavy:   "paint #1e3b5a",
  awningCream:  "paint #ece5d5",
  awningGreen:  "paint #284e42",
  awningRust:   "paint #9a4a37",

  // Metals & Glazing
  bronze:       "metal #3d332a",
  anthracite:   "metal #2e343a",
  silverRail:   "metal #adb5bd",
  glassMain:    "glass #365266",
  glassCoastal: "glass #466980",
  glassBalcony: "glass #6a90a8",
  glassShop:    "glass #243a49",
};

// Classify sub-zone: modern coastal residential avenues vs Cueto/Monte traditional Cantabrian estates
const MODERN_STREETS = new Set([
  "Avenida de Cantabria",
  "Calle de Valdenoja",
  "Avenida de Pontejos",
  "Calle de Gerardo Diego",
  "Calle de Emilio Díaz Caneja",
]);

const m = MAP[which];
const r0 = hash(m.id);
const r1 = hash(m.id + ":variant");
const r2 = hash(m.id + ":accent");

const isBolera = m.name.includes("Bolera Mateo Grijuela");
const isCasonaJudio = m.name.includes("Casona del Judío");
const isJacal = m.name.includes("El Jacal");
const isBikerBar = m.name.includes("Biker Bar");
const isCommercialLow = m.name.includes("Lupa") || m.name.includes("Cristalería");
const isModernAvenue = MODERN_STREETS.has(m.street) && !isBolera;

// Normalize & clamp heights cleanly (brief: top <= 30 m, top >= 6.5 m)
const parts = m.parts.map((raw) => {
  const norm = normalizePart(raw);
  const clampedTop = min(30.0, max(6.5, raw.top));
  const pole = findPole(norm.pts);
  const axis = principalAxis(norm.pts);
  const area = area2D(norm.pts);
  const perim = perimeter2D(norm.pts);
  const compactness = (4 * PI * area) / max(1, perim * perim);
  return { ...norm, rawTop: raw.top, clampedTop, pole, axis, area, perim, compactness };
});

// Compute exposed edge metadata across all parts
for (let i = 0; i < parts.length; i++) {
  parts[i].edges = buildPartEdges(parts[i], i, parts);
}

// Compute building-level complexity budget to guarantee crisp ~700–3,500 tris (< 150 KB) across all 50 buildings
const totalVerts = parts.reduce((t, p) => t + p.pts.length, 0);
const totalExposedPerim = parts.reduce(
  (t, p) => t + p.edges.reduce((s2, e) => s2 + (e.adjH < p.clampedTop - 0.3 ? e.len : 0), 0),
  0
);
const maxClampedTop = parts.reduce((t, p) => max(t, p.clampedTop), 6.5);
const estFloors = max(1, floor((maxClampedTop - 3.2) / 3.15));
const facadeArea = totalExposedPerim * maxClampedTop;
const isVeryComplex = totalVerts > 100 || parts.length >= 6 || facadeArea > 4200;
const isComplex = isVeryComplex || totalVerts > 45 || totalExposedPerim > 175 || facadeArea > 2400 || parts.length >= 3;

// Adaptive spacing scale so giant complexes stay sharp & lightweight (< 3,500 tris, < 150 KB) while compact villas feel lush
const spacingScale =
  facadeArea > 5500 ? 1.75 :
  isVeryComplex ? 1.52 :
  facadeArea > 3200 ? 1.38 :
  isComplex ? 1.24 :
  totalExposedPerim < 80 ? 0.90 : 1.04;
const minDetailEdge = isVeryComplex ? 4.2 : isComplex ? 3.2 : 2.3;
const minBandEdge = isVeryComplex ? 2.4 : totalVerts > 45 ? 2.2 : isComplex ? 1.25 : 0.75;

// Select authentic architectural style for this building
const style = (() => {
  if (isBolera) {
    return {
      zone: "traditional",
      variant: "bolera",
      plinth: PAL.plinthLight,
      wall: PAL.warmCream,
      trim: PAL.sandstone,
      quoin: PAL.quoinStone,
      roof: PAL.terracotta,
      eave: PAL.timberDark,
      shutter: PAL.shutterNavy,
      awning: PAL.awningNavy,
      awningAlt: PAL.awningCream,
      glass: PAL.glassCoastal,
      hasAtico: false,
    };
  }
  if (isCasonaJudio) {
    return {
      zone: "traditional",
      variant: "casona",
      plinth: PAL.plinthAshlar,
      wall: PAL.warmCream,
      trim: PAL.sandstoneWarm,
      quoin: PAL.quoinStone,
      roof: PAL.terracotta,
      eave: PAL.timberDark,
      shutter: PAL.shutterGreen,
      awning: PAL.awningCream,
      awningAlt: PAL.awningNavy,
      glass: PAL.glassMain,
      hasAtico: false,
    };
  }
  if (isJacal) {
    return {
      zone: "modern",
      variant: "white_terrace",
      plinth: PAL.plinthLight,
      wall: PAL.coastalWhite,
      accentWall: PAL.sandstone,
      trim: PAL.trimWhite,
      roof: PAL.slate,
      eave: PAL.trimWhite,
      awning: PAL.awningNavy,
      awningAlt: PAL.awningCream,
      glass: PAL.glassCoastal,
      railMetal: PAL.anthracite,
      hasAtico: true,
    };
  }
  if (isBikerBar) {
    return {
      zone: "modern",
      variant: "brick_terrace",
      plinth: PAL.plinthAshlar,
      wall: PAL.coastalBrick,
      accentWall: PAL.coastalWhite,
      trim: PAL.trimWhite,
      roof: PAL.terracotta,
      eave: PAL.trimWhite,
      awning: PAL.awningNavy,
      awningAlt: PAL.awningCream,
      glass: PAL.glassCoastal,
      railMetal: PAL.anthracite,
      hasAtico: false,
    };
  }
  if (isModernAvenue) {
    const pick = r0 < 0.44 ? "white_terrace" : r0 < 0.74 ? "sandstone_galeria" : "brick_terrace";
    const wall =
      pick === "white_terrace"
        ? (r1 < 0.65 ? PAL.coastalWhite : PAL.warmCream)
        : pick === "sandstone_galeria"
        ? (r1 < 0.55 ? PAL.sandstone : PAL.limestone)
        : (r1 < 0.6 ? PAL.coastalBrick : PAL.ochreBrick);
    const roof = pick === "sandstone_galeria"
      ? (r2 < 0.55 ? PAL.slate : PAL.terracotta)
      : (r2 < 0.58 ? PAL.terracotta : PAL.slate);
    return {
      zone: "modern",
      variant: pick,
      plinth: r1 < 0.5 ? PAL.plinthLight : PAL.plinthAshlar,
      wall,
      accentWall: pick === "brick_terrace" ? PAL.coastalWhite : PAL.sandstone,
      trim: pick === "sandstone_galeria" ? PAL.limestone : PAL.trimWhite,
      roof,
      eave: PAL.trimWhite,
      awning: r2 < 0.5 ? PAL.awningNavy : r2 < 0.8 ? PAL.awningCream : PAL.awningGreen,
      awningAlt: r2 < 0.5 ? PAL.awningCream : PAL.awningNavy,
      glass: r1 < 0.5 ? PAL.glassCoastal : PAL.glassMain,
      railMetal: pick === "white_terrace" ? PAL.silverRail : PAL.anthracite,
      hasAtico: m.maxH >= 16.5,
    };
  }
  // Sub-zone 2: Cueto / Monte traditional Cantabrian coastal casonas, chalets & low-rise estates
  const walls = [PAL.warmCream, PAL.coastalWhite, PAL.ochre, PAL.paleSand, PAL.softTerracotta];
  const wall = walls[floor(r0 * walls.length)];
  const shutters = [PAL.shutterBrown, PAL.shutterGreen, PAL.shutterNavy];
  const roofs = [PAL.terracotta, PAL.terracottaLt, PAL.terracottaDk];
  return {
    zone: "traditional",
    variant: isCommercialLow ? "commercial_coastal" : m.maxH >= 16 ? "casona_block" : "casona",
    plinth: r1 < 0.6 ? PAL.plinthAshlar : PAL.plinthDark,
    wall,
    trim: PAL.limestone,
    quoin: PAL.quoinStone,
    roof: roofs[floor(r2 * roofs.length)],
    eave: r1 < 0.7 ? PAL.timberDark : PAL.timberMed,
    shutter: shutters[floor(r1 * shutters.length)],
    awning: r2 < 0.45 ? PAL.awningNavy : r2 < 0.75 ? PAL.awningGreen : PAL.awningRust,
    awningAlt: PAL.awningCream,
    glass: PAL.glassMain,
    hasAtico: false,
  };
})();

// ---------- Architectural Facade Components ----------

// Ground-floor commercial café/shop frontage on road edges (stone plinth + bronze frames + 3D awning)
const addGroundFrontage = (edge, plinthH, isCommercial, manyRoadEdges = false) => {
  const { p, q, len, isRoad, adjH } = edge;
  if (adjH >= plinthH - 0.3) return;
  if (len < (isRoad ? 3.0 : 5.2)) return;

  const yWin0 = isCommercial ? 0.55 : 0.95;
  const yWin1 = min(plinthH - 0.48, isCommercial ? 3.05 : 2.65);
  if (yWin1 - yWin0 < 1.1) return;

  if (isRoad) {
    const bayStep = (isCommercial ? 4.2 : 3.8) * spacingScale;
    const margin = 0.75;
    const count = max(1, min(isVeryComplex ? 6 : 9, floor((len - margin * 2) / bayStep)));
    const step = (len - margin * 2) / count;
    const bayW = min(isCommercial ? 2.5 : 1.8, step * 0.72);

    // Rhythmic stone pilasters flanking ground-floor bays (+0.26 m)
    if (!isVeryComplex && !manyRoadEdges && count <= 7) {
      for (let k = 0; k <= count; k++) {
        const cx = margin + k * step;
        const pw = 0.34;
        if (cx - pw / 2 >= 0.05 && cx + pw / 2 <= len - 0.05) {
          edgeBox(style.trim, p, q, cx - pw / 2, cx + pw / 2, 0, 0.26, 0.0, plinthH - 0.12);
        }
      }
    }

    for (let k = 0; k < count; k++) {
      const c = margin + (k + 0.5) * step;
      const t0 = c - bayW / 2, t1 = c + bayW / 2;
      // Dark bronze shopfront header & sill beams (+0.26 m, strictly above/below glass)
      edgeBox(PAL.bronze, p, q, t0 - 0.08, t1 + 0.08, 0, 0.26, yWin1, yWin1 + 0.18);
      if (!isComplex) {
        edgeBox(PAL.bronze, p, q, t0 - 0.08, t1 + 0.08, 0, 0.25, max(0.05, yWin0 - 0.14), yWin0);
      }
      // Shopfront / portal display glass at +0.18 m (>= +0.16 m rule!)
      edgeQuad(PAL.glassShop, p, q, t0, t1, 0.18, yWin0, yWin1);
      // Projecting 3D coastal awning (+0.90 m outward) on commercial/avenue bays
      const wantAwning = isCommercial && (!manyRoadEdges || len >= 5.2) && (count === 1 || k !== floor(count / 2) || isBikerBar || isCommercialLow);
      if (wantAwning && bayW >= 1.25 && (!isComplex || k % 2 === 0)) {
        const awnMat = k % 2 === 0 ? style.awning : style.awningAlt;
        edgeAwning(awnMat, PAL.awningCream, p, q, t0 - 0.12, t1 + 0.12, yWin1 + 0.42, yWin1 - 0.04, 0.24, 0.92);
      }
    }
  } else {
    // Non-road sides: crisp ground windows (+0.18 m glass)
    const bayStep = 4.8 * spacingScale;
    const count = max(1, min(8, floor((len - 1.4) / bayStep)));
    const step = (len - 1.4) / count;
    const w = min(1.5, step * 0.55);
    for (let k = 0; k < count; k++) {
      const c = 0.7 + (k + 0.5) * step;
      edgeQuad(PAL.glassShop, p, q, c - w / 2, c + w / 2, 0.18, yWin0 + 0.3, yWin1);
    }
  }
};

// Modern coastal cantilevered white concrete terrace (+0.72 m) with glass/metal railing along road edge
const addModernTerraces = (edge, floorYs, topY) => {
  const { p, q, len, adjH } = edge;
  if (len < 3.6 || floorYs.length === 0) return;

  // Leave small horizontal margin at concave joints, flush to edges on convex corners
  const pad0 = edge.convexStart ? 0.15 : 0.45;
  const pad1 = edge.convexEnd ? 0.15 : 0.45;
  const t0 = pad0, t1 = len - pad1;
  if (t1 - t0 < 2.2) return;

  const depth = 0.72;
  const railH = 1.02;

  for (const fy of floorYs) {
    if (fy <= adjH + 0.4 || fy + 2.2 > topY) continue;
    // Cantilevered white concrete terrace slab (3D solid +0.72 m)
    edgeBox(style.trim, p, q, t0, t1, 0, depth, fy - 0.24, fy);
    // Coastal glass balustrade panel (+0.66 m outward, back face visible from terrace side)
    edgeBox(PAL.glassBalcony, p, q, t0 + 0.06, t1 - 0.06, depth - 0.08, depth - 0.02, fy + 0.06, fy + railH - 0.08, { back: true });
    // Continuous top handrail bar in coastal metal
    edgeBox(style.railMetal, p, q, t0, t1, depth - 0.09, depth + 0.01, fy + railH - 0.08, fy + railH, { back: true });
    // Side return railing panels at left & right terrace ends (skip tiny intermediate posts on tall/complex blocks)
    if (!isVeryComplex) {
      edgeBox(style.railMetal, p, q, t0, t0 + 0.07, 0.05, depth, fy, fy + railH, { back: true });
      edgeBox(style.railMetal, p, q, t1 - 0.07, t1, 0.05, depth, fy, fy + railH, { back: true });
    }
    if (!isComplex && t1 - t0 >= 6.8) {
      const midT = (t0 + t1) / 2;
      edgeBox(style.railMetal, p, q, midT - 0.04, midT + 0.04, depth - 0.09, depth, fy, fy + railH - 0.08, { back: true });
    }
    // Wide terrace sliding glass doors behind terrace at +0.18 m
    const doorStep = 3.4 * spacingScale;
    const count = max(1, floor((t1 - t0 - 0.6) / doorStep));
    const step = (t1 - t0 - 0.6) / count;
    const dw = min(1.85, step * 0.64);
    for (let k = 0; k < count; k++) {
      const c = t0 + 0.3 + (k + 0.5) * step;
      edgeQuad(style.glass, p, q, c - dw / 2, c + dw / 2, 0.18, fy + 0.05, min(topY - 0.55, fy + 2.15));
    }
  }
};

// Modern Santander bright white *galerías* (+0.75 m projecting enclosed glazed bays)
const addModernGalerias = (edge, yBot, yTop, floorStep) => {
  const { p, q, len, adjH } = edge;
  const startY = max(yBot, adjH + 0.6);
  if (len < 6.2 || yTop - startY < 3.0) return;

  const spacing = 6.2 * spacingScale;
  const margin = 1.0;
  const count = max(1, floor((len - margin * 2) / spacing));
  const step = (len - margin * 2) / count;
  const gw = min(2.65, step * 0.46);
  const depth = 0.75;

  for (let k = 0; k < count; k++) {
    const c = margin + (k + 0.5) * step;
    const t0 = c - gw / 2, t1 = c + gw / 2;
    // Projecting bright white 3D galería box (+0.75 m)
    edgeBox(PAL.trimWhite, p, q, t0, t1, 0, depth, startY, yTop);
    // Projecting top cap cornice on the galería (+0.85 m)
    edgeBox(PAL.trimWhite, p, q, t0 - 0.1, t1 + 0.1, 0, depth + 0.12, yTop - 0.18, yTop + 0.12);
    // Floor-by-floor panoramic galería glass STRICTLY +0.18 m proud of galería front face (= depth + 0.18)
    for (let fy = startY + 0.35; fy + 2.05 <= yTop - 0.25; fy += floorStep) {
      edgeQuad(style.glass, p, q, t0 + 0.18, t1 - 0.18, depth + 0.18, fy + 0.35, fy + 2.05);
      // Center white vertical mullion proud of glass (+0.04 m)
      if (!isVeryComplex) {
        edgeBox(PAL.trimWhite, p, q, c - 0.05, c + 0.05, depth + 0.18, depth + 0.24, fy + 0.35, fy + 2.05);
      }
    }
    // Flanking windows between galerías (along main wall at +0.18 m)
    if (k + 1 < count) {
      const midC = c + step / 2;
      const gapW = step - gw;
      if (gapW >= 2.2) {
        const ww = min(1.45, gapW * 0.48);
        for (let fy = startY + 0.75; fy + 1.8 <= yTop - 0.35; fy += floorStep) {
          edgeQuad(style.glass, p, q, midC - ww / 2, midC + ww / 2, 0.18, fy, fy + 1.8);
          edgeBox(style.trim, p, q, midC - ww / 2 - 0.08, midC + ww / 2 + 0.08, 0, 0.24, fy - 0.14, fy);
        }
      }
    }
  }
};

// Traditional Cantabrian wooden *solana* / coastal timber balcony (+0.68 m) along Cueto/Monte road edges
const addCantabrianSolana = (edge, floorYs, topY) => {
  const { p, q, len, adjH } = edge;
  if (len < 3.4 || floorYs.length === 0) return;

  const depth = 0.68;
  const railH = 0.98;
  const margin = len > 8 ? 1.2 : 0.65;
  // On wide estates, span 1-2 balanced rhythmic solanas leaving stone-framed shuttered bays beside them
  const segCount = len >= 18 ? 2 : 1;
  const segSpan = (len - margin * 2) / segCount;

  for (let sIdx = 0; sIdx < segCount; sIdx++) {
    const segStart = margin + sIdx * segSpan;
    const solW = min(len < 9 ? len - margin * 2 : 7.8, segSpan * 0.62);
    const c = segStart + segSpan / 2;
    const t0 = c - solW / 2, t1 = c + solW / 2;
    if (t1 - t0 < 2.2) continue;

    for (const fy of floorYs) {
      if (fy <= adjH + 0.4 || fy + 2.1 > topY) continue;
      const headY = min(topY - 0.28, fy + 2.55);
      // Dark timber floor deck (+0.68 m)
      edgeBox(PAL.timberDark, p, q, t0, t1, 0, depth, fy - 0.22, fy);
      // Timber top rail + warm wooden balustrade front apron (crisp at 0.10 m quantization, clean tri count!)
      edgeBox(PAL.timberDark, p, q, t0, t1, depth - 0.11, depth + 0.01, fy + railH - 0.10, fy + railH, { back: true });
      edgeBox(PAL.timberWarm, p, q, t0 + 0.08, t1 - 0.08, depth - 0.09, depth - 0.02, fy + 0.10, fy + railH - 0.10, { back: true });
      // Upper timber fascia header beam tying the solana posts together
      edgeBox(PAL.timberDark, p, q, t0, t1, depth - 0.14, depth + 0.02, headY - 0.18, headY, { back: true });
      // Structural vertical dark-timber posts (ends + optional center) rising from deck to header
      const postCount = !isComplex && solW >= 5.2 ? 3 : 2;
      for (let pk = 0; pk < postCount; pk++) {
        const px = mix(t0 + 0.09, t1 - 0.09, pk / (postCount - 1));
        edgeBox(PAL.timberDark, p, q, px - 0.09, px + 0.09, depth - 0.16, depth, fy, headY - 0.18, { back: true });
      }
      // Side return wooden railings on non-complex buildings
      if (!isComplex) {
        edgeBox(PAL.timberMed, p, q, t0, t0 + 0.08, 0.05, depth, fy, fy + railH, { back: true });
        edgeBox(PAL.timberMed, p, q, t1 - 0.08, t1, 0.05, depth, fy, fy + railH, { back: true });
      }

      // Glazed French balcony doors behind the solana at +0.18 m
      const doors = solW >= 5.0 ? 2 : 1;
      for (let dk = 0; dk < doors; dk++) {
        const dc = mix(t0 + solW * 0.28, t1 - solW * 0.28, doors === 1 ? 0.5 : dk);
        const dw = min(1.38, (solW / doors) * 0.50);
        edgeQuad(style.glass, p, q, dc - dw / 2, dc + dw / 2, 0.18, fy + 0.08, min(headY - 0.22, fy + 2.12));
      }
    }

    // Flanking shuttered windows on the wall zones outside the solana (if space permits)
    for (const [fx0, fx1] of [[segStart + 0.25, t0 - 0.35], [t1 + 0.35, segStart + segSpan - 0.25]]) {
      const fw = fx1 - fx0;
      if (fw < 2.1) continue;
      const wCount = max(1, min(3, floor(fw / (3.4 * spacingScale))));
      const wStep = fw / wCount;
      for (let wk = 0; wk < wCount; wk++) {
        const wc = fx0 + (wk + 0.5) * wStep;
        for (const fy of floorYs) {
          if (fy <= adjH + 0.4 || fy + 2.2 > topY) continue;
          addShutteredWindow(p, q, wc, fy + 0.65, min(1.22, wStep * 0.46), 1.55, !isComplex && estFloors <= 4);
        }
      }
    }
  }
};

// Framed Cantabrian window (+0.18 m glass, stone sill +0.25 m, optional 3D shutters flanking glass)
const addShutteredWindow = (p, q, centerT, y0, w, h, withShutters) => {
  const y1 = y0 + h;
  const t0 = centerT - w / 2, t1 = centerT + w / 2;
  // Glass at +0.18 m
  edgeQuad(style.glass, p, q, t0, t1, 0.18, y0, y1);
  // Stone sill strictly below glass (+0.25 m, zero coplanar overlap!)
  edgeBox(style.trim, p, q, t0 - 0.12, t1 + 0.12, 0, 0.25, y0 - 0.15, y0);
  // Stone lintel on compact/low-rise casonas
  if (!isComplex && estFloors <= 3) {
    edgeBox(style.trim, p, q, t0 - 0.12, t1 + 0.12, 0, 0.24, y1, y1 + 0.15);
  }
  // Flanking open shutters strictly outside [t0, t1] (zero overlap with glass!)
  if (withShutters) {
    const shW = min(0.36, w * 0.30);
    edgeBox(style.shutter, p, q, t0 - shW - 0.04, t0 - 0.04, 0, 0.21, y0, y1);
    edgeBox(style.shutter, p, q, t1 + 0.04, t1 + shW + 0.04, 0, 0.21, y0, y1);
  }
};

// Standard upper-floor window grid for non-road or non-terrace edges
const addWindowGrid = (edge, floorYs, topY, { withShutters = false, spacing = 3.2 } = {}) => {
  const { p, q, len, adjH, isRoad } = edge;
  if (len < (isRoad ? 2.6 : minDetailEdge)) return;
  const effSpacing = spacing * spacingScale * (isRoad ? 1.0 : 1.22);
  const margin = isRoad ? 0.75 : 0.95;
  const usable = len - margin * 2;
  if (usable < 1.1) return;
  const count = max(1, min(isRoad ? 10 : 8, floor(usable / effSpacing)));
  const step = usable / count;
  const w = min(isRoad ? 1.45 : 1.32, step * (withShutters ? 0.42 : 0.54));

  for (let fIdx = 0; fIdx < floorYs.length; fIdx++) {
    const fy = floorYs[fIdx];
    if (fy <= adjH + 0.4) continue;
    const wy0 = fy + 0.65, wy1 = min(topY - 0.55, wy0 + 1.65);
    if (wy1 - wy0 < 0.95) continue;
    const rowShutters = withShutters && isRoad && !isVeryComplex && (estFloors <= 4 || fIdx % 2 === 0);
    for (let k = 0; k < count; k++) {
      const c = margin + (k + 0.5) * step;
      if (rowShutters) {
        addShutteredWindow(p, q, c, wy0, w, wy1 - wy0, true);
      } else {
        edgeQuad(style.glass, p, q, c - w / 2, c + w / 2, 0.18, wy0, wy1);
        if (isRoad && !isVeryComplex) {
          edgeBox(style.trim, p, q, c - w / 2 - 0.08, c + w / 2 + 0.08, 0, 0.24, wy0 - 0.14, wy0);
        }
      }
    }
  }
};

// Cantabrian monumental alternating 3D ashlar corner stone quoins (+0.24 m) at convex exterior corners
const addCornerQuoins = (part, plinthH, topY) => {
  if (isVeryComplex) return;
  const edges = part.edges;
  const n = edges.length;
  let quoinCornersAdded = 0;
  const maxCorners = isComplex || estFloors >= 5 ? 4 : 6;
  for (let i = 0; i < n && quoinCornersAdded < maxCorners; i++) {
    const ePrev = edges[(i - 1 + n) % n];
    const eCurr = edges[i];
    if (!eCurr.convexStart || eCurr.sinStart < 0.55) continue;
    if (ePrev.len < 2.4 || eCurr.len < 2.4) continue;
    if (ePrev.adjH >= topY - 0.5 || eCurr.adjH >= topY - 0.5) continue;
    if (!ePrev.isRoad && !eCurr.isRoad && quoinCornersAdded >= 2) continue;
    quoinCornersAdded++;
    const yStart = max(plinthH + 0.3, max(ePrev.adjH, eCurr.adjH) + 0.45);
    const stepH = estFloors >= 5 ? 1.85 : 1.42;
    let idx = 0;
    for (let y = yStart; y + 0.72 <= topY - 0.6; y += stepH, idx++) {
      const longSide = idx % 2 === 0;
      const wA = longSide ? 0.62 : 0.38;
      const wB = longSide ? 0.38 : 0.62;
      edgeBox(style.quoin, ePrev.p, ePrev.q, ePrev.len - wA, ePrev.len + 0.12, 0, 0.24, y, y + 0.72);
      edgeBox(style.quoin, eCurr.p, eCurr.q, -0.12, wB, 0, 0.24, y, y + 0.72);
    }
  }
};

// ---------- Roofs, Stepped Áticos, Chimneys & Corner Articulation ----------

const addChimney = (cx, cy, baseY, topY, ang) => {
  const w = 0.95, l = 1.35;
  worldBox(PAL.chimneyBrick, cx, cy, w, l, ang, baseY, topY, { roof: PAL.chimneyBrick });
  worldBox(PAL.limestone, cx, cy, w + 0.28, l + 0.28, ang, topY, topY + 0.24, { roof: PAL.limestone });
  worldBox(PAL.anthracite, cx, cy, w * 0.55, l * 0.65, ang, topY + 0.24, topY + 0.42, { roof: PAL.anthracite });
};

// Build mathematically safe pitched roof (gable, ridge-hip, or stepped ático + inscribed pavilion)
const addPartRoof = (part, topY, isMainPart) => {
  const { pts, pole, axis, area, compactness, edges } = part;
  const isTrad = style.zone === "traditional";
  const roofMat = style.roof;

  // 1. Deep overhanging 3D fascia eaves / roof cornice (strictly protruding 3D solid with top & bottom returns!)
  if (isTrad) {
    // Deep Cantabrian dark-timber overhanging eaves (+0.50 m) + lower wooden fascia trim
    perimeterBand(style.eave, edges, topY - 0.34, topY + 0.16, 0.50, { minLen: minBandEdge });
    if (!isVeryComplex) {
      perimeterBand(PAL.timberMed, edges, topY - 0.56, topY - 0.34, 0.28, { minLen: minBandEdge * 1.4 });
    }
  } else {
    // Crisp modern Santander coastal concrete/stone cornice (+0.38 m)
    perimeterBand(style.eave, edges, topY - 0.36, topY + 0.22, 0.38, { minLen: minBandEdge });
  }

  // 2. Stepped *ático* penthouse on taller modern coastal blocks (Av. Cantabria, Valdenoja, Pontejos, Gerardo Diego)
  if (!isTrad && style.hasAtico && topY >= 16.5 && pole.r >= 3.2) {
    // Perimeter roof terrace safety railing around flat roof edge
    if (!isVeryComplex) {
      for (const e of edges) {
        if (e.len < 2.2 || e.adjH >= topY - 0.2) continue;
        edgeBox(style.trim, e.p, e.q, 0.05, e.len - 0.05, 0, 0.26, topY + 0.22, topY + 0.92);
        if (e.isRoad) {
          edgeBox(style.railMetal, e.p, e.q, 0.1, e.len - 0.1, 0.08, 0.18, topY + 0.92, topY + 1.18, { back: true });
        }
      }
    }
    // Inscribed stepped *ático* penthouse centered safely at pole of inaccessibility
    const atW = min(max(4.4, pole.r * 1.25), max(5.0, axis.minor * 0.62));
    const atL = min(max(5.2, pole.r * 1.42), max(6.0, axis.major * 0.55));
    const atH = 2.85;
    const atPts = worldBox(PAL.coastalWhite, pole.x, pole.y, atL, atW, axis.ang, topY, topY + atH, { roof: roofMat });
    // Overhanging *ático* slab & continuous penthouse glazing (+0.18 m proud of *ático* walls)
    const atEdges = atPts.map((p, i) => ({
      p, q: atPts[(i + 1) % 4],
      len: hypot(atPts[(i + 1) % 4][0] - p[0], atPts[(i + 1) % 4][1] - p[1]),
      adjH: 0, convexStart: true, convexEnd: true,
    }));
    perimeterBand(PAL.trimWhite, atEdges, topY + atH - 0.22, topY + atH + 0.18, 0.42, { minLen: 0.5 });
    for (const ae of atEdges) {
      if (ae.len >= 3.2) {
        edgeQuad(PAL.glassCoastal, ae.p, ae.q, 0.65, ae.len - 0.65, 0.18, topY + 0.55, topY + atH - 0.45);
      }
    }
    // Low pitched slate or terracotta cap over *ático*
    const capH = 1.65;
    const ridgePts = atPts.map(([x, y]) => [mix(pole.x, x, 0.45), mix(pole.y, y, 0.45)]);
    for (let i = 0; i < 4; i++) {
      const a = atPts[i], b = atPts[(i + 1) % 4], ra = ridgePts[i], rb = ridgePts[(i + 1) % 4];
      s.quad(roofMat, at(...a, topY + atH + 0.16), at(...b, topY + atH + 0.16), at(...rb, topY + atH + capH), at(...ra, topY + atH + capH));
    }
    lid(roofMat, ridgePts, topY + atH + capH);
    // Clean rooftop architectural chimney
    if (isMainPart) {
      addChimney(pole.x + cos(axis.ang) * (atL * 0.22), pole.y + sin(axis.ang) * (atL * 0.22), topY + atH, topY + atH + capH + 1.15, axis.ang);
    }
    return topY + atH + capH;
  }

  // 3. True Cantabrian pitched GABLE roof for clean rectangular traditional casonas/chalets (4 vertices, aspect >= 1.1)
  if (isTrad && pts.length === 4 && axis.major >= axis.minor * 1.08 && axis.minor <= 24) {
    // Find the two longer parallel edges (eaves) and two shorter edges (gable ends)
    const eLens = [0, 1, 2, 3].map((i) => hypot(pts[(i + 1) % 4][0] - pts[i][0], pts[(i + 1) % 4][1] - pts[i][1]));
    const pair0 = eLens[0] + eLens[2], pair1 = eLens[1] + eLens[3];
    const eaveA = pair0 >= pair1 ? 0 : 1;
    const p0 = pts[eaveA], p1 = pts[(eaveA + 1) % 4], p2 = pts[(eaveA + 2) % 4], p3 = pts[(eaveA + 3) % 4];
    const r0Pt = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2];
    const r1Pt = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    const ridgeH = min(3.8, max(1.8, axis.minor * 0.24));
    const yBase = topY + 0.14, yPeak = yBase + ridgeH;

    // Two pitched terracotta roof slopes (CCW outward upward normals)
    s.quad(roofMat, at(...p0, yBase), at(...p1, yBase), at(...r1Pt, yPeak), at(...r0Pt, yPeak));
    s.quad(roofMat, at(...p2, yBase), at(...p3, yBase), at(...r0Pt, yPeak), at(...r1Pt, yPeak));
    // Two solid stucco gable end triangles (muros piñón)
    s.tri(style.wall, at(...p1, yBase), at(...p2, yBase), at(...r1Pt, yPeak));
    s.tri(style.wall, at(...p3, yBase), at(...p0, yBase), at(...r0Pt, yPeak));
    // Terracotta ridge cap beam
    s.bar(PAL.terracottaDk, at(...r0Pt, yPeak + 0.10), at(...r1Pt, yPeak + 0.10), 0.34, 0.24);
    // Authentic Cantabrian brick chimney
    const chX = mix(r0Pt[0], r1Pt[0], 0.34), chY = mix(r0Pt[1], r1Pt[1], 0.34);
    addChimney(chX, chY, yBase + ridgeH * 0.35, yPeak + 1.25, axis.ang);
    return yPeak;
  }

  // 4. Anisotropic ridge-hipped pitched roof (if guaranteed non-self-intersecting via exact inset check!)
  const yBase = topY + (isTrad ? 0.14 : 0.20);
  const ca = cos(axis.ang), sa = sin(axis.ang);
  const fMajor = isTrad ? 0.72 : 0.62;
  const fMinor = isTrad ? 0.28 : 0.48;
  const topRing = pts.map(([x, y]) => {
    const rx = x - pole.x, ry = y - pole.y;
    const u = (rx * ca + ry * sa) * fMajor;
    const v = (-rx * sa + ry * ca) * fMinor;
    return [pole.x + u * ca - v * sa, pole.y + u * sa + v * ca];
  });
  const uniformRing = pts.map(([x, y]) => [mix(pole.x, x, 0.52), mix(pole.y, y, 0.52)]);
  const chosenTop = isValidRoofInset(pts, topRing)
    ? topRing
    : isValidRoofInset(pts, uniformRing)
    ? uniformRing
    : null;

  if (chosenTop && compactness >= 0.32 && pole.r >= 2.2) {
    const pitchH = min(isTrad ? 3.8 : 3.0, max(1.75, pole.r * (isTrad ? 0.32 : 0.24)));
    const yPeak = yBase + pitchH;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ta = chosenTop[i], tb = chosenTop[(i + 1) % pts.length];
      s.quad(roofMat, at(...a, yBase), at(...b, yBase), at(...tb, yPeak), at(...ta, yPeak));
    }
    lid(roofMat, chosenTop, yPeak);
    if (isTrad || isMainPart) {
      const off = min(pole.r * 0.32, 3.2);
      addChimney(pole.x + ca * off, pole.y + sa * off, yBase, yPeak + 1.25, axis.ang);
      if (area > 420 && isTrad) {
        addChimney(pole.x - ca * off, pole.y - sa * off, yBase, yPeak + 1.1, axis.ang);
      }
    }
    return yPeak;
  }

  // 5. Fallback for highly concave / multi-wing / L-U-C footprints: crisp parapet coping + inscribed pitched pavilion!
  const parapetMat = isTrad ? PAL.terracottaDk : style.trim;
  if (!isVeryComplex) {
    for (const e of edges) {
      if (e.len < minBandEdge * 1.3 || e.adjH >= topY - 0.2) continue;
      edgeBox(parapetMat, e.p, e.q, 0, e.len, 0, 0.28, yBase, yBase + 0.72);
    }
  }
  if (pole.r >= 2.4 && (isMainPart || area >= 120)) {
    const pw = max(3.2, pole.r * 1.22);
    const pl = max(3.6, pole.r * 1.36);
    const ph = isTrad ? 1.45 : 2.1;
    const pavPts = worldBox(isTrad ? style.wall : PAL.coastalWhite, pole.x, pole.y, pl, pw, axis.ang, topY, topY + ph, { roof: roofMat });
    const pTop = pavPts.map(([x, y]) => [mix(pole.x, x, 0.42), mix(pole.y, y, 0.42)]);
    const hipH = isTrad ? 2.1 : 1.5;
    for (let i = 0; i < 4; i++) {
      const a = pavPts[i], b = pavPts[(i + 1) % 4], ra = pTop[i], rb = pTop[(i + 1) % 4];
      s.quad(roofMat, at(...a, topY + ph), at(...b, topY + ph), at(...rb, topY + ph + hipH), at(...ra, topY + ph + hipH));
    }
    lid(roofMat, pTop, topY + ph + hipH);
    if (isTrad || isMainPart) {
      addChimney(pole.x + ca * (pl * 0.22), pole.y + sa * (pl * 0.22), topY + ph, topY + ph + hipH + 1.1, axis.ang);
    }
    return topY + ph + hipH;
  }
  if (isMainPart && pole.r >= 1.2) {
    addChimney(pole.x, pole.y, topY, topY + 1.8, axis.ang);
  }
  return yBase + 0.72;
};

// Articulated corner centerpiece for EVERY m.corner === true building!
const addCornerFeature = (mainPart, plinthH, topY) => {
  const edges = mainPart.edges;
  const n = edges.length;

  // Score candidate convex vertices on mainPart (prefer roadEdge-roadEdge > chamfered road corner > road-side corner)
  let best = null;
  for (let i = 0; i < n; i++) {
    const ePrev = edges[(i - 1 + n) % n];
    const eCurr = edges[i];
    if (!eCurr.convexStart || eCurr.sinStart < 0.35) continue;
    if (ePrev.adjH >= topY - 0.5 || eCurr.adjH >= topY - 0.5) continue;
    let score = 0;
    if (ePrev.isRoad && eCurr.isRoad) {
      score = 100 + min(ePrev.len, eCurr.len);
    } else if (eCurr.isRoad || ePrev.isRoad) {
      // Check if another roadEdge lies within 2 short chamfer edges
      const ePrev2 = edges[(i - 2 + n) % n], eNext = edges[(i + 1) % n];
      const nearRoad = (ePrev.len <= 4.0 && ePrev2.isRoad) || (eCurr.len <= 4.0 && eNext.isRoad);
      score = (nearRoad ? 70 : 40) + max(ePrev.len, eCurr.len) * 0.5;
    } else {
      continue;
    }
    if (!best || score > best.score) best = { i, ePrev, eCurr, score };
  }
  if (!best) return;

  const v = best.eCurr.p;
  // Interior unit bisector pointing safely INSIDE the building mass from corner vertex v
  const u1x = -best.ePrev.dx / max(0.01, best.ePrev.len), u1y = -best.ePrev.dy / max(0.01, best.ePrev.len);
  const u2x = best.eCurr.dx / max(0.01, best.eCurr.len), u2y = best.eCurr.dy / max(0.01, best.eCurr.len);
  let bx = u1x + u2x, by = u1y + u2y;
  const bl = hypot(bx, by) || 1;
  bx /= bl; by /= bl;

  // Anchor turret/belvedere center slightly inside the corner so it sits solidly on the structure
  const inset = min(1.35, max(0.75, mainPart.pole.r * 0.25));
  let tx = v[0] + bx * inset, ty = v[1] + by * inset;
  if (!pointInPoly([tx, ty], mainPart.pts)) {
    tx = mix(v[0], mainPart.pole.x, 0.28);
    ty = mix(v[1], mainPart.pole.y, 0.28);
  }
  const cornerAng = atan2(-by, -bx);

  if (style.zone === "modern") {
    // Wrap-around chamfered corner balcony terrace wedges at upper floors + crowning glazed corner belvedere!
    const rad = min(2.35, max(1.55, mainPart.pole.r * 0.28));
    const terraceStep = topY >= 20 ? 6.4 : 3.2;
    for (let fy = plinthH + 3.2; fy + 2.2 <= topY; fy += terraceStep) {
      turned(style.trim, tx, ty, [[fy - 0.24, rad + 0.65], [fy, rad + 0.65]], 8, { turn: cornerAng });
      turned(PAL.glassBalcony, tx, ty, [[fy + 0.04, rad + 0.56], [fy + 0.94, rad + 0.56]], 8, { turn: cornerAng });
      turned(style.railMetal, tx, ty, [[fy + 0.94, rad + 0.62], [fy + 1.04, rad + 0.62]], 8, { turn: cornerAng });
    }
    // Crowning corner belvedere / stepped coastal beacon above roofline
    const crownH = topY >= 16 ? 2.8 : 2.0;
    turned(PAL.coastalWhite, tx, ty, [[topY - 0.2, rad], [topY + crownH, rad * 0.98]], 8, { turn: cornerAng });
    turned(PAL.glassCoastal, tx, ty, [[topY + 0.45, rad + 0.19], [topY + crownH - 0.45, rad + 0.19]], 8, { turn: cornerAng });
    turned(PAL.trimWhite, tx, ty, [[topY + crownH - 0.18, rad + 0.34], [topY + crownH + 0.16, rad + 0.34]], 8, { turn: cornerAng });
    turned(style.roof, tx, ty, [[topY + crownH + 0.16, rad + 0.32], [topY + crownH + 1.9, 0.14]], 8, { turn: cornerAng });
    turned(PAL.zinc, tx, ty, [[topY + crownH + 1.85, 0.16], [topY + crownH + 2.75, 0.04]], 6, { turn: cornerAng });
  } else {
    // Authentic Cantabrian corner stone-and-timber mirador turret with overhanging eaves & pyramidal terracotta roof!
    const rad = min(2.15, max(1.45, mainPart.pole.r * 0.28));
    const baseY = max(plinthH, topY - 6.8);
    const crownH = 2.6;
    turned(style.wall, tx, ty, [[baseY, rad], [topY + crownH, rad]], 8, { turn: cornerAng + PI / 8 });
    // Corner turret timber bands & glazed mirador band (+0.19 m proud of shaft)
    turned(PAL.timberDark, tx, ty, [[topY - 0.15, rad + 0.24], [topY + 0.18, rad + 0.24]], 8, { turn: cornerAng + PI / 8 });
    turned(style.glass, tx, ty, [[topY + 0.42, rad + 0.19], [topY + crownH - 0.42, rad + 0.19]], 8, { turn: cornerAng + PI / 8 });
    // Deep overhanging timber eave collar + terracotta spire + finial
    turned(PAL.timberDark, tx, ty, [[topY + crownH - 0.22, rad + 0.46], [topY + crownH + 0.16, rad + 0.46]], 8, { turn: cornerAng + PI / 8 });
    turned(style.roof, tx, ty, [[topY + crownH + 0.16, rad + 0.42], [topY + crownH + 2.45, 0.12]], 8, { turn: cornerAng + PI / 8 });
    turned(PAL.anthracite, tx, ty, [[topY + crownH + 2.4, 0.10], [topY + crownH + 3.25, 0.03]], 6);
  }
};

// ---------- Assemble All Parts of the Building ----------

const sk = min(-1.5, m.skirt);
let mainPart = parts[0];
for (const p of parts) {
  if (p.clampedTop > mainPart.clampedTop || (p.clampedTop === mainPart.clampedTop && p.area > mainPart.area)) {
    mainPart = p;
  }
}

for (const part of parts) {
  const topY = part.clampedTop;
  // Stone plinth strictly from m.skirt up to 3.2–3.8 m (never floating on Cueto/Valdenoja slopes!)
  const plinthH = topY <= 8.5 ? 3.2 : style.zone === "modern" ? 3.7 : 3.45;
  const floorStep = topY <= 11.5 ? 3.1 : 3.2;

  // 1. Base stone/ashlar plinth from skirt to plinthH + upper building volume from plinthH to topY
  prism(style.plinth, part.pts, sk, plinthH, { roof: style.wall, capTop: false });
  prism(style.wall, part.pts, plinthH, topY, { roof: style.roof, capTop: true });

  // 2. Protruding 3D belt course at plinth cap (+0.26 m) — skip tiny non-road courtyard shafts on 10+ part complexes
  const isMinorSubPart = parts.length >= 10 && part.area < 65 && part.roadSet.size === 0;
  if (!isMinorSubPart) {
    perimeterBand(style.trim, part.edges, plinthH - 0.18, plinthH + 0.18, 0.26, { minLen: minBandEdge });
  }

  // 3. Compute upper floor elevation levels
  const floorYs = [];
  for (let fy = plinthH; fy + 2.1 <= topY - 0.35; fy += floorStep) {
    floorYs.push(fy);
  }

  // 4. Street-level ground frontage (road edges get rich commercial/residential bajos + awnings)
  const manyRoadEdges = part.roadSet.size >= 6;
  const hasCommercialGround =
    style.zone === "modern" || isCasonaJudio || isBolera || isCommercialLow || (topY >= 14 && r2 < 0.65);
  for (const e of part.edges) {
    addGroundFrontage(e, plinthH, hasCommercialGround && e.isRoad, manyRoadEdges);
  }

  // 5. Upper floor facade treatment tailored to sub-zone & road-facing priority
  if (style.zone === "modern") {
    // Intermediate crisp horizontal slab bands on taller blocks (every other floor on tall/complex blocks)
    if (!isVeryComplex && topY >= 14 && style.variant !== "white_terrace") {
      const bandFloors = isComplex ? floorYs.filter((_, i) => i > 0 && i % 2 === 0) : floorYs.slice(1);
      for (const fy of bandFloors) {
        perimeterBand(style.trim, part.edges, fy - 0.16, fy + 0.10, 0.24, { minLen: minBandEdge * 1.8 });
      }
    }
    const minTerraceLen = part.roadSet.size >= 10 ? 7.0 : manyRoadEdges ? 5.2 : 3.6;
    for (const e of part.edges) {
      if (e.adjH >= topY - 0.3) continue;
      if (e.isRoad) {
        const terraceFloors =
          (isVeryComplex || manyRoadEdges) && floorYs.length > 3
            ? floorYs.filter((_, i) => i % 2 === 0 || i === floorYs.length - 1)
            : floorYs;
        if (style.variant === "sandstone_galeria" && e.len >= 6.2 && topY >= 10.5) {
          addModernGalerias(e, plinthH + 0.2, topY - 0.4, floorStep);
        } else if (style.variant === "white_terrace" && e.len >= 8.5 && r1 > 0.55 && topY >= 13.5) {
          if (e.i % 2 === 0) addModernTerraces(e, terraceFloors, topY);
          else addModernGalerias(e, plinthH + 0.2, topY - 0.4, floorStep);
        } else if (e.len >= minTerraceLen) {
          addModernTerraces(e, terraceFloors, topY);
        } else {
          addWindowGrid(e, floorYs, topY, { spacing: 3.2 });
        }
      } else {
        addWindowGrid(e, floorYs, topY, { spacing: 3.6 });
      }
    }
  } else {
    // Traditional Cueto / Monte Cantabrian casonas, stone-and-timber chalets & low-rise estates
    addCornerQuoins(part, plinthH, topY);

    if (isBolera) {
      for (const e of part.edges) {
        if (e.adjH >= topY - 0.3 || e.len < 3.0) continue;
        const step = 4.6, count = max(1, floor((e.len - 1.4) / step)), s2 = (e.len - 1.4) / count;
        for (let k = 0; k <= count; k++) {
          const px = 0.7 + k * s2;
          edgeBox(PAL.sandstone, e.p, e.q, px - 0.22, px + 0.22, 0, 0.26, plinthH, topY - 0.35);
        }
        for (let k = 0; k < count; k++) {
          const c = 0.7 + (k + 0.5) * s2, w = min(2.3, s2 * 0.62);
          edgeQuad(PAL.glassCoastal, e.p, e.q, c - w / 2, c + w / 2, 0.18, plinthH + 0.65, topY - 0.75);
          edgeBox(PAL.timberDark, e.p, e.q, c - w / 2 - 0.1, c + w / 2 + 0.1, 0, 0.26, plinthH + 0.48, plinthH + 0.65);
        }
      }
    } else {
      const minSolanaLen = manyRoadEdges ? 5.6 : 3.8;
      for (const e of part.edges) {
        if (e.adjH >= topY - 0.3) continue;
        if (e.isRoad) {
          if (e.len >= minSolanaLen && floorYs.length > 0 && !isCommercialLow) {
            const solanaFloors =
              floorYs.length <= 2 ? floorYs :
              manyRoadEdges ? [floorYs[0], floorYs[floorYs.length - 1]] :
              floorYs.length <= 4 ? [floorYs[0], floorYs[floorYs.length - 1]] :
              [floorYs[0], floorYs[2], floorYs[floorYs.length - 1]];
            addCantabrianSolana(e, solanaFloors, topY);
            const otherFloors = floorYs.filter((fy) => !solanaFloors.includes(fy));
            if (otherFloors.length > 0) addWindowGrid(e, otherFloors, topY, { withShutters: !manyRoadEdges, spacing: 3.4 });
          } else {
            addWindowGrid(e, floorYs, topY, { withShutters: !isCommercialLow && !manyRoadEdges, spacing: 3.3 });
          }
        } else {
          addWindowGrid(e, floorYs, topY, { withShutters: false, spacing: 3.9 });
        }
      }
    }
  }

  // 6. Roof, overhanging eaves, stepped *ático* (modern), and brick chimneys
  if (!isMinorSubPart) {
    addPartRoof(part, topY, part === mainPart);
  }
}

// 7. Articulated corner turret / wrap-around corner terrace on ALL corner buildings!
if (m.corner) {
  const mainPlinth = mainPart.clampedTop <= 8.5 ? 3.2 : style.zone === "modern" ? 3.7 : 3.45;
  addCornerFeature(mainPart, mainPlinth, mainPart.clampedTop);
}

writeFileSync(file, glb(s));
