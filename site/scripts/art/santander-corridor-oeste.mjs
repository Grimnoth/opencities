// 50 ultra-detailed road-facing 3D buildings for Santander's western entry & inner arterial ring (`corridor-oeste`):
//   node site/scripts/art/santander-corridor-oeste.mjs <key> <out.glb>
// Covers: Calle Alta (13), Av. Doctor Diego Madrazo (8), Av. de Parayas (7), Cuesta de la Atalaya (4),
// Av. de José Hierro (4), C/ Jerónimo Sainz de la Maza (4), Av. Cardenal Herrera Oria (3),
// Av. de Valdecilla (2), Av. del Deporte, Av. de Cajo, C/ Albericia, C/ Ernest Lluch, C/ Pintor Gutiérrez Solana.
// Zero z-fighting under OpenCities 0.10 m decimeter quantization:
//   - All glazing >= +0.18 m outward along edge normal (dy/len, -dx/len).
//   - All ledges, bands, piers, balconies, awnings & cornices are true 3D protruding solids (+0.24 m to +0.94 m).
//   - Deep ashlar/granite plinth skirts extend cleanly to m.skirt so zero hillside buildings ever float.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor, abs } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-corridor-oeste.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-corridor-oeste.mjs <oeste_01..oeste_50> <out.glb>");
  process.exit(1);
}

const s = shape();
// OpenCities world axes: +X east, +Y up, -Z north
const at = (e, n, y) => [e, y, -n];

// ---------------------------------------------------------------------------
// Deterministic hash & 2D polygon geometry utilities
// ---------------------------------------------------------------------------
const hash = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
};
const pick = (arr, r) => arr[min(arr.length - 1, floor(r * arr.length))];

const area = (p) =>
  p.reduce((t, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return t + x * b - a * y;
  }, 0) / 2;

const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);

const pip = (pt, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
};

const segInt = (a, b, c, d) => {
  const tr = (p, q, r) => (r[1] - p[1]) * (q[0] - p[0]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = tr(a, b, c), d2 = tr(a, b, d), d3 = tr(c, d, a), d4 = tr(c, d, b);
  return ((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
    ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6));
};

const ptSegDist = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  if (l2 < 1e-9) return hypot(p[0] - a[0], p[1] - a[1]);
  const t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return hypot(p[0] - (a[0] + dx * t), p[1] - (a[1] + dy * t));
};

const distToPolyEdge = (p, poly) => {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const d = ptSegDist(p, poly[i], poly[(i + 1) % poly.length]);
    if (d < best) best = d;
  }
  return best;
};

const centroid = (pts) => [
  pts.reduce((t, p) => t + p[0], 0) / pts.length,
  pts.reduce((t, p) => t + p[1], 0) / pts.length,
];

const bboxOf = (pts) => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of pts) {
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, x1, y0, y1, w: x1 - x0, d: y1 - y0 };
};

// Pole of inaccessibility: safest interior center + clearance radius inside any concave polygon
const poleOfInaccessibility = (poly) => {
  const bb = bboxOf(poly);
  const c = centroid(poly);
  let best = { x: c[0], y: c[1], r: pip(c, poly) ? distToPolyEdge(c, poly) : 0 };
  const steps = 10;
  for (let ix = 0; ix <= steps; ix++) {
    for (let iy = 0; iy <= steps; iy++) {
      const x = mix(bb.x0, bb.x1, (ix + 0.5) / (steps + 1));
      const y = mix(bb.y0, bb.y1, (iy + 0.5) / (steps + 1));
      if (!pip([x, y], poly)) continue;
      const r = distToPolyEdge([x, y], poly);
      if (r > best.r) best = { x, y, r };
    }
  }
  let step = max(bb.w, bb.d) / (steps * 2.5);
  for (let iter = 0; iter < 4 && step > 0.15; iter++) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) {
      const nx = best.x + dx * step, ny = best.y + dy * step;
      if (!pip([nx, ny], poly)) continue;
      const r = distToPolyEdge([nx, ny], poly);
      if (r > best.r) best = { x: nx, y: ny, r };
    }
    step *= 0.5;
  }
  return best;
};

const dominantAngle = (poly) => {
  let bestLen = 0, ang = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const len = hypot(b[0] - a[0], b[1] - a[1]);
    if (len > bestLen) { bestLen = len; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  return ang;
};

const shrink = (pts, f) => {
  const [cx, cy] = centroid(pts);
  return pts.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
};

// Verify that centroid-shrunk polygon stays strictly inside & non-self-intersecting
const canHip = (pts, f = 0.58) => {
  if (pts.length < 3) return false;
  const c = centroid(pts);
  if (!pip(c, pts)) return false;
  const inner = shrink(pts, f);
  if (area(inner) < 2.0) return false;
  for (const p of inner) if (!pip(p, pts)) return false;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = inner[i];
    const ci = inner[i], di = inner[(i + 1) % inner.length];
    for (let j = 0; j < pts.length; j++) {
      const e = pts[j], g = pts[(j + 1) % pts.length];
      if (j !== i && (j + 1) % pts.length !== i && segInt(a, b, e, g)) return false;
      if (segInt(ci, di, e, g)) return false;
    }
  }
  return true;
};

// Smooth Catastro outlier clamp: exact <= 33 m, strictly <= 36.0 m & >= 7.5 m while preserving stepping
const clampTop = (h) => {
  if (!Number.isFinite(h) || h < 7.5) return 7.5;
  if (h <= 33.0) return +h.toFixed(2);
  return min(36.0, +(33.0 + (h - 33.0) * (3.0 / 22.0)).toFixed(2));
};

// ---------------------------------------------------------------------------
// 3D Primitives (all outward-facing CCW normals, zero coplanar overlaps)
// ---------------------------------------------------------------------------
const lid = (m, out, y) => {
  const o = ccw(out);
  if (o.length < 3 || abs(area(o)) < 0.01) return;
  const v = o.map(([a, b]) => new Vector2(a, b));
  for (const f of ShapeUtils.triangulateShape(v, [])) {
    const p = f.map((i) => o[i]);
    const tri = area(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

const rawWalls = (m, out, y0, y1) => {
  if (y1 - y0 < 0.01) return;
  const o = ccw(out);
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.02) continue;
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  }
};

const prism = (m, out, y0, y1, { roof = m } = {}) => {
  rawWalls(m, out, y0, y1);
  if (roof) lid(roof, out, y1);
};

const rotRect = (cx, cy, hw, hd, ang) => {
  const ca = cos(ang), sa = sin(ang);
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [cx + u * ca - v * sa, cy + u * sa + v * ca]);
};

// Outward-facing 3D protruding solid along edge a->b with outward normal (nx, ny)
const solidEdgeBox = (m, a, b, nx, ny, y0, y1, d0, d1, { topMat = m, botMat = m, back = false, caps = true, bot = true } = {}) => {
  if (y1 - y0 < 0.02 || d1 - d0 < 0.02) return;
  const a0 = [a[0] + nx * d0, a[1] + ny * d0], b0 = [b[0] + nx * d0, b[1] + ny * d0];
  const a1 = [a[0] + nx * d1, a[1] + ny * d1], b1 = [b[0] + nx * d1, b[1] + ny * d1];
  s.quad(m, at(...a1, y0), at(...b1, y0), at(...b1, y1), at(...a1, y1));
  s.quad(topMat, at(...a1, y1), at(...b1, y1), at(...b0, y1), at(...a0, y1));
  if (bot) s.quad(botMat, at(...a0, y0), at(...b0, y0), at(...b1, y0), at(...a1, y0));
  if (caps) {
    s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
    s.quad(m, at(...b1, y0), at(...b0, y0), at(...b0, y1), at(...b1, y1));
  }
  if (back) s.quad(m, at(...b0, y0), at(...a0, y0), at(...a0, y1), at(...b0, y1));
};

// Sloped 3D projecting commercial awning (+0.90 m outward) with front valance, underside & side cheeks
const angledAwning = (m, a, b, nx, ny, yTop, depth = 0.90, drop = 0.40, valance = 0.20) => {
  const yBackBot = yTop - 0.14;
  const yFrontTop = yTop - drop;
  const yFrontBot = yFrontTop - valance;
  const a1 = [a[0] + nx * depth, a[1] + ny * depth];
  const b1 = [b[0] + nx * depth, b[1] + ny * depth];
  s.quad(m, at(...a1, yFrontTop), at(...b1, yFrontTop), at(...b, yTop), at(...a, yTop));
  s.quad(m, at(...a1, yFrontBot), at(...b1, yFrontBot), at(...b1, yFrontTop), at(...a1, yFrontTop));
  s.quad(m, at(...a, yBackBot), at(...b, yBackBot), at(...b1, yFrontBot), at(...a1, yFrontBot));
  s.quad(m, at(...a, yBackBot), at(...a1, yFrontBot), at(...a1, yFrontTop), at(...a, yTop));
  s.quad(m, at(...b1, yFrontBot), at(...b, yBackBot), at(...b, yTop), at(...b1, yFrontTop));
};

