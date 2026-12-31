// 37 realistic architectural TUS Santander transit infrastructure & Plaza del Ayuntamiento 3D models (.glb):
//   node site/scripts/art/santander-tus.mjs <key> <out.glb>
// Realistic European municipal transit styling:
// - Intercambiador del Sardinero: sleek steel, glass & warm oak-soffit architectural L-pavilion
// - Intercambiador de Valdecilla: wide cantilevered brushed-steel, glass & timber-soffit hospital hub canopies
// - Plaza del Ayuntamiento: sculpted Norman Foster cantilevered wing shelters + accurate 6-story perimeter & Oficina TUS
// - La Magdalena & Plaza de Italia: Santander heritage dark-green cast-iron & glass coastal pavilions
// - Parada Histórica de San Martín (w718085986): pale sandstone, dark-green iron & red clay tile coastal shelter
// - 14 corridor shelters: slim matte-anthracite & brushed-aluminum JCDecaux/MetroTUS glass shelters aligned to OSM curbs
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-tus.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;
const s = shape();
const at = (e, n, y) => [e, y, -n];

const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2;
const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);
const lid = (m, out, holes, y) => {
  const v = (p) => p.map(([a, b]) => new Vector2(a, b));
  const o = ccw(out), h = holes.map((q) => [...ccw(q)].reverse()), all = [...o, ...h.flat()];
  for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) {
    const p = f.map((i) => all[i]);
    const tri = area(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};
const rawWalls = (m, out, y0, y1) => {
  const o = ccw(out);
  o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); });
};
const walls = (m, out, y0, y1, d = 0.18) => {
  const o = ccw(out);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    if (len < 0.05) return;
    const nx = (dy / len) * d, ny = (-dx / len) * d;
    const p2 = [p[0] + nx, p[1] + ny], q2 = [q[0] + nx, q[1] + ny];
    s.quad(m, at(...p2, y0), at(...q2, y0), at(...q2, y1), at(...p2, y1));
    s.quad(m, at(...p, y1), at(...q, y1), at(...q2, y1), at(...p2, y1));
    s.quad(m, at(...p2, y0), at(...q2, y0), at(...q, y0), at(...p, y0));
  });
};
const prism = (m, out, y0, y1, { roof = m } = {}) => { rawWalls(m, out, y0, y1); lid(roof, out, [], y1); };
const shrink = (pts, f) => {
  const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length, cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  return pts.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
};
const hipRoof = (m, out, y0, y1, inset = 0.54) => {
  const o = ccw(out), top = shrink(o, inset);
  o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s.quad(m, at(...p, y0), at(...q, y0), at(...top[(i + 1) % top.length], y1), at(...top[i], y1)); });
  lid(m, top, [], y1);
};

// Local rotated helpers (u along street, v perpendicular: -v faces street/buses, +v is back sidewalk)
const toWorld = (angle, u, v) => {
  const ca = cos(angle), sa = sin(angle);
  return [u * ca - v * sa, u * sa + v * ca];
};
const rotBox = (mat, angle, u0, u1, v0, v1, y0, y1, { roof = mat } = {}) => {
  const p = (u, v) => toWorld(angle, u, v);
  prism(mat, [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)], y0, y1, { roof });
};
const rotCyl = (mat, angle, u, v, r, y0, y1, sides = 10) => {
  const [wx, wy] = toWorld(angle, u, v);
  s.skin(mat, [[y0, r], [y1, r]].map(([y, rad]) =>
    Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * 2 * PI;
      return at(wx + rad * cos(a), wy + rad * sin(a), y);
    })
  ), { cap: true, base: true });
};

