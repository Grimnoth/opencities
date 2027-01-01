import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
// node site/scripts/art/rouen-port.mjs [rouen-maregraphe | rouen-chai | rouen-silo | rouen-foudre]
// Plans and profiles are in metres above the adjacent paving. See places/fr/rouen/SOURCES.md.
import { box, grow, lift, sides } from "./masonry.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { times } from "./rouen.mjs";
import { trim, pale, slate, lead, iron, dark, glass, door } from "./rouen-gothic.mjs";

const both = [-1, 1],
  { cos, sin, PI } = Math;
const flint = "stone #897b70",
  brick = "brick #954f42",
  concrete = "concrete #bcb4a4",
  zinc = "metal #8d9291",
  charcoal = "metal #485157",
  blue = "glass #577889";

async function maregraphe() {
  const { k, beam, arch, solid, row, roof, pediment } = stone();
  const p = box(-2.39, 2.39, -2.39, 2.39),
    faces = solid(p, 16.9, brick);
  // Flint and limestone checkerwork occupies only the recessed panels.
  function mosaic(f, u, w, y, h, cols, rows, depth = 0.03) {
    k.pane(flint, f, u - w / 2, u + w / 2, y, y + h, depth);
    const a = w / cols,
      b = h / rows;
    times(rows, (i) =>
      times(cols, (j) => {
        const x = u - w / 2 + a * (j + 0.5),
          v = y + b * (i + 0.5);
        k.face(
          (i + j) % 2 ? trim : pale,
          f,
          [
            [x - a / 2, v],
            [x, v - b / 2],
            [x + a / 2, v],
            [x, v + b / 2],
          ],
          depth + 0.014,
        );
      }),
    );
  }
  solid(grow(p, 0.09), 0.76, "brick #784737");
  for (const y of [2.83, 7.37, 12.37, 16.04])
    k.ledge(trim, p, [
      [0, y - 0.2],
      [0.13, y - 0.07],
      [0.13, y],
      [0, y + 0.045],
    ]);
  for (const [i, f] of faces.entries()) {
    const river = i % 2 === 0;
    for (const e of both) {
      const u = e * 1.67;
      for (const y of row(10, 0.62, 4.14)) mosaic(f, u, 0.33, y - 0.14, 0.28, 2, 2);
      for (const y of row(5, 0.64, 9.05)) mosaic(f, u, 0.34, y - 0.14, 0.28, 2, 2);
      for (const y of row(4, 0.59, 14.18)) {
        mosaic(f, u, 0.38, y - 0.28, 0.56, 3, 4);
        for (const a of both) mosaic(f, u + 0.26 * a, 0.13, y - 0.1, 0.21, 1, 2);
      }
      k.block(brick, f, e * 2.15 - 0.25, e * 2.15 + 0.25, 9.9, 10.96, 0, 0.18);
      for (let j = 0; j < 4; j++)
        k.block(
          "brick #79392f",
          f,
          e * 2.15 - 0.2 - j * 0.03,
          e * 2.15 + 0.2 + j * 0.03,
          9.63 + j * 0.36,
          9.75 + j * 0.36,
          0,
          0.1 + j * 0.052,
        );
    }
    for (const y of [3.27, 4.7, 6.13]) {
      mosaic(f, 0, 2.38, y, 0.88, 16, 5);
      k.pane(pale, f, -1.19, 1.19, y + 0.38, y + 0.51, 0.059);
    }
    if (river) {
      k.pane(door, f, -0.61, 0.61, 0.03, 2.21, 0.06);
      for (const x of row(9, 0.126)) k.pane(dark, f, x - 0.008, x + 0.008, 0.12, 2.1, 0.08);
      for (const e of both) k.block(trim, f, e * 0.69 - 0.1, e * 0.69 + 0.1, 0, 2.3, 0.01, 0.23);
      pediment(f, 0, 1.96, 2.25, 0.51, 0.25, brick);
      k.block(trim, f, -1.04, 1.04, 2.14, 2.31, 0.04, 0.32);
    } else {
      mosaic(f, 0, 2.61, 0.34, 2.26, 14, 12);
      for (const u of [-0.36, 0, 0.36]) k.pane(dark, f, u - 0.1, u + 0.1, 3.8, 5.64, 0.077);
    }
    mosaic(f, 0, 2.08, 7.56, 1.8, 13, 12);
    for (const x of row(river ? 4 : 2, river ? 0.49 : 1.55)) {
      k.face(dark, f, k.arched(x, 0.35, 9.38, 10.55, 0.18), 0.04);
      arch(brick, f, x, 0.35, 9.37, 10.37, 0.18, 0.12, 0.064);
    }
    if (!river) for (const y of [9.58, 10.19]) mosaic(f, 0, 0.83, y, 0.31, 5, 2);
    mosaic(f, 0, 3.14, 11.21, 0.52, 16, 3);
    for (const y of [11.18, 11.75]) k.pane(pale, f, -1.6, 1.6, y, y + 0.034, 0.055);
    for (const y of [12.49, 15.65]) mosaic(f, 0, 3.64, y, 0.32, 17, 2);
    // Relief tide dial and the four intermediate divisions.
    const h = 14.16;
    k.hoop(
      iron,
      f,
      [0, h],
      [
        [1.11, 0],
        [1.11, 0.104],
        [1.04, 0.115],
      ],
      56,
    );
    k.hoop(
      pale,
      f,
      [0, h],
      [
        [1.08, 0.12],
        [1.04, 0.12],
      ],
    );
    k.hoop(
      "paint #a4a65a",
      f,
      [0, h],
      [
        [1.04, 0.11],
        [0.75, 0.11],
      ],
    );
    k.hoop(
      "paint #6e2e2c",
      f,
      [0, h],
      [
        [0.75, 0.11],
        [0, 0.11],
      ],
    );
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4,
        pt = (r) => f.at(r * cos(a), h + r * sin(a), 0.145);
      beam(pale, pt(j % 2 ? 0.76 : 0), pt(1.05), 0.047);
    }
    if (river) beam("paint #a24a33", f.at(0, h, 0.18), f.at(0.09, h + 1, 0.18), 0.085);
    for (const x of row(13, 0.352)) {
      k.block(trim, f, x - 0.086, x + 0.086, 16.27, 16.73, 0.02, 0.28);
      k.block(pale, f, x - 0.122, x + 0.122, 16.66, 16.78, 0, 0.34);
    }
  }
  k.ledge(trim, p, [
    [0, 16.58],
    [0.25, 16.77],
    [0.36, 16.82],
    [0.36, 16.98],
    [0, 17],
  ]);
  const plan = grow(p, 0.27);
  roof(plan, 16.98, 22.53, false, 1.78);
  for (const x of [-0.9, 0.9])
    k.turned(
      lead,
      x,
      0,
      [
        [0.085, 22.45],
        [0.085, 22.65],
        [0.018, 22.81],
      ],
      8,
    );
  // The roof returns in the unclassified cloud are offset half a metre from the cadastral outline.
  k.move(0.47, 0, -0.52);
  await publish(
    k,
    "rouen-maregraphe",
    "Marégraphe de Rouen",
    "w64914147",
    [49.4417155, 1.0784552],
    -24.5,
    "Quai de Boisguilbert. IGN point returns give the short ridge at 22.6 m. The tide dials, flint panels and corbels are simplified.",
  );
}

