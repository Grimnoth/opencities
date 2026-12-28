// Draws the old churches of Cambridge, piece by piece: naves, aisles, towers and spires, as the laser scan of 2023 shows them.
// Run: node site/scripts/art/cambridge-churches.mjs places/gb/cambridge [name ...]
// Or, to look at one first: node site/scripts/art/cambridge-churches.mjs --save folder roundchurch
import { run } from "./cambridge.mjs";
import { C, M, around, lathe, mix, ngon, rad, tower, turret, upright } from "./cambridge-kit.mjs";
import { buttress, pinnacle, spire, tracery } from "./college-kit.mjs";

const { cos, max, min, round, sin } = Math;
const STONE = { wall: C.clunch, trim: C.trim, dark: C.worn, roof: M.lead }, BRICK = { wall: C.red, trim: "stone #ddd5c3", dark: C.dark, roof: "slate #666a70" }, GAULT = { wall: C.gault, trim: "stone #ddd5c3", dark: "brick #a99a72", roof: "slate #6b7077" };
/** Plans for one church: `at(u, v)` is u meters toward the altar and v to the left of it, from the spot `o` in the scan. */
const plan = (d, scan, o, turn, st) => {
  const a = turn * rad, at = (u, v) => scan(o[0] + cos(a) * u - sin(a) * v, o[1] + sin(a) * u + cos(a) * v), box = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  /**
   * One part with its own roof. `eave` and `ridge` are its heights, and the ridge runs along `along`. `low` hides the long walls under that height, and `bare` names sides without windows: 0 right, 1 altar, 2 left, 3 west. An aisle with only one bare side leans its roof on that side, unless it is `gabled`.
   */
  const wing = ([u0, u1], [v0, v1], eave, ridge, { along = "u", gabled = false, low: under = 0, bare = [], bay = 4.2, w = 2, lights = 2, top = "battlements", ends = 5, m = st.wall, roof = st.roof, buttresses = 0.7, spikes = 0, fill, door } = {}) => {
    const lean = !gabled && along === "u" && bare.includes(0) !== bare.includes(2) ? (bare.includes(0) ? 0 : 2) : null, plan = box(u0, u1, v0, v1), z = eave - (top === "eaves" ? 0 : 0.1);
    for (const [i, f] of around(plan).entries()) {
      const low = i % 2 ? 0 : under, gable = lean === null && ridge > eave + 1 && (along === "u") === (i % 2 === 1), y0 = max(0, low), tall = eave - y0, holes = [];
      if (!bare.includes(i) && tall > 1.6) {
        const n = gable ? 1 : max(1, round(f.long / bay)), wide = gable ? min(f.long * 0.5, w * 1.9) : min(w, (f.long / n) * 0.62), l = gable ? ends : lights;
        for (let j = 0; j < n; j++) { const c = (f.long * (j + 0.5)) / n, h = { u0: c - wide / 2, u1: c + wide / 2, y0: y0 + tall * (low ? 0.2 : gable ? 0.3 : 0.27), y1: eave - (low ? 0.35 : 0.7), deep: 0.45, arch: true, rise: min(wide * 0.75, tall * 0.4) }; h.fill = fill?.(f, l) ?? (gable && wide > 3 ? upright(d, f, { lights: l, m: st.trim, across: [0.5] }) : tracery(d, f, { lights: l, m: st.trim, transom: tall > 7 ? 0.5 : 0 })); if (door === i && j === 0) Object.assign(h, { u0: c - 0.8, u1: c + 0.8, y0: 0, y1: 2.8, rise: 0.9, fill: (g, e) => d.k.pane(M.door, f, g.u0, g.u1, g.y0, g.y1, e) }); holes.push(h); }
        if (buttresses && !low) for (let j = 0; j <= n; j++) buttress(d, f, max(0.4, min(f.long - 0.4, (f.long * j) / n)), 0, eave, { ...st, wall: m, buttress: buttresses, pinnacle: spikes });
      }
      d.k.wall(m, f, 0, f.long, low ? low - 1 : -1.5, eave, 0, holes); for (const h of holes) d.k.block(st.trim, f, h.u0 - 0.15, h.u1 + 0.15, h.y0 - 0.2, h.y0, 0, 0.14);
      if (!low) d.band(f, 0, f.long, -1.5, 0.6, 0.14, st.dark, [1, 1]);
      if (gable) { const c = f.long / 2; d.k.slab(m, f, [[0, z], [f.long, z], [c, ridge + 0.3]], -0.4, 0.004); for (const u of [0, f.long]) d.bar(st.trim, [...f.plan(u, -0.2), z], [...f.plan(c, -0.2), ridge + 0.35], 0.5, 0.16); d.k.block(st.trim, f, c - 0.07, c + 0.07, ridge + 0.3, ridge + 1.3, -0.27, -0.13); d.k.block(st.trim, f, c - 0.3, c + 0.3, ridge + 0.85, ridge + 0.99, -0.27, -0.13); }
      else if (lean !== null && i % 2) { const inner = (i === 1) === (lean === 2), e = inner ? f.long : 0; d.k.slab(m, f, [[0, z], [f.long, z], [e, ridge + 0.15]], -0.4, 0.004); d.bar(st.trim, [...f.plan(f.long - e, -0.2), z + 0.1], [...f.plan(e, -0.2), ridge + 0.2], 0.5, 0.16); }
      else if (i !== lean) { if (top === "battlements") { d.band(f, 0, f.long, eave - 0.12, eave + 0.08, 0.14, st.trim, [1, 1]); d.battlements(f, 0, f.long, eave, { h: 0.55, low: 0.45, w: 0.95, gap: 0.65, m, cap: st.trim }); } else if (top === "parapet") d.parapet(f, 0, f.long, eave, eave + 0.7, { m, cap: st.trim }); else d.band(f, 0, f.long, eave - 0.2, eave, 0.2, st.trim, [1, 1]); }
    }
    const p = (u, v, y) => [...at(u, v), y], e = top === "eaves" ? 0.3 : 0;
    if (lean !== null) { const [a, b, hi, lo] = lean === 2 ? [v0, v1, ridge, eave] : [v1, v0, ridge, eave]; d.roof(roof, p(u0, a, lo), p(u1, a, lo), p(u1, b, hi), p(u0, b, hi)); }
    else if (ridge <= eave + 0.05) d.k.lid(roof, plan, eave - 0.05);
    else if (along === "u") { const c = (v0 + v1) / 2; d.roof(roof, p(u0, v0 - e, z), p(u1, v0 - e, z), p(u1, c, ridge), p(u0, c, ridge)); d.roof(roof, p(u1, v1 + e, z), p(u0, v1 + e, z), p(u0, c, ridge), p(u1, c, ridge)); }
    else { const c = (u0 + u1) / 2; d.roof(roof, p(u0 - e, v0, z), p(c, v0, ridge), p(c, v1, ridge), p(u0 - e, v1, z)); d.roof(roof, p(u1 + e, v0, z), p(c, v0, ridge), p(c, v1, ridge), p(u1 + e, v1, z)); }
    return plan;
  };
  /** A square tower with its middle at (u, v). */
  const rise = (u, v, w, z1, o = {}) => tower(d, { at: at(u, v), turn: (turn + 180) * rad, w, z0: -1.5, z1, m: st.wall, trim: st.trim, lines: [z1 * 0.36, z1 * 0.68], stages: [{ y: z1 * 0.42, w: w * 0.2, h: z1 * 0.13, lights: 1 }, { y: z1 * 0.73, w: w * 0.32, h: z1 * 0.19, lights: 2, kind: "bell" }], arch: { w: w * 0.3, h: z1 * 0.2, y: 0, sides: [0] }, ...o });
  return { at, box, wing, rise, turn: a };
};
/** Round arches in the Norman way, on both sides of a wall that bends. */
const norman = (d, f, y0, y1, w) => { const c = f.long / 2; return { u0: c - w / 2, u1: c + w / 2, y0, y1, deep: 0.5, arch: true, fill: (h, e) => d.k.pane(M.glass, f, h.u0, h.u1, h.y0, h.y1, e) }; };

