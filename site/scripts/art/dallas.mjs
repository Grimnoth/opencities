// Four Dallas landmarks: Reunion Tower, Dallas City Hall, Fountain Place and the Texas School Book Depository. All drawn in code.
// Their outlines, slopes and heights are measured from the 2018 USGS laser scan (3D Elevation Program). Window rows, small parts and colors are estimated, from openly licensed photos where there are any.
// Run with: node site/scripts/art/dallas.mjs places/us/dallas [name ...]
// Or save one as a file: node site/scripts/art/dallas.mjs --save reunion-tower out.glb
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { onPlan, side, STROKES } from "./dallas-plan.mjs";
import { cross, dot, glb, round, sub, unit } from "./tools.mjs";

const { PI, cos, sin, hypot, sqrt, tan, abs } = Math, rad = (d) => (d * PI) / 180;

const CONCRETE = "concrete #c8b397", SHADE = "concrete #a8957c", DARK = "metal #3b3a37", TINT = "glass #4b4a44";

/** The front leans out by 34 degrees, so every floor is wider than the one below. Three round stair towers stand in gaps in the front. */
function cityHall(zero) {
  const b = onPlan(15.25, zero), G = 137.4, WEST = -82.1, EAST = 88.6, BACK = -31, FRONT = 28.6, TOP = 32.3, LIP = 27.6, face = (h, inward = 0) => FRONT - (TOP - h) * tan(rad(34)) - inward;
  const at = (list) => list.map(([v, h]) => [v, h + G]), WALL = 5, towers = [-52, -20, 58], gaps = [[-60, -12], [50, 66]];
  // The long mass behind the front, the deep band along the top, and the roof with its raised middle.
  b.run(CONCRETE, at([[BACK, -3], [WALL, -3], [WALL, LIP], [BACK, LIP]]), WEST, EAST);
  b.run(CONCRETE, at([[BACK, LIP], [face(LIP), LIP], [FRONT, TOP], [BACK, TOP]]), WEST, EAST);
  b.block("concrete #b7b0a2", -82, -62, -8.5, 13, G + TOP, G + 35.8); b.block("concrete #b7b0a2", -62, 70, -31, 13, G + TOP, G + 35.8); b.block("concrete #b7b0a2", 70, 88.5, -8.5, 13, G + TOP, G + 35.8);
  b.block("concrete #b7b0a2", -60, -16, 13, 18.5, G + TOP, G + 35.8);
  for (const u of towers) {
    const ring = (h) => Array.from({ length: 40 }, (_, i) => b.p(u + 5.3 * cos((i / 20) * PI), 16.7 + 5.3 * sin((i / 20) * PI), h));
    b.g.skin(CONCRETE, [ring(G - 3), ring(G + 35.9)]);
    // Faint joints from the wooden forms.
    for (let h = 3.5; h < 27; h += 3.5) b.g.skin(SHADE, [G + h, G + h + 0.07].map((y) => Array.from({ length: 40 }, (_, i) => b.p(u + 5.33 * cos((i / 20) * PI), 16.7 + 5.33 * sin((i / 20) * PI), y))), { cap: false });
  }
  const fin = (u, w = 1.1) => b.run(CONCRETE, at([[WALL, -3], [face(-3), -3], [face(LIP), LIP], [WALL, LIP]]), u - w / 2, u + w / 2);
  const rows = Array.from({ length: 5 }, (_, i) => LIP - 2.55 - i * 4.35);
  /** One stretch of the leaning front, with five rows of windows between concrete bands. */
  const bays = (from, to, count) => {
    for (let i = 0; i <= count; i++) fin(from + 0.55 + ((to - from - 1.1) * i) / count);
    b.g.quad(TINT, ...[[from, 5.5], [to, 5.5], [to, LIP], [from, LIP]].map(([u, h]) => b.p(u, face(h, 0.9), h + G)));
    rows.forEach((low, i) => { const under = i < 4 ? rows[i + 1] + 2.55 : 4.6; b.run(CONCRETE, at([[face(under, 1.6), under], [face(under, 0.25), under], [face(low, 0.25), low], [face(low, 1.6), low]]), from, to); });
    for (let u = from + 1.6; u < to - 0.8; u += 1.62) b.g.bar(DARK, b.p(u, face(5.6, 0.8), 5.6 + G), b.p(u, face(LIP, 0.8), LIP + G), 0.12);
    b.g.quad("glass #35363a", b.p(from, WALL + 0.1, G - 1), b.p(to, WALL + 0.1, G - 1), b.p(to, WALL + 0.1, G + 4.6), b.p(from, WALL + 0.1, G + 4.6));
    b.g.quad(SHADE, b.p(from, WALL, G + 4.6), b.p(to, WALL, G + 4.6), b.p(to, face(4.6, 0.25), G + 4.6), b.p(from, face(4.6, 0.25), G + 4.6));
  };
  bays(WEST, gaps[0][0], 1); bays(gaps[0][1], gaps[1][0], 4); bays(gaps[1][1], EAST, 1);
  // The open middle, with a balcony over the entrance.
  for (const u of [-44.5, -27.5]) fin(u);
  for (const [low, high] of [[2, 6.5], [15.5, 24]]) b.g.quad(TINT, ...[[-43.9, low], [-28.1, low], [-28.1, high], [-43.9, high]].map(([u, h]) => b.p(u, WALL + 0.1, h + G)));
  b.run(CONCRETE, at([[WALL, 11.2], [13, 11.2], [15.5, 14], [WALL, 14]]), -44, -28);
  // Plain rows of windows along the back and narrow ones at the ends.
  for (let i = 0; i < 6; i++) { const h = 3.4 + i * 4.35; b.g.quad(TINT, ...[[EAST - 4, h], [WEST + 4, h], [WEST + 4, h + 2.2], [EAST - 4, h + 2.2]].map(([u, y]) => b.p(u, BACK - 0.06, y + G))); }
  for (let u = WEST + 4; u <= EAST - 4; u += 7.35) b.block(CONCRETE, u - 0.45, u + 0.45, BACK - 0.35, BACK + 0.1, G - 3, G + LIP);
  return b.g;
}

