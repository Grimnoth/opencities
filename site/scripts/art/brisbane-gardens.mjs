// The sports court of the university, the pavilions at the cafe in the City Botanic Gardens and the hedges at Kangaroo Point.
// Run from the repository root with node site/scripts/art/brisbane-gardens.mjs [court|pavilions|hedges]
import { within, onRoads } from "../../../packages/opencities/src/builder/standing.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { put, read, structure, terrain, track } from "./brisbane-southbank-kit.mjs";

const { PI, cos, sin, ceil, hypot, max, min } = Math, only = process.argv.slice(2);
const concrete = "stone #c4c3bd", steel = "metal #a9aeb1", white = "paint #f2f2ee";

/** Draws on the ground around `at`, with the first axis turned `angle` degrees north of east. */
function ground(s, at, angle = 0) {
  const g = terrain(at), c = cos((angle * PI) / 180), d = sin((angle * PI) / 180);
  const flat = ([u, v]) => [u * c - v * d, u * d + v * c];
  const spot = (p, up = 0) => { const [x, y] = flat(p); return [x, g(x, y) + up, -y]; };
  /** A piece of paving between four corners, in counterclockwise order, in steps that follow the slope. */
  function sheet(m, [a, b, e, f], up, step) {
    const far = (p, q) => hypot(p[0] - q[0], p[1] - q[1]), nx = max(1, ceil(max(far(a, b), far(f, e)) / step)), ny = max(1, ceil(max(far(b, e), far(a, f)) / step));
    const p = (i, j) => { const x = i / nx, y = j / ny; return spot([0, 1].map((k) => (a[k] * (1 - x) + b[k] * x) * (1 - y) + (f[k] * (1 - x) + e[k] * x) * y), up); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) s.quad(m, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1));
  }
  const slab = (m, x0, x1, y0, y1, up, step) => sheet(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], up, step);
  /** A painted line through these points. */
  function line(m, points, wide, up, step) {
    for (let i = 1; i < points.length; i++) {
      const [[x, y], [u, v]] = [points[i - 1], points[i]], l = hypot(u - x, v - y), a = (-(v - y) / l) * wide / 2, b = ((u - x) / l) * wide / 2;
      sheet(m, [[x - a, y - b], [u - a, v - b], [u + a, v + b], [x + a, y + b]], up, step);
    }
  }
  return { spot, sheet, slab, line };
}
const arc = (x, y, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * PI) / 180; return [x + r * cos(a), y + r * sin(a)]; });
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];

