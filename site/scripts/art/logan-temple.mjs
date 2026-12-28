// The Logan Utah Temple (dedicated 1884): a castle of dark rubble limestone with buff sandstone trim, two end towers with white wooden lanterns and domes, eight-sided corner turrets, stepped buttresses and battlements.
// The outline is OpenStreetMap's, the heights come from the public 2018 laser scan, and the windows, turrets, lanterns and vanes follow openly licensed photos on Wikimedia Commons. Stone colors and window sizes are estimated from those photos.
// The photos, from Wikimedia Commons:
//   https://commons.wikimedia.org/wiki/File:Logan_Utah_Temple.jpg (Cory Maylett, CC BY-SA 3.0)
//   https://commons.wikimedia.org/wiki/File:Logan_Utah_Temple_-_Oct_2024.jpg (NightWolf1223, CC BY-SA 4.0)
//   https://commons.wikimedia.org/wiki/File:Logan_Utah_Temple_(34).jpg (Whatsupchadjames, CC BY-SA 4.0)
//   https://commons.wikimedia.org/wiki/File:Logan_Utah_Temple_Entrance.jpg (Rick Willoughby, CC BY 2.0)
//   https://commons.wikimedia.org/wiki/File:Logan_Temple_airphoto_-_panoramio.jpg (Michael Gordon, CC BY 3.0)
//   https://commons.wikimedia.org/wiki/File:Logan_LDS_Temple.jpg (Daver1956, CC BY-SA 4.0)
//   node site/scripts/art/logan-temple.mjs OUT.glb
import { gon, kit, rect, roll } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/logan-temple.mjs OUT.glb");
const k = kit();

const STONE = "ashlar #8e8172", DARK = "ashlar #796d61", TRIM = "ashlar #dcc293", WHITE = "ashlar #f1efe8", FRAME = "paint #f3f1ea", GLASS = "glass #2f3a44", LAMP = "lamp #3a434c", ROOF = "slate #9a9da0", LEAD = "metal #8d9296", DOME = "paint #eef0ef", GOLD = "gold #d9ab3f", IRON = "metal #2c3033", DOOR = "paint #efece2";