/** A square block with two slanted cuts, under a leaning slice with a ridge along its middle. Every slope climbs 2 meters for each meter across. */
function fountainPlace(zero) {
  const b = onPlan(45, zero), G = 130, H = 29.6, W = -32, M = -2, E = 28, FOOT = G + 10, GREEN = "glass #55807a", LINE = "metal #7f9d98";
  const roof = (u, v) => G + 223 - 2 * abs(v), south = (u, v) => G + 106.4 + 2 * v, north = (u, v) => G + 107 - 2 * v;
  // Along the slanted sides the ridge crosses the middle.
  const slice = [[M, -H], [E, -H], [(E + M) / 2, 0], [M, H], [W, H], [(W + M) / 2, 0]];
  b.walls(GREEN, slice, FOOT, roof);
  const lid = (plan, top) => b.fan(GREEN, plan.map((q) => b.p(...q, top(...q))));
  lid([slice[0], slice[1], slice[2], slice[5]], roof); lid([slice[5], slice[2], slice[3], slice[4]], roof);
  const cuts = [[[[W, -H], [M, -H], [W, H]], south], [[[E, H], [M, H], [E, -H]], north]];
  for (const [plan, top] of cuts) { b.walls(GREEN, plan, FOOT, top); lid(plan, top); }
  // The edges are what people see of the shape from far away.
  const edge = (p, q) => b.g.bar(LINE, p, q, 0.45), up = (q, top) => b.p(...q, top(...q));
  for (const list of [[0, 1, 2, 5, 0], [2, 3, 4, 5]]) for (let i = 0; i + 1 < list.length; i++) edge(up(slice[list[i]], roof), up(slice[list[i + 1]], roof));
  for (const [plan, top] of cuts) { plan.forEach((q, i) => edge(up(q, top), up(plan[(i + 1) % 3], top))); edge(b.p(...plan[0], FOOT), up(plan[0], top)); }
  edge(b.p(...slice[1], FOOT), up(slice[1], roof)); edge(b.p(...slice[4], FOOT), up(slice[4], roof));
  // The tower stands over the plaza on two corners and a glass lobby.
  b.g.quad("metal #5f6b69", b.p(W, -H, FOOT), b.p(W, H, FOOT), b.p(E, H, FOOT), b.p(E, -H, FOOT));
  for (const k of [1, -1]) { const q = [[W, -H], [W + 10.5, -H + 10.5], [W, -H + 10.5]].map(([u, v]) => (k > 0 ? [u, v] : [W + E - u, -v])); b.walls(GREEN, q, G - 3, () => FOOT); }
  b.walls("glass #3f5854", [[-22, -19], [18, -19], [18, 19], [-22, 19]], G - 3, () => FOOT);
  return b.g;
}

