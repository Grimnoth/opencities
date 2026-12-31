// 50 ultra-detailed road-facing 3D buildings for Santander's upper ridge & university vehicle corridor:
//   node site/scripts/art/santander-corridor-davila.mjs <key> <out.glb>
// Covers Paseo de Altamira / General Dávila (23), Bajada de la Encina (7), Calle del Monte (7),
// Vía Cornelia (5), Calle de Francisco Palazuelos (3), Bajada del Caleruco (3), Avenida de los Castros (2).
// Footprints & roadEdges from OpenStreetMap / Catastro (santander-corridor-davila.json).
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-corridor-davila.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-corridor-davila.mjs <davila_01..davila_50> <out.glb>");
  process.exit(1);
}

const s = shape();
const at = (e, n, y) => [e, y, -n];

// Deterministic hash returning [0, 1)
const hash = (str, seed = 0) => {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const pick = (arr, t) => arr[min(arr.length - 1, floor(t * arr.length))];

// Polygon & geometry utilities (2D east-north plane, CCW positive area)
const polyArea = (p) =>
  p.reduce((t, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return t + x * b - a * y;
  }, 0) / 2;

const ensureCCW = (pts, roadEdges = []) => {
  if (polyArea(pts) >= 0) return { pts, roadEdges };
  const n = pts.length;
  const rev = [...pts].reverse();
  // Edge i (pts[i] -> pts[i+1]) becomes edge (n - 2 - i + n) % n in reversed polygon
  const mapped = roadEdges.map((i) => (n - 2 - i + n) % n);
  return { pts: rev, roadEdges: mapped };
};

// Losslessly merge consecutive collinear edges sharing the same isRoad flag
const simplifyCollinear = (pts, roadEdges) => {
  const rSet = new Set(roadEdges || []);
  const edges = pts.map((a, i) => ({ a, b: pts[(i + 1) % pts.length], isRoad: rSet.has(i) }));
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
      if (dp > 0.998 && cr < 0.03) {
        e1.b = e2.b;
        edges.splice((i + 1) % edges.length, 1);
        changed = true;
        break;
      }
    }
  }
  return {
    pts: edges.map((e) => e.a),
    roadEdges: edges.map((e, i) => (e.isRoad ? i : -1)).filter((i) => i >= 0)
  };
};

const pointInPoly = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const distToPolyEdges = (x, y, poly) => {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 < 1e-8 ? 0 : max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    const d = hypot(x - (ax + dx * t), y - (ay + dy * t));
    if (d < best) best = d;
  }
  return best;
};

const centroid = (pts) => [
  pts.reduce((t, p) => t + p[0], 0) / pts.length,
  pts.reduce((t, p) => t + p[1], 0) / pts.length
];

// Minimum inward signed distance from centroid to all polygon edges (>1.2m guarantees safe star-shaped hip roof)
const starMargin = (pts) => {
  const [cx, cy] = centroid(pts);
  let minD = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy);
    if (len < 1e-4) continue;
    const sd = (dx * (cy - a[1]) - dy * (cx - a[0])) / len;
    if (sd < minD) minD = sd;
  }
  return minD;
};

const shrink = (pts, f) => {
  const [cx, cy] = centroid(pts);
  return pts.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
};

// Find well-spaced interior roof points with guaranteed clearance from all polygon edges
const findInteriorPoints = (pts, minClear = 1.6, maxCount = 3, minSep = 5.5) => {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const w = maxX - minX, h = maxY - minY;
  if (w < minClear * 2 || h < minClear * 2) return [];
  const nx = min(14, max(5, floor(w / 2.2))), ny = min(14, max(5, floor(h / 2.2)));
  const cands = [];
  for (let ix = 0; ix < nx; ix++) {
    for (let iy = 0; iy < ny; iy++) {
      const x = minX + ((ix + 0.5) / nx) * w;
      const y = minY + ((iy + 0.5) / ny) * h;
      if (!pointInPoly(x, y, pts)) continue;
      const clear = distToPolyEdges(x, y, pts);
      if (clear >= minClear) cands.push({ x, y, clear });
    }
  }
  cands.sort((a, b) => b.clear - a.clear);
  const picked = [];
  for (const c of cands) {
    if (picked.every((p) => hypot(c.x - p.x, c.y - p.y) >= minSep)) {
      picked.push(c);
      if (picked.length >= maxCount) break;
    }
  }
  return picked;
};

