// Draws Bromsgrove's landmarks: node site/scripts/art/bromsgrove.mjs places/gb/bromsgrove, with names at the end to do only those. With `--save folder` it only writes files to look at.
// Plans are from OpenStreetMap, and the roofs, walls, towers and sails from the points of the Environment Agency's laser scan.
// Windows, buttresses, pinnacles and boards are drawn at likely sizes, after openly licensed photos and the contributor's own drone video, not measured.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { church } from "./church-kit.mjs";
import { M, lathe, mix, spire } from "./college-kit.mjs";
import { london } from "./london-kit.mjs";

const SURVEY = "https://environment.data.gov.uk/survey";
const { cos, min, PI, sin } = Math, METERS = 111320;
M.slate = "slate #62656a"; M.lead = "lead #8b8f91";

/** Bromsgrove's sandstone, brown with a touch of red, and the paler stone of Tardebigge. */
const RED = { wall: "ashlar #826c5c", trim: "stone #998472", dark: "stone #6b584b", roof: M.lead }, PALE = { wall: "ashlar #9c8d7b", trim: "stone #b0a28d", dark: "stone #83766a", roof: "slate #6d625c" };
const HERE = { at: [0, 0], turn: 0, z: 0 };
/** Plain shapes look darker than detailed ones, so stone and brick are lighter from far away. */
const far = (c) => { const v = [c >> 16, (c >> 8) & 255, c & 255], k = v[0] - v[2] > 25 ? [1.3, 1.28, 1.22] : [1.06, 1.06, 1.06]; return v.reduce((t, q, i) => t * 256 + min(255, Math.round(q * k[i])), 0); };