/** Courses of single darker and lighter stones on a wall, so that it reads as rubble work from close by. */
function speckle(w, low, high, holes, seed) {
  const n = Math.round(w.long * (high - low) * 0.45);
  for (let i = 0; i < n; i++) {
    const u = 0.15 + roll(seed + i * 3.1) * (w.long - 0.9), z = low + roll(seed + i * 7.7) * (high - low - 0.35), ww = 0.3 + 0.45 * roll(i + seed), hh = 0.18 + 0.12 * roll(i * 2 + seed);
    if (holes.some(([a, b, c, d]) => u + ww > a && u < b && z + hh > c && z < d)) continue;
    const m = ["ashlar #6f6358", "ashlar #a29482", "ashlar #847567", "ashlar #ab9b85", "ashlar #776b67"][Math.floor(roll(i * 5 + seed) * 5)];
    k.quad(m, w.p(u, z, 0.012), w.p(u + ww, z, 0.012), w.p(u + ww, z + hh, 0.012), w.p(u, z + hh, 0.012));
  }
}
/** A round-headed window with a white wooden frame, muntins, a buff hood of voussoirs, a keystone and a sill. */
function arched(w, holes, u, z0, top, wide, { glow = true, lights = 3 } = {}) {
  const spring = top - wide / 2;
  w.window(u, z0, spring, wide, { arch: "round", deep: 0.42, glass: GLASS, frame: FRAME, jamb: TRIM, bars: lights, rows: Math.max(2, Math.round((spring - z0) / 0.75)), bar: 0.085, hood: 0.11, hoodOf: DARK, hoodWide: 0.38, sill: 0.22 });
  // Two small pointed lights in the head, and the meeting rail halfway.
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = (i / 6) * (PI / 2), b = ((i + 1) / 6) * (PI / 2), q = (t) => w.p(u + s * (wide / 2) * (1 - sin(t)), spring + (wide / 2) * 0.86 * (1 - cos(t)), -0.35); k.bar(FRAME, q(a), q(b), 0.06, 0.05); }
  k.bar(FRAME, w.p(u - wide / 2, z0 + (top - z0) * 0.47, -0.34), w.p(u + wide / 2, z0 + (top - z0) * 0.47, -0.34), 0.16, 0.08);
  w.block(TRIM, u - 0.14, u + 0.14, top + 0.28, top + 0.85, 0.2);
  if (glow) for (const s of [-1, 1]) k.quad(LAMP, w.p(u + s * wide * 0.16 - 0.11, z0 + (spring - z0) * 0.55, -0.4), w.p(u + s * wide * 0.16 + 0.11, z0 + (spring - z0) * 0.55, -0.4), w.p(u + s * wide * 0.16 + 0.11, spring - 0.2, -0.4), w.p(u + s * wide * 0.16 - 0.11, spring - 0.2, -0.4));
  holes.push([u - wide / 2 - 0.45, u + wide / 2 + 0.45, z0 - 0.3, top + 0.9]);
}
/** A string course of buff stone all along a wall. */
const course = (w, z, out = 0.28, high = 0.36) => w.course(TRIM, -out * 0.5, w.long + out * 0.5, [[0, z - high * 0.7], [out, z - high * 0.2], [out, z + high * 0.3], [0, z + high * 0.75]]);
/** Square battlements with a buff cap on each tooth. */
const crown = (w, z, o = {}) => { w.block(STONE, 0, w.long, z, z + 0.45, 0.06, { back: -0.5 }); w.crenels(STONE, z + 0.45, 0.75, { wide: 0.6, gap: 0.62, out: 0.1, deep: 0.55, cap: TRIM, ...o }); };
/** A little domed cap of buff stone, as on every buttress and tower corner. */
const knob = (x, y, z, r = 0.42) => { k.prism(STONE, gon(x, y, r, 8), z, z + 0.55, { base: true }); k.prism(TRIM, gon(x, y, r * 1.22, 8), z + 0.55, z + 0.72, { base: true }); k.lathe(TRIM, x, y, [[r * 1.05, z + 0.72], [r * 0.9, z + 1.05], [r * 0.55, z + 1.28], [0.02, z + 1.4]], 8); };
/** A stepped buttress standing out from a wall at `u`, up past the parapet. */
function buttress(w, u, top, { wide = 1.15, out = 1.0, cap = true } = {}) {
  const h = wide / 2;
  w.block(STONE, u - h, u + h, -7, 4.4, out); w.block(TRIM, u - h - 0.05, u + h + 0.05, 4.4, 4.75, out + 0.08, { lean: 0.22 });
  w.block(STONE, u - h, u + h, 4.75, 15.2, out - 0.22); w.block(TRIM, u - h - 0.08, u + h + 0.08, 15.2, 15.95, out - 0.06, { lean: 0.42 });
  w.block(STONE, u - h * 0.9, u + h * 0.9, 15.95, 25.3, out - 0.5); w.block(TRIM, u - h, u + h, 25.3, 26, out - 0.34, { lean: 0.32 });
  w.block(STONE, u - h * 0.75, u + h * 0.75, 26, top, 0.3, { back: -0.45 });
  if (cap) { const [x, y] = w.p(u, 0, -0.08); k.prism(TRIM, rect(x, y, Math.abs(w.d[0]) * wide + Math.abs(w.n[0]) * 0.95, Math.abs(w.d[1]) * wide + Math.abs(w.n[1]) * 0.95), top, top + 0.22, { base: true }); for (const s of [-0.3, 0.3]) { const [a, b] = w.p(u + s, 0, -0.08); knob(a, b, top + 0.22, 0.27); } }
}

// ---- The main hall: two rows of tall windows between buttresses, seven bays a side ----

