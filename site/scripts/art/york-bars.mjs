// The gates of York's city walls, drawn in code: Micklegate, Bootham, Monk, Walmgate and Fishergate Bar.
// Run: node site/scripts/art/york-bars.mjs places/gb/york [micklegate-bar]
// Plans are from OpenStreetMap, heights from the Environment Agency's laser scan. Arches, turrets, shields and windows follow
// openly licensed photos on Geograph. u runs out of the city, v to the left of it.
import { M, around, box, ring, side, york } from "./york-kit.mjs";

const { stone, trim, worn, dark, pane, lead, oak } = M, [folder, only] = process.argv.slice(2);
const RED = "paint #a5382c", GOLD = "paint #c79a3a", WHITE = "paint #e4e1d6", FRAME = "paint #cfcbbf";
const NOTES = "The plan is from OpenStreetMap, and the height of the tower and its turrets is measured from the Environment Agency's laser scan. Arches, windows, shields and moldings are estimated from openly licensed photos on Geograph. The statues are simple shapes.";

/** Tools for one gate. Faces of a box run: 0 = right side, 1 = front, 2 = left side, 3 = back. */
function gate() {
  const d = york(), { k } = d;
  const slit = (f, c, y, h = 1.3, cross = false) => { k.pane(dark, f, c - 0.11, c + 0.11, y, y + h, 0.03); if (cross) k.pane(dark, f, c - 0.42, c + 0.42, y + h * 0.5, y + h * 0.5 + 0.2, 0.03); };
  const light = (f, c, y, w, h) => ({ u0: c - w / 2, u1: c + w / 2, y0: y, y1: y + h, deep: 0.35, fill: (q, e) => k.pane(pane, f, q.u0, q.u1, q.y0, q.y1, e) });
  /** A road through the gate, with a vault. Both ends are cut by the same opening. */
  const road = (c, w, h, rise, deep) => ({ u0: c - w / 2, u1: c + w / 2, y0: 0, y1: h, arch: true, rise, deep, open: true });
  /** A round turret that hangs from a corner, with battlements and a figure on top. */
  const bartizan = ([u, v], r, low, high, facing, { figure = true, foot = 1.4, merlon = 1.1 } = {}) => {
    k.turned(trim, u, v, [[r * 0.35, low - foot], [r * 0.7, low - foot * 0.55], [r * 0.75, low - foot * 0.5], [r * 1.05, low - 0.1], [r * 1.05, low + 0.12], [r, low + 0.16]], 16);
    k.turned(stone, u, v, [[r, low], [r, high - merlon]], 16); k.turned(trim, u, v, [[r, high - merlon - 0.5], [r * 1.08, high - merlon - 0.4], [r, high - merlon - 0.25]], 16);
    around(ring([u, v], r, 16)).forEach((f, i) => { const y = high - merlon; k.block(stone, f, 0, f.long, y, y + 0.35, -0.35, 0); d.back(stone, f, 0, f.long, y, y + 0.35, -0.35); if (i % 4 < 2) { k.block(stone, f, 0, f.long, y + 0.35, high, -0.35, 0); d.back(stone, f, 0, f.long, y + 0.35, high, -0.35); } });
    k.lid(lead, ring([u, v], r * 0.99, 16), high - merlon - 0.1); const a = (facing * Math.PI) / 180, f = side([u + Math.cos(a) * r + Math.sin(a), v + Math.sin(a) * r - Math.cos(a)], [u + Math.cos(a) * r - Math.sin(a), v + Math.sin(a) * r + Math.cos(a)]);
    slit(f, 1, low + (high - low) * 0.3, 1.5, true);
    if (figure) person([u + Math.cos(a) * r * 0.75, v + Math.sin(a) * r * 0.75], high - 0.05);
  };
  const person = ([u, v], y) => k.turned(trim, u, v, [[0.2, y], [0.24, y + 0.5], [0.3, y + 1], [0.12, y + 1.2], [0.15, y + 1.35], [0.02, y + 1.55]], 8);
  const shield = (f, c, y, m = RED, s = 1) => { d.k.slab(m, f, [[c - 0.4 * s, y + 0.35 * s], [c, y - 0.5 * s], [c + 0.4 * s, y + 0.35 * s], [c + 0.4 * s, y + 0.55 * s], [c - 0.4 * s, y + 0.55 * s]], 0, 0.12); k.block(GOLD, f, c - 0.06 * s, c + 0.06 * s, y - 0.25 * s, y + 0.45 * s, 0.12, 0.15); };
  const roof = (plan, y, h = 1.6) => { k.lid(lead, plan, y - 0.15); for (const f of around(plan)) { d.back(stone, f, 0, f.long, y - 0.2, y, -0.45); d.battlements(stone, f, 0, f.long, y, { low: h * 0.42, h: h * 0.58, w: 1.4, gap: 0.8 }); } };
  return Object.assign(d, { slit, light, road, bartizan, person, shield, crown: roof });
}