const LIST = {
  // The town's landmark. u runs along the nave toward the altar from the middle of the tower.
  stjohn: {
    building: "w54513616", name: "St John the Baptist Church", at: [52.33416, -2.0646], move: [-14.15, -0.4], turn: 5.6,
    source: SURVEY,
    notes: "The plan and the heights of the roofs, tower and spire are measured from the points of the Environment Agency's laser scan. The top of the vane is 198 feet above the ground, from the Diocese of Worcester. Windows, buttresses, battlements and pinnacles follow open photos, the contributor's own drone video and the Victoria County History, so their sizes are estimates.",
    draw: (d) => {
      const w = { w: 2.7, y: 2.3, h: 4, lights: 4, rise: 1.3 }, high = { w: 1.8, y: 9.4, h: 2, lights: 2, rise: 0.7 }, c = church(d, HERE, RED, [
        { u: [3.8, 26.4], v: [-5.1, 5.1], h: [0, 12.4], ridge: 13.3, bays: 5, win: high, top: "battlements", cross: false },
        { u: [2, 26.8], v: [5.1, 12.7], h: [0, 7.1], ridge: 7.9, roof: "lean", high: "s", bays: 5, win: { n: w, w: { ...w, n: 1 }, e: { ...w, n: 1 } }, top: "battlements", buttress: 0.9, pin: 1.7, skip: "s" },
        { u: [2, 26.8], v: [-12.3, -5.1], h: [0, 7.7], ridge: 8.4, roof: "lean", high: "n", win: { s: { ...w, at: [3, 12.8, 17.4, 22] }, w: { ...w, n: 1 }, e: { ...w, n: 1 } }, top: "battlements", buttress: 0.9, pin: 1.7, skip: "n" },
        { u: [7.6, 12.8], v: [-17.2, -12.3], h: [0, 4.8], ridge: 5, roof: "flat", along: "v", bays: 1, win: { e: { w: 1.3, y: 1.8, h: 1.7, lights: 2 }, w: { w: 1.3, y: 1.8, h: 1.7, lights: 2 }, s: { w: 2, y: 0.1, h: 3.2, lights: 1, rise: 1.2 } }, top: "battlements", buttress: 0.6, pin: 1.2, skip: "n" },
        { u: [26.4, 38.8], v: [-3.8, 3.8], h: [0, 9.8], ridge: 12.2, bays: 3, win: { s: { w: 2, y: 3, h: 4.6, lights: 3 } }, ends: { e: { w: 4.6, y: 3, h: 6.8, lights: 5 } }, top: "parapet", buttress: 0.9 },
        { u: [26.4, 38.8], v: [3.8, 9.2], h: [0, 7.8], ridge: 9.6, bays: 3, win: { n: { w: 1.8, y: 4.6, h: 2.6, lights: 2 } }, ends: { e: { w: 2.8, y: 2.8, h: 4.6, lights: 3 } }, top: "parapet", buttress: 0.7, skip: "s" },
        { u: [30, 38], v: [9.2, 15.2], h: [0, 4.4], roof: "flat", bays: 2, win: { w: 1.2, y: 1.3, h: 2, lights: 2 }, skip: "s" },
      ]);
      c.tower([0, 0], { w: 8.8, z1: 26.2, corners: 1.15, lines: [4.7, 12.2, 17.6], pins: 3.6, arch: { w: 2.2, h: 3.5, sides: [2] }, stages: [
        { y: 5.4, h: 5.6, w: 3, lights: 4, transom: 0.45, sides: [2] }, { y: 13.4, h: 2.7, w: 0.75, n: 3, edge: 0.28, lights: 1, sides: [2] }, { y: 13.6, h: 2.2, w: 1, lights: 1, sides: [1, 3] }, { y: 18.7, h: 5.4, w: 1.7, n: 3, edge: 0.13, lights: 2, kind: "bell", transom: 0.5 }] });
      spire(d, [0, 0], 3.55, 26.2, 58.8, { m: "ashlar #877464", trim: RED.trim, turn: PI / 8, rows: [{ z: 28, h: 3.6, w: 1.15 }] });
      lathe(d, M.gold, [0, 0], 8, [[0.03, 58.8], [0.22, 59], [0.22, 59.2], [0.03, 59.4]]); d.pole(0, 0, 58.6, 60.1, M.gold); d.k.slab(M.gold, sideOf([0.45, 0], [-0.45, 0]), [[0, 59.7], [0.7, 59.65], [0.9, 60.05], [0.62, 59.95], [0.35, 60.35], [0.2, 60]], -0.03, 0.03);
    },
  },
  // Francis Hiorn's spire at the top of the canal locks. The scan misses the thin upper part.
  tardebigge: {
    building: "w121519283", name: "St Bartholomew's Church, Tardebigge", at: [52.32036, -2.00798], turn: 10.6,
    source: SURVEY,
    notes: "The plan, the roofs and the lower tower are measured from the points of the Environment Agency's laser scan. The scan misses the spire, whose 135 feet come from the parish's own page. Its stages, columns, urns, windows and colors follow open photos and the Historic England listing, so their sizes are estimates.",
    draw: (d) => {
      const m = -3.6, w = { w: 1.7, y: 2.4, h: 4.3, lights: 2, rise: 0.85, wheel: false }, c = church(d, HERE, PALE, [
        { u: [-12, 8.6], v: [m - 6.4, m + 6.4], h: [0, 7.9], ridge: 11.3, bays: 5, win: w, top: "eaves", cross: false },
        { u: [8.6, 13.4], v: [m - 5.6, m + 5.6], h: [0, 7.6], ridge: 10.6, bays: 1, win: { s: { ...w, w: 1.1, y: 0.2, h: 2.6, lights: 1, rise: 0.55 } }, top: "eaves", skip: "w", cross: false },
        { u: [-14.9, -12], v: [m - 6.2, m + 6.2], h: [0, 5.5], ridge: 7, bays: 1, win: { w: { ...w, w: 1.2, y: 1.9, h: 2.6, lights: 1, rise: 0.6, at: [2, 10.4] } }, top: "eaves", skip: "e", cross: false },
        { apse: [13.4, m], r: 5.6, h: [0, 7.8], ridge: 10.5, sides: 9, win: { w: 1.5, y: 3, h: 3.4, lights: 2, rise: 0.75 }, top: "eaves", style: { roof: "copper #7fae9d" } },
      ]), at = [-13.7, m], tw = 5;
      c.tower(at, { w: tw, z1: 15, top: "none", lines: [9.8], arch: { w: 1.4, h: 3, sides: [2] }, stages: [{ y: 5.6, h: 1.5, w: 2, sides: [2], lights: 3, rise: 1, wheel: false }, { y: 10.8, h: 2.8, w: 1.25, kind: "bell", lights: 1, rise: 0.62 }] });
      const f = sideOf([at[0] - tw / 2, m + tw / 2], [at[0] - tw / 2, m - tw / 2]); d.k.slab(PALE.trim, f, [[0.9, 3.7], [4.1, 3.7], [2.5, 4.7]], 0, 0.35); for (const u of [1.15, 3.55]) d.k.block(PALE.trim, f, u, u + 0.3, 0, 3.7, 0, 0.25);
      const square = (r, z0, z1, mat = PALE.trim) => d.k.square(mat, ...at, [[r, z0], [r, z1]]), plate = (r, z) => { d.k.square(PALE.trim, ...at, [[r, z], [r, z + 0.35], [0.05, z + 0.36]]); d.k.square(PALE.trim, ...at, [[0.05, z], [r, z]]); };
      plate(2.75, 14.9); c.tower(at, { w: 3.6, z0: 15.2, z1: 21.2, top: "none", stages: [{ y: 16.6, h: 3, w: 1.15, kind: "bell", lights: 1, rise: 0.55 }] }); square(2.1, 15.2, 15.9);
      for (const x of [-1, 1]) for (const y of [-1, 1]) { for (const [a, b] of [[1.95, 1.4], [1.4, 1.95]]) d.k.turned(PALE.trim, at[0] + x * a, at[1] + y * b, [[0.3, 15.9], [0.3, 16.1], [0.22, 16.2], [0.19, 20.8], [0.32, 21], [0.32, 21.2]], 12); d.k.turned(PALE.trim, at[0] + x * 1.85, at[1] + y * 1.85, [[0.22, 21.8], [0.12, 22.1], [0.38, 22.6], [0.36, 22.95], [0.12, 23.2], [0.16, 23.35], [0.02, 23.7]], 10); }
      plate(2.4, 21.1); plate(2.15, 21.4); lathe(d, PALE.wall, at, 8, [[1.75, 21.7], [1.75, 23.6]], PI / 8); lathe(d, PALE.trim, at, 8, [[1.75, 23.6], [2, 23.75], [2, 24], [1.5, 24.1]], PI / 8);
      spire(d, at, 1.55, 24, 39.8, { m: "ashlar #958878", trim: PALE.trim, turn: PI / 8 }); d.pole(...at, 39.6, 41.15, "metal #6c6a5f"); d.k.slab(M.gold, sideOf([at[0] + 0.4, m], [at[0] - 0.4, m]), [[0, 40.5], [0.7, 40.5], [0.8, 40.95], [0.4, 40.75], [0.15, 41.1]], -0.03, 0.03);
      for (const y of [m - 6.1, m + 6.1]) d.k.turned(PALE.trim, -11.8, y, [[0.25, 7.9], [0.14, 8.3], [0.4, 8.8], [0.14, 9.3], [0.02, 9.7]], 10);
    },
  },
  // Danzey Green Windmill, a post mill at the Avoncroft Museum. Its whole wooden body turns on a post, so the sails face the way they did in the scan. x points where they face.
  windmill: {
    building: "w37828250", name: "Danzey Green Windmill", at: [52.31197, -2.07211], move: [-0.5, -0.1], turn: -103,
    source: SURVEY,
    notes: "The spot, the height and size of the body, and the way the sails face are measured from the points of the Environment Agency's laser scan. The brick base, boards, sails, tail pole and steps follow open photos and the Historic England listing, so their sizes are estimates. The sails do not turn.",
    draw: (d) => {
      const { k } = d, TAR = "paint #2c2a28", LATH = "paint #3a3734", BRICK = "brick #8f5a45", WHITE = "paint #e4e3dc", bar = (m, a, b, w = 0.1, h = w) => d.bar(m, a, b, w, h);
      k.turned(BRICK, 0, 0, [[3.95, -1.5], [3.95, 0.05], [3.25, 3.3]], 32); k.turned(TAR, 0, 0, [[3.4, 3.2], [3.45, 3.3], [3.4, 3.9], [2.9, 4.5], [1.2, 4.9]], 32);
      for (const a of [0.9, -0.9, 2.3, -2.3]) { const f = around3(a, 3.25); k.block(BRICK, f, -0.45, 0.45, -1.5, 2.2, -0.3, 0.95); k.pane(TAR, f, -0.48, 0.48, 2.2, 2.35, 0.96); }
      for (const a of [1.6, -1.6]) k.block(TAR, around3(a, 3.35), -0.55, 0.55, 0, 2.1, -0.3, 0.75);
      // The body: 6 meters long, with a roof that curves like a barrel
      const x0 = -2.95, x1 = 2.95, W = 2.15, E = 8.7, roof = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * PI; return [-cos(a) * W * 1.02, E + Math.sin(a) ** 0.8 * 2.3]; });
      for (const [p, q] of [[[x0, W], [x1, W]], [[x1, -W], [x0, -W]], [[x1, W], [x1, -W]], [[x0, -W], [x0, W]]]) {
        const f = sideOf(q, p), end = p[0] === q[0]; k.block(TAR, f, 0, f.long, 4.3, E, -0.2, 0); for (let y = 4.5; y < E; y += 0.22) k.block(LATH, f, 0, f.long, y, y + 0.03, 0, 0.03);
        if (end) { k.slab(TAR, f, roof.map(([v, h]) => [f.long / 2 + v, h]), -0.2, 0); for (let y = E; y < 10.6; y += 0.22) { const half = W * Math.sqrt(Math.max(0, 1 - ((y - E) / 2.3) ** 2.5)); if (half > 0.3) k.block(LATH, f, f.long / 2 - half, f.long / 2 + half, y, y + 0.03, 0, 0.03); } }
        else { k.pane("glass #39434b", f, f.long * 0.42, f.long * 0.42 + 0.5, 6.4, 6.9, 0.05); k.pane("glass #39434b", f, f.long * 0.68, f.long * 0.68 + 0.5, 7.4, 7.9, 0.05); }
      }
      for (let i = 0; i < 10; i++) { const [[a, h], [b, j]] = [roof[i], roof[i + 1]]; d.roof("slate #33302d", [x0 - 0.12, a, h], [x1 + 0.12, a, h], [x1 + 0.12, b, j], [x0 - 0.12, b, j]); }
      k.block(TAR, sideOf([x0, 0.75], [x0, -0.75]), 0, 1.5, 5, 7, 0, 0.06);
      // Four sails on a shaft that tips up a little: one pair with shutters and one with bars for canvas
      const hub = [3.7, 0, 9.1], tip = 0.13; bar(TAR, [2.4, 0, 8.95], [3.95, 0, 9.15], 0.45); d.box(WHITE, 3.45, 3.95, -0.3, 0.3, 8.8, 9.4);
      for (let q = 0; q < 4; q++) {
        const a = 0.72 + (q * PI) / 2, R = 8.9, at = (r, o, e = 0) => { const h = r * sin(a) + o * cos(a); return [hub[0] + e - h * tip, r * cos(a) - o * sin(a), hub[2] + h]; };
        bar(WHITE, at(0, 0), at(R, 0), 0.24); for (const o of [-0.45, 0.75, 1.5]) bar(WHITE, at(1.9, o, 0.05), at(R, o, 0.05), 0.07);
        for (let i = 0; i <= 26; i++) { const r = mix(1.9, R, i / 26); bar(WHITE, at(r, -0.45, 0.05), at(r, 1.5, 0.05), q % 2 ? 0.06 : 0.1); }
      }
      // The steps and the tail pole that turned the mill into the wind, with a cart wheel at its end
      for (const y of [-0.65, 0.65]) { bar(TAR, [-3, y, 4.9], [-7.2, y, 0.1], 0.12, 0.28); bar(TAR, [-3, y, 5.9], [-7.2, y, 1.1], 0.07); for (const t of [0.05, 0.5, 0.95]) bar(TAR, [mix(-3, -7.2, t), y, mix(4.9, 0.1, t)], [mix(-3, -7.2, t), y, mix(5.9, 1.1, t)], 0.07); }
      for (let i = 1; i < 17; i++) { const t = i / 17; d.box(TAR, mix(-3, -7.2, t) - 0.12, mix(-3, -7.2, t) + 0.12, -0.62, 0.62, mix(4.9, 0.1, t), mix(4.9, 0.1, t) + 0.05); }
      bar(TAR, [-2.6, 0, 4.4], [-9, 0, 0.75], 0.3); d.k.turned(TAR, 0, 0, [[0.03, 11], [0.03, 11.9]], 6); bar(TAR, [-0.6, 0, 11.7], [0.6, 0, 11.7], 0.06);
      const wheel = (t) => [-9 + cos(t) * 0.7, 0, 0.72 + sin(t) * 0.7]; for (let i = 0; i < 16; i++) { bar(TAR, wheel((i / 16) * 2 * PI), wheel(((i + 1) / 16) * 2 * PI), 0.1); if (i % 2) bar(TAR, [-9, 0, 0.72], wheel((i / 16) * 2 * PI), 0.06); }
    },
  },
};

