// Villa Riviera, the apartment tower of 1929 over the beach in Long Beach, with its steep copper roof and the pinnacle at its bend.
//   node site/scripts/art/long-beach-villa-riviera.mjs places/us/long-beach
//   GLB=/some/folder node site/scripts/art/long-beach-villa-riviera.mjs     (saves only the .glb there)
// The walls' outline, the eaves, the ridge and the pinnacle were measured in the points of the US Geological Survey's laser scan CA_LosAngeles_1_B23.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, max, hypot } = Math, mix = (a, b, t) => a + (b - a) * t;
const WALL = "paint #e4e1d8", TRIM = "stone #e8e5dc", BASE = "stone #d6d2c7", BAR = "paint #a3a49e", PANEL = "stone #bab6ab", COPPER = "copper #a3b793", RIB = "copper #8ea583", GLASS = "glass #39434a", DARK = "paint #4a545d";
// The scan's plan, in meters east and north of this spot. Heights count from the sidewalk of Ocean Boulevard.
const AT = [33.76593, -118.18278], k = masonry(), { s } = k;
/** The bars of `tools.mjs` face inward, which shows on trim this thick, so they are turned around. */
{ const { bar } = s; s.bar = (m, ...rest) => { const from = s.sets.get(m)?.length ?? 0; bar(m, ...rest); const p = s.sets.get(m); for (let i = from; i < p.length; i += 9) for (let n = 0; n < 3; n++) [p[i + 3 + n], p[i + 6 + n]] = [p[i + 6 + n], p[i + 3 + n]]; }; }
const PLAN = [[27.2, 24.4], [12, 26.4], [8.8, 4], [4.2, -1.2], [-16.2, -9], [-10.9, -23.4], [11, -15], [15.6, -12.6], [21.8, -4], [24.2, 1]];
// Measured: the cornice, the ledge over the top floor, the parapet, and the ridge.
const CORNICE = 46.2, LEDGE = 49.4, PARAPET = 50.8, RIDGE = 61.4, R1 = [-7.2, -13.7], R2 = [14.9, -5.2], R3 = [18.6, 18.6], mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Estimated from a photo: a tall ground floor with arches, twelve floors above it, and one more over the cornice.
const GROUND = 7.4, STEP = (CORNICE - 0.4 - GROUND) / 12, OUT = 0.5;

