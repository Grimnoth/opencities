// 55 museum-grade historic & Belle Époque 3D buildings for Santander's
// Puertochico, Tetuán, Paseo de Canalejas, Menéndez Pelayo, Reina Victoria,
// Pérez Galdós & San Martín district (`hist-puertochico`):
//   node site/scripts/art/santander-hist-puertochico.mjs <key> <out.glb>
//
// Architectural guarantees:
// - Strict OpenCities "surface #hex" materials only (zero bare #hex).
// - Zero z-fighting under 0.10 m decimeter quantization: all glazing >= +0.20 m
//   outward along CCW normals; all cornices, stringcourses, quoins, window
//   pediments, pilasters, balconies, corbels, and awnings are closed 3D solids
//   with non-overlapping vertical/horizontal envelopes and return faces.
// - Zero floating on steep Santander hillslopes: dressed ashlar stone retaining
//   plinths (with stepped foundation water-tables & deep-slope stone buttresses)
//   anchor cleanly down below m.skirt (<= -1.8 m).
// - Buried internal shared-seam culling & concave-safe hipped/mansard roofs.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-hist-puertochico.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-hist-puertochico.mjs <key> <out.glb>");
  process.exit(1);
}

const s = shape();
const at = (e, n, y) => [e, y, -n];

const triCount = () => {
  let verts = 0;
  for (const arr of s.sets.values()) verts += arr.length / 3;
  return verts / 3;
};

// ---------- Deterministic Hash & Helpers ----------
const hashInt = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
};
const hash01 = (str) => (hashInt(str) % 10000) / 10000;
const pick = (arr, t) => arr[min(arr.length - 1, floor(t * arr.length))];

// ---------- 2D Polygon & Geometry Helpers ----------
const area2 = (p) =>
  p.reduce((t, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return t + x * b - a * y;
  }, 0) / 2;

const normalizePoly = (rawPts, roadEdges = []) => {
  let pts = rawPts.map(([x, y]) => [x, y]);
  let roadSet = new Set(roadEdges);
  if (area2(pts) < 0) {
    const n = pts.length;
    pts = [...pts].reverse();
    const mapped = new Set();
    for (const ei of roadSet) mapped.add((n - 2 - ei + n) % n);
    roadSet = mapped;
  }
  const clean = [];
  const cleanRoad = new Set();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (hypot(b[0] - a[0], b[1] - a[1]) >= 0.04) {
      if (roadSet.has(i)) cleanRoad.add(clean.length);
      clean.push(a);
    }
  }
  if (clean.length < 3 || abs(area2(clean)) < 0.05) return { pts, roadSet };
  return { pts: clean, roadSet: cleanRoad };
};

const pointInPoly = (pt, poly) => {
  let inside = false;
  const [px, py] = pt;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const distToPolyEdges = (pt, poly) => {
  let best = Infinity;
  const [px, py] = pt;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    let t = l2 > 1e-8 ? ((px - a[0]) * dx + (py - a[1]) * dy) / l2 : 0;
    t = max(0, min(1, t));
    const d = hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
    if (d < best) best = d;
  }
  return best;
};

const pointInOrOnPoly = (pt, poly, eps = 0.22) =>
  distToPolyEdges(pt, poly) <= eps || pointInPoly(pt, poly);

const interiorCenter = (poly) => {
  const cx = poly.reduce((t, p) => t + p[0], 0) / poly.length;
  const cy = poly.reduce((t, p) => t + p[1], 0) / poly.length;
  if (pointInPoly([cx, cy], poly) && distToPolyEdges([cx, cy], poly) >= 1.2) {
    return { pt: [cx, cy], radius: distToPolyEdges([cx, cy], poly) };
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of poly) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  let bestPt = [cx, cy], bestD = -1;
  const steps = 9;
  for (let ix = 1; ix < steps; ix++) {
    for (let iy = 1; iy < steps; iy++) {
      const cand = [mix(x0, x1, ix / steps), mix(y0, y1, iy / steps)];
      if (!pointInPoly(cand, poly)) continue;
      const d = distToPolyEdges(cand, poly);
      if (d > bestD) { bestD = d; bestPt = cand; }
    }
  }
  return { pt: bestPt, radius: bestD };
};

const segInter = (a, b, c, d) => {
  const cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = cr(c, d, a), d2 = cr(c, d, b), d3 = cr(a, b, c), d4 = cr(a, b, d);
  return (
    ((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
    ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6))
  );
};

// Strictly concave-safe polygon insetter with edge orientation, interior containment & self-intersection checks
const insetPoly = (o, dist) => {
  const n = o.length;
  if (n < 3) return null;
  const out = [];
  for (let i = 0; i < n; i++) {
    const prev = o[(i - 1 + n) % n], cur = o[i], next = o[(i + 1) % n];
    const e1x = cur[0] - prev[0], e1y = cur[1] - prev[1], l1 = hypot(e1x, e1y) || 1;
    const e2x = next[0] - cur[0], e2y = next[1] - cur[1], l2 = hypot(e2x, e2y) || 1;
    const n1x = -e1y / l1, n1y = e1x / l1;
    const n2x = -e2y / l2, n2y = e2x / l2;
    const bx = n1x + n2x, by = n1y + n2y, bl = hypot(bx, by);
    if (bl < 0.22) {
      out.push([cur[0] + n2x * dist, cur[1] + n2y * dist]);
    } else {
      const cosHalf = (n1x * bx + n1y * by) / bl;
      const scale = min(dist / max(cosHalf, 0.35), dist * 2.0);
      out.push([cur[0] + (bx / bl) * scale, cur[1] + (by / bl) * scale]);
    }
  }
  const origArea = area2(o);
  if (area2(out) < max(4.0, origArea * 0.14)) return null;
  for (let i = 0; i < n; i++) {
    if (!pointInPoly(out[i], o)) return null;
    const a = o[i], b = o[(i + 1) % n], c = out[i], d = out[(i + 1) % n];
    // Edge direction must stay positively aligned and slope quad must not cross outside
    if ((b[0] - a[0]) * (d[0] - c[0]) + (b[1] - a[1]) * (d[1] - c[1]) <= 0) return null;
    const midOut = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
    if (!pointInPoly(midOut, o)) return null;
    const spokeMid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    if (!pointInPoly(spokeMid, o)) return null;
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segInter(out[i], out[(i + 1) % n], out[j], out[(j + 1) % n])) return null;
    }
  }
  return out;
};

const simplifyForRoof = (o, minSeg = 1.55) => {
  const pts = o.map((p) => [p[0], p[1]]);
  let changed = true;
  while (changed && pts.length > 4) {
    changed = false;
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i - 1 + pts.length) % pts.length];
      const cur = pts[i];
      const next = pts[(i + 1) % pts.length];
      const dx1 = cur[0] - prev[0], dy1 = cur[1] - prev[1], l1 = hypot(dx1, dy1);
      const dx2 = next[0] - cur[0], dy2 = next[1] - cur[1], l2 = hypot(dx2, dy2);
      if (l1 < 1e-4 || l2 < 1e-4) { pts.splice(i, 1); changed = true; break; }
      const dot = (dx1 * dx2 + dy1 * dy2) / (l1 * l2);
      const triArea = abs(dx1 * dy2 - dy1 * dx2) / 2;
      if (dot > 0.985 || (min(l1, l2) < minSeg && triArea < 1.0)) {
        pts.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  if (pts.length < 3 || area2(pts) < area2(o) * 0.68) return null;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 2; j < pts.length; j++) {
      if (i === 0 && j === pts.length - 1) continue;
      if (segInter(pts[i], pts[(i + 1) % pts.length], pts[j], pts[(j + 1) % pts.length])) return null;
    }
  }
  return pts;
};

// ---------- Core 3D Primitives (100% Outward-Facing Normals) ----------
const lid = (m, out, y) => {
  if (!out || out.length < 3 || abs(area2(out)) < 0.01) return;
  const o = area2(out) < 0 ? [...out].reverse() : out;
  const v = o.map(([a, b]) => new Vector2(a, b));
  for (const f of ShapeUtils.triangulateShape(v, [])) {
    const p = f.map((i) => o[i]);
    if (!p[0] || !p[1] || !p[2] || abs(area2(p)) < 1e-3) continue;
    const tri = area2(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

const prism = (m, o, y0, y1, { roof = m, cap = true } = {}) => {
  if (y1 <= y0 + 0.02) return;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue;
    s.quad(m, at(p[0], p[1], y0), at(q[0], q[1], y0), at(q[0], q[1], y1), at(p[0], p[1], y1));
  }
  if (cap) lid(roof, o, y1);
};

// Edge-aligned 3D solid box: u along edge [u0..u1], d outward [d0..d1], y [y0..y1]
const edgeBox = (
  m, p, ux, uy, nx, ny, u0, u1, d0, d1, y0, y1,
  { front = true, back = false, bottom = true, top = true, left = true, right = true } = {}
) => {
  if (u1 - u0 < 0.02 || d1 - d0 < 0.02 || y1 - y0 < 0.02) return;
  const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  if (front) s.quad(m, pt(u0, d1, y0), pt(u1, d1, y0), pt(u1, d1, y1), pt(u0, d1, y1));
  if (back) s.quad(m, pt(u1, d0, y0), pt(u0, d0, y0), pt(u0, d0, y1), pt(u1, d0, y1));
  if (top) s.quad(m, pt(u0, d1, y1), pt(u1, d1, y1), pt(u1, d0, y1), pt(u0, d0, y1));
  if (bottom) s.quad(m, pt(u0, d0, y0), pt(u1, d0, y0), pt(u1, d1, y0), pt(u0, d1, y0));
  if (left) s.quad(m, pt(u0, d0, y0), pt(u0, d1, y0), pt(u0, d1, y1), pt(u0, d0, y1));
  if (right) s.quad(m, pt(u1, d1, y0), pt(u1, d0, y0), pt(u1, d0, y1), pt(u1, d1, y1));
};

// Outward-facing single quad parallel to edge at distance d >= +0.20 m
const edgeQuad = (m, p, ux, uy, nx, ny, u0, u1, d, y0, y1) => {
  if (u1 - u0 < 0.02 || y1 - y0 < 0.02) return;
  const pt = (u, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  s.quad(m, pt(u0, y0), pt(u1, y0), pt(u1, y1), pt(u0, y1));
};

// Solid 3D carved triangular window/door pediment (strictly above lintel, zero z-fighting!)
const edgePediment = (m, p, ux, uy, nx, ny, uc, hw, dOut, yBase, pedH, { back = false, bottom = false } = {}) => {
  if (hw < 0.15 || pedH < 0.12 || dOut < 0.08) return;
  const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  const uL = uc - hw, uR = uc + hw, yPeak = yBase + pedH;
  s.tri(m, pt(uL, dOut, yBase), pt(uR, dOut, yBase), pt(uc, dOut, yPeak));
  if (back) s.tri(m, pt(uR, 0, yBase), pt(uL, 0, yBase), pt(uc, 0, yPeak));
  s.quad(m, pt(uL, dOut, yBase), pt(uc, dOut, yPeak), pt(uc, 0, yPeak), pt(uL, 0, yBase));
  s.quad(m, pt(uc, dOut, yPeak), pt(uR, dOut, yBase), pt(uR, 0, yBase), pt(uc, 0, yPeak));
  if (bottom) s.quad(m, pt(uL, 0, yBase), pt(uR, 0, yBase), pt(uR, dOut, yBase), pt(uL, dOut, yBase));
};

// Solid 3D carved stone corbel console bracket (supports galerías & noble balconies)
const edgeCorbel = (m, p, ux, uy, nx, ny, uc, w, dBot, dTop, yBot, yTop) => {
  if (w < 0.08 || yTop - yBot < 0.10 || dTop < 0.12) return;
  const hw = w / 2, uL = uc - hw, uR = uc + hw;
  const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  // Sloped front soffit + left/right cheeks + bottom return
  s.quad(m, pt(uL, dBot, yBot), pt(uR, dBot, yBot), pt(uR, dTop, yTop), pt(uL, dTop, yTop));
  s.quad(m, pt(uL, 0, yBot), pt(uL, dBot, yBot), pt(uL, dTop, yTop), pt(uL, 0, yTop));
  s.quad(m, pt(uR, dBot, yBot), pt(uR, 0, yBot), pt(uR, 0, yTop), pt(uR, dTop, yTop));
  if (dBot > 0.03) s.quad(m, pt(uL, 0, yBot), pt(uR, 0, yBot), pt(uR, dBot, yBot), pt(uL, dBot, yBot));
};

// Solid 3D wedge shop/tavern awning (+0.92 m projection, closed bottom, sloped top, side gussets, valance)
const edgeAwning = (m, p, ux, uy, nx, ny, u0, u1, dOut, yTop, yFront, drop = 0.22) => {
  const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  s.quad(m, pt(u0, dOut, yFront), pt(u1, dOut, yFront), pt(u1, 0, yTop), pt(u0, 0, yTop));
  s.quad(m, pt(u0, 0, yFront), pt(u1, 0, yFront), pt(u1, dOut, yFront), pt(u0, dOut, yFront));
  s.tri(m, pt(u0, 0, yFront), pt(u0, dOut, yFront), pt(u0, 0, yTop));
  s.tri(m, pt(u1, dOut, yFront), pt(u1, 0, yFront), pt(u1, 0, yTop));
  edgeBox(m, p, ux, uy, nx, ny, u0, u1, max(0.04, dOut - 0.16), dOut, yFront - drop, yFront, { top: false, back: true });
};

const rotBox = (m, cx, cy, ang, w, d, y0, y1, { cap = true } = {}) => {
  const ca = cos(ang), sa = sin(ang), hw = w / 2, hd = d / 2;
  const pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, y]) => [cx + x * ca - y * sa, cy + x * sa + y * ca]);
  prism(m, pts, y0, y1, { roof: m, cap });
};

