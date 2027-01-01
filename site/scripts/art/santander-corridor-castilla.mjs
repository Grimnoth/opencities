// 50 ultra-detailed road-facing 3D buildings for Santander's southern port & railway vehicle corridor:
//   Calle de Castilla (24), Calle del Marqués de la Hermida (16), Calle de Cádiz (5),
//   Calle de Antonio López (4), and Calle de Calderón de la Barca (1).
// CLI:
//   node site/scripts/art/santander-corridor-castilla.mjs <key> <out.glb>
//
// Zero-z-fighting architectural standards (OpenCities 0.10 m decimeter quantization):
// - Every glass quad sits >= +0.18 m outward from its backing wall/gallery surface.
// - Every cornice, stringcourse, balcony slab, awning, gallery, and pier is a closed 3D solid
//   (>= +0.26 m to +0.96 m) with right-hand-rule outward normals and top/bottom return faces.
// - Sibling-part occlusion culling prevents buried windows or z-fighting along internal Catastro seams.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil, exp } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-corridor-castilla.json", import.meta.url), "utf8"));
const [, , which, outFile] = process.argv;

if (!which || !MAP[which] || !outFile) {
  console.error("Usage: node site/scripts/art/santander-corridor-castilla.mjs <key> <out.glb>");
  process.exit(1);
}

// ---------- Coordinate & polygon helpers ----------
// Meters: east (+X), up (+Y), south (+Z = -north).
const at = (e, n, y) => [e, y, -n];

const signedArea = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    a += x0 * y1 - x1 * y0;
  }
  return a / 2;
};

const polyCentroid = (o) => {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < o.length; i++) {
    const [x0, y0] = o[i], [x1, y1] = o[(i + 1) % o.length];
    const cr = x0 * y1 - x1 * y0;
    a += cr;
    cx += (x0 + x1) * cr;
    cy += (y0 + y1) * cr;
  }
  if (abs(a) < 1e-6) {
    return [o.reduce((t, p) => t + p[0], 0) / o.length, o.reduce((t, p) => t + p[1], 0) / o.length];
  }
  return [cx / (3 * a), cy / (3 * a)];
};

const bboxOf = (o) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of o) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return [x0, y0, x1, y1];
};

const pip = (px, py, pts, bb) => {
  if (bb && (px < bb[0] || px > bb[2] || py < bb[1] || py > bb[3])) return false;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (((yi > py) !== (yj > py)) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

// A polygon is strictly star-shaped about c iff every edge turns CCW around c;
// scaling toward c is then mathematically guaranteed non-self-intersecting and strictly interior.
const isStarShaped = (o, c) => {
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const cr = (p[0] - c[0]) * (q[1] - c[1]) - (p[1] - c[1]) * (q[0] - c[0]);
    if (cr <= 1e-3) return false;
  }
  return true;
};

const shrinkTo = (o, c, f) => o.map(([x, y]) => [mix(c[0], x, f), mix(c[1], y, f)]);

// Deterministic FNV-1a hash in [0, 1) with optional salt
const hash = (str, salt = "") => {
  let h = 2166136261;
  const s = salt ? `${str}#${salt}` : str;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

const pick = (arr, t) => arr[min(arr.length - 1, floor(t * arr.length))];

// Smooth monotonic height clamp in [8.0, 38.0] preserving stepped Catastro heights above 32 m
const clampTop = (t) => {
  if (t < 8.0) return 8.0;
  if (t <= 32.0) return t;
  return +(32.0 + 6.0 * (1 - exp(-(t - 32.0) / 10.0))).toFixed(2);
};

// Normalize polygon to CCW, preserving roadEdges indices cleanly
function normalizePart(part) {
  let pts = part.pts.map(([x, y]) => [+x, +y]);
  let roadSet = new Set(part.roadEdges || []);
  const n = pts.length;
  if (signedArea(pts) < 0) {
    // Reversing pts maps original edge (i -> (i+1)%n) to reversed edge (n-2-i -> n-1-i) mod n
    const remapped = new Set();
    for (const ri of roadSet) remapped.add((n - 2 - ri + n) % n);
    pts = [...pts].reverse();
    roadSet = remapped;
  }
  const cleanPts = [];
  const cleanRoad = new Set();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (hypot(b[0] - a[0], b[1] - a[1]) < 0.02) continue;
    if (roadSet.has(i)) cleanRoad.add(cleanPts.length);
    cleanPts.push(a);
  }
  const o = cleanPts.length >= 3 ? cleanPts : pts;
  const c = polyCentroid(o);
  const bb = bboxOf(o);
  const top = clampTop(part.top);
  const bot = max(0, part.bot || 0);
  const area = abs(signedArea(o));
  const star = area > 12 && isStarShaped(o, c);
  return { o, top, bot, roadSet: cleanRoad, centroid: c, bb, area, star };
}

// ---------- Right-hand-rule verified 3D primitives ----------
const lid = (s, mat, o, y) => {
  const vecs = o.map(([a, b]) => new Vector2(a, b));
  for (const f of ShapeUtils.triangulateShape(vecs, [])) {
    const tri = f.map((i) => o[i]);
    const ordered = signedArea(tri) < 0 ? [...tri].reverse() : tri;
    s.tri(mat, ...ordered.map(([a, b]) => at(a, b, y)));
  }
};

const rawWalls = (s, mat, o, y0, y1) => {
  if (y1 - y0 < 0.05) return;
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) < 0.02) continue;
    s.quad(mat, at(p[0], p[1], y0), at(q[0], q[1], y0), at(q[0], q[1], y1), at(p[0], p[1], y1));
  }
};

// Closed 3D box extruded outward along edge p -> q from normal distance d0 to d1 (d1 > d0).
const edgeBox = (s, mat, p, q, y0, y1, d0, d1, { back = false, ends = true, top = true, bot = true } = {}) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.04 || y1 - y0 < 0.03 || d1 <= d0) return;
  const nx = dy / len, ny = -dx / len;
  const a0 = [p[0] + nx * d0, p[1] + ny * d0];
  const b0 = [q[0] + nx * d0, q[1] + ny * d0];
  const a1 = [p[0] + nx * d1, p[1] + ny * d1];
  const b1 = [q[0] + nx * d1, q[1] + ny * d1];
  // Front (+n)
  s.quad(mat, at(a1[0], a1[1], y0), at(b1[0], b1[1], y0), at(b1[0], b1[1], y1), at(a1[0], a1[1], y1));
  // Back (-n)
  if (back) s.quad(mat, at(b0[0], b0[1], y0), at(a0[0], a0[1], y0), at(a0[0], a0[1], y1), at(b0[0], b0[1], y1));
  // Top (+Y)
  if (top) s.quad(mat, at(a1[0], a1[1], y1), at(b1[0], b1[1], y1), at(b0[0], b0[1], y1), at(a0[0], a0[1], y1));
  // Bottom (-Y)
  if (bot) s.quad(mat, at(a0[0], a0[1], y0), at(b0[0], b0[1], y0), at(b1[0], b1[1], y0), at(a1[0], a1[1], y0));
  // Ends (-u and +u)
  if (ends) {
    s.quad(mat, at(a0[0], a0[1], y0), at(a1[0], a1[1], y0), at(a1[0], a1[1], y1), at(a0[0], a0[1], y1));
    s.quad(mat, at(b1[0], b1[1], y0), at(b0[0], b0[1], y0), at(b0[0], b0[1], y1), at(b1[0], b1[1], y1));
  }
};

// Sloped 3D commercial awning wedge projecting outward from wall (0 -> d1)
const edgeAwning = (s, matTop, matUnder, p, q, yBackTop, yFrontBot, yFrontTop, d1) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.25) return;
  const nx = dy / len, ny = -dx / len;
  const a0 = p, b0 = q;
  const a1 = [p[0] + nx * d1, p[1] + ny * d1];
  const b1 = [q[0] + nx * d1, q[1] + ny * d1];
  // Sloped top canopy
  s.quad(matTop, at(a1[0], a1[1], yFrontTop), at(b1[0], b1[1], yFrontTop), at(b0[0], b0[1], yBackTop), at(a0[0], a0[1], yBackTop));
  // Front vertical valance
  s.quad(matTop, at(a1[0], a1[1], yFrontBot), at(b1[0], b1[1], yFrontBot), at(b1[0], b1[1], yFrontTop), at(a1[0], a1[1], yFrontTop));
  // Dark underside soffit
  s.quad(matUnder, at(a0[0], a0[1], yFrontBot), at(b0[0], b0[1], yFrontBot), at(b1[0], b1[1], yFrontBot), at(a1[0], a1[1], yFrontBot));
  // Left & right side cheeks
  s.quad(matTop, at(a0[0], a0[1], yFrontBot), at(a1[0], a1[1], yFrontBot), at(a1[0], a1[1], yFrontTop), at(a0[0], a0[1], yBackTop));
  s.quad(matTop, at(b1[0], b1[1], yFrontBot), at(b0[0], b0[1], yFrontBot), at(b0[0], b0[1], yBackTop), at(b1[0], b1[1], yFrontTop));
};

