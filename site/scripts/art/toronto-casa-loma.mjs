// Casa Loma, Toronto. Original geometry from the OSM outline, City Archives elevations,
// Ontario surface and ground LiDAR, and the City's heritage description.
// Run with: node site/scripts/art/toronto-casa-loma.mjs places/ca/toronto
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, max, min, round } = Math;
const STONE = "ashlar #a89a83", TRIM = "stone #c5b99f", BASE = "stone #908773";
const TILE = "slate #8d584b", RIDGE = "stone #77473c", LEAD = "lead #545653";
const GLASS = "glass #3d4948", PANE = "glass #647878", DOOR = "paint #4d3d30", METAL = "metal #505452";
const FLOOR = "stone #9c927d", k = masonry(), { s } = k;
const AT = [43.6781, -79.40938];
const GROUND = -6;

// Heights are above the castle's upper terrace. Plan coordinates are in metres
// along the castle's own nearly east–west and north–south wall alignments.
const rect = (a, b, c, d) => box(a, b, -d, -c);
function plan(points) {
  return points.map(([x, z]) => [x, -z]).reverse();
}
function circle(x, z, r, count = 24, angle = 0) {
  return Array.from({ length: count }, (_, i) => {
    const a = angle + (i * 2 * PI) / count;
    return [x + r * cos(a), -z + r * sin(a)];
  });
}
const NORMAN = { x: -30.9, z: 7.0, plan: circle(-30.9, 7.0, 4.93, 24, PI / 24), wallTop: 22.1 };
const SCOTTISH = { x: 19.3, z: 15.2, plan: circle(19.3, 15.2, 4.57, 24, PI / 24), wallTop: 22.4 };

const wings = [
  { id: "central", p: rect(-25.7, 7.0, -9.1, 11.9), eave: 12.05, rows: [[1.0, 2.6], [7.15, 2.65]], roof: [-25.7, 7.0, -8.8, 11.9, 12.05, 17.55, "x"] },
  { id: "west", p: rect(-30.8, -17.6, -9.2, 11.9), eave: 15.85, rows: [[1.2, 2.8], [6.1, 2.65], [11.9, 2.15]], roof: [-30.8, -17.6, -8.8, 11.5, 15.85, 21.4, "z"] },
  { id: "west-front", p: rect(-29.95, -19.4, 11.55, 14.7), eave: 15.65, rows: [[1.15, 3.0, 1.15], [6.55, 2.38], [11.95, 2.4]], pitch: 3.5, parapet: 1.03 },
  { id: "northwest", p: plan([[-33.8, -16.4], [-31.4, -19.15], [-26.8, -19.15], [-24.6, -17.4], [-19.2, -17.4], [-19.2, -8.5], [-33.8, -8.5]]), eave: 10.95, rows: [[1.05, 3.15, 0.8], [5.45, 2.55]], parapet: 0.95, roof: [-31.2, -21.7, -16.0, -8.5, 10.95, 15.6, "x"] },
  { id: "north-bay", p: plan([[-21.4, -15.0], [-19.85, -16.15], [-15.05, -16.15], [-13.6, -15.0], [-13.6, -8.5], [-21.4, -8.5]]), eave: 15.45, base: 3.55, rows: [[4.55, 4.55], [11.4, 2.8]], wide: 2.25, parapet: 1.0 },
  { id: "north-arcade", p: rect(-4.6, 4.95, -15.0, -8.85), eave: 12, rows: [[0.55, 5.12, 1.22], [7.0, 3.13, 1]], wide: 2.5, pitch: 3.2, parapet: 0.87 },
  { id: "great-bay-west", p: plan([[-15.55, 11.6], [-10.0, 11.6], [-10.0, 14.35], [-10.8, 15.15], [-14.75, 15.15], [-15.55, 14.35]]), eave: 11.76, rows: [[0.9, 4.45, 0.58], [5.62, 3.5, 0.71]], wide: 2.8, pitch: 4, parapet: 0.76 },
  { id: "great-bay-east", p: plan([[-4.0, 11.6], [1.55, 11.6], [1.55, 14.35], [0.75, 15.15], [-3.2, 15.15], [-4.0, 14.35]]), eave: 11.76, rows: [[0.9, 4.45, 0.58], [5.62, 3.5, 0.71]], wide: 2.8, pitch: 4, parapet: 0.76 },
  { id: "east", p: rect(4.45, 20.0, -5.8, 14.8), eave: 15.6, rows: [[1.1, 2.8, 0.76], [7.1, 2.75], [11.6, 2.15]], roof: [4.45, 19.9, -5.8, 14.8, 15.6, 23.0, "z"] },
  { id: "east-front", p: rect(4.0, 16.1, 12.85, 15.55), eave: 15.45, rows: [[7.30, 2.65, 0.56], [11.82, 2.18]], parapet: 1.0 },
  { id: "east-guest", p: rect(5.1, 19.7, -24.75, -5.7), eave: 11.9, rows: [[1.1, 2.7], [6.95, 2.5]], roof: [5.1, 19.7, -24.75, -5.7, 11.9, 19.8, "z"], parapet: 0.95 },
  { id: "staff", p: rect(19.6, 22.0, -23.7, -13.8), eave: 8.3, rows: [[1.0, 2.7], [4.8, 2.1]], parapet: 0.62 },
  { id: "west-terrace", p: rect(-34.7, -27.7, -8.55, 3.65), eave: 6.2, rows: [[0.85, 4.4, 1.15]], wide: 1.8, parapet: 1.0 },
  { id: "garden-loggia", p: rect(4.7, 16.5, 15.42, 20.05), eave: 5.95, rows: [[0.25, 4.35, 1.06]], pitch: 3.45, wide: 2.22, parapet: 0.72 },
  { id: "entrance-tower", p: rect(-11.2, -4.16, -15.9, -8.8), eave: 24.75, rows: [[8.35, 2.14], [13.0, 2.0], [17.7, 1.13]], wide: 1.28, parapet: 1.6 },
];

