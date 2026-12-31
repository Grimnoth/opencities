// Photo-verified 3D models of Santander's core tour & bay landmarks (.glb):
//   node site/scripts/art/santander.mjs <name> .cache/<name>.glb
// Names: magdalena, cathedral, casino, cabomayor, mouro
// Footprints come from OpenStreetMap (santander.json). Visual proportions, roof forms and materials
// were verified against openly licensed Wikimedia Commons photographs (see places/es/santander/SOURCES.md).
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv;
const s = shape();
const at = (e, n, y) => [e, y, -n];

const area = (p) => p.reduce((t, [x, y], i) => {
  const [a, b] = p[(i + 1) % p.length];
  return t + x * b - a * y;
}, 0) / 2;
const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);

const lid = (m, out, holes, y) => {
  const v = (p) => p.map(([a, b]) => new Vector2(a, b));
  const o = ccw(out);
  const h = holes.map((q) => [...ccw(q)].reverse());
  const all = [...o, ...h.flat()];
  for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) {
    const p = f.map((i) => all[i]);
    const tri = area(p) < 0 ? [...p].reverse() : p;
    s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
  }
};

const walls = (m, out, y0, y1) => {
  const o = ccw(out);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
  });
};

const prism = (m, out, y0, y1, { roof = m } = {}) => {
  walls(m, out, y0, y1);
  lid(roof, out, [], y1);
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

const shrink = (pts, factor) => {
  const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
  const cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  return pts.map(([x, y]) => [mix(cx, x, factor), mix(cy, y, factor)]);
};

const hipRoof = (m, out, y0, y1, inset = 0.6) => {
  const o = ccw(out);
  const top = shrink(o, inset);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    s.quad(m, at(...p, y0), at(...q, y0), at(...top[(i + 1) % top.length], y1), at(...top[i], y1));
  });
  lid(m, top, [], y1);
};

const orientedBox = (m, cx, cy, angle, lenU, lenV, y0, y1, { roof = m, gable = 0, roofMat = m } = {}) => {
  const ca = cos(angle), sa = sin(angle);
  const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
  const hu = lenU / 2, hv = lenV / 2;
  const corners = [pt(-hu, -hv), pt(hu, -hv), pt(hu, hv), pt(-hu, hv)];
  prism(m, corners, y0, y1, { roof: gable > 0 ? m : roof });
  if (gable > 0) {
    const [p0, p1, p2, p3] = corners;
    const r0 = pt(-hu, 0), r1 = pt(hu, 0);
    s.quad(roofMat, at(...p0, y1), at(...p1, y1), at(...r1, y1 + gable), at(...r0, y1 + gable));
    s.quad(roofMat, at(...p2, y1), at(...p3, y1), at(...r0, y1 + gable), at(...r1, y1 + gable));
    s.tri(m, at(...p3, y1), at(...p0, y1), at(...r0, y1 + gable));
    s.tri(m, at(...p1, y1), at(...p2, y1), at(...r1, y1 + gable));
  }
};

const addWindows = (glassMat, out, rows, { spacing = 3.4, width = 1.35, minEdge = 4.5, offset = 0.08, frameMat = null } = {}) => {
  const o = ccw(out);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1];
    const len = hypot(dx, dy);
    if (len < minEdge) return;
    const ux = dx / len, uy = dy / len;
    const nx = uy * offset, ny = -ux * offset;
    const count = max(1, floor((len - 1.4) / spacing));
    const step = (len - 1.4) / count;
    for (let k = 0; k < count; k++) {
      const c = 0.7 + (k + 0.5) * step;
      const a0 = [p[0] + ux * (c - width / 2) + nx, p[1] + uy * (c - width / 2) + ny];
      const a1 = [p[0] + ux * (c + width / 2) + nx, p[1] + uy * (c + width / 2) + ny];
      for (const [y0, y1] of rows) {
        if (frameMat) {
          const fw = width + 0.32;
          const f0 = [p[0] + ux * (c - fw / 2) + uy * (offset * 0.5), p[1] + uy * (c - fw / 2) - ux * (offset * 0.5)];
          const f1 = [p[0] + ux * (c + fw / 2) + uy * (offset * 0.5), p[1] + uy * (c + fw / 2) - ux * (offset * 0.5)];
          s.quad(frameMat, at(...f0, y0 - 0.16), at(...f1, y0 - 0.16), at(...f1, y1 + 0.16), at(...f0, y1 + 0.16));
        }
        s.quad(glassMat, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
      }
    }
  });
};

const pointInPoly = (pt, poly) => {
  const [px, py] = pt;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
};

// Closed 3D box extruded outward from edge p->q along unit tangent (ux,uy) and outward normal (nx,ny).
const edgeBox = (m, p, ux, uy, nx, ny, t0, t1, d0, d1, y0, y1, { back = d0 > 0.01, top = true, bottom = true, sides = true } = {}) => {
  if (t1 <= t0 + 0.02 || y1 <= y0 + 0.02 || d1 <= d0 + 0.01) return;
  const b0 = [p[0] + ux * t0 + nx * d0, p[1] + uy * t0 + ny * d0];
  const b1 = [p[0] + ux * t1 + nx * d0, p[1] + uy * t1 + ny * d0];
  const f0 = [p[0] + ux * t0 + nx * d1, p[1] + uy * t0 + ny * d1];
  const f1 = [p[0] + ux * t1 + nx * d1, p[1] + uy * t1 + ny * d1];
  s.quad(m, at(...f0, y0), at(...f1, y0), at(...f1, y1), at(...f0, y1));
  if (back) s.quad(m, at(...b1, y0), at(...b0, y0), at(...b0, y1), at(...b1, y1));
  if (top) s.quad(m, at(...b0, y1), at(...f0, y1), at(...f1, y1), at(...b1, y1));
  if (bottom) s.quad(m, at(...b0, y0), at(...b1, y0), at(...f1, y0), at(...f0, y0));
  if (sides) {
    s.quad(m, at(...b0, y0), at(...f0, y0), at(...f0, y1), at(...b0, y1));
    s.quad(m, at(...f1, y0), at(...b1, y0), at(...b1, y1), at(...f1, y1));
  }
};

