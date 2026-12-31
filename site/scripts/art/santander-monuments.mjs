// 13 iconic Santander monuments, ships, coastal landmarks & missing major institutions (.glb):
//   node site/scripts/art/santander-monuments.mjs <key> <out.glb>
// Covers: Carabelas de Vital Alsar (Museo El Hombre y la Mar),
// Escuela Cántabra de Vela — Isla de la Torre (photo-verified), Panteón del Inglés (photo-verified),
// Monumento a José María de Pereda, Monumento a Pedro Velarde,
// Embarcadero Real de la Magdalena, Hospital de Santa Clotilde, Colegio Sagrado Corazón Esclavas,
// and Plaza de Pombo (Quiosco + North & East palaces).
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-monuments.json", import.meta.url), "utf8"));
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
const box = (m, cx, cy, w, d, y0, y1, { roof = m } = {}) =>
  prism(m, [[cx - w / 2, cy - d / 2], [cx + w / 2, cy - d / 2], [cx + w / 2, cy + d / 2], [cx - w / 2, cy + d / 2]], y0, y1, { roof });
const shrink = (pts, f) => {
  const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length, cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  return pts.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
};
const hipRoof = (m, out, y0, y1, inset = 0.54) => {
  const o = ccw(out), top = shrink(o, inset);
  o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s.quad(m, at(...p, y0), at(...q, y0), at(...top[(i + 1) % top.length], y1), at(...top[i], y1)); });
  lid(m, top, [], y1);
};
const turned = (m, e, n, list, sides = 14, { turn = 0 } = {}) =>
  s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02);
    return at(e + q * cos(a), n + q * sin(a), y);
  })), { cap: true, base: true });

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

const P = {
  stone: "stone #d8d0c0",
  darkStone: "stone #6c6d6b",
  limestone: "stone #e3ddd0",
  sandstone: "stone #d5c2a2",
  plinth: "stone #a9a08f",
  white: "wall #f5f3ec",
  cream: "wall #efeae0",
  rock: "stone #8d8a81",
  oak: "wood #6d472c",
  deck: "wood #9c744c",
  sail: "wall #ebe4d2",
  bronze: "metal #4b4338",
  patina: "metal #4b655c",
  ironGreen: "metal #214e3a",
  iron: "metal #30353b",
  slate: "roof #3f4650",
  tile: "roof #a65c40",
  glass: "glass #435e72"
};