const BARS = {
  "micklegate-bar": async () => {
    const d = gate(), { k } = d, plan = box(-4.7, 5.2, -3.9, 3.9), H = 13.6; // Kings and queens enter York here.
    around(plan).forEach((f, i) => {
      const m = f.long / 2, holes = i === 1 ? [d.road(m, 3.7, 4.7, 1.85, 5), d.light(f, m, 6.6, 0.35, 1.2), d.light(f, m - 1, 10.6, 0.5, 1.2), d.light(f, m + 1, 10.6, 0.5, 1.2)] : i === 3 ? [d.road(m, 3.7, 4.7, 1.85, 4.9), ...[-1.9, 0, 1.9].flatMap((c) => [d.light(f, m + c, 6.4, 0.8, 1.5), d.light(f, m + c, 10, 0.8, 1.5)])] : [d.light(f, m - 1.5, 6.6, 0.5, 1.3), d.light(f, m + 2, 10.2, 0.5, 1.3)];
      k.wall(stone, f, 0, f.long, 0, H, 0, holes); for (const y of i === 1 ? [5.7, 12.9] : [12.9]) d.band(trim, f, 0, f.long, y, 0.35, 0.18);
      if (i === 1) { for (const c of [1.1, f.long - 1.1]) { d.buttress(worn, f, c, 1.8, [[1.6, 0.9], [7.2, 0.35]]); d.slit(f, c, 5.4, 1.7); } d.shield(f, m, 9.4, GOLD, 1.2); d.shield(f, m - 1.3, 9.2, RED); d.shield(f, m + 1.3, 9.2, RED); d.slit(f, m - 1.9, 8, 1.2, true); d.slit(f, m + 1.9, 8, 1.2, true); k.block(WHITE, f, m - 0.45, m + 0.45, 5, 5.75, 0, 0.25); }
    });
    d.crown(plan, H, 1.5); for (const v of [-3.7, 3.7]) d.bartizan([5, v], 1.45, 7.6, 16.6, 0); d.person([5, 0], H + 1.5);
    return { d, home: [53.955863, -1.09088], turn: 235, name: "Micklegate Bar", building: "w28759787", gate: { width: 3.6, height: 4.6, ends: [[-6.2, 0], [6.7, 0]] } };
  },
  "monk-bar": async () => {
    const d = gate(), { k } = d, c = -0.4, plan = box(-8.2, 1, c - 4.1, c + 4.1), H = 14.8; // The tallest, with four floors.
    around(plan).forEach((f, i) => {
      const m = f.long / 2, holes = i === 1 ? [d.road(m, 3.8, 4.9, 1.9, 4.6), d.light(f, m - 1, 7.2, 0.4, 1.3), d.light(f, m + 1, 7.2, 0.4, 1.3), d.light(f, m, 12, 0.6, 1.3)] : i === 3 ? [d.road(m, 3.8, 4.9, 1.9, 4.6), ...[-1.8, 1.8].flatMap((q) => [d.light(f, m + q, 6.6, 1, 1.7), d.light(f, m + q, 11, 0.9, 1.6)])] : [d.light(f, 2.4, 6.8, 0.4, 1.3), d.light(f, 6, 6.8, 0.4, 1.3), d.light(f, 3.6, 11, 0.4, 1.3)];
      k.wall(stone, f, 0, f.long, 0, H, 0, holes); for (const y of [5.8, 10.2, 14]) d.band(trim, f, 0, f.long, y, 0.35, 0.16);
    });
    // Two buttresses carry an arch and a gallery in front, from which stones could be dropped.
    const front = side([1, c - 4.1], [1, c + 4.1]), m = front.long / 2;
    for (const v of [c - 3.1, c + 3.1]) d.prism(stone, null, box(1, 2.1, v - 1, v + 1), 0, 11.6);
    const face = side([2.1, c - 2.1], [2.1, c + 2.1]), arch = { u0: 0.02, u1: face.long - 0.02, y0: 8, y1: 10.8, arch: true, rise: 2.05, deep: 1.05, open: true }; k.wall(stone, face, 0, face.long, 8, 11.6, 0, [arch]);
    k.lid(M.path, box(1, 2.1, c - 4.1, c + 4.1), 11.6); { const e = side([2.1, c - 4.1], [2.1, c + 4.1]); d.battlements(stone, e, 0, e.long, 11.6, { low: 0.7, h: 0.6, w: 0.9, gap: 0.7 }); }
    d.shield(front, m, 6.6, RED, 1.1); d.shield(front, m - 1.8, 9.2, RED, 0.8); d.shield(front, m + 1.8, 9.2, RED, 0.8);
    d.crown(plan, H, 1.5); for (const v of [c - 3.6, c + 3.6]) d.bartizan([1.6, v], 1.45, 10.4, 18.6, 0, { figure: false }); for (const [u, v] of [[2, c - 4.2], [2, c + 4.2], [1.2, c]]) d.person([u, v], v === c ? H + 1.4 : 18.5);
    return { d, home: [53.962766, -1.078534], turn: 57.8, name: "Monk Bar", building: "w25950009", gate: { width: 3.7, height: 4.8, ends: [[-9.8, c], [3.4, c]] } };
  },
  "bootham-bar": async () => {
    const d = gate(), { k } = d, plan = box(-4.9, 4.2, -4.2, 4.2), H = 11.9; // It stands where the Romans had their gate.
    around(plan).forEach((f, i) => {
      const m = f.long / 2, holes = i === 1 ? [d.road(m, 4, 4.9, 2, 4.6), d.light(f, m - 0.5, 7, 0.4, 0.95), d.light(f, m + 0.5, 7, 0.4, 0.95), d.light(f, m - 1.2, 10.4, 0.5, 0.9), d.light(f, m + 1.2, 10.4, 0.5, 0.9)] : i === 3 ? [d.road(m, 4, 4.9, 2, 4.5), ...[-1.9, 0, 1.9].map((q) => d.light(f, m + q, 7.6, 0.8, 1.7))] : [d.light(f, m, 7.4, 0.5, 1.4)];
      k.wall(stone, f, 0, f.long, 0, H, 0, holes); for (const y of i === 1 ? [5.4, 6.4, 11.3] : [11.3]) d.band(trim, f, 0, f.long, y, 0.35, 0.18);
      if (i === 1) { for (const c of [0.85, f.long - 0.85]) d.buttress(worn, f, c, 1.7, [[2, 1.7], [4.4, 1.3], [6.6, 0.7]]); d.shield(f, m, 10, GOLD, 1.1); d.shield(f, m - 0.9, 8.9, RED, 0.75); d.shield(f, m + 0.9, 8.9, RED, 0.75); }
    });
    d.crown(plan, H, 1.4); for (const v of [-3.9, 3.9]) d.bartizan([3.9, v], 1.45, 8.9, 14.4, 0, { figure: false }); d.person([4, 0], H + 1.3);
    return { d, home: [53.96272, -1.085054], turn: 140, name: "Bootham Bar", building: "w28759622", gate: { width: 3.9, height: 4.8, ends: [[-6.2, 0], [6, 0]] } };
  },
  "walmgate-bar": async () => {
    const d = gate(), { k } = d, body = box(-11.6, -3.6, -4, 4), H = 9.8; // The only gate in England that still has the walled yard in front.
    around(body).forEach((f, i) => {
      const m = f.long / 2; k.wall(stone, f, 0, f.long, 0, H, 0, i === 1 ? [d.road(m, 3.8, 4.4, 1.9, 4), d.light(f, m - 1.2, 6.6, 0.5, 1.2), d.light(f, m + 1.2, 6.6, 0.5, 1.2)] : i === 3 ? [d.road(m, 3.8, 4.4, 1.9, 4)] : [d.light(f, m, 6.4, 0.6, 1.4)]); d.band(trim, f, 0, f.long, 5.4, 0.35, 0.16);
      if (i === 1) d.shield(f, m, 8.6, RED, 1);
    });
    d.crown(body, H, 1.4); for (const v of [-3.6, 3.6]) d.bartizan([-3.6, v], 1.4, 8, 13.4, 0, { figure: false });
    // A timber house of about 1590 on two stone columns, on the side of the city.
    const house = box(-14.2, -11.6, -3.6, 3.6); k.lid(oak, house, 4.2, true); k.lid(lead, house, 10.2);
    around(house).forEach((f, i) => { if (i === 1) return; const m = f.long / 2, n = i === 3 ? [m] : []; k.wall(WHITE, f, 0, f.long, 4.2, 10.2, 0, n.flatMap((c) => [5.4, 8.3].map((y) => ({ ...d.light(f, c, y, 2.7, 1.2), fill: (q, e) => { k.pane(pane, f, q.u0, q.u1, q.y0, q.y1, e); for (let j = 1; j < 8; j++) k.block(WHITE, f, q.u0 + j * 0.34 - 0.035, q.u0 + j * 0.34 + 0.035, q.y0, q.y1, e, e + 0.08); k.block(WHITE, f, q.u0, q.u1, y + 0.57, y + 0.64, e, e + 0.08); } })))); for (const y of [4.4, 7.3, 10.1]) k.block(FRAME, f, 0, f.long, y - 0.15, y + 0.15, 0, 0.16); for (const u of [0.15, f.long - 0.15]) k.block(FRAME, f, u - 0.14, u + 0.14, 4.4, 10.1, 0, 0.1); k.block(FRAME, f, 0, f.long, 11, 11.15, -0.1, 0.06); d.back(FRAME, f, 0, f.long, 11, 11.15, -0.1); for (let u = 0.1; u < f.long; u += 0.42) k.block(FRAME, f, u - 0.06, u + 0.06, 10.2, 11, -0.08, 0.04); });
    for (const v of [-3.1, 3.1]) k.turned(trim, -13.8, v, [[0.42, 0], [0.42, 0.4], [0.3, 0.5], [0.27, 3.6], [0.42, 3.8], [0.42, 4.2]], 14);
    // The yard: two long walls and a front gate with turrets.
    const yard = [[box(-3.6, 11.2, -4.4, -3), 0], [box(-3.6, 11.2, 2.9, 4.3), 0]]; for (const [p] of yard) { d.prism(stone, M.path, p, 0, 4.4); const [a, , b] = around(p); for (const f of p[0][1] < 0 ? [a] : [b]) d.battlements(stone, f, 0, f.long, 4.4, { low: 0.6, h: 0.6, w: 1.2, gap: 0.8 }); }
    const front = box(10.6, 12.6, -4.4, 4.3); around(front).forEach((f, i) => { const m = f.long / 2; k.wall(stone, f, 0, f.long, 0, 5.2, 0, i % 2 ? [d.road(m, 4, 4.4, 3, 1)] : []); d.battlements(stone, f, 0, f.long, 5.2, { low: 0.5, h: 0.6, w: 1, gap: 0.7 }); if (i === 1) d.shield(f, m, 5.2, RED, 0.8); }); k.lid(M.path, front, 5.1);
    for (const v of [-4, 3.9]) d.bartizan([12.2, v], 1.05, 4.2, 7.4, 0, { figure: false, merlon: 0.8, foot: 1 });
    // The yard is about a meter south of the outline on the map.
    return { d, home: [53.955188 - 0.84 / 111320, -1.070723 - 0.54 / 65500], turn: -33, name: "Walmgate Bar", building: "r1755286", gate: { width: 3.6, height: 4.2, ends: [[-15.4, 0], [14, 0]] } };
  },
  "fishergate-bar": async () => {
    const d = gate(), { k } = d, plan = box(-1.5, 1.7, -4.6, 3.6); // Bricked up from 1489 to 1827.
    around(plan).forEach((f, i) => { const m = f.long / 2; k.wall(stone, f, 0, f.long, 0, 5.4, 0, i % 2 ? [d.road(m, 3.2, 4.2, 2.4, 1.6), ...[-2.9, 2.9].map((c) => ({ u0: m + c - 0.5, u1: m + c + 0.5, y0: 0, y1: 2.3, arch: true, rise: 0.5, deep: 0.5, fill: (q, e) => k.pane(dark, f, q.u0, q.u1, q.y0, q.y1, e) }))] : []); if (i === 1) d.shield(f, m, 5, RED, 0.7); }); d.crown(plan, 5.4, 1.3);
    return { d, home: [53.954001, -1.075252], turn: 275.5, name: "Fishergate Bar", building: "w127257924", gate: { width: 3, height: 4, ends: [[-2.7, -0.5], [2.9, -0.5]] } };
  },
};
for (const [id, draw] of Object.entries(BARS)) {
  if (only && only !== id) continue;
  const { d, home, turn, name, building, gate: g } = await draw(), a = (turn * Math.PI) / 180, spot = ([u, v]) => { const x = u * Math.cos(a) - v * Math.sin(a), y = u * Math.sin(a) + v * Math.cos(a); return [+(home[0] + y / 111320).toFixed(6), +(home[1] + x / (111320 * Math.cos((home[0] * Math.PI) / 180))).toFixed(6)]; };
  if (process.env.KEEP) process.env.KEEP = `/tmp/w/${id}.glb`;
  await d.place(folder, { home, turn, id, name, building, gates: [{ ...g, ends: g.ends.map(spot) }], notes: NOTES });
}
