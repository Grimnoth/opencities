// From the museum door down to the Venetian Towers. Run at the repository root.
// OpenStreetMap plan in maria-cristina.json, elevations from the Barcelona map.
// See places/es/barcelona/SOURCES.md for the survey, photographs and estimates.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { shape, glb, along, mix, round } from "./tools.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { fingerprint } from "../../../packages/opencities/src/engine/road-facts.ts";
import { outlinesOf } from "../../../packages/opencities/src/check.mjs";

const { sin, cos, abs, min, max } = Math;
const folder = "places/es/barcelona/",
  read = (file) => JSON.parse(readFileSync(file, "utf8"));
const data = read(new URL("./maria-cristina.json", import.meta.url));
const file = folder + "scene.json",
  scene = read(file),
  place = read(folder + "place.json");
if (place.center[0] !== 41.387 || place.center[1] !== 2.1701) throw Error("Reproject the Barcelona survey first.");
const flat = project(place.center),
  smooth = groundFrom(scene.hills),
  surface = groundFrom(scene.hills, true);
const source = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/maria-cristina.mjs";
const by = "enmarc4",
  license = "ODbL-1.0",
  sides = [-1, 1];

// x runs across the avenue towards the Eixample. d runs downhill, north-west,
// measured from the middle of the recessed entrance of the Palau Nacional.
const angle = Math.atan2(292.925, 579.31),
  c = cos(angle),
  s = sin(angle);
const grid = (x, d) => [2 * (-1402.75 + c * x - s * d), 2 * (-2022.5 + s * x + c * d)];
const ground = (x, d) => surface(grid(x, d));
const spot = (x, d) => {
  const { lat, lon } = flat.from(grid(x, d));
  return [lat, lon].map((n) => +n.toFixed(8));
};

// Each line gives distance, map height and the number of treads since the
// preceding line. The visitor walks on a ramp just inside each flight.
// Keep the two large level turns at the upper cascades and the cross streets.
// prettier-ignore
const levels = [
  [0,82.3], [3.5,80.8,9], [18,80.5], [22.2,78.9,10], [26,78.9],
  [34.5,75.5,20], [37,75.5], [45.5,72.1,20], [51.5,72.1],
  [58.8,68.6,20], [64.5,68.6], [71.5,65.1,20], [76,65.1], [81.6,62.8,14],
  [85,62.6], [98,61.6],
  [106,58.8,18], [109,58.8], [117,55.8,19], [120,55.8],
  [128,52.8,19], [131,52.8], [139,50,18],
  [160,49.7], [179,49.4], [182,48.3,7], [189,48.3], [192.6,47.1,8],
  [218,46.6], [232,46.6], [236,44.8,11], [239.5,44.8], [244.5,43,11],
  [250,43], [261,42.4], [319,42.4], [325,42], [329.5,40.4,10],
  [333,40.4], [337.5,38.8,10],
];
const height = (d) => along(levels, d);
// prettier-ignore
const width = (d) => along([[0,19],[15,26],[24,44],[83,44],[97,31],[176,31],
  [184,31],[196,53],[238,53],[258,39],[320,39],[325,36],[337.5,36]], d);

// Radius, base and water level of each raised pool at the Font Màgica.
const upperPools = [
  [17.5, 42.94, 44.45],
  [6, 44.44, 46.3],
];

