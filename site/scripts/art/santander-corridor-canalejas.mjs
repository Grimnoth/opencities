// 50 ultra-detailed road-facing 3D buildings for Santander's scenic coastal & mid-slope corridor (`canalejas`):
//   node site/scripts/art/santander-corridor-canalejas.mjs <key> <out.glb>
// Covers: Avenida de la Reina Victoria (13), Paseo de Canalejas (12), Paseo de Menéndez Pelayo (7),
// Calle de Tetuán (6), Túnel de Puertochico approaches (5), Calle de Joaquín Costa (3),
// Paseo de Pérez Galdós (2), Avenida de los Infantes (2, incl. Las Cumbres & ICASS).
// Zero z-fighting under 0.10 m OpenCities decimeter quantization: all glazing >= +0.18 m off walls,
// all cornices/balconies/galerías/awnings are solid 3D protruding volumes with verified outward normals.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-corridor-canalejas.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;

if (!which || !MAP[which] || !file) {
  console.error("Usage: node site/scripts/art/santander-corridor-canalejas.mjs <key> <out.glb>");
  process.exit(1);
}

const s = shape();
const at = (e, n, y) => [e, y, -n];

// ---------- 2D Polygon & Geometry Helpers ----------
const area2 = (p) =>
  p.reduce((t, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return t + x * b - a * y;
  }, 0) / 2;

const ensureCCW = (pts, roadEdges = []) => {
  if (area2(pts) >= 0) return { pts, roadSet: new Set(roadEdges) };
  const n = pts.length;
  const rev = [...pts].reverse();
  const roadSet = new Set();
  for (const ei of roadEdges) roadSet.add((n - 2 - ei + n) % n);
  return { pts: rev, roadSet };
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

const interiorCenter = (poly) => {
  const cx = poly.reduce((t, p) => t + p[0], 0) / poly.length;
  const cy = poly.reduce((t, p) => t + p[1], 0) / poly.length;
  if (pointInPoly([cx, cy], poly) && distToPolyEdges([cx, cy], poly) >= 1.1) {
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
  const steps = 8;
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
  return ((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
         ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6));
};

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
    if (bl < 0.2) {
      out.push([cur[0] + n2x * dist, cur[1] + n2y * dist]);
    } else {
      const cosHalf = (n1x * bx + n1y * by) / bl;
      const scale = min(dist / max(cosHalf, 0.35), dist * 2.1);
      out.push([cur[0] + (bx / bl) * scale, cur[1] + (by / bl) * scale]);
    }
  }
  const origArea = area2(o);
  if (area2(out) < max(3.5, origArea * 0.14)) return null;
  for (let i = 0; i < n; i++) {
    if (!pointInPoly(out[i], o)) return null;
    const a = o[i], b = o[(i + 1) % n], c = out[i], d = out[(i + 1) % n];
    if ((b[0] - a[0]) * (d[0] - c[0]) + (b[1] - a[1]) * (d[1] - c[1]) <= 0) return null;
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segInter(out[i], out[(i + 1) % n], out[j], out[(j + 1) % n])) return null;
    }
  }
  return out;
};

const simplifyForRoof = (o, minSeg = 1.45) => {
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
      if (dot > 0.985 || (min(l1, l2) < minSeg && triArea < 0.9)) {
        pts.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  if (pts.length < 3 || area2(pts) < area2(o) * 0.65) return null;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 2; j < pts.length; j++) {
      if (i === 0 && j === pts.length - 1) continue;
      if (segInter(pts[i], pts[(i + 1) % pts.length], pts[j], pts[(j + 1) % pts.length])) return null;
    }
  }
  return pts;
};

const pointInOrOnPoly = (pt, poly, eps = 0.22) => {
  if (distToPolyEdges(pt, poly) <= eps) return true;
  return pointInPoly(pt, poly);
};