// Outward glass quad strictly at offset >= 0.18 m (zero z-fighting under 0.10 m decimeter quantization)
const glassQuad = (m, a, b, nx, ny, y0, y1, offset = 0.18) => {
  if (y1 - y0 < 0.05) return;
  const a1 = [a[0] + nx * offset, a[1] + ny * offset];
  const b1 = [b[0] + nx * offset, b[1] + ny * offset];
  s.quad(m, at(...a1, y0), at(...b1, y0), at(...b1, y1), at(...a1, y1));
};

// Turned polygonal tower/turret/cupola
const turned = (m, e, n, list, sides = 8, { turn = 0, cap = true, base = true } = {}) =>
  s.skin(
    m,
    list.map(([y, r]) =>
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * 2 * PI + turn, q = max(r, 0.03);
        return at(e + q * cos(a), n + q * sin(a), y);
      })
    ),
    { cap, base }
  );

// True hip roof (only called when canHip(pts, inset) === true)
const hipRoof = (m, out, y0, y1, inset = 0.56) => {
  const o = ccw(out), top = shrink(o, inset);
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const tp = top[i], tq = top[(i + 1) % top.length];
    s.quad(m, at(...p, y0), at(...q, y0), at(...tq, y1), at(...tp, y1));
  }
  lid(m, top, y1);
};

// Brick chimney stack safely placed at an interior roof point
const chimney = (brickMat, capMat, x, y, y0, h = 1.9, w = 0.95, d = 0.65, ang = 0) => {
  const base = rotRect(x, y, w / 2, d / 2, ang);
  const cap = rotRect(x, y, w / 2 + 0.14, d / 2 + 0.14, ang);
  prism(brickMat, base, y0, y0 + h, { roof: null });
  prism(capMat, cap, y0 + h, y0 + h + 0.22, { roof: capMat });
};

// Rooftop terrace pergola (compact, crisp 3D posts + beams + slats)
const pergola = (postMat, beamMat, cx, cy, y0, hw, hd, ang) => {
  const h = 2.55;
  const ca = cos(ang), sa = sin(ang);
  const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
  for (const su of [-hw + 0.2, hw - 0.2]) {
    for (const sv of [-hd + 0.2, hd - 0.2]) {
      const [px, py] = pt(su, sv);
      prism(postMat, rotRect(px, py, 0.14, 0.14, ang), y0, y0 + h, { roof: null });
    }
  }
  for (const sv of [-hd + 0.2, hd - 0.2]) {
    const [bx, by] = pt(0, sv);
    prism(beamMat, rotRect(bx, by, hw + 0.12, 0.15, ang), y0 + h, y0 + h + 0.22, { roof: beamMat });
  }
  const count = max(3, min(5, floor((hw * 2) / 1.6)));
  for (let i = 0; i < count; i++) {
    const u = mix(-hw + 0.35, hw - 0.35, count === 1 ? 0.5 : i / (count - 1));
    const [sx, sy] = pt(u, 0);
    prism(beamMat, rotRect(sx, sy, 0.12, hd + 0.18, ang), y0 + h + 0.22, y0 + h + 0.38, { roof: beamMat });
  }
};

// ---------------------------------------------------------------------------
// Authentic Santander West Corridor Architectural Palettes (surface #hex ONLY)
// ---------------------------------------------------------------------------
const AWNINGS = [
  "paint #2d5542", // classic Cantabrian dark green
  "paint #7a3136", // Santander burgundy shop awning
  "paint #2b435c", // maritime navy
  "paint #9e6532", // warm ochre canvas
  "paint #48545c", // slate anthracite
  "paint #c8bfa9", // cream linen
];

// 1. Calle Alta & Cuesta de la Atalaya — historic central-west ridge spine
const HISTORIC_PALETTES = [
  {
    wall: "plaster #e2c596",
    plinth: "ashlar #a39887",
    pier: "ashlar #948978",
    trim: "stone #f3ede0",
    galeria: "paint #f6f4ee",
    roof: "tile #a8563a",
    glass: "glass #365064",
    shop: "glass #263a49",
    frame: "metal #2d343b",
    iron: "iron #272c33",
    door: "wood #5e3c27",
    brick: "brick #a65c44",
    isSlateRoof: false,
  },
  {
    wall: "stone #e7dcc6",
    plinth: "ashlar #989084",
    pier: "ashlar #8a8377",
    trim: "paint #f7f4ec",
    galeria: "paint #f8f6f0",
    roof: "tile #b35e40",
    glass: "glass #3a5469",
    shop: "glass #293e4e",
    frame: "metal #30373f",
    iron: "iron #282d34",
    door: "wood #543724",
    brick: "brick #ac6046",
    isSlateRoof: false,
  },
  {
    wall: "plaster #d8a78a",
    plinth: "ashlar #a09485",
    pier: "ashlar #908476",
    trim: "stone #f4eee3",
    galeria: "paint #f6f4ee",
    roof: "tile #9e4e35",
    glass: "glass #354e61",
    shop: "glass #253847",
    frame: "metal #2b3138",
    iron: "iron #252a30",
    door: "wood #593a26",
    brick: "brick #9e523a",
    isSlateRoof: false,
  },
  {
    wall: "wall #efe6d4",
    plinth: "ashlar #9a948b",
    pier: "ashlar #88837a",
    trim: "paint #f7f5ef",
    galeria: "paint #f8f7f2",
    roof: "slate #424954",
    glass: "glass #385368",
    shop: "glass #273c4c",
    frame: "metal #2e353d",
    iron: "iron #272c32",
    door: "wood #4f3523",
    brick: "brick #a85e45",
    isSlateRoof: true,
  },
  {
    wall: "plaster #ddd5bf",
    plinth: "ashlar #a89d8b",
    pier: "ashlar #978c7c",
    trim: "stone #f2ece0",
    galeria: "paint #f6f4ee",
    roof: "tile #ab593d",
    glass: "glass #395266",
    shop: "glass #283c4c",
    frame: "metal #313840",
    iron: "iron #292e35",
    door: "wood #63402a",
    brick: "brick #aa5e44",
    isSlateRoof: false,
  },
];

// 2. Av. de Valdecilla / José Hierro / Cardenal Herrera Oria / Jerónimo Sainz / Ernest Lluch
const TOWER_PALETTES = [
  {
    wall: "brick #a95d45",
    plinth: "ashlar #7c7974",
    pier: "ashlar #6d6b67",
    trim: "concrete #efe9dc",
    galeria: "paint #f2eee6",
    roof: "tile #9c5239",
    glass: "glass #355066",
    shop: "glass #243848",
    frame: "metal #2d343c",
    iron: "iron #262b32",
    door: "wood #523726",
    brick: "brick #9d553e",
    accent: "stone #dfd6c5",
  },
  {
    wall: "brick #c2885c",
    plinth: "ashlar #86827b",
    pier: "ashlar #76726c",
    trim: "concrete #f3efe6",
    galeria: "paint #f5f3ec",
    roof: "tile #a75a3e",
    glass: "glass #38556b",
    shop: "glass #263b4b",
    frame: "metal #323942",
    iron: "iron #292e36",
    door: "wood #593b27",
    brick: "brick #b47a4f",
    accent: "stone #e8e0d0",
  },
  {
    wall: "stone #e5dccb",
    plinth: "ashlar #74726f",
    pier: "ashlar #666562",
    trim: "concrete #f4f1ea",
    galeria: "paint #f7f5ef",
    roof: "slate #464e58",
    glass: "glass #3a576e",
    shop: "glass #273c4d",
    frame: "metal #2f3740",
    iron: "iron #272c33",
    door: "wood #4e3524",
    brick: "brick #a65c44",
    accent: "brick #b36b4e",
  },
  {
    wall: "brick #b67252",
    plinth: "ashlar #807c76",
    pier: "ashlar #716e68",
    trim: "concrete #f0eadc",
    galeria: "paint #f4f0e7",
    roof: "tile #a2563c",
    glass: "glass #365267",
    shop: "glass #253a4a",
    frame: "metal #2d343b",
    iron: "iron #262b31",
    door: "wood #563a28",
    brick: "brick #a86446",
    accent: "stone #e4dbc9",
  },
];