const turned = (m, e, n, profile, sides = 8, { turn = 0, cap = true, base = true } = {}) =>
  s.skin(
    m,
    profile.map(([y, r]) =>
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02);
        return at(e + q * cos(a), n + q * sin(a), y);
      })
    ),
    { cap, base }
  );

// 3D Belle Époque arched/gabled dormer (*buhardilla*) anchored inside mansard/hipped roof
const edgeDormer = (frameMat, glassMat, roofMat, trimMat, p, ux, uy, nx, ny, uc, w, yBase, { arched = true } = {}) => {
  const hw = w / 2;
  const yTop = yBase + 1.56;
  const dBack = -1.10, dFront = -0.02;
  // Dormer cheeks + front surround
  edgeBox(frameMat, p, ux, uy, nx, ny, uc - hw, uc + hw, dBack, dFront, yBase, yTop, { back: false, bottom: false, top: false });
  // Glazed window strictly +0.20 m proud of front face
  edgeQuad(glassMat, p, ux, uy, nx, ny, uc - hw + 0.22, uc + hw - 0.22, dFront + 0.20, yBase + 0.22, yTop - 0.16);
  const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  const uL = uc - hw - 0.14, uR = uc + hw + 0.14, dR = dFront + 0.20, dB = dBack - 0.08;
  if (arched) {
    // 3-segment curved Belle Époque zinc/slate barrel hood + sculpted stone arch fronton
    const yMid = yTop + 0.38, yPeak = yTop + 0.56;
    const uML = uc - hw * 0.52, uMR = uc + hw * 0.52;
    s.quad(roofMat, pt(uL, dR, yTop), pt(uML, dR, yMid), pt(uML, dB, yMid), pt(uL, dB, yTop));
    s.quad(roofMat, pt(uML, dR, yMid), pt(uMR, dR, yPeak), pt(uMR, dB, yPeak), pt(uML, dB, yMid));
    s.quad(roofMat, pt(uMR, dR, yPeak), pt(uR, dR, yTop), pt(uR, dB, yTop), pt(uMR, dB, yPeak));
    s.tri(trimMat, pt(uL, dR, yTop), pt(uR, dR, yTop), pt(uML, dR, yMid));
    s.tri(trimMat, pt(uML, dR, yMid), pt(uR, dR, yTop), pt(uMR, dR, yPeak));
    s.quad(roofMat, pt(uL, dFront, yTop), pt(uR, dFront, yTop), pt(uR, dR, yTop), pt(uL, dR, yTop));
  } else {
    const yPeak = yTop + 0.58;
    s.quad(roofMat, pt(uL, dR, yTop), pt(uc, dR, yPeak), pt(uc, dB, yPeak), pt(uL, dB, yTop));
    s.quad(roofMat, pt(uc, dR, yPeak), pt(uR, dR, yTop), pt(uR, dB, yTop), pt(uc, dB, yPeak));
    s.tri(trimMat, pt(uL, dR, yTop), pt(uR, dR, yTop), pt(uc, dR, yPeak));
    s.quad(roofMat, pt(uL, dFront, yTop), pt(uR, dFront, yTop), pt(uR, dR, yTop), pt(uL, dR, yTop));
  }
};

// Decorative Cantabrian Villa timber/stone gable rising cleanly above the eaves cornice
const edgeVillaGable = (wallMat, bargeMat, glassMat, roofMat, p, ux, uy, nx, ny, uc, w, yBase, h) => {
  const hw = w / 2, dFront = 0.24, dRoof = 0.62, dBack = -1.65;
  const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  const uL = uc - hw, uR = uc + hw, yPeak = yBase + h;
  // Front wall tympanum triangle
  s.tri(wallMat, pt(uL, dFront, yBase), pt(uR, dFront, yBase), pt(uc, dFront, yPeak));
  // Attic arched/square gable window (+0.20 m proud of tympanum)
  const ww = min(1.05, w * 0.26);
  edgeQuad(glassMat, p, ux, uy, nx, ny, uc - ww / 2, uc + ww / 2, dFront + 0.20, yBase + 0.28, yBase + min(h * 0.56, 1.32));
  // Overhanging pitched roof + carved timber/stone bargeboard fascia
  const oL = uL - 0.28, oR = uR + 0.28, yEave = yBase - 0.14, yRidge = yPeak + 0.22;
  s.quad(roofMat, pt(oL, dRoof, yEave), pt(uc, dRoof, yRidge), pt(uc, dBack, yRidge), pt(oL, dBack, yEave));
  s.quad(roofMat, pt(uc, dRoof, yRidge), pt(oR, dRoof, yEave), pt(oR, dBack, yEave), pt(uc, dBack, yRidge));
  // Exposed decorative bargeboard thickness (left & right slopes)
  s.quad(bargeMat, pt(oL, dRoof, yEave - 0.16), pt(uc, dRoof, yRidge - 0.16), pt(uc, dRoof, yRidge), pt(oL, dRoof, yEave));
  s.quad(bargeMat, pt(uc, dRoof, yRidge - 0.16), pt(oR, dRoof, yEave - 0.16), pt(oR, dRoof, yEave), pt(uc, dRoof, yRidge));
  // Underside soffit returns
  s.quad(bargeMat, pt(oL, dFront, yEave - 0.16), pt(oL, dRoof, yEave - 0.16), pt(uc, dRoof, yRidge - 0.16), pt(uc, dFront, yRidge - 0.16));
  s.quad(bargeMat, pt(uc, dFront, yRidge - 0.16), pt(uc, dRoof, yRidge - 0.16), pt(oR, dRoof, yEave - 0.16), pt(oR, dFront, yEave - 0.16));
};

// ---------- Authentic Santander Historic & Belle Époque Materials ("surface #hex" ONLY) ----------
const MAT = {
  // Ashlar stone blocks (surface 0 — retaining plinths & rusticated corner quoins)
  ashlarWarm: "ashlar #b8ae9c",
  ashlarSand: "ashlar #c4b59b",
  ashlarGranite: "ashlar #9e9a92",
  ashlarPale: "ashlar #ccc3b2",
  ashlarQuoin: "ashlar #d8ceb9",
  // Dressed sandstone / limestone (surface 1)
  sandstone: "stone #dfd1b8",
  sandstoneLight: "stone #e8ddc9",
  limestone: "stone #e1d8c7",
  stoneHoney: "stone #d8c29e",
  stoneTrim: "stone #ede6d8",
  stoneCarved: "stone #e5dbc8",
  // Rendered Cantabrian walls (surface 7)
  cream: "wall #f2ece0",
  ivory: "wall #f6f2e8",
  ochre: "wall #e3c28a",
  ochreSoft: "wall #e9d3a9",
  terracottaWall: "wall #d79776",
  coralSand: "wall #e0aa8e",
  biscuit: "wall #ead9bc",
  sageCream: "wall #e2e4d6",
  // Historic Santander face-brick (surface 2)
  brickRed: "brick #ae6347",
  brickOchre: "brick #be7c58",
  brickWarm: "brick #b56f50",
  // Painted woodwork, white wooden galerías, shutters & tavern awnings (surface 4)
  whiteGaleria: "paint #f6f4ee",
  creamWood: "paint #efe9dc",
  timberDark: "paint #4b3425",
  timberWarm: "paint #6a4832",
  shutterGreen: "paint #3f5f50",
  shutterSlate: "paint #4b6070",
  shutterOchre: "paint #9e784b",
  awningNavy: "paint #244058",
  awningWine: "paint #7c2e34",
  awningGreen: "paint #2a5341",
  awningOchre: "paint #b56838",
  awningCream: "paint #dfd2ba",
  // Roofs (surface 3)
  slate: "roof #39404b",
  slateBlue: "roof #424d5b",
  tile: "roof #a65438",
  tileWarm: "roof #b56142",
  // Metals (surface 5) & Gold/Brass finials (surface 6)
  iron: "metal #282d34",
  bronze: "metal #3e362f",
  zinc: "metal #7d8792",
  brass: "gold #c5a256",
  // Glazing (surface 8)
  glass: "glass #345066",
  glassDeep: "glass #294155",
  glassBright: "glass #4a6c84",
  shopGlass: "glass #1f3241",
};

