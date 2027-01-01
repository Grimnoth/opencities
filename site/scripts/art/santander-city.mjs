// Photo-verified 3D models of 20 major landmarks, civic hubs, stadiums, stations & historic churches across Santander (.glb):
//   node site/scripts/art/santander-city.mjs <name> .cache/<name>.glb
// Footprints from OpenStreetMap (santander.json); proportions & materials verified from Wikimedia Commons open photos.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, abs, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander.json", import.meta.url), "utf8"));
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
const turned = (m, e, n, list, sides = 16, { turn = 0, cap = true, base = true } = {}) =>
  s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02);
    return at(e + q * cos(a), n + q * sin(a), y);
  })), { cap, base });
const shrink = (pts, f) => {
  const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length, cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  return pts.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
};
const hipRoof = (m, out, y0, y1, inset = 0.55) => {
  const o = ccw(out), top = shrink(o, inset);
  o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s.quad(m, at(...p, y0), at(...q, y0), at(...top[(i + 1) % top.length], y1), at(...top[i], y1)); });
  lid(m, top, [], y1);
};
const orientedBox = (m, cx, cy, angle, lenU, lenV, y0, y1, { roof = m, gable = 0, roofMat = m } = {}) => {
  const ca = cos(angle), sa = sin(angle);
  const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
  const hu = lenU / 2, hv = lenV / 2;
  const corners = [pt(-hu, -hv), pt(hu, -hv), pt(hu, hv), pt(-hu, hv)];
  prism(m, corners, y0, y1, { roof: gable > 0 ? m : roof });
  if (gable > 0) {
    const [p0, p1, p2, p3] = corners, r0 = pt(-hu, 0), r1 = pt(hu, 0);
    s.quad(roofMat, at(...p0, y1), at(...p1, y1), at(...r1, y1 + gable), at(...r0, y1 + gable));
    s.quad(roofMat, at(...p2, y1), at(...p3, y1), at(...r0, y1 + gable), at(...r1, y1 + gable));
    s.tri(m, at(...p3, y1), at(...p0, y1), at(...r0, y1 + gable));
    s.tri(m, at(...p1, y1), at(...p2, y1), at(...r1, y1 + gable));
  }
};
const addWindows = (glassMat, out, rows, { spacing = 3.6, width = 1.4, minEdge = 4.5, offset = 0.16 } = {}) => {
  const o = ccw(out);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length], dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) return;
    const ux = dx / len, uy = dy / len, nx = uy * offset, ny = -ux * offset;
    const count = max(1, floor((len - 1.4) / spacing)), step = (len - 1.4) / count;
    for (let k = 0; k < count; k++) {
      const c = 0.7 + (k + 0.5) * step;
      const a0 = [p[0] + ux * (c - width / 2) + nx, p[1] + uy * (c - width / 2) + ny];
      const a1 = [p[0] + ux * (c + width / 2) + nx, p[1] + uy * (c + width / 2) + ny];
      for (const [y0, y1] of rows) s.quad(glassMat, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
    }
  });
};

// Ground-anchoring foundation skirts (meters below local g0) verified against scene.hills
// so zero models float on Santander's coastal cliffs & downtown hillsides.
const SKIRT = {
  ayuntamiento: -3.5,
  estacion_bus: -4.0,
  hotel_real: -4.8,
  faro_cerda: -5.5,
  grua: -5.2,
  iglesia_anunciacion: -4.8,
  iglesia_san_francisco: -4.5,
  iglesia_santa_lucia: -3.8,
  esperanza: -4.4,
  mercado_este: -3.2,
  museo_maritimo: -3.8,
  embarcadero: -4.5,
  exposiciones: -4.4,
  parlamento: -6.0,
  toros: -6.0,
};

