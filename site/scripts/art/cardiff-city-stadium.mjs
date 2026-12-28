// The Cardiff City Stadium in Leckwith, as a simple shape: a ring of seats under one roof, and the higher Ninian Stand with its second tier on the east side.
// It is recent, so its walls, roofs and seats are plain, without trusses and windows. The roofs and the walls are measured from the Welsh Government's laser scan (LiDAR 1 m, flown in November 2020). The seats, which the scan can't see, and the colors are estimated. Names and ads are left out.
// Run with: node site/scripts/art/cardiff-city-stadium.mjs places/gb/cardiff
// Or save it as a file: node site/scripts/art/cardiff-city-stadium.mjs --save out.glb
import { WALES } from "../../../packages/opencities/src/builder/wales.mjs";
import { arc, box, landmark, mix, side } from "./london-kit.mjs";

/** Heights are above the sea, and the pitch is 9.6 m up. The plan is turned so that the pitch runs along its second direction. */
const ZERO = 9.6, FOOT = 8, ROOF = "metal #c9ced1", WALL = "paint #d3d6d6", BLUE = "paint #24489a", STEEL = "paint #e4e6e6", BACK = "concrete #8f9190", GLASS = "glass #49606e", SEATS = ["paint #2a52a8", "paint #244792"];
/** The edge of the roof over the pitch, and the Ninian Stand from its south end to its north end. */
const EDGE = [-46, 41.5, -68, 60.5], STAND = [-57, 48];

