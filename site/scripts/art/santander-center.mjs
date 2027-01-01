// 16 photo-verified architectural 3D models for Santander's Bayfront, Plaza Porticada,
// Jardines de Pereda, Casco Histórico & Calle del Rubio (.glb):
//   node site/scripts/art/santander-center.mjs <name> <out.glb>
//   node site/scripts/art/santander-center.mjs --all <outDir>
// Footprints extracted from OpenStreetMap (santander-center.json).
// Proportions, rooflines, arcades, towers & materials visually verified against Wikimedia Commons photos.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, abs, max, min, hypot, floor, ceil } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-center.json", import.meta.url), "utf8"));

let s = shape();
const at = (e, n, y) => [e, y, -n];

const area = (p) => p.reduce((t, [x, y], i) => {
  const [a, b] = p[(i + 1) % p.length];
  return t + x * b - a * y;
}, 0) / 2;
const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);

// Remove consecutive near-duplicate vertices to keep ShapeUtils triangulation rock-solid
const cleanPoly = (pts, eps = 0.05) => {
  const out = [];
  for (const q of pts) {
    const prev = out.at(-1);
    if (!prev || hypot(q[0] - prev[0], q[1] - prev[1]) > eps) out.push(q);
  }
  if (out.length > 2 && hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) <= eps) out.pop();
  return out;
};

const lid = (m, out, holes, y) => {
  const o = ccw(cleanPoly(out));
  if (o.length < 3 || abs(area(o)) < 0.05) return;
  const v = (p) => p.map(([a, b]) => new Vector2(a, b));
  const h = holes.map((q) => [...ccw(cleanPoly(q))].reverse()).filter((q) => q.length >= 3);
  const all = [...o, ...h.flat()];
  for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) {
    const p = f.map((i) => all[i]);
    const tri = area(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

const walls = (m, out, y0, y1) => {
  const o = ccw(cleanPoly(out));
  if (o.length < 3) return;
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  });
};

// Outset band along every edge (prevents Z-fighting on string courses, cornices & friezes!)
const outsetBand = (m, out, y0, y1, offset = 0.14, { minEdge = 0.4, capTop = true } = {}) => {
  const o = ccw(cleanPoly(out));
  if (o.length < 3) return;
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) return;
    const nx = (dy / len) * offset, ny = (-dx / len) * offset;
    const pOut = [p[0] + nx, p[1] + ny], qOut = [q[0] + nx, q[1] + ny];
    s.quad(m, at(...pOut, y0), at(...qOut, y0), at(...qOut, y1), at(...pOut, y1));
    if (capTop) {
      s.quad(m, at(...pOut, y1), at(...qOut, y1), at(...q, y1), at(...p, y1));
      s.quad(m, at(...p, y0), at(...q, y0), at(...qOut, y0), at(...pOut, y0));
    }
  });
};

const prism = (m, out, y0, y1, { roof = m } = {}) => {
  walls(m, out, y0, y1);
  lid(roof, out, [], y1);
};

const turned = (m, e, n, list, sides = 16, { turn = 0, cap = true, base = true } = {}) =>
  s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02);
    return at(e + q * cos(a), n + q * sin(a), y);
  })), { cap, base });

const shrink = (pts, f) => {
  const o = cleanPoly(pts);
  const cx = o.reduce((t, p) => t + p[0], 0) / o.length;
  const cy = o.reduce((t, p) => t + p[1], 0) / o.length;
  return o.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
};

// Check convexity so hipRoof never folds on concave footprints
const isMostlyConvex = (pts) => {
  const o = ccw(cleanPoly(pts));
  if (o.length < 3 || o.length > 14) return false;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length], c = o[(i + 2) % o.length];
    const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (z < -0.5) return false;
  }
  return true;
};

const hipRoof = (m, out, y0, y1, inset = 0.58) => {
  const o = ccw(cleanPoly(out));
  if (o.length < 3) return;
  const top = shrink(o, inset);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    s.quad(m, at(...p, y0), at(...q, y0), at(...top[(i + 1) % top.length], y1), at(...top[i], y1));
  });
  lid(m, top, [], y1);
};

// Local (u, v) frame aligned to street angle (deg)
const frame = (deg, ox = 0, oy = 0) => {
  const rad = (deg * PI) / 180, ca = cos(rad), sa = sin(rad);
  const xy = (u, v) => [ox + u * ca - v * sa, oy + u * sa + v * ca];
  const P = (u, v, y) => at(ox + u * ca - v * sa, oy + u * sa + v * ca, y);
  const rectUV = (u0, u1, v0, v1) => [xy(u0, v0), xy(u1, v0), xy(u1, v1), xy(u0, v1)];
  const box = (m, u0, u1, v0, v1, y0, y1, { roof = m } = {}) => prism(m, rectUV(u0, u1, v0, v1), y0, y1, { roof });
  // Pitched hipped/mansard roof box in UV frame
  const hipBox = (m, u0, u1, v0, v1, y0, y1, du = 2.0, dv = 2.0, { cap = m } = {}) => {
    const iu = min(du, (u1 - u0) * 0.44), iv = min(dv, (v1 - v0) * 0.44);
    const bot = rectUV(u0, u1, v0, v1);
    const top = rectUV(u0 + iu, u1 - iu, v0 + iv, v1 - iv);
    bot.forEach((p, i) => {
      const q = bot[(i + 1) % 4];
      s.quad(m, at(...p, y0), at(...q, y0), at(...top[(i + 1) % 4], y1), at(...top[i], y1));
    });
    lid(cap, top, [], y1);
  };
  // Gabled roof box (ridge along u if alongU=true, else along v)
  const gableBox = (wallMat, roofMat, u0, u1, v0, v1, y0, y1, rise, { alongU = true, overhang = 0.25 } = {}) => {
    box(wallMat, u0, u1, v0, v1, y0, y1, { roof: wallMat });
    if (alongU) {
      const vm = (v0 + v1) / 2, eu0 = u0 - overhang, eu1 = u1 + overhang, ev0 = v0 - overhang, ev1 = v1 + overhang;
      s.quad(roofMat, P(eu0, ev0, y1), P(eu1, ev0, y1), P(eu1, vm, y1 + rise), P(eu0, vm, y1 + rise));
      s.quad(roofMat, P(eu1, ev1, y1), P(eu0, ev1, y1), P(eu0, vm, y1 + rise), P(eu1, vm, y1 + rise));
      s.tri(wallMat, P(u0, v1, y1), P(u0, v0, y1), P(u0, vm, y1 + rise));
      s.tri(wallMat, P(u1, v0, y1), P(u1, v1, y1), P(u1, vm, y1 + rise));
    } else {
      const um = (u0 + u1) / 2, eu0 = u0 - overhang, eu1 = u1 + overhang, ev0 = v0 - overhang, ev1 = v1 + overhang;
      s.quad(roofMat, P(eu0, ev1, y1), P(eu0, ev0, y1), P(um, ev0, y1 + rise), P(um, ev1, y1 + rise));
      s.quad(roofMat, P(eu1, ev0, y1), P(eu1, ev1, y1), P(um, ev1, y1 + rise), P(um, ev0, y1 + rise));
      s.tri(wallMat, P(u0, v0, y1), P(u1, v0, y1), P(um, v0, y1 + rise));
      s.tri(wallMat, P(u1, v1, y1), P(u0, v1, y1), P(um, v1, y1 + rise));
    }
  };
  // Herrerian stone obelisk spire / pinnacle (chapitel) with sphere base & ball finial
  const obelisk = (stoneMat, trimMat, u, v, y0, h = 4.2, baseW = 0.9) => {
    const [x, y] = xy(u, v);
    const r = baseW / 2;
    turned(trimMat, x, y, [[y0, r * 1.15], [y0 + 0.55, r * 1.15]], 4, { turn: rad + PI / 4 });
    turned(stoneMat, x, y, [[y0 + 0.55, r * 0.72], [y0 + h - 0.55, 0.16]], 4, { turn: rad + PI / 4 });
    turned(trimMat, x, y, [[y0 + h - 0.55, 0.24], [y0 + h - 0.2, 0.30], [y0 + h, 0.08]], 8, { turn: rad });
  };
  // Pedimented roof dormer facing -v (dirV=-1), +v (dirV=1), -u, or +u
  const dormer = (stoneMat, roofMat, glassMat, u, v, y0, w = 2.4, h = 2.0, d = 2.2, face = "-v") => {
    const hw = w / 2, hd = d / 2;
    if (face === "-v" || face === "+v") {
      const sgn = face === "+v" ? 1 : -1;
      gableBox(stoneMat, roofMat, u - hw, u + hw, v - hd, v + hd, y0, y0 + h, 0.95, { alongU: false, overhang: 0.12 });
      const vf = v + sgn * (hd + 0.07);
      const a = P(u - hw * 0.62, vf, y0 + 0.35), b = P(u + hw * 0.62, vf, y0 + 0.35);
      const c = P(u + hw * 0.62, vf, y0 + h - 0.25), dd = P(u - hw * 0.62, vf, y0 + h - 0.25);
      if (sgn < 0) s.quad(glassMat, a, b, c, dd); else s.quad(glassMat, b, a, dd, c);
    } else {
      const sgn = face === "+u" ? 1 : -1;
      gableBox(stoneMat, roofMat, u - hd, u + hd, v - hw, v + hw, y0, y0 + h, 0.95, { alongU: true, overhang: 0.12 });
      const uf = u + sgn * (hd + 0.07);
      const a = P(uf, v - hw * 0.62, y0 + 0.35), b = P(uf, v + hw * 0.62, y0 + 0.35);
      const c = P(uf, v + hw * 0.62, y0 + h - 0.25), dd = P(uf, v - hw * 0.62, y0 + h - 0.25);
      if (sgn > 0) s.quad(glassMat, a, b, c, dd); else s.quad(glassMat, b, a, dd, c);
    }
  };
  // Open semicircular stone arcade (real 3D piers + arch spandrels + open passages underneath!)
  // Runs along a straight segment from (uA, vA) to (uB, vB), with thickness `depth` inward along (inU, inV)
  const arcade = (stoneMat, trimMat, uA, vA, uB, vB, inU, inV, ySkirt, yTop, bays, { depth = 0.95, pierW = 0.85, archSpring = 2.85, archRise = 1.15 } = {}) => {
    let du = uB - uA, dv = vB - vA;
    // Ensure (tu, tv) x (inU, inV) > 0 so front spandrel normals always point OUTWARD and arch soffits face DOWN
    if (du * inV - dv * inU < 0) { [uA, uB] = [uB, uA]; [vA, vB] = [vB, vA]; du = -du; dv = -dv; }
    const L = hypot(du, dv);
    const tu = du / L, tv = dv / L;
    const bayLen = L / bays;
    const segs = 6;
    const putWall = (p0, p1, ya, yb) => {
      const q0 = [p0[0] + inU * depth, p0[1] + inV * depth];
      const q1 = [p1[0] + inU * depth, p1[1] + inV * depth];
      s.quad(stoneMat, P(...p0, ya), P(...p1, ya), P(...p1, yb), P(...p0, yb));
      s.quad(stoneMat, P(...q1, ya), P(...q0, ya), P(...q0, yb), P(...q1, yb));
    };
    // Stone piers down to ySkirt
    for (let i = 0; i <= bays; i++) {
      const s0 = max(0, i * bayLen - pierW / 2), s1 = min(L, i * bayLen + pierW / 2);
      const p0 = [uA + tu * s0, vA + tv * s0], p1 = [uA + tu * s1, vA + tv * s1];
      const q0 = [p0[0] + inU * depth, p0[1] + inV * depth], q1 = [p1[0] + inU * depth, p1[1] + inV * depth];
      prism(stoneMat, [xy(...p0), xy(...p1), xy(...q1), xy(...q0)], ySkirt, yTop, { roof: trimMat });
      // Pier capital moulding
      prism(trimMat, [xy(p0[0] - tu * 0.08 - inU * 0.08, p0[1] - tv * 0.08 - inV * 0.08),
                      xy(p1[0] + tu * 0.08 - inU * 0.08, p1[1] + tv * 0.08 - inV * 0.08),
                      xy(q1[0] + tu * 0.08 + inU * 0.08, q1[1] + tv * 0.08 + inV * 0.08),
                      xy(q0[0] - tu * 0.08 + inU * 0.08, q0[1] - tv * 0.08 + inV * 0.08)],
            archSpring - 0.25, archSpring + 0.12, { roof: trimMat });
    }
    // Semicircular arch spandrels & soffits over every bay
    for (let i = 0; i < bays; i++) {
      const aStart = i * bayLen + pierW / 2, aEnd = (i + 1) * bayLen - pierW / 2;
      const mid = (aStart + aEnd) / 2, radA = (aEnd - aStart) / 2;
      for (let k = 0; k < segs; k++) {
        const t0 = PI - (k / segs) * PI, t1 = PI - ((k + 1) / segs) * PI;
        const s0 = mid + radA * cos(t0), s1 = mid + radA * cos(t1);
        const yA0 = archSpring + archRise * sin(t0), yA1 = archSpring + archRise * sin(t1);
        const p0 = [uA + tu * s0, vA + tv * s0], p1 = [uA + tu * s1, vA + tv * s1];
        const q0 = [p0[0] + inU * depth, p0[1] + inV * depth], q1 = [p1[0] + inU * depth, p1[1] + inV * depth];
        // Front spandrel, back spandrel, and underside arch intrados
        s.quad(stoneMat, P(...p0, yA0), P(...p1, yA1), P(...p1, yTop), P(...p0, yTop));
        s.quad(stoneMat, P(...q1, yA1), P(...q0, yA0), P(...q0, yTop), P(...q1, yTop));
        s.quad(trimMat, P(...p0, yA0), P(...q0, yA0), P(...q1, yA1), P(...p1, yA1));
      }
    }
    // Top architrave lintel cap
    putWall([uA, vA], [uB, vB], yTop - 0.35, yTop);
  };

  return { rad, ca, sa, xy, P, rectUV, box, hipBox, gableBox, obelisk, dormer, arcade };
};