// Solid mesh primitives with strictly outward right-handed normals (+X east, +Y up, -Z north)
const lid = (m, out, y) => {
  if (out.length < 3) return;
  const o = polyArea(out) < 0 ? [...out].reverse() : out;
  const v = o.map(([a, b]) => new Vector2(a, b));
  for (const f of ShapeUtils.triangulateShape(v, [])) {
    const p = f.map((i) => o[i]);
    const tri = polyArea(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

// Vertical wall quad along CCW edge a -> b from y0 to y1 (normal outward = (dy/len, -dx/len))
const wallQuad = (m, a, b, y0, y1) => {
  if (y1 - y0 < 0.02) return;
  s.quad(m, at(a[0], a[1], y0), at(b[0], b[1], y0), at(b[0], b[1], y1), at(a[0], a[1], y1));
};

// Closed solid prism (CCW base polygon) with optional top lid
const prism = (m, out, y0, y1, { roof = m, topLid = true, botLid = false } = {}) => {
  if (y1 - y0 < 0.02 || out.length < 3) return;
  const o = polyArea(out) < 0 ? [...out].reverse() : out;
  for (let i = 0; i < o.length; i++) wallQuad(m, o[i], o[(i + 1) % o.length], y0, y1);
  if (topLid && roof) lid(roof, o, y1);
  if (botLid) {
    const v = o.map(([a, b]) => new Vector2(a, b));
    for (const f of ShapeUtils.triangulateShape(v, [])) {
      const p = f.map((i) => o[i]);
      const tri = polyArea(p) < 0 ? p : [...p].reverse();
      s.tri(m, ...tri.map(([a, b]) => at(a, b, y0)));
    }
  }
};

// Rotated rectangle in (e, n) plane centered at (cx, cy), aligned to unit vector (ux, uy)
const rectPoly = (cx, cy, ux, uy, halfW, halfD) => {
  const nx = uy, ny = -ux;
  return [
    [cx - ux * halfW + nx * halfD, cy - uy * halfW + ny * halfD],
    [cx + ux * halfW + nx * halfD, cy + uy * halfW + ny * halfD],
    [cx + ux * halfW - nx * halfD, cy + uy * halfW - ny * halfD],
    [cx - ux * halfW - nx * halfD, cy - uy * halfW - ny * halfD]
  ];
};

// Protruding 3D solid block attached to edge e from [t0, t1] along edge, [y0, y1] vertically,
// projecting from d0 (usually 0.0) out to d1 (> 0) along outward normal.
// Omits wall-coplanar back face at d0=0 to prevent z-fighting; ALL exposed faces have outward normals!
const edgeBox = (
  m,
  e,
  t0,
  t1,
  y0,
  y1,
  d1,
  d0 = 0,
  { topMat = m, botMat = m, emitBack = false, emitTop = true, emitBot = true, emitSides = true } = {}
) => {
  if (t1 - t0 < 0.04 || y1 - y0 < 0.02 || d1 - d0 < 0.02) return;
  const { a, ux, uy, nx, ny } = e;
  const p0 = [a[0] + ux * t0 + nx * d0, a[1] + uy * t0 + ny * d0];
  const q0 = [a[0] + ux * t1 + nx * d0, a[1] + uy * t1 + ny * d0];
  const p1 = [a[0] + ux * t0 + nx * d1, a[1] + uy * t0 + ny * d1];
  const q1 = [a[0] + ux * t1 + nx * d1, a[1] + uy * t1 + ny * d1];
  // Front (+n)
  s.quad(m, at(p1[0], p1[1], y0), at(q1[0], q1[1], y0), at(q1[0], q1[1], y1), at(p1[0], p1[1], y1));
  // Top (+Y): CCW in (e,n) is [p1, q1, q0, p0]
  if (emitTop) s.quad(topMat, at(p1[0], p1[1], y1), at(q1[0], q1[1], y1), at(q0[0], q0[1], y1), at(p0[0], p0[1], y1));
  // Bottom (-Y): CW in (e,n) is [p0, q0, q1, p1]
  if (emitBot) s.quad(botMat, at(p0[0], p0[1], y0), at(q0[0], q0[1], y0), at(q1[0], q1[1], y0), at(p1[0], p1[1], y0));
  // Left (-u) & Right (+u)
  if (emitSides) {
    s.quad(m, at(p0[0], p0[1], y0), at(p1[0], p1[1], y0), at(p1[0], p1[1], y1), at(p0[0], p0[1], y1));
    s.quad(m, at(q1[0], q1[1], y0), at(q0[0], q0[1], y0), at(q0[0], q0[1], y1), at(q1[0], q1[1], y1));
  }
  // Back (-n) only when floating off the wall (e.g., railing rails)
  if (emitBack) {
    s.quad(m, at(q0[0], q0[1], y0), at(p0[0], p0[1], y0), at(p0[0], p0[1], y1), at(q0[0], q0[1], y1));
  }
};

// Window / glazing quad strictly >= +0.18m off wall (zero z-fighting after 0.10m OpenCities quantization)
const edgeQuad = (m, e, t0, t1, y0, y1, offset = 0.18) => {
  if (t1 - t0 < 0.05 || y1 - y0 < 0.05) return;
  const { a, ux, uy, nx, ny } = e;
  const p = [a[0] + ux * t0 + nx * offset, a[1] + uy * t0 + ny * offset];
  const q = [a[0] + ux * t1 + nx * offset, a[1] + uy * t1 + ny * offset];
  s.quad(m, at(p[0], p[1], y0), at(q[0], q[1], y0), at(q[0], q[1], y1), at(p[0], p[1], y1));
};

// 3D sloped commercial shopfront awning (toldo) projecting +0.92m with valance skirt & side gussets
const edgeAwning = (m, e, t0, t1, yTop = 3.30, yFront = 2.78, yVal = 2.58, depth = 0.92) => {
  if (t1 - t0 < 0.6) return;
  const { a, ux, uy, nx, ny } = e;
  const pb = [a[0] + ux * t0, a[1] + uy * t0];
  const qb = [a[0] + ux * t1, a[1] + uy * t1];
  const pf = [pb[0] + nx * depth, pb[1] + ny * depth];
  const qf = [qb[0] + nx * depth, qb[1] + ny * depth];
  // Sloped top cloth (normal up + out)
  s.quad(m, at(pf[0], pf[1], yFront), at(qf[0], qf[1], yFront), at(qb[0], qb[1], yTop), at(pb[0], pb[1], yTop));
  // Front valance skirt (normal out)
  s.quad(m, at(pf[0], pf[1], yVal), at(qf[0], qf[1], yVal), at(qf[0], qf[1], yFront), at(pf[0], pf[1], yFront));
  // Bottom horizontal soffit (normal down)
  s.quad(m, at(pb[0], pb[1], yFront), at(qb[0], qb[1], yFront), at(qf[0], qf[1], yFront), at(pf[0], pf[1], yFront));
  // Left & right triangular gussets
  s.tri(m, at(pb[0], pb[1], yFront), at(pf[0], pf[1], yFront), at(pb[0], pb[1], yTop));
  s.tri(m, at(qf[0], qf[1], yFront), at(qb[0], qb[1], yFront), at(qb[0], qb[1], yTop));
};

// Turned cylindrical / octagonal / square tower or cupola
const turned = (m, e, n, list, sides = 12, { turn = 0, cap = true, base = true } = {}) =>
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

// Safe hip roof for verified star-shaped polygons (zero self-intersection)
const hipRoof = (m, out, y0, y1, inset = 0.50) => {
  const o = polyArea(out) < 0 ? [...out].reverse() : out;
  const top = shrink(o, inset);
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const tp = top[i], tq = top[(i + 1) % top.length];
    s.quad(m, at(p[0], p[1], y0), at(q[0], q[1], y0), at(tq[0], tq[1], y1), at(tp[0], tp[1], y1));
  }
  lid(m, top, y1);
};

// Watertight mitered overhanging pitched-eave terracotta roof crown for arbitrary (even concave) polygons!
// Starts cleanly at y0 = top (no coplanar wall behind it) projecting +eaveD outward, sloping inward to exact polygon at y1.
const slopedEaveRoof = (roofMat, soffitMat, part, y0, y1, eaveD = 0.44) => {
  const pts = part.pts;
  const n = pts.length;
  const edges = part.edges;
  // Compute safe clamped outward vertex offset (0 on internal/occluded or sharply concave vertices)
  const outer = pts.map((p, i) => {
    const ePrev = edges[(i - 1 + n) % n];
    const eNext = edges[i];
    // Never overhang into an occluded/sibling part or tight re-entrant notch
    if (ePrev.maxOccH >= part.top - 0.5 || eNext.maxOccH >= part.top - 0.5) return p;
    if (!ePrev.airClear(0.55) || !eNext.airClear(0.55)) return p;
    const crossTurn = ePrev.ux * eNext.uy - ePrev.uy * eNext.ux;
    // Concave vertex: keep flush so opposite sides of narrow notches never cross
    if (crossTurn < -0.05) return p;
    const mx = ePrev.nx + eNext.nx, my = ePrev.ny + eNext.ny;
    const dp = ePrev.nx * eNext.nx + ePrev.ny * eNext.ny;
    const denom = 1 + dp;
    if (denom < 0.25) return p;
    const scale = min(eaveD / denom, eaveD * 1.45);
    return [p[0] + mx * scale, p[1] + my * scale];
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const p = pts[i], q = pts[j];
    const po = outer[i], qo = outer[j];
    const e = edges[i];
    if (e.minOccH >= part.top - 0.05) continue;
    // Sloped roof skirt (outer@y0 -> inner@y1)
    s.quad(roofMat, at(po[0], po[1], y0), at(qo[0], qo[1], y0), at(q[0], q[1], y1), at(p[0], p[1], y1));
    // Solid underside soffit when overhanging
    if (hypot(po[0] - p[0], po[1] - p[1]) > 0.04 || hypot(qo[0] - q[0], qo[1] - q[1]) > 0.04) {
      s.quad(soffitMat, at(p[0], p[1], y0), at(q[0], q[1], y0), at(qo[0], qo[1], y0), at(po[0], po[1], y0));
    }
  }
  lid(roofMat, pts, y1);
};

// Brick chimney with stone crown cap
const addChimney = (brickMat, capMat, x, y, yBase, ux, uy, h = 1.9, w = 1.15, d = 0.78) => {
  const body = rectPoly(x, y, ux, uy, w / 2, d / 2);
  prism(brickMat, body, yBase - 0.25, yBase + h, { roof: capMat });
  const cap = rectPoly(x, y, ux, uy, w / 2 + 0.14, d / 2 + 0.14);
  prism(capMat, cap, yBase + h, yBase + h + 0.22, { roof: capMat, botLid: true });
};

// ============================================================================
// ARCHITECTURAL PALETTES (strictly "surface #hex" OpenCities surface names!)
// ============================================================================
const AWNING_COLORS = [
  "paint #7c2f36", // Santander burgundy café
  "paint #2d5646", // Cantabrian pine green
  "paint #2a4360", // Maritime navy
  "paint #b77f3a", // Warm bakery ochre
  "paint #2e595e", // Slate teal pharmacy
  "paint #8e3e2f"  // Terracotta bistro
];

const RIDGE_BRICK_PALETTES = [
  {
    wall: "brick #a85e46",
    plinth: "ashlar #9e9689",
    trim: "stone #efe8d8",
    mirador: "paint #f6f4ee",
    balconySlab: "concrete #f3f0e8",
    roof: "roof #a45338",
    soffit: "wood #5b4030",
    metal: "metal #2d333a",
    glass: "glass #365166",
    shopGlass: "glass #263b4b",
    portal: "stone #e5dcc9",
    door: "wood #573828",
    chimney: "brick #924c38"
  },
  {
    wall: "brick #bc7a56",
    plinth: "ashlar #a8a092",
    trim: "stone #ece3d2",
    mirador: "paint #f5f2e9",
    balconySlab: "concrete #f0ece2",
    roof: "roof #9c4e35",
    soffit: "wood #5a4232",
    metal: "metal #3a342f",
    glass: "glass #395569",
    shopGlass: "glass #293e4e",
    portal: "stone #e2d6bf",
    door: "metal #37302b",
    chimney: "brick #a15e42"
  },
  {
    wall: "brick #98503e",
    plinth: "ashlar #969086",
    trim: "stone #ede7da",
    mirador: "paint #f6f4ee",
    balconySlab: "concrete #f2efe7",
    roof: "roof #424952",
    soffit: "stone #ded7c8",
    metal: "metal #2a3037",
    glass: "glass #354f63",
    shopGlass: "glass #243847",
    portal: "stone #e6dfd0",
    door: "wood #4e3426",
    chimney: "brick #864536"
  },
  {
    wall: "stone #ded2bc",
    plinth: "ashlar #9d9688",
    trim: "brick #b16549",
    mirador: "paint #f7f5ef",
    balconySlab: "concrete #f5f2ea",
    roof: "roof #a6553b",
    soffit: "wood #5d4333",
    metal: "metal #2f353d",
    glass: "glass #375368",
    shopGlass: "glass #273c4d",
    portal: "stone #ece4d4",
    door: "wood #563a2a",
    chimney: "brick #9f5940"
  }
];

const UNIV_MODERN_PALETTES = [
  {
    wall: "stone #f0eadc",
    plinth: "ashlar #8f8a82",
    trim: "concrete #f7f6f2",
    mirador: "paint #f8f7f3",
    balconySlab: "concrete #f5f4ef",
    roof: "roof #545b64",
    soffit: "concrete #ebe8e0",
    metal: "metal #2d333b",
    glass: "glass #3b5c72",
    balconyGlass: "glass #5c7d91",
    shopGlass: "glass #273e4f",
    portal: "stone #e2dcd0",
    door: "metal #2b3138",
    chimney: "stone #dcd6c9"
  },
  {
    wall: "stone #e5dbc7",
    plinth: "ashlar #999389",
    trim: "concrete #f4f1e9",
    mirador: "paint #f6f4ec",
    balconySlab: "concrete #f2efe6",
    roof: "roof #4a515a",
    soffit: "concrete #e7e2d7",
    metal: "metal #343a42",
    glass: "glass #38556a",
    balconyGlass: "glass #547488",
    shopGlass: "glass #263a49",
    portal: "stone #ddd4c2",
    door: "metal #30363e",
    chimney: "stone #d7cebc"
  },
  {
    wall: "brick #c79870",
    plinth: "ashlar #918c84",
    trim: "concrete #f5f3ec",
    mirador: "paint #f7f6f0",
    balconySlab: "concrete #f3f1ea",
    roof: "roof #575d65",
    soffit: "concrete #e9e6dd",
    metal: "metal #2c3239",
    glass: "glass #3a586d",
    balconyGlass: "glass #58788c",
    shopGlass: "glass #253b4b",
    portal: "stone #e6dfd1",
    door: "metal #2b3037",
    chimney: "brick #ae7c58"
  }
];

const SLOPED_TRAD_PALETTES = [
  {
    wall: "stucco #e4c995",
    plinth: "ashlar #a59b89",
    trim: "stone #f2ebdc",
    quoin: "ashlar #cbb895",
    mirador: "paint #f6f4ec",
    balconySlab: "stone #e8e0cf",
    roof: "roof #a35238",
    soffit: "wood #593e2e",
    metal: "metal #292e34",
    glass: "glass #354e62",
    shopGlass: "glass #253a4a",
    portal: "ashlar #d8c8ab",
    door: "wood #563826",
    chimney: "brick #9c543c"
  },
  {
    wall: "stucco #efe6d4",
    plinth: "ashlar #a89f8e",
    trim: "stone #dac7a6",
    quoin: "ashlar #cbb897",
    mirador: "paint #f7f5ee",
    balconySlab: "stone #e6dcc8",
    roof: "roof #9c4d34",
    soffit: "wood #583d2c",
    metal: "metal #2b3037",
    glass: "glass #375166",
    shopGlass: "glass #263b4b",
    portal: "ashlar #d4c1a0",
    door: "wood #523524",
    chimney: "brick #954f39"
  },
  {
    wall: "stucco #dfa98e",
    plinth: "ashlar #a19888",
    trim: "stone #f1eadb",
    quoin: "ashlar #d6c5a8",
    mirador: "paint #f7f5ef",
    balconySlab: "stone #ebe3d3",
    roof: "roof #a8563c",
    soffit: "wood #5c402f",
    metal: "metal #2b3138",
    glass: "glass #365064",
    shopGlass: "glass #243949",
    portal: "ashlar #e0d3bc",
    door: "wood #543726",
    chimney: "brick #9a513a"
  },
  {
    wall: "stucco #ded9c8",
    plinth: "ashlar #9e9686",
    trim: "stone #f2ede1",
    quoin: "ashlar #c8b89c",
    mirador: "paint #f6f4ed",
    balconySlab: "stone #e9e3d5",
    roof: "roof #984b34",
    soffit: "wood #553b2b",
    metal: "metal #2c3239",
    glass: "glass #385266",
    shopGlass: "glass #273c4c",
    portal: "ashlar #d6c8af",
    door: "wood #4f3424",
    chimney: "brick #934e38"
  }
];

// ============================================================================
// BUILDING DATA PREPROCESSING & GEOMETRIC OCCLUSION ANALYSIS
// ============================================================================
const m = MAP[which];
const r0 = hash(m.id, 11);
const r1 = hash(m.id, 29);
const r2 = hash(m.id, 53);
const sk = min(m.skirt ?? -2.0, -1.2); // Guaranteed subterranean skirt on steep ridge terrain

const rawMaxTop = max(...m.parts.map((p) => p.top || 10));
const clampTop = (t) => {
  const base = max(t || 10, 7.5);
  if (rawMaxTop <= 34.0) return base;
  if (base <= 28.0) return base;
  return 28.0 + ((base - 28.0) * 6.0) / (rawMaxTop - 28.0);
};

// Preprocess all parts: CCW, collinear-merged, clamped heights
const parts = m.parts.map((p, idx) => {
  const c = ensureCCW(p.pts, p.roadEdges || []);
  const simp = simplifyCollinear(c.pts, c.roadEdges);
  const top = clampTop(p.top);
  return {
    idx,
    pts: simp.pts,
    roadSet: new Set(simp.roadEdges),
    top,
    bot: p.bot || 0,
    area: polyArea(simp.pts),
    starM: starMargin(simp.pts),
    edges: []
  };
});

// Build edge metadata with sibling occlusion & open-air clearance probes
const probeSiblingOcc = (x, y, selfIdx) => {
  let occ = 0;
  for (let i = 0; i < parts.length; i++) {
    if (i === selfIdx) continue;
    if (pointInPoly(x, y, parts[i].pts)) occ = max(occ, parts[i].top);
  }
  return occ;
};

const probeAnyWall = (x, y, selfIdx, minH) => {
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].top <= minH) continue;
    if (pointInPoly(x, y, parts[i].pts)) return true;
  }
  return false;
};

