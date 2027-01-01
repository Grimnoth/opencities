// PNOA/Vuela-guided Constructora & Neighborhood Generator for Santander Sectors 2–5:
//   s2-centro   : Centro, Casco Histórico, Ensanche, Puertochico & Calle Alta
//   s3-davila   : General Dávila, Prado San Roque, Universidad, Miranda & Monte
//   s4-castilla : Castilla-Hermida, Barrio Pesquero, Valdecilla & Cazoña
//   s5-oeste    : La Albericia, San Román, Monte Oeste & Peñacastillo
//
// Enriches every remaining OSM building in places/es/santander/scene.json with real
// IGN PNOA/MDT05 roof classification ("flat" | "pitched"), ridge height, and Cantabrian
// glazed balcony flags from .cache/vuela-repo/data/buildings.geojson (ODbL / CC-BY 4.0 scne.es).
// Produces ultra-lean FAR plain silhouettes with native GPU "windows" shader + full HD near/*.bin.
//
// Usage:
//   node site/scripts/art/santander-city-sectors.mjs --generate <sector>   (parallel-safe worker)
//   node site/scripts/art/santander-city-sectors.mjs --merge               (single-pass scene.json merge)
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { ShapeUtils, Vector2 } from "three";
import { checkModel, lowestOf, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { placeModel, replacedBy } from "../../../packages/opencities/src/builder/models.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { max, min, hypot, floor, abs } = Math;

const FOLDER = "places/es/santander";
const VUELA_BLDGS = ".cache/vuela-repo/data/buildings.geojson";

const ALL_SECTORS = ["s2-centro", "s3-davila", "s4-castilla", "s5-oeste"];
const isMerge = process.argv.includes("--merge");
const genIdx = process.argv.indexOf("--generate");
const TARGET_SECTORS = genIdx >= 0 ? process.argv.slice(genIdx + 1).filter((s) => ALL_SECTORS.includes(s)) : ALL_SECTORS;

const hash = (str) => {
  let h = 2166136261;
  for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
};

const polyArea = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2;
const ccw = (p) => (polyArea(p) < 0 ? [...p].reverse() : p);
const centroid = (p) => [p.reduce((t, q) => t + q[0], 0) / p.length, p.reduce((t, q) => t + q[1], 0) / p.length];
const ptInPoly = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi)) inside = !inside;
  }
  return inside;
};
const isConvexish = (poly) => {
  const o = ccw(poly), [cx, cy] = centroid(o);
  if (!ptInPoly(cx, cy, o)) return false;
  const top = o.map(([x, y]) => [mix(cx, x, 0.56), mix(cy, y, 0.56)]);
  if (polyArea(top) <= 1.0) return false;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length], tp = top[i], tq = top[(i + 1) % o.length];
    const ex = q[0] - p[0], ey = q[1] - p[1];
    if (ex * (tp[1] - p[1]) - ey * (tp[0] - p[0]) <= 0.12) return false;
    if (ex * (tq[1] - p[1]) - ey * (tq[0] - p[0]) <= 0.12) return false;
  }
  return true;
};

// Simplify polygon for ultra-lean FAR plain silhouette (keeps exact silhouette while dropping tiny jogs)
function simplifyRing(ring, minStep = 1.6) {
  let o = ccw(ring);
  if (o.length <= 5) return o;
  // Pass 1: drop consecutive points closer than minStep
  const a = [];
  for (const q of o) {
    if (!a.length || hypot(q[0] - a[a.length - 1][0], q[1] - a[a.length - 1][1]) >= minStep) a.push(q);
  }
  if (a.length > 2 && hypot(a[0][0] - a[a.length - 1][0], a[0][1] - a[a.length - 1][1]) < minStep) a.pop();
  if (a.length < 3 || abs(polyArea(a)) < 8) return o;
  // Pass 2: drop near-collinear vertices (angle deflection < 14 deg)
  const b = [];
  for (let i = 0; i < a.length; i++) {
    const prev = a[(i + a.length - 1) % a.length], cur = a[i], next = a[(i + 1) % a.length];
    const v1x = cur[0] - prev[0], v1y = cur[1] - prev[1], l1 = hypot(v1x, v1y) || 1;
    const v2x = next[0] - cur[0], v2y = next[1] - cur[1], l2 = hypot(v2x, v2y) || 1;
    const dot = (v1x * v2x + v1y * v2y) / (l1 * l2);
    if (dot < 0.965 || a.length <= 4) b.push(cur);
  }
  return b.length >= 3 && abs(polyArea(b)) >= 8 ? ccw(b) : ccw(a);
}

