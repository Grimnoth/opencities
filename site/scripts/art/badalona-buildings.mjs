// Four landmarks of Badalona as sections: the monastery of Sant Jeroni de la Murtra, the Anís del Mono factory, the Museu de Badalona and the Palau Olímpic.
// Their sizes and heights come from the laser scan of the ICGC, read along each building's own axes, and their outlines from OpenStreetMap. The museum's front and the Palau Olímpic are recent designs, so they stay a few plain shapes.
// Writes places/es/badalona/buildings/<map id>.json. Run with: node site/scripts/art/badalona-buildings.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { ICGC } from "../../../packages/opencities/src/builder/catalonia.mjs";
import { EMPTY } from "../../../packages/opencities/src/builder/scotland.mjs";
import { scan } from "../../../packages/opencities/src/builder/cities/es-badalona.mjs";

const folder = "places/es/badalona", { center, reach } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), KX = METERS * Math.cos((center[0] * Math.PI) / 180);
const far = (reach * 1.05) / METERS, wide = (reach * 1.05) / KX, grid = await scan.once([center[0] - far, center[1] - wide, center[0] + far, center[1] + wide], console.log);
const round = (v, k = 10) => Math.round(v * k) / k, CHECKED = "2026-12-28";

/** A building's own axes: `a` runs `turn` degrees north of east from `home`, and `b` to the left of it, in meters. */
function axes(home, turn) {
  const co = Math.cos((turn * Math.PI) / 180), si = Math.sin((turn * Math.PI) / 180), flat = ([a, b]) => [a * co - b * si, a * si + b * co];
  const spot = (q) => { const [x, y] = flat(q); return [round(home[0] + y / METERS, 1e7), round(home[1] + x / KX, 1e7)]; };
  const read = (kind, q) => { const [x, y] = flat(q), c = Math.floor((home[1] - center[1]) * KX + x + grid.half), r = Math.floor(grid.half - (home[0] - center[0]) * METERS - y), v = grid[kind][r * grid.n + c]; return v === EMPTY ? null : v / 10; };
  /** The compass direction of `a` turned left by some degrees. */
  const toward = (left) => round((((90 - turn - left) % 360) + 360) % 360);
  return { spot, read, toward };
}
const box = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
const save = (id, name, sections, height, notes, sources) => {
  mkdirSync(join(folder, "buildings"), { recursive: true });
  writeFileSync(join(folder, "buildings", `${id}.json`), `${JSON.stringify({ id, name, by: "xaviviro", facts: { height: { value: height, source: ICGC.url, checked: CHECKED } }, shapeSources: [ICGC.url, ...sources], notes, sections }, null, 1)}\n`);
  console.log(`${name}: ${sections.length} sections, ${height} m`);
};
/** The average ground under some outlines, which sections count their heights from. */
const under = ({ read }, boxes) => { const seen = []; for (const [a0, a1, b0, b1] of boxes) for (let a = a0; a <= a1; a += 1) for (let b = b0; b <= b1; b += 1) { const v = read("ground", [a, b]); if (v !== null) seen.push(v); } return seen.reduce((s, v) => s + v, 0) / seen.length; };

// The monastery: four wings around a cloister, with the galleries of the cloister leaning on them, the prior's tower at the southwest corner and the bell tower. Heights are meters above the sea.
{
  const at = axes([41.46993, 2.22073], 29.7), { spot, toward } = at, low = under(at, [[-28, 36, -28, 26]]), STUCCO = "#cdb48c", STONE = "#a99879", TILE = "#a58767", top = (h) => round(h - low), out = [];
  const add = (b, h, more) => out.push({ outline: box(...b).map(spot), top: top(h), wall: STUCCO, roofColor: TILE, windows: "separate", ...more });
  const gable = (b, eaves, ridge, more) => add(b, ridge, { roof: "gable", roofHeight: round(ridge - eaves), ...more }), lean = (b, high, less, left, more) => add(b, high, { roof: "slope", roofHeight: round(high - less), slopeToward: toward(left), windows: "none", ...more });
  gable([-28, -18, -20, 26], 150.7, 152.5); gable([-18, 9, 16.5, 26], 150.8, 152.8); gable([9, 36, 15, 26], 148.2, 150.6);
  gable([-18, 5, -19, -9.5], 150.7, 152.3); add([5, 8, -19, -9], 154.4);
  // The galleries.
  lean([-18, -13, -7, 14], 149.4, 147.6, 0); lean([-18, 9, 13.5, 16.5], 148.6, 147.6, -90); lean([-18, 8, -9.5, -6], 148.6, 147.6, 90); add([9, 17, 12, 15], 145.2);
  // The higher roof beside the bell tower, and the lower one behind it.
  lean([8, 28, -25, -17.5], 156.4, 153.2, -90, { windows: "separate" }); lean([8, 28, -17.5, -12], 153.8, 153, 90, { windows: "separate" });
  add([7.5, 11.5, -15, -10], 163.2, { wall: STONE, windows: "none", roof: "pointed", roofHeight: 0.8 });
  // The prior's tower has a low wall around its flat roof, and a row of arches under it.
  const [a0, a1, b0, b1] = [-29, -20, -30, -21];
  add([a0, a1, b0, b1], 159, { wall: STONE }); add([a0 - 0.2, a1 + 0.2, b0 - 0.2, b1 + 0.2], 156.3, { base: top(156), wall: "#8e8068", windows: "none" });
  for (const b of [[a0, a1, b0, b0 + 0.4], [a0, a1, b1 - 0.4, b1], [a0, a0 + 0.4, b0, b1], [a1 - 0.4, a1, b0, b1]]) add(b, 160.2, { base: top(159), wall: "#b07a5c", roofColor: "#b07a5c", windows: "none" });
  save("w127993417", "Monestir de Sant Jeroni de la Murtra", out, top(163.2), "Every wing, both towers and the galleries are measured in the laser scan. The height is that of the bell tower. Colors, windows and the wall on top of the prior's tower are estimated from openly licensed photos.", ["https://commons.wikimedia.org/wiki/Category:Monestir_de_Sant_Jeroni_de_la_Murtra"]);
}