let totalExtEdges = 0;
for (const part of parts) {
  const pts = part.pts, n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy);
    const ux = len > 1e-5 ? dx / len : 1, uy = len > 1e-5 ? dy / len : 0;
    const nx = uy, ny = -ux;
    // Sample 3 points along edge shifted +0.35m outward to detect adjacent sibling parts
    const occs = [0.12, 0.5, 0.88].map((f) => {
      const px = a[0] + dx * f + nx * 0.35;
      const py = a[1] + dy * f + ny * 0.35;
      return probeSiblingOcc(px, py, part.idx);
    });
    const minOccH = min(...occs);
    const maxOccH = max(...occs);
    const isRoad = part.roadSet.has(i);
    if (minOccH < part.top - 0.05) totalExtEdges++;
    const airCache = new Map();
    const airClear = (dist, aboveY = 0) => {
      const key = `${dist.toFixed(2)}_${aboveY.toFixed(1)}`;
      if (airCache.has(key)) return airCache.get(key);
      const ok = [0.22, 0.5, 0.78].every((f) => {
        const px = a[0] + dx * f + nx * dist;
        const py = a[1] + dy * f + ny * dist;
        return !probeAnyWall(px, py, part.idx, aboveY);
      });
      airCache.set(key, ok);
      return ok;
    };
    part.edges.push({ i, a, b, dx, dy, len, ux, uy, nx, ny, isRoad, minOccH, maxOccH, airClear });
  }
}

// Budget-aware non-road threshold so complex 22-part / 158-vertex footprints stay crisp (< 150 KB)
const totalRoadLen = parts.reduce(
  (sum, p) => sum + p.edges.filter((e) => e.isRoad && e.minOccH < p.top - 0.05).reduce((t, e) => t + e.len, 0),
  0
);
const heavyFootprint = totalExtEdges > 95 || parts.length >= 6 || totalRoadLen > 85;
const nonRoadWinMinEdge = heavyFootprint ? 5.2 : totalExtEdges > 60 ? 4.0 : 3.2;
const nonRoadBandMinEdge = heavyFootprint ? 5.5 : totalExtEdges > 60 ? 3.8 : 2.2;

// Choose archetype & palette authentically by street, name & deterministic hash
const getArchetype = () => {
  if (which === "davila_09") return "civic_observatory";
  if (which === "davila_10") return "civic_mayores";
  if (which === "davila_32") return "civic_salesport";
  if (which === "davila_37") return "civic_lasalle";
  const st = m.street || "";
  if (st.includes("Castros") || st.includes("Caleruco")) return "university_modern";
  if (st.includes("Altamira")) {
    if (r0 < 0.65) return "ridge_brick";
    if (r0 < 0.85) return "university_modern";
    return "sloped_traditional";
  }
  // Bajada de la Encina, Calle del Monte, Vía Cornelia, Calle de Francisco Palazuelos
  const maxH = max(...parts.map((p) => p.top));
  if (maxH >= 27.5 && r0 < 0.58) return "ridge_brick";
  return "sloped_traditional";
};

const archetype = getArchetype();
const pal =
  archetype === "university_modern"
    ? pick(UNIV_MODERN_PALETTES, r1)
    : archetype === "sloped_traditional"
      ? pick(SLOPED_TRAD_PALETTES, r1)
      : pick(RIDGE_BRICK_PALETTES, r1);

const awningMat = pick(AWNING_COLORS, r2);
const awningMatAlt = pick(AWNING_COLORS, (r2 + 0.37) % 1);

// Find the longest exterior ground-level road edge for placing the building's main residential portal
let portalTarget = null;
for (const part of parts) {
  for (const e of part.edges) {
    if (!e.isRoad || e.maxOccH >= 0.5 || e.len < 4.5) continue;
    if (!portalTarget || e.len > portalTarget.e.len) portalTarget = { partIdx: part.idx, edgeIdx: e.i, e };
  }
}

// ============================================================================
// FACADE DETAILING HELPERS
// ============================================================================

// Emit raw plinth & main wall for a part, clipping occluded internal edges cleanly
const buildBaseMass = (part, plinthMat, wallMat, roofMat, plinthH, { capAtTop = true } = {}) => {
  const top = part.top;
  for (const e of part.edges) {
    if (e.minOccH >= top - 0.05) continue;
    const baseClip = e.minOccH > 0.2 ? e.minOccH : sk;
    if (baseClip < plinthH) {
      wallQuad(plinthMat, e.a, e.b, baseClip, min(plinthH, top));
    }
    const wallStart = max(baseClip, plinthH);
    if (top > wallStart + 0.05) {
      wallQuad(wallMat, e.a, e.b, wallStart, top);
    }
  }
  if (capAtTop) lid(roofMat, part.pts, top);
};

// Active ground-floor Santander commercial bays (bajos comerciales) + framed residential portal
const buildRoadGroundFloor = (part, e, plinthH, style) => {
  if (e.maxOccH >= 0.5 || e.len < 2.4) return;
  const clearAwning = e.airClear(1.12, 0);
  const clearDetail = e.airClear(0.45, 0);
  const isPortalEdge = portalTarget && portalTarget.partIdx === part.idx && portalTarget.edgeIdx === e.i;

  // Bay rhythm: ~3.6–4.4 m per commercial frontage bay
  const margin = e.len >= 5.0 ? 0.55 : 0.30;
  const usable = e.len - margin * 2;
  if (usable < 1.6) return;
  const baySpacing = style === "university_modern" ? 4.3 : 3.8;
  const count = max(1, floor(usable / baySpacing));
  const step = usable / count;
  const portalBay = isPortalEdge ? (count >= 3 ? floor(count / 2) : count - 1) : -1;

  // Stone/granite pilasters between bays (extending cleanly down to skirt on steep slopes!)
  if (clearDetail) {
    const pilW = style === "university_modern" ? 0.48 : 0.54;
    const pilD = style === "sloped_traditional" ? 0.28 : 0.26;
    for (let k = 0; k <= count; k++) {
      const cx = margin + k * step;
      const t0 = max(0.08, cx - pilW / 2);
      const t1 = min(e.len - 0.08, cx + pilW / 2);
      edgeBox(pal.plinth, e, t0, t1, sk, plinthH - 0.05, pilD);
    }
  }

  // Commercial shopfronts & framed residential portal
  for (let k = 0; k < count; k++) {
    const tCenter = margin + (k + 0.5) * step;
    const bayW = min(step - 0.68, style === "university_modern" ? 3.5 : 3.0);
    if (bayW < 1.1) continue;
    const t0 = tCenter - bayW / 2;
    const t1 = tCenter + bayW / 2;

    if (k === portalBay) {
      // Framed residential portal (portal de viviendas) with limestone surround & double doors
      const pw = min(bayW, 2.35);
      const pt0 = tCenter - pw / 2, pt1 = tCenter + pw / 2;
      if (clearDetail) {
        // Side stone jambs & top lintel surround (+0.28m)
        edgeBox(pal.portal, e, pt0 - 0.24, pt0, 0.0, 3.35, 0.28);
        edgeBox(pal.portal, e, pt1, pt1 + 0.24, 0.0, 3.35, 0.28);
        edgeBox(pal.portal, e, pt0 - 0.30, pt1 + 0.30, 3.22, 3.62, 0.34);
      }
      // Dark wood/bronze entrance doors + upper glazed transom (+0.18m)
      edgeQuad(pal.door, e, pt0 + 0.05, pt1 - 0.05, 0.05, 2.35, 0.18);
      edgeQuad(pal.glass, e, pt0 + 0.05, pt1 - 0.05, 2.48, 3.16, 0.18);
      if (clearDetail) edgeBox(pal.metal, e, pt0 + 0.02, pt1 - 0.02, 2.35, 2.48, 0.23);
    } else {
      // Commercial shopfront display glazing (+0.18m) with granite sill, dark metal transom & 3D awning
      edgeQuad(pal.shopGlass, e, t0, t1, 0.56, 2.96, 0.18);
      if (clearDetail) {
        edgeBox(pal.plinth, e, t0 - 0.06, t1 + 0.06, 0.22, 0.55, 0.24); // granite sill
        edgeBox(pal.metal, e, t0 - 0.04, t1 + 0.04, 2.98, 3.26, 0.24);  // dark shop fascia lintel
      }
      // Projecting 3D awning (+0.92m) on commercial bays when open air allows
      if (clearAwning && bayW >= 1.55) {
        const useAlt = (k + floor(r1 * 5)) % 3 === 0;
        const aMat = useAlt ? awningMatAlt : awningMat;
        if (style === "university_modern") {
          // Sleek modern cantilevered canopy slab (+0.88m)
          edgeBox(pal.metal, e, t0 - 0.08, t1 + 0.08, 3.08, 3.26, 0.88);
          edgeBox(aMat, e, t0 - 0.04, t1 + 0.04, 2.96, 3.08, 0.84);
        } else {
          edgeAwning(aMat, e, t0 - 0.06, t1 + 0.06, 3.30, 2.80, 2.60, 0.92);
        }
      }
    }
  }
};

// Projecting white glazed Cantabrian mirador (galería acristalada) bay spanning [y0, y1]
const buildMirador = (e, t0, t1, y0, y1, floorRows, { frameMat, glassMat, trimMat, depth = 0.74 }) => {
  if (t1 - t0 < 1.5 || y1 - y0 < 2.6) return;
  // Main projecting 3D frame body
  edgeBox(frameMat, e, t0, t1, y0, y1, depth, 0, { topMat: trimMat, botMat: trimMat });
  // Crisp projecting crown cap & base bracket corbel
  edgeBox(trimMat, e, t0 - 0.12, t1 + 0.12, y1 - 0.02, y1 + 0.24, depth + 0.14);
  edgeBox(trimMat, e, t0 - 0.08, t1 + 0.08, y0 - 0.20, y0 + 0.02, depth + 0.06);
  // Per-floor glazing strictly +0.18m proud of mirador outer wall (= depth + 0.18m), separated by spandrel rails
  for (const [fy0, fy1] of floorRows) {
    if (fy0 < y0 + 0.15 || fy1 > y1 - 0.15) continue;
    const gy0 = fy0 + 0.18, gy1 = min(fy1, y1 - 0.22);
    if (gy1 - gy0 < 1.0) continue;
    edgeQuad(glassMat, e, t0 + 0.22, t1 - 0.22, gy0, gy1, depth + 0.18);
    // Horizontal floor spandrel divider ledge between glass rows
    if (fy0 > y0 + 1.0) {
      edgeBox(trimMat, e, t0 - 0.04, t1 + 0.04, fy0 - 0.24, fy0 - 0.02, depth + 0.08, depth - 0.02);
    }
  }
};

