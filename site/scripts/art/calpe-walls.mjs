// The old town wall of Calpe with its arch, and the Torreó de la Peça: the round tower on the corner, with the stone house that holds a museum beside it.
// The lines are OpenStreetMap's (ways 490572489 and 371611014). The wall, its arch and the house are read by eye from https://commons.wikimedia.org/wiki/File:Muralles_de_Calp,_arc.JPG.
// That the tower has a cone for a foot and a cylinder of stone and mortar above it comes from https://macma.org/tourism/heritage/torreo-de-la-peca, and its band and flat top from the town's photos at https://calpe.es/en/discover-calpe/torreo-de-la-peca. All heights are estimated.
// Run with: node --experimental-strip-types site/scripts/art/calpe-walls.mjs. Run it again after the map's ground changes.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, cos, hypot, max, min, sin } = Math, folder = new URL("../../../places/es/calpe/", import.meta.url).pathname;
const read = (f) => JSON.parse(readFileSync(folder + f, "utf8")), { center } = read("place.json"), { hills } = read("scene.json"), { to } = project(center), land = groundFrom(hills);
const KX = 87080, KY = 111010, STONE = "cliff #b39a7a", CAP = "stone #a8916f", EDGE = "stone #c2ab88", PLASTER = "paint #d9b78c", GLASS = "glass #2b3440", DARK = "plain #2c2622", IRON = "metal #3b3835", WOOD = "paint #6b3a20", ROOF = "stone #b9aa97";
/** Spots are meters east and north of the footpath under the arch. */
const AT = [38.644945, 0.044803], HERE = to({ lat: AT[0], lon: AT[1] }).map((q) => q / 2), base = land(HERE.map((q) => q * 2)), ground = ([x, y]) => land([(HERE[0] + x) * 2, (HERE[1] + y) * 2]) - base;
const SHIFT = [0.3, 38.3], P = (x, y) => [x - SHIFT[0], y - SHIFT[1]], degrees = ([x, y]) => [AT[0] + y / KY, AT[1] + x / KX].map((q) => Math.round(q * 1e6) / 1e6);

const tools = (s) => {
  const v = ([x, y], z) => [x, z, -y], left = (r) => (r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) < 0 ? [...r].reverse() : r);
  const top = (m, ring, z) => { const r = left(ring); for (const t of ShapeUtils.triangulateShape(r.map((q) => new Vector2(...q)), [])) s.tri(m, ...left(t.map((i) => r[i])).map((q) => v(q, z))); };
  const walls = (m, ring, low, high) => { const a = typeof low === "function" ? low : () => low, r = left(ring); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.quad(m, v(p, a(p)), v(q, a(q)), v(q, high), v(p, high)); }); };
  /** A wall seen from outside: `u` meters from its left end, and `d` meters out. */
  const face = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], spot = (u, d = 0) => [a[0] + t[0] * u + t[1] * d, a[1] + t[1] * u - t[0] * d]; return { l, spot, at: (u, z, d = 0) => v(spot(u, d), z) }; };
  const slab = (m, f, u0, u1, z0, z1, d0, d1) => { const r = [f.spot(u0, d1), f.spot(u1, d1), f.spot(u1, d0), f.spot(u0, d0)]; walls(m, r, z0, z1); top(m, r, z1); };
  return { v, left, top, walls, face, slab };
};
const deep = (q) => ground(q) - 0.8;

/** Rubble: uneven stones of a few colors in rows, a little in front of the mortar. `at(u, z)` gives a spot on the wall, and `free` says where a stone may lie. */
const RUBBLE = ["stone #c4ab84", "stone #b09672", "stone #cdb996", "stone #a58f73", "stone #b7a68c"];
let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, vary = (a) => (chance() - 0.5) * a;
const rubble = (s, long, low, high, at, free = () => true) => {
  for (let z = low; z < high - 0.15;) {
    const h = min(0.28 + chance() * 0.18, high - z);
    for (let u = chance() * 0.2; u < long - 0.15;) {
      const w = min(0.3 + chance() * 0.4, long - u), a = u + 0.025, b = u + w - 0.025, c = z + 0.025, d = z + h - 0.025, cut = min(w, h) * 0.22, k = () => cut * (0.5 + chance());
      if ([a, b].every((x) => [c, d].every((y) => free(x, y)))) {
        const q = [[a + k(), c], [b - k(), c], [b, c + k()], [b, d - k()], [b - k(), d], [a + k(), d], [a, d - k()], [a, c + k()]].map(([x, y]) => at(x, y + vary(0.02))), m = RUBBLE[Math.floor(chance() * RUBBLE.length)];
        for (let i = 1; i < 7; i++) s.tri(m, q[0], q[i], q[i + 1]);
      }
      u += w;
    }
    z += h;
  }
};