// ---------- Historic Sub-District & Archetype Classification ----------
const styleFor = (m) => {
  const [lat, lon] = m.at.split(",").map(Number);
  const h1 = hash01(m.id);
  const h2 = hash01(m.id + ":s");
  const h3 = hash01(m.id + ":a");
  const h4 = hash01(m.id + ":b");

  // 1. Low-rise Villas & Aristocratic Cantabrian Palacetes (maxH <= 14.5 m, esp. <= 12.5 m)
  if (m.maxH <= 14.5) {
    const useSlate = lon >= -3.792 ? h2 < 0.72 : h2 < 0.45;
    return {
      archetype: "villa_palacete",
      plinth: pick([MAT.ashlarSand, MAT.ashlarPale, MAT.ashlarWarm], h2),
      wall: pick([MAT.sandstoneLight, MAT.ivory, MAT.sandstone, MAT.cream], h1),
      quoin: MAT.ashlarQuoin,
      trim: MAT.whiteGaleria,
      stoneBand: MAT.stoneTrim,
      pilaster: MAT.stoneCarved,
      galeriaFrame: MAT.whiteGaleria,
      roof: useSlate ? (h3 < 0.55 ? MAT.slate : MAT.slateBlue) : (h3 < 0.5 ? MAT.tile : MAT.tileWarm),
      roofDeck: useSlate ? MAT.zinc : MAT.tileWarm,
      bargeboard: useSlate ? MAT.stoneTrim : MAT.timberDark,
      mansard: useSlate && m.maxH >= 11.5 && h4 < 0.45,
      dormers: true,
      villaGables: true,
      groundMode: "villa_porch",
      shutter: pick([MAT.shutterGreen, MAT.shutterSlate], h3),
      awning: pick([MAT.awningNavy, MAT.awningGreen, MAT.awningCream], h3),
      glass: MAT.glassBright,
      cornerStyle: "cupola",
      modillions: true,
      doubleTierGaleria: false,
    };
  }

  // 2. Reina Victoria / Pérez Galdós / San Martín / Joaquín Costa / Infantes Belle Époque Palaces
  if (lon >= -3.7905) {
    const walls = [MAT.sandstoneLight, MAT.limestone, MAT.ivory, MAT.sandstone, MAT.cream];
    const mansard = h2 < 0.74;
    return {
      archetype: "reina_belle_epoque",
      plinth: pick([MAT.ashlarSand, MAT.ashlarPale, MAT.ashlarWarm], h2),
      wall: pick(walls, h1),
      quoin: MAT.ashlarQuoin,
      trim: MAT.whiteGaleria,
      stoneBand: MAT.stoneTrim,
      pilaster: MAT.stoneCarved,
      galeriaFrame: MAT.whiteGaleria,
      roof: mansard ? (h3 < 0.58 ? MAT.slate : MAT.slateBlue) : (h3 < 0.55 ? MAT.slate : MAT.tile),
      roofDeck: MAT.zinc,
      bargeboard: MAT.stoneTrim,
      mansard,
      dormers: mansard,
      villaGables: false,
      groundMode: lat >= 43.4665 || h3 < 0.52 ? "noble_garden" : "stately_bajos",
      shutter: h4 < 0.28 ? MAT.shutterSlate : null,
      awning: pick([MAT.awningNavy, MAT.awningGreen, MAT.awningCream, MAT.awningWine], h3),
      glass: h2 < 0.5 ? MAT.glass : MAT.glassBright,
      cornerStyle: "cupola",
      modillions: true,
      doubleTierGaleria: true,
    };
  }

  // 3. Paseo de Canalejas & Menéndez Pelayo Noble Residences
  if (lat >= 43.4665) {
    const variant = h1 < 0.42 ? "sandstone" : h1 < 0.72 ? "ochre" : "brick";
    const wall =
      variant === "sandstone"
        ? pick([MAT.sandstoneLight, MAT.limestone, MAT.ivory], h2)
        : variant === "ochre"
        ? pick([MAT.ochreSoft, MAT.cream, MAT.ochre], h2)
        : pick([MAT.brickRed, MAT.brickOchre, MAT.brickWarm], h2);
    const mansard = variant === "sandstone" ? h3 < 0.72 : h3 < 0.45;
    const roof = mansard ? (h4 < 0.55 ? MAT.slate : MAT.slateBlue) : (h3 < 0.68 ? MAT.tile : MAT.slate);
    return {
      archetype: "canalejas_noble",
      plinth: pick([MAT.ashlarWarm, MAT.ashlarSand, MAT.ashlarGranite], h2),
      wall,
      quoin: variant === "brick" ? MAT.stoneTrim : MAT.ashlarQuoin,
      trim: variant === "brick" ? MAT.stoneTrim : MAT.whiteGaleria,
      stoneBand: MAT.stoneTrim,
      pilaster: MAT.stoneCarved,
      galeriaFrame: MAT.whiteGaleria,
      roof,
      roofDeck: roof === MAT.slate || roof === MAT.slateBlue ? MAT.zinc : MAT.tileWarm,
      bargeboard: MAT.stoneTrim,
      mansard,
      dormers: mansard,
      villaGables: false,
      groundMode: h3 < 0.35 ? "noble_garden" : "stately_bajos",
      shutter: variant === "ochre" && h4 < 0.45 ? MAT.shutterGreen : null,
      awning: pick([MAT.awningNavy, MAT.awningWine, MAT.awningGreen, MAT.awningCream, MAT.awningOchre], h3),
      glass: MAT.glass,
      cornerStyle: h2 < 0.78 ? "cupola" : "pediment",
      modillions: true,
      doubleTierGaleria: variant === "sandstone" || h4 < 0.5,
    };
  }

  // 4. Puertochico, Tetuán, Castelar & Casimiro Sainz Historic Maritime Blocks
  const maritimeWalls = [
    MAT.ochre,
    MAT.cream,
    MAT.coralSand,
    MAT.sandstone,
    MAT.ochreSoft,
    MAT.terracottaWall,
    MAT.stoneHoney,
    MAT.biscuit,
    MAT.brickWarm,
  ];
  const wall = pick(maritimeWalls, h1);
  const grandWaterfront = lat < 43.4638 && h2 < 0.38;
  const mansard = grandWaterfront;
  const roof = mansard ? MAT.slate : (h3 < 0.58 ? MAT.tile : MAT.tileWarm);
  return {
    archetype: "puertochico_maritime",
    plinth: pick([MAT.ashlarWarm, MAT.ashlarGranite, MAT.ashlarSand], h2),
    wall,
    quoin: MAT.ashlarQuoin,
    trim: MAT.whiteGaleria,
    stoneBand: MAT.stoneTrim,
    pilaster: MAT.stoneCarved,
    galeriaFrame: MAT.whiteGaleria,
    roof,
    roofDeck: mansard ? MAT.zinc : MAT.tileWarm,
    bargeboard: MAT.timberDark,
    mansard,
    dormers: mansard,
    villaGables: false,
    groundMode: "maritime_taverns",
    shutter: pick([MAT.shutterGreen, MAT.shutterSlate, MAT.shutterOchre], h2),
    awning: pick([MAT.awningWine, MAT.awningNavy, MAT.awningGreen, MAT.awningOchre, MAT.awningCream], h3),
    glass: h4 < 0.55 ? MAT.glassDeep : MAT.glass,
    cornerStyle: h2 < 0.68 ? "cupola" : "pediment",
    modillions: true,
    doubleTierGaleria: grandWaterfront,
  };
};

// ---------- Load & Preprocess Building ----------
const m = MAP[which];
// Strictly anchor below m.skirt and <= -1.8 m so nothing ever floats on Santander's slopes!
const sk = min(m.skirt - 0.15, -1.85);
const st = styleFor(m);
const r1 = hash01(m.id);
const r2 = hash01(m.id + ":var");

const rawParts = m.parts.map((p, idx) => {
  const { pts, roadSet } = normalizePoly(p.pts, p.roadEdges || []);
  const top = max(p.top, 7.5);
  return { idx, pts, roadSet, top, area: area2(pts) };
});

// Remove completely nested Catastro sub-parts enclosed inside a taller/larger part (prevents coplanar overlaps!)
const parts = rawParts
  .filter((pi, i) => {
    for (let j = 0; j < rawParts.length; j++) {
      if (i === j) continue;
      const pj = rawParts[j];
      if (pj.top < pi.top) continue;
      if (pj.top === pi.top && pj.area < pi.area - 0.5) continue;
      if (pj.top === pi.top && abs(pj.area - pi.area) <= 0.5 && j > i) continue;
      if (pi.pts.every((pt) => pointInOrOnPoly(pt, pj.pts, 0.22))) return false;
    }
    return true;
  })
  .map((p, idx) => ({ ...p, idx }));

const coveredByOther = (partIdx, x, y, yElev) => {
  for (let j = 0; j < parts.length; j++) {
    if (j === partIdx) continue;
    if (parts[j].top <= yElev - 0.15) continue;
    if (pointInOrOnPoly([x, y], parts[j].pts, 0.16)) return true;
  }
  return false;
};

// Sample 7 stations just outside edge (p->q) at both 0.08m and 0.24m so 0.15–0.50m thin attached
// Catastro strips (balcony strips, low podiums) are ALWAYS detected accurately!
const analyzeEdgeNeighbor = (partIdx, p, q) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.05) return { maxCover: 999, minCover: 999, buried: true };
  const nx = dy / len, ny = -dx / len;
  let maxCover = 0, minCover = Infinity, hits = 0, innerHits = 0;
  const samples = [0.10, 0.24, 0.38, 0.50, 0.62, 0.76, 0.90];
  for (const t of samples) {
    let stationMax = 0, innerTop = 0;
    for (const dp of [0.08, 0.24]) {
      const px = mix(p[0], q[0], t) + nx * dp;
      const py = mix(p[1], q[1], t) + ny * dp;
      for (let j = 0; j < parts.length; j++) {
        if (j === partIdx) continue;
        if (pointInPoly([px, py], parts[j].pts)) {
          stationMax = max(stationMax, parts[j].top);
          if (dp === 0.08) innerTop = max(innerTop, parts[j].top);
        }
      }
    }
    if (stationMax > 0) {
      hits++;
      if (stationMax > maxCover) maxCover = stationMax;
    }
    if (innerTop > 0) {
      innerHits++;
      if (innerTop < minCover) minCover = innerTop;
    } else {
      minCover = 0;
    }
  }
  if (minCover === Infinity) minCover = 0;
  return {
    maxCover: hits >= 4 ? maxCover : 0,
    minCover: innerHits === samples.length ? minCover : 0,
    buried: innerHits === samples.length,
  };
};

// Precompute edge metadata for all parts (fast & reused everywhere)
for (const part of parts) {
  const o = part.pts, n = o.length;
  part.edges = [];
  for (let i = 0; i < n; i++) {
    const p = o[i], q = o[(i + 1) % n];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    const ux = len > 1e-5 ? dx / len : 1, uy = len > 1e-5 ? dy / len : 0;
    const nx = uy, ny = -ux;
    const nb = analyzeEdgeNeighbor(part.idx, p, q);
    part.edges.push({
      i, p, q, dx, dy, len, ux, uy, nx, ny,
      isRoad: part.roadSet.has(i),
      adjTop: nb.maxCover,
      minCover: nb.minCover,
      fullBuried: nb.buried,
      quoinStart: false,
      quoinEnd: false,
    });
  }
}

const spanClear = (partIdx, p, ux, uy, nx, ny, u0, u1, dOut, yElev) => {
  const probes = [0.08, 0.24, ...(dOut > 0.45 ? [dOut * 0.52] : []), dOut + 0.24];
  for (const dp of probes) {
    for (const u of [u0 - 0.14, (u0 + u1) / 2, u1 + 0.14]) {
      const x = p[0] + ux * u + nx * dp;
      const y = p[1] + uy * u + ny * dp;
      if (pointInPoly([x, y], parts[partIdx].pts)) return false;
      if (coveredByOther(partIdx, x, y, yElev)) return false;
    }
  }
  return true;
};

// Identify crisp convex exterior street corners eligible for rusticated stone quoins (+0.22 m)
const quoinCorners = [];
for (const part of parts) {
  const edges = part.edges, n = edges.length;
  const plinthTop = part.top <= 8.5 ? 3.2 : part.top <= 12.0 ? 3.6 : 4.0;
  for (let i = 0; i < n; i++) {
    const prev = edges[(i - 1 + n) % n];
    const cur = edges[i];
    if (!prev.isRoad && !cur.isRoad) continue;
    if (prev.len < 4.0 || cur.len < 4.0) continue;
    if (prev.adjTop >= part.top - 1.5 || cur.adjTop >= part.top - 1.5) continue;
    const cross = prev.ux * cur.uy - prev.uy * cur.ux;
    if (cross < 0.42) continue; // Only crisp convex exterior corners (~60°..120°)
    const score = (prev.isRoad && cur.isRoad ? 100 : 20) + min(prev.len, cur.len) * 2 + part.top;
    quoinCorners.push({ part, vertexIdx: i, prev, cur, plinthTop, score });
  }
}
quoinCorners.sort((a, b) => b.score - a.score);

// ---------- Triangle Budget Estimation ----------
const exposedRoadArea = parts.reduce((acc, part) => {
  for (const e of part.edges) {
    if (!e.isRoad || e.len < 2.2) continue;
    if (e.adjTop < part.top - 0.8) acc += e.len * max(0, part.top - max(e.adjTop, 3.8));
  }
  return acc;
}, 0);

const exposedEdgesCount = parts.reduce(
  (acc, part) => acc + part.edges.filter((e) => !(e.fullBuried && e.minCover >= part.top - 0.15)).length,
  0
);

// Tier: 0 = intimate/medium museum showcase, 1 = grand historic block, 2 = mega multi-part complex
const tier =
  exposedEdgesCount > 140 || exposedRoadArea > 1050
    ? 2
    : exposedEdgesCount > 68 || exposedRoadArea > 440
    ? 1
    : 0;

// Hard budget ceiling keeps every GLB strictly < 150 KB (~3,550 tris max)
const SOFT_TRI_BUDGET = 3450;
const HARD_TRI_BUDGET = 3760;
const hasBudget = (need = 40) => triCount() + need <= HARD_TRI_BUDGET;
const hasRichBudget = (need = 40) => triCount() + need <= SOFT_TRI_BUDGET;