// The coarse terrain used to turn every staircase and terrace into a hill.
// Blend back to its actual triangles outside the walk and under the halls.
const pavingPieces = [];
function terrace() {
  const name = "Escales de Montjuïc",
    floor = [];

  // prettier-ignore
  const boundary = [[-1,26],[20,50],[84,50],[108,33],[182,33],
    [196,58],[239,58],[260,45],[320,45],[340,39]];
  const edgeWidth = (d) => along(boundary, d);
  // Extend the floor past both sides and both ends of the cut. The site
  // rounds the edge and the individual floor pieces to the nearest mm.
  const overlap = 0.01,
    ends = boundary.map(([d]) => d);
  const rows = [
    ...new Set([...ends, ...levels.map(([d]) => d), 238, 13.8, 24, 75, ...Array.from({ length: 41 }, (_, i) => 8 * (i + 1))]),
  ].sort((a, b) => a - b);
  function line(d) {
    const w = width(d),
      outer = edgeWidth(d) + overlap,
      row = d === ends[0] ? d - overlap : d === ends.at(-1) ? d + overlap : d;
    if (w >= outer) throw Error("Walk outside the edge at " + d);
    return [-outer, -w, 0, w, outer].map((x) => [x, row, abs(x) > w || d === ends.at(-1) ? ground(x, d) : height(d)]);
  }
  const lines = rows.map(line);
  const trianglePair = (a, b, c, d) => floor.push([a, b, c], [a, c, d]);
  for (let j = 1; j < lines.length; j++) {
    const a = lines[j - 1],
      b = lines[j],
      u = rows[j - 1],
      v = rows[j];
    // Keep an identical list of vertices on each shared edge, even where
    // the width changes. A gap of 1 mm can send a walker to the museum door.
    const across = (d) => {
      const h = height(d),
        z = along(
          [
            [232, 46.6],
            [238, 46.6],
            [250, 43],
          ],
          d,
        );
      const half = [
        [27, h],
        [36.75, z],
        [39.25, z],
        [width(d), h],
      ];
      return sides.flatMap((side) => (side < 0 ? half.toReversed() : half).map(([x, y]) => [side * x, d, y]));
    };
    if (u >= 232 && v <= 250) {
      // The escalators start further downhill than the broad stone steps.
      const p = across(u),
        q = across(v);
      for (let i = 0; i < 7; i++) trianglePair(p[i], p[i + 1], q[i + 1], q[i]);
    } else if (v === 232 || u === 250) {
      const fan = across(v === 232 ? v : u);
      const [left, right] = v === 232 ? [a[1], a[3]] : [b[1], b[3]];
      for (let i = 0; i < 7; i++) floor.push([left, fan[i], fan[i + 1]]);
      floor.push([left, right, fan.at(-1)]);
    } else if (u >= 337.5) {
      for (const i of [1, 2]) trianglePair(a[i], a[i + 1], b[i + 1], b[i]);
    } else if (v === 337.5) {
      floor.push([a[1], a[3], b[2]], [a[1], b[2], b[1]], [a[3], b[3], b[2]]);
    } else floor.push([a[1], a[3], b[3], b[1]]);
    for (const i of [0, 3]) trianglePair(a[i], a[i + 1], b[i + 1], b[i]);
  }
  const edge = sides.flatMap((side) => (side < 0 ? ends : ends.toReversed()).map((d) => spot(side * edgeWidth(d), d)));
  pavingPieces.push(...floor);
  // The walker uses the first matching surface. Put the smaller pool above
  // the larger one and both before the plaza, leaving the first landing as
  // the fallback. Hide each solid surface just inside the stone rim.
  const pools = upperPools.toReversed().map(([radius, , level]) =>
    round(radius - 0.05, level - 0.08, 64, 0, -290).map(([x, z, v]) => [x, -v, z]),
  );
  floor.splice(1, 0, ...pools);
  const corners = floor.map((ring) => ring.map(([x, d, z]) => [...spot(x, d), +(z + scene.hills.low).toFixed(3)]));
  checkEdge(edge, corners);
  place.pits = [...(place.pits ?? []).filter((p) => p.name !== name), { name, edge, floor: corners }];
}

// Check every 10 cm around the cut after the same rounding as site/scripts/place.mjs.
function checkEdge(edge, floor) {
  const mm = ([lat, lon]) => {
    const [x, y] = flat.exact({ lat, lon });
    return [Math.round(x * 500), Math.round(-y * 500)];
  };
  const pieces = floor.map((ring) => ring.map(mm));
  edge.map(mm).forEach(([x, y], i, ring) => {
    const [u, v] = ring[(i + 1) % ring.length];
    const steps = Math.ceil(Math.hypot(u - x, v - y) / 100);
    for (let j = 0; j < steps; j++) {
      const point = [mix(x, u, j / steps), mix(y, v, j / steps)];
      if (!pieces.some((piece) => inside(point, piece))) throw Error("Missing floor along Montjuïc edge " + i);
    }
  });
}

// Carry the paths and planted banks out to the cut edge. Use the same
// triangles as the walking surface, especially on the steep side slopes.
function borders(m, start, end) {
  for (const ring of pavingPieces) {
    const d = Math.min(...ring.map((v) => v[1]));
    if (d < start || d >= end) continue;
    const edge = ring.some(([x, v]) => abs(x) > width(v) + 0.001);
    const lawn =
      edge &&
      ((d >= 3.5 && d < 13.8) ||
        (d >= 16 && d < 22.2) ||
        (d >= 26 && d < 81.6) ||
        (d >= 98 && d < 139) ||
        (d >= 179 && d < 196) ||
        (d >= 238 && d < 250) ||
        d >= 325);
    // The banks between the stone stairs and the escalators twist at each
    // landing. Color the floor triangles themselves, with no second slope.
    const side = Math.sign(ring[0][0]);
    const bank = d >= 238 && d < 250 && ring.every(([x]) => side * x >= 27 && side * x <= 36.75);
    const corners = ring.map(([x, d, z]) => [x, z + (bank ? 0.065 : 0.023), -d]);
    const [a, b, c] = ring;
    if ((b[0] - a[0]) * (c[1] - a[1]) < (b[1] - a[1]) * (c[0] - a[0])) corners.reverse();
    if (ring.length === 3) m.tri(lawn || bank ? grass : pave, ...corners);
    else m.quad(pave, ...corners);
  }
}

const stone = "stone #c4ab8d",
  cap = "stone #e1ccac",
  base = "ashlar #ab8f71";
const pave = "concrete #c9bcaa",
  tread = "stone #ded1bd",
  riser = "stone #a48d75";
const metal = "metal #475354",
  bronze = "metal #88724d",
  grass = "lawn #71834c";
const hedge = "planting #476039",
  water = "paint #629a99",
  deep = "paint #518481";
const coping = "stone #dbc195";

