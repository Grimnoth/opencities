// 27 sculpted Santander landmarks — Sports Pavilions, Coastal Heritage Fortifications,
// Marine Science Center, Historic Water Reservoirs & Maritime Infrastructure:
//   node site/scripts/art/santander-gems-sports-coastal.mjs <key> <out.glb>
// Footprints, LiDAR skirts & road-facing metadata from santander-gems-sports-coastal.json.
// Calm Cantabrian OpenCities graphic language, zero z-fighting (>= +0.18 m), "surface #hex" only.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil, atan2 } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-gems-sports-coastal.json", import.meta.url), "utf8"));
const [, , which, outFile] = process.argv;

if (!which || !MAP[which] || !outFile) {
  console.error("Usage: node site/scripts/art/santander-gems-sports-coastal.mjs <key> <out.glb>");
  process.exit(1);
}

const s = shape();
// OpenCities local coordinates: east (+x), up (+y), south (+z = -north)
const at = (e, n, y) => [e, y, -n];

// ---------- Palette (OpenCities "surface #hex" ONLY) ----------
const P = {
  // Stone & ashlar
  ashlar: "ashlar #9d9484",
  ashlarDark: "ashlar #7c7568",
  ashlarWarm: "ashlar #b5a790",
  ashlarMoss: "ashlar #8a8775",
  stoneLight: "stone #dcd4c4",
  stoneCream: "stone #e5dfd2",
  sandstone: "stone #d4c1a0",
  granite: "stone #73706a",
  graniteLight: "stone #97938b",
  // Concrete
  conc: "concrete #c8cac6",
  concLight: "concrete #dedcd6",
  concWarm: "concrete #d5cfc3",
  concDark: "concrete #989a97",
  // Brick & plaster
  brick: "brick #a66248",
  brickWarm: "brick #b87452",
  brickDark: "brick #844c38",
  plasterWhite: "plaster #f1efe9",
  plasterCream: "plaster #eae3d5",
  // Metal & zinc
  zinc: "metal #c8d0d8",
  zincMid: "metal #8b959f",
  zincDark: "metal #5e6770",
  steel: "metal #3d454e",
  steelLight: "metal #aeb6be",
  whiteSteel: "metal #e8ecef",
  iron: "metal #2d3238",
  bronze: "metal #6e5945",
  // Roofs
  slate: "slate #3f4650",
  tile: "tile #a85a3d",
  tileDark: "tile #8c4830",
  // Timber (dull matte wood)
  timber: "wood #9e7348",
  timberDark: "wood #63442a",
  cedar: "wood #b28250",
  // Turf & water
  turf: "wood #5d7c52",
  turfMoss: "wood #677d56",
  water: "paint #2c7f8c",
  waterDeep: "paint #1f5f6d",
  waterRim: "paint #4ba3af",
  // Glass & accents
  glass: "glass #385366",
  glassLobby: "glass #293e4e",
  glassCler: "glass #5e8499",
  glassAqua: "glass #3c7d8f",
  glassDark: "glass #212a33",
  louver: "metal #313840",
  rescueOrange: "paint #d65b22",
  futboxGreen: "paint #2b8a57",
  aquaTeal: "paint #2e6e82",
  lamp: "lamp #fff2cc",
};

// ---------- 2D Polygon, Decomposition & Safety Helpers ----------

const area2D = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
};

const ccw = (pts) => (area2D(pts) < 0 ? [...pts].reverse() : [...pts]);

const dedupeRing = (pts) => {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (!out.length || hypot(p[0] - out.at(-1)[0], p[1] - out.at(-1)[1]) > 0.04) out.push([p[0], p[1]]);
  }
  while (out.length > 2 && hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) < 0.04) out.pop();
  return out;
};

// Detect and decompose pinched/hole-stitched polygons (like sports_coastal_24 p4 and sports_coastal_25 p4)
// Returns array of { outer, holes } simple shapes + mapped edge indices
const decomposePart = (part) => {
  const rawPts = part.pts.map(([x, y]) => [x, y]);
  const roadSet = new Set(part.roadEdges ?? []);
  const n = rawPts.length;
  const keyOf = (p) => `${Math.round(p[0] * 20)},${Math.round(p[1] * 20)}`;

  // Check for duplicate vertices (slit-connected hole or figure-8 pinch)
  const seen = new Map();
  let hasDup = false;
  for (let i = 0; i < n; i++) {
    const k = keyOf(rawPts[i]);
    if (seen.has(k)) { hasDup = true; break; }
    seen.set(k, i);
  }

  if (!hasDup) {
    let pts = rawPts;
    let rSet = roadSet;
    if (area2D(pts) < 0) {
      pts = [...pts].reverse();
      const mapped = new Set();
      for (const idx of roadSet) mapped.add((pts.length - 2 - idx + pts.length) % pts.length);
      rSet = mapped;
    }
    const clean = [], cleanRoad = new Set();
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (hypot(b[0] - a[0], b[1] - a[1]) < 0.05) continue;
      if (rSet.has(i)) cleanRoad.add(clean.length);
      clean.push(a);
    }
    return clean.length >= 3 ? [{ outer: clean, holes: [], roadSet: cleanRoad }] : [];
  }

  // Known clean split for slit-stitched holes / figure-8 polygons: extract simple sub-cycles via stack
  const stack = [];
  const cycles = [];
  for (let i = 0; i < n; i++) {
    const k = keyOf(rawPts[i]);
    const prevIdx = stack.findIndex((item) => item.k === k);
    if (prevIdx >= 0) {
      const sub = stack.slice(prevIdx).map((item) => item.p);
      stack.length = prevIdx;
      const d = dedupeRing(sub);
      if (d.length >= 3 && abs(area2D(d)) > 1.0) cycles.push(d);
    }
    stack.push({ p: rawPts[i], k });
  }
  const rem = dedupeRing(stack.map((item) => item.p));
  if (rem.length >= 3 && abs(area2D(rem)) > 1.0) cycles.push(rem);

  if (!cycles.length) return [];

  // Classify cycles: if a smaller cycle is strictly inside a larger cycle, treat it as a hole!
  const sorted = cycles.map((c) => ({ pts: c, a: abs(area2D(c)) })).sort((x, y) => y.a - x.a);
  const shapes = [];
  for (const c of sorted) {
    const sample = c.pts[0];
    const mid = [(c.pts[0][0] + c.pts[1][0]) / 2, (c.pts[0][1] + c.pts[1][1]) / 2];
    let host = null;
    for (const sh of shapes) {
      if (pointInPoly(mid, sh.outer) || (pointInPoly(sample, sh.outer) && !onPolyBoundary(mid, sh.outer))) {
        host = sh;
        break;
      }
    }
    if (host) {
      // Opposite winding for hole
      host.holes.push(area2D(c.pts) > 0 ? [...c.pts].reverse() : [...c.pts]);
    } else {
      shapes.push({ outer: ccw(c.pts), holes: [], roadSet: new Set() });
    }
  }
  // Remap road edges by segment match
  for (const idx of roadSet) {
    const a = rawPts[idx], b = rawPts[(idx + 1) % n];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    for (const sh of shapes) {
      for (let i = 0; i < sh.outer.length; i++) {
        const p = sh.outer[i], q = sh.outer[(i + 1) % sh.outer.length];
        if (distToSeg(mx, my, p[0], p[1], q[0], q[1]) < 0.25) sh.roadSet.add(i);
      }
    }
  }
  return shapes;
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

const onPolyBoundary = (pt, poly, eps = 0.2) => distToPolyEdges(pt[0], pt[1], poly) < eps;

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

const bbox = (pts) => {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
};

const pointInShape = (pt, sh) => {
  if (!pointInPoly(pt, sh.outer)) return false;
  for (const h of sh.holes) if (pointInPoly(pt, h)) return false;
  return true;
};

const distToShapeEdges = (px, py, sh) => {
  let best = distToPolyEdges(px, py, sh.outer);
  for (const h of sh.holes) best = min(best, distToPolyEdges(px, py, h));
  return best;
};

// Pole of inaccessibility for safe placement of rooftop lanterns, valve houses, chimneys & skylights
const findPole = (sh) => {
  const b = bbox(sh.outer);
  let bestX = b.cx, bestY = b.cy, bestD = -1;
  const cx = sh.outer.reduce((t, p) => t + p[0], 0) / sh.outer.length;
  const cy = sh.outer.reduce((t, p) => t + p[1], 0) / sh.outer.length;
  if (pointInShape([cx, cy], sh)) { bestX = cx; bestY = cy; bestD = distToShapeEdges(cx, cy, sh); }
  const steps = 14;
  for (let ix = 0; ix <= steps; ix++) {
    for (let iy = 0; iy <= steps; iy++) {
      const x = b.minX + (max(0.5, b.w) * (ix + 0.5)) / (steps + 1);
      const y = b.minY + (max(0.5, b.h) * (iy + 0.5)) / (steps + 1);
      if (!pointInShape([x, y], sh)) continue;
      const d = distToShapeEdges(x, y, sh);
      if (d > bestD) { bestD = d; bestX = x; bestY = y; }
    }
  }
  let step = max(b.w, b.h) / (steps + 1);
  for (let iter = 0; iter < 5; iter++) {
    step *= 0.5;
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nx = bestX + ox * step, ny = bestY + oy * step;
      if (!pointInShape([nx, ny], sh)) continue;
      const d = distToShapeEdges(nx, ny, sh);
      if (d > bestD) { bestD = d; bestX = nx; bestY = ny; }
    }
  }
  return { x: bestX, y: bestY, r: max(0, bestD) };
};

// Dominant edge angle (OBB principal direction) returning major/minor extents in rotated frame
const principalFrame = (pts) => {
  const bins = new Map();
  let bestSum = 0, bestAng = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const len = hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.8) continue;
    let ang = atan2(b[1] - a[1], b[0] - a[0]);
    while (ang < 0) ang += PI;
    while (ang >= PI) ang -= PI;
    const k = Math.round((ang * 180) / PI / 4);
    const cur = bins.get(k) ?? { sum: 0, sx: 0, sy: 0 };
    cur.sum += len;
    cur.sx += cos(ang * 2) * len;
    cur.sy += sin(ang * 2) * len;
    bins.set(k, cur);
    if (cur.sum > bestSum) { bestSum = cur.sum; bestAng = atan2(cur.sy, cur.sx) / 2; }
  }
  let ca = cos(bestAng), sa = sin(bestAng);
  const proj = (ang) => {
    const c = cos(ang), sn = sin(ang);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, y] of pts) {
      const u = x * c + y * sn, v = -x * sn + y * c;
      if (u < u0) u0 = u; if (u > u1) u1 = u;
      if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    return { ang, u0, u1, v0, v1, lenU: u1 - u0, lenV: v1 - v0 };
  };
  const f = proj(bestAng);
  return f.lenV > f.lenU ? proj(bestAng + PI / 2) : f;
};

const boxFitsInShape = (cx, cy, hu, hv, ang, sh, margin = 0.25) => {
  if (!pointInShape([cx, cy], sh)) return false;
  const ca = cos(ang), sa = sin(ang);
  const corners = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([u, v]) => [cx + u * ca - v * sa, cy + u * sa + v * ca]);
  for (let i = 0; i < 4; i++) {
    const p = corners[i], q = corners[(i + 1) % 4];
    if (!pointInShape(p, sh) || distToShapeEdges(p[0], p[1], sh) < margin) return false;
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (!pointInShape(mid, sh) || distToShapeEdges(mid[0], mid[1], sh) < margin * 0.7) return false;
  }
  return true;
};

// Check if a convex quad is nearly rectangular (safe for full barrel vaults / ridge roofs)
const isRectLike = (pts) => {
  if (pts.length !== 4) return false;
  const f = principalFrame(pts);
  const polyArea = abs(area2D(pts));
  return f.lenU > 3 && f.lenV > 3 && polyArea / (f.lenU * f.lenV) > 0.88;
};