/** The corners and struts of a ball of triangles: 272 corners, close to the 259 lights of Reunion Tower once its shafts pass through the bottom. */
function ball() {
  const t = (1 + sqrt(5)) / 2, base = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit), nodes = [], N = 9;
  const tilt = Math.atan2(1, t), stand = ([x, y, z]) => [x * cos(tilt) + y * sin(tilt), y * cos(tilt) - x * sin(tilt), z];
  const add = (q) => { const v = unit(q); if (!nodes.some((o) => hypot(...o.map((c, i) => c - v[i])) < 0.02)) nodes.push(v); };
  const d = (a, b) => hypot(...a.map((c, i) => c - b[i])), side = 2 / hypot(1, t);
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    if ([d(base[i], base[j]), d(base[j], base[k]), d(base[i], base[k])].some((x) => abs(x - side) > 0.01)) continue;
    // Every third corner of a grid of nine makes the pattern whose triangles are turned by 30 degrees.
    for (let a = 0; a <= N; a++) for (let c = 0; a + c <= N; c++) if ((a - c) % 3 === 0 && (a - (N - a - c)) % 3 === 0) add([0, 1, 2].map((m) => base[i][m] * a + base[j][m] * c + base[k][m] * (N - a - c)));
  }
  const struts = [];
  nodes.forEach((a, i) => { const near = nodes.map((q, j) => [d(a, q), j]).filter(([, j]) => j !== i).sort((p, q) => p[0] - q[0]).slice(0, 6), limit = near[2][0] * 1.32; for (const [far, j] of near) if (j > i && far < limit) struts.push([i, j]); });
  return { nodes: nodes.map(stand), struts };
}

/** Four shafts carry three round floors inside an open ball of struts with a light at every joint. */
function reunionTower(zero) {
  const b = onPlan(0, zero), { g } = b, TOP = 294.35, R = 18.8, MID = TOP - R, FOOT = 121, ROUGH = "concrete #b9b0a1", RIM = "metal #a9acae", PANE = "glass #4d5a63", ring = (r, h, n = 48) => round(r, h - zero, n);
  g.skin(ROUGH, [ring(6, FOOT), ring(6, 262)]);
  // The three elevator shafts, where the map has them.
  for (const [x, y] of [[9, -1.8], [-6.8, 5.8], [-5.1, -9.2]]) {
    const far = hypot(x, y), [e, n] = [x / far, y / far], q = (o, s, h) => [x + e * o - n * s, h - zero, -(y + n * o + e * s)], plan = [[1.9, -2.4], [1.9, 2.4], [-1.9, 2.4], [-1.9, -2.4]];
    g.skin(ROUGH, [FOOT, 264].map((h) => plan.map(([o, s]) => q(o, s, h))));
    for (let h = 150; h < 255; h += 26) g.bar(ROUGH, [e * 5, h - zero, -n * 5], [x, h - zero, -y], 1.6, 2.2);
  }
  g.skin("concrete #8e8a83", [ring(6.2, 259.5), ring(14.6, 265.8)], { cap: false });
  for (const [r0, r1, low, high] of [[14.6, 15.8, 265.8, 267], [16.3, 16.3, 271, 272.2], [15.9, 15.9, 276.2, 277.4], [14.9, 14.9, 281.1, 282.1]]) g.skin(RIM, [ring(r0, low), ring(r1, high)], { base: true });
  for (const [r, low, high] of [[14.6, 267, 271], [15.3, 272.2, 276.2], [14.2, 277.4, 281.1], [8.4, 282.1, 288.6]]) {
    g.skin(PANE, [ring(r, low), ring(r, high)], { cap: false });
    for (let i = 0; i < 48; i += 2) { const a = (i / 24) * PI; g.bar(RIM, [r * cos(a), low - zero, r * sin(a)], [r * cos(a), high - zero, r * sin(a)], 0.14); }
  }
  g.skin(RIM, [ring(8.8, 288.6), ring(8.8, 289.4)], { base: true });
  const { nodes, struts } = ball(), low = [...nodes].sort((p, q) => p[1] - q[1])[12][1] + 1e-6, kept = nodes.map(([, y]) => y > low), spot = ([x, y, z], r = R) => [x * r, y * r + MID - zero, z * r];
  // Struts thinner than this vanish from the light shape, and the ball with them.
  for (const [i, j] of struts) if (kept[i] && kept[j]) g.bar("metal #b4b7b9", spot(nodes[i]), spot(nodes[j]), 0.4);
  nodes.forEach((v, i) => {
    if (!kept[i]) return;
    const side = unit(abs(v[1]) > 0.95 ? [1, 0, 0] : [v[2], 0, -v[0]]), up = [v[1] * side[2] - v[2] * side[1], v[2] * side[0] - v[0] * side[2], v[0] * side[1] - v[1] * side[0]];
    const disc = (r, out) => Array.from({ length: 8 }, (_, k) => spot(v, R + out).map((c, m) => c + r * (cos((k / 4) * PI) * side[m] + sin((k / 4) * PI) * up[m]))).reverse();
    // A round metal plate with its light in the middle.
    const plate = disc(0.62, 0.12), light = disc(0.42, 0.3), mid = spot(v, R + 0.42), back = spot(v, R - 0.15);
    const facing = (mat, way, a, c, e) => (dot(cross(sub(c, a), sub(e, a)), v) * way > 0 ? g.tri(mat, a, c, e) : g.tri(mat, a, e, c));
    for (let k = 0; k < 8; k++) {
      const n = (k + 1) % 8;
      facing("metal #b4b7b9", 1, spot(v, R + 0.12), plate[k], plate[n]); facing("metal #8f9294", -1, back, plate[k], plate[n]); facing("lamp #fff1d6", 1, mid, light[k], light[n]);
    }
  });
  return g;
}

