// The Norwegian Church in Cardiff Bay, drawn in code: white boards under black slates, with its small spire.
// The plan and the heights are measured from the Welsh Government's laser scan (LiDAR 1 m, flown in November 2020) and OpenStreetMap's outline. The windows, the spire's shape and the colors are estimated.
// Run with: node site/scripts/art/cardiff-norwegian-church.mjs places/gb/cardiff
// Or save it as a file: node site/scripts/art/cardiff-norwegian-church.mjs --save out.glb
import { WALES } from "../../../packages/opencities/src/builder/wales.mjs";
import { around, bays, box, landmark, side } from "./london-kit.mjs";

/** Heights are above the sea, and the quay is 9.6 m up. */
const ZERO = 9.6, FOOT = 8, WHITE = "paint #e9e8e2", BOARD = "paint #d3d2cb", SLATE = "slate #3c4046", DARK = "paint #2f3337";

function church(d) {
  const { k } = d;
  /** A wall of white boards with tall windows. */
  const wall = (f, a, b, top, n) => {
    const holes = bays(a, b, n).map((u) => d.hole(f, u, 0.95, 11.2, 13.6, { arch: true, rise: 0.8, cols: 2, rows: 4, deep: 0.12 }));
    k.wall(WHITE, f, a, b, FOOT, top, 0, holes); d.courses(BOARD, f, a, b, 10.2, top, { pitch: 0.3, out: 0.03, holes }); k.block(DARK, f, a, b, FOOT, 10.1, 0, 0.06); for (const u of [a, b - 0.18]) k.block(WHITE, f, u, u + 0.18, 10.1, top, 0, 0.07);
  };
  /** The end of a roof, with a window and white boards along its slopes. */
  const gable = (f, a, b, low, high) => { const m = (a + b) / 2; k.slab(WHITE, f, [[a, low], [b, low], [m, high]], -0.2, 0); for (const e of [-1, 1]) k.slab(WHITE, f, e < 0 ? [[a - 0.35, low - 0.3], [a - 0.05, low - 0.3], [m, high - 0.1], [m, high + 0.2]] : [[b + 0.05, low - 0.3], [b + 0.35, low - 0.3], [m, high + 0.2], [m, high - 0.1]], 0, 0.3); k.pane("glass #44515b", f, m - 0.4, m + 0.4, low + 0.5, low + 1.9, 0.3); };
  const E = 14.8, R = 18.4;
  // The church itself, and the wing across it.
  const N = [-9.6, 7, -1.2, 7.3], X = [-6.3, 3.7, -9.2, 3];
  wall(side([N[1], N[3]], [N[0], N[3]]), 0, 16.6, E, 5); wall(side([N[0], N[2]], [N[1], N[2]]), 0, 16.6, E, 5);
  for (const f of [side([N[0], N[3]], [N[0], N[2]]), side([N[1], N[2]], [N[1], N[3]])]) { wall(f, 0, 8.5, E, 3); gable(f, 0, 8.5, E, R); }
  wall(side([X[0], N[2]], [X[0], X[2]]), 0, 8, E, 2); wall(side([X[1], X[2]], [X[1], N[2]]), 0, 8, E, 2); { const f = side([X[0], X[2]], [X[1], X[2]]); wall(f, 0, 10, E, 3); gable(f, 0, 10, E, R - 0.2); }
  d.ridged(SLATE, N[0] - 0.25, N[1] + 0.25, N[2], N[3], E, R, { over: 0.4, wall: WHITE, cap: DARK }); d.ridged(SLATE, X[0], X[1], X[2] - 0.25, X[3], E, R - 0.2, { along: "v", over: 0.4, wall: WHITE, cap: DARK });
  // The low entrance under the spire.
  { const p = box(-10.6, -7.4, -3.6, -0.4); for (const f of around(p)) wall(f, 0, f.long, 17, 1); d.slopes(DARK, box(-10.9, -7.1, -3.9, -0.1), 17, box(-9.7, -8.3, -2.7, -1.3), 18.6); d.slopes(DARK, box(-9.7, -8.3, -2.7, -1.3), 18.6, box(-9.04, -8.96, -2.04, -1.96), 23.4); k.turned("metal #8a7a4a", -9, -2, [[0.05, 23.2], [0.03, 24.4]], 6); }
}

await landmark(church, {
  id: "norwegian-church", name: "Norwegian Church Arts Centre", building: "w60922049", at: [51.46141, -3.1619], zero: ZERO, turn: 30, source: WALES.url, license: "ODbL-1.0", credit: "Welsh Government, LiDAR 1 m (2020 to 2023), Open Government Licence v3.0",
  notes: "Drawn in code by site/scripts/art/cardiff-norwegian-church.mjs. The plan and the heights are measured from the laser scan of November 2020. The windows, the spire's shape and the colors are estimated.",
});