// Neighborhood-authentic Santander Constructora Palettes
const PALETTES = {
  centro_ensanche: [
    { wall: "wall #f3efe6", trim: "wall #fbf9f4", plinth: "stone #b3a998", roof: "roof #a6593e", flatRoof: "stone #9b958b", rail: "metal #343b43", glass: "glass #385368", shop: "glass #273c4d", awning: "paint #29495c" },
    { wall: "stone #e5dac6", trim: "wall #f7f4ec", plinth: "stone #a69c8b", roof: "roof #474e58", flatRoof: "stone #8f8a82", rail: "metal #363d45", glass: "glass #3a566b", shop: "glass #283d4e", awning: "paint #7a332f" },
    { wall: "wall #ede2ce", trim: "wall #faf8f2", plinth: "stone #aba190", roof: "roof #9e5238", flatRoof: "stone #969087", rail: "metal #373e46", glass: "glass #395469", shop: "glass #2a4052", awning: "paint #2e5347" },
    { wall: "brick #b86c50", trim: "stone #ece3d2", plinth: "stone #a19787", roof: "roof #a5583c", flatRoof: "stone #928c83", rail: "metal #353c44", glass: "glass #3b576c", shop: "glass #293f50", awning: "paint #8d5e35" },
  ],
  davila_residencial: [
    { wall: "brick #b2644a", trim: "wall #f3efe6", plinth: "stone #9e9688", roof: "roof #a5593d", flatRoof: "stone #958f86", rail: "metal #394048", glass: "glass #3a556a", shop: "glass #2a4052", awning: "paint #2c4c5d" },
    { wall: "stone #e4dac7", trim: "wall #f7f4ed", plinth: "stone #a49b8c", roof: "roof #9f543a", flatRoof: "stone #938e85", rail: "metal #e5e8ec", glass: "glass #3c586d", shop: "glass #2b4254", awning: "paint #305447" },
    { wall: "brick #c27c5a", trim: "stone #ebe2d2", plinth: "stone #9d9486", roof: "roof #4a515c", flatRoof: "stone #8e8981", rail: "metal #383f47", glass: "glass #395468", shop: "glass #283e50", awning: "paint #793632" },
  ],
  castilla_cazona: [
    { wall: "brick #b4664b", trim: "wall #f2eee6", plinth: "stone #9d9587", roof: "roof #a4583d", flatRoof: "stone #928d84", rail: "metal #3a4149", glass: "glass #3a566b", shop: "glass #2a4052", awning: "paint #2b4b5e" },
    { wall: "brick #c47e5c", trim: "stone #eae1d0", plinth: "stone #a2998a", roof: "roof #4b525c", flatRoof: "stone #969188", rail: "metal #e6e9ed", glass: "glass #3c596e", shop: "glass #2b4254", awning: "paint #7b3531" },
    { wall: "wall #f2ede2", trim: "stone #dcd1bd", plinth: "stone #a49b8d", roof: "roof #a2573b", flatRoof: "stone #8f8a82", rail: "metal #383f47", glass: "glass #395469", shop: "glass #293e50", awning: "paint #2f5446" },
    { wall: "stone #dfd5c2", trim: "wall #f6f3ec", plinth: "stone #9b9385", roof: "roof #464d57", flatRoof: "stone #948f87", rail: "metal #363d45", glass: "glass #3b576c", shop: "glass #283d4f", awning: "paint #3a4b5d" },
  ],
  oeste_urbanizacion: [
    { wall: "brick #b86c51", trim: "wall #f4f1ea", plinth: "stone #9f9789", roof: "roof #a5593d", flatRoof: "stone #938e86", rail: "metal #394048", glass: "glass #3b576c", shop: "glass #2a4052", awning: "paint #2d4d5e" },
    { wall: "wall #f3efe6", trim: "stone #ded3c0", plinth: "stone #a39a8c", roof: "roof #484f59", flatRoof: "stone #918c84", rail: "metal #e6e9ed", glass: "glass #3c596e", shop: "glass #2b4153", awning: "paint #2f5346" },
    { wall: "stone #e5dbc9", trim: "wall #f8f6f0", plinth: "stone #9d9486", roof: "roof #9f543a", flatRoof: "stone #959088", rail: "metal #373e46", glass: "glass #395468", shop: "glass #293f50", awning: "paint #793531" },
  ],
  casas_chalets: [
    { wall: "wall #f4f1ea", trim: "stone #d5c7af", plinth: "stone #a39988", roof: "roof #a6593d", flatRoof: "stone #948f86", wood: "dull #593b29", rail: "dull #523625", glass: "glass #385266", shutter: "paint #335447" },
    { wall: "stone #e6dcc8", trim: "stone #cfc1a8", plinth: "stone #9b9180", roof: "roof #9c5238", flatRoof: "stone #928d84", wood: "dull #5c3d2a", rail: "dull #543827", glass: "glass #395367", shutter: "paint #2e465b" },
    { wall: "brick #b5684d", trim: "wall #f4f1ea", plinth: "stone #9d9485", roof: "roof #a4573b", flatRoof: "stone #908b82", wood: "dull #5a3e2d", rail: "metal #383f47", glass: "glass #3b566a", shutter: "paint #6a332d" },
  ],
  nave_industrial: [
    { wall: "wall #e6e4de", trim: "metal #586470", plinth: "stone #98938a", roof: "metal #6d7680", flatRoof: "stone #908c85", rail: "metal #46505a", glass: "glass #3a566b", shop: "glass #2d4456" },
    { wall: "stone #dcd7cd", trim: "metal #3f586b", plinth: "stone #928d84", roof: "metal #65707b", flatRoof: "stone #8b8780", rail: "metal #454f58", glass: "glass #3c586d", shop: "glass #2c4355" },
    { wall: "wall #ece9e2", trim: "paint #35586e", plinth: "stone #969188", roof: "metal #727b85", flatRoof: "stone #938e87", rail: "metal #49525c", glass: "glass #3b576c", shop: "glass #2b4254" },
  ],
};