// Rhythmic windows with optional shutters & wrought-iron balconies (zero Z-fighting via normal offset)
const addWindows = (glassMat, out, rows, {
  spacing = 3.4, width = 1.4, minEdge = 4.5, offset = 0.09,
  shutterMat = null, balconyMat = null, trimMat = null
} = {}) => {
  const o = ccw(cleanPoly(out));
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < minEdge) return;
    const ux = dx / len, uy = dy / len;
    const nx = uy, ny = -ux;
    const count = max(1, floor((len - 1.5) / spacing)), step = (len - 1.5) / count;
    for (let k = 0; k < count; k++) {
      const c = 0.75 + (k + 0.5) * step;
      const w0 = [p[0] + ux * (c - width / 2) + nx * offset, p[1] + uy * (c - width / 2) + ny * offset];
      const w1 = [p[0] + ux * (c + width / 2) + nx * offset, p[1] + uy * (c + width / 2) + ny * offset];
      for (const [y0, y1] of rows) {
        if (shutterMat) {
          const sw = width + 0.44;
          const s0 = [p[0] + ux * (c - sw / 2) + nx * (offset * 0.55), p[1] + uy * (c - sw / 2) + ny * (offset * 0.55)];
          const s1 = [p[0] + ux * (c + sw / 2) + nx * (offset * 0.55), p[1] + uy * (c + sw / 2) + ny * (offset * 0.55)];
          s.quad(shutterMat, at(...s0, y0), at(...s1, y0), at(...s1, y1), at(...s0, y1));
        }
        s.quad(glassMat, at(...w0, y0), at(...w1, y0), at(...w1, y1), at(...w0, y1));
        if (trimMat) {
          const tw = width + 0.36;
          const t0 = [p[0] + ux * (c - tw / 2) + nx * (offset + 0.08), p[1] + uy * (c - tw / 2) + ny * (offset + 0.08)];
          const t1 = [p[0] + ux * (c + tw / 2) + nx * (offset + 0.08), p[1] + uy * (c + tw / 2) + ny * (offset + 0.08)];
          s.quad(trimMat, at(...t0, y1 + 0.04), at(...t1, y1 + 0.04), at(...t1, y1 + 0.24), at(...t0, y1 + 0.24));
        }
        if (balconyMat) {
          const bw = width + 0.42;
          const b0 = [p[0] + ux * (c - bw / 2) + nx * (offset + 0.22), p[1] + uy * (c - bw / 2) + ny * (offset + 0.22)];
          const b1 = [p[0] + ux * (c + bw / 2) + nx * (offset + 0.22), p[1] + uy * (c + bw / 2) + ny * (offset + 0.22)];
          s.quad(balconyMat, at(...b0, y0 - 0.06), at(...b1, y0 - 0.06), at(...b1, y0 + 0.72), at(...b0, y0 + 0.72));
        }
      }
    }
  });
};

// Shared Herrerian palette for the 4 Plaza Porticada (Plaza de Velarde) colonnaded buildings
// Verified against File:Santander.Plaza.Porticada.jpg, File:Santander - Plaza Porticada o de Pedro Velarde.jpg,
// File:Santander - Plaza Porticada, antigua sede de Caja Cantabria 1.jpg & File:Delegación de Hacienda en Cantabria.jpg
const PORTICADA = {
  STONE: "ashlar #dcd8ce",
  PLINTH: "stone #ccc6b9",
  TRIM: "stone #eae6dc",
  SLATE: "slate #3f464f",
  GLASS: "glass #3a4a56",
  SHUTTER: "paint #4b392e",
  IRON: "metal #2c3035",
  DARK: "paint #333538",
};

