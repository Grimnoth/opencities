// 24 zero-z-fighting architectural models: complete Calle Castelar seafront (18 buildings) + 6 mythic Santander landmarks:
//   node site/scripts/art/santander-castelar-mythic.mjs <key> <out.glb>
// Covers: Calle Castelar 1-43 & Hotel Vincci Puertochico, Ateneo de Santander, Cámara de Comercio de Cantabria,
// Cine Los Ángeles, Parroquia de San José Obrero (Tetuán), Gran Nave de Andenes Renfe (w66334287),
// and Pasarela Peatonal atirantada de Calle Alta — Carlos Haya.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-castelar-mythic.json", import.meta.url), "utf8"));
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
// Zero-z-fighting protruding 3D cornice/band helper (+0.18 m outward along edge normals + top/bottom return lips)
const walls = (m, out, y0, y1, d = 0.18) => {
  const o = ccw(out);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length], dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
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
const centroid = (pts) => [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length];
const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };

const addWindows = (glassMat, out, rows, { spacing = 3.1, width = 1.38, minEdge = 4.2, offset = 0.16 } = {}) => {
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

const addGalerias = (frameMat, glassMat, out, y0, y1, { spacing = 5.4, width = 2.3, depth = 0.72, minEdge = 7.0 } = {}) => {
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

const CASTELAR_WALLS = ["wall #f3efe6", "stone #dfd4c0", "wall #ece4d5", "stone #d5c2a3", "wall #f6f4ee"];
const P = {
  plinth: "stone #ada494",
  stone: "stone #dcd4c4",
  sandstone: "stone #d5c2a2",
  cream: "wall #f0ebe0",
  white: "wall #f6f4ee",
  brick: "brick #a8644c",
  slate: "roof #3f4650",
  tile: "roof #a65c40",
  zinc: "metal #7d8690",
  steel: "metal #3b424a",
  whiteSteel: "metal #e8ecef",
  glass: "glass #3f5a6e",
  skyGlass: "glass #7598ad",
  shop: "glass #2a3e4e"
};

if (!which || !MAP[which]) {
  console.error("Usage: node santander-castelar-mythic.mjs <key> <out.glb>");
  process.exit(1);
}

const m = MAP[which];
const sk = m.skirt;
const r = hash(m.id);

switch (m.kind) {
  case "castelar_palace": {
    const wall = CASTELAR_WALLS[floor(r * CASTELAR_WALLS.length)];
    const roof = r < 0.70 ? P.slate : P.tile;
    for (const p of m.parts) {
      const top = min(max(p.top, 16.5), 27.5);
      prism(P.plinth, p.pts, sk, 3.8, { roof: wall });
      addWindows(P.shop, p.pts, [[0.5, 3.1]], { spacing: 3.6, width: 2.1, minEdge: 5.0 });
      prism(wall, p.pts, 3.8, top, { roof });
      walls(P.white, p.pts, 3.65, 4.02);
      walls(P.white, p.pts, top - 0.45, top + 0.3);
      const rows = [];
      for (let y = 4.8; y + 1.9 <= top - 0.7; y += 3.2) rows.push([y, y + 1.85]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.1, width: 1.38 });
      if (top >= 13) addGalerias(P.white, P.glass, p.pts, 4.15, top - 0.55);
      if (top >= 10) hipRoof(roof, p.pts, top + 0.25, top + 3.2, 0.55);
    }
    break;
  }

  case "ateneo_historic":
  case "historic_civic": {
    for (const p of m.parts) {
      const top = min(max(p.top, 17.5), 24.5);
      prism(P.plinth, p.pts, sk, 3.8, { roof: P.sandstone });
      addWindows(P.shop, p.pts, [[0.5, 3.1]], { spacing: 3.4, width: 2.0, minEdge: 5.0 });
      prism(P.sandstone, p.pts, 3.8, top, { roof: P.slate });
      walls(P.cream, p.pts, 3.65, 4.05);
      walls(P.cream, p.pts, top - 0.5, top + 0.35);
      const rows = [];
      for (let y = 4.9; y + 1.9 <= top - 0.7; y += 3.2) rows.push([y, y + 1.9]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.1, width: 1.4 });
      addGalerias(P.white, P.glass, p.pts, 4.2, top - 0.55);
      hipRoof(P.slate, p.pts, top + 0.25, top + 3.4, 0.52);
    }
    break;
  }

  case "historic_cinema": {
    for (const p of m.parts) {
      const top = min(max(p.top, 16.5), 23.0);
      prism(P.steel, p.pts, sk, 4.2, { roof: P.cream });
      addWindows(P.skyGlass, p.pts, [[0.6, 3.4]], { spacing: 3.2, width: 2.2, minEdge: 5.0 });
      walls(P.whiteSteel, p.pts, 3.85, 4.35, 0.45); // classic projecting cinema marquee canopy!
      prism(P.cream, p.pts, 4.2, top, { roof: P.slate });
      walls(P.white, p.pts, top - 0.45, top + 0.3);
      const rows = [];
      for (let y = 5.4; y + 1.9 <= top - 0.7; y += 3.2) rows.push([y, y + 1.85]);
      addWindows(P.glass, p.pts, rows, { spacing: 3.2, width: 1.4 });
      hipRoof(P.slate, p.pts, top + 0.25, top + 3.0, 0.56);
    }
    break;
  }

  case "parish_church": {
    let main = m.parts[0];
    for (const p of m.parts) {
      const top = min(max(p.top, 13.5), 20.0);
      if (top > main.top) main = p;
      prism(P.plinth, p.pts, sk, 2.5, { roof: P.stone });
      prism(P.stone, p.pts, 2.5, top, { roof: P.tile });
      walls(P.cream, p.pts, top - 0.45, top + 0.28);
      addWindows(P.glass, p.pts, [[4.5, 9.0]], { spacing: 4.0, width: 1.35 });
      hipRoof(P.tile, p.pts, top + 0.2, top + 3.8, 0.44);
    }
    const [cx, cy] = centroid(main.pts), top = min(max(main.top, 13.5), 20.0);
    turned(P.stone, cx, cy, [[sk, 2.8], [top + 8.5, 2.4]], 4, { turn: PI / 4 });
    turned(P.tile, cx, cy, [[top + 8.5, 2.9], [top + 12.2, 0.2]], 4, { turn: PI / 4 });
    break;
  }

  // Massive historic Renfe/ADIF vaulted iron-and-glass railway train hall (w66334287, 260 x 118 m!)
  case "grand_train_hall": {
    for (const p of m.parts) {
      const h = 11.8;
      const o = ccw(p.pts);
      // Structural perimeter steel piers + side eaves so trains enter cleanly underneath (--open)
      for (let i = 0; i < o.length; i++) {
        const a = o[i], b = o[(i + 1) % o.length], len = hypot(b[0] - a[0], b[1] - a[1]);
        const steps = max(1, floor(len / 14));
        for (let k = 0; k < steps; k++) {
          const x = mix(a[0], b[0], k / steps), y = mix(a[1], b[1], k / steps);
          prism(P.steel, [[x - 0.45, y - 0.45], [x + 0.45, y - 0.45], [x + 0.45, y + 0.45], [x - 0.45, y + 0.45]], sk, h);
        }
      }
      prism(P.zinc, p.pts, h - 0.7, h + 0.4, { roof: P.zinc });
      hipRoof(P.zinc, p.pts, h + 0.4, h + 4.4, 0.68);
      hipRoof(P.skyGlass, shrink(p.pts, 0.62), h + 4.3, h + 6.4, 0.48);
    }
    break;
  }

  // Iconic white cable-stayed pedestrian bridge & panoramic elevator tower over Santander's railway tracks
  // (Pasarela Peatonal de Calle Alta — Carlos Haya): terrain-fitted against scene.hills (bearing 62 deg NNE-SSW).
  // South/low Carlos Haya glazed elevator tower rises cleanly from y = -4.5 m up to deck height (15.6 m above g0 / ~16.1 m above low end);
  // white cable-stayed deck spans 104 m cleanly ABOVE the railway tracks & hillside slope, landing smoothly on the Calle Alta upper abutment!
  case "cable_bridge": {
    const ang = (62 * PI) / 180, ca = cos(ang), sa = sin(ang);
    const pt2 = (u, v) => [u * ca - v * sa, u * sa + v * ca];
    const pt = (u, v, y) => at(u * ca - v * sa, u * sa + v * ca, y);
    const boxUV = (mat, u0, u1, v0, v1, y0, y1, roof = mat) => {
      const poly = [pt2(u0, v0), pt2(u1, v0), pt2(u1, v1), pt2(u0, v1)];
      prism(mat, poly, y0, y1, { roof });
    };

    const yFoot = -4.5;
    const deckY = 16.2, deckBot = 15.50;
    const uSouth = -50.0, uNorth = 52.0, hw = 2.3;

    // 1. White steel box-girder cable-stayed deck spanning cleanly above tracks & cliff (u = -50..+52.0 m)
    boxUV(P.whiteSteel, uSouth, uNorth, -hw, hw, deckBot, deckY, P.stone);
    // Crisp lower longitudinal steel edge fascia beams along both deck edges
    boxUV(P.steel, uSouth, uNorth, -hw - 0.14, -hw + 0.04, deckBot + 0.06, deckY - 0.08, P.steel);
    boxUV(P.steel, uSouth, uNorth, hw - 0.04, hw + 0.14, deckBot + 0.06, deckY - 0.08, P.steel);
    // Solid 3D translucent sky-glass wind screens + white steel top handrail & rhythmic guardrail posts (zero z-fighting)
    boxUV(P.skyGlass, uSouth + 2.5, uNorth, -hw - 0.04, -hw + 0.08, deckY + 0.10, deckY + 1.48, P.skyGlass);
    boxUV(P.skyGlass, uSouth + 2.5, uNorth, hw - 0.08, hw + 0.04, deckY + 0.10, deckY + 1.48, P.skyGlass);
    boxUV(P.whiteSteel, uSouth + 2.5, uNorth, -hw - 0.08, -hw + 0.12, deckY + 1.48, deckY + 1.62, P.whiteSteel);
    boxUV(P.whiteSteel, uSouth + 2.5, uNorth, hw - 0.12, hw + 0.08, deckY + 1.48, deckY + 1.62, P.whiteSteel);
    for (let u = uSouth + 4; u <= uNorth; u += 6.0) {
      s.bar(P.whiteSteel, pt(u, -hw, deckY), pt(u, -hw, deckY + 1.62), 0.14);
      s.bar(P.whiteSteel, pt(u, hw, deckY), pt(u, hw, deckY + 1.62), 0.14);
    }

    // 2. South / Low Carlos Haya Panoramic Glazed Elevator Tower & Access Stair (anchored cleanly down to y = -4.5 m!)
    const elU0 = -52.4, elU1 = -47.6, elV0 = -2.4, elV1 = 2.4;
    // Deep concrete foundation plinth (-4.5 .. 0.35 m)
    boxUV(P.plinth, elU0 - 0.5, elU1 + 0.5, elV0 - 0.5, elV1 + 0.5, yFoot, 0.35, P.stone);
    // Ground-level Carlos Haya covered entry lobby canopy
    boxUV(P.whiteSteel, elU0 - 2.6, elU0 + 0.2, elV0 - 0.6, elV1 + 0.6, 3.2, 3.65, P.zinc);
    s.bar(P.steel, pt(elU0 - 2.3, elV0 - 0.3, yFoot), pt(elU0 - 2.3, elV0 - 0.3, 3.2), 0.24);
    s.bar(P.steel, pt(elU0 - 2.3, elV1 + 0.3, yFoot), pt(elU0 - 2.3, elV1 + 0.3, 3.2), 0.24);
    // Panoramic sky-glass elevator shaft core (0.35 .. 19.8 m) framed by bold white steel corner columns & mullion rings
    boxUV(P.skyGlass, elU0 + 0.25, elU1 - 0.25, elV0 + 0.25, elV1 - 0.25, 0.35, 19.8, P.skyGlass);
    for (const cu of [elU0, elU1]) for (const cv of [elV0, elV1]) {
      s.bar(P.whiteSteel, pt(cu, cv, yFoot), pt(cu, cv, 20.3), 0.42);
    }
    for (let y = 3.6; y <= 19.6; y += 3.2) {
      boxUV(P.whiteSteel, elU0 - 0.08, elU1 + 0.08, elV0 - 0.08, elV1 + 0.08, y - 0.16, y + 0.16, P.whiteSteel);
    }
    // Overhanging white elevator penthouse roof slab & upper bridge vestibule landing
    boxUV(P.whiteSteel, elU0 - 0.45, elU1 + 0.65, elV0 - 0.45, elV1 + 0.45, 19.8, 20.45, P.zinc);
    boxUV(P.whiteSteel, elU1 - 0.2, elU1 + 2.4, -hw, hw, deckBot, deckY, P.stone);

    // Adjacent open white-steel switchback access stair tower beside elevator (v = +2.4..+5.4 m, anchored to -4.5 m!)
    const stU0 = -52.2, stU1 = -44.2, stV0 = 2.4, stV1 = 5.4;
    boxUV(P.plinth, stU0 - 0.3, stU1 + 0.3, stV0, stV1 + 0.3, yFoot, 0.25, P.stone);
    for (const cu of [stU0, stU1]) for (const cv of [stV0 + 0.2, stV1]) {
      s.bar(P.whiteSteel, pt(cu, cv, yFoot), pt(cu, cv, deckY + 1.2), 0.28);
    }
    // Four ascending switchback flights + landings from ground (0.25 m) up to deckY (16.2 m)
    const flightStep = (deckY - 0.25) / 4;
    for (let k = 0; k < 4; k++) {
      const yA = 0.25 + k * flightStep, yB = 0.25 + (k + 1) * flightStep;
      const even = k % 2 === 0;
      const vRun = even ? stV0 + 0.9 : stV1 - 0.9;
      s.bar(P.whiteSteel, pt(even ? stU0 + 0.5 : stU1 - 0.5, vRun, yA), pt(even ? stU1 - 0.5 : stU0 + 0.5, vRun, yB), 1.35, 0.32);
      const uLand = even ? stU1 - 0.9 : stU0 + 0.9;
      boxUV(P.stone, uLand - 0.9, uLand + 0.9, stV0 + 0.1, stV1 - 0.1, yB - 0.25, yB, P.stone);
    }

    // 3. Iconic Tilted White Cable-Stayed A-Frame Pylon (u = -12 m over flat rail-yard floor, anchored down to -4.5 m!)
    const pyU = -12.0, pyApexU = -16.5, pyTopY = 35.0;
    boxUV(P.plinth, pyU - 1.6, pyU + 1.6, -hw - 1.9, -hw - 0.2, yFoot, 1.2, P.stone);
    boxUV(P.plinth, pyU - 1.6, pyU + 1.6, hw + 0.2, hw + 1.9, yFoot, 1.2, P.stone);
    s.bar(P.whiteSteel, pt(pyU, -hw - 1.05, yFoot), pt(pyApexU, 0, pyTopY), 0.78);
    s.bar(P.whiteSteel, pt(pyU, hw + 1.05, yFoot), pt(pyApexU, 0, pyTopY), 0.78);
    // Horizontal white cross-portal beams tying A-frame legs beneath deck & above walkway
    s.bar(P.whiteSteel, pt(pyU - 1.8, -hw - 0.4, 14.9), pt(pyU - 1.8, hw + 0.4, 14.9), 0.55);
    s.bar(P.whiteSteel, pt(pyU - 3.1, -1.65, 25.4), pt(pyU - 3.1, 1.65, 25.4), 0.45);
    // Symmetric fan of taut steel stay cables anchored to upper masthead (y = 29.6..34.4 m)
    const stays = [
      [-42, 34.1], [-34, 32.9], [-26, 31.7], [-18, 30.5],
      [-2, 29.9], [6, 30.7], [14, 31.5], [22, 32.3], [30, 33.1], [38, 33.9], [46, 34.5],
    ];
    for (const [su, ay] of stays) {
      const t = (ay - yFoot) / (pyTopY - yFoot);
      const au = mix(pyU, pyApexU, t);
      s.bar(P.steel, pt(au, -0.25, ay), pt(su, -hw, deckY - 0.05), 0.09);
      s.bar(P.steel, pt(au, 0.25, ay), pt(su, hw, deckY - 0.05), 0.09);
    }

    // 4. Intermediate Slender V-Support Pier at cliff toe (u = +24 m, relG ~+1 m, anchored down to -3.5 m!)
    boxUV(P.plinth, 22.6, 25.4, -hw - 0.2, hw + 0.2, -3.5, 2.2, P.stone);
    s.bar(P.whiteSteel, pt(24.0, -0.8, 1.8), pt(22.2, -hw + 0.35, deckBot + 0.1), 0.46);
    s.bar(P.whiteSteel, pt(24.0, -0.8, 1.8), pt(25.8, -hw + 0.35, deckBot + 0.1), 0.46);
    s.bar(P.whiteSteel, pt(24.0, 0.8, 1.8), pt(22.2, hw - 0.35, deckBot + 0.1), 0.46);
    s.bar(P.whiteSteel, pt(24.0, 0.8, 1.8), pt(25.8, hw - 0.35, deckBot + 0.1), 0.46);

    // 5. North Calle Alta Upper Abutment & Hillside Plaza Landing (u = +51.8..+55.6 m, embedded cleanly into hill down to y = +7.5 m!)
    // Solid sloped ashlar/concrete abutment wedge rising smoothly from deckY (16.20 m) to upper hillside terrace (16.85 m) — zero grass clipping!
    const abU0 = 51.8, abU1 = 55.6, abV = hw + 1.0, abY0 = 7.5, abTop0 = deckY, abTop1 = 16.85;
    const pA = pt(abU0, -abV, abTop0), pB = pt(abU1, -abV, abTop1), pC = pt(abU1, abV, abTop1), pD = pt(abU0, abV, abTop0);
    const bA = pt(abU0, -abV, abY0), bB = pt(abU1, -abV, abY0), bC = pt(abU1, abV, abY0), bD = pt(abU0, abV, abY0);
    // Outward-facing CCW abutment walls + gently ramped stone walkway deck on top
    s.quad(P.plinth, bA, bB, pB, pA); // east (-v) flank
    s.quad(P.plinth, bB, bC, pC, pB); // north (+u) headwall
    s.quad(P.plinth, bC, bD, pD, pC); // west (+v) flank
    s.quad(P.plinth, bD, bA, pA, pD); // south (-u) face under deck
    s.quad(P.stone, pA, pB, pC, pD);  // smooth ramped pedestrian landing (+Y upward normal!)
    // Flanking abutment retaining cheek walls & white steel parapet caps
    for (const [v0, v1] of [[-abV, -hw - 0.15], [hw + 0.15, abV]]) {
      const q0 = pt(abU0, v0, abTop0), q1 = pt(abU1, v0, abTop1), q2 = pt(abU1, v1, abTop1), q3 = pt(abU0, v1, abTop0);
      const t0 = pt(abU0, v0, 18.15), t1 = pt(abU1, v0, 18.15), t2 = pt(abU1, v1, 18.15), t3 = pt(abU0, v1, 18.15);
      s.quad(P.stone, q0, q1, t1, t0);
      s.quad(P.stone, q1, q2, t2, t1);
      s.quad(P.stone, q2, q3, t3, t2);
      s.quad(P.stone, q3, q0, t0, t3);
      s.quad(P.whiteSteel, t0, t1, t2, t3);
    }
    break;
  }
}

writeFileSync(file, glb(s));