// ---------- Museum-Grade Architectural Detail Builders ----------

// 1. Alternating Rusticated Corner Stone Quoins (+0.22 m, split cleanly across stringcourses!)
const buildCornerQuoins = (corner, style, yBreaks, cupolaCorner) => {
  const { part, vertexIdx, prev, cur, plinthTop } = corner;
  const qDepth = 0.22;
  const yStart = max(plinthTop + 0.16, max(prev.adjTop, cur.adjTop) + 0.6);
  let yEnd = part.top - 0.30;
  if (cupolaCorner && cupolaCorner.partIdx === part.idx && cupolaCorner.vertexIdx === vertexIdx) {
    yEnd = min(yEnd, cupolaCorner.yMax);
  }
  if (yEnd - yStart < 1.8) return;

  // Mark edges so bays/pilasters keep clear margin from quoins (zero overlap!)
  prev.quoinEnd = true;
  cur.quoinStart = true;

  const courseH = tier === 0 ? 0.82 : tier === 1 ? 1.15 : 1.55;
  const gap = 0.14;
  let courseIdx = 0;

  for (let y = yStart; y + courseH <= yEnd + 0.05; y += courseH + gap) {
    const y0 = y, y1 = min(y + courseH, yEnd);
    // Never overlap any horizontal stringcourse band!
    if (yBreaks.some(([by0, by1]) => y0 < by1 + 0.06 && y1 > by0 - 0.06)) {
      courseIdx++;
      continue;
    }
    if (!hasRichBudget(24)) break;
    const isLongA = courseIdx % 2 === 0;
    const lenPrev = isLongA ? 0.68 : 0.42;
    const lenCur = isLongA ? 0.42 : 0.68;

    // Quoin stone on `prev` edge ending at corner vertex
    edgeBox(style.quoin, prev.p, prev.ux, prev.uy, prev.nx, prev.ny, prev.len - lenPrev, prev.len, 0, qDepth, y0, y1);
    // Quoin stone on `cur` edge starting at corner vertex
    edgeBox(style.quoin, cur.p, cur.ux, cur.uy, cur.nx, cur.ny, 0, lenCur, 0, qDepth, y0, y1);
    // Solid corner chamfer cap bridging prev->cur outward faces cleanly (zero hollow V-notch!)
    const v = cur.p;
    const pa = [v[0] + prev.nx * qDepth, v[1] + prev.ny * qDepth];
    const pb = [v[0] + cur.nx * qDepth, v[1] + cur.ny * qDepth];
    s.quad(style.quoin, at(pa[0], pa[1], y0), at(pb[0], pb[1], y0), at(pb[0], pb[1], y1), at(pa[0], pa[1], y1));
    s.tri(style.quoin, at(v[0], v[1], y1), at(pa[0], pa[1], y1), at(pb[0], pb[1], y1));
    s.tri(style.quoin, at(v[0], v[1], y0), at(pb[0], pb[1], y0), at(pa[0], pa[1], y0));
    courseIdx++;
  }
};

// 2. Carved Stone Vertical Pilasters (split cleanly around stringcourses, zero coplanar overlap!)
const buildPilaster = (style, p, ux, uy, nx, ny, uc, yBot, yTop, yBreaks, { w = 0.42, d = 0.22 } = {}) => {
  if (yTop - yBot < 2.2 || !hasRichBudget(30)) return;
  const hw = w / 2;
  const sorted = [...yBreaks].sort((a, b) => a[0] - b[0]);
  let curY = yBot;
  const segs = [];
  for (const [by0, by1] of sorted) {
    if (by0 > curY + 0.35 && by0 <= yTop) segs.push([curY, min(by0, yTop)]);
    if (by1 > curY) curY = by1;
  }
  if (yTop > curY + 0.35) segs.push([curY, yTop]);
  for (let si = 0; si < segs.length; si++) {
    const [sy0, sy1] = segs[si];
    if (!hasRichBudget(16)) break;
    const isTopSeg = si === segs.length - 1;
    const capH = isTopSeg && sy1 - sy0 > 1.0 ? 0.26 : 0;
    edgeBox(style.pilaster, p, ux, uy, nx, ny, uc - hw, uc + hw, 0, d, sy0, sy1 - capH, { top: !capH });
    if (capH) {
      // Flared classical pilaster capital strictly below cornice
      edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - hw - 0.08, uc + hw + 0.08, 0, d + 0.08, sy1 - capH, sy1, { top: false });
    }
  }
};

// 3. Carved Stone Residential Portal (rusticated jambs, stepped lintel, triangular pediment crest, wood door & fanlight)
const buildPortal = (p, ux, uy, nx, ny, uc, plinthTop, style) => {
  const pw = 2.38;
  const yDoorTop = min(plinthTop - 0.90, 2.90);
  // Ashlar stone jambs
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - pw / 2 - 0.34, uc - pw / 2, 0, 0.32, 0.0, yDoorTop + 0.14);
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc + pw / 2, uc + pw / 2 + 0.34, 0, 0.32, 0.0, yDoorTop + 0.14);
  // Carved stepped stone lintel strictly above jambs
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - pw / 2 - 0.46, uc + pw / 2 + 0.46, 0, 0.38, yDoorTop + 0.14, yDoorTop + 0.42);
  // Triangular carved stone pediment crest strictly above lintel (below plinth ledge!)
  const pedH = min(0.42, max(0.18, plinthTop - 0.22 - (yDoorTop + 0.42)));
  if (pedH >= 0.18) {
    edgePediment(style.trim, p, ux, uy, nx, ny, uc, pw / 2 + 0.18, 0.36, yDoorTop + 0.42, pedH);
  }
  // Paneled dark timber double door (+0.20 m) & glazed fanlight transom (+0.20 m, cleanly separated vertically)
  edgeQuad(MAT.timberDark, p, ux, uy, nx, ny, uc - pw / 2 + 0.10, uc + pw / 2 - 0.10, 0.20, 0.10, yDoorTop - 0.54);
  edgeQuad(MAT.shopGlass, p, ux, uy, nx, ny, uc - pw / 2 + 0.10, uc + pw / 2 - 0.10, 0.20, yDoorTop - 0.40, yDoorTop + 0.06);
};

// 4. Aristocratic Villa Garden-Facing Porch Verandah (anchored down to sk — NEVER floats!)
const buildVillaPorch = (partIdx, p, ux, uy, nx, ny, len, plinthTop, style, portalState) => {
  const pw = min(len - 1.8, max(5.6, len * 0.62));
  const uc = len / 2;
  const u0 = uc - pw / 2, u1 = uc + pw / 2;
  const dPorch = 1.85;
  if (pw < 4.4 || !spanClear(partIdx, p, ux, uy, nx, ny, u0 - 0.2, u1 + 0.2, dPorch + 0.3, 0.8)) return false;

  const yDeck = 0.62;
  const yBeam0 = plinthTop - 0.34;
  const yBeam1 = plinthTop - 0.04;
  // Solid ashlar stone porch foundation plinth extending all the way down to sk!
  edgeBox(style.plinth, p, ux, uy, nx, ny, u0, u1, 0, dPorch, sk, yDeck - 0.14, { bottom: false });
  // Molded sandstone verandah deck slab
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, u0 - 0.10, u1 + 0.10, 0, dPorch + 0.10, yDeck - 0.14, yDeck);

  // Classical porch columns along front edge
  const cols = pw >= 8.2 ? 4 : 3;
  const colXs = Array.from({ length: cols }, (_, k) => mix(u0 + 0.26, u1 - 0.26, k / (cols - 1)));
  for (const cx of colXs) {
    edgeBox(style.stoneBand, p, ux, uy, nx, ny, cx - 0.20, cx + 0.20, dPorch - 0.36, dPorch, yDeck, yDeck + 0.26, { back: true });
    edgeBox(style.trim, p, ux, uy, nx, ny, cx - 0.14, cx + 0.14, dPorch - 0.30, dPorch - 0.04, yDeck + 0.26, yBeam0 - 0.18, { back: true, top: false, bottom: false });
    edgeBox(style.stoneBand, p, ux, uy, nx, ny, cx - 0.20, cx + 0.20, dPorch - 0.36, dPorch, yBeam0 - 0.18, yBeam0, { back: true, top: false });
  }

  // Side & front stone balustrades between columns (leaving center bay open as grand entry!)
  const midSpan = floor((cols - 1) / 2);
  const railH = 0.88;
  for (let k = 0; k + 1 < cols; k++) {
    if (cols >= 4 && k === midSpan) continue; // Open central steps bay
    const ra = colXs[k] + 0.20, rb = colXs[k + 1] - 0.20;
    if (rb - ra < 0.6) continue;
    edgeBox(style.trim, p, ux, uy, nx, ny, ra, rb, dPorch - 0.24, dPorch - 0.08, yDeck, yDeck + railH - 0.14, { back: true, top: false, bottom: false, left: false, right: false });
    edgeBox(style.stoneBand, p, ux, uy, nx, ny, ra, rb, dPorch - 0.28, dPorch - 0.04, yDeck + railH - 0.14, yDeck + railH, { back: true });
  }
  // Side return railings on left & right of porch
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, u0 + 0.08, u0 + 0.28, 0.04, dPorch - 0.36, yDeck, yDeck + railH, { front: false, bottom: false });
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, u1 - 0.28, u1 - 0.08, 0.04, dPorch - 0.36, yDeck, yDeck + railH, { front: false, bottom: false });

  // Porch entablature beam + sloped terracotta/slate verandah canopy roof (closed solid wedge)
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, u0 - 0.12, u1 + 0.12, 0, dPorch + 0.10, yBeam0, yBeam1, { back: false });
  const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  const dCan = dPorch + 0.26, yCanFront = yBeam1, yCanBack = yBeam1 + 0.68;
  const rL = u0 - 0.20, rR = u1 + 0.20;
  s.quad(style.roof, pt(rL, dCan, yCanFront), pt(rR, dCan, yCanFront), pt(rR, 0, yCanBack), pt(rL, 0, yCanBack));
  s.quad(style.stoneBand, pt(rL, dPorch + 0.10, yCanFront), pt(rR, dPorch + 0.10, yCanFront), pt(rR, dCan, yCanFront), pt(rL, dCan, yCanFront));
  s.tri(style.stoneBand, pt(rL, 0, yCanFront), pt(rL, dCan, yCanFront), pt(rL, 0, yCanBack));
  s.tri(style.stoneBand, pt(rR, dCan, yCanFront), pt(rR, 0, yCanFront), pt(rR, 0, yCanBack));

  // Sheltered wood-and-glass villa entrance doors inside verandah (+0.20 m clear of main wall)
  edgeQuad(MAT.timberDark, p, ux, uy, nx, ny, uc - 0.95, uc + 0.95, 0.20, yDeck + 0.04, yBeam0 - 0.35);
  if (pw >= 6.8) {
    edgeQuad(MAT.shopGlass, p, ux, uy, nx, ny, u0 + 0.65, uc - 1.35, 0.20, yDeck + 0.50, yBeam0 - 0.35);
    edgeQuad(MAT.shopGlass, p, ux, uy, nx, ny, uc + 1.35, u1 - 0.65, 0.20, yDeck + 0.50, yBeam0 - 0.35);
  }
  portalState.placed = true;
  return true;
};