// Glass quad strictly >= +0.18 m outward from its backing wall/gallery surface
const edgeGlass = (s, mat, p, q, y0, y1, d = 0.18) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
  if (len < 0.08 || y1 - y0 < 0.08) return;
  const nx = (dy / len) * d, ny = (-dx / len) * d;
  s.quad(
    mat,
    at(p[0] + nx, p[1] + ny, y0),
    at(q[0] + nx, q[1] + ny, y0),
    at(q[0] + nx, q[1] + ny, y1),
    at(p[0] + nx, p[1] + ny, y1)
  );
};

// Sub-segment [t0, t1] along edge p -> q (in meters from p)
const subEdge = (p, ux, uy, m0, m1) => [
  [p[0] + ux * m0, p[1] + uy * m0],
  [p[0] + ux * m1, p[1] + uy * m1]
];

const hipRoof = (s, mat, o, c, y0, y1, inset = 0.52) => {
  const top = shrinkTo(o, c, inset);
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const tp = top[i], tq = top[(i + 1) % top.length];
    s.quad(mat, at(p[0], p[1], y0), at(q[0], q[1], y0), at(tq[0], tq[1], y1), at(tp[0], tp[1], y1));
  }
  lid(s, mat, top, y1);
};

// Local axis-aligned box rotated by angle (radians) in horizontal plane
const rotBox = (s, mat, cx, cy, w, d, y0, y1, ang = 0, { roof = mat } = {}) => {
  const ca = cos(ang), sa = sin(ang), hw = w / 2, hd = d / 2;
  const pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [cx + u * ca - v * sa, cy + u * sa + v * ca]);
  rawWalls(s, mat, pts, y0, y1);
  lid(s, roof, pts, y1);
};

// Chimney stack with overhanging stone/metal cap
const addChimney = (s, bodyMat, capMat, cx, cy, y0, h = 1.85, w = 0.92, ang = 0) => {
  rotBox(s, bodyMat, cx, cy, w, w * 0.78, y0, y0 + h, ang);
  rotBox(s, capMat, cx, cy, w + 0.24, w * 0.78 + 0.24, y0 + h, y0 + h + 0.22, ang);
};

// Polygonal cylinder / turret with base & cap
const turned = (s, mat, e, n, profile, sides = 8, { turn = 0, cap = true, base = false } = {}) =>
  s.skin(
    mat,
    profile.map(([y, r]) =>
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * 2 * PI + turn, q = max(r, 0.04);
        return at(e + q * cos(a), n + q * sin(a), y);
      })
    ),
    { cap, base }
  );

// ---------- Authentic Santander Castilla-Hermida Material Palettes ----------
const M = {
  // Ashlar / granite / stone plinths
  graniteWarm: "ashlar #a8a092",
  graniteDark: "ashlar #969084",
  granitePale: "ashlar #b8b0a1",
  sandPlinth: "stone #b3a795",

  // Santander face brick
  brickRed: "brick #a95e47",
  brickOchre: "brick #b87654",
  brickClinker: "brick #965240",
  brickTerra: "brick #b46a4e",
  brickGold: "brick #c28862",

  // Walls, stone & concrete
  white: "wall #f5f3ed",
  cream: "wall #f0eadc",
  biscuit: "wall #e8dec8",
  ochreWall: "wall #e2cea9",
  limestone: "stone #dfd5c2",
  sandstone: "stone #d5c3a7",
  paleStone: "stone #dcd6ca",
  concreteWhite: "concrete #f3efe7",
  concreteWarm: "concrete #e7e1d6",
  coping: "concrete #cfc9be",

  // Glazing
  shopGlass: "glass #243a4b",
  winGlass: "glass #355066",
  marineGlass: "glass #2c4b64",
  skyGlass: "glass #4d7088",

  // Metalwork & portals
  anthracite: "metal #2a3038",
  charcoal: "metal #3b434d",
  navyIron: "metal #24394d",
  bronze: "metal #54463b",
  zinc: "metal #6e7781",
  woodDoor: "paint #5c402f",

  // Commercial awnings
  awnNavy: "paint #274157",
  awnGreen: "paint #2e4d3e",
  awnBurgundy: "paint #6e3438",
  awnOchre: "paint #9e7b4e",
  awnSlate: "paint #49525c",

  // Roofs
  slate: "roof #414852",
  slateLight: "roof #505863",
  tile: "roof #a4593d",
  tileDark: "roof #924d36",
  flatRoof: "roof #6d6a64"
};

const AWNINGS = [M.awnNavy, M.awnGreen, M.awnBurgundy, M.awnOchre, M.awnSlate];

// ---------- Archetype & Palette Selector ----------
function selectStyle(m) {
  const r0 = hash(m.id, "arch");
  const r1 = hash(m.id, "pal");
  const r2 = hash(m.id, "det");
  const r3 = hash(m.id, "roof");
  const name = m.name || "";
  const street = m.street || "";

  // 6 named Santander landmarks get bespoke curated palettes & architectural heroes
  if (name.includes("Gumersindo Puente")) {
    return {
      hero: "gumersindo",
      archetype: "rationalist",
      wall: M.brickRed,
      plinth: M.graniteWarm,
      trim: M.concreteWhite,
      frame: M.concreteWhite,
      metal: M.anthracite,
      glass: M.marineGlass,
      shopGlass: M.shopGlass,
      roof: M.flatRoof,
      awning: M.awnNavy,
      floorH: 3.1,
      gfH: 4.3,
      hasAtico: true,
      hasPergola: true,
      hipCap: false
    };
  }
  if (name.includes("Consejería de Sanidad")) {
    return {
      hero: "sanidad",
      archetype: "institutional",
      wall: M.paleStone,
      plinth: M.granitePale,
      trim: M.concreteWhite,
      frame: M.concreteWarm,
      metal: M.bronze,
      glass: M.marineGlass,
      shopGlass: M.marineGlass,
      roof: M.flatRoof,
      awning: M.awnSlate,
      floorH: 3.3,
      gfH: 4.4,
      hasAtico: true,
      hasPergola: false,
      hipCap: false
    };
  }
  if (name.includes("Parroquia de San Miguel")) {
    return {
      hero: "parroquia",
      archetype: "parish",
      wall: M.limestone,
      accentWall: M.brickRed,
      plinth: M.graniteWarm,
      trim: M.concreteWhite,
      frame: M.sandstone,
      metal: M.bronze,
      glass: M.winGlass,
      shopGlass: M.winGlass,
      roof: M.tile,
      awning: M.awnBurgundy,
      floorH: 3.4,
      gfH: 4.2,
      hasAtico: false,
      hasPergola: false,
      hipCap: true
    };
  }
  if (name.includes("Cuartel de Renfe")) {
    return {
      hero: "cuartel_renfe",
      archetype: "ensanche",
      wall: M.brickClinker,
      plinth: M.graniteDark,
      trim: M.sandstone,
      frame: M.cream,
      metal: M.anthracite,
      glass: M.winGlass,
      shopGlass: M.shopGlass,
      roof: M.tileDark,
      awning: M.awnBurgundy,
      floorH: 3.2,
      gfH: 4.1,
      hasAtico: false,
      hasPergola: false,
      hipCap: true
    };
  }
  if (name.includes("Centro Cívico La Marga")) {
    return {
      hero: "centro_civico",
      archetype: "civic",
      wall: M.brickTerra,
      plinth: M.graniteDark,
      trim: M.concreteWhite,
      frame: M.concreteWhite,
      metal: M.charcoal,
      glass: M.skyGlass,
      shopGlass: M.skyGlass,
      roof: M.flatRoof,
      awning: M.awnSlate,
      floorH: 3.4,
      gfH: 4.5,
      hasAtico: false,
      hasPergola: false,
      hipCap: false
    };
  }
  if (name.includes("Hotel Náutico")) {
    return {
      hero: "hotel_nautico",
      archetype: "maritime",
      wall: M.white,
      plinth: M.granitePale,
      trim: M.concreteWhite,
      frame: M.white,
      metal: M.navyIron,
      glass: M.marineGlass,
      shopGlass: M.shopGlass,
      roof: M.flatRoof,
      awning: M.awnNavy,
      floorH: 3.15,
      gfH: 4.3,
      hasAtico: true,
      hasPergola: true,
      hipCap: false
    };
  }

  // Corridor sub-zone archetypes
  let archetype = "rationalist";
  if (street.includes("Marqués de la Hermida")) {
    archetype = r0 < 0.72 ? "maritime" : "rationalist";
  } else if (street.includes("Cádiz") || street.includes("Calderón") || street.includes("Antonio López")) {
    archetype = r0 < 0.72 ? "ensanche" : (r0 < 0.88 ? "maritime" : "rationalist");
  } else {
    // Calle de Castilla: predominantly iconic 1950s-70s brick-and-cream-stone maritime rationalist
    archetype = r0 < 0.68 ? "rationalist" : (r0 < 0.88 ? "maritime" : "ensanche");
  }

  if (archetype === "rationalist") {
    const palettes = [
      { wall: M.brickRed, plinth: M.graniteWarm, trim: M.concreteWhite, frame: M.concreteWhite, metal: M.anthracite, glass: M.winGlass },
      { wall: M.brickOchre, plinth: M.sandPlinth, trim: M.concreteWhite, frame: M.cream, metal: M.anthracite, glass: M.marineGlass },
      { wall: M.brickTerra, plinth: M.graniteDark, trim: M.concreteWarm, frame: M.concreteWhite, metal: M.charcoal, glass: M.winGlass },
      { wall: M.brickGold, plinth: M.granitePale, trim: M.concreteWhite, frame: M.white, metal: M.navyIron, glass: M.marineGlass },
      { wall: M.brickClinker, plinth: M.graniteWarm, trim: M.limestone, frame: M.cream, metal: M.anthracite, glass: M.winGlass }
    ];
    const p = pick(palettes, r1);
    return {
      hero: null,
      archetype,
      ...p,
      shopGlass: M.shopGlass,
      roof: r3 < 0.7 ? M.flatRoof : M.tile,
      awning: pick(AWNINGS, r2),
      floorH: 3.05 + (r2 < 0.5 ? 0 : 0.15),
      gfH: 4.2,
      hasAtico: true,
      hasPergola: r2 > 0.35,
      hipCap: false,
      terraceEvery: r2 > 0.45 ? 1 : 2
    };
  }

  if (archetype === "maritime") {
    const palettes = [
      { wall: M.white, plinth: M.granitePale, trim: M.concreteWhite, frame: M.white, metal: M.navyIron, glass: M.marineGlass },
      { wall: M.cream, plinth: M.graniteWarm, trim: M.white, frame: M.white, metal: M.anthracite, glass: M.marineGlass },
      { wall: M.paleStone, plinth: M.graniteDark, trim: M.concreteWhite, frame: M.white, metal: M.navyIron, glass: M.skyGlass },
      { wall: M.biscuit, plinth: M.sandPlinth, trim: M.concreteWhite, frame: M.white, metal: M.charcoal, glass: M.marineGlass }
    ];
    const p = pick(palettes, r1);
    return {
      hero: null,
      archetype,
      ...p,
      shopGlass: M.shopGlass,
      roof: r3 < 0.65 ? M.flatRoof : M.slate,
      awning: pick([M.awnNavy, M.awnSlate, M.awnGreen, M.awnOchre], r2),
      floorH: 3.1,
      gfH: 4.2,
      hasAtico: true,
      hasPergola: r2 > 0.4,
      hipCap: r3 >= 0.75
    };
  }

  // Classic Ensanche (Calle Cádiz, Calderón de la Barca, Antonio López, select Castilla)
  const palettes = [
    { wall: M.limestone, plinth: M.graniteWarm, trim: M.cream, frame: M.white, metal: M.anthracite, glass: M.winGlass },
    { wall: M.cream, plinth: M.sandPlinth, trim: M.concreteWhite, frame: M.white, metal: M.bronze, glass: M.winGlass },
    { wall: M.ochreWall, plinth: M.graniteWarm, trim: M.cream, frame: M.white, metal: M.anthracite, glass: M.winGlass },
    { wall: M.sandstone, plinth: M.graniteDark, trim: M.concreteWhite, frame: M.cream, metal: M.anthracite, glass: M.marineGlass }
  ];
  const p = pick(palettes, r1);
  return {
    hero: null,
    archetype: "ensanche",
    ...p,
    shopGlass: M.shopGlass,
    roof: r3 < 0.55 ? M.tile : M.slate,
    awning: pick([M.awnBurgundy, M.awnNavy, M.awnGreen, M.awnOchre], r2),
    floorH: 3.15,
    gfH: 4.2,
    hasAtico: false,
    hasPergola: false,
    hipCap: true
  };
}

