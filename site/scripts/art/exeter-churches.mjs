// Draws Exeter's parish churches: node site/scripts/art/exeter-churches.mjs places/gb/exeter, with names at the end to do only those.
// Plans are from OpenStreetMap, and the roofs, walls and towers from the Environment Agency's laser scan. u runs along each nave toward the altar, and v to the left of it.
// Windows, buttresses and pinnacles are drawn at likely sizes, not measured.
import { M, lathe, pinnacle, spire } from "./college-kit.mjs";
import { church } from "./church-kit.mjs";
import { side } from "./london-kit.mjs";
import { RED, run } from "./exeter.mjs";

const { PI } = Math, NOTES = "The plan is from OpenStreetMap, and the heights of the roofs, walls and tower are from the Environment Agency's laser scan. Windows, buttresses and pinnacles are drawn at likely sizes, not measured.";
const LIMESTONE = { wall: "stone #a19a8c", trim: "stone #c0ab84", dark: "stone #847d70", roof: M.slate };
/** Gray limestone with paler dressings, as the churches of the 1800s have. */
const GRAY = { wall: "stone #8b867d", trim: "stone #bcae92", dark: "stone #736e66", roof: M.slate }, PALE = { wall: "stone #b3a68d", trim: "stone #c6baa2", dark: "stone #94886f", roof: M.slate };
const HERE = { at: [0, 0], turn: 0, z: 0 }, box = (building, name, at, turn, draw, rest = {}) => ({ building, name, at, turn, draw, notes: NOTES, ...rest });
/** A low pyramid behind a tower's battlements. */
const cap = (d, [u, v], r, z, up, m = M.lead) => d.k.square(m, u, v, [[r, z], [0.05, z + up]]);
const clock = (d, f, u, y, r) => { d.k.slab("paint #22252b", f, Array.from({ length: 20 }, (_, i) => [u + r * Math.cos((i / 20) * 2 * PI), y + r * Math.sin((i / 20) * 2 * PI)]), 0, 0.12); d.k.hoop(M.gold, f, [u, y], [[r, 0.12], [r, 0.18], [r * 0.9, 0.18], [r * 0.9, 0.12]], 20); for (const [a, l] of [[0.9, 0.75], [2.7, 0.5]]) d.k.slab(M.gold, f, [[u - 0.05, y], [u + 0.05, y], [u + Math.cos(a) * l * r, y + Math.sin(a) * l * r]], 0.12, 0.2); };