// ---------- Prepare all parts with internal shared-seam culling ----------
const buildEdges = (partsList) => {
  // Collect all exterior edges across parts for shared-seam culling
  const allSegs = [];
  for (let pi = 0; pi < partsList.length; pi++) {
    const p = partsList[pi];
    for (let si = 0; si < p.shapes.length; si++) {
      const sh = p.shapes[si];
      for (let i = 0; i < sh.outer.length; i++) {
        const a = sh.outer[i], b = sh.outer[(i + 1) % sh.outer.length];
        allSegs.push({ pi, top: p.top, a, b, len: hypot(b[0] - a[0], b[1] - a[1]) });
      }
    }
  }
  for (let pi = 0; pi < partsList.length; pi++) {
    const p = partsList[pi];
    p.edges = [];
    for (const sh of p.shapes) {
      const outEdges = [];
      for (let i = 0; i < sh.outer.length; i++) {
        const a = sh.outer[i], b = sh.outer[(i + 1) % sh.outer.length];
        const len = hypot(b[0] - a[0], b[1] - a[1]);
        const ux = len > 1e-6 ? (b[0] - a[0]) / len : 1, uy = len > 1e-6 ? (b[1] - a[1]) / len : 0;
        const nx = uy, ny = -ux;
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        // Check if another taller or equal part shares/covers this edge
        let maxAdjH = -Infinity;
        if (len > 0.35) {
          const probe = [mx + nx * 0.25, my + ny * 0.25];
          for (let oi = 0; oi < partsList.length; oi++) {
            if (oi === pi) continue;
            const op = partsList[oi];
            for (const osh of op.shapes) {
              if (pointInShape(probe, osh)) {
                maxAdjH = max(maxAdjH, op.top);
              }
            }
          }
          // Check collinear shared segments strictly
          for (const seg of allSegs) {
            if (seg.pi === pi || seg.len < 0.35) continue;
            if (distToSeg(mx, my, seg.a[0], seg.a[1], seg.b[0], seg.b[1]) < 0.22) {
              const sdx = (seg.b[0] - seg.a[0]) / seg.len, sdy = (seg.b[1] - seg.a[1]) / seg.len;
              if (abs(ux * sdx + uy * sdy) > 0.96) {
                // Only consider full burial if endpoints lie within seg span (+0.2m)
                const da = (a[0] - seg.a[0]) * sdx + (a[1] - seg.a[1]) * sdy;
                const db = (b[0] - seg.a[0]) * sdx + (b[1] - seg.a[1]) * sdy;
                if (min(da, db) >= -0.25 && max(da, db) <= seg.len + 0.25) {
                  maxAdjH = max(maxAdjH, seg.top);
                }
              }
            }
          }
        }
        const edgeObj = { p: a, q: b, len, ux, uy, nx, ny, road: sh.roadSet.has(i), buriedH: maxAdjH, isHole: false };
        outEdges.push(edgeObj);
        p.edges.push(edgeObj);
      }
      // Also emit hole inner walls (CW ring => outward normal points into hole, matching CCW wall rule)
      for (const h of sh.holes) {
        for (let i = 0; i < h.length; i++) {
          const a = h[i], b = h[(i + 1) % h.length];
          const len = hypot(b[0] - a[0], b[1] - a[1]);
          if (len < 0.05) continue;
          const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
          p.edges.push({ p: a, q: b, len, ux, uy, nx: uy, ny: -ux, road: false, buriedH: -Infinity, isHole: true });
        }
      }
      sh.edges = outEdges;
    }
  }
};

// ---------- 3D Solid Primitives (Zero Z-Fighting, Verified Outward Normals) ----------

const tri2D = (m, out, holes, y) => {
  const o = ccw(out);
  const hs = holes.map((h) => (area2D(h) > 0 ? [...h].reverse() : [...h]));
  const all = [...o, ...hs.flat()];
  const v2 = (arr) => arr.map(([x, z]) => new Vector2(x, z));
  for (const f of ShapeUtils.triangulateShape(v2(o), hs.map(v2))) {
    const pts = f.map((i) => all[i]);
    if (abs(area2D(pts)) < 1e-4) continue;
    const t = area2D(pts) < 0 ? [...pts].reverse() : pts;
    s.tri(m, ...t.map(([x, z]) => at(x, z, y)));
  }
};

// Safe bottom cap (reversed winding, normal -y)
const tri2DBottom = (m, out, y) => {
  const o = ccw(out);
  const v2 = (arr) => arr.map(([x, z]) => new Vector2(x, z));
  for (const f of ShapeUtils.triangulateShape(v2(o), [])) {
    const pts = f.map((i) => o[i]);
    if (abs(area2D(pts)) < 1e-4) continue;
    const t = area2D(pts) > 0 ? [...pts].reverse() : pts;
    s.tri(m, ...t.map(([x, z]) => at(x, z, y)));
  }
};

const drawWalls = (m, edges, y0, y1, { cull = true } = {}) => {
  if (y1 - y0 < 0.02) return;
  for (const e of edges) {
    if (e.len < 0.04) continue;
    let lo = y0;
    if (cull && !e.isHole && e.buriedH > y0 + 0.15) {
      if (e.buriedH >= y1 - 0.05) continue;
      lo = max(y0, e.buriedH - 0.06);
    }
    s.quad(m, at(...e.p, lo), at(...e.q, lo), at(...e.q, y1), at(...e.p, y1));
  }
};

// Extrude a simple ring prism
const prism = (m, ring, y0, y1, { roof = m, capTop = true, capBot = false } = {}) => {
  const o = ccw(ring);
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue;
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  }
  if (capTop) tri2D(roof, o, [], y1);
  if (capBot) tri2DBottom(m, o, y0);
};

// Watertight 3D solid along an edge (zero z-fighting return faces!)
// t0..t1 along edge; d0..d1 outward along edge normal; y0..y1 vertical
const edgeBox = (m, e, t0, t1, d0, d1, y0, y1, { back = false } = {}) => {
  if (e.len < 0.05 || t1 - t0 < 0.03 || d1 - d0 < 0.02 || y1 - y0 < 0.02) return;
  const b0 = [e.p[0] + e.ux * t0 + e.nx * d0, e.p[1] + e.uy * t0 + e.ny * d0];
  const b1 = [e.p[0] + e.ux * t1 + e.nx * d0, e.p[1] + e.uy * t1 + e.ny * d0];
  const f0 = [e.p[0] + e.ux * t0 + e.nx * d1, e.p[1] + e.uy * t0 + e.ny * d1];
  const f1 = [e.p[0] + e.ux * t1 + e.nx * d1, e.p[1] + e.uy * t1 + e.ny * d1];
  s.quad(m, at(...f0, y0), at(...f1, y0), at(...f1, y1), at(...f0, y1)); // front
  s.quad(m, at(...b0, y1), at(...b1, y1), at(...f1, y1), at(...f0, y1)); // top
  s.quad(m, at(...f0, y0), at(...f1, y0), at(...b1, y0), at(...b0, y0)); // bottom
  s.quad(m, at(...b0, y0), at(...f0, y0), at(...f0, y1), at(...b0, y1)); // left
  s.quad(m, at(...f1, y0), at(...b1, y0), at(...b1, y1), at(...f1, y1)); // right
  if (back) s.quad(m, at(...b1, y0), at(...b0, y0), at(...b0, y1), at(...b1, y1));
};

// Continuous protruding 3D band / cornice / coping around non-buried edges
const band = (m, edges, y0, y1, d0, d1, { cull = true } = {}) => {
  for (const e of edges) {
    if (e.isHole || e.len < 0.25) continue;
    if (cull && e.buriedH >= y1 - 0.05) continue;
    edgeBox(m, e, 0, e.len, d0, d1, y0, y1);
  }
};

// Protruding flat glazing pane (+0.18 m minimum outward offset, framed optional 3D mullions)
const edgeGlass = (glassMat, e, t0, t1, y0, y1, d = 0.20) => {
  if (e.len < 0.1 || t1 - t0 < 0.08 || y1 - y0 < 0.08) return;
  const a0 = [e.p[0] + e.ux * t0 + e.nx * d, e.p[1] + e.uy * t0 + e.ny * d];
  const a1 = [e.p[0] + e.ux * t1 + e.nx * d, e.p[1] + e.uy * t1 + e.ny * d];
  s.quad(glassMat, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
};

// Oriented 3D box in (e, n) with optional hip/gable roof
const obox = (m, cx, cy, ang, lenU, lenV, y0, y1, { roof = m, gable = 0, roofMat = m, hip = 0, capBot = false } = {}) => {
  const ca = cos(ang), sa = sin(ang);
  const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
  const hu = lenU / 2, hv = lenV / 2;
  const c = [pt(-hu, -hv), pt(hu, -hv), pt(hu, hv), pt(-hu, hv)];
  prism(m, c, y0, y1, { roof: gable > 0 || hip > 0 ? m : roof, capTop: gable <= 0 && hip <= 0, capBot });
  if (gable > 0) {
    const r0 = pt(-hu, 0), r1 = pt(hu, 0);
    s.quad(roofMat, at(...c[0], y1), at(...c[1], y1), at(...r1, y1 + gable), at(...r0, y1 + gable));
    s.quad(roofMat, at(...c[2], y1), at(...c[3], y1), at(...r0, y1 + gable), at(...r1, y1 + gable));
    s.tri(m, at(...c[3], y1), at(...c[0], y1), at(...r0, y1 + gable));
    s.tri(m, at(...c[1], y1), at(...c[2], y1), at(...r1, y1 + gable));
  } else if (hip > 0) {
    const inset = min(hu * 0.45, hv * 0.85);
    const r0 = pt(-hu + inset, 0), r1 = pt(hu - inset, 0);
    s.quad(roofMat, at(...c[0], y1), at(...c[1], y1), at(...r1, y1 + hip), at(...r0, y1 + hip));
    s.quad(roofMat, at(...c[2], y1), at(...c[3], y1), at(...r0, y1 + hip), at(...r1, y1 + hip));
    s.tri(roofMat, at(...c[3], y1), at(...c[0], y1), at(...r0, y1 + hip));
    s.tri(roofMat, at(...c[1], y1), at(...c[2], y1), at(...r1, y1 + hip));
  }
};

// Cylinder / frustum along vertical axis
const cyl = (m, cx, cy, r0, r1, y0, y1, sides = 16, { cap = true, base = false } = {}) => {
  const ring = (r, y) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * 2 * PI;
    return at(cx + r * cos(a), cy + r * sin(a), y);
  });
  s.skin(m, [ring(max(r0, 0.02), y0), ring(max(r1, 0.02), y1)], { cap, base });
};

// Hollow ring wall (for circular aquaculture tanks!)
const tankRing = (wallMat, waterMat, cx, cy, rOuter, rInner, yBot, yRim, yWater, sides = 16) => {
  const ptsOut = [], ptsIn = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * 2 * PI;
    const c = cos(a), sn = sin(a);
    ptsOut.push([cx + rOuter * c, cy + rOuter * sn]);
    ptsIn.push([cx + rInner * c, cy + rInner * sn]);
  }
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    // Outer wall
    s.quad(wallMat, at(...ptsOut[i], yBot), at(...ptsOut[j], yBot), at(...ptsOut[j], yRim), at(...ptsOut[i], yRim));
    // Inner wall above water
    s.quad(wallMat, at(...ptsIn[j], yWater), at(...ptsIn[i], yWater), at(...ptsIn[i], yRim), at(...ptsIn[j], yRim));
    // Rim top
    s.quad(wallMat, at(...ptsOut[i], yRim), at(...ptsOut[j], yRim), at(...ptsIn[j], yRim), at(...ptsIn[i], yRim));
  }
  // Water disc (fan from center, CCW = +y)
  const center = at(cx, cy, yWater);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    s.tri(waterMat, center, at(...ptsIn[i], yWater), at(...ptsIn[j], yWater));
  }
  // Central standpipe + subtle aeration ring
  cyl(P.steelLight, cx, cy, 0.28, 0.28, yWater - 0.1, yWater + 0.55, 6, { cap: true });
};