// Sculptural 15th-century wooden caravel/galleon helper for Vital Alsar's Museum (La Magdalena)
const drawCaravel = (ox, oy, ang, len, beam) => {
  const ca = cos(ang), sa = sin(ang);
  const pt = (u, v, y) => at(ox + u * ca - v * sa, oy + u * sa + v * ca, y);
  const hl = len / 2, hb = beam / 2;
  // Stone display cradles on the museum terrace
  for (const cu of [-hl * 0.45, hl * 0.45]) {
    s.bar(P.stone, pt(cu, -hb * 0.65, -0.8), pt(cu, hb * 0.65, -0.8), 0.7, 1.5);
  }
  // Curved wooden hull cross-sections from bow (+hl) to stern (-hl)
  const stations = [
    [-hl, 0.42, 1.8, 4.6],
    [-hl * 0.65, 0.88, 1.1, 4.2],
    [-hl * 0.15, 1.0, 0.9, 3.2],
    [hl * 0.45, 0.85, 1.0, 3.3],
    [hl * 0.85, 0.35, 1.6, 3.8],
    [hl * 1.05, 0.08, 2.5, 4.1]
  ];
  for (let i = 0; i < stations.length - 1; i++) {
    const [u0, w0, b0, t0] = stations[i], [u1, w1, b1, t1] = stations[i + 1];
    const hw0 = hb * w0, hw1 = hb * w1;
    // Port & starboard hull planks
    s.quad(P.oak, pt(u0, -hw0, b0), pt(u1, -hw1, b1), pt(u1, -hw1 * 1.08, t1), pt(u0, -hw0 * 1.08, t0));
    s.quad(P.oak, pt(u1, hw1, b1), pt(u0, hw0, b0), pt(u0, hw0 * 1.08, t0), pt(u1, hw1 * 1.08, t1));
    // Wooden deck
    s.quad(P.deck, pt(u0, -hw0 * 1.02, t0 - 0.35), pt(u1, -hw1 * 1.02, t1 - 0.35), pt(u1, hw1 * 1.02, t1 - 0.35), pt(u0, hw0 * 1.02, t0 - 0.35));
  }
  // Transom stern wall
  const [us, ws, bs, ts] = stations[0];
  s.quad(P.oak, pt(us, hb * ws, bs), pt(us, -hb * ws, bs), pt(us, -hb * ws * 1.08, ts), pt(us, hb * ws * 1.08, ts));
  // Bowsprit + 3 masts with yardarms and furled canvas sails
  s.bar(P.deck, pt(hl * 0.7, 0, 3.6), pt(hl * 1.45, 0, 5.4), 0.16, 0.16);
  const masts = [[-hl * 0.52, 10.5, 4.8], [0, 14.2, 7.2], [hl * 0.48, 11.4, 5.6]];
  for (const [mu, mh, yw] of masts) {
    s.bar(P.deck, pt(mu, 0, 2.8), pt(mu, 0, mh), 0.22, 0.22);
    // Lower & upper yardarms with cream furled sails
    s.bar(P.oak, pt(mu, -yw / 2, mh * 0.62), pt(mu, yw / 2, mh * 0.62), 0.14, 0.14);
    s.bar(P.sail, pt(mu + 0.15, -yw * 0.46, mh * 0.60), pt(mu + 0.15, yw * 0.46, mh * 0.60), 0.38, 0.34);
    s.bar(P.oak, pt(mu, -yw * 0.36, mh * 0.84), pt(mu, yw * 0.36, mh * 0.84), 0.11, 0.11);
    s.bar(P.sail, pt(mu + 0.12, -yw * 0.32, mh * 0.82), pt(mu + 0.12, yw * 0.32, mh * 0.82), 0.28, 0.24);
  }
};

// Expressive stylized bronze figure helper (for Pereda, Velarde)
const drawBronzeFigure = (x, y, z0, scale = 1, diving = false) => {
  if (diving) {
    // Diving boy arching toward the bay
    s.bar(P.bronze, at(x, y, z0), at(x, y - 0.6 * scale, z0 + 0.6 * scale), 0.24 * scale);
    s.bar(P.bronze, at(x, y - 0.6 * scale, z0 + 0.6 * scale), at(x, y - 1.3 * scale, z0 + 0.8 * scale), 0.26 * scale);
    turned(P.bronze, x, y - 1.45 * scale, [[z0 + 0.65 * scale, 0.17 * scale], [z0 + 0.92 * scale, 0.14 * scale]], 10);
  } else {
    turned(P.bronze, x, y, [
      [z0, 0.26 * scale],
      [z0 + 0.85 * scale, 0.22 * scale],
      [z0 + 1.45 * scale, 0.27 * scale],
      [z0 + 1.62 * scale, 0.14 * scale],
      [z0 + 1.88 * scale, 0.16 * scale],
      [z0 + 2.02 * scale, 0.05 * scale]
    ], 12);
  }
};

if (!which || !MAP[which]) {
  console.error("Usage: node santander-monuments.mjs <key> <out.glb>");
  process.exit(1);
}

const m = MAP[which];
const SKIRT_OVERRIDE = { carabelas_vital_alsar: -4.8 };
const sk = min(m.skirt, SKIRT_OVERRIDE[which] ?? m.skirt);