// Projecting 3D balcony slab + crisp wrought-iron or glass balustrade railing on edge [t0, t1]
const buildBalcony = (e, t0, t1, floorY, { slabMat, railMat, glassRailMat = null, depth = 0.64, modern = false }) => {
  if (t1 - t0 < 1.1) return;
  // Solid 3D cantilevered balcony slab (0.24m thick) with top & bottom return faces
  edgeBox(slabMat, e, t0, t1, floorY - 0.24, floorY, depth);
  const rd = depth - 0.05;
  const rTop = floorY + 0.96;
  if (modern && glassRailMat) {
    // Sleek dark-aluminum top rail + tinted glass balustrade band + side return panels
    edgeBox(railMat, e, t0 + 0.04, t1 - 0.04, rTop - 0.09, rTop, rd, rd - 0.08, { emitBack: true, emitSides: false });
    edgeBox(glassRailMat, e, t0 + 0.06, t1 - 0.06, floorY + 0.06, rTop - 0.10, rd - 0.01, rd - 0.07, {
      emitBack: true,
      emitTop: false,
      emitBot: false,
      emitSides: false
    });
    edgeBox(railMat, e, t0 + 0.04, t0 + 0.11, floorY, rTop, rd, 0.02, { emitBot: false });
    edgeBox(railMat, e, t1 - 0.11, t1 - 0.04, floorY, rTop, rd, 0.02, { emitBot: false });
  } else {
    // Crisp Cantabrian dark wrought-iron railing (top handrail + mid-bar + lean posts + side returns)
    edgeBox(railMat, e, t0 + 0.04, t1 - 0.04, rTop - 0.09, rTop, rd, rd - 0.08, { emitBack: true, emitSides: false });
    edgeBox(railMat, e, t0 + 0.04, t1 - 0.04, floorY + 0.42, floorY + 0.49, rd, rd - 0.07, {
      emitBack: true,
      emitTop: false,
      emitBot: false,
      emitSides: false
    });
    // End corner posts + optional mid posts on wide balconies (omit top/bottom hidden caps)
    const span = t1 - t0 - 0.12;
    const posts = span < 3.6 ? 2 : min(4, floor(span / 3.2) + 1);
    for (let p = 0; p < posts; p++) {
      const tp = t0 + 0.06 + (p / (posts - 1)) * span;
      edgeBox(railMat, e, tp - 0.04, tp + 0.04, floorY, rTop - 0.06, rd, rd - 0.08, {
        emitBack: true,
        emitTop: false,
        emitBot: false
      });
    }
    // Side return rails back to facade wall
    edgeBox(railMat, e, t0 + 0.04, t0 + 0.11, rTop - 0.09, rTop, rd, 0.02, { emitBot: false });
    edgeBox(railMat, e, t1 - 0.11, t1 - 0.04, rTop - 0.09, rTop, rd, 0.02, { emitBot: false });
  }
};

// Standard framed window with crisp protruding sill & optional lintel (strictly zero z-fighting)
const buildFramedWindow = (
  e,
  tc,
  w,
  y0,
  y1,
  { glassMat, sillMat, lintelMat, framed = true, lintel = true, clearDetail = true }
) => {
  const t0 = tc - w / 2, t1 = tc + w / 2;
  edgeQuad(glassMat, e, t0, t1, y0, y1, 0.18);
  if (framed && clearDetail) {
    edgeBox(sillMat, e, t0 - 0.10, t1 + 0.10, y0 - 0.16, y0 - 0.02, 0.24);
    if (lintel) edgeBox(lintelMat, e, t0 - 0.08, t1 + 0.08, y1 + 0.02, y1 + 0.18, 0.24);
  }
};

// Compute upper floor bands cleanly between plinthH and top - corniceClear
const computeFloors = (startY, topY, storyH = 3.15) => {
  const floors = [];
  for (let y = startY; y + 2.15 <= topY - 0.55; y += storyH) {
    floors.push({ floorY: y, winY0: y + 0.78, winY1: y + 2.52, doorY0: y + 0.06, doorY1: y + 2.48 });
  }
  return floors;
};

// ============================================================================
// UPPER ROAD-FACING FACADE BUILDERS BY ARCHETYPE
// ============================================================================

// 1. General Dávila / Paseo de Altamira Classic Mid-Century Brick & Cream Ridge Block
const detailRoadRidgeBrick = (part, e, plinthH) => {
  const top = part.top;
  const startY = max(plinthH + 0.2, e.maxOccH + 0.6);
  if (top - startY < 2.8) return;
  const clearMirador = e.airClear(1.05, startY);
  const clearBalcony = e.airClear(0.88, startY);
  const clearDetail = e.airClear(0.48, startY);

  // First-floor imposta cornice above plinth
  if (e.maxOccH < plinthH - 0.2 && clearDetail) {
    edgeBox(pal.trim, e, 0.02, e.len - 0.02, plinthH - 0.18, plinthH + 0.18, 0.34);
  }
  // Bold upper roof cornice
  if (clearDetail) {
    edgeBox(pal.trim, e, 0.02, e.len - 0.02, top - 0.40, top + 0.12, 0.42);
  }

  const floors = computeFloors(startY, top, 3.15);
  if (!floors.length) return;
  const floorRows = floors.map((f) => [f.floorY + 0.25, f.winY1]);

  // Subtle intermediate stone stringcourse every 3 floors on tall ridge blocks
  if (clearDetail && floors.length >= 5) {
    for (let fi = 2; fi < floors.length - 1; fi += 3) {
      const sy = floors[fi].floorY - 0.22;
      edgeBox(pal.trim, e, 0.04, e.len - 0.04, sy, sy + 0.22, 0.26);
    }
  }

  // Bay layout: alternate white glazed miradores (+0.74m) with recessed terraced balconies (+0.64m)!
  const margin = e.len >= 5.0 ? 0.65 : 0.35;
  const usable = e.len - margin * 2;
  if (usable < 1.3) return;
  const spacing = e.len >= 8.5 ? 3.55 : 3.0;
  const count = max(1, floor(usable / spacing));
  const step = usable / count;

  const canMirador = clearMirador && top - startY >= 6.0 && e.len >= 5.6;
  const miradorTop = min(top - 0.48, floors.at(-1).winY1 + 0.16);
  const miradorBot = floors[0].floorY + 0.05;

  const isMiradorBay = (k) =>
    canMirador &&
    ((count >= 4 && (k === 0 || k === count - 1 || k % 3 === 1)) ||
      (count === 3 && k === 1) ||
      (count === 2 && k === floor(r2 * 2)));

  // Group contiguous non-mirador bays into shared horizontal terrace balconies (cleaner & leaner!)
  const balconySpans = [];
  let runStart = -1;
  for (let k = 0; k <= count; k++) {
    const mir = k === count || isMiradorBay(k);
    if (!mir && runStart < 0) runStart = k;
    if (mir && runStart >= 0) {
      balconySpans.push([runStart, k - 1]);
      runStart = -1;
    }
  }

  // Emit rhythmic white glazed miradores (+0.74m)
  for (let k = 0; k < count; k++) {
    if (!isMiradorBay(k)) continue;
    const tc = margin + (k + 0.5) * step;
    const mw = min(step * 0.72, 2.45);
    buildMirador(e, tc - mw / 2, tc + mw / 2, miradorBot, miradorTop, floorRows, {
      frameMat: pal.mirador,
      glassMat: pal.glass,
      trimMat: pal.trim,
      depth: 0.74
    });
  }

  // Emit shared recessed terrace balconies (+0.64m) & French balcony doors across non-mirador spans
  for (const [k0, k1] of balconySpans) {
    const spanT0 = margin + k0 * step + 0.18;
    const spanT1 = margin + (k1 + 1) * step - 0.18;
    for (let fi = 0; fi < floors.length; fi++) {
      const f = floors[fi];
      // On tall 8-10 story blocks, alternate balcony terrace floors slightly for classic Dávila rhythm & crisp tri count
      const hasBalcony =
        clearBalcony &&
        spanT1 - spanT0 >= 1.35 &&
        (floors.length <= 5 ? fi < floors.length - 1 || fi === 0 : fi % 2 === 0 || fi === floors.length - 2);
      if (hasBalcony) {
        buildBalcony(e, spanT0, spanT1, f.floorY, {
          slabMat: pal.balconySlab,
          railMat: pal.metal,
          depth: 0.64,
          modern: false
        });
      }
      for (let k = k0; k <= k1; k++) {
        const tc = margin + (k + 0.5) * step;
        const ww = min(step * 0.54, 1.52);
        if (hasBalcony) {
          edgeQuad(pal.glass, e, tc - ww / 2, tc + ww / 2, f.doorY0, f.doorY1, 0.18);
        } else {
          buildFramedWindow(e, tc, ww, f.winY0, f.winY1, {
            glassMat: pal.glass,
            sillMat: pal.trim,
            lintelMat: pal.trim,
            framed: !heavyFootprint,
            lintel: floors.length <= 5,
            clearDetail
          });
        }
      }
    }
  }
};