// ---------- Occlusion & Context Builder ----------
function makeContext(m) {
  const parts = m.parts.map(normalizePart);
  const totalVerts = parts.reduce((t, p) => t + p.o.length, 0);
  const totalRoadEdges = parts.reduce((t, p) => t + p.roadSet.size, 0);
  let roadArea = 0;
  for (const p of parts) {
    for (const ri of p.roadSet) {
      const a = p.o[ri], b = p.o[(ri + 1) % p.o.length];
      roadArea += hypot(b[0] - a[0], b[1] - a[1]) * p.top;
    }
  }
  // Complexity tier keeps mega-blocks & tall multi-front blocks crisp (< 150 KB, ~800–3,500 tris)
  const tier = parts.length >= 12 || totalVerts >= 140 || roadArea >= 2500 ? 2
    : (parts.length >= 6 || totalVerts >= 75 || roadArea >= 1400 ? 1 : 0);

  // Max height of any sibling part occupying world point (x, y)
  const occAt = (skipIdx, x, y) => {
    let h = 0;
    for (let j = 0; j < parts.length; j++) {
      if (j === skipIdx) continue;
      const sp = parts[j];
      if (sp.top > h && pip(x, y, sp.o, sp.bb)) h = sp.top;
    }
    return h;
  };

  // Sample 3 points at +0.25 m and +0.75 m outside edge p -> q to catch sibling walls, parapets & balconies
  const edgeOcc = (partIdx, p, q) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 0.05) return { minOcc: 999, midOcc: 999, maxOcc: 999 };
    const ux = dy / len, uy = -dx / len;
    const probe = (t) => max(
      occAt(partIdx, mix(p[0], q[0], t) + ux * 0.25, mix(p[1], q[1], t) + uy * 0.25),
      occAt(partIdx, mix(p[0], q[0], t) + ux * 0.75, mix(p[1], q[1], t) + uy * 0.75)
    );
    const h1 = probe(0.25), h2 = probe(0.50), h3 = probe(0.75);
    return { minOcc: min(h1, h2, h3), midOcc: h2, maxOcc: max(h1, h2, h3) };
  };

  return { m, sk: m.skirt, parts, totalVerts, totalRoadEdges, tier, occAt, edgeOcc };
}