const BRICK = "brick #a9613f", STONE = "stone #c4beb0", GREEN = "paint #435a52", GLASS = "glass #3d4a50", TAN = "paint #cda582";

/** A brick warehouse of seven floors. Its south and east sides are alike, the west side is nearly plain, and a tower with elevators stands behind it. */
function bookDepository(zero) {
  const b = onPlan(14.5, zero), { g } = b, G = 130.9, L = 31.2, H = L / 2, BAY = 4.33, TOWER = [-3, 2.8, 2.5, 24.5], IN = -0.35, DEEP = -0.62;
  const sides = { south: (x, h, d) => b.p(x - H, -H - d, G + h), east: (x, h, d) => b.p(H + d, x - H, G + h), north: (x, h, d) => b.p(H - x, H + d, G + h), west: (x, h, d) => b.p(-H - d, H - x, G + h) };
  const floors = [[6, 7.6, 7.95], [9.25, 10.8, 11.1], [12.35, 13.9, 14.2], [15.45, 17, 17.3]];
  /** The lines that run around the whole building: the stone course over the street floor, the toothed course, the stone cornice, the top bands. */
  const courses = (s) => {
    s.block(STONE, -0.12, L + 0.12, 5.62, 5.76, -0.4, 0.14); s.block(STONE, -0.25, L + 0.25, 5.76, 5.95, -0.4, 0.27);
    s.flat(BRICK, 0, L, 21.65, 22, 0);
    for (let i = 0; i < 94; i++) { const x = 0.05 + ((L - 0.3) * i) / 93; s.block(BRICK, x, x + 0.2, 21.65, 22, 0, 0.13); }
    s.block(BRICK, -0.15, L + 0.15, 22, 22.35, -0.4, 0.15); s.block(STONE, -0.26, L + 0.26, 22.35, 22.5, -0.4, 0.26); s.block(STONE, -0.4, L + 0.4, 22.5, 22.7, -0.4, 0.4);
    s.block(BRICK, -0.03, L + 0.03, 25.75, 26.2, -0.4, 0.03); s.block(BRICK, -0.16, L + 0.16, 26.2, 26.35, -0.4, 0.16);
    s.flat(TAN, 0, L, 26.35, 27.7, 0); s.block(BRICK, -0.08, L + 0.08, 27.7, 28.1, -0.45, 0.08);
  };
  const foot = (s, x0, x1, d) => { s.block("concrete #a1967f", x0, x1, -3, 1.15, -0.6, d); s.block("concrete #bcb29d", x0, x1, 1.15, 1.36, -0.6, d + 0.04); };
  /** A window between two piers, with its stone sill. */
  const window = (s, x, half, [low, spring, top], x0, x1, h0, h1, d, deep, look) => { const hole = s.arch(x, half, low, spring, top); s.pierced(BRICK, x0, x1, h0, h1, d, hole, deep); s.sash(hole, deep, spring, look); if (!look?.bare) s.block(STONE, x - half - 0.13, x + half + 0.13, low - 0.17, low, deep, d + 0.1); };
  const middle = (k) => H + BAY * (k - 3), PIER = 0.57, OPEN = BAY / 2 - PIER;
  for (const name of ["south", "east"]) {
    const s = side(g, sides[name]), south = name === "south", door = south ? 5 : -1, corner = south ? 6 : 0;
    courses(s);
    for (let k = 0; k < 7; k++) {
      const x = middle(k), x0 = x - OPEN, x1 = x + OPEN;
      // The street floor, with a row of small brick brackets over each window.
      if (k !== door) {
        const tall = k === corner;
        window(s, x, 1.2, [tall ? 1.36 : 1.95, 4.2, 4.5], x0, x1, 1.36, 4.85, IN, DEEP, tall ? { bare: true, bars: 1, rows: 1 } : { bars: 1, rows: 2 });
        for (let i = 0; i < 9; i++) { const at = x0 + 0.1 + ((OPEN * 2 - 0.36) * i) / 8; s.block(BRICK, at, at + 0.16, 4.85, 5.1, IN, IN + 0.2); }
        s.flat(BRICK, x0, x1, 4.85, 5.1, IN); s.block(BRICK, x0, x1, 5.1, 5.3, IN, IN + 0.24); foot(s, x0, x1, -0.2);
      }
      floors.forEach((f, i) => window(s, x, 1.2, f, x0, x1, i ? f[0] - 0.6 : 5.9, i < 3 ? floors[i + 1][0] - 0.6 : 17.9, IN, DEEP));
      if (k > 0 && k < 6) {
        // Round arches in three steps, resting on stone blocks.
        s.flat(BRICK, x0, x1, 17.9, 18.52, IN);
        const steps = [[1.85, 0, -0.2], [1.6, -0.2, -0.4], [1.32, -0.4, DEEP]], ring = (r) => s.arch(x, r, 18.52, 19.15, 19.15 + r, 24);
        steps.forEach(([r, d, deep], i) => { const wide = i ? steps[i - 1][0] : BAY / 2; if (i) s.ring(BRICK, ring(r), ring(wide), d, deep); else s.pierced(BRICK, x - wide, x + wide, 18.52, 21.65, d, ring(r), deep); });
        s.ring(BRICK, ring(2), ring(2.14), 0.07, 0, 0);
        s.sash(ring(1.32), DEEP, null, { rows: 4 }); s.block(STONE, x - 1.45, x + 1.45, 18.35, 18.52, DEEP, IN + 0.1);
      } else {
        window(s, x, 1.2, [18.52, 20.4, 20.4], x0, x1, 17.9, 20.5, IN, DEEP);
        for (let i = 0; i < 6; i++) s.block(BRICK, x0, x1, 20.5 + i * 0.145, 20.5 + (i + 1) * 0.145, IN, IN + 0.058 * (i + 1));
        s.flat(BRICK, x0, x1, 21.37, 21.65, 0);
      }
      // The top floor: two narrow windows between pairs of slim pilasters, under a stepped brick panel.
      for (const w of [-1, 1]) window(s, x + w * 0.75, 0.47, [22.7, 25, 25.12], w < 0 ? x - BAY / 2 : x, w < 0 ? x : x + BAY / 2, 22.7, 25.3, IN, DEEP, { bare: true, post: 0, bars: 1, rows: 2, frame: 0.07 });
      for (let i = 0; i < 3; i++) s.block(BRICK, x - BAY / 2, x + BAY / 2, 25.3 + i * 0.15, 25.45 + i * 0.15, IN - 0.05, IN + 0.11 * (i + 1));
    }
    for (let k = 0; k <= 7; k++) {
      // The piers climb from the street to the arches. The two at the corners are wider and go on to the cornice.
      const end = k === 0 || k === 7, x0 = k === 0 ? 0 : middle(k) - BAY / 2 - PIER, x1 = k === 7 ? L : k === 0 ? middle(0) - OPEN : x0 + PIER * 2, x = (x0 + x1) / 2;
      const beside = k === door || k === door + 1;
      foot(s, x0, x1, 0.05); s.block(BRICK, x0, x1, 1.36, end ? 21.65 : 18.2, IN, 0);
      if (!end) { s.block(BRICK, x0 - 0.06, x1 + 0.06, 17.5, 17.6, IN, 0.06); s.block(STONE, x0 - 0.1, x1 + 0.1, 18.2, 18.36, IN, 0.12); s.block(STONE, x0 - 0.2, x1 + 0.2, 18.36, 18.62, IN, 0.22); }
      // Beside a corner window the wall between the pier and the first arch is flush with the pier.
      if (k === 1) s.block(BRICK, x0, middle(1) - BAY / 2, 18.52, 21.65, DEEP, 0); if (k === 6) s.block(BRICK, middle(5) + BAY / 2, x1, 18.52, 21.65, DEEP, 0);
      if (!beside || !south) s.block(BRICK, x0 - 0.04, x1 + 0.04, 5.15, 5.25, IN, 0.05);
      const axis = end ? (k ? L - 0.55 : 0.55) : x, pair = end ? [axis - 0.3, axis + 0.3] : [axis - 0.27, axis + 0.27];
      s.flat(BRICK, end && k === 0 ? 0 : axis - 0.5, end && k ? L : axis + 0.5, 22.7, 25.75, IN + 0.06);
      for (const at of pair) { s.block(BRICK, at - 0.2, at + 0.2, 22.7, 25.3, IN, 0); s.block(BRICK, at - 0.24, at + 0.24, 22.7, 22.95, IN, 0.04); s.block("stone #a9805b", at - 0.27, at + 0.27, 25.3, 25.42, IN, 0.08); s.block("stone #a9805b", at - 0.24, at + 0.24, 25.42, 25.75, IN, 0.05); }
    }
    s.flat(BRICK, 0, middle(0) - BAY / 2, 22.7, 25.75, IN); s.flat(BRICK, middle(6) + BAY / 2, L, 22.7, 25.75, IN);
    s.block(BRICK, 0, L, 5.3, 5.62, -0.4, 0);
    for (const x of [2.28, 12.5, 26]) s.vent(x, 27.03, 0);
    if (south) porch(s, middle(5), OPEN);
  }
  westSide(side(g, sides.west));
  // The north side stays plain, because no open photo shows it. Only its tower appears in one.
  const north = side(g, sides.north);
  courses(north); foot(north, 0, L, 0.05); north.flat(BRICK, 0, L, 1.36, 21.65, 0); north.flat(BRICK, 0, L, 22.7, 25.75, 0);
  const [T0, T1, LINK, FAR] = TOWER, block = (mat, u0, u1, v0, v1, h0, h1) => b.block(mat, u0, u1, v0, v1, G + h0, G + h1);
  block("glass #48565a", T0 + 0.3, T1 - 0.3, H, H + LINK, -3, 26.6); block("metal #5d625f", T0 + 0.2, T1 - 0.2, H, H + LINK, 26.6, 26.8);
  for (let i = 0; i < 8; i++) block("metal #5d625f", T0 + 0.2, T1 - 0.2, H, H + LINK, 2.7 + i * 3.12, 3 + i * 3.12);
  block(BRICK, T0, T1, H + LINK, FAR, -3, 28); block("concrete #bcb29d", T0 - 0.05, T1 + 0.05, H + LINK, FAR + 0.05, 28, 28.2);
  // The roof lies below its edge, with two skylights and a few pipes.
  const e = H - 0.45, ring = [[-e, -e], [e, -e], [e, e], [-e, e]];
  b.fan("concrete #988a77", ring.map((q) => b.p(...q, G + 27.05)));
  ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; g.quad("concrete #b9a68c", b.p(...q, G + 27), b.p(...p, G + 27), b.p(...p, G + 28.1), b.p(...q, G + 28.1)); });
  for (const v of [13.2, 11.2]) block("glass #8fa3ab", -13.6, -11, v - 0.5, v + 0.5, 27, 27.7);
  block("metal #7a6f63", -10.4, -10.1, 10, 10.3, 27, 29.1); block("metal #8d8a83", 1, 1.9, 12.6, 13.5, 27, 28.2); block("metal #a49a8a", 9.8, 11, 3, 4, 27, 27.6);
  return g;
  /** The stone porch with its double posts, its name and its steps. */
  function porch(s, x, half) {
    const wide = 2.9, out = 0.75, dark = "paint #1f2523";
    // The way in: brick sides and a dark door at the back.
    s.block(BRICK, x - half, x - 1.35, 1.36, 4.4, -2.4, IN); s.block(BRICK, x + 1.35, x + half, 1.36, 4.4, -2.4, IN); s.flat(dark, x - 1.4, x + 1.4, 1.36, 4.4, -2.4); s.sash(s.arch(x, 1.2, 1.36, 3.9, 3.9), -2.38, 3.9, { bars: 1, rows: 1 });
    s.block("concrete #a1967f", x - 1.4, x + 1.4, 1.2, 1.36, -2.4, 0.1); s.block(BRICK, x - half, x + half, 4.2, 5.62, -2.4, IN);
    for (const w of [-1, 1]) {
      const post = (a, c, m, h0, h1, d) => s.block(m, Math.min(x + w * a, x + w * c), Math.max(x + w * a, x + w * c), h0, h1, -0.4, d);
      post(1.35, wide, "concrete #a1967f", -3, 1.2, out + 0.1); post(1.3, wide + 0.05, STONE, 1.2, 1.4, out + 0.15);
      for (const [a, c] of [[1.42, 2.02], [2.16, 2.78]]) { post(a, c, STONE, 1.4, 4.02, out - 0.05); post(a - 0.06, c + 0.06, STONE, 1.4, 1.62, out); post(a - 0.06, c + 0.06, STONE, 4.02, 4.2, out); }
      post(1.36, 2.8, "stone #b3ad9f", 1.4, 4.2, 0.05);
      // Black handrails follow the steps up.
      const r = x + w * 1.25; s.line(dark, [r, 1, out + 1.6], [r, 2.3, -0.1], 0.06); s.line(dark, [r, 0.55, out + 1.6], [r, 1.85, -0.1], 0.04); for (const t of [0, 0.5, 1]) s.line(dark, [r, 1.3 * t, out + 1.6 - 2.45 * t], [r, 1 + 1.3 * t, out + 1.6 - 2.45 * t], 0.05);
    }
    s.block(STONE, x - wide, x + wide, 4.2, 4.45, -0.4, out); s.block(STONE, x - wide + 0.05, x + wide - 0.05, 4.45, 5.4, -0.4, out - 0.05); s.block(STONE, x - wide - 0.1, x + wide + 0.1, 5.4, 5.55, -0.4, out + 0.1); s.block(STONE, x - wide - 0.18, x + wide + 0.18, 5.55, 5.72, -0.4, out + 0.18);
    for (let i = 0; i < 7; i++) s.block("concrete #a79d8a", x - 1.35, x + 1.35, -0.6, 1.36 - (i * 1.36) / 7, 0.1 + i * 0.3 - 0.3, 0.1 + i * 0.3);
    for (const [words, h, size] of [["DALLAS COUNTY", 5, 0.27], ["ADMINISTRATION BUILDING", 4.6, 0.27]]) {
      const w = size * 0.5, step = w * 1.45; let at = x - ((words.length - 1) * step + w) / 2;
      for (const c of words) { if (c !== " ") for (const q of STROKES[c].split(" ")) { const [a, y, z, k] = [...q].map(Number); s.line("stone #57524a", [at + (a * w) / 2, h + (y * size) / 4, out - 0.04], [at + (z * w) / 2, h + (k * size) / 4, out - 0.04], 0.05); } at += step; }
    }
  }
  /** Three columns of windows in shallow panels, and two pale drainpipes. */
  function westSide(s) {
    courses(s); foot(s, 0, L, 0.05); s.block(BRICK, 0, L, 5.3, 5.62, -0.4, 0);
    const cols = [6.65, 15.2, 24.05], P = -0.12; let from = 0;
    for (const [k, x] of cols.entries()) {
      const x0 = x - 1.55, x1 = x + 1.55;
      s.flat(BRICK, from, x0, 1.36, 21.65, 0); s.flat(BRICK, from, x0, 22.7, 25.75, 0); from = x1;
      if (k === 1) { window(s, x, 1.05, [1.95, 4.2, 4.5], x0, x1, 1.36, 5.3, 0, -0.35, { bars: 1, rows: 2 }); } else s.flat(BRICK, x0, x1, 1.36, 5.3, 0);
      for (const [a, w] of [[x0, 1], [x1, -1]]) s.block(BRICK, a - 0.001 * w, a, 5.9, 21.3, P, 0);
      [...floors, [18.52, 20.1, 20.4]].forEach((f, i) => window(s, x, 1.05, f, x0, x1, i ? f[0] - 0.6 : 5.9, i < 4 ? [...floors, [18.52]][i + 1][0] - 0.6 : 21.3, P, -0.4));
      s.block(BRICK, x0, x1, 21.3, 21.65, P, 0);
      window(s, x, 0.95, [22.7, 25, 25.2], x0, x1, 22.7, 25.75, 0, -0.35, { bare: true, bars: 1, rows: 2 });
      for (const a of [x - 1.35, x + 1.35]) { s.block(BRICK, a - 0.18, a + 0.18, 22.7, 25.3, 0, 0.14); s.block("stone #a9805b", a - 0.24, a + 0.24, 25.3, 25.75, 0, 0.2); }
    }
    s.flat(BRICK, from, L, 1.36, 21.65, 0); s.flat(BRICK, from, L, 22.7, 25.75, 0);
    for (const x of [8.65, 21.75]) { for (const [h0, h1, d] of [[0.5, 21.9, 0.12], [21.9, 22.9, 0.5], [22.9, 26.6, 0.24]]) s.line("paint #dcc6ae", [x, h0, d], [x, h1, d], 0.18); s.block("paint #dcc6ae", x - 0.2, x + 0.2, 26.5, 26.85, 0, 0.35); }
  }
}

