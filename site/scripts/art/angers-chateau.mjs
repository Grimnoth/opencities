// Château d'Angers. Run after building the city and its ground:
//   node site/scripts/art/angers-chateau.mjs places/fr/angers
// Plans in metres east and north of AT. Heights are NGF, not heights above the
// courtyard. The moat falls by some 13 m on its way down to the Maine.
// See places/fr/angers/SOURCES.md for the survey, maps and photographs.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { around, bays, london, mix, side } from "./london-kit.mjs";
import { bow } from "./masonry.mjs";
import { round } from "./tools.mjs";

const AT = [47.4701, -0.56];
const { atan2, cos, sin, PI } = Math;
// Blue-grey schist stays cool even in the warm light on the tuffeau.
const schist = "ashlar #343943", base = "ashlar #303338", band = "ashlar #c9aa7f", pale = "ashlar #d9c9ad";
const lime = "stone #e5d7bd", cap = "stone #b6a48b", slate = "slate #495365", shadow = "paint #383433", glass = "glass #455262";
const walk = "stone #c8b9a2", earth = "stone #a39886", gravel = "stone #d1c3a9", hedge = "paint #486036", lawn = "paint #778553";
const wood = "paint #634939", iron = "metal #33353b", vine = "paint #455929", roses = "paint #ae5748", leaves = "paint #6d813e";

// Centres fitted to the circular arcs of OSM way 126960332. The cadastre
// includes the batter. The shafts are smaller. Last two heights are the
// platform and its parapet, read separately in IGN's 50 cm surface model.
const towers = [
  // South-west curtain, beside the gallery.
  [-110, -4.6, 9.5, 6.55, 22.3, 51.8, 52.7],
  [-87.3, -21.5, 8.9, 6.25, 26.1, 52.2, 53.4],
  [-64.9, -37.9, 8.3, 5.85, 27.4, 53, 54.2],
  [-41.6, -52.7, 8.7, 6.15, 28.9, 53.9, 55],
  [-18, -68.1, 8.8, 6.25, 30.3, 54.7, 55.8],
  [9.8, -72.3, 9.6, 6.55, 29.9, 55.5, 56.7],
  [37.1, -77.3, 9.1, 6.35, 30.3, 56.4, 57.5],
  // The pale twin towers of the Porte des Champs, then the eastern wall.
  [68.7, -79.5, 10.7, 6.6, 31.7, 61.8, 64.7],
  [84.8, -84, 8.7, 6.25, 32.5, 61.7, 64.8],
  [104.1, -53.6, 9.1, 6.25, 33.8, 56.6, 58.8],
  [118.7, -29, 9.8, 6.1, 34.7, 56.7, 58.5],
  [101.5, -8.9, 9.1, 6.2, 35.3, 56.7, 58.2],
  [84.5, 10.4, 9.1, 6.2, 35.3, 56.7, 58.2],
  // Porte de Ville, last curtain and the Tour du Moulin.
  [68.1, 29.4, 8.2, 5.95, 35.6, 56.9, 59.8],
  [56.5, 39.6, 9.7, 6.3, 34.9, 56.9, 59.7],
  [38.9, 58.4, 9.2, 6.35, 34.4, 56.9, 58.5],
  [22.2, 79.4, 7.1, 5.95, 23.2, 65.3, 66.1],
];