// ---------- Ground Floor Commercial Avenue Frontage (skirt -> gfH) ----------
function buildGroundCommercial(s, ctx, partIdx, part, st) {
  const { o, top, roadSet } = part;
  const gfH = min(st.gfH, top - 1.2);
  if (gfH < 3.0) return;

  for (const ei of roadSet) {
    const p = o[ei], q = o[(ei + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 2.2) continue;
    const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
    const { minOcc } = ctx.edgeOcc(partIdx, p, q);
    if (minOcc >= gfH - 0.5) continue; // ground floor is occluded behind a front sibling volume

    // Entablature / ground-floor cornice slab separating commercial base from residences
    edgeBox(s, st.trim, p, q, gfH - 0.20, gfH + 0.22, 0.0, 0.36);

    // Special hero ground floors
    if (st.hero === "parroquia") {
      // Parish church ashlar plinth + monumental entrance portico + lancet flanking bays
      const bayCount = max(1, floor((len - 1.0) / 4.4));
      const step = (len - 0.8) / bayCount;
      const portalIdx = floor(bayCount / 2);
      for (let k = 0; k < bayCount; k++) {
        const c = 0.4 + (k + 0.5) * step;
        const gx = p[0] + ux * c + nx * 0.55, gy = p[1] + uy * c + ny * 0.55;
        if (ctx.occAt(partIdx, gx, gy) > 1.0) continue;
        if (k === portalIdx && len >= 6.0) {
          const pw = min(3.4, step - 0.8);
          const [d0, d1] = subEdge(p, ux, uy, c - pw / 2, c + pw / 2);
          const [lp0, lp1] = subEdge(p, ux, uy, c - pw / 2 - 0.48, c - pw / 2);
          const [rp0, rp1] = subEdge(p, ux, uy, c + pw / 2, c + pw / 2 + 0.48);
          const [hd0, hd1] = subEdge(p, ux, uy, c - pw / 2 - 0.56, c + pw / 2 + 0.56);
          edgeBox(s, st.trim, lp0, lp1, ctx.sk, gfH + 0.4, 0.0, 0.44);
          edgeBox(s, st.trim, rp0, rp1, ctx.sk, gfH + 0.4, 0.0, 0.44);
          edgeBox(s, st.trim, hd0, hd1, gfH + 0.4, gfH + 0.92, 0.0, 0.56);
          edgeBox(s, M.woodDoor, d0, d1, 0.0, 3.05, 0.0, 0.16, { top: false, bot: false });
          edgeGlass(s, st.glass, d0, d1, 3.15, gfH - 0.15, 0.18);
        } else {
          const w = min(1.5, step - 1.1);
          const [a0, a1] = subEdge(p, ux, uy, c - w / 2, c + w / 2);
          edgeBox(s, st.trim, a0, a1, 1.55, 1.78, 0.0, 0.28);
          edgeGlass(s, st.glass, a0, a1, 1.82, gfH - 0.45, 0.18);
        }
      }
      continue;
    }

    if (st.hero === "hotel_nautico" || st.hero === "centro_civico" || st.hero === "sanidad") {
      // Colonnaded modern institutional / civic / hotel avenue ground floor with grand entrance canopy
      const spacing = st.hero === "sanidad" ? 4.4 : 4.0;
      const bays = max(1, floor((len - 0.8) / spacing));
      const step = (len - 0.6) / bays;
      const entBay = floor(bays / 2);
      for (let k = 0; k <= bays; k++) {
        const px = 0.3 + k * step;
        const [pa, pb] = subEdge(p, ux, uy, max(0, px - 0.28), min(len, px + 0.28));
        edgeBox(s, st.plinth, pa, pb, ctx.sk, gfH - 0.20, 0.0, 0.36);
      }
      for (let k = 0; k < bays; k++) {
        const m0 = 0.3 + k * step + 0.34, m1 = 0.3 + (k + 1) * step - 0.34;
        if (m1 - m0 < 1.1) continue;
        const [ga, gb] = subEdge(p, ux, uy, m0, m1);
        edgeGlass(s, st.shopGlass, ga, gb, 0.25, gfH - 0.45, 0.18);
        edgeBox(s, st.metal, ga, gb, gfH - 0.46, gfH - 0.24, 0.0, 0.28);
        if (k === entBay && len >= 9.0) {
          // Prominent projecting cantilevered entrance marquee (+1.10 m!)
          const [ca, cb] = subEdge(p, ux, uy, max(0.3, m0 - 0.6), min(len - 0.3, m1 + 0.6));
          edgeBox(s, st.hero === "hotel_nautico" ? M.navyIron : st.metal, ca, cb, gfH - 0.52, gfH - 0.10, 0.0, 1.12);
          edgeBox(s, st.trim, ca, cb, gfH - 0.12, gfH + 0.08, 0.0, 1.16);
        }
      }
      continue;
    }

    // Standard Santander commercial avenue ground floor:
    // Tall granite piers (+0.32 m), dark anthracite shopframes (+0.26 m), display glass (+0.18 m),
    // 3D sloped awnings (+0.90 m), and recessed apartment portals on long fronts (>= 10 m).
    const baySpacing = ctx.tier === 2 ? (ctx.totalRoadEdges >= 14 ? 5.2 : 4.6) : 3.9;
    const count = max(1, floor((len - 0.6) / baySpacing));
    const step = (len - 0.4) / count;
    const hasPortal = len >= 10.5 && count >= 3;
    const portalBay = hasPortal ? floor(count * 0.5) : -1;

    // Granite piers framing commercial bays
    for (let k = 0; k <= count; k++) {
      const x = 0.2 + k * step;
      const gx = p[0] + ux * x + nx * 0.55, gy = p[1] + uy * x + ny * 0.55;
      if (ctx.occAt(partIdx, gx, gy) > 1.2) continue;
      const pw = (k === 0 || k === count) ? 0.34 : 0.26;
      const [pa, pb] = subEdge(p, ux, uy, max(0, x - pw), min(len, x + pw));
      edgeBox(s, st.plinth, pa, pb, ctx.sk, gfH - 0.20, 0.0, 0.32, { top: false, bot: false });
    }

    for (let k = 0; k < count; k++) {
      const m0 = 0.2 + k * step + 0.32, m1 = 0.2 + (k + 1) * step - 0.32;
      if (m1 - m0 < 1.1) continue;
      const cm = (m0 + m1) / 2;
      const gx = p[0] + ux * cm + nx * 0.55, gy = p[1] + uy * cm + ny * 0.55;
      if (ctx.occAt(partIdx, gx, gy) > 1.2) continue;
      const [ba, bb] = subEdge(p, ux, uy, m0, m1);

      if (k === portalBay) {
        // Recessed residential apartment portal with granite surround, hardwood double doors & transom glass
        const pw = min(2.3, m1 - m0 - 0.3);
        const [da, db] = subEdge(p, ux, uy, cm - pw / 2, cm + pw / 2);
        const [la, lb] = subEdge(p, ux, uy, cm - pw / 2 - 0.26, cm - pw / 2);
        const [ra, rb] = subEdge(p, ux, uy, cm + pw / 2, cm + pw / 2 + 0.26);
        const [ta, tb] = subEdge(p, ux, uy, cm - pw / 2 - 0.32, cm + pw / 2 + 0.32);
        edgeBox(s, st.trim, la, lb, 0.0, gfH - 0.22, 0.0, 0.38);
        edgeBox(s, st.trim, ra, rb, 0.0, gfH - 0.22, 0.0, 0.38);
        edgeBox(s, st.trim, ta, tb, gfH - 0.62, gfH - 0.22, 0.0, 0.44);
        edgeBox(s, M.woodDoor, da, db, 0.0, 2.55, 0.0, 0.16, { top: false, bot: false });
        edgeGlass(s, st.glass, da, db, 2.65, gfH - 0.66, 0.18);
      } else {
        // Commercial shopfront: dark-anthracite frame header + sill + tall display glazing + 3D awning
        edgeBox(s, st.metal, ba, bb, 0.0, 0.42, 0.0, 0.26);
        edgeBox(s, st.metal, ba, bb, gfH - 0.64, gfH - 0.24, 0.0, 0.28);
        edgeGlass(s, st.shopGlass, ba, bb, 0.44, gfH - 0.66, 0.18);
        // Projecting 3D commercial awning (+0.90 m) on alternating / prominent shops
        const bayHash = hash(ctx.m.id, `awn-${partIdx}-${ei}-${k}`);
        if (bayHash < 0.72) {
          const awnColor = bayHash < 0.45 ? st.awning : pick(AWNINGS, bayHash);
          edgeAwning(s, awnColor, M.anthracite, ba, bb, gfH - 0.42, gfH - 1.02, gfH - 0.80, 0.90);
        }
      }
    }
  }
}

// ---------- Upper Road-Facing Facades by Santander Archetype ----------
function buildRoadUpperFacade(s, ctx, partIdx, part, st) {
  const { o, top, roadSet } = part;
  const gfH = min(st.gfH, top - 1.2);
  if (top < 9.5) return;

  for (const ei of roadSet) {
    const p = o[ei], q = o[(ei + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 2.2) continue;
    const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
    const { minOcc } = ctx.edgeOcc(partIdx, p, q);
    if (minOcc >= top - 1.0) continue;

    // Effective start height cleanly above any front sibling podium/wing + its parapet/railing!
    const startY = max(gfH + 0.35, minOcc > 0.5 ? minOcc + 1.45 : 0);
    const maxY = top - 0.65;
    if (maxY - startY < 1.8) continue;

    // Main projecting cornice crowning every exposed road-facing facade
    edgeBox(s, st.trim, p, q, top - 0.42, top + 0.18, 0.0, st.archetype === "ensanche" ? 0.56 : 0.52);

    // Build floor elevation array
    const floors = [];
    for (let y = startY; y + 2.1 <= maxY + 0.35; y += st.floorH) {
      floors.push(y);
    }
    if (!floors.length) continue;

    // --- Hero 1: Parroquia de San Miguel y Santa Gema (tall ecclesiastical clerestory windows + pilasters) ---
    if (st.hero === "parroquia") {
      const bayCount = max(1, floor((len - 0.8) / 4.2));
      const step = (len - 0.8) / bayCount;
      for (let k = 0; k <= bayCount; k++) {
        const x = 0.4 + k * step;
        const [pa, pb] = subEdge(p, ux, uy, max(0, x - 0.24), min(len, x + 0.24));
        edgeBox(s, st.trim, pa, pb, startY - 0.2, top - 0.42, 0.0, 0.30);
      }
      for (let k = 0; k < bayCount; k++) {
        const c = 0.4 + (k + 0.5) * step;
        const hw = min(0.85, max(0.35, step * 0.32));
        const [wa, wb] = subEdge(p, ux, uy, c - hw, c + hw);
        edgeBox(s, st.frame, wa, wb, startY + 0.6, startY + 0.88, 0.0, 0.28);
        edgeGlass(s, st.glass, wa, wb, startY + 0.92, top - 2.2, 0.18);
        // Brick/stone decorative frieze band under eaves
        edgeBox(s, st.accentWall, wa, wb, top - 1.45, top - 0.60, 0.0, 0.24);
      }
      continue;
    }

    // --- Hero 2: Consejería de Sanidad & Centro Cívico La Marga (institutional/civic rhythm) ---
    if (st.hero === "sanidad" || st.hero === "centro_civico") {
      const spacing = st.hero === "sanidad" ? 4.4 : 4.0;
      const bays = max(1, floor((len - 0.8) / spacing));
      const step = (len - 0.6) / bays;
      // Vertical architectural pilasters / brise-soleil fins
      for (let k = 0; k <= bays; k++) {
        const x = 0.3 + k * step;
        const [pa, pb] = subEdge(p, ux, uy, max(0, x - 0.24), min(len, x + 0.24));
        edgeBox(s, st.hero === "sanidad" ? st.trim : st.metal, pa, pb, startY - 0.1, top - 0.42, 0.0, 0.36);
      }
      for (let fi = 0; fi < floors.length; fi++) {
        const y = floors[fi];
        // Continuous horizontal concrete floor band
        edgeBox(s, st.trim, p, q, y - 0.16, y + 0.22, 0.0, 0.38);
        for (let k = 0; k < bays; k++) {
          const m0 = 0.3 + k * step + 0.32, m1 = 0.3 + (k + 1) * step - 0.32;
          if (m1 - m0 < 0.8) continue;
          const [ga, gb] = subEdge(p, ux, uy, m0, m1);
          edgeGlass(s, st.glass, ga, gb, y + 0.38, min(y + 2.32, top - 0.55), 0.18);
        }
      }
      continue;
    }

    // --- Archetype 1: Maritime Rationalist Brick & Cream Concrete (Calle Castilla / Gumersindo Puente) ---
    if (st.archetype === "rationalist") {
      const baySpacing = ctx.tier === 2 ? 4.6 : 3.8;
      const bays = max(1, floor((len - 0.8) / baySpacing));
      const step = (len - 0.8) / bays;
      const terraceEvery = st.hero === "gumersindo"
        ? (len >= 5.5 ? 1 : 2)
        : (ctx.tier === 2 ? (ctx.totalRoadEdges >= 14 ? 3 : 2) : (st.terraceEvery || 1));

      // Continuous horizontal cantilevered concrete terrace slabs (+0.68 m) + dark iron railings
      for (let fi = 0; fi < floors.length; fi++) {
        const y = floors[fi];
        const minTerraceLen = ctx.tier === 2 && ctx.totalRoadEdges >= 14 ? 5.2 : 4.2;
        const hasTerrace = len >= minTerraceLen && (fi % terraceEvery === 0 || fi === floors.length - 1);
        if (hasTerrace) {
          // Cantilevered white concrete terrace slab (3D solid +0.70 m)
          const [ta, tb] = subEdge(p, ux, uy, 0.22, len - 0.22);
          edgeBox(s, st.trim, ta, tb, y - 0.18, y + 0.10, 0.0, 0.70);
          // Crisp dark-iron terrace railing (top handrail + mid bar + end stanchions, cleanly quantized!)
          edgeBox(s, st.metal, ta, tb, y + 0.94, y + 1.08, 0.56, 0.68, { back: true, ends: false });
          edgeBox(s, st.metal, ta, tb, y + 0.44, y + 0.56, 0.58, 0.66, { back: true, ends: false });
          // Left & right corner posts
          for (const px of [0.24, len - 0.36]) {
            const [sa, sb] = subEdge(p, ux, uy, px, min(len - 0.22, px + 0.14));
            edgeBox(s, st.metal, sa, sb, y + 0.10, y + 1.08, 0.56, 0.68, { back: true, top: false, bot: false });
          }
        } else {
          // Crisp horizontal white concrete stringcourse band (+0.32 m)
          edgeBox(s, st.trim, p, q, y - 0.16, y + 0.14, 0.0, 0.32);
        }

        // Glazed balcony doors / rationalist windows per bay (+0.18 m)
        for (let k = 0; k < bays; k++) {
          const cm = 0.4 + (k + 0.5) * step;
          const gx = p[0] + ux * cm + nx * 0.55, gy = p[1] + uy * cm + ny * 0.55;
          const lOcc = ctx.occAt(partIdx, gx, gy);
          if (lOcc > 0.5 && y < lOcc + 1.45) continue;
          const ww = min(step * 0.62, 2.25);
          const [wa, wb] = subEdge(p, ux, uy, cm - ww / 2, cm + ww / 2);
          const wy0 = hasTerrace ? y + 0.16 : y + 0.55;
          const wy1 = min(y + 2.38, top - 0.55);
          if (wy1 - wy0 > 0.6) edgeGlass(s, st.glass, wa, wb, wy0, wy1, 0.18);
        }
      }

      // Vertical stone/brick loggia dividers at ends & center of long rationalist fronts
      if (len >= 9.0 && ctx.tier < 2) {
        const divCount = min(3, floor(len / 9.5));
        for (let d = 1; d <= divCount; d++) {
          const cx = (d / (divCount + 1)) * len;
          const [da, db] = subEdge(p, ux, uy, cx - 0.22, cx + 0.22);
          edgeBox(s, st.trim, da, db, startY - 0.18, top - 0.42, 0.0, 0.36, { top: false, bot: false });
        }
      }
      continue;
    }

    // --- Archetype 2: Bay-Facing Marqués de la Hermida Maritime Blocks (wide panoramic galerías!) ---
    if (st.archetype === "maritime") {
      // Nautical horizontal floor bands along full edge (+0.34 m)
      const bandStep = ctx.tier >= 1 ? 2 : 1;
      for (let fi = 0; fi < floors.length; fi += bandStep) {
        const y = floors[fi];
        edgeBox(s, st.trim, p, q, y - 0.16, y + 0.14, 0.0, 0.34);
      }

      // Wide panoramic Santander galerías (+0.78 m projection) on edges >= 5.2 m!
      if (len >= 5.2) {
        const galSpacing = ctx.tier === 2 ? 8.6 : (ctx.tier === 1 ? 7.2 : 6.4);
        const gCount = max(1, floor((len - 1.2) / galSpacing));
        const gStep = (len - 1.0) / gCount;
        const gTop = top - 0.48;

        for (let k = 0; k < gCount; k++) {
          const cm = 0.5 + (k + 0.5) * gStep;
          const gx = p[0] + ux * cm + nx * 0.65, gy = p[1] + uy * cm + ny * 0.65;
          if (ctx.occAt(partIdx, gx, gy) > startY + 1.0) continue;

          const gw = min(gStep * 0.58, 3.2);
          const [ga, gb] = subEdge(p, ux, uy, cm - gw / 2, cm + gw / 2);
          // 3D white gallery bay projection (+0.78 m)
          edgeBox(s, st.frame, ga, gb, startY - 0.12, gTop, 0.0, 0.78);
          // Panoramic marine glazing strictly +0.18 m outside the gallery front (+0.96 m!)
          const [gla, glb] = subEdge(p, ux, uy, cm - gw / 2 + 0.22, cm + gw / 2 - 0.22);
          for (const y of floors) {
            const wy0 = y + 0.42, wy1 = min(y + 2.38, gTop - 0.24);
            if (wy1 - wy0 > 0.6) edgeGlass(s, st.glass, gla, glb, wy0, wy1, 0.96);
          }

          // Between galleries (if wide gap): cantilevered balcony + marine glass door
          if (k + 1 < gCount && gStep - gw >= 2.2) {
            const midGap = cm + gStep * 0.5;
            const bw = min(gStep - gw - 0.5, 2.2);
            const [ba, bb] = subEdge(p, ux, uy, midGap - bw / 2, midGap + bw / 2);
            const balcEvery = ctx.tier >= 1 ? 2 : 1;
            for (let fi = 0; fi < floors.length; fi++) {
              const y = floors[fi];
              if (fi % balcEvery !== 0 && fi !== floors.length - 1) {
                edgeGlass(s, st.glass, ba, bb, y + 0.55, min(y + 2.30, gTop - 0.2), 0.18);
              } else {
                edgeBox(s, st.trim, ba, bb, y - 0.16, y + 0.10, 0.0, 0.64);
                edgeBox(s, st.metal, ba, bb, y + 0.92, y + 1.06, 0.50, 0.62, { back: true, ends: false });
                edgeBox(s, st.metal, ba, bb, y + 0.44, y + 0.56, 0.52, 0.60, { back: true, ends: false });
                edgeGlass(s, st.glass, ba, bb, y + 0.20, min(y + 2.35, gTop - 0.2), 0.18);
              }
            }
          }
        }
      } else {
        // Narrow maritime edge (< 5.2 m): crisp centered bay window + horizontal nautical balconies
        const [wa, wb] = subEdge(p, ux, uy, 0.45, len - 0.45);
        const balcEvery = ctx.tier === 2 ? 2 : 1;
        for (let fi = 0; fi < floors.length; fi++) {
          const y = floors[fi];
          if (fi % balcEvery === 0 || fi === floors.length - 1) {
            edgeBox(s, st.trim, wa, wb, y - 0.16, y + 0.10, 0.0, 0.58);
            edgeBox(s, st.metal, wa, wb, y + 0.92, y + 1.06, 0.44, 0.56, { back: true, ends: false });
          }
          edgeGlass(s, st.glass, wa, wb, y + 0.20, min(y + 2.32, top - 0.55), 0.18);
        }
      }
      continue;
    }

    // --- Archetype 3: Classic Ensanche (Calle Cádiz / Calderón de la Barca / Antonio López / Cuartel Renfe) ---
    {
      const baySpacing = ctx.tier === 2 ? 4.0 : (ctx.tier === 1 ? 3.5 : 3.2);
      const bays = max(1, floor((len - 0.8) / baySpacing));
      const step = (len - 0.8) / bays;
      const gTop = top - 0.52;

      // Subtle limestone belt courses every 2 floors (+0.26 m)
      for (let fi = 0; fi < floors.length; fi += 2) {
        edgeBox(s, st.trim, p, q, floors[fi] - 0.18, floors[fi] + 0.08, 0.0, 0.26);
      }

      // Alternating white Ensanche bay miradores (+0.78 m) & tall French windows with iron balconies
      const miradorMask = new Set();
      if (len >= 7.5 && bays >= 3) {
        if (bays <= 4) {
          miradorMask.add(0);
          miradorMask.add(bays - 1);
        } else {
          for (let k = 1; k < bays - 1; k += 3) miradorMask.add(k);
        }
      }

      // Authentic Santander Ensanche continuous balcones corridos on principal & top floors (when unobstructed by miradores)
      const corridoFloors = new Set([0, floors.length - 1]);
      if (floors.length >= 6) corridoFloors.add(floor(floors.length / 2));

      // Group contiguous non-mirador bay runs so balconies run cleanly with compact triangle count
      let runStart = -1;
      const flushRun = (r0, r1) => {
        if (r0 < 0 || r1 < r0) return;
        const m0 = 0.4 + r0 * step + 0.18, m1 = 0.4 + (r1 + 1) * step - 0.18;
        if (m1 - m0 < 1.0) return;
        const [ba, bb] = subEdge(p, ux, uy, m0, m1);
        for (let fi = 0; fi < floors.length; fi++) {
          const y = floors[fi];
          const isBalconyFloor = corridoFloors.has(fi) || (ctx.tier === 0 && fi % 2 === 0);
          if (isBalconyFloor) {
            edgeBox(s, st.trim, ba, bb, y - 0.16, y + 0.10, 0.0, 0.60);
            edgeBox(s, st.metal, ba, bb, y + 0.92, y + 1.06, 0.46, 0.58, { back: true, ends: false });
            edgeBox(s, st.metal, ba, bb, y + 0.44, y + 0.56, 0.48, 0.56, { back: true, ends: false });
          } else {
            edgeBox(s, st.trim, ba, bb, y + 0.04, y + 0.22, 0.0, 0.26);
          }
        }
      };

      for (let k = 0; k < bays; k++) {
        const cm = 0.4 + (k + 0.5) * step;
        const gx = p[0] + ux * cm + nx * 0.60, gy = p[1] + uy * cm + ny * 0.60;
        const occluded = ctx.occAt(partIdx, gx, gy) > startY + 1.0;

        if (occluded || miradorMask.has(k)) {
          flushRun(runStart, k - 1);
          runStart = -1;
          if (!occluded && miradorMask.has(k)) {
            const mw = min(step * 0.68, 2.35);
            const [ma, mb] = subEdge(p, ux, uy, cm - mw / 2, cm + mw / 2);
            edgeBox(s, st.trim, ma, mb, startY - 0.22, startY + 0.04, 0.0, 0.84);
            edgeBox(s, st.frame, ma, mb, startY + 0.04, gTop - 0.12, 0.0, 0.78);
            edgeBox(s, st.trim, ma, mb, gTop - 0.12, gTop + 0.10, 0.0, 0.86);
            const [ga, gb] = subEdge(p, ux, uy, cm - mw / 2 + 0.20, cm + mw / 2 - 0.20);
            for (const y of floors) {
              const wy0 = y + 0.36, wy1 = min(y + 2.32, gTop - 0.22);
              if (wy1 - wy0 > 0.6) edgeGlass(s, st.glass, ga, gb, wy0, wy1, 0.96);
            }
          }
        } else {
          if (runStart < 0) runStart = k;
          const fw = min(step * 0.48, 1.48);
          const [fa, fb] = subEdge(p, ux, uy, cm - fw / 2, cm + fw / 2);
          for (const y of floors) {
            const wy1 = min(y + 2.30, gTop - 0.12);
            if (wy1 - (y + 0.24) > 0.6) edgeGlass(s, st.glass, fa, fb, y + 0.24, wy1, 0.18);
          }
        }
      }
      flushRun(runStart, bays - 1);
    }
  }
}

// ---------- Non-Road Exterior Facades (cleanly windowed, zero interior waste!) ----------
function buildNonRoadFacades(s, ctx, partIdx, part, st) {
  const { o, top, roadSet } = part;
  const gfH = min(st.gfH, top - 1.2);
  const minWinEdge = ctx.tier === 2 ? 5.2 : (ctx.tier === 1 ? 3.8 : 2.8);
  const minBandEdge = ctx.tier === 2 ? 4.8 : (ctx.tier === 1 ? 2.6 : 1.8);
  const winSpacing = ctx.tier === 2 ? 5.4 : (ctx.tier === 1 ? 4.2 : 3.4);

  for (let i = 0; i < o.length; i++) {
    if (roadSet.has(i)) continue;
    const p = o[i], q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minBandEdge) continue;

    const { minOcc } = ctx.edgeOcc(partIdx, p, q);
    if (minOcc >= top - 0.8) continue; // completely occluded interior party wall

    // Clean top cornice slab on exposed side/rear edges (+0.34 m)
    edgeBox(s, st.trim, p, q, top - 0.36, top + 0.14, 0.0, 0.34);

    // Base plinth divider on exposed edges where ground floor is visible
    if (minOcc < gfH - 0.5 && top >= 9.5 && ctx.tier < 2) {
      edgeBox(s, st.trim, p, q, gfH - 0.16, gfH + 0.16, 0.0, 0.26);
    }

    if (len < minWinEdge || top < 9.5) continue;

    const ux = dx / len, uy = dy / len, nx = dy / len, ny = -dx / len;
    const startY = max(gfH + 0.65, minOcc > 0.5 ? minOcc + 1.45 : 0);
    const maxY = top - 0.75;
    if (maxY - startY < 1.8) continue;

    // On mega-blocks (tier 2), skip narrow side windows to keep triangle budget crisp
    const count = max(1, floor((len - 1.2) / winSpacing));
    const step = (len - 1.2) / count;
    const w = min(1.45, step * 0.45);
    const rowStep = ctx.tier === 2 && (len < 12.0 || ctx.totalRoadEdges >= 14) ? st.floorH * 2 : st.floorH;

    // Horizontal mid-height stringcourse on major flanks (strictly between window rows, never intersecting glass!)
    if (len >= 9.0 && top >= 18 && ctx.tier < 2) {
      const midIdx = floor((maxY - startY) / (2 * st.floorH));
      const midY = startY + midIdx * st.floorH - 0.34;
      if (midIdx >= 1 && midY > startY + 2 && midY < maxY - 2) {
        edgeBox(s, st.trim, p, q, midY, midY + 0.22, 0.0, 0.26);
      }
    }

    for (let k = 0; k < count; k++) {
      const cm = 0.6 + (k + 0.5) * step;
      const localOcc = max(
        ctx.occAt(partIdx, p[0] + ux * cm + nx * 0.25, p[1] + uy * cm + ny * 0.25),
        ctx.occAt(partIdx, p[0] + ux * cm + nx * 0.85, p[1] + uy * cm + ny * 0.85)
      );
      if (localOcc >= top - 1.6) continue;
      const [wa, wb] = subEdge(p, ux, uy, cm - w / 2, cm + w / 2);
      const yMin = max(startY, localOcc > 0.5 ? localOcc + 1.45 : 0);
      for (let y = startY; y + 1.85 <= maxY + 0.2; y += rowStep) {
        if (y < yMin) continue;
        edgeGlass(s, st.glass, wa, wb, y, y + 1.82, 0.18);
      }
    }
  }
}

// ---------- Roofs, Stepped Áticos, Pergolas & Chimneys ----------
function buildRoofAndCrown(s, ctx, partIdx, part, st) {
  const { o, top, centroid: c, area, star, roadSet, bb } = part;
  const bw = bb[2] - bb[0], bd = bb[3] - bb[1];

  // Low courtyard / podium parts (<= 9.5 m): crisp flat gravel roof with low coping parapet
  if (top <= 9.5) {
    if (area >= 25 && ctx.tier < 2) {
      for (let i = 0; i < o.length; i++) {
        const p = o[i], q = o[(i + 1) % o.length];
        if (hypot(q[0] - p[0], q[1] - p[1]) < 2.2) continue;
        if (ctx.edgeOcc(partIdx, p, q).minOcc >= top) continue;
        edgeBox(s, M.coping, p, q, top, top + 0.55, 0.0, 0.26);
      }
    }
    return;
  }

  // Hero: Centro Cívico La Marga — crisp rooftop clerestory glazed skylight monitor
  if (st.hero === "centro_civico") {
    for (let i = 0; i < o.length; i++) {
      const p = o[i], q = o[(i + 1) % o.length];
      if (hypot(q[0] - p[0], q[1] - p[1]) >= 1.2) edgeBox(s, st.trim, p, q, top, top + 0.85, 0.0, 0.28);
    }
    if (pip(c[0], c[1], o, bb)) {
      rotBox(s, st.metal, c[0], c[1], min(10, bw * 0.42), min(7, bd * 0.32), top, top + 2.2, 0, { roof: st.metal });
      rotBox(s, st.glass, c[0], c[1], min(10, bw * 0.42) + 0.36, min(7, bd * 0.32) - 0.6, top + 0.4, top + 1.85, 0, { roof: st.glass });
    }
    return;
  }

  // Hero: Parroquia de San Miguel y Santa Gema — pitched clay roof + Cantabrian bell tower (campanario)!
  if (st.hero === "parroquia") {
    for (let i = 0; i < o.length; i++) {
      const p = o[i], q = o[(i + 1) % o.length];
      if (hypot(q[0] - p[0], q[1] - p[1]) >= 1.2) edgeBox(s, st.trim, p, q, top, top + 0.65, 0.0, 0.32);
    }
    // Locate a safe interior anchor near the primary road front for the parish bell tower
    let tx = c[0], ty = c[1], tang = 0;
    for (const ei of roadSet) {
      const p = o[ei], q = o[(ei + 1) % o.length], len = hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 10) continue;
      const nx = (q[1] - p[1]) / len, ny = -(q[0] - p[0]) / len;
      const candX = (p[0] + q[0]) * 0.5 - nx * 4.5, candY = (p[1] + q[1]) * 0.5 - ny * 4.5;
      if (pip(candX, candY, o, bb)) { tx = candX; ty = candY; tang = Math.atan2(q[1] - p[1], q[0] - p[0]); }
    }
    // Rising limestone & brick parish campanario (+11 m above roof!) with recessed belfry & stone cross
    rotBox(s, st.wall, tx, ty, 5.2, 5.2, top - 0.5, top + 7.2, tang, { roof: st.trim });
    rotBox(s, st.trim, tx, ty, 5.65, 5.65, top + 6.9, top + 7.45, tang);
    rotBox(s, st.accentWall, tx, ty, 4.4, 4.4, top + 7.45, top + 10.6, tang, { roof: st.trim });
    // Dark louvered belfry openings on opposite faces (+0.20 m)
    rotBox(s, M.anthracite, tx, ty, 4.82, 2.0, top + 8.0, top + 10.1, tang);
    rotBox(s, M.anthracite, tx, ty, 2.0, 4.82, top + 8.0, top + 10.1, tang);
    // Steep pyramidal terracotta belfry cap + minimalist architectural cross
    turned(s, st.roof, tx, ty, [[top + 10.6, 3.3], [top + 13.6, 0.12]], 4, { turn: tang + PI / 4 });
    rotBox(s, M.bronze, tx, ty, 0.34, 0.34, top + 13.4, top + 16.0, tang);
    rotBox(s, M.bronze, tx, ty, 1.45, 0.30, top + 14.8, top + 15.16, tang);
    return;
  }

  // Classic Ensanche / Cuartel de Renfe: hipped slate or terracotta roof + Cantabrian brick chimneys!
  if (st.hipCap && star && area >= 35 && max(bw, bd) / max(1, min(bw, bd)) < 5.5) {
    const rise = min(3.4, max(2.1, min(bw, bd) * 0.16));
    hipRoof(s, st.roof, o, c, top + 0.16, top + rise, 0.54);
    // Brick/stone chimney stacks on the roof ridge
    if (area >= 60 && ctx.tier < 2) {
      const ang = Math.atan2(o[1][1] - o[0][1], o[1][0] - o[0][0]);
      const p1 = [mix(c[0], o[0][0], 0.28), mix(c[1], o[0][1], 0.28)];
      const p2 = [mix(c[0], o[floor(o.length / 2)][0], 0.28), mix(c[1], o[floor(o.length / 2)][1], 0.28)];
      if (pip(p1[0], p1[1], o, bb)) addChimney(s, M.brickRed, M.coping, p1[0], p1[1], top + rise * 0.55, 2.0, 0.92, ang);
      if (area >= 150 && pip(p2[0], p2[1], o, bb)) addChimney(s, M.brickRed, M.coping, p2[0], p2[1], top + rise * 0.55, 1.85, 0.85, ang);
    }
    return;
  }

  // Rationalist & Maritime blocks (or concave Ensanche blocks):
  // Perimeter roof balustrade / parapet + stepped ático penthouse + pergola beams!
  const parapetH = st.hasAtico ? 0.92 : 0.72;
  for (let i = 0; i < o.length; i++) {
    const isRoad = roadSet.has(i);
    const p = o[i], q = o[(i + 1) % o.length], len = hypot(q[0] - p[0], q[1] - p[1]);
    if (!isRoad && (len < (ctx.tier === 2 ? 7.5 : 2.8) || ctx.edgeOcc(partIdx, p, q).minOcc >= top - 0.3)) continue;
    if (isRoad && ctx.edgeOcc(partIdx, p, q).minOcc >= top - 0.3) continue;
    // Crisp white roof terrace parapet wall with overhanging coping
    edgeBox(s, st.trim, p, q, top + 0.16, top + parapetH, 0.0, 0.26);
    if (isRoad && st.hasAtico && len >= 4.0) {
      edgeBox(s, st.metal, p, q, top + parapetH + 0.12, top + parapetH + 0.26, 0.06, 0.20, { back: true, ends: false });
    }
  }

  // Stepped ático penthouse on prominent star-shaped blocks (area >= 70 m², top >= 14 m)
  if (st.hasAtico && star && area >= 70 && top >= 14.0 && (ctx.tier < 2 || roadSet.size > 0)) {
    const aticoO = shrinkTo(o, c, 0.74);
    const aticoH = 2.85;
    rawWalls(s, st.archetype === "rationalist" ? M.concreteWhite : st.wall, aticoO, top + 0.15, top + aticoH);
    lid(s, st.roof, aticoO, top + aticoH);
    // Overhanging concrete penthouse eaves slab (+0.48 m)
    for (let i = 0; i < aticoO.length; i++) {
      const p = aticoO[i], q = aticoO[(i + 1) % aticoO.length], len = hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 1.6) continue;
      edgeBox(s, st.trim, p, q, top + aticoH - 0.22, top + aticoH + 0.14, 0.0, 0.46);
      if (roadSet.has(i) && len >= 2.8) {
        // Panoramic ático terrace glazing (+0.18 m)
        const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
        const [ga, gb] = subEdge(p, ux, uy, 0.4, len - 0.4);
        edgeGlass(s, st.glass, ga, gb, top + 0.42, top + aticoH - 0.34, 0.18);
      }
    }
    // Signature Santander white concrete rooftop pergola beams along road-facing ático edge!
    if (st.hasPergola && ctx.tier < 2) {
      for (const ei of roadSet) {
        const p = aticoO[ei], q = aticoO[(ei + 1) % aticoO.length], len = hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 4.5) continue;
        const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
        // Cantilevered outer fascia beam (+1.15 m outward from ático wall, still strictly inside main roof!)
        const [fa, fb] = subEdge(p, ux, uy, 0.3, len - 0.3);
        edgeBox(s, st.trim, fa, fb, top + aticoH - 0.24, top + aticoH + 0.06, 0.96, 1.18, { back: true });
        // Cross rafters
        const rafters = min(6, max(2, floor(len / 2.6)));
        for (let r = 0; r <= rafters; r++) {
          const rx = mix(0.35, len - 0.55, r / rafters);
          const [ra, rb] = subEdge(p, ux, uy, rx, rx + 0.20);
          edgeBox(s, st.trim, ra, rb, top + aticoH - 0.22, top + aticoH + 0.04, 0.0, 1.16);
        }
        break; // one clean pergola per part
      }
    }
  } else if (area >= 90 && top >= 14 && (roadSet.size > 0 || ctx.tier === 0)) {
    // Concave / multi-part blocks: place a clean elevator/ático penthouse core safely inside the footprint
    let anchor = null, ang = 0;
    if (pip(c[0], c[1], o, bb)) {
      anchor = c;
    } else {
      for (const ei of roadSet) {
        const p = o[ei], q = o[(ei + 1) % o.length], len = hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 5.0) continue;
        const nx = (q[1] - p[1]) / len, ny = -(q[0] - p[0]) / len;
        const cand = [(p[0] + q[0]) * 0.5 - nx * 3.8, (p[1] + q[1]) * 0.5 - ny * 3.8];
        if (pip(cand[0], cand[1], o, bb)) { anchor = cand; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); break; }
      }
    }
    if (anchor) {
      const pw = min(6.2, bw * 0.26), pd = min(4.6, bd * 0.24);
      if (pw >= 2.2 && pd >= 2.0) {
        rotBox(s, st.archetype === "rationalist" ? M.concreteWhite : st.trim, anchor[0], anchor[1], pw, pd, top, top + 2.55, ang, { roof: st.roof });
        rotBox(s, st.trim, anchor[0], anchor[1], pw + 0.55, pd + 0.55, top + 2.38, top + 2.66, ang);
      }
      if (st.archetype === "ensanche") {
        addChimney(s, M.brickRed, M.coping, anchor[0], anchor[1], top + 2.66, 1.5, 0.86, ang);
      }
    }
  }
}

