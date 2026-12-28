// The Wales Millennium Centre and the Senedd in Cardiff Bay, as simple shapes measured from the Welsh Government's laser scan (LiDAR 1 m, flown in November 2020). They are recent buildings, so this gives only their outlines, heights and colors: plain walls and roofs, without windows, columns, layers of slate, or the hoods and waves of the Senedd's roof.
// Run with: node site/scripts/art/cardiff-bay.mjs places/gb/cardiff
// Or save them as files: node site/scripts/art/cardiff-bay.mjs --save out  (writes out-senedd.glb and out-millennium.glb)
import { WALES } from "../../../packages/opencities/src/builder/wales.mjs";
import { arc, around, box, landmark, M, mix, side } from "./london-kit.mjs";

const { abs, cos, exp, max, min, PI, sin } = Math;
const STEEL = "metal #c3c9cd", BRONZE = "paint #5f4630", GLASS = "glass #4a5f6b", SLATES = ["slate #5b5864", "slate #6f6a72", "slate #4d5259", "slate #7b7478", "slate #5f6b66", "slate #67606b"], RED = "paint #a23b33", ROOF = "lead #8b9093", WOOD = "paint #a8713f";
const more = { source: WALES.url, license: "ODbL-1.0", credit: "Welsh Government, LiDAR 1 m (2020 to 2023), Open Government Licence v3.0" };
function millennium(d) {
  const { k, s } = d;
  const slates = (plan, top) => d.prism(SLATES[0], ROOF, plan, 8, top);
  // The wings, with their heights from the scan.
  slates(box(-28.5, -2, -46, -26.8), 25); slates(box(-24.6, -2, -60, -46), 23.2); slates(box(-20, -2, -76, -60), 21.4); slates(box(-2, 42.5, -41, -26.8), 25.6); slates(box(-2, 42.8, -79.5, -41), 29.2);
  slates([[-1.7, -79.5], [18, -100.7], [23.8, -100.8], [42.8, -79.5]], 16.5);
  slates([[-29.9, 27.2], [2, 27.2], [2, 56], [-22.1, 49.2], [-26.2, 47.8]], 24.6); slates(box(2, 6, 32, 57), 20.2); slates([[6, 31.6], [50.1, 32.2], [58, 41.8], [56.4, 51.3], [53, 57.2], [48.8, 60], [43, 62.2], [37.8, 63.3], [33, 63.8], [28.8, 63.7], [24, 62.8], [19.1, 61.3], [13.2, 59.4], [6, 57.4]], 31.2);
  // The two red wings behind.
  for (const plan of [[[43.1, -73], [102.8, -11.4], [78.9, -11.5], [42.5, -51]], [[58.3, 41.8], [61.2, 39.2], [65.4, 24.3], [78.7, 12.1], [103.1, 12.3], [73.4, 39.5], [59.6, 51.7]]]) d.prism(RED, ROOF, plan, 8, 25.4);

  // The great shell over the auditorium. Its roof rises from the front and falls a little toward both sides.
  const line = [[-46, 28.5], [-42, 30], [-38, 32.2], [-34, 34.8], [-30, 37], [-26, 38.6], [-22, 40.2], [-14, 43], [-6, 45.1], [2, 46.8], [14, 48], [26, 47.7], [36, 46.3], [44.2, 45.2]], W = 26.6, base = 15.6, N = 18;
  const along = (u) => { let i = 0; while (i < line.length - 2 && line[i + 1][0] < u) i++; const [a, b] = [line[i], line[i + 1]]; return mix(a[1], b[1], (u - a[0]) / (b[0] - a[0])); };
  const up = (u, v) => along(u) - 2.7 * (v / W) ** 2, lip = (v) => -45.6 + 5.4 * (abs(v) / W) ** 2.2, brow = (v) => lip(v) + 2.8;
  const us = (v) => Array.from({ length: 17 }, (_, i) => mix(brow(v), 44.2, i / 16));
  for (let j = 0; j < N; j++) {
    const a = mix(-W, W, j / N), b = mix(-W, W, (j + 1) / N), A = us(a), B = us(b);
    for (let i = 0; i < 16; i++) d.roof(STEEL, [A[i], a, up(A[i], a)], [A[i + 1], a, up(A[i + 1], a)], [B[i + 1], b, up(B[i + 1], b)], [B[i], b, up(B[i], b)]);
    d.face(BRONZE, [-1, 0, 0], [lip(a), base, -a], [lip(b), base, -b], [brow(b), up(brow(b), b), -b], [brow(a), up(brow(a), a), -a]);
    d.face("paint #3b3d40", [0, -1, 0], [lip(a), base, -a], [lip(b), base, -b], [-30, base, -b], [-30, base, -a]);
    d.face(STEEL, [1, 0, 0], [44.2, 8, -a], [44.2, 8, -b], [44.2, up(44.2, b), -b], [44.2, up(44.2, a), -a]);
  }
  for (const v of [-W, W]) { const A = us(v); for (let i = 0; i < 16; i++) d.face(STEEL, [0, 0, -v], [i ? A[i] : lip(v), base, -v], [A[i + 1], base, -v], [A[i + 1], up(A[i + 1], v), -v], [A[i], up(A[i], v), -v]); }
  // The entrance under it.
  k.pane(GLASS, side([-34, 26], [-34, -26]), 0, 52, 8, base, 0);
  for (const v of [-26, 26]) { const f = v < 0 ? side([-34, v], [44.2, v]) : side([44.2, v], [-34, v]); k.pane(SLATES[1], f, 0, 78.2, 8, base, 0); }
}