const X0 = -17, X1 = 17, Y = 13.4, PARAPET = 27.2;
for (const [a, b, seed, south] of [[[X0, -Y], [X1, -Y], 11, true], [[X1, Y], [X0, Y], 29, false]]) {
  const w = k.wall(STONE, a, b, -7, PARAPET), holes = [], bay = w.long / 7;
  for (let i = 0; i < 7; i++) {
    const u = bay * (i + 0.5);
    arched(w, holes, u, 5.6, 13.9, 2.05, { glow: i % 3 !== 1 }); arched(w, holes, u, 17.2, 24.0, 2.05, { glow: i % 3 !== 2 });
    arched(w, holes, u, 0.9, 3.5, 1.5, { glow: false, lights: 2 });
  }
  w.done(); speckle(w, 0, PARAPET, holes, seed);
  course(w, 4.5); course(w, 15.4, 0.34, 0.42); course(w, 25.6);
  for (let i = 0; i <= 7; i++) buttress(w, Math.max(0.6, Math.min(w.long - 0.6, bay * i)), PARAPET + 2.0, { out: south ? 1.25 : 1.1 });
  crown(w, PARAPET - 0.45);
}
// The roof: a long low ridge behind the battlements, with a flat walk along both sides.
for (const s of [-1, 1]) { k.quad(LEAD, ...[[X0, s * Y, 26.9], [X1, s * Y, 26.9], [X1, s * 10.2, 27], [X0, s * 10.2, 27]][s < 0 ? "slice" : "reverse"]()); const q = [[X0, s * 10.2, 27], [X1, s * 10.2, 27], [X1, 0, 32], [X0, 0, 32]]; k.quad(ROOF, ...(s < 0 ? q : q.reverse())); }
for (const x of [X0, X1]) k.tri(STONE, ...(x > 0 ? [[x, -10.2, 27], [x, 10.2, 27], [x, 0, 32]] : [[x, 10.2, 27], [x, -10.2, 27], [x, 0, 32]]));
k.bar(LEAD, [X0, 0, 32.05], [X1, 0, 32.05], 0.35, 0.2);
// The iron rail around the roof.
for (const s of [-1, 1]) { for (let x = X0 + 1; x <= X1 - 1; x += 1.6) k.bar(IRON, [x, s * 10.4, 27], [x, s * 10.4, 28.5], 0.06); k.bar(IRON, [X0 + 1, s * 10.4, 28.5], [X1 - 1, s * 10.4, 28.5], 0.07); }

// ---- The two ends: a square tower between two eight-sided turrets ----

