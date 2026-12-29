// The Hôtel-Dieu is on a slope. Lay the asphalt on the city's triangles
// and take the foot of each length of wall from the same ground.
import { grounds } from "./wasatch-grounds.mjs";
import { roll } from "./temple-kit.mjs";
import { box } from "./masonry.mjs";
import { trim, pale } from "./rouen-gothic.mjs";

const iron = "metal #313e4c",
  masonry = "ashlar #bcae97",
  course = "stone #ddd0b6";
const paving = "concrete #888484",
  stone = "stone #bcb29e";

export function enclosure(s, at, angle, near) {
  const g = grounds("fr/rouen", at);
  const a = (angle * Math.PI) / 180,
    c = Math.cos(a),
    d = Math.sin(a);
  const map = ([x, n]) => [x * c - n * d, x * d + n * c];
  const area = (m, ring, h) => g.area(m, ring.map(map), h, { cell: near ? 1.6 : 5.3 });

  // Western lot, OSM 102219808. The bare northern apron is separate from
  // the marked rows. The short south return runs behind the end pavilion.
  const lot = [
    [-86.1, 55],
    [-85.8, 8.8],
    [-85.2, -28.8],
    [-84.8, -37.7],
    [-44.6, -37.2],
    [-44.2, -71.4],
    [-116.7, -70.9],
    [-119.1, -38.6],
    [-131.2, 54.8],
  ];
  area(paving, lot, near ? 0.11 : 0.18);
  const islands = [
    box(-117.5, -90.7, -43.1, -42.25),
    box(-116.7, -99.2, -54.9, -53.6),
    [
      [-90, -67.5],
      [-74, -67.5],
      [-74, -46.5],
      [-87.6, -46.5],
      [-87.6, -51],
      [-90, -51],
    ],
    box(-125.5, -111.3, 32.2, 36.1),
  ];
  for (const ring of islands) {
    area("planting #68724a", ring, near ? 0.21 : 0.31);
    if (near) g.curb([...ring, ring[0]].map(map), { m: stone, h: 0.23 });
  }

  if (near) {
    // White lines on the aerial photo set the direction and pitch. The
    // parked cars illustrate use of the lot, not a particular day's traffic.
    function row(x0, x1, n0, n1, count, across = false) {
      const step = (across ? n1 - n0 : x1 - x0) / count;
      const colors = ["#ecedeb", "#35363c", "#a7a3a0", "#762e27", "#475c71", "#57585a"];
      for (let i = 0; i <= count; i++) {
        const t = (across ? n0 : x0) + i * step;
        // A single flat stripe would disappear into the slope halfway along.
        area("paint #eeeadd", across ? box(x0, x1, t - 0.058, t + 0.058) : box(t - 0.058, t + 0.058, n0, n1), 0.145);
        const seed = i * 3.1 + n0 * 11.7;
        if (i === count || roll(seed) > 0.42) continue;
        const mid = t + step / 2;
        const center = across ? [(x0 + x1) / 2, mid] : [mid, (n0 + n1) / 2];
        g.car(
          ...map(center),
          angle + (across ? 0 : 90) + (roll(seed * 3) > 0.5 ? 180 : 0),
          colors[Math.floor(roll(seed + 6) * colors.length)],
        );
      }
    }
    row(-125.2, -101.6, 27.1, 31.8, 9);
    row(-125.1, -91.7, 17, 21.8, 13);
    row(-123.6, -91.4, 11.1, 15.9, 13);
    row(-122.2, -91.9, 0.8, 5.6, 12);
    row(-122.1, -91.9, -4.7, 0.1, 12);
    row(-120.1, -91.9, -14.9, -10.1, 11);
    row(-120, -91.9, -20.1, -15.3, 11);
    row(-119, -91.6, -30.7, -25.9, 11);
    row(-117.6, -91.6, -41.8, -37, 10);
    row(-117.1, -94.1, -53.6, -48.8, 9);
    row(-82.7, -46.4, -41.6, -37.5, 14);
    row(-66, -61.1, -65.7, -48.2, 7, true);
    row(-61, -56.1, -60.8, -50.8, 4, true);
    row(-51, -46, -70, -60.1, 4, true);
  }

  // The wall steps in along the north edge. At the square, iron railings
  // on a stone plinth return either side of the open church forecourt.
  function wall(points, high) {
    g.hold(points.map(map), (x, y) => g.ground(x, y) + high, {
      m: masonry,
      cap: course,
      thick: 0.52,
      deep: 0.45,
      every: near ? 3 : 8,
    });
  }
  wall(
    [
      [124, 64.2],
      [123.1, 64],
      [122.5, 63.4],
      [122.5, 62.6],
      [73.3, 62.8],
      [71.2, 60.3],
      [15.3, 60.1],
      [15.2, 55.6],
      [-46.9, 55.1],
      [-131.2, 54.8],
    ],
    3.05,
  );
  wall(
    [
      [-131.2, 54.8],
      [-119.1, -38.6],
      [-116.7, -70.9],
    ],
    2.85,
  );
  wall(
    [
      [122.5, 57.3],
      [123.3, 56.4],
      [124.2, 56.3],
      [124.1, 45.1],
    ],
    3.1,
  );
  wall(
    [
      [124.4, -19.2],
      [124.4, -20.1],
    ],
    3.1,
  );
  wall(
    [
      [124.5, -29.9],
      [124.5, -51.2],
      [123.6, -52.2],
      [105.6, -52.3],
    ],
    2.7,
  );
  wall(
    [
      [81, -67.8],
      [45.6, -67.6],
    ],
    2.7,
  );

  function fence(points) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points.slice(i - 1, i + 1).map(map);
      const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const runs = Math.max(1, Math.round(length / 5.6));
      const spacing = length / runs;
      g.fence([a, b], {
        iron,
        stone: masonry,
        high: 2.86,
        wall: 0.62,
        postWide: 0.63,
        postHigh: 3.47,
        every: spacing + 0.001,
        bars: near ? 0.215 : spacing,
      });
    }
    g.slab(masonry, ...map(points.at(-1)), 0.66, 0.66, -0.25, 3.54, angle);
  }
  fence([
    [-116.7, -70.9],
    [-89.1, -71.1],
  ]);
  fence([
    [-83.7, -71.1],
    [-44.2, -71.4],
    [-44.4, -49],
    [-22.1, -49.1],
  ]);
  fence([
    [-19.2, -49.2],
    [-15.4, -49.2],
  ]);
  fence([
    [45.6, -67.6],
    [45.7, -49.2],
    [22.7, -49.2],
  ]);
  fence([
    [19.2, -49.2],
    [15.7, -49.1],
  ]);
  // The passages have no plinth.
  for (const [x0, x1, n] of [
    [-89.1, -83.7, -71.1],
    [-22.1, -19.2, -49.14],
    [19.2, 22.7, -49.2],
  ])
    g.fence(
      [
        [x0, n],
        [x1, n],
      ].map(map),
      { iron, postWide: 0, high: 2.84, bars: near ? 0.19 : 1 },
    );

  // Return the terrain mesh to the local drawing before the whole model turns.
  g.s.turn(-angle);
  for (const [m, points] of g.s.sets) s.sets.set(m, (s.sets.get(m) ?? []).concat(points));
}