const MODELS = {
  "reunion-tower": { name: "Reunion Tower", building: "w1428779225", at: [32.775344, -96.808944], draw: reunionTower, notes: "The ball, its round floors and roofs are measured from the 2018 USGS laser scan. The scan shows only the tops, so the shafts stand where OpenStreetMap has them, and the floors' undersides, the struts' thickness and all colors are estimated. The ball has 256 lights here, and 259 as published." },
  "dallas-city-hall": { name: "Dallas City Hall", building: "w27129838", at: [32.77626, -96.79695], draw: cityHall, notes: "The outline, the roofs and the three stair towers are measured from the 2018 USGS laser scan. The front leans by the published 34 degrees. The window rows, the balcony and the colors are estimated from an openly licensed photo, and the back is simplified." },
  "fountain-place": { name: "Fountain Place", building: "w73213058", at: [32.78479, -96.802529], draw: fountainPlace, notes: "Every slope and edge is measured from the 2018 USGS laser scan. The open foot with its two corners follows OpenStreetMap, and the lobby and the colors are estimated." },
  "texas-school-book-depository": { name: "Texas School Book Depository", building: "w727595366", replaces: ["w727595367"], at: [32.779746, -96.808413], draw: bookDepository, notes: "The outline, the heights of the roof and its edge, and the elevator tower are measured from the 2018 USGS laser scan, which puts the building about 4 meters southeast of its outline on the map. Floors, windows, arches, piers and colors on the south, east and west sides are measured or estimated from openly licensed photos. No such photo shows the north side, so it is left plain. Photo that shows them: https://commons.wikimedia.org/wiki/File:Dallas_July_2015_09_(Texas_School_Book_Depository).jpg (Michael Barera, CC BY-SA 4.0)." },
};