async function chai() {
  const { k, s, solid, row, beam } = stone();
  const plan = [
    [-24.6, -13.8],
    [-13.7, -13.8],
    [-13.7, -19.45],
    [13.7, -19.45],
    [13.7, -13.8],
    [24.6, -13.8],
    [24.6, 14.25],
    [13.7, 14.25],
    [13.7, 19.45],
    [-13.7, 19.45],
    [-13.7, 14.25],
    [-24.6, 14.25],
  ];
  solid(plan, 3.98, concrete);
  solid(grow(plan, 0.06), 1.08, "concrete #8e877e");
  solid(grow(plan, 1.07), 4.5, flint, 3.95);
  k.lid(charcoal, grow(plan, 1.07), 3.95, true);
  k.ledge(concrete, plan, [
    [1.09, 4.23],
    [1.09, 4.53],
    [0, 4.53],
  ]);
  solid(plan, 14.03, "brick #af6449", 4.48);
  solid(grow(plan, 0.31), 14.18, lead, 13.89);
  k.lid(zinc, grow(plan, 0.28), 14.2);
  for (const [i, f] of sides(plan).entries()) {
    const front = f.long > 20,
      w = front ? 4.16 : 0;
    const l = f.long / 2;
    for (const x of row(Math.floor(f.long / 3.5), 3.4))
      k.pane("concrete #9f998e", f, x - 0.022, x + 0.022, 1.09, 3.98, 0.02);
    for (const x of row(Math.floor(f.long / 1.05), 1.03)) {
      if (Math.abs(x) < w * 0.5 + 0.28) continue;
      for (const y of row(7, 1.14, 9.34)) k.pane("brick #8e4e3b", f, x - 0.068, x + 0.068, y - 0.07, y + 0.07, 0.027);
    }
    if (!front) continue;
    k.block(concrete, f, -w / 2, w / 2, 4.51, 14.2, 0, 0.09);
    for (const y of [5.66, 8.52, 11.38]) {
      k.pane(dark, f, -1.95, 1.95, y, y + 0.44, 0.114);
      for (const x of row(7, 0.6)) k.block(concrete, f, x - 0.098, x + 0.098, y, y + 0.44, 0.09, 0.26);
      k.block(charcoal, f, -2.22, 2.22, y + 0.4, y + 0.56, 0.09, 0.67);
    }
    for (const e of both) k.block(lead, f, e * (l - 0.21) - 0.065, e * (l - 0.21) + 0.065, 0.16, 13.98, 0, 0.136);
    if (i === 2 || i === 8) {
      k.block(iron, f, -1.72, 1.72, 0, 3.69, 0, 0.14);
      k.block(concrete, f, -2.17, 2.17, 13.88, 16.18, -0.34, 0.1);
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6;
        k.pane(
          iron,
          f,
          0.57 * sin(a) - 0.079,
          0.57 * sin(a) + 0.079,
          14.8 + 0.57 * cos(a),
          14.95 + 0.57 * cos(a),
          0.118,
        );
      }
    }
  }
  // The central octagon and both runs of roof lights are visible above the flat wings.
  const oct = [
    [-6.58, -2.7],
    [-2.8, -6.25],
    [2.8, -6.25],
    [6.58, -2.7],
    [6.58, 2.7],
    [2.86, 7],
    [-2.86, 7],
    [-6.58, 2.7],
  ];
  solid(oct, 15.16, charcoal, 14.18);
  function skylight(a, b, n, depth, h) {
    const f = sides(box(a, b, n - depth, n + depth))[0],
      l = (b - a) / 2;
    k.slab(
      zinc,
      sides(box(a, b, n - depth, n + depth))[1],
      [
        [-depth, 14.22],
        [depth, 14.22],
        [depth, h],
        [-depth, 14.46],
      ],
      a - b,
      0,
    );
    for (let j = 0; j < Math.ceil((b - a) / 1.31); j++) {
      const x = -l + j * 1.31;
      beam(lead, f.at(x, 14.49), f.at(x, h + 0.02, -depth * 2), 0.069);
    }
  }
  for (const e of both) skylight(e < 0 ? -23.3 : 8, e < 0 ? -8 : 23.3, 0.97, 1.35, 15.1);
  for (const n of [12.5, 17.42, -8.25]) skylight(-1.72, 1.72, n, 1.68, 16.39);
  for (const n of [-2.7, 2.29, 6.91]) {
    const w = n > 6 ? 3.14 : 6.42;
    s.box(zinc, 0, -n, w * 2, 0.24, 15.1, 16.49);
    const end = n > 6 ? 4.9 : n - 1.6;
    s.quad("glass #9faeb0", [-w, 15.18, -end], [w, 15.18, -end], [w, 16.5, -n], [-w, 16.5, -n]);
    for (const x of row(Math.floor(2 * w), 1)) beam(lead, [x, 15.18, -end], [x, 16.53, -n], 0.1);
  }
  const south = box(-9.1, 8.8, -19.46, -12.56);
  solid(south, 15.89, concrete, 14.2);
  solid(grow(south, 0.16), 16.09, zinc, 15.88);
  solid(box(-3.2, 3.1, 18.6, 19.5), 16.58, zinc, 14.18);
  await publish(
    k,
    "rouen-chai",
    "Chai à vin",
    "w64913239",
    [49.4454264, 1.0579991],
    16.28,
    "Cross plan with concrete canopy, ventilated brick walls, octagonal centre and rows of roof lights. Opening sizes and colours estimated, artwork omitted.",
  );
}