// ---------------------------------------------------------------- the wall with its arch
/** From the church to the tower, seen from outside the town, where the tower is on the left. */
const EAST = P(5.6, 34.4), WEST = P(-3.9, 42.1), THICK = 1.1, out = tools(shape()).face(EAST, WEST), MID = 5.2, HALF = 1.9, SPRING = 4.1;
const foot = min(...[-1, 0, 1].map((k) => ground(out.spot(MID + k)))), LOW = foot - 1.6;
/** `near` adds the uneven stones, which people only see up close. */
const drawWall = (near) => {
  const wall = shape();
  /** The top is worn, so it goes up and down a little. */
  const worn = (u) => foot + 7.1 + 0.09 * sin(u * 0.9) + 0.05 * sin(u * 2.3 + 1);
  const bend = Array.from({ length: 17 }, (_, i) => MID - HALF * cos((i / 16) * PI)), marks = [...new Set([0, 0.6, 1.2, 1.8, 2.4, 2.9, ...bend, 7.6, 8.2, 8.8, 9.4, 10, 10.6, 11.2, out.l].filter((u) => u <= out.l))].sort((a, b) => a - b);
  const D = THICK / 2, inside = (u) => u > MID - HALF - 1e-6 && u < MID + HALF + 1e-6;
  for (let i = 0; i + 1 < marks.length; i++) {
    const a = marks[i], b = marks[i + 1], hole = inside(a) && inside(b), za = hole ? foot + SPRING + Math.sqrt(max(0, HALF ** 2 - (a - MID) ** 2)) : LOW, zb = hole ? foot + SPRING + Math.sqrt(max(0, HALF ** 2 - (b - MID) ** 2)) : LOW;
    wall.quad(STONE, out.at(a, za, D), out.at(b, zb, D), out.at(b, worn(b), D), out.at(a, worn(a), D));
    wall.quad(STONE, out.at(b, zb, -D), out.at(a, za, -D), out.at(a, worn(a), -D), out.at(b, worn(b), -D));
    wall.quad(CAP, out.at(a, worn(a), D), out.at(b, worn(b), D), out.at(b, worn(b), -D), out.at(a, worn(a), -D));
    // The underside of the arch.
    if (hole) wall.quad(EDGE, out.at(a, za, -D), out.at(b, zb, -D), out.at(b, zb, D), out.at(a, za, D));
  }
  // The sides of the opening and the ends of the wall.
  for (const [u, dir, m] of [[MID - HALF, 1, EDGE], [MID + HALF, -1, EDGE], [0, -1, STONE], [out.l, 1, STONE]]) { const h = m === EDGE ? foot + SPRING : worn(u), q = [out.at(u, LOW, D), out.at(u, LOW, -D), out.at(u, h, -D), out.at(u, h, D)]; wall.quad(m, ...(dir > 0 ? q : q.reverse())); }
  const clear = (u, z) => { const w = Math.abs(u - MID); return z < worn(u) - 0.03 && !(w < HALF + 0.58 && (z < foot + SPRING || hypot(w, z - foot - SPRING) < HALF + 0.54)); };
  if (near) rubble(wall, out.l, foot - 1, foot + 7.25, (u, z) => out.at(u, z, D + 0.06), clear);
  if (near) rubble(wall, out.l, foot - 1, foot + 7.25, (u, z) => out.at(out.l - u, z, -D - 0.06), (u, z) => clear(out.l - u, z));
  // Larger stones around the opening, on both sides of the wall.
  for (const side of [1, -1]) {
    const d = side * (D + 0.07), lay = (...q) => wall.quad(EDGE, ...(side > 0 ? q : q.reverse()));
    for (let k = 0; k < 9; k++) for (const e of [-1, 1]) { const w = k % 2 ? 0.34 : 0.55, a = e < 0 ? MID - HALF - w : MID + HALF, b = a + w, z0 = foot - 0.2 + k * 0.48, z1 = min(z0 + 0.44, foot + SPRING); lay(out.at(a, z0, d), out.at(b, z0, d), out.at(b, z1, d), out.at(a, z1, d)); }
    for (let k = 0; k < 17; k++) { const a = ((k + 0.06) / 17) * PI, b = ((k + 0.94) / 17) * PI, r = HALF + (k % 2 ? 0.4 : 0.5), at = (t, q) => out.at(MID + q * cos(t), foot + SPRING + q * sin(t), d); lay(at(a, HALF), at(a, r), at(b, r), at(b, HALF)); }
  }
  return wall;
};