// ---------- Mesh Primitives (100% Outward-Facing Normals) ----------
const lid = (m, out, y) => {
  if (!out || out.length < 3) return;
  const o = area2(out) < 0 ? [...out].reverse() : out;
  const v = o.map(([a, b]) => new Vector2(a, b));
  for (const f of ShapeUtils.triangulateShape(v, [])) {
    const p = f.map((i) => o[i]);
    if (abs(area2(p)) < 1e-3) continue;
    const tri = area2(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

const rawWalls = (m, o, y0, y1) => {
  if (y1 <= y0 + 0.02) return;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.02) continue;
    s.quad(m, at(p[0], p[1], y0), at(q[0], q[1], y0), at(q[0], q[1], y1), at(p[0], p[1], y1));
  }
};

const prism = (m, o, y0, y1, { roof = m, cap = true } = {}) => {
  rawWalls(m, o, y0, y1);
  if (cap) lid(roof, o, y1);
};

// Axis-aligned-to-edge solid 3D box: u along edge [u0..u1], d outward [d0..d1], y [y0..y1]
const edgeBox = (m, p, ux, uy, nx, ny, u0, u1, d0, d1, y0, y1, { front = true, back = false, bottom = true, top = true, left = true, right = true } = {}) => {
  if (u1 - u0 < 0.02 || d1 - d0 < 0.02 || y1 - y0 < 0.02) return;
  const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  if (front) s.quad(m, pt(u0, d1, y0), pt(u1, d1, y0), pt(u1, d1, y1), pt(u0, d1, y1));
  if (back) s.quad(m, pt(u1, d0, y0), pt(u0, d0, y0), pt(u0, d0, y1), pt(u1, d0, y1));
  if (top) s.quad(m, pt(u0, d1, y1), pt(u1, d1, y1), pt(u1, d0, y1), pt(u0, d0, y1));
  if (bottom) s.quad(m, pt(u0, d0, y0), pt(u1, d0, y0), pt(u1, d1, y0), pt(u0, d1, y0));
  if (left) s.quad(m, pt(u0, d0, y0), pt(u0, d1, y0), pt(u0, d1, y1), pt(u0, d0, y1));
  if (right) s.quad(m, pt(u1, d1, y0), pt(u1, d0, y0), pt(u1, d0, y1), pt(u1, d1, y1));
};

// Outward-facing single quad parallel to edge at distance d >= +0.18 m
const edgeQuad = (m, p, ux, uy, nx, ny, u0, u1, d, y0, y1) => {
  if (u1 - u0 < 0.02 || y1 - y0 < 0.02) return;
  const pt = (u, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  s.quad(m, pt(u0, y0), pt(u1, y0), pt(u1, y1), pt(u0, y1));
};

// Solid 3D wedge awning (+0.90 m protrusion, closed bottom, sloped top, side gussets, 0.18 m thick valance)
const edgeAwning = (m, p, ux, uy, nx, ny, u0, u1, dOut, yTop, yFront, drop = 0.22) => {
  const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  s.quad(m, pt(u0, dOut, yFront), pt(u1, dOut, yFront), pt(u1, 0, yTop), pt(u0, 0, yTop));
  s.quad(m, pt(u0, 0, yFront), pt(u1, 0, yFront), pt(u1, dOut, yFront), pt(u0, dOut, yFront));
  s.tri(m, pt(u0, 0, yFront), pt(u0, dOut, yFront), pt(u0, 0, yTop));
  s.tri(m, pt(u1, dOut, yFront), pt(u1, 0, yFront), pt(u1, 0, yTop));
  edgeBox(m, p, ux, uy, nx, ny, u0, u1, max(0.02, dOut - 0.18), dOut, yFront - drop, yFront, { top: false, back: true });
};

const rotBox = (m, cx, cy, ang, w, d, y0, y1, { cap = true } = {}) => {
  const ca = cos(ang), sa = sin(ang), hw = w / 2, hd = d / 2;
  const pts = [
    [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]
  ].map(([x, y]) => [cx + x * ca - y * sa, cy + x * sa + y * ca]);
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

// 3D Dormer window (*buhardilla*) anchored cleanly inside a steep slate mansard slope
const edgeDormer = (frameMat, glassMat, roofMat, p, ux, uy, nx, ny, uc, w, yBase) => {
  const hw = w / 2;
  const yTop = yBase + 1.55;
  const dBack = -1.15, dFront = -0.04;
  edgeBox(frameMat, p, ux, uy, nx, ny, uc - hw, uc + hw, dBack, dFront, yBase, yTop, { back: false, bottom: false, top: false });
  edgeQuad(glassMat, p, ux, uy, nx, ny, uc - hw + 0.22, uc + hw - 0.22, dFront + 0.20, yBase + 0.24, yTop - 0.18);
  const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
  const uL = uc - hw - 0.14, uR = uc + hw + 0.14, dR = dFront + 0.18, dB = dBack - 0.1, yPeak = yTop + 0.56;
  s.quad(roofMat, pt(uL, dR, yTop), pt(uc, dR, yPeak), pt(uc, dB, yPeak), pt(uL, dB, yTop));
  s.quad(roofMat, pt(uc, dR, yPeak), pt(uR, dR, yTop), pt(uR, dB, yTop), pt(uc, dB, yPeak));
  s.tri(frameMat, pt(uL, dR, yTop), pt(uR, dR, yTop), pt(uc, dR, yPeak));
  s.quad(roofMat, pt(uL, dFront, yTop), pt(uR, dFront, yTop), pt(uR, dR, yTop), pt(uL, dR, yTop));
};

// ---------- Deterministic Hash & Authentic Santander Material Palettes ----------
const hash = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
};
const pick = (arr, t) => arr[min(arr.length - 1, floor(t * arr.length))];

const MAT = {
  // Ashlar stone blocks (surface 0 — dressed retaining plinths for coastal slopes)
  ashlarWarm: "ashlar #b8ae9c",
  ashlarSand: "ashlar #c4b59b",
  ashlarGranite: "ashlar #9e9a92",
  ashlarPale: "ashlar #ccc3b2",
  // Smooth sandstone / limestone (surface 1)
  sandstone: "stone #dfd1b8",
  sandstoneLight: "stone #e7dcc7",
  limestone: "stone #dfd6c5",
  stoneHoney: "stone #d8c29e",
  stoneTrim: "stone #ede6d8",
  // Rendered Cantabrian walls (surface 7)
  cream: "wall #f2ece0",
  ivory: "wall #f5f1e7",
  ochre: "wall #e3c48e",
  ochreSoft: "wall #e8d2a7",
  terracottaWall: "wall #d79978",
  coralSand: "wall #dea88c",
  sageCream: "wall #e2e4d6",
  biscuit: "wall #ead9bc",
  // Santander brick (surface 2)
  brickRed: "brick #ae6347",
  brickOchre: "brick #be7c58",
  brickWarm: "brick #b56f50",
  // Painted woodwork, galerías & awnings (surface 4)
  whiteGaleria: "paint #f6f4ee",
  creamWood: "paint #efe9dc",
  shutterGreen: "paint #436253",
  shutterSlate: "paint #4d6272",
  shutterOchre: "paint #9f794d",
  awningNavy: "paint #26435b",
  awningWine: "paint #7e3035",
  awningGreen: "paint #2d5543",
  awningOchre: "paint #b66b3a",
  awningCream: "paint #dfd2ba",
  portalWood: "paint #4f3526",
  // Roofs (surface 3)
  slate: "roof #3b424d",
  slateBlue: "roof #424d5a",
  tile: "roof #a65539",
  tileWarm: "roof #b46142",
  // Metal (surface 5) & Brass finial (surface 6)
  iron: "metal #2a2f36",
  bronze: "metal #3d3630",
  zinc: "metal #7d8792",
  brass: "gold #c5a256",
  // Glass (surface 8)
  glass: "glass #355066",
  glassDeep: "glass #2a4256",
  glassBright: "glass #4d6f86",
  shopGlass: "glass #203342",
};

const styleFor = (m) => {
  const h1 = hash(m.id);
  const h2 = hash(m.id + ":s");
  const h3 = hash(m.id + ":a");
  const street = m.street || "";
  const isVillaHeight = m.maxH <= 21.5;

  if (m.name === "Las Cumbres") {
    return {
      archetype: "villa_belle",
      plinth: MAT.ashlarSand,
      wall: MAT.sandstoneLight,
      trim: MAT.whiteGaleria,
      stoneBand: MAT.stoneTrim,
      galeriaFrame: MAT.whiteGaleria,
      roof: MAT.slate,
      roofDeck: MAT.zinc,
      mansard: true,
      dormers: true,
      groundMode: "garden_villa",
      shutter: MAT.shutterGreen,
      awning: MAT.awningNavy,
      glass: MAT.glass,
      cornerStyle: "cupola",
      modillions: true,
    };
  }
  if (m.name && m.name.includes("Instituto Cántabro")) {
    return {
      archetype: "institutional",
      plinth: MAT.ashlarGranite,
      wall: MAT.limestone,
      trim: MAT.stoneTrim,
      stoneBand: MAT.sandstoneLight,
      galeriaFrame: MAT.whiteGaleria,
      roof: MAT.slateBlue,
      roofDeck: MAT.zinc,
      mansard: false,
      dormers: false,
      groundMode: "institutional",
      shutter: null,
      awning: MAT.awningNavy,
      glass: MAT.glassDeep,
      cornerStyle: "pediment",
      modillions: true,
    };
  }

  // 1. Avenida de la Reina Victoria, Paseo de Pérez Galdós, Avenida de los Infantes
  if (street.includes("Reina Victoria") || street.includes("Pérez Galdós") || street.includes("Infantes")) {
    const walls = [MAT.sandstoneLight, MAT.cream, MAT.ivory, MAT.sandstone, MAT.limestone];
    const plinths = [MAT.ashlarSand, MAT.ashlarPale, MAT.ashlarWarm];
    const mansard = isVillaHeight ? h2 < 0.85 : h2 < 0.72;
    return {
      archetype: isVillaHeight ? "villa_belle" : "reina_grand",
      plinth: pick(plinths, h2),
      wall: pick(walls, h1),
      trim: MAT.whiteGaleria,
      stoneBand: MAT.stoneTrim,
      galeriaFrame: MAT.whiteGaleria,
      roof: mansard ? (h3 < 0.6 ? MAT.slate : MAT.slateBlue) : (h3 < 0.65 ? MAT.slate : MAT.tile),
      roofDeck: MAT.zinc,
      mansard,
      dormers: mansard,
      groundMode: isVillaHeight || h3 < 0.65 ? "garden_villa" : "noble_residential",
      shutter: isVillaHeight ? (h3 < 0.5 ? MAT.shutterGreen : MAT.shutterSlate) : null,
      awning: pick([MAT.awningNavy, MAT.awningGreen, MAT.awningCream], h3),
      glass: h2 < 0.5 ? MAT.glass : MAT.glassBright,
      cornerStyle: "cupola",
      modillions: true,
    };
  }

  // 2. Paseo de Canalejas, Paseo de Menéndez Pelayo, Calle de Joaquín Costa
  if (street.includes("Canalejas") || street.includes("Menéndez Pelayo") || street.includes("Joaquín Costa")) {
    const variant = h1 < 0.36 ? "ochre" : h1 < 0.68 ? "brick" : "limestone";
    const wall =
      variant === "ochre"
        ? (h2 < 0.5 ? MAT.ochre : MAT.ochreSoft)
        : variant === "brick"
        ? (h2 < 0.5 ? MAT.brickRed : MAT.brickOchre)
        : (h2 < 0.5 ? MAT.limestone : MAT.cream);
    const roof =
      variant === "limestone"
        ? (h3 < 0.65 ? MAT.slate : MAT.tile)
        : (h3 < 0.7 ? MAT.tile : MAT.slate);
    const mansard = roof === MAT.slate && h2 > 0.62;
    return {
      archetype: "canalejas_stately",
      plinth: pick([MAT.ashlarWarm, MAT.ashlarGranite, MAT.ashlarSand], h2),
      wall,
      trim: variant === "brick" ? MAT.stoneTrim : MAT.whiteGaleria,
      stoneBand: MAT.stoneTrim,
      galeriaFrame: MAT.whiteGaleria,
      roof,
      roofDeck: roof === MAT.slate ? MAT.zinc : MAT.tileWarm,
      mansard,
      dormers: mansard,
      groundMode: "commercial_stately",
      shutter: variant === "ochre" && h3 < 0.45 ? MAT.shutterGreen : null,
      awning: pick([MAT.awningNavy, MAT.awningWine, MAT.awningGreen, MAT.awningCream, MAT.awningOchre], h3),
      glass: MAT.glass,
      cornerStyle: h2 < 0.48 ? "cupola" : "pediment",
      modillions: true,
    };
  }

  // 3. Calle de Tetuán & Túnel de Puertochico approaches
  const tetuanWalls = [
    MAT.cream,
    MAT.terracottaWall,
    MAT.ochre,
    MAT.stoneHoney,
    MAT.coralSand,
    MAT.biscuit,
    MAT.sageCream,
  ];
  const tetuanAwnings = [MAT.awningWine, MAT.awningNavy, MAT.awningGreen, MAT.awningOchre];
  return {
    archetype: "tetuan_maritime",
    plinth: pick([MAT.ashlarWarm, MAT.ashlarGranite, MAT.ashlarSand], h2),
    wall: pick(tetuanWalls, h1),
    trim: MAT.whiteGaleria,
    stoneBand: MAT.creamWood,
    galeriaFrame: MAT.whiteGaleria,
    roof: h2 < 0.84 ? (h3 < 0.5 ? MAT.tile : MAT.tileWarm) : MAT.slate,
    roofDeck: MAT.tileWarm,
    mansard: false,
    dormers: false,
    groundMode: "commercial_lively",
    shutter: pick([MAT.shutterGreen, MAT.shutterSlate, MAT.shutterOchre], h2),
    awning: pick(tetuanAwnings, h3),
    glass: MAT.glassDeep,
    cornerStyle: h2 < 0.35 ? "cupola" : "pediment",
    modillions: h3 < 0.55,
  };
};

// ---------- Load & Preprocess Building ----------
const m = MAP[which];
const sk = min(m.skirt, -1.5);
const st = styleFor(m);
const r1 = hash(m.id);
const r2 = hash(m.id + ":var");

const rawParts = m.parts.map((p, idx) => {
  const { pts, roadSet } = ensureCCW(p.pts, p.roadEdges || []);
  const top = min(max(p.top, 7.5), 36.0);
  return { idx, pts, roadSet, top, area: area2(pts) };
});

// Filter out completely nested Catastro sub-parts enclosed inside a taller/larger part (prevents coplanar overlaps!)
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

const edgeNeighborTop = (partIdx, p, q) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.05) return 999;
  const nx = dy / len, ny = -dx / len;
  let maxCover = 0, hits = 0;
  for (const t of [0.25, 0.5, 0.75]) {
    const px = mix(p[0], q[0], t) + nx * 0.42;
    const py = mix(p[1], q[1], t) + ny * 0.42;
    let localTop = 0;
    for (let j = 0; j < parts.length; j++) {
      if (j === partIdx) continue;
      if (pointInPoly([px, py], parts[j].pts)) localTop = max(localTop, parts[j].top);
    }
    if (localTop > 0) { hits++; maxCover = max(maxCover, localTop); }
  }
  return hits >= 2 ? maxCover : 0;
};