function buildClusterGeometry(cluster, isPlain) {
  const s = shape();
  const at = (e, n, y) => [e, y, -n];

  const lid = (m, out, y) => {
    const o = ccw(out);
    if (o.length < 3 || abs(polyArea(o)) < 0.25) return;
    const v = o.map(([a, b]) => new Vector2(a, b));
    for (const f of ShapeUtils.triangulateShape(v, [])) {
      const p = f.map((i) => o[i]);
      if (abs(polyArea(p)) < 0.02) continue;
      const tri = polyArea(p) < 0 ? [...p].reverse() : p;
      s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
    }
  };

  const rawWalls = (m, out, y0, y1) => {
    if (y1 - y0 < 0.05) return;
    const o = ccw(out);
    for (let i = 0; i < o.length; i++) {
      const p = o[i], q = o[(i + 1) % o.length];
      if (hypot(q[0] - p[0], q[1] - p[1]) < 0.08) continue;
      s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
    }
  };

  const band3D = (m, out, y0, y1, d = 0.24) => {
    const o = ccw(out);
    for (let i = 0; i < o.length; i++) {
      const p = o[i], q = o[(i + 1) % o.length], dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
      if (len < 0.35) continue;
      const nx = (dy / len) * d, ny = (-dx / len) * d;
      const p2 = [p[0] + nx, p[1] + ny], q2 = [q[0] + nx, q[1] + ny];
      s.quad(m, at(...p2, y0), at(...q2, y0), at(...q2, y1), at(...p2, y1));
      s.quad(m, at(...p, y1), at(...q, y1), at(...q2, y1), at(...p2, y1));
      s.quad(m, at(...p2, y0), at(...q2, y0), at(...q, y0), at(...p, y0));
    }
  };

  const boxEdge = (m, p, q, nx, ny, t0, t1, d0, d1, y0, y1) => {
    const dx = q[0] - p[0], dy = q[1] - p[1];
    const a0 = [p[0] + dx * t0 + nx * d0, p[1] + dy * t0 + ny * d0];
    const a1 = [p[0] + dx * t1 + nx * d0, p[1] + dy * t1 + ny * d0];
    const b0 = [p[0] + dx * t0 + nx * d1, p[1] + dy * t0 + ny * d1];
    const b1 = [p[0] + dx * t1 + nx * d1, p[1] + dy * t1 + ny * d1];
    s.quad(m, at(...b0, y0), at(...b1, y0), at(...b1, y1), at(...b0, y1));
    s.quad(m, at(...a0, y0), at(...b0, y0), at(...b0, y1), at(...a0, y1));
    s.quad(m, at(...b1, y0), at(...a1, y0), at(...a1, y1), at(...b1, y1));
    s.quad(m, at(...a0, y1), at(...a1, y1), at(...b1, y1), at(...b0, y1));
    s.quad(m, at(...b0, y0), at(...b1, y0), at(...a1, y0), at(...a0, y0));
  };

  const hipRoof = (m, out, y0, y1, eave = 0.34, inset = 0.56) => {
    const o = ccw(out);
    if (isConvexish(o)) {
      const [cx, cy] = centroid(o);
      const base = eave > 0.04
        ? o.map(([x, y]) => {
            const rx = x - cx, ry = y - cy, rl = hypot(rx, ry) || 1;
            return [x + (rx / rl) * eave, y + (ry / rl) * eave];
          })
        : o;
      const top = o.map(([x, y]) => [mix(cx, x, inset), mix(cy, y, inset)]);
      for (let i = 0; i < o.length; i++) {
        const j = (i + 1) % o.length;
        s.quad(m, at(...base[i], y0), at(...base[j], y0), at(...top[j], y1), at(...top[i], y1));
        if (eave > 0.04) s.quad(m, at(...o[i], y0), at(...base[i], y0), at(...base[j], y0), at(...o[j], y0));
      }
      lid(m, top, y1);
      return top;
    }
    const eaveH = min(y1 - y0, 1.8);
    rawWalls(m, o, y0, y0 + eaveH);
    lid(m, o, y0 + eaveH);
    return o;
  };

  const pool = PALETTES[cluster.style] || PALETTES.castilla_cazona;
  const cr = hash(cluster.key);
  const pal = pool[floor(cr * pool.length)];
  const isLow = cluster.style === "casas_chalets";
  const isNave = cluster.style === "nave_industrial";
  const isSlated = pal.roof.includes("#4");
  const bCount = cluster.buildings.length;
  const denseCluster = bCount >= 9;

  for (let bi = 0; bi < bCount; bi++) {
    const b = cluster.buildings[bi];
    const br = hash(b.id);
    const dy = b.dy;
    const sk = b.skirt;
    const hCap = isNave ? 14.0 : isLow ? 13.0 : 38.0;
    const maxRaw = Math.max(...b.parts.map((p) => p.top), 4.5);
    const hScale = maxRaw > hCap ? hCap / maxRaw : 1.0;

    // Collect shared internal edges between parts of same building
    const allEdges = [];
    for (let pi = 0; pi < b.parts.length; pi++) {
      const o = ccw(b.parts[pi].pts);
      for (let ei = 0; ei < o.length; ei++) {
        const p = o[ei], q = o[(ei + 1) % o.length];
        allEdges.push({ pi, mx: (p[0] + q[0]) / 2, my: (p[1] + q[1]) / 2 });
      }
    }
    const isSharedEdge = (pi, p, q) => {
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      for (const e of allEdges) {
        if (e.pi !== pi && hypot(e.mx - mx, e.my - my) < 0.45) return true;
      }
      return false;
    };

    const partsSorted = b.parts.map((pt, idx) => ({ pt, idx, a: abs(polyArea(pt.pts)) })).sort((a, c) => c.a - a.a);

    // ULTRA-LEAN PLAIN MODE (FAR > 250 m): ONE simplified wall prism per building (walls tagged as "windows") + exact PNOA roof!
    if (isPlain) {
      const mainPt = partsSorted[0].pt;
      const o = simplifyRing(mainPt.pts, 1.8);
      if (o.length < 3 || abs(polyArea(o)) < 6) continue;
      const topRel = max(4.0, mainPt.top * hScale);
      const yTop = dy + topRel;
      rawWalls(pal.wall, o, sk, yTop);
      if (b.roof === "pitched" && !isNave && topRel >= 4.8) {
        const rH = min(3.4, max(1.6, b.ridgeH || (isLow ? 2.4 : 2.2)));
        hipRoof(pal.roof, o, yTop, yTop + rH, 0, isSlated ? 0.65 : 0.54);
      } else {
        lid(isNave ? pal.roof : pal.flatRoof, o, yTop);
      }
      continue;
    }

    // === FULL HD MODE (near/*.bin) ===
    for (let orderIdx = 0; orderIdx < partsSorted.length; orderIdx++) {
      const { pt, idx: partIdx } = partsSorted[orderIdx];
      const o = ccw(pt.pts);
      const pArea = abs(polyArea(o));
      if (o.length < 3 || pArea < 10) continue;

      const topRel = max(4.0, pt.top * hScale);
      const botRel = min(pt.bot * hScale, topRel - 2.5);
      const yBase = botRel > 0.5 ? dy + botRel : sk;
      const yPlinthTop = dy + min(topRel - 1.5, isLow ? 2.5 : isNave ? 2.0 : 3.7);
      const yTop = dy + topRel;
      const hasGround = botRel <= 0.5;
      const roadSet = new Set(pt.roadEdges || []);

      // 1. Structural shell (plinth + walls)
      if (hasGround && yPlinthTop > yBase + 0.2) {
        rawWalls(pal.plinth, o, yBase, yPlinthTop);
        rawWalls(pal.wall, o, yPlinthTop, yTop);
      } else {
        rawWalls(pal.wall, o, yBase, yTop);
      }

      // 2. Real PNOA roof ("pitched" vs "flat")!
      const isMainPart = orderIdx === 0 || pArea >= 65;
      if (b.roof === "pitched" && !isNave && isMainPart && topRel >= 4.8) {
        const roofH = min(3.8, max(1.6, b.ridgeH || (isLow ? 2.5 : isSlated ? 2.8 : 2.3)));
        const topPoly = hipRoof(pal.roof, o, yTop, yTop + roofH, isLow ? 0.45 : 0.32, isSlated ? 0.65 : 0.54);
        if (orderIdx === 0 && pArea >= 42) {
          const [cx, cy] = centroid(topPoly);
          if (ptInPoly(cx, cy, o)) {
            const cw = 0.44, ch = yTop + roofH + 1.2;
            const chPoly = [[cx - cw, cy - cw], [cx + cw, cy - cw], [cx + cw, cy + cw], [cx - cw, cy + cw]];
            rawWalls("brick #8f4e3b", chPoly, yTop + roofH - 0.3, ch);
            lid("stone #ccc4b4", chPoly, ch);
          }
        }
      } else {
        // Real PNOA flat roof: raised perimeter parapet + flat terrace + rooftop stair/elevator bulkhead on main volume!
        const paraH = isNave ? 0.65 : 0.9;
        band3D(pal.trim, o, yTop - 0.15, yTop + paraH, 0.24);
        lid(isNave ? pal.roof : pal.flatRoof, o, yTop + 0.15);
        if (orderIdx === 0 && !isLow && pArea >= 75) {
          const [cx, cy] = centroid(o);
          if (ptInPoly(cx, cy, o)) {
            const bw = min(2.6, Math.sqrt(pArea) * 0.16);
            const bh = isNave ? 1.4 : 2.4;
            const bPoly = [[cx - bw, cy - bw * 0.75], [cx + bw, cy - bw * 0.75], [cx + bw, cy + bw * 0.75], [cx - bw, cy + bw * 0.75]];
            rawWalls(pal.wall, bPoly, yTop + 0.1, yTop + bh);
            lid(pal.trim, bPoly, yTop + bh);
          }
        }
      }

      // 3. Cornice & plinth ledges
      if (hasGround) band3D(pal.trim, o, yPlinthTop - 0.16, yPlinthTop + 0.15, 0.22);
      if (b.roof === "pitched" || isNave) band3D(pal.trim, o, yTop - 0.38, yTop + 0.10, isLow ? 0.30 : 0.38);

      // 4. Industrial / Warehouse nave facade
      if (isNave) {
        for (let ei = 0; ei < o.length; ei++) {
          const p = o[ei], q = o[(ei + 1) % o.length];
          const dx = q[0] - p[0], dy2 = q[1] - p[1], len = hypot(dx, dy2);
          if (len < 3.5 || isSharedEdge(partIdx, p, q)) continue;
          const nx = dy2 / len, ny = -dx / len;
          // Clerestory ribbon glazing near top + dark steel bay pilasters
          const gy0 = max(yPlinthTop + 0.4, yTop - 2.2), gy1 = yTop - 0.55;
          if (gy1 - gy0 >= 0.7) {
            const g0 = [p[0] + dx * 0.06 + nx * 0.18, p[1] + dy2 * 0.06 + ny * 0.18];
            const g1 = [p[0] + dx * 0.94 + nx * 0.18, p[1] + dy2 * 0.94 + ny * 0.18];
            s.quad(pal.glass, at(...g0, gy0), at(...g1, gy0), at(...g1, gy1), at(...g0, gy1));
          }
          const nRibs = max(2, floor(len / 7.5));
          for (let r = 1; r < nRibs; r++) {
            const t = r / nRibs;
            boxEdge(pal.trim, p, q, nx, ny, t - 0.14 / len, t + 0.14 / len, 0, 0.24, yPlinthTop, yTop - 0.1);
          }
        }
        continue;
      }

      // 5. Residential / Urban facade sculpting
      const floorH = isLow ? 3.0 : 3.15;
      const startY = hasGround ? yPlinthTop + 0.65 : yBase + 0.65;
      const floorYs = [];
      for (let y = startY; y + 1.9 <= yTop - 0.5; y += floorH) floorYs.push(y);

      for (let ei = 0; ei < o.length; ei++) {
        const p = o[ei], q = o[(ei + 1) % o.length];
        const dx = q[0] - p[0], dy2 = q[1] - p[1], len = hypot(dx, dy2);
        if (len < 2.2 || isSharedEdge(partIdx, p, q)) continue;
        const ux = dx / len, uy = dy2 / len, nx = uy, ny = -ux;
        const isRoad = roadSet.has(ei) || (roadSet.size === 0 && len >= 6.0);

        // Ground-floor frontage (shopfronts, portals, awnings)
        if (hasGround && dy + 0.2 < yPlinthTop - 0.6) {
          const gY0 = dy + max(0.25, b.uphill > 1.8 ? min(b.uphill * 0.5, 1.4) : 0.25);
          const gY1 = min(yPlinthTop - 0.35, gY0 + (isLow ? 2.1 : 2.9));
          if (gY1 - gY0 >= 1.3) {
            const baySpacing = isLow ? 4.2 : 3.9;
            const nBays = max(1, floor((len - 1.2) / baySpacing));
            const step = (len - 1.2) / nBays;
            for (let k = 0; k < nBays; k++) {
              const c = 0.6 + (k + 0.5) * step;
              const bw = min(isLow ? 1.8 : 2.2, step * 0.62);
              const t0 = (c - bw / 2) / len, t1 = (c + bw / 2) / len;
              const g0 = [p[0] + dx * t0 + nx * 0.18, p[1] + dy2 * t0 + ny * 0.18];
              const g1 = [p[0] + dx * t1 + nx * 0.18, p[1] + dy2 * t1 + ny * 0.18];
              s.quad(isRoad && !isLow ? (pal.shop || pal.glass) : pal.glass, at(...g0, gY0), at(...g1, gY0), at(...g1, gY1), at(...g0, gY1));
              if (isRoad && pal.awning && (k % 2 === 0 || nBays <= 2) && len >= 4.5) {
                boxEdge(pal.awning, p, q, nx, ny, t0 - 0.01, t1 + 0.01, 0, isLow ? 0.75 : 0.88, gY1 + 0.05, gY1 + 0.25);
              }
            }
          }
        }

        if (!floorYs.length) continue;
        const winSpacing = denseCluster ? 3.8 : 3.2;
        const winW = isLow ? 1.25 : 1.42;
        const nWins = max(1, floor((len - 1.2) / winSpacing));
        const wStep = (len - 1.2) / nWins;

        const useSolana = isRoad && isLow && len >= 5.5 && floorYs.length >= 1;
        // Guaranteed Cantabrian white galería if PNOA says glazed_balconies === true!
        const useGaleria = isRoad && !isLow && len >= 6.8 && floorYs.length >= 2 && (
          b.glazed || (cluster.style === "centro_ensanche" && cr < 0.78) || (cluster.style !== "centro_ensanche" && cr < 0.52)
        );
        const useBalconyBand = isRoad && !isLow && !useGaleria && len >= 5.5;

        for (let k = 0; k < nWins; k++) {
          const c = 0.6 + (k + 0.5) * wStep;
          const t0 = (c - winW / 2) / len, t1 = (c + winW / 2) / len;
          const inGal = useGaleria && (k === floor(nWins / 2) || (nWins >= 5 && (k === 1 || k === nWins - 2)));
          if (inGal) continue;
          const g0 = [p[0] + dx * t0 + nx * 0.18, p[1] + dy2 * t0 + ny * 0.18];
          const g1 = [p[0] + dx * t1 + nx * 0.18, p[1] + dy2 * t1 + ny * 0.18];
          for (const wy of floorYs) {
            const wy1 = wy + (isLow ? 1.55 : 1.82);
            s.quad(pal.glass, at(...g0, wy), at(...g1, wy), at(...g1, wy1), at(...g0, wy1));
            if (isRoad && !denseCluster) {
              boxEdge(pal.trim, p, q, nx, ny, t0 - 0.01, t1 + 0.01, 0, 0.24, wy - 0.13, wy);
            }
            if (pal.shutter && isRoad && !denseCluster && len >= 4.5) {
              const sw = 0.32 / len;
              boxEdge(pal.shutter, p, q, nx, ny, max(0.01, t0 - sw), t0, 0, 0.20, wy, wy1);
              boxEdge(pal.shutter, p, q, nx, ny, t1, min(0.99, t1 + sw), 0, 0.20, wy, wy1);
            }
          }
        }

        if (useSolana) {
          const sy = floorYs[0], woodMat = pal.wood || "dull #583b29";
          boxEdge(woodMat, p, q, nx, ny, 0.16, 0.84, 0, 0.76, sy - 0.20, sy);
          boxEdge(woodMat, p, q, nx, ny, 0.16, 0.84, 0.66, 0.76, sy, sy + 0.90);
        }

        if (useGaleria) {
          const galCols = nWins >= 5 ? [1, floor(nWins / 2), nWins - 2] : [floor(nWins / 2)];
          const gy0 = floorYs[0] - 0.18, gy1 = floorYs[floorYs.length - 1] + 2.02;
          for (const k of galCols) {
            const c = 0.6 + (k + 0.5) * wStep;
            const gw = min(2.4, wStep * 0.78);
            const t0 = (c - gw / 2) / len, t1 = (c + gw / 2) / len;
            boxEdge(pal.trim, p, q, nx, ny, t0, t1, 0, 0.74, gy0, gy1);
            const gt0 = (c - gw * 0.41) / len, gt1 = (c + gw * 0.41) / len;
            const f0 = [p[0] + dx * gt0 + nx * 0.92, p[1] + dy2 * gt0 + ny * 0.92];
            const f1 = [p[0] + dx * gt1 + nx * 0.92, p[1] + dy2 * gt1 + ny * 0.92];
            for (const wy of floorYs) {
              s.quad(pal.glass, at(...f0, wy + 0.08), at(...f1, wy + 0.08), at(...f1, wy + 1.82), at(...f0, wy + 1.82));
            }
          }
        }

        if (useBalconyBand) {
          const stepF = denseCluster ? 2 : 1;
          for (let fi = 0; fi < floorYs.length; fi += stepF) {
            const wy = floorYs[fi];
            boxEdge(pal.trim, p, q, nx, ny, 0.08, 0.92, 0, 0.62, wy - 0.20, wy);
            boxEdge(pal.rail, p, q, nx, ny, 0.08, 0.92, 0.54, 0.62, wy, wy + 0.90);
          }
        }
      }
    }
  }
  return { s, wallHex: pal.wall.split(" ")[1] };
}