// 5. Ground-Floor Street Frontage (Puertochico/Tetuán taverns, stately bajos, noble garden wall, or villa porch)
const buildGroundRoadEdge = (partIdx, edge, plinthTop, style, portalState, porchState) => {
  const { p, ux, uy, nx, ny, len } = edge;
  if (len < 2.6 || !hasBudget(35)) return;
  const mode = style.groundMode;

  if (mode === "villa_porch" && !porchState.placed && len >= 6.5 && hasRichBudget(160)) {
    if (buildVillaPorch(partIdx, p, ux, uy, nx, ny, len, plinthTop, style, portalState)) {
      porchState.placed = true;
      return;
    }
  }

  if (mode === "villa_porch" || mode === "noble_garden") {
    // Noble retaining garden wall + dressed stone piers + wrought-iron railing
    const wallH = min(1.68, plinthTop - 1.45);
    if (spanClear(partIdx, p, ux, uy, nx, ny, 0.2, len - 0.2, 0.46, 1.5)) {
      edgeBox(style.stoneBand, p, ux, uy, nx, ny, 0.08, len - 0.08, 0, 0.40, wallH - 0.22, wallH);
      const railTop = wallH + 0.88;
      const piers = max(2, min(tier === 2 ? 3 : 5, floor(len / 4.2) + 1));
      const pierXs = Array.from({ length: piers }, (_, k) => mix(0.32, len - 0.32, k / (piers - 1)));
      for (const up of pierXs) {
        edgeBox(style.stoneBand, p, ux, uy, nx, ny, up - 0.20, up + 0.20, 0, 0.44, wallH, railTop + 0.12, { bottom: false });
      }
      for (let k = 0; k + 1 < piers; k++) {
        const uA = pierXs[k] + 0.20, uB = pierXs[k + 1] - 0.20;
        if (uB - uA < 0.45) continue;
        edgeBox(MAT.iron, p, ux, uy, nx, ny, uA, uB, 0.30, 0.40, railTop - 0.08, railTop, { back: true, left: false, right: false });
        edgeBox(MAT.iron, p, ux, uy, nx, ny, uA, uB, 0.30, 0.40, wallH + 0.16, wallH + 0.24, { back: true, left: false, right: false });
        const midPosts = tier === 0 && hasRichBudget(40) ? max(1, min(3, floor((uB - uA) / 1.45))) : 1;
        for (let b = 1; b <= midPosts; b++) {
          const ub = mix(uA, uB, b / (midPosts + 1));
          edgeBox(MAT.iron, p, ux, uy, nx, ny, ub - 0.04, ub + 0.04, 0.31, 0.39, wallH + 0.24, railTop - 0.08, { back: true, top: false, bottom: false });
        }
      }
    }
    if (!portalState.placed && len >= 5.6 && spanClear(partIdx, p, ux, uy, nx, ny, len / 2 - 1.6, len / 2 + 1.6, 0.5, 2.0)) {
      buildPortal(p, ux, uy, nx, ny, len / 2, plinthTop, style);
      portalState.placed = true;
    } else if (len >= 3.8) {
      const sp = tier === 2 ? 4.8 : 3.5;
      const cnt = max(1, floor((len - 1.4) / sp));
      const step = (len - 1.4) / cnt;
      for (let k = 0; k < cnt; k++) {
        const uc = 0.7 + (k + 0.5) * step;
        if (!spanClear(partIdx, p, ux, uy, nx, ny, uc - 0.8, uc + 0.8, 0.3, 2.5)) continue;
        edgeQuad(MAT.shopGlass, p, ux, uy, nx, ny, uc - 0.72, uc + 0.72, 0.20, max(wallH + 0.18, 1.35), plinthTop - 0.54);
        if (tier === 0 && hasRichBudget(16)) {
          edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - 0.86, uc + 0.86, 0, 0.28, plinthTop - 0.52, plinthTop - 0.34);
        }
      }
    }
    return;
  }

  // Maritime taverns (Puertochico & Tetuán) & Stately *bajos* (Canalejas / San Martín)
  const baySp = tier === 2 ? 5.6 : tier === 1 ? 4.5 : 3.7;
  const count = max(1, floor((len - 0.9) / baySp));
  const step = (len - 0.9) / count;
  const portalBay = !portalState.placed && len >= 4.8 ? floor(count / 2) : -1;
  const isTavern = mode === "maritime_taverns";
  const frameMat = isTavern ? (r2 < 0.55 ? MAT.timberDark : MAT.bronze) : style.stoneBand;

  // Ground piers ending cleanly at plinthTop - 0.22 (touching underside of plinth ledge, zero overlap!)
  if (tier < 2 || len >= 4.6) {
    for (let k = 0; k <= count; k++) {
      if (tier === 2 && k > 0 && k < count && k % 2 === 1) continue;
      const up = 0.45 + k * step;
      if (up < 0.28 || up > len - 0.28) continue;
      if (!spanClear(partIdx, p, ux, uy, nx, ny, up - 0.24, up + 0.24, 0.30, 2.0)) continue;
      edgeBox(k === 0 || k === count ? style.stoneBand : frameMat, p, ux, uy, nx, ny, up - 0.20, up + 0.20, 0, 0.26, 0.0, plinthTop - 0.22, { top: false });
    }
  }

  const yWin0 = 0.46, yWin1 = min(plinthTop - 0.88, 3.00);
  for (let k = 0; k < count; k++) {
    if (!hasBudget(20)) break;
    const uc = 0.45 + (k + 0.5) * step;
    const bw = min(step - 0.72, 2.95);
    if (bw < 1.12) continue;
    if (!spanClear(partIdx, p, ux, uy, nx, ny, uc - bw / 2, uc + bw / 2, 0.98, 2.0)) continue;

    if (k === portalBay && bw >= 2.10) {
      buildPortal(p, ux, uy, nx, ny, uc, plinthTop, style);
      portalState.placed = true;
      continue;
    }

    // Glazed tavern/shopfront display (+0.20 m clear of wall)
    edgeQuad(MAT.shopGlass, p, ux, uy, nx, ny, uc - bw / 2, uc + bw / 2, 0.20, yWin0, yWin1);

    const wantAwning =
      bw >= 1.50 &&
      hasRichBudget(24) &&
      (isTavern ? (tier < 2 || k % 2 === 0) : ((k + floor(r2 * 5)) % 2 === 0 || count <= 2));

    if (wantAwning) {
      // Lively +0.92 m 3D fabric awning with valance skirt
      const awMat =
        isTavern && count >= 3 && k % 2 === 1
          ? pick([MAT.awningWine, MAT.awningNavy, MAT.awningGreen, MAT.awningOchre, MAT.awningCream], (r1 + k * 0.29) % 1)
          : style.awning;
      edgeAwning(awMat, p, ux, uy, nx, ny, uc - bw / 2 - 0.04, uc + bw / 2 + 0.04, 0.92, yWin1 + 0.42, yWin1 - 0.14, 0.22);
    } else {
      // Dark bronze/timber tavern signboard fascia strictly above glass
      edgeBox(isTavern ? MAT.timberDark : MAT.bronze, p, ux, uy, nx, ny, uc - bw / 2 - 0.08, uc + bw / 2 + 0.08, 0, 0.28, yWin1 + 0.02, yWin1 + 0.30);
    }
  }
};

// 6. Multi-Story White Wooden Santander *Galería* (+0.80 to +0.84 m, corbel brackets, double-tier belt, mullions)
const buildGaleria = (p, ux, uy, nx, ny, uc, w, depth, y0, y1, floorRows, style, { doubleTier = false } = {}) => {
  const hw = w / 2;
  // Solid white wooden bay volume
  edgeBox(style.galeriaFrame, p, ux, uy, nx, ny, uc - hw, uc + hw, 0, depth, y0, y1, { top: false, bottom: false });
  // Molded stone base sill strictly below box
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - hw - 0.12, uc + hw + 0.12, 0, depth + 0.12, y0 - 0.24, y0);
  // Carved 3D stone corbel brackets strictly underneath the sill slab!
  if (hasRichBudget(30)) {
    const corbelPositions = w >= 2.35 && tier === 0 ? [uc - hw + 0.18, uc, uc + hw - 0.18] : [uc - hw + 0.20, uc + hw - 0.20];
    for (const cx of corbelPositions) {
      edgeCorbel(style.stoneBand, p, ux, uy, nx, ny, cx, 0.24, 0.14, depth + 0.04, y0 - 0.64, y0 - 0.24);
    }
  }
  // Crowning molded stone cornice strictly above box
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - hw - 0.16, uc + hw + 0.16, 0, depth + 0.20, y1, y1 + 0.24);

  // Double-tier panoramic Belle Époque belt molding dividing lower & upper tiers cleanly between floor rows!
  if (doubleTier && floorRows.length >= 4 && hasRichBudget(16)) {
    const midIdx = floor(floorRows.length / 2) - 1;
    const yBelt0 = floorRows[midIdx][1] + 0.20;
    const yBelt1 = yBelt0 + 0.20;
    if (yBelt1 < floorRows[midIdx + 1][0] - 0.06) {
      edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - hw - 0.08, uc + hw + 0.08, depth, depth + 0.14, yBelt0, yBelt1, { back: false });
    }
  }

  // Subdivided white wooden mullions via spaced glass panes (+0.20 m proud of galería face -> zero overlap!)
  const panes = w >= 2.55 && tier === 0 ? 3 : 2;
  const margin = 0.20, mullion = 0.18;
  const paneW = (w - 2 * margin - (panes - 1) * mullion) / panes;
  const dGlass = depth + 0.20;

  for (const [fy0, fy1] of floorRows) {
    if (fy0 < y0 + 0.12 || fy1 > y1 - 0.10) continue;
    const gy0 = fy0 + 0.06, gy1 = fy1 + 0.10;
    for (let pi = 0; pi < panes; pi++) {
      const pu0 = uc - hw + margin + pi * (paneW + mullion);
      edgeQuad(style.glass, p, ux, uy, nx, ny, pu0, pu0 + paneW, dGlass, gy0, gy1);
    }
    // Flanking side glass panes (+0.20 m outward in ±u, clear of main facade by 0.20 m)
    if (tier < 2 && depth >= 0.76 && hasRichBudget(8)) {
      const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
      const dA = 0.20, dB = depth - 0.14;
      const uR = uc + hw + 0.20, uL = uc - hw - 0.20;
      s.quad(style.glass, pt(uR, dB, gy0), pt(uR, dA, gy0), pt(uR, dA, gy1), pt(uR, dB, gy1));
      s.quad(style.glass, pt(uL, dA, gy0), pt(uL, dB, gy0), pt(uL, dB, gy1), pt(uL, dA, gy1));
    }
  }
};

// 7. Wrought-Iron *Balcón Corrido* (+0.64 m) OR Stone-Balustrade Bay Terrace (+0.78 m) with Corbels
const buildBalconySpan = (p, ux, uy, nx, ny, u0, u1, yFloor, style, kind = "iron") => {
  const spanW = u1 - u0;
  if (spanW < 1.15 || !hasBudget(28)) return;
  const depth = kind === "stone_terrace" ? 0.78 : 0.64;
  const slabH = kind === "stone_terrace" ? 0.24 : 0.20;
  // 3D cantilevered stone floor slab
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, u0, u1, 0, depth, yFloor - slabH, yFloor);

  // Carved stone console corbels underneath prominent balconies
  if (tier === 0 && hasRichBudget(36)) {
    const numC = spanW >= 5.2 ? 3 : 2;
    for (let c = 0; c < numC; c++) {
      const uc = mix(u0 + 0.28, u1 - 0.28, c / (numC - 1));
      edgeCorbel(style.stoneBand, p, ux, uy, nx, ny, uc, 0.20, 0.12, depth - 0.08, yFloor - slabH - 0.30, yFloor - slabH);
    }
  }

  if (kind === "stone_terrace") {
    const railH = 0.92;
    // Left & right solid parapet returns strictly below coping
    edgeBox(style.trim, p, ux, uy, nx, ny, u0, u0 + 0.18, 0, depth, yFloor, yFloor + railH - 0.16, { top: false, bottom: false });
    edgeBox(style.trim, p, ux, uy, nx, ny, u1 - 0.18, u1, 0, depth, yFloor, yFloor + railH - 0.16, { top: false, bottom: false });
    // Front stone balustrade strictly between returns (with intermediate stone dies on wide terraces)
    edgeBox(style.trim, p, ux, uy, nx, ny, u0 + 0.18, u1 - 0.18, depth - 0.18, depth - 0.02, yFloor, yFloor + railH - 0.16, { back: true, top: false, bottom: false, left: false, right: false });
    // Molded stone coping strictly above balustrade
    edgeBox(style.stoneBand, p, ux, uy, nx, ny, u0 - 0.04, u1 + 0.04, depth - 0.24, depth + 0.04, yFloor + railH - 0.16, yFloor + railH, { back: true });
  } else {
    // Crisp wrought-iron balustrade (strictly disjoint rails & balusters)
    const railH = 0.94;
    const dIn = depth - 0.10, dOut = depth - 0.02;
    edgeBox(MAT.iron, p, ux, uy, nx, ny, u0 + 0.04, u1 - 0.04, dIn, dOut, yFloor + railH - 0.08, yFloor + railH, { back: true });
    edgeBox(MAT.iron, p, ux, uy, nx, ny, u0 + 0.04, u0 + 0.12, 0.02, dIn, yFloor + railH - 0.08, yFloor + railH, { front: false, bottom: false });
    edgeBox(MAT.iron, p, ux, uy, nx, ny, u1 - 0.12, u1 - 0.04, 0.02, dIn, yFloor + railH - 0.08, yFloor + railH, { front: false, bottom: false });
    // Mid-rail ornamental bar on rich buildings
    if (tier === 0 && hasRichBudget(16)) {
      edgeBox(MAT.iron, p, ux, uy, nx, ny, u0 + 0.08, u1 - 0.08, dIn, dOut, yFloor + 0.16, yFloor + 0.22, { back: true, left: false, right: false });
    }
    const postSpacing = tier === 2 ? 2.5 : tier === 1 ? 1.85 : 1.05;
    const bars = min(tier === 2 ? 3 : tier === 1 ? 4 : 6, max(2, floor(spanW / postSpacing) + 1));
    const yBarBot = tier === 0 && hasRichBudget(16) ? yFloor + 0.22 : yFloor;
    for (let b = 0; b < bars; b++) {
      const ub = mix(u0 + 0.10, u1 - 0.10, b / (bars - 1));
      edgeBox(MAT.iron, p, ux, uy, nx, ny, ub - 0.035, ub + 0.035, dIn, dOut, yBarBot, yFloor + railH - 0.08, { back: true, top: false, bottom: false });
    }
  }
};