function capStrip(f, u0, u1, y0, y1, d = 0.13) {
  k.block(TRIM, f, u0, u1, y0, y1, -0.36, d);
}

function battlements(p, y, height, pitch = 1.57, omit = () => false) {
  for (const f of sides(p)) {
    const half = f.long / 2, n = max(1, round(f.long / pitch)), step = f.long / n;
    k.mould(TRIM, f, -half, half, [[0, y - 0.23], [0.12, y - 0.07], [0.12, y + 0.065], [0.04, y + 0.13]]);
    for (let i = 0; i < n; i++) {
      const a = -half + i * step, b = a + step;
      if (omit(f, (a + b) / 2)) continue;
      k.block(STONE, f, a, b, y, y + height * 0.45, -0.42, 0);
      const lo = a + step * 0.22, hi = b - step * 0.22;
      k.block(STONE, f, lo, hi, y + height * 0.45, y + height - 0.12, -0.42, 0);
      capStrip(f, lo - 0.055, hi + 0.055, y + height - 0.12, y + height, 0.045);
    }
  }
}

function glazing(f, u, y, wide, tall, rise = 0, material = GLASS, lights = wide > 2 ? 3 : 2) {
  const a = u - wide / 2, b = u + wide / 2;
  return { u0: a, u1: b, y0: y, y1: y + tall, deep: 0.31, arch: Boolean(rise), rise, side: TRIM, fill(h, depth) {
    const head = h.y1 - rise;
    k.pane(material, f, a, b, y, head, depth);
    if (rise) {
      const at = (i) => { const [du, dy] = bow(wide / 2, rise, i / 10); return f.at(u + du, head + dy, depth); };
      for (let i = 0; i < 10; i++) s.tri(material, f.at(u, head, depth), at(i + 1), at(i));
      const edge = (i, extra) => {
        const [du, dy] = bow(wide / 2 + extra, rise + extra, i / 10);
        return f.at(u + du, head + dy, 0.065);
      };
      for (let i = 0; i < 10; i++) s.quad(TRIM, edge(i, 0), edge(i + 1, 0), edge(i + 1, 0.15), edge(i, 0.15));
    } else {
      k.block(TRIM, f, a - 0.13, b + 0.13, head, head + 0.12, 0, 0.065);
    }
    k.block(TRIM, f, a - 0.17, b + 0.17, y - 0.16, y, 0, 0.16);
    k.pane(TRIM, f, a - 0.12, a, y, head, 0.054);
    k.pane(TRIM, f, b, b + 0.12, y, head, 0.054);
    for (let i = 1; i < lights; i++) {
      const at = a + (i * wide) / lights;
      k.pane(TRIM, f, at - 0.041, at + 0.041, y, head, depth + 0.012);
    }
    if (lights < 2) return;
    for (let v = y + 0.52; v < head - 0.18; v += 0.52) k.pane(TRIM, f, a, b, v, v + 0.045, depth + 0.014);
    if (rise) k.pane(TRIM, f, a, b, head - 0.06, head + 0.035, depth + 0.015);
  } };
}