// Build each tower from bands sharing vertices, so none of the pale courses
// flicker or pull away from the schist. Only the courtyard side is level.
function tower(d, i, far) {
  const [x, y, foot, r, moat, floor, top] = towers[i], count = far ? 12 : 40;
  const southGate = i === 7 || i === 8, townGate = i === 13 || i === 14;
  const summit = i === 16, lower = southGate || i === 10 ? pale : schist;
  const stone = i < 7 ? earth : walk, first = southGate ? 54 : i < 7 ? floor - 16 : summit ? 42 : 40.4;
  const ring = (w, z) => round(w, z, count, x, -y);
  const connect = (m, ...levels) => d.s.skin(m, levels.map(([w, z]) => ring(w, z)), { cap: false });
  const shoulder = Math.min(moat + 8.5, first - 0.3);
  connect(base, [foot, moat - 9], [foot, moat + 0.4], [r + 0.6, shoulder - 1.5]);
  connect(lower, [r + 0.6, shoulder - 1.5], [r, shoulder], [r, first]);
  // Scattered schist faces catch light at different angles. Carry the
  // same corners round the shaft rather than laying decals over the wall.
  const ledges = ["ashlar #3d4149", "ashlar #454851", "ashlar #4c5056"];
  const n = far ? (southGate ? 3 : 5) : southGate ? 6 : summit ? 8 : i < 7 ? 10 : 6;
  for (let b = 0; b < n; b++) {
    const z = mix(first, top - 0.35, b / n), next = mix(first, top - 0.35, (b + 1) / n);
    const line = next - (far ? 0.8 : i < 7 ? 0.41 : 0.52);
    connect(schist, [r, z], [r, line]);
    if (!far) for (let j = 0; j < count; j++) {
      const seed = i * 713 + b * 73 + j * 19;
      if (seed % 4 === 1) continue;
      const a = 2 * PI * j / count, step = 2 * PI / count;
      const point = (t, h, out) => {
        const r0 = r + out, u = mix(cos(a), cos(a + step), t), v = mix(sin(a), sin(a + step), t);
        return [x + r0 * u, h, -y - r0 * v];
      };
      const h = mix(z + 0.12, line - 0.28, (seed * 43 % 29) / 29), u = seed % 9 * 0.06;
      d.s.quad(ledges[seed % 3], point(u, h, 0.009), point(u + 0.43, h - 0.02, 0.01),
        point(u + 0.39, h + 0.17, 0.032), point(u + 0.04, h + 0.12, 0.035));
    }
    connect(band, [r, line], [r, next]);
  }
  connect(schist, [r, top - 0.35], [r, top - 0.19]);
  if (far) {
    connect(cap, [r, top - 0.19], [r, top], [r - 0.87, top]);
    connect(base, [r - 0.87, top], [r - 0.87, floor]);
    d.s.skin(stone, [ring(r - 0.87, floor)]);
    return;
  }
  // Coping, inside face and open platform. No medieval conical roofs survive.
  connect(cap, [r, top - 0.19], [r + 0.1, top - 0.14], [r + 0.1, top + 0.04], [r - 0.84, top + 0.04]);
  connect(schist, [r - 0.84, top + 0.04], [r - 0.84, floor]);
  d.s.skin(stone, [ring(r - 0.84, floor)]);

  // The loopholes face the ditch. On the north side a few wider, arched
  // openings replace the upper row. The positions in each row are estimates.
  const a = towers[Math.max(0, i - 1)], b = towers[Math.min(towers.length - 1, i + 1)];
  const bearing = i === 0 ? -2.7 : summit ? 1.45 : atan2(a[0] - b[0], b[1] - a[1]);
  const sides = ring(r, 0).map(([e, , s]) => [e, -s]);
  const opening = (angle, z, w, h, arch) => {
    const j = (Math.floor(angle / (2 * PI) * count) + count) % count;
    const f = side(sides[j], sides[(j + 1) % count]), c = f.long / 2;
    const hole = (material, wide, from, to, depth) => {
      const spring = arch ? to - 0.37 : to;
      d.pane(material, f, c - wide, c + wide, from, spring, depth);
      if (arch) for (let k = 0; k < 8; k++) {
        const point = (t) => f.at(c + wide * cos(PI * t), spring + 0.37 * sin(PI * t), depth);
        d.s.tri(material, f.at(c, spring, depth), point(k / 8), point((k + 1) / 8));
      }
    };
    hole(arch ? band : cap, w / 2 + 0.08, z - 0.1, z + h + 0.12, 0.035);
    hole("paint #17161a", w / 2, z, z + h, 0.063);
    d.block(cap, f, c - w / 2 - 0.1, c + w / 2 + 0.1, z - 0.15, z, 0, arch ? 0.26 : 0.12);
    for (const edge of [-1, 1]) {
      const u = c + edge * (w / 2 + 0.055);
      d.block(arch ? band : cap, f, u - 0.055, u + 0.055, z, z + h - (arch ? 0.37 : 0), 0.035, arch ? 0.22 : 0.105);
    }
  };
  for (const u of [-0.88, 0, 0.88]) {
    if (i >= 7 && top - floor > 1.4) opening(bearing + u, floor + 0.06, 0.92, Math.min(1.95, top - floor - 0.42), true);
    opening(bearing + u + 0.31, floor - 4.7, 0.19, 1.65, false);
    opening(bearing + u - 0.1, floor - 10.4, 0.15, 1.52, false);
    if (southGate || summit) opening(bearing + u + 0.05, floor - 16.9, 0.21, 1.7, false);
  }
  if (southGate || townGate) {
    d.turned(cap, x, y, [[2.3, floor], [2.4, floor + 0.32], [2, floor + 0.39]], 20);
    d.turned(earth, x, y, [[1.8, floor + 0.39], [1.8, floor + 0.43]], 20);
  }
  // The remains on the Tour du Moulin form a stepped slate disc.
  if (summit) for (let k = 0; k < 4; k++) {
    const r = 3.14 - k * 0.58, z = floor + k * 0.12;
    d.turned(slate, x, y, [[r, z], [r, z + 0.12]], 32);
  }
}

