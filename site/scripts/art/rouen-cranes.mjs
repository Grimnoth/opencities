// node site/scripts/art/rouen-cranes.mjs
// Two independently selectable cranes beside Le 106. Local x follows the rails
// downstream to upstream. North is towards the Seine. See Rouen's SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { masonry, box, sides } from "./masonry.mjs";
import { beamFor, portable } from "./rouen.mjs";
const yellow = "paint #efbc2a",
  sun = "paint #ffcf39",
  ochre = "paint #c4891c",
  steel = "metal #756039",
  cable = "metal #433e37",
  glass = "glass #354652",
  rubber = "metal #42403a";
const both = [-1, 1],
  { PI, sin, cos } = Math;
function crane(tip, height) {
  const k = masonry(),
    { s } = k,
    beam = beamFor(s);
  const side = (n) => sides(box(-15, 15, n, n + 1))[0];
  const rod = (m, a, b, w) => beam(m, [a[0], a[2], -a[1]], [b[0], b[2], -b[1]], w);
  function wheel(f, x, y, d, r, m, face = true) {
    const thickness = 0.08;
    k.hoop(
      m,
      f,
      [x, y],
      [
        [r, d - 0.18],
        [r, d],
        [r - thickness, d],
        [r - thickness, d - 0.18],
      ],
      24,
    );
    if (face)
      k.hoop(
        m,
        f,
        [x, y],
        [
          [r - 0.06, d - 0.033],
          [0, d - 0.033],
        ],
        24,
      );
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      beam(m, f.at(x, y, d), f.at(x + (r - 0.03) * cos(a), y + (r - 0.03) * sin(a), d), 0.059);
    }
    k.hoop(
      steel,
      f,
      [x, y],
      [
        [r * 0.19, d + 0.02],
        [0.001, d + 0.02],
      ],
      12,
    );
  }
  // Wheel sets on two rows of rails. The cross beam has a rectangular
  // opening with clipped corners on both river and shed sides.
  for (let sign of both) {
    const n = sign * 5.49,
      f = side(n);
    s.box(steel, 0, -n, 11.3, 0.14, -0.38, 0.096);
    s.box(yellow, 0, -n, 10.96, 0.29, 0.26, 0.56);
    for (let e of both) {
      let x = e * 4.44;
      s.box(ochre, x, -n, 1.87, 0.69, 0.19, 0.51);
      s.box(sun, x, -n, 1.54, 0.59, 0.51, 0.735);
      for (let v of both) {
        let face = sides(box(x - 1, x + 1, n - 0.38, n + 0.38))[v > 0 ? 0 : 2];
        for (let offset of both) wheel(face, offset * 0.58, 0.327, 0, 0.29, rubber);
      }
      rod(yellow, [x, n, 0.59], [2.12 * e, n, 4.52], 0.49);
      rod(ochre, [x, n, 0.59], [2.03 * e, sign * 3.47, 4.51], 0.26);
      rod(yellow, [x, n, 0.66], [e * 0.57, n, 4.34], 0.176);
      rod(yellow, [e * 3.35, n, 2.4], [2.22 * e, n, 2.4], 0.15);
      rod(yellow, [x, n, 0.59], [x - e * 1.2, n - sign * 1.5, 2.4], 0.15);
      s.box(yellow, e * 1.86, -n, 0.54, 0.42, 4.39, 5.92);
      rod(sun, [e * 2.12, n, 4.48], [e * 1.89, n, 5.85], 0.28);
    }
    for (let y of [4.32, 5.8]) s.box(sun, 0, -n, 4.72, 0.47, y, y + 0.18);
    for (let x of [-1.52, 1.52])
      for (let t of both) rod(yellow, [x, n, t > 0 ? 5.83 : 4.48], [x * 0.81, n, t > 0 ? 5.57 : 4.74], 0.16);
    wheel(f, 1.86, 2.21, 0.38, 0.84, yellow);
    s.box(ochre, -0.74, -n, 0.75, 0.66, 0.54, 1.06);
    s.box(yellow, -0.86, -n, 0.31, 0.36, 1.06, 1.65);
    rod(sun, [-0.86, n, 1.58], [1.82, n, 1.99], 0.13);
  }
  for (let e of both) {
    const x = 2.08 * e;
    s.box(yellow, x, 0, 0.34, 10.96, 4.48, 5.97);
    for (let y of [4.41, 5.91]) s.box(sun, x, 0, 0.53, 11, y, y + 0.12);
    for (let n of [-5.47, -2.61, 0.12, 2.84, 5.46]) s.box(ochre, x, -n, 0.48, 0.085, 4.6, 5.88);
  }
  s.box(ochre, 0, 0, 4.11, 10.58, 5.6, 5.82);
  // The rotating machinery sits off centre on the river half of the portal.
  const N = 2.56;
  for (let e of both)
    for (let v of both) {
      rod(yellow, [2.03 * e, N + 2.69 * v, 5.87], [1.08 * e, N + 0.99 * v, 9.37], 0.37);
      rod(sun, [2.03 * e, N + 2.69 * v, 5.87], [-1.28 * e, N + 1.24 * v, 9.42], 0.24);
      rod(ochre, [2.03 * e, N + 2.69 * v, 5.87], [1.23 * e, N - 1.01 * v, 9.42], 0.23);
    }
  k.turned(
    ochre,
    0,
    N,
    [
      [0.83, 5.79],
      [1.34, 8.85],
      [1.78, 9.28],
    ],
    16,
  );
  k.turned(
    steel,
    0,
    N,
    [
      [2.15, 9.29],
      [2.23, 9.47],
      [2.1, 9.67],
    ],
    32,
  );
  k.turned(
    yellow,
    0,
    N,
    [
      [2.25, 9.68],
      [2.25, 9.96],
    ],
    32,
  );
  s.box(yellow, 0, -N, 6.73, 2.91, 9.92, 12.64);
  s.box(sun, -0.15, -N, 6.69, 3.04, 12.61, 12.76);
  for (let sign of both) {
    const f = sides(box(-3.37, 3.37, N - 1.465, N + 1.465))[sign > 0 ? 0 : 2];
    for (let u of [-2.95, -1.85, -0.9, 0.9, 1.85, 2.95])
      k.block(ochre, f, u - 0.034, u + 0.034, 10.04, 12.54, -0.055, 0.046);
    for (let j = 0; j < 8; j++)
      k.pane(steel, f, -2.78 * sign - 0.31, -2.78 * sign + 0.31, 10.6 + 0.1 * j, 10.64 + 0.1 * j, 0.048);
    k.block(ochre, f, 2.56 * sign - 0.48, 2.56 * sign + 0.48, 10.55, 12.08, 0.012, 0.08);
    k.pane(glass, f, 2.56 * sign - 0.395, 2.56 * sign + 0.395, 10.77, 11.95, 0.092);
  }
  s.box(glass, 3.38, -N, 0.065, 2.66, 10.81, 12.04);
  for (let j of [-1.23, 0, 1.23]) s.box(sun, 3.43, -N + j, 0.08, 0.062, 10.7, 12.18);
  function rails(x0, x1, y) {
    for (let side of both) {
      for (let i = 0; i < 7; i++) {
        const x = x0 + ((x1 - x0) * i) / 6;
        rod(steel, [x, N + side * 1.44, y], [x, N + side * 1.44, y + 0.91], 0.042);
      }
      for (let h of [0.46, 0.91]) rod(steel, [x0, N + side * 1.44, y + h], [x1, N + side * 1.44, y + h], 0.045);
    }
  }
  rails(-3.37, -0.82, 12.73);
  s.box(ochre, -2.16, -N, 3.8, 2.95, 22.39, 22.59);
  rails(-4.03, -0.39, 22.58);
  const f = side(N);
  // Two yellow plate girders taper towards the head. Crosspieces span the
  // gap, which is visible through the jib when looking down the quay.
  const axis = (t) => [1.13 + (tip - 1.13) * t, 12.56 + (height - 13.11) * t];
  const half = (t) => 1.36 - 0.98 * t,
    wide = (t) => 0.57 - 0.42 * t;
  const at = (t, e = 0, j = 0) => [axis(t)[0] + j * wide(t), N + e * half(t) - 0.27 * t, axis(t)[1]];
  const arm = [
    [-0.54, 10.17],
    [0.97, 10.17],
    [0.87, 12.86],
    [-1.98, 19.37],
    [-2.65, 21.21],
    [-2.93, 22.67],
    [-4.17, 22.67],
    [-3.97, 20.01],
    [-2.98, 16.79],
    [-0.65, 12.41],
  ];
  for (let sign of both) {
    const d = 1.33 * sign;
    k.slab(yellow, f, arm, d - 0.088, d + 0.088);
    const plan = [
      [-3.28, 21.72],
      [-1.2, 21.48],
      [-0.08, 21.73],
      [0.25, 22.37],
      [-3.21, 22.57],
    ];
    k.slab(sun, f, plan, d - 0.069, d + 0.069);
    beam(ochre, f.at(-2.87, 20.36, d), f.at(0.21, 21.87, d), 0.17);
    beam(ochre, f.at(-1.26, 21.66, d), f.at(-1.45, 21.04, d), 0.14);
    rod(yellow, [-2.8, N - sign * 1.33, 20.39], at((20.39 - 12.56) / (height - 13.11), -sign), 0.16);
    rod(ochre, [-1.85, N - sign * 1.33, 16.52], at((16.52 - 12.56) / (height - 13.11), -sign), 0.21);
    for (let j = 0; j < 9; j++) {
      const t = j / 9,
        v = (j + 1) / 9;
      const section = (p) => {
        let [x, y] = axis(p),
          n = N + sign * half(p) - 0.27 * p;
        return liftPlate(x, n, wide(p), 0.083, y);
      };
      s.skin(yellow, [section(t), section(v)]);
      for (let a of both) rod(sun, at(t, sign, a), at(v, sign, a), 0.077);
    }
    for (let [x, y, r] of [
      [-3.74, 22.34, 0.52],
      [-0.15, 22.49, 0.43],
      [tip, height - 0.56, 0.55],
    ]) {
      const z = x === tip ? 0.27 + sign * 0.4 : d;
      wheel(f, x, y, z + 0.065, r, steel, false);
      wheel(f, x, y, z - 0.065, r, ochre, false);
    }
    rod(cable, [-3.82, N + sign * 1.08, 22.68], at(0.78, sign, -1), 0.044);
    rod(cable, [-3.7, N + sign * 1.01, 22.55], at(0.967, sign, -1), 0.038);
    rod(cable, [-0.11, N + sign * 1.14, 22.42], at(0.53, sign, -1), 0.036);
    rod(cable, [-0.11, N + sign * 1.14, 22.47], [0.35, N + sign * 0.72, 12.53], 0.042);
  }
  function liftPlate(x, n, w, r, y) {
    return box(x - w, x + w, n - r, n + r).map(([v, l]) => [v, y, -l]);
  }
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    rod(yellow, at(t, -1), at(t, 1), 0.185 - 0.085 * t);
  }
  for (let i = 0; i < 4; i++) {
    let a = arm[i + 5],
      b = arm[i + 6];
    for (let e of both) rod(ochre, [a[0], N + e * 1.32, a[1]], [b[0], N - e * 1.32, b[1]], 0.096);
    rod(yellow, [a[0], N - 1.32, a[1]], [a[0], N + 1.32, a[1]], 0.18);
  }
  // Slack return line. The parked cable hangs in a loop by the jib.
  const rope = (t) => [
    (tip + 0.53) * (1 - t) ** 2 + 2 * t * (1 - t) * (tip - 0.45) + axis(0.39)[0] * t * t,
    N - 0.2,
    (height - 0.55) * (1 - t) ** 2 + 2 * t * (1 - t) * 18.35 + axis(0.39)[1] * t * t,
  ];
  for (let i = 0; i < 42; i++) rod(cable, rope(i / 42), rope((i + 1) / 42), 0.042);
  k.turn(-20.37);
  return k.save();
}
mkdirSync(".cache", { recursive: true });
for (const [id, building, at, reach, height] of [
  ["east", "w78080433", [49.440619, 1.07558], 9.88, 43.59],
  ["west", "w78080434", [49.440743, 1.075065], 11.95, 42.92],
]) {
  const name = "Grue Picasso " + (id === "east" ? "est" : "ouest"),
    file = ".cache/rouen-crane-" + id + ".glb";
  writeFileSync(file, portable(crane(reach, height), name, "0560-6929"));
  await addLandmark(
    "places/fr/rouen",
    file,
    {
      id: "rouen-crane-" + id,
      name,
      building,
      by: "omartineau",
      at,
      open: true,
      source: "https://www.data.gouv.fr/datasets/mns-lidar-hd",
      credit: "IGN, LiDAR HD",
      license: "CC-BY-4.0",
      notes:
        "Drawn in site/scripts/art/rouen-cranes.mjs. The axis follows the OpenStreetMap crane footprint. The jib height and lean, turntable offset, machinery and portal follow the IGN point cloud. The sheet metal, pulleys, cables, railings and wheels are approximate. See SOURCES.md.",
    },
    console.log,
  );
}
