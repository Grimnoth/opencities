// Kochi's historic landmarks: original shapes drawn from OpenStreetMap outlines, published dimensions, and openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/kochi.mjs OUT_FOLDER [name ...]
// Then place each on the map with `npm run landmark`. The commands are printed.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, rect, round, shape } from "./tools.mjs";

const { PI, cos, sin, max, hypot, floor } = Math;

/** Round-headed arch polygon in 2D [u, y], counterclockwise seen from outside. */
function arch(x, w, y0, y1, n = 8) {
  const r = w / 2, cy = max(y0, y1 - r);
  const top = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * PI;
    return [x + r * cos(a), cy + r * sin(a)];
  });
  return [[x - r, y0], [x + r, y0], ...top];
}

/** Pointed Gothic arch polygon in 2D [u, y]. */
function pointed(x, w, y0, y1, n = 5) {
  const spring = max(y0, y1 - w * 0.68);
  const side = (f) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [x + f * (w / 2) * (1 - t ** 1.6), mix(spring, y1, sin((t * PI) / 2))];
  });
  return [[x - w / 2, y0], [x + w / 2, y0], ...side(1), ...side(-1).reverse().slice(1)];
}

/** Circle polygon in 2D [u, y]. */
const circle2d = (x, y, r, n = 16) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);

/** A flat panel offset slightly in front of a vertical wall running from `a` to `b` ([east, south]), with outside on the right. */
function panel(s, m, a, b, points, out = 0.08) {
  const l = hypot(b[0] - a[0], b[1] - a[1]);
  if (l < 0.01) return;
  const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const at = ([u, y]) => [a[0] + d[0] * u - d[1] * out, y, a[1] + d[1] * u + d[0] * out];
  const clean = points.filter((p, i) => i === 0 || hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 0.01);
  if (clean.length < 3) return;
  const flat = clean.map(([x, y]) => new Vector2(x, y));
  for (const t of ShapeUtils.triangulateShape(flat, [])) {
    const [p, q, r] = t.map((i) => clean[i]);
    const turn = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    s.tri(m, ...(turn > 0 ? [p, q, r] : [p, r, q]).map(at));
  }
}

/** A pitched gabled roof over a rectangle centered at (x, z), width w, depth d. */
function gable(s, wall, roof, x, z, w, d, eave, ridge, along = "x", over = 0.5) {
  const [a, b, c, e] = rect(x, z, w + over * 2, d + over * 2, eave);
  if (along === "x") {
    const p = [a[0], ridge, z], q = [b[0], ridge, z];
    s.quad(roof, a, b, q, p);
    s.quad(roof, c, e, p, q);
    if (wall) {
      const [wa, wb, wc, we] = rect(x, z, w, d, eave);
      s.tri(wall, wb, wc, [wb[0], ridge, z]);
      s.tri(wall, we, wa, [wa[0], ridge, z]);
    }
  } else {
    const p = [x, ridge, a[2]], q = [x, ridge, c[2]];
    s.quad(roof, b, c, q, p);
    s.quad(roof, e, a, p, q);
    if (wall) {
      const [wa, wb, wc, we] = rect(x, z, w, d, eave);
      s.tri(wall, wa, wb, [x, ridge, wa[2]]);
      s.tri(wall, wc, we, [x, ridge, wc[2]]);
    }
  }
}

/** A hipped roof (Mangalore clay tiles) over a rectangle centered at (x, z), width w, depth d. */
function hipped(s, roof, x, z, w, d, eave, ridge, over = 0.7, inset = null) {
  const W = w + over * 2, D = d + over * 2;
  const k = inset ?? Math.min(W, D) * 0.42;
  const rw = max(0.2, W - k * 2), rd = max(0.2, D - k * 2);
  s.skin(roof, [rect(x, z, W, D, eave), rect(x, z, rw, rd, ridge)], { base: true, cap: true });
}

/** A square pyramid / spire centered at (x, z). */
function pyramid(s, m, x, z, w, d, y0, y1, steps = 1) {
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, f = max(0.03, 1 - t);
    rings.push(rect(x, z, w * f, d * f, mix(y0, y1, t)));
  }
  s.skin(m, rings, { base: true, cap: true });
}

/** A slender pinnacle (pedestal + tapered obelisk + ball/finial). */
function pinnacle(s, m, x, z, w, y0, h) {
  s.box(m, x, z, w, w, y0, y0 + h * 0.32);
  pyramid(s, m, x, z, w * 0.85, w * 0.85, y0 + h * 0.32, y0 + h);
}

/** A cross standing vertically at (x, y0..y0+h, z), arms oriented along `axis` ("x" or "z"). */
function crossFinial(s, m, x, z, y0, h, thick = 0.16, axis = "x") {
  s.box(m, x, z, thick, thick, y0, y0 + h);
  const armW = h * 0.52, armY = y0 + h * 0.68;
  if (axis === "x") s.box(m, x, z, armW, thick, armY - thick / 2, armY + thick / 2);
  else s.box(m, x, z, thick, armW, armY - thick / 2, armY + thick / 2);
}

/** A Kerala triangular gable dormer (mukhapu) protruding from a hipped roof. */
function mukhapu(s, trim, roof, wood, x, z, w, depth, y0, h, dir = "z") {
  // dir: "+z", "-z", "+x", "-x"
  const eave = y0, ridge = y0 + h;
  if (dir === "+z" || dir === "-z") {
    const f = dir === "+z" ? 1 : -1;
    const zIn = z - f * depth * 0.5, zOut = z + f * depth * 0.5;
    const pL = [x - w / 2, eave, zOut], pR = [x + w / 2, eave, zOut], pT = [x, ridge, zOut + f * 0.25];
    const bL = [x - w / 2, eave, zIn], bR = [x + w / 2, eave, zIn], bT = [x, ridge, zIn];
    if (f > 0) {
      s.tri(wood, pL, pR, pT);
      s.quad(roof, bL, pL, pT, bT);
      s.quad(roof, pR, bR, bT, pT);
    } else {
      s.tri(wood, pR, pL, pT);
      s.quad(roof, pL, bL, bT, pT);
      s.quad(roof, bR, pR, pT, bT);
    }
    s.bar(trim, pL, pT, 0.22);
    s.bar(trim, pR, pT, 0.22);
  } else {
    const f = dir === "+x" ? 1 : -1;
    const xIn = x - f * depth * 0.5, xOut = x + f * depth * 0.5;
    const pL = [xOut, eave, z - w / 2], pR = [xOut, eave, z + w / 2], pT = [xOut + f * 0.25, ridge, z];
    const bL = [xIn, eave, z - w / 2], bR = [xIn, eave, z + w / 2], bT = [xIn, ridge, z];
    if (f > 0) {
      s.tri(wood, pR, pL, pT);
      s.quad(roof, bR, pR, pT, bT);
      s.quad(roof, pL, bL, bT, pT);
    } else {
      s.tri(wood, pL, pR, pT);
      s.quad(roof, pR, bR, bT, pT);
      s.quad(roof, bL, pL, pT, bT);
    }
    s.bar(trim, pL, pT, 0.22);
    s.bar(trim, pR, pT, 0.22);
  }
}