// === FAST SINGLE-PASS MERGE MODE ===
if (isMerge) {
  const place = JSON.parse(readFileSync(join(FOLDER, "place.json"), "utf8"));
  const scene = JSON.parse(readFileSync(join(FOLDER, "scene.json"), "utf8"));
  const gRaw = groundFrom(scene.hills);
  const files = readdirSync(join(FOLDER, "models"))
    .filter((f) => /^santander-s[2345]-.*\.json$/.test(f))
    .sort();
  const newModels = files.map((f) => JSON.parse(readFileSync(join(FOLDER, "models", f), "utf8")));
  const newNames = new Set(newModels.map((m) => m.id));
  const ids = replacedBy(newModels);

  // Single-pass scene.gone update (matches addToScene semantics exactly!)
  const gone = [...(scene.gone ?? [])];
  const oldGone = new Set(gone);
  let atIdx = -1;
  for (const [id] of scene.buildings) {
    do atIdx++; while (oldGone.has(atIdx));
    if (ids.has(id)) gone.push(atIdx);
  }
  gone.sort((a, b) => a - b);

  const keptModels = (scene.models ?? []).filter((m) => !newNames.has(m.name));
  const placed = newModels.map((m) => placeModel(m, place.center, gRaw));
  const merged = {
    ...scene,
    buildings: scene.buildings.filter(([id]) => !ids.has(id)),
    ...(scene.parts && { parts: scene.parts.filter((p) => !ids.has(p[9])) }),
    ...(gone.length && { gone }),
    models: [...keptModels, ...placed],
  };
  writeFileSync(join(FOLDER, "scene.json"), JSON.stringify(merged));
  const gz = gzipSync(JSON.stringify(merged)).length;
  console.log(
    `MERGED ${newModels.length} clusters (${ids.size} buildings) into scene.json | remaining buildings=${merged.buildings.length} | gz=${(gz / 1048576).toFixed(2)} MiB (${gz} bytes)`
  );
  process.exit(0);
}