// The public terrain grid climbs the silo's roof. At the centre it is
// 46 m above map zero, against 5.4 m for the apron in the raw survey.
// Correct just the high samples under and beside the drum on the 16 m grid.
// The finer grids beside the Seine do not extend into this part of the port.
function siloGround([lat, lon]) {
  const path = "places/fr/rouen/",
    file = path + "scene.json",
    scene = JSON.parse(readFileSync(file, "utf8"));
  const { center } = JSON.parse(readFileSync(path + "place.json", "utf8")),
    { hills } = scene;
  const { across, half, low } = hills,
    cell = (2 * half) / (across - 1),
    [east, north] = project(center).exact({ lat, lon });
  let raw = 0,
    last = 0,
    changed = false;
  hills.steps = hills.steps.map((delta, i) => {
    raw += delta;
    const x = (i % across) * cell - half - east / 2,
      y = half - Math.floor(i / across) * cell - north / 2;
    let next = raw;
    if (Math.hypot(x, y) < 36 && raw > 10 * (7.2 - low)) {
      next = Math.round(10 * (6.52 - low));
      changed = true;
    }
    const step = next - last;
    last = next;
    return step;
  });
  if (changed) writeFileSync(file, JSON.stringify(scene));
}

async function silo() {
  const { k, s, beam } = stone();
  const at = [49.4393846, 1.0605027];
  const shell = "metal #d1d1cb",
    light = "metal #dee0da",
    grey = "metal #b9c0be";
  const drum = (m, points) => k.turned(m, 0, 0, points, 128);
  drum(concrete, [
    [28.5, -0.35],
    [28.5, 1.53],
  ]);
  drum(shell, [
    [28.45, 1.47],
    [28.45, 27.23],
  ]);
  drum(grey, [
    [28.41, 26.85],
    [28.77, 27.04],
    [28.77, 27.38],
  ]);
  drum(light, [
    [28.77, 27.38],
    [5.01, 43.04],
  ]);
  drum(shell, [
    [5.08, 42.96],
    [5.08, 48.91],
    [4.02, 49.39],
    [2.25, 49.89],
    [0.85, 50.03],
  ]);
  k.turned(
    lead,
    0,
    0,
    [
      [0.88, 50],
      [0.88, 50.23],
      [0.5, 50.62],
      [0.16, 50.81],
    ],
    24,
  );
  times(96, (i) => {
    const a = (2 * PI * i) / 96,
      pt = (r, h) => [r * cos(a), h, r * sin(a)];
    beam(grey, pt(28.46, 1.51), pt(28.46, 26.94), 0.084);
    if (i % 2 === 0) beam(shell, pt(28.78, 27.41), pt(5.03, 43.09), 0.087);
  });
  // Inclined gallery, 6 m across. Each station is measured along the
  // conveyor axis, starting at the silo and ending on the packing shed.
  const top = (x) => 51.31 - 0.309 * x;
  const cross = (x) =>
    [
      [-2.81, -3.36],
      [2.81, -3.36],
      [2.81, -0.32],
      [0, 0],
      [-2.81, -0.32],
    ].map(([z, h]) => [x, top(x) + h, z]);
  const start = 4.15,
    end = 111;
  const profile = sides(box(start, end, -2.81, 2.81))[0],
    mid = (start + end) / 2;
  k.slab(
    shell,
    profile,
    [
      [start - mid, top(start) - 3.36],
      [end - mid, top(end) - 3.36],
      [end - mid, top(end) - 0.32],
      [start - mid, top(start) - 0.32],
    ],
    -5.62,
    0,
  );
  const a = cross(start),
    b = cross(end);
  for (const i of [2, 3]) s.quad(light, a[i], b[i], b[i + 1], a[i + 1]);
  s.tri(shell, b[4], b[3], b[2]);
  for (const e of both) {
    for (const h of [-0.32, -3.32]) beam(zinc, [start, top(start) + h, e * 2.83], [end, top(end) + h, e * 2.83], 0.16);
    times(38, (i) => {
      const x = 5 + i * 2.84;
      beam(grey, [x, top(x) - 3.3, e * 2.83], [x, top(x) - 0.32, e * 2.83], 0.087);
    });
  }
  // Three supports and their diagonal braces, clear of the roofs below.
  for (const x of [32, 71, 109]) {
    const h = top(x) - 3.26;
    s.box(zinc, x, 0, 4.35, 6.14, h - 0.66, h);
    for (const e of both) {
      const u = x + e * 1.83;
      for (const j of both) s.box(zinc, u, 2.43 * j, 0.39, 0.39, -0.52, h);
      const count = Math.floor(h / 5);
      times(count, (i) => {
        const y = (i * h) / count,
          v = ((i + 1) * h) / count;
        beam(zinc, [u, y, -2.43], [u, v, 2.43], 0.2);
        beam(zinc, [u, y, 2.43], [u, v, -2.43], 0.2);
        beam(zinc, [x - 1.83, y, e * 2.43], [x + 1.83, v, e * 2.43], 0.22);
        beam(zinc, [x + 1.83, y, e * 2.43], [x - 1.83, v, e * 2.43], 0.22);
      });
    }
  }
  siloGround(at);
  await publish(
    k,
    "rouen-silo",
    "Silo à sucre",
    "w65038549",
    at,
    40,
    "IGN returns put the eaves at about 27.4 m and the cap at 50.81 m above the apron. The conveyor descends to the adjacent shed. Trusses and cladding are approximate.",
  );
}