const draw = {
  // 1. Plaza Porticada Norte — Antigua Sede Caja Cantabria (w712459980)
  // Photo-verified: pale limestone Herrerian centerpiece with open semicircular ground-floor colonnade,
  // central twin fluted columns & neoclassical attic pediment (no flags/coats of arms),
  // 3 shuttered French-balcony floors, steep dark-slate roof with dormers, obelisk spires & stepped rear block.
  plaza_porticada_norte() {
    const m = MAP.plaza_porticada_norte;
    const { STONE, PLINTH, TRIM, SLATE, GLASS, SHUTTER, IRON } = PORTICADA;
    const F = frame(6.0);
    const y0 = m.skirt; // -3.0 m for north slope

    // Rear tall stepped pale-limestone wings (p3, p4, p5) + low service court (p1, p2)
    for (let i = 1; i < m.parts.length; i++) {
      const p = m.parts[i];
      const top = p.top;
      prism(PLINTH, p.pts, y0, min(4.2, top), { roof: STONE });
      if (top > 4.2) {
        prism(STONE, p.pts, 4.2, top, { roof: SLATE });
        outsetBand(TRIM, p.pts, top - 0.5, top + 0.3, 0.16);
        if (top >= 17) {
          addWindows(GLASS, p.pts, [[5.8, 8.2], [9.6, 12.0], [13.4, 15.8], ...(top >= 23 ? [[17.6, 20.0], [21.0, 23.2]] : [])],
            { spacing: 3.4, width: 1.35, minEdge: 5.0, shutterMat: SHUTTER });
          if (top >= 23) F.hipBox(SLATE, -20.0, 16.8, -1.0, 18.0, top, top + 2.6, 3.0, 3.0);
        }
      }
    }

    // Front Plaza Porticada monumental colonnaded wing (p0: u=[-27.8..25.1], v=[-17.5..-8.4], eaves=17.4 m)
    // Open ground-floor stone arcade along the entire south plaza face (v=-17.5), recessed inner wall at v=-14.0!
    F.box(PLINTH, -27.4, 24.8, -14.0, -8.4, y0, 4.8, { roof: STONE });
    addWindows(GLASS, F.rectUV(-27.4, 24.8, -14.0, -8.4), [[1.0, 3.8]], { spacing: 4.0, width: 1.8, minEdge: 6.0 });
    // Real open semicircular arcade across the 52.2 m south plaza front (11 wide Herrerian arches!)
    F.arcade(STONE, TRIM, -27.4, -17.5, 24.8, -17.5, 0, 1, y0, 4.8, 11, { depth: 1.1, pierW: 0.95, archSpring: 2.9, archRise: 1.25 });
    // Ceiling soffit of the open colonnade gallery
    F.box(TRIM, -27.4, 24.8, -17.5, -13.9, 4.5, 4.9, { roof: STONE });
    // Upper 3 stories above the colonnade (4.8..17.4 m)
    const frontPoly = F.rectUV(-27.4, 24.8, -17.5, -8.4);
    prism(STONE, frontPoly, 4.8, 17.4, { roof: SLATE });
    outsetBand(TRIM, frontPoly, 4.65, 5.15, 0.22);
    outsetBand(TRIM, frontPoly, 16.75, 17.55, 0.32);
    addWindows(GLASS, frontPoly, [[5.7, 8.3], [9.5, 12.1], [13.3, 15.8]],
      { spacing: 3.6, width: 1.45, minEdge: 5.0, shutterMat: SHUTTER, balconyMat: IRON, trimMat: TRIM });

    // Central monumental entrance bay (u ≈ -1.3): rusticated stone piers, twin fluted white columns, arched balcony & pediment attic
    const uc = -1.3;
    for (const du of [-2.8, 2.8]) {
      const [cx, cy] = F.xy(uc + du, -17.85);
      turned(TRIM, cx, cy, [[y0, 0.62], [0.5, 0.62], [0.6, 0.48], [5.1, 0.44], [5.4, 0.60]], 12);
    }
    F.box(TRIM, uc - 3.6, uc + 3.6, -17.85, -16.8, 4.8, 17.6, { roof: TRIM });
    F.box(STONE, uc - 3.1, uc + 3.1, -17.95, -17.1, 17.5, 20.8, { roof: TRIM });
    F.gableBox(TRIM, TRIM, uc - 3.3, uc + 3.3, -18.0, -17.0, 20.5, 20.8, 1.35, { alongU: false, overhang: 0.1 });

    // Steep charcoal-slate pitched roof + 6 pedimented stone dormers + Herrerian corner/bay obelisk pinnacles!
    F.hipBox(SLATE, -27.2, 24.6, -17.3, -8.6, 17.4, 20.8, 2.4, 2.4);
    for (const ud of [-20.5, -13.5, -7.2, 4.6, 10.9, 17.8]) {
      F.dormer(TRIM, SLATE, GLASS, ud, -16.2, 17.4, 2.3, 1.85, 2.1, "-v");
    }
    for (const uo of [-27.0, -16.8, -5.0, 2.4, 14.2, 24.4]) {
      F.obelisk(STONE, TRIM, uo, -17.3, 17.5, 4.3, 0.88);
    }
  },

  // 2. Delegación de Hacienda en Santander — Plaza Porticada Este (w705232935)
  // Photo-verified (File:Delegación de Hacienda en Cantabria.jpg, File:Santander - Delegación de Hacienda.jpg):
  // Monumental 7-bay Calle Calvo Sotelo south facade (p4: u=[-18.5..14.9], v=[-28.2..-5.9]) +
  // continuous East colonnaded wing of Plaza Porticada (p5/p3: u=[-1.5..14.8], v=[-6.0..28.9]),
  // rusticated corner quoins, 3 shuttered balcony stories, steep dark slate roof, dormers & tall corner obelisks!
  delegacion_hacienda() {
    const m = MAP.delegacion_hacienda;
    const { STONE, PLINTH, TRIM, SLATE, GLASS, SHUTTER, IRON } = PORTICADA;
    const F = frame(6.0);
    const y0 = m.skirt; // -1.5 m

    // Low service court (p1) & mid-block wings (p0, p2) on exact OSM footprints
    for (const idx of [0, 1, 2]) {
      const p = m.parts[idx];
      const top = p.top;
      prism(PLINTH, p.pts, y0, min(4.6, top), { roof: STONE });
      if (top > 4.6) {
        prism(STONE, p.pts, 4.6, top, { roof: SLATE });
        outsetBand(TRIM, p.pts, top - 0.45, top + 0.25, 0.16);
      }
    }

    // Long East colonnaded wing framing Plaza Porticada (u=[-1.5..14.8], v=[-6.0..28.8], matching p5+p3 exact edges!)
    // Open semicircular stone arcade along the Plaza Porticada west front (u = -1.5), recessed inner wall at u = +1.8!
    F.box(PLINTH, 1.8, 14.8, -6.0, 28.6, y0, 4.8, { roof: STONE });
    F.arcade(STONE, TRIM, -1.5, -5.8, -1.5, 28.5, 1, 0, y0, 4.8, 8, { depth: 1.05, pierW: 0.9, archSpring: 2.9, archRise: 1.2 });
    F.box(TRIM, -1.5, 2.0, -6.0, 28.6, 4.5, 4.9, { roof: STONE });
    const eastWing = F.rectUV(-1.5, 14.8, -6.0, 28.6);
    prism(STONE, eastWing, 4.8, 17.2, { roof: SLATE });
    outsetBand(TRIM, eastWing, 4.65, 5.15, 0.22);
    outsetBand(TRIM, eastWing, 16.6, 17.4, 0.30);
    addWindows(GLASS, eastWing, [[5.7, 8.3], [9.5, 12.1], [13.3, 15.8]],
      { spacing: 3.8, width: 1.45, minEdge: 5.5, shutterMat: SHUTTER, balconyMat: IRON, trimMat: TRIM });
    // Steep slate roof & plaza-facing dormers strictly within p5/p3 footprint
    F.hipBox(SLATE, -1.3, 14.6, -5.8, 28.4, 17.2, 20.5, 2.4, 2.4);
    for (const vd of [1.0, 9.5, 18.0, 25.0]) F.dormer(TRIM, SLATE, GLASS, -0.2, vd, 17.2, 2.2, 1.8, 2.0, "-u");

    // Monumental South Gateway Pavilion (p4: u=[-18.4..14.8], v=[-28.2..-5.9]) — 7-bay Calvo Sotelo facade!
    // Open semicircular colonnade on its NORTH plaza-facing flank (v=-5.9, u=[-18.4..-1.5]) + rusticated south/west fronts!
    F.box(PLINTH, -18.4, 14.8, -28.2, -9.0, y0, 4.8, { roof: STONE });
    F.box(PLINTH, -1.5, 14.8, -9.0, -5.9, y0, 4.8, { roof: STONE });
    F.arcade(STONE, TRIM, -18.4, -5.9, -1.5, -5.9, 0, -1, y0, 4.8, 4, { depth: 1.05, pierW: 0.9, archSpring: 2.9, archRise: 1.2 });
    F.box(TRIM, -18.4, -1.5, -9.1, -5.9, 4.5, 4.9, { roof: STONE });

    const southPoly = F.rectUV(-18.4, 14.8, -28.2, -5.9);
    prism(STONE, southPoly, 4.8, 17.4, { roof: SLATE });
    outsetBand(TRIM, southPoly, 4.65, 5.15, 0.22);
    outsetBand(TRIM, southPoly, 16.75, 17.55, 0.34);
    // Ground floor tall rusticated grilled windows + 3 upper shuttered French balcony rows
    addWindows(GLASS, F.rectUV(-18.4, 14.8, -28.2, -9.0), [[1.0, 3.9]], { spacing: 4.2, width: 1.8, minEdge: 6.0, trimMat: TRIM });
    addWindows(GLASS, southPoly, [[5.7, 8.3], [9.5, 12.1], [13.3, 15.8]],
      { spacing: 4.1, width: 1.5, minEdge: 6.0, shutterMat: SHUTTER, balconyMat: IRON, trimMat: TRIM });

    // Rusticated corner stone quoin pilasters + central Calvo Sotelo balcony portico (u = -1.8, v = -28.2)
    for (const [qu, qv] of [[-18.3, -28.1], [14.7, -28.1], [-18.3, -6.0], [14.7, -6.0]]) {
      F.box(TRIM, qu - 0.6, qu + 0.6, qv - 0.6, qv + 0.6, y0, 17.5);
    }
    F.box(TRIM, -4.4, 0.8, -28.9, -28.0, 4.3, 5.3); // stone central portico balcony slab (no flags!)
    F.box(STONE, -4.4, -3.5, -28.8, -28.0, y0, 4.5);
    F.box(STONE, -0.1, 0.8, -28.8, -28.0, y0, 4.5);

    // Steep charcoal-slate roof + 3 pedimented south dormers + west gateway dormers + Herrerian obelisk spires!
    F.hipBox(SLATE, -18.2, 14.6, -28.0, -6.1, 17.4, 20.9, 2.5, 2.5);
    for (const ud of [-11.8, -1.8, 8.2]) F.dormer(TRIM, SLATE, GLASS, ud, -26.8, 17.4, 2.5, 1.95, 2.2, "-v");
    for (const vd of [-21.5, -13.0]) F.dormer(TRIM, SLATE, GLASS, -17.1, vd, 17.4, 2.3, 1.85, 2.0, "-u");
    for (const [uo, vo] of [[-18.0, -27.8], [14.4, -27.8], [-18.0, -6.3], [14.4, -6.3], [-1.2, 28.2], [14.4, 28.2]]) {
      F.obelisk(STONE, TRIM, uo, vo, 17.5, 4.4, 0.9);
    }
  },

  // 3. Delegación del Gobierno en Cantabria — Plaza Porticada Suroeste (w706118793)
  // Photo-verified (File:Santander - Plaza Porticada o de Pedro Velarde.jpg, left foreground block):
  // Symmetrical Herrerian twin of Delegación de Hacienda framing the SW gateway to Plaza Porticada,
  // with open north plaza colonnade, rusticated quoins, steep slate roof, dormers & corner obelisks!
  delegacion_gobierno() {
    const m = MAP.delegacion_gobierno;
    const { STONE, PLINTH, TRIM, SLATE, GLASS, SHUTTER, IRON } = PORTICADA;
    const F = frame(6.2);
    const y0 = m.skirt;

    // Main rectangular SW corner block (matches p17 u=[-17.0..16.4], v=[-14.6..7.8], top=17.4 m)
    const mainPoly = F.rectUV(-16.9, 16.3, -14.5, 7.7);
    // Recess ground floor along north plaza edge (v = 4.6..7.7) for open semicircular colonnade!
    F.box(PLINTH, -16.9, 16.3, -14.5, 4.8, y0, 4.8, { roof: STONE });
    F.arcade(STONE, TRIM, -16.8, 7.7, 16.2, 7.7, 0, -1, y0, 4.8, 7, { depth: 1.05, pierW: 0.9, archSpring: 2.9, archRise: 1.2 });
    F.box(TRIM, -16.9, 16.3, 4.6, 7.7, 4.5, 4.9, { roof: STONE });

    // Upper 3 Herrerian floors (4.8..17.4 m)
    prism(STONE, mainPoly, 4.8, 17.4, { roof: SLATE });
    outsetBand(TRIM, mainPoly, 4.65, 5.15, 0.22);
    outsetBand(TRIM, mainPoly, 16.75, 17.55, 0.34);
    addWindows(GLASS, F.rectUV(-16.9, 16.3, -14.5, 4.8), [[1.0, 3.9]], { spacing: 4.2, width: 1.75, minEdge: 6.0, trimMat: TRIM });
    addWindows(GLASS, mainPoly, [[5.7, 8.3], [9.5, 12.1], [13.3, 15.8]],
      { spacing: 4.0, width: 1.48, minEdge: 5.5, shutterMat: SHUTTER, balconyMat: IRON, trimMat: TRIM });

    // NW annex block (p16: u=[-10.1..-2.4], v=[7.6..16.4])
    const nwPoly = F.rectUV(-10.1, -2.4, 7.6, 16.3);
    prism(PLINTH, nwPoly, y0, 4.8, { roof: STONE });
    prism(STONE, nwPoly, 4.8, 17.2, { roof: SLATE });
    outsetBand(TRIM, nwPoly, 16.6, 17.35, 0.24);
    F.hipBox(SLATE, -9.9, -2.6, 7.8, 16.1, 17.2, 19.6, 1.6, 1.6);

    // Rusticated corner stone quoins on the 4 grand corners
    for (const [qu, qv] of [[-16.9, -14.5], [16.3, -14.5], [16.3, 7.7], [-16.9, 7.7]]) {
      F.box(TRIM, qu - 0.65, qu + 0.65, qv - 0.65, qv + 0.65, y0, 17.5);
    }

    // Steep charcoal-slate hipped roof + dormers + 4 tall corner Herrerian obelisk spires!
    F.hipBox(SLATE, -16.7, 16.1, -14.3, 7.5, 17.4, 20.9, 2.5, 2.5);
    for (const ud of [-10.0, -0.3, 9.4]) F.dormer(TRIM, SLATE, GLASS, ud, -13.2, 17.4, 2.4, 1.9, 2.2, "-v");
    for (const vd of [-8.2, 0.4]) F.dormer(TRIM, SLATE, GLASS, 15.0, vd, 17.4, 2.3, 1.85, 2.0, "+u");
    for (const [uo, vo] of [[-16.5, -14.1], [15.9, -14.1], [15.9, 7.3], [-16.5, 7.3]]) {
      F.obelisk(STONE, TRIM, uo, vo, 17.5, 4.4, 0.9);
    }
  },

  // 4. Delegación del Ministerio de Defensa — Plaza Porticada Oeste (w706118816)
  // Completes the unified West Herrerian colonnade of Plaza Porticada between Delegación del Gobierno & Caja Cantabria!
  delegacion_defensa() {
    const m = MAP.delegacion_defensa;
    const { STONE, PLINTH, TRIM, SLATE, GLASS, SHUTTER, IRON } = PORTICADA;
    const F = frame(6.0);
    const y0 = m.skirt;

    // Rear western wings (p1, p2, p3, p4, p5) on exact OSM footprints
    for (let i = 1; i < m.parts.length; i++) {
      const p = m.parts[i];
      const top = max(p.top, p.top >= 11 ? 14.5 : p.top);
      prism(PLINTH, p.pts, y0, min(4.6, top), { roof: STONE });
      if (top > 4.6) {
        prism(STONE, p.pts, 4.6, top, { roof: SLATE });
        outsetBand(TRIM, p.pts, top - 0.45, top + 0.3, 0.2);
        if (top >= 14) {
          addWindows(GLASS, p.pts, [[5.7, 8.3], [9.5, 12.1], [13.3, 15.8]],
            { spacing: 3.6, width: 1.4, minEdge: 5.5, shutterMat: SHUTTER, balconyMat: IRON });
        }
      }
    }

    // Plaza-facing East colonnaded wing (p0: u=[-1.5..10.0], v=[-16.6..17.2]) raised to unified 17.2 m cornice!
    // Open semicircular stone arcade along the East plaza edge (u = +10.0), recessed inner wall at u = +6.8!
    F.box(PLINTH, -1.5, 6.8, -16.5, 17.0, y0, 4.8, { roof: STONE });
    F.arcade(STONE, TRIM, 10.0, -16.5, 10.0, 17.0, -1, 0, y0, 4.8, 7, { depth: 1.05, pierW: 0.9, archSpring: 2.9, archRise: 1.2 });
    F.box(TRIM, 6.6, 10.0, -16.5, 17.0, 4.5, 4.9, { roof: STONE });

    const eastWing = F.rectUV(-1.5, 10.0, -16.5, 17.0);
    prism(STONE, eastWing, 4.8, 17.2, { roof: SLATE });
    outsetBand(TRIM, eastWing, 4.65, 5.15, 0.22);
    outsetBand(TRIM, eastWing, 16.6, 17.4, 0.32);
    addWindows(GLASS, eastWing, [[5.7, 8.3], [9.5, 12.1], [13.3, 15.8]],
      { spacing: 3.8, width: 1.45, minEdge: 5.5, shutterMat: SHUTTER, balconyMat: IRON, trimMat: TRIM });

    // Steep charcoal-slate hipped roof, east-facing dormers & Herrerian obelisk pinnacles
    F.hipBox(SLATE, -1.3, 9.8, -16.3, 16.8, 17.2, 20.5, 2.2, 2.2);
    for (const vd of [-11.0, -3.5, 4.0, 11.5]) F.dormer(TRIM, SLATE, GLASS, 8.7, vd, 17.2, 2.2, 1.8, 2.0, "+u");
    for (const [uo, vo] of [[9.6, -16.1], [9.6, 16.6], [-1.1, -16.1], [-1.1, 16.6]]) {
      F.obelisk(STONE, TRIM, uo, vo, 17.3, 4.2, 0.85);
    }
  },

  // 5. Edificio del Banco de España (w705677666)
  // Photo-verified (File:Santander - Banco de España 1.jpg, File:Santander - Banco de España y Hotel Bahía.jpg):
  // Luminous pale gray-white neoclassical ashlar limestone palace over dark granite plinth,
  // smoothly rounded OSM corners, arched ground-floor windows, 4 colossal fluted columns across central east front,
  // triangular window pediments on corner bays, balustraded roof parapet & raised central stone attic (no flags/emblems!).
  banco_espana() {
    const m = MAP.banco_espana;
    const poly = m.parts[0].pts;
    const GRANITE = "stone #52555a";
    const STONE = "ashlar #e2e1dc";
    const TRIM = "stone #efefea";
    const GLASS = "glass #3c505e";
    const IRON = "metal #2d3238";
    const ROOF = "concrete #c6c4be";
    const F = frame(8.3);
    const y0 = m.skirt; // -1.5 m

    // Dark granite plinth + luminous pale limestone main body + projecting classical entablature & parapet
    prism(GRANITE, poly, y0, 2.0, { roof: STONE });
    prism(STONE, poly, 2.0, 14.8, { roof: ROOF });
    outsetBand(TRIM, poly, 1.9, 2.25, 0.16);
    outsetBand(TRIM, poly, 6.2, 6.65, 0.20); // piano nobile belt course
    outsetBand(TRIM, poly, 13.8, 14.9, 0.36); // monumental neoclassical cornice
    // Balustraded roof parapet wrapping the top (14.8..16.2 m)
    const inner = shrink(poly, 0.90);
    walls(STONE, poly, 14.8, 16.1);
    walls(TRIM, inner, 14.8, 16.1);
    lid(ROOF, inner, [], 14.95);
    outsetBand(TRIM, poly, 15.85, 16.25, 0.14);

    // Arched ground-floor windows + rectangular upper windows on all 4 facades
    addWindows(GLASS, poly, [[2.5, 5.5]], { spacing: 4.4, width: 1.9, minEdge: 7.0, trimMat: TRIM, balconyMat: IRON });
    addWindows(GLASS, poly, [[7.3, 10.0], [10.8, 13.0]], { spacing: 4.4, width: 1.65, minEdge: 7.0, trimMat: TRIM });

    // Monumental EAST front facade (u = +13.6, facing Plaza de Alfonso XIII):
    // Grand central semicircular arched portal + 4 colossal engaged fluted columns + raised central attic!
    const ue = 13.6;
    // Central grand arched entrance surround
    F.box(TRIM, ue - 0.4, ue + 0.5, -2.5, 2.5, 1.8, 6.5);
    F.box(GLASS, ue + 0.2, ue + 0.56, -1.7, 1.7, 1.8, 5.8);
    // 4 colossal fluted columns spanning the 2 upper stories (y = 6.5..13.9 m) across central 3 bays
    for (const vc of [-6.3, -2.1, 2.1, 6.3]) {
      const [cx, cy] = F.xy(ue + 0.38, vc);
      turned(TRIM, cx, cy, [[6.4, 0.62], [6.8, 0.54], [13.4, 0.48], [13.95, 0.68]], 14);
    }
    // End-bay triangular stone window pediments (v = ±14.2)
    for (const vp of [-14.2, 14.2]) {
      F.gableBox(TRIM, TRIM, ue - 0.1, ue + 0.55, vp - 1.5, vp + 1.5, 10.1, 10.25, 0.75, { alongU: true, overhang: 0.05 });
    }
    // Raised central classical attic block above the east front (plain stone relief, NO national flag or emblem!)
    F.box(STONE, ue - 2.6, ue + 0.25, -7.8, 7.8, 14.8, 17.8, { roof: TRIM });
    F.box(TRIM, ue - 2.8, ue + 0.45, -8.1, 8.1, 17.5, 18.05);
    F.box(TRIM, ue - 1.2, ue + 0.55, -2.8, 2.8, 17.8, 19.0);
  },

  // 6. Real Club de Regatas de Santander — Palacio del Marqués de Casa Pombo (r9807122)
  // Photo-verified (File:Real Club de Regatas de Santander.jpg, File:Santander - Palacio del Marqués de Casa Pombo.jpg):
  // Pale cool dove-gray Beaux-Arts limestone palace facing NORTH onto Plaza de Pombo:
  // paired monumental central Corinthian columns, curved Baroque roof crest (no flag!),
  // wrought-iron balconies, rhythmic parapet finials, and TWO iconic bulbous domed corner lantern turrets!
  club_regatas() {
    const m = MAP.club_regatas;
    const STONE = "ashlar #cfd0cd";
    const PLINTH = "stone #c0c1be";
    const TRIM = "stone #e2e2de";
    const DOME = "slate #8e9195";
    const GLASS = "glass #3f5260";
    const IRON = "metal #2d3238";
    const ROOF = "slate #565d65";
    const F = frame(8.5);
    const y0 = m.skirt;

    // Render OSM multi-part footprint cleanly
    for (const p of m.parts) {
      const top = min(max(p.top, 7.5), 21.0);
      prism(PLINTH, p.pts, y0, min(4.2, top), { roof: STONE });
      if (top > 4.2) {
        prism(STONE, p.pts, 4.2, top, { roof: ROOF });
        if (top >= 17) {
          outsetBand(TRIM, p.pts, 4.1, 4.5, 0.16);
          outsetBand(TRIM, p.pts, 14.6, 15.1, 0.22);
          outsetBand(TRIM, p.pts, top - 0.5, top + 0.35, 0.28);
          addWindows(GLASS, p.pts, [[5.3, 7.9], [9.1, 11.7], [12.7, 15.0], ...(top >= 19 ? [[16.2, 17.8]] : [])],
            { spacing: 3.6, width: 1.45, minEdge: 5.5, balconyMat: IRON, trimMat: TRIM });
        }
      }
    }

    // Grand NORTH facade onto Plaza de Pombo (v ≈ +17.2, main eaves ~18.4 m):
    // Paired central Corinthian columns framing the grand portal & upper balconies (no flag!)
    const vn = 17.4;
    for (const uc of [-2.4, 2.4]) {
      const [cx, cy] = F.xy(uc, vn + 0.35);
      turned(TRIM, cx, cy, [[4.4, 0.55], [4.8, 0.44], [13.2, 0.38], [13.8, 0.58]], 12);
    }
    F.box(TRIM, -3.4, 3.4, vn - 0.6, vn + 0.7, 3.8, 4.5); // central stone entrance balcony
    // Curved Beaux-Arts central attic crest above the cornice (plain stone, no coat of arms!)
    F.box(TRIM, -2.6, 2.6, vn - 1.5, vn + 0.4, 18.0, 21.8, { roof: TRIM });
    const [ccx, ccy] = F.xy(0, vn - 0.55);
    turned(TRIM, ccx, ccy, [[21.4, 2.4], [22.4, 1.9], [22.9, 0.5]], 12);

    // Rhythmic stone parapet balustrade & decorative finials along Plaza de Pombo cornice
    for (let u = -12.0; u <= 12.0; u += 3.0) {
      F.box(TRIM, u - 0.35, u + 0.35, vn - 0.4, vn + 0.2, 18.0, 19.6);
    }

    // TWO signature Beaux-Arts corner cupola-lantern turrets flanking the Plaza de Pombo north front!
    // Located cleanly inside the NW & NE corners (u = -13.6 and +13.6, v = +14.6)
    for (const ut of [-13.6, 13.6]) {
      const [tx, ty] = F.xy(ut, 14.6);
      // Square stone turret base + ornate bulbous stone/lead cupola dome + iron gallery + square lantern!
      F.box(TRIM, ut - 2.6, ut + 2.6, 12.0, 17.2, 17.5, 20.6, { roof: DOME });
      turned(DOME, tx, ty, [[20.5, 2.8], [21.8, 2.7], [23.0, 2.1], [23.9, 1.45]], 16);
      // Dark wrought-iron circular turret balcony rail
      turned(IRON, tx, ty, [[23.8, 2.15], [24.6, 2.15]], 16, { cap: false, base: false });
      // Slender square lantern belvedere with glass bays & cap (reaching ~27.4 m!)
      F.box(TRIM, ut - 1.35, ut + 1.35, 13.25, 15.95, 23.9, 26.5, { roof: DOME });
      F.box(GLASS, ut - 0.85, ut + 0.85, 13.18, 16.02, 24.4, 26.0);
      F.box(GLASS, ut - 1.42, ut + 1.42, 13.75, 15.45, 24.4, 26.0);
      turned(DOME, tx, ty, [[26.5, 1.65], [27.3, 0.9], [27.8, 0.15]], 8, { turn: F.rad + PI / 4 });
    }
  },

  // 7. Hotel Bahía (w705921880)
  // Photo-verified (File:Santander - Hotel Bahía.jpg, File:Santander - Banco de España y Hotel Bahía.jpg):
  // Iconic 41.5 m bayfront hotel: crisp pale cream-white gridded facade wings over warm travertine base,
  // bronze-tinted reflective glass penthouse mansard, SE cantilevered bay turret,
  // and the unmistakable NE chamfered-octagonal warm travertine corner tower with tall vertical dark-glass slits (NO flag!).
  hotel_bahia() {
    const m = MAP.hotel_bahia;
    const WHITE = "paint #ebe8e0";
    const TRAV = "ashlar #d7c8ae";
    const TRIM = "stone #e5dbc7";
    const BRONZE = "glass #6a594b";
    const MULLION = "metal #4b4138";
    const GLASS = "glass #384956";
    const ROOF = "concrete #aba8a1";
    const F = frame(8.5);
    const y0 = m.skirt;

    // Render all OSM building parts faithfully with Hotel Bahía's crisp 3-zone material stratification:
    // (1) warm travertine ground podium (y0..6.4 m)
    // (2) pale cream-white gridded upper stories (6.4..33.5 m)
    // (3) bronze-tinted reflective glass penthouse / mansard above 33.5 m (except the NE travertine corner tower p22!)
    for (let i = 0; i < m.parts.length; i++) {
      const p = m.parts[i];
      if (i === 22) continue; // draw signature NE travertine corner tower separately!
      const top = p.top;
      const baseH = min(6.4, top);
      prism(TRAV, p.pts, y0, baseH, { roof: WHITE });
      if (top <= baseH) continue;
      if (top <= 34.5) {
        prism(WHITE, p.pts, baseH, top, { roof: ROOF });
        const rows = [];
        for (let y = 7.8; y + 2.0 <= top; y += 3.2) rows.push([y, y + 1.85]);
        if (rows.length) addWindows(GLASS, p.pts, rows, { spacing: 3.1, width: 1.35, minEdge: 5.5 });
      } else {
        // Main shaft in bright cream-white up to 33.2 m + bronze reflective glass penthouse up to `top`!
        prism(WHITE, p.pts, baseH, 33.2, { roof: BRONZE });
        const rows = [];
        for (let y = 7.8; y + 2.0 <= 33.0; y += 3.2) rows.push([y, y + 1.85]);
        addWindows(GLASS, p.pts, rows, { spacing: 3.1, width: 1.35, minEdge: 6.0 });
        outsetBand(TRIM, p.pts, 32.9, 33.4, 0.16);
        // Bronze-glass penthouse mansard (33.2..top)
        prism(BRONZE, p.pts, 33.2, top, { roof: ROOF });
        for (let ym = 35.8; ym < top; ym += 2.8) outsetBand(MULLION, p.pts, ym, ym + 0.18, 0.08, { minEdge: 6.0, capTop: false });
        outsetBand(TRIM, p.pts, top - 0.35, top + 0.25, 0.14);
      }
    }

    // Ground-floor wide lobby windows on main perimeter (p21)
    addWindows(GLASS, m.parts[21].pts, [[1.2, 5.0]], { spacing: 4.2, width: 2.6, minEdge: 8.0 });

    // Signature NE chamfered-octagonal warm travertine corner tower (p22: u=[12.6..23.5], v=[13.0..23.9], top=41.5 -> 42.6 m!)
    const p22 = m.parts[22];
    prism(TRAV, p22.pts, y0, 41.2, { roof: TRIM });
    // Continuous vertical dark-glass slit bands running almost full height of the travertine tower (as seen in hotel-bahia-1.jpg!)
    addWindows(GLASS, p22.pts, [[6.8, 37.8]], { spacing: 3.4, width: 1.15, minEdge: 3.2, offset: 0.12 });
    // Stepped top belvedere gallery band + overhanging travertine crown cornice (41.2..42.8 m, NO FLAG!)
    outsetBand(TRIM, p22.pts, 38.2, 38.8, 0.26);
    prism(GLASS, shrink(p22.pts, 0.90), 38.8, 41.2, { roof: TRAV });
    outsetBand(TRIM, p22.pts, 41.0, 42.4, 0.42);
    lid(ROOF, p22.pts, [], 42.4);

    // Secondary SE cantilevered curved bayfront belvedere crown (visible at left of hotel-bahia-1.jpg)
    const [sx, sy] = F.xy(17.5, -20.5);
    turned(TRAV, sx, sy, [[33.0, 2.8], [39.0, 2.8], [39.5, 3.6], [40.2, 3.6]], 14);
  },

  // 8. Estación Marítima de Los Reginas (w90027900)
  // Photo-verified (File:20261014 Embarcadero Palace, Santander, Spain.jpg, left waterfront pavilion):
  // Low sleek dark-bronze overhanging canopy roof on steel posts sheltering a warm cedar-timber & panoramic-glass ferry terminal!
  los_reginas() {
    const m = MAP.los_reginas;
    const PLINTH = "stone #c8c4bc";
    const WOOD = "paint #8b6c50";
    const GLASS = "glass #3b5568";
    const CANOPY = "metal #3e4247";
    const POST = "metal #2d3136";
    const F = frame(7.0);
    const y0 = m.skirt; // -1.5 m

    // Stone promenade quay base (exact OSM UV extent u=[-10.1..10.3], v=[-3.0..3.0])
    F.box(PLINTH, -10.1, 10.3, -3.0, 3.0, y0, 0.3, { roof: PLINTH });
    // Inset warm cedar-wood & panoramic glass ticket/waiting cabin (leaves covered open walkway around edge!)
    F.box(WOOD, -8.2, 8.4, -2.1, 2.1, 0.3, 3.85, { roof: CANOPY });
    // Wide panoramic bayfront glass windows along both long sides & ends
    F.box(GLASS, -7.2, 7.4, -2.18, 2.18, 0.9, 3.4);
    F.box(GLASS, -8.28, 8.48, -1.45, 1.45, 0.9, 3.4);
    // Vertical timber & steel mullions along the glass facade
    for (let u = -7.0; u <= 7.2; u += 2.35) {
      F.box(POST, u - 0.1, u + 0.1, -2.24, -2.12, 0.3, 3.8);
      F.box(POST, u - 0.1, u + 0.1, 2.12, 2.24, 0.3, 3.8);
    }
    // Perimeter dark steel canopy columns (supporting overhanging dark flat roof)
    for (const u of [-9.7, -4.8, 0.1, 5.0, 9.9]) {
      for (const v of [-2.75, 2.75]) {
        F.box(POST, u - 0.13, u + 0.13, v - 0.13, v + 0.13, y0, 3.9);
      }
    }
    // Overhanging dark charcoal-bronze flat roof canopy + slender fascia lip (3.85..4.55 m)
    F.box(CANOPY, -10.4, 10.6, -3.3, 3.3, 3.85, 4.45, { roof: CANOPY });
    F.box(POST, -10.0, 10.2, -2.95, 2.95, 4.45, 4.65, { roof: CANOPY });
  },

  // 9. Templete de los Jardines de Pereda (w700642701)
  // Photo-verified (File:Templete de música en los Jardines de Pereda.jpg):
  // Historic octagonal music bandstand: stepped pale cream-limestone podium (~1.75 m),
  // 8 slender dark-green cast-iron columns with ornate ring balustrade,
  // warm honey-timber slatted vaulted soffit underneath, dark zinc-slate octagonal pyramid roof & finial!
  templete_pereda() {
    const m = MAP.templete_pereda;
    const STONE = "ashlar #dfd9ce";
    const TRIM = "stone #ece7de";
    const GREEN = "metal #2e4a43";
    const WOOD = "paint #c9a66b";
    const ROOF = "slate #444d55";
    const y0 = m.skirt;
    const turn = PI / 8; // align regular octagon cleanly to OSM ring (r=5.5 m)

    // Stepped octagonal limestone podium (y0..1.75 m)
    turned(STONE, 0, 0, [[y0, 5.45], [0.45, 5.45], [0.55, 5.15], [1.55, 5.15]], 8, { turn });
    turned(TRIM, 0, 0, [[1.55, 5.32], [1.78, 5.32]], 8, { turn });

    // 8 slender dark-green cast-iron columns + decorative ring railing around 7 sides (1 side open for stairs!)
    const rCol = 4.65;
    const verts = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * 2 * PI + turn;
      return [rCol * cos(a), rCol * sin(a)];
    });
    for (let i = 0; i < 8; i++) {
      const [vx, vy] = verts[i];
      turned(GREEN, vx, vy, [[1.75, 0.24], [2.4, 0.20], [2.5, 0.14], [5.35, 0.13], [5.65, 0.24]], 10);
      // Decorative green wrought-iron balustrade bars on 7 sides (leave i=6 north entrance open for steps)
      if (i !== 6) {
        const [nx, ny] = verts[(i + 1) % 8];
        s.bar(GREEN, at(vx, vy, 2.75), at(nx, ny, 2.75), 0.10);
        s.bar(GREEN, at(vx, vy, 2.25), at(nx, ny, 2.25), 0.08);
        for (let k = 1; k <= 4; k++) {
          const t = k / 5;
          const bx = mix(vx, nx, t), by = mix(vy, ny, t);
          s.bar(GREEN, at(bx, by, 1.75), at(bx, by, 2.75), 0.07);
        }
      }
      // Corner bracket braces up to the eaves
      const [nx, ny] = verts[(i + 1) % 8];
      s.bar(GREEN, at(vx, vy, 4.9), at(mix(vx, nx, 0.22), mix(vy, ny, 0.22), 5.55), 0.09);
      s.bar(GREEN, at(nx, ny, 4.9), at(mix(vx, nx, 0.78), mix(vy, ny, 0.78), 5.55), 0.09);
    }

    // Overhanging octagonal roof fascia + warm honey-timber slatted vaulted soffit (visible looking up!) + dark zinc pyramid roof + finial!
    turned(GREEN, 0, 0, [[5.55, 5.55], [5.95, 5.65]], 8, { turn, cap: false, base: false });
    // Warm slatted timber underside vaulted slightly up toward center
    const rEave = 5.45;
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * 2 * PI + turn, a1 = ((i + 1) / 8) * 2 * PI + turn;
      s.tri(WOOD, at(0, 0, 6.45), at(rEave * cos(a1), rEave * sin(a1), 5.60), at(rEave * cos(a0), rEave * sin(a0), 5.60));
    }
    // Steep dark-slate octagonal roof rising to apex + finial
    turned(ROOF, 0, 0, [[5.95, 5.75], [7.2, 3.2], [8.35, 0.45]], 8, { turn, base: false });
    turned(GREEN, 0, 0, [[8.3, 0.35], [8.7, 0.22], [9.45, 0.06]], 8, { turn });
  },

  // 10. Biblioteca Municipal de Santander (w722197663)
  // Photo-verified (background right of File:Casa-Museo de Menéndez Pelayo.jpg & File:Edificio de la Biblioteca y Casa-Museo de Menéndez Pelayo (I).JPG):
  // Monumental 1923 weathered cool gray-beige Cantabrian ashlar stone library block wrapping behind Casa-Museo & MAS,
  // with tall multi-pane library windows, classical stone pilasters, and its signature raised glazed skylight studio tower (p1)!
  biblioteca_municipal() {
    const m = MAP.biblioteca_municipal;
    const STONE = "ashlar #b8b5ab";
    const PLINTH = "stone #9e9b92";
    const TRIM = "stone #cbc8be";
    const FRAME = "paint #e6e4dd";
    const GLASS = "glass #445a6b";
    const ROOF = "slate #565d64";
    const IRON = "metal #2e3338";
    const y0 = m.skirt; // -3.5 m for Calle del Rubio's steep slope

    // Main L-shaped monumental gray ashlar library block (p0: top=14.2 m)
    const p0 = m.parts[0];
    prism(PLINTH, p0.pts, y0, 3.2, { roof: STONE });
    prism(STONE, p0.pts, 3.2, 14.2, { roof: ROOF });
    outsetBand(TRIM, p0.pts, 3.05, 3.45, 0.16);
    outsetBand(TRIM, p0.pts, 8.6, 8.95, 0.14);
    outsetBand(TRIM, p0.pts, 13.7, 14.55, 0.26); // stone cornice parapet
    addWindows(GLASS, p0.pts, [[4.2, 7.6], [9.4, 12.6]], { spacing: 3.8, width: 1.85, minEdge: 5.5, trimMat: FRAME });

    // Signature raised SE glazed skylight studio cube (p1: top=17.5 -> 18.6 m, seen at top-right of casa-museo-mp-2.jpg!)
    const p1 = m.parts[1];
    prism(PLINTH, p1.pts, y0, 3.2, { roof: STONE });
    prism(STONE, p1.pts, 3.2, 18.5, { roof: ROOF });
    outsetBand(TRIM, p1.pts, 14.2, 14.65, 0.24);
    outsetBand(TRIM, p1.pts, 18.1, 18.65, 0.22);
    // Tall library reading-room windows + top panoramic white-framed multi-pane studio windows!
    addWindows(GLASS, p1.pts, [[4.2, 7.6], [9.4, 12.6]], { spacing: 3.4, width: 1.75, minEdge: 4.5, trimMat: FRAME });
    addWindows(GLASS, p1.pts, [[15.2, 17.8]], { spacing: 2.6, width: 2.0, minEdge: 4.5, trimMat: FRAME });
    // Delicate rooftop wrought-iron railing atop the skylight studio cube
    outsetBand(IRON, shrink(p1.pts, 0.94), 18.5, 19.35, 0.06, { capTop: false });
  },

  // 11. MAS — Museo de Arte Moderno y Contemporáneo de Santander y Cantabria (w722197675)
  // Photo-verified (File:Museo Municipal de Pinturas.Santander1.jpg, File:Museo Municipal de Pinturas.Santander2.jpg):
  // Luminous warm cream-ivory neo-Renaissance stone palace facing WEST onto the Calle del Rubio garden:
  // rusticated sandstone basement, tall arched gallery bays with medallion roundels, pedimented upper windows,
  // balustraded parapet lined with Herrerian stone obelisks & spheres, and the monumental projecting west columnar portico!
  mas_santander() {
    const m = MAP.mas_santander;
    const BASE = "stone #bfb49e";
    const CREAM = "ashlar #e3dbca";
    const TRIM = "stone #efe8da";
    const SAND = "ashlar #cbbda6";
    const GLASS = "glass #3f505d";
    const BLIND = "paint #8c7352";
    const ROOF = "slate #5c636b";
    const F = frame(12.2);
    const y0 = m.skirt; // -3.0 m

    // Rear annex (p0) + main elongated neo-Renaissance museum hall (p1: u=[-6.8..5.4], v=[-21.8..20.3])
    // OSM had 11 m; true cornice height above the sunken garden is ~14.8 m + balustrade & obelisks to 18.4 m!
    const p0 = m.parts[0];
    prism(BASE, p0.pts, y0, 3.0, { roof: CREAM });
    prism(CREAM, p0.pts, 3.0, 7.5, { roof: ROOF });

    const p1 = m.parts[1];
    prism(BASE, p1.pts, y0, 3.2, { roof: CREAM });
    prism(CREAM, p1.pts, 3.2, 14.4, { roof: ROOF });
    outsetBand(TRIM, p1.pts, 3.0, 3.45, 0.18);
    outsetBand(TRIM, p1.pts, 9.2, 9.65, 0.22); // classical entablature between stories
    outsetBand(TRIM, p1.pts, 13.8, 14.6, 0.34); // grand upper cornice
    // Balustraded roof parapet (14.4..15.7 m)
    walls(TRIM, p1.pts, 14.4, 15.6);
    outsetBand(SAND, p1.pts, 15.4, 15.75, 0.14);

    // Tall lower gallery windows (wooden blinds + upper pedimented windows)
    addWindows(BLIND, p1.pts, [[4.0, 8.2]], { spacing: 5.2, width: 2.5, minEdge: 7.0, trimMat: TRIM });
    addWindows(GLASS, p1.pts, [[10.4, 13.0]], { spacing: 5.2, width: 1.7, minEdge: 7.0, trimMat: TRIM });

    // Paired Herrerian stone obelisk pinnacles & stone balls along the West garden parapet (u = -6.7)
    for (const vo of [-19.5, -17.5, -4.5, -2.5, 16.5, 18.5]) {
      F.obelisk(SAND, TRIM, -6.5, vo, 15.5, 3.2, 0.72);
    }
    for (const vb of [-14.0, -9.0, 2.0, 7.0, 12.0]) {
      const [bx, by] = F.xy(-6.5, vb);
      turned(TRIM, bx, by, [[15.6, 0.28], [16.0, 0.44], [16.4, 0.12]], 8);
    }
    // Central triangular stone pediment above the portico bay on the main parapet (v = -11.9)
    F.gableBox(TRIM, TRIM, -6.8, -5.2, -15.0, -8.8, 15.4, 15.7, 1.85, { alongU: true, overhang: 0.1 });

    // Projecting West Triumphal-Arch Portico (p2: u=[-10.1..-5.6], v=[-18.5..-5.4])
    // Double-flight balustraded stone staircase rising from garden to open arched columnar entrance!
    const vc = -11.9;
    // Lower rusticated stone podium of portico + double stair flights flanking north/south
    F.box(BASE, -10.0, -6.4, vc - 4.4, vc + 4.4, y0, 3.2, { roof: TRIM });
    for (let st = 0; st < 6; st++) {
      const d = st * 0.55;
      F.box(SAND, -9.8, -7.2, vc - 6.8 + d, vc - 4.4 + d, y0, 0.5 + st * 0.45);
      F.box(SAND, -9.8, -7.2, vc + 4.4 - d, vc + 6.8 - d, y0, 0.5 + st * 0.45);
    }
    // Monumental projecting portico superstructure with paired classical columns framing central arch
    F.box(SAND, -10.0, -6.4, vc - 4.2, vc - 2.0, 3.2, 10.6, { roof: TRIM });
    F.box(SAND, -10.0, -6.4, vc + 2.0, vc + 4.2, 3.2, 10.6, { roof: TRIM });
    F.box(SAND, -10.0, -6.4, vc - 4.2, vc + 4.2, 8.6, 10.8, { roof: TRIM });
    // Paired classical columns on the projecting west face (u = -10.05)
    for (const vcol of [vc - 3.6, vc - 1.9, vc + 1.9, vc + 3.6]) {
      const [cx, cy] = F.xy(-10.1, vcol);
      turned(TRIM, cx, cy, [[3.2, 0.48], [3.6, 0.38], [9.6, 0.35], [10.1, 0.50]], 12);
    }
    // Portico balustrade + plain carved central pediment attic (no coat of arms!) + 4 obelisk pinnacles
    F.box(TRIM, -10.1, -6.4, vc - 4.3, vc + 4.3, 10.6, 11.7);
    F.box(SAND, -10.0, -8.2, vc - 1.8, vc + 1.8, 11.7, 14.4, { roof: TRIM });
    F.gableBox(TRIM, TRIM, -10.1, -8.1, vc - 2.0, vc + 2.0, 14.3, 14.5, 1.15, { alongU: true, overhang: 0.08 });
    for (const vo of [vc - 4.0, vc - 1.9, vc + 1.9, vc + 4.0]) {
      F.obelisk(SAND, TRIM, -9.8, vo, 11.7, 3.4, 0.68);
    }
  },

  // 12. Biblioteca de Menéndez Pelayo (w722197779)
  // Photo-verified (File:Biblioteca de Menéndez Pelayo (Santander).jpg, File:Biblioteca y Casa - Museo de Menédez Pelayo.Santander..jpg):
  // 1923 Leonardo Rucabado neo-Renaissance golden-tan sandstone jewel-box library facing SOUTH onto Calle del Rubio garden:
  // monumental symmetrical double-flight imperial stone staircase with white marble seated statue in front,
  // 5 semicircular arched reading-room windows, balustraded parapet with stone spheres,
  // tall stepped corner obelisks & central pediment crest with iron finial!
  biblioteca_menendez_pelayo() {
    const m = MAP.biblioteca_menendez_pelayo;
    const SAND = "ashlar #cbbba0";
    const BASE = "stone #b4a58d";
    const TRIM = "stone #ded2bc";
    const GLASS = "glass #2f3b44";
    const STATUE = "stone #ecebe6";
    const ROOF = "slate #5a6169";
    const IRON = "metal #2d3136";
    const F = frame(12.2);
    const y0 = m.skirt; // -2.5 m

    // Main square neo-Renaissance sandstone hall (u=[-9.5..9.5], v=[-6.2..8.7], leaving v=[-8.7..-6.2] for grand front staircase!)
    const hall = F.rectUV(-9.5, 9.5, -5.6, 8.7);
    prism(BASE, hall, y0, 3.6, { roof: SAND });
    prism(SAND, hall, 3.6, 10.6, { roof: ROOF });
    outsetBand(TRIM, hall, 3.45, 3.85, 0.20);
    outsetBand(TRIM, hall, 9.8, 10.75, 0.34); // ornate frieze & cornice
    // Balustraded roof parapet (10.6..11.8 m) + shallow pitched roof behind
    walls(TRIM, hall, 10.6, 11.75);
    F.hipBox(ROOF, -8.8, 8.8, -5.0, 8.0, 10.7, 12.6, 2.2, 2.2);

    // 5 iconic semicircular arched reading-room bays across the SOUTH front (v = -5.6) + pilasters!
    for (let i = 0; i < 5; i++) {
      const ub = -7.2 + i * 3.6;
      // Arched dark-grilled window
      F.box(GLASS, ub - 1.15, ub + 1.15, -5.75, -5.5, 4.4, 8.5);
      // Semicircular arch stone surround
      F.box(TRIM, ub - 1.35, ub + 1.35, -5.82, -5.55, 8.4, 8.95);
    }
    for (let i = 0; i <= 5; i++) {
      const up = -9.0 + i * 3.6;
      F.box(TRIM, up - 0.36, up + 0.36, -5.88, -5.45, 3.6, 10.5); // classical pilasters
    }
    // Side & rear reading-hall windows
    addWindows(GLASS, hall, [[4.6, 8.4]], { spacing: 4.0, width: 1.6, minEdge: 8.0, trimMat: TRIM });

    // Monumental symmetrical double-flight imperial stone staircase projecting SOUTH (v = -8.7..-5.6)!
    // Central podium landing + two diagonal stair flights descending to east & west garden entrances
    F.box(BASE, -3.4, 3.4, -8.6, -5.5, y0, 3.8, { roof: TRIM });
    F.box(TRIM, -3.5, 3.5, -8.7, -8.2, 3.8, 4.85); // central landing stone balustrade
    for (let st = 0; st < 7; st++) {
      const t = st / 7, h = 3.6 * (1 - t);
      const uL0 = -3.4 - (st + 1) * 0.85, uL1 = -3.4 - st * 0.85;
      const uR0 = 3.4 + st * 0.85, uR1 = 3.4 + (st + 1) * 0.85;
      F.box(BASE, uL0, uL1, -8.5, -5.6, y0, h, { roof: TRIM });
      F.box(TRIM, uL0, uL1, -8.6, -8.2, h, h + 0.9);
      F.box(BASE, uR0, uR1, -8.5, -5.6, y0, h, { roof: TRIM });
      F.box(TRIM, uR0, uR1, -8.6, -8.2, h, h + 0.9);
    }
    // White marble seated statue of Menéndez Pelayo centered in front of the staircase podium
    F.box(STATUE, -0.75, 0.75, -9.5, -8.5, 0, 1.5);
    F.box(STATUE, -0.55, 0.55, -9.35, -8.65, 1.5, 2.75);

    // Roofline crown: 2 tall stepped corner obelisks, rhythmic stone spheres (bolas), and central pedimented crest + iron finial!
    for (const uo of [-9.1, 9.1]) F.obelisk(SAND, TRIM, uo, -5.3, 11.7, 4.1, 0.95);
    for (const ub of [-6.8, -4.6, 4.6, 6.8]) {
      const [bx, by] = F.xy(ub, -5.3);
      turned(TRIM, bx, by, [[11.7, 0.25], [12.1, 0.42], [12.5, 0.10]], 8);
    }
    F.box(SAND, -1.9, 1.9, -5.85, -4.6, 11.7, 14.6, { roof: TRIM });
    F.gableBox(TRIM, TRIM, -2.1, 2.1, -5.9, -4.5, 14.5, 14.7, 1.1, { alongU: false, overhang: 0.08 });
    const [fx, fy] = F.xy(0, -5.2);
    s.bar(IRON, at(fx, fy, 15.7), at(fx, fy, 17.8), 0.10);
  },

  // 13. Casa-Museo de Menéndez Pelayo (w722197704)
  // Photo-verified (File:Casa-Museo de Menéndez Pelayo.jpg):
  // Charming 19th-century scholar's residence immediately north of his library:
  // gray stone basement, pale cream-ivory stucco walls, warm mustard-ochre decorative frieze & window surrounds,
  // projecting central bay with signature dark chestnut-wood mirador bay window, deep timber eaves,
  // terracotta-brown hipped clay-tile roof & twin flanking dormers!
  casa_museo_menendez_pelayo() {
    const m = MAP.casa_museo_menendez_pelayo;
    const BASE = "stone #9e9b93";
    const CREAM = "paint #e5decb";
    const MUSTARD = "paint #b7a66a";
    const WOOD = "paint #4f3427";
    const TILE = "brick #8a4e3d";
    const GLASS = "glass #3f5260";
    const F = frame(12.5);
    const y0 = m.skirt; // -2.0 m

    // East garden terrace wing (p0) + main villa block (p1: u=[-8.1..5.8], v=[-5.0..5.4], eaves=10.6 m)
    const p0 = m.parts[0];
    prism(BASE, p0.pts, y0, 1.8, { roof: CREAM });
    prism(CREAM, p0.pts, 1.8, 7.2, { roof: TILE });
    outsetBand(WOOD, p0.pts, 7.0, 7.4, 0.25);
    F.hipBox(TILE, 5.7, 8.4, -4.4, 5.0, 7.2, 9.0, 1.0, 1.4);

    const mainPoly = F.rectUV(-8.1, 5.8, -5.0, 5.4);
    prism(BASE, mainPoly, y0, 1.8, { roof: CREAM });
    prism(CREAM, mainPoly, 1.8, 10.6, { roof: TILE });
    // Signature warm mustard-ochre medievalized frieze bands (between 1st/2nd floors and beneath eaves!)
    outsetBand(MUSTARD, mainPoly, 4.65, 5.15, 0.14);
    outsetBand(MUSTARD, mainPoly, 9.5, 10.45, 0.14);
    // Deep overhanging dark chestnut-wood Cantabrian eaves!
    outsetBand(WOOD, mainPoly, 10.35, 10.75, 0.42);

    // Windows with mustard-ochre trim frames
    addWindows(GLASS, mainPoly, [[2.3, 4.2], [6.0, 8.2]], { spacing: 4.4, width: 1.4, minEdge: 6.0, trimMat: MUSTARD });

    // Projecting central bay on SOUTH facade (u = -1.1, v = -5.0) + dark chestnut-brown wooden mirador!
    const uc = -1.1;
    F.box(CREAM, uc - 2.3, uc + 2.3, -5.6, -4.8, 1.8, 11.4, { roof: TILE });
    F.box(MUSTARD, uc - 2.35, uc + 2.35, -5.68, -4.8, 10.5, 11.2);
    // Signature dark wooden enclosed bay window (mirador) cantilevered on 2nd floor (y = 4.9..8.4 m)
    F.box(WOOD, uc - 1.9, uc + 1.9, -6.5, -5.4, 4.9, 8.4, { roof: WOOD });
    F.box(GLASS, uc - 1.5, uc + 1.5, -6.58, -5.5, 5.9, 7.9);
    // Twin pointed neo-Gothic windows above the mirador
    F.box(GLASS, uc - 0.9, uc - 0.25, -5.68, -5.5, 8.8, 10.3);
    F.box(GLASS, uc + 0.25, uc + 0.9, -5.68, -5.5, 8.8, 10.3);

    // Terracotta-brown hipped clay roof + projecting central bay roof + twin flanking dormers!
    F.hipBox(TILE, -8.4, 6.1, -5.3, 5.7, 10.6, 13.6, 2.4, 2.4);
    F.hipBox(TILE, uc - 2.6, uc + 2.6, -5.9, -3.4, 11.4, 12.9, 1.1, 1.1);
    for (const ud of [-5.2, 3.0]) F.dormer(CREAM, TILE, GLASS, ud, -3.6, 10.6, 2.1, 1.65, 2.0, "-v");
  },

  // 14. Iglesia del Sagrado Corazón de Jesús — Jesuitas (w802137131)
  // Photo-verified (File:Iglesia del Sagrado Corazon - Santander - España - 01.JPG & chapitel.jpg):
  // Unmistakable TWO-TONE Neo-Gothic landmark: soft sage-blue-gray plaster walls framed by warm pale cream-buff stone
  // buttresses, pointed triangular gablets (piñones), lancet arched openings, soaring SW corner bell tower with
  // 4 corner pinnacles, circular rose parapet rings, octagonal arcaded drum & slender crocketed stone spire (~45 m)!
  iglesia_jesuitas() {
    const m = MAP.iglesia_jesuitas;
    const PLINTH = "stone #c8c5bd";
    const SAGE = "paint #a3b2b0";
    const CREAM = "ashlar #dfd3b8";
    const SPIRE = "ashlar #d5cbb4";
    const TILE = "brick #9e5642";
    const GLASS = "glass #384955";
    const DARK = "paint #373638";
    const F = frame(18.4);
    const y0 = m.skirt; // -3.0 m

    // West low porch (p0) & residence cloister connector (p3)
    for (const idx of [0, 3]) {
      const p = m.parts[idx];
      const top = max(p.top, idx === 3 ? 11.5 : 5.5);
      prism(PLINTH, p.pts, y0, 2.5, { roof: SAGE });
      prism(SAGE, p.pts, 2.5, top, { roof: TILE });
      outsetBand(CREAM, p.pts, top - 0.5, top + 0.3, 0.16);
    }

    // Flanking Neo-Gothic Jesuit residence wings (p1 north, p2 west next to tower: top=17.5 m)
    // Two-tone sage walls + vertical cream buttress piers + pointed triangular gables (piñones) along eaves!
    for (const idx of [1, 2]) {
      const p = m.parts[idx];
      const top = 17.5;
      prism(PLINTH, p.pts, y0, 2.8, { roof: SAGE });
      prism(SAGE, p.pts, 2.8, top, { roof: TILE });
      outsetBand(CREAM, p.pts, 2.6, 3.0, 0.16);
      outsetBand(CREAM, p.pts, top - 0.6, top + 0.25, 0.20);
      addWindows(GLASS, p.pts, [[4.2, 6.6], [7.8, 10.2], [11.4, 13.6], [14.4, 16.4]],
        { spacing: 3.4, width: 1.35, minEdge: 5.0, trimMat: CREAM });
    }
    // Rhythmic cream buttresses & pointed Neo-Gothic parapet gables along the west street facade (u = -25.0)
    for (let vg = -8.5; vg <= 27.5; vg += 4.5) {
      F.box(CREAM, -25.4, -24.5, vg - 0.35, vg + 0.35, y0, 19.2);
      if (vg + 4.5 <= 28.0) {
        F.gableBox(CREAM, CREAM, -25.35, -24.4, vg + 0.4, vg + 4.1, 17.4, 17.6, 2.1, { alongU: true, overhang: 0.05 });
      }
    }
    F.hipBox(TILE, -24.6, -15.0, -9.8, 29.0, 17.5, 20.4, 2.0, 2.0);

    // Main Neo-Gothic Church Nave (p4: u=[-15.2..32.4], v=[-12.2..18.8] — previously flattened to 4 m in OSM!)
    // Raised to authentic 16.8 m eaves + 22.8 m pitched terracotta gable roof + Gothic buttresses!
    const nave = m.parts[4];
    prism(PLINTH, nave.pts, y0, 2.8, { roof: SAGE });
    prism(SAGE, nave.pts, 2.8, 16.8, { roof: TILE });
    outsetBand(CREAM, nave.pts, 2.6, 3.0, 0.18);
    outsetBand(CREAM, nave.pts, 16.2, 17.0, 0.24);
    addWindows(GLASS, nave.pts, [[5.2, 13.5]], { spacing: 4.6, width: 1.65, minEdge: 6.0, trimMat: CREAM });
    // Steep church gable roof strictly inside the central nave core (running E-W along u)
    F.gableBox(CREAM, TILE, -14.5, 29.8, -10.0, 14.5, 16.8, 17.2, 6.0, { alongU: true, overhang: 0.25 });
    // South street-facing pointed Neo-Gothic gables & buttresses along v = -12.0
    for (let ug = -11.0; ug <= 26.0; ug += 6.2) {
      F.box(CREAM, ug - 0.4, ug + 0.4, -12.3, -11.4, y0, 18.8);
      if (ug + 6.2 <= 27.0) {
        F.gableBox(CREAM, CREAM, ug + 0.55, ug + 5.65, -12.25, -11.5, 16.8, 17.0, 2.2, { alongU: false, overhang: 0.05 });
      }
    }

    // SOARING SW CORNER NEO-GOTHIC BELL TOWER & CROCKETED OCTAGONAL SPIRE (p5: u=[-24.8..-14.9], v=[-17.1..-10.0])!
    // Center at u = -19.8, v = -13.5; shaft ~9.0 × 7.0 m -> square upper belfry -> octagonal spire to 45.8 m!
    const tu = -19.8, tv = -13.5;
    const [tx, ty] = F.xy(tu, tv);
    // Base & lower sage-and-cream Gothic tower shaft (y0..26.8 m)
    F.box(PLINTH, tu - 4.6, tu + 4.6, tv - 3.6, tv + 3.6, y0, 3.2);
    F.box(SAGE, tu - 4.3, tu + 4.3, tv - 3.4, tv + 3.4, 3.2, 26.8, { roof: CREAM });
    // Cream corner Gothic stepped buttress piers
    for (const su of [-4.2, 4.2]) for (const sv of [-3.3, 3.3]) {
      F.box(CREAM, tu + su - 0.68, tu + su + 0.68, tv + sv - 0.68, tv + sv + 0.68, y0, 27.6);
    }
    // Pointed cream entrance portal gables on south & west faces of tower
    F.gableBox(CREAM, CREAM, tu - 2.4, tu + 2.4, tv - 3.9, tv - 3.2, 3.2, 5.2, 3.2, { alongU: false, overhang: 0.05 });
    F.box(DARK, tu - 1.4, tu + 1.4, tv - 3.95, tv - 3.3, 0.0, 5.2);
    F.gableBox(CREAM, CREAM, tu - 4.8, tu - 4.1, tv - 2.0, tv + 2.0, 3.2, 5.2, 3.2, { alongU: true, overhang: 0.05 });
    F.box(DARK, tu - 4.85, tu - 4.2, tv - 1.2, tv + 1.2, 0.0, 5.2);
    // Tall pointed Gothic lancet belfry windows on all 4 tower faces (two tiers: 10..17 m and 19..25 m)
    for (const [ya, yb] of [[10.5, 16.8], [19.5, 25.0]]) {
      F.box(GLASS, tu - 1.4, tu + 1.4, tv - 3.82, tv + 3.82, ya, yb);
      F.box(GLASS, tu - 4.52, tu + 4.52, tv - 1.3, tv + 1.3, ya, yb);
    }
    // Stone horizontal cornice bands + Gothic rose-ring parapet (26.8..28.8 m)
    F.box(CREAM, tu - 4.7, tu + 4.7, tv - 4.0, tv + 4.0, 18.0, 18.6);
    F.box(CREAM, tu - 4.8, tu + 4.8, tv - 4.1, tv + 4.1, 26.5, 28.4, { roof: SPIRE });
    // 4 tall Neo-Gothic corner turret pinnacles flanking the spire base (27.5..33.6 m)
    for (const su of [-3.9, 3.9]) for (const sv of [-3.2, 3.2]) {
      const [px, py] = F.xy(tu + su, tv + sv);
      turned(SPIRE, px, py, [[27.4, 0.85], [30.2, 0.78], [33.2, 0.14], [33.8, 0.06]], 6, { turn: F.rad });
    }
    // Octagonal arcaded Gothic drum (28.0..34.0 m) + soaring slender crocketed stone spire (34.0..45.8 m)!
    turned(SPIRE, tx, ty, [[28.0, 3.1], [33.6, 2.9]], 8, { turn: F.rad + PI / 8 });
    turned(DARK, tx, ty, [[29.2, 3.16], [32.6, 3.06]], 8, { turn: F.rad, cap: false, base: false }); // Gothic arcading accents
    turned(SPIRE, tx, ty, [[33.6, 2.85], [37.5, 2.0], [41.8, 1.1], [45.0, 0.25], [46.2, 0.06]], 8, { turn: F.rad + PI / 8 });
  },

  // 15. Edificio del Banco Mercantil (w713876772)
  // Photo-verified (File:Santander.Banco.Mercantil.jpg, File:Santander - Banco Mercantil 6.JPG):
  // Ornate 1900 French Beaux-Arts cream-white limestone palace with rusticated arched ground floor,
  // balustraded balconies, continuous roof balustrade, central glass banking hall skylight,
  // and FOUR iconic rounded corner bay-window turrets crowned with open-arched stone belvedere cupolas & ribbed domes!
  banco_mercantil() {
    const m = MAP.banco_mercantil;
    const STONE = "ashlar #dedcd4";
    const PLINTH = "stone #ceccc3";
    const TRIM = "stone #eceae2";
    const DOME = "slate #78757d";
    const GLASS = "glass #3b4b58";
    const WOOD = "paint #4b3528";
    const ROOF = "concrete #bab8b2";
    const y0 = m.skirt; // -1.5 m

    // Main freestanding Beaux-Arts block (p5: top=14 -> photo-accurate ~16.2 m cornice + 17.5 m balustrade!)
    const main = m.parts[5];
    prism(PLINTH, main.pts, y0, 4.6, { roof: STONE });
    prism(STONE, main.pts, 4.6, 16.0, { roof: ROOF });
    outsetBand(TRIM, main.pts, 4.45, 4.95, 0.22);
    outsetBand(TRIM, main.pts, 8.6, 8.95, 0.16);
    outsetBand(TRIM, main.pts, 12.4, 12.75, 0.16);
    outsetBand(TRIM, main.pts, 15.3, 16.15, 0.36); // rich dentiled cornice
    // Continuous stone balustraded roof parapet (16.0..17.4 m)
    walls(TRIM, main.pts, 16.0, 17.25);
    outsetBand(TRIM, main.pts, 17.05, 17.4, 0.14);

    // Arched ground-floor windows + 3 upper dark-wood Beaux-Arts window tiers with sculpted stone balconies
    addWindows(GLASS, main.pts, [[1.0, 3.8]], { spacing: 4.5, width: 2.1, minEdge: 6.0, trimMat: TRIM });
    addWindows(GLASS, main.pts, [[5.4, 7.9], [9.4, 11.7], [13.2, 15.0]],
      { spacing: 4.2, width: 1.6, minEdge: 6.0, shutterMat: WOOD, balconyMat: TRIM, trimMat: TRIM });

    // Central glazed atrium skylight (p4)
    const p4 = m.parts[4];
    hipRoof(GLASS, p4.pts, 16.0, 17.8, 0.25);

    // FOUR iconic rounded corner bay-window turrets & open-arched belvedere cupolas right on OSM parts p0, p1, p2, p3!
    for (let i = 0; i < 4; i++) {
      const p = m.parts[i];
      const cx = p.pts.reduce((t, q) => t + q[0], 0) / p.pts.length;
      const cy = p.pts.reduce((t, q) => t + q[1], 0) / p.pts.length;
      // Rounded projecting stone & glass bay turret rising from 4.5..16.2 m
      turned(STONE, cx, cy, [[y0, 1.7], [4.5, 1.7], [4.8, 1.95], [16.1, 1.95]], 12);
      turned(GLASS, cx, cy, [[5.4, 2.02], [7.8, 2.02]], 12, { cap: false, base: false });
      turned(GLASS, cx, cy, [[9.4, 2.02], [11.6, 2.02]], 12, { cap: false, base: false });
      turned(GLASS, cx, cy, [[13.2, 2.02], [15.0, 2.02]], 12, { cap: false, base: false });
      turned(TRIM, cx, cy, [[15.8, 2.22], [16.5, 2.22]], 12);
      // Open-arched octagonal stone belvedere cupola (16.5..20.4 m): 8 real slender stone piers!
      turned(TRIM, cx, cy, [[16.5, 1.85], [17.4, 1.85]], 8, { turn: PI / 8 });
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 2 * PI + PI / 8;
        const px = cx + 1.55 * cos(a), py = cy + 1.55 * sin(a);
        s.bar(TRIM, at(px, py, 17.3), at(px, py, 19.9), 0.30);
      }
      turned(TRIM, cx, cy, [[19.7, 1.95], [20.5, 2.12]], 8, { turn: PI / 8 });
      // Fish-scale gray-mauve ribbed belvedere dome (20.5..23.2 m)!
      turned(DOME, cx, cy, [[20.5, 1.92], [21.5, 1.78], [22.4, 1.28], [23.0, 0.50], [23.3, 0.14]], 12);
    }
  },

  // 16. Sede Histórica de la Fundación Botín — Calle Pedrueca (w736989124)
  // Photo-verified (File:Santander - Fundación Marcelino Botín.jpg):
  // Classic historic Santander manor house: pale gray ashlar stone ground floor, warm blush-terracotta pink upper stucco,
  // exposed gray stone corner quoins, continuous wrap-around 2nd-floor wrought-iron balcony, deep timber eaves & clay-tile hipped roof!
  fundacion_botin() {
    const m = MAP.fundacion_botin;
    const ASHLAR = "ashlar #cccac4";
    const PINK = "paint #e0bdae";
    const QUOIN = "ashlar #cbc5b8";
    const TRIM = "stone #ded8cc";
    const EAVES = "paint #6a5b4e";
    const TILE = "brick #a35d44";
    const GLASS = "glass #3f505d";
    const IRON = "metal #2c3035";
    const F = frame(8.1);
    const y0 = m.skirt; // -2.5 m

    for (const p of m.parts) {
      const top = p.top;
      prism(ASHLAR, p.pts, y0, 4.3, { roof: PINK });
      prism(PINK, p.pts, 4.3, top, { roof: TILE });
      // Projecting 2nd-floor stone balcony ledge + continuous black wrought-iron balcony rail
      outsetBand(TRIM, p.pts, 4.15, 4.45, 0.55);
      outsetBand(IRON, p.pts, 4.45, 5.35, 0.55, { capTop: false });
      // Deep timber overhanging eaves
      outsetBand(EAVES, p.pts, top - 0.35, top + 0.12, 0.48);
      // Ground-floor tall iron-grilled openings + 2 upper French balcony rows
      addWindows(GLASS, p.pts, [[0.8, 3.6]], { spacing: 3.6, width: 1.5, minEdge: 5.0 });
      addWindows(GLASS, p.pts, [[4.7, 7.6], ...(top >= 13 ? [[8.8, 11.8]] : [])],
        { spacing: 3.6, width: 1.4, minEdge: 5.0, balconyMat: IRON });
    }
    // Exposed ashlar stone corner quoin pilasters at the 4 main corners
    for (const [qu, qv] of [[-8.0, -8.8], [8.5, -8.8], [8.5, 8.8], [-8.0, 8.8]]) {
      F.box(QUOIN, qu - 0.55, qu + 0.55, qv - 0.55, qv + 0.55, 4.2, 14.0);
    }
    // Terracotta clay-tile hipped roof crowning the main block (14.0..17.2 m)
    F.hipBox(TILE, -8.4, 8.9, -9.2, 9.2, 14.0, 17.2, 3.2, 3.2);
    // Low pitched clay roofs over north & south annexes (p0, p1)
    F.hipBox(TILE, -8.3, 8.7, 8.7, 11.9, 11.0, 12.6, 1.4, 1.4);
    F.hipBox(TILE, -8.2, 8.6, -11.9, -8.9, 11.0, 12.6, 1.4, 1.4);
  },
};