function gable([x0, x1, z0, z1, bottom, top, axis], trim = true) {
  const m = (a, b) => (a + b) / 2, e = 0.18;
  const g = (axis === "x")
    ? [[x0, bottom, z1], [x1, bottom, z1], [x0, top, m(z0, z1)], [x1, top, m(z0, z1)], [x0, bottom, z0], [x1, bottom, z0]]
    : [[x1, bottom, z1], [x1, bottom, z0], [m(x0, x1), top, z1], [m(x0, x1), top, z0], [x0, bottom, z1], [x0, bottom, z0]];
  const [a, b, c, d, p, q] = g;
  s.quad(TILE, a, b, d, c);
  s.quad(TILE, c, d, q, p);
  s.tri(STONE, a, c, p);
  s.tri(STONE, q, d, b);
  // The separate cap casts a shadow along the terracotta ridge.
  s.bar(RIDGE, c, d, 0.22, 0.13);
  if (trim) for (const [u, v] of [[a, c], [c, p], [b, d], [d, q]]) s.bar(TRIM, u, v, e, 0.15);
}

const towerBlocks = [{ p: NORMAN.plan, eave: NORMAN.wallTop }, { p: SCOTTISH.plan, eave: SCOTTISH.wallTop }];
function covered(block, [x, , z], y) {
  return [...wings, ...towerBlocks].some((other) => other !== block && other.eave > y + 0.05 && inside([x, -z], other.p));
}

for (const wing of wings) {
  const base = wing.base ?? GROUND;
  for (const f of sides(wing.p)) {
    const half = f.long / 2, n = max(1, round(f.long / (wing.pitch ?? 3.2))), step = f.long / n, holes = [];
    for (const [y, h, rise] of wing.rows) for (let i = 0; i < n && f.long > 1.5; i++) {
      const u = -half + step * (i + 0.5), wide = min(wing.wide ?? 1.52, step - 0.42);
      if (covered(wing, f.at(u, 0, 0.27), y + h / 2)) continue;
      holes.push(glazing(f, u, y, wide, h, rise));
    }
    k.wall(STONE, f, -half, half, base, wing.eave, 0, holes);
    if (base < 0) k.mould(BASE, f, -half, half, [[0.20, base + 0.01], [0.20, 0.24], [0.12, 0.52], [0, 0.57]]);
    if (f.long > 4.2) k.mould(TRIM, f, -half, half, [[0, wing.eave - 0.37], [0.14, wing.eave - 0.27], [0.14, wing.eave - 0.18], [0.02, wing.eave - 0.1]]);
  }
  if (wing.base > 0) k.ledge(TRIM, wing.p, [[-0.65, base - 0.72], [-0.4, base - 0.45], [-0.15, base - 0.25], [0.1, base + 0.12]]);
  k.lid(LEAD, wing.p, wing.eave);
  if (wing.roof) gable(wing.roof);
  if (wing.parapet) battlements(wing.p, wing.eave, wing.parapet, 1.59, (f, u) => covered(wing, f.at(u, 0, 0.25), wing.eave + 0.3));
  if (wing.id === "central") battlements(wing.p, wing.eave, 0.62, 1.46, (f, u) => {
    return f.out[1] > -0.5 || covered(wing, f.at(u, 0, 0.25), wing.eave - 0.4);
  });
}

