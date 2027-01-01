// 13 photo-verified architectural 3D models for Santander's University of Cantabria campus,
// Parque de Las Llamas, General Dávila ridge, Río de la Pila, Jardines de Piquío & Parque de Mataleñas (.glb):
//   node site/scripts/art/santander-campus.mjs <name> <out.glb>
// Footprints from OpenStreetMap (santander-campus.json); proportions, rooflines and materials
// verified visually against openly licensed Wikimedia Commons photographs.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, abs, max, min, hypot, floor, atan2 } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-campus.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;
const s = shape();
const at = (e, n, y) => [e, y, -n];

const area = (p) =>
  p.reduce((t, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return t + x * b - a * y;
  }, 0) / 2;

const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);

const clean = (pts) => {
  const out = [];
  for (const pt of pts) {
    const prev = out.at(-1);
    if (!prev || hypot(pt[0] - prev[0], pt[1] - prev[1]) > 0.06) out.push(pt);
  }
  if (out.length > 1 && hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) < 0.06) out.pop();
  return out;
};

const lid = (m, out, holes, y) => {
  const o = ccw(clean(out));
  if (o.length < 3 || abs(area(o)) < 0.05) return;
  const hs = holes.map((q) => [...ccw(clean(q))].reverse()).filter((q) => q.length >= 3 && abs(area(q)) >= 0.05);
  const v = (p) => p.map(([a, b]) => new Vector2(a, b));
  const all = [...o, ...hs.flat()];
  for (const f of ShapeUtils.triangulateShape(v(o), hs.map(v))) {
    const p = f.map((i) => all[i]);
    if (!p[0] || !p[1] || !p[2]) continue;
    const tri = area(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

const walls = (m, out, y0, y1, { invert = false, offset = 0 } = {}) => {
  if (y1 <= y0 + 0.01) return;
  const o = ccw(clean(out));
  if (o.length < 3) return;
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 0.05) return;
    const nx = (dy / len) * offset, ny = (-dx / len) * offset;
    const a = [p[0] + nx, p[1] + ny], b = [q[0] + nx, q[1] + ny];
    if (invert) s.quad(m, at(...b, y0), at(...a, y0), at(...a, y1), at(...b, y1));
    else s.quad(m, at(...a, y0), at(...b, y0), at(...b, y1), at(...a, y1));
  });
};

const prism = (m, out, y0, y1, { roof = m, holes = [] } = {}) => {
  if (y1 <= y0 + 0.01) return;
  walls(m, out, y0, y1);
  for (const h of holes) walls(m, h, y0, y1, { invert: true });
  lid(roof, out, holes, y1);
};

const turned = (m, e, n, list, sides = 16, { turn = 0, cap = true, base = true } = {}) =>
  s.skin(
    m,
    list.map(([y, r]) =>
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * 2 * PI + turn;
        const q = max(r, 0.02);
        return at(e + q * cos(a), n + q * sin(a), y);
      })
    ),
    { cap, base }
  );

const shrink = (pts, f) => {
  const o = clean(pts);
  const cx = o.reduce((t, p) => t + p[0], 0) / o.length;
  const cy = o.reduce((t, p) => t + p[1], 0) / o.length;
  return o.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
};

const hipRoof = (m, out, y0, y1, inset = 0.58) => {
  const o = ccw(clean(out));
  if (o.length < 3 || y1 <= y0 + 0.02) return;
  const top = shrink(o, inset);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    s.quad(m, at(...p, y0), at(...q, y0), at(...top[(i + 1) % top.length], y1), at(...top[i], y1));
  });
  lid(m, top, [], y1);
};

const orientedBox = (m, cx, cy, angle, lenU, lenV, y0, y1, { roof = m, gable = 0, roofMat = m, gableAxis = "u" } = {}) => {
  if (y1 <= y0 + 0.01) return;
  const ca = cos(angle), sa = sin(angle);
  const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
  const hu = lenU / 2, hv = lenV / 2;
  const corners = [pt(-hu, -hv), pt(hu, -hv), pt(hu, hv), pt(-hu, hv)];
  prism(m, corners, y0, y1, { roof: gable > 0 ? m : roof });
  if (gable > 0) {
    const [p0, p1, p2, p3] = corners;
    if (gableAxis === "u") {
      const r0 = pt(-hu, 0), r1 = pt(hu, 0);
      s.quad(roofMat, at(...p0, y1), at(...p1, y1), at(...r1, y1 + gable), at(...r0, y1 + gable));
      s.quad(roofMat, at(...p2, y1), at(...p3, y1), at(...r0, y1 + gable), at(...r1, y1 + gable));
      s.tri(m, at(...p3, y1), at(...p0, y1), at(...r0, y1 + gable));
      s.tri(m, at(...p1, y1), at(...p2, y1), at(...r1, y1 + gable));
    } else {
      const r0 = pt(0, -hv), r1 = pt(0, hv);
      s.quad(roofMat, at(...p1, y1), at(...p2, y1), at(...r1, y1 + gable), at(...r0, y1 + gable));
      s.quad(roofMat, at(...p3, y1), at(...p0, y1), at(...r0, y1 + gable), at(...r1, y1 + gable));
      s.tri(m, at(...p0, y1), at(...p1, y1), at(...r0, y1 + gable));
      s.tri(m, at(...p2, y1), at(...p3, y1), at(...r1, y1 + gable));
    }
  }
};

const addWindows = (
  glassMat,
  out,
  rows,
  { spacing = 3.4, width = 1.4, minEdge = 4.5, offset = 0.09, invert = false, frameMat = null, framePad = 0.14 } = {}
) => {
  const o = ccw(clean(out));
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) return;
    const ux = dx / len, uy = dy / len;
    const dir = invert ? -1 : 1;
    const nx = uy * offset * dir, ny = -ux * offset * dir;
    const count = max(1, floor((len - 1.4) / spacing));
    const step = (len - 1.4) / count;
    for (let k = 0; k < count; k++) {
      const c = 0.7 + (k + 0.5) * step;
      const a0 = [p[0] + ux * (c - width / 2) + nx, p[1] + uy * (c - width / 2) + ny];
      const a1 = [p[0] + ux * (c + width / 2) + nx, p[1] + uy * (c + width / 2) + ny];
      for (const [y0, y1] of rows) {
        if (y1 <= y0 + 0.2) continue;
        if (frameMat) {
          const fw = width + framePad * 2;
          const fnx = uy * (offset * 0.55) * dir, fny = -ux * (offset * 0.55) * dir;
          const f0 = [p[0] + ux * (c - fw / 2) + fnx, p[1] + uy * (c - fw / 2) + fny];
          const f1 = [p[0] + ux * (c + fw / 2) + fnx, p[1] + uy * (c + fw / 2) + fny];
          if (invert) s.quad(frameMat, at(...f1, y0 - framePad), at(...f0, y0 - framePad), at(...f0, y1 + framePad), at(...f1, y1 + framePad));
          else s.quad(frameMat, at(...f0, y0 - framePad), at(...f1, y0 - framePad), at(...f1, y1 + framePad), at(...f0, y1 + framePad));
        }
        if (invert) s.quad(glassMat, at(...a1, y0), at(...a0, y0), at(...a0, y1), at(...a1, y1));
        else s.quad(glassMat, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
      }
    }
  });
};

// Add rhythmic vertical fins/pilasters projecting outward along straight facade edges
const addVerticalFins = (mat, out, y0, y1, { spacing = 2.6, depth = 0.42, thick = 0.24, minEdge = 7.0 } = {}) => {
  const o = ccw(clean(out));
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) return;
    const ang = atan2(dy, dx);
    const ux = dx / len, uy = dy / len;
    const nx = uy, ny = -ux;
    const count = max(2, floor((len - 1.2) / spacing));
    const step = (len - 1.2) / count;
    for (let k = 0; k <= count; k++) {
      const c = 0.6 + k * step;
      const fx = p[0] + ux * c + nx * (depth * 0.45);
      const fy = p[1] + uy * c + ny * (depth * 0.45);
      orientedBox(mat, fx, fy, ang, thick, depth, y0, y1);
    }
  });
};

// Pointed Gothic lancet window quad + triangular arch apex along a plane facing normal (nx, ny)
const lancet = (mat, cx, cy, ux, uy, nx, ny, w, y0, y1, archH = 1.4) => {
  const hw = w / 2, ym = y1 - archH;
  const p0 = [cx - ux * hw + nx, cy - uy * hw + ny];
  const p1 = [cx + ux * hw + nx, cy + uy * hw + ny];
  const pm = [cx + nx, cy + ny];
  s.quad(mat, at(...p0, y0), at(...p1, y0), at(...p1, ym), at(...p0, ym));
  s.tri(mat, at(...p0, ym), at(...p1, ym), at(...pm, y1));
};

// Small square/octagonal Gothic pinnacle spirelet
const pinnacle = (mat, cx, cy, r, y0, y1, spireH = 2.2) => {
  turned(mat, cx, cy, [[y0, r], [y1, r * 0.92], [y1 + 0.15, r * 1.15], [y1 + 0.35, r * 0.88], [y1 + spireH, 0.04]], 4, { turn: PI / 4 });
};

