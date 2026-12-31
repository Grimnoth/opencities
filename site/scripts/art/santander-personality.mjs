// 15 signature Santander architectural personality models (.glb):
//   node site/scripts/art/santander-personality.mjs <name> .cache/glbs/personality/<name>.glb
// Footprints & LiDAR slopes from OpenStreetMap / IGN PNOA-LiDAR (santander-personality.json).
// Architectural detailing informed by Wikimedia Commons photographs (File:Paseo Pereda - Santander.jpg, File:Ntra Sra Consolacion@Santander.jpg).
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-personality.json", import.meta.url), "utf8"));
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
const hipRoof = (m, out, y0, y1, inset = 0.56) => {
  const o = ccw(out), top = shrink(o, inset);
  o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s.quad(m, at(...p, y0), at(...q, y0), at(...top[(i + 1) % top.length], y1), at(...top[i], y1)); });
  lid(m, top, [], y1);
};
const turned = (m, e, n, list, sides = 16, { turn = 0, cap = true, base = true } = {}) =>
  s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02);
    return at(e + q * cos(a), n + q * sin(a), y);
  })), { cap, base });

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

// Signature Santander projecting white wooden/glass "galerías acristaladas" (miradores)
const addGalerias = (frameMat, glassMat, out, y0, y1, { spacing = 5.6, width = 2.4, depth = 0.72, minEdge = 7.5 } = {}) => {
  const o = ccw(out);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length], dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) return;
    const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
    const count = max(1, floor((len - 2.2) / spacing)), step = (len - 2.2) / count;
    for (let k = 0; k < count; k++) {
      const c = 1.1 + (k + 0.5) * step;
      const b0 = [p[0] + ux * (c - width / 2), p[1] + uy * (c - width / 2)];
      const b1 = [p[0] + ux * (c + width / 2), p[1] + uy * (c + width / 2)];
      const f0 = [b0[0] + nx * depth, b0[1] + ny * depth];
      const f1 = [b1[0] + nx * depth, b1[1] + ny * depth];
      const box = [b0, f0, f1, b1];
      prism(frameMat, box, y0, y1, { roof: frameMat });
      // Glazed front pane slightly proud of white frame
      const g0 = [f0[0] + ux * 0.22 + nx * 0.15, f0[1] + uy * 0.22 + ny * 0.15];
      const g1 = [f1[0] - ux * 0.22 + nx * 0.15, f1[1] - uy * 0.22 + ny * 0.15];
      for (let y = y0 + 0.45; y + 2.2 <= y1; y += 3.2) {
        s.quad(glassMat, at(...g0, y), at(...g1, y), at(...g1, y + 2.15), at(...g0, y + 2.15));
      }
    }
  });
};

const PAL = {
  stone: "stone #dfd6c4",
  sandstone: "stone #d6c3a4",
  cream: "wall #f1ebe0",
  white: "wall #f6f4ee",
  plinth: "stone #a99f8e",
  trim: "stone #ebe4d6",
  brick: "brick #b56549",
  timber: "wood #6e322e",
  slate: "roof #3d444e",
  slateLight: "roof #535b66",
  tile: "roof #ad5c3f",
  copper: "metal #6e9285",
  glass: "glass #395266",
  darkWood: "wood #4f3a2c",
  iron: "metal #2d3238"
};

const centroid = (pts) => [
  pts.reduce((t, p) => t + p[0], 0) / pts.length,
  pts.reduce((t, p) => t + p[1], 0) / pts.length
];