// 2. Contemporary University-Corridor Block (Av. de los Castros / Bajada del Caleruco / Modern Altamira)
const detailRoadUniversityModern = (part, e, plinthH) => {
  const top = part.top;
  const startY = max(plinthH + 0.15, e.maxOccH + 0.6);
  if (top - startY < 2.6) return;
  const clearBalcony = e.airClear(0.95, startY);
  const clearDetail = e.airClear(0.55, startY);

  // Clean horizontal transition slab above plinth
  if (e.maxOccH < plinthH - 0.2 && clearDetail) {
    edgeBox(pal.trim, e, 0.02, e.len - 0.02, plinthH - 0.16, plinthH + 0.18, 0.42);
  }
  // Bold cantilevered white concrete roof eave (+0.64m)
  if (clearDetail) {
    edgeBox(pal.trim, e, 0.0, e.len, top - 0.30, top + 0.16, clearBalcony ? 0.64 : 0.38);
  }

  const floors = computeFloors(startY, top, 3.10);
  if (!floors.length) return;

  // Continuous horizontal balcony ribbons + wide dark-aluminum framed windows
  const margin = e.len >= 4.5 ? 0.45 : 0.25;
  const usable = e.len - margin * 2;
  const spacing = 3.95;
  const count = max(1, floor(usable / spacing));
  const step = usable / count;

  for (let fi = 0; fi < floors.length; fi++) {
    const f = floors[fi];
    const hasRibbon = clearBalcony && e.len >= 3.2 && (fi % 2 === 0 || floors.length <= 4);
    if (hasRibbon) {
      buildBalcony(e, margin * 0.5, e.len - margin * 0.5, f.floorY, {
        slabMat: pal.balconySlab,
        railMat: pal.metal,
        glassRailMat: pal.balconyGlass,
        depth: 0.68,
        modern: true
      });
    } else if (clearDetail) {
      // Crisp projecting horizontal concrete band
      edgeBox(pal.trim, e, 0.04, e.len - 0.04, f.floorY - 0.22, f.floorY + 0.04, 0.36);
    }

    // Continuous dark aluminum horizontal window header fascia across the bay strip
    const wy0 = hasRibbon ? f.floorY + 0.28 : f.winY0;
    const wy1 = f.winY1 + 0.04;
    if (clearDetail) {
      edgeBox(pal.metal, e, margin * 0.8, e.len - margin * 0.8, wy1 + 0.02, wy1 + 0.16, 0.23);
    }
    // Wide dark aluminum-framed windows (+0.18m glass)
    for (let k = 0; k < count; k++) {
      const tc = margin + (k + 0.5) * step;
      const ww = min(step * 0.74, 2.55);
      edgeQuad(pal.glass, e, tc - ww / 2, tc + ww / 2, wy0, wy1, 0.18);
      if (clearDetail && !hasRibbon) {
        edgeBox(pal.metal, e, tc - ww / 2 - 0.05, tc + ww / 2 + 0.05, wy0 - 0.14, wy0 - 0.02, 0.23);
      }
    }
  }
};

// 3. Traditional Sloped Street Cantabrian Block (Bajada de la Encina, Calle del Monte, Vía Cornelia, Palazuelos)
const detailRoadSlopedTrad = (part, e, plinthH) => {
  const top = part.top;
  const startY = max(plinthH + 0.18, e.maxOccH + 0.6);
  if (top - startY < 2.6) return;
  const clearMirador = e.airClear(1.05, startY);
  const clearBalcony = e.airClear(0.85, startY);
  const clearDetail = e.airClear(0.46, startY);

  // Molded stone imposta above rusticated ashlar plinth
  if (e.maxOccH < plinthH - 0.2 && clearDetail) {
    edgeBox(pal.trim, e, 0.02, e.len - 0.02, plinthH - 0.18, plinthH + 0.18, 0.34);
  }
  // Projecting Cantabrian cornice / eaves molding
  if (clearDetail) {
    edgeBox(pal.trim, e, 0.02, e.len - 0.02, top - 0.38, top + 0.08, 0.38);
  }

  // Alternating dressed ashlar corner quoins (esquinales) up both ends of major road facades
  if (clearDetail && e.len >= 4.8 && pal.quoin) {
    const qStep = heavyFootprint ? 2.8 : 2.15;
    for (let y = startY; y + 0.8 <= top - 0.45; y += qStep) {
      const qw = floor(y) % 2 === 0 ? 0.56 : 0.38;
      edgeBox(pal.quoin, e, 0.04, 0.04 + qw, y, y + 0.66, 0.24);
      edgeBox(pal.quoin, e, e.len - 0.04 - qw, e.len - 0.04, y, y + 0.66, 0.24);
    }
  }

  const floors = computeFloors(startY, top, 3.10);
  if (!floors.length) return;
  const floorRows = floors.map((f) => [f.floorY + 0.22, f.winY1]);

  const margin = e.len >= 5.2 ? 0.72 : 0.42;
  const usable = e.len - margin * 2;
  if (usable < 1.2) return;
  const spacing = 3.05;
  const count = max(1, floor(usable / spacing));
  const step = usable / count;

  // Optional central white timber mirador on wider sloped-street fronts
  const hasCenterMirador = clearMirador && count >= 3 && e.len >= 8.2 && floors.length >= 2 && r2 > 0.35;
  const centerIdx = floor(count / 2);

  // Continuous wrought-iron balcones corridos on principal floors
  if (clearBalcony && e.len >= 3.8) {
    for (let fi = 0; fi < floors.length; fi++) {
      const isCorrido = fi === 0 || (floors.length >= 4 && fi === 2) || (floors.length >= 7 && fi === 5);
      if (!isCorrido) continue;
      if (hasCenterMirador) {
        const leftEnd = margin + centerIdx * step - 0.15;
        const rightStart = margin + (centerIdx + 1) * step + 0.15;
        if (leftEnd - margin >= 1.2) {
          buildBalcony(e, margin, leftEnd, floors[fi].floorY, { slabMat: pal.balconySlab, railMat: pal.metal, depth: 0.60 });
        }
        if (e.len - margin - rightStart >= 1.2) {
          buildBalcony(e, rightStart, e.len - margin, floors[fi].floorY, { slabMat: pal.balconySlab, railMat: pal.metal, depth: 0.60 });
        }
      } else {
        buildBalcony(e, margin, e.len - margin, floors[fi].floorY, { slabMat: pal.balconySlab, railMat: pal.metal, depth: 0.60 });
      }
    }
  }

  for (let k = 0; k < count; k++) {
    const tc = margin + (k + 0.5) * step;
    if (hasCenterMirador && k === centerIdx) {
      const mw = min(step * 0.82, 2.45);
      buildMirador(e, tc - mw / 2, tc + mw / 2, floors[0].floorY + 0.04, min(top - 0.45, floors.at(-1).winY1 + 0.14), floorRows, {
        frameMat: pal.mirador,
        glassMat: pal.glass,
        trimMat: pal.trim,
        depth: 0.72
      });
      continue;
    }
    const ww = min(step * 0.52, 1.38);
    for (let fi = 0; fi < floors.length; fi++) {
      const f = floors[fi];
      const onBalcony =
        clearBalcony && e.len >= 3.8 && (fi === 0 || (floors.length >= 4 && fi === 2) || (floors.length >= 7 && fi === 5));
      if (onBalcony) {
        edgeQuad(pal.glass, e, tc - ww / 2, tc + ww / 2, f.doorY0, f.doorY1, 0.18);
      } else {
        buildFramedWindow(e, tc, ww, f.winY0, f.winY1, {
          glassMat: pal.glass,
          sillMat: pal.trim,
          lintelMat: pal.trim,
          framed: !heavyFootprint,
          lintel: floors.length <= 4,
          clearDetail
        });
      }
    }
  }
};

// Clean 360° non-road exterior wall detailing (aligned windows & stringcourses, budget-conscious)
const detailNonRoadEdge = (part, e, plinthH) => {
  const top = part.top;
  const startY = max(plinthH + 0.2, e.maxOccH + 0.6);
  if (top - startY < 2.6 || e.len < nonRoadBandMinEdge) return;
  const clearDetail = e.airClear(0.42, startY);

  // Clean imposta & top cornice band
  if (clearDetail) {
    if (e.maxOccH < plinthH - 0.2 && e.len >= nonRoadBandMinEdge) {
      edgeBox(pal.trim, e, 0.04, e.len - 0.04, plinthH - 0.16, plinthH + 0.14, 0.26);
    }
    edgeBox(pal.trim, e, 0.04, e.len - 0.04, top - 0.34, top + 0.10, 0.30);
  }

  // Cleanly windowed non-road sides
  if (e.len < nonRoadWinMinEdge) return;
  const floors = computeFloors(startY, top, 3.2);
  if (!floors.length) return;
  const spacing = heavyFootprint ? 4.4 : 3.45;
  const count = max(1, floor((e.len - 1.2) / spacing));
  const step = (e.len - 1.2) / count;
  const ww = min(step * 0.48, 1.42);
  for (let k = 0; k < count; k++) {
    const tc = 0.6 + (k + 0.5) * step;
    for (const f of floors) {
      edgeQuad(pal.glass, e, tc - ww / 2, tc + ww / 2, f.winY0, f.winY1, 0.18);
    }
  }
  // Ground-floor service/back windows on long non-road walls
  if (e.maxOccH < 0.5 && e.len >= 6.5 && !heavyFootprint) {
    const gCount = max(1, floor((e.len - 2.0) / 4.6));
    const gStep = (e.len - 2.0) / gCount;
    for (let k = 0; k < gCount; k++) {
      const tc = 1.0 + (k + 0.5) * gStep;
      edgeQuad(pal.shopGlass, e, tc - 0.85, tc + 0.85, 0.9, 2.7, 0.18);
    }
  }
};

// ============================================================================
// ROOFLINE, STEPPED ÁTICOS, PERGOLAS, DORMERS & CHIMNEYS
// ============================================================================

// Build a recessed stepped ático pavilion + optional white concrete pergola safely inside a polygon
const buildAticoAndPergola = (part, roofBaseY, { withPergola = false, pitchedCap = false } = {}) => {
  const pts = part.pts;
  const spots = findInteriorPoints(pts, 2.9, 1, 8.0);
  if (!spots.length) return;
  const { x, y, clear } = spots[0];
  // Align with longest road edge (or longest edge)
  let ref = part.edges.find((e) => e.isRoad && e.len >= 4.0) || part.edges.reduce((a, b) => (b.len > a.len ? b : a), part.edges[0]);
  const ux = ref ? ref.ux : 1, uy = ref ? ref.uy : 0;
  // Grow halfW & halfD safely keeping all 4 corners strictly inside polygon with >= 1.5m terrace setback
  let halfW = min(clear * 0.65, 6.2);
  let halfD = min(clear * 0.55, 4.2);
  const fits = (hw, hd) => {
    const poly = rectPoly(x, y, ux, uy, hw, hd);
    return poly.every(([px, py]) => pointInPoly(px, py, pts) && distToPolyEdges(px, py, pts) >= 1.35);
  };
  while (halfW + 1.0 <= 9.5 && fits(halfW + 1.0, halfD)) halfW += 1.0;
  while (halfD + 0.8 <= 6.0 && fits(halfW, halfD + 0.8)) halfD += 0.8;
  if (!fits(halfW, halfD)) {
    halfW = max(1.6, clear * 0.45);
    halfD = max(1.4, clear * 0.42);
    if (!fits(halfW, halfD)) return;
  }

  const aticoH = 2.55;
  const box = rectPoly(x, y, ux, uy, halfW, halfD);
  const aticoWall = archetype === "university_modern" ? pal.trim : pal.mirador;
  prism(aticoWall, box, roofBaseY - 0.05, roofBaseY + aticoH, { roof: pal.roof });

  // Panoramic ático terrace glazing on all 4 faces (+0.18m outward)
  const bCCW = polyArea(box) < 0 ? [...box].reverse() : box;
  for (let i = 0; i < 4; i++) {
    const a = bCCW[i], b = bCCW[(i + 1) % 4];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy);
    if (len < 2.2) continue;
    const e = { a, b, ux: dx / len, uy: dy / len, nx: dy / len, ny: -dx / len, len };
    const wins = max(1, floor((len - 0.8) / 2.6));
    const st = (len - 0.8) / wins;
    for (let k = 0; k < wins; k++) {
      const tc = 0.4 + (k + 0.5) * st;
      edgeQuad(pal.glass, e, tc - min(st * 0.36, 0.85), tc + min(st * 0.36, 0.85), roofBaseY + 0.40, roofBaseY + 2.05, 0.18);
    }
    // Overhanging ático eave cornice
    edgeBox(pal.trim, e, -0.05, len + 0.05, roofBaseY + aticoH - 0.22, roofBaseY + aticoH + 0.10, 0.32);
  }
  if (pitchedCap) {
    hipRoof(pal.roof, box, roofBaseY + aticoH + 0.08, roofBaseY + aticoH + 1.35, 0.44);
  }

  // Contemporary cantilevered white concrete roof terrace pergola!
  if (withPergola) {
    const nx = uy, ny = -ux;
    const px = x + nx * (halfD + 1.15), py = y + ny * (halfD + 1.15);
    const pW = min(halfW * 0.85, 5.0), pD = 1.15;
    const pergPoly = rectPoly(px, py, ux, uy, pW, pD);
    if (pergPoly.every(([qx, qy]) => pointInPoly(qx, qy, pts) && distToPolyEdges(qx, qy, pts) >= 0.45)) {
      const pyTop = roofBaseY + 2.55;
      // 3 crisp white posts along outer pergola edge
      for (const f of [-0.9, 0, 0.9]) {
        const cx = px + ux * (f * pW) + nx * (pD * 0.82);
        const cy = py + uy * (f * pW) + ny * (pD * 0.82);
        prism(pal.trim, rectPoly(cx, cy, ux, uy, 0.12, 0.12), roofBaseY, pyTop);
      }
      // Longitudinal outer beam + transverse pergola louvers
      prism(pal.trim, rectPoly(px + nx * (pD * 0.82), py + ny * (pD * 0.82), ux, uy, pW, 0.13), pyTop - 0.18, pyTop + 0.04, { botLid: true });
      const slats = max(3, min(7, floor((pW * 2) / 1.4) + 1));
      for (let i = 0; i < slats; i++) {
        const offsetU = -pW + (i / (slats - 1)) * (pW * 2);
        prism(pal.trim, rectPoly(px + ux * offsetU, py + uy * offsetU, ux, uy, 0.09, pD), pyTop, pyTop + 0.16, { botLid: true });
      }
    }
  }
};