const edgeQuad = (m, p, ux, uy, nx, ny, t0, t1, d, y0, y1) => {
  if (t1 <= t0 + 0.02 || y1 <= y0 + 0.02) return;
  const a0 = [p[0] + ux * t0 + nx * d, p[1] + uy * t0 + ny * d];
  const a1 = [p[0] + ux * t1 + nx * d, p[1] + uy * t1 + ny * d];
  s.quad(m, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
};

// Protruding 3D horizontal stone molding/cordon band with top & bottom return faces (zero z-fighting).
const cordonBand = (m, out, y0, y1, d = 0.28) => {
  const o = ccw(out);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
    if (len < 0.1) return;
    const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
    edgeBox(m, p, ux, uy, nx, ny, 0, len, 0, d, y0, y1, { back: false, sides: true });
  });
};

// Battered cliff/bastion wall skirt flaring outward by `flare` meters from yTop down to yBot.
const batteredSkirt = (m, out, yBot, yTop, flare = 1.1) => {
  const o = ccw(out);
  const n = o.length;
  const outBot = o.map((p, i) => {
    const prev = o[(i - 1 + n) % n], next = o[(i + 1) % n];
    const d0x = p[0] - prev[0], d0y = p[1] - prev[1], l0 = hypot(d0x, d0y) || 1;
    const d1x = next[0] - p[0], d1y = next[1] - p[1], l1 = hypot(d1x, d1y) || 1;
    const n0x = d0y / l0, n0y = -d0x / l0;
    const n1x = d1y / l1, n1y = -d1x / l1;
    const bx = n0x + n1x, by = n0y + n1y, bl = hypot(bx, by) || 1;
    const scale = min(1.5, 1 / max(0.55, (bx * n1x + by * n1y) / bl));
    return [p[0] + (bx / bl) * flare * scale, p[1] + (by / bl) * flare * scale];
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    s.quad(m, at(...outBot[i], yBot), at(...outBot[j], yBot), at(...o[j], yTop), at(...o[i], yTop));
  }
};

// Crenellated stone battlements on top of an octagonal tower (as seen on Palacio de la Magdalena).
const battlements = (m, tx, ty, r, y0, y1, sides = 8) => {
  const merlons = sides * 2;
  for (let i = 0; i < merlons; i++) {
    if (i % 2 === 1) continue;
    const a0 = ((i - 0.35) / merlons) * 2 * PI;
    const a1 = ((i + 0.35) / merlons) * 2 * PI;
    const rOut = r + 0.28, rIn = r - 0.25;
    const p = [
      [tx + rOut * cos(a0), ty + rOut * sin(a0)],
      [tx + rOut * cos(a1), ty + rOut * sin(a1)],
      [tx + rIn * cos(a1), ty + rIn * sin(a1)],
      [tx + rIn * cos(a0), ty + rIn * sin(a0)],
    ];
    prism(m, p, y0, y1);
  }
};

const draw = {

  // Palacio de la Magdalena (1909-1912): photo-verified from File:Palacio de la Magdalena.jpg.
  // Warm Escobedo ochre-sandstone masonry with bright pale limestone quoins & window frames,
  // FLAT-TOPPED CRENELLATED OCTAGONAL STONE TOWERS (not conical spires!), steep dark slate roofs,
  // deep burgundy-red Anglo-Norman half-timbered gables, tall stone chimneys & south balustrade terrace.
  magdalena() {
    const parts = MAP.magdalena.parts;
    const PLINTH = "stone #dcd6ca";
    const SKIRT_STONE = "stone #bdb6a8";
    const ASHLAR = "ashlar #cbbd9f";
    const QUOIN = "stone #e2dcd0";
    const SLATE = "slate #3b424c";
    const RED_GABLE = "paint #6d2a2d";
    const GLASS = "glass #3f5362";
    const sk = -3.6;

    const mainPoly = parts[2].pts;
    // Anchored headland stone foundation skirt + bright pale ashlar basement plinth + warm ochre Escobedo stone walls
    prism(SKIRT_STONE, mainPoly, sk, 0.0, { roof: PLINTH });
    prism(PLINTH, mainPoly, 0, 2.6, { roof: ASHLAR });
    prism(ASHLAR, mainPoly, 2.6, 11.4, { roof: SLATE });
    // Bright pale limestone stringcourses & eaves cornice
    walls(QUOIN, mainPoly, 2.5, 2.95);
    walls(QUOIN, mainPoly, 6.9, 7.25);
    walls(QUOIN, mainPoly, 11.0, 11.55);
    // Framed mullioned stone windows on both main stories
    addWindows(GLASS, mainPoly, [[3.5, 6.0], [7.6, 10.1]], { spacing: 3.6, width: 1.55, minEdge: 4.0, frameMat: QUOIN });

    // Steep dark Cantabrian slate hipped roof covering the exact Catastro outline
    hipRoof(SLATE, mainPoly, 11.4, 16.4, 0.56);

    // Main east-west & north cross-wing steep slate roofs
    orientedBox(ASHLAR, 2.0, -5.0, 0.04, 64, 15.0, 11.0, 11.8, { gable: 5.8, roofMat: SLATE });
    orientedBox(ASHLAR, 2.0, 8.0, PI / 2 + 0.04, 24, 17.0, 11.0, 12.2, { gable: 5.6, roofMat: SLATE });

    // Iconic Anglo-Norman gables along the south bay facade: pale stone east/west gables + deep burgundy half-timbered central gables
    orientedBox(ASHLAR, 32.5, -15.5, PI / 2, 8.5, 8.0, 2.6, 12.4, { gable: 5.2, roofMat: SLATE });
    orientedBox(RED_GABLE, -25.0, -15.5, PI / 2, 8.0, 7.0, 11.0, 13.6, { gable: 4.4, roofMat: SLATE });
    orientedBox(RED_GABLE, -37.0, -15.5, PI / 2, 7.5, 6.6, 11.0, 13.2, { gable: 4.0, roofMat: SLATE });
    orientedBox(QUOIN, 4.0, -14.8, PI / 2, 8.5, 7.5, 11.0, 14.5, { gable: 3.4, roofMat: SLATE });
    for (const gx of [-18, 22]) {
      orientedBox(ASHLAR, gx, 5.5, PI / 2, 7.5, 6.5, 11.0, 13.6, { gable: 3.4, roofMat: SLATE });
    }

    // Tall Escobedo stone chimneys with pale limestone caps
    for (const [cx, cy, ch] of [[-26, -6, 19.6], [-8, -2, 20.2], [8, 10, 19.8], [18, -6, 19.6], [33, -7, 19.2]]) {
      s.box(ASHLAR, cx, -cy, 1.4, 2.1, 12.5, ch);
      s.box(QUOIN, cx, -cy, 1.8, 2.5, ch, ch + 0.5);
    }

    // West entrance terrace/portico (part 1) anchored down to skirt
    prism(PLINTH, parts[1].pts, sk, 4.2, { roof: QUOIN });
    walls(QUOIN, parts[1].pts, 4.2, 5.1);

    // TWO ICONIC FLAT-TOPPED CRENELLATED OCTAGONAL STONE TOWERS (exact OSM positions!)
    // Tower 1 (west/main taller tower: part 3 at (-12.6, -16.2))
    const t1x = -12.6, t1y = -16.2;
    turned(PLINTH, t1x, t1y, [[sk, 3.9], [0, 3.8], [2.8, 3.75]], 8, { turn: PI / 8 });
    turned(ASHLAR, t1x, t1y, [[2.8, 3.65], [17.4, 3.6]], 8, { turn: PI / 8 });
    turned(QUOIN, t1x, t1y, [[7.0, 3.82], [7.35, 3.82]], 8, { turn: PI / 8 });
    turned(QUOIN, t1x, t1y, [[11.4, 3.82], [11.75, 3.82]], 8, { turn: PI / 8 });
    // Corbelled stone machicolation cornice + crenellated battlements (flat roof, NO pointed cone!)
    turned(QUOIN, t1x, t1y, [[16.8, 3.72], [17.4, 4.15], [18.1, 4.15]], 8, { turn: PI / 8 });
    battlements(QUOIN, t1x, t1y, 3.85, 18.1, 19.25, 8);
    // Small crenellated upper watch turret rising from the flat tower roof (visible in photo!)
    turned(ASHLAR, t1x, t1y, [[18.0, 1.65], [20.6, 1.65]], 8, { turn: PI / 8 });
    battlements(QUOIN, t1x, t1y, 1.62, 20.6, 21.3, 6);

    // Tower 2 (east octagonal crenellated tower: part 0 at (23.0, -17.2))
    const t2x = 23.0, t2y = -17.2;
    turned(PLINTH, t2x, t2y, [[sk, 3.0], [0, 2.9], [2.8, 2.85]], 8, { turn: PI / 8 });
    turned(ASHLAR, t2x, t2y, [[2.8, 2.78], [14.2, 2.75]], 8, { turn: PI / 8 });
    turned(QUOIN, t2x, t2y, [[7.0, 2.95], [7.3, 2.95]], 8, { turn: PI / 8 });
    turned(QUOIN, t2x, t2y, [[13.8, 2.95], [14.4, 3.22], [14.9, 3.22]], 8, { turn: PI / 8 });
    battlements(QUOIN, t2x, t2y, 2.95, 14.9, 15.85, 8);
    turned(SLATE, t2x, t2y, [[14.8, 1.35], [16.8, 1.35]], 8, { turn: PI / 8 });
    battlements(SLATE, t2x, t2y, 1.32, 16.8, 17.4, 6);

    // Tower windows on both octagonal towers
    for (const [tx, ty, r, ys] of [[t1x, t1y, 3.45, [4.2, 8.2, 12.8]], [t2x, t2y, 2.62, [4.2, 8.2, 11.4]]]) {
      for (const yw of ys) {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 2 * PI;
          const cx = tx + (r + 0.08) * cos(a), cy = ty + (r + 0.08) * sin(a);
          const sx = -sin(a) * 0.55, sy = cos(a) * 0.55;
          s.quad(GLASS, at(cx - sx, cy - sy, yw), at(cx + sx, cy + sy, yw), at(cx + sx, cy + sy, yw + 2.0), at(cx - sx, cy - sy, yw + 2.0));
        }
      }
    }

    // South grand balustrade terrace & ceremonial stone staircase overlooking the bay (anchored to sk)
    s.box(QUOIN, 4.0, 17.5, 22.0, 5.0, sk, 3.2);
    s.box(QUOIN, 4.0, 19.9, 22.0, 0.5, 3.2, 4.2);
    for (let step = 0; step < 5; step++) {
      s.box(QUOIN, 15.5, 16.5 + step * 0.75, 5.5, 2.2, sk, (5 - step) * 0.65);
    }
  },

  // Santander Cathedral (Catedral de Nuestra Señora de la Asunción + Iglesia del Cristo lower crypt bastion):
  // Photo-verified from File:Santander Cathedral 2021 - exterior panoramic.jpg & historic Iglesia del Cristo north facade.
  // Upper Gothic church in bright pale Cantabrian limestone + flat-topped 3-arch bell tower & espadaña +
  // octagonal central cimborio lantern + Gothic cloister, resting atop the monumental 12th-13th c. vaulted
  // ashlar stone Iglesia del Cristo crypt bastion on the Cerro de Somorrostro cliff (extending cleanly down to -13.8 m),
  // complete with stepped Gothic buttresses, splayed Romanesque/Gothic arched crypt portals (Puerta del Perdón) & lancets!
  cathedral() {
    const parts = MAP.cathedral.parts;
    const LIMESTONE = "ashlar #dfd8c8";
    const STONE = "stone #cbc2b0";
    const CRYPT_WALL = "ashlar #c2b7a2";
    const CRYPT_BASE = "stone #a99f8c";
    const BUTTRESS = "ashlar #cfc5b2";
    const ARCHIVOLT = "stone #b8ae9a";
    const TRIM = "stone #ebe5d8";
    const TILE = "brick #b57c5e";
    const GLASS = "glass #3f505c";
    const DARK = "paint #2d2c2e";
    const CRYPT_DARK = "paint #201f22";
    const GARDEN = "paint #587846";
    const IRON = "metal #34383e";
    const sk = -13.8;

    const nave = parts[0].pts;
    const east = parts[1].pts;
    const tower = parts[2].pts;
    const cloister = parts[3].pts;
    const allPolys = [nave, east, tower, cloister];

    // Check if an outward probe from an edge of partIdx is exposed exterior (not buried inside another part)
    const isExteriorEdge = (partIdx, p, q, nx, ny) => {
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      const probe = [mx + nx * 1.4, my + ny * 1.4];
      for (let j = 0; j < allPolys.length; j++) {
        if (j === partIdx) continue;
        if (pointInPoly(probe, allPolys[j])) return false;
      }
      return true;
    };

    // Monumental 3-tier stepped Gothic wall buttress rising from the Somorrostro bedrock (-13.8 m)
    const addGothicButtress = (p, ux, uy, nx, ny, tCenter, w, dBase, yBot, yTop) => {
      const hw = w / 2;
      // Tier 1: heavy fortified crypt bastion buttress (-13.8 .. +0.2 m)
      edgeBox(CRYPT_BASE, p, ux, uy, nx, ny, tCenter - hw * 1.12, tCenter + hw * 1.12, 0, dBase * 1.14, yBot, -7.8);
      edgeBox(BUTTRESS, p, ux, uy, nx, ny, tCenter - hw, tCenter + hw, 0, dBase, -7.8, 0.25);
      // Weathering setback cap at church floor level
      edgeBox(TRIM, p, ux, uy, nx, ny, tCenter - hw - 0.08, tCenter + hw + 0.08, 0, dBase + 0.14, 0.25, 0.65);
      if (yTop > 3.0) {
        // Tier 2: middle nave buttress (+0.65 .. +7.4 m)
        const yMid = min(yTop, 7.4);
        edgeBox(BUTTRESS, p, ux, uy, nx, ny, tCenter - hw * 0.88, tCenter + hw * 0.88, 0, dBase * 0.72, 0.65, yMid);
        edgeBox(TRIM, p, ux, uy, nx, ny, tCenter - hw * 0.94, tCenter + hw * 0.94, 0, dBase * 0.78, yMid, yMid + 0.34);
        if (yTop > 8.2) {
          // Tier 3: upper clerestory buttress (+7.74 .. yTop)
          edgeBox(LIMESTONE, p, ux, uy, nx, ny, tCenter - hw * 0.76, tCenter + hw * 0.76, 0, dBase * 0.48, yMid + 0.34, yTop);
          edgeBox(TRIM, p, ux, uy, nx, ny, tCenter - hw * 0.82, tCenter + hw * 0.82, 0, dBase * 0.54, yTop, yTop + 0.35);
        }
      }
    };

    // Splayed late-Romanesque / early-Gothic arched Iglesia del Cristo crypt portal (Puerta del Perdón style)
    const addCryptPortal = (p, ux, uy, nx, ny, tCenter, yFloor, w, h) => {
      const hw = w / 2;
      const springY = yFloor + h * 0.60;
      const archR = hw;
      // Wide stone threshold podium & steps anchored down to bedrock
      edgeBox(CRYPT_BASE, p, ux, uy, nx, ny, tCenter - hw - 1.35, tCenter + hw + 1.35, 0, 1.85, sk, yFloor + 0.15);
      edgeBox(TRIM, p, ux, uy, nx, ny, tCenter - hw - 1.45, tCenter + hw + 1.45, 0, 1.95, yFloor - 0.12, yFloor + 0.22);
      // Projecting gabled/corbelled ashlar portal avant-corps framing the archivolts
      edgeBox(BUTTRESS, p, ux, uy, nx, ny, tCenter - hw - 0.85, tCenter - hw, 0, 0.78, yFloor + 0.22, springY + archR + 0.75);
      edgeBox(BUTTRESS, p, ux, uy, nx, ny, tCenter + hw, tCenter + hw + 0.85, 0, 0.78, yFloor + 0.22, springY + archR + 0.75);
      edgeBox(TRIM, p, ux, uy, nx, ny, tCenter - hw - 0.96, tCenter + hw + 0.96, 0, 0.88, springY + archR + 0.75, springY + archR + 1.20);
      // Stepped semicircular Romanesque/Gothic archivolt hood built from radial stone voussoir segments
      const segs = 8;
      for (let k = 0; k < segs; k++) {
        const a0 = (k / segs) * PI, a1 = ((k + 1) / segs) * PI;
        const rIn = archR * 0.92, rMid = archR * 1.18, rOut = archR * 1.42;
        const c0 = cos(a0), s0 = sin(a0), c1 = cos(a1), s1 = sin(a1);
        const vPt = (r, ca, sa, d) => at(
          p[0] + ux * (tCenter + r * ca) + nx * d,
          p[1] + uy * (tCenter + r * ca) + ny * d,
          springY + r * sa
        );
        // Outer & inner stepped archivolt stone bands (front faces at +0.62 m and +0.44 m)
        s.quad(ARCHIVOLT, vPt(rMid, c1, s1, 0.62), vPt(rMid, c0, s0, 0.62), vPt(rOut, c0, s0, 0.62), vPt(rOut, c1, s1, 0.62));
        s.quad(TRIM, vPt(rIn, c1, s1, 0.44), vPt(rIn, c0, s0, 0.44), vPt(rMid, c0, s0, 0.44), vPt(rMid, c1, s1, 0.44));
        // Dark vaulted tympanum sector strictly offset at +0.22 m (outward CCW normal, zero z-fighting!)
        s.tri(CRYPT_DARK, at(p[0] + ux * tCenter + nx * 0.22, p[1] + uy * tCenter + ny * 0.22, springY), vPt(rIn, c0, s0, 0.22), vPt(rIn, c1, s1, 0.22));
      }
      // Deep shadowed recessed timber/iron crypt doorway beneath spring line (+0.22 m)
      edgeQuad(CRYPT_DARK, p, ux, uy, nx, ny, tCenter - hw * 0.92, tCenter + hw * 0.92, 0.22, yFloor + 0.22, springY + 0.05);
      // Inner splayed stone jamb shafts framing the recess (+0.44 m)
      edgeBox(ARCHIVOLT, p, ux, uy, nx, ny, tCenter - hw, tCenter - hw * 0.78, 0, 0.44, yFloor + 0.22, springY);
      edgeBox(ARCHIVOLT, p, ux, uy, nx, ny, tCenter + hw * 0.78, tCenter + hw, 0, 0.44, yFloor + 0.22, springY);
    };

    // Deep splayed Romanesque/Gothic vaulted crypt lancet window & blind relieving arch recess
    const addCryptLancet = (p, ux, uy, nx, ny, tCenter, yBot, yTop, w = 1.15) => {
      const hw = w / 2;
      // Projecting stone sill & recessed splayed jambs (+0.36 m)
      edgeBox(TRIM, p, ux, uy, nx, ny, tCenter - hw - 0.28, tCenter + hw + 0.28, 0, 0.42, yBot - 0.26, yBot);
      edgeBox(ARCHIVOLT, p, ux, uy, nx, ny, tCenter - hw - 0.24, tCenter - hw, 0, 0.34, yBot, yTop + 0.20);
      edgeBox(ARCHIVOLT, p, ux, uy, nx, ny, tCenter + hw, tCenter + hw + 0.24, 0, 0.34, yBot, yTop + 0.20);
      edgeBox(ARCHIVOLT, p, ux, uy, nx, ny, tCenter - hw - 0.28, tCenter + hw + 0.28, 0, 0.38, yTop + 0.10, yTop + 0.44);
      // Deep dark lancet embrasure (+0.20 m)
      edgeQuad(CRYPT_DARK, p, ux, uy, nx, ny, tCenter - hw, tCenter + hw, 0.20, yBot, yTop + 0.12);
    };

    // Build monolithic Iglesia del Cristo vaulted ashlar lower bastion (-13.8 .. 0.0 m) on any cathedral wing
    const addCryptBastion = (partIdx, poly, { buttressTop = 12.2, portals = false, lancets = true, yBaseTop = -7.8 } = {}) => {
      // Heavy battered bedrock base (-13.8 .. yBaseTop) + weathered 12th c. ashlar crypt story (yBaseTop .. 0.0 m)
      prism(CRYPT_BASE, poly, sk, yBaseTop, { roof: CRYPT_WALL });
      prism(CRYPT_WALL, poly, yBaseTop, 0.0, { roof: STONE });
      // Bold 3D water-table stone stringcourses separating bedrock plinth, Iglesia del Cristo crypt, and upper Cathedral
      cordonBand(TRIM, poly, -0.35, 0.22, 0.32);
      cordonBand(ARCHIVOLT, poly, yBaseTop - 0.25, yBaseTop + 0.22, 0.28);

      const o = ccw(poly);
      o.forEach((p, i) => {
        const q = o[(i + 1) % o.length];
        const dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
        if (len < 3.4) return;
        const ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
        if (!isExteriorEdge(partIdx, p, q, nx, ny)) return;

        // Place monumental stepped Gothic buttresses at bay rhythm along exterior walls
        const bayCount = max(1, floor(len / 7.2));
        const bayStep = len / bayCount;
        if (len >= 6.5) {
          for (let k = 0; k <= bayCount; k++) {
            const t = k === 0 ? 0.9 : k === bayCount ? len - 0.9 : k * bayStep;
            addGothicButtress(p, ux, uy, nx, ny, t, 1.35, 1.15, sk, buttressTop);
          }
        } else if (len >= 3.5) {
          addGothicButtress(p, ux, uy, nx, ny, len / 2, 1.15, 0.95, sk, buttressTop);
        }

        // North & East prominent crypt walls receive the historic arched Iglesia del Cristo portals (Puerta del Perdón!)
        const midX = (p[0] + q[0]) / 2, midY = (p[1] + q[1]) / 2;
        const isNorthCrypt = partIdx === 0 && ny > 0.65 && midY > 22 && len >= 10.5;
        const isEastCrypt = partIdx === 1 && nx > 0.65 && len >= 20.0;

        if (portals && isNorthCrypt) {
          // Iconic arched Puerta del Perdón / Iglesia del Cristo north entrance portal + flanking lancets
          const pFloor = -9.6;
          addCryptPortal(p, ux, uy, nx, ny, len * 0.5, pFloor, 3.4, 5.4);
          if (len >= 12.5) {
            addCryptLancet(p, ux, uy, nx, ny, len * 0.20, -6.2, -2.6, 1.05);
            addCryptLancet(p, ux, uy, nx, ny, len * 0.80, -6.2, -2.6, 1.05);
          }
        } else if (portals && isEastCrypt) {
          // Monumental east sanctuary bastion arcade: central arched crypt portal + vaulted Romanesque bays
          addCryptPortal(p, ux, uy, nx, ny, len * 0.5, -10.2, 3.2, 5.2);
          for (const frac of [0.18, 0.34, 0.66, 0.82]) {
            addCryptLancet(p, ux, uy, nx, ny, len * frac, -6.6, -2.8, 1.15);
          }
        } else if (lancets && len >= 7.0) {
          // Rhythmic deep-set vaulted Romanesque/Gothic crypt lancet openings between buttresses
          const nWin = max(1, min(5, bayCount));
          for (let k = 0; k < nWin; k++) {
            const t = (k + 0.5) * (len / nWin);
            addCryptLancet(p, ux, uy, nx, ny, t, -6.2, -2.8, 1.05);
          }
        }
      });
    };

    // Part 0: Main Gothic church nave + monumental Iglesia del Cristo north/east crypt bastion (-13.8 m)
    addCryptBastion(0, nave, { buttressTop: 12.6, portals: true, lancets: true });
    prism(STONE, nave, 0, 2.2, { roof: LIMESTONE });
    prism(LIMESTONE, nave, 2.2, 13.8, { roof: TILE });
    walls(TRIM, nave, 13.5, 14.3); // low stone cornice parapet
    addWindows(GLASS, nave, [[7.5, 11.2]], { spacing: 5.2, width: 1.35, minEdge: 6.0, offset: 0.16 });
    hipRoof(TILE, shrink(nave, 0.96), 13.6, 16.8, 0.45);

    // Three monumental dark Gothic pointed entrance arches & buttresses on the south-facing nave front (anchored to sk)
    for (const ax of [-12, -5.5, 1.0]) {
      s.box(DARK, ax, -3.6, 3.6, 1.2, 0, 5.2);
      s.box(STONE, ax - 2.3, -3.4, 1.2, 1.8, sk, 12.8); // Gothic wall buttress
    }

    // Prominent OCTAGONAL CENTRAL STONE CIMBORIO LANTERN + pedimented transept gable (signature silhouette!)
    const lcx = 5.5, lcy = 18.5;
    orientedBox(LIMESTONE, lcx, lcy - 5.0, 0.08, 12.0, 6.0, 13.0, 18.5, { gable: 2.8, roofMat: TILE });
    turned(LIMESTONE, lcx, lcy, [[13.5, 6.4], [22.8, 6.2]], 8, { turn: PI / 8 });
    turned(TRIM, lcx, lcy, [[22.4, 6.55], [23.1, 6.55]], 8, { turn: PI / 8 });
    // Arched windows on all 8 faces of the octagonal lantern
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI;
      const wx = lcx + 6.18 * cos(a), wy = lcy + 6.18 * sin(a);
      const sx = -sin(a) * 0.85, sy = cos(a) * 0.85;
      s.quad(GLASS, at(wx - sx, wy - sy, 16.8), at(wx + sx, wy + sy, 16.8), at(wx + sx, wy + sy, 20.8), at(wx - sx, wy - sy, 20.8));
      // Corner stone pinnacles on lantern
      const pa = a + PI / 8;
      turned(TRIM, lcx + 6.35 * cos(pa), lcy + 6.35 * sin(pa), [[22.8, 0.35], [24.6, 0.08]], 4);
    }
    // Low octagonal tiled dome cap + cross finial on cimborio
    turned(TILE, lcx, lcy, [[23.0, 6.1], [24.8, 3.5], [25.8, 0.4]], 8, { turn: PI / 8 });
    s.bar(IRON, at(lcx, lcy, 25.6), at(lcx, lcy, 28.2), 0.14);

    // Part 1: East apse/sanctuary wing over steep Calvo Sotelo slope (-13.8 m crypt bastion!)
    addCryptBastion(1, east, { buttressTop: 10.6, portals: true, lancets: true });
    prism(STONE, east, 0, 2.0, { roof: LIMESTONE });
    prism(LIMESTONE, east, 2.0, 11.4, { roof: TILE });
    addWindows(GLASS, east, [[4.5, 8.6]], { spacing: 4.5, width: 1.2, minEdge: 5.0, offset: 0.16 });
    hipRoof(TILE, east, 11.4, 13.6, 0.5);

    // Part 3: Gothic cloister surrounding green courtyard garth + fortified south slope bastion (-13.8 m)
    addCryptBastion(3, cloister, { buttressTop: 5.8, portals: false, lancets: true });
    prism(LIMESTONE, cloister, 0, 6.4, { roof: TILE });
    hipRoof(TILE, cloister, 6.4, 8.0, 0.68);
    lid(GARDEN, shrink(cloister, 0.46), [], 8.05);

    // Part 2: Iconic FLAT-TOPPED SQUARE STONE BELL TOWER (29.8 m total) anchored deep into Cerro de Somorrostro (-13.8 m)
    const tcx = tower.reduce((t, p) => t + p[0], 0) / tower.length;
    const tcy = tower.reduce((t, p) => t + p[1], 0) / tower.length;
    addCryptBastion(2, tower, { buttressTop: 14.5, portals: false, lancets: false });
    prism(STONE, tower, 0, 3.5, { roof: LIMESTONE });
    prism(LIMESTONE, tower, 3.5, 24.4, { roof: TILE });
    walls(TRIM, tower, 17.6, 18.1);
    walls(TRIM, tower, 24.0, 24.6);
    // Three dark arched belfry openings side by side on each face (matching real photo!)
    addWindows(DARK, tower, [[19.5, 22.8]], { spacing: 2.5, width: 1.25, minEdge: 5.0, offset: 0.16 });
    // Low flat roof behind cornice + central stone espadaña (bell-gable) rising to 28.4 m + iron cross to 29.8 m
    hipRoof(TILE, shrink(tower, 0.94), 24.4, 25.2, 0.4);
    s.box(LIMESTONE, tcx, -tcy, 4.2, 1.4, 24.4, 28.2);
    s.box(DARK, tcx, -tcy, 1.3, 1.55, 25.4, 27.3); // central upper bell arch
    s.box(TRIM, tcx, -tcy, 4.6, 1.6, 28.0, 28.5);
    s.bar(IRON, at(tcx, tcy, 28.4), at(tcx, tcy, 29.8), 0.14);
    s.bar(IRON, at(tcx - 0.65, tcy, 29.25), at(tcx + 0.65, tcy, 29.25), 0.12);
  },

  // Gran Casino Sardinero (1916): photo-verified from File:Gran Casino Sardinero, Santander.jpg.
  // Crisp bright WHITE symmetric Belle Époque horizontal facade (2 stories + white balustrade parapet),
  // central arched portico with double imperial staircase & attic pediment, flanked by two square-to-octagonal
  // bright white towers crowned by dark slate square Beaux-Arts cupolas & finials.
  casino() {
    const parts = MAP.casino.parts;
    const WHITE = "paint #f3f2ee";
    const TRIM = "paint #faf9f6";
    const PLINTH = "stone #ddd9d0";
    const SKIRT_STONE = "stone #c4bfb4";
    const SLATE = "slate #444b55";
    const TILE = "brick #b56c4d";
    const GLASS = "glass #465d6e";
    const LAMP = "lamp #ffebb8";
    const COPPER = "copper #5a8376";
    const sk = -6.0;

    // Keep the horizontal low Belle Époque proportion on the OSM footprint parts, anchored cleanly down to -6.0 m
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (i === 16) continue;
      // Keep main casino wings crisp, white, horizontal with low recessed terracotta roofs behind white balustrades
      const top = min(p.top, 12.0);
      const baseTop = min(2.2, top);
      prism(SKIRT_STONE, p.pts, sk, 0.0, { roof: PLINTH });
      prism(PLINTH, p.pts, 0, baseTop, { roof: WHITE });
      if (top > baseTop) {
        prism(WHITE, p.pts, baseTop, top, { roof: TILE });
        walls(TRIM, p.pts, top - 0.35, top + 0.75); // white roof balustrade parapet
        if (top >= 7.0) {
          const rows = top >= 10.5 ? [[3.2, 6.2], [7.4, 9.8]] : [[3.0, 5.8]];
          addWindows(GLASS, p.pts, rows, { spacing: 3.6, width: 1.65, minEdge: 5.0 });
          hipRoof(TILE, shrink(p.pts, 0.92), top, top + 1.4, 0.65);
        }
      }
    }

    // Two iconic bright white Belle Époque corner towers with dark slate Beaux-Arts cupolas!
    // East tower (part 16 at (37.8, 8.5)) & West front tower ((-23.2, 9.2))
    for (const [tx, ty] of [[37.8, 8.5], [-23.2, 9.2]]) {
      const w = 8.4;
      s.box(SKIRT_STONE, tx, -ty, w + 0.5, w + 0.5, sk, 0.0);
      s.box(PLINTH, tx, -ty, w + 0.4, w + 0.4, 0, 2.6);
      s.box(WHITE, tx, -ty, w, w, 2.6, 17.6);
      // Decorative white horizontal cornices & corner pilasters
      s.box(TRIM, tx, -ty, w + 0.7, w + 0.7, 10.8, 11.4);
      s.box(TRIM, tx, -ty, w + 0.9, w + 0.9, 17.2, 18.0);
      // Corner turret urns on top of tower cornice
      for (const sx of [-3.9, 3.9]) for (const sy of [-3.9, 3.9]) {
        turned(TRIM, tx + sx, ty + sy, [[18.0, 0.65], [19.4, 0.45], [20.1, 0.15]], 6);
      }
      // Tall arched windows on all 4 sides of each tower
      const hw = w / 2 + 0.08;
      for (const yw of [4.2, 8.2, 12.6]) {
        s.quad(GLASS, at(tx - 1.2, ty + hw, yw), at(tx + 1.2, ty + hw, yw), at(tx + 1.2, ty + hw, yw + 2.8), at(tx - 1.2, ty + hw, yw + 2.8));
        s.quad(GLASS, at(tx + 1.2, ty - hw, yw), at(tx - 1.2, ty - hw, yw), at(tx - 1.2, ty - hw, yw + 2.8), at(tx + 1.2, ty - hw, yw + 2.8));
        s.quad(GLASS, at(tx + hw, ty + 1.2, yw), at(tx + hw, ty - 1.2, yw), at(tx + hw, ty - 1.2, yw + 2.8), at(tx + hw, ty + 1.2, yw + 2.8));
        s.quad(GLASS, at(tx - hw, ty - 1.2, yw), at(tx - hw, ty + 1.2, yw), at(tx - hw, ty + 1.2, yw + 2.8), at(tx - hw, ty - 1.2, yw + 2.8));
      }
      // Dark slate Beaux-Arts curved dome cupola + lantern finial
      turned(SLATE, tx, ty, [
        [17.9, 4.35],
        [19.2, 4.15],
        [20.8, 3.4],
        [22.4, 2.05],
        [23.3, 0.95],
      ], 12);
      turned(LAMP, tx, ty, [[23.2, 0.65], [24.0, 0.65]], 8);
      turned(SLATE, tx, ty, [[24.0, 0.8], [24.8, 0.25]], 8);
      s.bar(COPPER, at(tx, ty, 24.7), at(tx, ty, 26.2), 0.12);
    }

    // Grand central Belle Époque pediment & double imperial front staircase facing Plaza de Italia (+Y)
    orientedBox(SKIRT_STONE, 7.2, 10.5, 0.0, 14.7, 8.7, sk, 0.0, { roof: PLINTH });
    orientedBox(WHITE, 7.2, 10.5, 0.0, 14.5, 8.5, 0, 15.2, { roof: WHITE });
    orientedBox(TRIM, 7.2, 14.6, 0.0, 13.0, 1.8, 14.5, 16.0, { gable: 3.2, roofMat: TRIM });
    // Central grand glass entrance bay + double staircase terrace anchored cleanly down to -6.0 m
    s.quad(GLASS, at(4.4, 14.85, 4.0), at(10.0, 14.85, 4.0), at(10.0, 14.85, 11.2), at(4.4, 14.85, 11.2));
    s.box(SKIRT_STONE, 7.2, -16.8, 11.7, 4.2, sk, 0.0);
    s.box(TRIM, 7.2, -16.8, 11.5, 4.0, 0, 3.4);
    for (let st = 0; st < 5; st++) {
      s.box(TRIM, 1.0 - st * 0.9, -16.8, 1.2, 3.2, sk, (5 - st) * 0.65);
      s.box(TRIM, 13.4 + st * 0.9, -16.8, 1.2, 3.2, sk, (5 - st) * 0.65);
    }
  },

  // Cabo Mayor Lighthouse (1839): photo-verified from File:Faro de Cabo Mayor en Santander.jpg.
  // 30 m EXPOSED WEATHERED GRAY-BEIGE ASHLAR STONE cylindrical tower on a square stone base,
  // WHITE upper watch room drum, dark gallery & lantern with glowing beacon, plus pale gray-roofed
  // keeper's house and white modern Art Center wing anchored onto a monumental rocky/ashlar cliff plinth (-12.8 m).
  cabomayor() {
    const parts = MAP.cabomayor.parts;
    const ASHLAR = "ashlar #aaa69c";
    const BASE = "stone #c4bfb4";
    const CLIFF_MASONRY = "ashlar #989388";
    const CLIFF_ROCK = "stone #847f76";
    const WHITE = "paint #efede8";
    const ROOF_GRAY = "slate #8e908a";
    const IRON = "metal #353940";
    const GLASS = "glass #465b6b";
    const LAMP = "lamp #ffebb8";
    const sk = -12.8;

    // Part 0: curved masonry cliff bastion & battered rocky/ashlar headland cliff plinth down to -12.8 m
    batteredSkirt(CLIFF_ROCK, parts[0].pts, sk, -4.2, 1.4);
    prism(CLIFF_MASONRY, parts[0].pts, -4.2, 0.0, { roof: BASE });
    cordonBand(BASE, parts[0].pts, -0.35, 0.25, 0.34);
    prism(BASE, parts[0].pts, 0, 3.2, { roof: BASE });
    walls(ASHLAR, parts[0].pts, 3.2, 4.0);

    // 30 m weathered ashlar stone cylindrical tower at (-14.6, 12.2) anchored deep into headland cliff (-12.8 m)
    const tx = -14.6, ty = 12.2;
    s.box(CLIFF_MASONRY, tx, -ty, 9.4, 9.4, sk, 0.0);
    s.box(BASE, tx, -ty, 8.8, 8.8, 0, 5.2);
    s.box(ASHLAR, tx, -ty, 9.2, 9.2, 4.8, 5.4);
    // Main exposed gray-beige ashlar stone cylindrical shaft
    turned(ASHLAR, tx, ty, [
      [5.2, 3.45],
      [13.0, 3.05],
      [21.8, 2.65],
    ], 24);
    // Stone belt rings
    for (const yb of [11.5, 21.4]) {
      const rb = mix(3.45, 2.65, (yb - 5.2) / 16.6) + 0.16;
      turned(BASE, tx, ty, [[yb, rb], [yb + 0.42, rb]], 24);
    }
    // Small staircase slit windows
    for (const [ang, yw] of [[0.5, 8.5], [2.1, 13.2], [3.7, 17.5]]) {
      const r = mix(3.45, 2.65, (yw - 5.2) / 16.6) + 0.07;
      const cx = tx + r * cos(ang), cy = ty + r * sin(ang);
      const sx = -sin(ang) * 0.36, sy = cos(ang) * 0.36;
      s.quad(GLASS, at(cx - sx, cy - sy, yw), at(cx + sx, cy + sy, yw), at(cx + sx, cy + sy, yw + 1.3), at(cx - sx, cy - sy, yw + 1.3));
    }
    // Lower stone balcony + distinctive WHITE upper watch drum (matching photo!)
    turned(BASE, tx, ty, [[21.8, 2.7], [22.6, 3.45], [23.1, 3.45]], 24);
    turned(WHITE, tx, ty, [[23.1, 2.55], [25.6, 2.55]], 24);
    turned(BASE, tx, ty, [[25.5, 2.6], [26.0, 3.05], [26.3, 3.05]], 24);
    turned(IRON, tx, ty, [[26.3, 2.95], [27.15, 2.95]], 24, { cap: false, base: false });
    // Lantern room with glowing beacon + dark iron cupola reaching 30.0 m
    turned(LAMP, tx, ty, [[26.3, 1.3], [28.0, 1.3]], 16);
    turned(GLASS, tx, ty, [[26.3, 1.6], [28.1, 1.6]], 16, { cap: false, base: false });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI;
      s.bar(IRON, at(tx + 1.64 * cos(a), ty + 1.64 * sin(a), 26.25), at(tx + 1.64 * cos(a), ty + 1.64 * sin(a), 28.15), 0.1);
    }
    turned(IRON, tx, ty, [[28.1, 1.78], [28.6, 1.62], [29.2, 0.95], [29.5, 0.2]], 20);
    s.bar(IRON, at(tx, ty, 29.4), at(tx, ty, 30.0), 0.08);

    // Part 1: Keeper's house / Art Center anchored cleanly onto battered cliff plinth down to -12.8 m
    const house = parts[1].pts;
    batteredSkirt(CLIFF_ROCK, house, sk, -4.2, 1.2);
    prism(CLIFF_MASONRY, house, -4.2, 0.0, { roof: BASE });
    cordonBand(BASE, house, -0.30, 0.20, 0.28);
    prism(BASE, house, 0, 1.4, { roof: WHITE });
    prism(WHITE, house, 1.4, 6.2, { roof: ROOF_GRAY });
    addWindows(GLASS, house, [[2.2, 4.4]], { spacing: 3.6, width: 1.4 });
    hipRoof(ROOF_GRAY, house, 6.2, 8.6, 0.42);
  },

  // Mouro Island Lighthouse (1860): 18.4 m white conical stone tower on Mouro Island + stone annex anchored to -4.2 m.
  mouro() {
    const parts = MAP.mouro.parts;
    const WHITE = "paint #efece3";
    const STONE = "ashlar #c8c1b2";
    const ROCK = "stone #959086";
    const ROOF_GRAY = "slate #828582";
    const IRON = "metal #353940";
    const GLASS = "glass #4a5e6d";
    const LAMP = "lamp #ffebb8";
    const sk = -4.2;

    batteredSkirt(ROCK, parts[0].pts, sk, -0.3, 0.65);
    prism(STONE, parts[0].pts, -0.3, 4.2, { roof: ROOF_GRAY });
    hipRoof(ROOF_GRAY, parts[0].pts, 4.2, 5.4, 0.55);

    const tx = -7.8, ty = 0.0;
    turned(ROCK, tx, ty, [[sk, 5.0], [-0.2, 4.45]], 16);
    turned(STONE, tx, ty, [[-0.2, 4.25], [4.5, 3.8]], 16);
    turned(WHITE, tx, ty, [[4.5, 2.75], [13.8, 1.65]], 20);
    turned(STONE, tx, ty, [[13.8, 1.7], [14.4, 2.3], [14.7, 2.3]], 20);
    turned(IRON, tx, ty, [[14.7, 2.22], [15.5, 2.22]], 20, { cap: false, base: false });
    turned(LAMP, tx, ty, [[14.7, 1.0], [16.6, 1.0]], 14);
    turned(GLASS, tx, ty, [[14.7, 1.25], [16.65, 1.25]], 14, { cap: false, base: false });
    turned(IRON, tx, ty, [[16.65, 1.38], [17.2, 1.15], [17.8, 0.45], [18.4, 0.06]], 16);
  },
};

if (!draw[which]) {
  console.error(`Unknown landmark: ${which}`);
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