// 3. Av. Doctor Diego Madrazo / Albericia / Cajo / Pintor Gutiérrez Solana / taller Parayas
const MODERN_PALETTES = [
  {
    wall: "brick #bd7755",
    plinth: "ashlar #8d887f",
    pier: "ashlar #7e7a72",
    trim: "stone #ece6da",
    accent: "slate #3c434e",
    galeria: "metal #dfe4e9",
    roof: "slate #3f4651",
    glass: "glass #3b5a72",
    shop: "glass #273e50",
    frame: "metal #313942",
    iron: "iron #2b313a",
    door: "wood #5c402c",
    pergola: "wood #7a583d",
    isSlateRoof: true,
  },
  {
    wall: "stone #e9e3d7",
    plinth: "ashlar #787b80",
    pier: "ashlar #6a6d72",
    trim: "concrete #f4f2ec",
    accent: "slate #38404b",
    galeria: "metal #e2e6ea",
    roof: "slate #3c434d",
    glass: "glass #3e5e76",
    shop: "glass #294153",
    frame: "metal #2e363f",
    iron: "iron #282f37",
    door: "wood #553b29",
    pergola: "metal #4b545e",
    isSlateRoof: true,
  },
  {
    wall: "brick #c89164",
    plinth: "ashlar #8b857b",
    pier: "ashlar #7c766d",
    trim: "stone #f1ece2",
    accent: "slate #414852",
    galeria: "paint #f4f1ea",
    roof: "tile #aa5b3e",
    glass: "glass #39576e",
    shop: "glass #273d4e",
    frame: "metal #303841",
    iron: "iron #292f37",
    door: "wood #5a3e2a",
    pergola: "wood #7e5c40",
    isSlateRoof: false,
  },
  {
    wall: "plaster #e4dccd",
    plinth: "ashlar #7f7d78",
    pier: "ashlar #706e6a",
    trim: "concrete #f5f3ee",
    accent: "brick #a86248",
    galeria: "metal #e0e5e9",
    roof: "tile #a4573b",
    glass: "glass #3a5970",
    shop: "glass #263c4d",
    frame: "metal #2e353e",
    iron: "iron #282e36",
    door: "wood #523927",
    pergola: "wood #745339",
    isSlateRoof: false,
  },
];

// 4. Low-rise Commercial Gateways & Sports Pavilions (Av. de Parayas 7.5 m, Av. del Deporte 7.5 m)
const GATEWAY_PALETTES = [
  {
    wall: "concrete #e4e1da",
    plinth: "ashlar #6e7278",
    pier: "stone #c8c4bc",
    trim: "metal #373f49",
    accent: "metal #4b5563",
    roof: "slate #48505a",
    glass: "glass #3d5f78",
    shop: "glass #2b4558",
    frame: "metal #2a313a",
    canopy: "metal #3d4652",
    louver: "metal #5a6470",
  },
  {
    wall: "stone #e7e1d5",
    plinth: "ashlar #73706c",
    pier: "brick #b0674a",
    trim: "metal #343c45",
    accent: "brick #a85e43",
    roof: "slate #444c56",
    glass: "glass #3b5c74",
    shop: "glass #284154",
    frame: "metal #2b333c",
    canopy: "metal #39424d",
    louver: "stone #d2cab9",
  },
  {
    wall: "concrete #dadde0",
    plinth: "ashlar #646970",
    pier: "metal #4c5560",
    trim: "metal #323942",
    accent: "paint #2d556b",
    roof: "slate #474f59",
    glass: "glass #436782",
    shop: "glass #2d495e",
    frame: "metal #282f38",
    canopy: "metal #3c4550",
    louver: "metal #5c6672",
  },
];

// ---------------------------------------------------------------------------
// Classify building into its Santander sub-corridor typology
// ---------------------------------------------------------------------------
const classify = (m) => {
  const st = m.street;
  if (st === "Calle Alta" || st === "Cuesta de la Atalaya") return "historic";
  if (
    st === "Avenida de Valdecilla" ||
    st === "Avenida de José Hierro" ||
    st === "Avenida del Cardenal Herrera Oria" ||
    st === "Calle de Jerónimo Sainz de la Maza" ||
    st === "Calle de Ernest Lluch"
  ) {
    return "tower";
  }
  if ((st === "Avenida de Parayas" || st === "Avenida del Deporte") && m.maxH <= 9.0) {
    return "gateway";
  }
  return "modern";
};

// ---------------------------------------------------------------------------
// Clean & prepare parts (preserving exact roadEdges indices)
// ---------------------------------------------------------------------------
const m = MAP[which];
const r0 = hash(m.id);
const r1 = hash(m.id + ":b");
const r2 = hash(m.id + ":c");
const style = classify(m);
const sk = min(m.skirt ?? -2.0, -1.2);

const rawParts = m.parts.map((raw, idx) => {
  const orig = raw.pts;
  const origIsCCW = area(orig) >= 0;
  const pts = origIsCCW ? orig : [...orig].reverse();
  const roadSet = new Set();
  for (const ei of raw.roadEdges ?? []) {
    const mapped = origIsCCW ? ei : pts.length - 1 - ei;
    if (mapped >= 0 && mapped < pts.length) roadSet.add(mapped);
  }
  const top = clampTop(raw.top);
  const bot = max(0, raw.bot ?? 0);
  const polyArea = abs(area(pts));
  return { idx, pts, roadSet, top, bot, polyArea };
});

// Remove Catastro sibling sub-parts that are completely enclosed inside a taller/equal sibling envelope
// (prevents overlapping coplanar walls & roof lids, e.g. oeste_02's 16 buried sub-parts)
const filteredParts = rawParts.filter((p, i) => {
  if (rawParts.length <= 1) return true;
  const samples = [];
  for (let e = 0; e < p.pts.length; e++) {
    const u = p.pts[e], v = p.pts[(e + 1) % p.pts.length];
    const dx = v[0] - u[0], dy = v[1] - u[1], l = hypot(dx, dy);
    if (l < 0.2) continue;
    const pt = [(u[0] + v[0]) * 0.5 - (dy / l) * 0.3, (u[1] + v[1]) * 0.5 + (dx / l) * 0.3];
    if (pip(pt, p.pts)) samples.push(pt);
  }
  if (!samples.length) return true;
  for (let j = 0; j < rawParts.length; j++) {
    if (i === j) continue;
    const q = rawParts[j];
    if (q.top < p.top - 0.05) continue;
    if (abs(q.top - p.top) < 0.05 && (q.polyArea < p.polyArea || (q.polyArea === p.polyArea && j < i))) continue;
    let ins = 0;
    for (const pt of samples) if (pip(pt, q.pts)) ins++;
    if (ins >= samples.length * 0.92) return false;
  }
  return true;
});

const parts = filteredParts.map((p, idx) => ({
  ...p,
  idx,
  pole: poleOfInaccessibility(p.pts),
  ang: dominantAngle(p.pts),
  hipOk: canHip(p.pts, 0.56),
}));

// Adaptive detail density metric based on total facade load (keeps all 50 GLBs crisp & < 150 KB!)
const totalEdges = parts.reduce((sum, p) => sum + p.pts.length, 0);
let roadFacadeArea = 0;
for (const p of parts) {
  for (const ei of p.roadSet) {
    const a = p.pts[ei], b = p.pts[(ei + 1) % p.pts.length];
    roadFacadeArea += hypot(b[0] - a[0], b[1] - a[1]) * p.top;
  }
}
const isMega = totalEdges > 220 || roadFacadeArea > 4200;
const isSuperMega = totalEdges > 340;
const isTall = max(...parts.map((p) => p.top)) >= 24.0;
const isHeavy = !isMega && (totalEdges > 90 || roadFacadeArea > 1400 || (totalEdges > 38 && isTall));

// Helper: max height of any sibling part occupying world point pt (0 if open air)
const neighborHeight = (selfIdx, pt) => {
  if (parts.length <= 1) return 0;
  let maxH = 0;
  for (let j = 0; j < parts.length; j++) {
    if (j === selfIdx) continue;
    if (pip(pt, parts[j].pts)) {
      if (parts[j].top > maxH) maxH = parts[j].top;
    }
  }
  return maxH;
};

const isSegmentClear = (selfIdx, a, b, nx, ny, yCheck) => {
  if (parts.length <= 1) return true;
  const mx = (a[0] + b[0]) * 0.5 + nx * 0.45;
  const my = (a[1] + b[1]) * 0.5 + ny * 0.45;
  return neighborHeight(selfIdx, [mx, my]) < yCheck - 0.35;
};

