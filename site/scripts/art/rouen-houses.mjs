// node site/scripts/art/rouen-houses.mjs [street id]
// Four corners per main roof, starting at street left and going to the
// right as seen from outside. Local frames follow the bend of each street.
// The map retains each house's full plan and individual page.
import { lift } from "./masonry.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { spot } from "./rouen.mjs";
import { slate, glass, lead, door, wall } from "./rouen-gothic.mjs";
const oak = "paint #624434",
  red = "paint #823f33",
  blue = "paint #405466",
  black = "paint #403332",
  cream = "paint #e8dcc5",
  ochre = "paint #d6b17c";
const even = (a, b) => a.map((v, i) => (v + b[i]) / 2);
const both = [-1, 1];
const drawing = () => {
  const { s, k, row, solid, beam, window, attic } = stone();
  function front(f, top, stories, wood, plaster, shop = true) {
    const l = f.long / 2,
      h = 3.56,
      step = (top - h) / stories;
    const vertical = wood === oak || wood === blue;
    const sash = wood === blue || wood === red ? "paint #d3bd96" : wood;
    const pane = wood === oak ? "glass #62544b" : wood === blue ? "glass #576674" : "glass #495159";
    const post = (u, a, b, d, r = 0.14) => k.block(wood, f, u - r / 2, u + r / 2, a, b, d - 0.09, d + 0.1);
    const lintel = (y, d, r = 0.18) => k.block(wood, f, -l, l, y - r / 2, y + r / 2, d - 0.21, d + 0.12);
    if (shop) {
      const w = Math.min(l * 0.77, 1.31);
      k.pane(door, f, -l + 0.15, -l + w, 0.07, 2.93, 0.035);
      k.pane(glass, f, -l + 0.32, -l + w - 0.13, 1.27, 2.56, 0.055);
      k.pane(pane, f, -l + w + 0.13, l - 0.14, 0.51, 2.86, 0.04);
      for (const u of row(Math.ceil(l), 1.45, w / 2)) {
        if (u > l - 0.57 || u < -l + w + 0.57) continue;
        k.block(wood, f, u - 0.49, u + 0.49, 0.08, 0.42, 0, 0.09);
      }
      for (const y of [0.44, 2.38, 2.95]) lintel(y, 0.17);
      k.block(wood, f, -l, l, 2.93, 3.47, 0, 0.24);
      for (const x of row(
        Math.max(2, Math.round((2 * l - w) / 0.98)),
        (2 * l - w) / Math.max(2, Math.round((2 * l - w) / 0.98)),
        w / 2,
      ))
        post(x, 0.48, 2.9, 0.13, 0.087);
      post(-l + w, 0, h, 0.17, 0.22);
    } else for (const x of row(3, f.long / 3)) window(f, x, 1.4, 0.74, 2.73, 0.07, glass, wood);
    for (const e of both) post(e * (l - 0.13), 0, h, 0.16, 0.24);
    const bays = Math.max(1, Math.floor(f.long / 1.94)),
      span = f.long / bays;
    for (let i = 0; i < stories; i++) {
      const y = h + i * step,
        t = y + step,
        d = 0.19 + 0.13 * i;
      k.block(plaster, f, -l, l, y, t, -0.03, d);
      lintel(y, d + 0.07, 0.25);
      lintel(y + 0.84, d + 0.05, 0.115);
      for (const u of row(bays + 1, span)) {
        const v = u * (1 - 0.09 / l);
        post(v, y, t, d + 0.07, 0.18);
        beam(wood, f.at(v, y - 0.51, d - 0.19), f.at(v, y - 0.04, d + 0.17), 0.16);
      }
      for (const [j, u] of row(bays, span).entries()) {
        const r = Math.min(0.71, span * (vertical ? 0.268 : 0.301));
        for (const e of both) {
          const x = u + e * (span * 0.5 - 0.16);
          if (vertical || (wood === black && j > 0 && j < bays - 1))
            post(u + e * (span * 0.25 + r * 0.5), y + 0.14, t - 0.12, d + 0.035, 0.102);
          else beam(wood, f.at(x, y + 0.91, d + 0.06), f.at(u + e * r, t - 0.18, d + 0.06), 0.112);
          if (wood === oak || i % 2 === 1) post(u + e * span * 0.16, y + 0.14, y + 0.83, d + 0.05, 0.104);
          else
            beam(
              wood,
              f.at(u + e * span * 0.42, y + 0.16, d + 0.061),
              f.at(u - e * span * 0.42, y + 0.8, d + 0.062),
              0.107,
            );
        }
        window(f, u, 2 * r, y + 0.97, t - 0.27, d + 0.04, pane, sash);
        for (const e of both)
          k.pane(cream, f, u + e * r * 0.52 - 0.021, u + e * r * 0.52 + 0.021, y + 1, t - 0.29, d + 0.083);
      }
    }
    const edge = 0.15 + stories * 0.13;
    lintel(top, edge, 0.24);
    return edge;
  }
  function house(p, h, top, stories, wood, gable, plaster = cream, end = false) {
    const fs = solid(p, h, plaster);
    const f = fs[0],
      d = front(f, h, stories, wood, plaster, !end),
      r = f.long / 2;
    const [, , c, e] = p,
      A = spot(f, -r, d + 0.17),
      B = spot(f, r, d + 0.17);
    const low = [A, B, c, e];
    const axis = gable ? [even(A, B), even(c, e)] : [even(A, e), even(B, c)];
    const high = low.map((q, i) => {
      const v = axis[gable ? +(i > 1) : +(i === 1 || i === 2)];
      return v.map((x, j) => x + (q[j] - x) * 0.011);
    });
    s.skin(slate, [lift(low, h), lift(high, top)]);
    beam(lead, ...axis.map(([x, n]) => [x, top, -n]), 0.12);
    if (gable) {
      k.slab(
        plaster,
        f,
        [
          [-r, h],
          [r, h],
          [0, top],
        ],
        -0.03,
        d + 0.18,
      );
      const w = Math.min(0.93, r * 0.61);
      for (const e of both) {
        beam(wood, f.at(e * r, h, d + 0.25), f.at(0, top + 0.08, d + 0.25), 0.19);
        beam(wood, f.at(e * r * 0.88, h, d + 0.24), f.at(0, h + (top - h) * 0.7, d + 0.24), 0.146);
      }
      for (const x of [-0.51, 0.51]) {
        k.block(wood, f, x * r - 0.058, x * r + 0.058, h, h + (top - h) * 0.48, d + 0.15, d + 0.26);
      }
      window(f, 0, w, h + 0.39, h + Math.min(1.69, (top - h) * 0.52), d + 0.28, glass, wood);
    } else {
      const count = Math.max(1, Math.floor(f.long / 3.3));
      for (const x of row(count, f.long / count)) attic(f, x, h + 0.19, 1.29, 1.28, -0.38);
    }
    const back = fs[2],
      m = Math.max(1, Math.floor(back.long / 2.3));
    for (const u of row(m, back.long / m))
      for (let y = 1.09; y < h - 2.1; y += 3.14) window(back, u, 1.02, y, y + 1.84, 0.045, glass, wood);
    if (end) {
      const side = fs[1],
        l = side.long / 2;
      front(side, h, stories, wood, plaster, false);
      k.slab(
        slate,
        side,
        [
          [-l, h],
          [l, h],
          [0, top],
        ],
        -0.1,
        0.58,
      );
      window(side, 0, 1.24, h + 0.48, h + 1.93, 0.62, glass, wood);
      for (const sign of both) beam(wood, side.at(sign * l, h, 0.61), side.at(0, top, 0.61), 0.22);
    }
  }
  return { k, house, solid };
};
async function group(id, name, at, angle, offset, homes, yards = []) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) return;
  const { k, house, solid } = drawing();
  for (const [, p, ...details] of homes) house(p, ...details);
  for (const [p, h] of yards) solid(p, h, wall);
  const [x, n] = offset,
    a = (angle * Math.PI) / 180;
  k.move(-x, 0, n);
  const centre = [
    at[0] + (x * Math.sin(a) + n * Math.cos(a)) / 111260,
    at[1] + (x * Math.cos(a) - n * Math.sin(a)) / 72380,
  ];
  const [building, ...replaces] = homes.map(([id]) => "w" + id);
  await publish(
    k,
    id,
    name,
    building,
    centre,
    angle,
    "Drawn in site/scripts/art/rouen-houses.mjs from OpenStreetMap plans and IGN LiDAR HD roof profiles. The street elevations are interpretations. Gables, timber patterns, shop openings, rear additions and colours are estimated from street photographs.",
    { houses: true, replaces },
  );
}
await group(
  "rue-horloge",
  "Rue du Gros-Horloge",
  [49.44154, 1.09126],
  -25,
  [-22, 0],
  [
    [
      63204491,
      [
        [-15.9, -2.9],
        [-21.45, -1.75],
        [-24.9, -12.2],
        [-18.5, -13.8],
      ],
      13.15,
      16.9,
      3,
      red,
      false,
    ],
    [
      63204484,
      [
        [-13.43, -3.49],
        [-15.9, -2.9],
        [-18.5, -13.8],
        [-14.6, -15.08],
      ],
      12.53,
      15.46,
      3,
      oak,
      true,
    ],
    [
      63204490,
      [
        [-22, -2.7],
        [-26.2, -2.2],
        [-29.3, -11.7],
        [-24.9, -12.2],
      ],
      15.4,
      18.75,
      4,
      black,
      true,
    ],
    [
      63205937,
      [
        [-23.7, 7.5],
        [-18.6, 6.6],
        [-17.27, 18.62],
        [-21.8, 18.5],
      ],
      14.26,
      17.4,
      3,
      blue,
      true,
    ],
    [
      63206148,
      [
        [-28.4, 7.1],
        [-23.99, 6.28],
        [-21.8, 18.5],
        [-26.4, 15.04],
      ],
      12.55,
      16.11,
      3,
      black,
      false,
      ochre,
    ],
    [
      63205790,
      [
        [-31.55, 7.48],
        [-28.4, 7.1],
        [-27.1, 14.9],
        [-30.12, 15.41],
      ],
      15.19,
      18.22,
      4,
      oak,
      true,
    ],
  ],
  [
    [
      [
        [-27.78, -19.8],
        [-18, -22.4],
        [-14.6, -15.1],
        [-24.9, -12.2],
      ],
      10.7,
    ],
  ],
);
await group(
  "vieux-marche",
  "Place du Vieux-Marché",
  [49.44264, 1.08814],
  -19,
  [-41, -7],
  [
    [
      63606180,
      [
        [-33.8, 5.2],
        [-38.4, 4.8],
        [-39.8, -10.9],
        [-35, -11.5],
      ],
      14.15,
      17.7,
      3,
      black,
      true,
    ],
    [
      63606075,
      [
        [-38.4, 4.8],
        [-44.8, 4.3],
        [-45.45, -8.6],
        [-39.8, -10.9],
      ],
      11.48,
      15.91,
      2,
      oak,
      false,
    ],
    [
      63606018,
      [
        [-44.8, 4.3],
        [-51.5, 3.42],
        [-52.7, -5],
        [-45.2, -3.3],
      ],
      14.26,
      17.68,
      3,
      red,
      false,
      ochre,
    ],
    [
      63606292,
      [
        [-51.5, 3.32],
        [-58.7, 4.1],
        [-61.23, -2],
        [-52.71, -5],
      ],
      14.31,
      17.8,
      3,
      black,
      false,
    ],
    [
      63606027,
      [
        [-30.2, 5.5],
        [-33.8, 5.2],
        [-35, -11.5],
        [-31.76, -11.1],
      ],
      15.04,
      17.99,
      3,
      blue,
      true,
    ],
    [
      63606195,
      [
        [-21.6, 6.3],
        [-30.2, 5.5],
        [-30.97, -9.6],
        [-18.8, -9.7],
      ],
      12.59,
      16.09,
      3,
      oak,
      false,
    ],
  ],
  [
    [
      [
        [-46.8, -20.6],
        [-40.9, -21.2],
        [-39.8, -10.9],
        [-45.45, -8.6],
      ],
      9.76,
    ],
    [
      [
        [-42.5, -39],
        [-33.6, -40.6],
        [-31.76, -11.1],
        [-39.8, -10.9],
      ],
      6.85,
    ],
    [
      [
        [-32.61, -24.19],
        [-23.11, -24.45],
        [-22.3, -9.63],
        [-30.97, -9.6],
      ],
      10.64,
    ],
  ],
);
await group(
  "place-pucelle",
  "Place de la Pucelle",
  [49.4421, 1.08869],
  71,
  [15, 0],
  [
    [
      63606084,
      [
        [7.7, 20.8],
        [13.3, 20.5],
        [13.83, 29.6],
        [9.2, 31.8],
      ],
      11.58,
      14.9,
      2,
      red,
      false,
    ],
    [
      63606169,
      [
        [13.3, 20.5],
        [22.1, 20],
        [22.6, 29.3],
        [13.83, 29.6],
      ],
      12.47,
      16.21,
      3,
      black,
      false,
    ],
    [
      63606099,
      [
        [17.69, 7.4],
        [8.2, -4.2],
        [16.4, -9.6],
        [21.7, 4.6],
      ],
      13.63,
      16.87,
      3,
      black,
      false,
    ],
    [
      63606221,
      [
        [8.2, -4.2],
        [6, -7.8],
        [22.7, -18.7],
        [24.3, -14.7],
      ],
      15.81,
      19,
      4,
      oak,
      true,
    ],
    [
      63606039,
      [
        [6, -7.8],
        [1.6, -15.1],
        [12.68, -22.11],
        [16.87, -14.83],
      ],
      16.21,
      20.34,
      4,
      red,
      false,
    ],
  ],
  [
    [
      [
        [12.68, -22.11],
        [20.26, -29],
        [26.7, -20.38],
        [16.87, -14.83],
      ],
      13.78,
    ],
  ],
);
await group(
  "rue-saint-romain",
  "Rue Saint-Romain",
  [49.44095, 1.0949],
  -21,
  [29, 4],
  [
    [
      63420324,
      [
        [29.1, -2],
        [36, -3],
        [37.9, 11.7],
        [30.4, 7.54],
      ],
      13.74,
      17.49,
      3,
      oak,
      true,
    ],
    [
      63419945,
      [
        [23.6, -1],
        [29.1, -2],
        [30.4, 7.54],
        [24.8, 7.2],
      ],
      15.33,
      18.89,
      4,
      black,
      true,
    ],
    [
      63420476,
      [
        [15.8, 0.5],
        [23.6, -1],
        [24.8, 7.2],
        [15.3, 8.3],
      ],
      12.11,
      15.1,
      3,
      blue,
      false,
    ],
    [
      63419927,
      [
        [36, -3],
        [41.7, -4.1],
        [42.69, 10.64],
        [37.9, 11.7],
      ],
      13.61,
      16.9,
      3,
      red,
      false,
    ],
  ],
);
const robec = [49.44141, 1.1016];
await group(
  "rue-eau-de-robec",
  "Rue Eau-de-Robec",
  robec,
  1.6,
  [-23, 14],
  [
    [
      64400558,
      [
        [-38.3, 10.7],
        [-30.9, 9.4],
        [-31.3, 19.3],
        [-39.1, 18.8],
      ],
      16.48,
      20.4,
      4,
      black,
      true,
    ],
    [
      64400884,
      [
        [-30.9, 9.4],
        [-23, 8.3],
        [-24.5, 22.6],
        [-31.5, 22.2],
      ],
      14.43,
      17.7,
      3,
      oak,
      true,
      ochre,
    ],
    [
      668464279,
      [
        [-23.2, 10.2],
        [-17.1, 9.4],
        [-18.1, 19.9],
        [-24.2, 19.9],
      ],
      15.07,
      18.4,
      3,
      blue,
      true,
    ],
    [
      64400552,
      [
        [-17, 7.7],
        [-6.6, 7.4],
        [-8.37, 20.31],
        [-18.1, 19.9],
      ],
      13.53,
      16.6,
      3,
      oak,
      false,
    ],
  ],
);
await group(
  "maison-des-mariages",
  "Musée national de l’Éducation",
  robec,
  1.6,
  [7, -7],
  [
    [
      64400602,
      [
        [15, 1.6],
        [-0.7, -0.1],
        [0.63, -10.8],
        [15.66, -9.61],
      ],
      11.25,
      17.55,
      2,
      oak,
      false,
      cream,
      true,
    ],
  ],
  [
    [
      [
        [0.63, -10.8],
        [1.3, -16.5],
        [16.3, -14.6],
        [15.66, -9.61],
      ],
      13.6,
    ],
  ],
);
await group(
  "maisons-drapiers",
  "Maisons de drapiers, rue Eau-de-Robec",
  robec,
  1.6,
  [49, 15],
  [
    [
      1551383069,
      [
        [42.4, 8.9],
        [48, 7],
        [49.12, 17.66],
        [43.86, 18.36],
      ],
      12.04,
      14.73,
      2,
      black,
      false,
    ],
    [
      64400621,
      [
        [48, 7],
        [53.7, 6],
        [55.6, 22.7],
        [49.6, 22.7],
      ],
      12.1,
      15.22,
      2,
      red,
      true,
    ],
  ],
  [
    [
      [
        [43.86, 18.36],
        [49.12, 17.66],
        [49.9, 32.5],
        [45, 32.7],
      ],
      6.15,
    ],
    [
      [
        [49.6, 22.7],
        [55.6, 22.7],
        [55.9, 35.27],
        [50.12, 35.4],
      ],
      5.09,
    ],
  ],
);