// 8. Framed Window / Pedimented French Door (+0.20 m glass, sill, lintel, optional carved 3D pediment & shutters)
const buildWindow = (
  p, ux, uy, nx, ny, uc, w, y0, y1, style,
  { sill = true, lintel = true, pediment = false, shutter = false, french = false } = {}
) => {
  const hw = w / 2;
  const gy0 = french ? y0 - 0.24 : y0;
  const gy1 = french ? y1 + 0.08 : y1;
  edgeQuad(style.glass, p, ux, uy, nx, ny, uc - hw, uc + hw, 0.20, gy0, gy1);
  if (sill && !french && hasBudget(10)) {
    edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - hw - 0.14, uc + hw + 0.14, 0, 0.28, gy0 - 0.14, gy0);
  }
  if (lintel && hasBudget(10)) {
    edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - hw - 0.16, uc + hw + 0.16, 0, 0.30, gy1, gy1 + 0.18);
  }
  if (pediment && hasRichBudget(10)) {
    // 3D triangular carved stone pediment sitting strictly ABOVE lintel (gy1 + 0.18 .. gy1 + 0.56)
    edgePediment(style.trim, p, ux, uy, nx, ny, uc, hw + 0.14, 0.30, gy1 + 0.18, 0.36);
  }
  if (shutter && style.shutter && tier === 0 && hasRichBudget(20)) {
    // Shutters project +0.16 m (distinct plane from quoins +0.22, pilasters +0.22 and glass +0.20)
    const sw = 0.30;
    edgeBox(style.shutter, p, ux, uy, nx, ny, uc - hw - sw - 0.04, uc - hw - 0.04, 0, 0.16, gy0 + 0.02, gy1 - 0.02);
    edgeBox(style.shutter, p, ux, uy, nx, ny, uc + hw + 0.04, uc + hw + sw + 0.04, 0, 0.16, gy0 + 0.02, gy1 - 0.02);
  }
};

const buildEdgeBand = (mat, p, ux, uy, nx, ny, len, y0, y1, depth) => {
  if (len < 0.75) return;
  edgeBox(mat, p, ux, uy, nx, ny, 0, len, 0, depth, y0, y1);
};

const buildModillions = (mat, p, ux, uy, nx, ny, len, yTop, depth) => {
  if (len < (tier === 1 ? 5.2 : 3.8) || tier === 2 || !hasRichBudget(40)) return;
  const sp = tier === 1 ? 2.7 : 1.75;
  const cnt = min(tier === 1 ? 5 : 7, max(2, floor((len - 0.8) / sp)));
  const step = (len - 0.8) / cnt;
  for (let k = 0; k < cnt; k++) {
    const uc = 0.4 + (k + 0.5) * step;
    edgeBox(mat, p, ux, uy, nx, ny, uc - 0.11, uc + 0.11, 0, depth - 0.08, yTop - 0.28, yTop, { top: false });
  }
};

// ---------- Concave-Safe Roof Builder (Mansard + Arched Buhardillas, Villa Gables, Hipped Tile + Chimneys) ----------
const buildRoof = (part, style) => {
  const { pts: o, top, area, edges } = part;
  // Always cap flat base slab at top + 0.24 so no open holes can ever exist
  lid(style.roof, o, top + 0.24);

  if (area < 34 && parts.length > 1) {
    if (tier < 2 && hasRichBudget(30)) {
      for (const e of edges) {
        if (!e.isRoad && tier >= 1) continue;
        if (e.len < 2.2 || e.adjTop >= top - 0.4) continue;
        edgeBox(style.stoneBand, e.p, e.ux, e.uy, e.nx, e.ny, 0, e.len, -0.22, 0.26, top + 0.24, top + 0.72, { back: true });
      }
    }
    return;
  }

  let baseRing = o, topRing = null, usedExact = true;
  const wantInset = style.mansard ? 1.28 : 1.62;
  for (const d of [wantInset, wantInset * 0.72, 0.65]) {
    const cand = insetPoly(o, d);
    if (cand) { topRing = cand; break; }
  }
  if (!topRing) {
    const simp = simplifyForRoof(o, 1.55);
    if (simp) {
      for (const d of [wantInset, 0.95, 0.60]) {
        const cand = insetPoly(simp, d);
        if (cand) { baseRing = simp; topRing = cand; usedExact = false; break; }
      }
    }
  }

  if (topRing) {
    const y0 = top + 0.24;
    const rise = style.mansard ? (top >= 24 ? 3.2 : 2.95) : (style.archetype === "villa_palacete" ? 3.15 : top >= 24 ? 3.05 : 2.70);
    const y1 = y0 + rise;
    const n = baseRing.length;
    for (let i = 0; i < n; i++) {
      const p = baseRing[i], q = baseRing[(i + 1) % n];
      const tp = topRing[i], tq = topRing[(i + 1) % n];
      s.quad(style.roof, at(p[0], p[1], y0), at(q[0], q[1], y0), at(tq[0], tq[1], y1), at(tp[0], tp[1], y1));
    }
    lid(style.mansard ? style.roofDeck : style.roof, topRing, y1);

    // Zinc upper mansard cresting deck
    if (style.mansard) {
      const innerCrown = insetPoly(topRing, 0.55);
      if (innerCrown && tier < 2 && hasRichBudget(40)) {
        for (let i = 0; i < topRing.length; i++) {
          const p = topRing[i], q = topRing[(i + 1) % topRing.length];
          const tp = innerCrown[i], tq = innerCrown[(i + 1) % innerCrown.length];
          s.quad(style.roofDeck, at(p[0], p[1], y1), at(q[0], q[1], y1), at(tq[0], tq[1], y1 + 0.50), at(tp[0], tp[1], y1 + 0.50));
        }
        lid(style.roofDeck, innerCrown, y1 + 0.50);
      }
    }

    // Villa decorative timber/stone gables + arched/gabled *buhardillas* on road roof slopes
    if (usedExact) {
      for (const e of edges) {
        if (!e.isRoad || e.len < 4.4 || e.adjTop >= top - 0.5) continue;
        // Verify roof wing has enough interior depth behind this edge so gables/dormers never poke out back!
        const midBack = [e.p[0] + e.ux * (e.len / 2) - e.nx * 1.9, e.p[1] + e.uy * (e.len / 2) - e.ny * 1.9];
        const hasDepth = pointInPoly(midBack, o);
        if (!hasDepth) continue;

        if (style.villaGables && e.len >= 7.2 && hasRichBudget(36)) {
          const gw = min(5.0, max(3.6, e.len * 0.36));
          edgeVillaGable(style.wall, style.bargeboard, style.glass, style.roof, e.p, e.ux, e.uy, e.nx, e.ny, e.len / 2, gw, y0 + 0.02, min(rise - 0.25, 2.55));
          // Flanking dormers beside gable on wide villa facades
          if (e.len >= 13.0 && hasRichBudget(60)) {
            for (const uc of [e.len * 0.20, e.len * 0.80]) {
              const pBack = [e.p[0] + e.ux * uc - e.nx * 1.25, e.p[1] + e.uy * uc - e.ny * 1.25];
              if (pointInPoly(pBack, o)) {
                edgeDormer(style.trim, style.glass, style.roof, style.stoneBand, e.p, e.ux, e.uy, e.nx, e.ny, uc, 1.28, y0 + 0.28, { arched: false });
              }
            }
          }
        } else if (style.dormers && hasRichBudget(40)) {
          const sp = tier === 2 ? 7.2 : tier === 1 ? 5.6 : 4.7;
          const cnt = max(1, min(tier === 2 ? 2 : 4, floor((e.len - 1.6) / sp)));
          const step = (e.len - 1.6) / cnt;
          for (let k = 0; k < cnt; k++) {
            if (!hasRichBudget(26)) break;
            const uc = 0.8 + (k + 0.5) * step;
            const pBack = [e.p[0] + e.ux * uc - e.nx * 1.25, e.p[1] + e.uy * uc - e.ny * 1.25];
            if (!pointInPoly(pBack, o)) continue;
            edgeDormer(style.trim, style.glass, style.roof, style.stoneBand, e.p, e.ux, e.uy, e.nx, e.ny, uc, 1.32, y0 + 0.28, { arched: style.mansard });
          }
        }
      }
    }

    // Dressed sandstone or Cantabrian brick chimneys with stone caps
    if (area >= 55 && tier < 2 && hasRichBudget(30)) {
      const { pt: ic, radius } = interiorCenter(topRing);
      if (radius >= 1.15) {
        const chimMat =
          style.archetype === "reina_belle_epoque" || style.archetype === "villa_palacete"
            ? MAT.sandstone
            : MAT.brickWarm;
        const chimTop = y1 + (style.mansard ? 2.1 : 1.75);
        rotBox(chimMat, ic[0], ic[1], 0.25, 1.10, 0.74, y1 - 0.3, chimTop);
        rotBox(style.stoneBand, ic[0], ic[1], 0.25, 1.34, 0.96, chimTop, chimTop + 0.24);
      }
    }
  } else if (tier < 2 && hasRichBudget(35)) {
    // Clean sculpted stone roof parapet fallback for highly concave narrow wings
    for (const e of edges) {
      if (!e.isRoad && tier >= 1) continue;
      if (e.len < 2.2 || e.adjTop >= top - 0.4) continue;
      edgeBox(style.stoneBand, e.p, e.ux, e.uy, e.nx, e.ny, 0, e.len, -0.24, 0.26, top + 0.24, top + 0.84, { back: true });
    }
  }
};