// From the city, a stone arch, a projecting guardroom and a short timber
// span cross the ditch. The deck is at 46.8 m, about 11 m above its floor.
function bridge(d, far) {
  const b = side([64.58, 36.87], [83.53, 53.82]), w = 2.12;
  const wall = (f, u, v) => {
    const deep = w;
    const arch = { u0: u, u1: v, y0: 34, y1: 45.85, rise: 3.38, arch: true, open: true, deep };
    d.wall(base, f, f === b ? 4 : -0.5, f === b ? b.long + 0.5 : b.long - 4, 34, 46.61, w, [arch]);
    if (!far) d.hoop(schist, f, [(u + v) / 2, 42.47], [[3.79, w], [3.79, w + 0.09], [3.38, w + 0.09]], 15, 0, 0.5);
  };
  wall(b, 14.36, 21.12);
  wall(side(b.plan(b.long), b.plan(0)), b.long - 21.12, b.long - 14.36);
  d.pane(schist, side(b.plan(4, w), b.plan(4, -w)), 0, 2 * w, 34, 46.61, 0);
  d.curb(walk, b, 4, b.long, 46.61, 46.8, -w, w);
  d.curb(wood, b, -0.4, 4, 46.46, 46.79, -1.32, 1.32);
  for (const edge of [-1.94, 1.94]) {
    d.curb(schist, b, 4, b.long, 46.8, 47.6, edge - 0.18, edge + 0.18);
    if (far) continue;
    d.curb(cap, b, 4, b.long, 47.6, 47.72, edge - 0.23, edge + 0.23);
    const y = edge * 0.64;
    for (const u of [0, 1.33, 2.66, 4]) d.curb(wood, b, u - 0.07, u + 0.07, 46.78, 47.81, y - 0.07, y + 0.07);
    for (const z of [47.16, 47.72]) d.curb(wood, b, 0, 4, z, z + 0.1, y - 0.07, y + 0.07);
  }
  const front = side([71.74, 36.89], [78.83, 43.41]);
  const doors = [d.hole(front, 4.55, 1.1, 36, 38.3, { arch: true, fill: d.plain(shadow) })];
  if (!far) for (const u of bays(0.7, 8.95, 4)) doors.push(d.hole(front, u, 0.54, 39.05, 39.7, { fill: d.plain(shadow) }));
  d.wall(base, front, 0, front.long, 33, 46.9, 0, doors);
  d.curb(schist, front, 0, front.long, 33, 46.76, -2.94, -0.38);
  for (const edge of [0, front.long - 0.19]) d.curb(base, front, edge, edge + 0.19, 33, 47.6, -2.42, 0);
  d.curb(schist, front, 0, front.long, 46.76, 47.6, -0.4, 0);
}

// A visitor sees a lower walk on the Maine side and two taller gatehouses
// along the dry moat. Only the Porte de Ville has a bridge today.
function enclosure(d, far) {
  towers.forEach((t, i) => tower(d, i, far));
  // Mapped pole centres on the Porte de Ville and the river tower.
  // Leave the fabric to the optional wind animation.
  for (const [x, y, z, top] of [[60.35, 45.02, 59.7, 64.3], [72.76, 32.31, 59.8, 64.3], [-114.93, -6.02, 51.8, 57.3]]) {
    const pole = "paint #dbd8cb";
    d.turned(pole, x, y, [[0.108, z - 0.63], [0.075, top + 0.15]], far ? 5 : 10);
    if (!far) {
      d.turned(iron, x, y, [[0.14, z - 0.72], [0.14, z + 0.29]], 10);
      d.ball(x, y, top + 0.18, 0.099, cap);
    }
  }
  d.bar(iron, [59.43, 43.9, 59.28], [60.35, 45.02, 59.28], 0.18);
  for (let i = 0; i < towers.length - 1; i++) {
    const a = towers[i], b = towers[i + 1], south = i === 7, north = i === 13, gate = south || north;
    const f = side(a, b, gate ? 3.3 : 0.1), end = f.long, deep = gate ? 12 : 7.7;
    const za = gate ? (south ? 61.8 : 57) : i === 8 ? 58.3 : a[5];
    const zb = gate ? za : i === 6 ? 58.7 : i === 15 ? 57 : b[5];
    const c = end / 2, bottom = Math.min(a[4], b[4]) - 8;
    const span = (z, delta = 0) => [f.at(0, za + z, delta), f.at(end, zb + z, delta)];
    const [l, r] = span(0), [p, q] = span(0, -deep);
    if (gate) {
      const entry = d.hole(f, c, south ? 3.3 : 3.05, south ? 47.2 : 46.5, south ? 54.4 : 51.5, { arch: true, rise: 1.9, deep: 1.4, fill: d.plain(shadow) });
      d.wall(pale, f, 0, end, bottom, za, 0, [entry]);
      for (let j = 0; j < 12; j++) {
        const pos = (k, dr) => {
          const [u, h] = bow((entry.u1 - entry.u0) / 2 + dr, entry.rise + dr, k / 12);
          return f.at(c + u, entry.y1 - entry.rise + h, 0.09);
        };
        d.s.quad(lime, pos(j, 0), pos(j + 1, 0), pos(j + 1, 0.32), pos(j, 0.32));
      }
      for (const sign of [-1, 1]) d.block(lime, f, c + sign * 1.72 - 0.14, c + sign * 1.72 + 0.14, entry.y0, entry.y1 - entry.rise, 0, 0.13);
      d.pane(shadow, f, c - 0.43, c + 0.43, za - 3.3, za - 1.65, 0.04);
      if (north) bridge(d, far);
      if (!far && south) {
        // The surviving timber portcullis behind the arch of the Porte des Champs.
        for (let k = -4; k <= 4; k++) {
          const u = c + k * 0.36;
          d.curb(wood, f, u - 0.055, u + 0.055, 47.38, 54.45, -1.2, -1.05);
        }
        for (let y = 47.76; y < 54; y += 0.5) d.curb(wood, f, c - 1.66, c + 1.66, y, y + 0.105, -1.05, -0.94);
      }
    } else d.s.quad(schist, f.at(0, bottom), f.at(end, bottom), r, l);
    d.s.quad(schist, f.at(end, bottom, -deep), f.at(0, bottom, -deep), p, q);
    d.s.quad(i < 7 ? earth : walk, l, r, q, p);
    if (!far) {
      // The stone crest follows the slope from one platform to the next.
      const rise = gate ? 2.25 : 1.08;
      const crest = (h, offset) => [a[3] - 0.39, end - b[3] + 0.39].map((s) => f.at(s, mix(za, zb, s / end) + h, offset));
      const [u, v] = crest(rise, 0), [s, t] = crest(rise, -0.74);
      d.s.quad(schist, ...crest(0, 0), v, u);
      d.s.quad(schist, ...crest(0, -0.74).reverse(), s, t);
      d.s.quad(cap, u, v, t, s);
      const [i0, i1] = span(0.7, -deep);
      d.s.quad(schist, q, p, i0, i1);
      d.s.quad(cap, i0, i1, ...span(0.7, 0.52 - deep).reverse());
      d.s.quad(schist, ...span(0, 0.52 - deep), ...span(0.7, 0.52 - deep).reverse());
    }
  }
  const bank = [[22.2, 79.4], [15.5, 76.9], [6.1, 69.5], [3.7, 70.7], [-18.1, 53], [-32.4, 36.7], [-46.8, 43.6], [-50.8, 39.6], [-78, 19.1], [-91, 9.1], [-110, -4.6]];
  bank.slice(1).forEach((b, i) => {
    const f = side(bank[i], b), z = i < 5 ? 46.8 : i < 7 ? 42 : i < 9 ? 40 : 43;
    d.curb(schist, f, -0.4, f.long + 0.4, 15, z, -2.6, 0);
    if (!far) d.parapet(f, -0.28, f.long + 0.28, z, z + 1.1, { m: base, cap });
  });
  // Two artillery terraces span the elbows beside the river.
  d.prism(schist, earth, [[-110, -4.6], [-85.4, -21.3], [-76.5, -7], [-91, 9.1]], 19, 51.8);
  d.prism(schist, walk, [[7, 68], [31, 42], [39, 58.4], [22.2, 79.4]], 30, 52.2);
}