// The entrance has two rusticated stone piers and a raised central arch.
// Heights here are relative to the Hôtel-Dieu, above the sloping street.
export function grille(k, near) {
  const { s } = k;
  const x = 118.56,
    n = 7.65;
  const bar = (a, b, w) => s.bar(iron, [x, a[1], -n - a[0]], [x, b[1], -n - b[0]], w);
  for (const e of [-1, 1]) {
    const y = n + e * 5.58;
    // Stone returns join each pier to the curved brick panel behind it.
    s.box(masonry, x, -y - e * 1.45, 1.9, 1.5, -2, 4.09);
    s.box(trim, x, -y - e * 1.45, 2.04, 1.5, 4.09, 4.28);
    s.box(masonry, x, -y, 2.4, 1.66, -2, 4.14);
    s.box(trim, x, -y, 2.6, 1.94, -1.92, -0.65);
    s.box(trim, x, -y, 2.7, 1.93, 4.14, 4.43);
    s.box(pale, x, -y, 2.88, 2.12, 4.43, 4.61);
    k.turned(
      trim,
      x,
      y,
      [
        [1.27, 4.61],
        [0.36, 5.32],
        [0.36, 5.46],
        [0.23, 5.59],
      ],
      4,
    );
    if (near) {
      for (let j = 0; j < 10; j++) s.box(trim, x, -y, 2.55, 1.8, -0.9 + 0.51 * j, -0.44 + 0.51 * j);
      k.turned(
        trim,
        x,
        y,
        [
          [0.17, 5.57],
          [0.27, 5.7],
          [0.28, 5.88],
          [0.2, 6.04],
          [0.02, 6.12],
        ],
        12,
      );
    }
    bar([2.12 * e, -1.63], [2.12 * e, 3.93], 0.17);
  }
  if (near) {
    for (let i = 0; i < 24; i++) {
      const u = (i * Math.PI) / 24,
        v = ((i + 1) * Math.PI) / 24;
      bar([2.12 * Math.cos(u), 3.76 + 1.8 * Math.sin(u)], [2.12 * Math.cos(v), 3.55 + 1.8 * Math.sin(v)], 0.044);
    }
  }
  const cap = (u) => 3.76 + Math.sqrt(Math.max(0, 2.12 ** 2 - u * u)) * 0.85;
  for (const h of [-0.88, 0.16, 3.51]) bar([-4.78, h], [4.78, h], 0.105);
  const count = near ? 48 : 16;
  for (let i = 0; i <= count; i++) {
    const u = -4.75 + (9.5 * i) / count;
    bar([u, -1.58], [u, cap(u)], near ? 0.052 : 0.11);
  }
  for (const r of near ? [0, -0.21] : [0]) {
    const point = (i) => [2.12 * Math.cos((i * Math.PI) / 24), 3.76 + 1.8 * Math.sin((i * Math.PI) / 24) + r];
    for (let i = 0; i < 24; i++) bar(point(i), point(i + 1), 0.108);
  }
}