// Each side is a row of parts: [windows, meters wide, and 1 for a bay that stands out and ends in a pointed gable, or 2 in a low block].
const WING = [[3, 5.2], [2, 3.3, 1], [3, 5], [2, 3.3, 1], [3, 5]], END = [[0, 0.7], [2, 3.5, 2], [3, 5.6], [2, 3.5, 2], [0, 0.7]], PLAIN = [[3, 5]];
const PARTS = [END, WING.toReversed(), [[0, 0.8], [3, 5.2, 1], [0, 0.8]], WING.toReversed(), END, WING, PLAIN, [[3, 4], [2, 3.3, 1], [3, 4]], PLAIN, WING];
function glazed(f, u, w, y0, y1, d) {
  return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.24, side: WALL, fill(h, e) { k.pane(GLASS, f, h.u0, h.u1, y0, y1, e); k.pane(BAR, f, u - 0.03, u + 0.03, y0, y1, e + 0.03); k.pane(BAR, f, h.u0, h.u1, y0 + (y1 - y0) * 0.55, y0 + (y1 - y0) * 0.55 + 0.05, e + 0.03); k.block(TRIM, f, h.u0 - 0.06, h.u1 + 0.06, y0 - 0.12, y0, d, d + 0.08); } };
}
sides(PLAN).forEach((f, side) => {
  const parts = PARTS[side], k1 = f.long / parts.reduce((t, p) => t + p[1], 0);
  let u0 = -f.long / 2;
  for (const [count, wide, bay] of parts) {
    const u1 = u0 + wide * k1, w = u1 - u0, c = (u0 + u1) / 2, d = bay ? OUT : 0, step = (w - 0.7) / max(1, count), at = (i) => u0 + 0.35 + step * (i + 0.5), pane = Math.min(1.2, step - 0.28);
    if (bay) for (const [u, e] of [[u0, -1], [u1, 1]]) for (const [y0, y1, o] of [[GROUND, CORNICE, d], [CORNICE, LEDGE, d - 0.35]]) { const p = [f.at(u, y0, -0.4), f.at(u, y0, o), f.at(u, y1, o), f.at(u, y1, -0.4)]; s.quad(WALL, ...(e > 0 ? p.reverse() : p)); }
    // The ground floor: one arch in each part, between flat piers.
    const door = side === 2 && bay, r = door ? 1.5 : 1.05, arch = count ? [{ u0: c - r, u1: c + r, y0: door ? 0 : 0.9, y1: door ? 4.6 : 4.9, deep: 0.45, arch: true, rise: r * 0.8, side: BASE, fill(h, e) { k.pane(door ? DARK : GLASS, f, h.u0, h.u1, h.y0, h.y1, e); for (const v of [-r / 3, r / 3]) k.pane(TRIM, f, c + v - 0.05, c + v + 0.05, h.y0, h.y1 - 0.2, e + 0.03); for (const y of [2.1, 3.4]) k.pane(TRIM, f, h.u0, h.u1, y, y + 0.08, e + 0.03); } }] : [];
    k.wall(BASE, f, u0, u1, 0, GROUND, 0, arch);
    for (const u of [u0 + 0.28, u1 - 0.28]) k.block(BASE, f, u - 0.28, u + 0.28, 0, GROUND - 0.3, 0, 0.16);
    k.block(TRIM, f, c - w * 0.22, c + w * 0.22, GROUND - 1.35, GROUND - 0.75, 0, 0.08);
    k.block(TRIM, f, u0, u1, GROUND - 0.3, GROUND, 0, d + 0.14);
    // Twelve floors of windows. Thin strips climb between them, except beside a corner.
    const holes = []; for (let i = 0; i < count; i++) for (let j = 0; j < 12; j++) holes.push(glazed(f, at(i), pane, GROUND + j * STEP + 0.85, GROUND + j * STEP + 2.6, d));
    k.wall(WALL, f, u0, u1, GROUND, CORNICE, d, holes);
    const plain = !bay && count && (u0 < -f.long / 2 + 0.1 || u1 > f.long / 2 - 0.1) && f.long > 12;
    if (count && !plain) for (let i = 0; i <= count; i++) { const u = u0 + 0.35 + step * i, half = i % count ? 0.09 : 0.15; k.block(TRIM, f, u - half, u + half, GROUND, CORNICE - STEP, d, d + 0.12); }
    for (const y of [GROUND + 3 * STEP, GROUND + 9 * STEP]) k.block(TRIM, f, u0, u1, y - 0.1, y + 0.25, d, d + 0.2);
    // Brackets hold the cornice between the bays.
    if (!bay && count) for (let i = 0; i <= count; i++) { const u = u0 + 0.35 + step * i; k.block(TRIM, f, u - 0.14, u + 0.14, CORNICE - 2.6, CORNICE - 0.9, 0, 0.3); k.block(TRIM, f, u - 0.14, u + 0.14, CORNICE - 1.5, CORNICE - 0.9, 0.3, 0.6); }
    // The top floor stands on the cornice, with a ledge and a parapet a little behind it.
    const e = d - 0.35, top = []; for (let i = 0; i < count; i++) top.push(glazed(f, at(i), pane, CORNICE + 0.75, CORNICE + 2.3, e));
    k.wall(WALL, f, u0, u1, CORNICE, LEDGE, e, top);
    k.block(TRIM, f, u0, u1, LEDGE - 0.35, LEDGE, e, e + 0.22);
    // A bay goes on up through the parapet to a steep gable with a small copper roof.
    if (bay === 2) { k.block(WALL, f, u0 + 0.2, u1 - 0.2, LEDGE, LEDGE + 2, -2, 0.05); k.block(TRIM, f, u0 + 0.1, u1 - 0.1, LEDGE + 1.7, LEDGE + 2, -2, 0.18); for (const u of [u0 + 0.35, u1 - 0.35]) s.bar(TRIM, f.at(u, LEDGE + 2, -0.1), f.at(u, LEDGE + 3.1, -0.1), 0.4); }
    if (bay === 1) {
      const h = w / 2 - 0.25, y1 = LEDGE + 1.7, tip = LEDGE + 5, g = 0.05, n = 2, win = [];
      for (let i = 0; i < n; i++) win.push(glazed(f, c + (i - 0.5) * h * 0.8, h * 0.62, LEDGE + 0.35, LEDGE + 1.5, g));
      k.block(WALL, f, c - h, c + h, LEDGE, y1, -2.2, g - 0.25); k.wall(WALL, f, c - h, c + h, LEDGE, y1, g, win); k.block(TRIM, f, c - h, c - h + 0.02, LEDGE, y1, -0.2, g);  k.block(TRIM, f, c + h - 0.02, c + h, LEDGE, y1, -0.2, g);
      const a = f.at(c - h, y1, g), b = f.at(c + h, y1, g), t = f.at(c, tip, g), a2 = f.at(c - h, y1, -2.4), b2 = f.at(c + h, y1, -2.4), t2 = f.at(c, tip, -4.4);
      s.tri(WALL, a, b, t); s.quad(COPPER, b, b2, t2, t); s.quad(COPPER, a2, a, t, t2); s.bar(TRIM, a, t, 0.22); s.bar(TRIM, b, t, 0.22);
      k.pane(DARK, f, c - 0.2, c + 0.2, y1 + 0.7, y1 + 1.7, g + 0.04); s.bar(TRIM, t, f.at(c, tip + 0.8, g), 0.12);
      for (const u of [c - h, c + h]) s.bar(TRIM, f.at(u, LEDGE, g + 0.15), f.at(u, LEDGE + 2.6, g + 0.15), 0.32);
    }
    u0 = u1;
  }
});
// Toward the beach the ground falls 3 m, so the foundation goes on down below the sidewalk.
s.skin(BASE, [lift(grow(PLAN, 0.16), -4.4), lift(grow(PLAN, 0.16), 0)]);
k.ledge(TRIM, PLAN, [[0, CORNICE - 0.9], [0.62, CORNICE - 0.75], [0.62, CORNICE - 0.1], [0.8, CORNICE], [0.8, CORNICE + 0.2]]); k.lid(TRIM, grow(PLAN, 0.8), CORNICE + 0.2);
s.skin(WALL, [lift(grow(PLAN, -0.65), CORNICE), lift(grow(PLAN, -0.65), LEDGE)], { cap: false });
{ const p = grow(PLAN, -0.75); k.lid(TRIM, grow(PLAN, -0.35), LEDGE); s.skin(WALL, [lift(p, LEDGE), lift(p, PARAPET)], { cap: false }); k.lid(TRIM, p, PARAPET); }