function buildOne(key, outFile) {
  s = shape();
  draw[key]();
  const buf = glb(s);
  writeFileSync(outFile, buf);
  let tris = 0, minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of s.sets.values()) {
    tris += p.length / 9;
    for (let i = 0; i < p.length; i += 3) {
      minX = min(minX, p[i]); maxX = max(maxX, p[i]);
      minY = min(minY, p[i + 1]); maxY = max(maxY, p[i + 1]);
      minZ = min(minZ, p[i + 2]); maxZ = max(maxZ, p[i + 2]);
    }
  }
  return {
    key,
    tris,
    kb: +(buf.length / 1024).toFixed(1),
    w: +(maxX - minX).toFixed(1),
    d: +(maxZ - minZ).toFixed(1),
    y0: +minY.toFixed(1),
    y1: +maxY.toFixed(1),
    center: MAP[key].center,
  };
}

const SLUGS = {
  plaza_porticada_norte: "plaza-porticada-norte",
  delegacion_hacienda: "delegacion-de-hacienda-santander",
  delegacion_gobierno: "delegacion-del-gobierno-cantabria",
  delegacion_defensa: "delegacion-de-defensa-santander",
  banco_espana: "edificio-del-banco-de-espana",
  club_regatas: "real-club-de-regatas-de-santander",
  hotel_bahia: "hotel-bahia",
  los_reginas: "estacion-maritima-de-los-reginas",
  templete_pereda: "templete-de-los-jardines-de-pereda",
  biblioteca_municipal: "biblioteca-municipal-de-santander",
  mas_santander: "mas-santander",
  biblioteca_menendez_pelayo: "biblioteca-de-menendez-pelayo",
  casa_museo_menendez_pelayo: "casa-museo-de-menendez-pelayo",
  iglesia_jesuitas: "iglesia-de-los-jesuitas-santander",
  banco_mercantil: "edificio-del-banco-mercantil",
  fundacion_botin: "sede-historica-fundacion-botin",
};

const [, , arg1, arg2] = process.argv;
if (arg1 === "--all") {
  const outDir = arg2 || ".cache/glbs/center";
  mkdirSync(outDir, { recursive: true });
  for (const key of Object.keys(draw)) {
    const info = buildOne(key, join(outDir, `${SLUGS[key]}.glb`));
    console.log(`${SLUGS[key].padEnd(36)} | ${String(info.tris).padStart(5)} tris | ${String(info.kb).padStart(6)} KB | ${info.w}x${info.d}m | y=[${info.y0}..${info.y1}]m`);
  }
} else if (draw[arg1] && arg2) {
  const info = buildOne(arg1, arg2);
  console.log(`${info.key}: ${info.tris} triangles, ${info.y1} m tall (skirt ${info.y0} m), at ${info.center.join(", ")}`);
} else {
  console.error(`Usage:\n  node site/scripts/art/santander-center.mjs <name> <out.glb>\n  node site/scripts/art/santander-center.mjs --all <outDir>\nNames: ${Object.keys(draw).join(", ")}`);
  process.exit(1);
}