function towerWalls(tower, r, low, high, rows, facets = 24) {
  const p = circle(tower.x, tower.z, r, facets, PI / facets);
  for (const [i, f] of sides(p).entries()) {
    const half = f.long / 2, holes = [];
    for (const [y, tall, wide, spacing, stagger, arch] of rows) {
      if (i % spacing !== stagger || covered({ p: tower.plan }, f.at(0, 0, 0.22), y + tall / 2)) continue;
      holes.push(glazing(f, 0, y, min(f.long - 0.18, wide), tall, arch, GLASS, wide < 0.65 ? 1 : 2));
    }
    k.wall(STONE, f, -half, half, low, high, 0, holes);
  }
  return p;
}

function radialCopy(tower, r, y, material, width, height, count = 24) {
  for (let i = 0; i < count; i++) {
    const a = (2 * i * PI) / count, out = [cos(a), 0, sin(a)], at = [tower.x + r * out[0], y, tower.z + r * out[2]];
    const b = [at[0] + 0.31 * out[0], at[1] + height, at[2] + 0.31 * out[2]];
    s.bar(material, at, b, width, 0.32);
  }
}

function chimney(x, z, width, depth, base, top) {
  const footing = rect(x - width / 2, x + width / 2, z - depth / 2, z + depth / 2);
  const shaft = grow(footing, -0.12), collar = top - 0.52;
  s.skin(STONE, [lift(footing, base), lift(footing, base + 0.8), lift(shaft, base + 1.12), lift(shaft, collar)], { cap: false });
  for (const f of sides(shaft)) {
    const half = f.long / 2;
    if (f.long < 0.38) continue;
    k.row(TRIM, f, -half + 0.09, half - 0.09, 0.32, 0.075, base + 1.17, collar - 0.08, 0, 0.041);
  }
  k.ledge(TRIM, shaft, [[0, collar], [0.20, collar + 0.19], [0.20, top - 0.19], [0.08, top - 0.18], [0.08, top - 0.11]]);
  for (const dx of [-0.28, 0, 0.28]) k.turned(BASE, x + dx * width, -z, [[0.097, top - 0.15], [0.097, top]], 8);
  k.lid(BASE, grow(shaft, 0.075), top - 0.115);
}

// The western Norman Tower has an open battlement around the fluted chimney,
// rather than the conical skyline of the Scottish Tower at the other end.
{
  const { x, z } = NORMAN;
  towerWalls(NORMAN, 4.93, GROUND, 22.1, [
    [0.9, 3.15, 1.0, 2, 0, 0.6], [6.5, 2.47, 1.02, 3, 1],
    [11.2, 2.55, 1.06, 3, 1], [15.7, 1.04, 0.34, 6, 2], [19.45, 1.08, 0.34, 6, 3],
  ]);
  k.turned(BASE, x, -z, [[5.13, GROUND + 0.01], [5.13, 0.26], [4.94, 0.66]], 32);
  const crown = circle(x, z, 5.32, 24, PI / 24);
  k.ledge(TRIM, NORMAN.plan, [[0, 21.68], [0.12, 21.9], [0.39, 22.22], [0.39, 22.49]]);
  radialCopy(NORMAN, 4.92, 21.5, TRIM, 0.21, 0.55);
  k.turned(STONE, x, -z, [[5.31, 22.3], [5.31, 24.3]], 24);
  battlements(crown, 24.2, 1.79, 1.34);
  k.lid(LEAD, circle(x, z, 4.99), 24.28);
  chimney(x + 0.48, z - 0.28, 1.97, 1.65, 24.12, 32.6);
}