const edgeOcclusion = (selfIdx, p, q, nx, ny) => {
  if (parts.length <= 1) return { minOcc: 0, maxOcc: 0 };
  let minOcc = Infinity, maxOcc = 0;
  for (const t of [0.18, 0.5, 0.82]) {
    const h = neighborHeight(selfIdx, [mix(p[0], q[0], t) + nx * 0.45, mix(p[1], q[1], t) + ny * 0.45]);
    if (h < minOcc) minOcc = h;
    if (h > maxOcc) maxOcc = h;
  }
  return { minOcc, maxOcc };
};

// ---------------------------------------------------------------------------
// Locate street-facing corner vertex for corner === true buildings (17 total)
// ---------------------------------------------------------------------------
const findCornerSpec = () => {
  if (!m.corner) return null;
  let best = null;
  for (const part of parts) {
    if (!part.roadSet.size) continue;
    const pts = part.pts, n = pts.length;
    for (let i = 0; i < n; i++) {
      const prev = (i + n - 1) % n;
      const a = pts[prev], v = pts[i], c = pts[(i + 1) % n];
      const e1x = v[0] - a[0], e1y = v[1] - a[1], l1 = hypot(e1x, e1y);
      const e2x = c[0] - v[0], e2y = c[1] - v[1], l2 = hypot(e2x, e2y);
      if (l1 < 0.8 || l2 < 0.8) continue;
      const cr = (e1x * e2y - e1y * e2x) / (l1 * l2);
      if (cr < 0.25) continue;
      const bothRoad = part.roadSet.has(prev) && part.roadSet.has(i);
      const oneRoad = part.roadSet.has(prev) || part.roadSet.has(i);
      if (!oneRoad) continue;
      const n1x = e1y / l1, n1y = -e1x / l1, n2x = e2y / l2, n2y = -e2x / l2;
      let bx = n1x + n2x, by = n1y + n2y;
      const bl = hypot(bx, by) || 1;
      bx /= bl; by /= bl;
      if (neighborHeight(part.idx, [v[0] + bx * 1.4, v[1] + by * 1.4]) >= part.top * 0.6) continue;
      const score = (bothRoad ? 120 : 0) + part.top * 2.5 + min(l1, 14) + min(l2, 14) + cr * 12;
      if (!best || score > best.score) {
        const radius = min(2.6, max(1.45, min(l1, l2) * 0.42));
        best = { partIdx: part.idx, v, bx, by, top: part.top, radius, ang: Math.atan2(by, bx), score };
      }
    }
  }
  return best;
};

const cornerSpec = findCornerSpec();

const nearCornerTurret = (x, y) => {
  if (!cornerSpec) return false;
  return hypot(x - cornerSpec.v[0], y - cornerSpec.v[1]) < cornerSpec.radius + 1.3;
};

// ---------------------------------------------------------------------------
// Palette selection
// ---------------------------------------------------------------------------
const pal =
  style === "historic"
    ? pick(HISTORIC_PALETTES, r0)
    : style === "tower"
    ? pick(TOWER_PALETTES, r0)
    : style === "gateway"
    ? pick(GATEWAY_PALETTES, r0)
    : pick(MODERN_PALETTES, r0);

const awningMat = pick(AWNINGS, r1);
const awningAltMat = pick(AWNINGS, (r1 + 0.37) % 1);
const plinthH = style === "gateway" ? 1.15 : style === "tower" ? 4.0 : 3.9;

// ---------------------------------------------------------------------------
// Helper: Compact, quantization-safe 3D balcony railing (zero coplanar quads!)
// ---------------------------------------------------------------------------
const addBalconyRailing = (ironMat, a, b, ux, uy, nx, ny, slabTop, depth, { railH = 0.94, solid = false } = {}) => {
  const rD0 = depth - 0.14, rD1 = depth - 0.02;
  const topBot = slabTop + railH - 0.12, topTop = slabTop + railH;
  if (solid) {
    // Sleek modern solid balustrade front panel (10 tris)
    solidEdgeBox(ironMat, a, b, nx, ny, slabTop + 0.02, topTop, rD0, rD1, { back: true, caps: true, bot: false });
  } else {
    // Classic wrought-iron open railing: crisp top handrail + mid bar (12 tris)
    solidEdgeBox(ironMat, a, b, nx, ny, topBot, topTop, rD0, rD1, { back: true, caps: true, bot: false });
    solidEdgeBox(ironMat, a, b, nx, ny, slabTop + 0.36, slabTop + 0.48, rD0, rD1, { back: true, caps: false, bot: false });
  }
  // Left & right 0.12 m thick return handrails connecting wall (0) cleanly to front rail (rD0)
  if (rD0 > 0.12) {
    const aE = [a[0] + ux * 0.12, a[1] + uy * 0.12];
    const bS = [b[0] - ux * 0.12, b[1] - uy * 0.12];
    solidEdgeBox(ironMat, a, aE, nx, ny, topBot, topTop, 0.0, rD0, { caps: true, bot: false });
    solidEdgeBox(ironMat, bS, b, nx, ny, topBot, topTop, 0.0, rD0, { caps: true, bot: false });
  }
};

// ---------------------------------------------------------------------------
// Helper: Ground-floor street commercial frontage (bajos + granite piers + awnings + portal)
// ---------------------------------------------------------------------------
const addCommercialGround = (part, p, q, ux, uy, nx, ny, len, portalState) => {
  const { idx } = part;
  if (len < 3.4) return;
  const baySpacing = roadFacadeArea > 4500 ? 7.4 : isMega ? 6.4 : isHeavy ? 5.2 : 4.3;
  const margin = 0.65;
  const usable = len - margin * 2;
  if (usable < 2.1) return;
  const count = max(1, floor(usable / baySpacing));
  const step = usable / count;
  const pierW = 0.48;

  // Vertical granite/ashlar piers dividing commercial bays (from m.skirt to under belt cornice)
  const pierTop = plinthH - 0.18;
  for (let k = 0; k <= count; k++) {
    const pos = margin + k * step;
    const pA = [p[0] + ux * (pos - pierW / 2), p[1] + uy * (pos - pierW / 2)];
    const pB = [p[0] + ux * (pos + pierW / 2), p[1] + uy * (pos + pierW / 2)];
    const mid = [(pA[0] + pB[0]) * 0.5, (pA[1] + pB[1]) * 0.5];
    if (nearCornerTurret(mid[0], mid[1])) continue;
    if (!isSegmentClear(idx, pA, pB, nx, ny, 2.0)) continue;
    solidEdgeBox(pal.pier, pA, pB, nx, ny, sk, pierTop, 0, 0.28, { topMat: pal.trim });
  }

  // Residential portal (1 per road frontage) + commercial shopfronts with 3D awnings
  const portalBay = !portalState.done && count >= 2 ? floor(count / 2) : -1;
  for (let k = 0; k < count; k++) {
    const c = margin + (k + 0.5) * step;
    const bayW = min(step - pierW - 0.24, 3.8);
    if (bayW < 1.35) continue;
    const a = [p[0] + ux * (c - bayW / 2), p[1] + uy * (c - bayW / 2)];
    const b = [p[0] + ux * (c + bayW / 2), p[1] + uy * (c + bayW / 2)];
    const mid = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
    if (nearCornerTurret(mid[0], mid[1])) continue;
    if (!isSegmentClear(idx, a, b, nx, ny, 2.0)) continue;

    if (k === portalBay && bayW >= 1.7) {
      portalState.done = true;
      const doorW = min(1.9, bayW * 0.68);
      const dA = [p[0] + ux * (c - doorW / 2), p[1] + uy * (c - doorW / 2)];
      const dB = [p[0] + ux * (c + doorW / 2), p[1] + uy * (c + doorW / 2)];
      // Carved stone portal lintel, threshold step & flanking jambs (+0.28..0.32 m)
      solidEdgeBox(pal.trim, a, b, nx, ny, 3.12, 3.48, 0, 0.30);
      solidEdgeBox(pal.trim, dA, dB, nx, ny, 0.0, 0.22, 0, 0.34);
      const jL = [dA[0] - ux * 0.24, dA[1] - uy * 0.24];
      const jR = [dB[0] + ux * 0.24, dB[1] + uy * 0.24];
      solidEdgeBox(pal.trim, jL, dA, nx, ny, 0.22, 3.12, 0, 0.28);
      solidEdgeBox(pal.trim, dB, jR, nx, ny, 0.22, 3.12, 0, 0.28);
      // Warm timber doors & glazed fanlight transom (+0.18 m outward)
      glassQuad(pal.door, dA, dB, nx, ny, 0.22, 2.40, 0.18);
      glassQuad(pal.glass, dA, dB, nx, ny, 2.52, 3.08, 0.18);
      solidEdgeBox(pal.frame, dA, dB, nx, ny, 2.40, 2.52, 0, 0.24, { caps: false });
    } else {
      // Commercial shopfront: dark metal sill/lintel + tall display glass (+0.18 m) + 3D projecting awning (+0.90 m)
      solidEdgeBox(pal.frame, a, b, nx, ny, 0.0, 0.44, 0, 0.24, { caps: false });
      solidEdgeBox(pal.frame, a, b, nx, ny, 3.05, 3.28, 0, 0.26, { caps: false });
      glassQuad(pal.shop, a, b, nx, ny, 0.44, 3.05, 0.18);
      const hasAwning = style === "historic" ? ((k + floor(r2 * 3)) % 3 !== 2) : (k % 2 === 0);
      if (hasAwning && bayW >= 1.6) {
        const awMat = k % 2 === 0 ? awningMat : awningAltMat;
        if (style === "modern") {
          solidEdgeBox(pal.frame, a, b, nx, ny, 3.22, 3.44, 0, 0.88, { topMat: pal.accent });
        } else {
          angledAwning(awMat, a, b, nx, ny, 3.50, 0.90, 0.40, 0.20);
        }
      }
    }
  }
};