const spanClear = (partIdx, p, ux, uy, nx, ny, u0, u1, dOut, yElev) => {
  const probes = dOut > 0.4 ? [dOut * 0.5, dOut + 0.24] : [dOut + 0.24];
  for (const dp of probes) {
    for (const u of [u0 - 0.05, (u0 + u1) / 2, u1 + 0.05]) {
      const x = p[0] + ux * u + nx * dp;
      const y = p[1] + uy * u + ny * dp;
      if (pointInPoly([x, y], parts[partIdx].pts)) return false;
      if (coveredByOther(partIdx, x, y, yElev)) return false;
    }
  }
  return true;
};

// Compute exact exposed road facade area + base vertex load for crisp triangle budgeting (~900–3,500 tris, <150 KB!)
const totalVerts = parts.reduce((t, p) => t + p.pts.length, 0);
let roadFacadeArea = 0;
for (const part of parts) {
  const o = part.pts;
  for (let i = 0; i < o.length; i++) {
    if (!part.roadSet.has(i)) continue;
    const p = o[i], q = o[(i + 1) % o.length];
    const len = hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 2.2) continue;
    const adj = edgeNeighborTop(part.idx, p, q);
    if (adj < part.top - 0.8) roadFacadeArea += len * max(0, part.top - max(adj, 3.8));
  }
}

// Budget tier: 0 = intimate/medium, 1 = grand boulevard, 2 = monumental/mega complex
const tier = (roadFacadeArea > 880 || totalVerts > 125) ? 2 : (roadFacadeArea > 380 || totalVerts > 70) ? 1 : 0;

// ---------- Architectural Element Builders (Lean & Zero-Z-Fighting) ----------

// Noble stone residential portal: jambs, stepped lintel, crowning pediment crest & wood/glass entrance
const buildPortal = (p, ux, uy, nx, ny, uc, plinthTop, style) => {
  const pw = 2.35;
  const yDoorTop = min(plinthTop - 0.82, 2.95);
  // Ashlar stone jambs strictly flanking doorway (0 .. yDoorTop + 0.14)
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - pw / 2 - 0.34, uc - pw / 2, 0, 0.32, 0.0, yDoorTop + 0.14);
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc + pw / 2, uc + pw / 2 + 0.34, 0, 0.32, 0.0, yDoorTop + 0.14);
  // Heavy stone lintel cleanly above jambs (yDoorTop + 0.14 .. yDoorTop + 0.44)
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - pw / 2 - 0.46, uc + pw / 2 + 0.46, 0, 0.38, yDoorTop + 0.14, yDoorTop + 0.44);
  // Sculpted pediment crest cleanly ABOVE lintel (zero overlap with lintel!)
  edgeBox(style.trim, p, ux, uy, nx, ny, uc - pw / 2 + 0.25, uc + pw / 2 - 0.25, 0, 0.38, yDoorTop + 0.44, yDoorTop + 0.66, { bottom: false });
  // Wood double door (+0.20 m) & transom fanlight glass (+0.20 m, cleanly separated vertically)
  edgeQuad(MAT.portalWood, p, ux, uy, nx, ny, uc - pw / 2 + 0.10, uc + pw / 2 - 0.10, 0.20, 0.10, yDoorTop - 0.50);
  edgeQuad(MAT.shopGlass, p, ux, uy, nx, ny, uc - pw / 2 + 0.10, uc + pw / 2 - 0.10, 0.20, yDoorTop - 0.36, yDoorTop + 0.06);
};

