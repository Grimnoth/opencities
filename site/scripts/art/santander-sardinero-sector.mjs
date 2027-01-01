// Master constructora/urbanización architectural generator for Sector 1: TODO EL SARDINERO
// Covers 1,914 buildings grouped into 337 same-constructora clusters across 5 sub-sectors:
//   s1-costa (447 bldgs / 72 clusters), s2-reina (389 / 67), s3-llamas (308 / 67),
//   s4-valdenoja (551 / 94), s5-cueto (219 / 37).
// CLI:
//   node site/scripts/art/santander-sardinero-sector.mjs <subsector> <key> <full.glb> [--plain <plain.glb>]
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor, abs } = Math;

const args = process.argv.slice(2);
const subsector = args[0], which = args[1], outFull = args[2];
const plainIdx = args.indexOf("--plain");
const outPlain = plainIdx >= 0 ? args[plainIdx + 1] : null;

if (!subsector || !which || !outFull) {
  console.error("Usage: node santander-sardinero-sector.mjs <s1-costa|s2-reina|s3-llamas|s4-valdenoja|s5-cueto> <key> <full.glb> [--plain <plain.glb>]");
  process.exit(1);
}

const MAP = JSON.parse(readFileSync(new URL(`santander-sardinero-${subsector}.json`, import.meta.url), "utf8"));
const cluster = MAP[which];
if (!cluster) {
  console.error(`Unknown key ${which} in santander-sardinero-${subsector}.json`);
  process.exit(1);
}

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
  // Check that shrinking toward centroid keeps every edge pointing outward (no folded hip roofs!)
  const top = o.map(([x, y]) => [mix(cx, x, 0.56), mix(cy, y, 0.56)]);
  if (polyArea(top) <= 1.0) return false;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length], tp = top[i], tq = top[(i + 1) % o.length];
    const ex = q[0] - p[0], ey = q[1] - p[1];
    // Centroid & shrunk points must stay strictly on left (+cross) side of CCW edge
    if (ex * (tp[1] - p[1]) - ey * (tp[0] - p[0]) <= 0.12) return false;
    if (ex * (tq[1] - p[1]) - ey * (tq[0] - p[0]) <= 0.12) return false;
  }
  return true;
};