// The drawing is made in local metres. Turn once on export, then anchor both
// levels of detail to the very same decimetre used by placeModel.
async function put(id, building, name, d, draw, notes) {
  const at = spot(0, d).map((v) => +v.toFixed(6));
  const [x0, y0] = flat.exact({ lat: at[0], lon: at[1] });
  const foot = Math.round(smooth([x0, y0]) * 10) / 10;
  function make(light) {
    const m = shape();
    draw(m, light);
    for (const points of m.sets.values()) {
      for (let i = 0; i < points.length; i += 3) {
        const [x, y] = grid(points[i], -points[i + 2]);
        points[i] = x / 2 - Math.round(x0 * 5) / 10;
        points[i + 1] -= foot;
        points[i + 2] = Math.round(y0 * 5) / 10 - y / 2;
      }
    }
    const path = ".cache/" + id + (light ? "-plain" : "") + ".glb";
    writeFileSync(path, glb(m));
    return path;
  }
  const marker = " References checked 2026-12-29 in SOURCES.md.";
  await addLandmark(
    folder,
    make(false),
    {
      id,
      building,
      name,
      by,
      at,
      source,
      license,
      plain: make(true),
      notes: notes + marker,
      open: true,
      hollow: true,
      land: true,
      terrainFit: true,
    },
    console.log,
  );
}

function panel(m, mat, x, w, a, b, start, end = start) {
  m.quad(mat, [x - w / 2, start, -a], [x + w / 2, start, -a], [x + w / 2, end, -b], [x - w / 2, end, -b]);
}
function path(m, mat, x, w, a, b, up = 0.055) {
  const cuts = [a, ...levels.map(([d]) => d).filter((d) => d > a && d < b), b];
  for (let j = 1; j < cuts.length; j++) {
    const lo = cuts[j - 1],
      hi = cuts[j];
    panel(m, mat, x, w, lo, hi, height(lo) + up, height(hi) + up);
  }
}
function steps(m, light, x, w, a, b, top, bottom, n, material = tread) {
  if (light) return panel(m, material, x, w, a, b, top + 0.15, bottom + 0.15);
  for (let i = 0; i < n; i++) {
    const d = mix(a, b, i / n),
      end = mix(a, b, (i + 1) / n);
    const high = mix(top, bottom, i / n) + 0.035,
      low = mix(top, bottom, (i + 1) / n) + 0.035;
    panel(m, material, x, w, d, end, max(high, low));
    if (high > low) panel(m, riser, x, w, end, end, high, low);
    if (low > high) panel(m, riser, x, w, d, d, high, low);
  }
}
function flight(m, light, x, w, start, last) {
  for (let i = 1; i < levels.length; i++) {
    const [a, hi] = levels[i - 1],
      [b, lo, n] = levels[i];
    if (a < start || b > last) continue;
    if (n) steps(m, light, x, w, a, b, hi, lo, n);
    else panel(m, pave, x, w, a, b, hi + 0.055, lo + 0.055);
  }
}
function rail(m, x, a, b, hi, lo, width = 0.085, mat = metal) {
  const count = Math.ceil((b - a) / 2.4);
  m.bar(mat, [x, hi + 1, -a], [x, lo + 1, -b], width);
  for (let i = 0; i <= count; i++) {
    const d = mix(a, b, i / count),
      z = mix(hi, lo, i / count);
    m.bar(mat, [x, z, -d], [x, z + 1, -d], width * 0.8);
  }
}
function parapet(m, light, x, w, a, b, hi, lo, h = 0.73, mat = stone) {
  const line = (paint, dz, wide, thick) => m.bar(paint, [x, hi + dz, -a], [x, lo + dz, -b], wide, thick);
  line(mat, (h - 0.4) / 2, w, h + 0.4);
  if (!light) line(cap, h, w + 0.12, 0.13);
}
function planter(m, x, w, d, len, z, h) {
  m.box(hedge, x, -d, w, len, z - 0.12, z + h);
}

// Both footbridges have their own visible stairs and an invisible walking
// surface. Only the approaches touch the ground. Keep traffic underneath.
const bridges = [-34, 33].map((x) => {
  const end = x < 0 ? 388 : 385;
  return {
    x,
    end,
    line: [
      [325, 42],
      [335.5, 43.8],
      [372, 43.8],
      [end, ground(x, end)],
    ],
  };
});
function crossings(m, light) {
  for (const { x, line } of bridges) {
    const sign = Math.sign(x);
    for (let j = 1; j < line.length; j++) {
      const [a, y] = line[j - 1],
        [b, z] = line[j],
        middle = j === 2;
      m.bar("concrete #92877b", [x, y - 0.31, -a], [x, z - 0.31, -b], 5.6, 0.6);
      if (middle) panel(m, pave, x, 5.6, a, b, y + 0.06);
      else {
        const run = j === 1 ? 20 : Math.round((y - z) / 0.165);
        steps(m, light, x + sign * 1.1, 3.4, a, b, y, z, run);
        steps(m, light, x - sign * 1.7, 2.2, a, b, y, z, run, metal);
        parapet(m, light, x - sign * 0.6, 0.16, a, b, y, z, 0.93, metal);
      }
      for (const side of sides) {
        const edge = x + side * 2.77;
        m.bar(metal, [edge, y + 0.11, -a], [edge, z + 0.11, -b], 0.18, 0.58);
        if (!light) rail(m, edge, a, b, y, z);
      }
    }
    for (const d of [337, 369]) m.box(base, x, -d, 4.65, 0.96, ground(x, d) - 1, 43.26);
  }
}