// A pitched range on an axis running down the ridge. The chapel's front
// faces the formal garden. Its neighbour has a lower ridge and dormers.
function range(d, a, b, width, eaves, ridge, { wall = pale, hip = 0, roof = slate, windows = 0, chapel = false, far = false } = {}) {
  const axis = side(a, b), w = width / 2, l = axis.long;
  const plan = [axis.plan(0, -w), axis.plan(0, w), axis.plan(l, w), axis.plan(l, -w)];
  const faces = around(plan);
  for (const [i, f] of faces.entries()) {
    const holes = [];
    if (chapel && i !== 2) {
      // Three vault bays, and one large window in the flat chevet.
      const centres = i === 0 ? [w] : bays(0, l, 3);
      for (const u of centres) {
        const half = i === 0 ? 3.35 : 1.6, rise = i === 0 ? 3.5 : 2, crown = i === 0 ? 58.2 : 57.7;
        const h = d.hole(f, u, half * 2, 50.2, crown, { arch: true, rise, side: lime, deep: 0.37, fill: d.plain(glass) });
        holes.push(h);
        if (far) continue;
        const lancets = i === 0 ? 6 : 3, r = half / lancets, bar = (a, b) => d.bar(lime, [...f.plan(a[0], -0.15), a[1]], [...f.plan(b[0], -0.15), b[1]], 0.105);
        const y = crown - rise;
        for (const x of bays(u - half, u + half, lancets)) {
          for (const v of [x - r, x + r]) d.block(lime, f, v - 0.06, v + 0.06, 50.2, y, -0.36, -0.1);
          for (let k = 0; k < 8; k++) {
            const tip = (t) => { const [a, b] = bow(r, 0.77, t); return [x + a, y + b]; };
            bar(tip(k / 8), tip((k + 1) / 8));
          }
        }
        for (const z of [51.6, 53.1]) d.pane(iron, f, u - half, u + half, z, z + 0.05, -0.3);
        const wheel = (x, z, r) => d.hoop(lime, f, [x, z], [[r, -0.31], [r, -0.14], [r - 0.11, -0.14], [r - 0.11, -0.31]], 18);
        if (!i) {
          for (const x of [u - 1.28, u + 1.28]) wheel(x, y + 1.09, 0.79);
          wheel(u, y + 2.19, 0.94);
          for (let k = 0; k < 6; k++) wheel(u + 0.49 * cos(k * PI / 3), y + 2.19 + 0.49 * sin(k * PI / 3), 0.27);
        } else wheel(u, y + 1.08, 0.62);
        d.band(f, u - half - 0.24, u + half + 0.24, 49.98, 50.2, 0.36, lime);
      }
      for (const u of (i === 0 ? [0.35, width - 0.35] : [l / 3, 2 * l / 3])) {
        d.block(pale, f, u - 0.46, u + 0.46, 44, 53.8, 0, 1.05);
        d.block(lime, f, u - 0.5, u + 0.5, 53.8, 54.1, 0, 1.1);
        d.block(pale, f, u - 0.37, u + 0.37, 54.1, 58.9, 0, 0.65);
      }
      d.band(f, 0, f.long, 49.6, 49.93, 0.19, lime);
    }
    if (windows && i % 2) for (const u of bays(0, l, windows)) {
      for (const y of [47.1, 51.9]) {
        const h = d.hole(f, u, 1.54, y, y + 2.75, { side: lime, fill: (face) => d.sash(face, 2, 2, { m: lime, bar: 0.15, glass }) });
        holes.push(h);
        d.dress(f, h, 0, { frame: 0.16, m: lime });
      }
    }
    d.wall(wall, f, 0, f.long, 32, eaves, 0, holes);
    if (i % 2) {
      d.roof(roof, [...f.plan(0, 0.25), eaves - 0.12], [...f.plan(l, 0.25), eaves - 0.12],
        [...f.plan(l - hip, -w), ridge], [...f.plan(hip, -w), ridge]);
      d.band(f, 0, f.long, eaves - 0.38, eaves - 0.11, 0.28, cap);
    } else {
      d.s.tri(hip ? roof : wall, f.at(0, eaves), f.at(width, eaves), f.at(w, ridge, -hip));
      if (chapel) for (const u of [0, width]) d.bar(lime, [...f.plan(u, 0), eaves], [...f.plan(w, 0), ridge + 0.2], 0.32);
    }
  }
  d.bar(roof, [...axis.plan(hip), ridge], [...axis.plan(l - hip), ridge], 0.21);
  return faces;
}