// Traditional roof dormers (buhardillas) perched cleanly behind road-facing eaves
const buildRoadDormers = (part, roofBaseY, roofTopY) => {
  if (part.area < 55) return;
  for (const e of part.edges) {
    if (!e.isRoad || e.maxOccH >= part.top - 0.5 || e.len < 6.5) continue;
    const count = min(3, max(1, floor(e.len / 6.8)));
    const step = e.len / count;
    const inX = -e.nx, inY = -e.ny;
    for (let k = 0; k < count; k++) {
      const tc = (k + 0.5) * step;
      const dx = e.a[0] + e.ux * tc + inX * 1.45;
      const dy = e.a[1] + e.uy * tc + inY * 1.45;
      if (!pointInPoly(dx, dy, part.pts) || distToPolyEdges(dx, dy, part.pts) < 1.1) continue;
      const dPoly = rectPoly(dx, dy, e.ux, e.uy, 0.92, 0.85);
      const y0 = roofBaseY + 0.25, y1 = max(roofTopY + 0.35, roofBaseY + 1.85);
      prism(pal.mirador, dPoly, y0, y1, { roof: pal.roof });
      // Dormer front glass (+0.18m outward from dormer face)
      const fA = [dx - e.ux * 0.62 + e.nx * (0.85 + 0.18), dy - e.uy * 0.62 + e.ny * (0.85 + 0.18)];
      const fB = [dx + e.ux * 0.62 + e.nx * (0.85 + 0.18), dy + e.uy * 0.62 + e.ny * (0.85 + 0.18)];
      s.quad(pal.glass, at(fA[0], fA[1], y0 + 0.30), at(fB[0], fB[1], y0 + 0.30), at(fB[0], fB[1], y1 - 0.20), at(fA[0], fA[1], y1 - 0.20));
      // Tiny pitched terracotta dormer roof cap
      hipRoof(pal.roof, rectPoly(dx, dy, e.ux, e.uy, 1.08, 1.02), y1, y1 + 0.72, 0.18);
    }
  }
};

// Complete roofline builder for a part according to archetype & polygon convexity
const usesSlopedEaveFor = (part, style) => {
  const isStar = part.starM >= 1.35 && part.pts.length <= 20;
  // On complex multi-part buildings, keep minor non-road rear/interior sub-parts cleanly flat-capped
  if (parts.length >= 6 && part.roadSet.size === 0 && part.area < 120) return false;
  if (style === "ridge_brick") return part.top >= 23.0 || !isStar;
  if (style === "sloped_traditional") return !isStar;
  return false;
};

const buildRoof = (part, style) => {
  const top = part.top;
  const isStar = part.starM >= 1.35 && part.pts.length <= 20;
  const isMinorRearPart = parts.length >= 6 && part.roadSet.size === 0 && part.area < 120;
  const refEdge = part.edges.find((e) => e.isRoad && e.len >= 3.0) || part.edges[0];
  const ux = refEdge ? refEdge.ux : 1, uy = refEdge ? refEdge.uy : 0;

  if (isMinorRearPart) {
    if (style !== "university_modern") {
      // Base mass already capped at top; add a single chimney on larger rear wings
      if (part.area >= 45 && !heavyFootprint) {
        const ch = findInteriorPoints(part.pts, 1.5, 1, 5.0)[0];
        if (ch) addChimney(pal.chimney, pal.trim, ch.x, ch.y, top, ux, uy, 1.6);
      }
      return;
    }
  }

  if (style === "university_modern") {
    // Crisp flat terrace roof with perimeter parapet wall / roof railing + recessed ático + white pergola
    lid(pal.roof, part.pts, top);
    for (const e of part.edges) {
      if (e.minOccH >= top - 0.05 || e.len < (heavyFootprint ? 4.2 : 1.5)) continue;
      if (e.isRoad && e.airClear(0.30, top)) {
        // Sleek parapet wall + dark metal rooftop rail
        edgeBox(pal.trim, e, 0.0, e.len, top + 0.16, top + 0.92, 0.24, 0.0, { emitBack: true });
        edgeBox(pal.metal, e, 0.02, e.len - 0.02, top + 0.92, top + 1.08, 0.22, 0.06, { emitBack: true });
      } else if (e.airClear(0.28, top) && !isMinorRearPart) {
        edgeBox(pal.trim, e, 0.0, e.len, top + 0.10, top + 0.78, 0.22, 0.0, { emitBack: true });
      }
    }
    if (part.area >= 90 && !isMinorRearPart) {
      buildAticoAndPergola(part, top, { withPergola: true, pitchedCap: false });
    }
    if (!isMinorRearPart) {
      const chims = findInteriorPoints(part.pts, 1.8, 1, 7.0);
      for (const c of chims) addChimney(pal.chimney, pal.trim, c.x, c.y, top, ux, uy, 1.35, 1.05, 0.85);
    }
    return;
  }

  if (style === "ridge_brick") {
    if (top >= 23.0 || !isStar) {
      // Iconic General Dávila stepped ático + overhanging terracotta eave skirt + brick chimneys!
      const rise = 1.45;
      slopedEaveRoof(pal.roof, pal.soffit, part, top, top + rise, 0.44);
      if (part.area >= 110 && !heavyFootprint) {
        buildAticoAndPergola(part, top + rise, { withPergola: r2 > 0.55, pitchedCap: true });
      } else if (part.area >= 150) {
        buildAticoAndPergola(part, top + rise, { withPergola: false, pitchedCap: true });
      }
      const chims = findInteriorPoints(part.pts, 1.7, heavyFootprint ? 1 : 2, 7.5);
      for (const c of chims) addChimney(pal.chimney, pal.trim, c.x, c.y, top + rise, ux, uy, 2.0);
    } else {
      // True terracotta hip roof with overhanging eave band + brick chimneys
      lid(pal.roof, part.pts, top);
      const rise = min(3.3, max(2.2, part.starM * 0.42));
      hipRoof(pal.roof, part.pts, top + 0.05, top + rise, 0.46);
      const chims = findInteriorPoints(part.pts, 1.6, 2, 6.0);
      for (const c of chims) addChimney(pal.chimney, pal.trim, c.x, c.y, top + rise * 0.72, ux, uy, 1.9);
    }
    return;
  }

  // sloped_traditional: warm terracotta overhanging roof + buhardilla dormers + brick chimneys
  if (isStar) {
    lid(pal.roof, part.pts, top);
    const rise = min(3.4, max(2.3, part.starM * 0.46));
    hipRoof(pal.roof, part.pts, top + 0.05, top + rise, 0.42);
    if (!heavyFootprint) buildRoadDormers(part, top + 0.15, top + rise * 0.55);
    const chims = findInteriorPoints(part.pts, 1.5, 2, 5.5);
    for (const c of chims) addChimney(pal.chimney, pal.trim, c.x, c.y, top + rise * 0.72, ux, uy, 1.95);
  } else {
    const rise = 1.55;
    slopedEaveRoof(pal.roof, pal.soffit, part, top, top + rise, 0.48);
    if (!heavyFootprint) buildRoadDormers(part, top + 0.25, top + rise);
    if (part.area >= 120 && top >= 17.0) {
      buildAticoAndPergola(part, top + rise, { withPergola: false, pitchedCap: true });
    }
    const chims = findInteriorPoints(part.pts, 1.6, heavyFootprint ? 1 : 2, 7.0);
    for (const c of chims) addChimney(pal.chimney, pal.trim, c.x, c.y, top + rise, ux, uy, 1.95);
  }
};

// ============================================================================
// CORNER ARTICULATION (m.corner === true — 11 showcase ridge/slope corners!)
// ============================================================================
const findCornerSpot = () => {
  let best = null;
  for (const part of parts) {
    const n = part.edges.length;
    for (let i = 0; i < n; i++) {
      const ePrev = part.edges[(i - 1 + n) % n];
      const eNext = part.edges[i];
      if (!ePrev.isRoad && !eNext.isRoad) continue;
      if (ePrev.maxOccH >= part.top - 1.0 && eNext.maxOccH >= part.top - 1.0) continue;
      const crossTurn = ePrev.ux * eNext.uy - ePrev.uy * eNext.ux;
      if (crossTurn < 0.25) continue; // Only convex exterior corners
      const bothRoad = ePrev.isRoad && eNext.isRoad;
      const score = (bothRoad ? 100 : 0) + part.top * 2.0 + min(ePrev.len, eNext.len) * 1.5 + crossTurn * 15;
      // Compute inward bisector strictly into the part
      const bx = -(ePrev.nx + eNext.nx), by = -(ePrev.ny + eNext.ny);
      const bl = hypot(bx, by);
      if (bl < 0.1) continue;
      const inX = bx / bl, inY = by / bl;
      const v = part.pts[i];
      // Verify corner support inside polygon
      const rad = min(2.6, max(1.65, min(ePrev.len, eNext.len) * 0.24));
      const cx = v[0] + inX * (rad * 0.72), cy = v[1] + inY * (rad * 0.72);
      if (!pointInPoly(cx, cy, part.pts)) continue;
      if (!best || score > best.score) {
        best = { score, part, v, cx, cy, rad, inX, inY, ux: eNext.ux, uy: eNext.uy };
      }
    }
  }
  // Fallback to deepest interior point of tallest road-facing part
  if (!best) {
    const rp = parts.filter((p) => p.edges.some((e) => e.isRoad)).sort((a, b) => b.top - a.top)[0] || parts[0];
    const ip = findInteriorPoints(rp.pts, 2.0, 1, 5.0)[0];
    if (ip) best = { part: rp, cx: ip.x, cy: ip.y, rad: min(2.4, ip.clear * 0.7), ux: 1, uy: 0 };
  }
  return best;
};