/** A cylindrical classical column at (x, z) from y0 to y1. */
function column(s, m, x, z, r, y0, y1, n = 10) {
  s.box(m, x, z, r * 2.5, r * 2.5, y0, y0 + 0.3);
  s.skin(m, [round(r, y0 + 0.3, n, x, z), round(r * 0.9, y1 - 0.3, n, x, z)], { cap: false, base: false });
  s.box(m, x, z, r * 2.5, r * 2.5, y1 - 0.3, y1);
}

/** A rectangular window (or arched window) with frame along a wall from a to b. */
function archWindow(s, a, b, u, w, y0, y1, { frame, pane, out = 0.08, pointedArch = false } = {}) {
  const fn = pointedArch ? pointed : arch;
  if (frame) panel(s, frame, a, b, fn(u, w + 0.36, y0 - 0.12, y1 + 0.22), out);
  panel(s, pane, a, b, fn(u, w, y0, y1), out + 0.06);
}

/** Helper to get the 4 outward-facing vertical wall segments [a, b] of a box centered at (x, z). */
function wallsOf(x, z, w, d) {
  // Ordered so outward normal is to the right of a->b:
  // South (+z): [x-w/2, z+d/2] -> [x+w/2, z+d/2]  (wait: d=(1,0), right=(-0, +1) = +z! Yes!)
  // East (+x):  [x+w/2, z+d/2] -> [x+w/2, z-d/2]  (d=(0,-1), right=(+1, 0) = +x! Yes!)
  // North (-z): [x+w/2, z-d/2] -> [x-w/2, z-d/2]  (d=(-1,0), right=(0, -1) = -z! Yes!)
  // West (-x):  [x-w/2, z-d/2] -> [x-w/2, z+d/2]  (d=(0,+1), right=(-1, 0) = -x! Yes!)
  return {
    south: [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2]],
    east:  [[x + w / 2, z + d / 2], [x + w / 2, z - d / 2]],
    north: [[x + w / 2, z - d / 2], [x - w / 2, z - d / 2]],
    west:  [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2]],
  };
}

// Shared Kerala architectural materials (named for OpenCities' surface shaders).
const CREAM = "stone #eae2c9";
const CREAM2 = "stone #dcd2b4";
const WHITE = "stone #f0eee8";
const WHITE2 = "stone #dedad0";
const OCHRE = "stone #d8c179";
const PLINTH = "stone #615d56";
const GRANITE = "ashlar #57524b";
const TILE = "tile #824736";
const TILE_BRIGHT = "tile #9e523c";
const TILE_CRIMSON = "tile #8c3d30";
const WOOD = "paint #543725";
const WOOD_DARK = "paint #3b261a";
const BLUE_WOOD = "paint #5a7d84";
const BALUSTRADE = "brick #974e3d";
const PANE = "paint #3f3832";
const GOLD = "gold #cfa346";
const METAL = "metal #46484b";
const LAMP = "lamp #f0e4c4";