function palace(d, far) {
  range(d, [12.4, 4.7], [-3.1, 24.2], 16.8, 59, 69.25, { chapel: true, far });
  // The oratory runs along the inner face, a storey below the nave eaves.
  range(d, [-2.7, 5.2], [-11.45, 16.6], 4.25, 52.3, 55.8, { hip: 1.8 });
  const house = range(d, [-3.1, 24.2], [-15.4, 39.9], 12.8, 56.7, 64.3, { windows: far ? 0 : 4 });
  for (const [i, f] of house.entries()) if (!far && i % 2) {
    if (i === 1) for (let k = 1; k < 4; k++) {
      const u = k * f.long / 4;
      d.block(pale, f, u - 0.55, u + 0.55, 44, 51.15, 0, 1.3);
      d.block(lime, f, u - 0.62, u + 0.62, 51.15, 51.45, 0, 1.42);
      d.block(pale, f, u - 0.43, u + 0.43, 51.45, 56.5, 0, 0.75);
    }
    for (const u of bays(0, f.long, 3)) {
      d.block(pale, f, u - 0.96, u + 0.96, 56.6, 58.97, -2.95, 0.1);
      d.pane(glass, f, u - 0.59, u + 0.59, 56.86, 58.7, 0.15);
      d.s.tri(lime, f.at(u - 1, 58.97, 0.1), f.at(u + 1, 58.97, 0.1), f.at(u, 60.68, 0.1));
      for (const v of [u - 1, u + 1]) d.roof(slate, [...f.plan(v, 0.1), 58.97], [...f.plan(v, -2.95), 58.97],
        [...f.plan(u, -3.49), 60.68], [...f.plan(u, 0.1), 60.68]);
    }
    for (const u of [2.4, f.long - 2.4]) d.curb(lime, f, u - 0.64, u + 0.64, 59, 65.8, -3.45, -2.59);
  }
  // An open arch through the châtelet. Do not put a whole pitched range
  // behind its front: that would close the passage at the first wall.
  const gate = side([-5.3, -10.4], [3.2, -4.3]);
  const back = side(gate.plan(gate.long, -6.4), gate.plan(0, -6.4));
  for (const f of [gate, back]) {
    const u = f.long / 2;
    const entry = { u0: u - 1.42, u1: u + 1.42, y0: 44.8, y1: 50.3, arch: true, rise: 1.7, deep: 3.2, open: true };
    const lights = bays(2.87, f.long - 2.87, 2).map((x) => d.hole(f, x, 1.04, 51.4, 53.35, { cols: 2, rows: 2 }));
    d.wall(pale, f, 0, f.long, 43, 54.6, 0, [entry, ...lights]);
    d.cornice(f, 0, f.long, 54.6, { h: 0.46, m: lime, out: 0.36 });
    if (!far) {
      for (const h of lights) d.dress(f, h, 0, { frame: 0.13, m: lime });
      for (const v of [u - 1.58, u + 1.58]) d.block(lime, f, v - 0.15, v + 0.15, 45, 48.6, 0, 0.23);
      for (let j = 0; j < 10; j++) {
        const arch = (k, r) => { const [x, y] = bow(1.42 + r, 1.7 + r, k / 10); return f.at(u + x, y + 48.6, 0.18); };
        d.s.quad(lime, arch(j, 0), arch(j + 1, 0), arch(j + 1, 0.3), arch(j, 0.3));
      }
    }
    const ridge = (v) => [...f.plan(v, -3.2), 59.4];
    d.roof(slate, [...f.plan(0), 54.6], [...f.plan(f.long), 54.6], ridge(f.long - 2.7), ridge(2.7));
    d.roof(slate, [...f.plan(0), 54.6], ridge(2.7), [...f.plan(0, -6.4), 54.6]);
    d.pane(pale, side(f.plan(0, -6.4), f.plan(0)), 0, 6.4, 43, 54.6, 0);
  }
  const wing = [[-10.54, -8.67], [-5.3, -10.4], [-4.56, -3.76], [-6.81, -1.03]];
  d.prism(pale, null, wing, 43, 53.9);
  for (const f of around(wing)) d.roof(slate, [...f.plan(0), 53.9], [...f.plan(f.long), 53.9], [-6.9, -6.37, 58.2]);
  for (const [x, y, z] of [[-3.35, -10.51, 61.85], [2.12, -6.01, 61.55], [-6.81, -1.03, 60.95], [-10.54, -8.67, 60.24]]) {
    const n = far ? 8 : 16;
    d.turned(pale, x, y, [[1.82, 43], [1.82, 53.6], [2.05, 54.51]], n);
    d.turned(slate, x, y, [[2.34, 54.4], [1.89, 55.2], [0.06, z]], n);
    if (!far) {
      d.turned(cap, x, y, [[1.83, 53.23], [2.09, 53.69], [2.09, 53.93]], n);
      d.turned(iron, x, y, [[0.08, z - 0.5], [0.075, z + 0.53], [0.03, z + 0.78]], 8);
      d.ball(x, y, z + 0.1, 0.14, iron);
      const sum = round(1.82, 0, n, x, -y).map(([e, , s]) => [e, -s]);
      for (const y0 of [48.3, 51.75]) for (const u of [1, 5, 9, 13]) {
        const f = side(sum[u], sum[u + 1]);
        d.pane(glass, f, 0.08, f.long - 0.08, y0, y0 + 1.34, 0.06);
      }
    }
  }
  // Two arms of the Galerie de l’Apocalypse share a flat roof. The lower
  // court faces tall mullions, the outer side touches the heavy rampart.
  const gallery = [[-76.78, -9.5], [-81.33, -20.45], [-34.93, -50.25], [-9.3, -18.11], [-17.53, -11.47], [-37.29, -36.16]];
  d.prism(cap, slate, gallery, 32, 52.4);
  for (const [i, f] of around(gallery).entries()) {
    d.curb(cap, f, 0, f.long, 52.35, 52.84, -0.34, 0.02);
    if (i < 4) continue;
    const baysOnWall = i === 4 ? 9 : 13;
    for (const u of bays(0.7, f.long - 0.7, baysOnWall)) {
      d.pane(glass, f, u - 1.12, u + 1.12, 42, 50.82, 0.06);
      if (!far) {
        d.block(cap, f, u - 0.09, u + 0.09, 42, 50.82, 0, 0.23);
        d.block(cap, f, u - 1.12, u + 1.12, 47.15, 47.35, 0, 0.2);
      }
    }
  }
  d.prism(schist, slate, [[-85.6, 3.1], [-74.3, -4.8], [-64.4, 4.9], [-73.5, 14.6]], 28, 50.7);
  d.prism(schist, earth, [[-26, -39.1], [-21.9, -41.6], [-12.7, -29.8], [-16.3, -27]], 42, 49.45);
  d.prism(schist, earth, [[-22.7, -41.6], [-24.9, -45.1], [-17.6, -49.7], [-15.4, -46.2]], 42, 49.15);
  // Logis du Gouverneur behind the south gate.
  range(d, [85.3, -66.6], [93.9, -44.4], 9.2, 55.3, 60.45, { hip: 3, windows: far ? 0 : 5 });
  range(d, [69.1, -65.2], [87.7, -68.8], 11.6, 55.4, 60.4, { hip: 4, windows: far ? 0 : 4 });
  if (!far) for (const [x, y] of [[72, -66.6], [84, -67.7], [91.8, -50.3]]) {
    d.box(pale, x - 0.63, x + 0.63, y - 0.52, y + 0.52, 56.5, 62.45);
    d.box(band, x - 0.8, x + 0.8, y - 0.61, y + 0.61, 62.45, 62.7);
  }
  // The remains of the great hall lie on the river edge of the inner court.
  const hall = side([-49.3, 14.8], [-24, 40.3]);
  d.curb(earth, hall, 0, hall.long, 26, 45.45, -10.9, 0);
  d.curb(pale, hall, 1.3, hall.long, 38, 48, -1.1, 0);
  const arches = bays(1.5, hall.long - 1.5, 6).map((u, i) => d.hole(hall, u, 2.32, 45.62, 49.48, { arch: i === 0, cols: 2, rows: 2,
    fill: i === 0 ? d.plain(shadow) : (f) => d.sash(f, 2, 2, { m: pale, glass: shadow, bar: 0.16 }) }));
  d.wall(pale, hall, 0, hall.long, 45.4, 50.6, 0.12, arches);
  d.curb(pale, hall, 0, hall.long, 47.8, 50.6, -1.16, -0.28);
}