// Follow every bend in the triangular terrain under the long pavements.
// Clipping each strip to the grid keeps the paving within centimetres of it.
function paving(m, x0, x1, d0, d1, material, lift) {
  const { half, across } = scene.hills,
    size = (2 * half) / (across - 1);
  const corners = [
    [x0, d0],
    [x1, d0],
    [x1, d1],
    [x0, d1],
  ].map(([x, d]) => {
    const [u, v] = grid(x, d);
    return [x, d, (half + u / 2) / size, (half - v / 2) / size];
  });
  const cut = (ring, f) =>
    ring.flatMap((p, i) => {
      const q = ring[(i + 1) % ring.length],
        a = f(p),
        b = f(q),
        out = a >= 0 ? [p] : [];
      if (a >= 0 !== b >= 0) out.push(p.map((v, k) => mix(v, q[k], a / (a - b))));
      return out;
    });
  const cells = (i) => corners.map((p) => Math.floor(p[i]));
  const on = ([x, d]) => [x, ground(x, d) + lift, -d];
  for (let i = min(...cells(2)); i <= max(...cells(2)); i++) {
    for (let j = min(...cells(3)); j <= max(...cells(3)); j++) {
      let ring = corners;
      for (const f of [(p) => p[2] - i, (p) => i + 1 - p[2], (p) => p[3] - j, (p) => j + 1 - p[3]]) ring = cut(ring, f);
      for (const side of sides) {
        const piece = cut(ring, (p) => side * (p[2] - i + p[3] - j - 1)).map(on);
        for (let k = 2; k < piece.length; k++) m.tri(material, piece[0], piece[k - 1], piece[k]);
      }
    }
  }
}

function avenue(m, light) {
  crossings(m, light);
  for (const side of sides) {
    // The central cycle track and two existing carriageways stay uncovered.
    const lane = (a, b, from, to, mat, up) => paving(m, side < 0 ? -b : a, side < 0 ? -a : b, from, to, mat, up);
    lane(10.9, 35, 389, 637, pave, 0.07);
    lane(10.9, 29, 367.5, 389, pave, 0.07);
    lane(11, 35, 637, 654, pave, 0.07);
    if (!light) {
      for (const x of [11.2, 24.5, 33.8]) lane(x, x + 0.26, 389, 637, riser, 0.097);
      for (let d = 391; d < 636; d += 9.3) lane(24.8, 33.8, d, d + 0.14, stone, 0.094);
      for (let d = 389; d < 624; d += 18.6) {
        const x = side * 13.2,
          z = ground(x, d);
        m.bar(metal, [x, z, -d], [x, z + 7.8, -d], 0.13);
        m.bar(metal, [x, z + 7.75, -d], [x - side * 1.4, z + 7.75, -d], 0.16);
        m.box("lamp #efe7cf", x - side * 1.1, -d, 0.75, 0.28, z + 7.59, z + 7.71);
      }
    }
  }
  // Narrow grass borders along the halls, behind the existing seats and hedges.
  for (const [a, b, lo, hi] of [
    [-38.9, -35.4, 412, 486],
    [-38.9, -35.4, 517, 592],
    [-38.9, -35.5, 598, 652],
    [36.35, 39.4, 454, 496],
    [36.3, 39.4, 510, 594],
    [36.35, 39.4, 614, 652],
  ])
    paving(m, a, b, lo, hi, grass, 0.09);
  // The actual 11 + 8 + 3 pools on each side, with a gap at each crossing.
  for (let i = 0; i < 6; i++) {
    const ponds = data["r" + (9385560 + i)];
    for (const [x, a, b] of ponds) {
      const d = (a + b) / 2,
        z = max(ground(x - 2.6, a), ground(x + 2.6, a), ground(x, b)) + 0.46;
      m.box(stone, x, -d, 5.75, b - a + 0.56, z - 1.6, z);
      panel(m, water, x, 4.66, a, b, z + 0.055);
      if (!light) {
        for (const sign of sides) {
          m.box(cap, x + sign * 2.6, -d, 0.52, b - a + 0.62, z, z + 0.16);
          const bank = x + sign * 3.73,
            edge = x + sign * 4.62;
          panel(m, grass, bank, 1.67, a - 0.32, b + 0.32, ground(bank, a) + 0.16, ground(bank, b) + 0.16);
          m.bar(stone, [edge, ground(edge, a) + 0.08, -a + 0.32], [edge, ground(edge, b) + 0.08, -b - 0.32], 0.17, 0.22);
        }
        for (const end of [a - 0.135, b + 0.135]) m.box(cap, x, -end, 4.72, 0.27, z, z + 0.16);
        for (const off of [-2.4, 0, 2.4]) m.skin(bronze, [round(0.25, z + 0.05, 8, x, -d - off), round(0.18, z + 0.22, 8, x, -d - off)]);
      }
    }
  }
  if (light) return;
  for (const [x, d] of data.bench) {
    const z = ground(x, d) + 0.1,
      dir = Math.sign(x);
    m.box("paint #876349", x, -d, 0.55, 1.95, z + 0.4, z + 0.49);
    m.box("paint #997657", x + dir * 0.25, -d, 0.08, 1.95, z + 0.54, z + 0.84);
    for (const off of [-0.73, 0.73]) m.box(metal, x, -d + off, 0.48, 0.12, z - 0.24, z + 0.41);
  }
  for (const [x, d] of data.flagpole) {
    const z = ground(x, d);
    m.bar("metal #a59f93", [x, z, -d], [x, z + 9, -d], 0.105);
  }
}

