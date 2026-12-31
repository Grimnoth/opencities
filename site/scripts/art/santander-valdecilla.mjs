// 14 photo-verified architectural 3D models covering Santander's Valdecilla, Cuatro Caminos,
// Pronillo, Calle Alta, Castilla-Hermida & Barrio Pesquero (District 7) (.glb):
//   node site/scripts/art/santander-valdecilla.mjs <name> <out.glb>
//   node site/scripts/art/santander-valdecilla.mjs --all <out-dir>
// Footprints & LiDAR slope offsets from OpenStreetMap / places/es/santander/scene.json (santander-valdecilla.json).
// Proportions, roofs & materials verified visually against openly licensed Wikimedia Commons photographs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, abs, max, min, hypot, floor, ceil } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-valdecilla.json", import.meta.url), "utf8"));

let s = shape();
const at = (e, n, y) => [e, y, -n];

const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2;
const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);

// Remove consecutive duplicate/near-duplicate points so triangulation never emits degenerate slivers.
const cleanPoly = (pts, eps = 0.05) => {
  const out = [];
  for (const p of pts) {
    const prev = out.at(-1);
    if (!prev || hypot(p[0] - prev[0], p[1] - prev[1]) > eps) out.push(p);
  }
  while (out.length > 2 && hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) <= eps) out.pop();
  return out;
};

const lid = (m, out, y, holes = []) => {
  const o = ccw(cleanPoly(out));
  if (o.length < 3) return;
  const v = (p) => p.map(([a, b]) => new Vector2(a, b));
  const h = holes.map((q) => [...ccw(cleanPoly(q))].reverse()).filter((q) => q.length >= 3);
  const all = [...o, ...h.flat()];
  for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) {
    const p = f.map((i) => all[i]);
    if (!p[0] || !p[1] || !p[2]) continue;
    const tri = area(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

const walls = (m, out, y0, y1) => {
  const o = ccw(cleanPoly(out));
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  }
};

// Offset each edge outward along its own edge normal by `offset` (zero Z-fighting with main facade walls).
const offsetWalls = (m, out, y0, y1, offset = 0.08, minEdge = 1.2) => {
  const o = ccw(cleanPoly(out));
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) continue;
    const nx = (dy / len) * offset, ny = (-dx / len) * offset;
    s.quad(m, at(p[0] + nx, p[1] + ny, y0), at(q[0] + nx, q[1] + ny, y0), at(q[0] + nx, q[1] + ny, y1), at(p[0] + nx, p[1] + ny, y1));
  }
};

const prism = (m, out, y0, y1, { roof = m } = {}) => {
  walls(m, out, y0, y1);
  if (roof) lid(roof, out, y1);
};

// Stacked vertical courses along a polygon with zero Y overlap (no Z-fighting).
const stackedPrism = (out, bands, roofMat) => {
  for (const [m, y0, y1] of bands) {
    if (y1 > y0) walls(m, out, y0, y1);
  }
  if (roofMat && bands.length) lid(roofMat, out, bands.at(-1)[2]);
};

const shrink = (pts, f) => {
  const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
  const cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  return pts.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
};

const hipRoof = (m, out, y0, y1, inset = 0.55) => {
  const o = ccw(cleanPoly(out));
  if (o.length < 3) return;
  const top = shrink(o, inset);
  for (let i = 0; i < o.length; i++) {
    const n = (i + 1) % o.length;
    s.quad(m, at(...o[i], y0), at(...o[n], y0), at(...top[n], y1), at(...top[i], y1));
  }
  lid(m, top, y1);
};

const turned = (m, e, n, list, sides = 14, { turn = 0, cap = true, base = false } = {}) =>
  s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02);
    return at(e + q * cos(a), n + q * sin(a), y);
  })), { cap, base });

// Local rotated frame helper: angle in degrees, +u along length, +v perpendicular left.
const frameOf = (deg, ox = 0, oy = 0) => {
  const rad = (deg * PI) / 180, ca = cos(rad), sa = sin(rad);
  const xy = (u, v) => [ox + u * ca - v * sa, oy + u * sa + v * ca];
  const pt = (u, v, y) => at(...xy(u, v), y);
  const rectUV = (u0, u1, v0, v1) => [xy(u0, v0), xy(u1, v0), xy(u1, v1), xy(u0, v1)];
  const box = (m, u0, u1, v0, v1, y0, y1, { roof = m, gable = 0, gableAxis = "u", roofMat = m, gableMat = m } = {}) => {
    const corners = rectUV(u0, u1, v0, v1);
    prism(m, corners, y0, y1, { roof: gable > 0 ? null : roof });
    if (gable > 0) {
      if (gableAxis === "u") {
        // Ridge runs along u (from u0 to u1), slopes down to v0 and v1
        const vm = (v0 + v1) / 2;
        s.quad(roofMat, pt(u0, v0, y1), pt(u1, v0, y1), pt(u1, vm, y1 + gable), pt(u0, vm, y1 + gable));
        s.quad(roofMat, pt(u1, v1, y1), pt(u0, v1, y1), pt(u0, vm, y1 + gable), pt(u1, vm, y1 + gable));
        s.tri(gableMat, pt(u0, v1, y1), pt(u0, v0, y1), pt(u0, vm, y1 + gable));
        s.tri(gableMat, pt(u1, v0, y1), pt(u1, v1, y1), pt(u1, vm, y1 + gable));
      } else {
        // Ridge runs along v (from v0 to v1), slopes down to u0 and u1
        const um = (u0 + u1) / 2;
        s.quad(roofMat, pt(u0, v1, y1), pt(u0, v0, y1), pt(um, v0, y1 + gable), pt(um, v1, y1 + gable));
        s.quad(roofMat, pt(u1, v0, y1), pt(u1, v1, y1), pt(um, v1, y1 + gable), pt(um, v0, y1 + gable));
        s.tri(gableMat, pt(u0, v0, y1), pt(u1, v0, y1), pt(um, v0, y1 + gable));
        s.tri(gableMat, pt(u1, v1, y1), pt(u0, v1, y1), pt(um, v1, y1 + gable));
      }
    }
  };
  // Quad on a face perpendicular to v (normal = +v if dir=+1, -v if dir=-1)
  const faceV = (m, u0, u1, v, y0, y1, dir = -1) => {
    if (dir < 0) s.quad(m, pt(u0, v, y0), pt(u1, v, y0), pt(u1, v, y1), pt(u0, v, y1));
    else s.quad(m, pt(u1, v, y0), pt(u0, v, y0), pt(u0, v, y1), pt(u1, v, y1));
  };
  // Quad on a face perpendicular to u (normal = +u if dir=+1, -u if dir=-1)
  const faceU = (m, u, v0, v1, y0, y1, dir = 1) => {
    if (dir > 0) s.quad(m, pt(u, v0, y0), pt(u, v1, y0), pt(u, v1, y1), pt(u, v0, y1));
    else s.quad(m, pt(u, v1, y0), pt(u, v0, y0), pt(u, v0, y1), pt(u, v1, y1));
  };
  // Semicircular arched window on a v-normal face
  const archV = (m, uMid, rad, v, yBase, ySpring, dir = -1, segs = 8) => {
    if (ySpring > yBase) faceV(m, uMid - rad, uMid + rad, v, yBase, ySpring, dir);
    const center = pt(uMid, v, ySpring);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * PI, a1 = ((i + 1) / segs) * PI;
      const p0 = pt(uMid + rad * cos(a0), v, ySpring + rad * sin(a0));
      const p1 = pt(uMid + rad * cos(a1), v, ySpring + rad * sin(a1));
      if (dir < 0) s.tri(m, center, p0, p1);
      else s.tri(m, center, p1, p0);
    }
  };
  // Semicircular arched window on a u-normal face
  const archU = (m, u, vMid, rad, yBase, ySpring, dir = 1, segs = 8) => {
    if (ySpring > yBase) faceU(m, u, vMid - rad, vMid + rad, yBase, ySpring, dir);
    const center = pt(u, vMid, ySpring);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * PI, a1 = ((i + 1) / segs) * PI;
      const p0 = pt(u, vMid + rad * cos(a0), ySpring + rad * sin(a0));
      const p1 = pt(u, vMid + rad * cos(a1), ySpring + rad * sin(a1));
      if (dir > 0) s.tri(m, center, p0, p1);
      else s.tri(m, center, p1, p0);
    }
  };
  // Smooth barrel vault spanning from v0 to v1, arching across [u0..u1]
  const vaultAcross = (roofMat, endMat, u0, u1, v0, v1, y0, rise, segs = 8) => {
    const um = (u0 + u1) / 2, hr = (u1 - u0) / 2;
    const prof = Array.from({ length: segs + 1 }, (_, i) => {
      const t = i / segs, a = PI * (1 - t); // u0 -> u1
      return [um + hr * cos(a), y0 + rise * sin(a)];
    });
    for (let i = 0; i < segs; i++) {
      const [ua, ya] = prof[i], [ub, yb] = prof[i + 1];
      s.quad(roofMat, pt(ua, v0, ya), pt(ub, v0, yb), pt(ub, v1, yb), pt(ua, v1, ya));
      // Closed lunette end walls at v0 (-v normal) and v1 (+v normal)
      s.tri(endMat, pt(um, v0, y0), pt(ub, v0, yb), pt(ua, v0, ya));
      s.tri(endMat, pt(um, v1, y0), pt(ua, v1, ya), pt(ub, v1, yb));
    }
  };
  return { xy, pt, rectUV, box, faceV, faceU, archV, archU, vaultAcross };
};

