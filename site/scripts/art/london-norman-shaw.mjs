// Draws the two Norman Shaw Buildings, once New Scotland Yard: striped brick over a stone base, with round corner turrets.
//   node site/scripts/art/london-norman-shaw.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, mix, side } from "./london-kit.mjs";

const ZERO = 4.72, STREET = 5, LOW = STREET - 1.5, STONE = 13.9, EAVES = 29.6; // The map's ground, the street, the top of the stone base, and the gutters.
const B = { ...M, brick: "brick #9a4e38", stone: "stone #b9b2a3", trim: "stone #d4cdbd", slate: "slate #4f545b" };
const { PI, cos, sin } = Math;

/** The shared pieces, for one drawing. */
function parts(d) {
  const { k } = d;
  /** White stone stripes that run around the brick. */
  const stripes = (f, a, b, y0, y1, holes = [], from = 0) => d.courses(B.trim, f, a, b, y0, y1, { pitch: 1.08, joint: 0.36, out: 0.04, from, holes });
  const wall = (f, { n = Math.max(1, Math.round(f.long / 3.6)), e = [1, 1], arch = false } = {}) => {
    const at = bays(0.6, f.long - 0.6, n), grey = at.flatMap((u) => [d.hole(f, u, 1.35, 6, 7.9, { rows: 4 }), d.hole(f, u, 1.35, 9.8, 12.3, { rows: 5 })]);
    k.wall(B.stone, f, 0, f.long, LOW, STONE, 0, grey); d.band(f, 0, f.long, STONE - 0.2, STONE + 0.15, 0.2, B.trim, e); d.band(f, 0, f.long, LOW, STREET + 0.7, 0.2, B.stone, e);
    const top = [{ y: [15, 17.8], w: 1.4, at, rows: 5, m: B.trim, hood: "flat" }, { y: [19.6, 22.6], w: 1.4, at, rows: 5, m: B.trim, hood: arch ? "seg" : undefined }, { y: [24.9, 27.5], w: 1.4, at, rows: 5, arch, m: B.trim }], holes = d.front(f, 0, f.long, STONE, EAVES - 0.9, top, { m: B.brick });
    stripes(f, 0, f.long, 14.4, 28.6, holes.map((h) => ({ ...h, u0: h.u0 - 0.24, u1: h.u1 + 0.24, y0: h.y0 - 0.25, y1: h.y1 + 0.25 })));
    d.cornice(f, 0, f.long, EAVES, { out: 0.95, h: 1.1, m: B.trim, teeth: 0.75, ends: e });
  };
  /** A tall gable with stripes, and a stone frame, a curved top and an obelisk at its peak. */
  const gable = (a, b, high) => {
    const f = side(a, b), c = f.long / 2, rise = high - EAVES, wide = (y) => c * (1 - (y - EAVES) / rise);
    k.slab(B.brick, f, [[0, EAVES], [f.long, EAVES], [c, high]], -0.5, 0); for (let y = EAVES + 0.5; y < high - 3; y += 1.08) { const w = wide(y + 0.35); k.block(B.trim, f, c - w, c + w, y, y + 0.36, 0, 0.04); }
    for (const g of [-1, 1]) { const p = (t, up) => f.at(c + g * c * (1 - t), mix(EAVES, high, t) + up, 0.1); d.k.s.bar(B.trim, p(0, 0.1), p(0.86, 0.1), -0.32, 0.32); }
    for (const [u, y] of [[-3.2, 30.6], [0, 30.6], [3.2, 30.6]]) { const h = { u0: c + u - 0.55, u1: c + u + 0.55, y0: y, y1: y + 2 }; k.pane(B.glass, f, h.u0, h.u1, h.y0, h.y1, 0.06); d.dress(f, h, 0.04, { m: B.trim }); k.pane(B.white, f, c + u - 0.04, c + u + 0.04, y, y + 2, 0.08); }
    k.block(B.trim, f, c - 1.75, c + 1.75, high - 4.4, high + 0.4, -0.7, 0.35); k.hoop(B.door, f, [c, high - 1.9], [[0.7, 0.37], [0.01, 0.37]], 14); k.hoop(B.trim, f, [c, high - 1.9], [[0.95, 0.35], [0.95, 0.5], [0.7, 0.5], [0.7, 0.36]], 14); for (const g of [-1, 1]) d.column(f, c + g * 1.4, 0.5, high - 4.2, high + 0.1, 0.2, { m: B.trim, trim: B.trim, n: 9 });
    d.pediment(f, c, 1.75, high + 0.4, 1, -0.7, 0.4, { curved: true, m: B.trim, trim: B.trim, thick: 0.3, out: 0.3 }); const [x, , z] = f.at(c, 0, -0.2); k.turned(B.trim, x, -z, [[0.5, high + 1.4], [0.5, high + 1.9], [0.3, high + 2], [0.1, high + 4.8], [0.01, high + 5]], 4);
  };
  /** A steep slate roof with dormers. */
  const roof = (u0, u1, v0, v1, high, along, { dormers = [], hip = 0 } = {}) => {
    d.ridged(B.slate, u0, u1, v0, v1, EAVES + 0.05, high, { along, hip, wall: B.brick, cap: B.lead });
    for (const [a, b] of dormers) { const f = side(a, b), n = Math.max(1, Math.round(f.long / 3.8)); for (const u of bays(0.8, f.long - 0.8, n)) d.dormer(f, u, 1.7, EAVES + 0.3, EAVES + 2.6, -0.9, -4, { m: B.trim, trim: B.trim, top: "tri" }); }
  };
  /** A striped chimney stack. */
  const stack = (u, v, w, l, high) => { d.box(B.brick, u - w / 2, u + w / 2, v - l / 2, v + l / 2, 31, high - 1); for (const f of around(box(u - w / 2, u + w / 2, v - l / 2, v + l / 2))) stripes(f, 0, f.long, 33, high - 1.2); d.box(B.trim, u - w / 2 - 0.25, u + w / 2 + 0.25, v - l / 2 - 0.25, v + l / 2 + 0.25, high - 1, high - 0.6); d.box(B.brick, u - w / 2 - 0.1, u + w / 2 + 0.1, v - l / 2 - 0.1, v + l / 2 + 0.1, high - 0.6, high); for (let i = 0; i < 6; i++) k.turned(B.pot, u + (w > l ? mix(-0.4, 0.4, i / 5) * w : 0), v + (w > l ? 0 : mix(-0.4, 0.4, i / 5) * l), [[0.17, high], [0.15, high + 0.7]], 6); };
  /** A round turret that grows out of the corner above the ground floor. */
  const turret = (u, v, r = 2.5) => {
    k.turned(B.stone, u, v, [[0.4, 10.4], [1.2, 11.4], [1.3, 11.8], [2, 12.8], [2.1, 13.2], [r + 0.15, 14], [r + 0.15, 14.4], [r, 14.5]], 24);
    const ring = Array.from({ length: 16 }, (_, i) => [u + (r / cos(PI / 16)) * cos((i * PI) / 8), v + (r / cos(PI / 16)) * sin((i * PI) / 8)]);
    for (const [i, f] of around(ring).entries()) {
      const holes = i % 2 ? [] : [[15.2, 17.4], [19.8, 22.2], [25, 27.2]].map(([a, b]) => d.hole(f, f.long / 2, 0.72, a, b, { cols: 2, rows: 4, deep: 0.15 })); k.wall(B.brick, f, 0, f.long, 14.4, EAVES - 0.9, 0, holes); stripes(f, 0, f.long, 14.8, 28.6, holes); for (const h of holes) for (const y of [h.y0 - 0.3, h.y1]) k.block(B.trim, f, 0, f.long, y, y + 0.3, 0, 0.09);
      d.cornice(f, 0, f.long, EAVES, { out: 0.55, h: 1, m: B.trim, teeth: 0.45, ends: [0.2, 0.2] }); k.wall(B.trim, f, 0, f.long, EAVES, 32.6, 0, i % 2 ? [] : [d.hole(f, f.long / 2, 0.72, 30.3, 32, { cols: 2, rows: 3, deep: 0.15 })]); d.cornice(f, 0, f.long, 33, { out: 0.4, h: 0.5, m: B.trim, ends: [0.2, 0.2] });
    }
    d.dome(B.lead, u, v, r + 0.1, 33, 2.4, { n: 24, steps: 7, stop: 0.95 }); d.ball(u, v, 35.2, 0.3, B.lead); k.turned(B.lead, u, v, [[0.06, 35.8], [0.02, 37]], 5);
  };
  return { wall, gable, roof, stack, turret };
}