// One steep copper roof behind the parapet climbs to a bent ridge. Its seams run straight up each slope.
const foot = grow(PLAN, -1.5), to3 = ([e, n], y) => [e, y, -n], tops = [R3, R3, R2, R2, R1, R1, R2, R2, R2, mid(R2, R3, 0.15)], FOOT = PARAPET + 0.05;
foot.forEach((p, i) => {
  const j = (i + 1) % foot.length, q = foot[j], a = tops[i], b = tops[j], P = to3(p, FOOT), Q = to3(q, FOOT), A = to3(a, RIDGE), B = to3(b, RIDGE);
  if (a === b) s.tri(COPPER, P, Q, A); else s.quad(COPPER, P, Q, B, A);
  s.bar(RIB, P, A, 0.2);
  const long = hypot(q[0] - p[0], q[1] - p[1]), x = (v) => ((v[0] - p[0]) * (q[0] - p[0]) + (v[1] - p[1]) * (q[1] - p[1])) / long, xa = x(a), xb = x(b);
  for (let u = 0.7; u < long - 0.3; u += 1.05) {
    const t = u < xa ? u / xa : u > xb ? (long - u) / (long - xb) : 1; if (!(t > 0.04)) continue;
    // Where this seam meets the hip or the ridge.
    const end = u < xa ? P.map((v, n) => mix(v, A[n], t)) : u > xb ? Q.map((v, n) => mix(v, B[n], t)) : A.map((v, n) => mix(v, B[n], (u - xa) / max(0.01, xb - xa)));
    s.bar(RIB, P.map((v, n) => mix(v, Q[n], u / long)), end, 0.13);
  }
});
for (const [a, b] of [[R1, R2], [R2, R3]]) { s.bar(RIB, to3(a, RIDGE + 0.1), to3(b, RIDGE + 0.1), 0.3); for (let i = 0; i <= 30; i++) { const p = mid(a, b, i / 30); s.bar(RIB, to3(p, RIDGE), to3(p, RIDGE + 0.75), 0.13); } }

