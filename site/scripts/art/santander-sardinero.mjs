// 24 architectural 3D models covering El Sardinero, Piquío, Valdenoja, Mataleñas & Cueto (.glb):
//   node site/scripts/art/santander-sardinero.mjs <name> .cache/<name>.glb
// Footprints from OpenStreetMap (santander-sardinero.json). Key landmarks verified against Wikimedia Commons photos.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-sardinero.json", import.meta.url), "utf8"));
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
const walls = (m, out, y0, y1, d = 0.18, minEdge = 0.05) => {
  const o = ccw(out);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    if (len < minEdge) return;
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
const hipRoof = (m, out, y0, y1, inset = 0.58) => {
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
const addWindows = (glassMat, out, rows, { spacing = 3.5, width = 1.45, minEdge = 4.5, offset = 0.16 } = {}) => {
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
// for all El Sardinero, Piquío, Valdenoja, Mataleñas & Cueto models.
const SKIRT = {
  casa_rosales: -3.0,
  edificio_noray: -5.5,
  edificio_orotava: -3.5,
  sotomar: -3.8,
  gran_hotel_sardinero: -3.6,
  gran_hotel_victoria: -3.4,
  hotel_chiqui: -8.0,
  palacio_del_mar: -7.8,
  hotel_santemar: -6.8,
  iglesia_virgen_faro: -3.4,
  iglesia_san_roque: -4.0,
  iglesia_cueto: -3.5,
  jardines_matalenas: -4.0,
  casona_piquio: -4.0,
  las_olas: -3.8,
  maremondo: -4.3,
  aemet_cueto: -4.0,
  tenis_magdalena: -5.2,
  residencia_pereda: -7.0,
  torre_feygon: -3.5,
  los_palacios: -5.0,
  nuevo_valdenoja_1: -3.8,
  nuevo_valdenoja_2: -3.8,
  auditorio_sardinero: -2.5,
};

// Reusable helper for multi-part Santander residential complexes (Valdenoja brick+white, or Sardinero coastal white)
const renderEnsemble = (key, { wall, plinth, trim, roof, glass, balcony = null, minTop = 0, roofRise = 2.6, inset = 0.65 }) => {
  const parts = MAP[key].parts;
  const sk = SKIRT[key] ?? -2.5;
  const totalPts = parts.reduce((t, p) => t + p.pts.length, 0);
  const trimMin = totalPts > 300 ? 2.4 : totalPts > 140 ? 1.2 : 0.25;
  const balcMin = totalPts > 300 ? 3.8 : totalPts > 140 ? 2.2 : 1.0;
  const balcStep = totalPts > 300 ? 6.6 : 3.3;
  for (const p of parts) {
    const top = max(p.top, minTop);
    const baseH = min(2.6, top);
    prism(plinth, p.pts, sk, baseH, { roof: wall });
    if (top > baseH) {
      prism(wall, p.pts, baseH, top, { roof });
      walls(trim, p.pts, top - 0.35, top + 0.25, 0.18, trimMin);
      if (top >= 7) {
        const rows = [];
        for (let y = 3.4; y + 2.0 <= top; y += 3.3) rows.push([y, y + 1.85]);
        addWindows(glass, p.pts, rows, { spacing: 3.4, width: 1.5, minEdge: 5.0 });
        if (balcony) {
          for (let y = 6.2; y + 1.5 <= top; y += balcStep) walls(balcony, p.pts, y, y + 0.45, 0.18, balcMin);
        }
        if (roofRise > 0 && top >= 9.5) hipRoof(roof, p.pts, top, top + roofRise, inset);
      }
    }
  }
};

const draw = {
  // 1. Gran Hotel Sardinero (w782477242) — photo-verified from File:Santander - Gran Hotel Sardinero 01.jpg!
  // Bright WHITE Belle Époque palace right beside Gran Casino on Plaza de Italia:
  // 4 steep dark-slate mansard roof pavilions with round oculus dormers & iron cresting, central white clock pediment, arched 2nd-floor gallery!
  gran_hotel_sardinero() {
    const parts = MAP.gran_hotel_sardinero.parts;
    const WHITE = "paint #f4f3ef";
    const TRIM = "paint #faf9f6";
    const PLINTH = "stone #e2dfd8";
    const SLATE = "slate #525964";
    const GLASS = "glass #3f5566";
    const IRON = "metal #2f343a";

    const sk = SKIRT.gran_hotel_sardinero;
    for (const p of parts) {
      const top = min(max(p.top, 14.5), 17.5);
      prism(PLINTH, p.pts, sk, 3.2, { roof: WHITE });
      prism(WHITE, p.pts, 3.2, top, { roof: SLATE });
      walls(TRIM, p.pts, 3.1, 3.55);
      walls(TRIM, p.pts, 10.6, 11.1);
      walls(TRIM, p.pts, top - 0.4, top + 0.65); // white cornice balustrade
      addWindows(GLASS, p.pts, [[4.2, 6.6], [7.6, 10.2], [11.8, 14.0]], { spacing: 3.0, width: 1.35, minEdge: 4.5 });
      // Dark wrought-iron balcony bands on upper stories
      for (const yb of [7.3, 11.4]) walls(IRON, p.pts, yb, yb + 0.42);
      if (top >= 15) hipRoof(SLATE, shrink(p.pts, 0.94), top, top + 2.2, 0.72);
    }
    // Signature FOUR steep slate mansard pavilions along the east Plaza de Italia facade (deg ~78.8 deg -> long axis N-S!)
    const ang = (78.8 * PI) / 180;
    const ca = cos(ang), sa = sin(ang);
    const pav = (u, v, lu, lv, hBase, hTop) => {
      const cx = u * ca - v * sa, cy = u * sa + v * ca;
      orientedBox(WHITE, cx, cy, ang, lu, lv, hBase - 2.0, hBase, { roof: SLATE });
      const pt = (du, dv) => [cx + du * ca - dv * sa, cy + du * sa + dv * ca];
      const basePts = [pt(-lu / 2, -lv / 2), pt(lu / 2, -lv / 2), pt(lu / 2, lv / 2), pt(-lu / 2, lv / 2)];
      hipRoof(SLATE, basePts, hBase, hTop, 0.45);
      // Decorative iron cresting rail along mansard peak
      orientedBox(IRON, cx, cy, ang, lu * 0.45, lv * 0.45, hTop, hTop + 0.85, { roof: IRON });
    };
    // 4 front pavilions + 2 rear corner pavilions (matching photo!)
    for (const u of [-20.5, -5.8, 6.2, 20.5]) pav(u, -12.5, 8.2, 8.6, 17.5, 22.2);
    for (const u of [-19.5, 19.5]) pav(u, 11.5, 8.0, 8.0, 17.5, 21.8);
    // Central white arched clock pediment between the two middle mansard pavilions
    const ccx = 0.2 * ca - (-15.5) * sa, ccy = 0.2 * sa + (-15.5) * ca;
    orientedBox(TRIM, ccx, ccy, ang, 5.2, 2.2, 16.5, 20.4, { gable: 1.8, roofMat: TRIM });
  },

  // 2. Hotel Chiqui (w835452129) — iconic bright white stepped nautical promontory hotel at the north tip of Segunda Playa!
  hotel_chiqui() {
    const poly = MAP.hotel_chiqui.parts[0].pts;
    const WHITE = "paint #f4f3ef";
    const PLINTH = "stone #d2cec4";
    const GLASS = "glass #3f5e74";
    const ROOF = "concrete #dfdeda";
    const BLUE = "paint #336a94";

    // Stone coastal seawall plinth anchored cleanly down to promontory rock (-8.0 m) + stepped white terraced nautical decks
    prism(PLINTH, poly, SKIRT.hotel_chiqui, 3.0, { roof: WHITE });
    prism(WHITE, poly, 3.0, 10.5, { roof: ROOF });
    addWindows(GLASS, poly, [[3.8, 6.0], [7.2, 9.4]], { spacing: 3.4, width: 2.2, minEdge: 5.0 });
    // Stepped upper sea-view hotel block (inset slightly for panoramic terraces)
    const upper = shrink(poly, 0.78);
    prism(WHITE, upper, 10.5, 20.8, { roof: ROOF });
    addWindows(GLASS, upper, [[11.4, 13.5], [14.6, 16.7], [17.8, 19.8]], { spacing: 3.2, width: 2.1, minEdge: 5.0 });
    // Continuous nautical white balcony ledges & subtle Cantabrian blue trim line at penthouse
    for (const yb of [6.5, 9.9, 13.9, 17.1, 20.3]) walls(WHITE, yb > 10.5 ? upper : poly, yb, yb + 0.55);
    walls(BLUE, upper, 20.4, 21.1);
    prism(WHITE, shrink(upper, 0.62), 20.8, 23.2, { roof: ROOF });
  },

  // 3. Gran Hotel Victoria (w797344932) — bright white hillside hotel overlooking Primera Playa & Magdalena
  gran_hotel_victoria() {
    renderEnsemble("gran_hotel_victoria", {
      wall: "paint #f3f1eb", plinth: "stone #d8d4ca", trim: "paint #faf8f4",
      roof: "slate #4d545e", glass: "glass #445c6e", balcony: "paint #eae7df", roofRise: 2.6, inset: 0.62,
    });
  },

  // 4. Hotel Santemar (w802927351, 99x90 m, 38 m) — Santander's largest landmark hotel in El Sardinero
  hotel_santemar() {
    renderEnsemble("hotel_santemar", {
      wall: "paint #ece8de", plinth: "stone #cfc9bc", trim: "paint #f6f4ee",
      roof: "concrete #b8b6b0", glass: "glass #3f586b", balcony: "paint #dcd6c9", roofRise: 0,
    });
  },

  // 5. Maremondo (w782476649) — iconic Primera Playa beachfront restaurant & glazed seafront terrace
  maremondo() {
    const parts = MAP.maremondo.parts;
    const PLINTH = "stone #c4beb2";
    const WHITE = "paint #f3f2ee";
    const WOOD = "paint #b58d60";
    const GLASS = "glass #4a6b80";
    const ROOF = "slate #5c636b";
    for (const p of parts) {
      const top = max(p.top, 6.5);
      prism(PLINTH, p.pts, SKIRT.maremondo, 0.0, { roof: WHITE });
      prism(WHITE, p.pts, 0, top, { roof: ROOF });
      addWindows(GLASS, p.pts, [[1.4, min(5.4, top - 0.8)]], { spacing: 3.2, width: 2.3, minEdge: 4.0 });
      walls(WOOD, p.pts, top - 0.5, top + 0.15);
      hipRoof(ROOF, p.pts, top, top + 1.8, 0.65);
    }
  },

  // 6. Iglesia de San Roque (w822499715) — photo-verified from File:Santander - Iglesia de San Roque 1.jpg!
  // 1950s bright WHITE rationalist church + tall slender square white bell tower crowned with VERDIGRIS GREEN COPPER CAP,
  // round clock dial & long vertical glass slit window, stone portico, blue ceramic niche & facade cross!
  iglesia_san_roque() {
    const parts = MAP.iglesia_san_roque.parts;
    const WHITE = "paint #f0eee8";
    const STONE = "stone #d2cbc0";
    const COPPER = "copper #569d8b";
    const BLUE = "paint #3f5ea8";
    const GLASS = "glass #3b4f5e";
    const CLOCK = "paint #f7f6f2";
    const IRON = "metal #2d3136";
    const sk = SKIRT.iglesia_san_roque;

    // Main bright white rationalist nave raised to authentic ~14.5 m (anchored to hillside skirt -4.0 m)
    for (const p of parts) {
      const top = max(p.top + 6.5, 13.5);
      prism(STONE, p.pts, sk, 2.2, { roof: WHITE });
      prism(WHITE, p.pts, 2.2, top, { roof: COPPER });
      walls(COPPER, p.pts, top - 0.35, top + 0.55); // verdigris copper parapet cornice
      addWindows(GLASS, p.pts, [[4.5, 10.5]], { spacing: 4.4, width: 1.5, minEdge: 5.5 });
      hipRoof(COPPER, shrink(p.pts, 0.94), top, top + 2.4, 0.62);
    }
    // Signature tall slender square white rationalist bell tower (27 m) with green copper belfry crown, round clock & vertical glass slit!
    const tx = 13.5, ty = 12.0;
    s.box(STONE, tx, -ty, 6.8, 6.8, sk, 3.2);
    s.box(WHITE, tx, -ty, 6.4, 6.4, 3.2, 24.4);
    // Verdigris green oxidized copper cap (visible at top of photo!)
    s.box(COPPER, tx, -ty, 6.5, 6.5, 24.4, 26.8);
    // Tall vertical glass slit window on tower shaft + round clock face on upper faces
    s.quad(GLASS, at(tx - 0.55, ty + 3.28, 7.0), at(tx + 0.55, ty + 3.28, 7.0), at(tx + 0.55, ty + 3.28, 19.5), at(tx - 0.55, ty + 3.28, 19.5));
    s.quad(GLASS, at(tx + 0.55, ty - 3.28, 7.0), at(tx - 0.55, ty - 3.28, 7.0), at(tx - 0.55, ty - 3.28, 19.5), at(tx + 0.55, ty - 3.28, 19.5));
    for (const fy of [ty + 3.28, ty - 3.28]) {
      const sgn = fy > ty ? 1 : -1;
      s.quad(CLOCK, at(tx - 1.3 * sgn, fy, 21.0), at(tx + 1.3 * sgn, fy, 21.0), at(tx + 1.3 * sgn, fy, 23.6), at(tx - 1.3 * sgn, fy, 23.6));
      s.bar(IRON, at(tx, fy + 0.05 * sgn, 22.3), at(tx, fy + 0.05 * sgn, 23.2), 0.14);
    }
    // Blue ceramic sanctuary niche & stepped stone cross on main front facade
    s.box(BLUE, -2.0, -14.5, 3.4, 0.5, 7.5, 11.8);
    s.bar(STONE, at(-2.0, 14.5, 14.5), at(-2.0, 14.5, 18.2), 0.55);
    s.bar(STONE, at(-3.3, 14.5, 17.0), at(-0.7, 14.5, 17.0), 0.5);
  },

  // 7. Auditorio de El Sardinero (w842120780) — raised from 4 m to curved white open coastal amphitheater pavilion
  auditorio_sardinero() {
    const poly = MAP.auditorio_sardinero.parts[0].pts;
    const WHITE = "paint #f0eee8";
    const CONC = "concrete #d5d2ca";
    const ROOF = "metal #7d8690";
    prism(CONC, poly, 0, 2.2, { roof: WHITE });
    prism(WHITE, poly, 2.2, 7.8, { roof: ROOF });
    hipRoof(ROOF, poly, 7.8, 10.6, 0.45);
  },

  // 8. Torre / Edificio Feygón (r11704802, 51.43 m verified!) — Santander's tallest beachfront residential complex overlooking Segunda Playa & Mesones!
  torre_feygon() {
    const parts = MAP.torre_feygon.parts;
    const BRICK = "brick #c2805e";
    const CREAM = "paint #ede7da";
    const PLINTH = "stone #cfc7b8";
    const GLASS = "glass #445d70";
    const ROOF = "concrete #a8a6a0";

    // Scale tallest tower section cleanly up to verified 51.4 m, anchored down to skirt (-3.5 m)
    const maxOsm = max(...parts.map((p) => p.top));
    for (const p of parts) {
      const top = p.top >= maxOsm - 1 ? 51.4 : roundHeight(p.top * 1.25, 14, 44);
      prism(PLINTH, p.pts, SKIRT.torre_feygon, 3.4, { roof: BRICK });
      prism(BRICK, p.pts, 3.4, top, { roof: ROOF });
      // Crisp horizontal cream-white continuous balcony bands every floor (iconic 1960s/70s beachfront tower look!)
      const rows = [];
      for (let y = 4.2; y + 2.0 <= top; y += 3.1) {
        rows.push([y, y + 1.8]);
        walls(CREAM, p.pts, y - 0.55, y + 0.05, 0.18, 2.2);
      }
      addWindows(GLASS, p.pts, rows, { spacing: 3.4, width: 1.9, minEdge: 5.0 });
      walls(CREAM, p.pts, top - 0.6, top + 0.4, 0.18, 1.2);
    }
  },

  // 9. Edificio Orotava (w802897433, 41.5 m) — tall bright white landmark residential tower behind Plaza de Italia
  edificio_orotava() {
    renderEnsemble("edificio_orotava", {
      wall: "paint #f1efe8", plinth: "stone #d8d3c8", trim: "paint #faf8f4",
      roof: "concrete #b0aea8", glass: "glass #455e70", balcony: "paint #e2ddd2", roofRise: 0,
    });
  },

  // 10. Real Sociedad de Tenis de La Magdalena (w704279922) — white coastal club & terraces overlooking Playa del Camello
  tenis_magdalena() {
    renderEnsemble("tenis_magdalena", {
      wall: "paint #f3f1eb", plinth: "stone #d5cfc2", trim: "paint #faf8f4",
      roof: "brick #a65e43", glass: "glass #486375", balcony: "paint #e8e4da", minTop: 8.5, roofRise: 2.2, inset: 0.55,
    });
  },

  // 11. Edificio Noray (w854464290, 126x51 m, 38 m) — iconic Valdenoja / Av. de Cantabria stepped brick-and-white residential landmark
  edificio_noray() {
    renderEnsemble("edificio_noray", {
      wall: "brick #bc6e52", plinth: "stone #d8d0c2", trim: "paint #f0ece3",
      roof: "slate #4b525c", glass: "glass #435a6c", balcony: "paint #ece7dd", roofRise: 2.8, inset: 0.65,
    });
  },

  // 12. Hotel Palacio del Mar (w852011528, 67x62 m, 21 m) — iconic Valdenoja brick-and-white 4-star hotel on Av. de Cantabria
  palacio_del_mar() {
    renderEnsemble("palacio_del_mar", {
      wall: "brick #b4654a", plinth: "ashlar #ded7c9", trim: "paint #f2efe8",
      roof: "slate #474e58", glass: "glass #42596b", balcony: "paint #ece7dc", roofRise: 3.0, inset: 0.62,
    });
  },

  // 13-18. Signature Valdenoja & Mataleñas & Piquío residential ensembles
  nuevo_valdenoja_1() {
    renderEnsemble("nuevo_valdenoja_1", {
      wall: "brick #c27858", plinth: "stone #dcd5c7", trim: "paint #f2eee6",
      roof: "slate #4d545e", glass: "glass #445a6c", balcony: "paint #ede8de", roofRise: 2.8, inset: 0.62,
    });
  },
  nuevo_valdenoja_2() {
    renderEnsemble("nuevo_valdenoja_2", {
      wall: "brick #bc7152", plinth: "stone #dcd5c7", trim: "paint #f2eee6",
      roof: "slate #4d545e", glass: "glass #445a6c", balcony: "paint #ede8de", roofRise: 2.8, inset: 0.62,
    });
  },
  los_palacios() {
    renderEnsemble("los_palacios", {
      wall: "paint #e7dfd0", plinth: "stone #cfc7b8", trim: "paint #f4f0e8",
      roof: "brick #a65c41", glass: "glass #445a6c", balcony: "paint #dfd6c6", roofRise: 2.6, inset: 0.58,
    });
  },
  residencia_pereda() {
    renderEnsemble("residencia_pereda", {
      wall: "paint #e4dac8", plinth: "stone #ccc3b4", trim: "paint #f2ede4",
      roof: "brick #a85e43", glass: "glass #445a6c", balcony: "paint #dad0be", roofRise: 2.6, inset: 0.62,
    });
  },
  las_olas() {
    renderEnsemble("las_olas", {
      wall: "paint #ece7dc", plinth: "stone #d2cabd", trim: "paint #f6f3ec",
      roof: "slate #4c535d", glass: "glass #455e70", balcony: "paint #e2dcd0", roofRise: 2.6, inset: 0.62,
    });
  },
  jardines_matalenas() {
    renderEnsemble("jardines_matalenas", {
      wall: "brick #c47d5d", plinth: "stone #d8d1c4", trim: "paint #f2eee6",
      roof: "brick #a55d42", glass: "glass #455e70", balcony: "paint #ece6da", roofRise: 2.6, inset: 0.6,
    });
  },
  casona_piquio() {
    renderEnsemble("casona_piquio", {
      wall: "paint #f2efe8", plinth: "stone #d8d2c6", trim: "paint #faf8f4",
      roof: "slate #4a515b", glass: "glass #445c6e", balcony: "paint #e6e1d6", roofRise: 2.8, inset: 0.55,
    });
  },
  sotomar() {
    renderEnsemble("sotomar", {
      wall: "paint #efeae0", plinth: "stone #d5cfc2", trim: "paint #f8f6f0",
      roof: "concrete #b0aea8", glass: "glass #445d70", balcony: "paint #e0dace", roofRise: 0,
    });
  },

  // 19. Iglesia de Santa María de Cueto (w983867564) — historic Cantabrian stone parish church & bell tower at the heart of Cueto!
  iglesia_cueto() {
    const parts = MAP.iglesia_cueto.parts;
    const STONE = "ashlar #cfc5b0";
    const WHITE = "paint #ede8dd";
    const TILE = "brick #a65c41";
    const GLASS = "glass #3f505c";
    const DARK = "paint #333336";
    const IRON = "metal #34383e";
    const sk = SKIRT.iglesia_cueto;

    for (const p of parts) {
      const top = max(p.top + 4.5, 11.2);
      prism(STONE, p.pts, sk, 2.5, { roof: WHITE });
      prism(WHITE, p.pts, 2.5, top, { roof: TILE });
      addWindows(GLASS, p.pts, [[4.5, 8.2]], { spacing: 4.5, width: 1.25, minEdge: 5.5 });
      hipRoof(TILE, p.pts, top, top + 3.4, 0.42);
    }
    // Square Cantabrian stone bell tower rising at west end of Cueto parish church (21.5 m, anchored to sk)
    const tx = -12.0, ty = -4.0;
    s.box(STONE, tx, -ty, 6.2, 6.2, sk, 17.5);
    s.box(DARK, tx, -ty, 2.2, 6.35, 13.5, 16.2);
    s.box(DARK, tx, -ty, 6.35, 2.2, 13.5, 16.2);
    hipRoof(TILE, [[tx - 3.3, ty - 3.3], [tx + 3.3, ty - 3.3], [tx + 3.3, ty + 3.3], [tx - 3.3, ty + 3.3]], 17.5, 20.5, 0.06);
    s.bar(IRON, at(tx, ty, 20.3), at(tx, ty, 21.8), 0.14);
  },

  // 20. Iglesia de Nuestra Señora Virgen del Faro (w909258372) — coastal Cueto/Valdenoja church
  iglesia_virgen_faro() {
    const poly = MAP.iglesia_virgen_faro.parts[0].pts;
    const WHITE = "paint #f0ede5";
    const STONE = "ashlar #cfc6b4";
    const TILE = "brick #a65d42";
    const GLASS = "glass #425868";
    const IRON = "metal #34383e";
    const sk = SKIRT.iglesia_virgen_faro;

    prism(STONE, poly, sk, 2.4, { roof: WHITE });
    prism(WHITE, poly, 2.4, 11.8, { roof: TILE });
    addWindows(GLASS, poly, [[4.2, 9.2]], { spacing: 4.2, width: 1.5, minEdge: 5.0 });
    hipRoof(TILE, poly, 11.8, 16.2, 0.35);
    // Slender white coastal bell tower beside the sanctuary (19.5 m, stone plinth anchored to sk)
    s.box(STONE, 10.0, -8.0, 4.8, 4.8, sk, 0.0);
    s.box(WHITE, 10.0, -8.0, 4.6, 4.6, 0, 17.8);
    s.bar(IRON, at(10.0, 8.0, 17.8), at(10.0, 8.0, 20.2), 0.16);
    s.bar(IRON, at(9.2, 8.0, 19.4), at(10.8, 8.0, 19.4), 0.14);
  },

  // 21. Casa Rosales (w925096809) — historic Cantabrian casona near Mataleñas & Cabo Mayor
  casa_rosales() {
    renderEnsemble("casa_rosales", {
      wall: "ashlar #dcd2be", plinth: "stone #c2b7a1", trim: "paint #f0ebe0",
      roof: "brick #a55c40", glass: "glass #3f5260", minTop: 10.5, roofRise: 3.0, inset: 0.45,
    });
  },

  // 22. AEMET Cantabria — Observatorio Meteorológico de Cabo Mayor / Cueto (w981961263)
  aemet_cueto() {
    const parts = MAP.aemet_cueto.parts;
    const WHITE = "paint #efede8";
    const STONE = "stone #cfc9be";
    const ROOF = "slate #636b73";
    const GLASS = "glass #465d6e";
    for (const p of parts) {
      const top = max(p.top, 9.5);
      prism(STONE, p.pts, SKIRT.aemet_cueto, 2.2, { roof: WHITE });
      prism(WHITE, p.pts, 2.2, top, { roof: ROOF });
      addWindows(GLASS, p.pts, [[3.2, 5.6], [6.6, 8.6]], { spacing: 3.4, width: 1.4, minEdge: 5.0 });
      hipRoof(ROOF, p.pts, top, top + 1.8, 0.65);
    }
    // Signature white meteorological radar / observation radome sphere on tower!
    turned(WHITE, 8.0, 5.0, [[9.5, 1.8], [13.5, 1.6], [14.2, 2.5], [15.4, 2.8], [16.6, 2.5], [17.4, 1.4], [17.8, 0.2]], 16);
  },
};

function roundHeight(v, lo, hi) { return max(lo, min(hi, Math.round(v * 2) / 2)); }

if (!draw[which]) {
  console.error(`Unknown sardinero landmark: ${which}`);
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