const buildCornerCrown = (style) => {
  const spot = findCornerSpot();
  if (!spot) return;
  const { part, cx, cy, rad, ux, uy } = spot;
  const top = part.top;
  const roofOff = style === "university_modern" ? 0.15 : 1.35;

  if (style === "university_modern") {
    // Stepped cantilevered corner crown pavilion + wrap-around panoramic glazing & concrete canopy
    const bw = rad * 1.15;
    const crownPoly = rectPoly(cx, cy, ux, uy, bw, bw);
    const y0 = top - 0.1, y1 = top + 2.85;
    prism(pal.trim, crownPoly, y0, y1, { roof: pal.roof });
    const cCCW = polyArea(crownPoly) < 0 ? [...crownPoly].reverse() : crownPoly;
    for (let i = 0; i < 4; i++) {
      const a = cCCW[i], b = cCCW[(i + 1) % 4];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy);
      const e = { a, b, ux: dx / len, uy: dy / len, nx: dy / len, ny: -dx / len, len };
      edgeQuad(pal.glass, e, 0.28, len - 0.28, top + 0.45, y1 - 0.42, 0.18);
    }
    // Bold cantilevered white roof canopy over corner crown
    prism(pal.trim, rectPoly(cx, cy, ux, uy, bw + 0.55, bw + 0.55), y1 - 0.22, y1 + 0.18, { roof: pal.trim, botLid: true });
    return;
  }

  if (style === "ridge_brick") {
    // Articulated octagonal glazed corner mirador turret + stepped drum & conical zinc/tile cap!
    const rDrum = min(2.45, max(1.75, rad * 0.95));
    const yTurret0 = max(4.2, top - 6.5);
    const yTurret1 = top + roofOff + 2.6;
    turned(pal.mirador, cx, cy, [[yTurret0, rDrum], [yTurret1, rDrum]], 8, { turn: PI / 8 });
    // Molded cornice collar ring
    turned(pal.trim, cx, cy, [[yTurret1 - 0.25, rDrum + 0.22], [yTurret1 + 0.15, rDrum + 0.26]], 8, { turn: PI / 8 });
    // Glazed strip windows on turret crown (strictly +0.18m proud of octagonal facets)
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * 2 * PI + PI / 8, a1 = ((k + 1) / 8) * 2 * PI + PI / 8;
      const p0 = [cx + rDrum * cos(a0), cy + rDrum * sin(a0)];
      const p1 = [cx + rDrum * cos(a1), cy + rDrum * sin(a1)];
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = hypot(dx, dy);
      const e = { a: p0, b: p1, ux: dx / len, uy: dy / len, nx: dy / len, ny: -dx / len, len };
      edgeQuad(pal.glass, e, 0.20, len - 0.20, top + roofOff + 0.25, yTurret1 - 0.45, 0.18);
    }
    // Conical roof spire + metal finial
    turned(pal.roof, cx, cy, [[yTurret1 + 0.12, rDrum + 0.28], [yTurret1 + 2.15, rDrum * 0.35], [yTurret1 + 2.85, 0.16]], 8, { turn: PI / 8 });
    turned(pal.metal, cx, cy, [[yTurret1 + 2.80, 0.12], [yTurret1 + 3.85, 0.03]], 6);
    return;
  }

  // sloped_traditional: Classic Cantabrian corner torreón with stone walls, windows & steep terracotta spire!
  const rT = min(2.35, max(1.65, rad * 0.92));
  const y0 = top - 0.5, y1 = top + roofOff + 2.95;
  turned(pal.wall, cx, cy, [[y0, rT], [y1, rT * 0.96]], 8, { turn: PI / 8 });
  turned(pal.trim, cx, cy, [[y1 - 0.28, rT + 0.24], [y1 + 0.14, rT + 0.28]], 8, { turn: PI / 8 });
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * 2 * PI + PI / 8, a1 = ((k + 1) / 8) * 2 * PI + PI / 8;
    const p0 = [cx + rT * cos(a0), cy + rT * sin(a0)];
    const p1 = [cx + rT * cos(a1), cy + rT * sin(a1)];
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = hypot(dx, dy);
    const e = { a: p0, b: p1, ux: dx / len, uy: dy / len, nx: dy / len, ny: -dx / len, len };
    edgeQuad(pal.glass, e, 0.22, len - 0.22, top + roofOff + 0.35, y1 - 0.45, 0.18);
  }
  turned(pal.roof, cx, cy, [[y1 + 0.12, rT + 0.32], [y1 + 2.55, 0.22], [y1 + 3.25, 0.05]], 8, { turn: PI / 8 });
};