// Smooth curved airfoil canopy extruded along u in [u0, u1], defined by profile points [[v, yTop, yBot], ...]
const curvedCanopy = (topMat, soffitMat, edgeMat, angle, u0, u1, profile) => {
  const n = profile.length;
  for (let i = 0; i < n - 1; i++) {
    const [vA, ytA, ybA] = profile[i], [vB, ytB, ybB] = profile[i + 1];
    const pA0 = toWorld(angle, u0, vA), pA1 = toWorld(angle, u1, vA);
    const pB0 = toWorld(angle, u0, vB), pB1 = toWorld(angle, u1, vB);
    // Top skin
    s.quad(topMat, at(...pA0, ytA), at(...pA1, ytA), at(...pB1, ytB), at(...pB0, ytB));
    // Underside soffit
    s.quad(soffitMat, at(...pB0, ybB), at(...pB1, ybB), at(...pA1, ybA), at(...pA0, ybA));
    // End caps
    s.quad(edgeMat, at(...pA0, ybA), at(...pB0, ybB), at(...pB0, ytB), at(...pA0, ytA));
    s.quad(edgeMat, at(...pB1, ybB), at(...pA1, ybA), at(...pA1, ytA), at(...pB1, ytB));
  }
  // Front and back lips
  const [vf, ytf, ybf] = profile[0], [vb, ytb, ybb] = profile[n - 1];
  const pf0 = toWorld(angle, u0, vf), pf1 = toWorld(angle, u1, vf);
  const pb0 = toWorld(angle, u0, vb), pb1 = toWorld(angle, u1, vb);
  s.quad(edgeMat, at(...pf0, ybf), at(...pf1, ybf), at(...pf1, ytf), at(...pf0, ytf));
  s.quad(edgeMat, at(...pb1, ybb), at(...pb0, ybb), at(...pb0, ytb), at(...pb1, ytb));
};

const addWindows = (glassMat, out, rows, { spacing = 3.1, width = 1.4, minEdge = 4.2, offset = 0.16 } = {}) => {
  const o = ccw(out);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length], dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) return;
    const ux = dx / len, uy = dy / len, nx = uy * offset, ny = -ux * offset;
    const count = max(1, floor((len - 1.2) / spacing)), step = (len - 1.2) / count;
    for (let k = 0; k < count; k++) {
      const c = 0.6 + (k + 0.5) * step;
      const a0 = [p[0] + ux * (c - width / 2) + nx, p[1] + uy * (c - width / 2) + ny];
      const a1 = [p[0] + ux * (c + width / 2) + nx, p[1] + uy * (c + width / 2) + ny];
      for (const [y0, y1] of rows) s.quad(glassMat, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
    }
  });
};

const addGalerias = (frameMat, glassMat, out, y0, y1, { spacing = 5.4, width = 2.3, depth = 0.68, minEdge = 7.0 } = {}) => {
  const o = ccw(out);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length], dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) return;
    const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
    const count = max(1, floor((len - 2.0) / spacing)), step = (len - 2.0) / count;
    for (let k = 0; k < count; k++) {
      const c = 1.0 + (k + 0.5) * step;
      const b0 = [p[0] + ux * (c - width / 2), p[1] + uy * (c - width / 2)];
      const b1 = [p[0] + ux * (c + width / 2), p[1] + uy * (c + width / 2)];
      const f0 = [b0[0] + nx * depth, b0[1] + ny * depth];
      const f1 = [b1[0] + nx * depth, b1[1] + ny * depth];
      prism(frameMat, [b0, f0, f1, b1], y0, y1, { roof: frameMat });
      const g0 = [f0[0] + ux * 0.2 + nx * 0.15, f0[1] + uy * 0.2 + ny * 0.15];
      const g1 = [f1[0] - ux * 0.2 + nx * 0.15, f1[1] - uy * 0.2 + ny * 0.15];
      for (let y = y0 + 0.45; y + 2.1 <= y1; y += 3.2) {
        s.quad(glassMat, at(...g0, y), at(...g1, y), at(...g1, y + 2.1), at(...g0, y + 2.1));
      }
    }
  });
};

// Realistic, subtle European / Santander municipal palette (NO garish primary toy colors!)
const M = {
  anthracite: "metal #343940",  // Matte architectural graphite steel
  steel: "metal #6d747d",       // Brushed medium steel
  aluminum: "metal #c8ced4",    // Anodized silver aluminum canopy skin
  whiteMetal: "metal #e7eaee",  // Architectural off-white coated steel
  tusGreen: "metal #214e3a",    // Authentic Santander municipal / heritage dark green
  oak: "wood #9e7852",          // Natural warm oak timber soffits & benches
  glass: "glass #708d9e",       // Clean architectural tempered glass
  darkGlass: "glass #324654",   // Architectural dark window glazing
  screenBg: "metal #1e2329",    // Slim dark digital arrival display housing
  screenText: "wall #d9b66c",   // Subtle warm amber ETA text strip
  mupi: "wall #ebe7dc",         // Backlit transit map / timetable poster
  stone: "stone #dad2c3",
  sandstone: "stone #d5c2a3",
  plinth: "stone #a9a091",
  cream: "wall #efeae0",
  white: "wall #f4f2ec",
  slate: "roof #3f4650",
  tile: "roof #a65c40",
  paving: "stone #969a9f"
};