const LANDMARKS = {
  // 1. Santa Cruz Cathedral Basilica (Fort Kochi, consecrated 1905)
  // OSM way 52981122: width 18.4 m, length 50.0 m, transept 26.9 m, oriented NE (-42.26 deg).
  // No published height found; twin spires (~31.5 m to cross tips) scaled from Wikimedia Commons photo against the 18.4 m mapped facade width.
  "santa-cruz-basilica"() {
    const s = shape();
    const cx = -0.1, frontZ = -24.8, transeptZ = 4.8, backZ = 24.6;

    // Stepped plinth under the whole cathedral
    s.box(CREAM2, cx, 0, 18.6, 49.8, 0, 0.8);
    s.box(CREAM2, cx, transeptZ, 26.8, 5.8, 0, 0.8);

    // Main nave body (center clearstory + lower side aisles)
    const naveZ0 = -20.2, naveZ1 = 2.1, naveZc = (naveZ0 + naveZ1) / 2, naveLen = naveZ1 - naveZ0;
    s.box(CREAM, cx, naveZc, 17.6, naveLen, 0.8, 10.6); // side aisles + outer walls
    s.box(CREAM, cx, naveZc, 11.4, naveLen + 0.6, 10.6, 14.0); // upper clerestory
    gable(s, CREAM, TILE, cx, naveZc, 11.6, naveLen + 0.6, 13.8, 18.0, "z", 0.45);
    // Side aisle lean-to tile roofs + parapet balustrade
    for (const f of [-1, 1]) {
      const ax = cx + f * 7.2;
      s.box(BALUSTRADE, cx + f * 8.65, naveZc, 0.35, naveLen, 10.6, 11.5);
      s.box(CREAM2, cx + f * 8.65, naveZc, 0.48, naveLen, 11.5, 11.8);
      // 4 nave bays: buttresses, pinnacles, lower arched windows & upper circular oculi
      const wall = f > 0 ? [[cx + 8.8, naveZ1], [cx + 8.8, naveZ0]] : [[cx - 8.8, naveZ0], [cx - 8.8, naveZ1]];
      for (let i = 0; i <= 4; i++) {
        const bz = mix(naveZ0 + 0.4, naveZ1 - 0.4, i / 4);
        s.box(CREAM2, cx + f * 9.0, bz, 0.9, 0.9, 0.8, 5.6);
        s.box(CREAM, cx + f * 8.85, bz, 0.65, 0.72, 5.6, 11.8);
        pinnacle(s, CREAM, cx + f * 8.85, bz, 0.56, 11.8, 2.3);
      }
      for (let i = 0; i < 4; i++) {
        const u = ((i + 0.5) / 4) * naveLen;
        archWindow(s, wall[0], wall[1], u, 1.5, 1.8, 5.1, { frame: CREAM2, pane: WOOD });
        panel(s, CREAM2, wall[0], wall[1], circle2d(u, 8.2, 1.05, 14), 0.08);
        panel(s, PANE, wall[0], wall[1], circle2d(u, 8.2, 0.78, 14), 0.14);
      }
    }

    // Projecting Transepts (x = -13.2..+13.4, z = 2.1..7.6)
    s.box(CREAM, cx, transeptZ, 26.4, 5.5, 0.8, 12.2);
    gable(s, CREAM, TILE, cx, transeptZ, 26.4, 5.5, 12.2, 16.5, "x", 0.45);
    for (const f of [-1, 1]) {
      const tx = cx + f * 13.2;
      const tWall = f > 0 ? [[tx, transeptZ + 2.75], [tx, transeptZ - 2.75]] : [[tx, transeptZ - 2.75], [tx, transeptZ + 2.75]];
      archWindow(s, tWall[0], tWall[1], 2.75, 2.0, 2.2, 6.8, { frame: CREAM2, pane: WOOD });
      panel(s, CREAM2, tWall[0], tWall[1], circle2d(2.75, 9.6, 1.0, 14), 0.08);
      panel(s, PANE, tWall[0], tWall[1], circle2d(2.75, 9.6, 0.72, 14), 0.14);
      pinnacle(s, CREAM, tx, transeptZ - 2.6, 0.55, 12.2, 2.2);
      pinnacle(s, CREAM, tx, transeptZ + 2.6, 0.55, 12.2, 2.2);
      crossFinial(s, CREAM2, tx, transeptZ, 16.5, 1.5, 0.16, "z");
    }

    // Sanctuary / Choir / Rear Apse (z = 7.6..24.6)
    const chZ0 = 7.6, chZ1 = backZ, chZc = (chZ0 + chZ1) / 2, chLen = chZ1 - chZ0;
    s.box(CREAM, cx, chZc, 18.0, chLen, 0.8, 11.2);
    s.box(CREAM, cx, chZc, 11.6, chLen - 0.6, 11.2, 14.0);
    gable(s, CREAM, TILE, cx, chZc, 11.6, chLen - 0.6, 13.8, 17.8, "z", 0.45);
    for (const f of [-1, 1]) {
      const wall = f > 0 ? [[cx + 9.0, chZ1], [cx + 9.0, chZ0]] : [[cx - 9.0, chZ0], [cx - 9.0, chZ1]];
      for (let i = 0; i <= 3; i++) {
        const bz = mix(chZ0 + 0.5, chZ1 - 0.5, i / 3);
        s.box(CREAM2, cx + f * 9.2, bz, 0.9, 0.85, 0.8, 5.4);
        s.box(CREAM, cx + f * 9.05, bz, 0.65, 0.7, 5.4, 11.6);
        pinnacle(s, CREAM, cx + f * 9.05, bz, 0.55, 11.6, 2.2);
      }
      for (let i = 0; i < 3; i++) {
        const u = ((i + 0.5) / 3) * chLen;
        archWindow(s, wall[0], wall[1], u, 1.5, 1.8, 5.2, { frame: CREAM2, pane: WOOD });
        archWindow(s, wall[0], wall[1], u, 1.4, 6.8, 9.8, { frame: CREAM2, pane: WOOD });
      }
    }
    // Ridge cross over nave/transept crossing
    crossFinial(s, CREAM2, cx, transeptZ, 18.0, 2.0, 0.18, "x");

    // Iconic NE Front Facade (at z = frontZ = -24.8, facing -z)
    // Central 3-bay facade block between the twin towers
    const facZ = frontZ + 2.4;
    s.box(CREAM, cx, facZ, 9.6, 4.8, 0.8, 17.2);
    // Horizontal stringcourses across central facade
    for (const y of [6.4, 12.6, 17.2]) s.box(CREAM2, cx, frontZ - 0.15, 9.9, 0.45, y, y + 0.42);
    // Central triangular stepped pediment gable + crest + tall cross
    const pedW = 9.4, pedY0 = 17.6, pedY1 = 22.8;
    const pedPts = [[-pedW / 2, pedY0], [pedW / 2, pedY0], [pedW / 2, pedY0 + 0.9], [0, pedY1], [-pedW / 2, pedY0 + 0.9]];
    const frontN = [[cx + pedW / 2, frontZ], [cx - pedW / 2, frontZ]];
    // Extrude pediment 0.8 m deep
    for (let i = 0; i < 6; i++) {
      const t = i / 6, w = mix(pedW, 1.1, t), y0 = mix(pedY0, pedY1, t), y1 = mix(pedY0, pedY1, (i + 1) / 6);
      s.box(CREAM, cx, frontZ + 0.55, w, 1.1, y0, y1);
    }
    pinnacle(s, CREAM2, cx - 2.3, frontZ + 0.4, 0.45, 20.1, 1.8);
    pinnacle(s, CREAM2, cx + 2.3, frontZ + 0.4, 0.45, 20.1, 1.8);
    crossFinial(s, GOLD, cx, frontZ + 0.45, pedY1, 2.8, 0.16, "x");

    // 3 arched teak doors + 3 arched upper windows on the central front facade (facing -z)
    const cFront = [[cx + 4.8, frontZ], [cx - 4.8, frontZ]];
    for (const u of [1.8, 4.8, 7.8]) {
      archWindow(s, cFront[0], cFront[1], u, 1.75, 0.8, 5.3, { frame: CREAM2, pane: WOOD });
      archWindow(s, cFront[0], cFront[1], u, 1.55, 7.6, 11.8, { frame: CREAM2, pane: WOOD });
    }
    // Pilasters dividing the 3 central bays
    for (const px of [-3.2, -1.6, 1.6, 3.2]) s.box(CREAM2, cx + px, frontZ - 0.1, 0.45, 0.35, 0.8, 17.2);

    // Twin Front Bell Towers & Crocketed Pyramidal Spires!
    for (const f of [-1, 1]) {
      const tx = cx + f * 6.85, tz = frontZ + 2.4;
      // Ground storey with protruding corner buttresses & arched side portico
      s.box(CREAM, tx, tz, 4.9, 5.0, 0.8, 7.2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        s.box(CREAM2, tx + sx * 2.45, tz + sz * 2.5, 1.05, 1.05, 0.8, 7.2);
        pinnacle(s, CREAM, tx + sx * 2.45, tz + sz * 2.5, 0.72, 7.2, 2.0);
      }
      // Second storey (terracotta balustrade + paired arched openings)
      s.box(CREAM2, tx, tz, 5.4, 5.4, 7.0, 7.5);
      s.box(BALUSTRADE, tx, tz, 5.2, 5.2, 7.5, 8.2);
      s.box(CREAM, tx, tz, 4.6, 4.6, 7.5, 13.4);
      // Third storey (belfry with paired tall arched openings)
      s.box(CREAM2, tx, tz, 5.1, 5.1, 13.4, 14.0);
      s.box(CREAM, tx, tz, 4.4, 4.4, 14.0, 19.6);
      s.box(CREAM2, tx, tz, 4.95, 4.95, 19.6, 20.3);
      // Warm belfry glow at night inside the upper openings + paired arch louvers on all 4 sides
      const w2 = wallsOf(tx, tz, 4.6, 4.6), w3 = wallsOf(tx, tz, 4.4, 4.4);
      for (const side of Object.values(w2)) {
        archWindow(s, side[0], side[1], 1.55, 1.05, 8.6, 12.4, { frame: CREAM2, pane: WOOD });
        archWindow(s, side[0], side[1], 3.05, 1.05, 8.6, 12.4, { frame: CREAM2, pane: WOOD });
      }
      for (const side of Object.values(w3)) {
        archWindow(s, side[0], side[1], 1.48, 1.05, 14.8, 18.8, { frame: CREAM2, pane: WOOD_DARK });
        archWindow(s, side[0], side[1], 2.92, 1.05, 14.8, 18.8, { frame: CREAM2, pane: WOOD_DARK });
      }
      // 4 corner pinnacles around spire base
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        pinnacle(s, CREAM, tx + sx * 2.15, tz + sz * 2.15, 0.55, 20.3, 2.7);
      }
      // Steep pyramidal Gothic spire with stepped crocketed ribs (20.3 m -> 30.2 m)
      pyramid(s, CREAM, tx, tz, 4.0, 4.0, 20.3, 30.2, 5);
      // Decorative horizontal moldings / bands up the spire
      for (let k = 1; k <= 4; k++) {
        const t = k / 5, sw = 4.0 * (1 - t) + 0.18, sy = mix(20.3, 30.2, t);
        s.box(CREAM2, tx, tz, sw, sw, sy - 0.14, sy + 0.14);
      }
      // Finial cross at the very tip (~31.6 m)
      crossFinial(s, GOLD, tx, tz, 30.1, 1.5, 0.14, "x");
    }

    return {
      s: s.turn(-42.26),
      at: [9.964842, 76.242798],
      building: "w52981122",
      name: "Santa Cruz Cathedral Basilica",
      notes: "Original 3D shape from OpenStreetMap outline w52981122 and Wikimedia Commons photos (Santa Cruz Basilica - 200 MP 03.jpg and Back- santa cruz basilica.JPG). Twin spire height (~31.6 m to cross tips) estimated from photo proportions against the 18.4 m mapped facade width.",
    };
  },

  // 2. Mattancherry Palace / Dutch Palace (c. 1545, renovated 1663)
  // OSM way 53018554: Kerala nalukettu quadrangular palace (~52 m x 49 m) with open central courtyard and NW/SE projecting wings.
  "mattancherry-palace"() {
    const s = shape();
    // 4 courtyard ranges around an open inner courtyard (x = -14.2..+1.4, z = -6.0..+11.0)
    // Outer main quadrangular body: x = -26.0..+12.7, z = -17.2..+24.1
    const ranges = [
      // West range (x = -26.0..-14.2, z = -17.2..+24.1)
      { x: -20.1, z: 3.45, w: 11.8, d: 41.3 },
      // East range (x = +1.4..+12.7, z = -17.2..+24.1)
      { x: 7.05, z: 3.45, w: 11.3, d: 41.3 },
      // North range (x = -14.2..+1.4, z = -17.2..-6.0)
      { x: -6.4, z: -11.6, w: 16.0, d: 11.2 },
      // South range (x = -14.2..+1.4, z = +11.0..+24.1)
      { x: -6.4, z: 17.55, w: 16.0, d: 13.1 },
      // NW projecting wing (x = -26.0..-17.0, z = -25.4..-17.2)
      { x: -21.5, z: -21.3, w: 9.0, d: 8.4 },
      // SE projecting entrance wing (x = +12.7..+26.0, z = +15.7..+24.1)
      { x: 19.35, z: 19.9, w: 13.4, d: 8.5 },
    ];

    // Raised stone plinth + two-tone Kerala-Dutch walls (pale cream lower storey, warm ochre upper storey)
    for (const r of ranges) {
      s.box(PLINTH, r.x, r.z, r.w + 0.3, r.d + 0.3, 0, 0.7);
      s.box(CREAM, r.x, r.z, r.w, r.d, 0.7, 4.1);
      s.box(CREAM2, r.x, r.z, r.w + 0.25, r.d + 0.25, 4.0, 4.28);
      s.box(OCHRE, r.x, r.z, r.w, r.d, 4.28, 7.6);
      // Dark timber roof eaves cornice
      s.box(WOOD_DARK, r.x, r.z, r.w + 1.1, r.d + 1.1, 7.45, 7.75);
      hipped(s, TILE, r.x, r.z, r.w, r.d, 7.6, 11.4, 0.85);
    }

    // Traditional Kerala carved triangular gables (mukhapu) on the four outer roof faces + SE wing
    mukhapu(s, WOOD, TILE, WOOD_DARK, -6.4, 24.1, 3.6, 2.2, 8.9, 2.6, "+z");
    mukhapu(s, WOOD, TILE, WOOD_DARK, -6.4, -17.2, 3.6, 2.2, 8.9, 2.6, "-z");
    mukhapu(s, WOOD, TILE, WOOD_DARK, -26.0, 3.45, 3.6, 2.2, 8.9, 2.6, "-x");
    mukhapu(s, WOOD, TILE, WOOD_DARK, 12.7, 3.45, 3.6, 2.2, 8.9, 2.6, "+x");
    mukhapu(s, WOOD, TILE, WOOD_DARK, 26.0, 19.9, 3.2, 2.0, 8.9, 2.5, "+x");

    // Small Pazhayannur courtyard shrine in the central open courtyard
    s.box(PLINTH, -6.4, 2.5, 5.4, 5.4, 0, 0.6);
    s.box(CREAM, -6.4, 2.5, 4.8, 4.8, 0.6, 3.4);
    hipped(s, TILE_BRIGHT, -6.4, 2.5, 4.8, 4.8, 3.3, 5.8, 0.7);
    s.box(GOLD, -6.4, 2.5, 0.25, 0.25, 5.8, 6.4);

    // Arched dark-teak shuttered windows along the outer facades
    const outerWalls = [
      { a: [-26.0, 24.1], b: [26.0, 24.1] },   // South facade
      { a: [-26.0, -25.4], b: [-26.0, 24.1] }, // West facade
      { a: [12.7, 15.7], b: [12.7, -17.2] },   // East facade
      { a: [12.7, -17.2], b: [-17.0, -17.2] }, // North facade
      { a: [26.0, 24.1], b: [26.0, 15.7] },    // SE wing east end
      { a: [26.0, 15.7], b: [12.7, 15.7] },    // SE wing north
    ];
    for (const { a, b } of outerWalls) {
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const n = max(1, floor((l - 3) / 3.8));
      const step = (l - 3) / n;
      for (let i = 0; i < n; i++) {
        const u = 1.5 + step * (i + 0.5);
        // Upper floor arched dark wooden shutters
        archWindow(s, a, b, u, 1.35, 5.1, 6.9, { frame: CREAM2, pane: WOOD_DARK });
        // Lower floor rectangular/arched windows
        if (i % 2 === 0) archWindow(s, a, b, u, 1.25, 1.6, 3.2, { frame: CREAM2, pane: WOOD });
      }
    }

    // Grand exterior entry steps on the SE wing north face (seen in Mattancherry_Palace_DSC_0912.JPG)
    for (let i = 0; i < 6; i++) {
      s.box(PLINTH, 16.5, 15.5 - i * 0.45, 2.8, 0.5, 0, 2.4 - i * 0.38);
    }

    return {
      s: s.turn(1.65),
      at: [9.958339, 76.259396],
      building: "w53018554",
      name: "Mattancherry Palace",
      notes: "Original 3D shape from OpenStreetMap outline w53018554 and Wikimedia Commons photos (Mattancherry Palace DSC 0899.JPG and DSC 0912.JPG). Two-storey Kerala nalukettu height (~11.5 m ridge) estimated from photo proportions.",
    };
  },

  // 3. St. Francis Church (Fort Kochi, built 1503 — oldest European church in India)
  // OSM way 411229869: main nave 52.3 m long x 14.8 m wide, stepped Portuguese west facade facing WNW (-x), plus two south vestry wings.
  "st-francis-church"() {
    const s = shape();
    // Main nave & sanctuary (x = -26.8..+25.5, z = -9.15..+5.64 -> slightly narrower east sanctuary)
    s.box(PLINTH, -0.7, -1.8, 52.4, 14.9, 0, 0.55);
    s.box(CREAM, -7.2, -1.75, 39.2, 14.6, 0.55, 8.2);
    gable(s, CREAM, TILE, -7.2, -1.75, 39.2, 14.6, 8.1, 13.0, "x", 0.55);
    // Eastern chancel/sanctuary (x = +12.4..+25.4, z = -9.1..+4.25)
    s.box(CREAM, 18.9, -2.4, 13.1, 13.3, 0.55, 7.6);
    gable(s, CREAM, TILE, 18.9, -2.4, 13.1, 13.3, 7.5, 11.8, "x", 0.5);

    // Front-south wing (x = -21.9..-13.9, z = +5.6..+12.8) & Rear-south sacristy wing (x = +5.1..+13.5, z = +4.3..+14.3)
    s.box(CREAM, -17.9, 9.2, 8.0, 7.2, 0.55, 5.2);
    hipped(s, TILE, -17.9, 9.2, 8.0, 7.2, 5.1, 7.4, 0.5);
    s.box(CREAM, 9.3, 9.3, 8.4, 10.0, 0.55, 5.8);
    hipped(s, TILE, 9.3, 9.3, 8.4, 10.0, 5.7, 8.2, 0.5);

    // Iconic 1503 Stepped Curvilinear Portuguese West Facade (at x = -26.85, facing -x!)
    const fx = -26.7, fz = -1.75, fw = 14.8;
    // Lower & middle facade stories with 4 classical pilasters and horizontal cornices
    s.box(CREAM, fx, fz, 1.3, fw, 0.55, 8.8);
    for (const y of [4.2, 8.6]) s.box(CREAM2, fx - 0.15, fz, 1.5, fw + 0.5, y, y + 0.36);
    for (const pz of [-7.2, -2.6, 2.6, 7.2]) {
      s.box(CREAM2, fx - 0.18, fz + pz, 1.45, 0.55, 0.55, 8.9);
    }
    // Flanking shoulder pinnacles on the facade corners
    pinnacle(s, CREAM, fx - 0.1, fz - 7.1, 0.72, 8.9, 3.0);
    pinnacle(s, CREAM, fx - 0.1, fz + 7.1, 0.72, 8.9, 3.0);

    // Sweeping curvilinear Baroque-Portuguese central gable (8.8 m -> 14.3 m)
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps, t1 = (i + 1) / steps;
      // Smooth S-curve profile matching St_Francis_Church_Fort_Kochi_DSC_1048.JPG
      const halfW = (t) => (fw * 0.44) * (1 - 0.76 * (t * t * (3 - 2 * t)));
      const y0 = mix(8.8, 14.2, t0), y1 = mix(8.8, 14.2, t1);
      s.box(CREAM, fx, fz, 1.0, halfW((t0 + t1) / 2) * 2, y0, y1);
    }
    // Central facade vertical pilasters continuing into the gable
    for (const pz of [-2.6, 2.6]) s.box(CREAM2, fx - 0.14, fz + pz, 1.15, 0.46, 8.8, 13.0);

    // Arched Bell-Cote (bell gable) crowning the apex (14.2 m -> 17.5 m) with open bell arch & bronze bell
    s.box(CREAM, fx, fz - 1.15, 0.9, 0.65, 14.1, 16.0);
    s.box(CREAM, fx, fz + 1.15, 0.9, 0.65, 14.1, 16.0);
    pyramid(s, CREAM, fx, fz, 0.95, 2.9, 15.8, 17.6, 2);
    // Bronze bell hanging in the bell-cote opening
    s.skin(METAL, [round(0.38, 14.7, 10, fx, fz), round(0.28, 15.3, 10, fx, fz), round(0.14, 15.65, 10, fx, fz)], { base: true, cap: true });
    crossFinial(s, METAL, fx, fz, 17.5, 1.0, 0.1, "z");

    // West facade openings: central arched doorway, 3 upper arched teak-shuttered windows, circular oculus in gable
    const wFace = [[fx - 0.65, fz - fw / 2], [fx - 0.65, fz + fw / 2]];
    archWindow(s, wFace[0], wFace[1], fw / 2, 2.2, 0.6, 3.8, { frame: CREAM2, pane: WOOD_DARK });
    for (const u of [2.6, fw / 2, fw - 2.6]) {
      archWindow(s, wFace[0], wFace[1], u, 1.9, 4.9, 7.9, { frame: CREAM2, pane: WOOD });
    }
    panel(s, CREAM2, wFace[0], wFace[1], circle2d(fw / 2, 11.0, 0.95, 14), 0.12);
    panel(s, PANE, wFace[0], wFace[1], circle2d(fw / 2, 11.0, 0.72, 14), 0.18);

    // Side nave arched windows & buttresses along North and South walls
    const nWall = [[12.4, -9.05], [-26.2, -9.05]];
    const sWall = [[-26.2, 5.55], [12.4, 5.55]];
    for (const wall of [nWall, sWall]) {
      for (let i = 0; i < 6; i++) {
        const u = 3.5 + i * 5.8;
        archWindow(s, wall[0], wall[1], u, 1.5, 4.5, 7.2, { frame: CREAM2, pane: WOOD });
        archWindow(s, wall[0], wall[1], u, 1.4, 1.4, 3.6, { frame: CREAM2, pane: WOOD });
      }
    }

    return {
      s: s.turn(-21.27),
      at: [9.965938, 76.241068],
      building: "w411229869",
      name: "St. Francis Church",
      notes: "Original 3D shape from OpenStreetMap outline w411229869 and Wikimedia Commons photo (St Francis Church Fort Kochi DSC 1048.JPG). Bell-cote apex height (~18.5 m to finial) estimated from photo proportions against the 14.8 m mapped facade width.",
    };
  },

  // 4. Bolgatty Palace (Bolgatty Island, built 1744 by the Dutch)
  // OSM relation 2254959: multipolygon with main Dutch palace wrapping two courtyards, twin iconic sweeping-roof front pavilions, and north resort wing.
  "bolgatty-palace"() {
    const s = shape();

    // A. Main historic two-storey Dutch colonial palace blocks wrapping the two inner courtyards
    // Outer bounds: x = -11.0..+16.3, z = -8.3..+34.4; courtyards at inner1 (5.4..11.1, -2.9..6.4) & inner2 (3.1..12.6, 12.9..26.7)
    const mainBlocks = [
      // West main two-storey heritage palace range (facing the twin courtyard pavilions)
      { x: -3.8, z: 12.6, w: 14.4, d: 42.0, two: true },
      // East range (behind courtyards, facing Ernakulam backwaters)
      { x: 14.4, z: 13.0, w: 3.9, d: 42.5, two: true },
      // North cross wing
      { x: 5.0, z: -5.6, w: 15.0, d: 5.4, two: true },
      // Middle cross gallery (between inner1 and inner2)
      { x: 8.2, z: 9.7, w: 12.0, d: 6.5, two: true },
      // South cross wing
      { x: 5.5, z: 30.6, w: 21.5, d: 7.7, two: true },
      // East waterfront portico projection (x = 16.3..30.0, z = 7.0..14.4)
      { x: 23.1, z: 10.7, w: 13.7, d: 7.4, two: false },
      // North hotel/palace wing (x = -19.2..+2.3, z = -41.6..-13.2)
      { x: -8.5, z: -27.4, w: 21.4, d: 28.4, two: true },
      // Connector between main palace and north wing
      { x: -3.5, z: -10.8, w: 15.0, d: 5.0, two: false },
    ];

    for (const b of mainBlocks) {
      const eave = b.two ? 7.6 : 4.2, ridge = b.two ? 12.4 : 7.8;
      s.box(PLINTH, b.x, b.z, b.w + 0.3, b.d + 0.3, 0, 0.5);
      if (b.two) {
        // Ground floor crisp white stucco wall + upper dark-teak louvered verandah gallery band (Bolgatty_Palace_Side_View.JPG)
        s.box(WHITE, b.x, b.z, b.w, b.d, 0.5, 4.1);
        s.box(WHITE2, b.x, b.z, b.w + 0.3, b.d + 0.3, 4.0, 4.35);
        s.box(WHITE, b.x, b.z, b.w - 0.3, b.d - 0.3, 4.35, 7.6);
        // Dark teak wood upper gallery window strips on long faces
        if (b.d > b.w) {
          s.box(WOOD, b.x, b.z, b.w + 0.05, b.d * 0.72, 4.7, 7.2);
        } else {
          s.box(WOOD, b.x, b.z, b.w * 0.72, b.d + 0.05, 4.7, 7.2);
        }
      } else {
        s.box(WHITE, b.x, b.z, b.w, b.d, 0.5, eave);
      }
      hipped(s, TILE_BRIGHT, b.x, b.z, b.w, b.d, eave - 0.1, ridge, 0.9);
    }

    // Paired white classical verandah columns along the main palace west & east facades
    for (let z = -6; z <= 30; z += 4.5) {
      column(s, WHITE, -11.2, z, 0.32, 0.5, 4.2);
    }
    // Iconic central Kerala triangular gable dormer (mukhapu) over the main palace entrance (Bolgatty_Palace_Hotel_by_Augustus.jpg)
    mukhapu(s, WOOD, TILE_BRIGHT, WOOD_DARK, -11.0, 11.4, 5.2, 3.2, 9.2, 3.6, "-x");
    mukhapu(s, WOOD, TILE_BRIGHT, WOOD_DARK, 16.3, 10.7, 4.8, 2.8, 9.2, 3.4, "+x");

    // Covered entrance gallery connecting the two front pavilions to the main palace
    s.box(WHITE, -12.6, 11.4, 3.4, 18.0, 0.5, 3.5);
    hipped(s, TILE_BRIGHT, -12.6, 11.4, 3.4, 18.0, 3.4, 5.5, 0.6);

    // B. Twin Iconic Sweeping-Roof Courtyard Pavilions (seen prominently in Bolgatty_Palace_Hotel_by_Augustus.jpg!)
    const pavilions = [
      { x: -20.4, z: -0.1, w: 12.2, d: 17.8, connZ: -0.2 },
      { x: -19.8, z: 23.0, w: 12.2, d: 17.8, connZ: 23.0 },
    ];
    for (const p of pavilions) {
      // Raised terrace + inner glass/teak hall recessed inside an open white-columned verandah
      s.box(PLINTH, p.x, p.z, p.w + 0.6, p.d + 0.6, 0, 0.5);
      s.box(WHITE, p.x, p.z, p.w - 2.6, p.d - 2.6, 0.5, 3.6);
      s.box(WOOD, p.x, p.z, p.w - 2.4, p.d - 4.0, 1.3, 3.2);
      // White classical verandah columns around the perimeter
      for (const sx of [-1, 1]) {
        for (let i = 0; i <= 4; i++) {
          column(s, WHITE, p.x + sx * (p.w / 2 - 0.35), mix(p.z - p.d / 2 + 0.4, p.z + p.d / 2 - 0.4, i / 4), 0.28, 0.5, 3.5);
        }
      }
      for (const sz of [-1, 1]) {
        for (let i = 1; i <= 2; i++) {
          column(s, WHITE, mix(p.x - p.w / 2 + 0.4, p.x + p.w / 2 - 0.4, i / 3), p.z + sz * (p.d / 2 - 0.35), 0.28, 0.5, 3.5);
        }
      }
      // Dramatic steep overhanging Mangalore clay-tile hipped roof (3.4 m -> 9.6 m)
      hipped(s, TILE_BRIGHT, p.x, p.z, p.w, p.d, 3.35, 9.5, 1.15, 4.6);
      // Covered link porch to main palace
      s.box(WHITE, p.x + p.w / 2 + 1.6, p.connZ, 3.4, 5.4, 0.5, 3.4);
      hipped(s, TILE_BRIGHT, p.x + p.w / 2 + 1.6, p.connZ, 3.4, 5.4, 3.3, 5.2, 0.5);
    }

    // Arched windows on the lower white walls of the main palace & north wing
    const wNorth = wallsOf(-8.5, -27.4, 21.4, 28.4);
    for (const side of [wNorth.west, wNorth.east]) {
      for (let i = 0; i < 6; i++) {
        archWindow(s, side[0], side[1], 3.0 + i * 4.4, 1.5, 1.4, 3.4, { frame: WHITE2, pane: WOOD });
      }
    }

    return {
      s: s.turn(22.21),
      at: [9.984291, 76.267183],
      building: "r2254959",
      name: "Bolgatty Palace",
      notes: "Original 3D shape from OpenStreetMap multipolygon r2254959 and Wikimedia Commons photos (Bolgatty Palace Hotel by Augustus.jpg, Side View.JPG, Back Side.JPG). Two-storey Dutch palace ridge height (~12.4 m) estimated from photo proportions.",
    };
  },

  // 5. Ernakulam Shiva Temple (ancient West-facing Kerala temple, heart of Ernakulam)
  // OSM way 380252301: 36.4 m x 34.9 m nalambalam cloister with NE wing, enclosing open courtyard, circular two-tier srikovil, west mukhamandapam, and golden dwajasthambam.
  "ernakulam-shiva-temple"() {
    const s = shape();
    // Outer Nalambalam / Chuttambalam 4 wings around open inner courtyard (x = -11.5..+11.5, z = -5.5..+10.8)
    const cloister = [
      // West entrance wing (facing the backwaters)
      { x: -14.9, z: 2.6, w: 6.5, d: 29.4 },
      // East wing
      { x: 14.9, z: 2.6, w: 6.5, d: 29.4 },
      // North wing
      { x: 0.0, z: -8.8, w: 23.4, d: 6.5 },
      // South wing
      { x: 0.0, z: 14.0, w: 23.4, d: 6.5 },
      // Northeast temple wing (matches OSM L-extension x = +1..+18.2, z = -17.5..-12.1)
      { x: 9.6, z: -14.8, w: 17.2, d: 5.5 },
    ];

    for (const c of cloister) {
      // Dark granite plinth + traditional dark-timber vilakkumadam (lamp-rack walls) + deep crimson-terracotta tiled roof
      s.box(GRANITE, c.x, c.z, c.w + 0.4, c.d + 0.4, 0, 1.1);
      s.box(WOOD_DARK, c.x, c.z, c.w, c.d, 1.1, 3.8);
      // Warm evening lamp-glow strip inside the vilakkumadam lattice
      s.box(LAMP, c.x, c.z, c.w + 0.04, c.d - 1.2, 2.2, 2.55);
      hipped(s, TILE_CRIMSON, c.x, c.z, c.w, c.d, 3.6, 6.4, 0.85);
    }

    // Crisp white-trimmed Kerala gables (mukhapu) on the nalambalam roof corners & entrances (seen in Ernakulam_Shiva_Temple_Front.jpg)
    mukhapu(s, WHITE, TILE_CRIMSON, WOOD_DARK, -18.2, 2.6, 3.6, 2.4, 4.1, 2.6, "-x");
    mukhapu(s, WHITE, TILE_CRIMSON, WOOD_DARK, 18.2, 2.6, 3.2, 2.0, 4.1, 2.3, "+x");
    mukhapu(s, WHITE, TILE_CRIMSON, WOOD_DARK, 0.0, 17.3, 3.2, 2.0, 4.1, 2.3, "+z");
    mukhapu(s, WHITE, TILE_CRIMSON, WOOD_DARK, -8.0, -12.1, 3.2, 2.0, 4.1, 2.3, "-z");

    // Two-storey traditional Kerala Gopuram entrance gatehouse on the West side (inspired by Ernakulathappan_Temple_West_Gopuram.jpg)
    const gx = -16.8, gz = 2.6;
    s.box(WHITE, gx, gz, 5.2, 10.6, 1.1, 4.6);
    hipped(s, TILE_CRIMSON, gx, gz, 5.4, 10.8, 4.5, 6.8, 0.9);
    // Upper wooden-slatted gallery + second tiled Kerala roof
    s.box(WOOD, gx, gz, 3.8, 8.2, 6.6, 8.6);
    gable(s, WHITE, TILE_CRIMSON, gx, gz, 4.0, 8.4, 8.5, 11.2, "z", 0.75);
    // Golden kalasams along the gopuram ridge
    for (const kz of [-2.4, 0, 2.4]) s.box(GOLD, gx, gz + kz, 0.25, 0.25, 11.2, 11.9);

    // Inner Sanctum (Circular two-tiered Kerala Srikovil) inside the courtyard
    const sx = 2.2, sz = 2.6;
    s.skin(GRANITE, [round(6.0, 0, 20, sx, sz), round(5.9, 1.3, 20, sx, sz)], { base: true, cap: true });
    s.skin(WHITE, [round(5.4, 1.3, 20, sx, sz), round(5.4, 4.6, 20, sx, sz)], { cap: true });
    // Lower conical copper/crimson-tiled roof skirt
    s.skin(TILE_CRIMSON, [round(6.6, 4.3, 20, sx, sz), round(3.8, 7.2, 20, sx, sz)], { base: true, cap: true });
    // Upper drum + conical roof + gleaming gold stupika/kalasam finial
    s.skin(WHITE, [round(3.5, 7.0, 16, sx, sz), round(3.5, 9.0, 16, sx, sz)], { cap: true });
    s.skin(TILE_CRIMSON, [round(4.4, 8.8, 16, sx, sz), round(0.35, 12.2, 16, sx, sz)], { base: true, cap: true });
    s.skin(GOLD, [round(0.35, 12.1, 10, sx, sz), round(0.45, 12.6, 10, sx, sz), round(0.08, 13.6, 10, sx, sz)], { base: true, cap: true });

    // Namaskara Mandapam (square pillared pavilion directly west of the Srikovil)
    const mx = -6.0, mz = 2.6;
    s.box(GRANITE, mx, mz, 5.2, 5.2, 0, 0.8);
    for (const dx of [-1.9, 1.9]) for (const dz of [-1.9, 1.9]) column(s, CREAM, mx + dx, mz + dz, 0.28, 0.8, 3.6);
    pyramid(s, TILE_CRIMSON, mx, mz, 6.2, 6.2, 3.5, 6.6, 2);
    s.box(GOLD, mx, mz, 0.25, 0.25, 6.5, 7.2);

    // Tall Golden Dwajasthambam (Flagstaff, ~15 m, prominent in Ernakulam_Shiva_Temple_Front.jpg!)
    const fx = -10.2, fz = 2.6;
    s.box(GRANITE, fx, fz, 2.0, 2.0, 0, 1.4);
    s.box(GOLD, fx, fz, 1.3, 1.3, 1.4, 2.1);
    s.skin(GOLD, [round(0.28, 2.1, 10, fx, fz), round(0.18, 14.2, 10, fx, fz)], { base: true, cap: true });
    s.box(GOLD, fx, fz, 1.1, 1.1, 14.1, 14.45);
    s.box(GOLD, fx, fz, 0.35, 0.35, 14.45, 15.1);

    return {
      s: s.turn(-0.58),
      at: [9.968536, 76.2823],
      building: "w380252301",
      name: "Ernakulam Shiva Temple",
      notes: "Original 3D shape from OpenStreetMap outline w380252301 and Wikimedia Commons photos (Ernakulam Shiva Temple Front.jpg and Ernakulathappan Temple West Gopuram.jpg). Roof, srikovil, and dwajasthambam heights (~15.1 m flagstaff) estimated from photo proportions.",
    };
  },

  // 6. Paradesi Synagogue & 1760 Clock Tower (Mattancherry / Jew Town, built 1568, clock tower 1760)
  // OSM way 589578696 (synagogue hall), replacing 589578697 (clock tower), 589578694 (east gallery), 589578695 (south gatehouse).
  // Clock tower height: 45 feet (13.7 m) per Kerala Tourism & World Monuments Fund!
  "paradesi-synagogue"() {
    const s = shape();

    // A. Main Synagogue Prayer Hall (w589578696: x = -10.2..+10.2, z = -6.4..+6.45)
    s.box(PLINTH, 0, 0, 20.4, 12.9, 0, 0.6);
    s.box(WHITE, 0, 0, 20.1, 12.6, 0.6, 6.4);
    s.box(WHITE2, 0, 0, 20.3, 12.8, 3.4, 3.62);
    hipped(s, TILE_BRIGHT, 0, 0, 20.1, 12.6, 6.3, 9.7, 0.8);
    // Signature Paradesi powder-blue shuttered windows around the hall
    const hallWalls = wallsOf(0, 0, 20.1, 12.6);
    for (const side of [hallWalls.north, hallWalls.south]) {
      for (let i = 0; i < 4; i++) {
        const u = 3.2 + i * 4.5;
        panel(s, BLUE_WOOD, side[0], side[1], [[u - 0.75, 1.5], [u + 0.75, 1.5], [u + 0.75, 3.1], [u - 0.75, 3.1]], 0.08);
        panel(s, BLUE_WOOD, side[0], side[1], [[u - 0.65, 4.3], [u + 0.65, 4.3], [u + 0.65, 5.6], [u - 0.65, 5.6]], 0.08);
      }
    }
    for (const side of [hallWalls.east, hallWalls.west]) {
      for (const u of [3.8, 6.3, 8.8]) {
        panel(s, BLUE_WOOD, side[0], side[1], [[u - 0.7, 1.5], [u + 0.7, 1.5], [u + 0.7, 3.1], [u - 0.7, 3.1]], 0.08);
      }
    }

    // B. Iconic 45-foot (13.7 m) 1760 Dutch Clock Tower (w589578697: x = 15.8..23.25, z = -14.34..-6.70)
    const tx = 19.52, tz = -10.52, tw = 7.3, td = 7.4;
    // Crisp whitewashed 3-storey square tower (0..8.6 m) with subtle horizontal setback moldings
    s.box(WHITE, tx, tz, tw, td, 0, 3.0);
    s.box(WHITE, tx, tz, tw - 0.16, td - 0.16, 3.0, 5.8);
    s.box(WHITE, tx, tz, tw - 0.32, td - 0.32, 5.8, 8.6);
    s.box(WOOD_DARK, tx, tz, tw + 0.6, td + 0.6, 8.45, 8.7);
    // Pyramidal Mangalore clay-tile roof (8.6 m -> 10.6 m)
    s.skin(TILE_BRIGHT, [rect(tx, tz, tw + 0.85, td + 0.85, 8.6), rect(tx, tz, 2.3, 2.3, 10.6)], { base: true, cap: true });
    // Open powder-blue timber belfry lantern (10.6 m -> 12.1 m) with bronze bell
    s.box(BLUE_WOOD, tx, tz, 2.1, 2.1, 10.55, 11.1);
    for (const sx of [-0.92, 0.92]) for (const sz of [-0.92, 0.92]) {
      s.box(BLUE_WOOD, tx + sx, tz + sz, 0.18, 0.18, 11.0, 12.05);
    }
    s.skin(METAL, [round(0.42, 11.2, 10, tx, tz), round(0.3, 11.75, 10, tx, tz), round(0.15, 12.0, 10, tx, tz)], { base: true, cap: true });
    // Overhanging belfry pyramidal cap roof (12.0 m -> 12.8 m) + wrought-iron weathervane up to 13.7 m (45 ft)!
    pyramid(s, WOOD_DARK, tx, tz, 3.3, 3.3, 12.0, 12.85, 2);
    s.box(METAL, tx, tz, 0.08, 0.08, 12.8, 13.72);
    s.box(METAL, tx + 0.25, tz, 0.55, 0.06, 13.35, 13.55);

    // Clock Tower openings & famous black-faced clock dials (seen in G_clock_tower_entrance_side.jpg)
    const tWalls = wallsOf(tx, tz, tw - 0.32, td - 0.32);
    const tLow = wallsOf(tx, tz, tw, td);
    const tMid = wallsOf(tx, tz, tw - 0.16, td - 0.16);
    // South (courtyard entrance) & East (Synagogue Lane) & West & North clock dials
    for (const side of Object.values(tWalls)) {
      const l = hypot(side[1][0] - side[0][0], side[1][1] - side[0][1]);
      // Black square clock frame + circular clock dial + glowing hands
      panel(s, METAL, side[0], side[1], [[l / 2 - 0.85, 6.2], [l / 2 + 0.85, 6.2], [l / 2 + 0.85, 7.9], [l / 2 - 0.85, 7.9]], 0.12);
      panel(s, LAMP, side[0], side[1], circle2d(l / 2, 7.05, 0.68, 16), 0.16);
      panel(s, METAL, side[0], side[1], circle2d(l / 2, 7.05, 0.55, 16), 0.19);
      // Flanking small powder-blue shuttered windows
      for (const u of [1.4, l - 1.4]) {
        panel(s, BLUE_WOOD, side[0], side[1], [[u - 0.55, 6.5], [u + 0.55, 6.5], [u + 0.55, 7.7], [u - 0.55, 7.7]], 0.1);
      }
    }
    // Ground-floor blue door & 2nd-floor blue lattice screen on south courtyard wall
    panel(s, BLUE_WOOD, tLow.south[0], tLow.south[1], [[3.0, 0.1], [4.3, 0.1], [4.3, 2.2], [3.0, 2.2]], 0.1);
    panel(s, BLUE_WOOD, tMid.south[0], tMid.south[1], [[3.4, 4.1], [5.4, 4.1], [5.4, 5.1], [3.4, 5.1]], 0.1);
    panel(s, BLUE_WOOD, tMid.south[0], tMid.south[1], [[1.1, 3.6], [2.1, 3.6], [2.1, 4.9], [1.1, 4.9]], 0.1);

    // C. East Courtyard Entrance Gallery (w589578694: x = 15.88..19.35, z = -6.70..+7.30)
    s.box(BALUSTRADE, 17.6, 0.3, 3.5, 14.0, 0, 1.0);
    s.box(WHITE, 17.6, 0.3, 3.45, 14.0, 1.0, 5.2);
    gable(s, WHITE, TILE_BRIGHT, 17.6, 0.3, 3.5, 14.0, 5.1, 6.8, "z", 0.55);

    // D. South Gatehouse Wing (w589578695: x = 7.55..19.45, z = +7.30..+12.90)
    s.box(BALUSTRADE, 13.5, 10.1, 11.9, 5.5, 0, 1.0);
    s.box(WHITE, 13.5, 10.1, 11.8, 5.4, 1.0, 5.2);
    hipped(s, TILE_BRIGHT, 13.5, 10.1, 11.8, 5.4, 5.1, 7.1, 0.6);

    // Low whitewashed compound courtyard wall linking hall and clock tower along the north edge
    s.box(WHITE, 13.0, -6.5, 5.8, 0.5, 0, 3.2);
    s.box(TILE_BRIGHT, 13.0, -6.5, 5.8, 0.9, 3.2, 3.6);

    return {
      s: s.turn(2.7),
      at: [9.957483, 76.259302],
      building: "w589578696",
      replaces: "w589578697,w589578694,w589578695",
      name: "Paradesi Synagogue",
      notes: "Original 3D shape from OpenStreetMap outlines w589578696, w589578697, w589578694, w589578695 and Wikimedia Commons photo (G clock tower entrance side.jpg). Clock tower height is 45 feet (13.7 m) per Kerala Tourism and World Monuments Fund; hall and courtyard wing heights are estimated from photos.",
    };
  },
};

const out = process.argv[2];
if (!out) {
  console.error("Usage: node site/scripts/art/kochi.mjs OUT_FOLDER [name ...]");
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const wanted = process.argv.slice(3);
const names = wanted.length ? wanted : Object.keys(LANDMARKS);
for (const name of names) {
  const fn = LANDMARKS[name];
  if (!fn) { console.error(`Unknown landmark: ${name}`); process.exit(1); }
  const { s, at, building, replaces, name: title, notes } = fn();
  const file = join(out, `${name}.glb`);
  writeFileSync(file, glb(s));
  const extra = [
    `--building ${building}`,
    ...(replaces ? [`--replaces ${replaces}`] : []),
    `--at "${at.join(", ")}"`,
    `--name "${title}"`,
    `--by eskrishnaram-ai`,
    `--source "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/kochi.mjs"`,
    `--license MIT`,
    `--notes "${notes}"`,
  ].join(" ");
  console.log(`npm run landmark -- places/in/kochi ${file} ${extra}`);
}