async function foudre() {
  const { k, s, solid, row, beam } = stone();
  const red = "metal #b5443b",
    rib = "metal #9d362f",
    frame = "metal #72848b",
    stucco = "concrete #e5dfd1";
  function wing(a, b, c, d, h, m = stucco) {
    const p = box(a, b, c, d);
    const fs = solid(p, h - 0.17, m);
    solid(grow(p, 0.075), h, charcoal, h - 0.17);
    return fs;
  }
  // Corrugated red auditorium. End faces close the pitched roof between the stage and offices.
  const hall = box(-6.97, 7.1, -18.45, 13.23),
    fs = solid(hall, 10.51, red);
  const ridge = [
    [0.22, 12.41],
    [7.12, 10.51],
    [-7.12, 10.51],
  ];
  for (const [i, f] of fs.entries()) {
    if (i % 2 === 0) k.face(red, f, i === 0 ? ridge.toReversed() : ridge.map(([u, h]) => [-u, h]), 0.015);
    else for (const x of row(86, 0.366)) k.block(rib, f, x - 0.028, x + 0.028, i === 3 ? 4.1 : 0, 10.53, 0, 0.043);
  }
  for (const e of both) {
    const left = e < 0 ? -7.16 : 0.2,
      right = e < 0 ? 0.2 : 7.25,
      top = (x) => 12.44 - 0.276 * Math.abs(x - 0.2);
    const p = (x, n) => [x, top(x), -n];
    s.quad(red, p(left, -18.5), p(right, -18.5), p(right, 13.26), p(left, 13.26));
    times(18, (i) => {
      const x = left + ((i + 0.5) * (right - left)) / 18;
      beam(rib, p(x, -18.5), p(x, 13.26), 0.046);
    });
  }
  beam(charcoal, [0.2, 12.44, 18.48], [0.2, 12.44, -13.24], 0.13);
  // Stage, service wing and the offset housings above the flat roof.
  wing(-6.85, 7.11, 13.23, 22.58, 13.35);
  wing(-6.59, 6.94, 22.58, 30.1, 10.58);
  wing(-1.75, 2.4, 14.55, 21.14, 15.17, zinc);
  wing(0.67, 7.04, 21.83, 24.49, 16.33, concrete);
  s.box(zinc, 1.66, -23.53, 1.83, 1.86, 16.33, 17.07);
  for (const [x, n, w, l, h] of [
    [3.92, 16, 1.3, 7.45, 14.72],
    [-5.7, 14.8, 1.08, 1.02, 15.57],
    [5.3, 20, 1.6, 1.1, 14.4],
  ])
    s.box(zinc, x, -n, w, l, 13.17, h);
  const office = wing(-6.35, 6.39, -29.6, -18.45, 6.54);
  for (const i of [0, 1])
    for (const u of row(4, 2.42))
      for (const h of [0.9, 3.8]) k.pane(glass, office[i], u - 0.76, u + 0.76, h, h + 1.37, 0.05);
  // Dark gallery along the west side. The roof drops towards the public square.
  const w = sides(box(-12.55, -6.95, -13.1, 8.35))[3];
  solid(box(-12.3, -6.95, -13.1, 8.35), 3.49, charcoal);
  const inset = solid(box(-9.92, -6.9, 8.35, 15.96), 3.82, charcoal)[3];
  for (const x of row(4, 1.8)) k.pane(blue, inset, x - 0.81, x + 0.81, 0.08, 3.37, 0.032);
  for (const n of [8.52, 12.05, 15.68]) s.box(charcoal, -12.24, -n, 0.18, 0.18, 0, 3.56);
  wing(-8.34, -6.54, 15.96, 26.9, 6.61, charcoal);
  k.slab(
    charcoal,
    sides(box(-12.62, -6.9, -13.1, 15.9))[0],
    [
      [-2.86, 3.45],
      [2.86, 3.45],
      [2.86, 4.59],
      [-2.86, 3.95],
    ],
    -29,
    0,
  );
  for (const u of row(10, 2.12)) {
    k.block(blue, w, u - 0.99, u + 0.99, 0.08, 3.37, -0.3, -0.17);
    k.block(frame, w, u - 0.028, u + 0.028, 0.08, 3.37, -0.17, -0.085);
    k.block(charcoal, w, u + 1, u + 1.13, 0, 3.69, -0.39, 0.06);
  }
  // The glazed screen is on the west of the foyer. Recess the central three
  // bays over the doors, with two narrow sign panels beside the screen.
  const foyer = wing(-17.03, -6.32, -28.72, -13.02, 11.02);
  s.box(frame, -16.78, 14.68, 0.37, 3.22, 10.98, 11.37);
  const face = foyer[3];
  k.block(charcoal, face, -4.47, 7.55, 0.09, 10.96, 0.01, 0.1);
  const left = -4.44,
    step = 1.09;
  for (let j = 0; j < 11; j++) {
    const a = left + j * step,
      centre = j >= 4 && j < 7;
    for (let i = 0; i < 4; i++) {
      const y = [0.11, 3.1, 5.97, 8.34, 10.97],
        b = y[i],
        t = y[i + 1],
        d = centre && i < 3 ? 0.16 : 0.93;
      k.block([blue, "glass #6b828a", "glass #4e6a78"][(i + j) % 3], face, a, a + step, b, t, 0.1, d);
      for (const u of [a, a + step - 0.036]) k.block(frame, face, u - 0.021, u + 0.021, b, t, d, d + 0.1);
      k.block(charcoal, face, a, a + step, t - 0.093, t, d, d + 0.106);
      k.pane("glass #aec3c7", face, a + 0.06, a + 0.14, b + 0.07, t - 0.15, d + 0.012);
      if (!centre || i === 3) k.pane("glass #b3b0a1", face, a + 0.18, a + 0.97, t - 0.34, t - 0.18, d + 0.014);
    }
  }
  k.block(frame, face, -0.12, 3.21, 2.64, 3.17, 0.13, 0.64);
  for (const x of [0.05, 1.54, 3.06]) k.block(zinc, face, x - 0.042, x + 0.042, 0.03, 2.64, 0.18, 0.25);
  for (const y of [0.51, 5.82]) {
    k.block(frame, face, -7.49, -4.75, y, y + 4.82, 0.03, 0.13);
    k.pane("paint #98324b", face, -7.38, -4.86, y + 0.11, y + 4.71, 0.16);
    k.block(zinc, face, -7.45, -4.8, y + 4.81, y + 4.91, 0.07, 0.45);
  }
  wing(-12.39, -6.34, -34.74, -28.72, 4.6, charcoal);
  // A short strip of the former masonry roof remains against the new wing.
  const small = box(-6.34, -1.47, -30.13, -24.86);
  const end = solid(small, 8.25, "brick #97574a")[0];
  k.face(
    concrete,
    end,
    [
      [-2.44, 8.23],
      [2.44, 8.23],
      [0, 9.12],
    ],
    0.01,
  );
  s.skin(slate, [lift(small, 8.27), lift(box(-4.04, -3.85, -30.13, -24.86), 9.16)]);
  await publish(
    k,
    "rouen-foudre",
    "Théâtre de la Foudre",
    "w65323393",
    [49.4260138, 1.0639941],
    -12.6,
    "Pitched auditorium, raised stage plant, low gallery and four-storey glazed entrance. Both OpenStreetMap outlines retained. Service elevations simplified and poster art omitted.",
    { houses: true, replaces: ["w1287771286"] },
  );
}
for (const [id, build] of Object.entries({
  "rouen-maregraphe": maregraphe,
  "rouen-chai": chai,
  "rouen-silo": silo,
  "rouen-foudre": foudre,
})) {
  if (process.argv.length === 2 || process.argv.slice(2).includes(id)) await build();
}