// The factory: gabled halls beside the railway, and three long sheds with roofs that lean toward the sea.
{
  const at = axes([41.44237, 2.24648], 57.9), { spot, toward } = at, low = under(at, [[-32, 44, -30, 34]]), BRICK = "#b87a5e", CREAM = "#dcc9a6", TILE = "#ad7358", GRAY = "#a39d95", top = (h) => round(h - low), out = [];
  const add = (ring, h, more) => out.push({ outline: ring.map(spot), top: top(h), wall: BRICK, roofColor: TILE, windows: "separate", ...more });
  const gable = (ring, eaves, ridge, more) => add(ring, ridge, { roof: "gable", roofHeight: round(ridge - eaves), ...more }), shed = (ring, high, less) => add(ring, high, { roof: "slope", roofHeight: round(high - less), slopeToward: toward(-90), wall: CREAM, roofColor: GRAY });
  shed(box(-18, 38, -29.5, -18), 15, 11.8); shed(box(9, 42, -17.8, -8), 15, 12); shed(box(11, 46, -8, 3.5), 15, 12);
  gable(box(-25.5, -15.5, 24, 36.5), 15, 18); gable(box(-15.5, -5.5, 24, 36.5), 15, 18); gable(box(-18, -9, 16.5, 24), 15, 17.5, { ridge: "short" });
  gable(box(-12, 2, -1, 16.5), 14.8, 19.2); add(box(-18, -12, 4.5, 16.5), 14.2); add(box(2, 5, 7, 16), 13.6);
  gable([[3, 7], [15, 7], [20, 34.5], [9.5, 35]], 9.8, 12); gable([[15, 7], [22, 7], [30, 34], [20, 34.5]], 9.6, 11.4);
  gable(box(-0.5, 9, -17, 6.5), 12, 14); gable(box(-31, -22.5, -6.5, 7), 12.6, 14); add(box(-22.5, -13, -7, 5), 10.8); add(box(-17, -0.5, -18, -10), 12.6);
  gable(box(-31, -18, -29.5, -17.8), 12, 15.4, { ridge: "short" });
  save("r12359909", "Fàbrica d'Anís del Mono", out, top(19.2), "Every hall and its roof is measured in the laser scan, and the colors of the roofs come from its photo. The colors of the walls and the windows are estimates.", ["https://www.openstreetmap.org/relation/12359909"]);
}

// The museum: a round front of pale stone over a glass ground floor, with a glass top floor set back under the edge of the roof.
{
  const at = axes([41.4521724, 2.2477176], 43.5), { spot } = at, low = under(at, [[-12, 5, -5, 9]]), STONE = "#d9d4c8", GLASS = "#5f7078", top = (h) => round(h - low), out = [];
  const wall = [[6.9, 8.8], [7, 6.8], [6.6, 3], [5.8, -0.4], [3.5, -3.6], [1.2, -6.5], [-3.2, -8.8], [-9.1, -10.1], [-12.9, -10.3], [-12.9, 10.4], [7, 10.7]], inset = (k) => wall.map(([a, b]) => [-12.9 + (a + 12.9) * k, 10.4 + (b - 10.4) * k]);
  const add = (ring, h, more) => out.push({ outline: ring.map(spot), top: top(h), wall: STONE, roofColor: "#b9b2a5", windows: "none", ...more });
  add(inset(0.97), 15.6, { wall: GLASS, windows: "glass" }); add(wall, 34.6, { base: top(15.6), windows: "separate" });
  add(inset(0.96), 38, { base: top(34.6), wall: GLASS, windows: "glass" }); add(wall, 39, { base: top(38) });
  // The metal canopy over the corner, and what stands on the roof.
  add([[6.4, 1.8], [-4.4, -9.2], [-4.4, -11.4], [9.3, -11.4]], 16.8, { base: top(15.6), wall: "#8b8579", roofColor: "#8b8579" });
  add(box(-12, -8.6, 2.6, 10), 41.3, { base: top(39) }); add(box(-8.6, -4, 2.6, 10), 43.9, { base: top(39) });
  save("w615390879", "Museu de Badalona", out, top(43.9), "The round front, the canopy and the blocks on the roof are measured in the laser scan, and the height is that of the tallest block. Plain shapes, because the front is a recent design. Colors, windows and the two glass floors are estimated from openly licensed photos.", ["https://commons.wikimedia.org/wiki/File:Badalona_-_Edifici_del_Museu_de_Badalona_(Dalt_de_la_Vila).jpg", "https://www.openstreetmap.org/way/615390879"]);
}

