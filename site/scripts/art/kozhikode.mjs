// Kozhikode's historic landmarks: original shapes drawn from OpenStreetMap outlines, published dimensions, and openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/kozhikode.mjs OUT_FOLDER [name ...]
// Then place each on the map with `npm run landmark`. The commands are printed.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, rect, round, shape } from "./tools.mjs";

const { PI, cos, sin, max, hypot } = Math;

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
const circle2d = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);

/** Flat panel slightly offset in front of a vertical wall running from `a` to `b` ([east, south]), with outside on the right. */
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

/** Pitched gabled roof over a rectangle centered at (x, z), width w, depth d. */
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

/** Hipped Mangalore clay-tile roof over a rectangle centered at (x, z), width w, depth d. */
function hipped(s, roof, x, z, w, d, eave, ridge, over = 0.7, inset = null) {
  const W = w + over * 2, D = d + over * 2;
  const k = inset ?? Math.min(W, D) * 0.42;
  const rw = max(0.2, W - k * 2), rd = max(0.2, D - k * 2);
  s.skin(roof, [rect(x, z, W, D, eave), rect(x, z, rw, rd, ridge)], { base: true, cap: true });
}

/** Square pyramid / spire centered at (x, z). */
function pyramid(s, m, x, z, w, d, y0, y1, steps = 1) {
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, f = max(0.03, 1 - t);
    rings.push(rect(x, z, w * f, d * f, mix(y0, y1, t)));
  }
  s.skin(m, rings, { base: true, cap: true });
}

/** Vertical cross finial at (x, y0..y0+h, z), arms oriented along `axis` ("x" or "z"). */
function crossFinial(s, m, x, z, y0, h, thick = 0.14, axis = "x") {
  s.box(m, x, z, thick, thick, y0, y0 + h);
  const armW = h * 0.54, armY = y0 + h * 0.68;
  if (axis === "x") s.box(m, x, z, armW, thick, armY - thick / 2, armY + thick / 2);
  else s.box(m, x, z, thick, armW, armY - thick / 2, armY + thick / 2);
}

/** Kerala triangular carved gable dormer (mukhapu) protruding from a hipped roof. */
function mukhapu(s, trim, roof, wood, x, z, w, depth, y0, h, dir = "z") {
  const eave = y0, ridge = y0 + h;
  if (dir === "+z" || dir === "-z") {
    const f = dir === "+z" ? 1 : -1;
    const zIn = z - f * depth * 0.5, zOut = z + f * depth * 0.5;
    const pL = [x - w / 2, eave, zOut], pR = [x + w / 2, eave, zOut], pT = [x, ridge, zOut + f * 0.28];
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
    const pL = [xOut, eave, z - w / 2], pR = [xOut, eave, z + w / 2], pT = [xOut + f * 0.28, ridge, z];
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

/** Cylindrical classical column at (x, z) from y0 to y1. */
function column(s, m, x, z, r, y0, y1, n = 10) {
  s.box(m, x, z, r * 2.4, r * 2.4, y0, y0 + 0.28);
  s.skin(m, [round(r, y0 + 0.28, n, x, z), round(r * 0.9, y1 - 0.28, n, x, z)], { cap: false, base: false });
  s.box(m, x, z, r * 2.4, r * 2.4, y1 - 0.28, y1);
}

/** Arched window with optional frame along wall a->b. */
function archWindow(s, a, b, u, w, y0, y1, { frame, pane, out = 0.08, pointedArch = false } = {}) {
  const fn = pointedArch ? pointed : arch;
  if (frame) panel(s, frame, a, b, fn(u, w + 0.36, y0 - 0.1, y1 + 0.22), out);
  panel(s, pane, a, b, fn(u, w, y0, y1), out + 0.06);
}

/** Outward-facing wall segments [a, b] of a box centered at (x, z). */
function wallsOf(x, z, w, d) {
  return {
    south: [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2]],
    east:  [[x + w / 2, z + d / 2], [x + w / 2, z - d / 2]],
    north: [[x + w / 2, z - d / 2], [x - w / 2, z - d / 2]],
    west:  [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2]],
  };
}

/** Spherical dome on a base ring at (x, y0, z). */
function dome(s, m, x, z, r, y0, h, n = 16, stacks = 7) {
  const rings = [];
  for (let i = 0; i <= stacks; i++) {
    const a = (i / stacks) * (PI / 2);
    rings.push(round(max(0.05, r * cos(a)), y0 + h * sin(a), n, x, z));
  }
  s.skin(m, rings, { cap: true, base: false });
}

// Shared Malabar / Kozhikode architectural materials (named for OpenCities' surface shaders).
const WHITE = "stone #f2f0ea";
const WHITE2 = "stone #dfdCD4";
const CREAM = "stone #eae2cf";
const CREAM2 = "stone #d8ceb5";
const PLINTH = "stone #5a554f";
const DARK_PLINTH = "ashlar #393634";
const GRANITE = "ashlar #58534c";
const RED_STEPS = "brick #964538";
const CRIMSON = "brick #8d3228";
const TILE = "tile #854634";
const TILE_BRIGHT = "tile #a0543a";
const TILE_DARK = "tile #6c3a2c";
const WOOD = "paint #583a27";
const WOOD_DARK = "paint #3d281b";
const EMERALD = "paint #3d9874";
const MINT_LOUVER = "paint #5d9884";
const AZURE = "paint #2d7cb8";
const POWDER_BLUE = "paint #6284ad";
const NAVY_SHUTTER = "paint #34476b";
const METAL = "metal #464c52";
const RAIL_BLUE = "metal #5c758a";
const GOLD = "gold #cfa346";
const LAMP = "lamp #f5e6be";