// Concave-safe perimeter parapet wall + stone coping around shape
const addParapet = (wallMat, copingMat, sh, y0, y1, thick = 0.42, copeH = 0.22, copeOut = 0.14) => {
  for (const e of sh.edges) {
    if (e.len < 0.3 || e.buriedH >= y1 - 0.05) continue;
    edgeBox(wallMat, e, 0, e.len, -thick, 0.02, y0, y1, { back: true });
    edgeBox(copingMat, e, -0.02, e.len + 0.02, -thick - copeOut, copeOut, y1, y1 + copeH, { back: true });
  }
};

// Concave-safe roof deck rail (horizontal top/mid rails + vertical stanchions)
const addDeckRail = (mat, sh, yDeck, h = 1.05, inset = 0.35, spacing = 3.2) => {
  for (const e of sh.edges) {
    if (e.len < 1.2 || e.buriedH >= yDeck + 0.3) continue;
    const t0 = 0.15, t1 = e.len - 0.15;
    if (t1 - t0 < 0.6) continue;
    edgeBox(mat, e, t0, t1, -inset - 0.08, -inset, yDeck + h - 0.10, yDeck + h, { back: true });
    edgeBox(mat, e, t0, t1, -inset - 0.06, -inset - 0.02, yDeck + h * 0.48, yDeck + h * 0.54, { back: true });
    const count = max(2, floor((t1 - t0) / spacing) + 1);
    for (let k = 0; k < count; k++) {
      const t = mix(t0, t1, k / (count - 1));
      edgeBox(mat, e, t - 0.06, t + 0.06, -inset - 0.10, -inset + 0.02, yDeck, yDeck + h - 0.06, { back: true });
    }
  }
};

// Cantilevered steel/timber entrance canopy with columns or tie brackets
const addCanopy = (fasciaMat, soffitMat, e, tMid, width, depth, yHeight, thick = 0.36, { posts = true, yGround = 0 } = {}) => {
  const t0 = max(0.3, tMid - width / 2), t1 = min(e.len - 0.3, tMid + width / 2);
  if (t1 - t0 < 1.6) return;
  edgeBox(fasciaMat, e, t0, t1, 0.02, depth, yHeight, yHeight + thick, { back: false });
  // Dark soffit plate slightly inset below for contrast (avoiding coplanar overlap with canopy bottom by -0.02)
  const s0 = [e.p[0] + e.ux * (t0 + 0.12) + e.nx * 0.08, e.p[1] + e.uy * (t0 + 0.12) + e.ny * 0.08];
  const s1 = [e.p[0] + e.ux * (t1 - 0.12) + e.nx * 0.08, e.p[1] + e.uy * (t1 - 0.12) + e.ny * 0.08];
  const s2 = [s1[0] + e.nx * (depth - 0.22), s1[1] + e.ny * (depth - 0.22)];
  const s3 = [s0[0] + e.nx * (depth - 0.22), s0[1] + e.ny * (depth - 0.22)];
  s.quad(soffitMat, at(...s0, yHeight - 0.02), at(...s3, yHeight - 0.02), at(...s2, yHeight - 0.02), at(...s1, yHeight - 0.02));
  if (posts) {
    for (const ptT of [t0 + 0.35, t1 - 0.35]) {
      edgeBox(P.steel, e, ptT - 0.14, ptT + 0.14, depth - 0.36, depth - 0.10, yGround, yHeight, { back: true });
    }
  }
};

// Curved barrel-vault roof + external structural portal ribs along principal axis of a rect-like polygon
const addBarrelVault = (roofMat, gableMat, ribMat, frame, yEave, rise, { segs = 10, ribStep = 7.0, overhang = 0.55 } = {}) => {
  const { ang, u0, u1, v0, v1 } = frame;
  const ca = cos(ang), sa = sin(ang);
  const pt = (u, v, y) => at(u * ca - v * sa, u * sa + v * ca, y);
  const vMid = (v0 + v1) / 2, hv = (v1 - v0) / 2 + overhang;
  const ua = u0 - overhang, ub = u1 + overhang;
  const archY = (t) => yEave + rise * sin(t * PI);
  const archV = (t) => vMid + mix(-hv, hv, t);

  // Vault curved skin (double-sided ends/eaves cleanly closed)
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const va = archV(t0), vb = archV(t1), ya = archY(t0), yb = archY(t1);
    s.quad(roofMat, pt(ua, va, ya), pt(ub, va, ya), pt(ub, vb, yb), pt(ua, vb, yb));
    // Under-eave soffit strip near edge (avoid dark hollow peek)
    if (i === 0 || i === segs - 1) {
      const sv = i === 0 ? v0 : v1;
      const ev = i === 0 ? va : vb;
      const ey = i === 0 ? ya : yb;
      s.quad(P.steel, pt(ua, ev, ey - 0.08), pt(ub, ev, ey - 0.08), pt(ub, sv, yEave), pt(ua, sv, yEave));
    }
  }
  // Curved gable tympanums at both ends (ua=u0, ub=u1)
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const va = mix(v0, v1, t0), vb = mix(v0, v1, t1);
    const ya = yEave + rise * sin(t0 * PI), yb = yEave + rise * sin(t1 * PI);
    // End at u0 (normal -u)
    s.tri(gableMat, pt(u0, vMid, yEave), pt(u0, vb, yb), pt(u0, va, ya));
    // End at u1 (normal +u)
    s.tri(gableMat, pt(u1, vMid, yEave), pt(u1, va, ya), pt(u1, vb, yb));
  }
  // Eave fascia lips
  const fh = 0.28;
  s.quad(ribMat, pt(ua, vMid - hv, yEave - fh), pt(ub, vMid - hv, yEave - fh), pt(ub, vMid - hv, yEave + 0.05), pt(ua, vMid - hv, yEave + 0.05));
  s.quad(ribMat, pt(ub, vMid + hv, yEave - fh), pt(ua, vMid + hv, yEave - fh), pt(ua, vMid + hv, yEave + 0.05), pt(ub, vMid + hv, yEave + 0.05));

  // External structural steel/concrete portal ribs arching over the vault!
  const span = u1 - u0;
  const nRibs = max(3, floor(span / ribStep) + 1);
  const rw = 0.42, rh = 0.44;
  for (let k = 0; k < nRibs; k++) {
    const u = mix(u0 + 0.9, u1 - 0.9, k / (nRibs - 1));
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs;
      const pA = [u * ca - archV(t0) * sa, archY(t0) + rh * 0.45, -(u * sa + archV(t0) * ca)];
      const pB = [u * ca - archV(t1) * sa, archY(t1) + rh * 0.45, -(u * sa + archV(t1) * ca)];
      s.bar(ribMat, pA, pB, rw, rh);
    }
  }
};

// Gently pitched standing-seam metal roof for rect-like halls
const addPitchedRoof = (roofMat, gableMat, ribMat, frame, yEave, rise, { overhang = 0.50, skylight = false, ribStep = 7.5 } = {}) => {
  const { ang, u0, u1, v0, v1 } = frame;
  const ca = cos(ang), sa = sin(ang);
  const pt = (u, v, y) => at(u * ca - v * sa, u * sa + v * ca, y);
  const vMid = (v0 + v1) / 2, hv = (v1 - v0) / 2 + overhang;
  const ua = u0 - overhang, ub = u1 + overhang;
  const yR = yEave + rise;

  // Slopes
  s.quad(roofMat, pt(ua, vMid - hv, yEave), pt(ub, vMid - hv, yEave), pt(ub, vMid, yR), pt(ua, vMid, yR));
  s.quad(roofMat, pt(ub, vMid + hv, yEave), pt(ua, vMid + hv, yEave), pt(ua, vMid, yR), pt(ub, vMid, yR));
  // Fascia lips
  s.quad(ribMat, pt(ua, vMid - hv, yEave - 0.25), pt(ub, vMid - hv, yEave - 0.25), pt(ub, vMid - hv, yEave), pt(ua, vMid - hv, yEave));
  s.quad(ribMat, pt(ub, vMid + hv, yEave - 0.25), pt(ua, vMid + hv, yEave - 0.25), pt(ua, vMid + hv, yEave), pt(ub, vMid + hv, yEave));
  // Gables
  s.tri(gableMat, pt(u0, vMid, yEave), pt(u0, v1, yEave), pt(u0, vMid, yR));
  s.tri(gableMat, pt(u0, vMid, yEave), pt(u0, vMid, yR), pt(u0, v0, yEave));
  s.tri(gableMat, pt(u1, vMid, yEave), pt(u1, v0, yEave), pt(u1, vMid, yR));
  s.tri(gableMat, pt(u1, vMid, yEave), pt(u1, vMid, yR), pt(u1, v1, yEave));

  // Standing seam / portal roof ribs
  const span = u1 - u0;
  if (span > 8) {
    const nRibs = max(3, floor(span / ribStep) + 1);
    for (let k = 0; k < nRibs; k++) {
      const u = mix(u0 + 1.0, u1 - 1.0, k / (nRibs - 1));
      s.bar(ribMat, pt(u, vMid - hv, yEave + 0.14), pt(u, vMid, yR + 0.14), 0.30, 0.28);
      s.bar(ribMat, pt(u, vMid, yR + 0.14), pt(u, vMid + hv, yEave + 0.14), 0.30, 0.28);
    }
  }
  // Raised ridge daylight skylight monitor
  if (skylight && span > 12) {
    const su = (u1 - u0) * 0.62, sv = min(3.4, (v1 - v0) * 0.18);
    const cu = (u0 + u1) / 2;
    const cx = cu * ca - vMid * sa, cy = cu * sa + vMid * ca;
    obox(P.glassCler, cx, cy, ang, su, sv, yR - 0.15, yR + 0.85, { roof: P.whiteSteel });
    obox(P.whiteSteel, cx, cy, ang, su + 0.5, sv + 0.5, yR + 0.85, yR + 1.15, { roof: P.zinc });
  }
};

// Classic Cantabrian valve-house pavilion for historic water reservoirs
const addValveHouse = (cx, cy, ang, w, d, y0, h, { wallMat = P.ashlarWarm, roofMat = P.tile } = {}) => {
  obox(wallMat, cx, cy, ang, w, d, y0 - 0.3, y0 + h, { hip: 1.8, roofMat });
  const ca = cos(ang), sa = sin(ang);
  const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
  // Simple stone cornice collar
  obox(P.stoneCream, cx, cy, ang, w + 0.45, d + 0.45, y0 + h - 0.32, y0 + h + 0.08, { roof: roofMat });
  // Arched dark iron door on front + shuttered vents on sides
  const df0 = pt(-0.85, d / 2 + 0.18), df1 = pt(0.85, d / 2 + 0.18);
  s.quad(P.iron, at(...df0, y0 + 0.05), at(...df1, y0 + 0.05), at(...df1, y0 + min(2.4, h - 0.6)), at(...df0, y0 + min(2.4, h - 0.6)));
  const wf0 = pt(-0.7, -d / 2 - 0.18), wf1 = pt(0.7, -d / 2 - 0.18);
  s.quad(P.glassDark, at(...wf1, y0 + 1.0), at(...wf0, y0 + 1.0), at(...wf0, y0 + min(2.4, h - 0.6)), at(...wf1, y0 + min(2.4, h - 0.6)));
};

// Rhythmic clerestory ribbon glazing with protruding steel mullions on non-buried edges
const addClerestoryRibbon = (glassMat, mullMat, edges, y0, y1, { spacing = 3.2, dGlass = 0.20, dMull = 0.30, minEdge = 2.2 } = {}) => {
  for (const e of edges) {
    if (e.isHole || e.len < minEdge || e.buriedH >= y1 - 0.05) continue;
    edgeGlass(glassMat, e, 0.30, e.len - 0.30, y0, y1, dGlass);
    if (e.len < 3.6) continue;
    const count = max(2, floor((e.len - 0.7) / spacing) + 1);
    for (let k = 0; k < count; k++) {
      const t = mix(0.45, e.len - 0.45, k / (count - 1));
      edgeBox(mullMat, e, t - 0.09, t + 0.09, 0.02, dMull, y0 - 0.04, y1 + 0.04);
    }
  }
};

