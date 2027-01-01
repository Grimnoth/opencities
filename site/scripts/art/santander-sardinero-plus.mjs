// 24 architectural 3D models enriching El Sardinero, Primera & Segunda Playa, Piquío, Mesones & Reina Victoria:
//   node site/scripts/art/santander-sardinero-plus.mjs <key> <out.glb>
// Footprints from OpenStreetMap (santander-sardinero-plus.json).
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-sardinero-plus.json", import.meta.url), "utf8"));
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
const turned = (m, e, n, list, sides = 14) =>
  s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * 2 * PI, q = max(r, 0.02);
    return at(e + q * cos(a), n + q * sin(a), y);
  })), { cap: true, base: true });
const centroid = (pts) => [
  pts.reduce((t, p) => t + p[0], 0) / pts.length,
  pts.reduce((t, p) => t + p[1], 0) / pts.length
];
const hash = (str) => {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

const addWindows = (glassMat, out, rows, { spacing = 3.3, width = 1.45, minEdge = 4.5, offset = 0.16 } = {}) => {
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

const PAL = {
  white: "wall #f5f3ed",
  cream: "wall #ede6d8",
  sandstone: "stone #d9c8ab",
  plinth: "stone #b5ab9a",
  brick: "brick #b8694c",
  slate: "roof #424954",
  tile: "roof #b05e41",
  glass: "glass #38556a",
  balcony: "wall #f8f7f3"
};

if (!which || !MAP[which]) {
  console.error("Usage: node santander-sardinero-plus.mjs <key> <out.glb>");
  process.exit(1);
}

const m = MAP[which];
const r = hash(m.id);
const skirt = m.slope.skirt;

if (m.kind === "coastal_grand") {
  const wall = r < 0.55 ? PAL.white : PAL.cream;
  const roof = r < 0.65 ? PAL.slate : PAL.tile;
  for (const p of m.parts) {
    const top = max(p.top, 9.5);
    prism(PAL.plinth, p.pts, skirt, 2.8, { roof: wall });
    prism(wall, p.pts, 2.8, top, { roof });
    walls(PAL.balcony, p.pts, top - 0.45, top + 0.3);
    const rows = [];
    for (let y = 3.8; y + 1.9 <= top - 0.6; y += 3.2) rows.push([y, y + 1.85]);
    addWindows(PAL.glass, p.pts, rows, { spacing: 3.4, width: 1.55, minEdge: 5.5 });
    for (let y = 6.6; y + 1.4 <= top - 0.6; y += 3.2) walls(PAL.balcony, p.pts, y, y + 0.45);
    if (top >= 9.0) hipRoof(roof, p.pts, top + 0.2, top + 2.9, 0.58);
  }
} else if (m.kind === "coastal_brick") {
  const roof = r < 0.5 ? PAL.slate : PAL.tile;
  for (const p of m.parts) {
    const top = max(p.top, 9.5);
    prism(PAL.plinth, p.pts, skirt, 2.8, { roof: PAL.brick });
    prism(PAL.brick, p.pts, 2.8, top, { roof });
    walls(PAL.cream, p.pts, top - 0.45, top + 0.25);
    const rows = [];
    for (let y = 3.8; y + 1.9 <= top - 0.6; y += 3.2) rows.push([y, y + 1.85]);
    addWindows(PAL.glass, p.pts, rows, { spacing: 3.5, width: 1.5, minEdge: 5.5 });
    for (let y = 6.5; y + 1.4 <= top - 0.6; y += 3.2) walls(PAL.cream, p.pts, y, y + 0.42);
    if (top >= 9.0) hipRoof(roof, p.pts, top + 0.15, top + 2.8, 0.58);
  }
} else if (m.kind === "villa_palace") {
  const wall = r < 0.5 ? PAL.white : PAL.sandstone;
  const roof = r < 0.55 ? PAL.slate : PAL.tile;
  let main = m.parts[0];
  for (const p of m.parts) {
    const top = max(p.top, 10.2);
    if (top > main.top) main = p;
    prism(PAL.plinth, p.pts, skirt, 2.6, { roof: wall });
    prism(wall, p.pts, 2.6, top, { roof });
    walls(PAL.balcony, p.pts, 2.5, 2.9);
    walls(PAL.balcony, p.pts, top - 0.45, top + 0.3);
    const rows = [];
    for (let y = 3.6; y + 1.9 <= top - 0.6; y += 3.1) rows.push([y, y + 1.85]);
    addWindows(PAL.glass, p.pts, rows, { spacing: 3.0, width: 1.35, minEdge: 4.5 });
    hipRoof(roof, p.pts, top + 0.2, top + 3.4, 0.44);
  }
  const [cx, cy] = centroid(main.pts), top = max(main.top, 10.2);
  turned(wall, cx, cy, [[top, 2.8], [top + 3.6, 2.6]], 12);
  turned(roof, cx, cy, [[top + 3.6, 2.9], [top + 6.8, 0.2]], 12);
} else {
  // villa_belle: Belle Époque / Indiano coastal villas along Reina Victoria & El Sardinero
  const wall = r < 0.6 ? PAL.white : PAL.cream;
  const roof = r < 0.5 ? PAL.tile : PAL.slate;
  for (const p of m.parts) {
    const top = max(p.top, 8.8);
    prism(PAL.plinth, p.pts, skirt, 2.2, { roof: wall });
    prism(wall, p.pts, 2.2, top, { roof });
    walls(PAL.balcony, p.pts, top - 0.4, top + 0.25);
    const rows = [];
    for (let y = 3.1; y + 1.8 <= top - 0.5; y += 3.0) rows.push([y, y + 1.75]);
    addWindows(PAL.glass, p.pts, rows, { spacing: 2.9, width: 1.3, minEdge: 4.2 });
    hipRoof(roof, p.pts, top + 0.15, top + 3.1, 0.42);
  }
}

writeFileSync(file, glb(s));