// Realistic, slender Santander TUS digital bus-stop totem (slim 0.08 m profile, subtle Santander green header)
const addTusTotem = (angle, uPos, vPos, skirt = -1.2, { heritage = false } = {}) => {
  const postMat = heritage ? M.tusGreen : M.anthracite;
  rotCyl(postMat, angle, uPos, vPos, 0.055, skirt, 2.85, 8);
  // Subtle rounded-top Santander TUS header flag (0.36 m wide, 0.07 m thin)
  rotBox(M.tusGreen, angle, uPos - 0.19, uPos + 0.19, vPos - 0.04, vPos + 0.04, 2.52, 2.88);
  // Slim matte-anthracite real-time arrival screen
  rotBox(M.screenBg, angle, uPos - 0.19, uPos + 0.19, vPos - 0.045, vPos + 0.045, 2.08, 2.50);
  rotBox(M.screenText, angle, uPos - 0.14, uPos + 0.14, vPos - 0.052, vPos + 0.052, 2.34, 2.38);
  rotBox(M.screenText, angle, uPos - 0.14, uPos + 0.08, vPos - 0.052, vPos + 0.052, 2.22, 2.26);
  // Timetable glass case at eye level
  rotBox(postMat, angle, uPos - 0.16, uPos + 0.16, vPos - 0.04, vPos + 0.04, 1.15, 1.85);
  rotBox(M.mupi, angle, uPos - 0.13, uPos + 0.13, vPos - 0.046, vPos + 0.046, 1.22, 1.78);
};

// 1. Intercambiador (Sardinero L-shaped architectural steel-glass-oak pavilion; Valdecilla wide cantilevered hub)
const drawIntercambiador = (m, key) => {
  const L = m.length, hL = L / 2, a = m.angle, sk = m.skirt;
  const isSardineroMain = key === "intercambiador_sardinero_1";
  const mainLen = isSardineroMain ? 24.0 : L;
  const hm = mainLen / 2;

  // Low granite-grey accessible boarding platform with bevelled curb
  rotBox(M.paving, a, -hm - 0.8, hm + 0.8, -1.75, 1.75, sk, 0.18);
  // Sleek aerodynamic aluminum canopy with warm oak-slat underside (acero, cristal y madera)
  curvedCanopy(M.whiteMetal, M.oak, M.aluminum, a, -hm, hm, [
    [-2.05, 3.48, 3.36],
    [-1.10, 3.68, 3.44],
    [0.20, 3.64, 3.40],
    [1.35, 3.38, 3.22],
    [1.75, 3.22, 3.12]
  ]);
  // Subtle slim Santander green architectural fascia line on front edge
  rotBox(M.tusGreen, a, -hm + 0.05, hm - 0.05, -2.07, -2.02, 3.38, 3.47);
  // Slender cylindrical steel portal columns + overhead tie beams
  const bays = max(4, floor(mainLen / 3.8));
  for (let i = 0; i <= bays; i++) {
    const u = -hm + 0.9 + (i / bays) * (mainLen - 1.8);
    rotCyl(M.anthracite, a, u, 1.05, 0.085, sk, 3.32, 10);
    rotBox(M.steel, a, u - 0.045, u + 0.045, -1.85, 1.55, 3.32, 3.42);
  }
  // Full-height tempered glass enclosure along back & side windbreaks with thin mullions
  rotBox(M.glass, a, -hm + 0.95, hm - 0.95, 1.02, 1.08, 0.25, 2.82);
  rotBox(M.glass, a, -hm + 0.9, -hm + 0.96, -0.85, 1.05, 0.25, 2.82);
  rotBox(M.glass, a, hm - 0.96, hm - 0.9, -0.85, 1.05, 0.25, 2.82);
  // Integrated glazed control/vending module on main Sardinero interchange
  if (isSardineroMain) {
    rotBox(M.anthracite, a, -hm + 1.0, -hm + 4.8, 0.15, 1.65, 0.18, 2.95);
    rotBox(M.darkGlass, a, -hm + 1.25, -hm + 4.55, 0.10, 1.70, 0.95, 2.65);
    rotBox(M.tusGreen, a, -hm + 1.0, -hm + 4.8, 0.11, 1.69, 2.75, 2.95);
  }
  // Slim central backlit transit network MUPI
  rotBox(M.anthracite, a, -0.75, 0.75, 0.92, 1.18, 0.18, 2.55);
  rotBox(M.mupi, a, -0.65, 0.65, 0.89, 1.21, 0.58, 2.35);
  // Floating oak-slat passenger benches on slender steel brackets
  const benchStart = isSardineroMain ? -hm + 5.6 : -hm + 1.6;
  rotBox(M.oak, a, benchStart, -1.3, 0.35, 0.82, 0.58, 0.66);
  rotBox(M.oak, a, 1.3, hm - 1.6, 0.35, 0.82, 0.58, 0.66);
  for (const bu of [benchStart + 0.6, -2.0, 2.0, hm - 2.2]) {
    rotBox(M.anthracite, a, bu - 0.04, bu + 0.04, 0.48, 0.68, 0.18, 0.58);
  }
  // Slender real-time arrival totem
  addTusTotem(a, hm + 0.45, -1.15, sk);
};