// ---------------------------------------------------------------- the round tower and the house beside it
const drawTower = (near) => {
  const tower = shape(), T = tools(tower);
  const C = P(7.1, 33.3), R = 2.35, g = min(...Array.from({ length: 8 }, (_, i) => ground([C[0] + R * cos((i / 4) * PI), C[1] + R * sin((i / 4) * PI)]))), up = foot + 7.9, ring = (r, z, n = 32) => Array.from({ length: n }, (_, i) => [C[0] + r * cos((i / n) * 2 * PI), z, -(C[1] + r * sin((i / n) * 2 * PI))]);
  // A cone for a foot, a thin rounded band, and the cylinder above it with a low parapet.
  const band = g + (up - g) * 0.45;
  tower.skin(STONE, [ring(R + 0.75, g - 0.8), ring(R + 0.65, g), ring(R, band)], { cap: false });
  tower.skin(EDGE, [ring(R, band), ring(R + 0.12, band + 0.05), ring(R + 0.12, band + 0.2), ring(R, band + 0.25)], { cap: false });
  tower.skin(STONE, [ring(R, band + 0.25), ring(R, up)], { cap: false });
  tower.skin(CAP, [ring(R, up), ring(R - 0.45, up)], { cap: false }); tower.skin(STONE, [ring(R - 0.45, up), ring(R - 0.45, up - 0.8)], { cap: false }); tower.skin(ROOF, [ring(R - 0.45, up - 0.8), ring(0.02, up - 0.79)]);

  const wide = (z) => (z < g ? R + 0.65 : z < band ? R + 0.65 * (1 - (z - g) / (band - g)) : R) + 0.07, round = 2 * PI * R;
  if (near) rubble(tower, round, g - 0.3, up - 0.05, (u, z) => { const a = u / R; return [C[0] + wide(z) * cos(a), z, -(C[1] + wide(z) * sin(a))]; }, (u, z) => z < band - 0.02 || z > band + 0.24);
  // The two old cannons on wooden carriages in front of it, as in the photos at https://calpe.es/en/discover-calpe/torreo-de-la-peca.
  for (const [u, d, turn] of [[2.3, 2.3, -0.15], [-0.9, 4.3, 0.2]]) {
    const o = out.spot(u, d), n = out.spot(u, d + 1).map((q, i) => q - o[i]), t = [n[0] * cos(turn) - n[1] * sin(turn), n[0] * sin(turn) + n[1] * cos(turn)], side = [t[1], -t[0]], z = ground(o), p = (a, b, h) => T.v([o[0] + t[0] * a + side[0] * b, o[1] + t[1] * a + side[1] * b], z + h);
    const hoop = (a, r) => Array.from({ length: 12 }, (_, i) => { const q = (i / 12) * 2 * PI; return p(a - 0.17 * r * sin(q), r * cos(q), 0.82 + a * 0.17 + r * sin(q)); });
    tower.skin(IRON, [hoop(-0.98, 0.02), hoop(-0.95, 0.07), hoop(-0.86, 0.09), hoop(-0.82, 0.19), hoop(0.1, 0.165), hoop(0.12, 0.185), hoop(0.18, 0.185), hoop(0.2, 0.155), hoop(1.2, 0.115), hoop(1.26, 0.16), hoop(1.36, 0.16)]); tower.skin(DARK, [hoop(1.36, 0.07), hoop(1.365, 0.005)]);
    const box = (a0, a1, b0, b1, h0, h1) => { const r = [[a0, b0], [a0, b1], [a1, b1], [a1, b0]].map(([a, b]) => [o[0] + t[0] * a + side[0] * b, o[1] + t[1] * a + side[1] * b]); T.walls(WOOD, r, z + h0, z + h1); T.top(WOOD, r, z + h1); };
    for (const b of [-0.3, 0.2]) { box(-0.8, 0.45, b, b + 0.1, 0.18, 0.5); box(-0.35, 0.45, b, b + 0.1, 0.5, 0.82); } box(-0.8, 0.45, -0.2, 0.2, 0.18, 0.3);
    for (const a of [-0.6, 0.25]) for (const b of [-0.4, 0.4]) { const disk = (k, r) => Array.from({ length: 10 }, (_, i) => p(a + r * cos((i / 10) * 2 * PI), k, 0.2 + r * sin((i / 10) * 2 * PI))); tower.skin(WOOD, [disk(b + 0.05, 0.2), disk(b - 0.05, 0.2)]); tower.skin(WOOD, [disk(b + 0.05, 0.2), disk(b + 0.055, 0.01)]); }
  }

  // The house: rubble stone toward the square, with two tall arched windows upstairs, and a plaster edge under the roof.
  const N = P(3.9, 35.5), E = P(6.5, 31), S = P(4, 25.3), A = P(0.4, 27.2), B = P(-1.2, 27.9), house = [N, P(5.4, 34.8), E, S, A, B], high = foot + 6.1;
  T.walls(STONE, house, deep, high - 0.7); T.walls(PLASTER, house, high - 0.7, high); T.top(ROOF, house, high - 0.3);
  const f = T.face(N, B), z0 = ground(f.spot(f.l / 2, 1));
  if (near) rubble(tower, f.l, z0 - 0.5, high - 0.7, (u, z) => f.at(u, z, 0.06), (u, z) => { const h = z - z0; return ![[2.3, 0.65, 2.8, 5.1], [4.6, 0.65, 2.8, 5.1], [1.1, 0.55, 0.9, 2.3], [3.4, 0.7, -1, 2.5], [6.2, 0.55, 0.9, 2.3]].some(([c, w, a, b]) => Math.abs(u - c) < w && h > a && h < b); });
  for (const u of [2.3, 4.6]) {
    const w = 0.42, bow = (m, q, d, lift) => { const c = f.at(u, z0 + 4.4, d), p = [[-q, 3.0 - lift], [q, 3.0 - lift], ...Array.from({ length: 9 }, (_, i) => [q * cos((i / 8) * PI), 4.4 + q * sin((i / 8) * PI)])]; p.forEach(([a, h], i) => { const [b, k] = p[(i + 1) % p.length]; tower.tri(m, c, f.at(u + a, z0 + h, d), f.at(u + b, z0 + k, d)); }); };
    bow(EDGE, w + 0.18, 0.04, 0.15); bow(GLASS, w, 0.07, 0); for (const k of [-0.2, 0, 0.2]) T.slab(IRON, f, u + k - 0.012, u + k + 0.012, z0 + 3, z0 + 4.75, 0.1, 0.13);
  }
  for (const [u, w, lo, hi, m] of [[1.1, 0.4, 1, 2.1, GLASS], [3.4, 0.55, 0, 2.3, WOOD], [6.2, 0.4, 1, 2.1, GLASS]]) { T.slab(EDGE, f, u - w - 0.12, u + w + 0.12, z0 + lo - 0.05, z0 + hi + 0.14, 0, 0.04); T.slab(m, f, u - w, u + w, z0 + lo, z0 + hi, 0.04, 0.07); }
  return tower;
};