// ---------- Corner Building Crown / Bay Tower Beacon (m.corner === true) ----------
function buildCornerBeacon(s, ctx, st) {
  if (!ctx.m.corner) return;

  // Score every candidate corner vertex on road-facing parts to pick the sharpest exposed street corner
  let best = null;
  for (let pi = 0; pi < ctx.parts.length; pi++) {
    const part = ctx.parts[pi];
    const { o, top, roadSet, bb } = part;
    if (top < 12.0 || roadSet.size === 0) continue;

    for (let i = 0; i < o.length; i++) {
      const prevIdx = (i - 1 + o.length) % o.length;
      let nextIdx = i;
      let cur = o[i];
      let prev = o[prevIdx];
      let next = o[(i + 1) % o.length];
      let inRoad = roadSet.has(prevIdx), outRoad = roadSet.has(nextIdx);

      // Bridge tiny Catastro corner chamfers (< 1.5 m) so chamfered intersections get a true corner beacon!
      if (hypot(next[0] - cur[0], next[1] - cur[1]) < 1.5 && o.length >= 4) {
        const afterIdx = (i + 1) % o.length;
        const after = o[(i + 2) % o.length];
        cur = [(cur[0] + next[0]) * 0.5, (cur[1] + next[1]) * 0.5];
        next = after;
        outRoad = outRoad || roadSet.has(afterIdx);
      }
      if (!inRoad && !outRoad) continue;

      const e1x = cur[0] - prev[0], e1y = cur[1] - prev[1], l1 = hypot(e1x, e1y);
      const e2x = next[0] - cur[0], e2y = next[1] - cur[1], l2 = hypot(e2x, e2y);
      if (l1 < 1.2 || l2 < 1.2) continue;

      const u1x = e1x / l1, u1y = e1y / l1, u2x = e2x / l2, u2y = e2y / l2;
      const turnCross = u1x * u2y - u1y * u2x; // > 0 means convex outward corner!
      if (turnCross < 0.28) continue;

      // Outward bisector of the two edge normals
      const n1x = u1y, n1y = -u1x, n2x = u2y, n2y = -u2x;
      const bx = n1x + n2x, by = n1y + n2y, bl = hypot(bx, by) || 1;
      const outX = bx / bl, outY = by / bl;

      // Skip if occluded by another taller sibling part outside this corner
      if (ctx.occAt(pi, cur[0] + outX * 0.8, cur[1] + outY * 0.8) > top - 2.0) continue;

      // Anchor center slightly inward so the faceted turret integrates solidly with the corner massing
      const rad = min(2.65, max(1.75, min(l1, l2) * 0.36));
      const cx = cur[0] - outX * (rad * 0.45), cy = cur[1] - outY * (rad * 0.45);
      if (!pip(cx, cy, o, bb)) continue;

      const bothRoad = inRoad && outRoad ? 40 : 0;
      const score = top + bothRoad + turnCross * 12 + min(l1, l2) * 0.35;
      if (!best || score > best.score) {
        best = { score, pi, part, cx, cy, rad, ang: Math.atan2(outY, outX), top };
      }
    }
  }

  if (!best) return;
  const { cx, cy, rad, ang, top } = best;
  const gfH = min(st.gfH, top - 1.5);
  const sides = 8;

  // Faceted octagonal corner bay shaft rising from above ground floor up past the main cornice!
  const shaftTop = top + 2.65;
  turned(s, st.frame, cx, cy, [[gfH - 0.15, rad], [shaftTop, rad]], sides, { turn: ang + PI / 8, cap: true, base: true });

  // Protruding horizontal rings around the corner bay tower (+0.24 m radially)
  const ringStep = ctx.tier >= 1 ? st.floorH * 2 : st.floorH;
  for (let y = gfH + st.floorH; y < shaftTop - 0.6; y += ringStep) {
    turned(s, st.trim, cx, cy, [[y - 0.16, rad + 0.24], [y + 0.14, rad + 0.24]], sides, { turn: ang + PI / 8, cap: true, base: true });
  }
  // Crown cornice ring at shaftTop
  turned(s, st.trim, cx, cy, [[shaftTop - 0.28, rad + 0.32], [shaftTop + 0.16, rad + 0.32]], sides, { turn: ang + PI / 8, cap: true, base: true });

  // Corner tower glazing strictly +0.20 m parallel outside the outward octagonal facets
  // Below main roof: 3 forward corner facets (-1..1) so side walls never collide; above roof: full 5 facets (-2..2)!
  const octVert = (k, r) => {
    const a = ang + (k - 0.5) * (PI / 4);
    return [cx + r * cos(a), cy + r * sin(a)];
  };
  for (let y = gfH + 0.50; y + 1.95 <= shaftTop - 0.4; y += st.floorH) {
    const kSpan = y >= top ? 2 : 1;
    for (let k = -kSpan; k <= kSpan; k++) {
      const v0 = octVert(k, rad), v1 = octVert(k + 1, rad);
      const ga = [mix(v0[0], v1[0], 0.14), mix(v0[1], v1[1], 0.14)];
      const gb = [mix(v0[0], v1[0], 0.86), mix(v0[1], v1[1], 0.86)];
      edgeGlass(s, st.glass, ga, gb, y, y + 1.92, 0.20);
    }
  }

  // Distinct crown cap by archetype:
  if (st.archetype === "ensanche") {
    // Classic Santander Ensanche faceted slate/zinc turret cupola + finial!
    const roofMat = st.roof === M.tile ? M.tile : M.slate;
    turned(s, roofMat, cx, cy, [[shaftTop + 0.14, rad + 0.24], [shaftTop + 1.25, rad * 0.72], [shaftTop + 2.85, 0.12]], sides, { turn: ang + PI / 8, cap: true, base: false });
    turned(s, M.zinc, cx, cy, [[shaftTop + 2.75, 0.16], [shaftTop + 3.65, 0.05]], 6, { cap: true, base: false });
  } else {
    // Rationalist / maritime stepped ático lantern + crisp overhanging white concrete disc!
    const lanTop = shaftTop + 2.05;
    const lanR = rad * 0.76;
    turned(s, M.concreteWhite, cx, cy, [[shaftTop + 0.15, lanR], [lanTop, lanR]], sides, { turn: ang + PI / 8, cap: true, base: false });
    turned(s, st.trim, cx, cy, [[lanTop - 0.20, rad + 0.18], [lanTop + 0.14, rad + 0.18]], sides, { turn: ang + PI / 8, cap: true, base: true });
    // Lantern glazing ring strictly +0.20 m parallel outside lantern facets
    for (let k = -2; k <= 2; k++) {
      const v0 = octVert(k, lanR), v1 = octVert(k + 1, lanR);
      const ga = [mix(v0[0], v1[0], 0.15), mix(v0[1], v1[1], 0.15)];
      const gb = [mix(v0[0], v1[0], 0.85), mix(v0[1], v1[1], 0.85)];
      edgeGlass(s, st.glass, ga, gb, shaftTop + 0.35, lanTop - 0.28, 0.20);
    }
  }
}

