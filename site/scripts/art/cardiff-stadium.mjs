// The Principality Stadium in Cardiff with its roof open, as a simple shape, because it is recent and its design is protected: plain walls, one slope of seats and plain roofs, without its masts, trusses, cables and windows.
// The heights of the roof and the walls are measured from the Welsh Government's laser scan (LiDAR 1 m, flown in November 2020 with the roof open). The colors are read from openly licensed photos, and the seats are estimated.
// Run with: node site/scripts/art/cardiff-stadium.mjs places/gb/cardiff
// Or save it as a file: node site/scripts/art/cardiff-stadium.mjs --save out.glb
import { WALES } from "../../../packages/opencities/src/builder/wales.mjs";
import { landmark, mix } from "./london-kit.mjs";

const { PI, cos, sin, hypot, abs, max, min, sign } = Math;
const WHITE = "paint #e6e8e8", ROOF = "paint #c6cbce", UNDER = "paint #8b9196", CLAD = "metal #56616b", EDGE = "paint #3f6f9c", RED = "paint #b0323a", PANEL = "paint #a3a8b4", GLASS = "glass #47545e", SEAT = "paint #9c2f35", STEP = "concrete #a5a39d", CONCRETE = "concrete #8f8d88", GRASS = "paint #55883f", STRIPE = "paint #4b7b38", LINE = "paint #eef0ec";
/** The street is about 8.5 m above the sea. The pitch lies 2.5 m lower in truth. It is drawn at the street's height, because the map's ground would cover it. */
const ZERO = 8.5, FLOOR = 8.7;

/** Half of the roof's edge, from the south end to the north end: [across, along]. The other half is almost its mirror image. */
const EAST = [[42, -110], [56, -106], [67, -99], [80, -85], [88, -70], [91, -56], [91.4, 0], [91, 48], [89, 74], [84, 84], [77, 96], [66, 104], [56, 109], [44, 111.5]];
const WEST = [[-42, -110], [-56, -106], [-67, -98], [-77, -88], [-86, -72], [-90, -56], [-91.4, 0], [-91, 60], [-88, 76], [-81, 88], [-70, 98], [-56, 107], [-44, 111.5]];
/** The line of the front seats, a rounded box around the pitch: spots with the direction away from it. */
const PATH = (() => {
  const L = 63.5, W = 40, R = 13, out = [], corner = 9;
  const go = (a, b, n) => { for (let i = 0; i < n; i++) out.push([[mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)], unitOf(a, b)]); };
  const unitOf = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const bend = (cx, cy, from) => { for (let i = 0; i < corner; i++) { const a = from + (i / corner) * (PI / 2), n = [cos(a), sin(a)]; out.push([[cx + R * n[0], cy + R * n[1]], n]); } };
  go([W, -L + R], [W, L - R], 14); bend(W - R, L - R, 0); go([W - R, L], [-W + R, L], 8); bend(-W + R, L - R, PI / 2); go([-W, L - R], [-W, -L + R], 14); bend(-W + R, -L + R, PI); go([-W + R, -L], [W - R, -L], 8); bend(W - R, -L + R, 1.5 * PI);
  return out;
})();