const addWindows = (glassMat, out, rows, { spacing = 3.6, width = 1.5, minEdge = 4.5, offset = 0.09 } = {}) => {
  const o = ccw(cleanPoly(out));
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) continue;
    const ux = dx / len, uy = dy / len, nx = uy * offset, ny = -ux * offset;
    const usable = len - 1.6;
    if (usable < width) continue;
    const count = max(1, floor(usable / spacing)), step = usable / count;
    for (let k = 0; k < count; k++) {
      const c = 0.8 + (k + 0.5) * step;
      const a0 = [p[0] + ux * (c - width / 2) + nx, p[1] + uy * (c - width / 2) + ny];
      const a1 = [p[0] + ux * (c + width / 2) + nx, p[1] + uy * (c + width / 2) + ny];
      for (const [y0, y1] of rows) s.quad(glassMat, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
    }
  }
};

// Continuous horizontal ribbon glazing offset cleanly outside facade walls (zero Z-fighting)
const addRibbons = (glassMat, out, rows, { margin = 0.8, minEdge = 5.0, offset = 0.08 } = {}) => {
  const o = ccw(cleanPoly(out));
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) continue;
    const ux = dx / len, uy = dy / len, nx = uy * offset, ny = -ux * offset;
    const a0 = [p[0] + ux * margin + nx, p[1] + uy * margin + ny];
    const a1 = [q[0] - ux * margin + nx, q[1] - uy * margin + ny];
    for (const [y0, y1] of rows) s.quad(glassMat, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
  }
};

const skirtOf = (key, extra = 1.6) => min(-1.8, MAP[key].groundRel[0] - extra);

