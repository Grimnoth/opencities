// The grounds of the Logan Utah Temple: the lawns on its hill, the white iron fence of round arches, the east plaza with its round fountain, flower beds, walks, drives, lilacs, lamps and parking.
// Walks, drives, flower beds, fences and gates have their outlines from OpenStreetMap, saved in logan-temple-grounds.json. The parking follows the public domain aerial photo, and the fountain, fence and planting follow openly licensed photos.
// Which spaces are taken and which flower stands where are typical, not recorded.
// The photos are listed with their licenses at the top of logan-temple.mjs.
//   node site/scripts/art/logan-temple-grounds.mjs OUT.glb
import { readFileSync } from "node:fs";
import { gon, roll, smooth } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin, hypot, max } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/logan-temple-grounds.mjs OUT.glb");
const plan = JSON.parse(readFileSync(new URL("logan-temple-grounds.json", import.meta.url), "utf8"));
const k = grounds("us/logan", [41.73413, -111.82796]);
const LAWN = "dull #5f8a42", ASPHALT = "dull #55565a", WALK = "concrete #d3ccbd", PAVE = "concrete #cbc1ad", TAN = "stone #d6c4a3", CAP = "stone #e5d8bd", WHITE = "paint #e9ebe7", BLACK = "metal #22262a";
const BLOOMS = [["paint #c9344d", "paint #f4c534", "paint #f6f1ea"], ["paint #d8548c", "paint #8c5cba", "paint #f6f1ea"], ["paint #e8862f", "paint #c9344d", "paint #f4c534"]];

// ---- The lawn over the whole block, then what is paved ----
const BLOCK = [[-128.6, 92.9], [-132.7, -86.2], [-71.6, -89.3], [46, -92], [59.1, -73.9], [70.2, -52.1], [76.2, -29.7], [79.3, -4.6], [78.9, 17.9], [72.2, 50.8], [60.6, 76.1], [52.1, 90], [15.3, 92.1], [-35.4, 93.3], [-76.5, 94.1]];
// The lawn runs on under the temple and its annex, which hide it, so no bare strip shows at their walls.
k.area(LAWN, BLOCK, 0.05, { cell: 4 });
const lots = [[[-30, -27], [55, -27], [55, -34], [57, -36], [52, -72], [44, -82], [-24, -82], [-37, -72], [-37, -36], [-30, -31]], [[-77, 73], [-64, 74], [-64, 62], [-52, 62], [-52, -55], [-37, -62], [-37, -74], [-55, -68], [-72, -56], [-77, -50]]];
for (const l of lots) { k.area(ASPHALT, l, 0.09, { cell: 4 }); k.curb([...l, l[0]], {}); }
for (const d of plan.drives) if (d.length > 1) k.walk(smooth(d, 3), 6.4, { m: ASPHALT, h: 0.1, every: 0 });
for (const d of plan.drives.slice(0, 1)) for (const s of k.ribbon(smooth(d, 3), 6.9)) k.curb(s, {});
for (const w of plan.walks) k.walk(w.length > 4 ? smooth(w, 2.5) : w, 2.3, { m: WALK, h: 0.15, every: 2.2 });

// Parking: rows of spaces, with cars in many of them, and the planted islands between.
for (const [y, off, seed] of [[-27.5, -0.2, 3], [-44, 0, 7], [-44.2, -0.01, 9], [-62, 0, 11], [-62.2, -0.01, 13], [-81.6, 0.2, 17]]) k.bays(off < 0 ? [[-20, y], [48, y]] : [[-20, y], [48, y]], off, { seed, full: 0.45, h: 0.14, stops: false });
for (const y of [-44.1, -62.1]) for (const x of [-22.5, 2, 26, 50]) { const r = [[x - 1, y - 5.6], [x + 1, y - 5.6], [x + 1, y + 5.6], [x - 1, y + 5.6]]; k.area(LAWN, r, 0.16); k.curb([...r, r[0]], {}); }
for (const [x, off, seed] of [[-52.4, 0.2, 21], [-76.6, -0.2, 23]]) k.bays([[x, -48], [x, 58]], off, { seed, full: 0.25, h: 0.14, stops: false });
for (const [x, y] of [[-10, -44], [14, -44], [38, -44], [-10, -62], [14, -62], [38, -62], [-52, -20], [-52, 30]]) k.mast(x, y, 0, { tall: 7, m: "paint #3c4043" });