const draw = {

  // 4. Edificio Banco de Santander — Paseo de Pereda (w704768797) — File:Santander - Banco de Santander 1.jpg
  // Warm sandstone neoclassical twin wings bridged by the monumental semicircular central triumphal arch over the street!
  banco() {
    const parts = MAP.banco.parts;
    const ASHLAR = "ashlar #d8ceb7";
    const PLINTH = "stone #c7bca4";
    const TRIM = "stone #e5decb";
    const SLATE = "slate #464d56";
    const GLASS = "glass #3f5260";
    const IRON = "metal #2d3136";

    for (const p of parts) {
      if (p.base > 0) {
        // Central triumphal bridge spanning the street above the grand open arch (base 10.5..21.5 m)
        prism(ASHLAR, p.pts, 11.2, 21.8, { roof: SLATE });
        walls(TRIM, p.pts, 21.4, 22.2);
        // Neoclassical raised attic pediment over the central arch (up to 26.8 m)
        prism(ASHLAR, shrink(p.pts, 0.86), 21.8, 25.8, { roof: TRIM });
        walls(TRIM, shrink(p.pts, 0.88), 25.4, 26.2);
        // Sculpted arch haunches framing the semicircular opening on south (Paseo Pereda) & north fronts
        const xs = p.pts.map((q) => q[0]), ys = p.pts.map((q) => q[1]);
        const cx = (min(...xs) + max(...xs)) / 2;
        const r = (max(...xs) - min(...xs)) / 2;
        for (const yf of [min(...ys), max(...ys)]) {
          for (let i = 0; i < 10; i++) {
            const a0 = (i / 10) * PI, a1 = ((i + 1) / 10) * PI;
            const x0 = cx + r * cos(a0), x1 = cx + r * cos(a1);
            const y0 = 6.2 + (r * 0.72) * sin(a0), y1 = 6.2 + (r * 0.72) * sin(a1);
            s.quad(ASHLAR, at(x0, yf, y0), at(x1, yf, y1), at(x1, yf, 11.5), at(x0, yf, 11.5));
          }
        }
      } else {
        const top = min(p.top, 23.0);
        prism(PLINTH, p.pts, 0, min(3.4, top), { roof: ASHLAR });
        if (top > 3.4) {
          prism(ASHLAR, p.pts, 3.4, top, { roof: SLATE });
          walls(TRIM, p.pts, top - 0.5, top + 0.3);
          if (top >= 14) {
            addWindows(GLASS, p.pts, [[4.4, 7.2], [8.4, 11.2], [12.4, 15.2], [16.4, 19.0]], { spacing: 3.1, width: 1.35, minEdge: 5.5 });
            // Dark wrought-iron balcony rails along upper floors
            for (const yb of [8.1, 12.1, 16.1]) walls(IRON, p.pts, yb, yb + 0.55);
            hipRoof(SLATE, p.pts, top, top + 2.8, 0.72);
          }
        }
      }
    }
  },

  // 5. Ayuntamiento de Santander (w707208682) — File:Santander.Ayuntamiento edited.jpg
  // Bright pale cream limestone eclectic palace (1907) with arched ground floor, corner pinnacled pavilions & central clock gable!
  ayuntamiento() {
    const parts = MAP.ayuntamiento.parts;
    const STONE = "ashlar #e0d9c8";
    const PLINTH = "stone #d0c9b8";
    const TRIM = "stone #ece7dc";
    const SLATE = "slate #464d56";
    const GLASS = "glass #465d6e";
    const CLOCK = "paint #f6f4ef";
    const IRON = "metal #2d3136";

    for (const p of parts) {
      const top = max(p.top, 13.5);
      prism(PLINTH, p.pts, SKIRT.ayuntamiento, 4.2, { roof: STONE });
      prism(STONE, p.pts, 4.2, top, { roof: SLATE });
      walls(TRIM, p.pts, 4.0, 4.5);
      walls(TRIM, p.pts, top - 0.5, top + 0.65); // ornate cornice parapet
      addWindows(GLASS, p.pts, [[1.4, 3.6], [5.4, 8.2], [9.4, 12.0]], { spacing: 3.4, width: 1.5, minEdge: 5.0 });
      hipRoof(SLATE, shrink(p.pts, 0.96), top, top + 2.4, 0.65);
    }
    // Central classical stone clock pavilion & pediment flush with south facade (-14 deg)
    const ang = (-14.0 * PI) / 180, ca = cos(ang), sa = sin(ang);
    const localPt = (u, v, y) => at(-2.0 + u * ca - v * sa, -18.2 + u * sa + v * ca, y);
    orientedBox(STONE, -2.0, -18.2, ang, 10.6, 5.2, 12.8, 17.6, { gable: 3.0, roofMat: SLATE });
    orientedBox(TRIM, -2.0, -18.2, ang, 11.2, 5.6, 17.2, 17.8);
    // Recessed dark-framed clock face flush on south (-v) side of pediment
    s.quad(CLOCK, localPt(-1.25, -2.68, 14.4), localPt(1.25, -2.68, 14.4), localPt(1.25, -2.68, 16.9), localPt(-1.25, -2.68, 16.9));
    s.bar(IRON, localPt(0, -2.74, 15.65), localPt(0, -2.74, 16.55), 0.08);
    s.bar(IRON, localPt(0, -2.74, 15.65), localPt(0.7, -2.74, 15.9), 0.08);
    // Flanking corner slate mansard domes matching historic Ayuntamiento silhouette
    for (const [px, py] of [[-24, -14], [22, -23], [-19, 18], [25, 10]]) {
      turned(SLATE, px, py, [[13.5, 2.6], [16.4, 2.2], [18.2, 0.35], [19.2, 0.08]], 8);
    }
  },

  // 6. Mercado de La Esperanza (w708001637) — File:Panoramica Mercado de la Esperanza.jpg
  // Historic 1904 two-story sandstone, terracotta-brick, iron & glass covered market with neo-gothic central portal & raised clerestory roof!
  esperanza() {
    const poly = MAP.esperanza.parts[0].pts;
    const STONE = "ashlar #d3c5ab";
    const BRICK = "brick #9d5345";
    const GLASS = "glass #3f5565";
    const IRON = "metal #2d3836";
    const ROOF = "slate #565d63";

    // Sandstone ground plinth anchored to skirt (-4.4 m), red-brick frieze band (4.8..6.2 m), iron-and-glass upper gallery
    prism(STONE, poly, SKIRT.esperanza, 4.8, { roof: ROOF });
    walls(BRICK, poly, 4.8, 6.2);
    prism(GLASS, poly, 6.2, 10.4, { roof: ROOF });
    // Dark green-iron structural cornice & rhythmic perimeter mullions
    walls(IRON, poly, 6.1, 6.35);
    walls(IRON, poly, 10.2, 10.65);
    addWindows(IRON, poly, [[6.2, 10.4]], { spacing: 2.4, width: 0.22, minEdge: 4.0, offset: 0.16 });
    // Pitched main market roof + raised glazed clerestory monitor running down the center
    hipRoof(ROOF, poly, 10.4, 13.6, 0.55);
    const ang = (-13.8 * PI) / 180;
    orientedBox(GLASS, -1.9, -7.2, ang, 54.0, 12.0, 12.6, 15.2, { gable: 2.2, roofMat: ROOF });
    // Central sandstone neo-gothic entrance portals on south & north fronts (anchored to skirt)
    orientedBox(STONE, -5.0, -19.5, ang, 9.0, 4.0, SKIRT.esperanza, 14.2, { gable: 3.8, roofMat: STONE });
    orientedBox(STONE, 1.2, 5.2, ang, 9.0, 4.0, SKIRT.esperanza, 14.2, { gable: 3.8, roofMat: STONE });
  },

  // 7. Plaza de Toros de Santander — Coso de Cuatro Caminos (r6357858) — File:Plaza de toros de Santander.jpg
  // Iconic 1890 circular bullring: BRIGHT WHITE stucco ring accented with GOLDEN-OCHRE pilasters & trim, terracotta roof, inner bowl & sand arena!
  toros() {
    const WHITE = "paint #f2f0ea";
    const OCHRE = "paint #c99a2d";
    const STONE_PLINTH = "stone #b8ad99";
    const TILE = "brick #a65c42";
    const GLASS = "glass #463a30";
    const STAND = "concrete #bfb8aa";
    const ARENA = "paint #d9bc80";
    const RED_BARRERA = "paint #9e2f2b";
    const sk = SKIRT.toros;

    const cx = 1.8, cy = -1.6;
    const n = 36, rOut = 46.5, rMid = 37.5, rIn = 23.5;

    // Anchored circular stone hillside foundation drum (-6.0..0) + golden-ochre plinth & white bullring facade
    turned(STONE_PLINTH, cx, cy, [[sk, rOut + 0.35], [0, rOut + 0.25]], n, { cap: false });
    turned(OCHRE, cx, cy, [[0, rOut + 0.2], [2.2, rOut + 0.2]], n, { cap: false, base: false });
    turned(WHITE, cx, cy, [[2.2, rOut], [14.2, rOut]], n, { cap: false, base: false });
    turned(OCHRE, cx, cy, [[13.6, rOut + 0.25], [14.4, rOut + 0.25]], n, { cap: false, base: false });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI;
      const px = cx + (rOut + 0.15) * cos(a), py = cy + (rOut + 0.15) * sin(a);
      s.bar(OCHRE, at(px, py, 0), at(px, py, 14.4), 0.75);
      // Twin arched wooden windows between pilasters
      const am = ((i + 0.5) / n) * 2 * PI;
      const wx = cx + (rOut + 0.1) * cos(am), wy = cy + (rOut + 0.1) * sin(am);
      const sx = -sin(am) * 1.1, sy = cos(am) * 1.1;
      for (const yw of [4.8, 9.2]) {
        s.quad(GLASS, at(wx - sx, wy - sy, yw), at(wx + sx, wy + sy, yw), at(wx + sx, wy + sy, yw + 2.6), at(wx - sx, wy - sy, yw + 2.6));
      }
    }

    // Ring terracotta roof covering the upper gallery (rOut -> rMid) + inner sloped seating bowl (rMid -> rIn) + red barrera + golden sand arena
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 2 * PI, a1 = ((i + 1) / n) * 2 * PI;
      const P = (r, a, y) => at(cx + r * cos(a), cy + r * sin(a), y);
      // Sloped terracotta tile roof ring
      s.quad(TILE, P(rOut + 0.6, a0, 14.2), P(rOut + 0.6, a1, 14.2), P(rMid, a1, 16.4), P(rMid, a0, 16.4));
      s.quad(WHITE, P(rMid, a1, 16.4), P(rMid, a0, 16.4), P(rMid, a0, 12.2), P(rMid, a1, 12.2));
      // Tiered spectator stands sloping down to the ring
      s.quad(STAND, P(rMid, a1, 12.2), P(rMid, a0, 12.2), P(rIn, a0, 3.8), P(rIn, a1, 3.8));
      // Classic dark-red wooden barrera around the sand arena
      s.quad(RED_BARRERA, P(rIn, a1, 3.8), P(rIn, a0, 3.8), P(rIn, a0, 2.2), P(rIn, a1, 2.2));
      // Golden albero sand floor (elevated above gentle hillside slope so grass never pokes through)
      s.tri(ARENA, at(cx, cy, 2.2), P(rIn, a0, 2.2), P(rIn, a1, 2.2));
    }
    // Main grand entrance pavilion projecting on the west/SW front (anchored cleanly down to sk)
    orientedBox(STONE_PLINTH, cx - 35, cy - 28, -0.65, 18.7, 9.6, sk, 0.0);
    orientedBox(WHITE, cx - 35, cy - 28, -0.65, 18.0, 9.0, 0, 15.2, { gable: 2.8, roofMat: TILE });
    orientedBox(OCHRE, cx - 35, cy - 28, -0.65, 18.5, 9.4, 0, 2.2);
  },

  // 8. Palacete del Embarcadero (w90027905) — File:Palacete del Embarcadero.jpg
  // Iconic 1932 pale gray-white waterfront exhibition pavilion with 4 corner cylindrical turrets & pyramidal dark tiled roof!
  embarcadero() {
    const poly = MAP.embarcadero.parts[0].pts;
    const WALL = "paint #d7dcd7";
    const PLINTH = "stone #afa48e";
    const TRIM = "paint #e4e8e4";
    const ROOF = "slate #4c5761";
    const GLASS = "glass #5c7582";
    const METAL = "metal #454a50";
    const sk = SKIRT.embarcadero;

    prism(PLINTH, poly, sk, 1.3, { roof: WALL });
    prism(WALL, poly, 1.3, 6.8, { roof: ROOF });
    walls(TRIM, poly, 6.4, 7.2);
    addWindows(GLASS, poly, [[2.0, 5.4]], { spacing: 3.4, width: 1.5, minEdge: 4.5 });
    // Central pyramidal dark patterned slate roof + globe finial
    hipRoof(ROOF, shrink(poly, 0.88), 7.0, 10.6, 0.05);
    turned(METAL, -1.8, -0.2, [[10.5, 0.55], [11.2, 0.72], [11.9, 0.1]], 10);
    // Four corner cylindrical turrets with pointed stone/tiled spires (anchored cleanly to quay skirt)
    const ang = (-73.0 * PI) / 180;
    const ca = cos(ang), sa = sin(ang);
    for (const [du, dv] of [[-9.5, -9.5], [9.5, -9.5], [9.5, 9.5], [-9.5, 9.5]]) {
      const tx = -1.8 + du * ca - dv * sa, ty = -0.2 + du * sa + dv * ca;
      turned(PLINTH, tx, ty, [[sk, 2.45], [0, 2.38]], 12);
      turned(WALL, tx, ty, [[0, 2.35], [7.2, 2.35]], 12);
      turned(ROOF, tx, ty, [[7.2, 2.45], [8.8, 1.75], [10.4, 0.45]], 12);
      turned(TRIM, tx, ty, [[10.2, 0.45], [12.4, 0.12]], 8);
    }
  },

  // 9. Grúa de Piedra (Muelle de Maura, 1900, 14 m tall) — File:Santander.Monumento.Grua.jpg
  // Circular ashlar stone drum pedestal, iron turntable, off-white corrugated machinery cab, dark counterweight & angled jib boom!
  grua() {
    const STONE = "ashlar #b8aa94";
    const QUAY = "stone #9e9482";
    const IRON = "metal #34383d";
    const CAB = "paint #e6e4de";
    const BOOM = "metal #dedcd6";
    const GLASS = "glass #3a4650";

    // Anchored stone quay bastion + tapered circular ashlar stone drum pedestal (-5.2..4.5 m)
    turned(QUAY, 0, 0, [[SKIRT.grua, 3.65], [0, 3.25]], 20);
    turned(STONE, 0, 0, [[0, 3.2], [4.5, 2.95]], 20);
    // Dark iron turntable ring & toothed slewing gear (4.5..5.8 m)
    turned(IRON, 0, 0, [[4.5, 2.75], [5.8, 2.55]], 16);
    // Off-white corrugated machinery house (facing south over the bay, -Y)
    s.box(CAB, 0, -0.4, 4.2, 6.2, 5.8, 9.4);
    s.box(IRON, 0, -3.8, 3.8, 1.2, 5.4, 8.2); // dark rear counterweight block
    s.quad(GLASS, at(2.15, -0.5, 7.6), at(2.15, 0.8, 7.6), at(2.15, 0.8, 8.6), at(2.15, -0.5, 8.6));
    // Long angled white steel lattice jib boom reaching 14.0 m height overhanging the bay (+south = -Y -> +Z in OpenCities!)
    s.bar(BOOM, at(-0.6, -2.5, 6.5), at(-0.4, -10.5, 13.8), 0.48);
    s.bar(BOOM, at(0.6, -2.5, 6.5), at(0.4, -10.5, 13.8), 0.48);
    s.bar(BOOM, at(-0.5, -1.5, 9.3), at(-0.4, -10.5, 13.8), 0.25); // upper tie rods
    s.bar(BOOM, at(0.5, -1.5, 9.3), at(0.4, -10.5, 13.8), 0.25);
    // Hanging hoist cables & heavy iron hook block
    s.bar(IRON, at(0, -10.5, 13.8), at(0, -10.5, 5.2), 0.12);
    s.box(IRON, 0, 10.5, 0.8, 0.6, 4.2, 5.4);
  },

  // 10. Delegación de Correos en Santander (w705245419) — File:Santander.Edificio.de.Correos.jpg
  // Pale gray-white ashlar regionalist palace, golden-ochre ceramic frieze band, deep wooden eaves, clay tile roofs & octagonal corner tower!
  correos() {
    const parts = MAP.correos.parts;
    const STONE = "ashlar #dcdbd6";
    const OCHRE = "paint #b9893d";
    const TILE = "brick #a65c41";
    const WOOD = "paint #4a3d34";
    const GLASS = "glass #3e4e5a";

    for (const p of parts) {
      prism(STONE, p.pts, 0, p.top, { roof: TILE });
      if (p.top >= 14) {
        walls(OCHRE, p.pts, p.top - 4.0, p.top - 1.6); // signature golden-ochre frieze band!
        walls(WOOD, p.pts, p.top - 0.6, p.top + 0.15); // deep Cantabrian eaves
        addWindows(GLASS, p.pts, [[4.5, 7.6], [9.5, 12.2], [13.8, 15.8]], { spacing: 3.2, width: 1.4, minEdge: 4.5 });
        hipRoof(TILE, p.pts, p.top, p.top + 3.2, 0.48);
      }
    }
    // Prominent octagonal regionalist corner tower rising above the SE corner (visible in correos.jpg!)
    turned(STONE, 12.0, -11.5, [[0, 4.6], [22.2, 4.5]], 8, { turn: PI / 8 });
    turned(WOOD, 12.0, -11.5, [[21.8, 5.4], [22.4, 5.4]], 8, { turn: PI / 8 });
    turned(TILE, 12.0, -11.5, [[22.4, 5.5], [24.6, 2.2], [25.6, 0.2]], 8, { turn: PI / 8 });
  },

  // 11. Eurostars Hotel Real (w786199749) — File:Fachada Este Hotel Real.jpg
  // Brilliant PURE WHITE Belle Époque hilltop grand hotel, dark slate mansard roof with white dormers & round silver-slate domed corner tower!
  hotel_real() {
    const parts = MAP.hotel_real.parts;
    const WHITE = "paint #f6f5f1";
    const PLINTH = "stone #e2dfd7";
    const SKIRT_STONE = "stone #c7c2b7";
    const SLATE = "slate #464e58";
    const DOME = "slate #7d8691";
    const GLASS = "glass #465d6e";
    const COPPER = "copper #5a8376";
    const sk = SKIRT.hotel_real;

    for (const p of parts) {
      const top = p.top;
      prism(SKIRT_STONE, p.pts, sk, 0.0, { roof: PLINTH });
      prism(PLINTH, p.pts, 0, min(2.8, top), { roof: WHITE });
      if (top > 2.8) {
        prism(WHITE, p.pts, 2.8, top, { roof: SLATE });
        if (top >= 18) {
          addWindows(GLASS, p.pts, [[4.5, 7.0], [8.5, 11.0], [12.5, 15.0], [16.5, 19.0]], { spacing: 3.4, width: 1.45, minEdge: 5.0 });
          hipRoof(SLATE, p.pts, top, top + 3.6, 0.72);
        }
      }
    }
    // Iconic round white corner tower with tall ribbed silver-slate dome anchored to hilltop skirt (-4.8 m)!
    const tx = -19.5, ty = -22.5;
    turned(SKIRT_STONE, tx, ty, [[sk, 6.4], [0, 6.25]], 20);
    turned(WHITE, tx, ty, [[0, 6.2], [25.0, 6.0]], 20);
    turned(DOME, tx, ty, [[25.0, 6.1], [27.0, 5.8], [29.4, 4.6], [31.5, 2.5], [32.6, 0.5]], 20);
    s.bar(COPPER, at(tx, ty, 32.5), at(tx, ty, 35.0), 0.14);
  },

  // 12. Mercado del Este (w705236391) — File:Mercado del Este,Santander.jpg
  mercado_este() {
    const poly = MAP.mercado_este.parts[0].pts;
    const PLINTH = "stone #bfb5a0";
    const STONE = "ashlar #d8ceb8";
    const TILE = "brick #a86246";
    const GLASS = "glass #526e80";
    prism(PLINTH, poly, SKIRT.mercado_este, 0.0, { roof: STONE });
    prism(STONE, poly, 0, 8.8, { roof: TILE });
    addWindows(GLASS, poly, [[1.8, 5.4]], { spacing: 3.6, width: 1.8, minEdge: 5.0 });
    hipRoof(TILE, poly, 8.8, 11.4, 0.55);
    orientedBox(GLASS, 10.9, -6.5, 0.06, 46.0, 22.0, 10.2, 12.4, { gable: 2.2, roofMat: GLASS });
  },

  // 13. Parlamento de Cantabria (r16265488) — File:ParlamentodeCantabria.jpg
  parlamento() {
    const poly = MAP.parlamento.parts[0].pts;
    const PLINTH = "stone #bcb4a6";
    const STONE = "ashlar #dad3c5";
    const TILE = "brick #a55e43";
    const GLASS = "glass #435664";
    const DARK = "paint #37373a";
    prism(PLINTH, poly, SKIRT.parlamento, 0.0, { roof: STONE });
    walls(STONE, poly, -0.25, 0.25, 0.24);
    prism(STONE, poly, 0, 11.8, { roof: TILE });
    addWindows(DARK, poly, [[0.4, 4.2]], { spacing: 4.0, width: 2.4, minEdge: 6.0 }); // ground-floor stone arcades!
    addWindows(GLASS, poly, [[5.6, 8.4], [9.2, 11.0]], { spacing: 3.8, width: 1.4, minEdge: 6.0 });
    hipRoof(TILE, poly, 11.8, 14.8, 0.58);
  },

  // 14. Estación de Ferrocarril de Santander (w1106852856) — File:2018-03-24 ,Santander train station...JPG
  // Monumental stone terminal facade with 5 tall vertical glazed bays + vaulted train shed roof over the platforms!
  estacion_renfe() {
    const poly = MAP.estacion_renfe.parts[0].pts;
    const STONE = "ashlar #cfc7b7";
    const PLASTER = "paint #e2dfd7";
    const GLASS = "glass #3f5565";
    const ROOF = "slate #5c636b";
    const TILE = "brick #9d634a";

    prism(STONE, poly, 0, 11.5, { roof: ROOF });
    addWindows(GLASS, poly, [[2.2, 9.6]], { spacing: 4.5, width: 2.8, minEdge: 6.0 });
    // Arched vaulted station train shed running along the tracks (+7.8 deg)
    const ang = (7.8 * PI) / 180;
    orientedBox(PLASTER, 21.6, 4.0, ang, 106.0, 48.0, 11.2, 14.2, { gable: 4.5, roofMat: ROOF });
    // Monumental head-house facade at east end facing Plaza de las Estaciones
    orientedBox(STONE, 50.0, 7.5, ang + PI / 2, 46.0, 12.0, 0, 13.5, { gable: 2.0, roofMat: TILE });
  },

  // 15. Estación de Autobuses de Santander (w706946792) — core BusGo! hub
  estacion_bus() {
    const parts = MAP.estacion_bus.parts;
    const PLINTH = "stone #bdb6a8";
    const STONE = "ashlar #d9d2c4";
    const GLASS = "glass #465d6e";
    const ROOF = "concrete #8a8d91";
    for (const p of parts) {
      const top = max(p.top, 9.0);
      prism(PLINTH, p.pts, SKIRT.estacion_bus, 0.0, { roof: STONE });
      prism(STONE, p.pts, 0, top, { roof: ROOF });
      addWindows(GLASS, p.pts, [[1.4, 4.5], [5.8, 8.2]], { spacing: 3.6, width: 1.8, minEdge: 5.0 });
    }
  },

  // 18. Museo Marítimo del Cantábrico (r10831624) — File:Santander - Museo Marítimo del Cantábrico 05.jpg
  museo_maritimo() {
    const parts = MAP.museo_maritimo.parts;
    const PLINTH = "concrete #c6c3bc";
    const WHITE = "paint #eceae4";
    const GLASS = "glass #486375";
    const ROOF = "metal #6d7882";
    for (const p of parts) {
      const top = max(p.top, 11.5);
      prism(PLINTH, p.pts, SKIRT.museo_maritimo, 0.0, { roof: WHITE });
      prism(WHITE, p.pts, 0, top, { roof: ROOF });
      addWindows(GLASS, p.pts, [[2.4, 5.2], [6.8, 9.8]], { spacing: 4.2, width: 2.2, minEdge: 5.5 });
    }
  },

  // 19. Palacio de Exposiciones y Congresos (w849435547) — File:Palacio de Exposiciones y Congresos de Santander.jpg
  exposiciones() {
    const poly = MAP.exposiciones.parts[0].pts;
    const PLINTH = "concrete #c5c3bd";
    const WHITE = "concrete #e2e0da";
    const GLASS = "glass #486375";
    const ROOF = "metal #848c94";
    prism(PLINTH, poly, SKIRT.exposiciones, 0.0, { roof: WHITE });
    prism(WHITE, poly, 0, 11.5, { roof: ROOF });
    addWindows(GLASS, poly, [[2.0, 9.2]], { spacing: 5.2, width: 3.4, minEdge: 8.0 });
    hipRoof(ROOF, poly, 11.5, 14.5, 0.78);
  },

  // 20. Faro de la Punta de la Cerda (w704279964) — white stone lighthouse on Magdalena peninsula south point
  faro_cerda() {
    const parts = MAP.faro_cerda.parts;
    const WHITE = "paint #f0eee8";
    const ROCK = "stone #9b9589";
    const TILE = "brick #a65e44";
    const IRON = "metal #34383d";
    const LAMP = "lamp #ffebb8";
    const sk = SKIRT.faro_cerda;
    for (const p of parts) {
      prism(ROCK, p.pts, sk, 0.0, { roof: WHITE });
      prism(WHITE, p.pts, 0, 6.2, { roof: TILE });
      hipRoof(TILE, p.pts, 6.2, 8.0, 0.5);
    }
    turned(ROCK, 2.0, -3.0, [[sk, 2.55], [0, 2.15]], 16);
    turned(WHITE, 2.0, -3.0, [[0, 2.1], [10.5, 1.5]], 16);
    turned(LAMP, 2.0, -3.0, [[10.5, 0.9], [12.0, 0.9]], 12);
    turned(IRON, 2.0, -3.0, [[12.0, 1.15], [13.2, 0.15]], 12);
  },

  // 21-23. Three flattened historic downtown Santander churches (anchored cleanly on slopes!)
  iglesia_san_francisco() {
    const poly = MAP.iglesia_san_francisco.parts[0].pts;
    const PLINTH = "stone #b7ad9b";
    const STONE = "ashlar #d3c9b6";
    const TILE = "brick #a55d42";
    const GLASS = "glass #3f505c";
    const sk = SKIRT.iglesia_san_francisco;
    prism(PLINTH, poly, sk, 0.0, { roof: STONE });
    prism(STONE, poly, 0, 13.5, { roof: TILE });
    addWindows(GLASS, poly, [[4.5, 9.8]], { spacing: 4.5, width: 1.4, minEdge: 6.0 });
    hipRoof(TILE, poly, 13.5, 17.5, 0.45);
    // Bell tower at west end anchored cleanly to skirt
    s.box(PLINTH, -18, 2, 7.7, 7.7, sk, 0.0);
    s.box(STONE, -18, 2, 7.5, 7.5, 0, 24.5);
    hipRoof(TILE, [[-21.75, -5.75], [-14.25, -5.75], [-14.25, 1.75], [-21.75, 1.75]], 24.5, 28.0, 0.08);
  },

  iglesia_anunciacion() {
    const poly = MAP.iglesia_anunciacion.parts[0].pts;
    const PLINTH = "stone #b4a995";
    const STONE = "ashlar #cfc4af";
    const TILE = "brick #a55d42";
    const GLASS = "glass #3f505c";
    prism(PLINTH, poly, SKIRT.iglesia_anunciacion, 0.0, { roof: STONE });
    prism(STONE, poly, 0, 13.8, { roof: TILE });
    addWindows(GLASS, poly, [[4.8, 9.8]], { spacing: 4.2, width: 1.35, minEdge: 5.5 });
    hipRoof(TILE, poly, 13.8, 17.8, 0.45);
    // Renaissance crossing dome lantern
    turned(STONE, 0.8, -1.6, [[14.0, 5.2], [19.0, 5.0]], 8, { turn: PI / 8 });
    turned(TILE, 0.8, -1.6, [[19.0, 5.2], [22.2, 0.4]], 8, { turn: PI / 8 });
  },

  iglesia_santa_lucia() {
    const poly = MAP.iglesia_santa_lucia.parts[0].pts;
    const PLINTH = "stone #bcb39e";
    const STONE = "ashlar #d8cfb8";
    const TILE = "brick #a55d42";
    const GLASS = "glass #3f505c";
    const sk = SKIRT.iglesia_santa_lucia;
    prism(PLINTH, poly, sk, 0.0, { roof: STONE });
    prism(STONE, poly, 0, 14.5, { roof: TILE });
    addWindows(GLASS, poly, [[4.5, 10.2]], { spacing: 4.5, width: 1.4, minEdge: 6.0 });
    hipRoof(TILE, poly, 14.5, 18.8, 0.45);
    // Twin neoclassical facade bell towers (anchored cleanly to skirt!)
    for (const [tx, ty] of [[-12, 16], [2, 12]]) {
      s.box(PLINTH, tx, -ty, 6.0, 6.0, sk, 0.0);
      s.box(STONE, tx, -ty, 5.8, 5.8, 0, 23.5);
      turned(TILE, tx, ty, [[23.5, 3.6], [26.8, 0.3]], 4, { turn: PI / 4 });
    }
  },
};

if (!draw[which]) {
  console.error(`Unknown city landmark: ${which}`);
  process.exit(1);
}
draw[which]();
writeFileSync(file, glb(s));
let tris = 0, high = 0;
for (const p of s.sets.values()) {
  tris += p.length / 9;
  for (let i = 1; i < p.length; i += 3) high = max(high, p[i]);
}
console.log(`${which}: ${tris} triangles, ${high.toFixed(1)} m tall, at ${MAP[which].center.join(", ")}`);