const draw = {
  // 1. Hospital Universitario Marqués de Valdecilla — Edificio Las Torres (w173374191)
  // Photo-verified: File:Hospital Valdecilla.PNG — 3 parallel ventilated light-gray hospital towers rising from sloped hillside podium.
  valdecilla_tres_torres() {
    const parts = MAP.valdecilla_tres_torres.parts;
    const ySkirt = skirtOf("valdecilla_tres_torres"); // -3.19 m (clears -1.59 m downhill edge)
    const PLINTH = "concrete #b4b9be";
    const PANEL = "paint #d6dade";
    const SPANDREL = "metal #aeb5bc";
    const GLASS = "glass #394e5e";
    const TEAL = "glass #386e69";
    const ROOF = "concrete #9fa5ab";
    const TRIM = "metal #6d757d";

    // Podium (p3, top=11 in OSM, uphill ground reaches +13.34 m -> raise podium roof to 17.5 m so it clears north terrace cleanly!)
    const podium = parts.find((p) => p.top < 20);
    if (podium) {
      stackedPrism(podium.pts, [[PLINTH, ySkirt, 6.2], [PANEL, 6.2, 17.5]], ROOF);
      offsetWalls(TRIM, podium.pts, 17.1, 18.0, 0.08, 4.0);
      addRibbons(GLASS, podium.pts, [[7.8, 9.8], [11.6, 13.6], [15.0, 16.6]], { margin: 1.5, minEdge: 8.0 });
    }

    // Three parallel modern hospitalization towers (p0, p1, p2) rising to 43.5 m (~30 m above uphill north podium)
    const towers = parts.filter((p) => p.top >= 20);
    for (const t of towers) {
      stackedPrism(t.pts, [[PLINTH, ySkirt, 17.5], [PANEL, 17.5, 43.5]], ROOF);
      const rows = [];
      for (let y = 18.8; y + 1.8 <= 42.5; y += 3.3) rows.push([y, y + 1.75]);
      addRibbons(GLASS, t.pts, rows, { margin: 1.2, minEdge: 7.0, offset: 0.09 });
      // Crisp horizontal ventilated-panel aluminum band accents
      for (const ys of [21.6, 28.2, 34.8, 41.4]) offsetWalls(SPANDREL, t.pts, ys, ys + 0.35, 0.07, 6.0);
      offsetWalls(TRIM, t.pts, 43.1, 44.1, 0.1, 5.0);
      // Compact rooftop mechanical penthouse on each tower
      prism(SPANDREL, shrink(t.pts, 0.52), 43.5, 46.2, { roof: ROOF });
    }
    // Signature glazed vertical stairwell bays linking podium to towers
    const f = frameOf(-64.7);
    for (const [u, v] of [[18, 40], [18, 0], [18, -42]]) {
      f.box(TEAL, u - 2.5, u + 2.5, v - 2.2, v + 2.2, 17.5, 43.5, { roof: TRIM });
    }
  },

  // 2. Hospital Universitario Marqués de Valdecilla — Edificio 2 de Noviembre (w404609691)
  // Photo-verified: File:Hospital Valdecilla.PNG — tall light-gray hospital block with regular vertical punched window grid & teal corner stairwell.
  valdecilla_2_noviembre() {
    const parts = MAP.valdecilla_2_noviembre.parts;
    const ySkirt = skirtOf("valdecilla_2_noviembre"); // -6.24 m (clears -4.64 m downhill slope)
    const PLINTH = "concrete #aeb3b8";
    const WALL = "concrete #c5c9cd";
    const BAND = "paint #dadde0";
    const GLASS = "glass #364a58";
    const TEAL = "glass #38706a";
    const ROOF = "concrete #9da2a8";
    const TRIM = "metal #687078";

    for (const p of parts) {
      // Raise low 4m podium (p3) to 10.5m so it clears +3.47m uphill ground cleanly; keep tower slabs at authentic 36..43m
      const top = p.top < 10 ? 10.5 : p.top + 1.5;
      stackedPrism(p.pts, [[PLINTH, ySkirt, 4.0], [WALL, 4.0, top]], ROOF);
      offsetWalls(TRIM, p.pts, top - 0.4, top + 0.5, 0.09, 4.0);
      const rows = [];
      const startY = top > 20 ? 6.2 : 5.2;
      for (let y = startY; y + 1.9 <= top - 0.8; y += 3.25) rows.push([y, y + 1.85]);
      if (top > 20) {
        addWindows(GLASS, p.pts, rows, { spacing: 3.1, width: 1.55, minEdge: 6.0, offset: 0.09 });
        for (const yb of [12.5, 22.2, 32.0]) if (yb < top - 2) offsetWalls(BAND, p.pts, yb, yb + 0.35, 0.06, 6.0);
        // Rooftop elevator/mechanical crown
        if (top >= 39) prism(WALL, shrink(p.pts, 0.45), top, top + 2.8, { roof: ROOF });
      } else {
        addRibbons(GLASS, p.pts, [[5.4, 7.6]], { margin: 1.4, minEdge: 6.0 });
      }
    }
    // Signature vertical teal-green glazed corner stairwell strip (prominently visible on east face in Hospital Valdecilla.PNG!)
    const f = frameOf(-63.4);
    f.box(TEAL, 14.0, 21.5, 16.0, 23.0, ySkirt, 36.2, { roof: TRIM });
    for (let y = 6.0; y <= 33.0; y += 3.25) f.box(BAND, 13.8, 21.7, 15.8, 23.2, y, y + 0.35, { roof: BAND });
  },

  // 3. Hospital Universitario Marqués de Valdecilla — Urgencias (w404609710)
  // Photo-verified: File:Accident & Emergency of Marqués de Valdecilla Hospital (4182711977).jpg & File:Hospital Valdecilla.PNG
  // Fixes OSM 4 m flat box into real 3-story modern emergency pavilion + illuminated ambulance canopy & glazed skybridge!
  valdecilla_urgencias() {
    const poly = MAP.valdecilla_urgencias.parts[0].pts;
    const ySkirt = skirtOf("valdecilla_urgencias"); // -4.09 m
    const PLINTH = "concrete #b6babf";
    const WALL = "paint #d8dce0";
    const GLASS = "glass #364b5b";
    const METAL = "metal #5a626a";
    const CANOPY = "paint #eef0f2";
    const LAMP = "lamp #f5eedb";
    const ROOF = "concrete #a4aab0";

    // Main 3-story modern hospital emergency podium (12.8 m)
    stackedPrism(poly, [[PLINTH, ySkirt, 2.8], [WALL, 2.8, 12.8]], ROOF);
    offsetWalls(METAL, poly, 12.4, 13.3, 0.09, 4.0);
    addRibbons(GLASS, poly, [[3.8, 5.8], [7.0, 9.0], [10.0, 11.8]], { margin: 1.2, minEdge: 6.0, offset: 0.09 });
    // Rooftop skylight & HVAC housing
    prism(METAL, shrink(poly, 0.38), 12.8, 14.8, { roof: ROOF });

    // Signature illuminated ambulance drop-off canopy & glazed elevated skybridge (seen in night photo!)
    const f = frameOf(25.6);
    // Canopy extending into ambulance court on south-east / central notch
    f.box(CANOPY, -6.0, 16.0, -14.0, -2.0, 4.2, 5.1, { roof: METAL });
    f.faceV(LAMP, -5.5, 15.5, -14.08, 4.35, 4.95, -1); // glowing Urgencias fascia band
    for (const u of [-4.5, 2.5, 9.5, 14.5]) {
      f.box(METAL, u - 0.3, u + 0.3, -13.2, -12.6, ySkirt, 4.2, { roof: METAL });
    }
    // Elevated glazed hospital skybridge linking across the ambulance forecourt
    f.box(GLASS, -22.0, -2.0, -10.5, -6.5, 5.4, 8.6, { roof: METAL });
    f.box(METAL, -22.0, -2.0, -10.7, -6.3, 5.1, 5.45, { roof: METAL });
    f.box(METAL, -22.0, -2.0, -10.7, -6.3, 8.55, 8.95, { roof: METAL });
  },

  // 4. Hospital Universitario Marqués de Valdecilla — Valdecilla Sur (r6065332)
  // Photo-verified: File:Hospital Valdecilla.PNG — long modern stepped outpatient pavilion along Av. Valdecilla.
  valdecilla_sur() {
    const poly = MAP.valdecilla_sur.parts[0].pts;
    const ySkirt = skirtOf("valdecilla_sur"); // -1.8 m
    const PLINTH = "concrete #b4b9be";
    const WALL = "paint #d5d9dd";
    const BAND = "metal #9ea6ae";
    const GLASS = "glass #3a4f5e";
    const TEAL = "glass #3a706a";
    const ROOF = "concrete #a4a9af";
    const TRIM = "metal #697179";

    // Clears +3.62 m uphill edge cleanly with 4 full modern hospital stories (16.8 m)
    stackedPrism(poly, [[PLINTH, ySkirt, 4.2], [WALL, 4.2, 16.8]], ROOF);
    offsetWalls(TRIM, poly, 16.4, 17.4, 0.09, 5.0);
    addRibbons(GLASS, poly, [[5.3, 7.3], [8.7, 10.7], [12.1, 14.1], [14.8, 16.0]], { margin: 1.4, minEdge: 7.0, offset: 0.09 });
    for (const yb of [7.8, 11.2, 14.4]) offsetWalls(BAND, poly, yb, yb + 0.35, 0.07, 7.0);
    // Clean rooftop clinical HVAC penthouses & central teal-glazed atrium lantern
    const f = frameOf(25.4);
    f.box(TEAL, -14.0, 14.0, -9.0, 9.0, 16.8, 19.6, { roof: TRIM });
    f.box(BAND, -54.0, -32.0, -7.0, 7.0, 16.8, 19.2, { roof: ROOF });
    f.box(BAND, 32.0, 54.0, -7.0, 7.0, 16.8, 19.2, { roof: ROOF });
  },

  // 5. Hospital Universitario Marqués de Valdecilla — Pabellón 21 (w404609709)
  // Photo-verified: File:Glorieta de Valdecilla. - panoramio.jpg & File:Accident & Emergency of Marqués de Valdecilla Hospital (4182711977).jpg
  // Historic 1929 Casa de Salud Valdecilla Montañés pavilion: golden-cream stucco, pale stone trim, arched loggia & terracotta hipped roof!
  valdecilla_pabellon_21() {
    const poly = MAP.valdecilla_pabellon_21.parts[0].pts;
    const ySkirt = skirtOf("valdecilla_pabellon_21"); // -2.54 m
    const PLINTH = "ashlar #c8beac";
    const STUCCO = "paint #dfd4be";
    const TRIM = "ashlar #eee7d8";
    const GLASS = "glass #3a4c58";
    const TILE = "tile #a4563c";

    // Clears +3.81 m uphill slope by 3 full historic floors (eaves at 14.6 m, terracotta hipped roof to 18.6 m)
    stackedPrism(poly, [[PLINTH, ySkirt, 4.8], [STUCCO, 4.8, 14.6]], TILE);
    offsetWalls(TRIM, poly, 4.6, 5.1, 0.09, 3.5);
    offsetWalls(TRIM, poly, 10.6, 11.0, 0.08, 3.5);
    offsetWalls(TRIM, poly, 14.1, 14.8, 0.14, 3.5); // projecting Montañés eaves cornice
    addWindows(GLASS, poly, [[5.7, 7.8], [8.6, 10.4], [11.5, 13.6]], { spacing: 3.1, width: 1.35, minEdge: 4.5, offset: 0.09 });
    hipRoof(TILE, poly, 14.6, 18.4, 0.52);

    // Raised central 1929 Montañés pavilion roof ridge & arched upper gallery (seen in Glorieta de Valdecilla photo!)
    const f = frameOf(25.7);
    f.box(STUCCO, -14.0, 14.0, -9.0, 9.0, 14.2, 16.2, { roof: TILE });
    const topRect = f.rectUV(-14.4, 14.4, -9.4, 9.4);
    hipRoof(TILE, topRect, 16.2, 20.0, 0.35);
    // Triple-arch upper stone loggia motif on central bay
    for (const u of [-4.2, 0, 4.2]) {
      f.archV(GLASS, u, 1.35, -9.12, 11.4, 13.4, -1, 8);
      f.archV(GLASS, u, 1.35, 9.12, 11.4, 13.4, 1, 8);
    }
  },

  // 6. Biblioteca Central de Cantabria — Antigua Tabacalera (r11739895)
  // Photo-verified: File:FachadaBibliotecaCentralCantabria.jpg, File:Biblioteca Central Santander. Cantabria.Spain.Europe - panoramio.jpg,
  // File:Archivo Histórico Provincial de Cantabria.jpg
  // Iconic 1899-1909 Neo-Mudéjar tobacco warehouse: limestone-rubble panels framed in red-brick pilasters/gables with arched lunettes,
  // standing-seam steel-gray gable roofs, central green-framed glass atrium, and curved corten-steel entrance canopy!
  biblioteca_central() {
    const ySkirt = skirtOf("biblioteca_central"); // -1.88 m
    const STONE = "ashlar #cec8bc"; // pale limestone rubble infill panels
    const BRICK = "brick #b05339"; // warm Neo-Mudéjar red brick pilasters, quoins, cornices & gables
    const ROOF = "slate #697179"; // standing-seam steel-gray metal roofs
    const GLASS = "glass #385a62"; // reflective dark glazing
    const GREEN = "metal #2d6352"; // contemporary green atrium steel mullions
    const CORTEN = "metal #96522e"; // signature weathered corten-steel entrance canopy & screen wall
    const TRIM = "stone #e2ddd3";

    const f = frameOf(-69.8);

    // Build the exact 6 parallel monumental Neo-Mudéjar gabled naves (North half u=-82..-5.6, South half u=+5.6..+82.2)
    // Outer West Nave: v=-34.7..-18.7; Central Spine: v=-8.0..+8.0; Outer East Nave: v=+18.7..+34.7
    // Plus transverse end connectors at u=-82..-66.2 and u=+66.4..+82.2 wrapping the courtyards!
    const wings = [
      // North half (u = -82.0 .. -5.6)
      [-82.0, -5.6, -34.7, -18.7],
      [-82.0, -5.6, -8.0, 8.0],
      [-82.0, -5.6, 18.7, 34.7],
      // South half (u = +5.6 .. +82.2)
      [5.6, 82.2, -34.7, -18.7],
      [5.6, 82.2, -8.0, 8.0],
      [5.6, 82.2, 18.7, 34.7],
    ];
    // End transverse bars closing the historic courtyards (matching OSM r11739895 exact footprint!)
    const crossBars = [
      [-82.0, -66.2, -18.7, -8.0],
      [-82.0, -66.2, 8.0, 18.7],
      [66.4, 82.2, -18.7, -8.0],
      [66.4, 82.2, 8.0, 18.7],
    ];

    const eaves = 10.6, ridge = 4.6;
    for (const [u0, u1, v0, v1] of wings) {
      const rPoly = f.rectUV(u0, u1, v0, v1);
      // Base stone plinth + limestone-rubble walls + red-brick dentil cornice band
      stackedPrism(rPoly, [
        [BRICK, ySkirt, 1.4],
        [STONE, 1.4, 5.4],
        [BRICK, 5.4, 6.0],
        [STONE, 6.0, 9.6],
        [BRICK, 9.6, eaves],
      ], null);
      // Standing-seam steel-gray gable roof + solid red-brick triangular gables at both ends!
      const vm = (v0 + v1) / 2;
      s.quad(ROOF, f.pt(u0, v0, eaves), f.pt(u1, v0, eaves), f.pt(u1, vm, eaves + ridge), f.pt(u0, vm, eaves + ridge));
      s.quad(ROOF, f.pt(u1, v1, eaves), f.pt(u0, v1, eaves), f.pt(u0, vm, eaves + ridge), f.pt(u1, vm, eaves + ridge));
      s.tri(BRICK, f.pt(u0, v1, eaves), f.pt(u0, v0, eaves), f.pt(u0, vm, eaves + ridge));
      s.tri(BRICK, f.pt(u1, v0, eaves), f.pt(u1, v1, eaves), f.pt(u1, vm, eaves + ridge));
      // Iconic stepped brick gable finials & semicircular arched thermal/lunette windows at gable peaks!
      for (const [ug, dir] of [[u0, -1], [u1, 1]]) {
        f.box(BRICK, ug - 0.5, ug + 0.5, vm - 1.1, vm + 1.1, eaves + ridge - 0.6, eaves + ridge + 1.2, { roof: TRIM });
        f.archU(GLASS, ug + dir * 0.1, vm, 2.2, eaves + 0.6, eaves + 0.8, dir, 8);
        // Brick corner quoins on gable faces
        for (const vq of [v0 + 0.6, v1 - 0.6]) {
          f.faceU(BRICK, ug + dir * 0.08, vq - 0.65, vq + 0.65, 1.4, eaves, dir);
        }
        // Three rectangular windows below the gable arch (seen in panorama photo!)
        for (const vw of [vm - 3.6, vm, vm + 3.6]) {
          f.faceU(GLASS, ug + dir * 0.09, vw - 0.85, vw + 0.85, 6.5, 8.9, dir);
        }
      }
      // Rhythmic red-brick vertical pilasters & two-story windows along the outer long facades (v0=-34.7 and v1=+34.7)
      const outerSides = [];
      if (v0 < -30) outerSides.push([v0, -1]);
      if (v1 > 30) outerSides.push([v1, 1]);
      for (const [vs, dir] of outerSides) {
        const span = u1 - u0;
        const bays = 12, step = (span - 4) / bays;
        for (let k = 0; k <= bays; k++) {
          const up = u0 + 2 + k * step;
          f.faceV(BRICK, up - 0.45, up + 0.45, vs + dir * 0.07, 1.4, eaves, dir);
          if (k < bays) {
            const um = up + step / 2;
            f.faceV(GLASS, um - 0.9, um + 0.9, vs + dir * 0.09, 2.2, 4.6, dir);
            f.faceV(GLASS, um - 0.9, um + 0.9, vs + dir * 0.09, 6.5, 8.9, dir);
          }
        }
      }
    }

    // Transverse end bars linking the three parallel naves at north & south ends
    for (const [u0, u1, v0, v1] of crossBars) {
      f.box(STONE, u0, u1, v0, v1, ySkirt, eaves - 0.4, { gable: 3.4, gableAxis: "v", roofMat: ROOF, gableMat: BRICK });
      f.box(BRICK, u0 - 0.1, u1 + 0.1, v0, v1, eaves - 1.0, eaves - 0.3, { roof: null });
    }

    // Contemporary CENTRAL GREEN-FRAMED GLASS ATRIUM bridging North & South wings (u = -5.6..+5.6, v = -22..+22)
    f.box(GLASS, -5.6, 5.6, -21.0, 21.0, ySkirt, 12.6, { roof: ROOF });
    // Green structural mullions & upper clerestory band (seen in FachadaBibliotecaCentralCantabria.jpg!)
    for (const u of [-5.2, -1.8, 1.8, 5.2]) {
      f.box(GREEN, u - 0.22, u + 0.22, 20.8, 21.3, 0, 12.6, { roof: GREEN });
      f.box(GREEN, u - 0.22, u + 0.22, -21.3, -20.8, 0, 12.6, { roof: GREEN });
    }
    f.box(CORTEN, -5.8, 5.8, 20.6, 21.5, 11.4, 12.8, { roof: CORTEN });
    f.box(CORTEN, -5.8, 5.8, -21.5, -20.6, 11.4, 12.8, { roof: CORTEN });

    // Signature weathered CORTEN-STEEL curved entrance canopy & flanking perimeter screen walls on East Calle Ruiz de Alda entrance!
    f.box(CORTEN, -4.8, 4.8, 21.0, 32.5, 5.2, 5.8, { roof: CORTEN });
    for (const [uc, vc] of [[-4.0, 31.5], [4.0, 31.5], [-4.0, 24.0], [4.0, 24.0]]) {
      const [ex, ny] = f.xy(uc, vc);
      turned(CORTEN, ex, ny, [[ySkirt, 0.32], [5.4, 0.32]], 8);
    }
    // Flanking corten screen walls framing the entrance plaza (matching photo!)
    f.box(CORTEN, -12.0, -5.0, 33.4, 34.4, ySkirt, 3.6, { roof: CORTEN });
    f.box(CORTEN, 5.0, 12.0, 33.4, 34.4, ySkirt, 3.6, { roof: CORTEN });
  },

  // 7. Palacio de Riva-Herrera — Palacio de Pronillo (w326052915)
  // Photo-verified: File:Palacio de Riva Herrera.JPG, File:Palacio de Riva-Herrera (Santander).jpg,
  // File:Palacio de Pronillo.JPG, File:Tejado de Pronillo.JPG
  // 16th-century Cantabrian tower-palace: bright WHITEWASHED STUCCO walls with golden-sandstone ashlar quoins & twin arches,
  // 3-story square medieval tower with 4 corner stone pinnacles & standing-seam zinc roof, stone espadaña, and turreted gatehouse!
  palacio_riva_herrera() {
    const poly = MAP.palacio_riva_herrera.parts[0].pts;
    const ySkirt = skirtOf("palacio_riva_herrera"); // -2.81 m
    const WHITE = "paint #efece4";
    const QUOIN = "ashlar #c6b08a";
    const STONE = "ashlar #cec5b2";
    const ZINC = "slate #555c63";
    const GLASS = "glass #34404a";
    const WOOD = "paint #4b2d1f";
    const CORTEN = "metal #8e4c2a";

    const f = frameOf(-64.6);

    // Main 2-story whitewashed Cantabrian palace hall along the OSM footprint (u = -13.0..+8.5, v = -8.4..+8.2)
    stackedPrism(poly, [[STONE, ySkirt, 1.0], [WHITE, 1.0, 9.2]], ZINC);
    // Dark standing-seam zinc gabled roof over the 2-story palace wing (seen in Palacio de Riva Herrera.JPG!)
    f.box(WHITE, -12.4, 7.6, -7.8, 7.2, 8.8, 9.4, { gable: 2.8, gableAxis: "u", roofMat: ZINC, gableMat: WHITE });
    // Bold golden-sandstone ashlar quoins & stone-framed twin arched ground-floor portal on south/west courtyard facade
    for (const [uq, vq] of [[-12.2, -7.8], [-12.2, 7.2], [7.2, -7.8]]) {
      f.box(QUOIN, uq - 1.1, uq + 1.1, vq - 1.1, vq + 1.1, ySkirt, 9.4, { roof: QUOIN });
    }
    // Twin semicircular ashlar entrance arches (prominent in Palacio de Riva Herrera.JPG!)
    for (const ua of [-6.0, -1.6]) {
      f.archV(QUOIN, ua, 2.0, -8.52, 0, 3.6, -1, 8);
      f.archV(WOOD, ua, 1.55, -8.62, 0, 3.2, -1, 8);
      // Stone-framed square upper palace windows directly above the arches
      f.faceV(QUOIN, ua - 1.15, ua + 1.15, -8.52, 5.6, 8.0, -1);
      f.faceV(GLASS, ua - 0.72, ua + 0.72, -8.62, 6.0, 7.6, -1);
    }

    // Iconic 3-story square medieval Cantabrian TOWER tucked cleanly inside the southeast OSM footprint (u = +3.6..+12.2, v = -8.3..+0.5 -> 8.6x8.8 m!)
    f.box(WHITE, 3.6, 12.2, -8.3, 0.5, ySkirt, 14.8, { roof: ZINC });
    // Heavy golden-sandstone ashlar quoins wrapping all 4 corners of the medieval tower!
    for (const [ux, vx] of [[3.8, -8.1], [12.0, -8.1], [12.0, 0.3], [3.8, 0.3]]) {
      f.box(QUOIN, ux - 0.85, ux + 0.85, vx - 0.85, vx + 0.85, ySkirt, 14.9, { roof: QUOIN });
    }
    // Stone string cornice & low standing-seam zinc pyramidal roof on tower
    f.box(QUOIN, 3.4, 12.4, -8.5, 0.7, 14.5, 15.05, { roof: ZINC });
    const towerTop = f.rectUV(3.5, 12.3, -8.4, 0.6);
    hipRoof(ZINC, towerTop, 15.05, 16.5, 0.22);
    // Four carved Cantabrian stone corner pinnacles (bolas/pirámides, seen atop tower in Palacio de Riva Herrera.JPG!)
    for (const [ux, vx] of [[3.7, -8.2], [12.1, -8.2], [12.1, 0.4], [3.7, 0.4]]) {
      const [ex, ny] = f.xy(ux, vx);
      turned(QUOIN, ex, ny, [[15.0, 0.34], [15.5, 0.40], [16.6, 0.15], [17.0, 0.04]], 8);
    }
    // Small deep-set medieval windows & arched tower doorway
    f.archU(QUOIN, 12.28, -3.9, 1.3, 0, 2.5, 1, 8);
    f.archU(WOOD, 12.36, -3.9, 0.9, 0, 2.2, 1, 8);
    for (const yw of [5.8, 10.6]) {
      f.faceV(QUOIN, 6.9, 8.9, -8.38, yw - 0.3, yw + 1.9, -1);
      f.faceV(GLASS, 7.3, 8.5, -8.46, yw, yw + 1.5, -1);
      f.faceU(QUOIN, 12.28, -4.9, -2.9, yw - 0.3, yw + 1.9, 1);
      f.faceU(GLASS, 12.36, -4.5, -3.3, yw, yw + 1.5, 1);
    }

    // Small historic stone espadaña bell-gable & crenellated twin-turret stone gatehouse (portada de Pronillo!)
    f.box(STONE, 4.6, 5.6, 3.0, 6.2, 9.2, 13.4, { roof: STONE });
    f.box(GLASS, 4.5, 5.7, 4.0, 5.2, 10.6, 12.2, { roof: STONE });
    // Iconic twin-turret stone gatehouse portal tucked at northwest entry wing (u = -13.6..-11.8, v = 1.8..8.0)
    f.box(STONE, -13.6, -11.8, 1.8, 8.0, ySkirt, 6.6, { roof: STONE });
    f.box(CORTEN, -13.8, -11.6, 3.7, 6.1, ySkirt, 4.2, { roof: STONE });
    for (const vt of [2.1, 7.7]) {
      const [ex, ny] = f.xy(-12.7, vt);
      turned(STONE, ex, ny, [[2.6, 0.72], [6.8, 0.72], [6.9, 0.85], [7.2, 0.68], [8.6, 0.66]], 10);
    }
    // Three pyramidal stone merlons crowning the gatehouse between the twin garitones
    for (const vm of [3.5, 4.9, 6.3]) {
      const [ex, ny] = f.xy(-12.7, vm);
      turned(STONE, ex, ny, [[6.6, 0.38], [7.8, 0.08]], 4);
    }
  },

  // 8. Nave Sotoliva (w856280813)
  // Fixes OSM 4.0 m flat box! Mid-century rationalist steel-and-glass industrial maritime hall on Dársena de Maliaño (Sala Naos).
  nave_sotoliva() {
    const poly = MAP.nave_sotoliva.parts[0].pts;
    const ySkirt = skirtOf("nave_sotoliva"); // -1.8 m
    const PLINTH = "concrete #c4c7ca";
    const CONC = "concrete #d6d9dc";
    const GLASS = "glass #3c5568";
    const STEEL = "metal #3a4249";
    const ROOF = "slate #5e6770";

    // Concrete industrial plinth + full-height rationalist glass curtain wall + charcoal steel perimeter cornice
    stackedPrism(poly, [[PLINTH, ySkirt, 1.8], [GLASS, 1.8, 8.8], [STEEL, 8.8, 9.3]], ROOF);
    // Exposed charcoal steel horizontal transoms & rhythmic vertical structural mullions
    for (const ym of [4.2, 6.5]) offsetWalls(STEEL, poly, ym, ym + 0.24, 0.1, 3.0);
    addWindows(STEEL, poly, [[1.8, 8.8]], { spacing: 2.8, width: 0.26, minEdge: 4.0, offset: 0.11 });

    // Authentic L-shaped industrial gabled roofs + raised glazed central clerestory monitor (local frame deg=-69.3)
    const f = frameOf(-69.3);
    // Corner concrete piers anchoring the glazed rationalist frame
    for (const [uc, vc] of [[-15.1, -9.2], [12.8, -9.2], [12.8, 10.1], [-3.9, 10.1], [-15.1, 3.2]]) {
      f.box(CONC, uc - 0.55, uc + 0.55, vc - 0.55, vc + 0.55, ySkirt, 9.3, { roof: STEEL });
    }
    // Main maritime hall gable roof (u=-15.3..13.0, v=-9.5..3.4) + side bay gable (u=-4.1..13.0, v=3.4..10.4)
    f.box(STEEL, -15.3, 13.0, -9.5, 3.4, 9.0, 9.3, { gable: 2.4, gableAxis: "u", roofMat: ROOF, gableMat: GLASS });
    f.box(STEEL, -4.1, 13.0, 3.4, 10.4, 8.8, 9.1, { gable: 1.8, gableAxis: "u", roofMat: ROOF, gableMat: GLASS });
    // Raised glazed industrial roof skylight monitor running down the main hall spine
    f.box(GLASS, -12.0, 10.0, -5.0, -1.2, 10.8, 12.4, { gable: 0.9, gableAxis: "u", roofMat: ROOF, gableMat: STEEL });
  },

  // 9. Edificio Calle Alta, 46 (w712994748)
  // Verified 51.43 m (places/es/santander/buildings/w712994748.json) — fixes the notorious 99 m Catastro typo!
  // Clean 1978 Santander residential tower complex: Cantabrian face-brick shafts + continuous cream-white balcony bands!
  calle_alta_46() {
    const parts = MAP.calle_alta_46.parts;
    const ySkirt = skirtOf("calle_alta_46"); // -8.07 m (clears -6.47 m Calle Alta hillside drop!)
    const PLINTH = "stone #cfc8ba";
    const BRICK = "brick #b56d52";
    const BALCONY = "paint #ede7db";
    const GLASS = "glass #3d5263";
    const ROOF = "concrete #a8a6a0";

    const maxOsm = max(...parts.map((p) => p.top)); // 99.0 m
    const scale = 51.4 / maxOsm; // exact 51.4 m peak!

    for (const p of parts) {
      const pts = cleanPoly(p.pts, 0.15);
      if (pts.length < 3 || abs(area(pts)) < 2.5) continue;
      // Scale tower parts cleanly to 51.4 m peak; keep podium parts above local uphill ground (+4.83 m max)
      const top = p.top >= 45
        ? min(51.4, max(24.0, Math.round(p.top * scale * 2) / 2))
        : max(p.gMax + 4.2, min(22.0, Math.round(p.top * 0.72 * 2) / 2));
      const plinthH = min(8.2, top);
      stackedPrism(pts, [[PLINTH, ySkirt, plinthH], [BRICK, plinthH, top]], ROOF);
      offsetWalls(BALCONY, pts, top - 0.65, top, 0.08, 5.0);

      if (top >= 18) {
        const rows = [];
        for (let y = plinthH + 1.0; y + 1.8 <= top - 1.0; y += 3.2) {
          rows.push([y, y + 1.7]);
          offsetWalls(BALCONY, pts, y - 0.45, y + 0.05, 0.07, 7.5);
        }
        addWindows(GLASS, pts, rows, { spacing: 4.0, width: 1.9, minEdge: 7.0, offset: 0.09 });
      }
    }
  },

  // 10. Iglesia de Nuestra Señora del Carmen — Barrio Pesquero (w855901351)
  // Photo-verified: File:Santander - port 2.jpg & File:Santander - port.jpg!
  // Fixes flattened 4.0 m (and unnamed) OSM church: warm cream-yellow coastal stucco nave, terracotta clay gable roof,
  // tall arched parish windows, and signature east square cream bell tower topped with a dark octagonal cupola & cross!
  iglesia_carmen_pesquero() {
    const poly = MAP.iglesia_carmen_pesquero.parts[0].pts;
    const ySkirt = skirtOf("iglesia_carmen_pesquero"); // -1.8 m
    const PLINTH = "stone #d0c7b4";
    const CREAM = "paint #e6dab6";
    const TRIM = "paint #f4efe4";
    const TILE = "tile #b05b3e";
    const CUPOLA = "slate #49525a";
    const GLASS = "glass #3c505e";
    const DARK = "paint #2d3136";
    const IRON = "metal #2e3338";

    const f = frameOf(20.9);
    // Main church footprint base + walls (plinth + warm cream stucco nave up to 10.8 m)
    stackedPrism(poly, [[PLINTH, ySkirt, 2.2], [CREAM, 2.2, 10.8]], TILE);
    offsetWalls(TRIM, poly, 10.4, 11.0, 0.12, 3.0);

    // Gabled terracotta clay roof over the main nave (u = -18.0..+11.2, v = -8.7..+11.5)
    f.box(CREAM, -17.6, 11.0, -8.5, 11.2, 10.2, 10.8, { gable: 4.2, gableAxis: "u", roofMat: TILE, gableMat: CREAM });
    // Tall arched stained-glass parish windows along both nave flanks (seen clearly in port 2.jpg!)
    for (const u of [-13.2, -8.4, -3.6, 1.2, 6.0]) {
      f.archV(GLASS, u, 1.05, -8.78, 3.6, 7.6, -1, 8);
      f.archV(GLASS, u, 1.05, 11.42, 3.6, 7.6, 1, 8);
    }
    // West main entrance portal with arched stone/cream surround & rose oculus on gable
    f.archU(PLINTH, -18.88, 1.4, 2.2, 0, 3.6, -1, 8);
    f.archU(DARK, -18.96, 1.4, 1.7, 0, 3.2, -1, 8);
    f.archU(GLASS, -17.7, 1.4, 1.8, 10.8, 11.0, -1, 10);

    // Signature EAST SQUARE CREAM BELL TOWER matching the exact OSM protrusion (u = +11.4..+18.4, v = -8.6..-3.6 -> 5.6x5.6 m)
    // Crowned with arched belfry openings, stone cornice & DARK OCTAGONAL CUPOLA + iron cross (File:Santander - port 2.jpg)!
    const tu0 = 11.8, tu1 = 17.8, tv0 = -8.6, tv1 = -3.4;
    const tum = (tu0 + tu1) / 2, tvm = (tv0 + tv1) / 2;
    f.box(PLINTH, tu0 - 0.15, tu1 + 0.15, tv0 - 0.15, tv1 + 0.15, ySkirt, 2.4, { roof: CREAM });
    f.box(CREAM, tu0, tu1, tv0, tv1, 2.4, 17.6, { roof: TRIM });
    f.box(TRIM, tu0 - 0.25, tu1 + 0.25, tv0 - 0.25, tv1 + 0.25, 13.0, 13.45, { roof: TRIM });
    f.box(TRIM, tu0 - 0.3, tu1 + 0.3, tv0 - 0.3, tv1 + 0.3, 17.2, 17.8, { roof: TRIM });
    // Arched belfry sound openings on all 4 tower sides
    f.archV(DARK, tum, 0.95, tv0 - 0.08, 13.8, 15.6, -1, 8);
    f.archV(DARK, tum, 0.95, tv1 + 0.08, 13.8, 15.6, 1, 8);
    f.archU(DARK, tu0 - 0.08, tvm, 0.95, 13.8, 15.6, -1, 8);
    f.archU(DARK, tu1 + 0.08, tvm, 0.95, 13.8, 15.6, 1, 8);
    // Dark slate/zinc octagonal cupola cap & slender finial cross
    const [tx, ty] = f.xy(tum, tvm);
    turned(CUPOLA, tx, ty, [[17.8, 2.75], [18.7, 2.55], [19.8, 1.85], [20.5, 0.8], [20.8, 0.15]], 8, { turn: PI / 8 });
    s.bar(IRON, at(tx, ty, 20.6), at(tx, ty, 22.5), 0.14);
    s.bar(IRON, at(tx - 0.65, ty, 21.8), at(tx + 0.65, ty, 21.8), 0.12);
  },

  // 11. Lonja de Pescado de Santander (w424491987)
  // Photo-verified: File:Barrio Pesquero.jpg, File:Antigua lonja de Santander2.jpg, File:Santander - port.jpg
  // + OSM roof:shape=round_row, roof:orientation=across!
  // 114x30 m maritime fish market hall with deep -6.5 m foundation skirt (gRel=[-5.0,-1.46]), whitewashed concrete walls,
  // cantilevered loading aprons, clerestory glazing & 14 parallel parabolic barrel-vault roof shells!
  lonja_pescado() {
    const ySkirt = skirtOf("lonja_pescado"); // -6.6 m (clears -5.0 m LiDAR perimeter drop!)
    const PLINTH = "concrete #c2c5c8";
    const WHITE = "paint #e6e4de";
    const CANOPY = "concrete #d2d4d6";
    const VAULT = "metal #9ba4ac";
    const GLASS = "glass #3c5668";
    const TRIM = "metal #626b73";

    const f = frameOf(-69.7);
    const u0 = -56.6, u1 = 56.8, v0 = -15.1, v1 = 14.8;
    // Recess lower hall wall 1.6 m inward so the cantilevered dockside loading canopies sit flush with the exact OSM footprint!
    const wallPoly = f.rectUV(u0, u1, v0 + 1.6, v1 - 1.6);

    // Note: gRel is [-5.0..-1.46], so port quay level is around y = -1.5..-4.5 m relative to center!
    // Concrete quay plinth (-6.6..-1.0 m) + main whitewashed market hall (-1.0..8.0 m)
    stackedPrism(wallPoly, [[PLINTH, ySkirt, -1.0], [WHITE, -1.0, 8.0]], CANOPY);
    // Cantilevered dockside loading canopies extending out to exact OSM footprint edge v0..v1 along both 114 m flanks!
    f.box(CANOPY, u0, u1, v0, v0 + 1.7, 2.2, 2.75, { roof: CANOPY });
    f.box(CANOPY, u0, u1, v1 - 1.7, v1, 2.2, 2.75, { roof: CANOPY });
    // Continuous maritime clerestory window ribbons & lower loading-bay portals on recessed walls
    for (const [vs, dir] of [[v0 + 1.52, -1], [v1 - 1.52, 1]]) {
      for (let u = u0 + 2.5; u + 6.0 <= u1; u += 8.1) {
        f.faceV(GLASS, u, u + 5.8, vs, 4.4, 6.8, dir);
        f.faceV(TRIM, u + 0.8, u + 5.0, vs, -1.2, 1.8, dir);
      }
    }
    // Signature 14 parallel parabolic barrel-vault roof shells running ACROSS the 114 m length (roof:shape=round_row!)
    const nVaults = 14, step = (u1 - u0) / nVaults;
    for (let i = 0; i < nVaults; i++) {
      const a = u0 + i * step + 0.15, b = u0 + (i + 1) * step - 0.15;
      f.vaultAcross(VAULT, GLASS, a, b, v0 + 1.6, v1 - 1.6, 8.0, 2.9, 8);
    }
    // Raised administrative headhouse parapet at north & south ends (matching Santander Lonja silhouette!)
    f.box(WHITE, u0, u0 + 4.5, v0 + 1.5, v1 - 1.5, 8.0, 11.4, { roof: TRIM });
    f.box(WHITE, u1 - 4.5, u1, v0 + 1.5, v1 - 1.5, 8.0, 11.4, { roof: TRIM });
  },

  // 12. Complejo Judicial de Las Salesas (w416388078)
  // Photo-verified: File:Entrada juzgados Salesas Santander.jpg + OSM roof:shape=gabled, roof:orientation=along!
  // Warm golden-tan ashlar stone walls, continuous blue-gray ribbon glazing, dark charcoal cantilevered canopy & slate gable roof!
  juzgados_salesas() {
    const poly = MAP.juzgados_salesas.parts[0].pts;
    const ySkirt = skirtOf("juzgados_salesas"); // -4.4 m (clears -2.8 m slope)
    const PODIUM = "concrete #cfccc4";
    const STONE = "ashlar #c8b9a5";
    const CANOPY = "metal #4c5259";
    const GLASS = "glass #324b60";
    const MULLION = "metal #c8cdd2";
    const SLATE = "slate #525962";

    const f = frameOf(27.3);
    // Raised concrete entry ramp/stair podium + warm ashlar stone courthouse body (14.8 m eaves)
    stackedPrism(poly, [[PODIUM, ySkirt, 2.6], [STONE, 2.6, 14.8]], SLATE);
    // Continuous blue-gray ribbon glazing across all 3 upper courthouse stories
    addRibbons(GLASS, poly, [[3.6, 5.8], [7.2, 9.6], [11.0, 13.4]], { margin: 1.6, minEdge: 7.0, offset: 0.09 });
    // Crisp light-aluminum vertical window mullions (seen in Entrada juzgados Salesas Santander.jpg!)
    addWindows(MULLION, poly, [[3.6, 5.8], [7.2, 9.6], [11.0, 13.4]], { spacing: 2.6, width: 0.16, minEdge: 8.0, offset: 0.11 });

    // Signature dark charcoal cantilevered entrance canopy & glazed lobby along main south street front (v = -7.9)
    f.box(CANOPY, -24.0, 24.0, -9.6, -7.8, 6.0, 6.75, { roof: CANOPY });
    f.box(PODIUM, -15.0, 15.0, -9.8, -7.8, ySkirt, 2.4, { roof: PODIUM });

    // Pitched dark-slate gabled roof running ALONG the 94.6 m axis (OSM roof:orientation=along!)
    f.box(STONE, -47.5, 45.8, -7.8, 7.8, 14.4, 14.8, { gable: 4.0, gableAxis: "u", roofMat: SLATE, gableMat: STONE });
  },

  // 13. Parroquia de Santa María de los Ángeles — Iglesia de los Franciscanos (w716756905)
  // Photo-verified: File:Santander - Parroquia de Santa María de los Ángeles (Franciscanos) 01.jpg & 02.jpg!
  // Iconic brutalist exposed-concrete sanctuary base with tapered buttress piers, pentagonal stained-glass lattice windows & bronze cross,
  // topped by pale cream residential/parish stories & terracotta clay roof!
  iglesia_franciscanos() {
    const parts = MAP.iglesia_franciscanos.parts;
    const ySkirt = skirtOf("iglesia_franciscanos"); // -2.13 m
    const CONC = "concrete #b8b0a2";
    const PIER = "concrete #c6beb0";
    const CREAM = "paint #ebe4d6";
    const TRIM = "stone #d8d0c1";
    const GLASS = "glass #4a5a66";
    const LATTICE = "concrete #9fa4a8";
    const WOOD = "paint #5e2c1e";
    const BRONZE = "metal #45352b";
    const TILE = "tile #a55c42";

    // Build all OSM parts with exposed brutalist concrete church base (ySkirt..9.5 m) & pale cream upper residential block (9.5..top)
    for (const p of parts) {
      const pts = cleanPoly(p.pts, 0.12);
      if (pts.length < 3 || abs(area(pts)) < 3.0) continue;
      const top = max(p.top, 9.5);
      if (top > 10.5) {
        stackedPrism(pts, [[CONC, ySkirt, 9.4], [TRIM, 9.4, 9.9], [CREAM, 9.9, top]], TILE);
        const rows = [];
        for (let y = 11.0; y + 1.8 <= top - 1.0; y += 3.1) rows.push([y, y + 1.75]);
        addWindows(GLASS, pts, rows, { spacing: 3.4, width: 1.5, minEdge: 5.5, offset: 0.09 });
        if (top >= 20) hipRoof(TILE, shrink(pts, 0.96), top, top + 2.4, 0.65);
      } else {
        prism(CONC, pts, ySkirt, top, { roof: TRIM });
      }
    }

    // Iconic Calle Perines brutalist church facade articulation (seen in Franciscanos 01 & 02 photos!):
    // Tapered concrete piers + dramatic PENTAGONAL gable-topped stained-glass lattice windows + mahogany doors + bronze cross!
    const main = parts.reduce((a, b) => (abs(area(b.pts)) > abs(area(a.pts)) ? b : a), parts[0]);
    const o = ccw(cleanPoly(main.pts, 0.15));
    for (let i = 0; i < o.length; i++) {
      const p = o[i], q = o[(i + 1) % o.length];
      const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
      if (len < 16.0) continue; // long street facades only
      const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
      const bays = min(6, max(3, floor((len - 2) / 6.2))), step = (len - 2) / bays;
      for (let k = 0; k <= bays; k++) {
        // Bold projecting concrete buttress pier between bays
        const c = 1.0 + k * step;
        const px = p[0] + ux * c, py = p[1] + uy * c;
        const hw = 0.42, outD = 0.55;
        const pierPts = [
          [px - ux * hw, py - uy * hw],
          [px + ux * hw, py + uy * hw],
          [px + ux * hw + nx * outD, py + uy * hw + ny * outD],
          [px - ux * hw + nx * outD, py - uy * hw + ny * outD],
        ];
        prism(PIER, pierPts, ySkirt, 9.4, { roof: TRIM });
        // Bronze wall cross on the central concrete pier (matching photo!)
        if (k === floor(bays / 2)) {
          const cx = px + nx * (outD + 0.12), cy = py + ny * (outD + 0.12);
          s.bar(BRONZE, at(cx, cy, 4.4), at(cx, cy, 7.6), 0.24);
          s.bar(BRONZE, at(cx - ux * 0.95, cy - uy * 0.95, 6.5), at(cx + ux * 0.95, cy + uy * 0.95, 6.5), 0.22);
        }
        if (k < bays) {
          // Pentagonal/gable-topped stained-glass window in upper church register (4.6..8.4 m) + mahogany portal below
          const c0 = c + 0.55, c1 = c + step - 0.55, cm = (c0 + c1) / 2;
          const a0 = [p[0] + ux * c0 + nx * 0.12, p[1] + uy * c0 + ny * 0.12];
          const a1 = [p[0] + ux * c1 + nx * 0.12, p[1] + uy * c1 + ny * 0.12];
          const am = [p[0] + ux * cm + nx * 0.12, p[1] + uy * cm + ny * 0.12];
          s.quad(GLASS, at(...a0, 4.7), at(...a1, 4.7), at(...a1, 7.3), at(...a0, 7.3));
          s.tri(GLASS, at(...a0, 7.3), at(...a1, 7.3), at(...am, 8.6));
          // Vertical lattice mullions across the pentagonal window
          for (const t of [0.33, 0.67]) {
            const mx = mix(a0[0], a1[0], t) + nx * 0.04, my = mix(a0[1], a1[1], t) + ny * 0.04;
            s.bar(LATTICE, at(mx, my, 4.7), at(mx, my, 7.8), 0.14);
          }
          // Mahogany timber sanctuary portal on central bays
          s.quad(k === floor(bays / 2) || k === floor(bays / 2) - 1 ? WOOD : GLASS,
            at(...a0, 0.2), at(...a1, 0.2), at(...a1, 3.8), at(...a0, 3.8));
        }
      }
    }
  },

  // 14. Mercado de México (w465668798)
  // Photo-verified: File:Santander - Mercado de México 1.jpg & 2.jpg!
  // Iconic postmodern Cuatro Caminos market hall: pale travertine curved drum bays with giant dark semicircular radial-mullion windows,
  // recessed red-brick wall panels, central white travertine triumphal arch & stepped square clock panel!
  mercado_mexico() {
    const poly = MAP.mercado_mexico.parts[0].pts;
    const ySkirt = skirtOf("mercado_mexico"); // -7.12 m (clears -5.52 m downhill street drop!)
    const PLINTH = "stone #c8c3ba";
    const TRAV = "ashlar #d8d3ca";
    const WHITE = "ashlar #e5e0d7";
    const BRICK = "brick #9e4838";
    const GLASS = "glass #30424e";
    const MULLION = "metal #464e56";
    const ROOF = "slate #5c646c";
    const CLOCK = "paint #f4f2ec";
    const HAND = "metal #262a2e";

    const f = frameOf(-13.0);
    // Use the exact 85-point OSM footprint (which already traces the curved projecting travertine drums!)
    // Terrain rises to +2.85 m on the uphill Plaza de México side -> raise hall eaves cleanly to 12.2 m!
    stackedPrism(poly, [[PLINTH, ySkirt, 3.2], [TRAV, 3.2, 12.0], [WHITE, 12.0, 12.6]], ROOF);
    // Stepped standing-seam metal clerestory roof over the main market hall interior
    f.box(ROOF, -15.5, 15.5, -24.0, 24.0, 12.4, 14.4, { gable: 2.2, gableAxis: "v", roofMat: ROOF, gableMat: TRAV });

    // Four giant semicircular-arched dark glass windows along BOTH long curved-drum flanks (u = -19.3 and +19.3, matching Mercado de México 1.jpg!)
    for (const [us, dir] of [[-19.55, -1], [19.55, 1]]) {
      for (const vc of [-19.5, -6.5, 6.5, 19.5]) {
        f.archU(GLASS, us, vc, 3.6, 3.8, 7.4, dir, 10);
        // Dark iron vertical mullion & arch radial bars
        f.faceU(MULLION, us + dir * 0.06, vc - 0.14, vc + 0.14, 3.8, 10.8, dir);
        f.faceU(MULLION, us + dir * 0.06, vc - 3.6, vc + 3.6, 7.25, 7.55, dir);
      }
      // Red-brick recessed vertical slots alternating between the curved travertine drums (seen in photo!)
      for (const vr of [-13.0, 0.0, 13.0]) {
        f.faceU(BRICK, us - dir * 1.1, vr - 2.2, vr + 2.2, 3.4, 11.8, dir);
        f.faceU(GLASS, us - dir * 1.0, vr - 1.3, vr + 1.3, 4.0, 10.6, dir);
      }
    }

    // Signature symmetrical front & back facades (v = -30.5 & +30.5, matching Mercado de México 2.jpg!):
    // Red-brick center portal framed by a monumental white travertine arch + flanking curved arched windows + raised square CLOCK panel!
    for (const [vs, dir] of [[-30.5, -1], [30.5, 1]]) {
      // Red-brick central bay + stepped wave crown
      f.box(BRICK, -7.8, 7.8, vs + (dir < 0 ? -0.2 : -1.8), vs + (dir < 0 ? 1.8 : 0.2), 3.2, 13.6, { roof: WHITE });
      // Monumental white travertine central triumphal arch + dark glazed entrance portal
      f.archV(WHITE, 0, 5.2, vs + dir * 0.35, 3.2, 7.2, dir, 10);
      f.archV(GLASS, 0, 3.9, vs + dir * 0.48, 3.2, 7.2, dir, 10);
      // Flanking giant arched dark windows in the two outer travertine drums
      for (const uc of [-11.5, 11.5]) {
        f.archV(GLASS, uc, 3.3, vs + dir * 0.2, 3.8, 7.2, dir, 10);
        f.faceV(MULLION, uc - 0.14, uc + 0.14, vs + dir * 0.28, 3.8, 10.3, dir);
      }
      // Iconic square pale-travertine CLOCK PANEL crowning the red-brick central parapet (seen in Mercado de México 2.jpg!)
      f.box(WHITE, -2.5, 2.5, vs + (dir < 0 ? -0.45 : -1.4), vs + (dir < 0 ? 1.4 : 0.45), 12.6, 16.4, { roof: WHITE });
      f.faceV(CLOCK, -1.65, 1.65, vs + dir * 0.55, 13.3, 15.7, dir);
      // Clock hands
      const pC = f.pt(0, vs + dir * 0.65, 14.5);
      const pH = f.pt(0.65 * -dir, vs + dir * 0.65, 14.9);
      const pM = f.pt(0, vs + dir * 0.65, 15.4);
      s.bar(HAND, pC, pH, 0.12);
      s.bar(HAND, pC, pM, 0.12);
    }
  },
};