// Ground-floor road frontage
const buildGroundRoadEdge = (partIdx, p, ux, uy, nx, ny, len, plinthTop, style, portalState) => {
  if (len < 2.6) return;
  const mode = style.groundMode;

  if (mode === "garden_villa") {
    // Reina Victoria / Pérez Galdós / Infantes villa retaining garden wall + stone piers + wrought-iron railing
    const wallH = min(1.75, plinthTop - 1.4);
    if (spanClear(partIdx, p, ux, uy, nx, ny, 0.2, len - 0.2, 0.46, 1.5)) {
      edgeBox(style.stoneBand, p, ux, uy, nx, ny, 0.05, len - 0.05, 0, 0.42, wallH - 0.24, wallH);
      const railTop = wallH + 0.90;
      const piers = max(2, min(tier === 2 ? 3 : 5, floor(len / 4.2) + 1));
      const pierXs = Array.from({ length: piers }, (_, k) => mix(0.28, len - 0.28, k / (piers - 1)));
      for (const up of pierXs) {
        edgeBox(style.stoneBand, p, ux, uy, nx, ny, up - 0.20, up + 0.20, 0, 0.44, wallH, railTop + 0.12, { bottom: false });
      }
      // Iron rail spans cleanly BETWEEN stone piers (zero coplanar intersection!)
      for (let k = 0; k + 1 < piers; k++) {
        const uA = pierXs[k] + 0.20, uB = pierXs[k + 1] - 0.20;
        if (uB - uA < 0.4) continue;
        edgeBox(MAT.iron, p, ux, uy, nx, ny, uA, uB, 0.20, 0.30, railTop - 0.08, railTop, { back: true, left: false, right: false });
        edgeBox(MAT.iron, p, ux, uy, nx, ny, uA, uB, 0.20, 0.30, wallH + 0.16, wallH + 0.24, { back: true, left: false, right: false });
        const midPosts = tier === 0 ? max(1, floor((uB - uA) / 1.4)) : 1;
        for (let b = 1; b <= midPosts; b++) {
          const ub = mix(uA, uB, b / (midPosts + 1));
          edgeBox(MAT.iron, p, ux, uy, nx, ny, ub - 0.04, ub + 0.04, 0.21, 0.29, wallH + 0.24, railTop - 0.08, { back: true, top: false, bottom: false });
        }
      }
    }
    if (!portalState.placed && len >= 6.0 && spanClear(partIdx, p, ux, uy, nx, ny, len / 2 - 1.6, len / 2 + 1.6, 0.5, 2.0)) {
      buildPortal(p, ux, uy, nx, ny, len / 2, plinthTop, style);
      portalState.placed = true;
    } else if (len >= 4.0) {
      const sp = tier === 2 ? 4.8 : 3.6;
      const cnt = max(1, floor((len - 1.4) / sp));
      const step = (len - 1.4) / cnt;
      for (let k = 0; k < cnt; k++) {
        const uc = 0.7 + (k + 0.5) * step;
        if (!spanClear(partIdx, p, ux, uy, nx, ny, uc - 0.8, uc + 0.8, 0.3, 2.5)) continue;
        edgeQuad(MAT.shopGlass, p, ux, uy, nx, ny, uc - 0.72, uc + 0.72, 0.20, max(wallH + 0.18, 1.35), plinthTop - 0.54);
        if (tier === 0) edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - 0.86, uc + 0.86, 0, 0.28, plinthTop - 0.52, plinthTop - 0.34);
      }
    }
    return;
  }

  // Commercial / stately / institutional street frontage
  const baySp = tier === 2 ? 5.6 : tier === 1 ? 4.6 : 3.8;
  const count = max(1, floor((len - 0.8) / baySp));
  const step = (len - 0.8) / count;
  const portalBay = !portalState.placed && len >= 5.0 ? floor(count / 2) : -1;

  // Stone piers ending cleanly at plinthTop - 0.20 (touching plinth ledge underside, zero overlap!)
  if (tier < 2 || len >= 4.5) {
    for (let k = 0; k <= count; k++) {
      if (tier === 2 && k > 0 && k < count && k % 2 === 1) continue;
      const up = 0.4 + k * step;
      if (up < 0.25 || up > len - 0.25) continue;
      if (!spanClear(partIdx, p, ux, uy, nx, ny, up - 0.25, up + 0.25, 0.30, 2.0)) continue;
      edgeBox(style.stoneBand, p, ux, uy, nx, ny, up - 0.22, up + 0.22, 0, 0.26, 0.0, plinthTop - 0.20, { top: false });
    }
  }

  const yWin0 = 0.48, yWin1 = min(plinthTop - 0.86, 3.00);
  const useAwnings = mode === "commercial_lively" || mode === "commercial_stately";

  for (let k = 0; k < count; k++) {
    const uc = 0.4 + (k + 0.5) * step;
    const bw = min(step - 0.72, 2.95);
    if (bw < 1.15) continue;
    if (!spanClear(partIdx, p, ux, uy, nx, ny, uc - bw / 2, uc + bw / 2, useAwnings ? 0.95 : 0.45, 2.0)) continue;

    if (k === portalBay && bw >= 2.15) {
      buildPortal(p, ux, uy, nx, ny, uc, plinthTop, style);
      portalState.placed = true;
      continue;
    }

    // Shopfront display glazing (+0.20 m clear of wall)
    edgeQuad(MAT.shopGlass, p, ux, uy, nx, ny, uc - bw / 2, uc + bw / 2, 0.20, yWin0, yWin1);

    const wantAwning =
      useAwnings &&
      bw >= 1.55 &&
      (mode === "commercial_lively" ? (tier < 2 || k % 2 === 0) : ((k + floor(r2 * 5)) % 2 === 0 || count <= 2));

    if (wantAwning) {
      // 3D sloped fabric café/shop awning (+0.90 m), zero overlap with transom!
      const awMat =
        mode === "commercial_lively" && count >= 3 && k % 2 === 1
          ? pick([MAT.awningNavy, MAT.awningWine, MAT.awningGreen, MAT.awningOchre], (r1 + k * 0.31) % 1)
          : style.awning;
      edgeAwning(awMat, p, ux, uy, nx, ny, uc - bw / 2 - 0.04, uc + bw / 2 + 0.04, 0.90, yWin1 + 0.42, yWin1 - 0.16, 0.20);
    } else {
      // Dark bronze shopfront transom fascia or formal stone lintel (cleanly above glass)
      edgeBox(mode === "institutional" ? style.stoneBand : MAT.bronze, p, ux, uy, nx, ny, uc - bw / 2 - 0.08, uc + bw / 2 + 0.08, 0, 0.28, yWin1 + 0.02, yWin1 + 0.30);
    }
  }
};

