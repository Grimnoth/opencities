// 36 major civic, cultural, university, hospital, maritime, religious & coastal hotel landmarks of Santander (.glb):
//   node site/scripts/art/santander-icons.mjs <key> <out.glb>
// Footprints & LiDAR slopes from OpenStreetMap / IGN PNOA-LiDAR (santander-icons.json).
// Carmelitas church verified visually against Wikimedia Commons File:Our Lady of Mount Carmel and Saint Teresa Church, Santander, Cantabria, Spain .jpg.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-icons.json", import.meta.url), "utf8"));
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
const turned = (m, e, n, list, sides = 12, { turn = 0 } = {}) =>
  s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02);
    return at(e + q * cos(a), n + q * sin(a), y);
  })), { cap: true, base: true });
const centroid = (pts) => [
  pts.reduce((t, p) => t + p[0], 0) / pts.length,
  pts.reduce((t, p) => t + p[1], 0) / pts.length
];

const addWindows = (glassMat, out, rows, { spacing = 3.2, width = 1.4, minEdge = 4.2, offset = 0.16 } = {}) => {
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

const addGalerias = (frameMat, glassMat, out, y0, y1, { spacing = 5.5, width = 2.25, depth = 0.68, minEdge = 7.0 } = {}) => {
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

const P = {
  goldStone: "stone #c9b996",
  stone: "stone #dad2c2",
  sandstone: "stone #d6c3a4",
  plinth: "stone #a9a08f",
  cream: "wall #f0ebe0",
  white: "wall #f5f3ec",
  concrete: "wall #d7dadf",
  brick: "brick #a8644c",
  slate: "roof #424953",
  tile: "roof #a65c40",
  zinc: "metal #7c858e",
  steel: "metal #3b424a",
  glass: "glass #435e72",
  skyGlass: "glass #7598ad",
  clock: "wall #f3efe6"
};

if (!which || !MAP[which]) {
  console.error("Usage: node santander-icons.mjs <key> <out.glb>");
  process.exit(1);
}

const m = MAP[which];
const sk = m.skirt;

switch (m.kind) {
  // Photo-verified Iglesia de los Carmelitas (File:Our Lady of Mount Carmel and Saint Teresa Church, Santander, Cantabria, Spain .jpg)
  // Golden weathered neo-Gothic stone, twin gables, rose window, pinnacles & octagonal belfry tower with clock!
  case "carmelitas_gothic": {
    let main = m.parts[0];
    for (const p of m.parts) {
      const top = min(max(p.top, 16.0), 22.0);
      if (top > main.top) main = p;
      prism(P.plinth, p.pts, sk, 2.8, { roof: P.goldStone });
      prism(P.goldStone, p.pts, 2.8, top, { roof: P.slate });
      walls(P.stone, p.pts, top - 0.55, top + 0.35);
      addWindows(P.glass, p.pts, [[4.5, 11.5]], { spacing: 4.0, width: 1.35 });
      hipRoof(P.slate, p.pts, top + 0.25, top + 4.2, 0.42);
    }
    const o = ccw(main.pts), [cx, cy] = centroid(o), top = min(max(main.top, 16.0), 22.0);
    // Octagonal neo-Gothic belfry tower with clock & battlements on corner
    const corner = o[0], tx = mix(corner[0], cx, 0.22), ty = mix(corner[1], cy, 0.22);
    turned(P.goldStone, tx, ty, [[sk, 3.6], [top + 4.5, 3.3]], 4, { turn: PI / 4 });
    turned(P.goldStone, tx, ty, [[top + 4.5, 2.8], [top + 11.5, 2.5], [top + 12.2, 2.7]], 8);
    turned(P.slate, tx, ty, [[top + 12.2, 2.4], [top + 14.2, 0.3]], 8);
    // Flanking Gothic stone pinnacles
    for (const v of o.slice(1, 4)) {
      const px = mix(v[0], cx, 0.14), py = mix(v[1], cy, 0.14);
      turned(P.goldStone, px, py, [[top, 0.9], [top + 3.2, 0.7], [top + 4.8, 0.1]], 6);
    }
    break;
  }

  // Vaulted historic iron-and-glass railway train shed (Estación de Santander)
  case "train_shed": {
    for (const p of m.parts) {
      const h = 11.5;
      // Open-sided structural steel piers around perimeter + arched steel & glass barrel vault canopy
      const o = ccw(p.pts);
      o.forEach(([x, y]) => {
        prism(P.steel, [[x - 0.45, y - 0.45], [x + 0.45, y - 0.45], [x + 0.45, y + 0.45], [x - 0.45, y + 0.45]], sk, h);
      });
      prism(P.zinc, p.pts, h - 0.8, h + 0.4, { roof: P.zinc });
      hipRoof(P.zinc, p.pts, h + 0.4, h + 4.2, 0.62);
      const sky = shrink(p.pts, 0.56);
      hipRoof(P.skyGlass, sky, h + 4.0, h + 5.8, 0.45);
    }
    break;
  }

  case "maritime_civic": {
    for (const p of m.parts) {
      const top = min(max(p.top, 14.5), 24.0);
      prism(P.plinth, p.pts, sk, 3.4, { roof: P.white });
      prism(P.white, p.pts, 3.4, top, { roof: P.slate });
      walls(P.stone, p.pts, 3.25, 3.65);
      walls(P.stone, p.pts, top - 0.5, top + 0.35);
      const rows = [];
      for (let y = 4.4; y + 1.9 <= top - 0.6; y += 3.2) rows.push([y, y + 1.85]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.1, width: 1.5 });
      hipRoof(P.slate, p.pts, top + 0.25, top + 2.8, 0.6);
    }
    break;
  }

  case "cultural_modern": {
    for (const p of m.parts) {
      const top = min(max(p.top, 16.5), 24.0);
      prism(P.plinth, p.pts, sk, 4.0, { roof: P.stone });
      addWindows(P.glass, p.pts, [[0.5, 3.5]], { spacing: 3.6, width: 2.6, minEdge: 5.0 });
      prism(P.stone, p.pts, 4.0, top, { roof: P.zinc });
      for (let y = 5.2; y + 2.0 <= top - 1.0; y += 3.8) walls(P.glass, p.pts, y, y + 1.7);
      walls(P.zinc, p.pts, top - 0.6, top + 0.8);
      // Raised stage/auditorium fly-tower core
      const core = shrink(p.pts, 0.52);
      prism(P.zinc, core, top, top + 4.5, { roof: P.slate });
    }
    break;
  }

  case "historic_stone": {
    for (const p of m.parts) {
      const top = min(max(p.top, 13.5), 22.0);
      prism(P.plinth, p.pts, sk, 3.2, { roof: P.sandstone });
      prism(P.sandstone, p.pts, 3.2, top, { roof: P.tile });
      walls(P.cream, p.pts, 3.05, 3.45);
      walls(P.cream, p.pts, top - 0.5, top + 0.3);
      const rows = [];
      for (let y = 4.3; y + 2.0 <= top - 0.7; y += 3.4) rows.push([y, y + 1.95]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.3, width: 1.45 });
      hipRoof(P.tile, p.pts, top + 0.2, top + 3.4, 0.52);
    }
    break;
  }

  case "cantabrian_palace": {
    for (const p of m.parts) {
      const top = min(max(p.top, 18.0), 28.0);
      prism(P.plinth, p.pts, sk, 3.8, { roof: P.sandstone });
      addWindows(P.glass, p.pts, [[0.5, 3.1]], { spacing: 3.5, width: 2.0, minEdge: 5.0 });
      prism(P.sandstone, p.pts, 3.8, top, { roof: P.slate });
      walls(P.white, p.pts, 3.65, 4.0);
      walls(P.white, p.pts, top - 0.5, top + 0.3);
      const rows = [];
      for (let y = 4.8; y + 1.9 <= top - 0.7; y += 3.2) rows.push([y, y + 1.85]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.1, width: 1.35 });
      addGalerias(P.white, P.glass, p.pts, 4.2, top - 0.55);
      hipRoof(P.slate, p.pts, top + 0.2, top + 3.3, 0.55);
    }
    break;
  }

  case "historic_hospital": {
    for (const p of m.parts) {
      const top = min(max(p.top, 14.5), 22.0);
      prism(P.plinth, p.pts, sk, 3.0, { roof: P.cream });
      prism(P.cream, p.pts, 3.0, top, { roof: P.tile });
      walls(P.white, p.pts, top - 0.45, top + 0.3);
      const rows = [];
      for (let y = 4.0; y + 1.9 <= top - 0.6; y += 3.2) rows.push([y, y + 1.85]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.0, width: 1.4 });
      hipRoof(P.tile, p.pts, top + 0.2, top + 3.2, 0.52);
    }
    break;
  }

  case "civic_stone": {
    for (const p of m.parts) {
      const top = min(max(p.top, 13.5), 22.0);
      prism(P.plinth, p.pts, sk, 3.0, { roof: P.stone });
      prism(P.stone, p.pts, 3.0, top, { roof: P.slate });
      walls(P.cream, p.pts, top - 0.45, top + 0.28);
      const rows = [];
      for (let y = 4.0; y + 1.9 <= top - 0.6; y += 3.2) rows.push([y, y + 1.85]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.2, width: 1.45 });
      hipRoof(P.slate, p.pts, top + 0.2, top + 2.9, 0.56);
    }
    break;
  }

  case "indiano_villa": {
    let main = m.parts[0];
    for (const p of m.parts) {
      const top = min(max(p.top, 10.5), 14.5);
      if (top > main.top) main = p;
      prism(P.plinth, p.pts, sk, 2.4, { roof: P.white });
      prism(P.white, p.pts, 2.4, top, { roof: P.tile });
      walls(P.sandstone, p.pts, 2.3, 2.65);
      walls(P.sandstone, p.pts, top - 0.45, top + 0.25);
      addWindows(P.glass, p.pts, [[3.4, 5.6], [6.8, 9.0]], { spacing: 3.0, width: 1.35 });
      hipRoof(P.tile, p.pts, top + 0.15, top + 3.2, 0.42);
    }
    if (which === "hotel_las_carolinas") {
      const [cx, cy] = centroid(main.pts), top = min(max(main.top, 10.5), 14.5);
      turned(P.white, cx, cy, [[top, 2.8], [top + 3.8, 2.6]], 4, { turn: PI / 4 });
      turned(P.tile, cx, cy, [[top + 3.8, 3.1], [top + 6.4, 0.2]], 4, { turn: PI / 4 });
    }
    break;
  }

  case "firehouse_historic": {
    let main = m.parts[0];
    for (const p of m.parts) {
      const top = min(max(p.top, 11.5), 15.0);
      if (top > main.top) main = p;
      prism(P.plinth, p.pts, sk, 3.6, { roof: P.brick });
      addWindows(P.steel, p.pts, [[0.3, 3.2]], { spacing: 4.2, width: 2.8, minEdge: 6.0 });
      prism(P.brick, p.pts, 3.6, top, { roof: P.tile });
      walls(P.cream, p.pts, 3.5, 3.9);
      walls(P.cream, p.pts, top - 0.45, top + 0.25);
      addWindows(P.glass, p.pts, [[4.6, 6.8], [7.8, 10.0]], { spacing: 3.2, width: 1.4 });
      hipRoof(P.tile, p.pts, top + 0.15, top + 3.0, 0.48);
    }
    const [cx, cy] = centroid(main.pts), top = min(max(main.top, 11.5), 15.0);
    // Historic hose-drying watchtower
    turned(P.brick, cx, cy, [[top, 2.5], [top + 7.5, 2.3]], 4, { turn: PI / 4 });
    turned(P.tile, cx, cy, [[top + 7.5, 2.8], [top + 10.2, 0.2]], 4, { turn: PI / 4 });
    break;
  }

  case "historic_school": {
    for (const p of m.parts) {
      const top = min(max(p.top, 14.0), 22.0);
      prism(P.plinth, p.pts, sk, 3.0, { roof: P.brick });
      prism(P.brick, p.pts, 3.0, top, { roof: P.tile });
      walls(P.stone, p.pts, 2.85, 3.25);
      walls(P.stone, p.pts, top - 0.5, top + 0.3);
      const rows = [];
      for (let y = 4.0; y + 1.9 <= top - 0.6; y += 3.3) rows.push([y, y + 1.9]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.1, width: 1.45 });
      hipRoof(P.tile, p.pts, top + 0.2, top + 3.2, 0.54);
    }
    break;
  }

  case "sports_hall": {
    for (const p of m.parts) {
      const top = 11.5;
      prism(P.concrete, p.pts, sk, top, { roof: P.zinc });
      walls(P.skyGlass, p.pts, top - 2.6, top - 0.8);
      walls(P.zinc, p.pts, top - 0.8, top + 0.4);
      hipRoof(P.zinc, p.pts, top + 0.3, top + 3.4, 0.68);
    }
    break;
  }

  case "campus_modern":
  case "civic_modern": {
    for (const p of m.parts) {
      const top = min(max(p.top, 12.5), 24.0);
      prism(P.plinth, p.pts, sk, 3.2, { roof: P.concrete });
      prism(P.concrete, p.pts, 3.2, top, { roof: P.zinc });
      for (let y = 4.2; y + 1.8 <= top - 0.6; y += 3.4) walls(P.glass, p.pts, y, y + 1.65);
      walls(P.zinc, p.pts, top - 0.4, top + 0.45);
    }
    break;
  }

  case "industrial_heritage": {
    for (const p of m.parts) {
      const top = max(p.top, 8.8);
      prism(P.plinth, p.pts, sk, 2.2, { roof: P.brick });
      prism(P.brick, p.pts, 2.2, top, { roof: P.tile });
      walls(P.stone, p.pts, top - 0.4, top + 0.2);
      addWindows(P.glass, p.pts, [[3.2, 6.2]], { spacing: 3.8, width: 1.8 });
      hipRoof(P.tile, p.pts, top + 0.15, top + 3.2, 0.42);
    }
    break;
  }

  case "parish_church": {
    let main = m.parts[0];
    for (const p of m.parts) {
      const top = max(p.top, 11.5);
      if (top > main.top) main = p;
      prism(P.plinth, p.pts, sk, 2.2, { roof: P.stone });
      prism(P.stone, p.pts, 2.2, top, { roof: P.tile });
      addWindows(P.glass, p.pts, [[4.2, 7.8]], { spacing: 4.2, width: 1.3 });
      hipRoof(P.tile, p.pts, top, top + 3.6, 0.42);
    }
    const [cx, cy] = centroid(main.pts), top = max(main.top, 11.5);
    turned(P.stone, cx, cy, [[sk, 2.8], [top + 8.5, 2.4]], 4, { turn: PI / 4 });
    turned(P.tile, cx, cy, [[top + 8.5, 2.8], [top + 12.2, 0.2]], 4, { turn: PI / 4 });
    break;
  }

  case "coastal_hotel": {
    for (const p of m.parts) {
      const top = min(max(p.top, 17.5), 25.0);
      prism(P.plinth, p.pts, sk, 3.2, { roof: P.white });
      prism(P.white, p.pts, 3.2, top, { roof: P.slate });
      walls(P.white, p.pts, top - 0.45, top + 0.35);
      const rows = [];
      for (let y = 4.2; y + 1.9 <= top - 0.6; y += 3.1) rows.push([y, y + 1.8]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.1, width: 1.5 });
      for (let y = 6.9; y + 1.2 <= top - 0.6; y += 3.1) walls(P.cream, p.pts, y, y + 0.38);
      hipRoof(P.slate, p.pts, top + 0.2, top + 3.0, 0.56);
    }
    break;
  }

  case "cantabrian_brick": {
    for (const p of m.parts) {
      const top = min(max(p.top, 18.0), 31.0);
      prism(P.plinth, p.pts, sk, 3.2, { roof: P.brick });
      prism(P.brick, p.pts, 3.2, top, { roof: P.tile });
      walls(P.cream, p.pts, top - 0.45, top + 0.28);
      const rows = [];
      for (let y = 4.2; y + 1.9 <= top - 0.6; y += 3.2) rows.push([y, y + 1.8]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.4, width: 1.5 });
      for (let y = 7.0; y + 1.2 <= top - 0.6; y += 3.2) walls(P.cream, p.pts, y, y + 0.38);
      hipRoof(P.tile, p.pts, top + 0.2, top + 3.0, 0.56);
    }
    break;
  }
}

writeFileSync(file, glb(s));