/** A model and its spot, standing on the ground of the finished map. */
export function drawn(id, groundAt) {
  const o = MODELS[id]; if (!o) throw new Error(`${id} isn't one of ${Object.keys(MODELS).join(", ")}.`);
  const at = o.at.map((v) => Math.round(v * 1e6) / 1e6);
  return { ...o, at, shape: o.draw(groundAt(at)) };
}

const [folder, ...names] = process.argv.slice(2);
function groundOf(f) {
  const { center } = JSON.parse(readFileSync(join(f, "place.json"), "utf8")), ground = groundFrom(JSON.parse(readFileSync(join(f, "scene.json"), "utf8")).hills), { to } = project(center);
  return ([lat, lon]) => ground(to({ lat, lon }));
}
if (folder === "--save") writeFileSync(names[1], glb(drawn(names[0], groundOf("places/us/dallas")).shape));
else if (folder) {
  const out = mkdtempSync(join(tmpdir(), "dallas-"));
  try {
    for (const id of names.length ? names : Object.keys(MODELS)) {
      const { name, building, replaces, at, shape: g, notes } = drawn(id, groundOf(folder)), file = join(out, `${id}.glb`);
      writeFileSync(file, glb(g));
      await addLandmark(folder, file, { id, name, building, replaces, at, by: "ttaegel", source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3D Elevation Program", notes: `Drawn in code by site/scripts/art/dallas.mjs. ${notes}` }, console.log);
    }
  } finally { rmSync(out, { recursive: true }); }
}
