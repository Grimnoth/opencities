// Landmarks of Munnar: original shapes drawn from OpenStreetMap outlines and published sizes and measured photos.
// Run after `npm run new`, because they follow the map's ground: node site/scripts/art/munnar.mjs [name ...]
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { noise } from "./scan-ground.mjs";
import { cross, dot, glb, shape, sub } from "./tools.mjs";

const METERS = 111320, { cos, floor, hypot, max, min, PI } = Math, PLACE = new URL("../../../places/in/munnar/", import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, PLACE), "utf8"));

/** Mattupetty Dam, a concrete wall with a road on top and three gates toward its southeast end. Its shape was measured from two photos taken from its two ends. */
function dam() {
  // The upstream edge of its top on the map, from the northwest end to the southeast end.
  const [[lat0, lon0], [lat1, lon1]] = [[10.1067977, 77.1233205], [10.1058544, 77.1246661]], kx = METERS * cos((lat0 * PI) / 180);
  const east = (lon1 - lon0) * kx, north = (lat1 - lat0) * METERS, LONG = hypot(east, north), [ux, uy] = [east / LONG, north / LONG];
  // Heights in meters above the sea: the full lake, the gates' sill, the road, and the ground below the wall. The lake and the road are on the electricity board's sign at the dam, and the other two were measured.
  const LAKE = 1599.59, SILL = 1594.71, ROAD = 1600.2, FOOT = 1559.9, up = (v) => v - FOOT, top = up(ROAD), y = (below) => top + below;
  // The sign gives 237.75 m of length. The map's line is shorter, so both ends reach on into the hillsides, below the ground.
  const START = -34, END = START + 237.75;
  // The origin stands at the foot of the wall, below its middle.
  const MID = 62, OUT = 38, WALL = "concrete #5f6163", FLOOR = "concrete #6c6e6f", ASPHALT = "plain #6b6b69", STEEL = "metal #5f6f78", GREEN = "paint #aab581", YELLOW = "paint #c9a53a", ROOF = "concrete #75716c";
  const s = shape(), at = (a, down, h) => [(a - MID) * ux - (down - OUT) * -uy, h, -((a - MID) * uy - (down - OUT) * ux)];
  /** A flat face through four corners, turned so that its front looks toward `out`, given along the dam, down the valley and up. */
  const face = (m, out, ...points) => {
    const p = points.map((q) => at(...q)), n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    s.quad(m, ...(dot(n, sub(at(...out), at(0, 0, 0))) < 0 ? p.reverse() : p));
  };
  const box = (m, a0, a1, d0, d1, y0, y1) => {
    face(m, [0, 0, 1], [a0, d0, y1], [a1, d0, y1], [a1, d1, y1], [a0, d1, y1]); face(m, [0, 0, -1], [a0, d0, y0], [a1, d0, y0], [a1, d1, y0], [a0, d1, y0]);
    face(m, [0, -1, 0], [a0, d0, y0], [a1, d0, y0], [a1, d0, y1], [a0, d0, y1]); face(m, [0, 1, 0], [a0, d1, y0], [a1, d1, y0], [a1, d1, y1], [a0, d1, y1]);
    face(m, [-1, 0, 0], [a0, d0, y0], [a0, d1, y0], [a0, d1, y1], [a0, d0, y1]); face(m, [1, 0, 0], [a1, d0, y0], [a1, d1, y0], [a1, d1, y1], [a1, d0, y1]);
  };
  /** A stretch of the dam with one outline from the side, as [down the valley, up] from the lake's side over the top to the foot. */
  const stretch = (m, a0, a1, side) => {
    for (let i = 1; i < side.length; i++) { const [d0, y0] = side[i - 1], [d1, y1] = side[i]; face(m, [0, y1 - y0 > 0.01 ? -1 : y0 - y1 > 0.01 ? 1 : 0, Math.abs(d1 - d0)], [a0, d0, y0], [a1, d0, y0], [a1, d1, y1], [a0, d1, y1]); }
    // The two ends, in upright slices.
    for (const [a, way] of [[a0, -1], [a1, 1]]) for (let i = 1; i < side.length; i++) { const [d0, y0] = side[i - 1], [d1, y1] = side[i]; if (d1 - d0 > 0.01) face(m, [way, 0, 0], [a, d0, 0], [a, d1, 0], [a, d1, y1], [a, d0, y0]); }
  };
  // Three gates between two piers. The wall stands straight for its first 6 m, bends, and then leans out 0.74 m for each meter down.
  const GATE = 6.7, PIER = 1.96, WIDE = 9.3, s0 = 126.5, s1 = s0 + 3 * GATE + 2 * PIER, wall = [[0, 0], [0, top], [WIDE, top], [WIDE, y(-6)], [10.6, y(-8)], [34.5, 0]];
  const buried = wall.map(([d, h]) => [d, h === top ? y(-5.5) : h]), FROM = -2, TO = LONG;
  stretch(WALL, START, FROM, buried); stretch(WALL, FROM, s0, wall); stretch(WALL, s1, TO, wall); stretch(WALL, TO, END, buried);
  // The overflow curves down from the sill to a lip, which throws the water clear. Below the lip the wall goes on.
  const sill = up(SILL);
  stretch(FLOOR, s0, s1, [[0, 0], [0, sill - 1], [2.4, sill], [6, y(-9.2)], [8.9, y(-10.8)], [11.3, y(-11.9)], [13.1, y(-13.5)], [15.9, y(-15)], [18, y(-15.7)], [18.4, y(-19.8)], [19.3, y(-19.8)], [34.5, 0]]);
  // Eleven blocks in a row before the lip break up the water.
  for (let i = 0, step = (s1 - s0) / 11; i < 11; i++) { const [a0, a1] = [s0 + (i + 0.25) * step, s0 + (i + 0.75) * step], [b, c, d, e] = [[12.8, y(-13)], [15.8, y(-14.1)], [15.8, y(-15)], [12.8, y(-13.4)]]; face(FLOOR, [0, 0, 1], [a0, ...b], [a1, ...b], [a1, ...c], [a0, ...c]); face(FLOOR, [0, 1, 0], [a0, ...c], [a1, ...c], [a1, ...d], [a0, ...d]); for (const [a, way] of [[a0, -1], [a1, 1]]) face(FLOOR, [way, 0, 0], [a, ...b], [a, ...c], [a, ...d], [a, ...e]); }
  for (const k of [1, 2]) box(WALL, s0 + k * GATE + (k - 1) * PIER, s0 + k * (GATE + PIER), 0, 8.1, y(-11.5), y(-1));
  for (let i = 0; i < 3; i++) {
    // The curved gates stand between the piers, closed.
    const b0 = s0 + i * (GATE + PIER), b1 = b0 + GATE, high = up(LAKE) + 0.1, n = 6, bend = (t) => 1.2 + 1.5 * (2 * t - 1) ** 2;
    for (let j = 0; j < n; j++) { const h = (t) => sill + (high - sill) * t, t0 = j / n, t1 = (j + 1) / n; for (const [d, way] of [[0, -1], [0.25, 1]]) face(STEEL, [0, way, 0], [b0, bend(t0) + d, h(t0)], [b1, bend(t0) + d, h(t0)], [b1, bend(t1) + d, h(t1)], [b0, bend(t1) + d, h(t1)]); }
  }
  // The road goes over the gates on a bridge, beside a row of yellow covers.
  box(WALL, s0, s1, 0, WIDE, y(-1), top);
  box(ASPHALT, FROM, TO, 0.3, WIDE - 0.3, top - 0.05, top + 0.04);
  for (let i = 0; i < 7; i++) box(YELLOW, s0 + 1 + i * 3.2, s0 + 3.9 + i * 3.2, 7.7, 8.8, top, top + 1.1);
  // Pale green walls line the road on both sides, with a ledge below them outside and a post every 11.6 m. Over the gates there is a rail instead.
  for (const [d, ledge, first, last] of [[0, -0.3, FROM, TO], [WIDE - 0.3, 0, 11, TO - 14]]) for (const [from, to] of [[first, s0], [s1, last]]) { box(GREEN, from, to, d, d + 0.3, top, top + 1.05); box(GREEN, from, to, d + ledge, d + ledge + 0.6, top - 0.8, top - 0.02); }
  for (let a = s0 - 0.5; a > 11; a -= 11.6) box(GREEN, a, a + 0.5, WIDE - 0.42, WIDE + 0.12, top, top + 1.2);
  for (const d of [0, WIDE - 0.15]) { for (const h of [0.45, 0.9]) box(GREEN, s0, s1, d, d + 0.15, top + h, top + h + 0.12); for (let i = 0; i <= 8; i++) { const a = s0 + (i * (s1 - s0 - 0.15)) / 8; box(GREEN, a, a + 0.15, d, d + 0.15, top, top + 0.9); } }
  // The powerhouse and two valve houses at the foot. Overture has the outlines of the powerhouse and one valve house. The heights, the other valve house and the windows are from the photos, which show those of one side only.
  const [h0, h1, d0, d1, HIGH] = [72, 103, 39.5, 53.5, y(-29.3)], OCHER = "plaster #c9ab5c", GLASS = "plain #4b4a42";
  box(OCHER, h0, h1, d0, d1, 0, HIGH); box(ROOF, h0 - 0.2, h1 + 0.2, d0 - 0.2, d1 + 0.2, HIGH - 0.3, HIGH + 0.02);
  const pane = (m, d, wide, y0, y1) => face(m, [-1, 0, 0], [h0 - 0.05, d, y0], [h0 - 0.05, d + wide, y0], [h0 - 0.05, d + wide, y1], [h0 - 0.05, d, y1]);
  for (const mid of [y(-31.3), y(-34.5)]) for (const d of [2.9, 8.4]) { for (const k of [0, 2]) pane(GLASS, d0 + d + k, 0.9, mid - 0.55, mid + 0.55); box(ROOF, h0 - 0.6, h0, d0 + d - 0.3, d0 + d + 3.2, mid + 0.75, mid + 0.85); }
  for (const d of [7.6, 10.7]) pane(GLASS, d0 + d, 0.9, 0.2, 2.2);
  for (const [a0, a1, b0, b1] of [[69, 76, 31, 37], [101.3, 105.6, 34.6, 38.5]]) { box(WALL, a0, a1, b0, b1, 0, y(-32.8)); box(GREEN, a0 + 0.4, a1 - 0.4, b0 + 0.4, b1 - 0.4, y(-32.8), y(-29.5)); box(GREEN, a0, a1, b0, b1, y(-29.5), y(-29.2)); }
  const [e, , south] = at(0, 0, 0);
  return {
    s, at: [lat0 + south / METERS, lon0 - e / kx].map((v) => Math.round(v * 1e6) / 1e6), building: "w44141031", name: "Mattupetty Dam",
    notes: "Line from OpenStreetMap. The electricity board's sign at the dam gives 237.75 m of length, the road at 1,600.20 m, the full lake at 1,599.59 m and three gates. The slope, the gates' place, the overflow and the powerhouse were measured from two photos on Wikimedia Commons, good to about 2 m. In the photos the southeast end turns a little down the valley. The map draws it straight, and so does this. Sides that no photo shows are plain.",
  };
}