// ============================================================================
// BESPOKE CIVIC / INSTITUTIONAL LANDMARKS ON PASEO DE ALTAMIRA (4 BUILDINGS)
// ============================================================================
const buildCivicLandmark = () => {
  if (archetype === "civic_observatory") {
    // davila_09: Centro Cívico Meteorológico (Paseo de Altamira, corner, 11m)
    const wall = "stone #e6dcc8", plinth = "ashlar #9e9688", trim = "stone #f4efe4", roof = "roof #9e5038";
    const glass = "glass #365268", metal = "metal #2d343c";
    for (const part of parts) {
      const top = part.top, plinthH = 3.5;
      buildBaseMass(part, plinth, wall, roof, plinthH, { capAtTop: false });
      for (const e of part.edges) {
        if (e.minOccH >= top - 0.05) continue;
        const clear = e.airClear(0.45, 0);
        if (clear && e.len >= 2.2) {
          edgeBox(trim, e, 0.02, e.len - 0.02, plinthH - 0.16, plinthH + 0.18, 0.32);
          edgeBox(trim, e, 0.02, e.len - 0.02, top - 0.38, top + 0.10, 0.40);
        }
        if (e.len >= 2.8) {
          const count = max(1, floor((e.len - 0.8) / 2.7));
          const step = (e.len - 0.8) / count;
          for (let k = 0; k < count; k++) {
            const tc = 0.4 + (k + 0.5) * step;
            const ww = min(step * 0.54, 1.45);
            // Ground & upper civic windows with stone surrounds
            buildFramedWindow(e, tc, ww, 1.0, 2.85, { glassMat: glass, sillMat: trim, lintelMat: trim, clearDetail: clear });
            buildFramedWindow(e, tc, ww, 4.4, 6.45, { glassMat: glass, sillMat: trim, lintelMat: trim, clearDetail: clear });
            buildFramedWindow(e, tc, ww, 7.6, 9.55, { glassMat: glass, sillMat: trim, lintelMat: trim, clearDetail: clear });
          }
        }
      }
      slopedEaveRoof(roof, "wood #593e2e", part, top, top + 1.55, 0.46);
    }
    // Signature cylindrical meteorological observatory dome on the corner!
    const spot = findCornerSpot();
    if (spot) {
      const { cx, cy, part } = spot, top = part.top;
      turned(trim, cx, cy, [[top + 1.2, 2.65], [top + 4.3, 2.55]], 16);
      turned("concrete #f7f6f2", cx, cy, [[top + 4.25, 2.78], [top + 4.60, 2.82]], 16);
      turned("paint #f5f4ef", cx, cy, [
        [top + 4.60, 2.55], [top + 5.55, 2.38], [top + 6.45, 1.85], [top + 7.05, 0.95], [top + 7.30, 0.12]
      ], 16);
      turned(metal, cx, cy, [[top + 7.25, 0.10], [top + 8.35, 0.03]], 8);
    }
    return;
  }

  if (archetype === "civic_mayores") {
    // davila_10: Centro de Mayores de General Dávila (Paseo de Altamira, 7.5m, 2 parts)
    const wall = "brick #c2805b", plinth = "ashlar #9e978b", trim = "stone #f2ece0", roof = "roof #a05238";
    const glass = "glass #3a5970", metal = "metal #303740", awning = "paint #2d5646";
    for (const part of parts) {
      const top = part.top, plinthH = 3.2;
      buildBaseMass(part, plinth, wall, roof, plinthH, { capAtTop: part.starM >= 1.3 });
      for (const e of part.edges) {
        if (e.minOccH >= top - 0.05) continue;
        const clear = e.airClear(0.45, 0);
        if (clear && e.len >= 2.2) {
          edgeBox(trim, e, 0.02, e.len - 0.02, plinthH - 0.16, plinthH + 0.18, 0.34);
          edgeBox(trim, e, 0.0, e.len, top - 0.34, top + 0.14, 0.48);
        }
        if (e.isRoad && e.maxOccH < 0.5 && e.len >= 4.0) {
          const count = max(2, floor((e.len - 1.2) / 3.1));
          const step = (e.len - 1.2) / count;
          // Stone pilasters along road frontage
          if (clear) {
            for (let k = 0; k <= count; k++) {
              const cx = 0.6 + k * step;
              edgeBox(plinth, e, cx - 0.24, cx + 0.24, sk, plinthH - 0.05, 0.26);
              edgeBox(trim, e, cx - 0.20, cx + 0.20, plinthH + 0.18, top - 0.34, 0.22);
            }
          }
          for (let k = 0; k < count; k++) {
            const tc = 0.6 + (k + 0.5) * step;
            const ww = min(step * 0.68, 2.15);
            buildFramedWindow(e, tc, ww, 0.60, 2.75, { glassMat: glass, sillMat: plinth, lintelMat: metal, clearDetail: clear });
            buildFramedWindow(e, tc, ww, 4.10, 6.20, { glassMat: glass, sillMat: trim, lintelMat: trim, clearDetail: clear });
          }
          // Welcoming civic entrance canopy + flanking awnings on main Paseo de Altamira front
          if (e.len >= 12.0 && e.airClear(1.15, 0)) {
            const c0 = e.len * 0.34, c1 = e.len * 0.66;
            edgeBox(metal, e, c0, c1, 2.98, 3.24, 1.08);
            edgeBox(trim, e, c0 - 0.08, c1 + 0.08, 3.24, 3.42, 1.15);
            edgeBox(metal, e, c0 + 0.18, c0 + 0.36, sk, 2.98, 1.02, 0.84, { emitBack: true });
            edgeBox(metal, e, c1 - 0.36, c1 - 0.18, sk, 2.98, 1.02, 0.84, { emitBack: true });
            edgeAwning(awning, e, 0.8, c0 - 0.4, 3.25, 2.80, 2.60, 0.86);
            edgeAwning(awning, e, c1 + 0.4, e.len - 0.8, 3.25, 2.80, 2.60, 0.86);
          }
        } else if (e.len >= 3.5) {
          const count = max(1, floor((e.len - 1.2) / 3.4));
          const step = (e.len - 1.2) / count;
          for (let k = 0; k < count; k++) {
            const tc = 0.6 + (k + 0.5) * step;
            if (e.maxOccH < 0.5) buildFramedWindow(e, tc, 1.55, 0.85, 2.70, { glassMat: glass, sillMat: trim, lintelMat: trim, clearDetail: clear });
            buildFramedWindow(e, tc, 1.65, 4.15, 6.15, { glassMat: glass, sillMat: trim, lintelMat: trim, clearDetail: clear });
          }
        }
      }
      if (part.starM >= 1.3) {
        hipRoof(roof, part.pts, top + 0.08, top + 2.45, 0.48);
        const sky = shrink(part.pts, 0.36);
        prism("glass #6b91a8", sky, top + 2.25, top + 3.15, { roof: metal });
        const ch = findInteriorPoints(part.pts, 1.6, 1, 5.0)[0];
        if (ch) addChimney("brick #9b553b", trim, ch.x, ch.y, top + 2.1, 1, 0, 1.7);
      } else {
        slopedEaveRoof(roof, "wood #5b4030", part, top, top + 1.45, 0.48);
      }
    }
    return;
  }

  if (archetype === "civic_salesport") {
    // davila_32: Salesport (Paseo de Altamira, corner, 11m, 2 parts — articulated modern sports pavilion)
    const wall = "wall #f0ece2", accent = "brick #b56548", plinth = "ashlar #8f8b84", trim = "concrete #f6f4ee";
    const metal = "metal #38404a", roof = "roof #4a525c", glass = "glass #436780", canopy = "paint #2a4360";
    for (const part of parts) {
      const top = part.top, plinthH = 3.4;
      buildBaseMass(part, plinth, wall, roof, plinthH, { capAtTop: true });
      for (const e of part.edges) {
        if (e.minOccH >= top - 0.05) continue;
        const clear = e.airClear(0.50, 0);
        if (clear && e.len >= 3.0) {
          edgeBox(accent, e, 0.02, e.len - 0.02, plinthH - 0.16, plinthH + 0.28, 0.30);
          edgeBox(metal, e, 0.0, e.len, top - 0.48, top + 0.24, 0.50);
          edgeBox(trim, e, 0.02, e.len - 0.02, top + 0.24, top + 0.86, 0.22, 0.0, { emitBack: true });
        }
        if (e.isRoad && e.len >= 6.0) {
          // Articulated double-height sports-hall glazing bays + bold brick piers + portico entrance
          const count = max(4, floor((e.len - 1.4) / 3.1));
          const step = (e.len - 1.4) / count;
          if (clear) {
            for (let k = 0; k <= count; k++) {
              const cx = 0.7 + k * step;
              edgeBox(plinth, e, cx - 0.26, cx + 0.26, sk, plinthH, 0.28);
              edgeBox(accent, e, cx - 0.24, cx + 0.24, plinthH, top - 0.48, 0.28);
            }
          }
          for (let k = 0; k < count; k++) {
            const tc = 0.7 + (k + 0.5) * step;
            const ww = min(step * 0.68, 2.2);
            if (e.maxOccH < 0.5) {
              buildFramedWindow(e, tc, ww, 0.55, 2.95, { glassMat: glass, sillMat: plinth, lintelMat: metal, clearDetail: clear });
            }
            buildFramedWindow(e, tc, ww, 4.25, top - 1.05, { glassMat: glass, sillMat: trim, lintelMat: metal, clearDetail: clear });
            if (clear) edgeBox(metal, e, tc - ww / 2, tc + ww / 2, 6.75, 6.95, 0.23, 0.16);
          }
          // Prominent Salesport overhanging steel & navy entrance portico with columns
          if (e.maxOccH < 0.5 && e.airClear(1.3, 0)) {
            const c0 = e.len * 0.16, c1 = e.len * 0.84;
            edgeBox(metal, e, c0, c1, 3.05, 3.36, 1.18);
            edgeBox(canopy, e, c0 - 0.08, c1 + 0.08, 3.36, 3.58, 1.24);
            for (const f of [0.05, 0.35, 0.65, 0.95]) {
              const tx = mix(c0, c1, f);
              edgeBox(metal, e, tx - 0.12, tx + 0.12, sk, 3.05, 1.10, 0.88, { emitBack: true });
            }
          }
        } else if (e.len >= 5.0) {
          // Rhythmic structural brick ribs & athletic hall daylight bays on side/rear walls
          const startY = max(plinthH + 0.4, e.maxOccH + 0.6);
          const count = max(2, floor((e.len - 2.0) / 4.2));
          const step = (e.len - 2.0) / count;
          for (let k = 0; k <= count; k++) {
            const cx = 1.0 + k * step;
            if (clear) edgeBox(accent, e, cx - 0.22, cx + 0.22, max(plinthH, e.maxOccH), top - 0.48, 0.25);
          }
          if (top - startY >= 2.2) {
            for (let k = 0; k < count; k++) {
              const tc = 1.0 + (k + 0.5) * step;
              const ww = min(step * 0.65, 2.5);
              buildFramedWindow(e, tc, ww, top - 2.65, top - 0.90, { glassMat: glass, sillMat: trim, lintelMat: metal, clearDetail: clear });
            }
          }
        }
      }
      // Rooftop athletic skylight monitors (sawtooth daylight louvers)
      const refE = part.edges.reduce((a, b) => (b.len > a.len ? b : a), part.edges[0]);
      const spots = findInteriorPoints(part.pts, 3.0, 2, 7.5);
      for (const sp of spots) {
        const mon = rectPoly(sp.x, sp.y, refE.ux, refE.uy, min(4.5, sp.clear * 0.6), 1.8);
        prism(metal, mon, top, top + 1.35, { roof });
        hipRoof("glass #6b90a6", mon, top + 1.35, top + 2.25, 0.35);
      }
    }
    return;
  }

  // davila_37: Comunidad de los Hermanos de La Salle (Paseo de Altamira, 11m, 30m road front)
  const wall = "stone #dfd0b6", plinth = "ashlar #9e9688", trim = "stone #f4eee1", quoin = "ashlar #c8b696";
  const roof = "roof #a05036", glass = "glass #365064", wood = "wood #553726";
  for (const part of parts) {
    const top = part.top, plinthH = 3.6;
    buildBaseMass(part, plinth, wall, roof, plinthH, { capAtTop: false });
    for (const e of part.edges) {
      if (e.minOccH >= top - 0.05) continue;
      const clear = e.airClear(0.45, 0);
      if (clear && e.len >= 2.5) {
        edgeBox(trim, e, 0.02, e.len - 0.02, plinthH - 0.18, plinthH + 0.18, 0.34);
        edgeBox(trim, e, 0.02, e.len - 0.02, top - 0.42, top + 0.10, 0.42);
        // Corner quoins
        for (let y = plinthH + 0.4; y + 0.7 <= top - 0.5; y += 1.4) {
          edgeBox(quoin, e, 0.04, 0.54, y, y + 0.60, 0.24);
          edgeBox(quoin, e, e.len - 0.54, e.len - 0.04, y, y + 0.60, 0.24);
        }
      }
      if (e.len >= 3.2) {
        const count = max(1, floor((e.len - 1.6) / 3.1));
        const step = (e.len - 1.6) / count;
        const centerK = e.isRoad && count >= 5 ? floor(count / 2) : -1;
        for (let k = 0; k < count; k++) {
          const tc = 0.8 + (k + 0.5) * step;
          if (k === centerK && e.maxOccH < 0.5) {
            // Formal pedimented sandstone entrance portal
            if (clear) {
              edgeBox(trim, e, tc - 1.45, tc - 1.10, 0, 3.65, 0.34);
              edgeBox(trim, e, tc + 1.10, tc + 1.45, 0, 3.65, 0.34);
              edgeBox(trim, e, tc - 1.65, tc + 1.65, 3.55, 4.10, 0.42);
            }
            edgeQuad(wood, e, tc - 1.05, tc + 1.05, 0.05, 2.55, 0.18);
            edgeQuad(glass, e, tc - 1.05, tc + 1.05, 2.65, 3.45, 0.18);
          } else if (e.maxOccH < 0.5) {
            buildFramedWindow(e, tc, 1.38, 1.0, 2.85, { glassMat: glass, sillMat: trim, lintelMat: trim, clearDetail: clear });
          }
          buildFramedWindow(e, tc, 1.42, 4.45, 6.45, { glassMat: glass, sillMat: trim, lintelMat: trim, clearDetail: clear });
          buildFramedWindow(e, tc, 1.42, 7.60, 9.55, { glassMat: glass, sillMat: trim, lintelMat: trim, clearDetail: clear });
        }
      }
    }
    slopedEaveRoof(roof, "wood #583d2c", part, top, top + 1.65, 0.48);
    // Central institutional roof lantern + flanking brick chimneys
    const ptsIn = findInteriorPoints(part.pts, 2.5, 3, 6.0);
    const refE = part.edges.find((e) => e.isRoad) || part.edges[0];
    if (ptsIn[0]) {
      const { x, y } = ptsIn[0];
      const lp = rectPoly(x, y, refE.ux, refE.uy, 2.4, 1.6);
      prism(trim, lp, top + 1.45, top + 3.15, { roof });
      hipRoof(roof, rectPoly(x, y, refE.ux, refE.uy, 2.65, 1.85), top + 3.15, top + 4.35, 0.28);
    }
    for (let i = 1; i < ptsIn.length; i++) {
      addChimney("brick #9b523a", trim, ptsIn[i].x, ptsIn[i].y, top + 1.55, refE.ux, refE.uy, 1.8);
    }
  }
};

// ============================================================================
// MAIN GENERATION PIPELINE
// ============================================================================
if (archetype.startsWith("civic_")) {
  buildCivicLandmark();
} else {
  const plinthH = archetype === "university_modern" ? 3.8 : 3.95;

  for (const part of parts) {
    // Base massing (stone plinth from m.skirt up to plinthH + main facade body to top)
    // Skip top flat lid when slopedEaveRoof will emit its own upper terracotta lid at top + rise
    const usesSlopedEave = usesSlopedEaveFor(part, archetype);

    buildBaseMass(part, pal.plinth, pal.wall, pal.roof, plinthH, { capAtTop: !usesSlopedEave });

    // Facade articulation per edge
    for (const e of part.edges) {
      if (e.minOccH >= part.top - 0.05) continue;
      if (e.isRoad) {
        buildRoadGroundFloor(part, e, plinthH, archetype);
        if (archetype === "ridge_brick") detailRoadRidgeBrick(part, e, plinthH);
        else if (archetype === "university_modern") detailRoadUniversityModern(part, e, plinthH);
        else detailRoadSlopedTrad(part, e, plinthH);
      } else {
        detailNonRoadEdge(part, e, plinthH);
      }
    }

    // Authentic roofline (hipped terracotta, overhanging eaves + dormers, or stepped ático + white pergola)
    buildRoof(part, archetype);
  }

  // Corner showcase articulation for all m.corner === true buildings
  if (m.corner) {
    buildCornerCrown(archetype);
  }
}

writeFileSync(file, glb(s));