// The blue court, 36.7 by 24.4 m as OpenStreetMap w1155354288. The long side runs southeast.
const COURT = [-27.4784815, 153.0289071];
function court(far) {
  const s = structure(), { spot, slab, line } = ground(s, COURT, -49.2), blue = "paint #2382c2", step = far ? 6 : 1.9, lift = far ? 0.25 : 0.14;
  const mark = (m, points, wide, up = 0.06) => line(m, points, wide, lift + up, step);
  slab(blue, -18.3, 18.3, -12.2, 12.2, lift, step);
  // A concrete edge on two sides, where people sit.
  slab(concrete, 18.3, 20.8, -13.6, 12.2, lift, step);
  slab(concrete, -6, 18.3, -13.6, -12.2, lift, step);
  // Basketball, 28 by 15 m.
  mark(white, box(-14, 14, -7.5, 7.5), far ? 0.16 : 0.08);
  mark(white, [[0, -7.5], [0, 7.5]], far ? 0.16 : 0.08);
  for (const e of [-1, 1]) mark(white, box(e > 0 ? 8.2 : -14, e > 0 ? 14 : -8.2, -2.45, 2.45), far ? 0.16 : 0.08);
  if (far) return s;
  mark(white, arc(0, 0, 1.8, 0, 360, 20), 0.08);
  for (const e of [-1, 1]) {
    const turn = e > 0 ? 90 : -90;
    mark(white, arc(e * 8.2, 0, 1.8, turn, turn + 180, 12), 0.08);
    mark(white, [[e * 14, -6.6], [e * 11.01, -6.6], ...arc(e * 12.42, 0, 6.75, e > 0 ? 258 : -78, e > 0 ? 102 : 78, 18), [e * 11.01, 6.6], [e * 14, 6.6]], 0.08);
  }
  // Other games share the court: a long dark outline and two small white courts across it.
  mark("paint #1d4a6b", box(-17, 17, -10.6, 10.6), 0.06, 0.04);
  mark("paint #1d4a6b", arc(-17, 0, 6, -90, 90, 14), 0.06, 0.04);
  mark("paint #1d4a6b", arc(17, 0, 6, 90, 270, 14), 0.06, 0.04);
  for (const x of [-7.4, 7.4]) {
    mark(white, box(x - 3.05, x + 3.05, -6.7, 6.7), 0.05, 0.05);
    for (const y of [-1.98, 1.98]) mark(white, [[x - 3.05, y], [x + 3.05, y]], 0.05, 0.05);
  }
  for (const e of [-1, 1]) {
    // A hoop 3.05 m up on an arm from a padded post.
    const [x, y, z] = spot([e * 15.6, 0]), out = (d, side, up) => { const [u, , v] = spot([e * d, side]); return [u, y + up, v]; };
    s.bar("paint #24384a", [x, y - 0.4, z], [x, y + 3.3, z], 0.22);
    for (const h of [2.95, 3.5]) s.bar(steel, out(15.6, 0, min(h, 3.3)), out(13.0, 0, h), 0.09);
    const [a, b, c, d] = [[-0.9, 2.9], [0.9, 2.9], [0.9, 3.95], [-0.9, 3.95]].map(([v, h]) => out(12.8, v, h));
    const [f, g, h, i] = [[-0.9, 2.9], [0.9, 2.9], [0.9, 3.95], [-0.9, 3.95]].map(([v, k]) => out(12.86, v, k));
    const face = (m, ...q) => { s.quad(m, ...q); s.quad(m, ...[...q].reverse()); };
    face(white, a, b, c, d); face(white, f, g, h, i);
    const frame = [[-0.3, 3.05], [0.3, 3.05], [0.3, 3.5], [-0.3, 3.5], [-0.3, 3.05]].map(([v, k]) => out(12.76, v, k));
    for (let k = 1; k < 5; k++) s.bar("paint #20262b", frame[k - 1], frame[k], 0.05);
    const ring = (r, up) => Array.from({ length: 10 }, (_, k) => out(12.38 + r * cos((k * PI) / 5), r * sin((k * PI) / 5), up)), rim = ring(0.23, 3.05), net = ring(0.14, 2.62);
    rim.forEach((p, k) => { s.bar("paint #d2552e", p, rim[(k + 1) % 10], 0.03); s.bar(white, p, net[(k + 1) % 10], 0.012); s.bar(white, p, net[(k + 9) % 10], 0.012); });
  }
  // Low benches on the concrete edge, and one tall lamp beside the lawn.
  for (const [u, v, along] of [[19.9, -8, 0], [19.9, -2, 0], [19.9, 4, 0], [12, -13.1, 1], [4, -13.1, 1]]) {
    const corner = (a, b, up) => spot([u + (along ? a * 2 : b * 0.24), v + (along ? b * 0.24 : a * 2)], up);
    for (const [top, low] of [[0.52, 0]]) s.skin("stone #dcdad2", [low, top].map((up) => (along ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[-1, 1], [-1, -1], [1, -1], [1, 1]].reverse()).map(([a, b]) => corner(a, b, up))));
  }
  const [x, y, z] = spot([6, -14.6]);
  s.bar("paint #e7e9ea", [x, y - 0.3, z], [x, y + 10.2, z], 0.16);
  const [u, , v] = spot([6, -13.6]);
  s.bar("paint #e7e9ea", [x, y + 10.1, z], [u, y + 10.3, v], 0.22, 0.1);
  s.bar("lamp #fff1d6", [x + (u - x) * 0.35, y + 10.05, z + (v - z) * 0.35], [u, y + 10.2, v], 0.16, 0.05);
  return s;
}