/** The map's own ground, in meters above its zero, for a spot in meters east and north of the map's center. */
function groundOf({ half, across, steps }) {
  let sum = 0;
  const up = steps.map((v) => (sum += v) / 10), cell = (2 * half) / (across - 1);
  return (x, y) => { const c = (x + half) / cell, r = (half - y) / cell, i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i; return (up[k] * (1 - u) + up[k + 1] * u) * (1 - v) + (up[k + across] * (1 - u) + up[k + across + 1] * u) * v; };
}

/** The top of Anamudi. The map's ground already has its shape, height and dry grass. This lays slabs of bare rock on it, and lets people open its page. */
function anamudi() {
  const { center } = read("place.json"), ground = groundOf(read("scene.json").hills), TOP = [10.17002, 77.06147], REACH = 170, CELL = 2.5, kx = METERS * cos((center[0] * PI) / 180);
  const x0 = (TOP[1] - center[1]) * kx, y0 = (TOP[0] - center[0]) * METERS, n = floor(REACH / CELL), ROCK = ["#605a50", "#645e53", "#5c564d"];
  // Slabs are where this is above 0. Photos show them on the steepest sides, with grass between them. They get rarer away from the summit.
  const steep = (x, y) => hypot(ground(x0 + x + 8, y0 + y) - ground(x0 + x - 8, y0 + y), ground(x0 + x, y0 + y + 8) - ground(x0 + x, y0 + y - 8)) / 16;
  const slab = (x, y) => noise(x * 0.035 + 3, y * 0.05, 7) * 0.7 + noise(x * 0.13, y * 0.13, 3) * 0.3 - 0.56 + 0.4 * max(-0.3, min(0.5, steep(x, y) - 0.5)) - 0.35 * max(0, hypot(x, y) / REACH - 0.45);
  // They stand up to 1.5 m out of the grass, dive under it at their edges, and never rise above the summit itself.
  const most = ground(x0, y0), height = (x, y, edge) => { const g = ground(x0 + x, y0 + y), v = slab(x, y); return g + (edge ?? min(0.25 + min(1, v / 0.06) * (0.45 + 0.8 * noise(x * 0.25, y * 0.25, 9)), max(0.25, most - g))); };
  const s = shape(), cells = [], around = [[0, 0], [CELL, 0], [CELL, CELL], [0, CELL]];
  // A square that a slab's edge runs through is cut along that edge, so that no steps show.
  for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) {
    const c = around.map(([a, b]) => [i * CELL + a, j * CELL + b]), v = c.map((p) => slab(...p)), cut = [];
    c.forEach((p, k) => { const q = c[(k + 1) % 4], w = v[(k + 1) % 4], f = v[k] / (v[k] - w); if (v[k] > 0) cut.push([...p]); if (v[k] > 0 !== w > 0) cut.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, -1.2]); });
    if (cut.length > 2) cells.push(cut);
  }
  // The model is counted from below its lowest corner, because corners at zero are laid flat on the ground.
  const low = cells.flat().reduce((a, b) => (height(...a) < height(...b) ? a : b)), foot = ground(x0 + low[0], y0 + low[1]) - 2;
  for (const c of cells) {
    const m = `cliff ${ROCK[min(2, floor(noise(c[0][0] * 0.05, c[0][1] * 0.05, 5) * 3))]}`, p = c.map(([x, y, edge]) => [x - low[0], height(x, y, edge) - foot, low[1] - y]);
    for (let k = 2; k < p.length; k += 2) s.quad(m, p[0], p[k - 1], p[k], p[k + 1] ?? p[k]);
  }
  return {
    s, at: [center[0] + (y0 + low[1]) / METERS, center[1] + (x0 + low[0]) / kx].map((v) => Math.round(v * 1e6) / 1e6), building: "n5224499201", name: "Anamudi",
    land: true, notes: "The top of the peak, 2,695 m above the sea. The mountain itself is the map's own ground. The slabs of bare rock on it are drawn as a typical pattern on its steepest sides, as photos on Wikimedia Commons show them. Where each one lies is an estimate.",
  };
}