// Four main forms on the east: a shaft, broad corbelled walk, upper lantern,
// and ribbed cone. The LiDAR return at the tip is 39.9 m above ground.
{
  const { x, z } = SCOTTISH;
  towerWalls(SCOTTISH, 4.57, GROUND, 22.4, [
    [0.6, 3.65, 1.2, 2, 0, 0.47], [4.6, 6.9, 1.55, 2, 0, 1.4],
    [12.0, 2.66, 1.12, 4, 0], [19.1, 1.06, 0.35, 4, 2],
  ]);
  k.ledge(TRIM, SCOTTISH.plan, [[0, 11.5], [0.20, 11.63], [0.18, 11.8], [0, 11.86]]);
  const lower = circle(x, z, 5.85, 24, PI / 24);
  k.ledge(TRIM, SCOTTISH.plan, [[0, 22.35], [0.26, 22.65], [0.61, 23.2], [0.98, 23.64], [1.26, 23.88]]);
  radialCopy(SCOTTISH, 4.62, 22.45, TRIM, 0.25, 1.04);
  radialCopy(SCOTTISH, 5.24, 23.13, TRIM, 0.28, 0.48);
  k.turned(STONE, x, -z, [[5.86, 23.74], [5.86, 26.0]], 24);
  battlements(lower, 25.68, 1.72, 1.56);
  for (const [dx, dz] of [[-4.8, 1.95], [1.91, 4.8], [4.81, -1.94], [-1.96, -4.79]]) {
    const p = rect(x + dx - 0.54, x + dx + 0.54, z + dz - 0.55, z + dz + 0.55);
    k.ledge(TRIM, p, [[-0.36, 20.20], [-0.19, 20.92], [0.06, 21.73], [0.16, 22.14]]);
    s.skin(STONE, [lift(grow(p, 0.12), 22.1), lift(grow(p, 0.12), 27.75)], { cap: false });
    s.skin(TRIM, [lift(grow(p, 0.19), 27.68), lift(grow(p, 0.19), 27.91)]);
  }
  k.turned(LEAD, x, -z, [[5.32, 25.73], [4.75, 27.35], [3.22, 29.56]], 32);
  const ring = towerWalls(SCOTTISH, 3.23, 29.53, 32.25, [[29.96, 0.99, 0.62, 2, 0]]);
  battlements(ring, 32.24, 1.55, 1.26);
  k.turned(LEAD, x, -z, [[2.98, 32.6], [2.34, 34.32], [1.34, 36.65], [0.37, 39.1], [0.06, 39.74]], 32);
  for (let i = 0; i < 16; i++) {
    const angle = (i * PI) / 8, at = (r, y) => [x + r * cos(angle), y, z + r * sin(angle)];
    s.bar(METAL, at(2.99, 32.64), at(2.34, 34.34), 0.032);
    s.bar(METAL, at(2.34, 34.34), at(1.35, 36.65), 0.032);
    s.bar(METAL, at(1.35, 36.65), at(0.38, 39.11), 0.027);
  }
  k.turned(METAL, x, -z, [[0.08, 39.5], [0.08, 39.83], [0.16, 39.95], [0.015, 40]], 12);
}

// Entrance porte cochère: three open arches beneath a crenellated roof.
{
  const p = rect(-11.35, -4.08, -22.42, -15.7);
  for (const f of sides(p)) {
    const h = f.long / 2, aperture = h - 0.91, tall = 4.97, rise = 1.23;
    const holes = f.out[1] < -0.5 ? [] : [{
      u0: -aperture, u1: aperture, y0: 0.19, y1: tall, arch: true, rise, deep: 0.61, open: true, side: TRIM,
    }];
    k.wall(STONE, f, -h, h, 0.19, 6.15, 0, holes);
    if (!holes.length) continue;
    for (const u of [-aperture, aperture]) k.block(TRIM, f, u - 0.105, u + 0.105, 0.20, tall - rise, 0, 0.19);
    const at = (i, e) => { const [u, y] = bow(aperture + e, rise + e, i / 10); return f.at(u, tall - rise + y, 0.16); };
    for (let i = 0; i < 10; i++) s.quad(TRIM, at(i, 0), at(i + 1, 0), at(i + 1, 0.19), at(i, 0.19));
  }
  k.lid(FLOOR, p, 0.21);
  k.lid(LEAD, p, 6.15);
  k.lid(BASE, p, 5.48, true);
  battlements(p, 6.08, 0.79, 1.22);
  const front = sides(p).find((f) => f.out[1] > 0.5);
  k.slab(TRIM, front, [[-0.58, 5.25], [0.58, 5.25], [0.58, 6.55], [0, 7.23], [-0.58, 6.55]], 0, 0.16);
  const doorTop = Array.from({ length: 11 }, (_, i) => {
    const [u, y] = bow(1.52, 0.85, 1 - i / 10);
    return [u, 3.05 + y];
  });
  k.slab(DOOR, front, [[-1.52, 0.19], [1.52, 0.19], ...doorTop], -6.62, -6.51);
  const tower = wings.find(({ id }) => id === "entrance-tower");
  k.ledge(TRIM, tower.p, [[0, 23.5], [0.20, 23.76], [0.36, 24.05], [0.39, 24.48], [0.24, 24.75]]);
  for (const f of sides(tower.p)) k.row(TRIM, f, -f.long / 2, f.long / 2, 0.45, 0.18, 23.75, 24.34, 0, 0.25);
  const street = sides(tower.p).find((f) => f.out[1] > 0.5);
  for (const u of [-3.14, 3.14]) k.block(TRIM, street, u - 0.14, u + 0.14, 6.2, 23.55, 0, 0.16);
  for (const [x, z] of [[-11.1, -15.78], [-4.26, -15.78], [-11.1, -9.0], [-4.26, -9.0]]) {
    k.turned(TRIM, x, -z, [[0.16, 25.28], [0.16, 26.39], [0.23, 26.61], [0.035, 27.05]], 8);
  }
}