function stadium(d) {
  const { k } = d;
  /** The line `out` meters behind the roof's edge, with rounder corners further out. Every line has the same number of spots. */
  const line = (out) => { const [a, b, c, e] = EDGE, r = 6 + Math.max(0, out) * 0.95, o = out, cut = (u, v, from) => arc([u, v], r, from, from + 90, 9), spots = [...cut(b + o - r, e + o - r, 0), ...cut(a - o + r, e + o - r, 90), ...cut(a - o + r, c - o + r, 180), ...cut(b + o - r, c - o + r, 270)]; return spots; };
  const N = line(0).length, east = N - 1, face = (m, up, ...p) => d.face(m, up, ...p.map(([u, v, z]) => [u, z, -v]));
  /** A band around the ground between two lines, given as [meters behind the edge, height]. The east side has a stand of its own. */
  const band = (m, [o0, z0], [o1, z1], dir) => { const A = line(o0), B = line(o1); for (let i = 0; i < N; i++) { const n = (i + 1) % N, q = [[...A[i], z0], [...A[n], z0], [...B[n], z1], [...B[i], z1]]; const mid = [(A[i][0] + A[n][0]) / 2 + 2, (A[i][1] + A[n][1]) / 2 + 4], away = [mid[0], 0, -mid[1]].map((v) => v * (dir === "out" ? 1 : -1)); const parts = i === east ? [[STAND[1], null], [null, STAND[0]]] : [null];
    for (const p of parts) { if (!p) { face(m, dir === "up" ? [0, 1, 0] : dir === "down" ? [0, -1, 0] : away, ...q); continue; } const [lo, hi] = p, c = (s) => [Math.max(s[0], -1e9), lo === null ? Math.min(s[1], hi) : Math.max(s[1], lo), s[2]]; face(m, dir === "up" ? [0, 1, 0] : dir === "down" ? [0, -1, 0] : away, ...q.map(c)); } } };

  // ---------- The pitch ----------
  k.lid("paint #4c8a3f", box(-41, 36, -63, 55), 9.75); for (let i = 0; i < 9; i++) if (i % 2) k.lid("paint #549447", box(-34, 34 - 5, -56 + i * 11.6, -56 + (i + 1) * 11.6), 9.78);
  { const L = "paint #f1f3ef", [a, b, c, e] = [-34, 29, -54, 48], m = [(a + b) / 2, (c + e) / 2], strip = (...p) => k.lid(L, box(...p), 9.82), w = 0.12; for (const u of [a, b]) strip(u - w, u + w, c, e); for (const v of [c, m[1], e]) strip(a, b, v - w, v + w); for (const [v, s] of [[c, 1], [e, -1]]) for (const [h, t] of [[20.2, 16.5], [9.2, 5.5]]) { for (const x of [m[0] - h, m[0] + h]) strip(x - w, x + w, Math.min(v, v + s * t), Math.max(v, v + s * t)); strip(m[0] - h, m[0] + h, v + s * t - w, v + s * t + w); } const ring = arc(m, 9.15, 0, 350, 35), inner = arc(m, 8.9, 0, 350, 35); ring.forEach((p, i) => { const n = (i + 1) % 36; face(L, [0, 1, 0], [...p, 9.82], [...ring[n], 9.82], [...inner[n], 9.82], [...inner[i], 9.82]); }); }

  // ---------- The ring of seats ----------
  band(BLUE, [-3, 9.4], [-3, 10.6], "in");
  band(SEATS[0], [-3, 10.6], [25, 25.4], "up");
  band(BACK, [25, 25.4], [25, 28.2], "in");
  // Its roof falls away from the pitch to a flat rim behind it.
  band(ROOF, [0, 33.2], [28, 29], "up"); band(STEEL, [0, 32.4], [28, 28.2], "down"); band(STEEL, [0, 32.4], [0, 33.2], "in"); band(ROOF, [28, 28.4], [36, 28.2], "up"); band(STEEL, [28, 28.2], [28, 29], "out");
  band(WALL, [35.6, FOOT], [36, 28.2], "out");

  // ---------- The Ninian Stand ----------
  const [s0, s1] = STAND, u0 = EDGE[1] + 0.5, u1 = 92.6, quad = (m, up, a, z0, b, z1) => face(m, up, [a, s0, z0], [a, s1, z0], [b, s1, z1], [b, s0, z1]);
  quad(SEATS[0], [0, 1, 0], 38.5, 10.6, 62, 21);
  quad(BLUE, [-1, 0, 0], 38.5, 9.4, 38.5, 10.6); quad(GLASS, [-1, 0, 0], 62, 21, 62, 24); quad(BLUE, [-1, 0, 0], 59, 23.6, 59, 24.8); quad(BACK, [0, -1, 0], 59, 23.6, 62, 23.6);
  quad(SEATS[0], [0, 1, 0], 59, 24.8, 82, 36); quad(BACK, [-1, 0, 0], 82, 36, 82, 38.6);
  quad(ROOF, [0, 1, 0], u0, 40.4, u1, 38.6); quad(STEEL, [0, -1, 0], u0, 39.6, u1, 37.8); quad(STEEL, [-1, 0, 0], u0, 39.6, u0, 40.4); quad(STEEL, [1, 0, 0], u1, 37.8, u1, 38.6); for (const [v, o] of [[s0, -1], [s1, 1]]) face(STEEL, [0, 0, -o], [u0, v, 39.6], [u1, v, 37.8], [u1, v, 38.6], [u0, v, 40.4]);
  { const f = side([u1 - 0.6, s0], [u1 - 0.6, s1]); k.pane(WALL, f, 0, f.long, FOOT, 38.6, 0); }
  for (const [v, a, b] of [[s0, [u0 + 20, s0], [u1 - 0.6, s0]], [s1, [u1 - 0.6, s1], [u0 + 20, s1]]]) { const f = side(a, b); k.pane(WALL, f, 0, f.long, FOOT, 38.8, 0); const o = v === s0 ? 1 : -1; for (const w of [0, 0.3]) face(WALL, [0, 0, w ? -o : o], [u0, v + o * w, 27], [u0 + 20, v + o * w, 27], [u0 + 20, v + o * w, 39.6], [u0, v + o * w, 40.2]); }
}

await landmark(stadium, {
  id: "cardiff-city-stadium", name: "Cardiff City Stadium", building: "w68424396", at: [51.4729, -3.203], zero: ZERO, turn: 31.2, source: WALES.url, license: "ODbL-1.0", credit: "Welsh Government, LiDAR 1 m (2020 to 2023), Open Government Licence v3.0",
  replaces: ["w191648500", "w191648494", "w191648495", "w191648498", "w779000658", "w984142002"],
  notes: "A simple shape, because the stadium is recent and its design is protected. The roofs and walls are measured from the laser scan of November 2020. The seats, the pitch's lines and the colors are estimated. The trusses and windows are left out.",
});
