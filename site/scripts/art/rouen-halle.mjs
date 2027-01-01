// The hall and the Fierte retain separate map pages. In this drawing x runs
// along the ridge towards the chimney. The north side faces Haute-Vieille-Tour.
import { mkdirSync, writeFileSync } from "node:fs";
import { box, lift, sides } from "./masonry.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { glass, lead, slate, iron, pale, trim, shade, gold } from "./rouen-gothic.mjs";
import { portable, spot } from "./rouen.mjs";

const both = [-1, 1],
  limestone = "ashlar #d4c6ad",
  base = "ashlar #baafa0",
  ash = "ashlar #b8b2a7",
  oak = "paint #684836",
  shadow = "paint #373533";

function draw(near) {
  const { k, s, beam, arch, row, rod, pediment, cornice, solid, band } = stone();
  const plan = box(-39.8, 39.8, -9.6, 9.6);
  const [south, east, north, west] = sides(plan);

  function grate(f, u, width, bottom, top, rise, d, pitch) {
    for (const x of row(Math.floor(width / pitch), pitch)) {
      const h = top - rise + rise * Math.sqrt(1 - ((2 * x) / width) ** 2);
      k.pane(iron, f, u + x - 0.027, u + x + 0.027, bottom, h, d);
    }
    for (let y = bottom + 0.43; y < top - rise; y += 0.86)
      k.pane(iron, f, u - width / 2, u + width / 2, y, y + 0.05, d + 0.02);
  }

  // Stone pilasters, grilled ground-floor bays and timber casements on the
  // surviving north front. The tall doorway opens onto the upper landing.
  function front() {
    const holes = [];
    function bay(u, width, y0, y1, rise, bars = false) {
      const u0 = u - width / 2,
        u1 = u + width / 2;
      if (!near) {
        k.pane(glass, north, u0, u1, y0, y1, 0.05);
        return;
      }
      holes.push({
        u0,
        u1,
        y0,
        y1,
        arch: rise > 0,
        rise,
        deep: 0.24,
        fill: (_, d) => {
          if (rise) k.face(bars ? shadow : glass, north, k.arched(u, width, y0, y1, rise), d);
          else k.pane(glass, north, u0, u1, y0, y1, d);
          if (bars) {
            grate(north, u, width, y0, y1, rise, d + 0.12, 0.16);
            return;
          }
          for (const e of both) rod(oak, north, u + e * (width / 2 - 0.045), y0, y1 - rise, d + 0.12, 0.1);
          for (const x of row(3, width / 4)) {
            const h = y1 - rise + rise * Math.sqrt(1 - ((2 * x) / width) ** 2);
            rod(oak, north, u + x, y0, h, d + 0.085, x === 0 ? 0.085 : 0.04);
          }
          for (let y = y1 - rise - 0.24; y > y0; y -= 0.56) k.pane(oak, north, u0, u1, y - 0.05, y + 0.035, d + 0.11);
          k.block(pale, north, u0 - 0.09, u1 + 0.09, y0 - 0.12, y0, 0, 0.12);
        },
      });
    }
    bay(-3.2, 3.18, 4.93, 9.25, 1.55);
    bay(-3.2, 3.16, -0.3, 4.22, 1.55, true);
    for (const e of both) {
      const count = e > 0 ? 14 : 12;
      for (let i = 0; i < count; i++) {
        const u = -3.2 + e * (3.03 + i * 2.92);
        bay(u, 1.53, 6.05, 9.26, 0.47);
        if (near) rod(trim, north, u + e * 1.46, 4.83, 9.98, 0.13, 0.56);
        if (i < 6) bay(u, 1.31, 1.48, 4.58, 0, true);
        else if (i % 2 === 0 && (e < 0 || i === 6)) {
          const center = u + e * 1.46;
          bay(center, 3.96, -0.36, 4.21, 1.92, true);
          if (near) arch(trim, north, center, 3.96, 0, 2.29, 1.92, 0.14, 0.24);
        } else if (e > 0 && i > 7) bay(u, 1.83, -0.36, 4.1, 0.45);
      }
    }
    k.wall(base, north, -39.8, 39.8, -0.65, 4.78, 0, holes);
    k.wall(limestone, north, -39.8, 39.8, 4.78, 11.1, 0, holes);
    if (!near) return;
    k.block(trim, north, -39.8, 39.8, 4.62, 4.86, 0, 0.25);
    k.block(trim, north, -39.8, 39.8, 9.9, 10.1, 0, 0.17);
    for (const u of [-19.37, 12.97, 33.41]) k.block(lead, north, u - 0.065, u + 0.065, 0, 10.96, 0, 0.27);
  }

  // The old customs arch was rebuilt against the west wall. Model its two
  // concentric rings of stone without the memorial inscription or reliefs.
  function portal() {
    const face = (r, d, m) => {
      arch(m, west, 0, 2 * r, 0, 4.6, r, d, 0.2, 22);
    };
    if (!near) {
      face(4.14, 1.06, ash);
      face(2.5, 0.38, shade);
      return;
    }
    for (const [r, w, d, m] of [
      [2.3, 0.25, 0.3, shade],
      [2.55, 1.2, 0.5, base],
      [3.75, 0.41, 0.83, ash],
      [4.16, 0.78, 1.12, trim],
    ]) {
      for (const e of both) {
        for (let j = 0; j < 11; j++)
          k.block(
            m,
            west,
            e * (r + w / 2) - w / 2,
            e * (r + w / 2) + w / 2,
            (j * 4.6) / 11,
            ((j + 1) * 4.6) / 11 - 0.022,
            0,
            d,
          );
      }
      for (let j = 0; j < 27; j++) {
        const p = (i, a) => [a * Math.cos((i * Math.PI) / 27), 4.6 + a * Math.sin((i * Math.PI) / 27)];
        k.slab(m, west, [p(j, r), p(j, r + w), p(j + 0.964, r + w), p(j + 0.964, r)], -0.04, d);
      }
    }
    for (const e of both) {
      for (let i = 0; i < 21; i++) {
        const y = i * 0.46;
        const inside = (h) => [e * Math.sqrt(Math.max(0, 4.91 ** 2 - Math.max(0, h - 4.6) ** 2)), h];
        const outer = 5.39 - 0.1 * (i % 2);
        k.slab(ash, west, [inside(y), [e * outer, y], [e * outer, y + 0.43], inside(y + 0.43)], 0, 0.86);
      }
    }
    k.slab(
      base,
      west,
      [
        [-0.26, 8.52],
        [0.26, 8.52],
        [0.39, 9.59],
        [-0.39, 9.59],
      ],
      0.83,
      1.31,
    );
    k.block(ash, west, -5.38, 5.38, 9.66, 9.94, 0, 1.03);
    k.block(trim, west, -5.55, 5.55, 9.94, 10.08, 0, 1.26);
    k.row(pale, west, -5.28, 5.28, 0.19, 0.1, 9.72, 9.94, 1, 1.15);
  }

  // The rebuilt south range stays schematic. The step down to the pavement
  // and a long shallow canopy mark the broad ground-floor openings.
  for (const f of [south, east, west]) k.pane(limestone, f, -f.long / 2, f.long / 2, -0.65, 11.1, 0);
  for (const u of row(21, 3, 0.1)) {
    k.pane(glass, south, u - 0.78, u + 0.78, 5.09, 9.31, 0.06);
    k.pane(shadow, south, u - 0.92, u + 0.92, -0.14, 3.69, 0.06);
  }
  k.block(trim, south, -32, 32, 3.57, 3.83, 0, 1.86);
  front();
  portal();
  cornice(plan, 11, 0.36);

  // The hips stop short of the end walls. The stack on the east part of
  // the south pitch is nearly two metres higher than the ridge.
  s.skin(slate, [lift(box(-40.15, 40.15, -9.96, 9.96), 11.1), lift(box(-30.9, 31.5, -0.075, 0.075), 23.6)]);
  s.box(lead, 0.3, 0, 62.5, 0.2, 23.51, 23.66);
  s.box(limestone, 26.91, 3.61, 1.46, 4.56, 15.4, 25.11);
  s.box(shade, 26.91, 3.61, 1.57, 4.67, 25.11, 25.46);
  if (near) {
    for (const y of [24.89, 25.15, 25.36]) s.box(base, 26.91, 3.61, 1.64, 4.76, y, y + 0.1);
    // Small paired rows of metal fixings on the steep north pitch.
    for (const n of [2.78, 4.84]) {
      const y = 11.1 + ((9.96 - n) * 12.5) / 9.885;
      for (const x of row(21, 3.22)) s.box(lead, x, -n, 0.19, 0.24, y - 0.15, y + 0.16);
    }
    const vent = [
      [-0.93, 18.86],
      [0.93, 18.86],
      [0, 20.23],
    ];
    k.slab(shadow, west, vent, -7.2, -5.27);
    for (const e of both) beam(lead, west.at(0, 20.3, -5.18), west.at(e * 1.03, 18.79, -5.18), 0.17);
    for (const y of [19.08, 19.37, 19.66]) {
      const w = (20.23 - y) * 0.68;
      k.pane(lead, west, -w, w, y, y + 0.09, -5.23);
    }
  }

  function dormer(f, u, scale = 1) {
    const w = 0.8 * scale,
      h = 11.75 + 2.11 * scale,
      d = -0.54;
    k.block(slate, f, u - w, u + w, 11.52, h, -3.7, d);
    k.pane(glass, f, u - w + 0.14, u + w - 0.14, 11.9, h - 0.12, d + 0.04);
    if (near) {
      for (const x of row(3, w * 0.42, u)) rod(oak, f, x, 11.89, h - 0.1, d + 0.11, 0.065);
      for (const y of row(4, 0.4 * scale, (11.8 + h) / 2))
        k.pane(oak, f, u - w + 0.1, u + w - 0.1, y, y + 0.055, d + 0.13);
      k.block(lead, f, u - w, u + w, 11.74, 11.9, d - 0.2, d + 0.15);
    }
    const p = (y, r, depth) => [
      f.at(u - r, y, depth),
      f.at(u + r, y, depth),
      f.at(u + r, y, -4.55),
      f.at(u - r, y, -4.55),
    ];
    s.skin("slate #485063", [p(h, w + 0.14, d + 0.19), p(h + 1.21, 0.04, d - 0.92)]);
    if (near) {
      k.turned(
        lead,
        ...spot(f, u, d - 0.97),
        [
          [0.095, h + 1.12],
          [0.1, h + 1.26],
          [0.036, h + 1.42],
        ],
        6,
      );
      beam(lead, f.at(u - w - 0.14, h, d + 0.19), f.at(u + w + 0.14, h, d + 0.19), 0.074);
    }
  }
  for (const x of [-34.1, -28.2, -22.3, -16.4, -10.6, -4.6, 1.2, 9.9, 15.8, 21.8, 28, 33.7]) dormer(north, -x);
  for (const x of [-30.4, -24.3, -18.4, -12.4, -6.5, -0.6, 5.6, 11.4, 17.3, 23.2, 29.3]) dormer(south, x);
  for (const u of [-4, 0, 4]) {
    dormer(west, u);
    dormer(east, u, u === 0 ? 1.6 : 1);
  }

  // Two flights turn onto the upper landing behind the loggia. Their stone
  // parapets face the square. The lower openings are shallow recesses here.
  function stairs(x0, x1, post) {
    const count = near ? 30 : 1;
    const at = (i) => x0 + ((x1 - x0) * i) / count;
    if (near) {
      for (let i = 0; i < count; i++) {
        const h = ((i + 1) * 4.93) / count;
        s.box(base, (at(i) + at(i + 1)) / 2, -10.92, Math.abs(at(i + 1) - at(i)), 2.67, -0.5, h);
      }
    } else {
      k.slab(
        base,
        north,
        [
          [-x0, -0.5],
          [-x1, -0.5],
          [-x1, 4.93],
          [-x0, 0],
        ],
        0,
        2.67,
      );
    }
    const a = -post,
      b = -x1;
    k.slab(
      base,
      north,
      [
        [a, -0.5],
        [b, -0.5],
        [b, 6.03],
        [a, 1.66],
      ],
      2.64,
      3.32,
    );
    k.slab(
      trim,
      north,
      [
        [a, 1.58],
        [b, 5.95],
        [b, 6.12],
        [a, 1.75],
      ],
      2.57,
      3.39,
    );
    k.turned(
      limestone,
      post,
      12.64,
      [
        [0.56, -0.5],
        [0.56, 1.61],
        [0.65, 1.68],
        [0.65, 1.78],
        [0.28, 1.9],
      ],
      12,
    );
    if (!near) return;
    for (const x of [0.28, 0.54]) {
      const u = b + x * (a - b),
        rise = post > 0 ? 0.81 : 0;
      k.face(shadow, north, k.arched(u, 1.85, -0.22, 1.36 + rise, rise), 3.35);
      grate(north, u, 1.85, 0, 1.36 + rise, rise, 3.43, 0.22);
    }
    rod(shadow, north, b + (a - b) * 0.28, 2.38, 2.94, 3.36, 0.48);
  }
  stairs(-10.4, 1.3, -9.1);
  stairs(17.6, 7, 15.8);
  const landing = [
    [1.25, 9.58],
    [7.03, 9.58],
    [7.03, 13.74],
    [1.25, 12.58],
  ];
  solid(landing, 4.94, base, 4.31);
  k.lid(base, landing, 4.31, true);
  solid(
    [
      [5.1, 9.6],
      [7, 9.6],
      [7, 13.7],
      [5.1, 13.31],
    ],
    4.31,
    base,
    -0.5,
  );
  solid(
    [
      [1.25, 9.6],
      [1.56, 9.6],
      [1.56, 12.64],
      [1.25, 12.58],
    ],
    4.31,
    base,
    -0.5,
  );

  // The Fierte faces the square at an angle to the hall. Its pillars frame
  // actual openings at both levels, with a shallower arch on each return.
  const center = [3.1, 14.9],
    angle = (12 * Math.PI) / 180;
  const local = ([u, v]) => [
    center[0] + u * Math.cos(angle) - v * Math.sin(angle),
    center[1] + u * Math.sin(angle) + v * Math.cos(angle),
  ];
  const rect = (w, h) => box(-w, w, -h, h).map(local);
  const pier = rect(3.05, 2.1);
  const deck = (plan, y0, y1) => {
    solid(plan, y1, limestone, y0);
    k.lid(trim, plan, y0, true);
  };
  function colonnade(f, u, y0, y1) {
    const half = 0.54;
    k.block(limestone, f, u - half, u + half, y0, y0 + 0.93, 0, 0.37);
    k.block(trim, f, u - half - 0.05, u + half + 0.05, y0 + 0.88, y0 + 1, 0, 0.45);
    k.block(trim, f, u - half, u + half, y1 - 0.2, y1 + 0.03, 0, 0.37);
    k.block(limestone, f, u - half + 0.05, u + half - 0.05, y1, y1 + 0.58, 0, 0.25);
    for (const x of [u - 0.27, u + 0.27]) {
      k.turned(
        trim,
        ...spot(f, x, 0.19),
        [
          [0.22, y0 + 1],
          [0.22, y0 + 1.11],
          [0.164, y0 + 1.2],
          [0.147, y1 - 0.55],
          [0.18, y1 - 0.49],
          [0.16, y1 - 0.41],
          [0.26, y1 - 0.24],
          [0.26, y1 - 0.19],
        ],
        10,
      );
    }
  }
  deck(rect(3.23, 2.28), 4.37, 5.25);
  deck(rect(3.26, 2.31), 10.97, 11.4);
  cornice(rect(3.23, 2.28), 5.15);
  cornice(rect(3.26, 2.31), 11.31);
  for (const [i, f] of sides(pier).entries()) {
    const r = i % 2 ? 1 : 1.94;
    const w = f.long / 2;
    for (const [bottom, top, spring] of [
      [-0.54, 4.37, 2.22],
      [5.25, 10.97, 8.52],
    ]) {
      const low = bottom < 0;
      const rise = low && i % 2 ? 0 : r;
      const deep = i % 2 ? 1.11 : 1.1;
      const hole = { u0: -r, u1: r, y0: bottom, y1: spring + rise, deep, open: true, arch: rise > 0, rise };
      k.wall(limestone, f, -w, w, bottom, top, 0, [hole]);
      if (!near) continue;
      k.pane(base, f, -r, r, spring + rise, top, -deep);
      for (const e of both) colonnade(f, e * (w - 0.54), low ? 0 : bottom, low ? 4.29 : 10.37);
      arch(pale, f, 0, 2 * r, bottom, spring, r, 0.095, 0.11, 18);
      if (rise) k.block(trim, f, -0.14, 0.14, spring + r - 0.07, spring + r + 0.26, 0.08, 0.25);
      for (const e of both) k.block(trim, f, e === 1 ? r : -w, e === 1 ? w : -r, spring - 0.08, spring + 0.05, 0, 0.16);
      if (i === 0) continue;
      const y = low ? 0 : bottom;
      const h = low ? 1.9 : 0.98;
      grate(f, 0, 2 * r, y, y + h, 0, -0.06, 0.18);
      beam(iron, f.at(-r, y + h, -0.06), f.at(r, y + h, -0.06), 0.075);
    }
    if (i === 0) {
      k.block(base, f, -r, r, 4.89, 5.08, 0, 0.59);
      k.block(trim, f, -r, r, 5.08, 5.25, 0, 0.3);
    }
    pediment(f, 0, f.long + 0.65, 11.48, 1.12, 0.24);
    if (near) {
      k.row(trim, f, -w, w, 0.15, 0.084, 4.84, 4.95, 0.18, 0.36);
      for (const e of both) beam(trim, f.at(e * (w - 0.84), 11.66, 0.29), f.at(0, 12.27, 0.29), 0.092);
    }
  }
  s.skin(lead, [lift(rect(3.4, 2.45), 11.45), lift(rect(1.63, 1.44), 12.42)]);
  for (const [x, n] of rect(2.64, 1.67)) {
    k.square(
      limestone,
      x,
      n,
      [
        [0.33, 11.46],
        [0.33, 12.86],
        [0.44, 12.95],
        [0.44, 13.03],
      ],
      12,
    );
    k.turned(
      pale,
      x,
      n,
      [
        [0.23, 13.03],
        [0.3, 13.26],
        [0.16, 13.48],
        [0.08, 13.7],
      ],
      8,
    );
  }

  // An arcaded square drum carries an open round lantern, cap and cross.
  const drum = rect(1.43, 1.43);
  if (near) {
    for (const f of sides(drum)) {
      const bays = row(3, 0.85).map((u) => ({
        u0: u - 0.265,
        u1: u + 0.265,
        y0: 12.48,
        y1: 14.42,
        arch: true,
        deep: 0.36,
      }));
      k.wall(limestone, f, -1.43, 1.43, 12.36, 14.89, 0, bays);
      for (const u of row(4, 0.85))
        k.turned(
          trim,
          ...spot(f, u, 0.056),
          [
            [0.11, 12.37],
            [0.078, 12.63],
            [0.078, 14.25],
            [0.16, 14.41],
            [0.16, 14.6],
          ],
          8,
        );
    }
    solid(drum, 15.02, trim, 14.89);
    band(trim, drum, 14.94, 0.21);
  } else solid(drum, 15.02, limestone, 12.3);
  s.skin(lead, [lift(rect(1.62, 1.62), 15.02), lift(rect(0.82, 0.82), 15.55)]);
  const lathe = (m, steps) => k.turned(m, ...center, steps, near ? 24 : 8);
  lathe(trim, [
    [1.04, 15.39],
    [1.04, 15.62],
  ]);
  if (near) {
    const ring = Array.from({ length: 6 }, (_, i) =>
      local([0.96 * Math.cos((i * Math.PI) / 3), 0.96 * Math.sin((i * Math.PI) / 3)]),
    );
    for (const f of sides(ring))
      k.wall(trim, f, -0.48, 0.48, 15.61, 17.42, 0, [
        { u0: -0.32, u1: 0.32, y0: 15.61, y1: 17.19, deep: 0.23, arch: true, open: true },
      ]);
  } else
    lathe(trim, [
      [0.88, 15.6],
      [0.88, 17.43],
    ]);
  lathe(pale, [
    [0.91, 17.4],
    [1.09, 17.52],
    [1.09, 17.64],
    [0.92, 17.72],
    [0.75, 17.9],
    [0.38, 17.98],
    [0.32, 18.05],
    [0.32, 19.05],
    [0.46, 19.14],
    [0.46, 19.26],
    [0.26, 19.33],
    [0.2, 19.73],
  ]);
  lathe(gold, [
    [0.2, 19.73],
    [0.085, 20.05],
    [0.055, 21.2],
  ]);
  beam(gold, ...both.map((e) => lift([local([e * 0.34, 0])], 20.78)[0]), 0.098);
  return k;
}

const id = "rouen-halle",
  name = "Halle aux Toiles",
  plain = ".cache/" + id + "-far.glb";
mkdirSync(".cache", { recursive: true });
const far = draw(false);
far.turn(-19.32);
writeFileSync(plain, portable(far.save(), name));
await publish(
  draw(true),
  id,
  name,
  "w63230754",
  [49.438066, 1.095044],
  -19.32,
  "Exterior drawn in site/scripts/art/rouen-halle.mjs. The loggia and hall keep separate map outlines. The south front, lantern, capitals, arcades and colours are approximate.",
  { plain, replaces: ["w1551383070"], houses: true },
);