// Authentic Cantabrian & El Sardinero Constructora Palettes (all valid "surface #hex" strings!)
const PALETTES = {
  adosados_hilera: [
    { wall: "brick #b4664c", trim: "stone #ebe4d6", plinth: "stone #9e9688", roof: "roof #a3573b", wood: "dull #5c3f2e", rail: "metal #383e46", glass: "glass #385266", awning: "paint #2a4858" },
    { wall: "wall #f3efe6", trim: "stone #d8ccb8", plinth: "stone #a69d8e", roof: "roof #a85b3f", wood: "dull #5a3d2b", rail: "metal #3a4048", glass: "glass #3a5569", awning: "paint #7b322e" },
    { wall: "brick #c27c5a", trim: "wall #f4f1ea", plinth: "stone #9a9183", roof: "roof #4a515c", wood: "dull #5e4130", rail: "metal #e5e8ec", glass: "glass #3c576b", awning: "paint #2f5446" },
    { wall: "stone #e5dbc8", trim: "wall #f5f3ec", plinth: "stone #9f9687", roof: "roof #9c5239", wood: "dull #543928", rail: "metal #3a4149", glass: "glass #385064", awning: "paint #3b4b5e" },
  ],
  chalets_casonas: [
    { wall: "wall #f4f1ea", trim: "stone #d4c6ae", plinth: "stone #a49a89", roof: "roof #a5583c", wood: "dull #593b29", rail: "dull #523625", glass: "glass #385164", shutter: "paint #345447" },
    { wall: "stone #e6dcc8", trim: "stone #cec0a7", plinth: "stone #9b9180", roof: "roof #9b5137", wood: "dull #5c3d2a", rail: "dull #543827", glass: "glass #395367", shutter: "paint #2e465b" },
    { wall: "wall #f2ede2", trim: "wall #faf8f3", plinth: "stone #a89f90", roof: "roof #464d57", wood: "dull #5a3e2d", rail: "metal #383f47", glass: "glass #3b566a", shutter: "paint #6a332d" },
    { wall: "wall #ede2ce", trim: "stone #d5c5ab", plinth: "stone #9d9384", roof: "roof #ae6042", wood: "dull #573a28", rail: "dull #503423", glass: "glass #375062", shutter: "paint #3b5848" },
  ],
  sardinero_belle_epoque: [
    { wall: "wall #f4f1ea", trim: "wall #fbfaf6", plinth: "stone #b4aa9a", roof: "roof #454c56", rail: "metal #363d45", glass: "glass #3a566b", shop: "glass #2a4052", awning: "paint #28495c" },
    { wall: "stone #e5dac6", trim: "wall #f7f4ec", plinth: "stone #a99f8f", roof: "roof #4b525d", rail: "metal #353b42", glass: "glass #3c586d", shop: "glass #293e50", awning: "paint #7a3330" },
    { wall: "wall #efe7d7", trim: "wall #f8f6f0", plinth: "stone #ada393", roof: "roof #a65a3e", rail: "metal #383e46", glass: "glass #395468", shop: "glass #2b4254", awning: "paint #2e5347" },
    { wall: "wall #f6f4ee", trim: "stone #dcd1bd", plinth: "stone #a69d8e", roof: "roof #424953", rail: "metal #394048", glass: "glass #3d5a70", shop: "glass #2c4355", awning: "paint #8e5f36" },
  ],
  valdenoja_ladrillo: [
    { wall: "brick #b06249", trim: "wall #f2eee5", plinth: "stone #9e9688", roof: "roof #a5593d", rail: "metal #394048", glass: "glass #3a556a", shop: "glass #2a4052", awning: "paint #2c4c5d" },
    { wall: "brick #c27c5a", trim: "stone #e9e0cf", plinth: "stone #a39a8b", roof: "roof #4b525c", rail: "metal #e6e9ed", glass: "glass #3d596e", shop: "glass #2c4254", awning: "paint #793632" },
    { wall: "stone #dfd5c2", trim: "wall #f6f3ec", plinth: "stone #9f9789", roof: "roof #a2573c", rail: "metal #3a4048", glass: "glass #385266", shop: "glass #283d4f", awning: "paint #305548" },
    { wall: "brick #a65943", trim: "wall #f4f1ea", plinth: "stone #9a9183", roof: "roof #464d57", rail: "metal #353c44", glass: "glass #3b576c", shop: "glass #293f50", awning: "paint #3b4b5d" },
  ],
  torres_urbanizacion: [
    { wall: "wall #f3efe6", trim: "stone #dfd6c5", plinth: "stone #a59d8f", roof: "roof #4c535e", rail: "metal #3a424b", glass: "glass #3c596e", shop: "glass #2b4254", awning: "paint #2c4c5e" },
    { wall: "brick #b5694e", trim: "wall #f5f2eb", plinth: "stone #9c9487", roof: "roof #474e58", rail: "metal #e7eaee", glass: "glass #3b586d", shop: "glass #2a4052", awning: "paint #354c5e" },
    { wall: "stone #e4dac8", trim: "wall #f8f6f0", plinth: "stone #a1998b", roof: "roof #a4593e", rail: "metal #384048", glass: "glass #395469", shop: "glass #293f50", awning: "paint #2e5347" },
  ],
  llamas_residencial: [
    { wall: "stone #e6ddc9", trim: "wall #f6f4ee", plinth: "stone #a0988a", roof: "roof #4a515b", rail: "metal #3b424a", glass: "glass #3d5a70", shop: "glass #2b4153", awning: "paint #2b4c5e" },
    { wall: "brick #b86c50", trim: "wall #f3efe6", plinth: "stone #9e9688", roof: "roof #a65a3e", rail: "metal #e6e9ed", glass: "glass #3b566b", shop: "glass #2a4052", awning: "paint #7a3531" },
    { wall: "wall #f3f0e8", trim: "stone #dcd2bf", plinth: "stone #a49c8e", roof: "roof #454c56", rail: "metal #383f47", glass: "glass #3c586d", shop: "glass #293e50", awning: "paint #2e5447" },
  ],
  cueto_residencial: [
    { wall: "wall #f1ede3", trim: "stone #d8ccb7", plinth: "stone #a29888", roof: "roof #a6593d", wood: "dull #583b29", rail: "metal #394048", glass: "glass #395367", awning: "paint #2e5347" },
    { wall: "stone #e4dac7", trim: "wall #f6f3ec", plinth: "stone #9d9384", roof: "roof #9e5338", wood: "dull #5a3d2a", rail: "metal #383e46", glass: "glass #3a5569", awning: "paint #2b4b5d" },
  ],
};