function buildOne(key, outFile) {
  s = shape();
  draw[key]();
  const buf = glb(s);
  writeFileSync(outFile, buf);
  let tris = 0, low = Infinity, high = -Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of s.sets.values()) {
    tris += p.length / 9;
    for (let i = 0; i < p.length; i += 3) {
      minX = min(minX, p[i]); maxX = max(maxX, p[i]);
      low = min(low, p[i + 1]); high = max(high, p[i + 1]);
      minZ = min(minZ, p[i + 2]); maxZ = max(maxZ, p[i + 2]);
    }
  }
  console.log(`${key.padEnd(25)} ${String(tris).padStart(5)} tris | ${(buf.length / 1024).toFixed(0).padStart(4)} KB | W=${(maxX - minX).toFixed(1)} D=${(maxZ - minZ).toFixed(1)} Y=[${low.toFixed(1)}..${high.toFixed(1)}]m | ${MAP[key].id}`);
  return { tris, bytes: buf.length, low, high, w: maxX - minX, d: maxZ - minZ };
}

const [, , arg1, arg2] = process.argv;
if (arg1 === "--all") {
  const outDir = arg2 || ".cache/glbs/valdecilla";
  mkdirSync(outDir, { recursive: true });
  const SLUGS = {
    valdecilla_tres_torres: "hospital-valdecilla-tres-torres",
    valdecilla_2_noviembre: "hospital-valdecilla-2-de-noviembre",
    valdecilla_urgencias: "hospital-valdecilla-urgencias",
    valdecilla_sur: "valdecilla-sur",
    valdecilla_pabellon_21: "hospital-valdecilla-pabellon-21",
    biblioteca_central: "biblioteca-central-de-cantabria",
    palacio_riva_herrera: "palacio-de-riva-herrera",
    nave_sotoliva: "nave-sotoliva",
    calle_alta_46: "edificio-calle-alta-46",
    iglesia_carmen_pesquero: "iglesia-del-carmen-barrio-pesquero",
    lonja_pescado: "lonja-de-pescado-de-santander",
    juzgados_salesas: "complejo-judicial-de-las-salesas",
    iglesia_franciscanos: "parroquia-santa-maria-de-los-angeles",
    mercado_mexico: "mercado-de-mexico",
  };
  for (const [key, slug] of Object.entries(SLUGS)) {
    buildOne(key, join(outDir, `${slug}.glb`));
  }
} else if (draw[arg1] && arg2) {
  buildOne(arg1, arg2);
} else {
  console.error("Usage: node site/scripts/art/santander-valdecilla.mjs <key> <out.glb> | --all <outDir>");
  process.exit(1);
}