// The conservatory keeps its long room, apsidal end and divided arched windows.
{
  const x = 34.45, z = 1.18, r = 5.05;
  const end = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6 - 0.5) * PI;
    return [x + r * cos(a), z + r * sin(a)];
  });
  const p = plan([[19.75, z - r], ...end, [19.75, z + r]]);
  const y = 6.22;
  for (const f of sides(p)) {
    const half = f.long / 2, segments = max(1, round(f.long / 3.25)), step = f.long / segments, holes = [];
    for (let i = 0; i < segments; i++) {
      const u = -half + step * (i + 0.5);
      if (!covered(null, f.at(u, 0, 0.27), 3)) holes.push(glazing(f, u, 0.68, min(2.15, step - 0.5), 4.55, 0.82, PANE, 3));
    }
    k.wall(STONE, f, -half, half, GROUND, y, 0, holes);
    for (let i = 0; i <= segments; i++) {
      const q = -half + i * step;
      capStrip(f, q - 0.087, q + 0.087, 0.42, 5.65, 0.12);
    }
    k.mould(TRIM, f, -half, half, [[0, 0.14], [0.18, 0.34], [0.18, 0.50], [0, 0.65]]);
  }
  battlements(p, y - 0.28, 0.73, 1.34);
  k.lid(LEAD, p, y);
  const frame = rect(23.2, 34.8, -1.78, 4.1), inset = rect(24.1, 33.9, 0.88, 1.44);
  s.skin(PANE, [lift(frame, y + 0.23), lift(inset, 8.13)]);
  const rails = lift(frame, y + 0.27), ridge = lift(inset, 8.17);
  for (const [a, b, c, d] of [[rails[0], rails[1], ridge[0], ridge[1]], [rails[3], rails[2], ridge[3], ridge[2]]]) {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, lerp = (p0, p1) => p0.map((n, v) => n + (p1[v] - n) * t);
      s.bar(METAL, lerp(a, b), lerp(c, d), 0.085);
    }
  }
}

// Fluted chimney clusters, two small garden turrets and the stepped east gable.
for (const [x, z, w, d, a, b] of [
  [-22.7, 0.0, 1.49, 1.0, 17.5, 23.15], [-7.4, -0.6, 1.33, 1.2, 16.0, 20.65],
  [-16.6, -10.5, 1.17, 0.95, 12.85, 18.94], [8.8, -7.5, 1.3, 1.05, 15.7, 23.28],
  [12.3, 7.95, 1.92, 1.28, 21.89, 31.94], [14.5, -21.72, 1.54, 1.14, 17.5, 24.0],
  [18.6, -10.65, 1.20, 1.05, 12.9, 19.22], [-27.8, -13.0, 1.3, 0.98, 13.9, 18.34],
]) chimney(x, z, w, d, a, b);