// 2. Sculpted Norman Foster / Central Corridor Shelter (Plaza del Ayuntamiento, Correos, Pereda, Estaciones, Cuatro Caminos)
const drawFosterCentral = (m) => {
  const L = m.length, hL = L / 2, a = m.angle, sk = m.skirt;
  // Iconic Foster thin cantilevered airfoil wing tapering cleanly to 7 cm front lip
  curvedCanopy(M.steel, M.aluminum, M.anthracite, a, -hL, hL, [
    [-1.42, 2.78, 2.70],
    [-0.60, 2.90, 2.76],
    [0.35, 2.84, 2.70],
    [0.98, 2.66, 2.56]
  ]);
  // Slender steel stanchions curving cleanly up to the roof
  const cols = L >= 9 ? 4 : 3;
  for (let i = 0; i < cols; i++) {
    const u = -hL + 0.55 + (i / (cols - 1)) * (L - 1.1);
    rotCyl(M.anthracite, a, u, 0.78, 0.06, sk, 2.66, 8);
    rotBox(M.steel, a, u - 0.035, u + 0.035, -1.25, 0.85, 2.66, 2.74);
  }
  // Frameless tempered glass back panel
  rotBox(M.glass, a, -hL + 0.58, hL - 0.58, 0.76, 0.80, 0.22, 2.48);
  // Slim vertical MUPI city map & schedule lightbox at end
  rotBox(M.anthracite, a, hL - 1.25, hL - 0.12, -0.58, 0.78, 0.06, 2.52);
  rotBox(M.mupi, a, hL - 1.16, hL - 0.21, -0.50, 0.70, 0.40, 2.26);
  // Minimalist cantilevered bench
  rotBox(M.oak, a, -hL + 0.85, hL - 1.55, 0.20, 0.62, 0.46, 0.53);
  for (const bu of [-hL + 1.4, hL - 2.1]) rotBox(M.anthracite, a, bu - 0.035, bu + 0.035, 0.34, 0.50, 0, 0.46);
  // Slender TUS arrival totem
  addTusTotem(a, -hL - 0.42, -0.45, sk);
};