// Three high gardens sit on the defences, well above the terrain grid. The
// IGN surface separates the 56 m vineyard from the 47 m formal garden.
function terraces(d, far) {
  const rows = (a, b, width, level, n, material) => {
    const f = side(a, b), w = width / 2;
    d.curb(schist, f, 0, f.long, 39, level, -w, w);
    d.curb(earth, f, 0, f.long, level, level + 0.1, -w, w);
    for (const edge of [-w, w]) d.curb(cap, f, 0, f.long, level, level + 0.53, edge - 0.22, edge + 0.22);
    for (const v of bays(0.35 - w, w - 0.35, n)) {
      if (far) {
        d.curb(material, f, 0.5, f.long - 0.5, level + 0.1, level + 0.68, v - 0.45, v + 0.45);
        continue;
      }
      const pitch = f.long / Math.round(f.long / 1.65);
      for (const u of bays(0, f.long, Math.round(f.long / pitch))) {
        const h = level + 0.71 + 0.11 * sin(2 * u + v);
        d.curb(material, f, u - pitch * 0.48, u + pitch * 0.48, level, h, v - 0.36, v + 0.36);
        d.curb(leaves, f, u - pitch * 0.4, u + pitch * 0.45, h, h + 0.13, v - 0.23, v + 0.22);
      }
      for (const u of bays(0, f.long, 9)) d.curb(wood, f, u - 0.044, u + 0.044, level + 0.1, level + 1.08, v - 0.045, v + 0.045);
    }
  };
  rows([65.42, 18.74], [93.1, -12.23], 7.13, 55.47, 5, vine);
  rows([12.82, 72.62], [44.86, 37.4], 7.69, 52.06, 4, hedge);
  const herb = [[85.41, -22.73], [87.7, -25.93], [89.66, -31.84], [87.44, -38.81],
    [90.6, -40.08], [100.31, -49.54], [110.2, -34.6], [109.89, -25.3], [96.76, -13.61]];
  d.prism(schist, gravel, herb, 38, 55.84);
  for (const f of around(herb)) {
    d.curb(cap, f, 0, f.long, 55.84, 56.53, -0.44, 0);
    if (!far) d.curb(hedge, f, 0, f.long, 55.84, 56.56, -1.02, -0.44);
  }
  // Radial beds of medicinal herbs around a small central clearing.
  for (let k = 0; k < 8; k++) {
    const at = (turn, r) => [98.3 + r * cos(turn * PI / 4), -31.52 + r * sin(turn * PI / 4)];
    const sector = [at(k + 0.13, 2.2), at(k + 0.05, 8.52), at(k + 0.95, 8.52), at(k + 0.87, 2.2)];
    d.prism(earth, k % 2 ? leaves : vine, sector, 55.84, 56.14);
    if (!far) for (const f of around(sector)) d.curb(hedge, f, 0, f.long, 55.86, 56.37, -0.18, 0.02);
  }
}