// Generic Cantabrian palace builder (sandstone/cream + projecting white galerías + slate mansard/hipped roof)
const cantabrianPalace = (key, { wall = PAL.sandstone, plinth = PAL.plinth, roof = PAL.slate, trim = PAL.white, galerias = true, roofRise = 3.6, cupola = false, spires = false, minH = 12 }) => {
  const m = MAP[key], skirt = m.slope.skirt;
  let tallest = m.parts[0];
  for (const p of m.parts) {
    const top = max(p.top, minH);
    if (top > tallest.top) tallest = p;
    prism(plinth, p.pts, skirt, 3.6, { roof: wall });
    prism(wall, p.pts, 3.6, top, { roof });
    walls(trim, p.pts, 3.4, 3.9);
    walls(trim, p.pts, top - 0.55, top + 0.3);
    const rows = [];
    for (let y = 4.6; y + 2.0 <= top - 0.8; y += 3.2) rows.push([y, y + 1.85]);
    addWindows(PAL.glass, p.pts, rows, { spacing: 3.1, width: 1.35 });
    if (galerias && top >= 13) addGalerias(PAL.white, PAL.glass, p.pts, 4.0, top - 0.6);
    if (top >= 10 && roofRise > 0) hipRoof(roof, p.pts, top + 0.15, top + roofRise, 0.55);
  }
  if (cupola && tallest) {
    const [cx, cy] = centroid(tallest.pts), top = max(tallest.top, minH);
    const r = min(6.2, max(3.6, min(m.w, m.d) * 0.12));
    turned(PAL.cream, cx, cy, [[top, r * 1.08], [top + 3.4, r], [top + 3.7, r * 1.06]], 16);
    turned(PAL.slate, cx, cy, [[top + 3.7, r * 1.02], [top + 5.8, r * 0.82], [top + 7.4, r * 0.38], [top + 8.3, 0.45]], 16);
    turned(PAL.copper, cx, cy, [[top + 8.3, 0.48], [top + 9.8, 0.18], [top + 10.8, 0.04]], 10);
  }
  if (spires && tallest) {
    const o = ccw(tallest.pts), top = max(tallest.top, minH);
    const [cx, cy] = centroid(o);
    // Corner slate spires on the outermost 4 vertices
    const corners = [...o].sort((a, b) => hypot(b[0] - cx, b[1] - cy) - hypot(a[0] - cx, a[1] - cy)).slice(0, 4);
    for (const [vx, vy] of corners) {
      const px = mix(vx, cx, 0.14), py = mix(vy, cy, 0.14);
      turned(PAL.stone, px, py, [[top, 2.2], [top + 2.8, 2.0]], 8);
      turned(PAL.slate, px, py, [[top + 2.8, 2.1], [top + 6.4, 0.25], [top + 7.4, 0.04]], 8);
    }
  }
};