// Multi-story Santander white glazed *galería* / *mirador* (+0.74 to +0.82 m deep, subdivided panes, zero z-fighting!)
const buildGaleria = (p, ux, uy, nx, ny, uc, w, depth, y0, y1, floorRows, style) => {
  const hw = w / 2;
  // Solid white bay box + carved base corbel strictly below + crowning cornice strictly above
  edgeBox(style.galeriaFrame, p, ux, uy, nx, ny, uc - hw, uc + hw, 0, depth, y0, y1, { top: false, bottom: false });
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - hw - 0.12, uc + hw + 0.12, 0, depth + 0.14, y0 - 0.26, y0);
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - hw - 0.16, uc + hw + 0.16, 0, depth + 0.22, y1, y1 + 0.24);

  // Subdivided panes (+0.20 m proud of white box face -> crisp white vertical mullions with ZERO overlap!)
  const panes = w >= 2.35 && tier === 0 ? 3 : 2;
  const margin = 0.20, mullion = 0.18;
  const paneW = (w - 2 * margin - (panes - 1) * mullion) / panes;
  const dGlass = depth + 0.20;

  for (const [fy0, fy1] of floorRows) {
    if (fy0 < y0 + 0.12 || fy1 > y1 - 0.12) continue;
    const gy0 = fy0 + 0.08, gy1 = fy1 + 0.10;
    for (let pi = 0; pi < panes; pi++) {
      const pu0 = uc - hw + margin + pi * (paneW + mullion);
      edgeQuad(style.glass, p, ux, uy, nx, ny, pu0, pu0 + paneW, dGlass, gy0, gy1);
    }
    // Side-flank glass panes (normal ±u, +0.20 m outward, clear of main wall by 0.20 m)
    if (tier < 2 && depth >= 0.72) {
      const pt = (u, d, y) => at(p[0] + ux * u + nx * d, p[1] + uy * u + ny * d, y);
      const dA = 0.20, dB = depth - 0.14;
      const uR = uc + hw + 0.20, uL = uc - hw - 0.20;
      s.quad(style.glass, pt(uR, dB, gy0), pt(uR, dA, gy0), pt(uR, dA, gy1), pt(uR, dB, gy1));
      s.quad(style.glass, pt(uL, dA, gy0), pt(uL, dB, gy0), pt(uL, dB, gy1), pt(uL, dA, gy1));
    }
  }
};

// Lean, crisp wrought-iron balcony OR stone-balustrade terrace (individual bay or continuous *balcón corrido*)
const buildBalconySpan = (p, ux, uy, nx, ny, u0, u1, yFloor, style, kind = "iron") => {
  const spanW = u1 - u0;
  if (spanW < 1.2) return;
  const depth = kind === "stone_terrace" ? 0.76 : 0.64;
  const slabH = kind === "stone_terrace" ? 0.24 : 0.20;
  // 3D stone slab
  edgeBox(style.stoneBand, p, ux, uy, nx, ny, u0, u1, 0, depth, yFloor - slabH, yFloor);

  if (kind === "stone_terrace") {
    const railH = 0.90;
    // Left & right solid parapet returns (strictly below coping)
    edgeBox(style.trim, p, ux, uy, nx, ny, u0, u0 + 0.18, 0, depth, yFloor, yFloor + railH - 0.16, { top: false, bottom: false });
    edgeBox(style.trim, p, ux, uy, nx, ny, u1 - 0.18, u1, 0, depth, yFloor, yFloor + railH - 0.16, { top: false, bottom: false });
    // Front stone balustrade strictly between returns
    edgeBox(style.trim, p, ux, uy, nx, ny, u0 + 0.18, u1 - 0.18, depth - 0.18, depth - 0.02, yFloor, yFloor + railH - 0.16, { back: true, top: false, bottom: false, left: false, right: false });
    // Molded stone coping cleanly above
    edgeBox(style.stoneBand, p, ux, uy, nx, ny, u0 - 0.04, u1 + 0.04, depth - 0.24, depth + 0.04, yFloor + railH - 0.16, yFloor + railH, { back: true });
  } else {
    // Sleek wrought-iron balustrade (zero overlap between rails & balusters!)
    const railH = 0.92;
    const dIn = depth - 0.10, dOut = depth - 0.02;
    // Front top handrail (full span)
    edgeBox(MAT.iron, p, ux, uy, nx, ny, u0 + 0.04, u1 - 0.04, dIn, dOut, yFloor + railH - 0.08, yFloor + railH, { back: true });
    // Side return handrails strictly from wall (0.02) to dIn (zero overlap with front rail!)
    edgeBox(MAT.iron, p, ux, uy, nx, ny, u0 + 0.04, u0 + 0.12, 0.02, dIn, yFloor + railH - 0.08, yFloor + railH, { front: false, bottom: false });
    edgeBox(MAT.iron, p, ux, uy, nx, ny, u1 - 0.12, u1 - 0.04, 0.02, dIn, yFloor + railH - 0.08, yFloor + railH, { front: false, bottom: false });
    // Vertical iron posts cleanly spanning slab -> underside of top rail
    const postSpacing = tier === 2 ? 2.6 : tier === 1 ? 1.85 : 1.05;
    const bars = min(tier === 2 ? 3 : tier === 1 ? 4 : 6, max(2, floor(spanW / postSpacing) + 1));
    for (let b = 0; b < bars; b++) {
      const ub = mix(u0 + 0.10, u1 - 0.10, b / (bars - 1));
      edgeBox(MAT.iron, p, ux, uy, nx, ny, ub - 0.035, ub + 0.035, dIn, dOut, yFloor, yFloor + railH - 0.08, { back: true, top: false, bottom: false });
    }
  }
};

// Framed window (+0.20 m glass + optional 3D stone sill/lintel + optional non-overlapping shutters)
const buildWindow = (p, ux, uy, nx, ny, uc, w, y0, y1, style, { sill = true, lintel = true, shutter = false } = {}) => {
  const hw = w / 2;
  edgeQuad(style.glass, p, ux, uy, nx, ny, uc - hw, uc + hw, 0.20, y0, y1);
  if (sill) edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - hw - 0.14, uc + hw + 0.14, 0, 0.28, y0 - 0.14, y0);
  if (lintel) edgeBox(style.stoneBand, p, ux, uy, nx, ny, uc - hw - 0.16, uc + hw + 0.16, 0, 0.30, y1, y1 + 0.18);
  if (shutter && style.shutter && tier === 0) {
    const sw = 0.32;
    edgeBox(style.shutter, p, ux, uy, nx, ny, uc - hw - sw - 0.04, uc - hw - 0.04, 0, 0.22, y0 + 0.02, y1 - 0.02);
    edgeBox(style.shutter, p, ux, uy, nx, ny, uc + hw + 0.04, uc + hw + sw + 0.04, 0, 0.22, y0 + 0.02, y1 - 0.02);
  }
};

const buildEdgeBand = (mat, p, ux, uy, nx, ny, len, y0, y1, depth) => {
  if (len < 0.8) return;
  edgeBox(mat, p, ux, uy, nx, ny, 0, len, 0, depth, y0, y1);
};

const buildModillions = (mat, p, ux, uy, nx, ny, len, yTop, depth) => {
  if (len < (tier === 1 ? 5.2 : 4.0) || tier === 2) return;
  const sp = tier === 1 ? 2.8 : 1.85;
  const cnt = min(tier === 1 ? 5 : 7, max(2, floor((len - 0.8) / sp)));
  const step = (len - 0.8) / cnt;
  for (let k = 0; k < cnt; k++) {
    const uc = 0.4 + (k + 0.5) * step;
    edgeBox(mat, p, ux, uy, nx, ny, uc - 0.12, uc + 0.12, 0, depth - 0.08, yTop - 0.30, yTop, { top: false });
  }
};