// === MAIN WORKER GENERATION PIPELINE ===
const place = JSON.parse(readFileSync(join(FOLDER, "place.json"), "utf8"));
const scene = JSON.parse(readFileSync(join(FOLDER, "scene.json"), "utf8"));
const vuelaB = JSON.parse(readFileSync(VUELA_BLDGS, "utf8"));

const [cLat, cLon] = place.center;
const kx = 111320 * Math.cos((cLat * Math.PI) / 180);
const ky = 111320;
const toEN = ([lat, lon]) => [(lon - cLon) * kx, (lat - cLat) * ky];
const pProj = project(place.center);
const gRaw = groundFrom(scene.hills);
const gAt = (e, n) => gRaw([e * 2, n * 2]) + (scene.hills.low ?? 0);

// 1) Spatial index of Vuela PNOA buildings.geojson
const VCELL = 40;
const vGrid = new Map();
for (const f of vuelaB.features) {
  const ring = f.geometry.coordinates[0];
  if (!ring || ring.length < 3) continue;
  let cx = 0, cy = 0;
  for (const [lo, la] of ring) { const [e, n] = toEN([la, lo]); cx += e; cy += n; }
  cx /= ring.length; cy /= ring.length;
  const key = `${floor(cx / VCELL)},${floor(cy / VCELL)}`;
  if (!vGrid.has(key)) vGrid.set(key, []);
  vGrid.get(key).push({ cx, cy, p: f.properties });
}

