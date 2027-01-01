// Mission Dolores in San Francisco: the adobe mission of 1791 and the basilica beside it.
// Every wall, roof, tower and height comes from the points of the 2023 USGS 3DEP laser scan. Windows, carving, tiles and colors were read by eye from openly licensed photos on Wikimedia Commons, listed in places/us/san-francisco/SOURCES.md.
// In meters: x toward Dolores Street in the east, n toward 16th Street in the north, and heights above the floor of the basilica's terrace, 24.7 m above the sea. The block stands 4.25 degrees off the compass.
//   node site/scripts/art/san-francisco-mission-dolores.mjs places/us/san-francisco GITHUB_USERNAME
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { facades, putModel } from "./facades.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";

const [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the San Francisco folder and a GitHub username.");
const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
if (place.id !== "us/san-francisco") throw new Error("Only for San Francisco.");

const SPOT = [-170, -4078], TURN = 4.25, SEA = 24.7, LOW = -4, { PI, cos, sin, hypot, max, abs } = Math;
const wall = "plaster #ebe0ca", trim = "plaster #f1e8d6", carved = "plaster #ede2cb", pale = "plaster #f3ead6", shade = "plaster #d3c6ad", deck = "plaster #b7b1a5", clay = "tile #9c5740", brown = "tile #6b4a3a", lime = "plaster #f5f3ee", wood = "paint #3d2b22", door = "paint #55301f", dark = "paint #2b2724", iron = "metal #3a3d3c", copper = "metal #4f6f63", gold = "gold #d9a93a", stairs = "concrete #bdb3a4", brick = "brick #8a4a3a", leaded = "glass #4d6076", bell = "metal #6b5b40";
const p = project(place.center), { lat, lon } = p.from(SPOT.map((v) => v * 2)), foot = groundFrom(scene.hills)(SPOT.map((v) => v * 2));

// A quarter of a tower's dome: green glazed tiles with a gold medallion.
const glazed = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#86b4a2"/>${Array.from({ length: 16 }, (_, j) => Array.from({ length: 16 }, (_, i) => `<path d="M${i * 16 + (j % 2) * 8} ${j * 16}h16v10a8 8 0 0 1-16 0z" fill="${["#8ab8a6", "#76a695", "#9ac5b3", "#80b09e"][(i * 7 + j * 5 + ((i * j) % 3)) % 4]}"/>`).join("")).join("")}<rect y="236" width="256" height="20" fill="#d8c27c"/>${Array.from({ length: 8 }, (_, i) => `<circle cx="${i * 32 + 16}" cy="246" r="6" fill="#4d8c79"/>`).join("")}<circle cx="128" cy="150" r="52" fill="none" stroke="#d9c178" stroke-width="7"/><circle cx="128" cy="150" r="36" fill="#d9c178"/><circle cx="128" cy="150" r="25" fill="#6fae98"/><path d="M128 124l8 18 18 8-18 8-8 18-8-18-18-8 18-8z" fill="#efe2b0"/></svg>`)).png().toBuffer();

function draw(plain) {
  const k = masonry(), s = k.s, w = facades(k, plain, { wall, trim, deck, frame: "paint #5b5a55", glass: leaded, low: LOW }), { from, shift, hole } = w, tiles3 = k.addPicture(glazed, "tile #86b4a2", false);
  const at = ([x, n], y) => [x, y, -n], spot = (f, u, d = 0) => { const [x, , z] = f.at(u, 0, d); return [x, -z]; };
  const arched = { arch: true, cols: 4, rows: 7, deep: 0.35, bar: 0.05 }, open = { fill: (f, h, e) => plain && (k.pane(dark, f, h.u0, h.u1, h.y0, h.y1 - (h.u1 - h.u0) / 2, e), w.fan(dark, f, (h.u0 + h.u1) / 2, h.y1 - (h.u1 - h.u0) / 2, (h.u1 - h.u0) / 2, e)), arch: true };
  /** A twisted column between its base and capital. */
  function twist(m, x, n, y0, y1, r) {
    w.column(m, x, n, y0, y0 + r * 1.3, r * 0.95, 10); k.turned(m, x, n, [[r, y1 - r * 1.5], [r * 1.1, y1 - r], [r * 1.5, y1 - r * 0.25], [r * 1.5, y1]], plain ? 6 : 10);
    if (plain) return void k.turned(m, x, n, [[r, y0 + r], [r, y1 - r]], 6);
    const N = 9, a = y0 + r * 1.1, b = y1 - r * 1.4, rows = max(4, Math.round((b - a) / 0.22)), q = (i, j) => { const y = a + ((b - a) * j) / rows, g = (i / N) * 2 * PI, e = r * (1 + 0.17 * cos(3 * g - y * 5)); return [x + e * cos(g), y, -(n + e * sin(g))]; };
    for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) s.quad(m, q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1));
  }
  /** Scrollwork scattered over a panel, thickest in the middle. */
  const scrolls = (f, u0, u1, y0, y1, d, r = 0.17) => { if (plain) return; const a = max(1, Math.round((u1 - u0) / (r * 2.3))), b = max(1, Math.round((y1 - y0) / (r * 2.3))); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) w.boss((i + j) % 2 ? pale : carved, f, u0 + ((u1 - u0) * (i + 0.5)) / a, y0 + ((y1 - y0) * (j + 0.5)) / b, d, r * ((i + j) % 2 ? 0.8 : 1)); };
  const crossOn = (m, x, n, y, high, wide, thick, along = true) => { const t = thick / 2; s.skin(m, [lift(box(x - t, x + t, n - t, n + t), y), lift(box(x - t, x + t, n - t, n + t), y + high)]); const a = y + high * 0.62, b = along ? box(x - t, x + t, n - wide / 2, n + wide / 2) : box(x - wide / 2, x + wide / 2, n - t, n + t); s.skin(m, [lift(b, a), lift(b, a + thick)], { bottom: true }); k.lid(m, b, a, true); };

  // ---- The body of the basilica: nave, transept and choir under tiled roofs ----
  const M = 11.75, E = 13.6, RIDGE = 16.4, C = -13.25, arc = Array.from({ length: 9 }, (_, i) => { const a = PI / 2 + (i * PI) / 8; return [-27.4 + 6.75 * cos(a), M + 6.75 * sin(a)]; });
  const body = [[22.3, 4.8], [22.3, 18.7], [-2.5, 18.7], [-7, 23.2], [-7, 25.6], [-19.5, 25.6], [-19.5, 23.2], [-24, 18.6], ...arc, [-24, 4.9], [-19.5, 0.3], [-19.5, -2.1], [-7, -2.1], [-7, 0.3], [-2.5, 4.8]];
  const nave = [1.4, 4.75, 8.1, 11.45, 14.6], ends = (f, l) => [hole(f, l / 2, 4.2, 6.2, 12.9, { ...arched, cols: 6, rows: 9, deep: 0.55 })];
  sides(body).forEach((side, i, all) => {
    const f = shift(side, -side.long / 2), l = side.long, holes = i === 0 || i === all.length ? [] : i === 1 ? nave.map((x) => hole(f, 22.3 - x, 1.5, 9.1, 12.2, arched)) : i === all.length - 1 ? nave.map((x) => hole(f, x + 2.5, 1.5, 9.1, 12.2, arched)) : i === 4 || i === all.length - 5 ? ends(f, l) : i >= 8 && i < 16 && i % 2 ? [hole(f, l / 2, 1.5, 9, 12.4, arched)] : l > 5.5 && l < 7 ? [hole(f, l / 2, 1.6, 9, 12.2, arched)] : [];
    k.wall(wall, f, 0, l, LOW, E, 0, holes);
    for (const h of holes) w.band(trim, f, h, 0.2, 0.08);
    // Stone spouts under the eaves
    if (!plain && l > 4) for (let u = l > 20 ? 3.9 : l * 0.12; u < l - 0.3; u += l > 20 ? 3.35 : l * 0.76) { k.block(trim, f, u - 0.14, u + 0.14, 12.6, 12.9, 0, 0.6); k.block(trim, f, u - 0.1, u + 0.1, 12.3, 12.6, 0, 0.3); }
  });
  k.ledge(trim, body, [[0, 13], [0.1, 13.08], [0.1, 13.25], [0.28, 13.4], [0.3, 13.62], [0, 13.64]]); k.lid(deck, body, E);
  {
    const e = 0.1, t = (...q) => w.tiles(clay, ...q);
    t([22.3, E, -(4.8 - e)].map((v, i) => (i === 2 ? -4.7 : v)), [22.3, E, -4.7], [22.3, RIDGE, -M], [22.3, RIDGE, -M]);
    // The two slopes of the nave
    t([-6.2, E, -4.7], [22.3, E, -4.7], [22.3, RIDGE, -M], [-6.2, RIDGE, -M]); t([22.3, E, -18.8], [-6.2, E, -18.8], [-6.2, RIDGE, -M], [22.3, RIDGE, -M]);
    // The transept, whose ridge crosses under the drum
    for (const [n0, n1] of [[-1.6, 6], [17.5, 25.1]]) { t([-6.9, E, -n0], [-6.9, E, -n1], [C, RIDGE, -n1], [C, RIDGE, -n0]); t([-19.6, E, -n1], [-19.6, E, -n0], [C, RIDGE, -n0], [C, RIDGE, -n1]); }
    // The corners between them
    for (const n of [-1, 1]) for (const [a, b, c] of [[[-2.5, 18.75], [-7, 23.2], [-8.1, 16.9]], [[-24, 18.65], [-19.5, 23.2], [-18.4, 16.9]]]) { const q = [[a, E + 0.1], [b, E + 0.1], [c, 15.3]].map(([[x, m], y]) => [x, y, -(n > 0 ? m : 2 * M - m)]), flip = (n > 0) === (a[0] > b[0]); s.tri(clay, ...(flip ? q : [q[1], q[0], q[2]])); }
    // The choir, round at its west end
    t([-27.4, E, -4.9], [-20, E, -4.9], [-20, RIDGE - 0.2, -M], [-27.4, RIDGE - 0.2, -M]); t([-20, E, -18.6], [-27.4, E, -18.6], [-27.4, RIDGE - 0.2, -M], [-20, RIDGE - 0.2, -M]);
    for (let i = 0; i < 8; i++) { const [a, b] = [arc[i], arc[i + 1]].map(([x, n]) => [-27.4 + (x + 27.4) * 1.02, M + (n - M) * 1.02]); w.tiles(clay, at(a, E), at(b, E), [-27.45, RIDGE - 0.2, -M], [-27.4, RIDGE - 0.2, -M], 0.7); }
    if (!plain) for (const [a, b] of [[[22.3, RIDGE, -M], [-6, RIDGE, -M]], [[C, RIDGE, 1.6], [C, RIDGE, -6]], [[C, RIDGE, -17.5], [C, RIDGE, -25.1]], [[-20, RIDGE - 0.2, -M], [-27.4, RIDGE - 0.2, -M]]]) s.bar(clay, a, b, 0.32, 0.26);
  }
  // The round-topped ends of the transept
  for (const [a, b] of [[[-6.7, 25.6], [-19.8, 25.6]], [[-19.8, -2.1], [-6.7, -2.1]]]) {
    const f = from(a, b), L = f.long, top = Array.from({ length: 25 }, (_, i) => { const g = (i / 24) * PI, c = cos(g); return [L / 2 + (L / 2 - 1.1) * c, 14.2 + 3.35 * sin(g) ** 0.85]; }), all = [[0, E - 0.2], [L, E - 0.2], [L, 14.2], ...top, [0, 14.2]];
    k.slab(wall, f, all, -1.15, 0.02);
    if (!plain) for (let i = 0; i + 1 < top.length; i++) { const [u, y] = top[i], [v, z] = top[i + 1]; s.quad(trim, f.at(u, y - 0.4, 0.18), f.at(u, y + 0.06, 0.18), f.at(v, z + 0.06, 0.18), f.at(v, z - 0.4, 0.18)); s.quad(trim, f.at(u, y + 0.06, 0.18), f.at(u, y + 0.06, -1.2), f.at(v, z + 0.06, -1.2), f.at(v, z + 0.06, 0.18)); s.quad(trim, f.at(v, z - 0.4, 0), f.at(u, y - 0.4, 0), f.at(u, y - 0.4, 0.18), f.at(v, z - 0.4, 0.18)); }
    // A shallow arch around the great window
    k.hoop(trim, f, [L / 2, 10.7], [[3.35, 0.02], [3.3, 0.12], [3.1, 0.12], [3.05, 0.02]], 32, 0, 0.5); if (!plain) for (const q of [-1, 1]) k.block(trim, f, L / 2 + q * 3.2 - 0.13, L / 2 + q * 3.2 + 0.13, 6, 10.7, 0, 0.12);
  }

  // ---- The drum and its low tiled dome ----
  {
    const X = -13.2, r = 6.9, N = 16, ring = (e, y) => Array.from({ length: N }, (_, i) => { const a = ((i - 0.5) / N) * 2 * PI; return [X + e * cos(a), y, -(M + e * sin(a))]; }), plan = ring(r, 0).map(([x, , z]) => [x, -z]);
    sides(plan).forEach((side) => {
      const f = shift(side, -side.long / 2), c = side.long / 2;
      k.wall(wall, f, 0, side.long, E, 19, 0, [{ u0: c - 0.62, u1: c + 0.62, y0: 16.7, y1: 17.94, deep: plain ? 0 : 0.4, arch: false, fill: (h, e) => { k.pane(leaded, f, h.u0, h.u1, h.y0, h.y1, e); } }]);
      // The opening is square in the wall. A ring with filled corners makes it round.
      for (let q = 0; q < 4; q++) for (let i = 0; i < 5; i++) { const [a, b] = [i, i + 1].map((t) => ((q + t / 5) * PI) / 2), z = 17.32, o = 0.62, g = (e, a) => f.at(c + e * cos(a), z + e * sin(a), 0.01), corner = f.at(c + o * (q === 0 || q === 3 ? 1 : -1), z + o * (q < 2 ? 1 : -1), 0.01); s.tri(wall, g(o * 0.98, a), corner, g(o * 0.98, b)); }
      if (!plain) { k.hoop(trim, f, [c, 17.32], [[0.86, 0], [0.84, 0.12], [0.64, 0.12], [0.6, -0.1]], 20); for (const u of [0.1, side.long - 0.1]) k.block(trim, f, u - 0.16, u + 0.16, E, 18.5, 0, 0.16); }
    });
    s.skin(clay, [ring(r + 0.75, 15.5), ring(r + 0.02, 16.15)], { cap: false });
    s.skin(trim, [ring(r, 18.4), ring(r + 0.22, 18.55), ring(r + 0.22, 18.8)], { cap: false }); s.skin(copper, [ring(r + 0.2, 18.8), ring(r + 0.62, 18.95), ring(r + 0.66, 19.25), ring(r + 0.4, 19.3)], { cap: false });
    const curve = [[r + 0.5, 19.27], [6.2, 20.1], [4.9, 21.1], [3.3, 22.15], [1.5, 23.15], [0.55, 23.6]], rows = curve.map(([e, y]) => ring(e, y));
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) { const o = (i + 1) % N; w.tiles(clay, rows[j][i], rows[j][o], rows[j + 1][o], rows[j + 1][i], 0.62); if (!plain) s.bar(clay, rows[j][i], rows[j + 1][i], 0.26, 0.2); }
    k.turned(copper, X, M, [[0.8, 23.4], [0.62, 23.8], [0.4, 24.4], [0.5, 24.5], [0.2, 24.7]], 12); k.turned(gold, X, M, [[0.15, 24.6], [0.42, 24.95], [0.42, 25.2], [0.12, 25.5]], 12); crossOn(gold, X, M, 25.4, 2.6, 1.5, 0.3, false);
  }

  // ---- The low aisles and chapels, with carved portals on their long sides ----
  for (const north of [true, false]) {
    const y = (n) => (north ? n : 2 * M - n), plan = (x0, x1, n0, n1) => box(x0, x1, Math.min(y(n0), y(n1)), max(y(n0), y(n1))), out = north ? 2 : 0, at2 = (l, x0, x1) => (x) => (north ? x1 - x : x - x0);
    const aisle = plan(3, 16.4, 18.6, 22.3), chapel = plan(-7, 3, 18.6, 25.45), back = plan(-33, -19.4, 17.6, 25.45), U = at2(0, 3, 16.4), V = at2(0, -7, 3), W = at2(0, -33, -19.4);
    w.block(aisle, 7.9, 7.1, { [out]: (f) => [4.6, 7.9, 11.2, 14.3].map((x) => hole(f, U(x), 1.1, 2.4, 5.2, { ...arched, cols: 2, rows: 5 })) });
    w.block(chapel, 8.5, 7.7, { [out]: (f) => [w.gap(V(-2.5) - 1.6, V(-2.5) + 1.6, 0, 8.2), ...[1.3].map((x) => hole(f, V(x), 0.9, 3.2, 5.4, { ...arched, cols: 2, rows: 4 }))] });
    w.block(back, 7.9, 7.2, { [out]: (f) => [w.gap(W(-25.5) - 1.6, W(-25.5) + 1.6, 0, 7.7), ...[-31.5, -21.2].map((x) => hole(f, W(x), 0.9, 2.4, 5.2, { ...arched, cols: 2, rows: 4 }))], 3: (f, l) => [l * 0.3, l * 0.7].map((c) => hole(f, c, 1, 2.6, 5, { ...arched, cols: 2, rows: 4 })) });
    for (const [plan, c, high] of [[chapel, V(-2.5), 9.4], [back, W(-25.5), 9.2]]) {
      const [a, b] = [plan[out], plan[(out + 1) % 4]], f = shift(from(a, b), c), H = high;
      // A curved gable with three blind arches over the door
      const edge = [[2.55, 7.2], [2.5, 7.75], [2.1, 7.95], [1.75, 8.45], [1.2, 8.75], [0.7, H - 0.05], [0, H + 0.15]], all = [[-2.55, 6.2], [2.55, 6.2], ...edge, ...edge.slice(0, -1).reverse().map(([u, z]) => [-u, z])];
      k.wall(wall, f, -1.7, 1.7, -0.6, 6.25, 0.12, [hole(f, 0, 1.9, -0.55, 4.1, { arch: true, deep: 0.7, keep: true, fill: (g, h, e) => { k.pane(door, g, h.u0, h.u1, h.y0, h.y1 - 0.95, e); w.fan(door, g, 0, h.y1 - 0.95, 0.95, e); if (!plain) { k.block(dark, g, -0.03, 0.03, h.y0, h.y1, e, e + 0.05); w.fan("glass #3c4148", g, 0, 3.15, 0.7, e + 0.03); } } })]);
      for (const q of [-1, 1]) { const u = q * 1.7; s.quad(wall, f.at(u, -0.6, q > 0 ? 0.12 : -0.4), f.at(u, -0.6, q > 0 ? -0.4 : 0.12), f.at(u, 6.25, q > 0 ? -0.4 : 0.12), f.at(u, 6.25, q > 0 ? 0.12 : -0.4)); }
      k.slab(wall, f, all, -0.9, 0.16);
      if (plain) continue;
      for (const [u, r, y0, y1] of [[0, 0.42, 6.5, 8.6], [-1.15, 0.36, 6.4, 7.8], [1.15, 0.36, 6.4, 7.8]]) { k.pane(shade, f, u - r, u + r, y0, y1 - r, 0.17); w.fan(shade, f, u, y1 - r, r, 0.17); w.band(trim, f, { u0: u - r, u1: u + r, y0, y1, arch: true }, 0.12, 0.1, 0.16); }
      for (const u of [-0.58, 0.58]) twist(carved, ...spot(f, u, 0.3), 6.3, 8, 0.12);
      k.hoop(carved, f, [0, 3.15], [[1.5, 0.12], [1.45, 0.34], [1.15, 0.34], [1, 0.12]], 24, 0, 0.5); for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * PI; w.boss(pale, f, 1.3 * cos(a), 3.15 + 1.3 * sin(a), 0.34, 0.14); }
      for (const q of [-1.65, 1.65]) { w.estipite(carved, f, q, -0.4, 5.4, 0.62, 0.36, 0.1); w.urn(pale, ...spot(f, q, 0.3), 5.5, 0.9, 0.24); } k.mould(trim, f, -2.1, 2.1, [[0.12, 5.35], [0.5, 5.45], [0.5, 5.6], [0.16, 5.7]]); scrolls(f, -1.2, 1.2, 4.75, 5.3, 0.12, 0.16); w.boss(pale, f, 0, 5.95, 0.16, 0.36);
    }
  }
  w.block(box(-33, -22.2, -7.9, -1.8), 5.9, 5.4, { 0: (f) => [2.5, 5.4, 8.3].map((c) => hole(f, c, 1, 1.6, 3.8)), 1: (f, l) => [hole(f, l / 2, 1, 1.6, 3.8)] });
  w.block(box(-36, -32.5, 9.4, 14.1), 7.4, 7, {});

  // ---- The towers ----
  /** One open story of a tower: four arches between carved piers. */
  function story(X, N, r, y0, y1, { wide, sill, top, cut = 0.5, rail = true, urns = 0.9 }) {
    const plan = [[r - cut, -r], [r, -r + cut], [r, r - cut], [r - cut, r], [-r + cut, r], [-r, r - cut], [-r, -r + cut], [-r + cut, -r]].map(([x, n]) => [X + x, N + n]).slice(), t = 0.42;
    sides(plan).forEach((side, i) => {
      const f = shift(side, -side.long / 2), l = side.long, c = l / 2;
      if (i % 2 === 0) { k.wall(carved, f, 0, l, y0, y1, 0); w.estipite(carved, f, c, y0 + 0.2, y1 - 0.35, cut * 0.95, 0.24); return; }
      const h = hole(f, c, wide, sill, top, { ...open, deep: t }); k.wall(carved, f, 0, l, y0, y1, 0, [h]); w.band(pale, f, h, 0.18, 0.12);
      if (!plain) {
        const g = from(...[[c + wide / 2 + 0.2, -t], [c - wide / 2 - 0.2, -t]].map(([u, d]) => spot(f, u, d))); k.wall(shade, g, 0, g.long, y0, y1 - 0.1, 0, [{ ...hole(g, g.long / 2, wide, sill, top, open), deep: 0, bare: true }]);
        for (const q of [-1, 1]) { const u = c + q * (wide / 2 + (l - wide) / 4 + 0.08); w.estipite(carved, f, u, y0 + 0.15, (y0 + y1) / 2 + 0.2, 0.44, 0.3); w.estipite(carved, f, u, (y0 + y1) / 2 + 0.2, y1 - 0.4, 0.44, 0.3); }
        w.carve(pale, f, c, 0, [[top - 0.12, 0.3, 0.16], [top + 0.25, 0.5, 0.3], [top + 0.5, 0.36, 0.2]]); scrolls(f, c - wide / 2, c + wide / 2, top + 0.45, y1 - 0.35, 0, 0.16); scrolls(f, c - wide / 2, c + wide / 2, y0 + 0.2, sill - 0.15, 0, 0.17);
        if (rail) { k.block(iron, f, c - wide / 2, c + wide / 2, sill + 0.95, sill + 1.02, -0.2, -0.14); for (let j = 0; j <= 7; j++) k.block(iron, f, c - wide / 2 + (wide * j) / 7 - 0.02, c - wide / 2 + (wide * j) / 7 + 0.02, sill, sill + 0.95, -0.19, -0.15); }
      }
    });
    k.ledge(trim, plan, [[0, y0], [0.22, y0 + 0.06], [0.22, y0 + 0.2], [0, y0 + 0.3]]); k.ledge(trim, plan, [[0, y1 - 0.5], [0.12, y1 - 0.42], [0.36, y1 - 0.2], [0.4, y1 - 0.02], [0, y1 + 0.02]]); k.lid(trim, plan, y1); if (!plain) k.lid(shade, grow(plan, -t), y1 - 0.1, true); k.lid(deck, grow(plan, -0.1), sill - 0.02);
    if (urns) for (const [x, n] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = r - cut * 0.55; k.square(carved, X + x * q, N + n * q, [[0.3, y1 - 0.05], [0.3, y1 + 0.35], [0.38, y1 + 0.45]]); w.urn(pale, X + x * q, N + n * q, y1 + 0.42, urns, urns * 0.27); }
  }
  /** The plain shaft of a tower with its doorway. `front` is the number of the side on Dolores Street. */
  function shaft(plan, top) {
    const slits = (f, l) => [-0.5, 0.5].map((q) => hole(f, l / 2 + q, 0.28, 14.9, 16.4, { cols: 1, rows: 1, deep: 0.3 })), room = (f, c) => hole(f, c, 0.95, 9.9, 11.8, { cols: 2, rows: 3 });
    w.block(plan, top, top - 0.35, {
      0: (f, l) => [...slits(f, l), room(f, l / 2)], 2: (f, l) => [...slits(f, l), room(f, l / 2), hole(f, l / 2, 0.5, 3, 4.6, { cols: 1, rows: 2 })], 3: (f, l) => slits(f, l),
      1: (f, l) => [...slits(f, l), room(f, l / 2), hole(f, l / 2, 1.9, 0.5, 4.4, { arch: true, deep: 0.8, keep: true, fill: (g, h, e) => { k.pane(door, g, h.u0, h.u1, h.y0, h.y1 - 0.95, e); w.fan(dark, g, l / 2, h.y1 - 0.95, 0.95, e); if (!plain) { k.block(dark, g, l / 2 - 0.03, l / 2 + 0.03, 0.5, 3.45, e, e + 0.05); for (const q of [-0.47, 0.47]) for (const y of [0.8, 1.7, 2.6]) k.block("paint #6b4029", g, l / 2 + q - 0.32, l / 2 + q + 0.32, y, y + 0.7, e, e + 0.05); } } })],
    }, { cap: false });
    k.ledge(trim, plan, [[0, top - 1.35], [0.08, top - 1.3], [0.08, top - 1.12], [0, top - 1.08]]); k.ledge(trim, plan, [[0, top - 0.75], [0.1, top - 0.68], [0.14, top - 0.5], [0.42, top - 0.32], [0.48, top - 0.05], [0, top + 0.05]]);
    if (plain) return;
    const f = shift(from(plan[1], plan[2]), from(plan[1], plan[2]).long / 2);
    // The carved surround of the door and the shield under the bells
    k.hoop(carved, f, [0, 3.45], [[1.5, 0], [1.46, 0.26], [1.12, 0.26], [0.98, 0]], 24, 0, 0.5); for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * PI; w.boss(pale, f, 1.3 * cos(a), 3.45 + 1.3 * sin(a), 0.24, 0.15); }
    for (const q of [-1.62, 1.62]) { twist(carved, ...spot(f, q, 0.32), 0.5, 4.5, 0.2); k.block(carved, f, q - 0.36, q + 0.36, 4.5, 5, 0, 0.62); w.urn(pale, ...spot(f, q, 0.3), 5, 1.15, 0.26); }
    k.slab(carved, f, [[-1.3, 4.9], [1.3, 4.9], [1.2, 5.6], [0.8, 5.85], [0.65, 6.5], [0.3, 6.75], [0, 7.05], [-0.3, 6.75], [-0.65, 6.5], [-0.8, 5.85], [-1.2, 5.6]], 0, 0.2); scrolls(f, -0.95, 0.95, 4.95, 5.6, 0.2, 0.17); w.boss(pale, f, 0, 6.05, 0.2, 0.42);
    for (const g of sides(plan)) { w.carve(carved, g, 0, 0, [[top - 2.3, 0.2, 0.08], [top - 1.9, 0.7, 0.25], [top - 1.1, 1.3, 0.4], [top - 0.5, 1.5, 0.45], [top - 0.3, 1.1, 0.35]]); w.boss(pale, g, 0, top - 1.1, 0.4, 0.42); for (const q of [-1, 1]) for (const u of [0.95, 1.4]) w.boss(carved, g, q * u, top - 0.85, 0.08, 0.2); }
  }
  /** A tower's round top of green tiles. */
  function cupola(X, N, r, y, high, tip) {
    k.turned(carved, X, N, [[r * 1.14, y], [r * 1.14, y + 0.12], [r, y + 0.2], [r, y + 0.5]], plain ? 10 : 24); w.skin(tiles3, X, N, [[r, y + 0.48], [r * 1.03, y + 0.48 + high * 0.2], [r * 0.95, y + 0.48 + high * 0.45], [r * 0.76, y + 0.48 + high * 0.7], [r * 0.48, y + 0.48 + high * 0.89], [r * 0.2, y + 0.48 + high]], 4, plain ? 3 : 6);
    const t = y + 0.4 + high; k.turned("metal #5f9c88", X, N, [[r * 0.24, t], [r * 0.16, t + 0.25], [r * 0.3, t + 0.5], [r * 0.16, t + 0.75], [r * 0.2, t + 0.95], [0.03, tip]], 10);
  }
  shaft(box(16.2, 22.8, 17.3, 24), 18.7); shaft(box(16.5, 22.8, -0.55, 6.2), 18.7);
  story(19.65, 20.75, 2.95, 18.7, 26.3, { wide: 1.95, sill: 20.1, top: 24.4 }); story(19.7, 20.8, 2.5, 26.3, 31.7, { wide: 1.6, sill: 27.4, top: 30.4 }); story(19.72, 20.9, 1.85, 31.7, 36.2, { wide: 1, sill: 32.8, top: 34.9, rail: false, cut: 0.55, urns: 0.7 });
  cupola(19.72, 20.9, 1.35, 36.2, 1.75, 40.6);
  // The star of thin rays on the tall tower
  { const X = 19.72, N = 20.9, y = 41.9; k.turned(iron, X, N, [[0.06, 40.4], [0.05, y]], 6); if (!plain) for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, l = i % 2 ? 0.75 : 1.2; s.bar(iron, [X, y, -N], [X, y + l * sin(a), -(N + l * cos(a))], 0.07); } else crossOn(iron, X, N, 40.4, 2.8, 1.6, 0.1); }
  story(19.72, 2.7, 2.35, 18.7, 25.5, { wide: 1.6, sill: 20, top: 23.6, cut: 0.95 }); cupola(19.72, 2.7, 1.85, 25.5, 2.5, 30.5);
  if (!plain) for (const [x, n, y, r] of [[19.65, 20.75, 22.9, 0.62], [19.7, 20.8, 29.2, 0.45], [19.72, 2.7, 22.2, 0.55]]) { k.turned(bell, x, n, [[r, y - r * 1.5], [r * 0.85, y - r * 1.2], [r * 0.62, y - r * 0.4], [r * 0.5, y], [0.05, y + 0.15]], 12); s.bar(wood, [x - 1.5, y + 0.25, -n], [x + 1.5, y + 0.25, -n], 0.2); }

  // ---- The front between the towers ----
  {
    const f = from([22.75, 6.2], [22.75, 17.3]), L = 11.1, c = L / 2, T = 8.4;
    const back = (g, h, e) => { const r = (h.u1 - h.u0) / 2, m = (h.u0 + h.u1) / 2; k.pane(shade, g, h.u0, h.u1, h.y0, h.y1 - r, e); w.fan(shade, g, m, h.y1 - r, r, e); };
    const great = hole(f, c, 2.7, 9, 15.3, { arch: true, cols: 6, rows: 11, deep: 0.4, keep: true, bar: 0.045 }), niches = [2.05, L - 2.05].map((u) => hole(f, u, 0.95, 11.2, 13.8, { arch: true, deep: 0.45, fill: back }));
    k.wall(carved, f, 0, L, LOW, 16.6, 0.05, [great, ...niches]);
    // The gable: scrolls that step up to a niche with a statue
    const half = [[c, 16.5], [c, 17.05], [4.4, 17.2], [4.15, 17.75], [3.75, 18.1], [3.2, 18.15], [2.75, 18.45], [2.55, 19.1], [2.2, 19.5], [1.6, 19.75], [1.35, 20.4], [1.15, 21.15], [0.65, 21.7], [0.35, 22.2], [0, 22.5]], line = [...half, ...half.slice(0, -1).reverse().map(([u, y]) => [-u, y])].map(([u, y]) => [c + u, y]);
    const wing = (e) => half.map(([u, y]) => [c + e * max(u, 0.6), y]), closed = (e) => { const q = [...wing(e).filter(([, y]) => y < 20.9), [c + e * 0.6, 20.9], [c + e * 0.6, 16.5]]; return e > 0 ? q : q.reverse(); };
    if (plain) k.slab(carved, f, line, -0.6, 0.05);
    else { for (const e of [1, -1]) k.slab(carved, f, closed(e), -0.6, 0.05); k.slab(carved, f, [[c + 0.6, 20.35], [c + 0.6, 20.9], [c + 1.2, 20.9], [c + 1.15, 21.15], [c + 0.65, 21.7], [c + 0.35, 22.2], [c, 22.5], [c - 0.35, 22.2], [c - 0.65, 21.7], [c - 1.15, 21.15], [c - 1.2, 20.9], [c - 0.6, 20.9], [c - 0.6, 20.35], [c - 0.42, 20.73], [c, 20.95], [c + 0.42, 20.73]], -0.6, 0.05); k.pane(shade, f, c - 0.65, c + 0.65, 16.5, 21.1, -0.5); k.pane(carved, f, c - 0.6, c + 0.6, 16.5, 18, 0.05); s.quad(carved, f.at(c - 0.6, 18, 0.05), f.at(c + 0.6, 18, 0.05), f.at(c + 0.6, 18, -0.5), f.at(c - 0.6, 18, -0.5)); }
    if (!plain) {
      // The raised edge of the gable
      for (let i = 0; i + 1 < line.length; i++) { const [a, y] = line[i], [b, z] = line[i + 1]; if (abs(a - b) + abs(y - z) > 0.01) { s.quad(pale, f.at(a, y - 0.22, 0.24), f.at(a, y + 0.04, 0.24), f.at(b, z + 0.04, 0.24), f.at(b, z - 0.22, 0.24)); s.quad(pale, f.at(a, y + 0.04, 0.24), f.at(a, y + 0.04, -0.62), f.at(b, z + 0.04, -0.62), f.at(b, z + 0.04, 0.24)); s.quad(pale, f.at(b, z - 0.22, 0.05), f.at(a, y - 0.22, 0.05), f.at(a, y - 0.22, 0.24), f.at(b, z - 0.22, 0.24)); } }
      for (const e of [-1, 1]) { for (const [u, y, r] of [[4.75, 16.95, 0.42], [3.55, 17.75, 0.36], [2.3, 19, 0.4], [1.45, 19.9, 0.3], [0.95, 21.05, 0.26]]) w.boss(pale, f, c + e * u, y, 0.05, r); w.estipite(carved, f, c + e * 0.95, 17.6, 20.5, 0.42, 0.3); w.estipite(carved, f, c + e * 2.95, 15.9, 18.2, 0.6, 0.4); w.estipite(carved, f, c + e * 4.95, 15.2, 17, 0.6, 0.4); w.urn(pale, ...spot(f, c + e * 2.95, 0.05), 18.3, 1.5, 0.32); w.urn(pale, ...spot(f, c + e * 5.15, 0.05), 17.05, 1.4, 0.3); w.urn(pale, ...spot(f, c + e * 1.6, -0.1), 19.75, 0.8, 0.17); }
      w.urn(pale, ...spot(f, c, -0.25), 22.4, 1.1, 0.24); w.boss(pale, f, c, 21.5, 0.05, 0.36);
      // The saint in the niche, and the coat of arms below
      const [x, n] = spot(f, c, -0.12); k.turned(pale, x, n, [[0.34, 18], [0.34, 18.15], [0.27, 18.2], [0.25, 19], [0.28, 19.4], [0.16, 19.62], [0.09, 19.68], [0.13, 19.8], [0.12, 19.98], [0.02, 20.06]], 10);
      w.carve(carved, f, c, 0.05, [[15.5, 0.5, 0.2], [16, 1.5, 0.5], [16.8, 1.7, 0.6], [17.4, 1.4, 0.5], [17.7, 0.8, 0.25], [17.75, 0.1, 0]]); w.boss(pale, f, c, 16.75, 0.62, 0.55); for (const e of [-1, 1]) for (const [u, y] of [[1.1, 16.1], [1.35, 16.7], [1.15, 17.3], [1.7, 16.35]]) w.boss(pale, f, c + e * u, y, 0.1, 0.27);
      // The deep frame of the great window
      k.hoop(pale, f, [c, 13.95], [[1.95, 0.05], [1.92, 0.3], [1.65, 0.3], [1.6, 0.12], [1.4, 0.05]], 32, 0, 0.5); for (const e of [-1, 1]) k.block(pale, f, c + e * 1.78 - 0.16, c + e * 1.78 + 0.16, 9, 13.95, 0.05, 0.3); for (let i = 0; i < 13; i++) { const a = ((i + 0.5) / 13) * PI; w.boss(carved, f, c + 2.2 * cos(a), 13.95 + 2.2 * sin(a), 0.05, 0.2); }
      for (const h of niches) { w.band(pale, f, h, 0.15, 0.12, 0.05); const [x, n] = spot(f, (h.u0 + h.u1) / 2, -0.12); k.turned(pale, x, n, [[0.24, 11.2], [0.2, 12.3], [0.1, 12.6], [0.12, 12.85], [0.02, 13]], 8); scrolls(f, h.u0, h.u1, 14, 15.1, 0.05, 0.17); scrolls(f, h.u0, h.u1, 9.5, 10.9, 0.05, 0.18); }
      for (const u of [0.55, 3.2, L - 3.2, L - 0.55]) { twist(carved, ...spot(f, u, 0.35), 9.5, 15.2, 0.27); k.block(carved, f, u - 0.42, u + 0.42, T, 9.5, 0.05, 0.75); k.block(carved, f, u - 0.42, u + 0.42, 15.2, 15.95, 0.05, 0.75); }
      for (const [a, b] of [[0, 3.6], [L - 3.6, L]]) k.mould(pale, f, a, b, [[0.05, 15.75], [0.7, 15.9], [0.85, 16.05], [0.85, 16.2], [0.05, 16.35]]);
    }
    // The porch: a carved screen in front of the doors, highest over the middle one
    const g = from([25.05, 6.6], [25.05, 16.9]), l = 10.3, m = l / 2, way = hole(g, m, 3, 0.5, 6.3, { arch: true, deep: 1.4, keep: true, fill: (g, h, e) => {
      k.pane(door, g, h.u0, h.u1, h.y0, h.y1 - 1.5, e); w.fan(wood, g, m, h.y1 - 1.5, 1.5, e); if (plain) return;
      k.block("paint #6b4029", g, m - 1.5, m + 1.5, 4.55, 4.85, e, e + 0.15); k.block(dark, g, m - 0.03, m + 0.03, 0.5, 4.55, e, e + 0.06); for (const q of [-1.1, -0.4, 0.4, 1.1]) for (const y of [0.8, 1.7, 2.6, 3.5]) k.block("paint #6b4029", g, m + q - 0.27, m + q + 0.27, y, y + 0.72, e, e + 0.06); for (let i = 1; i < 7; i++) { const a = (i / 7) * PI; s.bar("paint #6b4029", g.at(m + 0.3 * cos(a), 4.85 + 0.3 * sin(a), e + 0.05), g.at(m + 1.4 * cos(a), 4.85 + 1.4 * sin(a), e + 0.05), 0.08); } k.hoop("paint #6b4029", g, [m, 4.85], [[0.95, e], [0.93, e + 0.08], [0.82, e + 0.08], [0.8, e]], 20, 0, 0.5);
    } });
    k.wall(carved, g, 0, l, LOW, T, 0, [way]); for (const u of [0, l]) s.quad(carved, g.at(u, LOW, u ? 0 : -2.3), g.at(u, LOW, u ? -2.3 : 0), g.at(u, T, u ? -2.3 : 0), g.at(u, T, u ? 0 : -2.3)); s.quad(deck, g.at(0, T, 0), g.at(l, T, 0), g.at(l, T, -2.3), g.at(0, T, -2.3));
    const crest = [[2.7, T - 0.1], [2.65, 8.9], [2.1, 9.15], [1.75, 9.8], [1, 10.05], [0.7, 10.7], [0, 11.15]], top = [[-2.7, T - 0.1], ...crest, ...crest.slice(1, -1).reverse().map(([u, y]) => [-u, y])].map(([u, y]) => [m + u, y]); k.slab(carved, g, top, -0.5, 0.1);
    if (!plain) {
      for (const [r, d, q] of [[1.66, 0.2, carved], [2.05, 0.12, pale], [2.42, 0.22, carved]]) k.hoop(q, g, [m, 4.8], [[r + 0.17, 0], [r + 0.14, d], [r - 0.12, d], [r - 0.16, 0]], 32, 0, 0.5); for (let i = 0; i < 19; i++) { const a = ((i + 0.5) / 19) * PI; w.boss(i % 2 ? pale : carved, g, m + 2.05 * cos(a), 4.8 + 2.05 * sin(a), 0.12, 0.17); }
      for (const e of [-1, 1]) for (const u of [2.15, 2.95, 4.65]) { const [x, n] = spot(g, m + e * u, 0.32); k.square(carved, x, n, [[0.36, 0.45], [0.36, 1.35], [0.28, 1.45]]); if (u === 2.95) twist(carved, x, n, 1.45, 6.9, 0.24); else w.column(carved, x, n, 1.45, 6.9, 0.24, 10); k.block(carved, g, m + e * u - 0.38, m + e * u + 0.38, 6.9, 7.75, 0, 0.72); }
      for (const e of [-1, 1]) { const u = m + e * 3.8, r = 0.42; k.pane(shade, g, u - r, u + r, 2.4, 5, 0.01); w.fan(shade, g, u, 5, r, 0.01); w.band(pale, g, { u0: u - r, u1: u + r, y0: 2.4, y1: 5.42, arch: true }, 0.13, 0.12); const [x, n] = spot(g, u, 0.2); k.turned(pale, x, n, [[0.28, 2.4], [0.22, 2.5], [0.2, 3.7], [0.1, 4], [0.12, 4.25], [0.02, 4.4]], 8); scrolls(g, u - 0.5, u + 0.5, 5.7, 6.8, 0, 0.18); scrolls(g, u - 0.5, u + 0.5, 1, 2.1, 0, 0.18); }
      k.mould(pale, g, -0.15, l + 0.15, [[0, 7.6], [0.65, 7.72], [0.85, 7.9], [0.9, 8.15], [0, 8.4]]); scrolls(g, m - 2, m + 2, 8.45, 9, 0.1, 0.2); scrolls(g, m - 1, m + 1, 9.1, 9.9, 0.1, 0.2); w.boss(pale, g, m, 9.5, 0.25, 0.55); w.urn(pale, ...spot(g, m, -0.2), 11, 1, 0.24); for (const e of [-1, 1]) { w.urn(pale, ...spot(g, m + e * 2.95, 0.25), 8.2, 1.4, 0.3); w.urn(pale, ...spot(g, m + e * 4.65, 0.25), 8.2, 1.3, 0.28); }
      w.carve(pale, g, m, 0, [[6.1, 0.4, 0.3], [6.7, 0.9, 0.5], [7.3, 0.8, 0.45], [7.6, 0.4, 0.3]]);
    }
    // The terrace and the steps to Dolores Street
    const t = from([25.6, -1.2], [25.6, 24.6]), W = t.long; k.block(stairs, t, 0, W, LOW, 0.5, -2.9, 0); for (let i = 0; i < 10; i++) k.block(stairs, t, 1.2, W - 1.2, LOW, 0.5 - 0.17 * (i + 1), 0.33 * i, 0.33 * (i + 1));
    for (const u of [0.6, W - 0.6]) k.block(trim, t, u - 0.6, u + 0.6, LOW, 1.3, -2.5, 2.6); if (!plain) for (const u of [W * 0.3, W * 0.5, W * 0.7]) { s.bar(iron, t.at(u, 1.4, 0), t.at(u, -0.25, 3.2), 0.06); for (const [y, d] of [[0.5, 0.05], [-1.2, 3.2]]) s.bar(iron, t.at(u, y, d), t.at(u, y + 0.95, d), 0.06); }
  }

  // ---- The old mission: thick white adobe walls under one long tiled roof ----
  {
    const A = [-18.1, -5.4], B = [27.2, -2.4], C = [27.7, -14.8], D = [-17.8, -17.6], plan = [D, C, B, A], f = from(C, B), L = f.long, c = L / 2, eave = 7.35, peak = 9.55, slope = (peak - eave) / c, top = (u) => peak - abs(u - c) * slope;
    const long = (f, l) => [0.2, 0.45, 0.7].map((q) => hole(f, l * q, 1, 3.6, 5, { cols: 3, rows: 4, deep: 0.5, frame: wood }));
    sides(plan).forEach((side, i) => { if (i === 1) return; const g = shift(side, -side.long / 2); k.wall(lime, g, 0, side.long, LOW, i === 3 ? 6.4 : 7.3, 0, i === 3 ? [] : long(g, side.long)); });
    s.tri(lime, at(A, 6.35), at(D, 6.35), [(A[0] + D[0]) / 2, 8.55, -(A[1] + D[1]) / 2]);
    // The front: a low door between pairs of columns, a balcony, and three bells under the roof
    const niche = (u, wide, y0, y1, arch) => hole(f, u, wide, y0, y1, { arch, deep: 0.5, keep: true, fill: (g, h, e) => { k.pane(dark, g, h.u0, h.u1, h.y0, h.y1 - (arch ? wide / 2 : 0), e); if (arch) w.fan(dark, g, u, h.y1 - wide / 2, wide / 2, e); if (!plain) { const [x, n] = spot(g, u, -0.2), y = h.y1 - 0.25; k.turned(bell, x, n, [[0.3, y - 0.65], [0.24, y - 0.5], [0.17, y - 0.15], [0.03, y]], 10); } } });
    k.wall(lime, f, 0, L, LOW, eave - 0.1, 0, [hole(f, c, 2.2, -0.75, 3.1, { arch: true, deep: 0.8, keep: true, fill: (g, h, e) => { k.pane(wood, g, h.u0, h.u1, h.y0, 2, e); w.fan(wood, g, c, 2, 1.1, e); if (!plain) { k.block(dark, g, c - 0.03, c + 0.03, -0.75, 3, e, e + 0.05); for (const q of [-0.55, 0.55]) for (const y of [-0.45, 0.55, 1.4]) k.block("paint #523a2d", g, c + q - 0.36, c + q + 0.36, y, y + 0.7, e, e + 0.06); } } })]);
    { const y0 = eave - 0.1, bells = [niche(c - 2.35, 0.75, 6.75, 7.9, true), niche(c, 0.7, 6.95, 8.1, false), niche(c + 2.35, 0.75, 6.75, 7.9, true)]; k.slab(lime, f, [[0, y0], [L, y0], [c, peak - 0.1]], -0.4, 0); if (!plain) for (const h of bells) { const g = shift(f, 0), r = h.arch ? (h.u1 - h.u0) / 2 : 0, m = (h.u0 + h.u1) / 2; k.pane(dark, g, h.u0, h.u1, h.y0, h.y1 - r, 0.02); if (r) w.fan(dark, g, m, h.y1 - r, r, 0.02); w.band(lime, g, { ...h, arch: Boolean(r) }, 0.14, 0.14); const [x, n] = spot(g, m, 0.12), y = h.y1 - 0.2; k.turned(bell, x, n, [[0.24, y - 0.6], [0.2, y - 0.45], [0.13, y - 0.12], [0.03, y]], 10); } }
    for (const u of [0.95, 2.55, L - 2.55, L - 0.95]) { const [x, n] = spot(f, u, 0.45); w.column(lime, x, n, 1.75, 5, 0.4, 14); k.block(lime, f, u - 0.52, u + 0.52, 4.75, 5.05, 0, 0.95); k.block(lime, f, u - 0.3, u + 0.3, 6.2, top(u) - 0.15, 0, 0.22); }
    for (const u of [1.75, L - 1.75]) for (const [a, y0, y1, d] of [[1.75, LOW, -0.1, 1.35], [1.55, -0.1, 1.2, 1.15], [1.7, 1.2, 1.45, 1.25], [1.45, 1.45, 1.78, 1]]) k.block(lime, f, u - a, u + a, y0, y1, 0, d);
    // The balcony of dark wood across the whole front
    k.block(wood, f, 0.1, L - 0.1, 5.05, 5.25, 0, 1.15); if (!plain) { k.block(wood, f, 0.1, L - 0.1, 6.12, 6.22, 1.05, 1.15); k.block(wood, f, 0.1, L - 0.1, 5.4, 5.47, 1.06, 1.14); for (let i = 0; i <= 42; i++) { const u = 0.14 + ((L - 0.28) * i) / 42; k.block(wood, f, u - 0.03, u + 0.03, 5.25, 6.12, 1.07, 1.13); } for (let i = 0; i < 12; i++) { const u = 0.6 + ((L - 1.2) * i) / 11; k.block(wood, f, u - 0.07, u + 0.07, 4.9, 5.06, 0, 1.2); } for (const u of [0.12, L - 0.12]) k.block(wood, f, u - 0.03, u + 0.03, 6.12, 6.22, 0, 1.1); } else k.block(wood, f, 0.1, L - 0.1, 5.25, 6.2, 1.05, 1.15);
    for (let i = 0; i < 4; i++) k.block(brick, f, c - 1.7, c + 1.7, LOW, -0.72 - 0.17 * i, 0, 1.3 + 0.34 * i);
    // One long roof whose eaves stand far out, lower at the back
    const e = 0.85, back = from(A, D), l2 = back.long, F = (u, y) => f.at(u, y, 1), G = (u, y) => back.at(u, y, 0.5), m = l2 / 2;
    const roof = (m1, dy, up) => { const q = [[F(-e, eave - e * slope + dy), G(l2 + e, 6.35 + dy), G(m, 8.75 + dy), F(c, peak + dy)], [G(-e, 6.35 + dy), F(L + e, eave - e * slope + dy), F(c, peak + dy), G(m, 8.75 + dy)]]; for (const [a, b, t, o] of q) up ? w.tiles(m1, b, a, o, t, 0.5) : s.quad(m1, a, b, t, o); }; roof(brown, 0.12, true); roof(wood, -0.06, false);
    for (const [a, b] of [[F(-e, eave - e * slope), F(c, peak)], [F(c, peak), F(L + e, eave - e * slope)]]) s.quad(wood, [a[0], a[1] - 0.2, a[2]], [b[0], b[1] - 0.2, b[2]], [b[0], b[1] + 0.16, b[2]], [a[0], a[1] + 0.16, a[2]]);
    if (!plain) { s.bar(brown, F(c, peak + 0.14), G(m, 8.89), 0.34, 0.26); for (let i = 0; i < 34; i++) { const t = (i + 0.5) / 34, mix = (a, b) => a.map((v, j) => v + (b[j] - v) * t); for (const [u, o, q, r] of [[-e + 0.05, 0.3, l2 + e - 0.05, l2 - 0.3], [L + e - 0.05, L - 0.3, -e + 0.05, 0.3]]) s.bar(wood, mix(F(u, eave - e * slope - 0.12), G(q, 6.2)), mix(F(o, eave - 0.05), G(r, 6.55)), 0.13); } }
    { const [x, n] = spot(f, c, 0.4); crossOn(wood, x, n, peak, 1.9, 1.15, 0.17); }
    // The low rooms along the garden
    w.block([[16.2, -19.9], [25.6, -19.4], [25.6, -14.9], [16.2, -15.6]], 3.3, 3, { 0: (g) => [2, 5, 7.6].map((u) => hole(g, u, 0.95, 0.8, 2.3, { frame: wood })), 1: (g) => [hole(g, 2.4, 1.1, -0.9, 1.6, { fill: (q, h, d) => k.pane(wood, q, h.u0, h.u1, h.y0, h.y1, d) })] }, { m: lime });
  }

  k.lower(foot - SEA); k.turn(TURN);
  for (const [m, list] of s.sets) if (!list.every(Number.isFinite)) throw new Error(`Broken corners in ${m}`);
  return k.save();
}

await putModel(folder, draw, {
  script: "san-francisco-mission-dolores.mjs", used: "Shapes of Mission Dolores and its basilica", id: "mission-dolores", name: "Mission Dolores Basilica", building: "w256442760", replaces: ["w256442765"], houses: true, at: [lat, lon], by,
  notes: "Walls, roofs, towers and heights were measured in the 2023 USGS laser scan. Windows, carving, tiles and colors were read by eye from openly licensed photos. The south side of the basilica repeats the north side, and the back is an estimate. Built by site/scripts/art/san-francisco-mission-dolores.mjs. See SOURCES.md.",
});