const LANDMARKS = {
  // 1. Mishkal Mosque (Mithqalpalli, 14th century, Kuttichira)
  // OSM way 362581916: 29.6 m E-W x 24.3 m N-S, aligned ~0.84 deg off E-W.
  // Iconic four-tiered Malabar timber-and-tile mosque without domes or minarets, with emerald-green ground walls,
  // cream-framed arched blue wooden doors, slanted mint-green louvered upper storeys, and carved gable roof with kalasams.
  "mishkal-mosque"() {
    const s = shape();
    // Main prayer hall body (aligned bbox x = -13.6..+16.0 -> centered at cx = 1.2, cz = 2.6, w = 29.2, d = 21.0)
    // Plus the NE portico/ablution wing (x = 4.1..16.0, z = -10.1..-7.0)
    const cx = 1.2, cz = 3.2, W = 28.8, D = 20.6;

    // 3-stepped whitewashed stone plinth (seen clearly in Mishkal_Mosque_Kozhikode.jpg)
    s.box(CREAM2, cx, cz, W + 2.2, D + 2.2, 0, 0.35);
    s.box(CREAM, cx, cz, W + 1.4, D + 1.4, 0.35, 0.68);
    s.box(CREAM2, cx, cz, W + 0.6, D + 0.6, 0.68, 0.98);

    // NE annex extension matching OSM footprint notch
    s.box(CREAM2, 10.0, -8.4, 11.4, 3.4, 0, 0.9);
    s.box(EMERALD, 10.0, -8.4, 11.0, 3.2, 0.9, 4.1);
    hipped(s, TILE, 10.0, -8.4, 11.0, 3.2, 4.0, 5.8, 0.7);

    // Tier 1: Emerald-green ground floor hall (0.98..4.5 m) with cream arched frames & bright blue doors
    s.box(EMERALD, cx, cz, W, D, 0.98, 4.5);
    const w1 = wallsOf(cx, cz, W, D);
    // Long South (+z) and North (-z) facades: 8 arched blue doors alternating with smaller cream blind arches
    for (const side of [w1.south, w1.north]) {
      for (let i = 0; i < 8; i++) {
        const u = 2.4 + i * 3.4;
        archWindow(s, side[0], side[1], u, 1.35, 1.05, 3.85, { frame: CREAM, pane: AZURE });
        if (i < 7) {
          archWindow(s, side[0], side[1], u + 1.7, 0.95, 1.35, 2.95, { frame: CREAM, pane: CREAM2 });
        }
      }
    }
    // East (+x) entrance and West (-x) qibla facades: 5 arched blue doors
    for (const side of [w1.east, w1.west]) {
      for (let i = 0; i < 5; i++) {
        const u = 2.5 + i * 3.9;
        archWindow(s, side[0], side[1], u, 1.35, 1.05, 3.85, { frame: CREAM, pane: AZURE });
        if (i < 4) {
          archWindow(s, side[0], side[1], u + 1.95, 0.95, 1.35, 2.95, { frame: CREAM, pane: CREAM2 });
        }
      }
    }
    // White rain gutter cornice + Tier 1 overhanging Mangalore clay-tile skirt (4.35..6.3 m)
    s.box(WHITE, cx, cz, W + 1.7, D + 1.7, 4.25, 4.45);
    s.skin(TILE, [rect(cx, cz, W + 1.9, D + 1.9, 4.4), rect(cx, cz, W - 4.2, D - 4.2, 6.4)], { base: true, cap: true });

    // Tier 2: Wooden balustraded verandah gallery + dark-green upper prayer room (6.2..8.5 m)
    const W2 = W - 4.4, D2 = D - 4.4;
    s.box(WOOD, cx, cz, W2 + 0.2, D2 + 0.2, 6.3, 7.15); // carved wooden verandah railing
    s.box(EMERALD, cx, cz, W2 - 1.2, D2 - 1.2, 6.3, 8.6);
    // Warm interior evening glow along gallery openings
    s.box(LAMP, cx, cz, W2 - 1.15, D2 - 3.0, 7.35, 8.1);
    s.box(LAMP, cx, cz, W2 - 3.0, D2 - 1.15, 7.35, 8.1);
    // Tier 2 overhanging tiled roof skirt (8.4..10.3 m)
    s.skin(TILE_DARK, [rect(cx, cz, W2 + 1.9, D2 + 1.9, 8.4), rect(cx, cz, W2 - 4.0, D2 - 4.0, 10.35)], { base: true, cap: true });

    // Tier 3: Signature slanted pale-mint slatted wooden louver storey (10.2..12.2 m)
    const W3 = W2 - 4.4, D3 = D2 - 4.4;
    s.skin(MINT_LOUVER, [rect(cx, cz, W3 - 1.2, D3 - 1.2, 10.2), rect(cx, cz, W3 + 0.4, D3 + 0.4, 12.2)], { base: true, cap: true });
    // Timber horizontal louver bands around Tier 3
    for (const y of [10.6, 11.1, 11.6, 12.05]) {
      const f = (y - 10.2) / 2.0;
      s.box(WOOD_DARK, cx, cz, mix(W3 - 1.1, W3 + 0.5, f), mix(D3 - 1.1, D3 + 0.5, f), y, y + 0.12);
    }
    // Tier 3 tiled roof skirt (12.0..13.55 m)
    s.skin(TILE, [rect(cx, cz, W3 + 1.8, D3 + 1.8, 12.05), rect(cx, cz, W3 - 3.2, D3 - 3.2, 13.6)], { base: true, cap: true });

    // Tier 4: Upper slatted timber attic storey (13.4..14.8 m) + crowned gable tile roof (14.7..16.7 m)
    const W4 = W3 - 3.6, D4 = D3 - 3.6;
    s.skin(MINT_LOUVER, [rect(cx, cz, W4 - 0.8, D4 - 0.8, 13.45), rect(cx, cz, W4 + 0.3, D4 + 0.3, 14.85)], { base: true, cap: true });
    gable(s, WOOD_DARK, TILE_DARK, cx, cz, W4 + 0.4, D4 + 0.4, 14.75, 16.9, "x", 0.75);
    // Decorative timber gable trim & 3 traditional brass kalasam finials along the main ridge (~17.8 m)
    for (const kx of [cx - W4 * 0.38, cx, cx + W4 * 0.38]) {
      s.skin(GOLD, [round(0.22, 16.85, 8, kx, cz), round(0.28, 17.25, 8, kx, cz), round(0.06, 17.85, 8, kx, cz)], { base: true, cap: true });
    }

    return {
      s: s.turn(-0.84),
      at: [11.245634, 75.776111],
      building: "w362581916",
      name: "Mishkal Mosque",
      notes: "Original 3D shape from OpenStreetMap outline w362581916 and Wikimedia Commons photos (Mishkal Mosque Kozhikode.jpg, Mithqalpalli Mosque - Kozhikode - Kerala 02.JPG). Four-tier height (~17.8 m to finials) estimated from photo proportions against the 29.6 m mapped footprint.",
    };
  },

  // 2. Tali Maha Shiva Temple (14th century, Zamorin era, Tali)
  // OSM way 799277151: 47.2 m E-W x 40.4 m N-S outer temple cloister & inner sanctum, aligned due E-W/N-S.
  // Features the iconic two-storey crimson-and-tile East Gopuram with carved mukhapu gable, bronze deepastambham,
  // nalambalam cloister with evening lamp-rack glow, namaskara mandapam, and two-tiered square Kerala srikovil.
  "tali-shiva-temple"() {
    const s = shape();
    // Outer footprint in OSM: x = -22.5..+24.0 (w=46.5), z = -24.5..+15.5 (d=40.0) -> center (0.75, -4.5)
    const cx = 0.75, cz = -4.5;

    // Outer Nalambalam / Chuttambalam cloister 4 wings enclosing an open stone courtyard
    const cloister = [
      { x: -19.2, z: cz, w: 6.4, d: 38.6 },   // West wing
      { x: 20.6, z: cz, w: 6.4, d: 38.6 },    // East entrance wing
      { x: cx, z: -21.2, w: 33.6, d: 6.4 },   // North wing
      { x: cx, z: 12.2, w: 33.6, d: 6.4 },    // South wing
    ];
    for (const c of cloister) {
      s.box(GRANITE, c.x, c.z, c.w + 0.4, c.d + 0.4, 0, 1.0);
      s.box(CRIMSON, c.x, c.z, c.w, c.d, 1.0, 3.6);
      s.box(WHITE, c.x, c.z, c.w + 0.1, c.d + 0.1, 3.4, 3.8);
      // Traditional vilakkumadam lamp-rack warm glow at night
      s.box(LAMP, c.x, c.z, c.w + 0.05, c.d - 2.0, 2.2, 2.55);
      hipped(s, TILE_BRIGHT, c.x, c.z, c.w, c.d, 3.7, 6.4, 0.85);
    }

    // Iconic Two-Storey East Gopuram Entrance Gatehouse (seen in 09192022_Tali_Shiva_Mahakshetra_temples,_Kozhikode_003.jpg)
    const gx = 20.8, gz = cz;
    // Granite entry steps leading up to the east portal
    for (let i = 0; i < 4; i++) {
      s.box(GRANITE, gx + 4.4 + i * 0.45, gz, 0.55, 6.8, 0, 1.05 - i * 0.24);
    }
    // Lower Gopuram hall (crimson walls, white-framed arched doorway, granite pillars)
    s.box(CRIMSON, gx, gz, 7.6, 13.2, 1.0, 4.4);
    const gEast = [[gx + 3.8, gz + 6.6], [gx + 3.8, gz - 6.6]];
    archWindow(s, gEast[0], gEast[1], 6.6, 3.0, 1.0, 3.9, { frame: WHITE, pane: WOOD_DARK });
    for (const dz of [-4.6, -2.5, 2.5, 4.6]) s.box(GRANITE, gx + 4.0, gz + dz, 0.5, 0.5, 1.0, 4.2);
    // Wide overhanging lower Mangalore clay-tile roof (4.2..6.8 m) + carved mukhapu front gable
    hipped(s, TILE_BRIGHT, gx, gz, 8.0, 13.6, 4.2, 6.9, 1.05);
    mukhapu(s, WHITE, TILE_BRIGHT, WOOD_DARK, gx + 4.6, gz, 4.6, 2.8, 4.5, 2.8, "+x");
    // Recessed upper wooden-slatted gallery (6.7..8.8 m) + dramatic sweeping second tiled roof (8.6..11.8 m)
    s.box(WOOD, gx, gz, 5.4, 10.2, 6.7, 8.75);
    s.box(CRIMSON, gx, gz, 5.6, 10.4, 6.7, 7.3);
    gable(s, WOOD_DARK, TILE_BRIGHT, gx, gz, 5.8, 10.8, 8.65, 11.75, "z", 1.15);
    // 3 golden kalasams crowning the Gopuram ridge (~12.6 m)
    for (const kz of [-3.4, 0, 3.4]) {
      s.skin(GOLD, [round(0.22, 11.7, 8, gx, gz + kz), round(0.28, 12.05, 8, gx, gz + kz), round(0.06, 12.6, 8, gx, gz + kz)], { base: true, cap: true });
    }

    // Tall Bronze Deepastambham (multi-tier temple lamp pillar directly east of the Gopuram steps)
    const dx = 25.4, dz = cz;
    s.box(GRANITE, dx, dz, 1.5, 1.5, 0, 0.75);
    s.skin(GOLD, [round(0.24, 0.75, 10, dx, dz), round(0.14, 5.6, 10, dx, dz)], { base: true, cap: true });
    for (let i = 0; i < 6; i++) {
      const ly = 1.4 + i * 0.72, lr = 0.72 - i * 0.08;
      s.skin(GOLD, [round(lr, ly, 10, dx, dz), round(lr * 0.75, ly + 0.16, 10, dx, dz)], { base: true, cap: true });
    }
    s.box(LAMP, dx, dz, 0.32, 0.32, 5.5, 5.95);

    // Inner Sanctum (Two-Tiered Square Kerala Srikovil, inside the open courtyard, slightly west of center)
    const sx = -4.2, sz = cz;
    s.box(GRANITE, sx, sz, 12.2, 12.2, 0, 1.4);
    s.box(CRIMSON, sx, sz, 11.0, 11.0, 1.4, 4.8);
    // Lower sweeping copper/crimson-tile pyramidal roof skirt
    s.skin(TILE, [rect(sx, sz, 13.4, 13.4, 4.55), rect(sx, sz, 7.8, 7.8, 7.6)], { base: true, cap: true });
    // Upper sanctum storey + steep pyramidal second roof + gleaming golden stupika finial (~14.2 m)
    s.box(CRIMSON, sx, sz, 7.2, 7.2, 7.4, 9.6);
    s.box(WOOD, sx, sz, 7.4, 7.4, 8.8, 9.5);
    pyramid(s, TILE_BRIGHT, sx, sz, 9.4, 9.4, 9.4, 13.1, 3);
    s.skin(GOLD, [round(0.32, 13.0, 10, sx, sz), round(0.42, 13.45, 10, sx, sz), round(0.08, 14.3, 10, sx, sz)], { base: true, cap: true });

    // Namaskara Mandapam (square pillared pavilion between the Srikovil and East Gopuram)
    const mx = 7.4, mz = cz;
    s.box(GRANITE, mx, mz, 6.2, 6.2, 0, 0.9);
    for (const px of [-2.2, 2.2]) for (const pz of [-2.2, 2.2]) column(s, GRANITE, mx + px, mz + pz, 0.28, 0.9, 3.8);
    pyramid(s, TILE_BRIGHT, mx, mz, 7.4, 7.4, 3.7, 6.9, 2);
    s.box(GOLD, mx, mz, 0.26, 0.26, 6.8, 7.5);

    // Secondary west/north/south roof gables (mukhapu)
    mukhapu(s, WHITE, TILE_BRIGHT, WOOD_DARK, -22.4, cz, 3.6, 2.2, 4.1, 2.4, "-x");
    mukhapu(s, WHITE, TILE_BRIGHT, WOOD_DARK, cx, -24.4, 3.6, 2.2, 4.1, 2.4, "-z");
    mukhapu(s, WHITE, TILE_BRIGHT, WOOD_DARK, cx, 15.4, 3.6, 2.2, 4.1, 2.4, "+z");

    return {
      s,
      at: [11.247630, 75.787152],
      building: "w799277151",
      name: "Tali Maha Shiva Temple",
      notes: "Original 3D shape from OpenStreetMap outline w799277151 and Wikimedia Commons photos (09192022 Tali Shiva Mahakshetra temples, Kozhikode 003.jpg and 011.jpg). Two-storey gopuram (~12.6 m) and srikovil (~14.3 m) heights estimated from photo proportions.",
    };
  },

  // 3. Kozhikode Lighthouse / Calicut Lighthouse (built 1907, Kozhikode Beach)
  // OSM way 804376215: circular masonry tower, diameter 3.2 m, published height 15 m (49 ft).
  "kozhikode-lighthouse"() {
    const s = shape();
    // Ground masonry pedestal ring (0..1.2 m)
    s.skin(WHITE2, [round(1.75, 0, 18), round(1.62, 1.2, 18)], { base: true, cap: true });
    // Tapered crisp whitewashed cylindrical masonry tower shaft (1.2..10.4 m)
    s.skin(WHITE, [round(1.58, 1.2, 18), round(1.42, 10.4, 18)], { base: false, cap: true });
    // Small dark recessed doorway on the east side + narrow vertical stair slit windows
    s.box(WOOD_DARK, 1.48, 0, 0.35, 0.9, 0.3, 2.3);
    for (const y of [4.2, 7.2]) s.box(METAL, 1.44, 0, 0.22, 0.42, y, y + 0.9);
    // Flared corbelled circular gallery deck (10.3..11.45 m)
    s.skin(WHITE, [
      round(1.42, 10.3, 18),
      round(1.65, 10.65, 18),
      round(1.98, 11.0, 18),
      round(2.02, 11.42, 18),
      round(1.92, 11.45, 18),
    ], { base: false, cap: true });
    // Circular blue-gray metal safety railing around the gallery (11.45..12.35 m)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI, b = ((i + 1) / 12) * 2 * PI;
      const x1 = 1.88 * cos(a), z1 = -1.88 * sin(a), x2 = 1.88 * cos(b), z2 = -1.88 * sin(b);
      s.bar(RAIL_BLUE, [x1, 11.42, z1], [x1, 12.32, z1], 0.06);
      s.bar(RAIL_BLUE, [x1, 12.32, z1], [x2, 12.32, z2], 0.06);
      s.bar(RAIL_BLUE, [x1, 11.9, z1], [x2, 11.9, z2], 0.045);
    }
    // Lantern pedestal (11.42..12.15 m) + glowing octagonal glazed lantern room (12.15..13.55 m)
    s.skin(WHITE2, [round(1.25, 11.42, 12), round(1.22, 12.15, 12)], { cap: true });
    s.skin(LAMP, [round(1.06, 12.15, 12), round(1.06, 13.52, 12)], { cap: true });
    // Dark vertical astragal bars framing the glazed lantern room
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI;
      s.bar(METAL, [1.14 * cos(a), 12.15, -1.14 * sin(a)], [1.14 * cos(a), 13.58, -1.14 * sin(a)], 0.08);
    }
    // Dark cornice + white domed lantern cupola (13.55..14.65 m) + finial reaching 15.0 m!
    s.skin(METAL, [round(1.24, 13.5, 12), round(1.18, 13.72, 12)], { base: true, cap: true });
    dome(s, WHITE, 0, 0, 1.12, 13.7, 0.92, 14, 5);
    s.skin(WHITE2, [round(0.16, 14.55, 8), round(0.05, 15.0, 8)], { base: true, cap: true });

    return {
      s,
      at: [11.258441, 75.769170],
      building: "w804376215",
      name: "Kozhikode Lighthouse",
      notes: "Original 3D shape from OpenStreetMap outline w804376215 and Wikimedia Commons photo (Lighthousecalicut.JPG). Tower height is 15 m per Wikipedia (Kozhikode Lighthouse) and OpenStreetMap.",
    };
  },

  // 4. Mother of God Cathedral (Matri Dei Cathedral, founded 1513 / rebuilt 1724, Beach Road)
  // OSM way 1335581703: 20.8 m wide nave extending west (+z in aligned coords) to front facade, 32.2 m wide east transepts (-z).
  // Crisp whitewashed Romanesque-Malabar facade with 4-column front portico ("MATRI DEI"), twin bell towers topped by
  // cylindrical colonnaded cupolas, clay-tile window hoods (chajjas), and a grand white crossing dome behind the nave.
  "mother-of-god-cathedral"() {
    const s = shape();
    const cx = 0.25, frontZ = 22.8, transZ = -9.7;

    // Dark masonry plinth under the whole cathedral
    s.box(PLINTH, cx, 9.6, 20.8, 26.6, 0, 0.8);
    s.box(PLINTH, cx, transZ, 32.2, 12.6, 0, 0.8);
    // Grand front entry steps along the west facade (+z = 22.8)
    for (let i = 0; i < 4; i++) {
      s.box(PLINTH, cx, frontZ + 0.35 + i * 0.42, 12.8, 0.45, 0, 0.8 - i * 0.18);
    }

    // Main Nave (x = -10.1..+10.6, z = -3.4..+18.4 -> len 21.8 m, w 20.6 m)
    s.box(WHITE, cx, 7.5, 20.4, 21.8, 0.8, 9.6);
    s.box(WHITE, cx, 7.5, 12.6, 22.0, 9.6, 13.2);
    gable(s, WHITE, TILE_BRIGHT, cx, 7.5, 12.6, 22.0, 13.0, 16.6, "z", 0.5);
    // Side aisle lean-to clay tile roofs & paired arched nave windows
    for (const f of [-1, 1]) {
      const wall = f > 0 ? [[cx + 10.2, 18.4], [cx + 10.2, -3.4]] : [[cx - 10.2, -3.4], [cx - 10.2, 18.4]];
      for (let i = 0; i < 4; i++) {
        archWindow(s, wall[0], wall[1], 3.0 + i * 5.2, 1.5, 2.2, 5.8, { frame: WHITE2, pane: NAVY_SHUTTER });
      }
      // Sloped aisle roof strip
      const xIn = cx + f * 6.3, xOut = cx + f * 10.6;
      const p1 = [xOut, 9.5, -3.4], p2 = [xOut, 9.5, 18.4], p3 = [xIn, 11.4, 18.4], p4 = [xIn, 11.4, -3.4];
      if (f > 0) s.quad(TILE_BRIGHT, p1, p2, p3, p4);
      else s.quad(TILE_BRIGHT, p2, p1, p4, p3);
    }

    // Projecting Transepts & Sanctuary (x = -16.4..+15.8, z = -16.0..-3.4)
    s.box(WHITE, cx, transZ, 32.0, 12.5, 0.8, 12.8);
    gable(s, WHITE, TILE_BRIGHT, cx, transZ, 32.0, 12.5, 12.6, 16.5, "x", 0.5);
    for (const f of [-1, 1]) {
      const tx = cx + f * 16.0;
      const tWall = f > 0 ? [[tx, transZ + 6.25], [tx, transZ - 6.25]] : [[tx, transZ - 6.25], [tx, transZ + 6.25]];
      archWindow(s, tWall[0], tWall[1], 4.8, 1.35, 7.6, 10.8, { frame: WHITE2, pane: NAVY_SHUTTER });
      archWindow(s, tWall[0], tWall[1], 7.7, 1.35, 7.6, 10.8, { frame: WHITE2, pane: NAVY_SHUTTER });
    }

    // Grand White Crossing Dome rising behind the nave (prominent in Mother_of_God_(Mater_Dei)_Cathedral,_Calicut.jpg!)
    const dx = cx, dz = transZ;
    s.skin(WHITE, [round(5.6, 13.0, 8, dx, dz), round(5.4, 17.6, 8, dx, dz)], { cap: true });
    s.skin(WHITE2, [round(5.75, 17.4, 8, dx, dz), round(5.75, 17.85, 8, dx, dz)], { base: true, cap: true });
    dome(s, WHITE, dx, dz, 5.1, 17.7, 5.3, 16, 7);
    // Dome lantern & cross (~26.5 m)
    s.skin(WHITE, [round(1.1, 22.8, 10, dx, dz), round(1.05, 24.4, 10, dx, dz)], { cap: true });
    dome(s, WHITE, dx, dz, 1.05, 24.3, 0.75, 10, 4);
    crossFinial(s, WHITE2, dx, dz, 25.0, 1.6, 0.14, "x");

    // Iconic West Front Facade ("MATRI DEI") at z = frontZ = 22.8 (facing +z!)
    // Central facade block between twin towers (x = -4.9..+5.4, z = 18.4..22.8)
    s.box(WHITE, cx, 20.6, 10.4, 4.4, 0.8, 13.4);
    // Triangular central pediment gable (13.4..17.2 m) + cross
    for (let i = 0; i < 6; i++) {
      const t = i / 6, w = mix(10.6, 0.9, t);
      s.box(WHITE, cx, 22.2, w, 1.2, mix(13.4, 17.2, t), mix(13.4, 17.2, (i + 1) / 6));
    }
    crossFinial(s, WHITE2, cx, 22.4, 17.2, 1.4, 0.12, "x");
    // 4-column classical portico projecting slightly at frontZ
    s.box(WHITE, cx, frontZ - 0.15, 10.6, 1.2, 6.2, 7.6); // entablature fascia ("MATRI DEI")
    s.box(WHITE2, cx, frontZ - 0.15, 11.0, 1.5, 7.5, 7.85);
    for (const px of [-4.6, -1.6, 1.6, 4.6]) column(s, WHITE, cx + px, frontZ + 0.15, 0.34, 0.8, 6.25);
    // 3 arched dark-wood doors + 3 circular fanlights + 3 hooded upper arched navy windows
    const cFront = [[cx - 5.2, frontZ], [cx + 5.2, frontZ]];
    for (const u of [2.1, 5.2, 8.3]) {
      archWindow(s, cFront[0], cFront[1], u, 1.85, 0.85, 4.7, { frame: WHITE2, pane: WOOD_DARK });
      panel(s, METAL, cFront[0], cFront[1], circle2d(u, 5.45, 0.65, 12), 0.1);
      archWindow(s, cFront[0], cFront[1], u, 1.35, 8.8, 12.2, { frame: WHITE2, pane: NAVY_SHUTTER });
      // Signature red clay-tile mini-gable rain hood (chajja) over each arched window!
      gable(s, null, TILE_BRIGHT, cx - 5.2 + u, frontZ + 0.35, 2.0, 0.75, 11.8, 12.6, "z", 0.1);
    }

    // Twin Front Bell Towers capped by cylindrical colonnaded cupolas!
    for (const f of [-1, 1]) {
      const tx = cx + f * 7.65, tz = 20.4;
      s.box(WHITE, tx, tz, 5.3, 5.2, 0.8, 18.4);
      // Horizontal molding bands across towers (matching photo)
      for (const y of [7.6, 13.0, 14.0, 18.2]) s.box(WHITE2, tx, tz, 5.75, 5.65, y, y + 0.36);
      // Ground, middle, and belfry arched windows with clay-tile chajja hoods on front (+z)
      const tw = wallsOf(tx, tz, 5.3, 5.2);
      archWindow(s, tw.south[0], tw.south[1], 2.65, 1.3, 0.9, 4.1, { frame: WHITE2, pane: WOOD });
      gable(s, null, TILE_BRIGHT, tx, tz + 2.85, 2.0, 0.7, 3.85, 4.55, "z", 0.1);
      archWindow(s, tw.south[0], tw.south[1], 2.65, 1.35, 8.8, 12.3, { frame: WHITE2, pane: NAVY_SHUTTER });
      gable(s, null, TILE_BRIGHT, tx, tz + 2.85, 2.0, 0.7, 11.95, 12.65, "z", 0.1);
      archWindow(s, tw.south[0], tw.south[1], 2.65, 1.35, 14.8, 17.7, { frame: WHITE2, pane: NAVY_SHUTTER });
      gable(s, null, TILE_BRIGHT, tx, tz + 2.85, 2.0, 0.7, 17.35, 18.05, "z", 0.1);
      // Tapered white shoulder transition (18.5..20.5 m)
      s.skin(WHITE, [rect(tx, tz, 5.3, 5.2, 18.5), rect(tx, tz, 4.0, 4.0, 20.5)], { base: true, cap: true });
      // Signature Cylindrical Colonnaded Cupola (20.5..22.6 m) + domed cap + cross (~24.6 m)!
      s.skin(NAVY_SHUTTER, [round(1.9, 20.5, 16, tx, tz), round(1.9, 22.1, 16, tx, tz)], { cap: true });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 2 * PI;
        s.box(WHITE, tx + 1.98 * cos(a), tz - 1.98 * sin(a), 0.28, 0.28, 20.5, 22.2);
      }
      s.skin(WHITE2, [round(2.18, 22.1, 16, tx, tz), round(2.18, 22.45, 16, tx, tz)], { base: true, cap: true });
      dome(s, WHITE, tx, tz, 2.05, 22.4, 0.85, 16, 4);
      crossFinial(s, WHITE2, tx, tz, 23.2, 1.4, 0.12, "x");
    }

    return {
      s: s.turn(-82.05),
      at: [11.253006, 75.774398],
      building: "w1335581703",
      name: "Mother of God Cathedral",
      notes: "Original 3D shape from OpenStreetMap outline w1335581703 and Wikimedia Commons photos (Mother of God (Mater Dei) Cathedral, Calicut.jpg). Twin cupola (~24.6 m) and crossing dome (~26.6 m) heights estimated from photo proportions against the 20.8 m mapped facade width.",
    };
  },

  // 5. Pazhassi Raja Archaeological Museum (1812 East Hill Bungalow, East Hill)
  // OSM way 798844442: 26.0 m x 21.8 m colonial bungalow facing WSW (+z in aligned coords) + 12.0 m x 9.9 m rear gallery wing.
  // Raised whitewashed basement with arched ventilation openings, grand front stone steps, square white verandah pillars,
  // dark-wood louvered upper gallery band, and sweeping Mangalore clay-tile hipped roof.
  "pazhassi-raja-museum"() {
    const s = shape();
    // Main bungalow block (x = -12.4..+13.6 -> cx = 0.6, z = -3.0..+18.6 -> cz = 7.8, W = 25.8, D = 21.4)
    const cx = 0.6, cz = 7.8, W = 25.8, D = 21.4;

    // Red-trimmed raised whitewashed basement plinth (extending -3.0 m below y=0 to sit solidly on East Hill's slope)
    s.box(PLINTH, cx, cz, W + 0.6, D + 0.6, -3.0, 0);
    s.box(RED_STEPS, cx, cz, W + 0.6, D + 0.6, 0, 0.35);
    s.box(WHITE, cx, cz, W, D, 0.35, 2.2);
    // Semicircular basement ventilation arches on front (+z) and sides (seen in Pazhassi_Raja_Museum.jpg!)
    const bWalls = wallsOf(cx, cz, W, D);
    for (const u of [5.5, 9.2, 16.6, 20.3]) {
      archWindow(s, bWalls.south[0], bWalls.south[1], u, 1.7, 0.35, 1.35, { frame: WHITE2, pane: WOOD_DARK });
    }
    // Central grand flight of entry stairs climbing to the verandah (z = +18.6..+21.8)
    for (let i = 0; i < 7; i++) {
      s.box(GRANITE, cx, 18.6 + i * 0.42, 3.8, 0.48, 0, 2.18 - i * 0.29);
    }
    s.box(WHITE, cx - 2.15, 19.9, 0.45, 2.9, 0, 2.65);
    s.box(WHITE, cx + 2.15, 19.9, 0.45, 2.9, 0, 2.65);

    // Inner museum gallery hall recessed 2.6 m inside the open perimeter verandah (2.2..5.4 m)
    s.box(WHITE, cx, cz, W - 5.2, D - 5.2, 2.2, 4.25);
    s.box(WOOD_DARK, cx, cz, W - 4.9, D - 4.9, 4.2, 5.4); // dark slatted timber upper wall band
    s.box(WOOD_DARK, cx, cz + (D - 5.2) / 2, 3.2, 0.3, 2.2, 4.6); // main central entrance doorway

    // Open perimeter verandah supported by crisp square white masonry pillars (2.2..5.4 m)
    for (let i = 0; i <= 7; i++) {
      const px = mix(cx - W / 2 + 0.45, cx + W / 2 - 0.45, i / 7);
      s.box(WHITE, px, cz + D / 2 - 0.45, 0.56, 0.56, 2.2, 5.35);
      s.box(WHITE, px, cz - D / 2 + 0.45, 0.56, 0.56, 2.2, 5.35);
    }
    for (let i = 1; i <= 5; i++) {
      const pz = mix(cz - D / 2 + 0.45, cz + D / 2 - 0.45, i / 6);
      s.box(WHITE, cx - W / 2 + 0.45, pz, 0.56, 0.56, 2.2, 5.35);
      s.box(WHITE, cx + W / 2 - 0.45, pz, 0.56, 0.56, 2.2, 5.35);
    }
    // Dark timber verandah beam & overhanging eave soffit
    s.box(WOOD_DARK, cx, cz, W + 0.5, D + 0.5, 5.25, 5.45);
    // Broad sweeping Mangalore clay-tile hipped roof (5.3..11.2 m)
    hipped(s, TILE_BRIGHT, cx, cz, W, D, 5.3, 11.2, 1.1, 8.0);

    // Rear projecting gallery wing matching OSM outline (x = -6.6..+5.4 -> rx = -0.6, z = -12.8..-3.0 -> rz = -7.9, rw = 12.0, rd = 10.0)
    const rx = -0.6, rz = -7.9, rw = 12.0, rd = 10.0;
    s.box(PLINTH, rx, rz, rw + 0.5, rd + 0.5, -3.0, 0);
    s.box(RED_STEPS, rx, rz, rw + 0.5, rd + 0.5, 0, 0.35);
    s.box(WHITE, rx, rz, rw, rd, 0.35, 2.2);
    s.box(WHITE, rx, rz, rw - 2.6, rd - 2.2, 2.2, 5.2);
    for (const sx of [-1, 1]) {
      for (let i = 0; i <= 3; i++) {
        s.box(WHITE, rx + sx * (rw / 2 - 0.4), mix(rz - rd / 2 + 0.4, rz + rd / 2 - 0.4, i / 3), 0.5, 0.5, 2.2, 5.25);
      }
    }
    hipped(s, TILE_BRIGHT, rx, rz, rw, rd, 5.15, 8.9, 0.9);

    return {
      s: s.turn(-84.75),
      at: [11.292697, 75.778192],
      building: "w798844442",
      name: "Pazhassi Raja Archaeological Museum",
      notes: "Original 3D shape from OpenStreetMap outline w798844442 and Wikimedia Commons photo (Pazhassi Raja Museum.jpg). Single-storey colonial Malabar bungalow height (~11.2 m ridge) estimated from photo proportions against the 25.8 m mapped facade width.",
    };
  },

  // 6. CSI Cathedral Church / BEM Cathedral (built 1864 by Basel Mission, Mananchira)
  // OSM way 376932997: 30.9 m E-W x 19.7 m N-S cruciform church with tall 4-storey white west bell tower & spire,
  // high clerestory nave, tiled side aisles with powder-blue pointed-arch shuttered windows, projecting gabled transepts, and east polygonal apse.
  "csi-cathedral"() {
    const s = shape();

    // Dark charcoal stone plinth under the whole church
    s.box(DARK_PLINTH, 0, -0.4, 24.4, 19.2, 0, 0.9);

    // High Central Clerestory Nave (x = -11.9..+12.0, z = -0.4, w = 23.9, d = 9.4)
    s.box(WHITE, 0.05, -0.4, 23.9, 9.4, 0.9, 9.5);
    gable(s, WHITE, TILE, 0.05, -0.4, 23.9, 9.4, 9.4, 12.6, "x", 0.55);
    // Clerestory trefoil/lunette windows along North and South upper nave walls (seen in Side_View_of_Cathedral_Church,_Calicut.jpg)
    const naveN = [[11.8, -5.1], [-11.8, -5.1]], naveS = [[-11.8, 4.3], [11.8, 4.3]];
    for (const side of [naveN, naveS]) {
      for (const u of [5.5, 11.0, 17.5]) {
        archWindow(s, side[0], side[1], u, 1.35, 7.2, 8.4, { frame: WHITE2, pane: POWDER_BLUE });
      }
    }

    // Lower Side Aisles (North z = -9.6..-5.1, South z = +4.3..+8.8) with sloped Mangalore clay-tile roofs & blue pointed-arch windows
    for (const f of [-1, 1]) {
      const az = -0.4 + f * 6.95;
      s.box(WHITE, -0.1, az, 23.8, 4.6, 0.9, 4.5);
      // Lean-to clay-tile aisle roof sloping from y=6.8 down to y=4.35
      const zIn = -0.4 + f * 4.6, zOut = -0.4 + f * 9.55;
      const p1 = [-12.2, 4.35, zOut], p2 = [12.0, 4.35, zOut], p3 = [12.0, 6.85, zIn], p4 = [-12.2, 6.85, zIn];
      if (f > 0) s.quad(TILE, p1, p2, p3, p4);
      else s.quad(TILE, p2, p1, p4, p3);
      // Pointed-arch powder-blue shuttered aisle windows
      const aWall = f > 0 ? [[-12.0, zOut - 0.3], [11.8, zOut - 0.3]] : [[11.8, zOut + 0.3], [-12.0, zOut + 0.3]];
      for (const u of [4.8, 10.4, 19.2]) {
        archWindow(s, aWall[0], aWall[1], u, 1.75, 1.4, 3.85, { frame: WHITE2, pane: POWDER_BLUE, pointedArch: true });
      }
    }

    // Projecting Gabled Transepts (North & South, centered at x = +4.6, matching Side_View_of_Cathedral_Church,_Calicut.jpg!)
    const trx = 4.6;
    s.box(WHITE, trx, -0.4, 8.2, 19.4, 0.9, 8.6);
    gable(s, WHITE, TILE, trx, -0.4, 8.2, 19.4, 8.5, 11.4, "z", 0.55);
    for (const f of [-1, 1]) {
      const tz = -0.4 + f * 9.7;
      // Lower gabled entrance porch projecting outward + red entry steps + blue double doors
      const pz = -0.4 + f * 10.6;
      s.box(WHITE, trx, pz, 7.6, 2.2, 0.9, 4.5);
      gable(s, WHITE, TILE, trx, pz, 7.6, 2.2, 4.4, 6.2, "z", 0.45);
      s.box(RED_STEPS, trx, pz + f * 1.4, 5.2, 1.0, 0, 0.9);
      const pWall = f > 0 ? [[trx - 3.8, pz + 1.1], [trx + 3.8, pz + 1.1]] : [[trx + 3.8, pz - 1.1], [trx - 3.8, pz - 1.1]];
      archWindow(s, pWall[0], pWall[1], 3.8, 2.2, 0.9, 4.1, { frame: WHITE2, pane: POWDER_BLUE });
      // Upper pointed-arch blue window on transept gable
      const tWall = f > 0 ? [[trx - 4.1, tz], [trx + 4.1, tz]] : [[trx + 4.1, tz], [trx - 4.1, tz]];
      archWindow(s, tWall[0], tWall[1], 4.1, 1.5, 5.8, 8.1, { frame: WHITE2, pane: POWDER_BLUE, pointedArch: true });
    }

    // Polygonal East Sanctuary Apse (seen clearly in CSI_Cathedral_Rear-View.jpg! x = +12.0..+15.5, z = -0.4)
    const ax = 13.4, az = -0.4;
    s.skin(DARK_PLINTH, [round(3.7, 0, 6, ax, az), round(3.7, 1.0, 6, ax, az)], { base: true, cap: true });
    s.skin(WHITE, [round(3.6, 1.0, 6, ax, az), round(3.6, 4.7, 6, ax, az)], { cap: true });
    s.skin(TILE, [round(4.15, 4.6, 6, ax, az), round(0.4, 7.1, 6, ax, az)], { base: true, cap: true });
    // Arched blue window on east apse wall + circular oculus on east nave gable
    const eWall = [[12.0, 4.3], [12.0, -5.1]];
    panel(s, WHITE2, eWall[0], eWall[1], circle2d(4.7, 8.8, 0.85, 14), 0.1);
    panel(s, POWDER_BLUE, eWall[0], eWall[1], circle2d(4.7, 8.8, 0.62, 14), 0.15);
    const apseE = [[ax + 3.6, az + 1.8], [ax + 3.6, az - 1.8]];
    archWindow(s, apseE[0], apseE[1], 1.8, 1.35, 1.6, 4.0, { frame: WHITE2, pane: POWDER_BLUE });

    // Iconic 4-Storey Tall White West Bell Tower & Pyramidal Spire (x = -13.6, z = -0.4, matching CSI_Cathedral_Church_(BEM),_Calicut.jpeg!)
    const bx = -13.4, bz = -0.4;
    // Ground storey with protruding gabled arched entrance porches on West, North, and South
    s.box(DARK_PLINTH, bx, bz, 5.4, 5.4, 0, 0.7);
    s.box(WHITE, bx, bz, 5.2, 5.2, 0.7, 6.2);
    // Projecting gabled porch hood on West (-x)
    s.box(WHITE, bx - 2.9, bz, 1.1, 4.6, 0.7, 4.8);
    gable(s, WHITE, WHITE2, bx - 2.9, bz, 1.1, 4.6, 4.7, 6.4, "x", 0.15);
    const porchW = [[bx - 3.45, bz - 2.3], [bx - 3.45, bz + 2.3]];
    archWindow(s, porchW[0], porchW[1], 2.3, 2.3, 0.7, 4.3, { frame: WHITE2, pane: WOOD_DARK });
    // 2nd, 3rd, and 4th tower stages tapering gently with bold white horizontal cornices
    s.box(WHITE2, bx, bz, 5.65, 5.65, 6.0, 6.38);
    s.box(WHITE, bx, bz, 4.8, 4.8, 6.38, 10.6);
    s.box(WHITE2, bx, bz, 5.25, 5.25, 10.45, 10.82);
    s.box(WHITE, bx, bz, 4.5, 4.5, 10.82, 14.9);
    s.box(WHITE2, bx, bz, 4.95, 4.95, 14.75, 15.12);
    s.box(WHITE, bx, bz, 4.25, 4.25, 15.12, 19.2);
    s.box(WHITE2, bx, bz, 4.65, 4.65, 19.05, 19.4);

    // Tiered arched louvered openings on all 4 faces of the bell tower
    const tw2 = wallsOf(bx, bz, 4.8, 4.8);
    const tw3 = wallsOf(bx, bz, 4.5, 4.5);
    const tw4 = wallsOf(bx, bz, 4.25, 4.25);
    for (const side of Object.values(tw2)) {
      archWindow(s, side[0], side[1], 2.4, 1.05, 7.1, 9.7, { frame: WHITE2, pane: WOOD });
    }
    for (const side of Object.values(tw3)) {
      archWindow(s, side[0], side[1], 1.55, 0.82, 11.6, 13.9, { frame: WHITE2, pane: WOOD });
      archWindow(s, side[0], side[1], 2.95, 0.82, 11.6, 13.9, { frame: WHITE2, pane: WOOD });
    }
    for (const side of Object.values(tw4)) {
      archWindow(s, side[0], side[1], 2.12, 1.25, 15.9, 18.4, { frame: WHITE2, pane: WOOD_DARK });
    }

    // 4 white triangular gablets at tower crown (19.4..21.2 m) + steep crisp white pyramidal spire (20.4..25.8 m) + cross (~26.8 m)
    gable(s, WHITE, WHITE2, bx, bz, 4.2, 4.2, 19.3, 21.1, "x", 0.1);
    gable(s, WHITE, WHITE2, bx, bz, 4.2, 4.2, 19.3, 21.1, "z", 0.1);
    pyramid(s, WHITE, bx, bz, 3.8, 3.8, 20.1, 25.8, 3);
    crossFinial(s, WHITE2, bx, bz, 25.7, 1.15, 0.12, "z");

    return {
      s: s.turn(12.92),
      at: [11.255988, 75.781130],
      building: "w376932997",
      name: "CSI Cathedral Church",
      notes: "Original 3D shape from OpenStreetMap outline w376932997 and Wikimedia Commons photos (CSI Cathedral Church (BEM), Calicut.jpeg, Side View of Cathedral Church, Calicut.jpg, CSI Cathedral Rear-View.jpg). Bell tower spire height (~26.8 m to cross) estimated from photo proportions against the 19.7 m mapped width.",
    };
  },
};

const out = process.argv[2];
if (!out) {
  console.error("Usage: node site/scripts/art/kozhikode.mjs OUT_FOLDER [name ...]");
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
    `--source "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/kozhikode.mjs"`,
    `--license MIT`,
    `--notes "${notes}"`,
  ];
  console.log(`npm run landmark -- places/in/kozhikode ${file} ${extra.join(" ")}`);
}