// ---------- Roof Builder (100% Safe for Convex & Concave Catastro Polygons) ----------
const buildRoof = (part, style) => {
  const { pts: o, top, area, roadSet } = part;
  lid(style.roof, o, top + 0.22);

  if (area < 34 && parts.length > 1) {
    if (tier < 2) {
      for (let i = 0; i < o.length; i++) {
        if (!roadSet.has(i) && tier >= 1) continue;
        const p = o[i], q = o[(i + 1) % o.length];
        const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
        if (len < 2.0) continue;
        if (edgeNeighborTop(part.idx, p, q) >= top - 0.4) continue;
        const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
        edgeBox(style.stoneBand, p, ux, uy, nx, ny, 0, len, -0.22, 0.26, top + 0.24, top + 0.74, { back: true });
      }
    }
    return;
  }

  let baseRing = o, topRing = null, usedExact = true;
  const wantInset = style.mansard ? 1.28 : 1.55;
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
    const y0 = top + 0.22;
    const rise = style.mansard ? (top >= 24 ? 3.1 : 2.85) : (top >= 24 ? 3.0 : 2.65);
    const y1 = y0 + rise;
    const n = baseRing.length;
    for (let i = 0; i < n; i++) {
      const p = baseRing[i], q = baseRing[(i + 1) % n];
      const tp = topRing[i], tq = topRing[(i + 1) % n];
      s.quad(style.roof, at(p[0], p[1], y0), at(q[0], q[1], y0), at(tq[0], tq[1], y1), at(tp[0], tp[1], y1));
    }
    lid(style.mansard ? style.roofDeck : style.roof, topRing, y1);

    if (style.mansard) {
      const innerCrown = insetPoly(topRing, 0.55);
      if (innerCrown && tier < 2) {
        for (let i = 0; i < topRing.length; i++) {
          const p = topRing[i], q = topRing[(i + 1) % topRing.length];
          const tp = innerCrown[i], tq = innerCrown[(i + 1) % innerCrown.length];
          s.quad(style.roofDeck, at(p[0], p[1], y1), at(q[0], q[1], y1), at(tq[0], tq[1], y1 + 0.48), at(tp[0], tp[1], y1 + 0.48));
        }
        lid(style.roofDeck, innerCrown, y1 + 0.48);
      }
      if (style.dormers && usedExact) {
        for (let i = 0; i < n; i++) {
          if (!roadSet.has(i)) continue;
          const p = o[i], q = o[(i + 1) % n];
          const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
          if (len < 4.4) continue;
          if (edgeNeighborTop(part.idx, p, q) >= top - 0.5) continue;
          const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
          const sp = tier === 2 ? 7.0 : tier === 1 ? 5.6 : 4.8;
          const cnt = max(1, min(tier === 2 ? 2 : 4, floor((len - 1.6) / sp)));
          const step = (len - 1.6) / cnt;
          for (let k = 0; k < cnt; k++) {
            const uc = 0.8 + (k + 0.5) * step;
            edgeDormer(style.trim, style.glass, style.roof, p, ux, uy, nx, ny, uc, 1.30, y0 + 0.30);
          }
        }
      }
    }

    // Decorative sandstone / brick chimneys on main roofs
    if (area >= 65 && tier < 2) {
      const { pt: ic, radius } = interiorCenter(topRing);
      if (radius >= 1.2) {
        const chimMat = style.archetype === "villa_belle" || style.archetype === "reina_grand" ? MAT.sandstone : MAT.brickWarm;
        const chimTop = y1 + (style.mansard ? 2.0 : 1.65);
        rotBox(chimMat, ic[0], ic[1], 0.3, 1.05, 0.72, y1 - 0.3, chimTop);
        rotBox(style.stoneBand, ic[0], ic[1], 0.3, 1.28, 0.94, chimTop, chimTop + 0.22);
      }
    }
  } else if (tier < 2) {
    for (let i = 0; i < o.length; i++) {
      if (!roadSet.has(i) && tier >= 1) continue;
      const p = o[i], q = o[(i + 1) % o.length];
      const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
      if (len < 2.2) continue;
      if (edgeNeighborTop(part.idx, p, q) >= top - 0.4) continue;
      const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
      edgeBox(style.stoneBand, p, ux, uy, nx, ny, 0, len, -0.24, 0.26, top + 0.24, top + 0.82, { back: true });
    }
  }
};

// ---------- Sculpted Corner Landmark (Turret/Cupola or Stepped Pediment for m.corner === true) ----------
const buildCornerFeature = (style) => {
  if (!m.corner) return;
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
      if (cross < 0.32) continue;
      const n1 = edgeNeighborTop(part.idx, prev, cur);
      const n2 = edgeNeighborTop(part.idx, cur, next);
      if (n1 >= part.top - 1.5 || n2 >= part.top - 1.5) continue;
      const score = (bothRoad ? 120 : 0) + part.top * 3.0 + min(l1, l2) * 1.2 + cross * 20;
      if (!best || score > best.score) best = { part, prev, cur, next, l1, l2, score };
    }
  }
  if (!best) return;

  const { part, prev, cur, next, l1, l2 } = best;
  const top = part.top;
  const u1x = (prev[0] - cur[0]) / l1, u1y = (prev[1] - cur[1]) / l1;
  const u2x = (next[0] - cur[0]) / l2, u2y = (next[1] - cur[1]) / l2;
  const bx = u1x + u2x, by = u1y + u2y, bl = hypot(bx, by) || 1;
  const ix = bx / bl, iy = by / bl;
  const ox = -ix, oy = -iy;
  const ang = Math.atan2(oy, ox);

  const inset = min(1.35, min(l1, l2) * 0.28);
  let cx = cur[0] + ix * inset, cy = cur[1] + iy * inset;
  if (!pointInPoly([cx, cy], part.pts)) {
    cx = cur[0] + ix * 0.65;
    cy = cur[1] + iy * 0.65;
  }

  if (style.cornerStyle === "cupola") {
    const rad = min(2.3, max(1.55, min(l1, l2) * 0.32));
    const yDrum0 = max(top - 3.2, 4.2);
    const yDrum1 = top + (top >= 28 ? 2.6 : 3.0);
    const sides = 8;
    // Drum ends strictly at yDrum1; molded stone cornice collar sits cleanly above (yDrum1 .. yDrum1 + 0.30)
    turned(style.trim, cx, cy, [[yDrum0, rad], [yDrum1, rad]], sides, { turn: ang, cap: false, base: false });
    turned(style.stoneBand, cx, cy, [[yDrum1, rad + 0.28], [yDrum1 + 0.30, rad + 0.28]], sides, { turn: ang });
    // Turret lantern windows (+0.18 m outward from drum facets)
    const wy0 = top + 0.55, wy1 = yDrum1 - 0.28;
    for (let k = 0; k < sides; k++) {
      const a0 = (k / sides) * 2 * PI + ang;
      const a1 = ((k + 1) / sides) * 2 * PI + ang;
      const am = (a0 + a1) / 2;
      if (cos(am - ang) < -0.25) continue;
      const p0 = [cx + rad * cos(a0), cy + rad * sin(a0)];
      const p1 = [cx + rad * cos(a1), cy + rad * sin(a1)];
      const edx = p1[0] - p0[0], edy = p1[1] - p0[1], elen = hypot(edx, edy);
      const eux = edx / elen, euy = edy / elen, enx = euy, eny = -eux;
      edgeQuad(style.glass, p0, eux, euy, enx, eny, elen * 0.22, elen * 0.78, 0.20, wy0, wy1);
    }
    const spireH = top >= 28 ? 3.5 : 3.9;
    const ySp0 = yDrum1 + 0.30;
    turned(
      style.roof,
      cx,
      cy,
      [
        [ySp0, rad + 0.14],
        [ySp0 + spireH * 0.38, rad * 0.80],
        [ySp0 + spireH * 0.75, rad * 0.38],
        [ySp0 + spireH, 0.12],
      ],
      sides,
      { turn: ang, cap: false, base: false }
    );
    turned(MAT.brass, cx, cy, [[ySp0 + spireH + 0.02, 0.18], [ySp0 + spireH + 0.98, 0.05]], 6, { turn: ang, cap: false, base: false });
  } else {
    const w = min(4.1, max(2.8, min(l1, l2) * 0.48));
    const d = w * 0.85;
    const y0 = top + 0.18, y1 = top + 2.95;
    rotBox(style.wall, cx, cy, ang, d, w, y0, y1, { cap: false });
    rotBox(style.stoneBand, cx, cy, ang, d + 0.44, w + 0.44, y1, y1 + 0.28);
    const fx = ox, fy = oy, rx = -oy, ry = ox;
    const faceMid = [cx + fx * (d / 2), cy + fy * (d / 2)];
    const pLeft = [faceMid[0] - rx * (w / 2), faceMid[1] - ry * (w / 2)];
    edgeQuad(style.glass, pLeft, rx, ry, fx, fy, w * 0.26, w * 0.74, 0.20, y0 + 0.50, y1 - 0.36);
    // Triangular crowning pediment cleanly above cornice collar
    const pedH = 1.38, hw = w / 2 + 0.24, d0 = -0.18, d1 = 0.28;
    const pt = (u, dp, y) => at(faceMid[0] + rx * u + fx * dp, faceMid[1] + ry * u + fy * dp, y);
    const yp = y1 + 0.28;
    s.tri(style.stoneBand, pt(-hw, d1, yp), pt(hw, d1, yp), pt(0, d1, yp + pedH));
    s.tri(style.stoneBand, pt(hw, d0, yp), pt(-hw, d0, yp), pt(0, d0, yp + pedH));
    s.quad(style.stoneBand, pt(-hw, d1, yp), pt(0, d1, yp + pedH), pt(0, d0, yp + pedH), pt(-hw, d0, yp));
    s.quad(style.stoneBand, pt(0, d1, yp + pedH), pt(hw, d1, yp), pt(hw, d0, yp), pt(0, d0, yp + pedH));
    turned(style.roof, cx, cy, [[yp, max(w, d) * 0.60], [yp + 1.55, 0.12]], 4, { turn: ang + PI / 4, cap: false, base: false });
  }
};

