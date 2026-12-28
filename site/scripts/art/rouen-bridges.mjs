// node site/scripts/art/rouen-bridges.mjs [id ...], then npm run roads -- places/fr/rouen
// Each line runs from the left bank to the right bank. Positions in meters
// east and north of the map center, heights relative to its 1.1 m datum.
// See places/fr/rouen/SOURCES.md for the surveys and published dimensions.
import { mkdirSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, shape, mix } from "./tools.mjs";
import { portable, times } from "./rouen.mjs";

const stone = "stone #c0b39f",
  concrete = "concrete #c9c7bd",
  edge = "concrete #dedbd1",
  foot = "concrete #89877f",
  iron = "metal #667478",
  paving = "concrete #878784",
  rail = "metal #9ea6a7";
const both = [-1, 1],
  { cos, sin, PI, hypot, min, max, abs, ceil, round } = Math;
const bridges = [
  {
    id: "pont-flaubert",
    name: "Pont Gustave-Flaubert",
    building: "w339160917",
    width: 50,
    // Four fenders and four shafts are also buildings in the source map.
    replaces: [699372489, 699372490, 699372491, 699372492, 699372493, 699373006, 699373007, 699373008].map(
      (n) => "w" + n,
    ),
    line: [
      [-2103, -62, 14.1],
      [-2108, -20, 14.7],
      [-2114, 14, 15],
      [-2122, 49, 15.2],
      [-2131, 83, 15.4],
      [-2154, 151, 15.9],
      [-2175, 214, 16.3],
      [-2196, 275, 16.8],
      [-2214, 328.5, 17.1],
      [-2233, 385, 17.4],
      [-2252.5, 441, 17.1],
      [-2271, 494, 16.6],
      [-2285, 526, 15.8],
      [-2307, 568, 14.2],
    ],
    draw: lift,
    notes:
      "The two decks stay lowered. Four plain shafts and four circular fenders replace eight map buildings. The forks, cross-pieces and hangers are omitted to respect the project's copyright guidance for recent designs.",
  },
  {
    id: "pont-guillaume",
    name: "Pont Guillaume-le-Conquérant",
    building: "w102777110",
    width: 26,
    line: [
      [-1072, -128, 11.9],
      [-1049, -79, 12.9],
      [-1028, -34, 13.4],
      [-1016, -9, 13.5],
      [-998, 29, 13.2],
      [-974, 80, 12.1],
      [-948, 135, 10.8],
      [-927, 179, 9.9],
      [-912, 204, 8.9],
    ],
    draw(b) {
      const depth = (s) => 1.9 + 2.6 * max(0, 1 - min(abs(s - 56), abs(s - 190)) / 63) ** 2;
      street(b, 13, 2.4, "metal #847a5e");
      girders(b, 0, b.len, 7, 10.5, depth, "paint #d9b866");
      for (const s of [4, 56, 190, 237, 281, 326, b.len - 3])
        b.pier(s, 0, s === 56 || s === 190 ? 6 : 3, 21, b.h(s) - depth(s), concrete);
    },
    notes: "The gold girders deepen above the two main piers. The map keeps its own ramps on the right bank.",
  },
  {
    id: "pont-jeanne",
    name: "Pont Jeanne d’Arc",
    building: "w76827435",
    width: 20,
    line: [
      [-534, -349, 11.3],
      [-517, -305, 12.1],
      [-500, -260, 13],
      [-493, -240, 13.1],
      [-483, -213, 12.5],
      [-465, -165, 11],
    ],
    draw(b) {
      const deep = (s) => 1.35 + 3.45 * max(0, 1 - min(abs(s - 48), abs(s - 148)) / 49) ** 2;
      street(b, 10, 1.9, rail, null);
      girders(b, 0, b.len, 7, 8.7, deep, "paint #88b8cc");
      for (const s of [1, 48, 148, b.len - 1]) b.pier(s, 0, 4.1, 19.5, b.h(s) - deep(s), stone);
      // Tram tracks are downstream. The road on the map is on the other side.
      for (const m of [2.4, 5.75]) tracks(b, m, false);
      for (let s = 9; s < b.len; s += 28) {
        b.bar(iron, [s, 7.77, 0], [s, 7.77, 7.1], 0.17);
        b.bar(iron, [s, 7.77, 6.45], [s, 1.25, 6.45], 0.11);
        b.bar(iron, [s, 7.77, 5.1], [s, 5.5, 6.45], 0.08);
      }
      for (const m of [2.4, 5.75]) b.band(iron, 0, b.len, m, 0.05, 6.33, 6.41);
    },
    notes: "Seven variable-depth girders with 48, 100 and 48 m spans. The two tram tracks are part of the shape.",
  },
  {
    id: "pont-boieldieu",
    name: "Pont Boieldieu",
    building: "w82565552",
    width: 24,
    line: [
      [-325, -450, 10.5],
      [-309, -413, 11.3],
      [-293, -377, 12.3],
      [-281, -349, 13],
      [-273, -331, 13.1],
      [-261, -303, 12.6],
      [-249, -276, 11.7],
      // Allow 0.6 m for the coarse ground grid below the north approach.
      [-234, -240, 11.3],
    ],
    draw(b) {
      const a = 49 + 33.17,
        c = a + 85;
      // Start the lamps 10 m in so the last pair clears the north plinths.
      street(b, 12, 4, iron, 10);
      const depth = (s) => 1.65 + 3.25 * max(0, 1 - min(abs(s - a), abs(s - c)) / 41) ** 2;
      girders(b, 0, b.len, 6, 10.6, depth, "metal #819992");
      for (const s of [3, 26, 49, a, c, c + 33.17, b.len - 2])
        b.pier(s, 0, s === a || s === c ? 4.7 : 3, 22.5, b.h(s) - depth(s), stone);
      // Keep the four plinths bare, including in the close-up model.
      for (const s of [49, c + 33.17])
        for (const k of both) {
          const m = k * 10.4;
          b.block(stone, s, m, 3.8, 2.95, 0, 2.1);
          b.block(edge, s, m, 4.1, 3.1, 2.1, 2.35);
        }
    },
    notes:
      "The three main spans are 33.17, 85 and 33.17 m. The ends are adjusted by 0.6 m to meet the south approach and clear the modeled north quay. The four plinths are bare to respect the project's copyright guidance for sculptures.",
  },
  {
    id: "pont-corneille",
    name: "Pont Pierre-Corneille",
    building: "w81568433",
    width: 28,
    line: [
      [-77, -580, 11.6],
      [-46, -555, 12.8],
      [-23, -536, 13.3],
      [0, -517, 13],
      [18, -502, 12.5],
      [28, -494, 12],
      [35, -485, 12],
      [45, -453, 12.8],
      [56, -415, 13.2],
      [68, -377, 12.5],
      [78, -343, 11.6],
    ],
    draw(b) {
      street(b, 14, 5, rail);
      for (const [a, c] of [
        [17, 117],
        [165, 265],
      ]) {
        const depth = (s) => 1.55 + 3 * max(0, 1 - min(abs(s - a), abs(s - c)) / 35) ** 2;
        girders(b, a === 17 ? 0 : 142, a === 17 ? 142 : b.len, 9, 12.4, depth, "metal #778685");
        for (const s of [a, c]) b.pier(s, 0, 5.4, 26.8, b.h(s) - depth(s), stone);
      }
      for (const s of [2, 139, b.len - 3]) b.pier(s, 0, 3.5, 24, b.h(s) - 1.9, concrete);
    },
    notes:
      "Two separate 100 m cantilever spans meet over the tip of Île Lacroix. Each side has nine steel beams and the footways are 5 m wide.",
  },
  {
    id: "pont-mathilde",
    name: "Pont Mathilde",
    building: "w385568695",
    width: 22.7,
    line: [
      [381, -1197, 12.3],
      [434, -1135, 14],
      [478, -1089, 15.2],
      [514, -1052.5, 16.1],
      [550, -1016, 16.6],
      [574, -990, 16.7],
      [592, -966, 16.8],
      [610, -939, 16.8],
      [627, -911, 16.7],
      [640, -879, 16.5],
      [664, -830, 15.7],
      [684, -788, 14.9],
      [708, -737, 14.1],
    ],
    draw(b) {
      street(b, 11.35, 1.25, iron);
      const deck = "metal #637981";
      for (const [l, r] of [
        [0, 80],
        [80, 195],
        [446, 560],
        [560, b.len],
      ])
        girders(b, l, r, 2, 6.8, () => 3.55, deck);
      // Twin box girders on the island between the two steel river spans.
      const depth = (s) => 3.5 + 2.35 * max(0, 1 - min(abs(s - 228), abs(s - 409)) / 40) ** 2;
      for (const k of both) b.band(concrete, 195, 446, 5.3 * k, 8.5, (s) => -depth(s), -0.52, 4);
      for (const s of [4, 43, 80, 228, 284, 350, 409, 560])
        for (const k of both) b.pier(s, k * 5.2, 3.8, 6.8, b.h(s) - (s > 195 && s < 446 ? depth(s) : 3.55), concrete);
      b.band(edge, 0, b.len, 0, 0.62, 0, 0.84);
    },
    notes:
      "Two metal spans of 115 and 114 m, separated by the 251 m concrete structure across the island. Only the through carriageway is modeled. Ramps follow the map.",
  },
  {
    id: "viaduc-eauplet",
    name: "Viaduc d’Eauplet",
    building: "w433093585",
    width: 10.5,
    line: [
      [900, -1642, 11.3],
      [964, -1580, 11.6],
      [1027.5, -1518, 11.8],
      [1091, -1456, 12.1],
      [1155, -1394, 12.3],
    ],
    draw: railway,
    notes:
      "Four double Warren truss spans on three piers and two abutments. Rails are static. The rising upper chords, portal bracing and track details are estimated from photographs.",
  },
];