// Lightweight protruding ribbon band (only front + top + bottom faces, ideal for curved apses/multi-part complexes!)
const ribbonBand = (m, edges, y0, y1, d, { cull = true } = {}) => {
  for (const e of edges) {
    if (e.isHole || e.len < 0.12) continue;
    if (cull && e.buriedH >= y1 - 0.05) continue;
    const p0 = [e.p[0] + e.nx * d, e.p[1] + e.ny * d];
    const p1 = [e.q[0] + e.nx * d, e.q[1] + e.ny * d];
    s.quad(m, at(...p0, y0), at(...p1, y0), at(...p1, y1), at(...p0, y1));
    s.quad(m, at(...e.p, y1), at(...e.q, y1), at(...p1, y1), at(...p0, y1));
    s.quad(m, at(...p0, y0), at(...p1, y0), at(...e.q, y0), at(...e.p, y0));
  }
};

// External structural pilasters around edges
const addPilasters = (mat, edges, y0, y1, { spacing = 6.5, width = 0.56, depth = 0.34, minLen = 4.5 } = {}) => {
  for (const e of edges) {
    if (e.isHole || e.len < minLen || e.buriedH >= y1 - 0.1) continue;
    const lo = e.buriedH > y0 + 0.15 ? max(y0, e.buriedH) : y0;
    const count = max(2, floor((e.len - 1.0) / spacing) + 1);
    for (let k = 0; k < count; k++) {
      const t = mix(0.55, e.len - 0.55, k / (count - 1));
      edgeBox(mat, e, t - width / 2, t + width / 2, 0.01, depth, lo, y1);
    }
  }
};

// ---------- Build Model Context ----------
const m = MAP[which];
const sk = min(-2.0, m.skirt - 0.15);
const up = max(0, m.uphill ?? 0);

const parts = m.parts.map((raw) => ({
  top: raw.top,
  bot: raw.bot ?? 0,
  shapes: decomposePart(raw),
}));

// ---------- Archetype & Landmark Builders ----------

function buildSportsHall({
  wallMain = P.plasterWhite,
  baseMat = P.brickWarm,
  roofMat = P.zinc,
  ribMat = P.whiteSteel,
  accentMat = null,
  vault = true,
  skylight = false,
  noFallbackSkylight = false,
  minH = 8.4,
  rise = 3.2,
  canopyMat = P.steel,
} = {}) {
  // Adjust heights gracefully so uphill terrain never buries a court hall
  for (const p of parts) {
    if (p.top <= 4.2 && m.area > 600) p.top = max(minH, up + 5.2);
    else if (p.top <= 7.8) p.top = max(minH, up + 5.0);
    else p.top = max(p.top, up + 5.0);
  }
  buildEdges(parts);

  for (const p of parts) {
    const top = p.top;
    const baseTop = min(max(3.6, up + 1.4), top - 2.6);
    const cler0 = top - 2.15, cler1 = top - 0.45;

    // Ground-anchored plinth down below m.skirt!
    drawWalls(P.granite, p.edges, sk, min(0.85, baseTop * 0.4));
    drawWalls(baseMat, p.edges, min(0.85, baseTop * 0.4), baseTop);
    drawWalls(wallMain, p.edges, baseTop, top);

    // Base band & accent stripe
    band(P.concLight, p.edges, baseTop - 0.18, baseTop + 0.16, 0.01, 0.24);
    if (accentMat) band(accentMat, p.edges, top - 0.42, top + 0.08, 0.01, 0.24);

    // High clerestory ribbon glazing + steel mullions
    addClerestoryRibbon(P.glassCler, P.steel, p.edges, cler0, cler1, { spacing: 3.4, dGlass: 0.20, dMull: 0.30 });

    // External structural steel/concrete portal ribs
    addPilasters(ribMat, p.edges, sk * 0.25, top + 0.12, { spacing: 7.2, width: 0.56, depth: 0.36 });

    // Entrance lobby glazing + cantilevered canopy on longest road edge (or longest free edge)
    let entryEdge = null;
    for (const e of p.edges) {
      if (e.isHole || e.buriedH > 1.5 || e.len < 6.0) continue;
      if (e.road && (!entryEdge || e.len > entryEdge.len)) entryEdge = e;
    }
    if (!entryEdge) {
      for (const e of p.edges) {
        if (e.isHole || e.buriedH > 1.5 || e.len < 7.0) continue;
        if (!entryEdge || e.len > entryEdge.len) entryEdge = e;
      }
    }
    if (entryEdge) {
      const lobbyY0 = max(0.05, up * 0.35), lobbyY1 = min(baseTop + 0.5, top - 2.6);
      const w = min(10.0, entryEdge.len * 0.45);
      const tm = entryEdge.len / 2;
      edgeGlass(P.glassLobby, entryEdge, tm - w / 2, tm + w / 2, lobbyY0, lobbyY1, 0.21);
      addCanopy(canopyMat, P.timber, entryEdge, tm, w + 2.4, 2.3, lobbyY1 + 0.1, 0.36, { posts: true, yGround: min(0, sk * 0.2) });
    }

    // Roofs
    for (const sh of p.shapes) {
      if (sh.holes.length === 0 && isRectLike(sh.outer)) {
        const frame = principalFrame(sh.outer);
        if (vault) addBarrelVault(roofMat, wallMain, ribMat, frame, top, rise, { segs: 10, ribStep: 7.2 });
        else addPitchedRoof(roofMat, wallMain, ribMat, frame, top, rise, { skylight });
      } else {
        tri2D(roofMat, sh.outer, sh.holes, top);
        addParapet(wallMain, P.steelLight, sh, top, top + 0.55, 0.42, 0.22);
        const pole = findPole(sh);
        if (!noFallbackSkylight && pole.r > 5.5) {
          obox(P.glassCler, pole.x, pole.y, principalFrame(sh.outer).ang, min(14, pole.r * 1.15), min(4.2, pole.r * 0.45), top, top + 1.05, { roof: P.whiteSteel });
        }
      }
    }
  }
}

function buildWaterReservoir({
  wallMat = P.ashlar,
  grassCap = true,
  buttressSpacing = 8.5,
  valves = 1,
  roofMat = P.tile,
  bumpH = 4.6,
} = {}) {
  for (const p of parts) p.top = max(p.top, up + 3.4, bumpH);
  buildEdges(parts);

  for (const p of parts) {
    const top = p.top;
    // Battered lower ashlar retaining base (wider stepped skirt for historic weight!)
    drawWalls(P.ashlarDark, p.edges, sk, min(0.6, top * 0.2));
    band(P.ashlarDark, p.edges, sk, min(0.8, top * 0.25), 0.0, 0.26);
    drawWalls(wallMat, p.edges, min(0.6, top * 0.2), top);

    // Rhythmic stone buttress piers
    addPilasters(P.ashlarDark, p.edges, sk, top - 0.15, { spacing: buttressSpacing, width: 0.78, depth: 0.44, minLen: 5.0 });

    // Moulded stone stringcourse / cornice
    band(P.stoneCream, p.edges, top - 0.36, top + 0.08, 0.0, 0.34);

    // Arched / framed stone inspection portal on best road edge
    let gateEdge = p.edges.find((e) => !e.isHole && e.road && e.len >= 5.5)
      ?? p.edges.filter((e) => !e.isHole && e.len >= 5.0).sort((a, b) => b.len - a.len)[0];
    if (gateEdge) {
      const tm = gateEdge.len / 2;
      edgeBox(P.stoneLight, gateEdge, tm - 1.9, tm + 1.9, 0.01, 0.38, sk * 0.2, min(top - 0.35, 3.6));
      edgeGlass(P.iron, gateEdge, tm - 1.15, tm + 1.15, 0.05, min(top - 0.65, 2.9), 0.40);
      edgeBox(P.stoneCream, gateEdge, tm - 2.15, tm + 2.15, 0.01, 0.50, min(top - 0.45, 3.45), min(top - 0.1, 3.85));
    }

    for (const sh of p.shapes) {
      // Deck cap: concrete apron + optional lush Cantabrian turf cap over vaulted cisterns
      tri2D(P.concWarm, sh.outer, sh.holes, top);
      addParapet(wallMat, P.stoneCream, sh, top, top + 0.78, 0.52, 0.24, 0.14);
      addDeckRail(P.iron, sh, top + 1.02, 0.55, 0.26, 4.5);

      const frame = principalFrame(sh.outer);
      const pole = findPole(sh);
      if (grassCap && pole.r > 4.2) {
        const ca = cos(frame.ang), sa = sin(frame.ang);
        const cx = sh.outer.reduce((t, q) => t + q[0], 0) / sh.outer.length;
        const cy = sh.outer.reduce((t, q) => t + q[1], 0) / sh.outer.length;
        const lawnU = max(4, frame.lenU * 0.68), lawnV = max(4, frame.lenV * 0.68);
        if (boxFitsInShape(pole.x, pole.y, lawnU / 2, lawnV / 2, frame.ang, sh, 1.5)) {
          obox(P.turf, pole.x, pole.y, frame.ang, lawnU, lawnV, top, top + 0.22, { roof: P.turf });
        } else {
          // Safe inscribed turf mound pad at pole of inaccessibility
          const sSide = pole.r * 1.18;
          obox(P.turf, pole.x, pole.y, frame.ang, sSide, sSide, top, top + 0.22, { roof: P.turf });
        }
        void cx; void cy; void ca; void sa;
      }

      // Classic stone valve-house pavilion(s)
      const deckY = top + (grassCap ? 0.22 : 0.02);
      if (valves >= 2 && pole.r > 12) {
        const ca = cos(frame.ang), sa = sin(frame.ang);
        addValveHouse(pole.x - 10 * ca, pole.y - 10 * sa, frame.ang, 7.2, 5.4, deckY, 3.6, { wallMat: P.ashlarWarm, roofMat });
        addValveHouse(pole.x + 10 * ca, pole.y + 10 * sa, frame.ang, 6.8, 5.0, deckY, 3.3, { wallMat: P.ashlarWarm, roofMat });
      } else if (pole.r > 4.0) {
        const vw = min(7.0, pole.r * 0.95), vd = min(5.2, pole.r * 0.72);
        addValveHouse(pole.x, pole.y, frame.ang, vw, vd, deckY, 3.3, { wallMat: P.ashlarWarm, roofMat });
      }

      // Cast-iron circular mushroom breather vents inside safe polygon
      const b = bbox(sh.outer);
      const step = valves >= 2 ? 12.0 : 8.5;
      let ventCount = 0;
      for (let x = b.minX + 5; x < b.maxX - 4 && ventCount < 14; x += step) {
        for (let y = b.minY + 5; y < b.maxY - 4 && ventCount < 14; y += step) {
          if (!pointInShape([x, y], sh) || distToShapeEdges(x, y, sh) < 3.4) continue;
          if (hypot(x - pole.x, y - pole.y) < (valves >= 2 ? 16 : 6.0)) continue;
          cyl(P.concLight, x, y, 0.55, 0.52, deckY - 0.1, deckY + 0.55, 8, { cap: true });
          cyl(P.iron, x, y, 0.34, 0.38, deckY + 0.55, deckY + 0.95, 8, { cap: true });
          cyl(P.iron, x, y, 0.58, 0.18, deckY + 0.95, deckY + 1.18, 8, { cap: true });
          ventCount++;
        }
      }
    }
  }
}