// A level pool with a rounded lip facing downhill, also used in the cascades.
function pool(m, light, x, a, b, w, rise, z, bottom) {
  const shapeAt = (h, gap) => {
    const half = w / 2 - gap;
    const ring = [
      [x - half, h, -a - gap],
      [x + half, h, -a - gap],
    ];
    const count = !rise ? 1 : light ? 6 : 16;
    for (let j = 0; j <= count; j++) {
      const t = 1 - (2 * j) / count;
      ring.push([x + t * half, h, -b + gap + rise * t * t]);
    }
    return ring;
  };
  // The broad curved lips overhang a recessed stone face and a low plinth.
  const ledge = rise > 2 && z - bottom > 1.3;
  const rings = ledge
    ? [shapeAt(bottom, 0.06), shapeAt(bottom + 0.65, 0.06), shapeAt(bottom + 0.79, 0.3), shapeAt(z - 0.48, 0.3), shapeAt(z - 0.16, 0.05)]
    : [shapeAt(bottom, 0.12), shapeAt(z - 0.16, 0.12)];
  m.skin(base, rings, { cap: false });
  m.skin(coping, [shapeAt(z - 0.16, 0), shapeAt(z + 0.07, 0), shapeAt(z + 0.07, 0.38), shapeAt(z, 0.38)], { cap: false });
  m.skin(water, [shapeAt(z, 0.38)]);
}

function fountain(m, light) {
  borders(m, 250, 337.5);
  // The mapped outer pool has two lobes and four short shoulders. Only
  // the upper two pools are circular. No sculpture or programmed water show.
  path(m, pave, 0, 77, 250, 325);
  const tier = (dots, z, scale = 1) => dots.map(([x, d]) => [x * scale, z, -290 - (d - 290) * scale]);
  const { grass: lawn, basin } = data;
  m.skin(stone, [tier(lawn, 42.4), tier(lawn, 42.76)], { cap: false });
  m.skin(cap, [tier(lawn, 42.76), tier(lawn, 42.81, 0.987)], { cap: false });
  m.skin(grass, [tier(lawn, 42.81, 0.987)]);
  m.skin(coping, [tier(basin, 42.79, 1.022), tier(basin, 43.04, 1.022), tier(basin, 43.04), tier(basin, 42.95)], { cap: false });
  m.skin(deep, [tier(basin, 42.95)]);
  for (const [radius, lo, hi] of upperPools) {
    const disc = (z, off = 0) => round(radius + off, z, light ? 32 : 64, 0, -290);
    m.skin(stone, [disc(lo, -0.6), disc(hi - 0.27, -0.35)], { cap: false });
    m.skin(coping, [disc(hi - 0.27, -0.35), disc(hi - 0.15), disc(hi + 0.05), disc(hi + 0.05, -0.33), disc(hi, -0.33)], { cap: false });
    m.skin(water, [disc(hi, -0.33)]);
  }
  if (!light) {
    // The fountain is shown at rest, with its low nozzle rings.
    for (const [r, z, n, wide] of [
      [20, 42.95, 20, 1.07],
      [15.4, 44.45, 40, 0.37],
      [4.3, 46.3, 16, 0.22],
    ]) {
      for (const [x, , v] of round(r, z, n, 0, -290)) {
        m.skin(bronze, [round(wide, z - 0.08, 10, x, v), round(wide, z + 0.15, 10, x, v)]);
        m.skin(metal, [round(wide * 0.68, z + 0.15, 10, x, v), round(wide * 0.68, z + 0.21, 10, x, v)]);
      }
    }
    for (const sign of sides) path(m, stone, sign * 36.95, 0.5, 250, 325, 0.08);
    for (const d of [254, 257, 321, 323]) path(m, stone, 0, 73.4, d, d + 0.2, 0.086);
    const rim = [tier(lawn, 42.51, 1.008), tier(lawn, 42.51, 1.021)];
    m.skin(riser, rim, { cap: false });
  }
  // Two flights, landing, and the three short channels above the roundabout.
  for (const side of sides) {
    flight(m, light, side * 20.8, 19.2, 325, 337.5);
    parapet(m, light, side * 30.4, 0.38, 325, 337.5, 42, 38.8);
    path(m, grass, side * 10.65, 1.1, 325, 337.5, 0.08);
  }
  for (const x of [-6.5, 0, 6.5]) {
    path(m, grass, x, 6.5, 325, 337.5, 0.072);
    for (const [a, b] of [
      [327.5, 330],
      [330, 333.35],
      [333.35, 337],
    ]) {
      pool(m, light, x, a, b, 4.55, 0, height(a) + 0.29, height(b) - 0.25);
    }
  }
}

