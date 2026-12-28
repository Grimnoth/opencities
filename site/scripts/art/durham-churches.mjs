// The churches in the middle of Durham, the Town Hall and Crook Hall, drawn for the map of Durham.
// Usage, from the main folder: node site/scripts/art/durham-churches.mjs places/gb/durham [nicholas|hall|godric|margaret|oswald|...]
// Roofs, towers and heights are measured from the Environment Agency's 1 m laser scans of December 2017 and 2021. Fronts are read from open photos on Geograph by Raymond Knapman, JThomas,
// Des Blenkinsopp, wfmillar, David Robinson, John Sutton, David Dixon and Humphrey Bolton. The five churches without a photo have plain, estimated windows.
import { readFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { BLACK, DOOR, East, GLASS, LEAD, North, SLATE, South, TRIM, West, put, sides, stonework } from "./durham-kit.mjs";
import { ngon, square } from "./gothic.mjs";

const place = process.argv[2] ?? "places/gb/durham", { hills } = JSON.parse(readFileSync(`${place}/scene.json`, "utf8")), { center } = JSON.parse(readFileSync(`${place}/place.json`, "utf8"));
const p = project(center), up = groundFrom(hills), { abs, max, min, round, sin, cos, PI } = Math;
/** How high the map's ground is at a spot, in meters above the sea. */
const ground = ([lat, lon]) => up(p.to({ lat, lon })) + hills.low;
const NICHOLAS = "ashlar #ab946e", HONEY = "ashlar #a4885c", PINK = "ashlar #a4836a", DULL = "ashlar #97825f";

/** What the churches share. Every church has its own axes: `x` runs along its church and `y` to the left of that. Heights are meters above the sea. */
function church(stone) {
  const k = stonework(), { s } = k;
  Object.assign(k, {
    /** A pointed or round-headed window on a wall's face, with a frame and bars. */
    light(f, u, w, y0, y1, { lights = 1, round: arch = false, glass = GLASS, rise = arch ? w / 2 : min(w * 0.85, (y1 - y0) * 0.6), frame = 0.2 } = {}) {
      k.face(TRIM, f, k.arched(u, w + frame * 2, y0 - frame, y1 + frame * 1.3, rise + frame, 8), 0.05); k.face(glass, f, k.arched(u, w, y0, y1, rise, 8), 0.07); k.block(TRIM, f, u - w / 2 - frame - 0.05, u + w / 2 + frame + 0.05, y0 - frame - 0.12, y0 - frame + 0.03, 0, 0.18);
      for (let i = 1; i < lights; i++) { const e = u - w / 2 + (w * i) / lights, high = y1 - rise * (0.25 + 1.1 * abs(i / lights - 0.5)); k.block(TRIM, f, e - 0.06, e + 0.06, y0, high, 0.05, 0.13); }
      if (lights > 2) { k.ring(f, u, y1 - rise * 0.62, w * 0.12, w * 0.19, 0.13); for (const e of [-1, 1]) k.ring(f, u + e * w * 0.22, y1 - rise * 1.02, w * 0.1, w * 0.15, 0.13); }
    },
    /** A hall under a pitched roof. `lane` holds the windows of its long sides: [how many, width, sill, head, lights, round]. `ends` holds one big window for each gable. */
    hall({ a: [a0, a1], c = 0, half, axis = "x", foot, eave, ridge, roof = SLATE, lane, sidesOf = [1, 1], ends = [], posts = 0, cope = true, over = 0.25 }) {
      const [f0, f1, e0, e1] = axis === "x" ? [South(c - half), North(c + half), West(a0), East(a1)] : [East(c + half), West(c - half), South(a0), North(a1)], flip = [1, -1], mid = (a0 + a1) / 2, L = (a1 - a0) / 2;
      for (const [i, f] of [f0, f1].entries()) {
        const t = flip[i], at = (q) => t * q; k.wall(stone, f, min(at(a0), at(a1)), max(at(a0), at(a1)), foot, eave, 0, []); if (sidesOf[i] !== null) k.string(f, min(at(a0), at(a1)), max(at(a0), at(a1)), eave - 0.12, 0.14, 0.22);
        if (!sidesOf[i] || !lane) continue; const [n, w, y0, y1, lights, arch] = lane, step = (2 * L) / n;
        for (let j = 0; j < n; j++) k.light(f, at(a0 + step * (j + 0.5)), w, y0, y1, { lights, round: arch }); if (posts) for (let j = 0; j <= n; j++) k.buttress(stone, TRIM, f, at(a0 + min(max(step * j, 0.45), 2 * L - 0.45)), 0.75, foot, [[posts, 0.75]]);
      }
      for (const [i, f] of [e0, e1].entries()) {
        const q = axis === "x" ? (i ? c : -c) : i ? -c : c, tall = ridge - eave; k.wall(stone, f, q - half, q + half, foot, eave, 0, []); if (ends[i]) k.light(f, q, ...ends[i].slice(0, 3), { lights: ends[i][3], round: ends[i][4] });
        // A stone edge along each gable, with a small cross
        if (cope) { for (const e of [-1, 1]) k.gable(TRIM, f, e < 0 ? [[q - half - 0.2, eave - 0.1], [q - half + 0.35, eave - 0.1], [q, ridge + 0.05], [q, ridge + 0.5]] : [[q + half + 0.2, eave - 0.1], [q, ridge + 0.5], [q, ridge + 0.05], [q + half - 0.35, eave - 0.1]], -0.35, 0.12); k.bar(TRIM, f.at(q, ridge + 0.4, -0.1), f.at(q, ridge + 1.5, -0.1), 0.16); k.bar(TRIM, f.at(q - 0.35, ridge + 1.1, -0.1), f.at(q + 0.35, ridge + 1.1, -0.1), 0.14); }
      }
      k.roof(roof, stone, axis, a0, a1, c, half, eave, ridge, { over });
    },
    /** An aisle that leans on the hall, from its low outer edge [spot, height] to its high inner one. */
    aisle({ a: [a0, a1], low: [y0, h0], high: [y1, h1], foot, lane, posts = 0, roof = SLATE, flat = false }) {
      const south = y0 < y1, f = south ? South(y0) : North(y0), t = south ? 1 : -1, at = (q) => t * q, L = (a1 - a0) / 2; k.wall(stone, f, min(at(a0), at(a1)), max(at(a0), at(a1)), foot, h0, 0, []); k.string(f, min(at(a0), at(a1)), max(at(a0), at(a1)), h0 - 0.1, 0.14, 0.22);
      if (lane) { const [n, w, b, h, lights, arch] = lane, step = (2 * L) / n; for (let j = 0; j < n; j++) k.light(f, at(a0 + step * (j + 0.5)), w, b, h, { lights, round: arch }); if (posts) for (let j = 0; j <= n; j++) k.buttress(stone, TRIM, f, at(a0 + min(max(step * j, 0.45), 2 * L - 0.45)), 0.75, foot, [[posts, 0.75]]); }
      for (const [x, e] of [[a0, West(a0)], [a1, East(a1)]]) { const u = (y) => (x === a0 ? -y : y), q = [[u(y0), foot], [u(y1), foot], [u(y1), h1], [u(y0), h0]]; if (q[0][0] > q[1][0]) q.reverse(); k.gable(stone, e, q, -0.1, 0); }
      if (flat) k.battlement(stone, f, min(at(a0), at(a1)), max(at(a0), at(a1)), h0, { low: 0.5, high: 0.01, wide: 0.1, pitch: 9, thick: 0.35 });
      k.lean(roof, "x", a0, a1, [y0 + (flat ? 0.3 : -0.25) * t, h0 - (flat ? 0 : 0.1)], [y1, h1]);
    },
    /** A square tower. `belfry` is [how many, width, sill, head, lights], `rows` are ledges, and `stairs` puts a turret on one corner. */
    tower({ c: [x, y], half, foot, top, belfry, rows = [], windows = [], teeth = true, spikes = 0, posts = 0, clock }) {
      const plan = square([x, y], half);
      for (const [i, f] of sides(plan).entries()) {
        k.wall(stone, f, -half, half, foot, top, 0, []); for (const h of [...rows, top - 0.1]) k.string(f, -half, half, h, 0.16, 0.26);
        if (belfry) { const [n, w, y0, y1, lights = 2, arch] = belfry; for (let j = 0; j < n; j++) { const u = (j - (n - 1) / 2) * (w + 0.55); k.light(f, u, w, y0, y1, { lights, glass: BLACK, round: arch }); for (let q = y0 + 0.3; q < y1 - w * 0.6; q += 0.42) k.block("slate #5b5850", f, u - w / 2, u + w / 2, q, q + 0.12, 0.05, 0.11); } }
        for (const [w, y0, y1, lights, only] of windows) if (!only || only.includes(i)) k.light(f, 0, w, y0, y1, { lights });
        if (clock) { k.hoop(TRIM, f, [0, clock], [[0.95, 0], [0.95, 0.16], [0.78, 0.16], [0.76, 0.05]], 20); k.hoop(BLACK, f, [0, clock], [[0.77, 0.08], [0.62, 0.09]], 20); k.gable(TRIM, f, [[-1, clock + 0.9], [1, clock + 0.9], [0, clock + 2.3]], 0, 0.14); }
        if (posts) for (const e of [-1, 1]) k.buttress(stone, TRIM, f, e * (half - 0.45), 0.9, foot, [[foot + (posts - foot) * 0.45, 1.1], [foot + (posts - foot) * 0.75, 0.8], [posts, 0.45]]);
        if (teeth) k.battlement(stone, f, -half, half, top, { low: 0.55, high: 0.6, wide: 0.85, pitch: 1.5, thick: 0.35 });
      }
      k.lid(LEAD, plan, top + 0.15); if (spikes) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.pinnacle(TRIM, [x + i * (half - 0.25), y + j * (half - 0.25)], 0.34, top, spikes);
    },
    /** A slim spire with eight sides and a cross or a vane. */
    spire([x, y], r, from, tip, m = stone) { k.lathe(m, [x, y], 8, [[r, from], [0.12, tip - 0.6]]); k.turned(TRIM, x, y, [[0.12, tip - 0.9], [0.3, tip - 0.6], [0.08, tip - 0.3]], 8); s.bar("metal #6c6a5f", [x, tip - 0.4, -y], [x, tip + 1.2, -y], 0.08); },
    /** The many-sided end of a choir, with its roof. */
    apse({ x, c, half, long, foot, eave, ridge, w = 1.1, y0, y1 }) {
      const plan = [[x, c - half], [x + long * 0.55, c - half * 0.92], [x + long, c - half * 0.4], [x + long, c + half * 0.4], [x + long * 0.55, c + half * 0.92], [x, c + half]], list = sides(plan).slice(0, 5), P = ([a, b], h) => [a, h, -b];
      for (const [i, f] of list.entries()) { const L = f.long / 2; k.wall(stone, f, -L, L, foot, eave, 0, []); k.string(f, -L, L, eave - 0.1); if (L > w * 0.8) k.light(f, 0, w, y0, y1, { lights: 1 }); s.tri(SLATE, P(plan[i], eave), P(plan[i + 1], eave), [x, ridge, -c]); }
    },
  });
  return k;
}

const CHURCHES = {
  /** St Nicholas, on the north side of the Market Place: a tall stone spire at its southwest corner, steep slate roofs, and a row of small windows over the aisle. */
  nicholas() {
    const k = church(NICHOLAS), foot = 38;
    k.hall({ a: [-17.3, 13.3], c: -2.2, half: 5.4, foot, eave: 54.4, ridge: 61.7, ends: [[4.6, 46.5, 57.6, 5], [4.6, 47, 57.8, 5]] });
    for (let i = 0; i < 6; i++) for (const f of [South(-7.6)]) if (i !== 0) k.light(f, -8.3 + i * 3.6 + 2, 1.5, 52.95, 54, { lights: 1, rise: 0.8 });
    k.aisle({ a: [-3.3, 13], low: [-12.3, 50.2], high: [-7.6, 52.7], foot, lane: [4, 2.3, 47.2, 49.75, 3], posts: 49.6 }); k.aisle({ a: [-17, 13], low: [7.2, 50], high: [3.2, 53.3], foot, lane: [6, 1.7, 46.6, 49.2, 2], posts: 49.3 });
    k.hall({ a: [-3, 14], c: 8.4, half: 3.6, foot, eave: 52, ridge: 55.3, lane: [4, 1.6, 47, 50.6, 2], sidesOf: [0, 1], ends: [null, [2.4, 47, 52.4, 3]] });
    k.gable(NICHOLAS, East(4.3), [[-7.9, 54.2], [3.5, 54.2], [-2.2, 62.3]], -0.5, 0); // The wall between the nave and the choir shows over the roof.
    const c = [-6.9, -9.7]; k.tower({ c, half: 3.05, foot, top: 68.7, belfry: [2, 1.45, 62.6, 66.6, 2], rows: [53.4, 57.2, 61.6], windows: [[1.1, 54.4, 56.5, 1, [0]], [2.2, 47, 52, 3, [1, 3]]], posts: 63, clock: 59.3, teeth: false });
    for (const f of sides(square(c, 3.05))) { k.solid(NICHOLAS, f, -3.05, 3.05, 68.7, 69.6, -0.35, 0.08); for (let u = -2.7; u < 2.8; u += 0.45) k.block(TRIM, f, u - 0.1, u + 0.1, 68.15, 68.45, 0, 0.2); k.gable(NICHOLAS, f, [[-0.85, 69], [0.85, 69], [0.85, 71.6], [0, 73.6], [-0.85, 71.6]], -1.6, -0.42); k.light({ at: (u, y, d) => f.at(u, y, d - 0.42) }, 0, 0.75, 69.9, 71.7, { lights: 2, glass: BLACK }); }
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [c[0] + i * 2.65, c[1] + j * 2.65]; k.square(NICHOLAS, ...q, [[0.42, 68], [0.42, 71.4], [0.5, 71.5], [0.1, 72.2]]); }
    k.spire(c, 2.45, 68.9, 87.4);
    k.block(DOOR, West(-17.4), 0.9, 3.5, 44, 47.4, 0, 0.05);
    return [k, "st-nicholas-church", "St Nicholas' Church", "w130549622", [], [54.777426, -1.575331], -20.12, "The Market Place side follows an open photo, and the spire's tip is the highest point of the scan of 2021."];
  },
  /** The Town Hall's stone front on the Market Place, its great hall behind, and the flat roofs of the Market Hall. */
  hall() {
    const k = church(HONEY), foot = 37, f = East(9), E = 56, R = 61.1, win = (u, w, a, b, lights, rows = 2) => { k.pane(GLASS, f, u - w / 2, u + w / 2, a, b, 0.05); for (let i = 0; i <= lights; i++) k.block(TRIM, f, u - w / 2 + (w * i) / lights - 0.07, u - w / 2 + (w * i) / lights + 0.07, a, b, 0, 0.13); for (let i = 0; i <= rows; i++) { const y = a + ((b - a) * i) / rows; k.block(TRIM, f, u - w / 2 - 0.07, u + w / 2 + 0.07, y - 0.07, y + 0.07, 0, 0.13); } k.block(TRIM, f, u - w / 2 - 0.25, u + w / 2 + 0.25, b + 0.12, b + 0.3, 0, 0.22); };
    k.hall({ a: [-17.4, 9.2], c: 4.9, half: 4.1, axis: "y", foot, eave: E, ridge: R, cope: false, over: 0.35, sidesOf: [null, 1] });
    /** A gable that stands on the front, with its own small roof running back. */
    const front = (u, w, base, tip, back) => { k.gable(HONEY, f, [[u - w / 2, base], [u + w / 2, base], [u, tip]], -0.4, 0.06); for (const e of [-1, 1]) k.gable(TRIM, f, e < 0 ? [[u - w / 2 - 0.2, base], [u - w / 2 + 0.15, base], [u, tip + 0.02], [u, tip + 0.4]] : [[u + w / 2 + 0.2, base], [u, tip + 0.4], [u, tip + 0.02], [u + w / 2 - 0.15, base]], -0.45, 0.16); k.s.box(TRIM, 9 - 0.15, -u, 0.45, 0.45, tip + 0.1, tip + 1); k.roof(SLATE, HONEY, "x", 9 - back, 9 - 0.3, u, w / 2, base, tip, { over: 0, ends: [0, 0] }); };
    // The big bay with its tall windows, balcony and round window
    front(-12.6, 6.4, E, 61.9, 4.6); k.hoop(TRIM, f, [-12.6, 58.4], [[1.15, 0.04], [1.15, 0.24], [0.9, 0.24], [0.88, 0.1]], 20); k.ring(f, -12.6, 58.4, 0, 0.9, 0.1); for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; k.ring(f, -12.6 + 0.52 * cos(a), 58.4 + 0.52 * sin(a), 0.2, 0.27, 0.16); }
    win(-12.6, 2.7, 49.9, 55.2, 4, 3); for (const e of [-1, 1]) win(-12.6 + e * 3.1, 1.3, 50, 54.6, 2, 3); k.battlement(HONEY, f, -17.2, -7.8, E, { low: 0.2, high: 0.5, wide: 0.7, pitch: 1.2, thick: 0.3 });
    for (const u of [-16.9, -8.2]) k.buttress(HONEY, TRIM, f, u, 0.9, foot, [[49.2, 1.5], [54, 0.9]]); k.block(TRIM, f, -15.8, -9.4, 49.3, 49.6, 0, 1.1); for (let u = -15.6; u <= -9.5; u += 0.85) k.block(TRIM, f, u - 0.12, u + 0.12, 48.7, 49.3, 0, 0.7);
    for (let u = -15.7; u <= -9.4; u += 0.35) k.block(BLACK, f, u - 0.02, u + 0.02, 49.6, 50.5, 1.02, 1.06); for (const y of [49.7, 50.45]) k.block(BLACK, f, -15.75, -9.45, y, y + 0.06, 1, 1.07);
    k.block(DOOR, f, -13.6, -11.6, 46, 48.4, 0, 0.06); for (const u of [-15.2, -10]) win(u, 1.1, 46.6, 48.3, 2, 1);
    // The longer, lower part: three small gables, and two rows of windows
    front(-5.2, 2.6, E, 59.4, 3.4); front(2.4, 2.8, E, 59.4, 3.4); front(6.5, 2.8, E, 59.2, 3.4); for (const u of [-5.2, 2.4, 6.5]) win(u, 1.3, 54.3, 56.9, 3, 2);
    for (const u of [-3.4, -1.2, 0.2]) win(u, 0.9, 51.2, 53, 2, 1); for (const u of [2.4, 6.5]) win(u, 1.7, 50.3, 53, 3, 2); for (const [u, w] of [[-6.3, 1.4], [0.4, 1.8], [5.4, 2], [8, 1]]) k.block(u < -6 ? DOOR : BLACK, f, u - w / 2, u + w / 2, 46, 48.6, 0, 0.06); k.string(f, -7.8, 9.2, 49.5, 0.15, 0.25);
    for (const [x, y, w, top] of [[6.6, -8.4, 1.5, 65], [6.2, -2.6, 1.1, 63.6], [5.4, 8.4, 0.9, 63.2]]) { k.s.box(HONEY, x, -y, w * 0.75, w, 56, top); k.s.box(TRIM, x, -y, w * 0.75 + 0.3, w + 0.3, top, top + 0.3); }
    // The great hall behind, with a slim lead spire on its ridge
    k.hall({ a: [-32, -8.4], c: -2.4, half: 6.3, foot, eave: 55.4, ridge: 62.8, lane: [5, 1.7, 52.2, 54.8, 3], ends: [[4.4, 52.5, 59.5, 5], null] }); k.hall({ a: [-8.5, 1.5], c: -1.4, half: 3.4, foot, eave: 56.5, ridge: 58.6, cope: false });
    { const c = [-12, -2.4]; k.lathe("lead #5d5f5f", c, 8, [[0.75, 62], [0.75, 64.4], [0.95, 64.5], [0.6, 65], [0.55, 66.6], [0.75, 66.7], [0.42, 67.2], [0.03, 71]]); }
    // The Market Hall's flat roofs, and its way in beside the Town Hall
    const deck = (plan, top) => { for (const g of sides(plan)) { k.wall(HONEY, g, -g.long / 2, g.long / 2, 34, top, 0, []); k.string(g, -g.long / 2, g.long / 2, top - 0.2); } k.lid("slate #7d7b76", plan, top - 0.05); };
    deck([[-41.4, -38.6], [-6.5, -36.2], [-6.5, -9], [0.9, -9], [0.9, 14], [-23.6, 13.6], [-33.6, 13.2], [-37.5, 10.6]], 51.4); deck([[-13.5, 5.4], [-1.5, 5.4], [-1.5, 11], [-13.5, 11]], 53.6); deck([[-9.8, -16.4], [1, -16.4], [1, -9.6], [-9.8, -9.6]], 54.2);
    k.hall({ a: [-22, -17.5], c: 1.2, half: 7.4, axis: "y", foot, eave: 57.6, ridge: 62, cope: false, over: 0.2 }); { const g = East(8.6), at = (u, y, d) => g.at(u, y, d); k.gable(HONEY, { at }, [[-21, 57.6], [-18.6, 57.6], [-18.6, 60], [-19.8, 62.2], [-21, 60]], -0.4, 0.05); k.light({ at }, -19.8, 1.9, 46, 49.2, { glass: BLACK, rise: 1.2 }); for (const [a, b] of [[51, 53.4], [54.6, 56.8], [58.6, 60.4]]) { k.pane(GLASS, { at }, -20.5, -19.1, a, b, 0.07); for (const u of [-20.5, -19.8, -19.1]) k.block(TRIM, { at }, u - 0.07, u + 0.07, a, b, 0, 0.13); } }
    return [k, "durham-town-hall", "Durham Town Hall", "w24237226", ["w24237227"], [54.777337, -1.575767], -29.2, "The Market Place front follows two open photos. The sides toward the river and the great hall's windows are estimated."];
  },
  godric() {
    const k = church(PINK), foot = 51; k.hall({ a: [-12.5, 15], c: 0.9, half: 5.4, foot, eave: 65, ridge: 71.2, lane: [6, 1.3, 62.6, 64.4, 2], ends: [[3.4, 58, 67.5, 4], null] }); k.apse({ x: 15, c: 0.9, half: 5.3, long: 4.6, foot, eave: 64.6, ridge: 71, y0: 58.5, y1: 63, w: 1.4 });
    k.aisle({ a: [-12, 14], low: [10.1, 60], high: [6.3, 62.3], foot, lane: [6, 1.4, 57, 59.4, 2], posts: 59.4 }); k.aisle({ a: [-12, 7.5], low: [-7.8, 58.8], high: [-4.5, 61.4], foot, lane: [5, 1.4, 55.6, 58.2, 2], posts: 58.2 }); for (const x of [9, 13.4]) k.hall({ a: [-8.6, -3.5], c: x, half: 2.1, axis: "y", foot, eave: 60.4, ridge: 63.6, ends: [[1.7, 56.4, 60.6, 2], null] });
    k.tower({ c: [-15, 0.2], half: 2.75, foot, top: 75.2, belfry: [2, 1.15, 69.6, 73.6, 2], rows: [61, 68.4], windows: [[1.3, 57.6, 60.4, 2, [1, 3]], [0.8, 63, 66.6, 1]], posts: 69, spikes: 4.4 });
    return [k, "st-godrics-church", "St Godric's", "w107709921", [], [54.777867, -1.580736], -22.96, "The tower with its pinnacles, the pink stone and the row of gables follow an open photo from across the valley."];
  },
  margaret() {
    const k = church(HONEY), foot = 47; k.hall({ a: [-10.5, 5], c: -0.3, half: 5.2, foot, eave: 59.5, ridge: 60.5, roof: LEAD, lane: [4, 1.2, 57.4, 58.5, 2, true], cope: false, over: -0.3 }); for (const [f, a, b] of [[South(-5.5), -10.5, 5], [North(4.9), -5, 10.5]]) k.solid(HONEY, f, a, b, 59.4, 60.1, -0.35, 0.06);
    k.hall({ a: [5, 13.4], c: -0.6, half: 4.9, foot, eave: 58.5, ridge: 59.4, roof: LEAD, lane: [2, 0.8, 56.8, 57.8, 1], cope: false, over: 0.1, ends: [null, [3, 53, 57.6, 3]] }); k.aisle({ a: [-11.5, 13], low: [-9.2, 56.3], high: [-5.4, 56.9], foot, lane: [5, 1.7, 52.6, 55.4, 3], posts: 55, roof: LEAD, flat: true }); k.aisle({ a: [-11, 13.4], low: [10, 56.4], high: [4.8, 57.2], foot, lane: [5, 1.6, 52.6, 55.4, 2], posts: 55, roof: LEAD, flat: true });
    k.hall({ a: [-12, -9], c: -5.3, half: 2, axis: "y", foot, eave: 53.8, ridge: 55.6, cope: true }); k.light(South(-12), -5.3, 1.7, 51, 53.6, { glass: DOOR, round: true });
    k.tower({ c: [-13.3, 0.2], half: 3, foot, top: 65.6, belfry: [1, 1.3, 61.6, 64.2, 2, true], rows: [57, 60.8], windows: [[1.4, 53.4, 56.2, 2, [3]]], posts: 57, spikes: 1.9 }); k.s.box(HONEY, -10.8, 3.4, 2.4, 1.9, foot, 60.6);
    return [k, "st-margarets-church", "St Margaret of Antioch", "w24843537", [], [54.775842, -1.579918], -1, "The south side and the tower follow two open photos."];
  },
  oswald() {
    const k = church(HONEY), foot = 47; k.hall({ a: [-19, 6], c: -0.8, half: 3.9, foot, eave: 62.2, ridge: 63.4, roof: LEAD, lane: [6, 1.1, 60.4, 61.6, 2, true], cope: false, over: -0.3 }); for (const [f, a, b] of [[South(-4.7), -19, 6], [North(3.1), -6, 19]]) k.battlement(HONEY, f, a, b, 62.2, { low: 0.5, high: 0.55, wide: 1, pitch: 1.8 }); k.battlement(HONEY, East(6), -4.7, 3.1, 62.6, { low: 0.7, high: 0.55, wide: 1, pitch: 1.8 });
    k.hall({ a: [6, 22.6], c: -0.5, half: 3.7, foot, eave: 57.8, ridge: 60.8, lane: [4, 1.5, 54.6, 57.2, 2], posts: 57, ends: [null, [3.4, 54, 60, 5]] }); k.aisle({ a: [-18.5, 5.6], low: [-9.1, 57], high: [-4.7, 58.8], foot, lane: [5, 1.7, 53.8, 56.2, 2], posts: 56, roof: LEAD }); k.aisle({ a: [-18, 14], low: [8.2, 57.6], high: [3.1, 59.8], foot, lane: [6, 1.7, 53.8, 56.4, 2], posts: 56 });
    for (const y of [-4, 3]) k.pinnacle(TRIM, [22.3, y], 0.55, 57.6, 5.2);
    k.tower({ c: [-22.4, -0.8], half: 3.5, foot, top: 76.2, belfry: [1, 1.6, 70.4, 74, 2], rows: [61, 68.6], windows: [[2.2, 55, 60, 3, [3]]], posts: 72, spikes: 3 });
    return [k, "st-oswalds-church", "St Oswald's Church", "w23400020", [], [54.771395, -1.572596], -2.06, "The south and east sides follow an open photo."];
  },
  less() {
    const k = church(HONEY), foot = 55; k.hall({ a: [-10.9, 2.2], c: 0.2, half: 3.9, foot, eave: 64.6, ridge: 69, lane: [4, 0.9, 61.8, 64, 1, true] }); k.hall({ a: [2.2, 10.8], c: 0.2, half: 3.2, foot, eave: 63.4, ridge: 67.2, lane: [2, 0.85, 60.9, 63, 1, true], ends: [null, [0.9, 61, 64, 1, true]] });
    k.hall({ a: [-5.4, -3.5], c: -6, half: 1.6, axis: "y", foot, eave: 61.6, ridge: 64, cope: false }); k.light(South(-5.4), -6, 1.2, 59.2, 61.8, { glass: BLACK, round: true });
    k.s.box(HONEY, -10.3, -0.2, 1.3, 2.4, 66, 69.6); for (const e of [-1, 1]) k.s.box(HONEY, -10.3, -0.2 + e * 0.95, 1.1, 0.5, 69.6, 71.6); k.s.box(HONEY, -10.3, -0.2, 1.1, 2.4, 71.6, 72.2); k.square(TRIM, -10.3, 0.2, [[1, 72.2], [0.2, 73.2]]);
    return [k, "church-of-st-mary-the-less", "Church of St Mary the Less", "w130646893", [], [54.771778, -1.576571], 2, "The south side follows an open photo."];
  },
  cuthbert() {
    const k = church(DULL), foot = 76; k.hall({ a: [-14.6, 10], c: -0.2, half: 4.5, foot, eave: 88.4, ridge: 93.4, ends: [[3, 84, 90.4, 4], null] }); k.apse({ x: 10, c: -0.2, half: 4.2, long: 6, foot, eave: 87.6, ridge: 92.8, y0: 83.2, y1: 86.6 });
    k.aisle({ a: [-9.5, 9.6], low: [9.4, 85.4], high: [4.3, 88], foot, lane: [5, 1.3, 82.4, 84.6, 2], posts: 84.6 }); k.aisle({ a: [-14.4, 9.2], low: [-8.4, 83.6], high: [-4.7, 87], foot, lane: [6, 1.2, 81.4, 83.2, 2], posts: 83 }); k.tower({ c: [-13.3, 7.7], half: 3.2, foot, top: 99.8, belfry: [2, 1.2, 95, 98.8, 1], rows: [87, 94], posts: 92, teeth: false }); k.roof(SLATE, DULL, "x", -16.5, -10.1, 7.7, 3.2, 99.8, 106, { over: 0.2 });
    return [k, "church-of-st-cuthbert", "Church of St Cuthbert", "w334851638", [], [54.782375, -1.585012], 15.6, "Its tower has a pitched roof between two gables, as the scan shows. The windows are estimated."];
  },
  catholic() {
    const k = church(HONEY), foot = 38; k.hall({ a: [-8, 15.5], c: 5, half: 5.3, foot, eave: 51, ridge: 55.4, lane: [5, 1.6, 45.6, 49.8, 2], posts: 49.5 }); k.hall({ a: [-10, 6], c: -12.7, half: 4.8, axis: "y", foot, eave: 51, ridge: 55, lane: [4, 1.1, 43.4, 45.4, 2], cope: false });
    k.tower({ c: [18, 5], half: 2.9, foot, top: 58.4, belfry: [1, 1.5, 54, 57.2, 2], rows: [47.6, 53], windows: [[2, 48.4, 52, 3, [1]]], posts: 54, spikes: 1.6 }); k.light(East(20.9), 5, 1.8, 42, 45.2, { glass: DOOR });
    return [k, "st-cuthberts-catholic-church", "St Cuthbert's Catholic Church", "w221993813", [], [54.774601, -1.569484], 13.2, "The windows, buttresses and door are estimated."];
  },
  elvet() {
    const k = church(DULL), foot = 34; k.hall({ a: [2, 25], c: -0.6, half: 7.4, axis: "y", foot, eave: 45, ridge: 52.6, lane: [5, 1.5, 40.6, 44, 2], posts: 43.6, ends: [null, [4.4, 42, 49, 5]] }); k.hall({ a: [-22.5, -7.5], c: 0, half: 9, axis: "y", foot, eave: 41.6, ridge: 46.6, lane: [4, 1.3, 38.8, 40.8, 2], cope: false }); k.hall({ a: [-11.4, 4], c: -7.2, half: 3.4, axis: "y", foot, eave: 43.6, ridge: 47, cope: false });
    { const plan = [[-4, -13.2], [15, -13.2], [15, -2.4], [-4, -2.4]]; for (const g of sides(plan)) k.wall(DULL, g, -g.long / 2, g.long / 2, foot, 41.2, 0, []); k.lid("slate #7d7b76", plan, 41.1); }
    k.tower({ c: [6.4, 23.4], half: 1.9, foot, top: 54.2, belfry: [1, 1.1, 50, 53, 2], rows: [45, 49.2], posts: 48, teeth: false }); k.spire([6.4, 23.4], 1.65, 54.2, 64.6);
    return [k, "elvet-methodist-church", "Elvet Methodist Church", "w406042138", [], [54.774885, -1.570989], -15.8, "The windows, the walls' material and the tower's details are estimated."];
  },
  north() {
    const k = church(DULL), foot = 43; k.hall({ a: [-11.6, 11.4], c: 0.2, half: 7.4, axis: "y", foot, eave: 57.4, ridge: 62.1, lane: [5, 1.3, 53, 56, 1, true], ends: [[2.2, 53, 57, 3, true], [2.2, 53, 57, 3, true]], cope: false }); for (const f of [South(-11.6), North(11.4)]) for (const u of [-4.6, 4.6]) k.light(f, f.at(1, 0)[0] > 0 ? u + 0.2 : u - 0.2, 1.3, 52.8, 56, { round: true });
    k.hall({ a: [-17, -5.2], c: -6.6, half: 2.2, axis: "y", foot, eave: 51.4, ridge: 53, cope: false }); return [k, "north-road-methodist-church", "North Road Methodist Church", "w180756388", [], [54.777613, -1.582589], -40.2, "The windows are estimated."];
  },
  waddington() {
    const k = church(DULL), foot = 49; k.hall({ a: [-9, 10], c: 0.2, half: 5.8, foot, eave: 60.4, ridge: 67.1, lane: [5, 1.3, 56, 59.2, 2], posts: 58.8, ends: [[3.2, 56.4, 62.6, 4], [3.2, 56.4, 62.6, 4]] }); k.hall({ a: [-9, -3], c: -5, half: 2.6, axis: "y", foot, eave: 59, ridge: 62.3, ends: [[1.8, 55, 59.4, 2], null] });
    return [k, "waddington-street-church", "Waddington Street United Reformed Church", "w502933048", [], [54.777947, -1.585819], -17.8, "The windows are estimated."];
  },
  christchurch() {
    const k = church(DULL), foot = 42; k.hall({ a: [-18.4, 5], c: -0.3, half: 4.9, axis: "y", foot, eave: 55.6, ridge: 62.2, lane: [6, 1.3, 51.4, 54.8, 2], posts: 54.4, ends: [[3.6, 51.4, 59, 5], null] }); k.hall({ a: [-1.6, 14.2], c: 11.4, half: 5.8, foot, eave: 55.6, ridge: 59.6, lane: [4, 1.3, 52, 54.8, 2], cope: false });
    { const plan = [[-8.2, 4], [-1.4, 4], [-1.4, 17.6], [-8.2, 17.6]]; for (const g of sides(plan)) k.wall(DULL, g, -g.long / 2, g.long / 2, foot, 53.8, 0, []); k.lid("slate #7d7b76", plan, 53.7); }
    k.tower({ c: [4.9, -15.6], half: 2.35, foot, top: 64.2, belfry: [1, 1.4, 59, 62.8, 2], rows: [52, 58], posts: 57, teeth: false }); k.spire([4.9, -15.6], 2.1, 64.2, 80.2);
    return [k, "christchurch-claypath", "Christchurch", "w81536958", [], [54.778379, -1.57302], 17.1, "The windows are estimated."];
  },
  /** Crook Hall: a medieval hall to the east, and three gables of rough stone with sash windows toward the garden. Not a church, but it is built from the same parts. */
  crook() {
    const RUBBLE = "ashlar #a58a62", SLABS = "slate #746c62", BRICK = "brick #8f5a45", k = church(RUBBLE), foot = 39, half = (a, c, w, eave, ridge) => k.hall({ a, c, half: w, axis: "y", foot, eave, ridge, roof: SLABS, cope: false, over: 0.1 });
    k.hall({ a: [-0.5, 10.8], c: -0.2, half: 4.4, foot, eave: 46.2, ridge: 50.1, roof: SLABS, lane: [3, 1.3, 43.6, 45.7, 2], cope: false, over: 0.25 }); half([-6.4, 6.3], -3.4, 3, 46.6, 50.2); half([-6.1, 1.6], -8, 1.65, 46.7, 49.6); half([-6.2, -1], 1.2, 1.6, 46.4, 48.9);
    /** A sash window in a white frame, or a small dark one with stone around it. */
    const sash = (f, u, w, a, b, frame = "paint #e4e0d6", n = 2) => { k.pane(GLASS, f, u - w / 2, u + w / 2, a, b, 0.05); for (let j = 0; j <= n; j++) k.block(frame, f, u - w / 2 + (w * j) / n - 0.05, u - w / 2 + (w * j) / n + 0.05, a, b, 0, 0.11); for (let j = 0; j <= 3; j++) k.block(frame, f, u - w / 2 - 0.05, u + w / 2 + 0.05, a + ((b - a) * j) / 3 - 0.04, a + ((b - a) * j) / 3 + 0.04, 0, 0.11); k.block(TRIM, f, u - w / 2 - 0.2, u + w / 2 + 0.2, a - 0.2, a - 0.05, 0, 0.16); };
    const main = South(-6.4), left = South(-6.1), right = South(-6.2), back = North(6.3);
    for (const u of [-4.6, -2.2]) { sash(main, u, 1.15, 45, 46.7); sash(main, u, 1.15, 42.7, 44.1); sash(back, -u, 1, 44.9, 46.4); } sash(main, -3.4, 0.9, 47.9, 48.9, TRIM); sash(left, -8, 0.9, 45.1, 46.1); sash(left, -8, 0.9, 42.8, 44); sash(right, 1.2, 0.9, 45, 46, TRIM);
    k.hoop(TRIM, right, [1.2, 44.4], [[0.5, 0.03], [0.5, 0.12], [0.36, 0.12], [0.34, 0.04]], 16); k.ring(right, 1.2, 44.4, 0, 0.35, 0.06); k.block(DOOR, right, 0.65, 1.75, foot, 43.8, 0, 0.05); k.block(TRIM, right, 0.4, 2, 43.8, 44, 0, 0.14);
    for (const [x, y, top] of [[-6.1, -2.5, 52.6], [2.5, -1.9, 51.6]]) { k.s.box(BRICK, x, -y, 0.95, 0.95, 46, top); k.s.box(BRICK, x, -y, 1.15, 1.15, top - 0.35, top - 0.1); for (const e of [-0.22, 0.22]) k.square("paint #a8654a", x + e, y, [[0.13, top], [0.1, top + 0.45]]); }
    return [k, "crook-hall", "Crook Hall", "w658207931", [], [54.782555, -1.57464], -18.32, "The garden front follows an open photo. The windows of the medieval hall are estimated."];
  },
};
for (const name of process.argv[3] ? process.argv[3].split(",") : Object.keys(CHURCHES)) {
  const [k, id, title, building, replaces, at, angle, notes] = CHURCHES[name](); k.move(0, -ground(at), 0); k.turn(angle - 0.35); console.log(name, k.count());
  if (process.argv[4]) { await put(k.save(), process.argv[4], {}); continue; }
  await put(k.save(), place, { id, name: title, building, replaces, at, notes: `Drawn in code by site/scripts/art/durham-churches.mjs from the plan and heights in the Environment Agency's laser scans. ${notes}` });
}