/** CSI Christ Church, a small stone church with a square tower. Built along the map's axes, as the map shows it: x to the east, n to the north, in meters from its middle. */
function church() {
  const MIDDLE = [10.0809216, 77.061616], STONE = "ashlar #6b665e", COPING = "paint #8f959d", ROOF = "slate #404248", WHITE = "paint #d9d9d4", GLASS = "glass #59616a", DARK = "plain #262320", RED = "paint #b84a3a";
  const s = shape(), P = (x, n, y) => [x, y, -n];
  /** The height of a pointed arch over its springing, `t` from 0 in the middle to 1 at the side. */
  const pointed = (w, h, t) => { const r = (w * w + h * h) / (2 * w); return Math.sqrt(max(0, r * r - (w * t + r - w) ** 2)); };
  /** A wall from a to b, seen from outside with a on the left. `top` gives its upper edge as [along, up]. Each hole is { u, w, y0, spring, top }, with a `deep` back of the material `back`. */
  const wall = (m, a, b, top, holes = [], y0 = 0) => {
    const long = hypot(b[0] - a[0], b[1] - a[1]), [dx, dn] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], at = (u, y, deep = 0) => P(a[0] + dx * u - dn * deep, a[1] + dn * u + dx * deep, y);
    const edge = (u) => { for (let i = 1; i < top.length; i++) if (u <= top[i][0] + 1e-9) return top[i - 1][1] + ((top[i][1] - top[i - 1][1]) * (u - top[i - 1][0])) / (top[i][0] - top[i - 1][0]); return top.at(-1)[1]; };
    const N = 8, ends = (h) => Array.from({ length: N + 1 }, (_, i) => h.u - h.w / 2 + (h.w * i) / N), cuts = [...new Set([0, long, ...top.map((q) => q[0]), ...holes.flatMap(ends)].map((u) => Math.round(u * 1e4) / 1e4))].sort((p, q) => p - q);
    const over = (h, u) => h.spring + pointed(h.w / 2, h.top - h.spring, min(1, Math.abs(u - h.u) / (h.w / 2)));
    for (let i = 1; i < cuts.length; i++) {
      const [u0, u1] = [cuts[i - 1], cuts[i]], mid = (u0 + u1) / 2, here = holes.filter((h) => Math.abs(mid - h.u) < h.w / 2).sort((p, q) => p.y0 - q.y0);
      let low = [y0, y0];
      for (const h of here) { s.quad(m, at(u0, low[0]), at(u1, low[1]), at(u1, h.y0), at(u0, h.y0)); low = [over(h, u0), over(h, u1)]; }
      s.quad(m, at(u0, low[0]), at(u1, low[1]), at(u1, edge(u1)), at(u0, edge(u0)));
    }
    for (const h of holes) {
      const us = ends(h), deep = h.deep ?? 0.2;
      for (let i = 1; i <= N; i++) { const [p, q] = [us[i - 1], us[i]]; s.quad(h.back ?? GLASS, at(p, h.y0, deep), at(q, h.y0, deep), at(q, over(h, q), deep), at(p, over(h, p), deep)); s.quad(m, at(p, over(h, p), deep), at(q, over(h, q), deep), at(q, over(h, q)), at(p, over(h, p))); }
      const [l, r] = [us[0], us[N]];
      s.quad(m, at(l, h.y0), at(l, h.y0, deep), at(l, h.spring, deep), at(l, h.spring)); s.quad(m, at(r, h.y0, deep), at(r, h.y0), at(r, h.spring), at(r, h.spring, deep)); s.quad(m, at(l, h.y0), at(r, h.y0), at(r, h.y0, deep), at(l, h.y0, deep));
      // White window frames, and the bars across them.
      if (h.frame) { const d = deep - 0.05; for (let i = 1; i <= N; i++) s.bar(WHITE, at(us[i - 1], over(h, us[i - 1]) - 0.03, d), at(us[i], over(h, us[i]) - 0.03, d), 0.07); for (const u of [l + 0.03, r - 0.03]) s.bar(WHITE, at(u, h.y0, d), at(u, h.spring, d), 0.07); for (const k of [0, 1, 2, 3]) s.bar(WHITE, at(l, h.y0 + 0.03 + (k * (h.spring - h.y0)) / 3, d), at(r, h.y0 + 0.03 + (k * (h.spring - h.y0)) / 3, d), 0.05); }
      if (h.slats) for (let k = 0; k < h.slats; k++) { const y = h.y0 + 0.2 + (k * (h.spring - h.y0)) / h.slats; s.bar(WHITE, at(l, y, 0.18), at(r, y, 0.18), 0.05, 0.16); }
    }
  };
  /** Two narrow windows side by side. */
  const pair = (u, y0 = 1.4, high = 3.4) => [-0.33, 0.33].map((k) => ({ u: u + k, w: 0.5, y0, spring: high - 0.5, top: high, frame: true }));
  const block = (m, x0, x1, n0, n1, y0, y1) => s.box(m, (x0 + x1) / 2, -(n0 + n1) / 2, x1 - x0, n1 - n0, y0, y1);
  const plain = (long, y) => [[0, y], [long, y]];

  // The nave runs west to east, and a shorter arm crosses it near its east end.
  const WEST = -22.8, EAST = 2.4, SOUTH = -7.2, NORTH = 3.5, HALF = (NORTH - SOUTH) / 2, AXIS = (NORTH + SOUTH) / 2, EAVE = 5.5, RIDGE = 10.4, X0 = -5, X1 = 1.5, ARM = (X0 + X1) / 2, FRONT = -10.2, BACK = 7.8;
  wall(STONE, [WEST, SOUTH], [X0, SOUTH], plain(X0 - WEST, EAVE), [-20, -11.1, -7.1].flatMap((x) => pair(x - WEST)));
  wall(STONE, [X1, SOUTH], [EAST, SOUTH], plain(EAST - X1, EAVE));
  wall(STONE, [EAST, NORTH], [X1, NORTH], plain(EAST - X1, EAVE));
  wall(STONE, [X0, NORTH], [WEST, NORTH], plain(X0 - WEST, EAVE), [3, 7, 11, 15].flatMap((u) => pair(u)));
  /** A gable with a coping along its slopes and a square block at each foot. It stands a little above the roof behind it. */
  const gable = (a, b, holes, seen = 0) => {
    const long = hypot(b[0] - a[0], b[1] - a[1]), h = long / 2, d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], TOP = RIDGE + 0.35, SLOPE = 0.93, FOOT = 1.05, rise = TOP - (h - FOOT) * SLOPE, thick = 0.5;
    const top = [[0, rise - 0.9], [FOOT, rise - 0.9], [FOOT + 0.001, rise], [h, TOP], [long - FOOT - 0.001, rise], [long - FOOT, rise - 0.9], [long, rise - 0.9]], at = (u, y, deep) => P(a[0] + d[0] * u - d[1] * deep, a[1] + d[1] * u + d[0] * deep, y);
    wall(STONE, a, b, top, holes, seen);
    // Its back, which shows above the roof.
    wall(STONE, [b[0] - d[1] * thick, b[1] + d[0] * thick], [a[0] - d[1] * thick, a[1] + d[0] * thick], top, [], EAVE);
    for (const [u, v, y, z] of [[FOOT, h, rise, TOP], [long - FOOT, h, rise, TOP]]) s.bar(COPING, at(u, y + 0.08, thick / 2), at(v, z + 0.08, thick / 2), thick + 0.24, 0.24);
    for (const u of [FOOT / 2, long - FOOT / 2]) { const c = at(u, 0, thick / 2), along = Math.abs(d[0]) > 0.5; for (const [m, more, y0, y1] of [[COPING, 0.06, rise - 0.9, rise - 0.02], [COPING, 0.2, rise - 0.02, rise + 0.12]]) s.box(m, c[0], c[2], (along ? FOOT : thick) + more, (along ? thick : FOOT) + more, y0, y1); }
    for (const u of [0, long]) s.quad(STONE, ...(u ? [at(u, seen, 0), at(u, seen, thick), at(u, rise - 0.9, thick), at(u, rise - 0.9, 0)] : [at(u, seen, thick), at(u, seen, 0), at(u, rise - 0.9, 0), at(u, rise - 0.9, thick)]));
  };
  gable([WEST, NORTH], [WEST, SOUTH], [{ u: 3.4, w: 0.8, y0: 1.7, spring: 3, top: 3.01, deep: 0.2, slats: 5 }]);
  gable([EAST, SOUTH], [EAST, NORTH], []);
  const span = X1 - X0; gable([X0, FRONT], [X1, FRONT], [...pair(2.3, 1.6, 3.6), ...pair(4.6, 1.6, 3.6)]); gable([X1, BACK], [X0, BACK], [...pair(2, 1.6, 3.6), ...pair(4.5, 1.6, 3.6)]);
  const SIDE = RIDGE - (span / 2) * 1.02;
  for (const [n0, n1] of [[FRONT, SOUTH], [NORTH, BACK]]) { wall(STONE, [X0, n1], [X0, n0], plain(n1 - n0, SIDE - 0.1)); wall(STONE, [X1, n0], [X1, n1], plain(n1 - n0, SIDE - 0.1)); }
  /** One side of a roof, from the ridge to the eave, with a white board along its lower edge. */
  const slope = (r0, r1, e1, e0) => { const u = (p) => [p[0], p[1] - 0.16, p[2]]; s.quad(ROOF, e0, e1, r1, r0); s.quad(WHITE, u(e0), u(e1), e1, e0); s.quad(WHITE, u(e1), u(e0), u(r0), u(r1)); };
  const steep = (RIDGE - EAVE) / HALF, out = 0.5;
  slope(P(WEST + 0.3, AXIS, RIDGE), P(EAST - 0.3, AXIS, RIDGE), P(EAST - 0.3, SOUTH - out, EAVE - out * steep), P(WEST + 0.3, SOUTH - out, EAVE - out * steep));
  slope(P(EAST - 0.3, AXIS, RIDGE), P(WEST + 0.3, AXIS, RIDGE), P(WEST + 0.3, NORTH + out, EAVE - out * steep), P(EAST - 0.3, NORTH + out, EAVE - out * steep));
  const wide = span / 2 + 0.8, low = RIDGE - wide * 1.02;
  slope(P(ARM, BACK - 0.3, RIDGE - 0.02), P(ARM, FRONT + 0.3, RIDGE - 0.02), P(ARM - wide, FRONT + 0.3, low), P(ARM - wide, BACK - 0.3, low));
  slope(P(ARM, FRONT + 0.3, RIDGE - 0.02), P(ARM, BACK - 0.3, RIDGE - 0.02), P(ARM + wide, BACK - 0.3, low), P(ARM + wide, FRONT + 0.3, low));

  // The rounded east end, by the map, with a lower roof.
  const M = 8, ring = (r) => Array.from({ length: M + 1 }, (_, i) => { const a = -PI / 2 + (i * PI) / M; return [EAST + 0.6 + r * cos(a), AXIS + r * Math.sin(a)]; }), inner = ring(4.6), outer = ring(5.05), tip = P(EAST + 0.1, AXIS, 9.2);
  for (const n of [-1, 1]) { const w = AXIS + n * 4.6, [a, b] = n < 0 ? [[EAST, w], inner[0]] : [inner[M], [EAST, w]]; wall(STONE, a, b, plain(0.6, EAVE)); const e = P(EAST + 0.6, AXIS + n * 5.05, EAVE - 0.1), f = P(EAST, AXIS + n * 5.05, EAVE - 0.1); s.tri(ROOF, ...(n < 0 ? [f, e, tip] : [e, f, tip])); }
  for (let i = 1; i <= M; i++) {
    const long = hypot(inner[i][0] - inner[i - 1][0], inner[i][1] - inner[i - 1][1]), [e0, e1] = [outer[i - 1], outer[i]].map(([x, n]) => P(x, n, EAVE - 0.1)), u = (p) => [p[0], p[1] - 0.16, p[2]], [w0, w1] = [inner[i - 1], inner[i]].map(([x, n]) => P(x, n, EAVE - 0.26));
    wall(STONE, inner[i - 1], inner[i], plain(long, EAVE), [2, 4, 5, 7].includes(i) ? pair(long / 2, 1.8, 3.8) : []);
    s.tri(ROOF, e0, e1, tip); s.quad(WHITE, u(e0), u(e1), e1, e0); s.quad(WHITE, w0, w1, u(e1), u(e0));
  }

  // Buttresses with sloping tops, given by the middle of their foot and the way they face.
  const buttress = (x, n, [fx, fn], high, w = 0.6, deep = 0.55) => {
    const at = (side, d, y) => P(x + fx * d - fn * side, n + fn * d + fx * side, y), h = w / 2;
    s.quad(STONE, at(-h, deep, 0), at(h, deep, 0), at(h, deep, high), at(-h, deep, high)); s.quad(STONE, at(-h, deep, high), at(h, deep, high), at(h, 0, high + 0.6), at(-h, 0, high + 0.6));
    s.quad(STONE, at(h, deep, 0), at(h, 0, 0), at(h, 0, high + 0.6), at(h, deep, high)); s.quad(STONE, at(-h, 0, 0), at(-h, deep, 0), at(-h, deep, high), at(-h, 0, high + 0.6));
  };
  for (const x of [WEST + 0.3, -9.1]) buttress(x, SOUTH, [0, -1], 4.2);
  for (const x of [WEST + 0.3, -17.8, -13.8, -9.8]) buttress(x, NORTH, [0, 1], 4.2);
  for (const x of [X0 + 0.3, X1 - 0.3]) { buttress(x, FRONT, [0, -1], 6); buttress(x, BACK, [0, 1], 6); }

  // The tower stands before the south wall. Its corners step back three times on the way up.
  const [TX, TN] = [-14.6, -8.5], UP = 14.3, BASE = 17, side = (h, holes, y0, y1) => [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(([a, b, c, d], i) => wall(STONE, [TX + a * h, TN + b * h], [TX + c * h, TN + d * h], plain(2 * h, y1), holes[i] ?? [], y0));
  const door = { u: 2.4, w: 2, y0: 0.31, spring: 3, top: 4.7, deep: 1.1, back: DARK }, louver = { u: 2.4, w: 0.95, y0: 8.9, spring: 10.5, top: 11.4, deep: 0.35, back: DARK, slats: 6 }, slit = { u: 2.2, w: 0.5, y0: 14.6, spring: 15.6, top: 16, deep: 0.4, back: DARK };
  side(2.4, [[door, louver], [], [], [{ u: 2.8, w: 1.1, y0: 1, spring: 2.8, top: 3.6, deep: 0.6, back: DARK }]], 0, UP);
  const ledge = (h0, h1, y0, y1) => s.skin(STONE, [[h0, y0], [h1, y1]].map(([h, y]) => [P(TX - h, TN - h, y), P(TX + h, TN - h, y), P(TX + h, TN + h, y), P(TX - h, TN + h, y)]), { cap: false });
  ledge(2.4, 2.2, UP, UP + 0.2); side(2.2, [[slit], [slit], [slit], [slit]], UP + 0.2, BASE);
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const [far, y0, y1] of [[2.7, 0, 6.8], [2.6, 6.8, 11.5]]) { const x = [i * 1.75, i * far].sort((a, b) => a - b), n = [j * 1.75, j * far].sort((a, b) => a - b); block(STONE, TX + x[0], TX + x[1], TN + n[0], TN + n[1], y0, y1); }
  // Four battlements a side, the flat roof behind them, and the red cross.
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i % 3 === 0 || j % 3 === 0) { const [x, n] = [i, j].map((k) => -1.9 + (k * 3.8) / 3); block(STONE, TX + x - 0.32, TX + x + 0.32, TN + n - 0.32, TN + n + 0.32, BASE, BASE + 0.6); }
  s.quad("concrete #6d6a64", P(TX - 2.2, TN - 2.2, BASE - 0.01), P(TX + 2.2, TN - 2.2, BASE - 0.01), P(TX + 2.2, TN + 2.2, BASE - 0.01), P(TX - 2.2, TN + 2.2, BASE - 0.01));
  block(RED, TX - 0.15, TX + 0.15, TN - 0.15, TN + 0.15, BASE, 21.8); block(RED, TX - 1.15, TX + 1.15, TN - 0.13, TN + 0.13, 20.75, 21.05);
  return {
    s, at: MIDDLE, building: "w1597414133", name: "CSI Christ Church",
    notes: "Drawn from the OpenStreetMap outline and three photos on Wikimedia Commons. No published height was found. The heights were measured from the front photo, scaled by the outline's length: about 17.6 m to the top of the tower, 22 m to the cross and 10.5 m to the ridge, good to about 1 m. The map doesn't show the tower or the south arm, so the photo placed them. No photo shows the north side and the rounded east end up close, so their windows are guesses.",
  };
}

const LANDMARKS = { "mattupetty-dam": dam, anamudi, "csi-christ-church": church };
const wanted = process.argv.slice(2), folder = fileURLToPath(PLACE), work = mkdtempSync(join(tmpdir(), "munnar-"));
for (const name of wanted.length ? wanted : Object.keys(LANDMARKS)) {
  const { s, ...options } = LANDMARKS[name](), file = join(work, `${name}.glb`);
  writeFileSync(file, glb(s));
  await addLandmark(folder, file, { ...options, by: "rajivjc", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/munnar.mjs", license: "MIT", credit: "Landmarks of Munnar by rajivjc" }, console.log);
}
rmSync(work, { recursive: true });