// ---------------------------------------------------------------------------
// Helper: Projecting Santander glazed galería / mirador bay (+0.76 m)
// ---------------------------------------------------------------------------
const addGaleriaBay = (frameMat, glassMat, a, b, ux, uy, nx, ny, yBot, yTop, floorStep, depth = 0.76) => {
  if (yTop - yBot < 2.6) return;
  solidEdgeBox(pal.trim, a, b, nx, ny, yBot - 0.24, yBot, 0, depth + 0.06);
  solidEdgeBox(frameMat, a, b, nx, ny, yBot, yTop, 0, depth, { topMat: pal.trim });
  solidEdgeBox(pal.trim, a, b, nx, ny, yTop, yTop + 0.22, 0, depth + 0.08);
  const bw = hypot(b[0] - a[0], b[1] - a[1]);
  const inset = min(0.24, bw * 0.14);
  const gA = [a[0] + ux * inset, a[1] + uy * inset];
  const gB = [b[0] - ux * inset, b[1] - uy * inset];
  // Strictly +0.18 m proud of the galería front face -> zero z-fighting!
  for (let y = yBot + 0.55; y + 1.85 <= yTop - 0.25; y += floorStep) {
    glassQuad(glassMat, gA, gB, nx, ny, y, y + 1.90, depth + 0.18);
  }
};

// ---------------------------------------------------------------------------
// Helper: Road-facing upper facade articulation (tailored by sub-corridor!)
// Uses authentic Santander continuous balcones corridos & projecting galerías
// ---------------------------------------------------------------------------
const addUpperRoadFacade = (part, p, q, ux, uy, nx, ny, len, occMin) => {
  const { idx, top } = part;
  if (len < 3.0) return;

  const floorStep = style === "historic" ? 3.2 : 3.1;
  const firstUpperY = max(plinthH + 0.55, occMin > plinthH ? occMin + 0.7 : plinthH + 0.55);
  const maxWinTop = top - 0.75;
  const floors = [];
  for (let y = firstUpperY; y + 1.75 <= maxWinTop; y += floorStep) floors.push(y);
  if (!floors.length) return;

  // Adaptive bay pitch keeps long 60-108 m avenues & tall 10-story towers crisp (< 150 KB)
  const bayPitch = roadFacadeArea > 4500 ? 7.6 : isSuperMega ? 6.8 : isMega ? 6.6 : isHeavy ? 5.6 : isTall ? 4.5 : 3.8;
  const margin = 0.7;
  const usable = len - margin * 2;
  if (usable < 1.6) return;
  const bayCount = max(1, floor(usable / bayPitch));
  const step = usable / bayCount;

  // Classify each bay slot along the road edge
  const bayTypes = [];
  for (let k = 0; k < bayCount; k++) {
    const c = margin + (k + 0.5) * step;
    const mid = [p[0] + ux * c, p[1] + uy * c];
    if (nearCornerTurret(mid[0], mid[1])) {
      bayTypes.push("skip");
      continue;
    }
    if (style === "historic") {
      // Calle Alta & Atalaya: projecting white galerías flanking continuous wrought-iron balcones corridos
      if (floors.length >= 2 && bayCount >= 3 && (k === 0 || k === bayCount - 1 || (bayCount >= 6 && k % 4 === 2))) {
        bayTypes.push("galeria");
      } else {
        bayTypes.push("balcony");
      }
    } else if (style === "tower") {
      // Valdecilla / José Hierro / Herrera Oria / Jerónimo Sainz: glazed corner/end miradores + strong horizontal concrete balcony runs
      if (floors.length >= 3 && bayCount >= 3 && (k === 0 || k === bayCount - 1) && r2 > 0.28) {
        bayTypes.push("galeria");
      } else if (bayCount <= 2 || k % 3 !== 1) {
        bayTypes.push("balcony");
      } else {
        bayTypes.push("window_band");
      }
    } else {
      // Diego Madrazo / Albericia / Cajo / taller Parayas: contemporary rhythmic balconies + wide framed windows
      if (k % 2 === 0) bayTypes.push("modern_balcony");
      else bayTypes.push("wide_window");
    }
  }

    // Group up to 3-4 contiguous balcony slots into authentic Santander continuous balcones corridos
    const maxRun = isMega || isHeavy ? 4 : 3;
    const balconyRuns = [];
    for (let k = 0; k < bayCount; ) {
      const t = bayTypes[k];
      if (t === "balcony" || t === "modern_balcony") {
        let end = k;
        while (end + 1 < bayCount && bayTypes[end + 1] === t && end - k < maxRun - 1) end++;
        balconyRuns.push({ k0: k, k1: end, kind: t });
        k = end + 1;
      } else {
        k++;
      }
    }

  // 1. Emit projecting white/metal galerías on their dedicated bay slots
  for (let k = 0; k < bayCount; k++) {
    if (bayTypes[k] !== "galeria") continue;
    const c = margin + (k + 0.5) * step;
    const gw = min(2.45, step - 0.6);
    if (gw < 1.4) continue;
    const gA = [p[0] + ux * (c - gw / 2), p[1] + uy * (c - gw / 2)];
    const gB = [p[0] + ux * (c + gw / 2), p[1] + uy * (c + gw / 2)];
    const yBot = floors[0] - 0.15;
    const yTop = min(top - 0.65, floors[floors.length - 1] + 2.15);
    if (isSegmentClear(idx, gA, gB, nx, ny, yBot + 0.5)) {
      addGaleriaBay(pal.galeria, pal.glass, gA, gB, ux, uy, nx, ny, yBot, yTop, floorStep, style === "historic" ? 0.76 : 0.74);
    }
  }

  // 2. Emit continuous cantilevered balconies (slab + iron/modern railing) & their tall French doors
  for (const run of balconyRuns) {
    const c0 = margin + run.k0 * step + 0.22;
    const c1 = margin + (run.k1 + 1) * step - 0.22;
    const sA = [p[0] + ux * c0, p[1] + uy * c0];
    const sB = [p[0] + ux * c1, p[1] + uy * c1];
    const isTower = style === "tower";
    const isMod = run.kind === "modern_balcony";
    const slabDepth = isTower ? 0.68 : isMod ? 0.64 : 0.62;
    // On dense mega/heavy buildings, put full railings on alternating/key floors & slabs on every floor
    const railStep = isSuperMega ? 3 : isMega ? 2 : isHeavy && floors.length >= 7 ? 2 : 1;

    for (let fi = 0; fi < floors.length; fi++) {
      const y = floors[fi];
      if (!isSegmentClear(idx, sA, sB, nx, ny, y + 0.4)) continue;
      const slabBot = y - 0.26, slabTop = y - 0.04;
      solidEdgeBox(pal.trim, sA, sB, nx, ny, slabBot, slabTop, 0, slabDepth);
      if (fi % railStep === 0 || fi === 0 || fi === floors.length - 1) {
        addBalconyRailing(isMod ? pal.accent : pal.iron, sA, sB, ux, uy, nx, ny, slabTop, slabDepth, {
          railH: 0.94,
          solid: isMod && r2 > 0.45,
        });
      }
      // Tall French windows inside each bay of the balcony run (+0.18 m outward)
      for (let k = run.k0; k <= run.k1; k++) {
        const c = margin + (k + 0.5) * step;
        const winW = min(isMod ? 2.35 : 1.65, step - 0.72);
        const wA = [p[0] + ux * (c - winW / 2), p[1] + uy * (c - winW / 2)];
        const wB = [p[0] + ux * (c + winW / 2), p[1] + uy * (c + winW / 2)];
        glassQuad(pal.glass, wA, wB, nx, ny, y, y + 2.0, 0.18);
        // Historic molded lintel on standard Calle Alta / Atalaya facades
        if (style === "historic" && !isMega && !isHeavy && fi === 0) {
          solidEdgeBox(pal.trim, wA, wB, nx, ny, y + 2.06, y + 2.24, 0, 0.26);
        }
      }
    }
  }

  // 3. Emit horizontal tower floor-band bays & modern wide framed windows
  for (let k = 0; k < bayCount; k++) {
    const t = bayTypes[k];
    if (t !== "window_band" && t !== "wide_window") continue;
    const c = margin + (k + 0.5) * step;
    const winW = min(t === "wide_window" ? 2.45 : 2.1, step - 0.65);
    if (winW < 0.85) continue;
    const wA = [p[0] + ux * (c - winW / 2), p[1] + uy * (c - winW / 2)];
    const wB = [p[0] + ux * (c + winW / 2), p[1] + uy * (c + winW / 2)];
    const lW = min(step - 0.22, winW + 0.45);
    const lA = [p[0] + ux * (c - lW / 2), p[1] + uy * (c - lW / 2)];
    const lB = [p[0] + ux * (c + lW / 2), p[1] + uy * (c + lW / 2)];
    const ledgeD = t === "window_band" ? 0.35 : 0.28;

    for (let fi = 0; fi < floors.length; fi++) {
      const y = floors[fi];
      if (!isSegmentClear(idx, wA, wB, nx, ny, y + 0.4)) continue;
      // Strong horizontal stone/concrete ledge band below window (+0.28..0.35 m)
      solidEdgeBox(pal.trim, lA, lB, nx, ny, y - 0.24, y - 0.04, 0, ledgeD);
      glassQuad(pal.glass, wA, wB, nx, ny, y, y + 1.78, 0.18);
    }
  }
};