for (const [x, z, r, start, top] of [[-29.83, 14.73, 0.77, 9.7, 21.58], [-19.06, 14.67, 1.17, 5.1, 23.12], [5.35, 14.89, 1.34, 5.5, 24.10]]) {
  k.turned(TRIM, x, -z, [[0.18, start - 1.0], [r * 0.63, start], [r, start + 0.68]], 10);
  k.turned(STONE, x, -z, [[r, start + 0.68], [r, top - 2.32]], 10);
  k.turned(TRIM, x, -z, [[r + 0.14, top - 2.38], [r + 0.14, top - 2.22]], 10);
  const head = circle(x, z, r + 0.06, 10);
  if (x < -20 || x > 0) {
    k.turned(TILE, x, -z, [[r + 0.19, top - 2.2], [0.04, top]], 12);
  } else {
    k.lid(LEAD, head, top - 2.25);
    battlements(head, top - 2.25, 1.26, 0.84);
    for (const f of sides(head).filter((_, index) => index % 2 === 0)) {
      const [a, , b] = f.at(0, 0);
      k.turned(TRIM, a, -b, [[0.115, top - 2.1], [0.115, top - 0.64], [0.22, top - 0.43], [0.02, top - 0.09]], 8);
    }
  }
}
{
  const f = sides(rect(6.65, 17.65, 14.52, 14.77)).find((side) => side.out[1] < -0.5);
  const steps = [[-5.5, 15.4], [5.5, 15.4], [5.5, 19.05]];
  for (let i = 0; i < 6; i++) {
    const x = 5.5 - (i + 1) * 0.87, y = 19.05 + (i + 1) * 0.72;
    steps.push([x, y - 0.72], [x, y]);
  }
  steps.push(...steps.slice(2).reverse().map(([x, y]) => [-x, y]));
  k.slab(STONE, f, steps, -0.2, 0.13);
  for (let i = 2; i < steps.length - 1; i++) s.bar(TRIM, f.at(...steps[i], 0.12), f.at(...steps[i + 1], 0.12), 0.16);
}

// Upper terrace and its paired descent toward the south garden.
{
  const p = plan([[-36.35, 6.2], [-33.8, 6.2], [-28.0, 11.4], [33.3, 8.5], [31.3, 17.45], [28.5, 21.64], [16.5, 22.7], [-35.7, 22.7], [-38.6, 17.6]]);
  s.skin(BASE, [lift(p, GROUND), lift(p, -0.13)], { cap: false });
  k.lid(FLOOR, p, -0.13);
  battlements(p, -0.13, 0.68, 1.45, (f, u) => {
    const [x, , z] = f.at(u, 0);
    return z < 17.2 || (z > 22 && x > -13.6 && x < 2.6);
  });
  for (let i = 0; i < 9; i++) {
    const y = -0.38 - 0.28 * i, z = 22.78 + 0.41 * i;
    s.box(FLOOR, -5.38, z, 5.0, 0.55, GROUND, y);
  }
  for (const [x, z] of [[-15.4, 21.8], [4.35, 22.2]]) {
    k.turned(TRIM, x, -z, [[0.28, -0.12], [0.28, 0.43], [0.40, 0.48], [0.27, 0.67], [0.06, 0.91]], 8);
  }
}
k.turn(18.4);

const [folder, asset] = process.argv.slice(2);
if (!folder) throw new Error("Give a place folder, or --glb followed by the output file.");
if (folder === "--glb") {
  if (!asset) throw new Error("Give an output file after --glb.");
  writeFileSync(asset, k.save());
} else {
  const tmp = asset ? undefined : mkdtempSync(join(tmpdir(), "casa-loma-"));
  const target = asset ?? join(tmp, "casa-loma.glb");
  try {
    writeFileSync(target, k.save());
    await addLandmark(folder, target, {
      id: "casa-loma", name: "Casa Loma", building: "w198471666", at: AT, by: "gdilla",
      source: "https://www.openstreetmap.org/way/198471666", license: "ODbL-1.0", credit: "© OpenStreetMap contributors",
      notes: "Original geometry from the OSM outline, Toronto Archives elevations and Ontario's 0.5 m GTA 2023 LiDAR. The heights of the Scottish Tower, Norman Tower chimney, North Tower and principal roofs follow the survey. Window trim and roof colors are estimated. See SOURCES.md.",
    }, console.log);
  } finally {
    if (tmp) rmSync(tmp, { recursive: true });
  }
}