function columns(m, light) {
  borders(m, 196, 250);
  // Four unornamented 20 m columns on the individual mapped bases.
  const floor = 46.6,
    white = "stone #e7dcc9",
    shade = "stone #cdbfa9";
  path(m, pave, 0, 103, 196, 232);
  path(m, pave, 0, 18.7, 247.1, 250);
  for (const x of [-8.75, -2.85, 3.05, 8.9]) {
    const at = (z, r) => round(r, floor + z, light ? 12 : 24, x, -227.25);
    const block = (w, lo, hi, mat) => m.box(mat, x, -227.25, w, w, floor + lo, floor + hi);
    block(3.76, 0, 0.52, shade);
    block(3.36, 0.52, 1.53, white);
    block(3.55, 1.53, 1.78, shade);
    m.skin(white, [at(1.78, 1.48), at(2.07, 1.48), at(2.32, 1.17), at(18.86, 1.01), at(19.2, 1.32)]);
    block(2.97, 19.2, 19.7, shade);
    block(3.28, 19.7, 20, white);
  }
  pool(m, light, 0.2, 232.3, 247.1, 18.55, 3.1, 44.93, 42.75);
  pool(m, light, 0.2, 231.7, 237, 17.1, 1.6, 46.25, 44.9);
  for (const side of sides) {
    path(m, grass, side * 10.65, 2.7, 232, 248);
    flight(m, light, side * 19.4, 14.8, 232, 244.5);
    path(m, pave, side * 19.4, 14.8, 244.5, 250);
    path(m, pave, side * 10.7, 2.6, 248, 250);
    for (const x of [12, 26.8])
      for (const [a, b] of [
        [232, 236],
        [236, 239.5],
        [239.5, 244.5],
      ]) {
        parapet(m, light, side * x, 0.51, a, b, height(a), height(b));
      }
    // A pair of escalators to either side of the main steps.
    panel(m, pave, side * 38, 2.5, 232, 238, 46.66);
    steps(m, light, side * 38, 2.35, 238, 250, 46.6, 43, 27, metal);
    for (const x of [36.9, 39.1]) parapet(m, light, side * x, 0.2, 238, 250, 46.6, 43, 0.96, metal);
    if (!light) {
      for (const d of [200, 211, 222]) path(m, stone, side * 26, 51, d, d + 0.25, 0.082);
      for (const x of [12, 26.8, 38]) path(m, stone, side * x, 0.3, 196, 232, 0.08);
    }
  }
}