// 2) Spatial index of road segments for road-facing facade detection
const RCELL = 60;
const rGrid = new Map();
for (const r of scene.roads ?? []) {
  // road row: [width, kind, ...coords_half_m]
  const pts = [];
  for (let i = 2; i < r.length; i += 2) pts.push([r[i] / 2, r[i + 1] / 2]);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const key = `${floor(mx / RCELL)},${floor(my / RCELL)}`;
    if (!rGrid.has(key)) rGrid.set(key, []);
    rGrid.get(key).push([a, b]);
  }
}
const nearRoad = (mx, my) => {
  const gx = floor(mx / RCELL), gy = floor(my / RCELL);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    for (const [a, b] of rGrid.get(`${gx + dx},${gy + dy}`) ?? []) {
      const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1;
      const t = max(0, min(1, ((mx - a[0]) * vx + (my - a[1]) * vy) / l2));
      if (hypot(mx - (a[0] + t * vx), my - (a[1] + t * vy)) <= 16) return true;
    }
  }
  return false;
};

// 3) Index scene.parts by parent building id
const partsById = new Map();
for (const pt of scene.parts ?? []) {
  const pid = pt[9];
  const ring = [];
  for (let i = 10; i < pt.length; i += 2) ring.push([pt[i] / 2, pt[i + 1] / 2]);
  if (ring.length < 3) continue;
  if (!partsById.has(pid)) partsById.set(pid, []);
  partsById.get(pid).push({ top: pt[0] / 2, bot: pt[1] / 2, ring });
}