// The six-sided pinnacle at the bend: a wide foot under a gallery, a slim shaft with one tall window in each side, and a copper spire.
const [cx, cy] = [12.7, -3.15], six = (r) => Array.from({ length: 6 }, (_, i) => { const a = (i * PI) / 3 + TILT; return [cx + r * cos(a), cy + r * sin(a)]; }), TILT = (142 * PI) / 180;
{
  const low = six(3.75), high = six(2.65);
  s.skin(WALL, [lift(low, 51), lift(low, 62.6)]); for (const f of sides(low)) { k.pane(DARK, f, -0.42, 0.42, 58.6, 60.7, 0.03); k.block(TRIM, f, -0.55, 0.55, 58.4, 58.6, 0, 0.12); }
  k.ledge(TRIM, low, [[0, 61.6], [0.25, 61.9], [0.25, 62.4], [0.6, 62.8], [0.6, 64.2], [0.35, 64.2]]); k.lid(TRIM, grow(low, 0.6), 64.1);
  for (const f of sides(grow(low, 0.6))) for (let i = 0; i < 5; i++) k.pane(PANEL, f, (i - 2) * 0.78 - 0.24, (i - 2) * 0.78 + 0.24, 63, 63.75, 0.03);
  s.skin(WALL, [lift(high, 64.1), lift(high, 71)]); for (const f of sides(high)) { k.pane(DARK, f, -0.36, 0.36, 65.3, 69.8, 0.03); k.block(TRIM, f, -0.48, 0.48, 69.8, 70, 0, 0.12); }
  for (const [x, y] of high) s.bar(TRIM, [x, 64.1, -y], [x, 71, -y], 0.42);
  k.ledge(TRIM, high, [[0, 70.6], [0.3, 71], [0.3, 71.6], [0, 71.7]]); k.lid(TRIM, high, 71.7); const neck = six(2.2); s.skin(WALL, [lift(neck, 71.6), lift(neck, 73)]);
  const tent = [[2.45, 73], [1.75, 75], [1.2, 76.9], [0.62, 78.6], [0.2, 79.4]].map(([r, y]) => lift(six(r), y)); s.skin(COPPER, tent);
  for (let i = 0; i < 6; i++) for (let j = 0; j + 1 < tent.length; j++) s.bar(RIB, tent[j][i], tent[j + 1][i], 0.13);
  s.bar(RIB, [cx, 79.2, -cy], [cx, 80.2, -cy], 0.16);
}
// Two chimneys stand taller than the ridge.
for (const [a, b, c] of [[R1, R2, [0.1, -10.9]], [R2, R3, [17.2, 10.7]]]) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (r, w) => [[-r, -w], [r, -w], [r, w], [-r, w]].map(([u, v]) => [c[0] + t[0] * u - t[1] * v, c[1] + t[1] * u + t[0] * v]);
  s.skin(WALL, [lift(at(0.95, 1.35), 55), lift(at(0.95, 1.35), 61), lift(at(0.7, 1.1), 63.8)]);
  for (const f of sides(at(0.95, 1.35))) k.pane(DARK, f, -0.22, 0.22, 60, 61, 0.04);
}

if (process.env.GLB) writeFileSync(join(process.env.GLB, "villa-riviera.glb"), k.save());
else {
  const folder = process.argv[2]; if (!folder) throw new Error("Give the place's folder, or GLB=/some/folder to save only the model.");
  const dir = mkdtempSync(join(tmpdir(), "villa-riviera-")), path = join(dir, "villa-riviera.glb");
  try {
    writeFileSync(path, k.save());
    await addLandmark(folder, path, {
      id: "villa-riviera", name: "Villa Riviera", building: "w186985276", at: AT, by: "gdilla",
      source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3DEP",
      notes: "Drawn in code by site/scripts/art/long-beach-villa-riviera.mjs. The outline, the cornice, the parapet, the ridge, the chimneys and the pinnacle were measured in the USGS laser scan CA_LosAngeles_1_B23, which puts the tip 80.2 m above Ocean Boulevard. The published height is 84.4 m. The floors, bays, arches, gables and colors were compared with a photo of the side toward Ocean Boulevard on Wikimedia Commons and are estimated from it. The sides toward the beach and the east are drawn the same way and were not compared.",
    }, console.log);
  } finally { rmSync(dir, { recursive: true }); }
}