// ---- The east plaza and the fountain ----
k.area(PAVE, [[26, -9], [33, -10], [41, -7], [42, 0], [41, 7], [33, 11], [26, 9]], 0.17);
k.area(PAVE, [[41, -4.5], [52, -6], [56, -8], [63, -8], [67, -6], [76, -4.5], [76, 4.5], [67, 6], [63, 8], [56, 8], [52, 6], [41, 4.5]], 0.17);
for (let x = 28; x < 76; x += 2.4) k.area("concrete #b3a993", [[x, -3.6], [x + 0.06, -3.6], [x + 0.06, 3.6], [x, 3.6]], 0.185);
{
  const x = 59.2, y = -0.4, g = k.ground(x, y), oval = (rx, ry, n = 40) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [x + rx * cos(a), y + ry * sin(a)]; });
  // A buff ring, a dark moat of water inside it, and a black round bowl that spills over.
  k.skin(TAN, [[oval(4.7, 4.2), g - 0.2], [oval(4.7, 4.2), g + 0.62]], { cap: false }); k.skin(CAP, [[oval(4.85, 4.35), g + 0.62], [oval(4.85, 4.35), g + 0.8], [oval(4.15, 3.65), g + 0.8], [oval(4.15, 3.65), g + 0.55]], { cap: false });
  k.flat("metal #24373f", oval(4.15, 3.65), g + 0.55); k.skin("metal #15181a", [[oval(3.2, 2.8), g + 0.5], [oval(3.3, 2.9), g + 1.12], [oval(3.1, 2.7), g + 1.14]], { cap: false }); k.flat("metal #2b4650", oval(3.1, 2.7), g + 1.13);
  for (const [dx, dy, h] of [[0, 0, 2.3], [0.75, 0, 1.5], [-0.75, 0, 1.5], [0.35, 0.65, 1.3], [-0.35, 0.65, 1.3], [0.35, -0.65, 1.3], [-0.35, -0.65, 1.3]]) k.skin("lamp #e8f4f8", [[gon(x + dx, y + dy, 0.2, 8), g + 1.13], [gon(x + dx, y + dy, 0.26, 8), g + 1.13 + h * 0.45], [gon(x + dx, y + dy, 0.13, 8), g + 1.13 + h * 0.85], [gon(x + dx, y + dy, 0.02, 8), g + 1.13 + h]]);
  k.lamps.push([x, y, 1.4, "water"]);
}
// Low buff walls that hold the plantings on both sides of the plaza.
for (const s of [1, -1]) { const line = smooth([[43, s * 7.2], [50, s * 7.6], [54, s * 9.6], [59, s * 10.3], [64.5, s * 9.6], [69, s * 7.6], [74, s * 7.2]], 1.5); k.hold(line, (x, y) => k.ground(x, y) + 0.65, { m: TAN, cap: CAP, thick: 0.45, every: 2 }); }
// Beds: OpenStreetMap's three, long ones beside the plaza, and rings of color at the foot of the temple.
plan.beds.forEach((b, i) => k.flowers(b, { colors: BLOOMS[i % 3], step: 0.68, high: 0.4 }));
for (const s of [1, -1]) k.flowers([[29, s * 10.5], [39, s * 9], [40, s * 11.6], [30, s * 13.4]], { colors: BLOOMS[1], step: 0.68 });
for (const r of [[[-16, -19.5], [-4, -19.5], [-4, -17], [-16, -17]], [[5, -19.5], [17, -19.5], [17, -17], [5, -17]], [[-33, -5], [-30, -5], [-30, 5], [-33, 5]]]) k.flowers(r, { colors: BLOOMS[2], step: 0.68 });
for (let x = -15; x <= 16; x += 2.1) k.bush(x, -16.3, 0.75, 0.9, "paint #3f6338");
for (let i = 0; i < 9; i++) for (const s of [1, -1]) k.bush(44 + i * 3.4, s * (11.8 + 0.6 * roll(i)), 0.95, 1.1, ["paint #4e7a3a", "paint #7a2f3c", "paint #5d8a46"][i % 3]);
for (const [x, y] of [[-31, -15], [-31, 14], [73, -12], [73, 12]]) k.spruce(x, y, 5.2, 1.6, "paint #3f5f52");
// The two tall spruces that flank the east front, and the bare pole north of the plaza.
for (const [x, y] of [[30, -17], [30, 16]]) k.spruce(x, y, 12.5, 3, "paint #35544a");
k.post("metal #c9ced2", 50, 17, [[0.14, -0.2], [0.08, 14]], 8); k.post("gold #e0ab3a", 50, 17, [[0.14, 14], [0.02, 14.35]], 8);
// Lilacs along the top of the west lawn, and small red maples.
for (let i = 0; i < 38; i++) { const y = -52 + i * 2.85 + roll(i), x = -84 - 3 * roll(i * 3); k.bush(x, y, 1.3, 1.6 + roll(i * 5), "paint #4f7a3c"); for (let j = 0; j < 5; j++) k.bush(x + (roll(i * 7 + j) - 0.5) * 1.8, y + (roll(i * 11 + j) - 0.5) * 1.8, 0.42, 0.55, ["paint #a98ac4", "paint #c3a6d6", "paint #9273b0"][i % 3], { z: k.ground(x, y) + 1.2 + 0.8 * roll(i + j), sides: 6, rings: 2 }); }
for (const [x, y] of [[-40, -20], [-42, 18], [34, -20], [34, 20]]) k.small(x, y, 3.6, 1.4);