// ---------- Sculpted Octagonal Corner *Torreón* / Belle Époque Cupola or Stepped Pediment ----------
const buildCornerFeature = (style) => {
  if (!m.corner) return null;
  let best = null;
  for (const part of parts) {
    const o = part.pts, n = o.length;
    for (let i = 0; i < n; i++) {
      const prevE = (i - 1 + n) % n;
      if (!part.roadSet.has(prevE) && !part.roadSet.has(i)) continue;
      const bothRoad = part.roadSet.has(prevE) && part.roadSet.has(i);
      const prev = o[prevE], cur = o[i], next = o[(i + 1) % n];
      const v1x = cur[0] - prev[0], v1y = cur[1] - prev[1], l1 = hypot(v1x, v1y);
      const v2x = next[0] - cur[0], v2y = next[1] - cur[1], l2 = hypot(v2x, v2y);
      if (l1 < 1.6 || l2 < 1.6) continue;
      const cross = (v1x * v2y - v1y * v2x) / (l1 * l2);
      if (cross < 0.30) continue;
      const n1 = part.edges[prevE].adjTop;
      const n2 = part.edges[i].adjTop;
      if (n1 >= part.top - 1.5 || n2 >= part.top - 1.5) continue;
      const score = (bothRoad ? 130 : 0) + part.top * 3.0 + min(l1, l2) * 1.2 + cross * 22;
      if (!best || score > best.score) best = { part, vertexIdx: i, prev, cur, next, l1, l2, score };
    }
  }
  if (!best) return null;

  const { part, vertexIdx, prev, cur, next, l1, l2 } = best;
  const top = part.top;
  const u1x = (prev[0] - cur[0]) / l1, u1y = (prev[1] - cur[1]) / l1;
  const u2x = (next[0] - cur[0]) / l2, u2y = (next[1] - cur[1]) / l2;
  const bx = u1x + u2x, by = u1y + u2y, bl = hypot(bx, by) || 1;
  const ix = bx / bl, iy = by / bl;
  const ox = -ix, oy = -iy;
  const ang = Math.atan2(oy, ox);

  const inset = min(1.38, min(l1, l2) * 0.28);
  let cx = cur[0] + ix * inset, cy = cur[1] + iy * inset;
  if (!pointInPoly([cx, cy], part.pts)) {
    cx = cur[0] + ix * 0.65;
    cy = cur[1] + iy * 0.65;
  }

  if (style.cornerStyle === "cupola") {
    // Octagonal Belle Époque corner *torreón* with lantern drum, cornice ring, bell slate dome & zinc/brass finial!
    const rad = min(2.40, max(1.55, min(l1, l2) * 0.32));
    const yDrum0 = max(top - 3.0, 4.2);
    const yDrum1 = top + (top >= 30 ? 2.7 : 3.2);
    const sides = 8;
    // Lower octagonal cornice ring just above roof eave
    turned(style.stoneBand, cx, cy, [[top + 0.14, rad + 0.20], [top + 0.42, rad + 0.20]], sides, { turn: ang, cap: true, base: true });
    // Engaged octagonal lantern drum
    turned(style.trim, cx, cy, [[yDrum0, rad], [yDrum1, rad]], sides, { turn: ang, cap: false, base: false });
    // Upper crowning molded cornice collar
    turned(style.stoneBand, cx, cy, [[yDrum1, rad + 0.30], [yDrum1 + 0.32, rad + 0.30]], sides, { turn: ang });
    // Faceted lantern windows (+0.20 m outward from drum facets)
    const wy0 = top + 0.62, wy1 = yDrum1 - 0.26;
    for (let k = 0; k < sides; k++) {
      const a0 = (k / sides) * 2 * PI + ang;
      const a1 = ((k + 1) / sides) * 2 * PI + ang;
      const am = (a0 + a1) / 2;
      if (cos(am - ang) < -0.25) continue;
      const p0 = [cx + rad * cos(a0), cy + rad * sin(a0)];
      const p1 = [cx + rad * cos(a1), cy + rad * sin(a1)];
      const edx = p1[0] - p0[0], edy = p1[1] - p0[1], elen = hypot(edx, edy);
      const eux = edx / elen, euy = edy / elen, enx = euy, eny = -eux;
      edgeQuad(style.glass, p0, eux, euy, enx, eny, elen * 0.20, elen * 0.80, 0.20, wy0, wy1);
    }
    // Sculpted Belle Époque ogee/bell cupola dome (slate) + zinc lantern neck + finial spire!
    const spireH = top >= 30 ? 3.8 : 4.2;
    const ySp0 = yDrum1 + 0.32;
    turned(
      MAT.slate,
      cx,
      cy,
      [
        [ySp0, rad + 0.16],
        [ySp0 + spireH * 0.32, rad * 0.90],
        [ySp0 + spireH * 0.66, rad * 0.46],
        [ySp0 + spireH * 0.92, rad * 0.16],
        [ySp0 + spireH, 0.14],
      ],
      sides,
      { turn: ang, cap: false, base: false }
    );
    // Zinc/brass finial orb & lightning needle
    const finialMat = style.archetype === "reina_belle_epoque" || style.archetype === "villa_palacete" ? MAT.brass : MAT.zinc;
    turned(
      finialMat,
      cx,
      cy,
      [
        [ySp0 + spireH, 0.18],
        [ySp0 + spireH + 0.24, 0.24],
        [ySp0 + spireH + 0.46, 0.12],
        [ySp0 + spireH + 1.35, 0.04],
      ],
      6,
      { turn: ang, cap: false, base: false }
    );
    return { partIdx: part.idx, vertexIdx, yMax: yDrum0 - 0.20 };
  } else {
    // Sculpted corner belvedere pavilion with triangular stone pediment & pyramidal zinc/slate cap
    const w = min(4.2, max(2.9, min(l1, l2) * 0.48));
    const d = w * 0.85;
    const y0 = top + 0.20, y1 = top + 3.05;
    rotBox(style.wall, cx, cy, ang, d, w, y0, y1, { cap: false });
    rotBox(style.stoneBand, cx, cy, ang, d + 0.46, w + 0.46, y1, y1 + 0.30);
    const fx = ox, fy = oy, rx = -oy, ry = ox;
    const faceMid = [cx + fx * (d / 2), cy + fy * (d / 2)];
    const pLeft = [faceMid[0] - rx * (w / 2), faceMid[1] - ry * (w / 2)];
    edgeQuad(style.glass, pLeft, rx, ry, fx, fy, w * 0.24, w * 0.76, 0.20, y0 + 0.50, y1 - 0.36);
    const pedH = 1.44, hw = w / 2 + 0.24, d0 = -0.18, d1 = 0.28;
    const pt = (u, dp, y) => at(faceMid[0] + rx * u + fx * dp, faceMid[1] + ry * u + fy * dp, y);
    const yp = y1 + 0.30;
    s.tri(style.stoneBand, pt(-hw, d1, yp), pt(hw, d1, yp), pt(0, d1, yp + pedH));
    s.tri(style.stoneBand, pt(hw, d0, yp), pt(-hw, d0, yp), pt(0, d0, yp + pedH));
    s.quad(style.stoneBand, pt(-hw, d1, yp), pt(0, d1, yp + pedH), pt(0, d0, yp + pedH), pt(-hw, d0, yp));
    s.quad(style.stoneBand, pt(0, d1, yp + pedH), pt(hw, d1, yp), pt(hw, d0, yp), pt(0, d0, yp + pedH));
    turned(style.roof, cx, cy, [[yp, max(w, d) * 0.62], [yp + 1.65, 0.14]], 4, { turn: ang + PI / 4, cap: false, base: false });
    turned(MAT.zinc, cx, cy, [[yp + 1.65, 0.14], [yp + 2.45, 0.04]], 6, { turn: ang, cap: false, base: false });
    return { partIdx: part.idx, vertexIdx, yMax: top - 0.30 };
  }
};

// ---------- PHASE 1: Primary Shells (Buried-Seam Culled Plinths + Walls), Roofs & Corner Landmark ----------
const partOrder = [...parts].sort((a, b) => (b.roadSet.size * 100 + b.area) - (a.roadSet.size * 100 + a.area));
const partMeta = new Map();

for (const part of partOrder) {
  const { idx, top, edges } = part;
  const plinthTop = top <= 8.5 ? 3.2 : top <= 12.0 ? 3.6 : (st.archetype === "villa_palacete" ? 3.8 : 4.0);
  const floorH = top <= 12.0 ? 3.15 : 3.25;
  const rows = [];
  for (let y = plinthTop + 0.85; y + 1.85 <= top - 0.65; y += floorH) rows.push([y, y + 1.85]);

  // Precompute stringcourse elevations for this part so quoins & pilasters split cleanly around them!
  const yBreaks = [];
  if (rows.length >= 3) {
    const yS1 = rows[0][1] + 0.40;
    if (yS1 < top - 1.5) yBreaks.push([yS1, yS1 + 0.22]);
    if (rows.length >= 6 && tier < 2) {
      const yS2 = rows[3][1] + 0.40;
      if (yS2 < top - 1.5) yBreaks.push([yS2, yS2 + 0.22]);
    }
  }
  partMeta.set(idx, { plinthTop, rows, yBreaks });

  // 1a. Ashlar stone retaining plinth (sk -> plinthTop) & upper wall (plinthTop -> top), culling strictly buried internal seams!
  for (const e of edges) {
    if (e.len < 0.04) continue;
    if (e.fullBuried && e.minCover >= top - 0.12) continue;

    // Plinth segment: starts cleanly at sk (or skips if buried below neighbor part)
    if (!(e.fullBuried && e.minCover >= plinthTop - 0.12)) {
      const pBot = sk;
      s.quad(st.plinth, at(e.p[0], e.p[1], pBot), at(e.q[0], e.q[1], pBot), at(e.q[0], e.q[1], plinthTop), at(e.p[0], e.p[1], plinthTop));
    }

    // Upper facade wall segment: starts at max(plinthTop, buried neighbor roof - 0.15)
    const wBot = e.fullBuried && e.minCover > plinthTop + 0.2 ? min(top, e.minCover - 0.15) : plinthTop;
    if (top > wBot + 0.04) {
      s.quad(st.wall, at(e.p[0], e.p[1], wBot), at(e.q[0], e.q[1], wBot), at(e.q[0], e.q[1], top), at(e.p[0], e.p[1], top));
    }
  }

  // 1b. Concave-safe roof (mansard + dormers / villa gables / hipped tile + chimneys)
  buildRoof(part, st);
}

// 1c. Sculpted corner landmark (*torreón* / cupola / corner pediment)
const cupolaCorner = buildCornerFeature(st);

// ---------- PHASE 2: Corner Stone Quoins (+0.22 m) on Top Prominent Convex Street Corners ----------
const maxQuoinCorners = tier === 0 ? 6 : tier === 1 ? 4 : 2;
for (let ci = 0; ci < min(quoinCorners.length, maxQuoinCorners); ci++) {
  if (!hasRichBudget(60)) break;
  const corner = quoinCorners[ci];
  const { yBreaks } = partMeta.get(corner.part.idx);
  buildCornerQuoins(corner, st, yBreaks, cupolaCorner);
}

// ---------- PHASE 3: Historic Facades (Plinth Ledges, Deep Modillioned Cornices, Stringcourses, Pilasters, Galerías, Balconies, Pediments & Bajos) ----------
const portalState = { placed: false };
const porchState = { placed: false };