function senedd(d) {
  const { k } = d, X = [-38.4, 38.7], Y = [-20, 21.8];
  // One flat roof at the middle height of the scan.
  d.prism(STEEL, ROOF, box(...X, ...Y), 23.2, 24.4); d.face(WOOD, [0, -1, 0], ...[[X[0], Y[0]], [X[1], Y[0]], [X[1], Y[1]], [X[0], Y[1]]].map(([a, b]) => [a, 23.2, -b]));
  // The plinth, and plain glass walls set back under the roof.
  const S = SLATES[2];
  d.prism(S, S, box(-36, 38.4, -20, 21.8), 8.5, 13.1);
  d.prism(S, S, box(-18.3, 48.7, -28, -19.6), 8.5, 16); d.prism(S, S, box(38.4, 48.5, -19.6, -15), 8.5, 16.2); d.prism(S, S, box(-19, 47.6, 21.7, 28), 8.5, 12.1); d.prism(S, S, box(38.4, 44, 3, 12), 8.5, 16); d.prism(SLATES[1], S, box(40.5, 47.6, -14.5, -5), 8.5, 25.3); d.prism(GLASS, STEEL, box(38.4, 58.5, -4.6, -0.6), 18, 21.2);
  for (const f of around(box(-25, 36, -16.4, 18.4))) k.pane(GLASS, f, 0, f.long, 13.1, 23.2, 0);
}

const save = process.argv.indexOf("--save"), out = save > 0 ? process.argv[save + 1] : null, to = (name) => { if (out) process.argv[save + 1] = `${out}-${name}.glb`; };
to("senedd"); await landmark(senedd, { id: "senedd", name: "Senedd", building: "w986664243", at: [51.463685, -3.162416], zero: 9.6, turn: 48.8, replaces: ["w986664244", "w986664245", "w986664246", "w986664247", "w986664248", "w986664249", "w986664250", "w986664251", "w986664252", "w986664253"], ...more, notes: "A simple shape, because the building is recent and its design is protected. The outline and the heights are measured from the laser scan of November 2020, and the colors are estimated. The roof is one flat plate, so its waves, hoods, cowl and columns are left out." });
to("millennium"); await landmark(millennium, { id: "wales-millennium-centre", name: "Wales Millennium Centre", building: "w987017194", at: [51.46488, -3.16331], zero: 9, turn: 0, replaces: ["w987017195", "w987017196", "w987017197", "w94474700"], ...more, notes: "A simple shape, because the building is recent and its design is protected. The shell and the wings are measured from the laser scan of November 2020, and the colors are estimated. The layers of slate, the windows and the words on the front are left out." });