// Up the side flights one reaches Passeig de Jean Forestier, turns out
// around a planted bank and back towards the museum's central door.
function cascades(m, light) {
  borders(m, 0, 196);
  path(m, pave, 0, 31, 3.5, 18);
  flight(m, light, 0.12, 19.65, 0, 3.5);
  flight(m, light, 0, 35, 18, 26);
  if (!light) for (const x of [-7.3, 0, 7.3]) rail(m, x, 18, 22.2, 80.5, 78.9);
  for (const side of sides) {
    // At the mirador the paved walk passes between the two lawns.
    for (const [a, b] of [
      [4, 13.8],
      [16, 18],
    ])
      path(m, grass, side * 21, 10, a, b);
    path(m, pave, side * 19.75, 8.5, 13.8, 16);
    for (const [x, d] of data.street_lamp) {
      if (light || Math.sign(x) !== side) continue;
      const z = ground(x, d);
      m.bar(metal, [x, z - 0.8, -d], [x, z + 4.3, -d], 0.13);
      m.box("lamp #ead9b9", x, -d, 0.38, 0.38, z + 4.25, z + 4.87);
      m.box(metal, x, -d, 0.48, 0.48, z + 4.87, z + 4.98);
    }
    const turn = (x, w, a, b) => path(m, pave, side * x, w, a, b);
    turn(28.6, 22.2, 22.2, 26);
    flight(m, light, 16 * side, 6.6, 26, 45.5);
    turn(27.9, 30.4, 45.5, 51.5);
    flight(m, light, 40 * side, 6.2, 51.5, 71.5);
    turn(32.75, 20.7, 71.5, 76);
    flight(m, light, 26.1 * side, 7.4, 76, 81.6);
    path(m, grass, side * 31.7, 24.6, 26, 45.5);
    path(m, grass, side * 24.8, 23.8, 51.5, 71.5);
    path(m, grass, side * 17.65, 9.3, 71.5, 81.6);
    path(m, grass, side * 36.95, 13.8, 76, 81.6);
    for (const [x0, x1, a, b] of [
      [12.65, 19.35, 26, 45.5],
      [36.8, 43.2, 51.5, 71.5],
      [22.3, 29.9, 76, 81.6],
    ]) {
      for (let i = 1; i < levels.length; i++) {
        const [u, h] = levels[i - 1],
          [v, k] = levels[i];
        if (u < a || v > b) continue;
        for (const x of [x0, x1]) parapet(m, light, side * x, 0.56, u, v, h, k);
        if (!light) rail(m, (side * (x0 + x1)) / 2, u, v, h, k);
      }
    }
    for (const [a, b] of [
      [45.5, 51.5],
      [51.5, 58.8],
      [58.8, 64.5],
      [64.5, 71.5],
    ])
      parapet(m, light, side * 12.6, 0.6, a, b, height(a), height(b));
    parapet(m, light, side * 12.6, 0.6, 71.5, 76, 65.1, 65.1);
    if (!light) {
      for (const [a, b, d] of [
        [19, 43, 45.5],
        [12.6, 36.8, 51.5],
        [12.6, 36.8, 71.5],
        [29.9, 43, 76],
      ]) {
        const z = height(d);
        m.box(stone, (side * (a + b)) / 2, -d, b - a, 0.54, z - 0.2, z + 0.74);
        m.box(cap, (side * (a + b)) / 2, -d, b - a, 0.68, z + 0.74, z + 0.85);
      }
    }
    turn(26, 7.4, 85, 98);
    path(m, grass, side * 11.1, 22.2, 85, 98);
    if (!light) {
      // The clipped hedges at the two turns stop before the stair openings.
      for (const [x, w, d] of [
        [30.5, 20, 44.4],
        [24.6, 22, 52.4],
        [24.6, 22, 70.6],
      ]) {
        planter(m, side * x, w, d, 1.25, height(d) - 0.32, 1.42);
      }
    }
  }
  path(m, pave, 0, 85, 81.6, 85);
  // Upper cascade, from the three small basins beneath the belvedere.
  path(m, stone, 0, 24.6, 26, 30.5);
  for (const x of [-7.9, 0.3, 8.5]) pool(m, light, x, 30.5, 33.2, 6.7, 0.86, 77.74, 76.4);
  for (const [a, b, z] of [
    [32.7, 37.7, 76.96],
    [37.6, 44.5, 75.84],
    [44.4, 51.5, 73.02],
    [51.4, 59.7, 72.14],
    [59.6, 74, 68.94],
  ]) {
    pool(m, light, 0.18, a, b, 23.7, b === 74 ? 4.6 : 0, z, height(b) - 0.25);
  }
  path(m, pave, 0, 24, 74, 81.6);
  // The three curved spills descend between two runs of thirteen pools.
  for (const [a, b, z] of [
    [101.5, 114.6, 61.65],
    [111, 126.8, 58.17],
    [123, 140.5, 54.48],
  ]) {
    pool(m, light, 0.2, a, b, 17.4, 3.6, z, height(b) - 0.45);
  }
  path(m, stone, 0, 18, 98, 101.5);
  for (const side of sides) {
    for (let j = 0; j < 13; j++) {
      const d = 99.1 + j * 3 + (side > 0 ? 0.35 : 0),
        x = side * 11.73 + 0.2;
      if (light) m.box(water, x, -d - 1.28, 2.52, 2.55, height(d) - 1.4, height(d) + 0.4);
      else pool(m, false, x, d, d + 2.6, 2.94, 0, height(d) + 0.45, height(d + 2.6) - 0.3);
    }
    path(m, grass, side * 11.15, 4.9, 98, 139);
    path(m, grass, side * 19.94, 4.3, 98, 139);
    flight(m, light, 26.3 * side, 8, 98, 139);
    for (let j = 1; j < levels.length; j++) {
      const [a, y] = levels[j - 1],
        [b, z] = levels[j];
      if (a < 98 || b > 139) continue;
      steps(m, light, side * 16.35, 2.38, a, b, y, z, Math.max(1, Math.round((b - a) / 0.38)), metal);
      for (const x of [15.1, 17.6]) parapet(m, light, side * x, 0.22, a, b, y, z, 0.95, metal);
      for (const x of [9.18, 13.8, 22.2, 30.4]) parapet(m, light, side * x, 0.48, a, b, y, z);
      if (!light) {
        rail(m, side * 26.3, a, b, y, z);
        const n = Math.ceil((b - a) / 2);
        for (let i = 0; i < n; i++) {
          const d = mix(a, b, (i + 0.5) / n);
          planter(m, side * 19.94, 3.3, d, (b - a) / n + 0.01, height(d) - 0.26, 1.58);
        }
      }
    }
  }
  path(m, pave, 0, 61.5, 139, 179);
  if (!light) for (const d of [144, 155, 166, 177]) path(m, stone, 0, 61.5, d, d + 0.23, 0.08);
  flight(m, light, 0, 26.3, 179, 192.6);
  path(m, pave, 0, 27, 192.6, 196);
  for (const side of sides) {
    path(m, grass, side * 19.25, 11.1, 179, 196);
    path(m, pave, side * 27.5, 5.3, 179, 196);
    // The width of the grass increases with the opening between the halls.
    for (const [a, b] of [
      [184, 189],
      [189, 192.6],
      [192.6, 196],
    ]) {
      const strip = (d) => [30.2, width(d) - 0.25].map((x) => [side * x, height(d) + 0.07, -d]);
      const ring = [...strip(a), ...strip(b).reverse()];
      m.quad(grass, ...(side < 0 ? ring.reverse() : ring));
    }
    for (const [a, b] of [
      [179, 182],
      [182, 189],
      [189, 192.6],
    ]) {
      parapet(m, light, side * 13.4, 0.64, a, b, height(a), height(b));
    }
    if (!light) {
      for (const x of [9.2, 21.1]) path(m, stone, side * x, 0.28, 140, 178, 0.082);
      for (let d = 182; d < 195; d += 2) planter(m, side * 17.5, 7, d, 2, height(d) - 0.17, 0.96);
    }
  }
}