switch (m.kind) {
  // 1. Museo El Hombre y la Mar — Las Tres Carabelas de Vital Alsar (Península de la Magdalena)
  case "carabelas": {
    box(P.plinth, 0, 0, 32.4, 24.4, sk, 0.0, { roof: P.stone });
    box(P.stone, 0, 0, 32, 24, 0.0, 0.45);
    drawCaravel(-9.5, 4.5, 0.35, 16.5, 4.8);
    drawCaravel(0.5, -1.5, 0.35, 19.5, 5.4);
    drawCaravel(9.5, -6.5, 0.35, 15.5, 4.4);
    break;
  }

  // 3. Escuela Cántabra de Vela — Isla de la Torre (photo-verified File:Isla de la Torre (bahía de Santandé).jpg)
  case "isla_torre": {
    // Natural rocky limestone islet platform & stone quay wall
    turned(P.rock, -14, 0, [[-4.0, 14.0], [1.6, 11.0], [3.2, 6.0]], 12);
    turned(P.rock, 14, 0, [[-4.0, 12.0], [1.8, 10.0], [3.4, 7.5]], 12);
    // Long horizontal whitewashed sea-wall boat deck & slipway ramp
    box(P.stone, -4, 0, 32, 13, -3.5, 2.6, { roof: P.white });
    box(P.white, -4, -6.2, 32, 0.4, 2.6, 3.6);
    box(P.white, -4, 6.2, 32, 0.4, 2.6, 3.6);
    // White sailboat masts standing on the sailing school boatyard terrace
    for (const mx of [-14, -10, -6, -2]) s.bar(P.white, at(mx, -2, 2.6), at(mx, -2, 10.2), 0.12);
    // Stepped 3-story rationalist white clubhouse on east rock (from photo!)
    box(P.white, 7, 1, 14, 10, 2.6, 7.2);
    box(P.glass, 7, -4.08, 12, 0.15, 4.2, 6.2);
    box(P.white, 15, 1, 10, 11, 2.6, 10.4);
    box(P.glass, 15, -4.58, 8.6, 0.15, 4.2, 6.0);
    box(P.glass, 15, -4.58, 8.6, 0.15, 7.4, 9.2);
    // Signature stone tower/chimney rising on the roof (visible in photo!)
    box(P.sandstone, 10.2, 3.2, 2.4, 2.4, 7.2, 12.8);
    break;
  }

  // 4. Panteón del Inglés (photo-verified File:Panteon del Ingles 1, Santander, Spain.jpg)
  case "panteon_ingles": {
    // Weathered limestone base, crisp white plastered neo-Gothic walls, dark limestone corner pilasters & pointed gable cross
    box(P.darkStone, 0, 0, 6.4, 8.2, sk, 0.75);
    box(P.white, 0, 0, 5.6, 7.4, 0.75, 5.4);
    for (const [cx, cy] of [[-2.8, -3.7], [2.8, -3.7], [-2.8, 3.7], [2.8, 3.7]]) {
      box(P.darkStone, cx, cy, 0.55, 0.55, 0.75, 5.6);
    }
    // Pointed stone portal frame on front (-Y)
    box(P.darkStone, 0, -3.75, 2.6, 0.45, 0.75, 4.6);
    box(P.iron, 0, -3.85, 1.8, 0.25, 0.75, 3.9);
    // Pitched slate roof & stone front gable crowned with cross
    hipRoof(P.slate, [[-3.0, -3.9], [3.0, -3.9], [3.0, 3.9], [-3.0, 3.9]], 5.4, 7.4, 0.22);
    box(P.darkStone, 0, -3.75, 0.45, 0.45, 7.2, 8.8);
    box(P.darkStone, 0, -3.75, 1.35, 0.35, 8.0, 8.35);
    break;
  }

  // 5. Monumento a José María de Pereda (Jardines de Pereda)
  case "monumento_pereda": {
    turned(P.limestone, 0, 0, [[sk, 5.2], [0.45, 5.0], [0.9, 4.2]], 16);
    box(P.limestone, 0, 0, 4.2, 3.6, 0.9, 4.2);
    box(P.bronze, 0, -1.85, 2.4, 0.18, 1.6, 3.6);
    box(P.bronze, 0, 1.85, 2.4, 0.18, 1.6, 3.6);
    box(P.sandstone, 0, 0, 2.6, 2.4, 4.2, 7.8);
    drawBronzeFigure(0, 0, 7.8, 1.35, false);
    break;
  }

  // 6. Monumento a Pedro Velarde (Plaza Porticada)
  case "monumento_velarde": {
    box(P.limestone, 0, 0, 3.8, 3.8, sk, 0.65);
    box(P.stone, 0, 0, 2.2, 2.2, 0.65, 3.8);
    box(P.bronze, 0, -1.14, 1.2, 0.12, 1.6, 3.1);
    drawBronzeFigure(0, 0, 3.8, 1.25, false);
    break;
  }

  // 8. Embarcadero Real de la Magdalena (royal stone pier on the Bay)
  case "embarcadero_real": {
    box(P.stone, 0, -6, 6.4, 24, -3.5, 1.8, { roof: P.limestone });
    box(P.limestone, 0, -17.5, 10.5, 5.5, -3.5, 2.0);
    // Iron balustrade posts along pier edges
    for (let y = -16; y <= 4; y += 3.5) {
      box(P.ironGreen, -3.0, y, 0.16, 0.16, 1.8, 2.9);
      box(P.ironGreen, 3.0, y, 0.16, 0.16, 1.8, 2.9);
    }
    break;
  }

  // 9. Hospital de Santa Clotilde (w783862579 — monumental Cantabrian hillside hospital)
  case "santa_clotilde": {
    for (const p of m.parts) {
      const top = min(max(p.top, 14.0), 21.0);
      prism(P.plinth, p.pts, sk, 2.8, { roof: P.cream });
      prism(P.cream, p.pts, 2.8, top, { roof: P.tile });
      walls(P.white, p.pts, top - 0.45, top + 0.28);
      const rows = [];
      for (let y = 3.8; y + 1.9 <= top - 0.6; y += 3.2) rows.push([y, y + 1.85]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.1, width: 1.45 });
      if (top >= 9.5) hipRoof(P.tile, p.pts, top + 0.18, top + 3.0, 0.56);
    }
    break;
  }

  // 10. Colegio Sagrado Corazón Esclavas (w788962376 — monumental sandstone & slate school above Reina Victoria)
  case "esclavas": {
    for (const p of m.parts) {
      const top = min(max(p.top, 15.0), 22.0);
      prism(P.plinth, p.pts, sk, 3.0, { roof: P.sandstone });
      prism(P.sandstone, p.pts, 3.0, top, { roof: P.slate });
      walls(P.white, p.pts, top - 0.45, top + 0.3);
      const rows = [];
      for (let y = 4.0; y + 1.9 <= top - 0.6; y += 3.3) rows.push([y, y + 1.9]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.1, width: 1.4 });
      if (top >= 9.5) hipRoof(P.slate, p.pts, top + 0.2, top + 3.4, 0.52);
    }
    break;
  }

  // 11. Quiosco de la Plaza de Pombo (w705240680)
  case "pombo_kiosk": {
    for (const p of m.parts) {
      prism(P.stone, p.pts, sk, 0.9, { roof: P.stone });
      prism(P.glass, p.pts, 0.9, 3.6, { roof: P.ironGreen });
      walls(P.ironGreen, p.pts, 3.4, 3.85);
      hipRoof(P.slate, p.pts, 3.85, 5.4, 0.22);
    }
    break;
  }

  // 12. Plaza de Pombo grand Cantabrian palaces
  case "pombo_palace": {
    for (const p of m.parts) {
      const top = min(max(p.top, 18.0), 25.0);
      prism(P.plinth, p.pts, sk, 3.8, { roof: P.sandstone });
      addWindows(P.glass, p.pts, [[0.5, 3.1]], { spacing: 3.5, width: 2.0, minEdge: 5.0 });
      prism(P.sandstone, p.pts, 3.8, top, { roof: P.slate });
      walls(P.white, p.pts, 3.65, 4.0);
      walls(P.white, p.pts, top - 0.45, top + 0.3);
      const rows = [];
      for (let y = 4.8; y + 1.9 <= top - 0.7; y += 3.2) rows.push([y, y + 1.85]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.1, width: 1.35 });
      addGalerias(P.white, P.glass, p.pts, 4.2, top - 0.55);
      hipRoof(P.slate, p.pts, top + 0.2, top + 3.4, 0.55);
    }
    break;
  }
}

writeFileSync(file, glb(s));