// ---------- Main Building Assembly ----------
function buildBuilding(m) {
  const s = shape();
  const ctx = makeContext(m);
  const st = selectStyle(m);

  for (let pi = 0; pi < ctx.parts.length; pi++) {
    const part = ctx.parts[pi];
    const { o, top } = part;
    const gfH = min(st.gfH, top - 1.2);

    // 1. Watertight base shell: granite/stone plinth (skirt -> gfH) + main shaft (gfH -> top) + roof lid
    if (top <= 9.5) {
      rawWalls(s, st.plinth, o, ctx.sk, top);
      lid(s, M.flatRoof, o, top);
    } else {
      rawWalls(s, st.plinth, o, ctx.sk, gfH);
      rawWalls(s, st.wall, o, gfH, top);
      lid(s, st.roof, o, top);
    }

    // 2. Ground-floor commercial avenue frontage along roadEdges
    buildGroundCommercial(s, ctx, pi, part, st);

    // 3. Upper road-facing architecture tailored to Castilla / Hermida / Cádiz / Antonio López / Calderón
    buildRoadUpperFacade(s, ctx, pi, part, st);

    // 4. Cleanly detailed non-road exterior facades (interior seams culled automatically)
    buildNonRoadFacades(s, ctx, pi, part, st);

    // 5. Roof treatment: stepped áticos, pergolas, parapets, hipped roofs & chimneys
    buildRoofAndCrown(s, ctx, pi, part, st);
  }

  // 6. Prominent corner bay tower / stepped ático beacon on corner === true buildings
  buildCornerBeacon(s, ctx, st);

  return s;
}

const mesh = buildBuilding(MAP[which]);
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, glb(mesh));