/** A wall between two spots, and a flat piece in front of a round wall. */
function sideOf(a, b) { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), [x, y] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], out = [y, -x], plan = (u, e = 0) => [a[0] + x * u + out[0] * e, a[1] + y * u + out[1] * e]; return { long, out, plan, at: (u, h, e = 0) => { const [p, q] = plan(u, e); return [p, h, -q]; } }; }
function around3(a, r) { const o = [cos(a), sin(a)], n = [-o[1], o[0]]; return sideOf([o[0] * r, o[1] * r], [o[0] * r + n[0], o[1] * r + n[1]]); }

const [where, ...rest] = process.argv.slice(2), save = where === "--save", folder = save ? rest.shift() : where, wrong = rest.find((n) => !LIST[n]);
if (!folder || wrong) throw new Error(`Name a folder, and then any of ${Object.keys(LIST).join(", ")}.`);
for (const n of rest.length ? rest : Object.keys(LIST)) {
  const { draw, turn, at: [lat, lon], move: [east, north] = [0, 0], ...o } = LIST[n], d = london(); draw(d); d.k.turn(turn); const file = d.save();
  if (save) { writeFileSync(join(folder, `${n}.glb`), file); continue; }
  const dir = mkdtempSync(join(tmpdir(), "bromsgrove-")); writeFileSync(join(dir, "model.glb"), file);
  const spot = [lat + north / METERS, lon + east / (METERS * cos((lat * PI) / 180))].map((q) => Math.round(q * 1e6) / 1e6);
  await addLandmark(folder, join(dir, "model.glb"), { ...o, at: spot, by: "dirk1978", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme", far }, console.log); rmSync(dir, { recursive: true });
}