// The sports hall: an oval drum under a saw-toothed roof.
{
  const home = [41.44249, 2.23207], at = axes(home, 0), { spot, read } = at, low = under(at, [[-70, 60, -52, 52]]), top = (h) => round(h - low), out = [];
  const drum = [[-29, 54], [-14, 54], [1, 51], [9, 49], [21, 42], [33, 33], [43, 22], [64, -8], [72, -20], [59, -17], [48, -42], [58, -50], [44, -51], [20, -53], [0, -55], [-14, -54], [-29, -49], [-42, -42], [-53, -33], [-62, -24], [-67, -15], [-71, -3], [-72, 9], [-70, 20], [-63, 33], [-53, 45], [-44, 50]];
  const inset = (k) => drum.map(([x, y]) => [-8 + (x + 8) * k, (y + 1) * k - 1]), add = (ring, h, more) => out.push({ outline: ring.map(spot), top: top(h), windows: "none", ...more });
  const rim = 23.5;
  add(inset(0.95), rim - 4, { wall: "#c3beb2" }); add(inset(0.93), rim - 1.3, { base: top(rim - 4), wall: "#4d5a64", windows: "glass" }); add(inset(1), rim, { base: top(rim - 1.3), wall: "#e2d9bb", roofColor: "#ded8c4" });
  // The edge of the high roof, seen from its middle, and the line that each tooth drops along.
  const mid = [-10, 1], oval = Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * 2 * Math.PI; let d = 70; for (; d > 5; d -= 0.5) { const v = read("roof", [mid[0] + d * Math.cos(t), mid[1] + d * Math.sin(t)]); if (v !== null && v > rim + 4) break; } return [mid[0] + d * Math.cos(t), mid[1] + d * Math.sin(t)]; });
  // The direction across the teeth is the one in which spots 1 m wide differ least in height.
  const spots = []; for (let x = -70; x < 55; x++) for (let y = -52; y < 52; y++) { const v = read("roof", [x, y]); if (v !== null && v > rim + 4) spots.push([x, y, v]); }
  const rows = (deg) => { const n = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)], by = new Map(); for (const [x, y, v] of spots) { const k = Math.round(x * n[0] + y * n[1]); (by.get(k) ?? by.set(k, []).get(k)).push(v); } return { n, by }; };
  const spread = (deg) => { let s = 0; for (const l of rows(deg).by.values()) { const m = l.reduce((a, b) => a + b, 0) / l.length; for (const v of l) s += (v - m) ** 2; } return s; };
  let turn = 0; for (let d = -60; d <= 60; d++) if (spread(d) < spread(turn)) turn = d;
  const { n, by } = rows(turn), keys = [...by.keys()].sort((a, b) => a - b), mean = (k) => by.get(k).reduce((a, b) => a + b, 0) / by.get(k).length;
  const cuts = [keys[0] - 1]; for (const k of keys.slice(1)) if (by.has(k - 1) && by.get(k).length > 6 && Math.abs(mean(k) - mean(k - 1)) > 0.9 && k - cuts.at(-1) > 5) cuts.push(k - 0.5);
  cuts.push(keys.at(-1) + 1);
  const cut = (ring, side) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], s = side(p), t = side(q), hit = [p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]; return s >= 0 ? (t < 0 ? [p, hit] : [p]) : t >= 0 ? [hit] : []; });
  const middle = keys.filter((k) => by.get(k).length > 30).map(mean), high = round(Math.max(...middle)), less = round(Math.min(...middle)), falls = keys.filter((k) => by.has(k + 1) && mean(k + 1) < mean(k)).length > keys.length / 2;
  console.log(`Teeth turn ${turn}°, cuts at ${cuts.map((c) => round(c)).join(", ")}, from ${less} to ${high} m above the sea, ${falls ? "falling" : "rising"} along it`);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const on = ([x, y]) => x * n[0] + y * n[1], ring = cut(cut(oval, (p) => on(p) - cuts[i]), (p) => cuts[i + 1] - on(p));
    if (ring.length > 2) add(ring, high, { base: top(rim), roof: "slope", roofHeight: round(high - less), slopeToward: at.toward(falls ? turn : turn + 180), wall: "#d9d4c0", roofColor: "#e4e1d5" });
  }
  save("w236210974", "Palau Municipal d'Esports de Badalona", out, top(high), "Plain shapes, because the design is recent. The rim, the high roof and its teeth are measured in the laser scan. Colors and the dark band under the rim are estimated from openly licensed photos.", ["https://commons.wikimedia.org/wiki/Category:Pavell%C3%B3_Ol%C3%ADmpic_de_Badalona"]);
}