const draw = {
  // 1. Edificio La Equitativa (w705916205) — neoclassical corner palace with domed rotunda
  equitativa: () => cantabrianPalace("equitativa", {
    wall: PAL.cream, plinth: PAL.stone, roof: PAL.slate, trim: PAL.white, galerias: true, roofRise: 3.4, cupola: true, minH: 18
  }),

  // 2. Edificio Simeón (w710471304) — Plaza del Ayuntamiento landmark with slate mansards & corner dome
  simeon: () => cantabrianPalace("simeon", {
    wall: PAL.sandstone, plinth: PAL.plinth, roof: PAL.slate, trim: PAL.white, galerias: true, roofRise: 3.8, cupola: true, minH: 18
  }),

  // 3. Edificio de Ministerios (w705061060) — Herrerian government palace with slate roofs & corner spires
  ministerios: () => cantabrianPalace("ministerios", {
    wall: PAL.stone, plinth: PAL.plinth, roof: PAL.slate, trim: PAL.cream, galerias: false, roofRise: 4.2, spires: true, minH: 20
  }),

  // 4. Casa de Piedra (w704764825) — Paseo de Pereda stone palace with projecting white galerías
  casapiedra: () => cantabrianPalace("casapiedra", {
    wall: PAL.sandstone, plinth: PAL.plinth, roof: PAL.slate, trim: PAL.white, galerias: true, roofRise: 3.2, minH: 16
  }),

  // 5. Villa Iris (w788962328) — Fundación Botín's iconic white Belle Époque exhibition villa
  villairis: () => {
    const m = MAP.villairis, skirt = m.slope.skirt;
    for (const p of m.parts) {
      const top = max(p.top, 11.2);
      prism(PAL.stone, p.pts, skirt, 2.2, { roof: PAL.white });
      prism(PAL.white, p.pts, 2.2, top, { roof: PAL.slate });
      walls(PAL.trim, p.pts, 6.2, 6.6);
      walls(PAL.trim, p.pts, top - 0.45, top + 0.35);
      addWindows(PAL.glass, p.pts, [[3.0, 5.4], [7.2, 9.6]], { spacing: 3.0, width: 1.45 });
      hipRoof(PAL.slate, p.pts, top + 0.25, top + 3.4, 0.42);
    }
  },

  // 6. Casa de los Guardeses (w704279957) — Anglo-Norman stone & burgundy half-timber Magdalena gatehouse
  guardeses: () => {
    const m = MAP.guardeses, skirt = m.slope.skirt;
    for (const p of m.parts) {
      const top = max(p.top, 7.6);
      prism(PAL.stone, p.pts, skirt, 3.4, { roof: PAL.cream });
      prism(PAL.cream, p.pts, 3.4, top, { roof: PAL.tile });
      walls(PAL.timber, p.pts, 3.3, 3.65);
      walls(PAL.timber, p.pts, top - 0.4, top + 0.15);
      addWindows(PAL.glass, p.pts, [[4.1, 6.2]], { spacing: 2.8, width: 1.25 });
      hipRoof(PAL.tile, p.pts, top, top + 3.2, 0.34);
    }
  },

  // 7. Mercado de Puerto Chico (w781864358) — warm cream & brick market hall with clerestory skylight
  mercadopuertochico: () => {
    const m = MAP.mercadopuertochico, skirt = m.slope.skirt;
    for (const p of m.parts) {
      const top = max(p.top, 9.8);
      prism(PAL.plinth, p.pts, skirt, 2.4, { roof: PAL.cream });
      prism(PAL.cream, p.pts, 2.4, top, { roof: PAL.tile });
      walls(PAL.brick, p.pts, top - 0.8, top + 0.25);
      addWindows(PAL.glass, p.pts, [[3.2, 6.2], [7.0, 8.6]], { spacing: 3.4, width: 1.8 });
      hipRoof(PAL.tile, p.pts, top + 0.1, top + 2.6, 0.62);
      const sky = shrink(p.pts, 0.52);
      prism(PAL.glass, sky, top + 2.2, top + 3.8, { roof: PAL.slateLight });
    }
  },

  // 8. Mercado de Miranda (w788128045) — crisp white rationalist pavilion market on Alto de Miranda
  mercadomiranda: () => {
    const m = MAP.mercadomiranda, skirt = m.slope.skirt;
    for (const p of m.parts) {
      const top = max(p.top, 8.2);
      prism(PAL.stone, p.pts, skirt, 1.8, { roof: PAL.white });
      prism(PAL.white, p.pts, 1.8, top, { roof: PAL.white });
      walls(PAL.glass, p.pts, top - 2.2, top - 0.7);
      walls(PAL.white, p.pts, top - 0.7, top + 0.35);
      hipRoof(PAL.slateLight, p.pts, top + 0.2, top + 1.8, 0.5);
    }
  },

  // 9. La Gota de Leche (w723755411) — 1914 Montañés regionalist red brick & sandstone with corner tower
  gotaleche: () => {
    const m = MAP.gotaleche, skirt = m.slope.skirt;
    for (const p of m.parts) {
      const top = max(p.top, 11.4);
      prism(PAL.stone, p.pts, skirt, 3.0, { roof: PAL.brick });
      prism(PAL.brick, p.pts, 3.0, top, { roof: PAL.tile });
      walls(PAL.cream, p.pts, 2.9, 3.4);
      walls(PAL.cream, p.pts, top - 0.5, top + 0.25);
      addWindows(PAL.glass, p.pts, [[4.0, 6.2], [7.4, 9.6]], { spacing: 3.1, width: 1.4 });
      hipRoof(PAL.tile, p.pts, top + 0.1, top + 3.0, 0.45);
      const [cx, cy] = centroid(p.pts);
      const o = ccw(p.pts), corner = o[0];
      const tx = mix(corner[0], cx, 0.24), ty = mix(corner[1], cy, 0.24);
      turned(PAL.stone, tx, ty, [[skirt, 3.4], [top + 4.2, 3.2]], 4, { turn: PI / 4 });
      turned(PAL.tile, tx, ty, [[top + 4.2, 3.6], [top + 7.2, 0.2]], 4, { turn: PI / 4 });
    }
  },

  // 10. Palacete de Cortiguera (w733914757) — Montañés stone palace with corner torreón & red clay roof
  cortiguera: () => {
    const m = MAP.cortiguera, skirt = m.slope.skirt;
    for (const p of m.parts) {
      const top = max(p.top, 13.8);
      prism(PAL.plinth, p.pts, skirt, 3.4, { roof: PAL.sandstone });
      prism(PAL.sandstone, p.pts, 3.4, top, { roof: PAL.tile });
      walls(PAL.cream, p.pts, top - 0.45, top + 0.25);
      addWindows(PAL.glass, p.pts, [[4.4, 6.6], [7.8, 10.0], [11.0, 12.8]], { spacing: 3.0, width: 1.35 });
      hipRoof(PAL.tile, p.pts, top + 0.1, top + 3.2, 0.46);
      const [cx, cy] = centroid(p.pts);
      turned(PAL.sandstone, cx + 4.5, cy + 4.5, [[top - 2, 3.8], [top + 5.2, 3.6]], 4, { turn: PI / 4 });
      turned(PAL.tile, cx + 4.5, cy + 4.5, [[top + 5.2, 4.1], [top + 8.0, 0.25]], 4, { turn: PI / 4 });
    }
  },

  // 11. Convento de las Madres Clarisas de Santa Cruz (w710965461) — stone cloister convent & espadaña
  clarisas: () => {
    const m = MAP.clarisas, skirt = m.slope.skirt;
    let main = m.parts[0];
    for (const p of m.parts) {
      const top = max(p.top, 10.8);
      if (top > main.top) main = p;
      prism(PAL.plinth, p.pts, skirt, 2.8, { roof: PAL.stone });
      prism(PAL.stone, p.pts, 2.8, top, { roof: PAL.tile });
      addWindows(PAL.glass, p.pts, [[4.0, 6.0], [7.2, 9.2]], { spacing: 3.6, width: 1.2 });
      hipRoof(PAL.tile, p.pts, top, top + 3.0, 0.56);
    }
    const [cx, cy] = centroid(main.pts), top = max(main.top, 10.8);
    // Stone espadaña bell gable rising above convent chapel
    prism(PAL.stone, [[cx - 2.6, cy - 0.8], [cx + 2.6, cy - 0.8], [cx + 2.6, cy + 0.8], [cx - 2.6, cy + 0.8]], top + 1.5, top + 6.8, { roof: PAL.tile });
    prism(PAL.darkWood, [[cx - 1.5, cy - 0.9], [cx - 0.3, cy - 0.9], [cx - 0.3, cy + 0.9], [cx - 1.5, cy + 0.9]], top + 3.4, top + 5.5);
    prism(PAL.darkWood, [[cx + 0.3, cy - 0.9], [cx + 1.5, cy - 0.9], [cx + 1.5, cy + 0.9], [cx + 0.3, cy + 0.9]], top + 3.4, top + 5.5);
  },

  // 12. Iglesia de San Antonio / Capuchinos (w722862007) — stone parish church & tall belfry spire
  sanantonio: () => {
    const m = MAP.sanantonio, skirt = m.slope.skirt;
    let main = m.parts[0];
    for (const p of m.parts) {
      const top = max(p.top, 14.5);
      if (top > main.top) main = p;
      prism(PAL.plinth, p.pts, skirt, 3.0, { roof: PAL.sandstone });
      prism(PAL.sandstone, p.pts, 3.0, top, { roof: PAL.tile });
      walls(PAL.cream, p.pts, top - 0.45, top + 0.25);
      addWindows(PAL.glass, p.pts, [[5.0, 9.5]], { spacing: 4.4, width: 1.5 });
      hipRoof(PAL.tile, p.pts, top, top + 4.0, 0.45);
    }
    const [cx, cy] = centroid(main.pts), top = max(main.top, 20.5);
    turned(PAL.sandstone, cx, cy, [[skirt, 4.4], [top + 8.5, 3.8]], 4, { turn: PI / 4 });
    turned(PAL.cream, cx, cy, [[top + 8.5, 4.0], [top + 12.5, 3.3]], 8);
    turned(PAL.slate, cx, cy, [[top + 12.5, 3.5], [top + 19.5, 0.25], [top + 21.0, 0.05]], 8);
  },

  // 13. Iglesia de Nuestra Señora de Consolación (w25875668) — photo-verified File:Ntra Sra Consolacion@Santander.jpg
  // Pale limestone ashlar, monumental entrance arch, rounded stair turret & double-arch pedimented espadaña
  consolacion: () => {
    const m = MAP.consolacion, skirt = m.slope.skirt;
    for (const p of m.parts) {
      const top = max(p.top, 16.5);
      prism(PAL.plinth, p.pts, skirt, 2.5, { roof: PAL.stone });
      prism(PAL.stone, p.pts, 2.5, top, { roof: PAL.tile });
      walls(PAL.cream, p.pts, top - 0.55, top + 0.3);
      addWindows(PAL.glass, p.pts, [[5.5, 9.8]], { spacing: 4.8, width: 1.4 });
      hipRoof(PAL.tile, p.pts, top + 0.1, top + 4.2, 0.42);
      const [cx, cy] = centroid(p.pts);
      // Photo-verified double-arch stone espadaña with triangular pediment & flanking pinnacles
      prism(PAL.stone, [[cx - 3.6, cy - 1.0], [cx + 3.6, cy - 1.0], [cx + 3.6, cy + 1.0], [cx - 3.6, cy + 1.0]], top, top + 7.2, { roof: PAL.cream });
      prism(PAL.darkWood, [[cx - 2.0, cy - 1.12], [cx - 0.35, cy - 1.12], [cx - 0.35, cy + 1.12], [cx - 2.0, cy + 1.12]], top + 2.2, top + 5.2);
      prism(PAL.darkWood, [[cx + 0.35, cy - 1.12], [cx + 2.0, cy - 1.12], [cx + 2.0, cy + 1.12], [cx + 0.35, cy + 1.12]], top + 2.2, top + 5.2);
      hipRoof(PAL.cream, [[cx - 3.9, cy - 1.2], [cx + 3.9, cy - 1.2], [cx + 3.9, cy + 1.2], [cx - 3.9, cy + 1.2]], top + 7.2, top + 9.2, 0.12);
      // Rounded limestone corner stair turret from photo
      turned(PAL.stone, cx + 6.0, cy - 4.0, [[skirt, 2.2], [top + 0.6, 2.2]], 14);
      turned(PAL.tile, cx + 6.0, cy - 4.0, [[top + 0.6, 2.35], [top + 2.2, 0.15]], 14);
    }
  },

  // 14. Edificio Cañadío (w736983503) — Plaza de Cañadío classic sandstone + white galerías + slate mansard
  canadio: () => cantabrianPalace("canadio", {
    wall: PAL.sandstone, plinth: PAL.plinth, roof: PAL.slate, trim: PAL.white, galerias: true, roofRise: 3.4, minH: 18
  }),

  // 15. Villa Piquío (w819050983) — historic coastal Belle Époque villa above Jardines de Piquío
  villapiquio: () => {
    const m = MAP.villapiquio, skirt = m.slope.skirt;
    let main = m.parts[0];
    for (const p of m.parts) {
      const top = max(p.top, 12.2);
      if (top > main.top) main = p;
      prism(PAL.stone, p.pts, skirt, 2.6, { roof: PAL.white });
      prism(PAL.white, p.pts, 2.6, top, { roof: PAL.slate });
      walls(PAL.trim, p.pts, top - 0.45, top + 0.25);
      addWindows(PAL.glass, p.pts, [[3.6, 5.8], [7.0, 9.2], [10.0, 11.4]], { spacing: 3.0, width: 1.35 });
      addGalerias(PAL.white, PAL.glass, p.pts, 3.2, top - 0.6, { spacing: 6.2, width: 2.2, depth: 0.65 });
      hipRoof(PAL.slate, p.pts, top + 0.15, top + 3.4, 0.46);
    }
    const [cx, cy] = centroid(main.pts), top = max(main.top, 12.2);
    turned(PAL.white, cx, cy, [[top, 3.2], [top + 4.4, 3.0]], 12);
    turned(PAL.slate, cx, cy, [[top + 4.4, 3.3], [top + 8.0, 0.2]], 12);
  }
};

if (!which || !draw[which]) {
  console.error("Usage: node santander-personality.mjs <" + Object.keys(draw).join("|") + "> <out.glb>");
  process.exit(1);
}
draw[which]();
writeFileSync(file, glb(s));