function stadium(d) {
  const { s } = d, up = ([u, v], z) => [u, z, -v], n = PATH.length;
  const at = (i, far, z) => { const [[u, v], [a, b]] = PATH[i % n]; return [u + a * far, z, -(v + b * far)]; };
  /** A band around the stadium between two lines, given as [meters behind the front row, height] for each spot. It faces away from the pitch, or toward it. */
  const band = (m, low, high, { toward = false, only = () => true } = {}) => { for (let i = 0; i < n; i++) { if (!only(i) || !only((i + 1) % n)) continue; const q = [at(i, ...low(i)), at(i + 1, ...low((i + 1) % n)), at(i + 1, ...high((i + 1) % n)), at(i, ...high(i))]; s.quad(m, ...(toward ? q.reverse() : q)); } };
  const tube = (m, a, b, r, q = r, k = 6) => d.limb(m, a, b, r, q, k);
  // The north end backs onto the older ground next door, so it has no upper seats.
  const north = (i) => PATH[i][0][1] > 62, side = (i) => abs(PATH[i][1][0]) > 0.98, v = (i) => PATH[i][0][1];

  // ---------- The pitch ----------
  d.deck(CONCRETE, PATH.map(([p]) => p), [], FLOOR);
  for (let i = 0; i < 24; i++) d.deck(i % 2 ? GRASS : STRIPE, [[-37, -60 + i * 5], [37, -60 + i * 5], [37, -55 + i * 5], [-37, -55 + i * 5]], [], FLOOR + 0.1);
  const line = (a, b, c, e) => d.deck(LINE, [[a, c], [b, c], [b, e], [a, e]], [], FLOOR + 0.16);
  for (const g of [-1, 1]) { line(g * 34.5 - 0.12, g * 34.5 + 0.12, -57, 57); for (const y of [50, 28, 10, 57]) line(-34.5, 34.5, g * y - 0.12, g * y + 0.12); }
  line(-34.5, 34.5, -0.12, 0.12);
  // Rugby posts.
  for (const g of [-1, 1]) { for (const e of [-2.8, 2.8]) tube(WHITE, [e, g * 50, FLOOR], [e, g * 50, FLOOR + 16], 0.12, 0.07); tube(WHITE, [-2.8, g * 50, FLOOR + 3], [2.8, g * 50, FLOOR + 3], 0.08); }

  // ---------- The seats ----------
  // One slope from the pitch to the top. The north end stops lower, because it has no upper seats, and a plain wall stands above it.
  const back = (i) => (north(i) ? [27, 26] : [43, 40]);
  band(SEAT, () => [0, FLOOR - 0.1], () => [0, FLOOR + 1], { toward: true }); band(SEAT, () => [0, FLOOR + 1], back, { toward: true }); band(PANEL, () => [27, 26], () => [27, 46], { toward: true, only: north });

  // ---------- The walls ----------
  /** The lower building bulges out on both long sides, where its terraces stand clear of the roof. */
  const low = (i) => 46 + (side(i) ? 13.5 * max(0, 1 - (v(i) / 56) ** 2) : 0), TOP = 28;
  const wall = (m, z0, z1, out = 0) => band(m, (i) => [low(i) + out, z0], (i) => [low(i) + out, z1]);
  wall(PANEL, ZERO - 1, TOP);
  band(UNDER, (i) => [low(i), TOP], () => [37, TOP]);
  // Above it, the backs of the upper seats lean out to the roof.
  band(CONCRETE, () => [37, TOP], () => [45, 37]);
  band(CONCRETE, () => [45, 37], () => [46.6, 43]); band(UNDER, () => [44.8, 37], () => [46.3, 43], { toward: true });

  // ---------- The roof ----------
  const THICK = 1.3, RIDGE = 47.2;
  for (const [list, g] of [[EAST, 1], [WEST, -1]]) {
    const inner = ([, y]) => [g * 40, y];
    for (let i = 0; i + 1 < list.length; i++) {
      const [a, b] = [list[i], list[i + 1]], [p, q] = [inner(a), inner(b)], z = (w) => 43 + (1 - (abs(w[0]) - 43.5) / 48) * 0.4;
      d.roof(ROOF, [...a, z(a)], [...b, z(b)], [...q, RIDGE], [...p, RIDGE]);
      d.face(UNDER, [0, -1, 0], up(a, z(a) - THICK), up(b, z(b) - THICK), up(q, RIDGE - THICK), up(p, RIDGE - THICK));
      const o = [b[1] - a[1], 0, b[0] - a[0]].map((w) => w * g);
      for (const [m, e] of [[EDGE, 1], [UNDER, -1]]) d.face(m, o.map((w) => w * e), up(a, z(a) - THICK), up(b, z(b) - THICK), up(b, z(b)), up(a, z(a)));
    }
  }
  // The two halves of the sliding roof, open: each lies over the seats at one end, slightly arched.
  const arch = (u) => 47.6 + 3 * (1 - (u / 40) ** 2);
  for (const [a, b] of [[57, 112], [-110, -56.5]]) {
    for (let i = 0; i < 12; i++) {
      const [p, q] = [mix(-40, 40, i / 12), mix(-40, 40, (i + 1) / 12)];
      d.roof(ROOF, [p, a, arch(p)], [q, a, arch(q)], [q, b, arch(q)], [p, b, arch(p)]);
      d.face(UNDER, [0, -1, 0], up([p, a], arch(p) - 1.6), up([q, a], arch(q) - 1.6), up([q, b], arch(q) - 1.6), up([p, b], arch(p) - 1.6));
      for (const [y, o] of [[a, 1], [b, -1]]) d.face(WHITE, [0, 0, o], up([p, y], arch(p) - 1.6), up([q, y], arch(q) - 1.6), up([q, y], arch(q)), up([p, y], arch(p)));
    }
  }
}

await landmark(stadium, {
  id: "principality-stadium", name: "Principality Stadium", building: "w1287329038", at: [51.478241, -3.18261], zero: ZERO, turn: 25, source: WALES.url, license: "ODbL-1.0", credit: "Welsh Government, LiDAR 1 m (2020 to 2023), Open Government Licence v3.0",
  replaces: ["w1287333672", "w1287333673", "w1287333674", "w1287333675", "r17649157", "r17653144", "r17653145", "r17653146", "w1287523679", "w1287540806"],
  notes: "A simple shape, because the stadium is recent and its design is protected. The heights of the roof and the walls are measured from the laser scan of November 2020. The seats, the pitch and the colors are estimated, and the pitch is drawn at street level. The masts, trusses, cables and windows are left out.",
});