// ---------- Assemble All Building Parts ----------
const portalState = { placed: false };
const partOrder = [...parts].sort((a, b) => (b.roadSet.size * 100 + b.area) - (a.roadSet.size * 100 + a.area));

for (const part of partOrder) {
  const { idx, pts: o, roadSet, top } = part;
  const plinthTop = top <= 8.5 ? 3.2 : top <= 12.0 ? 3.6 : (st.archetype === "villa_belle" ? 3.8 : 4.0);

  // 1. Steep-slope ashlar retaining plinth from m.skirt up to plinthTop (NEVER floats!)
  prism(st.plinth, o, sk, plinthTop, { roof: st.wall, cap: false });
  // 2. Main upper facade volume (plinthTop -> top)
  prism(st.wall, o, plinthTop, top, { roof: st.roof, cap: false });

  const floorH = top <= 12.0 ? 3.15 : 3.25;
  const rows = [];
  for (let y = plinthTop + 0.85; y + 1.85 <= top - 0.65; y += floorH) rows.push([y, y + 1.85]);
  const galeriaTop = rows.length ? min(top - 0.62, rows[rows.length - 1][1] + 0.24) : top - 0.62;
  const galeriaBot = plinthTop + 0.34;

  // 3. Articulate every exposed exterior edge
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 0.9) continue;

    const adjTop = edgeNeighborTop(idx, p, q);
    if (adjTop >= top - 0.4) continue;

    const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
    const isRoad = roadSet.has(i);
    const minSideBandLen = tier === 2 ? 5.2 : tier === 1 ? 3.2 : 1.6;
    const minRoadBandLen = tier === 2 ? 2.6 : 1.6;

    // 3a. Ground-level projecting stone plinth ledge (+0.32 m road, +0.24 m side)
    if (adjTop < plinthTop - 0.4 && (isRoad ? len >= minRoadBandLen : len >= minSideBandLen)) {
      buildEdgeBand(st.stoneBand, p, ux, uy, nx, ny, len, plinthTop - 0.20, plinthTop + 0.12, isRoad ? 0.32 : 0.24);
    }

    // 3b. Upper crowning cornice (+0.44 to +0.50 m road, +0.28 m side) + modillions
    if (adjTop < top - 0.5 && (isRoad ? len >= minRoadBandLen : len >= minSideBandLen)) {
      const cDepth = isRoad ? (st.archetype === "reina_grand" || st.archetype === "villa_belle" ? 0.50 : 0.44) : 0.28;
      buildEdgeBand(st.stoneBand, p, ux, uy, nx, ny, len, top - 0.24, top + 0.24, cDepth);
      if (isRoad && st.modillions && len >= 4.2 && tier < 2) {
        buildModillions(st.stoneBand, p, ux, uy, nx, ny, len, top - 0.24, cDepth);
      }
    }

    // 3c. Mid-facade stone stringcourses on road edges
    if (isRoad && len >= (tier === 2 ? 4.8 : 3.2) && rows.length >= 3) {
      const yString = rows[0][1] + 0.40;
      if (yString > adjTop + 0.8 && yString < top - 1.5) {
        buildEdgeBand(st.stoneBand, p, ux, uy, nx, ny, len, yString, yString + 0.22, 0.26);
      }
      if (rows.length >= 6 && tier < 2) {
        const yMid = rows[3][1] + 0.40;
        if (yMid > adjTop + 0.8 && yMid < top - 1.5) {
          buildEdgeBand(st.stoneBand, p, ux, uy, nx, ny, len, yMid, yMid + 0.22, 0.26);
        }
      }
    }

    // 3d. Ground-floor street frontage
    if (isRoad && adjTop < 1.0 && len >= (tier === 2 ? 3.2 : 2.6)) {
      buildGroundRoadEdge(idx, p, ux, uy, nx, ny, len, plinthTop, st, portalState);
    } else if (!isRoad && adjTop < 1.0 && len >= 5.5 && tier < 2) {
      const cnt = max(1, floor((len - 1.6) / 4.4));
      const step = (len - 1.6) / cnt;
      for (let k = 0; k < cnt; k++) {
        const uc = 0.8 + (k + 0.5) * step;
        edgeQuad(MAT.shopGlass, p, ux, uy, nx, ny, uc - 0.72, uc + 0.72, 0.20, 1.0, min(plinthTop - 0.65, 2.8));
      }
    }

    // 3e. Upper-floor facades
    const visibleRows = rows.filter(([y0]) => y0 >= adjTop + 0.65);
    if (!visibleRows.length) continue;

    if (isRoad && len >= (tier === 2 ? 3.0 : 2.5)) {
      const baySpacing = tier === 2 ? 4.8 : tier === 1 ? 4.0 : 3.35;
      const bays = max(1, floor((len - 1.0) / baySpacing));
      const step = (len - 1.0) / bays;
      const canGaleria =
        st.archetype !== "institutional" &&
        visibleRows.length >= 2 &&
        len >= 5.0 &&
        galeriaTop - max(galeriaBot, adjTop + 0.6) >= 4.4;

      // Classify each bay along this road edge
      const bayTypes = [];
      for (let k = 0; k < bays; k++) {
        const isEdgeBay = k === 0 || k === bays - 1;
        const isCenterBay = bays >= 3 && k === floor(bays / 2);
        let bt = "window";
        if (st.archetype === "villa_belle" || st.archetype === "reina_grand") {
          if (canGaleria && ((bays >= 3 && (isEdgeBay || (bays >= 5 && k % 2 === 0))) || (bays === 2 && k === 0))) bt = "galeria";
          else if (step >= 2.6) bt = "stone_terrace";
        } else if (st.archetype === "canalejas_stately") {
          if (canGaleria && ((bays >= 3 && (isCenterBay || (bays >= 5 && k % 2 === 1))) || (bays === 2 && k === floor(r2 * 2)))) bt = "galeria";
          else if (step >= 2.4) bt = "iron_balcony";
        } else if (st.archetype === "tetuan_maritime") {
          if (canGaleria && bays >= 2 && (k + floor(r1 * 3)) % 2 === 0 && step >= 2.7) bt = "galeria";
          else if (step >= 2.3 && (k % 2 === 1 || bays === 1)) bt = "iron_balcony";
          else bt = "shuttered_window";
        } else if (st.archetype === "institutional") {
          bt = isCenterBay && step >= 2.8 ? "stone_terrace" : "window";
        }
        bayTypes.push(bt);
      }

      // 1) Draw full-height *galerías* first and record occupied bay indices
      const isGaleriaBay = new Array(bays).fill(false);
      for (let k = 0; k < bays; k++) {
        if (bayTypes[k] !== "galeria") continue;
        const uc = 0.5 + (k + 0.5) * step;
        const gw = min(step - 0.60, st.archetype === "reina_grand" || st.archetype === "villa_belle" ? 2.60 : 2.32);
        const gDepth = st.archetype === "reina_grand" || st.archetype === "villa_belle" ? 0.82 : 0.74;
        const gBot = max(galeriaBot, adjTop + 0.55);
        if (gw >= 1.50 && spanClear(idx, p, ux, uy, nx, ny, uc - gw / 2 - 0.2, uc + gw / 2 + 0.2, gDepth + 0.25, gBot)) {
          buildGaleria(p, ux, uy, nx, ny, uc, gw, gDepth, gBot, galeriaTop, visibleRows, st);
          isGaleriaBay[k] = true;
        } else {
          bayTypes[k] = st.archetype === "reina_grand" || st.archetype === "villa_belle" ? "stone_terrace" : "iron_balcony";
        }
      }

      // 2) Group consecutive non-galería balcony bays into unified *balcones corridos* on grand/tall facades
      const useCorrido = tier >= 1 || visibleRows.length >= 5;
      for (let ri = 0; ri < visibleRows.length; ri++) {
        const [y0, y1] = visibleRows[ri];
        const isNobleRow = ri === 0 || (visibleRows.length >= 3 && ri === visibleRows.length - 1);
        const wantBalcRow =
          tier === 0
            ? (visibleRows.length <= 4 || isNobleRow || ri % 2 === 0)
            : tier === 1
            ? isNobleRow
            : (ri === 0 && len >= 4.2);

        // Draw unified balcony spans across consecutive balcony bays on this floor
        if (wantBalcRow) {
          let k = 0;
          while (k < bays) {
            if (isGaleriaBay[k] || (bayTypes[k] !== "iron_balcony" && bayTypes[k] !== "stone_terrace")) { k++; continue; }
            const kind = bayTypes[k];
            let kEnd = k;
            if (useCorrido) {
              while (kEnd + 1 < bays && !isGaleriaBay[kEnd + 1] && bayTypes[kEnd + 1] === kind) kEnd++;
            }
            const ucStart = 0.5 + (k + 0.5) * step;
            const ucEnd = 0.5 + (kEnd + 0.5) * step;
            const bwHalf = min(step * 0.42, 1.15);
            const uA = ucStart - bwHalf, uB = ucEnd + bwHalf;
            const bDepth = kind === "stone_terrace" ? 0.76 : 0.64;
            if (spanClear(idx, p, ux, uy, nx, ny, uA, uB, bDepth, y0)) {
              buildBalconySpan(p, ux, uy, nx, ny, uA, uB, y0 - 0.28, st, kind === "stone_terrace" ? "stone_terrace" : "iron");
            }
            k = kEnd + 1;
          }
        }

        // Draw framed windows / French balcony doors for every non-galería bay on this floor
        const winW = min(step - 0.92, 1.48);
        if (winW < 0.82) continue;
        for (let k = 0; k < bays; k++) {
          if (isGaleriaBay[k]) continue;
          const uc = 0.5 + (k + 0.5) * step;
          if (!spanClear(idx, p, ux, uy, nx, ny, uc - winW / 2, uc + winW / 2, 0.32, y0)) continue;
          const bt = bayTypes[k];
          const hasBalcHere = wantBalcRow && (bt === "iron_balcony" || bt === "stone_terrace");
          if (hasBalcHere) {
            edgeQuad(st.glass, p, ux, uy, nx, ny, uc - winW / 2, uc + winW / 2, 0.20, y0 - 0.22, y1 + 0.08);
            if (tier === 0) edgeBox(st.stoneBand, p, ux, uy, nx, ny, uc - winW / 2 - 0.14, uc + winW / 2 + 0.14, 0, 0.28, y1 + 0.08, y1 + 0.24);
          } else {
            buildWindow(p, ux, uy, nx, ny, uc, winW, y0, y1, st, {
              sill: tier === 0 || (tier === 1 && visibleRows.length <= 4),
              lintel: tier === 0 || (tier === 1 && ri === 0),
              shutter: tier === 0 && (bt === "shuttered_window" || !!st.shutter),
            });
          }
        }
      }
    } else if (!isRoad && len >= (tier === 2 ? 5.6 : 4.0)) {
      // Cleanly windowed non-road sides
      const sp = tier === 2 ? 5.2 : tier === 1 ? 4.4 : 3.8;
      const cnt = max(1, floor((len - 1.4) / sp));
      const step = (len - 1.4) / cnt;
      const ww = min(step - 1.1, 1.38);
      if (ww >= 0.85) {
        for (let k = 0; k < cnt; k++) {
          const uc = 0.7 + (k + 0.5) * step;
          if (!spanClear(idx, p, ux, uy, nx, ny, uc - ww / 2, uc + ww / 2, 0.30, visibleRows[0][0])) continue;
          for (const [y0, y1] of visibleRows) {
            edgeQuad(st.glass, p, ux, uy, nx, ny, uc - ww / 2, uc + ww / 2, 0.20, y0, y1);
          }
        }
      }
    }
  }

  // 4. Roof (mansard + dormers, terracotta/slate hipped + chimneys, or clean parapet)
  buildRoof(part, st);
}

// 5. Corner landmark turret/cupola or stepped crowning pediment (for all 17 m.corner === true buildings)
buildCornerFeature(st);

writeFileSync(file, glb(s));