// 4) Parse & classify all remaining unmodeled Santander buildings into sectors
const sectorBuckets = new Map(ALL_SECTORS.map((k) => [k, []]));
for (const b of scene.buildings ?? []) {
  const id = b[0];
  const h = max(3.6, b[1] / 2);
  const ring = [];
  for (let i = 2; i < b.length; i += 2) ring.push([b[i] / 2, b[i + 1] / 2]);
  if (ring.length < 3) continue;
  const area = abs(polyArea(ring));
  if (area < 18) continue;
  const [cx, cy] = centroid(ring);

  // Skip across-the-bay municipalities (Somo / Pedreña / Camargo south shore)
  if ((cy < -1800 && cx > -2000) || (cx > 2600 && cy < 400)) continue;
  // Skip anything outside reach margin
  if (hypot(cx, cy) > (scene.reach || 4500) - 80) continue;

  let sector;
  if (cx >= -1000 && cx <= 2500 && cy >= -650 && cy <= 700) sector = "s2-centro";
  else if (cx >= -1400 && cy > 700) sector = "s3-davila";
  else if (cx < -1000 && cx >= -3000 && cy >= -1800 && cy <= 900) sector = "s4-castilla";
  else sector = "s5-oeste";

  // Match Vuela PNOA metadata
  const gx = floor(cx / VCELL), gy = floor(cy / VCELL);
  let bestV = null, bestD = 15;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    for (const c of vGrid.get(`${gx + dx},${gy + dy}`) ?? []) {
      const d = hypot(c.cx - cx, c.cy - cy);
      if (d < bestD) { bestD = d; bestV = c.p; }
    }
  }
  const roof = bestV?.roof ?? (area > 450 && h < 10 ? "flat" : h >= 18 ? "flat" : "pitched");
  const ridgeH = bestV?.ridge_alt_m && bestV?.top_alt_m ? max(1.4, min(4.2, bestV.ridge_alt_m - bestV.top_alt_m)) : 2.3;
  const glazed = !!bestV?.glazed_balconies;

  // Determine constructora style
  let style;
  if (roof === "flat" && area >= 360 && h <= 11.5) style = "nave_industrial";
  else if (h <= 9.5 && area <= 230) style = "casas_chalets";
  else if (sector === "s2-centro") style = "centro_ensanche";
  else if (sector === "s3-davila") style = "davila_residencial";
  else if (sector === "s4-castilla") style = "castilla_cazona";
  else style = "oeste_urbanizacion";

  const heightTier = h <= 9.5 ? "low" : h <= 17 ? "mid" : "tall";
  const parts = (partsById.get(id)?.length ? partsById.get(id) : [{ top: h, bot: 0, ring }]);

  sectorBuckets.get(sector).push({
    id, cx, cy, h, area, ring, parts, roof, ridgeH, glazed, style, heightTier,
  });
}

const outlines = outlinesOf(scene);
let totalClustersAdded = 0;
let totalBuildingsAdded = 0;
const SECTOR_TITLES = {
  "s2-centro": "Centro y Ensanche",
  "s3-davila": "General Dávila y Monte",
  "s4-castilla": "Castilla-Hermida, Valdecilla y Cazoña",
  "s5-oeste": "Albericia, San Román y Peñacastillo",
};