// 3. Parada Especial de La Magdalena & Plaza de Italia (Santander heritage dark-green cast-iron & glass coastal pavilion)
const drawHeritageCoastal = (m, { pitched = true } = {}) => {
  const L = m.length, hL = L / 2, a = m.angle, sk = m.skirt;
  // Subtle weathered limestone pavement pad
  rotBox(M.stone, a, -hL - 0.15, hL + 0.15, -1.15, 1.02, sk, 0.12);
  // Low limestone rear curb (0.55 m) + slender heritage dark-green cast-iron columns (9 cm)
  rotBox(M.stone, a, -hL + 0.1, hL - 0.1, 0.74, 0.94, 0.12, 0.58);
  const cols = 4;
  for (let i = 0; i < cols; i++) {
    const u = -hL + 0.2 + (i / (cols - 1)) * (L - 0.4);
    rotCyl(M.tusGreen, a, u, 0.82, 0.055, 0.12, 2.68, 8);
    if (i === 0 || i === cols - 1) rotCyl(M.tusGreen, a, u, -0.86, 0.055, 0.12, 2.68, 8);
  }
  // Delicate glazed windbreak back & side panels framed in Santander dark green
  rotBox(M.glass, a, -hL + 0.22, hL - 0.22, 0.80, 0.85, 0.58, 2.58);
  rotBox(M.glass, a, -hL + 0.18, -hL + 0.23, -0.82, 0.82, 0.58, 2.58);
  rotBox(M.glass, a, hL - 0.23, hL - 0.18, -0.82, 0.82, 0.58, 2.58);
  // Ornamental dark-green iron cornice & graceful curved/pitched slate-and-glass roof
  rotBox(M.tusGreen, a, -hL - 0.18, hL + 0.18, -1.12, 1.04, 2.62, 2.76);
  const roofMat = pitched ? M.slate : M.glass;
  curvedCanopy(roofMat, M.oak, M.tusGreen, a, -hL - 0.22, hL + 0.22, [
    [-1.18, 2.80, 2.74],
    [-0.55, 3.24, 3.16],
    [0.0, 3.42, 3.34],
    [0.55, 3.24, 3.16],
    [1.10, 2.80, 2.74]
  ]);
  // Subtle dark-green ornamental ridge crest
  rotBox(M.tusGreen, a, -hL, hL, -0.04, 0.04, 3.42, 3.55);
  // Slatted teak bench on dark-green iron legs
  rotBox(M.oak, a, -hL + 0.55, hL - 0.55, 0.22, 0.64, 0.48, 0.55);
  for (const bu of [-hL + 1.0, 0, hL - 1.0]) rotBox(M.tusGreen, a, bu - 0.035, bu + 0.035, 0.34, 0.52, 0.12, 0.48);
  // Slender heritage dark-green TUS arrival post
  addTusTotem(a, -hL - 0.52, -0.45, sk, { heritage: true });
};

// 4. Standard Realistic Santander TUS Smart Shelter (slim matte-anthracite, silver aluminum & tempered glass)
const drawStandardTus = (m) => {
  const L = m.length, hL = L / 2, a = m.angle, sk = m.skirt;
  // Thin slightly arched aluminum & glass canopy (human-scale 2.58 m)
  curvedCanopy(M.aluminum, M.glass, M.anthracite, a, -hL, hL, [
    [-1.15, 2.58, 2.51],
    [-0.25, 2.68, 2.60],
    [0.88, 2.52, 2.45]
  ]);
  for (const u of [-hL + 0.4, 0, hL - 0.4]) {
    rotCyl(M.anthracite, a, u, 0.72, 0.05, sk, 2.48, 8);
  }
  rotBox(M.glass, a, -hL + 0.42, hL - 0.42, 0.70, 0.74, 0.20, 2.38);
  // Slim backlit MUPI timetable box on one end
  rotBox(M.anthracite, a, hL - 1.08, hL - 0.12, -0.54, 0.72, 0.05, 2.42);
  rotBox(M.mupi, a, hL - 1.00, hL - 0.20, -0.48, 0.66, 0.38, 2.18);
  // Slim bench
  rotBox(M.oak, a, -hL + 0.6, hL - 1.35, 0.18, 0.58, 0.45, 0.51);
  for (const bu of [-hL + 1.0, hL - 1.7]) rotBox(M.anthracite, a, bu - 0.03, bu + 0.03, 0.30, 0.46, 0, 0.45);
  // Slim TUS stop post
  addTusTotem(a, -hL - 0.40, -0.40, sk);
};

// 5. Parada Histórica de San Martín (w718085986) — real stone & Santander dark-green iron coastal waiting pavilion
const drawSanMartinHistoric = (m) => {
  const sk = m.skirt;
  for (const p of m.parts) {
    prism(M.stone, p.pts, sk, 0.24, { roof: M.stone });
    const o = ccw(p.pts);
    o.forEach(([x, y]) => {
      prism(M.stone, [[x - 0.28, y - 0.28], [x + 0.28, y - 0.28], [x + 0.28, y + 0.28], [x - 0.28, y + 0.28]], sk, 1.05);
      prism(M.tusGreen, [[x - 0.10, y - 0.10], [x + 0.10, y - 0.10], [x + 0.10, y + 0.10], [x - 0.10, y + 0.10]], 1.05, 2.95);
    });
    walls(M.stone, shrink(o, 0.94), 0.24, 0.92);
    walls(M.glass, shrink(o, 0.95), 0.92, 2.85);
    prism(M.tusGreen, p.pts, 2.85, 3.05, { roof: M.tile });
    hipRoof(M.tile, p.pts, 3.05, 4.45, 0.30);
    prism(M.oak, shrink(o, 0.50), 0.24, 0.72);
  }
};