// ---------------------------------------------------------------------------
// Helper: Clean non-road exterior windows + full-edge floor bands (ultra-clean tri budget!)
// ---------------------------------------------------------------------------
const addNonRoadWindows = (part, p, q, ux, uy, nx, ny, len, occMin) => {
  const { idx, top } = part;
  const minEdge = isMega ? 7.0 : isHeavy ? 5.2 : 4.0;
  if (len < minEdge) return;

  const floorStep = style === "historic" ? 3.2 : 3.1;
  const startY = max(plinthH + 0.65, occMin > plinthH ? occMin + 0.8 : plinthH + 0.65);
  const rows = [];
  for (let y = startY; y + 1.65 <= top - 0.85; y += floorStep) rows.push([y, y + 1.65]);
  if (!rows.length) return;

  // Clean horizontal stringcourse every 2-3 floors across wide non-road edges
  if (!isMega && style === "tower" && len >= 9.0 && rows.length >= 3) {
    for (let ri = 1; ri < rows.length; ri += 2) {
      const by = rows[ri][0] - 0.32;
      if (isSegmentClear(idx, p, q, nx, ny, by)) {
        solidEdgeBox(pal.trim, p, q, nx, ny, by - 0.12, by + 0.12, 0, 0.30, { caps: false });
      }
    }
  }

  const spacing = isSuperMega ? 6.8 : isMega ? 5.8 : isHeavy ? 4.8 : 3.6;
  const winW = 1.45;
  const count = max(1, floor((len - 1.4) / spacing));
  const step = (len - 1.4) / count;

  for (let k = 0; k < count; k++) {
    const c = 0.7 + (k + 0.5) * step;
    const mid = [p[0] + ux * c, p[1] + uy * c];
    if (nearCornerTurret(mid[0], mid[1])) continue;
    const a = [p[0] + ux * (c - winW / 2), p[1] + uy * (c - winW / 2)];
    const b = [p[0] + ux * (c + winW / 2), p[1] + uy * (c + winW / 2)];
    for (const [y0, y1] of rows) {
      if (!isSegmentClear(idx, a, b, nx, ny, y0 + 0.4)) continue;
      glassQuad(pal.glass, a, b, nx, ny, y0, y1, 0.18);
    }
  }
};

// ---------------------------------------------------------------------------
// Helper: Low-rise Commercial Gateway & Sports Pavilion Builder (Av. Parayas / Av. Deporte 7.5 m)
// ---------------------------------------------------------------------------
const buildGatewayPart = (part) => {
  const { pts, top, roadSet, pole, ang } = part;
  prism(pal.plinth, pts, sk, plinthH, { roof: pal.wall });
  prism(pal.wall, pts, plinthH, top, { roof: pal.roof });

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 1.2) continue;
    const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
    const isRoad = roadSet.has(i);

    // Bold architectural crown parapet fascia (+0.36 m) + mid-level horizontal transom (+0.26 m)
    solidEdgeBox(pal.trim, p, q, nx, ny, top - 0.55, top + 0.48, 0, 0.36, { topMat: pal.accent });
    if (len >= 4.0) solidEdgeBox(pal.trim, p, q, nx, ny, 3.65, 3.92, 0, 0.26);

    if (isRoad && len >= 3.5) {
      // Rhythmic double-height commercial showroom / sports pavilion bays
      const pitch = pts.length <= 8 ? 4.4 : 5.2;
      const count = max(1, floor((len - 1.2) / pitch));
      const step = (len - 1.2) / count;
      // Structural full-height stone/brick pilasters (+0.32 m)
      for (let k = 0; k <= count; k++) {
        const pos = 0.6 + k * step;
        const pA = [p[0] + ux * (pos - 0.30), p[1] + uy * (pos - 0.30)];
        const pB = [p[0] + ux * (pos + 0.30), p[1] + uy * (pos + 0.30)];
        if (nearCornerTurret((pA[0] + pB[0]) * 0.5, (pA[1] + pB[1]) * 0.5)) continue;
        solidEdgeBox(pal.pier, pA, pB, nx, ny, sk, top - 0.55, 0, 0.32);
      }
      // Tall showroom glazing + upper clerestory glazing + cantilevered steel entrance canopy (+0.94 m)
      for (let k = 0; k < count; k++) {
        const c = 0.6 + (k + 0.5) * step;
        const bw = min(step - 0.78, 4.3);
        if (bw < 1.4) continue;
        const a = [p[0] + ux * (c - bw / 2), p[1] + uy * (c - bw / 2)];
        const b = [p[0] + ux * (c + bw / 2), p[1] + uy * (c + bw / 2)];
        if (nearCornerTurret((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5)) continue;
        glassQuad(pal.shop, a, b, nx, ny, plinthH + 0.05, 3.60, 0.18);
        glassQuad(pal.glass, a, b, nx, ny, 4.02, top - 0.72, 0.18);
        // Projecting steel/slate canopy (+0.94 m) + architectural brise-soleil louver blades
        solidEdgeBox(pal.canopy, a, b, nx, ny, 3.68, 4.00, 0, 0.94, { topMat: pal.accent });
        const fins = pts.length <= 8 ? [-0.26, 0, 0.26] : [0];
        for (const frac of fins) {
          const fc = c + bw * frac;
          const fA = [p[0] + ux * (fc - 0.08), p[1] + uy * (fc - 0.08)];
          const fB = [p[0] + ux * (fc + 0.08), p[1] + uy * (fc + 0.08)];
          solidEdgeBox(pal.louver, fA, fB, nx, ny, 4.02, top - 0.55, 0, 0.32);
        }
      }
    } else if (len >= 5.0) {
      // Rhythmic perimeter pilasters + framed commercial side & clerestory glazing on all non-road sides
      const pitch = pts.length <= 8 ? 5.0 : 6.2;
      const count = max(1, floor((len - 1.6) / pitch));
      const step = (len - 1.6) / count;
      for (let k = 0; k <= count; k++) {
        const pos = 0.8 + k * step;
        const pA = [p[0] + ux * (pos - 0.26), p[1] + uy * (pos - 0.26)];
        const pB = [p[0] + ux * (pos + 0.26), p[1] + uy * (pos + 0.26)];
        if (nearCornerTurret((pA[0] + pB[0]) * 0.5, (pA[1] + pB[1]) * 0.5)) continue;
        solidEdgeBox(pal.pier, pA, pB, nx, ny, sk, top - 0.55, 0, 0.28);
      }
      for (let k = 0; k < count; k++) {
        const c = 0.8 + (k + 0.5) * step;
        const bw = min(4.2, step - 0.9);
        if (bw < 1.5) continue;
        const a = [p[0] + ux * (c - bw / 2), p[1] + uy * (c - bw / 2)];
        const b = [p[0] + ux * (c + bw / 2), p[1] + uy * (c + bw / 2)];
        if (nearCornerTurret((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5)) continue;
        glassQuad(pal.glass, a, b, nx, ny, 4.05, top - 0.78, 0.18);
        if (k % 2 === 0) {
          glassQuad(pal.shop, a, b, nx, ny, 1.35, 3.55, 0.18);
          solidEdgeBox(pal.frame, a, b, nx, ny, 1.15, 1.35, 0, 0.24, { caps: false });
        }
      }
    }
  }

  // Rooftop clerestory skylight monitor array + sleek louvered mechanical enclosure inside large gateway roofs
  if (pole.r >= 5.0) {
    const monW = min(18.0, pole.r * 1.25);
    const monD = min(3.8, pole.r * 0.30);
    const rowOffs = pole.r >= 15 ? [-monD * 2.1, 0, monD * 2.1] : pole.r >= 9 ? [-monD * 1.1, monD * 1.1] : [0];
    const ca = cos(ang), sa = sin(ang);
    for (const off of rowOffs) {
      const mx = pole.x - sa * off, my = pole.y + ca * off;
      const box = rotRect(mx, my, monW / 2, monD / 2, ang);
      if (!box.every((pt) => pip(pt, pts))) continue;
      prism(pal.trim, box, top, top + 0.48, { roof: pal.roof });
      hipRoof(pal.glass, box, top + 0.48, top + 1.95, 0.36);
    }
    // Mechanical roof screen unit offset along main axis
    const ux = pole.x + ca * min(pole.r * 0.55, monW * 0.45);
    const uy = pole.y + sa * min(pole.r * 0.55, monW * 0.45);
    const hvac = rotRect(ux, uy, 2.4, 1.8, ang);
    if (hvac.every((pt) => pip(pt, pts) && distToPolyEdge(pt, pts) > 1.5)) {
      prism(pal.louver, hvac, top, top + 1.45, { roof: pal.trim });
    }
  }
};