// Two timber pavilions between the mapped path and the kiosk, once the curator's house.
const CAFE = [-27.477415, 153.03057], cream = "paint #efe3c4", canvas = "paint #f4f3ee", timber = "paint #7d5138";
function pavilions(far) {
  const s = structure(), { spot, sheet, slab, line } = ground(s, CAFE), floor = 0.62, paver = "stone #9a9791", step = far ? 9 : 4;
  /** Eight posts on a raised floor, with `r` meters to each corner and an opening on the side `way`. */
  function pavilion(cx, cy, r, way) {
    const corners = (radius, up) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * PI) / 4; return [cx + radius * cos(a), up, -(cy + radius * sin(a))]; });
    s.skin("stone #a58d74", [corners(r + 0.25, -0.5), corners(r + 0.25, floor - 0.08)]);
    s.skin(timber, [corners(r + 0.3, floor - 0.08), corners(r + 0.3, floor)]);
    // A low shingle roof inside a wide edge of white canvas, which hangs down a little.
    const eave = floor + 2.75, edge = r + 1.15;
    s.skin(canvas, [corners(edge, eave - 0.34), corners(edge, eave)], { cap: false });
    s.skin(canvas, [corners(edge, eave), corners(r + 0.1, eave + 0.36)], { cap: false });
    s.skin("slate #8d8a80", [corners(r + 0.1, eave + 0.36), corners(0.3, eave + 1.3)]);
    s.skin("paint #d9cfb6", [corners(r + 0.05, eave - 0.02), corners(edge, eave - 0.3)].map((ring) => [...ring].reverse()), { cap: false });
    const under = [...corners(r + 0.1, eave - 0.02)].reverse();
    for (let i = 1; i < 7; i++) s.tri("paint #d9cfb6", under[0], under[i], under[i + 1]);
    const post = corners(r, 0), x = (p, up) => [p[0], up, p[2]], between = (a, b, t, up) => [a[0] + (b[0] - a[0]) * t, up, a[2] + (b[2] - a[2]) * t];
    post.forEach((p, i) => {
      const q = post[(i + 1) % 8];
      s.box(cream, p[0], p[2], 0.17, 0.17, floor, eave);
      if (far) return;
      for (const [w, a, b] of [[0.3, floor, floor + 0.16], [0.27, floor + 2.02, floor + 2.12], [0.34, floor + 2.12, floor + 2.2]]) s.box(cream, p[0], p[2], w, w, a, b);
      s.bar(cream, x(p, eave - 0.1), x(q, eave - 0.1), 0.1, 0.2);
      for (const [a, b] of [[p, q], [q, p]]) s.bar(cream, x(a, eave - 0.58), between(a, b, 0.17, eave - 0.14), 0.07);
      if (i === way) return;
      for (const up of [0.16, 0.95]) s.bar(cream, x(p, floor + up), x(q, floor + up), 0.07, up > 0.5 ? 0.06 : 0.09);
      const n = ceil(hypot(q[0] - p[0], q[2] - p[2]) / 0.17);
      for (let k = 1; k < n; k++) s.bar(cream, between(p, q, k / n, floor + 0.16), between(p, q, k / n, floor + 0.95), 0.045);
    });
    return post;
  }
  // Worn gray pavers along the mapped path and up to the floor.
  line(paver, [[-10.2, 7], [-3.9, 8.3], [2.5, 7.2], [25.4, 3.2]], 3.2, 0.06, step);
  slab(paver, -10.8, -4.6, -6.5, 7.2, 0.05, step);
  sheet(paver, [[-4.6, 4.6], [3.4, 4.6], [3.4, 6.6], [-4.6, 8]], 0.05, step);
  sheet(paver, [[3.4, 4.6], [15, 4.3], [15, 5], [3.4, 6.6]], 0.05, step);
  pavilion(0, 0, 3.75, 3);
  pavilion(9.3, 0.2, 3.1, 3);
  if (far) return s;
  // The ramp with steel rails on the side of the entrance, then beds edged with rough stone.
  const high = [[-8.6, 0.1], [-3.9, floor]];
  for (const e of [-1, 1]) s.quad("stone #8f8c86", ...[[high[0], e], [high[1], e]].flatMap(([[x, up], side]) => [[x, up, side * 0.75], [x, -0.3, side * 0.75]]).map((p, i, all) => all[e < 0 ? [0, 1, 3, 2][i] : [1, 0, 2, 3][i]]));
  s.quad("stone #a3a09a", [-8.6, 0.1, 0.75], [-3.9, floor, 0.75], [-3.9, floor, -0.75], [-8.6, 0.1, -0.75]);
  for (const e of [-1, 1]) {
    const z = e * 0.8, rail = (up) => high.map(([x, h]) => [x, h + up, z]);
    for (const up of [0.55, 0.95]) s.bar(steel, ...rail(up), 0.045);
    for (let i = 0; i <= 3; i++) { const t = i / 3, x = -8.6 + 4.7 * t, h = 0.1 + (floor - 0.1) * t; s.bar(steel, [x, h - 0.1, z], [x, h + 0.95, z], 0.045); }
  }
  /** A round bush, `r` meters wide to each side and a little higher than that. */
  const bush = (x, y, r, up, n) => {
    const [, low] = spot([x, y]), ring = (k, h) => Array.from({ length: 9 }, (_, j) => { const a = n + (j * PI) / 4.5, q = r * k * (1 + 0.09 * sin(j * 2.3 + n)); return [x + q * cos(a), low + up + h, -(y + q * sin(a))]; });
    s.skin(["planting #4f7a34", "planting #6b8f3d", "planting #3f6540"][n % 3], [ring(0.75, -0.1), ring(1, r * 0.5), ring(0.86, r), ring(0.42, r * 1.32)]);
  };
  const bed = (x0, x1, y0, y1, seed) => {
    const middle = (y0 + y1) / 2, [x, y, z] = spot([(x0 + x1) / 2, middle]);
    s.box("ashlar #b59a7d", x, z, x1 - x0, y1 - y0, y - 0.3, y + 0.34);
    for (let i = 0; i * 0.85 < x1 - x0 - 0.5; i++) bush(x0 + 0.5 + i * 0.85, middle + 0.12 * sin(i * 5 + seed), min(0.52 + 0.16 * sin(seed + i * 2.4), (y1 - y0) / 2), 0.34, i + seed);
  };
  bed(-8.2, -4.3, 1.1, 2.5, 1);
  bed(-8.2, -4.3, -2.6, -1.1, 2);
  bed(-3.4, 3.4, 4.0, 5.0, 3);
  bed(6.4, 12.2, 3.5, 4.3, 4);
  // Ferns and low shrubs under the palms on the other side of the path.
  for (let i = 0; i < 26; i++) { const x = -9 + i * 1.15, y = (x < -3.9 ? 7 + (x + 10.2) * 0.206 : x < 2.5 ? 8.3 - (x + 3.9) * 0.172 : 7.2 - (x - 2.5) * 0.175) + 2.5 + 0.7 * sin(i * 2.3); bush(x, y, 0.72 + 0.28 * sin(i * 1.7), 0, i); }
  return s;
}