const dir = mkdtempSync(join(tmpdir(), "walls-")), source = "https://github.com/journeysbyjoke/opencities/blob/main/site/scripts/art/calpe-walls.mjs";
const add = (draw, o) => { const file = join(dir, `${o.id}.glb`), plain = join(dir, `${o.id}-plain.glb`); writeFileSync(file, glb(draw(true))); writeFileSync(plain, glb(draw(false))); return addLandmark(folder, file, { plain, by: "journeysbyjoke", at: AT, source, license: "MIT", ...o }, console.log); };
await add(drawWall, {
  id: "muralla-de-calp", building: "w490572489", name: "Muralla de Calp", gates: [{ width: 3.4, height: 5.2, ends: [degrees(out.spot(MID, 1.6)), degrees(out.spot(MID, -1.6))] }],
  notes: "Drawn for OpenCities. The line is OpenStreetMap's. The stone wall and its round arch follow an openly licensed photo, https://commons.wikimedia.org/wiki/File:Muralles_de_Calp,_arc.JPG. The heights, the thickness and the size of the arch are estimated from that photo.",
});
await add(drawTower, {
  id: "torreo-de-la-peca", building: "w371611014", name: "Torreó de la Peça",
  notes: "Drawn for OpenCities. The outline is OpenStreetMap's. The cone at the foot and the stone cylinder above it follow https://macma.org/tourism/heritage/torreo-de-la-peca, and the band, the flat top and the two cannons follow the town's page, https://calpe.es/en/discover-calpe/torreo-de-la-peca. The house beside it follows https://commons.wikimedia.org/wiki/File:Muralles_de_Calp,_arc.JPG. All heights, the size of the cannons and where they stand are estimated.",
});
rmSync(dir, { recursive: true });