// Distances s along the axis, m to its left. Height offsets are relative to
// the road, except on piers which start below river level.
function framework(line) {
  const g = shape(),
    stations = [0];
  for (let i = 1; i < line.length; i++)
    stations.push(stations[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const len = stations.at(-1),
    axis = [0, 1, 2].map((j) => line.map((p, i) => [stations[i], p[j]]));
  const [x, y, h] = axis.map((p) => (s) => along(p, s)),
    mid = len / 2,
    height = round(h(mid) * 10) / 10;
  const point = (s, m, z) => {
    const dx = x(s + 6) - x(s - 6),
      dy = y(s + 6) - y(s - 6),
      t = m / hypot(dx, dy);
    return [x(s) - dy * t - x(mid), z - height + 0.2, -y(s) - dx * t + y(mid)];
  };
  const val = (v, s) => (typeof v === "function" ? v(s) : v);
  const local = ([s, m, d]) => point(s, m, h(s) + d);
  const bar = (mat, a, b, w, r = w) => g.bar(mat, local(a), local(b), w, r);
  function band(mat, start, end, center, width, bottom, top, step = 9) {
    const n = ceil((end - start) / step);
    const rows = times(n + 1, (i) => {
      const s = mix(start, end, i / n),
        m = val(center, s),
        r = val(width, s) / 2;
      const lo = h(s) + val(bottom, s),
        hi = h(s) + val(top, s);
      return [point(s, m - r, lo), point(s, m + r, lo), point(s, m + r, hi), point(s, m - r, hi)];
    });
    for (let j = 1; j <= n; j++)
      for (let i = 0; i < 4; i++) {
        let k = (i + 1) % 4;
        g.quad(mat, rows[j - 1][i], rows[j - 1][k], rows[j][k], rows[j][i]);
      }
    g.quad(mat, ...rows[0].toReversed());
    g.quad(mat, ...rows.at(-1));
  }
  function block(mat, s, m, l, w, lo, hi) {
    band(mat, s - l / 2, s + l / 2, m, w, lo, hi);
  }
  function column(mat, s, m, d, w, lo, hi, roundEnds = false) {
    const ring = (z) =>
      roundEnds
        ? times(20, (i) => {
            const a = (i * PI) / 10;
            return point(s + (cos(a) * d) / 2, m + (sin(a) * w) / 2, z);
          })
        : [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([i, j]) => point(s + (i * d) / 2, m + (j * w) / 2, z));
    g.skin(mat, [ring(lo), ring(hi)], { base: true });
  }
  function pier(s, m, d, w, z, mat) {
    column(foot, s, m, d + 0.8, w + 0.65, -1.2, 2);
    column(mat, s, m, d, w, 1.9, z - 0.6);
    column(edge, s, m, d + 0.5, w + 0.5, z - 0.6, z - 0.18);
    column(iron, s, m, d - 0.5, w - 0.7, z - 0.18, z + 0.08);
  }
  function fence(m, mat, spacing = 3.2) {
    for (const z of [0.54, 1.17]) band(mat, 0, len, m, 0.095, z, z + 0.11);
    const n = ceil(len / spacing);
    for (let i = 0; i < n; i++) {
      let s = ((i + 0.5) * len) / n;
      bar(mat, [s, val(m, s), 0.04], [s, val(m, s), 1.2], 0.11);
    }
  }
  return { g, h, bar, band, block, pier, column, fence, len, height, origin: [x(mid), y(mid)] };
}

function street(b, r, walk, trim, firstLamp = 13) {
  b.band(paving, 0, b.len, 0, 2 * r, -0.63, -0.18, 5);
  for (const k of both) {
    b.band(concrete, 0, b.len, k * (r - walk / 2), walk, -0.61, 0.12, 5);
    b.band(edge, 0, b.len, k * (r - 0.11), 0.28, -0.75, 0.2, 5);
    b.fence(k * (r - 0.22), trim);
    if (firstLamp !== null)
      for (let s = firstLamp; s < b.len - 3; s += 31) {
        const m = k * (r - 0.74);
        b.bar(iron, [s, m, 0], [s, m, 7.65], 0.16);
        b.bar(iron, [s, m, 7.43], [s, m - 1.6 * k, 8.05], 0.14);
        b.bar("lamp #ffdca7", [s, m - 1.54 * k, 8.04], [s, m - 2.55 * k, 8.04], 0.38, 0.2);
      }
  }
}
function girders(b, a, c, n, r, depth, mat) {
  for (let i = 0; i < n; i++) {
    const m = mix(-r, r, i / (n - 1));
    b.band(mat, a, c, m, n === 2 ? 0.62 : 0.35, (s) => -depth(s), -0.56, 3);
    b.band(
      mat,
      a,
      c,
      m,
      n === 2 ? 1.12 : 0.72,
      (s) => -depth(s) - 0.05,
      (s) => -depth(s) + 0.13,
      3,
    );
  }
  for (let s = a + 4; s < c; s += 8) b.block(iron, s, 0, 0.26, 2 * r, -min(1.63, depth(s)), -0.62);
}

function tracks(b, m, sleepers) {
  if (sleepers) for (let s = 0.5; s < b.len; s += 0.9) b.block("metal #695f53", s, m, 0.23, 2.52, -0.08, 0.06);
  for (const k of both) b.band(iron, 0, b.len, m + k * 0.72, 0.12, sleepers ? 0 : -0.18, sleepers ? 0.18 : 0.04);
}
function railway(b) {
  const steel = "metal #89979e",
    light = "metal #b0bec5",
    shade = "metal #51606b";
  b.band(shade, 0, b.len, 0, 10.5, -1.15, -0.06);
  for (const k of both) {
    tracks(b, k * 1.94, true);
    b.fence(k * 5.13, steel, 3.8);
  }
  const span = b.len / 4;
  for (let i = 0; i <= 4; i++)
    b.pier(i === 0 ? 2 : i === 4 ? b.len - 2 : i * span, 0, 4.6, 12.5, b.h(i * span) - 1.11, stone);
  // Each pair of spans has one high point above its intermediate pier.
  for (let i = 0; i < 4; i++) {
    const top = (j, k) => [(i + j / 16) * span, k * 4.55, 5.7 + 9.4 * (i % 2 ? 1 - j / 16 : j / 16) ** 2];
    const bottom = (j, k) => [(i + j / 16) * span, k * 4.55, -0.56];
    for (let j = 0; j < 16; j++) {
      for (const k of both) {
        b.bar(light, top(j, k), top(j + 1, k), 0.55, 0.46);
        b.bar(steel, bottom(j, k), bottom(j + 1, k), 0.69, 0.99);
        b.bar(steel, top(j, k), bottom(j + 1, k), 0.26, 0.34);
        b.bar(steel, top(j + 1, k), bottom(j, k), 0.26, 0.34);
        if (j % 4 === 0) b.bar(shade, top(j, k), bottom(j, k), 0.35);
        if (j % 2 === 0) b.bar(steel, top(j, k), top(j + 2, -k), 0.23);
      }
      b.bar(steel, top(j, -1), top(j, 1), 0.3);
    }
  }
  for (const k of both) b.bar(steel, [b.len, k * 4.55, -0.56], [b.len, k * 4.55, 5.7], 0.35);
  b.bar(steel, [b.len, -4.55, 5.7], [b.len, 4.55, 5.7], 0.35);
}

function lift(b) {
  const pale = "concrete #e0dfd8",
    steel = "metal #aeb8bf",
    dark = "metal #616d75";
  // The two approaches fan out to pass on either side of the lifting towers.
  const offset = (s) =>
    along(
      [
        [0, 8.2],
        [78, 9.3],
        [145, 11.8],
        [207, 14.4],
        [332, 15.2],
        [406, 17],
        [529, 17],
        [575, 16.4],
        [628, 14.4],
        [b.len, 9],
      ],
      s,
    );
  for (const k of both) {
    const center = (s) => k * offset(s);
    b.band(paving, 0, b.len, center, 16.2, -0.63, -0.18, 5);
    b.band(steel, 0, b.len, center, 12.4, -3.35, -0.61, 5);
    for (const j of both) {
      const m = (s) => center(s) + j * 7.89;
      b.band(edge, 0, b.len, m, 0.43, -1, 0.53, 5);
      b.fence(m, rail, 4);
      b.band(dark, 0, b.len, (s) => center(s) + j * 5.96, 0.6, -3.46, -3.2, 5);
    }
    for (const s of [5, 51, 108, 177, 245, 310, 363, 569, 619, b.len - 6]) {
      b.column(concrete, s, center(s), 3.7, 6.6, -1, b.h(s) - 4.5, true);
      b.column(foot, s, center(s), 4.6, 10.2, b.h(s) - 4.5, b.h(s) - 3.3);
    }
  }
  for (const [s, j] of [
    [412, 1],
    [524, -1],
  ]) {
    b.column(foot, s, 0, 29, 30, -1, 4, true);
    b.column(pale, s, 0, 29.3, 30.3, 4, 5, true);
    for (const k of both) {
      // The round fenders flank each pair of shafts, outside the carriageways.
      const f = s + k * 11;
      b.column(foot, f, k * 32.1, 21, 21, -1, 4.35, true);
      for (let z = 1; z < 4; z += 0.91) b.column(dark, f, k * 32.1, 21.3, 21.3, z, z + 0.26, true);
      b.column(pale, f, k * 32.1, 21.2, 21.2, 4.35, 4.87, true);
      b.column(pale, s, 4.4 * k, 9.5, 4.35, 4.85, 78.6, true);
      b.column(concrete, s - j * 6.2, k * 15, 3.8, 11, -1, b.h(s) - 3.3);
    }
  }
}

function generate(o) {
  const b = framework(o.line);
  o.draw(b);
  const map = project([49.4402, 1.095]);
  function locate([east, north]) {
    const { lat, lon } = map.from([east * 2, north * 2]);
    return [lat, lon].map((v) => round(v * 1e7) / 1e7);
  }
  const road = {
    height: b.height,
    width: o.width,
    ends: [locate(o.line[0]), locate(o.line.at(-1))],
    along: o.line.map((p) => [...locate(p), p[2]]),
  };
  return { road, at: locate(b.origin), data: portable(glb(b.g), o.name, "MNS") };
}

const selected = process.argv.slice(2);
mkdirSync(".cache", { recursive: true });
for (const o of selected.length
  ? selected.map((id) => {
      const found = bridges.find((b) => b.id === id);
      if (!found) throw Error("Unknown bridge " + id);
      return found;
    })
  : bridges) {
  const { road, at, data } = generate(o),
    file = ".cache/" + o.id + ".glb";
  writeFileSync(file, data);
  await addLandmark(
    "places/fr/rouen",
    file,
    {
      id: o.id,
      name: o.name,
      building: o.building,
      replaces: o.replaces,
      by: "omartineau",
      at,
      road,
      source: "https://www.data.gouv.fr/datasets/mns-lidar-hd",
      license: "CC-BY-4.0",
      notes:
        "Drawn in site/scripts/art/rouen-bridges.mjs. Axis and deck profiles from OpenStreetMap and IGN LiDAR HD. " +
        o.notes +
        " Pier shapes, girder depths, fittings and colours are approximate. See SOURCES.md.",
    },
    console.log,
  );
}