// Append the two missing pedestrian crossings without renumbering a street.
// As on the Cheonggyecheon, their unnamed paths have no motor traffic facts.
function approaches() {
  const facts = read(folder + "road-facts.json");
  if (facts.fits !== fingerprint(scene)) throw Error("Run road-facts for Barcelona before adding the footbridges.");
  for (const { x, line } of bridges) {
    const deck = [5.6, ...line.flatMap(([d, y]) => [...grid(x, d).map(Math.round), +(2 * y).toFixed(2)])];
    const index = scene.decks.findIndex((v) => v[1] === deck[1] && v[2] === deck[2]);
    if (index >= 0) {
      if (scene.deckPaths?.[index] !== "model") throw Error("Check the existing footbridge near " + x);
      scene.decks[index] = deck;
      continue;
    }
    (scene.deckPaths ??= {})[scene.decks.length] = "model";
    scene.decks.push(deck);
    scene.deckColors.push("");
    for (const key of ["name", "kind"]) facts.decks[key].push(0);
  }
  facts.fits = fingerprint(scene);
  place.counts.bridges = scene.decks.length;
  writeFileSync(folder + "road-facts.json", JSON.stringify(facts));
  if (!outlinesOf(scene).has(data.alfons[0])) {
    scene.buildings.push(data.alfons);
    place.counts.drawn++;
    place.counts.guessed++;
  }
}

// The builder scatters extra trees on lawns and beside roads. Keep all the
// mapped trees, but not the generated ones inside the stairs or the plaza.
function clearWalk() {
  const path = folder + "trees.bin",
    buffer = readFileSync(path),
    kept = [];
  for (let i = 0; i < buffer.length; i += 6) {
    const u = buffer.readInt16LE(i) / 2 + 1402.75,
      v = buffer.readInt16LE(i + 2) / 2 + 2022.5;
    const x = abs(u * c + v * s),
      d = v * c - u * s;
    if (
      i / 6 >= place.counts.mappedTrees &&
      ((d >= 75 && d < 340 && x < width(d)) || (d > 45 && d < 51.5 && x < 44) || (d > 25 && d < 46 && x < 19.6))
    )
      continue;
    kept.push(buffer.subarray(i, i + 6));
  }
  writeFileSync(path, Buffer.concat(kept));
  place.counts.trees = kept.length;
}

mkdirSync(".cache", { recursive: true });
terrace();
approaches();
clearWalk();
if (!place.sources.some((e) => e.url === source))
  place.sources.push({
    name: by,
    license,
    url: source,
    used: "Avinguda de la Reina Maria Cristina, Font Màgica, Les Quatre Columnes and the steps to the Palau Nacional",
  });
// Keep short records together, with one line per piece of walking surface.
const list = (items, indent) => "[\n" + items.map((item) => indent + "  " + item).join(",\n") + "\n" + indent + "]";
const inline = (item) => JSON.stringify(item);
function formatPit({ edge, floor, ...rest }) {
  const title = JSON.stringify(rest, null, 2).slice(0, -2).replaceAll("\n", "\n    ");
  return title + ',\n      "edge": ' + inline(edge) + ',\n      "floor": ' + list(floor.map(inline), "      ") + "\n    }";
}
const text = JSON.stringify(place, null, 2)
  .replace(/  "landmarks": \[\n[^]*?\n  \]/, '  "landmarks": ' + list(place.landmarks.map(inline), "  "))
  .replace(/  "pits": \[\n[^]*?\n  \]/, '  "pits": ' + list(place.pits.map(formatPit), "  "));
writeFileSync(folder + "place.json", text + "\n");
writeFileSync(file, JSON.stringify(scene));
await put(
  "maria-cristina",
  "r14721229",
  "Avinguda de la Reina Maria Cristina",
  502,
  avenue,
  "Two pedestrian walks, 44 mapped basins, benches, poles and two footbridges. Paving, street lighting, heights and colors are estimates.",
);
await put(
  "font-magica",
  "w35816134",
  "Font Màgica de Montjuïc",
  290,
  fountain,
  "The mapped outline and two plain circular pools, shown at rest. The two upper pools are 35 and 12 m across. Materials, nozzles, paving, the channels and steps at the street are estimates.",
);
await put(
  "quatre-columnes",
  "r1819559",
  "Les Quatre Columnes",
  227.25,
  columns,
  "Four mapped bases, each supporting a plain shaft and cap, 20 m overall. The steps, landings and basin in front follow the open map. Finishes and intermediate dimensions are estimates.",
);
await put(
  "escales-montjuic",
  "w61885588",
  "Plaça de les Cascades",
  153,
  cascades,
  "From the square to the museum. Mapped stairs, landings, two runs of thirteen pools and both upper cascades. The 74 and 15 step counts come from the map. Other step counts, slope breaks, parapets and colors are estimates.",
);