for (const e of [1, -1]) {
  const east = e > 0, front = 25.7 * e, yc = 0, half = 4.4, TOWER = 37.2, back = 17 * e;
  // The end wall of the hall, between tower and corners.
  for (const s of [-1, 1]) {
    const a = [back, s * Y], b = [back, s * 9.5], [p, q] = (east ? s < 0 : s > 0) ? [a, b] : [b, a], w = k.wall(STONE, p, q, -4, PARAPET), holes = [];
    arched(w, holes, w.long / 2, 5.6, 13.9, 1.5, { lights: 2 }); arched(w, holes, w.long / 2, 17.2, 24.0, 1.5, { lights: 2 }); w.done(); speckle(w, 0, PARAPET, holes, 61 + s + e * 7);
    course(w, 4.5); course(w, 15.4, 0.34, 0.42); course(w, 25.6); crown(w, PARAPET - 0.45);
  }
  // The turrets: eight sides, three rows of windows, their own battlements.
  for (const s of [-1, 1]) {
    const c = [19.6 * e, s * 7.9], ring = gon(c[0], c[1], 3.75, 8), TOP = 30.6;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 8], mid = [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]], seen = mid[0] * e > -0.4 || mid[1] * s > 1, w = k.wall(STONE, a, b, -4, TOP), holes = [];
      if (seen) { arched(w, holes, w.long / 2, 5.8, 13.2, 1.3, { lights: 2, glow: i % 2 === 0 }); arched(w, holes, w.long / 2, 17.4, 23.6, 1.3, { lights: 2 }); arched(w, holes, w.long / 2, 26.4, 29.4, 1.15, { lights: 2, glow: i % 2 === 1 }); arched(w, holes, w.long / 2, 1.0, 3.4, 1.0, { lights: 2, glow: false }); }
      w.done(); speckle(w, 0, TOP, holes, 101 + i * 3 + s * 5 + e * 9);
      course(w, 4.5, 0.22); course(w, 15.4, 0.3, 0.42); course(w, 25.6, 0.22); crown(w, TOP, { wide: 0.55, gap: 0.5 });
      // Thin shafts of stone on the eight corners.
      k.prism(DARK, gon(a[0], a[1], 0.26, 6), -4, TOP + 0.3);
    });
    k.flat(LEAD, ring, TOP + 0.5);
  }
  // The tower itself, standing forward of the turrets.
  const xa = 17.4 * e, corners = [[front, -half], [front, half], [xa, half], [xa, -half]];
  const sides = east ? [[corners[0], corners[1], "front"], [corners[1], corners[2], "side"], [corners[2], corners[3], "back"], [corners[3], corners[0], "side"]] : [[[front, half], [front, -half], "front"], [[front, -half], [xa, -half], "side"], [[xa, -half], [xa, half], "back"], [[xa, half], [front, half], "side"]];
  for (const [a, b, which] of sides) {
    const w = k.wall(STONE, a, b, which === "back" ? 24 : -7, TOWER), holes = [], u = w.long / 2;
    if (which === "front") {
      // The doors, under a buff hood, and three great windows over them.
      for (const d of [-1.35, 1.35]) { w.window(u + d, 0.2, 2.7, 1.6, { arch: "round", deep: 0.55, glass: DOOR, frame: TRIM, jamb: TRIM, bars: 2, rows: 2, hood: 0.12, hoodOf: TRIM, hoodWide: 0.3 }); holes.push([u + d - 1.2, u + d + 1.2, 0, 4]); }
      arched(w, holes, u, 5.9, 14.2, 3.5, { lights: 5 }); arched(w, holes, u, 17.0, 24.4, 3.4, { lights: 5 }); arched(w, holes, u, 27.6, 34.0, 1.85, { lights: 3 });
    } else if (which === "side") {
      // Only what shows past the turret.
      const far = Math.abs(w.p(u, 0, 0)[0]); arched(w, holes, u, 27.6, 34.0, 1.6, { lights: 2 }); void far;
    } else arched(w, holes, u, 29.2, 34.4, 1.6, { lights: 2, glow: false });
    w.done(); speckle(w, which === "back" ? 24 : 0, TOWER, holes, 211 + e * 13 + a[1] * 3 + a[0]);
    if (which !== "back") { course(w, 4.5); course(w, 15.4, 0.34, 0.42); }
    course(w, 25.6, 0.34, 0.42); course(w, 35.6, 0.36, 0.45);
    if (which === "front") { for (const q of [0.55, w.long - 0.55]) buttress(w, q, 26.2, { wide: 1.1, out: 0.85, cap: false }); for (const q of [0.5, w.long - 0.5]) w.block(STONE, q - 0.4, q + 0.4, 26, TOWER, 0.3); }
    crown(w, TOWER - 0.45);
  }
  k.flat(LEAD, corners, TOWER + 0.1);
  for (const [x, y] of corners) knob(x - 0.2 * Math.sign(x - (front + xa) / 2), y - 0.2 * Math.sign(y), TOWER + 0.7, 0.55);

  // ---- The lantern: a white square base, an eight-sided stage with arched openings, a dome, a gold ball and a vane ----
  const cx = front - 4.3 * e, cy = yc, tip = 52, z = TOWER;
  const box = (m, half2, lo, hi) => k.prism(m, rect(cx, cy, half2 * 2, half2 * 2), lo, hi, { base: true });
  box(WHITE, 2.95, z, z + 3.0); box(WHITE, 3.35, z + 3.0, z + 3.25); box(WHITE, 3.55, z + 3.25, z + 3.5); box(WHITE, 2.7, z + 3.5, z + 3.9);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const o of [-1.3, 1.3]) { const P = (u, h, d = 2.97) => [cx + dx * d - dy * u, cy + dy * d + dx * u, h]; for (let i = 0; i < 8; i++) { const a = (i / 8) * PI, b = ((i + 1) / 8) * PI; k.tri("paint #d4d3cc", P(o, z + 1.7), P(o + 0.6 * cos(a), z + 1.7 + 0.6 * sin(a)), P(o + 0.6 * cos(b), z + 1.7 + 0.6 * sin(b))); } k.quad("paint #d4d3cc", P(o - 0.6, z + 0.5), P(o + 0.6, z + 0.5), P(o + 0.6, z + 1.7), P(o - 0.6, z + 1.7)); }
  // The open stage.
  const low = z + 3.9, high = z + 8.4;
  box(WHITE, 2.25, low, high);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const P = (u, h, d = 2.27) => [cx + dx * d - dy * u, cy + dy * d + dx * u, h];
    for (const o of [-0.78, 0.78]) {
      for (let i = 0; i < 8; i++) { const a = (i / 8) * PI, b = ((i + 1) / 8) * PI, c = high - 1.15; k.tri(GLASS, P(o, c), P(o + 0.45 * cos(a), c + 0.45 * sin(a)), P(o + 0.45 * cos(b), c + 0.45 * sin(b))); k.bar(FRAME, P(o + 0.52 * cos(a), c + 0.52 * sin(a), 2.33), P(o + 0.52 * cos(b), c + 0.52 * sin(b), 2.33), 0.12); }
      k.quad(GLASS, P(o - 0.45, low + 0.7), P(o + 0.45, low + 0.7), P(o + 0.45, high - 1.15), P(o - 0.45, high - 1.15));
      for (let h = low + 1.0; h < high - 1.2; h += 0.38) k.bar(FRAME, P(o - 0.45, h, 2.31), P(o + 0.45, h, 2.31), 0.05);
      k.bar(FRAME, P(o, low + 0.7, 2.31), P(o, high - 0.75, 2.31), 0.06);
    }
    // Pilasters.
    for (const u of [-1.98, -1.55, 0, 1.55, 1.98]) { const [x, y] = P(u, 0, 2.3); k.lathe(WHITE, x, y, [[0.2, low], [0.2, low + 0.35], [0.13, low + 0.45], [0.12, high - 0.55], [0.2, high - 0.4], [0.2, high - 0.1]], 8); }
  }
  box(WHITE, 2.6, high, high + 0.3); box(WHITE, 2.95, high + 0.3, high + 0.6); box(WHITE, 2.4, high + 0.6, high + 0.95);
  // Little feet around the dome.
  for (const [a, b] of gon(cx, cy, 2.75, 8, 0)) k.box(WHITE, a, b, 0.5, 0.5, high + 0.6, high + 1.25);
  const D = high + 0.95;
  k.lathe(DOME, cx, cy, [[2.2, D], [2.3, D + 0.45], [2.25, D + 0.95], [2.0, D + 1.55], [1.55, D + 2.05], [0.95, D + 2.4], [0.35, D + 2.58], [0.2, D + 2.8]], 24);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, pts = [[2.26, D], [2.36, D + 0.45], [2.31, D + 0.95], [2.06, D + 1.56], [1.6, D + 2.07], [0.98, D + 2.43], [0.36, D + 2.62]].map(([r, h]) => [cx + r * cos(a), cy + r * sin(a), h]); for (let j = 0; j + 1 < pts.length; j++) k.bar(WHITE, pts[j], pts[j + 1], 0.09); }
  const B = D + 2.8;
  k.lathe(GOLD, cx, cy, [[0.14, B], [0.4, B + 0.22], [0.48, B + 0.48], [0.4, B + 0.74], [0.1, B + 0.9]], 14);
  const V = tip - 1.3;
  k.bar(IRON, [cx, cy, B + 0.9], [cx, cy, tip], 0.09);
  k.lathe(GOLD, cx, cy, [[0.02, V - 0.55], [0.14, V - 0.4], [0.02, V - 0.25]], 8);
  for (const [a, b] of [[[-0.55, 0], [0.55, 0]], [[0, -0.55], [0, 0.55]]]) k.bar(IRON, [cx + a[0], cy + a[1], V - 0.55], [cx + b[0], cy + b[1], V - 0.55], 0.05);
  k.bar(GOLD, [cx - 1.25, cy, V + 0.35], [cx + 1.15, cy, V + 0.35], 0.07);
  k.tri(GOLD, [cx + 1.6, cy, V + 0.35], [cx + 1.05, cy, V + 0.6], [cx + 1.05, cy, V + 0.1]); k.tri(GOLD, [cx + 1.6, cy, V + 0.35], [cx + 1.05, cy, V + 0.1], [cx + 1.05, cy, V + 0.6]);
  for (const q of [[[-1.25, 0.35], [-1.7, 0.75], [-1.45, 0.35]], [[-1.25, 0.35], [-1.45, 0.35], [-1.7, -0.05]]]) { const t = q.map(([u, h]) => [cx + u, cy, V + h]); k.tri(GOLD, ...t); k.tri(GOLD, ...[...t].reverse()); }
  k.lathe(GOLD, cx, cy, [[0.02, tip - 0.1], [0.11, tip], [0.02, tip + 0.12]], 8);
}