// ---------------------------------------------------------------------------
// Main Building Part Builder (Historic / Tower / Modern Boulevard)
// ---------------------------------------------------------------------------
const buildResidentialPart = (part) => {
  const { idx, pts, top, roadSet, pole, ang, hipOk } = part;
  const hasRoad = roadSet.size > 0;

  // Watertight massing: on multi-part buildings, skip completely buried internal party walls (zero back-to-back dupes!)
  if (parts.length > 1) {
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
      if (len < 0.02) continue;
      const nx = dy / len, ny = -dx / len;
      const { minOcc } = edgeOcclusion(idx, p, q, nx, ny);
      if (minOcc >= top - 0.05) continue;
      if ((!isMega || hasRoad) && minOcc < plinthH - 0.05) {
        s.quad(pal.plinth, at(...p, sk), at(...q, sk), at(...q, plinthH), at(...p, plinthH));
        s.quad(pal.wall, at(...p, plinthH), at(...q, plinthH), at(...q, top), at(...p, top));
      } else {
        s.quad(pal.wall, at(...p, sk), at(...q, sk), at(...q, top), at(...p, top));
      }
    }
    lid(pal.roof, pts, top);
  } else {
    prism(pal.plinth, pts, sk, plinthH, { roof: null });
    prism(pal.wall, pts, plinthH, top, { roof: pal.roof });
  }

  const portalState = { done: false };

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 0.4) continue;
    const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
    const isRoad = roadSet.has(i);
    const { minOcc } = edgeOcclusion(idx, p, q, nx, ny);

    if (minOcc >= top - 0.15) continue;

    // 1. Protruding belt cornice separating stone plinth from upper facade (+0.34..0.40 m)
    if (minOcc < plinthH - 0.2 && (isRoad || (!isMega && !isHeavy && len >= 3.6) || (isHeavy && len >= 6.0))) {
      if (isSegmentClear(idx, p, q, nx, ny, plinthH)) {
        const beltD = style === "tower" ? 0.40 : 0.34;
        solidEdgeBox(pal.trim, p, q, nx, ny, plinthH - 0.18, plinthH + 0.22, 0, beltD, { caps: isRoad });
      }
    }

    // 2. Protruding crown cornice / parapet coping at roofline (+0.38..0.44 m)
    if (isRoad || (!isMega && !isHeavy && len >= 2.8) || (isHeavy && len >= 5.0) || (isMega && !isSuperMega && len >= 7.0)) {
      if (isSegmentClear(idx, p, q, nx, ny, top - 0.1)) {
        const crownD = style === "historic" ? 0.44 : 0.38;
        const crownMat = style === "modern" && r1 > 0.45 ? pal.accent : pal.trim;
        solidEdgeBox(crownMat, p, q, nx, ny, top - 0.44, top + 0.24, 0, crownD, { caps: isRoad });
      }
    }

    // 3. Road-facing commercial bajos + upper facade vs clean non-road windows
    if (isRoad) {
      if (minOcc < plinthH - 0.5) addCommercialGround(part, p, q, ux, uy, nx, ny, len, portalState);
      addUpperRoadFacade(part, p, q, ux, uy, nx, ny, len, minOcc);
    } else {
      addNonRoadWindows(part, p, q, ux, uy, nx, ny, len, minOcc);
    }

    // 4. Roof terrace railing on exposed tower / modern road edges
    if (isRoad && !hipOk && (style === "tower" || style === "modern") && top >= 14.0 && len >= 5.0 && !isMega) {
      if (isSegmentClear(idx, p, q, nx, ny, top + 0.5)) {
        const rA = [p[0] + ux * 0.4, p[1] + uy * 0.4];
        const rB = [q[0] - ux * 0.4, q[1] - uy * 0.4];
        addBalconyRailing(pal.iron, rA, rB, ux, uy, nx, ny, top + 0.24, 0.22, { railH: 0.90 });
      }
    }
  }

  // 5. Roof treatment tailored authentically by sub-corridor (guaranteed non-self-intersecting!)
  if (style === "historic") {
    if (hipOk && top >= 9.5) {
      const rise = pal.isSlateRoof ? 3.2 : 2.8;
      hipRoof(pal.roof, pts, top + 0.24, top + rise, 0.56);
      if (pole.r >= 2.6 && !isMega) {
        chimney(pal.brick, pal.trim, pole.x, pole.y, top + rise - 0.6, 1.9, 1.0, 0.68, ang);
      }
    } else if (!isMega || hasRoad) {
      // Concave historic block: terracotta roof eaves rim along exposed edges + hipped roof stairhead + chimneys
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
        if (len < (isMega ? 3.5 : 1.8)) continue;
        const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
        if (edgeOcclusion(idx, p, q, nx, ny).minOcc >= top) continue;
        if (!roadSet.has(i) && isMega) continue;
        solidEdgeBox(pal.roof, p, q, nx, ny, top + 0.24, top + 0.90, -0.32, 0.26, { caps: false });
      }
      if (pole.r >= 3.2) {
        const hw = min(4.2, pole.r * 0.55), hd = min(3.2, pole.r * 0.44);
        const core = rotRect(pole.x, pole.y, hw, hd, ang);
        prism(pal.wall, core, top, top + 2.2, { roof: pal.roof });
        hipRoof(pal.roof, core, top + 2.2, top + 3.5, 0.45);
        chimney(pal.brick, pal.trim, pole.x + cos(ang) * (hw + 0.9), pole.y + sin(ang) * (hw + 0.9), top, 2.3, 0.95, 0.65, ang);
      } else if (pole.r >= 1.8 && !isMega) {
        chimney(pal.brick, pal.trim, pole.x, pole.y, top, 2.1, 0.9, 0.65, ang);
      }
    }
  } else if (style === "tower") {
    // Valdecilla / José Hierro / Herrera Oria / Jerónimo Sainz: stepped ático penthouse + elevator core
    if (top >= 15.0 && pole.r >= 3.4) {
      if (hipOk && canHip(pts, 0.72) && pts.length <= 16) {
        const atico = shrink(pts, 0.72);
        prism(pal.wall, atico, top, top + 2.85, { roof: pal.roof });
        for (let i = 0; i < atico.length; i++) {
          const a = atico[i], b = atico[(i + 1) % atico.length];
          const l = hypot(b[0] - a[0], b[1] - a[1]);
          if (l < 1.8) continue;
          const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
          solidEdgeBox(pal.trim, a, b, nx, ny, top + 2.55, top + 2.95, 0, 0.36, { caps: false });
          if (l >= 3.6) {
            glassQuad(pal.glass, [mix(a[0], b[0], 0.2), mix(a[1], b[1], 0.2)], [mix(a[0], b[0], 0.8), mix(a[1], b[1], 0.8)], nx, ny, top + 0.6, top + 2.25, 0.18);
          }
        }
        prism(pal.trim, rotRect(pole.x, pole.y, min(2.4, pole.r * 0.32), min(2.0, pole.r * 0.28), ang), top + 2.85, top + 4.4, { roof: pal.roof });
      } else {
        const hw = min(6.2, pole.r * 0.66), hd = min(4.2, pole.r * 0.56);
        const atico = rotRect(pole.x, pole.y, hw, hd, ang);
        prism(pal.wall, atico, top, top + 2.85, { roof: pal.roof });
        prism(pal.trim, rotRect(pole.x, pole.y, hw + 0.42, hd + 0.42, ang), top + 2.75, top + 3.05, { roof: pal.roof });
        for (let i = 0; i < 4; i++) {
          const a = atico[i], b = atico[(i + 1) % 4], l = hypot(b[0] - a[0], b[1] - a[1]);
          if (l < 2.2) continue;
          const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
          glassQuad(pal.glass, [mix(a[0], b[0], 0.16), mix(a[1], b[1], 0.16)], [mix(a[0], b[0], 0.84), mix(a[1], b[1], 0.84)], nx, ny, top + 0.55, top + 2.30, 0.18);
        }
        prism(pal.accent, rotRect(pole.x, pole.y, min(2.1, hw * 0.42), min(1.8, hd * 0.45), ang), top + 3.05, top + 4.5, { roof: pal.roof });
      }
    } else if (hipOk && top >= 10.0) {
      hipRoof(pal.roof, pts, top + 0.24, top + 2.4, 0.58);
    }
  } else {
    // Modern boulevard estates (Diego Madrazo, Albericia, Cajo, Pintor Gutiérrez Solana, taller Parayas)
    if (hipOk && r2 < 0.52 && top >= 10.0) {
      const rise = pal.isSlateRoof ? 2.6 : 2.3;
      hipRoof(pal.roof, pts, top + 0.24, top + rise, 0.58);
      if (pole.r >= 2.8) chimney(pal.accent, pal.trim, pole.x, pole.y, top + rise - 0.5, 1.5, 0.9, 0.65, ang);
    } else if (pole.r >= 3.4 && (!isMega || hasRoad)) {
      const pw = min(4.6, pole.r * 0.58), pd = min(3.0, pole.r * 0.44);
      pergola(pal.accent, pal.pergola, pole.x, pole.y, top, pw, pd, ang);
      if (pole.r >= 5.2 && !isMega) {
        const ca = cos(ang), sa = sin(ang);
        const sx = pole.x + ca * (pw + 1.4), sy = pole.y + sa * (pw + 1.4);
        if (pip([sx, sy], pts) && distToPolyEdge([sx, sy], pts) > 1.6) {
          prism(pal.trim, rotRect(sx, sy, 1.5, 1.3, ang), top, top + 2.3, { roof: pal.accent });
        }
      }
    }
  }
};