const LIST = {
  // The tallest spire in the city stands over the crossing.
  mountdinham: box("w175306971", "St Michael and All Angels, Mount Dinham", [-1731, 761], 56.5, (d) => {
    const lancet = { w: 1.2, y: 2.4, h: 4, lights: 1, rise: 1.1 }, high = { w: 1.1, y: 9.2, h: 3, lights: 1, rise: 1 }, c = church(d, HERE, GRAY, [
      { u: [-23, 0.5], v: [-4.4, 4.4], h: [0, 13], ridge: 18.2, bays: 6, win: high, ends: { w: { w: 4.4, y: 5.4, h: 8, lights: 4 } }, top: "eaves" },
      { u: [-22.6, 0.5], v: [4.4, 7.2], h: [0, 5.6], ridge: 8.6, roof: "lean", high: "s", bays: 6, win: { n: { ...lancet, y: 1.8, h: 2.8 }, w: { ...lancet, y: 1.8, h: 2.6 } }, top: "eaves", buttress: 0.7, skip: "s" },
      { u: [-22.6, 0.5], v: [-7.2, -4.4], h: [0, 5.6], ridge: 8.6, roof: "lean", high: "n", bays: 6, win: { s: { ...lancet, y: 1.8, h: 2.8 }, w: { ...lancet, y: 1.8, h: 2.6 } }, top: "eaves", buttress: 0.7, skip: "n" },
      { u: [0.8, 10], v: [4, 10], h: [0, 13], ridge: 18, along: "v", bays: 2, win: high, ends: { n: { w: 3.8, y: 4, h: 8.6, lights: 3 } }, top: "eaves", buttress: 0.9, skip: "s" },
      { u: [0.8, 10.4], v: [-11.6, -4], h: [0, 13], ridge: 18, along: "v", bays: 2, win: high, ends: { s: { w: 3.8, y: 4, h: 8.6, lights: 3 } }, top: "eaves", buttress: 0.9, skip: "n" },
      { u: [10, 21.6], v: [-4.4, 4.4], h: [0, 13], ridge: 18.2, bays: 3, win: { ...high, y: 5.6, h: 5.6 }, ends: { e: { w: 4.8, y: 5, h: 9, lights: 5 } }, top: "eaves", buttress: 1.1 },
      { u: [10, 17.5], v: [4.4, 7.4], h: [0, 9.8], ridge: 12.4, roof: "lean", high: "s", bays: 2, win: { n: lancet, e: { ...lancet, n: 1 } }, top: "eaves", skip: "s" },
      { u: [10.4, 17.5], v: [-10, -4.4], h: [0, 4.6], ridge: 6.4, roof: "lean", high: "n", bays: 2, win: { s: { ...lancet, y: 1.4, h: 2.4 } }, top: "eaves", skip: "n" },
    ]), at = [5.4, 0.2];
    c.tower(at, { w: 9.4, z0: 12, z1: 30, top: "parapet", corners: 1.5, lines: [18.8, 20.6], lid: M.lead, stages: [{ y: 21.4, h: 7, w: 1.7, n: 2, lights: 2, kind: "bell", edge: 0.2 }] });
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pinnacle(d, [at[0] + x * 4.1, at[1] + y * 4.1], 1.15, 29.4, 9.4, GRAY.wall);
    spire(d, at, 4.3, 30.3, 66.6, { m: "stone #979187", trim: GRAY.trim, turn: 0, rows: [{ z: 30.6, h: 7, w: 2 }, { z: 41, h: 3.6, w: 1.2 }, { z: 49.6, h: 2.4, w: 0.8 }] }); d.pole(...at, 66.4, 68.2, "metal #6c6a5f");
  }),
  // A wide church of about 1900. Its tower carries four small spires.
  stdavid: box("w1346430261", "St David's Church", [-1777, 1156], 24.1, (d) => {
    const w = { w: 2.6, y: 3.6, h: 4.6, lights: 3, rise: 1.6 }, c = church(d, HERE, GRAY, [
      { u: [-23, 20], v: [-5, 5], h: [0, 10.6], ridge: 14.9, bays: 8, ends: { w: { w: 6, y: 3.6, h: 8.4, lights: 7 }, e: { w: 5, y: 5, h: 7.2, lights: 5 } }, buttress: 1.1, top: "parapet" },
      { u: [-23, 3.7], v: [5, 7.8], h: [0, 8.6], ridge: 9.8, roof: "lean", high: "s", bays: 6, win: { n: w }, buttress: 1, skip: "s" },
      { u: [-23, 2.5], v: [-8.6, -5], h: [0, 8.6], ridge: 9.8, roof: "lean", high: "n", bays: 6, win: { s: w }, buttress: 1, skip: "n" },
      { u: [2.5, 16.4], v: [-12.6, -5], h: [0, 5], ridge: 8, bays: 4, along: "u", win: { w: 1.4, y: 1.6, h: 2.2, lights: 2 }, skip: "n" },
      { u: [8.6, 13], v: [-9.4, -5], h: [0, 10], ridge: 13.4, along: "v", bays: 1, win: { w: 1.4, y: 6, h: 2.6, lights: 2 }, skip: "n" },
      { u: [13.6, 20], v: [5, 11.2], h: [0, 5.4], ridge: 6.4, roof: "lean", high: "s", bays: 2, win: { n: { w: 1.6, y: 1.8, h: 2.2, lights: 2 } }, skip: "s" },
      { u: [-25.8, -23], v: [-7.4, 7.4], h: [0, 4.4], ridge: 5, roof: "flat", bays: 1, win: { w: { w: 1.6, y: 1.4, h: 2.2, lights: 2, n: 5 } }, skip: "e" },
    ]), at = [8.8, 7.6], r = 4.1;
    c.tower(at, { w: 8.4, z1: 24, top: "parapet", corners: 1.3, lines: [10.6, 16], stages: [{ y: 6, h: 3.4, w: 1.4, sides: [0, 1, 2] }, { y: 17.2, h: 5.4, w: 1.3, n: 3, lights: 2, kind: "bell", edge: 0.18 }] });
    cap(d, at, 3.6, 24, 5, M.slate);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [at[0] + x * r * 0.84, at[1] + y * r * 0.84]; lathe(d, GRAY.wall, p, 8, [[1, 21], [1, 26.2]]); lathe(d, GRAY.trim, p, 8, [[1, 26], [1.2, 26.2], [1.2, 26.5], [0.9, 26.6]]); lathe(d, M.copper, p, 8, [[1, 26.5], [0.7, 27.6], [0.04, 29.8]]); }
  }),
  ststephen: box("w50365318", "St Stephen's Church", [-1188, 786], 33.6, (d) => {
    const w = { w: 1.9, y: 2.6, h: 3.6, lights: 3, rise: 0.9 }, c = church(d, HERE, RED, [
      { u: [-9.4, 9.2], v: [-6.7, -1.6], h: [0, 6.2], ridge: 9.4, bays: 5, win: { s: w }, ends: { e: { ...w, h: 4.2 } }, top: "battlements", buttress: 0.7, skip: "n" },
      { u: [-9.4, 9.8], v: [-1.6, 4.6], h: [0, 7.6], ridge: 11, bays: 5, ends: { e: { w: 3.4, y: 2.8, h: 5, lights: 4 }, w: { w: 3, y: 3, h: 4.6, lights: 3 } }, top: "eaves" },
      { u: [-8.6, 7.9], v: [4.6, 8.3], h: [0, 6.2], ridge: 8, roof: "lean", high: "s", bays: 4, win: { n: w }, top: "parapet", skip: "s" },
    ]);
    c.tower([-9.6, 4.4], { w: 4.6, l: 4.6, z1: 16.6, lines: [6.6, 11.4], stages: [{ y: 12.2, h: 2.4, w: 1.2, kind: "bell" }, { y: 7.6, h: 1.8, w: 0.9, sides: [1, 2] }], pins: 1.8 }); cap(d, [-9.6, 4.4], 2.2, 16.6, 1.6);
  }),
  sacredheart: box("w50362877", "Church of the Sacred Heart", [-1260, 503], 33.8, (d) => {
    const w = { w: 1.7, y: 2, h: 2.8, lights: 2 }, high = { w: 2, y: 8.4, h: 2.8, lights: 3, rise: 1.2 }, c = church(d, HERE, GRAY, [
      { u: [-20.6, 14.6], v: [-4.6, 4.2], h: [0, 12], ridge: 17, bays: 8, win: high, ends: { w: { w: 4.6, y: 5.4, h: 8.6, lights: 5 } }, top: "eaves" },
      { apse: [14.6, -0.2], r: 4.4, h: [0, 12], ridge: 16.4, sides: 5, win: { w: 1.3, y: 5, h: 5.6, lights: 2 }, top: "eaves", buttress: 0.8 },
      { u: [-12.6, 2.4], v: [4.2, 9.5], h: [0, 5.2], ridge: 8, roof: "lean", high: "s", bays: 4, win: { n: w }, buttress: 0.8, top: "eaves", skip: "s" },
      { u: [-19.6, 2.4], v: [-7.6, -4.6], h: [0, 5.6], ridge: 7.6, roof: "lean", high: "n", bays: 5, win: { s: w, w: { ...w, n: 1 } }, buttress: 0.8, top: "eaves", skip: "n" },
      { u: [2.4, 9], v: [4.2, 9.7], h: [0, 11.4], ridge: 15.4, along: "v", bays: 1, win: { ...high, y: 6.4 }, ends: { n: { w: 3.6, y: 4.4, h: 7, lights: 4 } }, top: "eaves", buttress: 0.9, skip: "s" },
      { u: [2.4, 9], v: [-10.2, -4.6], h: [0, 11.4], ridge: 15.4, along: "v", bays: 1, win: { ...high, y: 6.4 }, ends: { s: { r: 1.7, y: 9.2, spokes: 8 } }, top: "eaves", buttress: 0.9, skip: "n" },
      { u: [9, 16], v: [4.2, 9.5], h: [0, 5.6], ridge: 7.6, roof: "lean", high: "s", bays: 2, win: { n: w }, top: "eaves", skip: "s" },
      { u: [9, 16.8], v: [-10, -4.6], h: [0, 7], ridge: 8.6, roof: "lean", high: "n", bays: 2, win: { s: w }, top: "eaves", skip: "n" },
      { u: [3.4, 17.2], v: [-13.2, -10], h: [0, 4.2], ridge: 5.4, roof: "lean", high: "n", bays: 3, win: { s: { w: 1.1, y: 1, h: 1.8, lights: 1 } }, top: "eaves", skip: "n" },
    ]);
    // Its spire was planned but never built.
    c.tower([-16.4, 6.8], { w: 7, l: 6.6, z1: 21.6, top: "parapet", corners: 1.3, lines: [6.4, 12.8], stages: [{ y: 7.4, h: 3.6, w: 1.2, n: 2, sides: [1, 2] }, { y: 14, h: 5.6, w: 1.3, n: 2, kind: "bell", edge: 0.18 }], pins: 3 }); cap(d, [-16.4, 6.8], 3.1, 21.6, 1.2);
  }),
  // The clock on the red tower at the foot of Stepcote Hill has three figures over it, known as Matthew the Miller and his sons.
  marysteps: box("w177964268", "St Mary Steps", [-1530, 324], -4.3, (d) => {
    const w = { w: 2, y: 2, h: 2.8, lights: 3, rise: 0.8 }, c = church(d, HERE, RED, [
      { u: [-8.5, 7.7], v: [-1, 4.8], h: [0, 5.6], ridge: 8.4, bays: 4, win: { n: w }, ends: { w: { w: 2.8, y: 2, h: 4.2, lights: 4 }, e: { w: 2.8, y: 2, h: 4, lights: 4 } }, top: "eaves" },
      { u: [-4, 7.7], v: [-5.8, -1], h: [0, 5], ridge: 7, bays: 3, win: { s: w }, ends: { e: { w: 2.2, y: 1.8, h: 3, lights: 3 } }, top: "parapet", skip: "n" },
    ]); c.tower([-6.3, -3.7], { w: 4.6, l: 4.6, z1: 14, lines: [4.8, 10.2], stages: [{ y: 10.8, h: 2, w: 1.2, kind: "bell" }], pins: 1.4 }); cap(d, [-6.3, -3.7], 2.2, 14, 1.4);
    const s = side([-8.6, -6], [-4, -6]); clock(d, s, 2.3, 7, 1.05); d.k.slab(RED.trim, s, [[0.8, 8.2], [3.8, 8.2], [3.8, 9.5], [2.3, 10.3], [0.8, 9.5]], 0, 0.1); d.k.pane("stone #4c3a32", s, 1.1, 3.5, 8.3, 9.5, 0.12); for (const u of [1.6, 2.3, 3]) d.figure(...s.plan(u, 0.35), 8.3, u === 2.3 ? 1.35 : 1.1, "paint #b98a4a"); d.k.block(RED.trim, s, 0.8, 3.8, 8.05, 8.3, 0, 0.6);
  }),
  // The small old church at the corner of the Cathedral Close, beside Mol's Coffee House.
  stmartin: box("w177964266", "St Martin's Church", [-1193, 720], 26.2, (d) => {
    const w = { w: 1.8, y: 2, h: 3, lights: 3, rise: 0.8 }, c = church(d, HERE, { ...PALE, wall: "stone #a68f78" }, [
      { u: [-10.6, 3], v: [-3.4, 4.6], h: [0, 5.8], ridge: 9.4, bays: 3, win: { n: { ...w, n: 3 } }, ends: { w: { w: 4.4, y: 1.9, h: 5.6, lights: 5 } }, top: "eaves" },
      { u: [3, 10.6], v: [-2.6, 4.4], h: [0, 5], ridge: 7.8, bays: 2, win: { n: w }, ends: { e: { w: 2.6, y: 1.8, h: 3.4, lights: 3 } }, top: "eaves" },
    ]);
    c.tower([-2.6, 5.2], { w: 3.3, l: 3.3, z1: 15, lines: [6, 11], stages: [{ y: 11.6, h: 2, w: 0.9, kind: "bell" }], m: "stone #a68f78", trim: PALE.trim }); cap(d, [-2.6, 5.2], 1.6, 15, 1.2);
  }),
  // A chapel of 1870 with a stone spire at the corner toward the street.
  southernhay: box("w138011575", "Southernhay United Reformed Church", [-912, 794], 89.7, (d) => {
    const c = church(d, HERE, GRAY, [
      { u: [-12, 16.4], v: [-5.4, 8.6], h: [0, 11.4], ridge: 15.4, bays: 5, win: { w: 2, y: 5.8, h: 3.8, lights: 2 }, ends: { e: { w: 5.6, y: 5, h: 8, lights: 5 } }, buttress: 0.9, top: "eaves" },
      { u: [-16.8, -12], v: [-3, 8], h: [0, 9.6], ridge: 13, bays: 1, top: "eaves" },
      { u: [8.9, 14.6], v: [-9.4, -5.4], h: [0, 8.6], ridge: 10.4, along: "v", bays: 1, win: { e: { w: 1.4, y: 3, h: 2.6, lights: 2 } }, top: "eaves", skip: "n" },
    ]), at = [14.2, 7.4];
    c.tower(at, { w: 5.2, z1: 21, top: "parapet", corners: 0.9, lines: [8, 13.6], stages: [{ y: 14.6, h: 4.8, w: 1.4, n: 2, kind: "bell", edge: 0.16, lights: 1 }, { y: 4, h: 3, w: 1.3, sides: [0, 1] }] });
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pinnacle(d, [at[0] + x * 2.3, at[1] + y * 2.3], 0.5, 21, 4.4, GRAY.trim); spire(d, at, 2.3, 21, 41, { m: "stone #979187", trim: GRAY.trim, rows: [{ z: 21.4, h: 3.8, w: 1.2 }, { z: 28, h: 2, w: 0.7 }] });
  }),
  heavitree: box("w83210293", "St Michael and All Angels, Heavitree", [464, 362], 13.9, (d) => {
    const w = { w: 2.3, y: 2.6, h: 4.4, lights: 3, rise: 1.5 }, c = church(d, HERE, LIMESTONE, [
      { u: [-17, 13.6], v: [-1.6, 5.4], h: [0, 9.4], ridge: 13, bays: 7, top: "eaves" },
      { u: [-17, 13.6], v: [5.4, 9.8], h: [0, 7.4], ridge: 10.6, bays: 7, win: { n: w }, ends: { w: { ...w, h: 4.6 } }, top: "battlements", buttress: 0.8, skip: "s" },
      { u: [-17, 13.6], v: [-6.6, -1.6], h: [0, 7.4], ridge: 10.4, bays: 7, win: { s: w }, ends: { w: { ...w, h: 4.6 } }, top: "battlements", buttress: 0.8, skip: "n" },
      { u: [13.6, 19], v: [-7, 10.4], h: [0, 9], ridge: 13, along: "v", bays: 1, ends: { n: { w: 3.4, y: 3, h: 6.6, lights: 4 }, s: { w: 3.4, y: 3, h: 6.6, lights: 4 } }, top: "eaves", buttress: 0.9 },
      { u: [19, 24.8], v: [-1.8, 5.8], h: [0, 9], ridge: 13, bays: 1, win: { ...w, w: 1.8 }, ends: { e: { w: 4, y: 3.2, h: 7.4, lights: 5 } }, top: "eaves", buttress: 1 },
    ]);
    c.tower([-20.6, 2.2], { w: 7.6, z1: 28.4, corners: 1.4, lines: [8.4, 14.8, 20.6], pins: 5.2, stages: [{ y: 3.4, h: 4.4, w: 2.6, lights: 3, sides: [0, 1, 2, 3] }, { y: 10, h: 3, w: 1.3, sides: [1, 2, 3] }, { y: 21.6, h: 5.2, w: 1.7, n: 2, kind: "bell", edge: 0.16, transom: 0.5 }] }); cap(d, [-20.6, 2.2], 3.4, 28.4, 1.4);
    clock(d, side([-24.4, -1.75], [-16.8, -1.75]), 3.8, 17.8, 1.1);
  }),
  stthomas: box("w237866361", "St Thomas the Apostle", [-2055, -139], 38.1, (d) => {
    const w = { w: 2.2, y: 2, h: 3.2, lights: 3, rise: 1 }, c = church(d, HERE, RED, [
      { u: [-16, 2], v: [-2.4, 3.8], h: [0, 6], ridge: 8.6, bays: 5, ends: { w: { w: 3, y: 2.4, h: 4.4, lights: 3 } }, top: "eaves" },
      { u: [-15, 2], v: [3.8, 8.4], h: [0, 5], ridge: 7.6, bays: 5, win: { n: w }, ends: { w: { ...w, h: 3 } }, top: "parapet", buttress: 0.7, skip: "s" },
      { u: [-15, 2], v: [-7.4, -2.4], h: [0, 5], ridge: 7.4, bays: 5, win: { s: w }, ends: { w: { ...w, h: 3 } }, top: "parapet", buttress: 0.7, skip: "n" },
      { u: [2, 7.6], v: [-10.8, 13], h: [0, 8.6], ridge: 11.4, along: "v", bays: 3, ends: { n: { w: 3, y: 3, h: 5.4, lights: 3 }, s: { w: 3, y: 3, h: 5.4, lights: 3 } }, top: "parapet", buttress: 0.8 },
      { u: [7.6, 15], v: [-2.4, 5.4], h: [0, 8.6], ridge: 12.2, bays: 2, win: { ...w, y: 3.4 }, ends: { e: { w: 4, y: 3, h: 6.6, lights: 5 } }, top: "parapet", buttress: 0.8 },
      { u: [7.6, 13.6], v: [5.4, 10], h: [0, 7], ridge: 9.4, bays: 1, win: { n: w }, top: "parapet", skip: "s" },
      { u: [7.6, 14], v: [-7, -2.4], h: [0, 8], ridge: 10.6, bays: 1, win: { s: w }, top: "parapet", skip: "n" },
    ]);
    c.tower([-17.6, 1], { w: 5.2, z1: 19.2, corners: 1, lines: [6.4, 12.6], stages: [{ y: 2.6, h: 3, w: 1.8, lights: 3, sides: [2] }, { y: 13.6, h: 3.2, w: 1.6, kind: "bell", lights: 2 }], pins: 2 }); cap(d, [-17.6, 1], 2.4, 19.2, 1.4);
  }),
  topsham: box("w177547661", "St Margaret's Church, Topsham", [3319, -3820], 8.6, (d) => {
    const w = { w: 1.8, y: 2, h: 2.8, lights: 2, rise: 1.2 }, c = church(d, HERE, GRAY, [
      { u: [-16.2, 3], v: [-3.4, 4], h: [0, 9.6], ridge: 14.6, bays: 5, win: { w: 1.3, y: 6.8, h: 2, lights: 1 }, ends: { w: { w: 4.4, y: 4, h: 7.6, lights: 4 } }, top: "eaves" },
      { u: [-15.2, 2], v: [4, 9.9], h: [0, 5], ridge: 7.4, roof: "lean", high: "s", bays: 5, win: { n: w, w: { ...w, n: 1 } }, top: "eaves", buttress: 0.7, skip: "s" },
      { u: [-15.2, 2], v: [-8.5, -3.4], h: [0, 5], ridge: 8.4, roof: "lean", high: "n", bays: 5, win: { s: w, w: { ...w, n: 1 } }, top: "eaves", buttress: 0.7, skip: "n" },
      { u: [2.4, 9.6], v: [4, 16.2], h: [0, 9], ridge: 13.8, along: "v", bays: 2, win: w, ends: { n: { w: 3.6, y: 3.4, h: 6.4, lights: 4 } }, top: "eaves", buttress: 0.9, skip: "s" },
      { u: [2.4, 9.6], v: [-14, -3.4], h: [0, 9], ridge: 13.8, along: "v", bays: 2, win: w, ends: { s: { w: 3.6, y: 3.4, h: 6.4, lights: 4 } }, top: "eaves", buttress: 0.9, skip: "n" },
      { u: [9.6, 21], v: [-3.2, 4.2], h: [0, 7.6], ridge: 11.4, bays: 3, win: w, ends: { e: { w: 3.8, y: 3, h: 6, lights: 5 } }, top: "eaves", buttress: 0.9 },
      { u: [9.6, 19], v: [4.2, 10.2], h: [0, 6], ridge: 9.6, bays: 2, win: { n: w }, ends: { e: { ...w, h: 3.6 } }, top: "eaves", skip: "s" },
      { u: [9.6, 15.6], v: [-8.7, -3.2], h: [0, 5], ridge: 7, roof: "lean", high: "n", bays: 1, win: { s: w }, top: "eaves", skip: "n" },
    ]);
    c.tower([0.2, -14.2], { w: 5.3, l: 5.2, z1: 14.6, lines: [6, 10], m: RED.wall, trim: RED.trim, stages: [{ y: 10.6, h: 2.4, w: 1.4, kind: "bell" }, { y: 6.8, h: 1.8, w: 0.9, sides: [1, 2] }] }); cap(d, [0.2, -14.2], 2.4, 14.6, 1);
  }, { also: ["w1029030044"] }),
};
run(LIST);