for (const sector of TARGET_SECTORS) {
  const items = sectorBuckets.get(sector) ?? [];
  console.log(`\n=== SECTOR ${sector}: ${items.length} buildings ===`);
  if (!items.length) continue;

  // Greedy spatial constructora clustering: same (style, roof), radius <= 78m, max 16 buildings/cluster, span <= 145m
  const used = new Set();
  const clusters = [];
  items.sort((a, b) => a.cx - b.cx || a.cy - b.cy);

  for (let i = 0; i < items.length; i++) {
    const seed = items[i];
    if (used.has(seed.id)) continue;
    used.add(seed.id);
    const group = [seed];
    let sumX = seed.cx, sumY = seed.cy;

    while (group.length < 16) {
      const mcx = sumX / group.length, mcy = sumY / group.length;
      let bestIdx = -1, bestDist = 78;
      for (let j = 0; j < items.length; j++) {
        const cand = items[j];
        if (used.has(cand.id)) continue;
        if (cand.style !== seed.style || cand.roof !== seed.roof) continue;
        const d = hypot(cand.cx - mcx, cand.cy - mcy);
        if (d < bestDist) {
          if (group.every((g) => hypot(g.cx - cand.cx, g.cy - cand.cy) <= 145)) {
            bestDist = d;
            bestIdx = j;
          }
        }
      }
      if (bestIdx < 0) break;
      const pick = items[bestIdx];
      used.add(pick.id);
      group.push(pick);
      sumX += pick.cx;
      sumY += pick.cy;
    }
    clusters.push(group);
  }
  console.log(`  Grouped into ${clusters.length} constructora clusters (avg ${(items.length / clusters.length).toFixed(1)} bldgs/cluster)`);

  let secClusters = 0, secBldgs = 0;

  for (let ci = 0; ci < clusters.length; ci++) {
    const group = clusters[ci];
    const key = `${sector}-${String(ci + 1).padStart(3, "0")}`;
    const id = `santander-${key}`;

    // Cluster anchor center (average centroid of member buildings)
    const anchorE = group.reduce((a, b) => a + b.cx, 0) / group.length;
    const anchorN = group.reduce((a, b) => a + b.cy, 0) / group.length;
    const anchorLL = pProj.from([anchorE * 2, anchorN * 2]);
    const at = [Math.round(anchorLL.lat * 1e6) / 1e6, Math.round(anchorLL.lon * 1e6) / 1e6];
    const [e0, n0] = toEN(at);
    const g0 = gAt(e0, n0);

    // Prepare local-coordinate buildings with exact per-building ground elevation & deep foundation skirt
    const clusterBldgs = group.map((b) => {
      const gC = gAt(b.cx, b.cy);
      let gMin = gC, gMax = gC;
      for (const [px, py] of b.ring) {
        const gg = gAt(px, py);
        if (gg < gMin) gMin = gg;
        if (gg > gMax) gMax = gg;
      }
      const dy = gC - g0;
      const skirt = gMin - g0 - 2.2;
      const uphill = gMax - gC;
      const parts = b.parts.map((pt) => {
        const locPts = pt.ring.map(([px, py]) => [px - e0, py - n0]);
        const o = ccw(locPts);
        const roadEdges = [];
        for (let ei = 0; ei < o.length; ei++) {
          const p = o[ei], q = o[(ei + 1) % o.length];
          if (nearRoad(e0 + (p[0] + q[0]) / 2, n0 + (p[1] + q[1]) / 2)) roadEdges.push(ei);
        }
        return { top: pt.top, bot: pt.bot, pts: o, roadEdges };
      });
      return { id: b.id, dy, skirt, uphill, roof: b.roof, ridgeH: b.ridgeH, glazed: b.glazed, parts };
    });

    const clusterSpec = { key, style: group[0].style, buildings: clusterBldgs };
    const { s: fullShape, wallHex } = buildClusterGeometry(clusterSpec, false);
    const { s: plainShape } = buildClusterGeometry(clusterSpec, true);

    const { soup: fullSoup, ...fullPics } = await readGlb(glb(fullShape));
    const { soup: plainSoup } = await readGlb(glb(plainShape));
    const { corners, faces: rawFaces } = await lightShape(plainSoup);

    // Enable native OpenCities GPU procedural "windows" shader on FAR walls (0 extra bytes!)
    const faces = rawFaces.map(([color, kind, ...tris]) => [
      color,
      color.toLowerCase() === wallHex.toLowerCase() ? "windows" : kind,
      ...tris,
    ]);

    const mainBuilding = group[0].id;
    const replaces = group.slice(1).map((b) => b.id);
    const houses = group.map((b) => ({
      building: b.id,
      outline: b.ring.map(([px, py]) => {
        const { lat, lon } = pProj.from([px * 2, py * 2]);
        return [Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6];
      }),
    }));

    const model = {
      id,
      name: `${SECTOR_TITLES[sector]} — Conjunto ${ci + 1}`,
      building: mainBuilding,
      by: "minijbs07",
      at,
      source: "https://github.com/diegoctal/vuela-santander-mapas/blob/main/data/buildings.geojson",
      license: "MIT",
      near: true,
      terrainFit: true,
      replaces,
      houses,
      notes: `Same-constructora residential/urban ensemble (${group.length} buildings) generated from OpenStreetMap footprints and IGN PNOA/MDT05 roof & gallery data via Vuela Santander (ODbL / CC-BY 4.0 scne.es).`,
      corners,
      faces,
    };

    const bad = checkModel(model, `${id}.json`, {
      center: place.center,
      reach: scene.reach,
      outlines,
      low: lowestOf(scene.hills),
    });
    if (bad.length) {
      console.warn(`  SKIP ${id} (checkModel): ${bad.join("; ")}`);
      continue;
    }

    const { full, small } = await packNear(fullSoup, fullPics);
    for (const dir of ["models", "near"]) mkdirSync(join(FOLDER, dir), { recursive: true });
    writeFileSync(join(FOLDER, "near", `${id}.bin`), full);
    writeFileSync(join(FOLDER, "near", `${id}-small.bin`), small);
    saveModel(FOLDER, model);

    secClusters++;
    secBldgs += group.length;
    totalClustersAdded++;
    totalBuildingsAdded += group.length;

    if ((ci + 1) % 25 === 0 || ci === clusters.length - 1) {
      console.log(`  [${sector}] ${ci + 1}/${clusters.length} clusters (+${secBldgs} bldgs)`);
    }
  }
  console.log(`  FINISHED WORKER ${sector}: +${secClusters} clusters / +${secBldgs} buildings`);
}

console.log(`\nWORKERS DONE: +${totalClustersAdded} clusters covering +${totalBuildingsAdded} buildings. Run --merge next.`);