const LIST = {
  greatstmarys: ["w26344507", "Great St Mary's", [2, 0], [-457, 482.5], 2.5, STONE, ({ wing, rise }) => {
    const wide = { bay: 5.2, w: 3.2, lights: 4 }; wing([-10.6, 10.6], [-5, 5], 15.9, 16.9, { low: 10.6, bay: 2.7, w: 2, lights: 3, bare: [1, 3], roof: M.lead }); wing([-19.5, 16.8], [5, 11.6], 9.5, 10.6, { ...wide, bare: [0], ends: 4 }); wing([-19.5, 17.2], [-11, -5], 9.5, 10.6, { ...wide, bare: [2], ends: 4 }); wing([10.6, 25], [-4.9, 4.9], 11, 11.8, { ...wide, w: 4.2, lights: 5 }); wing([-11.5, -7.8], [-13.6, -11], 4.8, 5, { along: "v", bare: [1, 3], door: 0, buttresses: 0 });
    rise(-15.7, 0, 9.4, 28.8, { turrets: { r: 1.25, up: 4.6, cap: "battlements" }, corners: 0, lines: [9.6, 17.4], stages: [{ y: 11, w: 3.4, h: 5.2, lights: 4, sides: [0] }, { y: 19.4, w: 2.3, h: 6.6, lights: 3, kind: "bell", transom: 0.5 }], arch: { w: 2.4, h: 4.4, y: 0, sides: [0] } });
  }],
  benet: ["w134521042", "St Bene't's Church", [1.5, -0.5], [-463.3, 302], 0, STONE, ({ wing, rise }, d) => {
    wing([2.8, 20], [-3.6, 4], 9.6, 10.6, { low: 6.4, bay: 3.4, w: 1.5, bare: [1, 3] }); wing([-1.5, 14.6], [4, 9.8], 5.8, 7.4, { bare: [0] }); wing([-1.5, 14.6], [-9, -3.6], 5.6, 6.6, { bare: [2] }); wing([14.6, 22.8], [-6.4, 4], 7, 9.5, { top: "parapet" }); wing([14.8, 18.2], [-18, -6.4], 5.4, 8.2, { along: "v", top: "eaves", roof: C.tile, m: C.red, w: 1.1, buttresses: 0, bare: [0, 2] });
    // The tower is the oldest building in town, with long and short stones at its corners.
    const w = 5.6, t = rise(0, 0, w, 19.6, { top: "parapet", lines: [9.2, 14.6], stages: [{ y: 10.6, w: 0.6, h: 1.7, lights: 1, wheel: false }], arch: null }); for (const f of t.walls) { for (let y = 0, i = 0; y < 18.8; i++) { const h = i % 2 ? 0.35 : 1.05, l = i % 2 ? 0.95 : 0.42; for (const u of [0, f.long - l]) d.k.block(C.trim, f, u, u + l, y, y + h, 0, 0.06); y += h + 0.03; } for (const [c, s] of [[f.long / 2, 1], [f.long / 2 - 1.75, 0.72], [f.long / 2 + 1.75, 0.72]]) for (const g of s === 1 ? [-0.36, 0.36] : [0]) { d.k.pane("slate #453f38", f, c + g - 0.26 * s, c + g + 0.26 * s, 15.2, 15.2 + 2.1 * s, 0.03); d.k.block(C.trim, f, c + g - 0.42 * s, c + g + 0.42 * s, 15.2 + 2.1 * s, 15.5 + 2.1 * s, 0, 0.1); } for (const g of [-0.8, 0.8]) d.k.hoop(C.trim, f, [f.long / 2 + g * 1.1, 18.2], [[0.34, 0.08], [0.2, 0.08]], 12); }
  }],
  botolph: ["w59620751", "St Botolph's Church", [-2, -0.5], [-482.6, 164.6], 10.7, STONE, ({ wing, rise }) => {
    wing([2.8, 21.6], [-3.7, 3.7], 9, 12, { low: 6.6, bay: 3.8, w: 1.3, bare: [1, 3], top: "parapet" }); wing([1.6, 21.6], [3.7, 7.4], 4.7, 6.8, { bare: [0] }); wing([1.6, 21.6], [-7.4, -3.7], 4.7, 6.8, { bare: [2] }); wing([21.6, 32.4], [-3.7, 3.7], 7.4, 11, { roof: C.tile, top: "eaves" }); wing([22, 31], [3.7, 7.6], 4.8, 5.8, { bare: [0] }); wing([9.4, 13], [-10.4, -7.4], 3.4, 4.6, { along: "v", bare: [1, 3], door: 0, buttresses: 0 });
    rise(0, 0, 5.7, 16.6, { corners: 1, pins: 2.6 });
  }],
  littlestmarys: ["w104421677", "Little St Mary's", [2, -2.5], [-464, 21.8], 22.3, STONE, ({ wing }) => {
    wing([-16, 16.4], [-5.1, 5.1], 9.9, 15.6, { bay: 5.2, w: 3.3, lights: 4, ends: 6, roof: C.tile, top: "parapet", buttresses: 1.1 }); wing([-23, -16], [-6.5, 5.5], 3.2, 3.2, { buttresses: 0, bay: 3, w: 0.9, lights: 1 }); wing([-6.5, 3], [-11, -5.1], 4.6, 6.2, { bare: [2] }); wing([6, 14], [-8, -5.1], 5, 5.6, { bare: [2] });
  }],
  edward: ["w26344576", "St Edward King and Martyr", [2, 0.5], [-449.5, 407.6], 1.5, STONE, ({ wing, rise }) => {
    wing([2.6, 15.4], [-3.4, 3.4], 8.6, 11.3, { low: 6.4, bay: 3, w: 1.2, bare: [1, 3], top: "parapet" }); wing([15.4, 25], [-3.4, 3.4], 7.6, 10.3, { low: 0, bare: [0, 2] }); wing([1.5, 13.5], [3.4, 8.6], 4.7, 6.8, { bare: [0] }); wing([1.5, 13.5], [-7.4, -3.4], 4.6, 6.6, { bare: [2] }); wing([13.5, 24.6], [3.4, 11.4], 5.6, 7, { bare: [0], w: 2.6, lights: 3 }); wing([13.5, 24.6], [-8.2, -3.4], 5.4, 6.4, { bare: [2], w: 2.6, lights: 3 });
    rise(0, 0, 5.8, 17.8, { corners: 0.8 });
  }],
  michael: ["w95406730", "St Michael's", [1.5, 1], [-452, 558], -2, STONE, ({ wing, rise }) => {
    wing([-15, 15], [-4.6, 4.6], 8.7, 11.3, { low: 6.7, bay: 3.8, w: 1.4, top: "parapet", ends: 5, bare: [3] }); wing([-15, 13.6], [4.6, 9.2], 4.9, 6.9, { bare: [0], w: 2.4, lights: 3 }); wing([-9.8, 13.6], [-9.2, -4.6], 4.9, 6.9, { bare: [2], w: 2.4, lights: 3 }); wing([-14, -10.4], [9.2, 11.8], 3.2, 4.4, { along: "v", bare: [1, 3], door: 2, buttresses: 0 });
    rise(-12.6, -6, 5.2, 15.6, { corners: 0.8 });
  }],
  holytrinity: ["w26269190", "Holy Trinity Church", [1.5, 0], [-330.2, 543], 14, STONE, ({ at, wing, rise, turn }, d) => {
    const flat = { bay: 3.6, w: 2.1, lights: 3 }; wing([2, 8.8], [-4.4, 4.4], 10.6, 11.1, { ...flat, low: 6.9, bare: [1, 3] }); wing([8.8, 17.3], [-13.2, 12.6], 10.6, 11.1, { ...flat, along: "v", bay: 4.2, w: 2.7, transom: 0.5 }); wing([17.3, 28.4], [-4.2, 4.2], 10.6, 11.1, flat); wing([-1.6, 8.8], [4.4, 10.4], 5.8, 6.7, { bare: [0, 1] }); wing([-1.6, 8.8], [-9.8, -4.4], 5.8, 6.7, { bare: [1, 2] });
    rise(0, 0, 4.7, 17.2, { corners: 0.8, top: "parapet", pins: 1.8 }); spire(d, at(0, 0), 1.95, 17.2, 33.5, { m: C.cream, trim: C.trim, turn, rows: [{ z: 18.6, h: 2.6, w: 0.9 }, { z: 24.6, h: 1.6, w: 0.6 }] });
  }],
  andrewgreat: ["w135595981", "St Andrew the Great", [-0.5, -0.5], [-218, 446.3], 16, STONE, ({ wing, rise }) => {
    const tall = { w: 2.3, lights: 3, top: "battlements" }; wing([-9, 13], [-3.6, 3.6], 9.4, 12.4, { low: 7, bare: [0, 2, 3], ...tall, ends: 5 }); wing([-17, 12], [3.6, 9.6], 7, 9.6, { ...tall, bare: [0], ends: 3, gabled: true }); wing([-8.4, 12], [-9.2, -3.6], 7, 9.6, { ...tall, bare: [2, 3], ends: 3, gabled: true }); wing([-17, -8.4], [-9.2, -5.6], 5, 5.6, { bare: [1] });
    rise(-13.4, -1.6, 6.8, 20.6, { corners: 1, turrets: { r: 0.6, up: 1.5, cap: "battlements" } });
  }],
  allsaints: ["w93900071", "All Saints' Church", [2, 1], [-107.1, 805.8], -14.5, STONE, ({ at, wing, rise, turn }, d) => {
    const tall = { w: 2, lights: 3, roof: C.tile, top: "eaves" }; wing([-29.4, -4], [-3.7, 4.2], 10.3, 16.2, { ...tall, bare: [1], ends: 5 }); wing([-31, 2.5], [-10.4, -3.7], 8.4, 14.6, { ...tall, bare: [2], ends: 4, gabled: true }); wing([4, 9.6], [-3.8, 3.8], 9.2, 13.6, { ...tall, bare: [3], ends: 5 }); wing([-28.6, -25], [4.2, 7], 3.2, 5, { along: "v", ...tall, bare: [1, 3], door: 2, buttresses: 0 });
    rise(0, 0, 8.2, 24.4, { corners: 1.4, pins: 3.2, lines: [9.6, 16.4], stages: [{ y: 11.4, w: 1.1, h: 3, lights: 1, n: 2 }, { y: 17.2, w: 1.7, h: 5.4, lights: 2, kind: "bell", n: 2 }], arch: null }); spire(d, at(0, 0), 3.3, 24.2, 53, { m: C.clunch, trim: C.trim, turn, rows: [{ z: 25.6, h: 4.4, w: 1.4 }, { z: 34, h: 2.6, w: 0.9 }, { z: 41.5, h: 1.7, w: 0.6 }] });
  }],
  clement: ["w172399445", "St Clement's Church", [2.5, 1.5], [-484.5, 900], 28, STONE, ({ wing, rise }) => {
    wing([2.4, 18.4], [-3.8, 3.8], 9.4, 10.2, { low: 7.3, bay: 3.2, w: 1.4, bare: [1, 3] }); wing([0, 18], [3.8, 9.6], 5.4, 7.2, { bare: [0] }); wing([0, 17], [-9.4, -3.8], 5.4, 7.2, { bare: [2] }); wing([18.4, 30.4], [-3.2, 3.2], 6.8, 10, { top: "eaves", m: C.gault, roof: "slate #6b7077" });
    rise(0, 0, 4.9, 15, { m: C.cream, corners: 0.7, pins: 1.8 });
  }],
  giles: ["w127761106", "St Giles' Church", [2, 0], [-685.5, 1141.5], 35.5, GAULT, ({ at, wing }, d) => {
    wing([-16.8, 16.8], [-6.2, 6.2], 12.6, 21, { low: 8.4, bay: 3.8, w: 1.4, lights: 2, top: "eaves", bare: [3] }); wing([-17.4, -16.8], [-6.2, 6.2], 12.6, 21, { ends: 6, bare: [0, 1, 2], buttresses: 0 }); wing([-16.8, 7], [6.2, 10.6], 4.6, 8.2, { bare: [0], top: "eaves", w: 1.6 }); wing([-16.8, 4], [-10.6, -6.2], 4.6, 8.2, { bare: [2], top: "eaves", w: 1.6 }); wing([7, 15.4], [6.2, 12], 7.4, 11, { bare: [0], top: "eaves", gabled: true }); wing([4, 13.4], [-11.4, -6.2], 7, 10.6, { bare: [2], top: "eaves", gabled: true });
    const c = at(6, 0); lathe(d, "slate #6b7077", c, 4, [[1.1, 20], [1.1, 23.2], [1.4, 23.3], [0.06, 27]], 35.5 * rad); 
  }],
  peter: ["w127812958", "St Peter's Church", [1, 0.5], [-759.5, 1121], 15, STONE, ({ at, wing, rise, turn }, d) => {
    wing([2, 11.8], [-3.1, 3.1], 4.7, 8.8, { roof: C.tile, top: "eaves", w: 1, lights: 2, ends: 2, buttresses: 0 }); rise(0, 0, 4.2, 10.4, { top: "parapet", lines: [7], stages: [{ y: 7.8, w: 0.9, h: 1.8, lights: 2, kind: "bell" }], arch: null }); spire(d, at(0, 0), 1.75, 10.4, 18.6, { m: C.clunch, trim: C.trim, turn, rows: [{ z: 11.2, h: 1.7, w: 0.7 }] });
  }],
  martyrs: ["w33167535", "Our Lady and the English Martyrs", [0, -1], [168.9, -259.1], -60, { ...STONE, wall: C.cream }, ({ at, wing, rise, turn }, d) => {
    const tall = { w: 2.4, lights: 3, top: "parapet", roof: "slate #6d6f70" }, big = { ...tall, w: 3.4, ends: 7 }; wing([-31.5, -5], [-5.1, 5.1], 15.2, 21.2, { ...big, low: 8.4, bay: 4.4, w: 2.4, bare: [1] }); wing([-26, -5], [5.1, 9.4], 6.4, 8.2, { ...tall, bare: [0, 1] }); wing([-22, -5], [-9.4, -5.1], 6.4, 8.2, { ...tall, bare: [1, 2] }); wing([-4.7, 4.7], [5, 14], 15.2, 21, { ...big, along: "v", ends: 6, bare: [0], spikes: 2.6 }); wing([-4.7, 4.7], [-14, -5], 15.2, 21, { ...big, along: "v", ends: 6, bare: [2], spikes: 2.6 }); wing([-32.4, -23.4], [-17, -5.1], 13.4, 19.2, { ...big, along: "v", ends: 5, bare: [2] }); wing([-32, -23.4], [5.1, 7], 13, 13, { ...tall, bare: [0, 2] });
    // The altar stands in a rounded end.
    wing([5, 11.5], [-4.8, 4.8], 14.8, 20.4, { ...tall, bare: [1, 3] }); const end = Array.from({ length: 8 }, (_, i) => { const a = (-90 + (180 * i) / 7) * rad; return at(11.5 + cos(a) * 4.8, sin(a) * 4.8); }), faces = around(end).slice(0, 7); for (const f of faces) { d.k.wall(C.cream, f, 0, f.long, -1.5, 14.8, 0, [{ u0: f.long / 2 - 0.6, u1: f.long / 2 + 0.6, y0: 6.6, y1: 13.6, deep: 0.4, arch: true, rise: 1, fill: tracery(d, f, { lights: 2, m: C.trim }) }]); d.parapet(f, 0, f.long, 14.8, 15.5, { m: C.cream, cap: C.trim }); buttress(d, f, 0, 0, 14.6, { ...STONE, wall: C.cream, buttress: 0.9, pinnacle: 2.4 }); d.roof(tall.roof, [...f.plan(0), 14.8], [...f.plan(f.long), 14.8], [...at(11.5, 0), 20.4]); }
    wing([-1, 9], [-24, -14], 5.4, 7.4, { ...tall, bare: [2], w: 1.4, buttresses: 0, gabled: true });
    // A square lantern over the crossing, and the tall tower with its spire at the street corner.
    rise(0, 0, 10, 27.6, { m: C.cream, arch: null, lines: [20.6], stages: [{ y: 21.6, w: 1.9, h: 4.8, lights: 2, n: 3 }], turrets: { r: 0.95, up: 3.4, cap: "spire" } });
    const t = at(-29.4, 11.4); tower(d, { at: t, turn: (180 - 60) * rad, w: 8.6, z0: -1.5, z1: 34, m: C.cream, trim: C.trim, corners: 1.6, lines: [8.6, 18.6, 32.4], arch: { w: 2.4, h: 5, y: 0, sides: [0] }, stages: [{ y: 10.4, w: 1.5, h: 5.6, lights: 2, n: 1 }, { y: 20.2, w: 1.9, h: 11.2, lights: 2, kind: "bell", n: 2, transom: 0.5, edge: 0.16 }], pins: 7.5, mids: 1, top: "open" });
    spire(d, t, 3.6, 33.8, 65, { m: C.cream, trim: C.trim, turn, rows: [{ z: 35.4, h: 5.4, w: 1.6 }, { z: 45, h: 3, w: 1 }, { z: 53, h: 2, w: 0.7 }] });
  }],
  paul: ["w40964578", "St Paul's Church", [1.5, -1.5], [290.3, -386.5], 33, BRICK, ({ wing, rise }) => {
    wing([3.2, 27.4], [-4.6, 4.6], 10.6, 12.8, { low: 8.2, bay: 3.6, w: 1.5, bare: [1, 3], top: "parapet" }); wing([2, 27.4], [4.6, 9.6], 6, 8, { bare: [0], w: 1.7 }); wing([2, 27.4], [-9.6, -4.6], 6, 8, { bare: [2], w: 1.7 }); wing([27.4, 39], [-6.6, 6.6], 8, 11.6, { top: "parapet", ends: 5 }); wing([14, 22], [9.6, 14], 5, 8, { along: "v", bare: [0], top: "eaves" }); wing([15, 24], [-14.4, -9.6], 5, 8, { along: "v", bare: [2], top: "eaves" });
    rise(0, 0, 6.8, 21.8, { turrets: { r: 0.85, up: 2.4, cap: "battlements" } });
  }],
  christchurch: ["w137145303", "Christ Church", [2.5, 0], [573.7, 762.2], 97, BRICK, ({ wing, at }, d) => {
    wing([-14.6, 14.6], [-5.9, 5.9], 14, 15.6, { low: 9.4, bay: 4.2, w: 2, bare: [], ends: 5 }); wing([-13.8, 13.6], [5.9, 10.4], 6.4, 9, { bare: [0], w: 1.8 }); wing([-13.8, 13.6], [-10.4, -5.9], 6.4, 9, { bare: [2], w: 1.8 }); wing([14.6, 20], [-6, 6], 3.4, 3.6, { bay: 3, w: 1, lights: 1, buttresses: 0 });
    for (const [u, v] of [[-14.6, -5.9], [14.6, -5.9], [14.6, 5.9], [-14.6, 5.9]]) turret(d, at(u, v), 0.85, -1.5, 16.4, { m: BRICK.wall, trim: BRICK.trim, cap: "dome", lines: [6, 12] });
  }],
  downingplace: ["w141330781", "Downing Place United Reformed Church", [-1, 0], [-152, 238.5], 17.5, BRICK, ({ wing, at }, d) => {
    wing([-8.6, 9.2], [-8.6, 8.8], 7.4, 7.4, { top: "parapet", w: 1.8 }); wing([-5, 5], [-9.4, 18.4], 9.2, 16.4, { along: "v", ends: 5, top: "eaves", roof: C.tile, bare: [1, 3], w: 2.4 }); wing([-9.4, 10.2], [-5, 5], 9.2, 16.4, { ends: 5, top: "eaves", roof: C.tile, bare: [0, 2], w: 2.4 }); wing([-13, -8.6], [2, 13], 3.6, 3.8, { bay: 3, w: 1.2, buttresses: 0 });
    lathe(d, M.lead, at(0, 0), 8, [[0.8, 15.6], [0.8, 18], [1, 18.1], [0.05, 21.5]]);
  }],
  wesley: ["w100355822", "Wesley Methodist Church", [1.5, 1.5], [128.5, 711], 72, BRICK, ({ wing }) => {
    wing([-14.6, 13.6], [-5.6, 5.6], 8.5, 12.6, { bay: 4.4, w: 2.2, lights: 3, ends: 6, top: "parapet" }); wing([-26, -9], [5.6, 13.4], 5.8, 8.6, { w: 1.4, buttresses: 0, top: "eaves" }); wing([-15.4, -8], [-16, -5.6], 5.8, 8.8, { along: "v", w: 1.4, buttresses: 0, top: "eaves" }); wing([-26, -14.6], [-3.4, 5.6], 7, 10.2, { w: 1.4, buttresses: 0, top: "eaves" });
  }],
};
/** The Round Church: a Norman ring around a taller drum, both under pointed roofs, with three gabled aisles to the east. */
function roundchurch(d, scan) {
  const st = { ...STONE, wall: "ashlar #c4b698", roof: "slate #8d8270" }, { at, wing } = plan(d, scan, [-400.9, 833.8], 20, st), c = scan(-415.9, 826.8), n = 16, m = st.wall, t = C.trim;
  wing([-14.5, 0], [2.7, 8.2], 5.6, 9.5, { top: "eaves", bare: [0, 3], w: 1.8, ends: 3, gabled: true }); wing([-11, 0.4], [-2.7, 2.7], 5.8, 9.6, { top: "eaves", bare: [0, 2, 3], ends: 5 }); wing([-12, 0], [-8.2, -2.7], 5.4, 8.9, { top: "eaves", bare: [2, 3], w: 1.8, ends: 3, gabled: true });
  const skin = (r, y0, y1, w, h0, h1) => { for (const f of around(ngon(c, r, n))) { const h = norman(d, f, h0, h1, w); d.k.wall(m, f, 0, f.long, y0, y1, 0, [h]); d.dress(f, h, 0, { m: t, frame: 0.18, sill: true }); d.band(f, 0, f.long, y1 - 0.3, y1, 0.22, t, [0.2, 0.2]); } };
  skin(7.3, -1.5, 4.7, 0.95, 1.7, 3.7); skin(4.3, 6.8, 11.3, 0.8, 8.5, 10.4); for (const f of around(ngon(c, 7.3, n))) d.band(f, 0, f.long, -1.5, 0.5, 0.16, C.worn, [0.2, 0.2]);
  lathe(d, st.roof, c, n, [[7.6, 4.65], [4.3, 8.1]]); lathe(d, st.roof, c, n, [[4.65, 11.25], [0.1, 15.6]]); d.k.turned("gold #b99650", ...c, [[0.05, 15.4], [0.05, 16.6], [0.02, 16.7]], 5);
  // The door faces the street, under four rings of carved arches.
  const f = around(ngon(c, 7.3, n)).reduce((a, b) => (a.out[0] < b.out[0] ? a : b)), u = f.long / 2; d.k.block(m, f, u - 1.9, u + 1.9, -1.5, 4.1, -0.3, 0.75); d.k.slab(st.roof, f, [[u - 2.1, 4.1], [u + 2.1, 4.1], [u, 5.4]], -0.3, 0.85); for (const [r, o, k] of [[1.35, 0.76, t], [1.05, 0.79, m], [0.78, 0.82, M.door]]) d.k.slab(k, f, [[u - r, 0], [u + r, 0], [u + r, 2.1], ...Array.from({ length: 9 }, (_, i) => [u + r * cos(i * 22.5 * rad), 2.1 + r * sin(i * 22.5 * rad)])], 0.5, o);
  turret(d, scan(-417, 837.2), 1.15, -1.5, 9.6, { m, trim: t, cap: "battlements", lines: [5.4] });
}

const NOTE = "The walls, roofs, tower and their heights are from the laser scan of 2023. The windows, battlements and carving are typical for the kind of church, and estimated.";
await run({
  roundchurch: { building: "w92878394", name: "Round Church", step: [0, -1], notes: NOTE, draw: roundchurch },
  ...Object.fromEntries(Object.entries(LIST).map(([key, [building, name, step, o, turn, st, draw]]) => [key, { building, name, step, notes: NOTE, draw: (d, at) => draw(plan(d, at, o, turn, st), d) }])),
});