const north = (d) => {
  const { wall, gable, roof, stack, turret } = parts(d), U = [-27.4, 24.2], V = [-15.8, 23.8], court = box(-11, 7.4, -5.4, 14.6), plan = box(...U, ...V);
  around(plan).forEach((f, i) => wall(f, { arch: i % 2 === 1 })); for (const f of around([...court].reverse())) wall(f, { e: [-1, -1] }); d.deck(B.lead, plan, [court], EAVES + 0.02); d.k.lid(B.dark, court, STREET + 0.1); d.box(B.lead, -9, 6, 2, 11, STREET, 11.5);
  roof(U[0], -8.4, ...V, 38.8, "v", { dormers: [[[U[0], V[1] - 5], [U[0], V[0] + 5]], [[-8.4, V[0] + 9], [-8.4, V[1] - 9]]] }); roof(7.2, U[1], ...V, 38.3, "v", { dormers: [[[U[1], V[0] + 5], [U[1], V[1] - 5]]] });
  roof(-14, 13, V[0], -5.4, 35.6, "u", { dormers: [[[-9, V[0]], [8, V[0]]]] }); roof(-14, 13, 14.6, V[1], 35.6, "u", { dormers: [[[8, V[1]], [-9, V[1]]]] });
  for (const [a, b, h] of [[U[0], -8.4, 38.8], [7.2, U[1], 38.3]]) { gable([a, V[0]], [b, V[0]], h); gable([b, V[1]], [a, V[1]], h); }
  for (const [u, v] of [[-19.4, 13.8], [-19.4, -5.4], [16.6, 12.6], [16.6, -6]]) stack(u, v, 2.8, 2.2, 44.6); for (const [u, v] of [[-10, 17], [4.6, 17], [-10, -9], [4.6, -9]]) stack(u, v, 2.2, 1.8, 40.6);
  for (const u of U) for (const v of V) turret(u + (u < 0 ? 0.6 : -0.6), v + (v < 0 ? 0.6 : -0.6));
  // The main door, with a stone frame and a curved hood.
  const f = side([U[0], V[0]], [U[1], V[0]]), c = f.long / 2, { k } = d; k.block(B.trim, f, c - 2.2, c + 2.2, STREET, 10.4, 0, 0.5); k.pane(B.door, f, c - 0.95, c + 0.95, STREET, 8.6, 0.54); for (const g of [-1, 1]) d.column(f, c + g * 1.6, 0.75, STREET, 9.4, 0.3, { m: B.trim, trim: B.trim, n: 12 }); k.block(B.trim, f, c - 2.3, c + 2.3, 9.4, 10.4, 0, 1.2); d.pediment(f, c, 2.2, 10.4, 1, 0, 1.1, { curved: true, m: B.trim, trim: B.trim, thick: 0.3, out: 0.3 });
};
const south = (d) => {
  const { wall, gable, roof, stack, turret } = parts(d), plan = [[-18.2, -45], [8.2, -45], [8.2, -55.2], [-4.9, -55.2], [-4.9, -62.2], [24.2, -62.2], [24.2, -35.4], [-18.2, -35.4]];
  around(plan).forEach((f, i) => wall(f, { arch: i === 5, e: [i === 2 || i === 1 ? -1 : 1, i === 0 || i === 1 ? -1 : 1] })); d.deck(B.lead, plan, [], EAVES + 0.02);
  roof(8.2, 24.2, -62.2, -35.4, 38.4, "v", { dormers: [[[24.2, -57], [24.2, -40]]] }); roof(-18.2, 14, -45, -35.4, 36, "u", { dormers: [[[7, -35.4], [-14, -35.4]]] }); roof(-4.9, 14, -62.2, -55.2, 34.6, "u"); gable([8.2, -62.2], [24.2, -62.2], 38.4); gable([24.2, -35.4], [8.2, -35.4], 38.4); gable([-18.2, -35.4], [-18.2, -45], 36);
  stack(15.6, -44.4, 3.8, 2.4, 44.6); stack(15.2, -58.6, 2.6, 2, 43); stack(10.4, -47.4, 2.2, 2, 40.6); stack(-7.6, -42, 2.6, 1.8, 40.8); stack(5, -41.4, 2.2, 1.8, 40);
  turret(23.6, -36); turret(23.6, -61.6);
};

await landmark(north, {
  zero: ZERO, turn: -3.24, building: "r78294", id: "norman-shaw-north", name: "Norman Shaw Buildings (North)", at: [51.502211, -0.124578], notes: "Plan and heights are from the Environment Agency's laser scans. The fronts are estimated from photos, and the sides that photos don't show follow them.",
  parts: [{ draw: south, building: "w139806330", id: "norman-shaw-south", name: "Norman Shaw Buildings (South)" }],
});