// ---- The fence: white iron, tall round arches over thin pickets, with gates where the walks and drives go through ----
const gates = [...plan.gates, [80.4, -0.5]];
const open = (x, y) => gates.some(([a, b]) => hypot(x - a, y - b) < 3.6);
function fence(line) {
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue; const n = max(1, Math.round(L / 2.4)), at = (t) => [a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L];
    for (let j = 0; j < n; j++) {
      const t0 = (L * j) / n, w = L / n; if (open(...at(t0 + w / 2))) continue;
      const P = (t, h) => k.on(...at(t0 + t), h);
      for (const t of [0, w]) k.bar(WHITE, P(t, -0.1), P(t, 2.0), 0.09);
      for (let p = 1; p < 7; p++) k.bar(WHITE, P((w * p) / 7, 0.1), P((w * p) / 7, p === 3 || p === 4 ? 1.95 : 1.72), 0.035);
      for (const h of [0.22, 1.42]) k.bar(WHITE, P(0, h), P(w, h), 0.05);
      for (const [from, to, rise, base] of [[0, w / 2, 0.34, 1.72], [w / 2, w, 0.34, 1.72], [w * 0.22, w * 0.78, 0.5, 1.9]]) for (let q = 0; q < 8; q++) { const f = (v) => P(from + ((to - from) * (1 - cos((v / 8) * PI))) / 2, base + rise * sin((v / 8) * PI)); k.bar(WHITE, f(q), f(q + 1), 0.055); }
    }
  }
}
for (const f of [...plan.fences, [[-132.7, -86.2], [-128.6, 92.9]]]) fence(f);
for (const [x, y] of gates) for (const s of [-3.7, 3.7]) { const side = Math.abs(x) > 70; const [a, b] = side ? [x, y + s] : [x + s, y]; k.post(WHITE, a, b, [[0.16, -0.1], [0.14, 2.5], [0.2, 2.6], [0.03, 2.95]], 8); }

// ---- Lamps, benches, steps ----
for (const [x, y] of [[30, -11], [30, 11], [44, -5.6], [44, 5.6], [52, -9], [52, 9], [66, -9], [66, 9], [74, -6], [74, 6], [35, 24], [35, 46], [-30, -23], [-8, -23], [16, -23], [-42, 66], [10, 79], [52, -23], [66, 17]]) k.lamp(x, y, { tall: 3.8, iron: BLACK });
for (const [x, y, t] of [[50, -5.4, 0], [68, -5.4, 0], [50, 5.4, 180], [68, 5.4, 180], [-31, -9, 270], [-31, 9, 270]]) k.bench(x, y, t);
for (const s of plan.steps) if (s.length > 1) k.stairs(s[0], s.at(-1), 3, { m: CAP, rail: BLACK });
k.save(out);