// ---------------------------------------------------------------------------
// Corner Articulation Builder (17 corner === true buildings!)
// ---------------------------------------------------------------------------
const buildCornerFeature = () => {
  if (!cornerSpec) return;
  const { v, bx, by, top, radius, ang } = cornerSpec;
  const cx = v[0] - bx * (radius * 0.35);
  const cy = v[1] - by * (radius * 0.35);

  if (style === "historic") {
    const r = radius, tTop = top + 2.4;
    turned(pal.plinth, cx, cy, [[sk, r * 0.88], [3.6, r * 0.92], [3.95, r * 1.04]], 8, { turn: ang + PI / 8 });
    turned(pal.galeria, cx, cy, [[3.95, r], [tTop, r]], 8, { turn: ang + PI / 8 });
    turned(pal.trim, cx, cy, [[tTop - 0.1, r * 1.12], [tTop + 0.35, r * 1.14]], 8, { turn: ang + PI / 8 });
    turned(pal.roof, cx, cy, [[tTop + 0.35, r * 1.10], [tTop + 2.1, r * 0.66], [tTop + 3.6, 0.22], [tTop + 4.3, 0.04]], 8, { turn: ang + PI / 8 });
    for (let f = -1; f <= 1; f++) {
      const a0 = ang + (f - 0.5) * (PI / 4), a1 = ang + (f + 0.5) * (PI / 4);
      const p0 = [cx + r * cos(a0), cy + r * sin(a0)], p1 = [cx + r * cos(a1), cy + r * sin(a1)];
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = hypot(dx, dy) || 1;
      const nx = dy / l, ny = -dx / l;
      const gA = [mix(p0[0], p1[0], 0.14), mix(p0[1], p1[1], 0.14)];
      const gB = [mix(p0[0], p1[0], 0.86), mix(p0[1], p1[1], 0.86)];
      for (let y = 4.6; y + 1.8 <= tTop - 0.35; y += 3.2) glassQuad(pal.glass, gA, gB, nx, ny, y, y + 1.85, 0.18);
    }
  } else if (style === "tower") {
    const r = radius * 1.05, tTop = top + 2.6;
    turned(pal.plinth, cx, cy, [[sk, r * 0.96], [plinthH, r * 0.98]], 8, { turn: ang + PI / 8 });
    turned(pal.trim, cx, cy, [[plinthH, r * 1.05], [tTop, r * 1.02]], 8, { turn: ang + PI / 8 });
    turned(pal.trim, cx, cy, [[tTop, r * 1.18], [tTop + 0.42, r * 1.18]], 8, { turn: ang + PI / 8 });
    turned(pal.roof, cx, cy, [[tTop + 0.42, r * 1.06], [tTop + 1.35, r * 0.72]], 8, { turn: ang + PI / 8 });
    for (let f = -1; f <= 2; f++) {
      const a0 = ang + (f - 1.0) * (PI / 4), a1 = ang + f * (PI / 4);
      const p0 = [cx + r * 1.03 * cos(a0), cy + r * 1.03 * sin(a0)];
      const p1 = [cx + r * 1.03 * cos(a1), cy + r * 1.03 * sin(a1)];
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = hypot(dx, dy) || 1;
      const nx = dy / l, ny = -dx / l;
      const gA = [mix(p0[0], p1[0], 0.12), mix(p0[1], p1[1], 0.12)];
      const gB = [mix(p0[0], p1[0], 0.88), mix(p0[1], p1[1], 0.88)];
      for (let y = plinthH + 0.65; y + 1.85 <= tTop - 0.35; y += 3.1) glassQuad(pal.glass, gA, gB, nx, ny, y, y + 1.90, 0.18);
    }
  } else if (style === "gateway") {
    const r = min(2.8, radius * 1.1), tTop = top + 2.4;
    const box = rotRect(cx, cy, r, r, ang);
    prism(pal.plinth, box, sk, plinthH, { roof: null });
    prism(pal.trim, box, plinthH, tTop, { roof: pal.roof });
    prism(pal.accent, rotRect(cx + bx * 0.4, cy + by * 0.4, r + 0.65, r + 0.65, ang), tTop, tTop + 0.45, { roof: pal.roof });
    for (let i = 0; i < 4; i++) {
      const a = box[i], b = box[(i + 1) % 4], l = hypot(b[0] - a[0], b[1] - a[1]);
      const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
      if (nx * bx + ny * by < -0.1) continue;
      glassQuad(pal.glass, [mix(a[0], b[0], 0.12), mix(a[1], b[1], 0.12)], [mix(a[0], b[0], 0.88), mix(a[1], b[1], 0.88)], nx, ny, 1.3, tTop - 0.45, 0.18);
    }
  } else {
    const r = radius, tTop = top + 2.25;
    const box = rotRect(cx, cy, r, r, ang);
    prism(pal.plinth, box, sk, plinthH, { roof: null });
    prism(pal.accent, box, plinthH, tTop, { roof: pal.roof });
    prism(pal.trim, rotRect(cx + bx * 0.25, cy + by * 0.25, r + 0.45, r + 0.45, ang), tTop, tTop + 0.36, { roof: pal.roof });
    for (let i = 0; i < 4; i++) {
      const a = box[i], b = box[(i + 1) % 4], l = hypot(b[0] - a[0], b[1] - a[1]);
      const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
      if (nx * bx + ny * by < -0.1) continue;
      const gA = [mix(a[0], b[0], 0.12), mix(a[1], b[1], 0.12)];
      const gB = [mix(a[0], b[0], 0.88), mix(a[1], b[1], 0.88)];
      for (let y = plinthH + 0.65; y + 1.75 <= tTop - 0.35; y += 3.1) glassQuad(pal.glass, gA, gB, nx, ny, y, y + 1.80, 0.18);
    }
  }
};

// ---------------------------------------------------------------------------
// Execute build & write GLB
// ---------------------------------------------------------------------------
for (const part of parts) {
  if (style === "gateway") buildGatewayPart(part);
  else buildResidentialPart(part);
}
buildCornerFeature();

mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, glb(s));