// 6. Oficina de Atención al Usuario del TUS (w709583540 — Edificio La Paz, realistic ~21 m height, tasteful civic ground floor)
const drawTusOffice = (m) => {
  const sk = m.skirt;
  for (const p of m.parts) {
    // Clamp Catastro outlier spike (38 m) to authentic 6-story Plaza del Ayuntamiento height (~20–22 m)
    const top = min(max(p.top, 17.5), 22.0);
    prism(M.plinth, p.pts, sk, 3.8, { roof: M.sandstone });
    addWindows(M.darkGlass, p.pts, [[0.4, 3.2]], { spacing: 3.4, width: 2.3, minEdge: 4.5 });
    // Subtle dark Santander-green & aluminum municipal TUS office canopy frieze
    walls(M.tusGreen, p.pts, 3.45, 3.88);
    walls(M.aluminum, p.pts, 3.88, 4.02);
    prism(M.sandstone, p.pts, 4.02, top, { roof: M.slate });
    walls(M.white, p.pts, top - 0.45, top + 0.28);
    const rows = [];
    for (let y = 5.0; y + 1.9 <= top - 0.7; y += 3.2) rows.push([y, y + 1.85]);
    addWindows(M.darkGlass, p.pts, rows, { spacing: 3.0, width: 1.35 });
    addGalerias(M.white, M.darkGlass, p.pts, 4.3, top - 0.55);
    hipRoof(M.slate, p.pts, top + 0.18, top + 3.2, 0.55);
  }
};

// 7. Glass pavilion (Acceso Aparcamiento Plaza del Ayuntamiento w1484874299)
const drawGlassPavilion = (m) => {
  const sk = m.skirt;
  for (const p of m.parts) {
    prism(M.stone, p.pts, sk, 0.2, { roof: M.glass });
    prism(M.glass, p.pts, 0.2, 3.1, { roof: M.anthracite });
    walls(M.anthracite, p.pts, 2.95, 3.22);
  }
};

// 8. Plaza del Ayuntamiento perimeter palaces (realistic heights clamped to authentic 6-7 story roofline)
const drawAyuntamientoPalace = (m) => {
  const sk = m.skirt;
  for (const p of m.parts) {
    const top = min(max(p.top, 17.0), 25.0);
    prism(M.plinth, p.pts, sk, 3.8, { roof: M.cream });
    addWindows(M.darkGlass, p.pts, [[0.45, 3.1]], { spacing: 3.6, width: 2.0, minEdge: 5.0 });
    prism(M.cream, p.pts, 3.8, top, { roof: M.slate });
    walls(M.white, p.pts, 3.65, 4.0);
    walls(M.white, p.pts, top - 0.45, top + 0.28);
    const rows = [];
    for (let y = 4.9; y + 1.9 <= top - 0.7; y += 3.2) rows.push([y, y + 1.85]);
    addWindows(M.darkGlass, p.pts, rows, { spacing: 3.1, width: 1.35 });
    addGalerias(M.white, M.darkGlass, p.pts, 4.2, top - 0.55);
    if (top >= 11) hipRoof(M.slate, p.pts, top + 0.18, top + 3.2, 0.55);
  }
};

if (!which || !MAP[which]) {
  console.error("Usage: node santander-tus.mjs <key> <out.glb>");
  process.exit(1);
}

const m = MAP[which];
switch (m.kind) {
  case "intercambiador": drawIntercambiador(m, which); break;
  case "foster_central": drawFosterCentral(m); break;
  case "magdalena_heritage": drawHeritageCoastal(m, { pitched: true }); break;
  case "casino_belle_epoque": drawHeritageCoastal(m, { pitched: false }); break;
  case "standard_tus": drawStandardTus(m); break;
  case "san_martin_historic": drawSanMartinHistoric(m); break;
  case "tus_office": drawTusOffice(m); break;
  case "glass_pavilion": drawGlassPavilion(m); break;
  case "ayuntamiento_palace": drawAyuntamientoPalace(m); break;
  default: throw new Error("Unknown kind: " + m.kind);
}
writeFileSync(file, glb(s));