// Clipped hedges at the foot of the apartment blocks, and the paving at the top of the old jetty's steps.
const JETTY = [-27.47125, 153.03464];
const BLOCKS = ["w50544661", "w26253829", "w50544665", "w50544664", "w50544659", "w683621114", "w50127163", "w50127161"];
function hedges(far) {
  const s = structure(), { spot, line, slab } = ground(s, JETTY), scene = read("scene"), { exact } = project(read("place").center), [x0, y0] = exact({ lat: JETTY[0], lon: JETTY[1] });
  const pairs = (row, n = 0) => Array.from({ length: (row.length - n) / 2 }, (_, i) => row.slice(n + 2 * i, n + 2 * i + 2)), local = ([x, y]) => [(x - x0) / 2, (y - y0) / 2], map = ([x, y]) => [x * 2 + x0, y * 2 + y0];
  const house = within(scene.buildings.map((b) => pairs(b, 2))), street = onRoads(scene.roads.map((r) => [r[0] + 1, pairs(r, 1)]));
  const path = onRoads(read("footpaths").paths.map(([, , [lat, lon, ...steps], wide]) => {
    let [a, b] = [lat, lon];
    return [wide + 1, [[a, b], ...pairs(steps).map(([c, d]) => [(a += c), (b += d)])].map(([a, b]) => exact({ lat: a / 1e6, lon: b / 1e6 }))];
  }));
  const free = (p) => !house(map(p)) && !street(map(p)) && !path(map(p));
  /** One straight hedge, clipped flat with soft shoulders. */
  function hedge(a, b, wide, high, color) {
    const long = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, ceil(long / (far ? 12 : 3))), side = [(-(b[1] - a[1]) / long) * wide, ((b[0] - a[0]) / long) * wide];
    const profile = far ? [[0.5, -0.3], [0.45, 1], [-0.45, 1], [-0.5, -0.3]] : [[0.48, -0.3], [0.52, 0.7], [0.36, 1], [-0.36, 1], [-0.52, 0.7], [-0.48, -0.3]];
    const ring = (i) => profile.map(([k, up]) => spot([a[0] + ((b[0] - a[0]) * i) / n - side[0] * k, a[1] + ((b[1] - a[1]) * i) / n - side[1] * k], up * high));
    for (let i = 0; i < n; i++) { const p = ring(i), q = ring(i + 1); for (let k = 0; k + 1 < p.length; k++) s.quad(color, p[k], q[k], q[k + 1], p[k + 1]); }
    for (const [r, back] of [[ring(0), false], [ring(n), true]]) for (let k = 1; k + 1 < r.length; k++) s.tri(color, ...(back ? [r[0], r[k + 1], r[k]] : [r[0], r[k], r[k + 1]]));
  }
  const greens = ["planting #6f9a3c", "planting #5b8636", "planting #7ca344"];
  for (const id of BLOCKS) {
    const row = scene.buildings.find((b) => b[0] === id);
    if (!row) throw new Error(`${id} isn't on the map.`);
    const ring = pairs(row, 2).map(local), turn = Math.sign(ring.reduce((t, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return t + x * v - u * y; }, 0));
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], long = hypot(b[0] - a[0], b[1] - a[1]);
      if (long < 4) return;
      const dir = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], out = [dir[1] * turn * 1.6, -dir[0] * turn * 1.6], parts = ceil(long / 16);
      for (let k = 0; k < parts; k++) {
        const [from, to] = [(long * k) / parts + 0.9, (long * (k + 1)) / parts - 0.9].map((t) => [a[0] + dir[0] * t + out[0], a[1] + dir[1] * t + out[1]]);
        if ([0, 0.25, 0.5, 0.75, 1].every((t) => free([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]))) hedge(from, to, 1.15, 0.95 + 0.12 * ((i + k) % 3), greens[(i + k) % 3]);
      }
    });
  }
  // From the street to the steps: pale pebble paving with dark bands, between two hedges.
  const way = track([[14, 7], [-2.6, 6.9], [-15.6, 4.3]]), wide = 2.9, along = (t, d) => way.at(t, d), step = far ? 8 : 2;
  const centre = Array.from({ length: ceil(way.length / 5) + 1 }, (_, i) => along(min(way.length, i * 5)));
  line("stone #aaa69b", centre, wide * 2, 0.1, step);
  if (!far) for (const [t, lean] of [[3, 1.4], [9.5, -1.6], [16, 1.2], [22, -1.8], [27, 0.8]]) line("paint #3b3e40", [along(t - lean, -wide), along(t + lean, wide)], 1.1, 0.16, 1);
  for (const [from, to, d, color, high] of [[2, 27, 3.6, "planting #86ad3a", 1.05], [3, 14, -3.6, greens[1], 0.9], [18, 27, -3.6, greens[0], 0.9]])
    for (let t = from; t < to; t += 5) hedge(along(t, d), along(min(to, t + 5), d), 1.25, high, color);
  return s;
}

const add = (id, draw, data) => (!only.length || only.includes(data.pick)) && put("brisbane-gardens", draw, { id, land: true, hollow: true, open: true, terrainFit: true, ...data });
await add("gardens-point-court", court, { pick: "court", at: COURT, building: "w1155354288", name: "Gardens Point sports court",
  notes: "The outline and the two hoops follow OpenStreetMap, and the lines follow the rules of the games. The color, the other lines, the benches and the lamp are estimated from a photo by jernejk." });
await add("botanic-gardens-pavilions", pavilions, { pick: "pavilions", at: CAFE, building: "w482481165", name: "Pavilions at the Gardens cafe",
  notes: "The path and the former curator's house follow OpenStreetMap. The two pavilions, their place between them, the ramp and the beds are estimated from a photo by jernejk." });
await add("kangaroo-point-gardens", hedges, { pick: "hedges", at: JETTY, building: "w380521817", name: "Gardens at Kangaroo Point",
  notes: "The buildings and the paths follow OpenStreetMap. The hedges around them and the paving bands are estimated from a photo by jernejk." });