function buildCluster(isPlain) {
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

  // Zero-z-fighting 3D protruding band/cornice (+d outward along CCW edge normals with top/bottom return lips)
  const band3D = (m, out, y0, y1, d = 0.24, edgeFilter = null) => {
    const o = ccw(out);
    for (let i = 0; i < o.length; i++) {
      if (edgeFilter && !edgeFilter.has(i)) continue;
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
    s.quad(m, at(...b0, y0), at(...b1, y0), at(...b1, y1), at(...b0, y1)); // front
    s.quad(m, at(...a0, y0), at(...b0, y0), at(...b0, y1), at(...a0, y1)); // left
    s.quad(m, at(...b1, y0), at(...a1, y0), at(...a1, y1), at(...b1, y1)); // right
    s.quad(m, at(...a0, y1), at(...a1, y1), at(...b1, y1), at(...b0, y1)); // top
    s.quad(m, at(...b0, y0), at(...b1, y0), at(...a1, y0), at(...a0, y0)); // bottom
  };

  const hipRoof = (m, out, y0, y1, eave = 0.35, inset = 0.56) => {
    const o = ccw(out);
    if (isConvexish(o)) {
      const [cx, cy] = centroid(o);
      // Slight eave flare outward along radial vector
      const base = o.map(([x, y]) => {
        const rx = x - cx, ry = y - cy, rl = hypot(rx, ry) || 1;
        return [x + (rx / rl) * eave, y + (ry / rl) * eave];
      });
      const top = o.map(([x, y]) => [mix(cx, x, inset), mix(cy, y, inset)]);
      for (let i = 0; i < o.length; i++) {
        const j = (i + 1) % o.length;
        s.quad(m, at(...base[i], y0), at(...base[j], y0), at(...top[j], y1), at(...top[i], y1));
        if (eave > 0.05) s.quad(m, at(...o[i], y0), at(...base[i], y0), at(...base[j], y0), at(...o[j], y0));
      }
      lid(m, top, y1);
      return top;
    } else {
      // Concave-safe sloped perimeter mansard + flat top cap (zero folded triangles!)
      const eaveH = min(y1 - y0, 1.9);
      rawWalls(m, o, y0, y0 + eaveH);
      lid(m, o, y0 + eaveH);
      return o;
    }
  };

  // Pick ONE unified constructora palette for the ENTIRE cluster (the whole urbanización / hilera!)
  const pool = PALETTES[cluster.style] || PALETTES.sardinero_belle_epoque;
  const cr = hash(cluster.key);
  const pal = pool[floor(cr * pool.length)];
  const isLow = cluster.style === "adosados_hilera" || cluster.style === "chalets_casonas";
  const isSlated = pal.roof.includes("#4");

  // Compute global triangle budget per building so even 18-building clusters stay crisp & fast (< 28k tris in full, < 1,200 tris in plain!)
  const bCount = cluster.buildings.length;
  const denseCluster = bCount >= 10;

  for (let bi = 0; bi < bCount; bi++) {
    const b = cluster.buildings[bi];
    const br = hash(b.id);
    const dy = b.dy;
    const sk = b.skirt;
    // Slight realistic height clamping per archetype while keeping exact multi-part stepping
    const hCap = isLow ? 13.5 : 34.0;
    const maxRaw = Math.max(...b.parts.map((p) => p.top), 5.0);
    const hScale = maxRaw > hCap ? hCap / maxRaw : 1.0;

    // Collect shared internal edges between parts of the same building to avoid buried z-fighting
    const allEdges = [];
    for (let pi = 0; pi < b.parts.length; pi++) {
      const o = ccw(b.parts[pi].pts);
      for (let ei = 0; ei < o.length; ei++) {
        const p = o[ei], q = o[(ei + 1) % o.length];
        allEdges.push({ pi, ei, mx: (p[0] + q[0]) / 2, my: (p[1] + q[1]) / 2, len: hypot(q[0] - p[0], q[1] - p[1]) });
      }
    }
    const isSharedEdge = (pi, ei, p, q) => {
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      for (const e of allEdges) {
        if (e.pi === pi) continue;
        if (hypot(e.mx - mx, e.my - my) < 0.45) return true;
      }
      return false;
    };

    // Sort parts by area desc so primary roof volume gets chimney/dormers
    const partsSorted = b.parts.map((pt, idx) => ({ pt, idx, a: abs(polyArea(pt.pts)) })).sort((a, c) => c.a - a.a);

    for (let orderIdx = 0; orderIdx < partsSorted.length; orderIdx++) {
      const { pt, idx: partIdx } = partsSorted[orderIdx];
      let o = ccw(pt.pts);
      const pArea = abs(polyArea(o));
      if (o.length < 3 || pArea < (isPlain && orderIdx > 0 ? 32 : 10)) continue;
      if (isPlain && o.length > 8) {
        // Simplify sub-meter micro-jogs in FAR (>560m) silhouette only; FULL HD near/*.bin keeps exact Catastro footprint
        const simp = [];
        for (const q of o) if (!simp.length || hypot(q[0] - simp[simp.length - 1][0], q[1] - simp[simp.length - 1][1]) >= 1.1) simp.push(q);
        if (simp.length >= 3 && abs(polyArea(simp)) >= 8) o = ccw(simp);
      }
      const topRel = max(4.2, pt.top * hScale);
      const botRel = min(pt.bot * hScale, topRel - 2.5);
      const yBase = botRel > 0.5 ? dy + botRel : sk;
      const yPlinthTop = dy + min(topRel - 1.5, isLow ? 2.6 : 3.7);
      const yTop = dy + topRel;
      const hasGround = botRel <= 0.5;
      const roadSet = new Set(pt.roadEdges || []);

      // 1. Structural shell (drawn in BOTH plain & full for 100% silhouette match!)
      if (hasGround && yPlinthTop > yBase + 0.2) {
        rawWalls(pal.plinth, o, yBase, yPlinthTop);
        rawWalls(pal.wall, o, yPlinthTop, yTop);
      } else {
        rawWalls(pal.wall, o, yBase, yTop);
      }

      // 2. Roof (drawn in BOTH plain & full!)
      const isMainPart = orderIdx === 0 || pArea >= 60;
      const roofH = isLow ? 2.5 : isSlated ? 2.8 : 2.3;
      if (isMainPart && topRel >= 5.5) {
        const eaveOut = isPlain ? 0 : (isLow ? 0.48 : 0.34);
        const topPoly = hipRoof(pal.roof, o, yTop, yTop + roofH, eaveOut, isSlated ? 0.66 : 0.54);
        // Chimney on primary roof in FULL mode
        if (!isPlain && orderIdx === 0 && pArea >= 40) {
          const [cx, cy] = centroid(topPoly);
          if (ptInPoly(cx, cy, o)) {
            const cw = 0.45, ch = yTop + roofH + 1.25;
            const chPoly = [[cx - cw, cy - cw], [cx + cw, cy - cw], [cx + cw, cy + cw], [cx - cw, cy + cw]];
            rawWalls("brick #8f4e3b", chPoly, yTop + roofH - 0.3, ch);
            lid("stone #ccc4b4", chPoly, ch);
          }
        }
      } else {
        lid(pal.roof, o, yTop);
      }

      // In PLAIN mode (FAR > 560 m): silhouette is complete (plinth + walls + pitched/mansard roof) -> ultra-compact scene.json!
      if (isPlain) continue;

      // === FULL HD MODE (near/*.bin — < 560 m!) ===
      // 3. Cornice & plinth water-table 3D ledges
      if (hasGround) band3D(pal.trim, o, yPlinthTop - 0.18, yPlinthTop + 0.16, 0.24);
      band3D(pal.trim, o, yTop - 0.42, yTop + 0.12, isLow ? 0.32 : 0.42);

      // Floor spacing
      const floorH = isLow ? 3.0 : 3.2;
      const startY = hasGround ? yPlinthTop + 0.65 : yBase + 0.65;
      const floorYs = [];
      for (let y = startY; y + 1.95 <= yTop - 0.55; y += floorH) floorYs.push(y);

      // 4. Per-edge architectural facade sculpting
      for (let ei = 0; ei < o.length; ei++) {
        const p = o[ei], q = o[(ei + 1) % o.length];
        const dx = q[0] - p[0], dy2 = q[1] - p[1], len = hypot(dx, dy2);
        if (len < 2.2 || isSharedEdge(partIdx, ei, p, q)) continue;
        const ux = dx / len, uy = dy2 / len, nx = uy, ny = -ux;
        const isRoad = roadSet.has(ei) || (roadSet.size === 0 && len >= 6.0);

        // Corner stone quoins on chalets/casonas & Belle Époque buildings
        if ((cluster.style === "chalets_casonas" || cluster.style === "sardinero_belle_epoque") && len >= 5.0 && !denseCluster) {
          for (let qy = yPlinthTop + 0.2; qy + 0.65 < yTop - 0.4; qy += 1.35) {
            boxEdge(pal.trim, p, q, nx, ny, 0, min(0.55 / len, 0.12), 0, 0.20, qy, qy + 0.62);
          }
        }

        // Ground-floor frontage (portals, shopfronts, awnings, garages)
        if (hasGround && dy + 0.2 < yPlinthTop - 0.6) {
          const gY0 = dy + max(0.25, b.uphill > 1.8 ? min(b.uphill * 0.5, 1.4) : 0.25);
          const gY1 = min(yPlinthTop - 0.35, gY0 + (isLow ? 2.1 : 2.9));
          if (gY1 - gY0 >= 1.3) {
            const baySpacing = isLow ? 4.2 : 3.8;
            const nBays = max(1, floor((len - 1.2) / baySpacing));
            const step = (len - 1.2) / nBays;
            for (let k = 0; k < nBays; k++) {
              const c = 0.6 + (k + 0.5) * step;
              const bw = min(isLow ? 1.8 : 2.2, step * 0.62);
              const t0 = (c - bw / 2) / len, t1 = (c + bw / 2) / len;
              const glassMat = isRoad && !isLow ? (pal.shop || pal.glass) : pal.glass;
              // Zero-z-fighting glazing at +0.18 m outward
              const g0 = [p[0] + dx * t0 + nx * 0.18, p[1] + dy2 * t0 + ny * 0.18];
              const g1 = [p[0] + dx * t1 + nx * 0.18, p[1] + dy2 * t1 + ny * 0.18];
              s.quad(glassMat, at(...g0, gY0), at(...g1, gY0), at(...g1, gY1), at(...g0, gY1));
              // 3D commercial awning or porch canopy on road edges
              if (isRoad && pal.awning && (k % 2 === 0 || nBays <= 2) && len >= 4.5) {
                boxEdge(pal.awning, p, q, nx, ny, t0 - 0.01, t1 + 0.01, 0, isLow ? 0.78 : 0.90, gY1 + 0.05, gY1 + 0.26);
              }
              // Stone pilasters between ground bays on road fronts
              if (isRoad && !isLow && k < nBays - 1) {
                const pc = 0.6 + (k + 1) * step;
                boxEdge(pal.trim, p, q, nx, ny, (pc - 0.20) / len, (pc + 0.20) / len, 0, 0.26, gY0 - 0.2, yPlinthTop - 0.18);
              }
            }
          }
        }

        // Upper floors: windows + constructora-specific 3D projections (galerías, balconies, wooden solanas!)
        if (!floorYs.length) continue;
        const winSpacing = denseCluster ? 3.8 : 3.2;
        const winW = isLow ? 1.25 : 1.42;
        const nWins = max(1, floor((len - 1.2) / winSpacing));
        const wStep = (len - 1.2) / nWins;

        // Decide road-edge signature 3D projection for this constructora style!
        const useSolana = isRoad && (cluster.style === "chalets_casonas" || cluster.style === "cueto_residencial") && len >= 5.5 && floorYs.length >= 1;
        const useGaleria = isRoad && !isLow && (cluster.style === "sardinero_belle_epoque" || cluster.style === "valdenoja_ladrillo" || cluster.style === "torres_urbanizacion") && len >= 7.5 && floorYs.length >= 2 && (cr < 0.68 || br < 0.5);
        const useBalconyBand = isRoad && !isLow && !useGaleria && len >= 5.5;

        // Draw aligned windows (zero-z-fighting +0.18 m outward) + sills
        for (let k = 0; k < nWins; k++) {
          const c = 0.6 + (k + 0.5) * wStep;
          const t0 = (c - winW / 2) / len, t1 = (c + winW / 2) / len;
          // Skip windows directly behind a projecting galería bay
          const inGal = useGaleria && (k === floor(nWins / 2) || (nWins >= 5 && (k === 1 || k === nWins - 2)));
          if (inGal) continue;
          const g0 = [p[0] + dx * t0 + nx * 0.18, p[1] + dy2 * t0 + ny * 0.18];
          const g1 = [p[0] + dx * t1 + nx * 0.18, p[1] + dy2 * t1 + ny * 0.18];
          for (const wy of floorYs) {
            const wy1 = wy + (isLow ? 1.55 : 1.85);
            s.quad(pal.glass, at(...g0, wy), at(...g1, wy), at(...g1, wy1), at(...g0, wy1));
            // Window sill / lintel on road edges
            if (isRoad && !denseCluster) {
              boxEdge(pal.trim, p, q, nx, ny, t0 - 0.01, t1 + 0.01, 0, 0.25, wy - 0.14, wy);
            }
            // Traditional wooden shutters on Cantabrian houses/casonas
            if (pal.shutter && isRoad && !denseCluster && len >= 4.5) {
              const sw = 0.34 / len;
              boxEdge(pal.shutter, p, q, nx, ny, max(0.01, t0 - sw), t0, 0, 0.21, wy, wy1);
              boxEdge(pal.shutter, p, q, nx, ny, t1, min(0.99, t1 + sw), 0, 0.21, wy, wy1);
            }
          }
        }

        // Cantabrian wooden solana balcony on low-rise houses/casonas
        if (useSolana) {
          const sy = floorYs[0];
          const t0 = 0.16, t1 = 0.84;
          const woodMat = pal.wood || "dull #583b29";
          boxEdge(woodMat, p, q, nx, ny, t0, t1, 0, 0.78, sy - 0.22, sy); // deck slab
          boxEdge(woodMat, p, q, nx, ny, t0, t1, 0.68, 0.78, sy, sy + 0.92); // wooden rail
          // Two side posts up to eaves
          boxEdge(woodMat, p, q, nx, ny, t0, t0 + 0.22 / len, 0.56, 0.78, sy, min(yTop, sy + 2.4));
          boxEdge(woodMat, p, q, nx, ny, t1 - 0.22 / len, t1, 0.56, 0.78, sy, min(yTop, sy + 2.4));
        }

        // Projecting white Cantabrian galerías / miradores
        if (useGaleria) {
          const galCols = nWins >= 5 ? [1, floor(nWins / 2), nWins - 2] : [floor(nWins / 2)];
          const gy0 = floorYs[0] - 0.2, gy1 = floorYs[floorYs.length - 1] + 2.05;
          for (const k of galCols) {
            const c = 0.6 + (k + 0.5) * wStep;
            const gw = min(2.4, wStep * 0.78);
            const t0 = (c - gw / 2) / len, t1 = (c + gw / 2) / len;
            boxEdge(pal.trim, p, q, nx, ny, t0, t1, 0, 0.76, gy0, gy1);
            // Subdivided glazing at +0.94 m (+0.18 m off galería face -> zero z-fighting!)
            const gt0 = (c - gw * 0.41) / len, gt1 = (c + gw * 0.41) / len;
            const f0 = [p[0] + dx * gt0 + nx * 0.94, p[1] + dy2 * gt0 + ny * 0.94];
            const f1 = [p[0] + dx * gt1 + nx * 0.94, p[1] + dy2 * gt1 + ny * 0.94];
            for (const wy of floorYs) {
              s.quad(pal.glass, at(...f0, wy + 0.08), at(...f1, wy + 0.08), at(...f1, wy + 1.85), at(...f0, wy + 1.85));
            }
          }
        }

        // Continuous cantilevered concrete/stone balcony bands + dark iron railings
        if (useBalconyBand) {
          const bt0 = 0.08, bt1 = 0.92;
          const stepF = denseCluster ? 2 : 1;
          for (let fi = 0; fi < floorYs.length; fi += stepF) {
            const wy = floorYs[fi];
            boxEdge(pal.trim, p, q, nx, ny, bt0, bt1, 0, 0.64, wy - 0.22, wy);
            boxEdge(pal.rail, p, q, nx, ny, bt0, bt1, 0.56, 0.64, wy, wy + 0.92);
          }
        }
      }
    }
  }
  return s;
}

writeFileSync(outFull, glb(buildCluster(false)));
if (outPlain) writeFileSync(outPlain, glb(buildCluster(true)));