function lowerGardens(d, far, ground) {
  // Eight mapped plots below the cour seigneuriale, OSM 750204098–105.
  const plot = side([-30.7, -16.12], [-44.58, -2.05]);
  for (const u of [0, 6.46, 13.42, plot.long]) for (const v of [0, -6.94]) {
    const f = side(plot.plan(u - 2.48, v), plot.plan(u + 2.48, v));
    d.curb(hedge, f, 0, f.long, 40.55, 42.07, -2.53, 2.53);
    if (!far) for (const row of bays(-2.2, 2.2, 4)) {
      d.curb(earth, f, 0.24, f.long - 0.24, 42.06, 42.13, row - 0.56, row + 0.56);
      for (const x of bays(0.43, f.long - 0.43, 5)) {
        d.turned(row < 0 ? leaves : vine, ...f.plan(x, row), [[0.38, 42.09], [0.31, 42.38], [0.13, 42.47]], 6);
      }
    }
  }
  // Paths in the hydrangea garden cross halfway between the logis and
  // the raised beds. The planting colours are indicative, not a calendar.
  const hydrangea = side([0.37, 39.83], [15.7, 52.39]);
  for (const [a, b] of [[0.86, 9.73], [11.48, 18.96]]) for (const [c, e] of [[-7.66, -0.79], [0.79, 7.66]]) {
    const z = ground(...hydrangea.plan((a + b) / 2, (c + e) / 2)) + 0.59;
    d.curb(hedge, hydrangea, a, b, 44.55, z, c, e);
    if (!far) for (const edge of [c, e - 0.57]) d.curb("paint #987791", hydrangea, a, b, z, z + 0.28, edge, edge + 0.57);
  }

  // In the dry ditch the central roundel falls by a metre. Follow the
  // local ground at every corner, rather than floating a level disc.
  const centre = [72.08, -106.66];
  const bed = (spot, n, r0, r1, z, color, start = 0, span = 2 * PI) => {
    const corner = (r, a) => {
      const p = [spot[0] + r * cos(a), spot[1] + r * sin(a)];
      return [...p, ground(...p) + z];
    };
    for (let i = 0; i < n; i++) {
      const a = start + i * span / n, b = start + (i + 1) * span / n;
      const material = typeof color === "function" ? color(i) : color;
      if (!r0) d.roof(material, corner(0, a), corner(r1, a), corner(r1, b));
      else d.roof(material, corner(r0, a), corner(r1, a), corner(r1, b), corner(r0, b));
    }
  };
  const n = far ? 16 : 48;
  for (const [a, b, m] of [[0, 3.8, leaves], [3.8, 4.4, hedge], [4.4, 6, earth], [6, 6.75, roses], [6.75, 10.52, lawn], [10.52, 12.02, gravel]]) {
    bed(centre, n, a, b, 0.28, m);
  }
  if (!far) for (let k = 0; k < 8; k++) bed(centre, 3, 0.42, 3.6, 0.35, hedge, k * PI / 4, 0.25);
  // Stagger the red and gold flower heads along the outer border.
  if (!far) for (let i = 0; i < 145; i++) {
    const a = i * 2 * PI / 145;
    for (const offset of [-0.16, 0.16]) {
      const r = 6.36 + offset, x = centre[0] + r * cos(a), y = centre[1] + r * sin(a);
      const h = ground(x, y) + 0.27;
      d.turned(i % 5 ? "paint #c25f55" : "paint #d6aa59", x, y, [[0.16, h], [0.14, h + 0.1], [0.047, h + 0.16]], 5);
    }
  }
  const fan = [82.42, -113.46];
  bed(fan, 12, 1.08, 6.72, 0.3, (i) => [roses, lime, vine][i % 3], -2.1, PI);
  bed(fan, 12, 6.72, 7.22, 0.3, hedge, -2.1, PI);
  bed(fan, 12, 0, 1.08, 0.3, band, -2.1, PI);
  for (const [x, y, r] of [[104.85, -85.35, 4.96], [96.8, -99.5, 3.86], [112.4, -72.4, 3.9]]) {
    bed([x, y], 16, 0, r * 0.69, 0.24, (i) => i % 2 ? roses : hedge);
    bed([x, y], 16, r * 0.69, r * 0.83, 0.24, lime);
    bed([x, y], 16, r * 0.83, r, 0.24, hedge);
  }
}