for (const part of partOrder) {
  const { idx, top, edges } = part;
  const { plinthTop, rows, yBreaks } = partMeta.get(idx);
  const galeriaTop = rows.length ? min(top - 0.60, rows[rows.length - 1][1] + 0.24) : top - 0.60;
  const galeriaBot = plinthTop + 0.34;

  // Process road edges before non-road edges so prime street facades always get priority budget!
  const sortedEdges = [...edges].sort((a, b) => (b.isRoad ? 1 : 0) - (a.isRoad ? 1 : 0) || b.len - a.len);

  for (const e of sortedEdges) {
    const { p, ux, uy, nx, ny, len, isRoad, adjTop } = e;
    if (len < 0.9 || adjTop >= top - 0.4) continue;

    const minSideBandLen = tier === 2 ? 5.2 : tier === 1 ? 3.2 : 1.6;
    const minRoadBandLen = tier === 2 ? 2.4 : 1.5;

    // 3a. Deep-slope ashlar foundation water-table & retaining buttresses when slope drops > 4.5 m!
    if (isRoad && sk <= -4.5 && adjTop < 0.5 && len >= 4.2 && hasRichBudget(30)) {
      buildEdgeBand(st.stoneBand, p, ux, uy, nx, ny, len, -0.35, -0.05, 0.26);
      if (sk <= -6.2 && len >= 6.5 && hasRichBudget(40)) {
        const bCnt = min(3, max(2, floor(len / 7.5) + 1));
        for (let b = 0; b < bCnt; b++) {
          const ub = mix(0.65, len - 0.65, b / (bCnt - 1));
          edgeBox(st.plinth, p, ux, uy, nx, ny, ub - 0.32, ub + 0.32, 0, 0.34, sk, -0.35, { top: false, bottom: false });
        }
      }
    }

    // 3b. Ground-level projecting stone plinth ledge (+0.34 m road, +0.24 m side)
    if (adjTop < plinthTop - 0.4 && (isRoad ? len >= minRoadBandLen : len >= minSideBandLen) && hasBudget(10)) {
      buildEdgeBand(st.stoneBand, p, ux, uy, nx, ny, len, plinthTop - 0.22, plinthTop + 0.12, isRoad ? 0.34 : 0.24);
    }

    // 3c. Deep modillioned crowning cornice (+0.46 to +0.52 m road, +0.28 m side)
    if (adjTop < top - 0.5 && (isRoad ? len >= minRoadBandLen : len >= minSideBandLen) && hasBudget(10)) {
      const cDepth = isRoad
        ? (st.archetype === "reina_belle_epoque" || st.archetype === "villa_palacete" ? 0.50 : 0.46)
        : 0.28;
      buildEdgeBand(st.stoneBand, p, ux, uy, nx, ny, len, top - 0.26, top + 0.24, cDepth);
      if (isRoad && st.modillions && len >= 3.8 && tier < 2) {
        buildModillions(st.stoneBand, p, ux, uy, nx, ny, len, top - 0.26, cDepth);
      }
    }

    // 3d. Horizontal stone stringcourses on road facades (strictly matching yBreaks)
    if (isRoad && len >= (tier === 2 ? 4.6 : 3.0) && yBreaks.length && hasBudget(16)) {
      for (const [sy0, sy1] of yBreaks) {
        if (sy0 > adjTop + 0.8 && sy1 < top - 1.4) {
          buildEdgeBand(st.stoneBand, p, ux, uy, nx, ny, len, sy0, sy1, 0.26);
        }
      }
    }

    // 3e. Ground-floor street frontage (porches, maritime taverns + awnings, portals, garden railings)
    if (isRoad && adjTop < 1.0 && len >= (tier === 2 ? 3.2 : 2.6)) {
      buildGroundRoadEdge(idx, e, plinthTop, st, portalState, porchState);
    } else if (!isRoad && adjTop < 1.0 && len >= 5.5 && tier < 2 && hasRichBudget(16)) {
      const cnt = max(1, floor((len - 1.6) / 4.4));
      const step = (len - 1.6) / cnt;
      for (let k = 0; k < cnt; k++) {
        const uc = 0.8 + (k + 0.5) * step;
        edgeQuad(MAT.shopGlass, p, ux, uy, nx, ny, uc - 0.72, uc + 0.72, 0.20, 1.0, min(plinthTop - 0.65, 2.8));
      }
    }

    // 3f. Upper-floor historic facades
    const visibleRows = rows.filter(([y0]) => y0 >= adjTop + 0.65);
    if (!visibleRows.length || !hasBudget(12)) continue;

    // Respect corner stone quoin zones cleanly (zero overlap!)
    const padL = e.quoinStart ? 1.10 : 0.56;
    const padR = e.quoinEnd ? 1.10 : 0.56;
    const usable = len - padL - padR;

    if (isRoad && usable >= (tier === 2 ? 2.4 : 1.9)) {
      const baySpacing = tier === 2 ? 4.8 : tier === 1 ? 3.95 : 3.30;
      const bays = max(1, floor(usable / baySpacing));
      const step = usable / bays;
      const canGaleria =
        st.archetype !== "villa_palacete" &&
        visibleRows.length >= 2 &&
        len >= 4.8 &&
        galeriaTop - max(galeriaBot, adjTop + 0.6) >= 4.4;

      // Classify each bay along this road facade
      const bayTypes = [];
      for (let k = 0; k < bays; k++) {
        const isEdgeBay = k === 0 || k === bays - 1;
        const isCenterBay = bays >= 3 && k === floor(bays / 2);
        let bt = "window";
        if (st.archetype === "villa_palacete") {
          if (isCenterBay && step >= 2.5) bt = "stone_terrace";
          else if (bays >= 2 && step >= 2.3 && k % 2 === 0) bt = "iron_balcony";
          else bt = "shuttered_window";
        } else if (st.archetype === "reina_belle_epoque") {
          if (canGaleria && ((bays >= 3 && (isEdgeBay || (bays >= 5 && k % 2 === 0))) || (bays === 2 && k === 0))) bt = "galeria";
          else if (step >= 2.45) bt = "stone_terrace";
          else bt = "iron_balcony";
        } else if (st.archetype === "canalejas_noble") {
          if (canGaleria && ((bays >= 3 && (isCenterBay || (bays >= 5 && k % 2 === 1))) || (bays === 2 && k === floor(r2 * 2)))) bt = "galeria";
          else if (step >= 2.35) bt = k === floor(bays / 2) && st.doubleTierGaleria ? "stone_terrace" : "iron_balcony";
        } else {
          // Puertochico & Tetuán historic maritime blocks
          if (canGaleria && bays >= 2 && (k + floor(r1 * 3)) % 2 === 0 && step >= 2.6) bt = "galeria";
          else if (step >= 2.25 && (k % 2 === 1 || bays === 1)) bt = "iron_balcony";
          else bt = "shuttered_window";
        }
        bayTypes.push(bt);
      }

      // 1) Multi-story white wooden *galerías* (+0.80 to +0.84 m) with corbel brackets & mullions
      const isGaleriaBay = new Array(bays).fill(false);
      for (let k = 0; k < bays; k++) {
        if (bayTypes[k] !== "galeria" || !hasBudget(45)) continue;
        const uc = padL + (k + 0.5) * step;
        const gw = min(step - 0.58, st.doubleTierGaleria ? 2.75 : 2.38);
        const gDepth = st.doubleTierGaleria ? 0.84 : 0.80;
        const gBot = max(galeriaBot, adjTop + 0.55);
        if (gw >= 1.48 && spanClear(idx, p, ux, uy, nx, ny, uc - gw / 2 - 0.18, uc + gw / 2 + 0.18, gDepth + 0.25, gBot)) {
          buildGaleria(p, ux, uy, nx, ny, uc, gw, gDepth, gBot, galeriaTop, visibleRows, st, {
            doubleTier: st.doubleTierGaleria,
          });
          isGaleriaBay[k] = true;
        } else {
          bayTypes[k] = st.archetype === "reina_belle_epoque" ? "stone_terrace" : "iron_balcony";
        }
      }

      // 2) Carved vertical stone pilasters flanking non-galería bays on grand Belle Époque & villa facades
      if (tier < 2 && bays >= 2 && step >= 2.8 && hasRichBudget(80)) {
        const yPilBot = max(plinthTop + 0.14, adjTop + 0.55);
        const yPilTop = top - 0.28;
        for (let k = 1; k < bays; k++) {
          if (isGaleriaBay[k - 1] && isGaleriaBay[k]) continue;
          if (tier === 1 && k % 2 === 0) continue;
          const up = padL + k * step;
          if (!spanClear(idx, p, ux, uy, nx, ny, up - 0.24, up + 0.24, 0.30, yPilBot)) continue;
          buildPilaster(st, p, ux, uy, nx, ny, up, yPilBot, yPilTop, yBreaks);
        }
      }

      // 3) Unified wrought-iron *balcones corridos* (+0.64 m) & stone-balustrade bay terraces (+0.78 m)
      const useCorrido = tier >= 1 || visibleRows.length >= 4 || st.archetype === "puertochico_maritime";
      for (let ri = 0; ri < visibleRows.length; ri++) {
        if (!hasBudget(12)) break;
        const [y0, y1] = visibleRows[ri];
        const isNobleRow = ri === 0 || (visibleRows.length >= 3 && ri === visibleRows.length - 1);
        const wantBalcRow =
          tier === 0
            ? (visibleRows.length <= 4 || isNobleRow || ri % 2 === 0)
            : tier === 1
            ? isNobleRow
            : (ri === 0 && len >= 4.2);

        if (wantBalcRow && hasBudget(28)) {
          let k = 0;
          while (k < bays) {
            if (isGaleriaBay[k] || (bayTypes[k] !== "iron_balcony" && bayTypes[k] !== "stone_terrace")) { k++; continue; }
            const kind = bayTypes[k];
            let kEnd = k;
            if (useCorrido) {
              while (kEnd + 1 < bays && !isGaleriaBay[kEnd + 1] && bayTypes[kEnd + 1] === kind) kEnd++;
            }
            const ucStart = padL + (k + 0.5) * step;
            const ucEnd = padL + (kEnd + 0.5) * step;
            const bwHalf = min(step * 0.42, 1.15);
            const uA = ucStart - bwHalf, uB = ucEnd + bwHalf;
            const bDepth = kind === "stone_terrace" ? 0.78 : 0.64;
            if (spanClear(idx, p, ux, uy, nx, ny, uA, uB, bDepth, y0)) {
              buildBalconySpan(p, ux, uy, nx, ny, uA, uB, y0 - 0.28, st, kind === "stone_terrace" ? "stone_terrace" : "iron");
            }
            k = kEnd + 1;
          }
        }

        // 4) Framed windows & pedimented French balcony doors
        const winW = min(step - 0.90, 1.48);
        if (winW < 0.80) continue;
        for (let k = 0; k < bays; k++) {
          if (isGaleriaBay[k] || !hasBudget(8)) continue;
          const uc = padL + (k + 0.5) * step;
          if (!spanClear(idx, p, ux, uy, nx, ny, uc - winW / 2, uc + winW / 2, 0.34, y0)) continue;
          const bt = bayTypes[k];
          const hasBalcHere = wantBalcRow && (bt === "iron_balcony" || bt === "stone_terrace");
          // Carved 3D window/door pediments on noble principal floors (zero overlap with stringcourses!)
          const pedTop = (hasBalcHere ? y1 + 0.08 : y1) + 0.56;
          const pedClear =
            pedTop < top - 0.32 &&
            !yBreaks.some(([by0, by1]) => pedTop > by0 - 0.05 && y1 < by1 + 0.05);
          const wantPediment =
            pedClear &&
            hasRichBudget(16) &&
            (isNobleRow || st.archetype === "villa_palacete") &&
            (tier === 0 || (tier === 1 && ri === 0));

          buildWindow(p, ux, uy, nx, ny, uc, winW, y0, y1, st, {
            french: hasBalcHere,
            sill: !hasBalcHere && (tier === 0 || (tier === 1 && visibleRows.length <= 4)),
            lintel: tier === 0 || (tier === 1 && ri === 0) || wantPediment,
            pediment: wantPediment,
            shutter: !hasBalcHere && tier === 0 && (bt === "shuttered_window" || !!st.shutter),
          });
        }
      }
    } else if (!isRoad && len >= (tier === 2 ? 5.6 : 4.0) && hasBudget(16)) {
      // Cleanly windowed secondary / courtyard facades
      const sp = tier === 2 ? 5.4 : tier === 1 ? 4.4 : 3.8;
      const cnt = max(1, floor((len - 1.4) / sp));
      const step = (len - 1.4) / cnt;
      const ww = min(step - 1.1, 1.38);
      if (ww >= 0.85) {
        for (let k = 0; k < cnt; k++) {
          if (!hasBudget(visibleRows.length * 2 + 4)) break;
          const uc = 0.7 + (k + 0.5) * step;
          if (!spanClear(idx, p, ux, uy, nx, ny, uc - ww / 2, uc + ww / 2, 0.30, visibleRows[0][0])) continue;
          for (const [y0, y1] of visibleRows) {
            edgeQuad(st.glass, p, ux, uy, nx, ny, uc - ww / 2, uc + ww / 2, 0.20, y0, y1);
          }
        }
      }
    }
  }
}

writeFileSync(file, glb(s));
