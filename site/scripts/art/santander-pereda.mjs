// 26 architectural 3D models covering the entire Paseo de Pereda waterfront (west to Puertochico):
//   node site/scripts/art/santander-pereda.mjs <key> <out.glb>
// Footprints from OpenStreetMap (santander-pereda.json). Detailed after Wikimedia Commons File:Paseo Pereda - Santander.jpg.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-pereda.json", import.meta.url), "utf8"));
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
const hash = (str) => {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

const addWindows = (glassMat, out, rows, { spacing = 3.1, width = 1.35, minEdge = 4.2, offset = 0.16 } = {}) => {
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

// Classic Paseo de Pereda white glazed miradores (galerías acristaladas)
const addGalerias = (frameMat, glassMat, out, y0, y1, { spacing = 5.4, width = 2.35, depth = 0.78, minEdge = 7.0 } = {}) => {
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

const WALLS = [
  "stone #dec9a5",
  "wall #efe8d8",
  "stone #d4bd98",
  "wall #f3eee2",
  "stone #e2d8c5",
  "wall #e8d8be"
];
const PLINTH = "stone #b4aa98";
const WHITE = "wall #f6f4ee";
const SLATE = "roof #3d444e";
const TILE = "roof #aa5b3e";
const GLASS = "glass #385266";
const SHOP = "glass #2a3d4d";
const IRON = "metal #2d3238";

if (!which || !MAP[which]) {
  console.error("Usage: node santander-pereda.mjs <pereda_01..pereda_26> <out.glb>");
  process.exit(1);
}

const m = MAP[which];
const r = hash(m.id);
const wallMat = WALLS[floor(r * WALLS.length)];
const roofMat = r < 0.72 ? SLATE : TILE;
const skirt = m.slope.skirt;

for (const p of m.parts) {
  const top = max(p.top, 14.5);
  // Ground-floor stone arcade & lively shopfront windows
  prism(PLINTH, p.pts, skirt, 3.8, { roof: wallMat });
  addWindows(SHOP, p.pts, [[0.5, 3.1]], { spacing: 3.8, width: 2.2, minEdge: 5.0 });
  // Main sandstone/cream body
  prism(wallMat, p.pts, 3.8, top, { roof: roofMat });
  // Cornice bands & iron balcony stringcourses
  walls(WHITE, p.pts, 3.65, 4.05);
  walls(WHITE, p.pts, top - 0.5, top + 0.3);
  const rows = [];
  for (let y = 4.8; y + 1.9 <= top - 0.7; y += 3.2) rows.push([y, y + 1.85]);
  addWindows(GLASS, p.pts, rows, { spacing: 3.0, width: 1.35 });
  // Signature Santander white projecting galerías acristaladas
  if (top >= 12) addGalerias(WHITE, GLASS, p.pts, 4.1, top - 0.55);
  // Dark wrought-iron balcony trim along second floor
  walls(IRON, p.pts, 7.1, 7.45);
  // Steep dark slate mansard or red-clay hipped roof + attic dormer band
  if (top >= 10) {
    const rise = roofMat === SLATE ? 3.5 : 3.0;
    hipRoof(roofMat, p.pts, top + 0.2, top + rise, 0.56);
  }
}

writeFileSync(file, glb(s));