function buildCoastalBattery({ hasMuseumPavilion = false, bunkerCap = true, wallH = 4.6 } = {}) {
  for (const p of parts) p.top = max(p.top, up + 3.8, wallH);
  buildEdges(parts);

  for (const p of parts) {
    const top = p.top;
    // Heavy weathered Cantabrian ashlar stone ramparts down to skirt
    drawWalls(P.ashlarDark, p.edges, sk, min(0.8, top * 0.2));
    band(P.ashlarDark, p.edges, sk, min(0.9, top * 0.24), 0.0, 0.28);
    drawWalls(P.ashlarMoss, p.edges, min(0.8, top * 0.2), top);

    // Defensive corner buttresses + thick battered cordon
    addPilasters(P.ashlarDark, p.edges, sk, top - 0.2, { spacing: 7.0, width: 0.9, depth: 0.36, minLen: 5.5 });
    band(P.stoneLight, p.edges, top - 0.32, top + 0.06, 0.0, 0.32);

    // Deep casemate embrasure openings & heavy stone lintels
    for (const e of p.edges) {
      if (e.isHole || e.len < 3.6) continue;
      const count = max(1, floor((e.len - 1.5) / 5.5));
      for (let k = 0; k < count; k++) {
        const tm = mix(1.8, e.len - 1.8, count === 1 ? 0.5 : k / (count - 1));
        const ew = min(1.8, e.len * 0.35);
        const y0 = max(1.2, up + 0.6), y1 = min(top - 0.9, y0 + 1.6);
        if (y1 <= y0 + 0.4) continue;
        // Stone surround frame + deep dark recessed embrasure
        edgeBox(P.stoneLight, e, tm - ew / 2 - 0.22, tm + ew / 2 + 0.22, 0.01, 0.22, y0 - 0.2, y1 + 0.22);
        edgeGlass(P.glassDark, e, tm - ew / 2, tm + ew / 2, y0, y1, 0.24);
      }
    }

    // Entry arched stone portal
    const doorEdge = p.edges.find((e) => !e.isHole && e.road && e.len >= 3.8)
      ?? p.edges.filter((e) => !e.isHole && e.len >= 3.5).sort((a, b) => b.len - a.len)[0];
    if (doorEdge) {
      const tm = doorEdge.len / 2;
      edgeBox(P.ashlarWarm, doorEdge, tm - 1.45, tm + 1.45, 0.01, 0.38, min(0, sk * 0.2), min(top - 0.4, 3.2));
      edgeGlass(P.timberDark, doorEdge, tm - 0.95, tm + 0.95, 0.05, min(top - 0.85, 2.5), 0.40);
    }

    for (const sh of p.shapes) {
      tri2D(hasMuseumPavilion ? P.stoneLight : P.turfMoss, sh.outer, sh.holes, top);
      addParapet(P.ashlar, P.stoneLight, sh, top, top + 0.88, 0.65, 0.22, 0.12);
      addDeckRail(P.iron, sh, top + 1.10, 0.62, 0.35, 3.4);

      const pole = findPole(sh);
      const frame = principalFrame(sh.outer);
      if (hasMuseumPavilion && pole.r > 4.5) {
        // Vital Alsar maritime museum sea-view glazed belvedere & timber observation terrace!
        obox(P.timber, pole.x, pole.y, frame.ang, min(14, pole.r * 1.35), min(10, pole.r * 1.0), top, top + 0.28, { roof: P.timber });
        const pw = min(9.5, pole.r * 0.95), pd = min(6.4, pole.r * 0.65);
        obox(P.glassCler, pole.x, pole.y, frame.ang, pw, pd, top + 0.28, top + 2.85, { roof: P.zinc });
        obox(P.whiteSteel, pole.x, pole.y, frame.ang, pw + 1.1, pd + 1.1, top + 2.85, top + 3.25, { roof: P.zinc });
        // Coastal flagpole mast
        cyl(P.whiteSteel, pole.x + cos(frame.ang) * (pw * 0.62), pole.y + sin(frame.ang) * (pw * 0.62), 0.14, 0.08, top + 0.2, top + 6.8, 6, { cap: true });
      } else if (bunkerCap && pole.r > 1.8) {
        // Stepped coastal casemate / rangefinder stone terrace cap
        const w = min(6.2, pole.r * 1.1), d = min(4.8, pole.r * 0.9);
        obox(P.ashlarDark, pole.x, pole.y, frame.ang, w, d, top, top + 1.35, { roof: P.turfMoss });
        obox(P.stoneLight, pole.x, pole.y, frame.ang, w + 0.3, d + 0.3, top + 1.25, top + 1.50, { roof: P.turfMoss });
      }
    }
  }
}

function buildAquaculture({ tankDeckIndex = 0 } = {}) {
  // Distinguish low tank apron/court part vs taller marine research hall
  parts.forEach((p, idx) => {
    if (idx !== tankDeckIndex) p.top = max(p.top, up + 6.0);
  });
  buildEdges(parts);

  // Build taller research/hatchery hall(s) first
  parts.forEach((p, idx) => {
    if (idx === tankDeckIndex) return;
    const top = p.top;
    drawWalls(P.granite, p.edges, sk, 1.0);
    drawWalls(P.concLight, p.edges, 1.0, top);
    band(P.aquaTeal, p.edges, top - 0.68, top - 0.14, 0.01, 0.24);
    band(P.whiteSteel, p.edges, top - 0.14, top + 0.22, 0.01, 0.30);
    addPilasters(P.concWarm, p.edges, sk * 0.2, top + 0.08, { spacing: 6.5, width: 0.50, depth: 0.28 });
    addClerestoryRibbon(P.glassAqua, P.steel, p.edges, top - 2.3, top - 0.72, { spacing: 3.0 });
    // Lower lab windows
    if (top >= 7.5) addClerestoryRibbon(P.glass, P.whiteSteel, p.edges, 2.2, 4.1, { spacing: 3.6 });

    const entry = p.edges.find((e) => !e.isHole && e.road && e.len >= 6.0)
      ?? p.edges.filter((e) => !e.isHole && e.buriedH < 2 && e.len >= 7.0).sort((a, b) => b.len - a.len)[0];
    if (entry) {
      const tm = entry.len / 2;
      edgeGlass(P.glassLobby, entry, tm - 3.6, tm + 3.6, 0.1, 3.3, 0.21);
      addCanopy(P.aquaTeal, P.whiteSteel, entry, tm, 8.6, 2.2, 3.4, 0.36, { posts: true });
    }

    for (const sh of p.shapes) {
      if (sh.holes.length === 0 && isRectLike(sh.outer)) {
        addPitchedRoof(P.zinc, P.concLight, P.steelLight, principalFrame(sh.outer), top, 2.1, { skylight: true });
      } else {
        tri2D(P.conc, sh.outer, sh.holes, top);
        addParapet(P.concLight, P.steelLight, sh, top, top + 0.55, 0.42, 0.20);
        const pole = findPole(sh);
        if (pole.r > 4.5) obox(P.glassCler, pole.x, pole.y, principalFrame(sh.outer).ang, min(12, pole.r * 1.1), min(4.2, pole.r * 0.48), top, top + 1.0, { roof: P.zinc });
      }
    }
  });

  // Build crisp circular concrete aquaculture tank yard on tankDeckIndex!
  const dp = parts[tankDeckIndex];
  const deckY = max(1.1, up + 0.65);
  drawWalls(P.ashlarDark, dp.edges, sk, deckY - 0.15);
  drawWalls(P.conc, dp.edges, deckY - 0.15, deckY);
  for (const sh of dp.shapes) {
    tri2D(P.concWarm, sh.outer, sh.holes, deckY);
    addParapet(P.concLight, P.concDark, sh, deckY, deckY + 1.05, 0.45, 0.20);

    // Pack crisp circular concrete seawater tanks inside polygon, strictly avoiding edges & other parts!
    const otherShapes = parts.filter((_, i) => i !== tankDeckIndex).flatMap((op) => op.shapes);
    const frame = principalFrame(sh.outer);
    const ca = cos(frame.ang), sa = sin(frame.ang);
    const isLargeYard = m.area > 3000;
    const rOut = isLargeYard ? 5.6 : 4.0;
    const rIn = rOut - 0.44;
    const spacing = rOut * 2 + (isLargeYard ? 2.6 : 2.2);
    const uCount = max(1, floor((frame.u1 - frame.u0 - 6) / spacing));
    const vCount = max(1, floor((frame.v1 - frame.v0 - 6) / spacing));
    let placed = 0;

    for (let iu = 0; iu <= uCount; iu++) {
      for (let iv = 0; iv <= vCount; iv++) {
        const u = mix(frame.u0 + rOut + 2.6, frame.u1 - rOut - 2.6, uCount === 0 ? 0.5 : iu / uCount);
        const v = mix(frame.v0 + rOut + 2.6, frame.v1 - rOut - 2.6, vCount === 0 ? 0.5 : iv / vCount);
        const cx = u * ca - v * sa, cy = u * sa + v * ca;
        if (!pointInShape([cx, cy], sh) || distToShapeEdges(cx, cy, sh) < rOut + 1.0) continue;
        // Avoid overlapping taller research/hatchery hall
        if (otherShapes.some((osh) => pointInShape([cx, cy], osh) || distToShapeEdges(cx, cy, osh) < rOut + 0.8)) continue;
        const water = (iu + iv) % 2 === 0 ? P.water : P.waterDeep;
        tankRing(P.concLight, water, cx, cy, rOut, rIn, deckY - 0.1, deckY + 1.95, deckY + 1.62, 10);
        placed++;
      }
    }
    // Guarantee at least one hero tank if spacing missed an awkward angle
    if (placed === 0) {
      const pole = findPole(sh);
      if (pole.r > 3.5) tankRing(P.concLight, P.water, pole.x, pole.y, min(4.2, pole.r - 1.2), min(3.8, pole.r - 1.6), deckY - 0.1, deckY + 1.9, deckY + 1.55, 10);
    }
    // Steel service pipework bridge/catwalk connecting the yard visually along major axis
    if (placed >= 4) {
      const midV = (frame.v0 + frame.v1) / 2;
      const a0 = [frame.u0 + 4, midV], a1 = [frame.u1 - 4, midV];
      const w0 = [a0[0] * ca - a0[1] * sa, a0[0] * sa + a0[1] * ca];
      const w1 = [a1[0] * ca - a1[1] * sa, a1[0] * sa + a1[1] * ca];
      if (pointInShape(w0, sh) && pointInShape(w1, sh)) {
        s.bar(P.steelLight, at(...w0, deckY + 2.3), at(...w1, deckY + 2.3), 0.7, 0.25);
      }
    }
  }
}