const draw = {
  // 1. ETS de Ingenieros de Caminos, Canales y Puertos (UC, w786247259)
  // Verified from File:Santander.Universidad.Ingenieros.de.Caminos.Canales.y.Puertos.jpg,
  // File:Fachada ETSI Caminos, Canales y Puertos.jpg & File:University-Cantabria-School-Civil-Engineering.jpg:
  // Cantilevered cream-travertine cylindrical drums crowned by sculpted vertical fin masts, rhythmic projecting
  // pale-stone vertical fins alternating with deep burgundy-maroon spandrel panels & tall windows,
  // reddish-brown brick side end-walls and lower colonnaded base, and white marble entrance stairs.
  etsi_caminos_uc() {
    const parts = MAP.etsi_caminos_uc.parts;
    const TRAV = "ashlar #e8e0cf";
    const BRICK = "brick #96523e";
    const MAROON = "paint #6d2c32";
    const GLASS = "glass #3f5564";
    const PLINTH = "stone #cfc9be";
    const ROOF = "concrete #b8b5ae";

    for (const p of parts) {
      const a = abs(area(p.pts));
      if (a < 3.5) continue;
      const xs = p.pts.map((q) => q[0]);
      const avgX = xs.reduce((t, v) => t + v, 0) / xs.length;
      const yBot = min(-2.5, p.gMin - 2.5);
      const yGnd = max(0.2, p.gMax);
      const isEastLab = avgX > 52;
      const isDrum = p.pts.length >= 35 && a < 60;

      if (isDrum) {
        // Curved travertine architectural drum projection
        const yTop = yGnd + max(p.top + 3.2, 11.5);
        prism(PLINTH, p.pts, yBot, yGnd + 2.8, { roof: TRAV });
        prism(TRAV, p.pts, yGnd + 2.8, yTop, { roof: ROOF });
        continue;
      }

      const h = isEastLab ? max(p.top, 8.5) : max(p.top, 4.5);
      const yTop = yGnd + h;

      if (isEastLab) {
        // Eastern hydraulic/structural engineering laboratory wings: warm brown-red brick + concrete cornice + ribbon glass
        prism(PLINTH, p.pts, yBot, yGnd + 2.2, { roof: BRICK });
        prism(BRICK, p.pts, yGnd + 2.2, yTop, { roof: ROOF });
        walls(TRAV, p.pts, yTop - 0.55, yTop + 0.35, { offset: 0.08 });
        if (h >= 10) {
          const rows = [];
          for (let y = yGnd + 3.2; y + 2.1 <= yTop - 0.8; y += 3.4) rows.push([y, y + 1.85]);
          addWindows(GLASS, p.pts, rows, { spacing: 3.4, width: 2.1, minEdge: 6.0 });
        }
      } else {
        // Main iconic west academic building (1970s): brick ground base, deep burgundy-maroon spandrel wall,
        // continuous pale cream-travertine vertical brise-soleil fins & tall windows!
        const baseTop = min(yTop, yGnd + 3.2);
        prism(BRICK, p.pts, yBot, baseTop, { roof: ROOF });
        if (yTop > baseTop + 1.5) {
          prism(MAROON, p.pts, baseTop, yTop, { roof: ROOF });
          walls(TRAV, p.pts, yTop - 0.55, yTop + 0.45, { offset: 0.1 });
          // Alternate glass ribbon bands inside the maroon facade
          const rows = [];
          for (let y = baseTop + 1.0; y + 1.8 <= yTop - 0.6; y += 3.5) rows.push([y, y + 1.75]);
          addWindows(GLASS, p.pts, rows, { spacing: 2.4, width: 1.55, minEdge: 5.5, offset: 0.09 });
          // Signature vertical cream-travertine fins projecting outward along major straight facades!
          addVerticalFins(TRAV, p.pts, baseTop - 0.2, yTop + 0.65, { spacing: 2.4, depth: 0.55, thick: 0.26, minEdge: 8.5 });
        }
      }
    }

    // Three signature cantilevered cream-travertine cylindrical lecture drums along the south Av. de los Castros facade
    // + crowning vertical sculpted pale-stone fin masts (verified in caminos_1.jpg, caminos_2.jpg, caminos_3.jpg)!
    const drums = [
      [-12.5, -39.2, 5.4, 5.2, 17.2, 5.4], // central main entrance drum
      [20.5, -31.2, 4.9, 5.2, 16.2, 4.0],  // east front drum
      [-33.0, -44.2, 4.7, 5.0, 15.8, 3.6], // west front drum
    ];
    for (const [dx, dy, rad, gY, topY, mastH] of drums) {
      // Recessed dark cylindrical support stem under the cantilever
      turned(PLINTH, dx, dy, [[gY - 2.5, rad * 0.52], [gY + 3.2, rad * 0.52]], 16);
      // Cantilevered smooth travertine drum rising above entrance canopy
      turned(TRAV, dx, dy, [[gY + 3.0, rad], [topY, rad]], 20);
      // Signature vertical pale-stone fin mast crowning the drum
      orientedBox(TRAV, dx, dy, (15.4 * PI) / 180, 0.75, 2.2, topY, topY + mastH);
      orientedBox(TRAV, dx, dy, (15.4 * PI) / 180, 1.5, 1.2, topY, topY + mastH * 0.65);
    }

    // Grand white marble entrance staircase & cantilevered stone entrance canopy under main central drum
    const ang = (15.4 * PI) / 180;
    const ca = cos(ang), sa = sin(ang);
    orientedBox(TRAV, -4.5, -38.5, ang, 16.5, 4.2, 8.2, 9.1);
    for (let k = 0; k < 5; k++) {
      const dist = 2.0 + k * 0.85;
      orientedBox(PLINTH, -4.5 + dist * sa, -38.5 - dist * ca, ang, 14.5, 0.9, 4.2, 5.4 - k * 0.22);
    }
  },

  // 2. Edificio Interfacultativo (UC, w786247227)
  // Verified from File:Santander.Universidad.Edificio.Interfacultativo.jpg:
  // Bold terracotta-orange stucco academic complex with deep recessed ground-floor square-pier colonnade,
  // rhythmic tall vertical window slots across 3 upper floors, projecting central entrance block crowned
  // with a dark semicircular arched pediment lunette, dark bronze-brown low pitched roofs, and lower east wing.
  edificio_interfacultativo_uc() {
    const parts = MAP.edificio_interfacultativo_uc.parts;
    const TERRA = "paint #c86634";
    const TERRA_DARK = "paint #9e4b22";
    const PLINTH = "stone #c9c3b8";
    const GLASS = "glass #3f525d";
    const ROOF = "metal #543e33";

    for (const p of parts) {
      const a = abs(area(p.pts));
      if (a < 5) continue;
      const yBot = min(-2.5, p.gMin - 2.5);
      const yGnd = max(0.3, p.gMax);
      const h = p.top >= 17 ? 17.2 : p.top >= 14 ? 14.5 : p.top >= 11 ? 11.8 : p.top >= 7 ? 8.2 : 5.4;
      const yTop = yGnd + h;

      // Ground plinth & recessed arcade base
      prism(PLINTH, p.pts, yBot, yGnd + 0.9, { roof: TERRA });
      prism(TERRA, p.pts, yGnd + 0.9, yTop, { roof: ROOF });

      // Crisp parapet cap & dark recessed pitched roof behind the terracotta parapet
      walls(TERRA_DARK, p.pts, yTop - 0.35, yTop + 0.25, { offset: 0.06 });
      if (h >= 10 && a > 120) hipRoof(ROOF, shrink(p.pts, 0.93), yTop, yTop + 1.8, 0.65);

      // Rhythmic vertical window slots (narrow & tall on upper floors, broader dark arcade bays on ground floor!)
      const rows = [];
      if (h >= 5.2) rows.push([yGnd + 1.1, min(yTop - 0.9, yGnd + 3.9)]);
      for (let y = yGnd + 4.8; y + 2.1 <= yTop - 0.9; y += 3.35) rows.push([y, y + 2.05]);
      if (rows.length) {
        addWindows(GLASS, p.pts, rows.slice(1), { spacing: 2.35, width: 0.95, minEdge: 5.0, offset: 0.09 });
        addWindows(GLASS, p.pts, [rows[0]], { spacing: 3.4, width: 2.35, minEdge: 5.5, offset: 0.09, frameMat: TERRA_DARK, framePad: 0.12 });
      }
    }

    // Signature central projecting entrance block crowned with the dark semicircular arched pediment lunette
    // facing south onto Av. de los Castros (over p[8] center ~[46, -59], angle +12 deg)
    const ang = (12.0 * PI) / 180;
    const ca = cos(ang), sa = sin(ang);
    const cx = 45.5, cy = -63.0, gY = 5.8;
    orientedBox(TERRA, cx, cy, ang, 12.6, 7.2, gY - 2.5, gY + 21.8, { roof: TERRA });
    // Dark recessed semicircular arch lunette on the south pediment face (y = gY + 18.2 .. 21.0)
    const nx = sa, ny = -ca;
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * PI, a1 = ((k + 1) / 8) * PI;
      const r = 3.6;
      const p0 = [cx + r * cos(a0) * ca + nx * 3.7, cy + r * cos(a0) * sa + ny * 3.7];
      const p1 = [cx + r * cos(a1) * ca + nx * 3.7, cy + r * cos(a1) * sa + ny * 3.7];
      const pc = [cx + nx * 3.7, cy + ny * 3.7];
      s.tri(ROOF, at(...pc, gY + 18.2), at(...p1, gY + 18.2 + r * 0.72 * sin(a1)), at(...p0, gY + 18.2 + r * 0.72 * sin(a0)));
    }
    // Wide paired glazed center windows on the entrance tower
    for (const wy of [gY + 5.2, gY + 9.0, gY + 12.8]) {
      for (const du of [-2.4, 2.4]) {
        const w0 = [cx + (du - 1.5) * ca + nx * 3.68, cy + (du - 1.5) * sa + ny * 3.68];
        const w1 = [cx + (du + 1.5) * ca + nx * 3.68, cy + (du + 1.5) * sa + ny * 3.68];
        s.quad(GLASS, at(...w0, wy), at(...w1, wy), at(...w1, wy + 2.4), at(...w0, wy + 2.4));
      }
    }
  },

  // 3. Facultades de Derecho y de Ciencias Económicas y Empresariales (UC, w786247211)
  // Verified from File:Santander.Universidad.Economicas.y.Derecho.jpg:
  // Warm Cantabrian red face-brick tripartite academic complex stepping down the steep slope from
  // Av. de los Castros (south, y=0) toward Parque de Las Llamas (north, y=-7m):
  // central brick pavilion with 6 double-height recessed glazed atrium bays framed by slender vertical brick piers,
  // square upper windows, recessed glazed linking galleries between flanking brick wings, and gray granite forecourt walls.
  derecho_y_economicas_uc() {
    const parts = MAP.derecho_y_economicas_uc.parts;
    const BRICK = "brick #9e493b";
    const BRICK_DARK = "brick #7e372c";
    const GRANITE = "stone #a9adb0";
    const TRIM = "stone #dcd7cc";
    const GLASS = "glass #3c5464";
    const MULLION = "metal #7d868c";
    const ROOF = "concrete #b0aea8";

    for (const p of parts) {
      const a = abs(area(p.pts));
      if (a < 4) continue;
      const ys = p.pts.map((q) => q[1]);
      const isNorthRotunda = min(...ys) > 80; // semicircular north amphitheater annex (p[0]/p[14])!
      // Foundation skirt embeds deeply into the downhill Las Llamas slope (-10m) while roofs sit cleanly above the 61m center bump (y=17.5m)!
      const yBot = min(-3.0, p.gMin - 3.0);
      const isLowLink = p.top <= 4.5;
      const yTop = isNorthRotunda ? 11.5 : isLowLink ? max(9.5, p.gMax + 2.2) : max(16.8, p.gMax + 2.4);

      if (isNorthRotunda) {
        prism(GRANITE, p.pts, yBot, 2.2, { roof: BRICK });
        prism(BRICK, p.pts, 2.2, yTop, { roof: ROOF });
        walls(TRIM, p.pts, yTop - 0.4, yTop + 0.25, { offset: 0.06 });
        continue;
      }

      if (isLowLink) {
        // Recessed glazed connector gallery linking brick wings (seen flanking the center block in derecho_1.jpg!)
        prism(GRANITE, p.pts, yBot, 1.5, { roof: GLASS });
        prism(GLASS, p.pts, 1.5, yTop, { roof: ROOF });
        walls(TRIM, p.pts, yTop - 0.4, yTop + 0.3, { offset: 0.06 });
        for (let ym = 3.6; ym < yTop - 0.6; ym += 2.4) walls(MULLION, p.pts, ym, ym + 0.22, { offset: 0.08 });
      } else {
        // Main warm Cantabrian red-brick faculty wings
        prism(GRANITE, p.pts, yBot, 1.2, { roof: BRICK });
        prism(BRICK, p.pts, 1.2, yTop, { roof: ROOF });
        walls(TRIM, p.pts, yTop - 0.45, yTop + 0.25, { offset: 0.06 });
        // Double-height lower tall glass atrium windows + square upper floor windows
        const rows = [];
        if (yTop >= 15) {
          rows.push([1.8, 9.6]); // signature double-height tall glazed bays!
          rows.push([11.8, 14.3]); // square upper story windows!
        } else {
          for (let y = 2.4; y + 2.0 <= yTop - 1.0; y += 3.5) rows.push([y, y + 1.9]);
        }
        addWindows(GLASS, p.pts, rows, { spacing: 3.6, width: 2.05, minEdge: 6.0, offset: 0.09, frameMat: MULLION, framePad: 0.1 });
        // Vertical brick piers accentuating the tall double-height bays
        if (yTop >= 15) addVerticalFins(BRICK_DARK, p.pts, 1.2, 10.4, { spacing: 3.6, depth: 0.36, thick: 0.45, minEdge: 10.0 });
      }
    }

    // Clean north semicircular rotunda drum cap inside p[0]/p[14] courtyard so it reads as a solid auditorium pavilion
    turned(BRICK, -9.8, 97.5, [[-9.5, 9.2], [11.2, 9.2]], 20);
    turned(GLASS, -9.8, 97.5, [[11.2, 8.6], [12.8, 5.5], [13.2, 0.2]], 20);

    // Two flanking low gray granite forecourt signage plinth walls along Av. de los Castros (seen in derecho_1.jpg!)
    const ang = (9.3 * PI) / 180;
    orientedBox(GRANITE, -16.5, -1.2, ang, 5.6, 0.9, -2.5, 2.8);
    orientedBox(GRANITE, 16.5, 4.0, ang, 5.6, 0.9, -2.5, 2.8);
  },

  // 4. Pabellón de Gobierno — Rectorado (UC, w786247257)
  // Verified from File:Santander.Universidad.Pabellon.de.Gobierno.jpg:
  // Warm brown face-brick 2-story pavilion with wide cantilevered verdigris/blue-green oxidized metal eaves
  // supported on rhythmic exposed rafter brackets at both stories, tiered standing-seam verdigris hipped roofs,
  // crowning triangular peaked central clerestory gable, and wide granite front stairs (no flags!).
  rectorado_uc() {
    const poly = MAP.rectorado_uc.parts[0].pts;
    const BRICK = "brick #8c725a";
    const BRICK_DARK = "brick #6e5744";
    const EAVE = "copper #698882";
    const ROOF = "copper #577570";
    const GLASS = "glass #3f5855";
    const GRANITE = "stone #c4c2bc";

    const yBot = -3.0;
    const gSouth = 5.4; // Av. de los Castros south terrace elevation relative to low north origin!
    const yMid = gSouth + 4.2;
    const yTop = gSouth + 8.4;

    // Ground & lower terrace story in warm brown face-brick down to -3.0 m
    prism(BRICK_DARK, poly, yBot, gSouth + 0.6, { roof: BRICK });
    prism(BRICK, poly, gSouth + 0.6, yMid, { roof: ROOF });
    addWindows(GLASS, poly, [[gSouth + 1.1, yMid - 0.5]], { spacing: 3.2, width: 1.85, minEdge: 4.5, offset: 0.09 });

    // First-floor sweeping cantilevered verdigris oxidized-metal eave band wrapping the entire perimeter!
    const eave1 = shrink(poly, 1.055);
    prism(EAVE, eave1, yMid - 0.15, yMid + 0.55, { roof: ROOF });
    addVerticalFins(EAVE, poly, yMid - 0.75, yMid - 0.05, { spacing: 2.2, depth: 1.1, thick: 0.24, minEdge: 5.5 });

    // Inset second story in warm brown brick + tall horizontal windows
    const upper = shrink(poly, 0.82);
    prism(BRICK, upper, yMid + 0.5, yTop, { roof: ROOF });
    addWindows(GLASS, upper, [[yMid + 1.1, yTop - 0.6]], { spacing: 3.0, width: 1.8, minEdge: 4.5, offset: 0.09 });

    // Second-floor cantilevered verdigris eave cornice + solid flat roof cap + standing-seam verdigris hipped roof (zero holes!)
    const eave2 = shrink(upper, 1.07);
    prism(EAVE, eave2, yTop - 0.15, yTop + 0.55, { roof: ROOF });
    addVerticalFins(EAVE, upper, yTop - 0.75, yTop - 0.05, { spacing: 2.2, depth: 1.0, thick: 0.22, minEdge: 5.5 });
    // Solid upper hip deck over the main square block + northern apse
    const ang = (9.5 * PI) / 180;
    const cx = 4.2, cy = -41.5;
    orientedBox(ROOF, cx, cy, ang, 38.0, 34.0, yTop + 0.4, yTop + 0.75);
    hipRoof(ROOF, [
      [cx - 19 * cos(ang) + 17 * sin(ang), cy - 19 * sin(ang) - 17 * cos(ang)],
      [cx + 19 * cos(ang) + 17 * sin(ang), cy + 19 * sin(ang) - 17 * cos(ang)],
      [cx + 19 * cos(ang) - 17 * sin(ang), cy + 19 * sin(ang) + 17 * cos(ang)],
      [cx - 19 * cos(ang) - 17 * sin(ang), cy - 19 * sin(ang) + 17 * cos(ang)],
    ], yTop + 0.7, yTop + 3.4, 0.52);
    // Northern semicircular auditorium dome/hip cap
    turned(ROOF, 0.0, -13.0, [[yTop + 0.4, 12.5], [yTop + 2.6, 6.2], [yTop + 3.1, 0.5]], 20);

    // Signature crowning triangular peaked central skylight gable & cantilevered roof crest (prominently visible in rectorado_1.jpg!)
    orientedBox(BRICK, cx, cy - 3.0, ang, 13.5, 17.5, yMid + 0.5, yTop + 1.8, { roof: EAVE });
    orientedBox(EAVE, cx, cy - 3.0, ang, 15.6, 19.6, yTop + 1.6, yTop + 2.35, { roof: ROOF });
    orientedBox(GLASS, cx, cy - 3.0, ang, 9.6, 14.0, yTop + 2.35, yTop + 3.4, { gable: 4.2, roofMat: ROOF, gableAxis: "v" });
    orientedBox(EAVE, cx, cy - 3.0, ang, 10.6, 14.8, yTop + 2.35, yTop + 2.9, { roof: ROOF });

    // Wide granite entrance staircase descending south toward Av. de los Castros
    const ca = cos(ang), sa = sin(ang);
    for (let k = 0; k < 5; k++) {
      const dist = k * 0.85;
      orientedBox(GRANITE, cx + dist * sa, -61.8 - dist * ca, ang, 16.5, 1.0, gSouth - 2.0, gSouth + 0.9 - k * 0.22);
    }
  },

  // 5. Facultad de Ciencias (UC, r10939710)
  // Verified from File:Santander.Universidad.Facultad.de.Ciencias.jpg:
  // Clean 1970s modernist off-white/pale-cream plaster & concrete wings around courtyards with continuous
  // horizontal ribbon windows, dark aluminum mullions, warm ochre-terracotta sculptural ceramic relief walls
  // flanking the glazed main south entrance vestibule, and broad stone entrance stairs.
  facultad_de_ciencias_uc() {
    const parts = MAP.facultad_de_ciencias_uc.parts;
    const WHITE = "paint #ece8de";
    const CONC = "concrete #d5d1c7";
    const PLINTH = "stone #c8c4ba";
    const GLASS = "glass #3f5563";
    const FRAME = "metal #464e54";
    const RELIEF = "brick #b57b4a";
    const ROOF = "concrete #b8b6b0";

    for (const p of parts) {
      const a = abs(area(p.pts));
      if (a < 6) continue;
      const yBot = min(-2.5, p.gMin - 2.5);
      const yGnd = max(0.3, p.gMax);
      const h = max(p.top, 4.8);
      const yTop = yGnd + h;

      prism(PLINTH, p.pts, yBot, yGnd + 1.4, { roof: WHITE });
      prism(WHITE, p.pts, yGnd + 1.4, yTop, { roof: ROOF });
      // Crisp horizontal concrete floor slab bands & parapet cap
      walls(CONC, p.pts, yTop - 0.5, yTop + 0.35, { offset: 0.06 });
      if (h >= 7.0) {
        const rows = [];
        for (let y = yGnd + 2.4; y + 1.9 <= yTop - 0.7; y += 3.45) {
          rows.push([y, y + 1.75]);
          walls(CONC, p.pts, y - 0.45, y - 0.05, { offset: 0.05 });
        }
        addWindows(GLASS, p.pts, rows, { spacing: 2.8, width: 2.15, minEdge: 5.0, offset: 0.09, frameMat: FRAME, framePad: 0.08 });
      }
    }

    // Signature warm ochre-terracotta ceramic relief entrance walls flanking the glazed south vestibule + stone stairs (ciencias_1.jpg)
    const ang = (14.7 * PI) / 180;
    const ca = cos(ang), sa = sin(ang);
    const ex = -4.0, ey = -61.5, gY = 3.2;
    orientedBox(GLASS, ex, ey, ang, 7.6, 4.2, gY - 1.5, gY + 4.8, { roof: CONC });
    orientedBox(RELIEF, ex - 6.8 * ca, ey - 6.8 * sa, ang, 6.4, 1.6, gY - 1.5, gY + 5.6, { roof: CONC });
    orientedBox(RELIEF, ex + 6.8 * ca, ey + 6.8 * sa, ang, 6.4, 1.6, gY - 1.5, gY + 5.6, { roof: CONC });
    orientedBox(CONC, ex, ey, ang, 20.8, 4.8, gY + 4.8, gY + 5.7);
    for (let k = 0; k < 4; k++) {
      const dist = 2.4 + k * 0.85;
      orientedBox(PLINTH, ex + dist * sa, ey - dist * ca, ang, 15.0, 0.95, gY - 2.0, gY + 0.65 - k * 0.18);
    }
  },

  // 6. ETS de Ingenieros Industriales y de Telecomunicación — ETSIIT (UC, w786282456)
  // Verified from File:Universidad Cantabria Telecomunicaciones.jpg:
  // Massive sweeping curved terracotta-red face-brick north facade overlooking Parque de Las Llamas
  // punctuated by rows of small square punched windows, two tall recessed pale-concrete vertical portal towers,
  // double-height glazed window bay & panoramic strip, backed by a taller pale off-white/gray upper academic volume.
  etsiit_uc() {
    const parts = MAP.etsiit_uc.parts;
    const BRICK = "brick #9e4b3a";
    const CONC = "concrete #c8cbc8";
    const WHITE = "paint #dcdfe2";
    const PLINTH = "stone #b8b6b0";
    const GLASS = "glass #3c5463";
    const ROOF = "concrete #a8aaac";

    for (const p of parts) {
      const a = abs(area(p.pts));
      if (a < 5) continue;
      const yBot = min(-3.0, p.gMin - 3.0);
      const isNorthCurve = p.gMax < 11.5; // lower Las Llamas curved terracotta brick crescent!
      const isHighBack = p.gMin >= 11.5;  // upper pale-gray/white linear academic volume rising behind!

      if (isNorthCurve) {
        // Curved terracotta-red face-brick facade overlooking Parque de Las Llamas (rising ~16–19 m above park!)
        const yGnd = max(0.3, p.gMin);
        const yTop = max(p.gMax + max(p.top, 10.5), yGnd + 16.5);
        prism(PLINTH, p.pts, yBot, yGnd + 1.2, { roof: BRICK });
        prism(BRICK, p.pts, yGnd + 1.2, yTop, { roof: ROOF });
        walls(CONC, p.pts, yTop - 0.5, yTop + 0.35, { offset: 0.06 });
        // Rhythmic small square punched windows (signature perforated brick crescent in etsiit_1.jpg!)
        const rows = [];
        for (let y = yGnd + 3.2; y + 1.6 <= yTop - 1.2; y += 3.4) rows.push([y, y + 1.45]);
        addWindows(GLASS, p.pts, rows, { spacing: 3.1, width: 1.35, minEdge: 4.5, offset: 0.09 });
      } else if (isHighBack) {
        // Upper pale off-white/gray linear volume rising behind the brick arc (visible top-left of etsiit_1.jpg!),
        // keeping small detached south utility annex (p[9], top=4) low at its authentic 4.5 m height!
        const ys = p.pts.map((q) => q[1]);
        const isDetachedSouth = max(...ys) < -90;
        const yGnd = max(p.gMin, 11.5);
        const yTop = isDetachedSouth ? p.gMax + 4.5 : max(p.gMax + max(p.top, 9.5), yGnd + 12.5);
        prism(CONC, p.pts, yBot, yGnd + 1.8, { roof: WHITE });
        prism(WHITE, p.pts, yGnd + 1.8, yTop, { roof: ROOF });
        if (!isDetachedSouth) {
          const rows = [];
          for (let y = yGnd + 2.8; y + 1.6 <= yTop - 1.0; y += 3.2) rows.push([y, y + 1.45]);
          addWindows(GLASS, p.pts, rows, { spacing: 3.2, width: 1.4, minEdge: 5.5, offset: 0.09 });
        }
      } else {
        // Transitional mid-slope wings linking lower crescent and upper south block
        const yGnd = max(4.0, (p.gMin + p.gMax) / 2);
        const yTop = p.gMax + max(p.top, 11.0);
        prism(PLINTH, p.pts, yBot, yGnd, { roof: BRICK });
        prism(BRICK, p.pts, yGnd, yTop, { roof: ROOF });
        const rows = [];
        for (let y = yGnd + 2.4; y + 1.6 <= yTop - 1.0; y += 3.3) rows.push([y, y + 1.45]);
        addWindows(GLASS, p.pts, rows, { spacing: 3.2, width: 1.4, minEdge: 5.5, offset: 0.09 });
      }
    }

    // Two tall recessed pale-concrete vertical portal towers & double-height glazed bay flush on the curved north brick wall (p[19] & p[3])!
    orientedBox(CONC, -36.0, -5.5, (18 * PI) / 180, 6.8, 4.6, -2.5, 16.5);
    orientedBox(GLASS, -36.0, -5.0, (18 * PI) / 180, 4.0, 4.8, 0.8, 14.2);
    orientedBox(CONC, -8.0, -3.5, (-8 * PI) / 180, 6.8, 4.6, -2.5, 16.5);
    orientedBox(GLASS, -8.0, -3.0, (-8 * PI) / 180, 4.0, 4.8, 0.8, 14.2);
    // Double-height signature glazed panoramic window bay flush on the west curve shoulder (p[3])
    orientedBox(GLASS, -84.0, -24.5, (38 * PI) / 180, 10.5, 4.4, 15.0, 22.8, { roof: CONC });
  },


  // 8. Colegio Salesianos e Iglesia de María Auxiliadora (General Dávila, r10831809)
  // Verified from File:Iglesia de los Salesianos. Santander. Cantabria. Spain. Europe. - panoramio.jpg:
  // Monumental neo-Gothic church in dusty-rose terracotta stucco with pale cream limestone buttresses,
  // pinnacles, dark gray rusticated stone plinth, stepped bell-gable with round oculus, twin arched belfry,
  // and 3 giant tall pointed lancet windows along Paseo del General Dávila, joined to the Salesianos school wings.
  iglesia_salesianos_santander() {
    const sal = MAP.iglesia_salesianos_santander;
    const ROSE = "paint #b5806c";
    const SCHOOL = "paint #cfab93";
    const STONE_TRIM = "ashlar #e2dac8";
    const DARK_STONE = "stone #6c6b67";
    const TILE = "brick #a65c41";
    const GLASS = "glass #4a5c68";
    const STAINED = "glass #7e8a92";
    const ROOF = "concrete #a8a49c";

    // 1. Perimeter Colegio Salesianos school wings (skip p[4] full courtyard except low ground slab so it never clashes with the church!)
    sal.parts.forEach((p, idx) => {
      const yBot = min(-2.8, p.gMin - 2.8);
      if (idx === 4) {
        // Low courtyard retaining plinth under inner yard (stopped well below church base)
        prism(DARK_STONE, p.pts, yBot, p.gMin + 1.8, { roof: ROOF });
        return;
      }
      const yGnd = max(0.3, p.gMax);
      const h = max(p.top, 8.5);
      const yTop = yGnd + h;
      prism(DARK_STONE, p.pts, yBot, yGnd + 2.4, { roof: SCHOOL });
      prism(SCHOOL, p.pts, yGnd + 2.4, yTop, { roof: TILE });
      walls(STONE_TRIM, p.pts, yGnd + 2.2, yGnd + 2.6, { offset: 0.06 });
      walls(STONE_TRIM, p.pts, yTop - 0.4, yTop + 0.3, { offset: 0.06 });
      const rows = [];
      for (let y = yGnd + 3.4; y + 1.8 <= yTop - 1.0; y += 3.3) rows.push([y, y + 1.75]);
      if (rows.length) addWindows(GLASS, p.pts, rows, { spacing: 3.1, width: 1.35, minEdge: 5.5, offset: 0.09, frameMat: STONE_TRIM, framePad: 0.1 });
      if (h <= 16) hipRoof(TILE, p.pts, yTop, yTop + 2.4, 0.52);
    });

    // 2. Signature Neo-Gothic Iglesia de María Auxiliadora on its exact OSM footprint w781299715!
    // Rectangle 43.8 m x 18.4 m along angle -10.9 deg facing General Dávila (north) & corner bell-gable (east)
    const ch = sal.church;
    const chPts = ch.pts;
    const gCh = ch.gMax; // ~10.23 m above origin
    const yPlinth = gCh + 2.8;
    const yEave = gCh + 13.8;
    const yRidge = gCh + 17.8;

    // Dark gray rusticated stone plinth + warm rose-terracotta Gothic nave + pitched terracotta roof
    prism(DARK_STONE, chPts, ch.gMin - 3.5, yPlinth, { roof: ROSE });
    prism(ROSE, chPts, yPlinth, yEave, { roof: TILE });
    walls(STONE_TRIM, chPts, yPlinth - 0.2, yPlinth + 0.35, { offset: 0.1 });
    walls(STONE_TRIM, chPts, yEave - 0.35, yEave + 0.45, { offset: 0.1 });

    // Pitched nave gable roof running along the 43.8 m long axis
    const [p0, p1, p2, p3] = chPts; // p0=SW, p1=NW, p2=NE, p3=SE
    const midW = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
    const midE = [(p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2];
    s.quad(TILE, at(...p1, yEave), at(...p2, yEave), at(...midE, yRidge), at(...midW, yRidge));
    s.quad(TILE, at(...p3, yEave), at(...p0, yEave), at(...midW, yRidge), at(...midE, yRidge));
    s.tri(ROSE, at(...p0, yEave), at(...p1, yEave), at(...midW, yRidge));
    s.tri(ROSE, at(...p2, yEave), at(...p3, yEave), at(...midE, yRidge));

    // Long side walls (north along General Dávila & south): pale limestone buttress pilasters, tall pointed Gothic windows & roof pinnacles!
    const dxL = p2[0] - p1[0], dyL = p2[1] - p1[1], lenL = hypot(dxL, dyL);
    const uxL = dxL / lenL, uyL = dyL / lenL;
    const angL = atan2(dyL, dxL);
    const bays = 9;
    for (let k = 0; k <= bays; k++) {
      const t = k / bays;
      // North side (p1 -> p2) & South side (p0 -> p3)
      for (const [aPt, bPt, sgn] of [[p1, p2, 1], [p0, p3, -1]]) {
        const bx = mix(aPt[0], bPt[0], t), by = mix(aPt[1], bPt[1], t);
        const nx = -uyL * sgn, ny = uxL * sgn;
        orientedBox(STONE_TRIM, bx + nx * 0.25, by + ny * 0.25, angL, 0.72, 0.72, ch.gMin - 2.0, yEave + 0.8);
        if (k === 0 || k === bays || k % 3 === 0) {
          pinnacle(STONE_TRIM, bx + nx * 0.25, by + ny * 0.25, 0.45, yEave + 0.6, yEave + 1.6, 2.5);
        }
        if (k < bays) {
          const wx = mix(aPt[0], bPt[0], (k + 0.5) / bays), wy = mix(aPt[1], bPt[1], (k + 0.5) / bays);
          lancet(STAINED, wx, wy, uxL * sgn, uyL * sgn, nx * 0.14, ny * 0.14, 2.2, yPlinth + 2.4, yEave - 1.6, 1.8);
        }
      }
    }

    // Iconic East Corner Stepped Neo-Gothic Bell-Gable Facade (verified directly from salesianos_1.jpg!):
    // Rises in stepped tiers with cream limestone trim, 3 giant tall pointed lancet stained-glass windows,
    // triple upper lancet openings, twin belfry arches & circular rose oculus at peak (y = gCh + 24.5 m)!
    const dxE = p2[0] - p3[0], dyE = p2[1] - p3[1], lenE = hypot(dxE, dyE); // from SE to NE
    const uxE = dxE / lenE, uyE = dyE / lenE; // along facade width
    const nxE = uyE, nyE = -uxE; // outward east normal
    const angE = atan2(dyE, dxE);
    const fx = midE[0] + nxE * 0.6, fy = midE[1] + nyE * 0.6;

    // Stepped neo-Gothic facade screen wall rising in 3 crisp tiers
    orientedBox(ROSE, fx, fy, angE, lenE + 0.6, 1.8, yPlinth, yEave + 2.2, { roof: STONE_TRIM });
    orientedBox(ROSE, fx, fy, angE, lenE * 0.62, 1.8, yEave + 2.2, yEave + 6.4, { roof: STONE_TRIM });
    orientedBox(ROSE, fx, fy, angE, lenE * 0.38, 1.8, yEave + 6.4, yEave + 10.6, { gable: 2.0, roofMat: STONE_TRIM, gableAxis: "v" });
    // Corner & mid-step Gothic pinnacles flanking the stepped gable
    for (const sgn of [-1, 1]) {
      pinnacle(STONE_TRIM, fx + uxE * (lenE * 0.48) * sgn, fy + uyE * (lenE * 0.48) * sgn, 0.55, yEave + 1.8, yEave + 3.0, 2.8);
      pinnacle(STONE_TRIM, fx + uxE * (lenE * 0.21) * sgn, fy + uyE * (lenE * 0.21) * sgn, 0.35, yEave + 9.6, yEave + 10.5, 2.2);
    }
    // THREE GIANT tall pointed lancet stained-glass windows on the main front (salesianos_1.jpg!)
    for (const [off, hTop] of [[-4.2, yEave + 0.5], [0, yEave + 1.4], [4.2, yEave + 0.5]]) {
      const lx = fx + uxE * off, ly = fy + uyE * off;
      lancet(STONE_TRIM, lx, ly, uxE, uyE, nxE * 0.96, nyE * 0.96, 3.0, yPlinth + 1.2, hTop + 0.35, 2.3);
      lancet(STAINED, lx, ly, uxE, uyE, nxE * 1.03, nyE * 1.03, 2.4, yPlinth + 1.4, hTop, 2.1);
    }
    // Triple middle lancets + twin belfry arches + round stained-glass oculus near peak
    for (const off of [-2.0, 0, 2.0]) {
      lancet(GLASS, fx + uxE * off, fy + uyE * off, uxE, uyE, nxE * 1.02, nyE * 1.02, 1.25, yEave + 2.8, yEave + 5.6, 0.9);
    }
    for (const off of [-1.4, 1.4]) {
      lancet(GLASS, fx + uxE * off, fy + uyE * off, uxE, uyE, nxE * 1.02, nyE * 1.02, 1.65, yEave + 6.9, yEave + 9.6, 1.0);
    }
    // Circular oculus at the top of the stepped belfry gable
    const ocY = yEave + 10.7;
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * 2 * PI, a1 = ((i + 1) / 12) * 2 * PI, r = 0.85;
      const c = [fx + nxE * 1.04, fy + nyE * 1.04];
      const v0 = [c[0] + uxE * r * cos(a0), c[1] + uyE * r * cos(a0)];
      const v1 = [c[0] + uxE * r * cos(a1), c[1] + uyE * r * cos(a1)];
      s.tri(GLASS, at(...c, ocY), at(...v0, ocY + r * sin(a0)), at(...v1, ocY + r * sin(a1)));
    }
    // Slender stone finial cross crowning the stepped bell-gable peak
    s.bar(STONE_TRIM, at(fx, fy, yEave + 12.3), at(fx, fy, yEave + 14.4), 0.22);
    s.bar(STONE_TRIM, at(fx - uxE * 0.75, fy - uyE * 0.75, yEave + 13.7), at(fx + uxE * 0.75, fy + uyE * 0.75, yEave + 13.7), 0.2);
  },

  // 9. Instituto Santa Clara — Antiguo Instituto General y Técnico (1916, r10991678)
  // Verified from File:Instituto-General-y-Tecnico-Santander.jpg & File:Santander - Instituto General y Técnico.jpg:
  // Monumental neoclassical ochre-yellow quadrangle palace with open central courtyard, tall rusticated
  // pale-gray granite ashlar base, crisp white stone cornices & roof parapet balustrades, colorful ceramic frieze,
  // projecting east central entrance pavilion with 3 arched pale-blue doors, 3 tall hall windows & white clock pediment!
  ies_santa_clara() {
    const sc = MAP.ies_santa_clara;
    const outer = sc.outer;
    const hole = sc.hole;
    const OCHRE = "paint #d8b44c";
    const GRANITE = "ashlar #c6c4be";
    const STONE = "stone #e6e4de";
    const DOOR_BLUE = "paint #9cb8c6";
    const FRIEZE = "paint #5e8899";
    const GLASS = "glass #43525c";
    const TILE = "brick #a85e42";
    const CLOCK = "paint #f7f6f2";
    const IRON = "metal #2c3036";

    const yBot = -3.0;
    const yPlinth = 7.4;  // tall rusticated pale-gray granite ashlar ground story
    const yEave = 18.6;   // top of main ochre-yellow neoclassical facade (2 tall upper stories + frieze)
    const yParapet = 20.1;

    // Rusticated gray granite base + bright ochre-yellow quadrangle walls + open interior courtyard!
    prism(GRANITE, outer, yBot, yPlinth, { roof: OCHRE, holes: [hole] });
    prism(OCHRE, outer, yPlinth, yEave, { roof: TILE, holes: [hole] });

    // Classical pale-stone horizontal stringcourses, colorful ceramic frieze band & projecting cornice parapet
    walls(STONE, outer, yPlinth - 0.25, yPlinth + 0.45, { offset: 0.12 });
    walls(STONE, outer, yPlinth + 4.8, yPlinth + 5.25, { offset: 0.1 });
    walls(FRIEZE, outer, yEave - 1.45, yEave - 0.8, { offset: 0.08 });
    walls(STONE, outer, yEave - 0.6, yEave + 0.35, { offset: 0.18 });
    // White neoclassical roof balustrade parapet around outer perimeter & courtyard
    walls(STONE, outer, yEave + 0.35, yParapet, { offset: 0.04 });
    walls(STONE, hole, yEave - 0.3, yParapet - 0.3, { invert: true, offset: 0.04 });

    // Sloped terracotta-tile quadrangle roof peaking along the center ridge between outer wall and inner courtyard
    const oC = ccw(outer), hC = ccw(hole);
    // Low pitched tile roofs over each of the 4 wings (N, S, E, W)
    orientedBox(TILE, -32.0, 40.5, 0.02, 63.0, 11.5, yEave, yEave + 0.1, { gable: 2.3, roofMat: TILE });
    orientedBox(TILE, -32.0, 6.8, 0.02, 63.0, 11.5, yEave, yEave + 0.1, { gable: 2.3, roofMat: TILE });
    orientedBox(TILE, -59.0, 23.8, 0.02, 11.5, 43.0, yEave, yEave + 0.1, { gable: 2.3, roofMat: TILE, gableAxis: "v" });
    orientedBox(TILE, -8.5, 23.8, 0.02, 16.5, 43.0, yEave, yEave + 0.1, { gable: 2.4, roofMat: TILE, gableAxis: "v" });

    // Rhythmic classical windows on outer facades & interior courtyard
    const winRows = [[yPlinth - 3.0, yPlinth - 0.8], [yPlinth + 1.0, yPlinth + 4.1], [yPlinth + 6.0, yPlinth + 9.2]];
    addWindows(GLASS, outer, winRows, { spacing: 3.8, width: 1.55, minEdge: 10.0, offset: 0.1, frameMat: STONE, framePad: 0.14 });
    addWindows(GLASS, hole, winRows.slice(1), { spacing: 3.8, width: 1.5, minEdge: 8.0, offset: 0.1, invert: true });

    // Signature EAST Central Projecting Entrance Pavilion facing Calle Santa Clara (x ≈ +2.04, y = 15..31, santa_clara_1.jpg!):
    const ex = 2.04, ey = 23.0;
    // Tall granite portal rustication + 3 arched pale-blue paneled entrance doors + granite steps
    for (const dy of [-4.2, 0, 4.2]) {
      s.quad(DOOR_BLUE, at(ex + 0.14, ey + dy - 1.35, 3.2), at(ex + 0.14, ey + dy + 1.35, 3.2), at(ex + 0.14, ey + dy + 1.35, 7.0), at(ex + 0.14, ey + dy - 1.35, 7.0));
      // Three grand double-height main hall windows above the portals
      s.quad(STONE, at(ex + 0.12, ey + dy - 1.65, 9.6), at(ex + 0.12, ey + dy + 1.65, 9.6), at(ex + 0.12, ey + dy + 1.65, 16.2), at(ex + 0.12, ey + dy - 1.65, 16.2));
      s.quad(GLASS, at(ex + 0.18, ey + dy - 1.35, 10.0), at(ex + 0.18, ey + dy + 1.35, 10.0), at(ex + 0.18, ey + dy + 1.35, 15.6), at(ex + 0.18, ey + dy - 1.35, 15.6));
    }
    // Grand front granite staircase descending east to Calle Santa Clara
    for (let k = 0; k < 5; k++) {
      s.box(GRANITE, ex + 0.6 + k * 0.65, -ey, 0.75, 14.5, -1.5, 3.2 - k * 0.35);
    }
    // Crowning white neoclassical clock pediment gable & decorative corner roof piers (santa_clara_1.jpg!)
    s.box(STONE, ex - 0.8, -ey, 2.2, 16.0, yEave, yParapet + 0.8);
    s.box(STONE, ex - 0.6, -ey, 2.4, 7.4, yParapet + 0.6, yParapet + 3.6);
    s.box(STONE, ex - 0.6, -(ey - 5.8), 2.2, 3.0, yParapet + 0.6, yParapet + 2.2);
    s.box(STONE, ex - 0.6, -(ey + 5.8), 2.2, 3.0, yParapet + 0.6, yParapet + 2.2);
    // Circular white clock dial + hands facing east
    const cY = yParapet + 2.1;
    s.quad(CLOCK, at(ex + 0.65, ey - 1.15, cY - 1.15), at(ex + 0.65, ey + 1.15, cY - 1.15), at(ex + 0.65, ey + 1.15, cY + 1.15), at(ex + 0.65, ey - 1.15, cY + 1.15));
    s.bar(IRON, at(ex + 0.72, ey, cY), at(ex + 0.72, ey, cY + 0.85), 0.11);
    s.bar(IRON, at(ex + 0.72, ey, cY), at(ex + 0.72, ey + 0.6, cY - 0.25), 0.11);
  },

  // 10. Centro Cultural Salvador Jado (Paseo del General Dávila, w783862573)
  // Verified from File:Centro Cultural Salvador Jado.jpg:
  // Historic sage-olive Cantabrian cultural villa perched at the crest of General Dávila (84.4 m):
  // pale cream stone plinth, muted sage-olive stucco walls with crisp cream stringcourses & window pediments,
  // recessed 3-bay entrance loggia, tall central triple-window glazed gallery, wrought-iron upper terrace railings,
  // crenellated merlon parapet, and red clay-tile hipped roof.
  centro_cultural_salvador_jado() {
    const poly = MAP.centro_cultural_salvador_jado.parts[0].pts;
    const SAGE = "paint #7b8473";
    const SAGE_DARK = "paint #5e6757";
    const CREAM = "stone #ebe6d8";
    const GLASS = "glass #3e5460";
    const TILE = "brick #a85d40";
    const IRON = "metal #2d3238";

    const yBot = -2.5;
    const yEave = 11.2;

    // Pale stone plinth + sage-olive stucco body + crisp cream horizontal stringcourses
    prism(CREAM, poly, yBot, 0.85, { roof: SAGE });
    prism(SAGE, poly, 0.85, yEave, { roof: TILE });
    for (const yc of [4.1, 8.3, yEave - 0.3]) walls(CREAM, poly, yc, yc + 0.36, { offset: 0.1 });

    // Windows with crisp cream lintels on all sides
    addWindows(GLASS, poly, [[1.3, 3.6], [4.9, 7.6], [8.9, 10.6]], { spacing: 3.3, width: 1.45, minEdge: 4.5, offset: 0.09, frameMat: CREAM, framePad: 0.15 });

    // Signature crenellated merlon parapet along the roofline (visible across top of salvador_jado_1.jpg!)
    const o = ccw(clean(poly));
    o.forEach((p, i) => {
      const q = o[(i + 1) % o.length];
      const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
      if (len < 3.0) return;
      const ang = atan2(dy, dx), ux = dx / len, uy = dy / len;
      const nM = max(2, floor(len / 1.55));
      for (let k = 0; k < nM; k++) {
        const c = ((k + 0.5) / nM) * len;
        orientedBox(SAGE, p[0] + ux * c, p[1] + uy * c, ang, 0.78, 0.45, yEave, yEave + 0.85, { roof: CREAM });
      }
    });

    // Red clay-tile hipped roof rising cleanly inside the crenellated parapet
    hipRoof(TILE, shrink(poly, 0.88), yEave + 0.1, yEave + 3.4, 0.35);

    // Central projecting south front loggia & tall triple-window glazed gallery facing Paseo del General Dávila (~+19.7 deg)
    const ang = (19.7 * PI) / 180;
    const ca = cos(ang), sa = sin(ang);
    const fx = 1.9, fy = -6.7;
    const nx = sa, ny = -ca;
    // Recessed dark entrance loggia + 3 tall second-floor glazed bays + open wrought-iron top balustrade
    orientedBox(SAGE_DARK, fx, fy, ang, 8.2, 1.2, 0.85, 4.1);
    orientedBox(CREAM, fx, fy, ang, 8.6, 1.4, 4.1, 4.5);
    for (const du of [-2.4, 0, 2.4]) {
      const gx = fx + du * ca + nx * 0.74, gy = fy + du * sa + ny * 0.74;
      const p0 = [gx - 0.95 * ca, gy - 0.95 * sa], p1 = [gx + 0.95 * ca, gy + 0.95 * sa];
      s.quad(GLASS, at(...p0, 4.6), at(...p1, 4.6), at(...p1, 8.1), at(...p0, 8.1));
      // Open wrought-iron upper terrace railing over glazed balcony doors
      s.quad(GLASS, at(...p0, 8.8), at(...p1, 8.8), at(...p1, 10.6), at(...p0, 10.6));
      s.bar(IRON, at(p0[0] + nx * 0.14, p0[1] + ny * 0.14, 9.85), at(p1[0] + nx * 0.14, p1[1] + ny * 0.14, 9.85), 0.08);
      for (const t of [0.1, 0.35, 0.65, 0.9]) {
        const bx = mix(p0[0], p1[0], t) + nx * 0.14, by = mix(p0[1], p1[1], t) + ny * 0.14;
        s.bar(IRON, at(bx, by, 8.75), at(bx, by, 9.85), 0.06);
      }
    }
  },

  // 11. Palacete del Parque de Mataleñas — Escuela Oficial de Tiempo Libre (w880718162)
  // Verified from File:EscuelaOficialTiempoLibre.jpg:
  // Early-20th-century Cantabrian/Anglo-Norman park chalet in Parque de Mataleñas:
  // cream lower wall with stone quoins & corner porch, warm terracotta-ochre half-timbered upper story with
  // crisp cream diagonal timber framing, projecting dark forest-green glazed corner bay gallery (mirador)
  // on slender dark posts, and steep dark-slate jerkinhead (clipped-gable) roof with curved dormers & finial!
  escuela_tiempo_libre_matalenas() {
    const poly = MAP.escuela_tiempo_libre_matalenas.parts[0].pts;
    const CREAM = "paint #ece6d6";
    const OCHRE = "paint #b57e58";
    const TIMBER = "paint #ece5d5";
    const STONE = "stone #9b8e7e";
    const GREEN = "paint #1f3b2f";
    const GLASS = "glass #364e4a";
    const SLATE = "slate #464e56";
    const ZINC = "metal #9ba2a8";

    const yBot = -2.5;
    const yMid = 3.8;
    const yEave = 7.4;
    const yRidge = 11.4;

    // Cream ground story + stone quoins + recessed corner entrance porch
    prism(CREAM, poly, yBot, yMid, { roof: OCHRE });
    // Warm terracotta-ochre upper story
    prism(OCHRE, poly, yMid, yEave, { roof: SLATE });
    // Horizontal cream belt course & timber frame bands around upper half-timbered floor
    walls(TIMBER, poly, yMid - 0.1, yMid + 0.25, { offset: 0.08 });
    walls(TIMBER, poly, yMid + 1.8, yMid + 2.02, { offset: 0.08 });
    walls(TIMBER, poly, yEave - 0.25, yEave + 0.05, { offset: 0.08 });

    // Vertical & diagonal half-timbering struts along upper walls (verified in matalenas_escuela.jpg!)
    addVerticalFins(TIMBER, poly, yMid + 0.1, yEave - 0.1, { spacing: 1.9, depth: 0.14, thick: 0.14, minEdge: 4.0 });
    // Diagonal half-timbering X-braces on west & east terracotta gables
    for (const [gx, sgn] of [[-7.08, -1], [6.88, 1]]) {
      s.bar(TIMBER, at(gx, -3.8, yMid + 0.1), at(gx, -1.6, yEave - 0.1), 0.12);
      s.bar(TIMBER, at(gx, -1.6, yMid + 0.1), at(gx, 0.8, yEave - 0.1), 0.12);
      s.bar(TIMBER, at(gx, 1.2, yMid + 0.1), at(gx, 3.8, yEave - 0.1), 0.12);
    }
    // Ground-floor stone corner quoins on the four corners
    for (const [cx, cy] of [[-6.8, -4.0], [6.4, -4.0], [6.8, 4.1], [-6.8, 4.1]]) {
      for (let yq = 0.8; yq < 3.4; yq += 0.9) s.box(STONE, cx, -cy, 0.75, 0.75, yq, yq + 0.45);
    }

    // Windows on cream ground floor & half-timbered upper floor
    addWindows(GLASS, poly, [[1.0, 3.0], [4.6, 6.5]], { spacing: 3.1, width: 1.25, minEdge: 4.5, offset: 0.09, frameMat: GREEN, framePad: 0.1 });

    // Signature projecting dark forest-green wood-and-glass corner bay gallery (mirador) on slender dark columns!
    s.box(GREEN, -4.2, 2.2, 4.8, 4.2, yMid - 0.15, yEave - 0.35);
    s.box(GLASS, -4.2, 2.2, 4.95, 3.4, yMid + 0.85, yEave - 0.85);
    s.box(GLASS, -4.2, 2.2, 4.0, 4.35, yMid + 0.85, yEave - 0.85);
    // Slender dark-green porch columns supporting the corner mirador
    for (const [px, pz] of [[-6.4, 4.1], [-2.0, 4.1], [-6.4, 0.4]]) {
      s.box(GREEN, px, pz, 0.32, 0.32, -1.0, yMid);
    }

    // Watertight steep dark-slate jerkinhead (clipped-gable) roof with overhanging dark-green eaves (ZERO corner gaps!)
    const e0 = [-7.6, -4.9], e1 = [7.4, -4.9], e2 = [7.4, 4.9], e3 = [-7.6, 4.9];
    const yClip = yEave + 2.35;
    // Exact points along main south/north slope planes at y = yClip (t = (yClip - yEave) / (yRidge - yEave) = 0.5875)
    const tClip = (yClip - yEave) / (yRidge - yEave);
    const yHalfClip = 4.9 * (1 - tClip);
    const gW0 = [-7.6, -yHalfClip], gW1 = [-7.6, yHalfClip];
    const gE0 = [7.4, -yHalfClip], gE1 = [7.4, yHalfClip];
    const rW = [-4.9, 0], rE = [4.7, 0];
    // Overhanging dark-green fascia eaves + solid soffit base
    prism(GREEN, [e0, e1, e2, e3], yEave - 0.32, yEave, { roof: SLATE });
    // Half-timbered gable wall infill under clipped-gable eaves
    s.quad(OCHRE, at(-7.0, -4.2, yEave), at(-7.0, 4.2, yEave), at(-7.0, yHalfClip, yClip), at(-7.0, -yHalfClip, yClip));
    s.quad(OCHRE, at(6.8, 4.2, yEave), at(6.8, -4.2, yEave), at(6.8, -yHalfClip, yClip), at(6.8, yHalfClip, yClip));
    // South main slope (5-sided polygon split cleanly into 3 triangles sharing gW0 & gE0!)
    s.quad(SLATE, at(...e0, yEave), at(...e1, yEave), at(...gE0, yClip), at(...gW0, yClip));
    s.quad(SLATE, at(...gW0, yClip), at(...gE0, yClip), at(...rE, yRidge), at(...rW, yRidge));
    // North main slope (sharing gW1 & gE1!)
    s.quad(SLATE, at(...e2, yEave), at(...e3, yEave), at(...gW1, yClip), at(...gE1, yClip));
    s.quad(SLATE, at(...gE1, yClip), at(...gW1, yClip), at(...rW, yRidge), at(...rE, yRidge));
    // West & East clipped-gable hip triangles (sharing exact vertices gW0/gW1/rW and gE0/gE1/rE!)
    s.tri(SLATE, at(...gW1, yClip), at(...gW0, yClip), at(...rW, yRidge));
    s.tri(SLATE, at(...gE0, yClip), at(...gE1, yClip), at(...rE, yRidge));
    // Eave edge end caps closing between eave corner and clip corner
    s.tri(GREEN, at(...e3, yEave), at(...e0, yEave), at(...gW0, yClip));
    s.tri(GREEN, at(...e3, yEave), at(...gW0, yClip), at(...gW1, yClip));
    s.tri(GREEN, at(...e1, yEave), at(...e2, yEave), at(...gE1, yClip));
    s.tri(GREEN, at(...e1, yEave), at(...gE1, yClip), at(...gE0, yClip));

    // Three curved pale-zinc dormer windows along the north roof slope + slender metal ridge finial!
    for (const dx of [-3.4, 0, 3.4]) {
      s.box(ZINC, dx, -2.8, 1.5, 2.0, yEave + 0.9, yEave + 2.4);
      s.box(GLASS, dx, -3.85, 1.0, 0.15, yEave + 1.1, yEave + 2.1);
    }
    s.bar(ZINC, at(-4.8, 0, yRidge), at(-4.8, 0, yRidge + 1.7), 0.12);
    s.bar(ZINC, at(4.8, 0, yRidge), at(4.8, 0, yRidge + 1.7), 0.12);
  },

  // 12. Funicular y Mirador del Río de la Pila (w43322219, open: true)
  // Verified from File:Funicular Río de la Pila.jpg,
  // File:Mirador Funicular rio de la Pila. Santander. Cantabria.Spain. Europe. - panoramio.jpg &
  // File:Calle Rio de la Pila Funicular. Santander.Cantabria. Spain.Europe. - panoramio.jpg:
  // Steep 67m inclined steel trackway & stair truss climbing 28.6m up the hillside from Calle Río de la Pila
  // (angled silver steel columns + cantilevered glass canopy) via brushed-steel & panoramic-glass cabin up to
  // the cantilevered concrete & beige-stone panoramic Mirador del Río de la Pila with dark steel-and-glass shelter!
  funicular_rio_de_la_pila() {
    const stops = MAP.funicular_rio_de_la_pila.stops;
    const bot = stops[0], top = stops.at(-1);
    const STEEL = "metal #9ba3ab";
    const STEEL_DARK = "metal #353b42";
    const CABIN_SILVER = "metal #c4cacf";
    const GLASS = "glass #5e8496";
    const CANOPY = "glass #8cb0bd";
    const STONE = "ashlar #d4c8b2";
    const CONC = "concrete #c8c6c0";

    const ang = atan2(top.n - bot.n, top.e - bot.e); // nearly due north (~91.8 deg)
    const dx = top.e - bot.e, dn = top.n - bot.n, dy = top.y - bot.y;
    const len2D = hypot(dx, dn);
    const ux = dx / len2D, un = dn / len2D; // unit vector uphill along track
    const px = un, pn = -ux;                // unit vector to right (east) of track
    const tPt = (t, side, yOff = 0) => [bot.e + dx * t + px * side, bot.n + dn * t + pn * side, bot.y + dy * t + yOff];

    // 1. Lower Station (Calle Río de la Pila, t = 0): stone retaining base, glass vestibule & angled silver posts + glass canopy!
    orientedBox(STONE, bot.e - 1.8, bot.n - 0.5, 0, 10.5, 6.5, -3.0, 0.5);
    // Dark-framed glass boarding vestibule
    orientedBox(STEEL_DARK, bot.e - 1.2, bot.n + 0.8, 0, 5.4, 4.6, 0.5, 3.8, { roof: CONC });
    orientedBox(GLASS, bot.e - 1.2, bot.n + 0.8, 0, 5.55, 3.6, 0.9, 3.5);
    orientedBox(GLASS, bot.e - 1.2, bot.n + 0.8, 0, 4.4, 4.75, 0.9, 3.5);
    // Four signature angled silver-gray cylindrical posts supporting the cantilevered translucent glass canopy (funicular_1.jpg!)
    for (const sx of [-5.2, -2.8, -0.4, 2.0]) {
      s.bar(STEEL, at(bot.e + sx, bot.n - 2.6, 0.4), at(bot.e + sx, bot.n - 3.6, 4.3), 0.32);
    }
    orientedBox(CANOPY, bot.e - 1.6, bot.n - 1.6, 0, 8.6, 5.0, 4.15, 4.35);

    // 2. Steep inclined steel trackway, side service stairs, stainless handrails & hillside support piers (t = 0 .. 1)
    const segs = 16;
    for (const side of [-1.25, 1.25]) {
      s.bar(STEEL, at(...tPt(0, side, 0.45)), at(...tPt(1, side, 0.35)), 0.24, 0.38);
    }
    // Central trackway deck plate + side stair stringer + handrails
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs;
      const aL = tPt(t0, -1.65, 0.35), aR = tPt(t0, 2.35, 0.35);
      const bL = tPt(t1, -1.65, 0.35), bR = tPt(t1, 2.35, 0.35);
      s.quad(CONC, at(...aL), at(...aR), at(...bR), at(...bL));
      // Continuous concrete retaining spine grounding the inclined trackway deeply into the hillside slope
      const pM = tPt((t0 + t1) / 2, 0.3, 0.3);
      s.box(CONC, pM[0], -pM[1], 3.5, len2D / segs + 0.3, max(-3.5, pM[2] - 10.5), pM[2]);
      // Side handrail posts along the climbing staircase
      const h0 = tPt(t0, 2.35, 0.35), h1 = tPt(t0, 2.35, 1.45);
      s.bar(STEEL, at(...h0), at(...h1), 0.08);
    }
    s.bar(STEEL, at(...tPt(0, 2.35, 1.45)), at(...tPt(1, 2.35, 1.45)), 0.1);
    s.bar(STEEL, at(...tPt(0, -1.65, 1.45)), at(...tPt(1, -1.65, 1.45)), 0.1);

    // 3. Panoramic Funicular Cabin climbing mid-slope (t = 0.44, horizontal floor + wedged silver under-chassis + glass cabin!)
    const tc = 0.44;
    const cP = tPt(tc, 0.0, 0.55);
    // Horizontal cabin base + brushed-steel lower body + panoramic glass upper box
    s.box(STEEL_DARK, cP[0], -cP[1], 2.5, 4.4, cP[2] - 0.6, cP[2] + 0.5);
    s.box(CABIN_SILVER, cP[0], -cP[1], 2.45, 4.3, cP[2] + 0.5, cP[2] + 1.85);
    s.box(GLASS, cP[0], -cP[1], 2.4, 4.2, cP[2] + 1.85, cP[2] + 3.45);
    s.box(CABIN_SILVER, cP[0], -cP[1], 2.5, 4.35, cP[2] + 3.45, cP[2] + 3.7);

    // 4. Upper Station & Cantilevered Mirador del Río de la Pila (verified from funicular_2.jpg!)
    // Tall beige ashlar stone retaining wall tower anchoring deep into the cliff + cantilevered concrete viewing deck!
    const ut = top.y; // +28.65 m
    s.box(STONE, top.e - 1.8, -(top.n + 0.8), 11.0, 8.2, ut - 14.5, ut);
    // Cantilevered concrete panoramic lookout balcony projecting south over the bay
    s.box(CONC, top.e - 1.5, -(top.n - 0.4), 12.2, 9.6, ut - 0.55, ut + 0.1);
    // Dark-charcoal steel-and-glass upper station shelter box (funicular_2.jpg!)
    s.box(STEEL_DARK, top.e - 1.8, -(top.n + 0.4), 6.2, 5.2, ut + 0.1, ut + 3.35);
    s.box(GLASS, top.e - 1.8, -(top.n + 0.4), 6.35, 4.2, ut + 0.5, ut + 3.0);
    s.box(GLASS, top.e - 1.8, -(top.n + 0.4), 5.2, 5.35, ut + 0.5, ut + 3.0);
    // Cantilevered glass roof canopy held on dark charcoal steel rafters over the upper shelter
    for (const rx of [-4.4, -2.2, 0, 2.2]) {
      s.bar(STEEL_DARK, at(top.e + rx - 0.8, top.n - 2.6, ut + 3.45), at(top.e + rx - 0.8, top.n + 3.6, ut + 3.85), 0.16);
    }
    s.box(CANOPY, top.e - 1.8, -(top.n + 0.5), 7.6, 6.4, ut + 3.7, ut + 3.88);

    // Panoramic slatted silver steel railings wrapping the cantilevered Mirador balcony
    const balc = [
      [top.e - 7.5, top.n - 5.1], [top.e + 4.5, top.n - 5.1],
      [top.e + 4.5, top.n + 4.3], [top.e - 7.5, top.n + 4.3],
    ];
    walls(STEEL, balc, ut + 0.95, ut + 1.15);
    balc.forEach((p, i) => {
      const q = balc[(i + 1) % balc.length], d = hypot(q[0] - p[0], q[1] - p[1]);
      const nP = max(2, floor(d / 1.4));
      for (let k = 0; k <= nP; k++) {
        const px2 = mix(p[0], q[0], k / nP), py2 = mix(p[1], q[1], k / nP);
        s.bar(STEEL, at(px2, py2, ut + 0.1), at(px2, py2, ut + 1.15), 0.08);
      }
    });
  },

  // 13. Mirador de los Jardines de Piquío (El Sardinero headland, n13820158927, open: true)
  // Verified from File:20260809 Jardines de Piquío en Santander, España 1.jpg, 2.jpg,
  // File:20261006 Jardines de Piquío en Santander, España 1.jpg & File:Monumento a la Mesa Zodiacal.jpg:
  // Terraced 1925 stone cliffside headland lookout between Primera & Segunda Playa del Sardinero:
  // rusticated stone cliff retaining seawall, pale blue-white stone-paved promenade deck with terracotta brick
  // border bands, iconic continuous white tubular railings, classical white colonnaded pergola pavilion,
  // circular carved gray-stone Mesa Zodiacal at the promontory tip, and the Tierra Paralela stone globe monument!
  mirador_jardines_de_piquio() {
    const pq = MAP.mirador_jardines_de_piquio;
    const prom = pq.promontory.map(([e, n]) => [e, n]);
    const SEAWALL = "stone #a9a192";
    const PAVING = "concrete #dce3e8";
    const BRICK_TRIM = "brick #b46a4d";
    const WHITE = "paint #f4f5f6";
    const MARBLE = "stone #d2d4d6";
    const ZODIAC = "ashlar #9ea4aa";
    const GLOBE = "stone #d8cdb6";
    const GRASS = "paint #4b7d3c";

    const yDeck = 0.65; // > 0.3m so standing() keeps deck crisp and flat while seawall bottom sinks to cliff base!
    const yWallBot = -13.0;

    // 1. Stone cliffside retaining seawall plunging cleanly down into the coastal bluff + pale stone paved terrace deck
    prism(SEAWALL, prom, yWallBot, yDeck, { roof: PAVING });
    // Warm terracotta brick promenade rim curb along the headland edge + inlaid walkway bands (piquio_2.jpg & piquio_3.jpg!)
    walls(BRICK_TRIM, prom, yDeck - 0.15, yDeck + 0.16, { offset: 0.04 });
    // Geometric terracotta-brick paving border bands framing Tierra Paralela and leading to Mesa Zodiacal
    const tp0 = pq.tierraParalela, mz0 = pq.mesaZodiacal;
    orientedBox(BRICK_TRIM, (tp0.e + mz0.e) / 2, (tp0.n + mz0.n) / 2, atan2(mz0.n - tp0.n, mz0.e - tp0.e), hypot(mz0.e - tp0.e, mz0.n - tp0.n) - 3.5, 0.55, yDeck, yDeck + 0.05);
    orientedBox(BRICK_TRIM, tp0.e - 6.5, tp0.n + 0.5, (-8 * PI) / 180, 12.5, 0.55, yDeck, yDeck + 0.05);
    orientedBox(BRICK_TRIM, tp0.e + 4.5, tp0.n - 7.5, (-45 * PI) / 180, 11.5, 0.55, yDeck, yDeck + 0.05);

    // 2. Iconic continuous bright-white tubular iron railings around the coastal headland cliff perimeter (piquio_1.jpg!)
    const o = ccw(clean(prom));
    o.forEach((p, i) => {
      const q = o[(i + 1) % o.length];
      // Leave west garden entrance side open so visitors walk cleanly onto the promontory!
      if (p[0] < -17 && q[0] < -17) return;
      const len = hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 0.4) return;
      s.bar(WHITE, at(p[0], p[1], yDeck + 1.05), at(q[0], q[1], yDeck + 1.05), 0.1);
      s.bar(WHITE, at(p[0], p[1], yDeck + 0.55), at(q[0], q[1], yDeck + 0.55), 0.06);
      const nPosts = max(1, floor(len / 2.2));
      for (let k = 0; k <= nPosts; k++) {
        const px = mix(p[0], q[0], k / nPosts), py = mix(p[1], q[1], k / nPosts);
        s.bar(WHITE, at(px, py, yDeck), at(px, py, yDeck + 1.08), 0.09);
      }
    });

    // 3. Classical white colonnaded coastal pergola pavilion along the north flank (visible in piquio_1.jpg!)
    const pAng = (-12 * PI) / 180;
    const pCa = cos(pAng), pSa = sin(pAng);
    const pCx = -7.5, pCy = 9.2;
    const pPt = (u, v) => [pCx + u * pCa - v * pSa, pCy + u * pSa + v * pCa];
    const pLen = 17.5, pWid = 4.6, yPerg = yDeck + 3.35;
    for (const u of [-8.2, -4.1, 0, 4.1, 8.2]) {
      for (const v of [-2.1, 2.1]) {
        const [cx2, cy2] = pPt(u, v);
        orientedBox(WHITE, cx2, cy2, pAng, 0.42, 0.42, yDeck, yPerg);
      }
      // Transverse pergola rafters
      s.bar(WHITE, at(...pPt(u, -2.65), yPerg + 0.15), at(...pPt(u, 2.65), yPerg + 0.15), 0.22, 0.28);
    }
    // Longitudinal pergola beams & secondary lattice slats
    for (const v of [-2.1, 2.1]) s.bar(WHITE, at(...pPt(-8.8, v), yPerg - 0.05), at(...pPt(8.8, v), yPerg - 0.05), 0.28, 0.34);
    for (let u = -8.0; u <= 8.0; u += 1.35) s.bar(WHITE, at(...pPt(u, -2.4), yPerg + 0.34), at(...pPt(u, 2.4), yPerg + 0.34), 0.1, 0.14);

    // 4. Monumento a la Mesa Zodiacal at the eastern headland tip (exact OSM node n13820158927, piquio_mesa.jpg!)
    const mz = pq.mesaZodiacal;
    // Red-brick circular lookout paving apron
    turned(BRICK_TRIM, mz.e, mz.n, [[yDeck, 4.4], [yDeck + 0.08, 4.4]], 24);
    // Circular stepped gray-stone pedestal + carved zodiac disc table (r = 1.48 m)
    turned(MARBLE, mz.e, mz.n, [[yDeck + 0.08, 1.38], [yDeck + 0.32, 1.32], [yDeck + 0.46, 1.08], [yDeck + 0.85, 0.96]], 24);
    turned(ZODIAC, mz.e, mz.n, [[yDeck + 0.85, 1.48], [yDeck + 1.24, 1.48]], 24);
    // Low circular protective railing around Mesa Zodiacal
    const rRail = 1.95;
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * 2 * PI, a1 = ((i + 1) / 16) * 2 * PI;
      const p0 = [mz.e + rRail * cos(a0), mz.n + rRail * sin(a0)];
      const p1 = [mz.e + rRail * cos(a1), mz.n + rRail * sin(a1)];
      s.bar(MARBLE, at(...p0, yDeck + 0.88), at(...p1, yDeck + 0.88), 0.06);
      if (i % 2 === 0) s.bar(MARBLE, at(...p0, yDeck + 0.08), at(...p0, yDeck + 0.9), 0.06);
    }

    // 5. Monumento a la Tierra Paralela in the central plaza (exact OSM node n803964491, piquio_2.jpg!)
    const tp = pq.tierraParalela;
    // Scalloped white-bordered circular grass planter + stone base + Earth globe!
    turned(WHITE, tp.e, tp.n, [[yDeck, 3.2], [yDeck + 0.22, 3.2]], 24);
    turned(GRASS, tp.e, tp.n, [[yDeck + 0.22, 2.95], [yDeck + 0.28, 2.95]], 24);
    turned(MARBLE, tp.e, tp.n, [[yDeck + 0.28, 1.35], [yDeck + 0.55, 1.15], [yDeck + 0.85, 0.65]], 20);
    // Sculpted sandstone Earth sphere (r = 0.72 m)
    const gCy = yDeck + 1.52;
    const sphereRings = [];
    for (let k = 0; k <= 8; k++) {
      const phi = -PI / 2 + (k / 8) * PI;
      sphereRings.push([gCy + 0.72 * sin(phi), max(0.03, 0.72 * cos(phi))]);
    }
    turned(GLOBE, tp.e, tp.n, sphereRings, 16);
  },
};

if (!draw[which]) {
  console.error(`Unknown campus landmark: ${which}\nAvailable: ${Object.keys(draw).join(", ")}`);
  process.exit(1);
}
draw[which]();
writeFileSync(file, glb(s));
let tris = 0, lowY = Infinity, highY = -Infinity, maxR = 0;
for (const p of s.sets.values()) {
  tris += p.length / 9;
  for (let i = 0; i < p.length; i += 3) {
    lowY = min(lowY, p[i + 1]);
    highY = max(highY, p[i + 1]);
    maxR = max(maxR, abs(p[i]), abs(p[i + 2]));
  }
}
console.log(`${which}: ${tris} tris, y=[${lowY.toFixed(1)}, ${highY.toFixed(1)}]m, reach=${maxR.toFixed(1)}m, at=${MAP[which].center.join(", ")}`);