// ---- The square block on the north side, which joins the hall to the newer rooms behind ----
for (const [a, b] of [[[9, 14.0], [9, 21.5]], [[9, 21.5], [-8, 21.5]], [[-8, 21.5], [-8, 14.0]]]) {
  const w = k.wall(STONE, a, b, -4, 23.6), holes = [], n = Math.max(1, Math.round(w.long / 4.2));
  for (let i = 0; i < n; i++) { const u = (w.long * (i + 0.5)) / n; arched(w, holes, u, 8.5, 13.6, 1.4, { lights: 2 }); arched(w, holes, u, 17.0, 21.4, 1.4, { lights: 2 }); }
  w.done(); speckle(w, 0, 23.6, holes, 401 + a[0]); course(w, 15.4, 0.3, 0.4); course(w, 22.6, 0.25);
  for (const u of [0.5, w.long - 0.5]) { w.block(STONE, u - 0.5, u + 0.5, -4, 25.4, 0.55); const [x, y] = w.p(u, 0, 0.1); knob(x, y, 25.4, 0.4); }
  crown(w, 23.2);
}
k.flat(LEAD, [[-8, 13.4], [9, 13.4], [9, 21.5], [-8, 21.5]], 23.7);

// ---- The low rooms on the north side, added in the 1970s: buff cast stone, a row of arched windows, a few battlements and a flat dark roof ----
const BUFF = "stone #d9cbab", BAND = "stone #e8ddc2";
function low(a, b, high, { every = 4.6, windows = true, teeth = false } = {}) {
  const w = k.wall(BUFF, a, b, -4, high), n = Math.floor(w.long / every);
  if (windows) for (let i = 0; i < n; i++) { const u = (w.long - n * every) / 2 + every * (i + 0.5); w.window(u, 1.0, high - 2.3, 1.5, { arch: "round", deep: 0.3, glass: GLASS, frame: IRON, jamb: BAND, bars: 3, rows: 3, hood: 0.08, hoodOf: BAND, hoodWide: 0.22 }); }
  w.done(); w.course(BAND, 0, w.long, [[0, high - 1.0], [0.18, high - 0.75], [0.18, high - 0.5], [0, high - 0.4]]); w.block(BAND, 0, w.long, high - 0.05, high + 0.3, 0.08, { back: -0.35 });
  if (teeth) w.crenels(BUFF, high + 0.3, 0.55, { wide: 0.9, gap: 0.8, out: 0.05, deep: 0.4, cap: BAND });
}
const ring = [[-27, 21.5], [-27, 69], [-6, 69], [-6, 73], [-3, 76], [3, 76], [6, 73], [6, 69], [28, 69], [28, 21.5]];
for (let i = 0; i < ring.length; i++) low(ring[(i + 1) % ring.length], ring[i], 6.4, { windows: i !== ring.length - 1 });
for (const q of [[[-27, 21.5], [-6, 21.5], [-6, 69], [-27, 69]], [[-6, 21.5], [6, 21.5], [6, 73], [-6, 73]], [[6, 21.5], [28, 21.5], [28, 69], [6, 69]]]) k.flat("dull #4b4e53", q, 6.45);
const top = [[8, 49], [28.3, 49], [28.3, 59], [8, 59]];
for (let i = 0; i < 4; i++) low(top[i], top[(i + 1) % 4], 9.4, { windows: false, teeth: true });
k.flat("dull #4b4e53", top, 9.45);
for (let i = 0; i < 16; i++) k.box("metal #a9adb1", -22 + roll(i * 3) * 27, 27 + roll(i * 7) * 38, 0.8 + roll(i) * 0.8, 0.8, 6.45, 6.9 + roll(i * 5) * 0.4);
// The covered entrance on the east side.
k.box("dull #3c3f43", 33, 54, 9, 8, 3.5, 3.95); for (const y of [50.6, 57.4]) k.box(IRON, 37, y, 0.25, 0.25, -1, 3.5);

k.save(out);