function gardens(d, far, ground) {
  terraces(d, far);
  lowerGardens(d, far, ground);
  d.prism(cap, gravel, [[-11.58, -3.12], [-7.27, 8.54], [-23.59, 25.14], [-39.15, 10.9], [-23.69, -4.73], [-17.53, -11.47]], 41.5, 45.48);
  // Six squares with box borders. Their centres and rotation follow the OSM
  // hedge runs. The cross paths lie just over the swept, fine terrain.
  const dir = [0.725, 0.689];
  for (const [x, y] of [[29.9, -29.6], [43.7, -16.5], [57.7, -3.3], [43.3, -43.7], [57, -30.5], [71.4, -16.45]]) {
    const at = (u, v) => [x + u * dir[0] - v * dir[1], y + u * dir[1] + v * dir[0]];
    const square = (w, m, raise) => {
      const ring = [at(-w, -w), at(w, -w), at(w, w), at(-w, w)];
      d.prism(m, m, ring, 44.8, raise);
      return ring;
    };
    const h = Math.max(...[-6, 0, 6].flatMap((u) => [-6, 0, 6].map((v) => ground(...at(u, v))))) + 0.09;
    if (far) {
      // The distant mesh rounds positions to decimetres. Keep its lawn and
      // border in a single plane, with no overlapping faces.
      const border = square(7.23, lawn, h);
      for (const f of around(border)) {
        d.roof(gravel, ...[[0, 0], [f.long, 0], [f.long + 1, 1], [-1, 1]].map(([u, v]) => [...f.plan(u, v), h]));
        d.roof(gravel, ...[[6.73, 0], [7.73, 0], [7.73, -6.73], [6.73, -6.73]].map(([u, v]) => [...f.plan(u, v), h + 0.18]));
      }
      d.turned(hedge, ...at(0, 0), [[1.13, h], [0.67, h + 2.7]], 6);
      continue;
    }
    square(8.35, gravel, h);
    const lawnEdge = square(7.23, lawn, h + 0.06);
    for (const f of around(lawnEdge)) {
      for (const [s, t] of [[0, 6.7], [7.75, f.long]]) d.curb(hedge, f, s, t, h, h + 0.39, -0.48, 0);
      d.roof(gravel, ...[[6.74, 0], [7.72, 0], [7.72, -7.24], [6.74, -7.24]].map(([u, v]) => [...f.plan(u, v), h + 0.09]));
    }
    for (const [u, v] of [[-0.8, 0], [0.8, 0]]) d.turned(hedge, ...at(u, v), [[0.59, h], [0.75, h + 1.8], [0.48, h + 2.76], [0.09, h + 2.99]], 9);
  }
}

const folder = process.argv[2] ?? "places/fr/angers";
const read = (file) => JSON.parse(readFileSync(join(folder, file), "utf8"));
const { hills } = read("scene.json"), { center } = read("place.json");
const x = (AT[1] - center[1]) * 111320 * cos(center[0] * PI / 180), y = (AT[0] - center[0]) * 111320;
const up = groundFrom(hills);
const ground = (east, north) => up([2 * (x + east), 2 * (y + north)]) + hills.low;

function draw(far) {
  const d = london();
  enclosure(d, far);
  palace(d, far);
  gardens(d, far, ground);
  d.lower(ground(0, 0));
  return d.save();
}

const dir = mkdtempSync(join(tmpdir(), "angers-chateau-"));
try {
  const detail = join(dir, "detail.glb"), plain = join(dir, "plain.glb");
  writeFileSync(detail, draw(false));
  writeFileSync(plain, draw(true));
  await addLandmark(folder, detail, {
    building: "r6370229", at: AT, id: "chateau-angers", name: "Château d’Angers",
    replaces: ["r6370230", "w126924321", "w624094241", "w700640615", "w812892304", "w1448474733", "w1448474776", "w1448474777"],
    terrainFit: true, plain, by: "Alexandrevbr",
    source: "https://www.data.gouv.fr/datasets/mns-lidar-hd", license: "CC-BY-4.0",
    credit: "IGN, LiDAR HD MNS (Licence Ouverte 2.0), OpenStreetMap contributors and Alexandrevbr",
    notes: "Tower centres fitted to cadastral arcs on OpenStreetMap. Decks, ridges, high gardens, the entrance bridge and dry moat measured on IGN LiDAR HD MNS and MNT. The castle guide gives 11–13 m across a tower above its wider foot. Masonry, tracery, plantings, flower patterns and surviving ruins are estimates. See SOURCES.md.",
  }, console.log);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