// ---------- Per-Landmark Dispatch ----------
switch (which) {
  // ---- 1. Estación de bombeo de aguas pluviales "Santiago el Mayor" ----
  case "sports_coastal_01": {
    const top = 5.4;
    parts[0].top = top;
    buildEdges(parts);
    const p = parts[0];
    drawWalls(P.granite, p.edges, sk, 1.0);
    drawWalls(P.brick, p.edges, 1.0, top);
    band(P.stoneCream, p.edges, 0.85, 1.18, 0.01, 0.24);
    band(P.stoneCream, p.edges, top - 0.35, top + 0.12, 0.01, 0.28);
    addPilasters(P.brickDark, p.edges, 1.0, top - 0.35, { spacing: 4.5, width: 0.62, depth: 0.26, minLen: 6.0 });
    for (let i = 0; i < p.edges.length; i++) {
      const e = p.edges[i];
      const tm = e.len / 2;
      // Corner dressed stone quoins
      for (const [t0, t1] of [[0, 0.58], [e.len - 0.58, e.len]]) {
        for (let y = 1.3; y < top - 0.6; y += 0.85) edgeBox(P.stoneLight, e, t0, t1, 0.01, 0.22, y, y + 0.52);
      }
      if (i === 0) {
        edgeBox(P.steel, e, tm - 2.1, tm + 2.1, 0.02, 0.24, 0.05, 3.4);
        edgeGlass(P.glassDark, e, tm - 1.85, tm + 1.85, 0.08, 3.15, 0.26);
        // Center door mullion + side service light
        edgeBox(P.steelLight, e, tm - 0.08, tm + 0.08, 0.04, 0.30, 0.08, 3.18);
        addCanopy(P.steel, P.zincDark, e, tm, 5.4, 1.65, 3.48, 0.32, { posts: false });
      } else {
        edgeBox(P.concLight, e, tm - 2.2, tm + 2.2, 0.02, 0.20, 2.1, 3.95);
        edgeGlass(P.louver, e, tm - 1.9, tm + 1.9, 2.35, 3.70, 0.22);
        // Horizontal louver slats for crisp civic-industrial realism
        for (const ly of [2.68, 3.02, 3.36]) edgeBox(P.steelLight, e, tm - 1.88, tm + 1.88, 0.20, 0.30, ly, ly + 0.08);
      }
    }
    const frame = principalFrame(p.shapes[0].outer);
    addPitchedRoof(P.zinc, P.brick, P.steel, frame, top, 1.9, { skylight: true, overhang: 0.55 });
    const pole = findPole(p.shapes[0]);
    cyl(P.steelLight, pole.x + 2.6, pole.y - 2.0, 0.42, 0.38, top + 0.6, top + 3.2, 8, { cap: true });
    cyl(P.steel, pole.x + 2.6, pole.y - 2.0, 0.62, 0.14, top + 3.2, top + 3.55, 8, { cap: true });
    // Secondary rainwater vent riser
    cyl(P.steelLight, pole.x - 2.4, pole.y + 1.8, 0.24, 0.22, top + 0.6, top + 2.4, 6, { cap: true });
    break;
  }

  // ---- 2. Pabellón polideportivo Gerardo Diego ----
  case "sports_coastal_02":
    buildSportsHall({ wallMain: P.plasterWhite, baseMat: P.brickWarm, roofMat: P.zinc, ribMat: P.whiteSteel, vault: true, minH: 8.6, rise: 3.4 });
    break;

  // ---- 3. Casa de la Naturaleza de Alday ----
  case "sports_coastal_03": {
    const top = 6.8;
    parts[0].top = top;
    buildEdges(parts);
    const p = parts[0];
    drawWalls(P.ashlar, p.edges, sk, 2.9);
    drawWalls(P.cedar, p.edges, 2.9, top);
    band(P.stoneLight, p.edges, 2.75, 3.05, 0.01, 0.22);
    // Corner stone quoins on lower floor
    for (const e of p.edges) {
      for (const [t0, t1] of [[0, 0.55], [e.len - 0.55, e.len]]) {
        for (let y = 0.2; y < 2.6; y += 0.65) edgeBox(P.stoneLight, e, t0, t1, 0.01, 0.22, y, y + 0.42);
      }
      // Framed windows both floors
      const nW = max(2, floor((e.len - 2.0) / 3.8));
      for (let k = 0; k < nW; k++) {
        const tm = mix(1.8, e.len - 1.8, k / (nW - 1));
        edgeBox(P.timberDark, e, tm - 0.85, tm + 0.85, 0.02, 0.20, 3.7, 5.4);
        edgeGlass(P.glass, e, tm - 0.65, tm + 0.65, 3.9, 5.2, 0.22);
        edgeGlass(P.glass, e, tm - 0.65, tm + 0.65, 1.0, 2.35, 0.20);
      }
    }
    // Cantilevered timber observation deck & railings on long edge
    const obsEdge = [...p.edges].sort((a, b) => b.len - a.len)[0];
    edgeBox(P.timberDark, obsEdge, 0.8, obsEdge.len - 0.8, 0.02, 2.4, 2.70, 3.02);
    // Horizontal top & mid rails + balusters
    edgeBox(P.timber, obsEdge, 0.8, obsEdge.len - 0.8, 2.22, 2.40, 3.92, 4.06);
    edgeBox(P.timber, obsEdge, 0.8, obsEdge.len - 0.8, 2.24, 2.38, 3.42, 3.52);
    for (let t = 1.0; t <= obsEdge.len - 0.9; t += 2.2) {
      edgeBox(P.timberDark, obsEdge, t - 0.12, t + 0.12, 2.05, 2.32, min(0, sk * 0.2), 4.04);
    }
    // Welcoming timber entrance porch canopy on opposite long edge
    const entryEdge = [...p.edges].sort((a, b) => b.len - a.len)[1];
    if (entryEdge) {
      const tm = entryEdge.len / 2;
      edgeBox(P.stoneLight, entryEdge, tm - 1.8, tm + 1.8, 0.02, 1.8, min(-0.2, sk * 0.2), 0.35);
      edgeGlass(P.timberDark, entryEdge, tm - 0.9, tm + 0.9, 0.35, 2.45, 0.22);
      addCanopy(P.timberDark, P.cedar, entryEdge, tm, 4.0, 1.7, 2.65, 0.28, { posts: true, yGround: 0.32 });
    }
    // Deep overhanging terracotta gable roof + nature-reserve dormer + stone chimney
    const frame = principalFrame(p.shapes[0].outer);
    addPitchedRoof(P.tile, P.cedar, P.timberDark, frame, top, 2.8, { overhang: 0.82, ribStep: 5.5 });
    const pole = findPole(p.shapes[0]);
    const ca = cos(frame.ang), sa = sin(frame.ang);
    obox(P.cedar, pole.x - 1.8 * ca, pole.y - 1.8 * sa + 1.6, frame.ang, 2.8, 2.4, top + 0.8, top + 2.55, { gable: 0.95, roofMat: P.tileDark });
    obox(P.ashlarWarm, pole.x + 2.4, pole.y - 1.4, frame.ang, 1.25, 1.25, top + 0.5, top + 4.1, { roof: P.stoneLight });
    obox(P.stoneCream, pole.x + 2.4, pole.y - 1.4, frame.ang, 1.55, 1.55, top + 4.0, top + 4.3, { roof: P.tileDark });
    break;
  }

  // ---- 4. Tanatorio Nereo ----
  case "sports_coastal_04": {
    const top = 14.5;
    parts[0].top = top;
    buildEdges(parts);
    const p = parts[0];
    // Dignified dark granite plinth & serene Cantabrian cream sandstone upper mass
    drawWalls(P.granite, p.edges, sk, 3.6);
    drawWalls(P.sandstone, p.edges, 3.6, top);
    band(P.bronze, p.edges, 3.45, 3.82, 0.01, 0.28);
    band(P.stoneCream, p.edges, top - 0.55, top + 0.10, 0.01, 0.34);

    // Warm vertical cedar-timber louver fins & calm glazed chapel bays on major edges
    for (const e of p.edges) {
      if (e.len < 4.2) continue;
      const bays = max(1, floor((e.len - 1.6) / 6.2));
      for (let k = 0; k < bays; k++) {
        const tm = mix(2.2, e.len - 2.2, bays === 1 ? 0.5 : k / (bays - 1));
        const bw = min(2.6, e.len * 0.45);
        edgeGlass(P.glass, e, tm - bw / 2, tm + bw / 2, 4.8, top - 1.4, 0.20);
        // Subtle vertical timber privacy louver fins framing each tall window
        edgeBox(P.timber, e, tm - bw / 2 - 0.22, tm - bw / 2 - 0.02, 0.02, 0.32, 4.6, top - 1.2);
        edgeBox(P.timber, e, tm + bw / 2 + 0.02, tm + bw / 2 + 0.22, 0.02, 0.32, 4.6, top - 1.2);
      }
      if (e.road && e.len > 6.5) {
        edgeGlass(P.glassLobby, e, 1.0, e.len - 1.0, 0.15, 3.25, 0.21);
        addCanopy(P.stoneCream, P.timber, e, e.len / 2, min(14.0, e.len - 1.2), 2.1, 3.48, 0.42, { posts: true });
      }
    }

    const sh = p.shapes[0];
    tri2D(P.concLight, sh.outer, sh.holes, top);
    addParapet(P.sandstone, P.stoneCream, sh, top, top + 0.78, 0.52, 0.26, 0.14);
    const pole = findPole(sh);
    if (pole.r > 4.5) {
      const ang = principalFrame(sh.outer).ang;
      obox(P.stoneCream, pole.x, pole.y, ang, min(16, pole.r * 1.15), min(10, pole.r * 0.78), top, top + 1.5, { roof: P.zinc });
      obox(P.glassCler, pole.x, pole.y, ang, min(13, pole.r * 0.92), min(7, pole.r * 0.55), top + 1.5, top + 2.5, { roof: P.whiteSteel });
    }
    break;
  }

  // ---- 5. Centro de Interpretación del Litoral «Vital Alsar» ----
  case "sports_coastal_05":
    buildCoastalBattery({ hasMuseumPavilion: true, wallH: 4.8 });
    break;

  // ---- 6. Depósito de Aguas Mac Mahón ----
  case "sports_coastal_06":
    buildWaterReservoir({ wallMat: P.ashlar, grassCap: true, buttressSpacing: 8.0, valves: 1, roofMat: P.tile, bumpH: 4.4 });
    break;

  // ---- 7. Depósito Municipal de Aguas de Arna ----
  case "sports_coastal_07":
    buildWaterReservoir({ wallMat: P.ashlarWarm, grassCap: false, buttressSpacing: 7.5, valves: 1, roofMat: P.tile, bumpH: 4.5 });
    break;

  // ---- 8. Pabellón de Servicios ----
  case "sports_coastal_08":
    buildSportsHall({ wallMain: P.concLight, baseMat: P.cedar, roofMat: P.zinc, ribMat: P.steelLight, vault: false, minH: 6.8, rise: 1.8, skylight: true });
    break;

  // ---- 9. Depósito de aguas del Avellano ----
  case "sports_coastal_09":
    buildWaterReservoir({ wallMat: P.ashlar, grassCap: true, buttressSpacing: 9.5, valves: 2, roofMat: P.tile, bumpH: 5.2 });
    break;

  // ---- 10. Pabellón polideportivo Maria Blanchard ----
  case "sports_coastal_10":
    buildSportsHall({ wallMain: P.plasterWhite, baseMat: P.brick, roofMat: P.zinc, ribMat: P.steel, vault: true, minH: 8.8, rise: 3.2 });
    break;

  // ---- 11. Depósito Municipal de Agua de La Atalaya ----
  case "sports_coastal_11":
    buildWaterReservoir({ wallMat: P.ashlarWarm, grassCap: true, buttressSpacing: 7.8, valves: 1, roofMat: P.slate, bumpH: 4.5 });
    break;

  // ---- 12. Sección Fiscal Muelle de Santander (19.5 m port customs tower!) ----
  case "sports_coastal_12": {
    const top = 19.5;
    parts[0].top = top;
    buildEdges(parts);
    const p = parts[0];
    // Ground dark granite plinth + double-height customs lobby
    drawWalls(P.granite, p.edges, sk, 4.2);
    drawWalls(P.stoneCream, p.edges, 4.2, top);
    band(P.steel, p.edges, 4.05, 4.45, 0.01, 0.30);
    band(P.steel, p.edges, top - 0.55, top + 0.15, 0.01, 0.36);

    // Rhythmic maritime office ribbon windows + projecting horizontal brise-soleil blades
    for (const e of p.edges) {
      if (e.road) {
        edgeGlass(P.glassLobby, e, 1.4, e.len - 1.4, 0.1, 3.6, 0.22);
        addCanopy(P.steel, P.whiteSteel, e, e.len / 2, e.len - 1.6, 2.2, 3.78, 0.38, { posts: true });
      } else {
        edgeGlass(P.glassLobby, e, 2.0, e.len - 2.0, 0.9, 3.2, 0.20);
      }
      for (let y = 5.0; y + 2.0 <= top - 1.0; y += 3.2) {
        edgeGlass(P.glass, e, 0.85, e.len - 0.85, y, y + 1.85, 0.20);
        // Projecting brise-soleil sun-shade fin
        edgeBox(P.steelLight, e, 0.75, e.len - 0.75, 0.02, 0.38, y + 1.85, y + 2.02);
        // Vertical mullions
        const mCount = max(2, floor((e.len - 1.7) / 3.0) + 1);
        for (let k = 0; k < mCount; k++) {
          const t = mix(0.95, e.len - 0.95, k / (mCount - 1));
          edgeBox(P.steel, e, t - 0.08, t + 0.08, 0.02, 0.30, y - 0.05, y + 2.0);
        }
      }
    }
    const sh = p.shapes[0];
    tri2D(P.concLight, sh.outer, sh.holes, top);
    addParapet(P.stoneCream, P.steel, sh, top, top + 0.95, 0.48, 0.24, 0.12);
    // Steel roof crown frame + maritime radar/communications mast
    const frame = principalFrame(sh.outer);
    const pole = findPole(sh);
    obox(P.concLight, pole.x, pole.y, frame.ang, min(9.5, frame.lenU * 0.52), min(7.0, frame.lenV * 0.48), top, top + 2.3, { roof: P.zinc });
    band(P.steel, sh.edges, top + 0.95, top + 1.25, -0.45, 0.25);
    cyl(P.whiteSteel, pole.x, pole.y, 0.24, 0.10, top + 2.3, top + 8.6, 6, { cap: true });
    s.bar(P.steel, at(pole.x - 1.5, pole.y, top + 6.8), at(pole.x + 1.5, pole.y, top + 6.8), 0.16, 0.16);
    break;
  }

  // ---- 13. Futbox (14 m modern indoor football arena!) ----
  case "sports_coastal_13":
    buildSportsHall({
      wallMain: P.whiteSteel,
      baseMat: P.steel,
      roofMat: P.zinc,
      ribMat: P.zincDark,
      accentMat: P.futboxGreen,
      vault: false,
      skylight: true,
      minH: 14.0,
      rise: 2.8,
      canopyMat: P.futboxGreen,
    });
    break;

  // ---- 14. Antigua batería costera de Cabo Menor ----
  case "sports_coastal_14":
    buildCoastalBattery({ hasMuseumPavilion: false, bunkerCap: true, wallH: 6.5 });
    break;

  // ---- 15. Subestación El Puerto (14.5 m industrial substation hall!) ----
  case "sports_coastal_15": {
    const top = 14.5;
    parts[0].top = top;
    buildEdges(parts);
    const p = parts[0];
    drawWalls(P.concDark, p.edges, sk, 1.4);
    drawWalls(P.brick, p.edges, 1.4, 5.2);
    drawWalls(P.concLight, p.edges, 5.2, top);
    band(P.concDark, p.edges, 5.05, 5.45, 0.01, 0.28);
    band(P.steel, p.edges, top - 0.55, top + 0.16, 0.01, 0.34);
    addPilasters(P.steel, p.edges, 1.4, top + 0.08, { spacing: 7.4, width: 0.58, depth: 0.36 });

    for (const e of p.edges) {
      if (e.len < 6.0) continue;
      if (e.road) {
        for (const frac of [0.3, 0.7]) {
          const tm = e.len * frac;
          edgeBox(P.steel, e, tm - 2.9, tm + 2.9, 0.02, 0.26, 0.05, 4.8);
          edgeGlass(P.louver, e, tm - 2.6, tm + 2.6, 0.12, 4.55, 0.28);
          addCanopy(P.steel, P.zincDark, e, tm, 6.4, 1.6, 4.88, 0.32, { posts: false });
        }
      }
      // Tall upper louver vent bays
      const nB = max(2, floor((e.len - 2.0) / 7.5));
      for (let k = 0; k < nB; k++) {
        const tm = mix(3.2, e.len - 3.2, nB === 1 ? 0.5 : k / (nB - 1));
        edgeBox(P.concDark, e, tm - 2.1, tm + 2.1, 0.02, 0.22, 7.6, 12.2);
        edgeGlass(P.louver, e, tm - 1.8, tm + 1.8, 7.9, 11.9, 0.24);
      }
    }

    const sh = p.shapes[0];
    tri2D(P.conc, sh.outer, sh.holes, top);
    addParapet(P.concLight, P.steel, sh, top, top + 0.78, 0.48, 0.22);
    // Rooftop HV steel busbar gantry frame & ceramic insulator stacks!
    const pole = findPole(sh);
    const frame = principalFrame(sh.outer);
    const ca = cos(frame.ang), sa = sin(frame.ang);
    const gp = (u, v, y) => at(pole.x + u * ca - v * sa, pole.y + u * sa + v * ca, y);
    for (const u of [-9, 0, 9]) {
      s.bar(P.steelLight, gp(u, -5.5, top), gp(u, -5.5, top + 4.8), 0.34, 0.34);
      s.bar(P.steelLight, gp(u, 5.5, top), gp(u, 5.5, top + 4.8), 0.34, 0.34);
      s.bar(P.steelLight, gp(u, -6.2, top + 4.4), gp(u, 6.2, top + 4.4), 0.32, 0.32);
      for (const v of [-3.5, 0, 3.5]) {
        cyl(P.brickWarm, pole.x + u * ca - v * sa, pole.y + u * sa + v * ca, 0.24, 0.16, top, top + 2.1, 6, { cap: true });
      }
    }
    break;
  }

  // ---- 16. Base estratégica de salvamento y lucha contra la contaminación ----
  case "sports_coastal_16": {
    const top = 7.8;
    parts[0].top = top;
    buildEdges(parts);
    const p = parts[0];
    drawWalls(P.concDark, p.edges, sk, 1.3);
    drawWalls(P.whiteSteel, p.edges, 1.3, top);
    // Iconic Salvamento Marítimo rescue-orange upper fascia ribbon!
    band(P.rescueOrange, p.edges, top - 1.15, top - 0.18, 0.01, 0.26);
    band(P.steel, p.edges, top - 0.18, top + 0.16, 0.01, 0.32);
    addPilasters(P.zincMid, p.edges, 1.3, top - 0.18, { spacing: 7.5, width: 0.48, depth: 0.30 });
    addClerestoryRibbon(P.glassCler, P.steel, p.edges, top - 2.6, top - 1.28, { spacing: 3.4 });

    // Wide boat/equipment hangar doors facing road edges
    for (const e of p.edges) {
      if (e.len < 9.0) continue;
      if (e.road || e.len > 30) {
        const nD = e.len > 35 ? 3 : 2;
        for (let k = 0; k < nD; k++) {
          const tm = mix(6.5, e.len - 6.5, nD === 1 ? 0.5 : k / (nD - 1));
          edgeBox(P.steel, e, tm - 3.0, tm + 3.0, 0.02, 0.22, 0.05, 4.9);
          edgeGlass(P.zincDark, e, tm - 2.7, tm + 2.7, 0.12, 4.65, 0.24);
          addCanopy(P.rescueOrange, P.steel, e, tm, 6.8, 1.9, 4.95, 0.34, { posts: false });
        }
      }
    }

    const sh = p.shapes[0];
    const frame = principalFrame(sh.outer);
    if (isRectLike(sh.outer)) {
      addPitchedRoof(P.zinc, P.whiteSteel, P.steelLight, frame, top, 2.6, { skylight: true });
    } else {
      tri2D(P.zinc, sh.outer, sh.holes, top);
      addParapet(P.whiteSteel, P.steel, sh, top, top + 0.55, 0.44, 0.22);
      const pole = findPole(sh);
      if (pole.r > 6) obox(P.glassCler, pole.x, pole.y, frame.ang, min(26, pole.r * 1.4), 5.0, top, top + 1.35, { roof: P.whiteSteel });
      // Maritime radar & VHF mast
      cyl(P.whiteSteel, pole.x + 12, pole.y, 0.22, 0.10, top, top + 7.2, 6, { cap: true });
      obox(P.rescueOrange, pole.x + 12, pole.y, frame.ang, 1.8, 0.4, top + 7.0, top + 7.45, { roof: P.whiteSteel });
    }
    break;
  }

  // ---- 17. Pistas tenis y padel cubiertas ----
  case "sports_coastal_17": {
    parts[0].top = max(8.2, up + 5.6); // Main covered court hall (66x80 m)
    parts[1].top = max(8.8, up + 6.4); // Clubhouse / viewing gallery
    buildEdges(parts);

    // p0: dramatic covered sports court canopy hall
    const p0 = parts[0];
    drawWalls(P.granite, p0.edges, sk, min(1.0, up + 0.2));
    drawWalls(P.plasterWhite, p0.edges, min(1.0, up + 0.2), 4.4);
    drawWalls(P.glassCler, p0.edges, 4.4, p0.top - 0.65);
    drawWalls(P.whiteSteel, p0.edges, p0.top - 0.65, p0.top);
    addPilasters(P.whiteSteel, p0.edges, sk * 0.2, p0.top + 0.15, { spacing: 7.5, width: 0.54, depth: 0.38 });
    band(P.aquaTeal, p0.edges, p0.top - 0.68, p0.top - 0.22, 0.01, 0.24);
    for (const sh of p0.shapes) {
      tri2D(P.zinc, sh.outer, sh.holes, p0.top);
      addParapet(P.whiteSteel, P.steelLight, sh, p0.top, p0.top + 0.52, 0.44, 0.20);
      // Vaulted court canopy bays crowning the main indoor court hall cleanly inside footprint!
      const frame = principalFrame(sh.outer);
      const pole = findPole(sh);
      const ca = cos(frame.ang), sa = sin(frame.ang);
      for (const offV of [-11, 11]) {
        const vx = pole.x - offV * sa, vy = pole.y + offV * ca;
        if (!boxFitsInShape(vx, vy, 16, 7.5, frame.ang, sh, 2.0)) continue;
        const subFrame = { ang: frame.ang, u0: vx * ca + vy * sa - 16, u1: vx * ca + vy * sa + 16, v0: -vx * sa + vy * ca - 7.5, v1: -vx * sa + vy * ca + 7.5 };
        addBarrelVault(P.zinc, P.glassCler, P.whiteSteel, subFrame, p0.top + 0.05, 3.0, { segs: 8, ribStep: 8.0, overhang: 0.2 });
      }
    }

    // p1: crisp white/timber clubhouse & viewing gallery
    const p1 = parts[1];
    drawWalls(P.granite, p1.edges, sk, 1.0);
    drawWalls(P.cedar, p1.edges, 1.0, 4.4);
    drawWalls(P.plasterWhite, p1.edges, 4.4, p1.top);
    addClerestoryRibbon(P.glassLobby, P.steel, p1.edges, 4.8, p1.top - 0.9, { spacing: 3.0 });
    band(P.whiteSteel, p1.edges, p1.top - 0.35, p1.top + 0.15, 0.01, 0.32);
    for (const sh of p1.shapes) {
      tri2D(P.concLight, sh.outer, sh.holes, p1.top);
      addParapet(P.plasterWhite, P.steel, sh, p1.top, p1.top + 0.65, 0.40, 0.20);
    }
    break;
  }

  // ---- 18. Planta de Experimentación en Acuicultura de Peces (El Bocal) ----
  case "sports_coastal_18":
    buildAquaculture({ tankDeckIndex: 0 });
    break;

  // ---- 19. Tanques de cultivo (El Bocal circular tank array!) ----
  case "sports_coastal_19":
    buildAquaculture({ tankDeckIndex: 0 });
    break;

  // ---- 20. Polideportivo Numancia (skirt -9.18 m escarpment!) ----
  case "sports_coastal_20":
    buildSportsHall({ wallMain: P.plasterWhite, baseMat: P.brick, roofMat: P.zinc, ribMat: P.whiteSteel, vault: true, minH: 9.0, rise: 3.2 });
    break;

  // ---- 21. Pabellón Central (12-part landmark complex with 34v curved rotunda!) ----
  case "sports_coastal_21": {
    parts.forEach((p) => {
      if (p.top <= 4.2) p.top = max(4.8, up + 3.2);
      else p.top = max(p.top, up + 3.6);
    });
    buildEdges(parts);

    for (const p of parts) {
      const top = p.top;
      const isRotunda = p.shapes[0]?.outer.length >= 24;
      const isTallFin = top >= 19.5;
      drawWalls(P.granite, p.edges, sk, min(1.6, top * 0.22));
      drawWalls(isTallFin ? P.steel : P.concLight, p.edges, min(1.6, top * 0.22), top);
      if (isRotunda) {
        // Clean smooth ribbon bands & sparse curved-drum glass without heavy faceted mullion boxes!
        ribbonBand(P.cedar, p.edges, 1.6, 3.6, 0.14);
        ribbonBand(P.glassCler, p.edges, top - 2.0, top - 0.55, 0.18);
        ribbonBand(P.whiteSteel, p.edges, top - 0.42, top + 0.12, 0.24);
        // Place vertical white-steel drum fins every 4th vertex
        for (let ei = 0; ei < p.edges.length; ei += 4) {
          const e = p.edges[ei];
          if (!e.isHole && e.buriedH < top - 1.0) edgeBox(P.whiteSteel, e, 0, min(0.35, e.len), 0.01, 0.30, 1.6, top + 0.10);
        }
      } else {
        if (top >= 7.0 && !isTallFin) {
          ribbonBand(P.cedar, p.edges, 1.6, min(4.2, top * 0.4), 0.14);
          addClerestoryRibbon(P.glassCler, P.steel, p.edges, top - 2.1, top - 0.55, { spacing: 7.0, minEdge: 4.5 });
        } else if (isTallFin) {
          addClerestoryRibbon(P.glass, P.whiteSteel, p.edges, 5.0, top - 1.2, { spacing: 5.0, minEdge: 3.0 });
        }
        ribbonBand(P.whiteSteel, p.edges, top - 0.38, top + 0.14, 0.24);
        if (top >= 11.0 && !isTallFin) {
          addPilasters(P.whiteSteel, p.edges, sk * 0.2, top + 0.1, { spacing: 10.0, width: 0.46, depth: 0.28, minLen: 8.5 });
        }
      }

      for (const sh of p.shapes) {
        if (isRotunda) {
          tri2D(P.zinc, sh.outer, sh.holes, top);
          const pole = findPole(sh);
          if (pole.r > 2.5) cyl(P.zincMid, pole.x, pole.y, pole.r * 0.85, 0.4, top, top + 2.6, 12, { cap: true });
        } else if (sh.holes.length === 0 && isRectLike(sh.outer) && top >= 10.5 && top <= 15.0) {
          addPitchedRoof(P.zinc, P.concLight, P.steelLight, principalFrame(sh.outer), top, 1.8, { skylight: true, overhang: 0.35 });
        } else {
          tri2D(P.conc, sh.outer, sh.holes, top);
          ribbonBand(P.steelLight, sh.edges, top, top + 0.46, 0.12);
        }
      }
    }
    break;
  }

  // ---- 22. Subestación eléctrica de Las Llamas ----
  case "sports_coastal_22": {
    const top = 6.8;
    parts[0].top = top;
    buildEdges(parts);
    const p = parts[0];
    drawWalls(P.concDark, p.edges, sk, 1.2);
    drawWalls(P.concWarm, p.edges, 1.2, top);
    band(P.steel, p.edges, top - 0.42, top + 0.14, 0.01, 0.30);
    addPilasters(P.steel, p.edges, 1.2, top + 0.08, { spacing: 7.0, width: 0.52, depth: 0.30 });
    for (const e of p.edges) {
      if (e.len < 6.0) continue;
      if (e.road) {
        for (const frac of [0.28, 0.72]) {
          const tm = e.len * frac;
          edgeBox(P.steel, e, tm - 2.8, tm + 2.8, 0.02, 0.24, 0.05, 4.4);
          edgeGlass(P.louver, e, tm - 2.5, tm + 2.5, 0.12, 4.15, 0.26);
          addCanopy(P.steel, P.zincDark, e, tm, 6.2, 1.5, 4.48, 0.30, { posts: false });
        }
      } else if (e.len >= 10.0) {
        const tm = e.len / 2;
        edgeGlass(P.louver, e, tm - 3.2, tm + 3.2, 2.8, 5.2, 0.22);
      }
    }
    const sh = p.shapes[0];
    tri2D(P.conc, sh.outer, sh.holes, top);
    addParapet(P.concWarm, P.steel, sh, top, top + 0.62, 0.44, 0.22);
    const pole = findPole(sh);
    const frame = principalFrame(sh.outer);
    const ca = cos(frame.ang), sa = sin(frame.ang);
    for (const u of [-7, 7]) {
      const x1 = pole.x + u * ca - 4 * sa, y1 = pole.y + u * sa + 4 * ca;
      const x2 = pole.x + u * ca + 4 * sa, y2 = pole.y + u * sa - 4 * ca;
      s.bar(P.steelLight, at(x1, y1, top), at(x1, y1, top + 3.8), 0.30, 0.30);
      s.bar(P.steelLight, at(x2, y2, top), at(x2, y2, top + 3.8), 0.30, 0.30);
      s.bar(P.steelLight, at(x1, y1, top + 3.4), at(x2, y2, top + 3.4), 0.28, 0.28);
    }
    break;
  }

  // ---- 23. Pabellón Polideportivo Marcelino Botín (uphill: 5.85 m!!) ----
  case "sports_coastal_23":
    buildSportsHall({
      wallMain: P.plasterWhite,
      baseMat: P.brickWarm,
      roofMat: P.zinc,
      ribMat: P.steel,
      vault: false,
      skylight: false,
      noFallbackSkylight: true,
      minH: 11.4,
      rise: 2.6,
    });
    // Crown the main rectangular court bay inside the curved-end footprint with a barrel vault!
    {
      const sh = parts[0].shapes[0];
      const frame = principalFrame(sh.outer);
      const pole = findPole(sh);
      const ca = cos(frame.ang), sa = sin(frame.ang);
      const pu = pole.x * ca + pole.y * sa, pv = -pole.x * sa + pole.y * ca;
      for (const [hu, hv] of [[15, 8.2], [12, 7.2], [9.5, 6.2]]) {
        if (boxFitsInShape(pole.x, pole.y, hu, hv, frame.ang, sh, 0.8)) {
          const sub = { ang: frame.ang, u0: pu - hu, u1: pu + hu, v0: pv - hv, v1: pv + hv };
          addBarrelVault(P.zinc, P.plasterWhite, P.steel, sub, parts[0].top + 0.1, 2.7, { segs: 8, ribStep: 7.0, overhang: 0.2 });
          break;
        }
      }
    }
    break;

  // ---- 24. Club deportivo San Agustín (5 parts, p4 slit-hole cleanly decomposed!) ----
  case "sports_coastal_24": {
    parts[0].top = max(8.8, up + 5.8); // Main gym hall
    for (let i = 1; i < parts.length; i++) parts[i].top = max(5.2, up + 3.4);
    buildEdges(parts);

    parts.forEach((p, idx) => {
      const top = p.top;
      drawWalls(P.granite, p.edges, sk, min(1.2, top * 0.25));
      drawWalls(idx === 0 ? P.brickWarm : P.sandstone, p.edges, min(1.2, top * 0.25), min(4.2, top - 1.2));
      drawWalls(P.plasterWhite, p.edges, min(4.2, top - 1.2), top);
      addClerestoryRibbon(P.glassCler, P.steel, p.edges, max(2.2, top - 2.0), top - 0.52, { spacing: 5.5, minEdge: 3.4 });
      ribbonBand(P.steel, p.edges, top - 0.36, top + 0.14, 0.22);
      if (idx === 0) {
        addPilasters(P.whiteSteel, p.edges, sk * 0.2, top + 0.12, { spacing: 6.5, width: 0.48, depth: 0.32 });
        addBarrelVault(P.zinc, P.plasterWhite, P.whiteSteel, principalFrame(p.shapes[0].outer), top, 2.9, { segs: 10, ribStep: 6.5 });
      } else {
        for (const sh of p.shapes) {
          tri2D(P.zinc, sh.outer, sh.holes, top);
          ribbonBand(P.steelLight, sh.edges, top, top + 0.46, 0.10);
        }
      }
    });
    break;
  }

  // ---- 25. Move & Go (13-part wellness & natatorium complex, skirt -10.44 to uphill +5.7!) ----
  case "sports_coastal_25": {
    parts.forEach((p) => {
      if (p.top <= 4.2) p.top = 7.4;
      else if (p.top <= 7.8) p.top = 9.0;
      else p.top = max(p.top, 11.4);
    });
    buildEdges(parts);

    parts.forEach((p, idx) => {
      const top = p.top;
      const isHero = idx === 7; // 14 m main natatorium/arena hall
      drawWalls(P.granite, p.edges, sk, min(4.6, top * 0.5));
      drawWalls(isHero ? P.whiteSteel : P.concLight, p.edges, min(4.6, top * 0.5), top);
      if (top >= 8.5) {
        ribbonBand(P.cedar, p.edges, 4.6, min(6.6, top - 1.5), 0.16);
        addClerestoryRibbon(P.glassAqua, P.steel, p.edges, top - 2.6, top - 0.68, { spacing: 5.8, minEdge: 4.5 });
      }
      ribbonBand(P.steelLight, p.edges, top - 0.38, top + 0.14, 0.24);
      if (isHero) {
        addPilasters(P.steel, p.edges, 4.5, top + 0.1, { spacing: 7.5, width: 0.50, depth: 0.32, minLen: 5.5 });
      }
      const roadE = p.edges.find((e) => !e.isHole && e.road && e.len >= 5.5);
      if (roadE) {
        edgeGlass(P.glassLobby, roadE, 0.8, roadE.len - 0.8, max(0.5, up * 0.6), min(top - 0.8, max(4.2, up + 2.8)), 0.22);
        addCanopy(P.aquaTeal, P.timber, roadE, roadE.len / 2, roadE.len - 0.8, 2.0, min(top - 0.6, max(4.4, up + 3.0)), 0.34, { posts: true });
      }
      for (const sh of p.shapes) {
        if (isHero && sh.holes.length === 0) {
          addBarrelVault(P.zinc, P.whiteSteel, P.steel, principalFrame(sh.outer), top, 2.9, { segs: 10, ribStep: 7.0, overhang: 0.35 });
        } else {
          tri2D(top >= 11 ? P.zinc : P.conc, sh.outer, sh.holes, top);
          ribbonBand(P.steelLight, sh.edges, top, top + 0.44, 0.10);
        }
      }
    });
    break;
  }

  // ---- 26. Estación de bombeo de Mataleñas (charming octagonal coastal stone pavilion!) ----
  case "sports_coastal_26": {
    const top = 4.9;
    parts[0].top = top;
    buildEdges(parts);
    const p = parts[0];
    drawWalls(P.ashlarDark, p.edges, sk, 1.15);
    drawWalls(P.ashlarWarm, p.edges, 1.15, top);
    ribbonBand(P.stoneCream, p.edges, 0.98, 1.28, 0.20);
    ribbonBand(P.stoneCream, p.edges, top - 0.38, top + 0.08, 0.24);
    for (let i = 0; i < p.edges.length; i++) {
      const e = p.edges[i];
      // Vertical dressed corner quoin strip
      edgeBox(P.stoneLight, e, 0, min(0.32, e.len * 0.28), 0.01, 0.18, 1.28, top - 0.38);
      // Eaves corbel dentil
      if (e.len >= 1.2) edgeBox(P.ashlarDark, e, e.len * 0.38, e.len * 0.62, 0.01, 0.26, top - 0.62, top - 0.38);
      if (e.len < 2.2) continue;
      if (i === 0) {
        edgeBox(P.stoneLight, e, 0.32, e.len - 0.32, 0.01, 0.20, 0.05, 3.0);
        edgeGlass(P.iron, e, 0.52, e.len - 0.52, 0.1, 2.75, 0.22);
      } else {
        edgeBox(P.stoneLight, e, 0.42, e.len - 0.42, 0.01, 0.20, 1.95, 3.85);
        edgeGlass(P.louver, e, 0.62, e.len - 0.62, 2.15, 3.65, 0.22);
      }
    }
    const sh = p.shapes[0];
    const pole = findPole(sh);
    // Conical coastal slate cap roof with stone eaves ring + bronze finial vent
    const outerRing = ccw(sh.outer).map(([x, y]) => [x, y]);
    const eave = outerRing.map(([x, y]) => [mix(pole.x, x, 1.15), mix(pole.y, y, 1.15)]);
    const apex = at(pole.x, pole.y, top + 2.10);
    for (let i = 0; i < eave.length; i++) {
      const j = (i + 1) % eave.length;
      s.tri(P.slate, at(...eave[i], top - 0.08), at(...eave[j], top - 0.08), apex);
      s.bar(P.zincDark, at(...eave[i], top - 0.04), apex, 0.08, 0.08);
    }
    tri2DBottom(P.timberDark, eave, top - 0.08);
    cyl(P.bronze, pole.x, pole.y, 0.42, 0.36, top + 1.65, top + 2.15, 8, { cap: true });
    cyl(P.bronze, pole.x, pole.y, 0.24, 0.14, top + 2.15, top + 2.65, 8, { cap: true });
    break;
  }

  // ---- 27. Batería Sandoval (La Magdalena coastal stone fortification) ----
  case "sports_coastal_27":
    buildCoastalBattery({ hasMuseumPavilion: false, bunkerCap: true, wallH: 4.8 });
    break;

  default:
    throw new Error(`Unhandled key: ${which}`);
}

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, glb(s));
