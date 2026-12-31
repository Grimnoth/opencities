// Draws the Four Seasons houses in San Francisco: four Victorian houses of the 1890s at 1315 to 1335 Waller Street, each painted and carved for a season.
//   node site/scripts/art/four-seasons-houses.mjs places/us/san-francisco     puts them on the map
//   node site/scripts/art/four-seasons-houses.mjs --save out.glb              only saves the drawing
// Plans, roofs, turrets and stairs: the 2023 laser scan of the US Geological Survey (CA_SanFrancisco_1_B23). Outlines and map ids: OpenStreetMap.
// Fronts and colors: openly licensed photos on Wikimedia Commons, named in places/us/san-francisco/SOURCES.md.
// A plan counts meters from `AT`: u runs east along Waller Street and v north toward it. Heights are meters above the sea, as in the scan.
import { box, landmark, moved, side } from "./london-kit.mjs";
import { clear, sanFrancisco } from "./san-francisco.mjs";
import { GLASS, carving, orient, ramp, simplest, tools } from "./victorian-kit.mjs";

const { PI, cos, sin, abs, hypot } = Math;
const AT = [37.769063, -122.445541], TURN = 8.5;

// ---------- Colors ----------
const WHITE = "paint #dedbd0", CREAM = "paint #d8d0b8", ROOF = "slate #6d6962", STEP = "concrete #bab6ab", GOLD = "paint #c39a45", IRON = "metal #2c2e30", STONE = "concrete #8b8984", RED = "paint #6a2b29";

/** The four houses from east to west. `u` holds their sides, `ridge` the ridge as [u, height], `street` the sidewalk in front, and `rear` the lower parts behind as [u0, u1, v0, top]. */
const HOUSES = [
  { no: 1315, u: [6.42, 13.75], ridge: [10.12, 104.62], street: 90.8, body: "paint #2e3a55", trim: WHITE, frieze: "paint #1f4d59", leaf: WHITE, edge: "paint #5f9278", gable: "paint #22405a", panel: "paint #8dbba2", porch: "paint #1f4d59", stair: STEP, rear: [[8.7, 11.7, -9.6, 101.6], [8.7, 13, -11.3, 98.4]], art: "snow", window: "balcony" },
  { no: 1321, u: [-1.15, 6.3], ridge: [2.3, 104.4], street: 90.75, body: "paint #6f6a5e", trim: "paint #a99f92", frieze: "paint #665650", leaf: "paint #cbbfac", edge: "paint #6e5a50", gable: "paint #66645a", panel: "paint #5d6257", porch: "paint #8a8a5c", stair: "concrete #a8482f", rear: [[-1.1, 6.1, -10.6, 101.2]], art: "basket", window: "pair", turret: [0.3, 3.7] },
  { no: 1327, u: [-8.65, -1.25], ridge: [-4.75, 104.3], street: 90.6, body: "paint #93a08c", trim: CREAM, frieze: "paint #7d8f86", leaf: "paint #d3cdb6", edge: "paint #73584e", gable: "paint #86a096", panel: "paint #5f8577", porch: "paint #93a08c", stair: STEP, rear: [[-6.3, -2.1, -10.4, 101.2], [-8.6, -6.3, -11.2, 98]], art: "sheaf", window: "single" },
  { no: 1333, u: [-16.25, -8.75], ridge: [-12.5, 104.25], street: 90.35, body: RED, trim: CREAM, frieze: RED, leaf: GOLD, edge: CREAM, gable: RED, panel: "paint #7d3a33", porch: RED, stair: STEP, rear: [[-13.8, -8.8, -10.4, 96.7], [-13.8, -9, -12, 94.3]], art: "scroll", window: "two", turret: [-14.9, 3.7] },
];
/** The street side: the walls stand at FRONT, the porch door at DOOR behind it, and the main roof ends at BACK. */
const FRONT = 5.35, DOOR = 3.9, BACK = -7.55, FLOOR = 93.25, BELT = 97.05, EAVE = 100.75;

function house(d, h) {
  const { k } = d, t = tools(d), [west, east] = h.u, W = east - west, f = side([east, FRONT], [west, FRONT]), door = moved(f, DOOR - FRONT), { body, trim, leaf } = h, G = h.street, [ru, top] = h.ridge, apex = east - ru, foot = (u) => top - abs(u - ru) - 0.02, bottom = G - 2, CANT = 1.2;

  // ---------- The house behind the front ----------
  for (const [u, g] of [[west, side([west, FRONT], [west, BACK])], [east, side([east, BACK], [east, FRONT - 1.15])]]) t.boards(body, g, 0, g.long, bottom, foot(u) - 0.05);
  for (const u of [west, east]) { const w = Math.sign(u - ru), e = u + w * 0.1, z = foot(e); d.roof(ROOF, [e, BACK - 0.15, z], [e, FRONT + 0.62, z], [ru, FRONT + 0.62, top], [ru, BACK - 0.15, top]); d.roof(ROOF, [e, BACK - 0.15, z], [ru, BACK - 0.15, top], [ru, BACK - 0.15, top - 0.12], [e, BACK - 0.15, z - 0.12]); }
  k.block(ROOF, side([ru - 0.1, FRONT + 0.6], [ru - 0.1, BACK]), 0, FRONT + 0.6 - BACK, top - 0.05, top + 0.07, -0.2, 0);
  { const b = side([west, BACK], [east, BACK]), low = Math.min(foot(west), foot(east)) - 0.05, hs = [0.25, 0.75].map((q) => t.window(b, W * q, 1, 98.6, 100.1, trim)); k.wall(body, b, 0, W, bottom, low, 0, hs); for (const o of hs) t.frame(b, o, trim); k.slab(body, b, orient([[0, low], [W, low], [W, foot(east)], [ru - west, top - 0.05], [0, foot(west)]]), -0.1, 0); }
  for (const [u0, u1, v0, z] of h.rear) { const b = side([u0, v0], [u1, v0]), l = side([u0, BACK], [u0, v0]), r = side([u1, v0], [u1, BACK]), o = t.window(b, b.long / 2, 1.1, z - 2.2, z - 0.8, trim); for (const g of [l, r]) k.pane(body, g, 0, g.long, bottom, z, 0); t.boards(body, b, 0, b.long, bottom, z, [o]); t.frame(b, o, trim); k.lid("slate #77736c", box(u0 - 0.1, u1 + 0.1, v0 - 0.15, BACK), z); }

  const { blade, branch, scroll, garland } = carving(d);
  const carve = h.no === 1333 ? garland : scroll;

  // ---------- The gable ----------
  const g = moved(f, 0.3), E = EAVE + 0.12, slope = 1, half = Math.min(apex, W - apex), high = top - E, inner = high - 0.62, tri = (r) => [[apex - r, E], [apex + r, E], [apex, E + r * slope]], fit = (r) => orient(tri(r).map(([u, y]) => [Math.max(0, Math.min(W, u)), y])), wide = h.window === "single" ? 0.42 : 0.72;
  k.slab(h.gable, g, fit(high), -0.4, -0.02);
  for (const e of [-1, 1]) {
    const end = [apex + e * (high + 0.1), E - 0.1], tip = [apex, top];
    t.beam(trim, g, [end[0], end[1] - 0.05], [tip[0], tip[1] - 0.05], 0.24, -0.1, 0.34); t.beam(h.edge, g, [end[0] - e * 0.42, end[1] + 0.02], [tip[0], tip[1] - 0.4], 0.32, 0, 0.12); t.beam(trim, g, [end[0] - e * 0.78, end[1] + 0.08], [tip[0], tip[1] - 0.72], 0.06, 0, 0.16);
    for (let i = 1; i < 34; i++) { const q = i / 34, u = end[0] - e * 0.7 + (tip[0] - end[0] + e * 0.7) * q, y = end[1] + 0.12 + (tip[1] - 0.6 - end[1] - 0.12) * q; k.block(trim, g, u - 0.032, u + 0.032, y - 0.035, y + 0.045, 0, 0.17); }
    // A spray of leaves on each side of the window, or a painted triangle on the red house.
    if (h.no === 1333) { const a = apex + e * (wide + 0.32); for (const [m, r, o] of [[CREAM, 0.12, 0.02], [RED, 0.22, 0.045], [CREAM, 0.42, 0.06], [RED, 0.5, 0.07]]) k.slab(m, g, orient([[a + e * r * 0.5, E + 0.2 + r * 0.5], [a + e * (1.6 - r * 1.4), E + 0.2 + r * 0.5], [a + e * r * 0.5, E + 1.7 - r * 1.4]]), 0, o); }
    else branch(leaf, g, [[wide + 1.75, 0.24], [wide + 1.42, 0.34], [wide + 1.08, 0.44], [wide + 0.78, 0.58], [wide + 0.56, 0.8], [wide + 0.42, 1.06], [wide + 0.34, 1.32]].map(([x, y]) => [apex + e * x, E + y]), 0, 0.44, 0.07);
  }
  { const y0 = E + (h.window === "balcony" ? 0.35 : 0.42), y1 = E + 1.62, n = h.window === "single" ? 1 : 2; k.block(trim, g, apex - wide - 0.16, apex + wide + 0.16, y0 - 0.1, y1 + 0.14, 0, 0.1);
    for (let i = 0; i < n; i++) { const a = apex - wide + (2 * wide * i) / n + 0.05, b = apex - wide + (2 * wide * (i + 1)) / n - 0.05; if (h.window === "two") k.block(RED, g, apex - 0.16, apex + 0.16, y0, y1, 0.1, 0.12); const [p, q] = h.window === "two" ? (i ? [a + 0.12, b] : [a, b - 0.12]) : [a, b]; k.pane(GLASS, g, p, q, y0, y1, 0.105); k.block(h.no === 1327 ? "paint #5e4f7a" : trim, g, p, q, (y0 + y1) / 2 - 0.025, (y0 + y1) / 2 + 0.03, 0.1, 0.13); }
    // A ledge over the window, and a small carved triangle under the peak.
    const l = h.window === "balcony" || h.no === 1333 ? wide + 0.62 : wide + 0.22, z = y1 + 0.2; k.block(h.window === "balcony" ? h.frieze : trim, g, apex - l + 0.08, apex + l - 0.08, z - 0.05, z + 0.14, 0, 0.3); d.cornice(g, apex - l, apex + l, z + 0.32, { out: 0.42, h: 0.2, m: trim }); k.row(trim, g, apex - l + 0.05, apex + l - 0.05, 0.12, 0.06, z + 0.05, z + 0.12, 0.3, 0.33);
    if (h.no === 1333) k.slab(GOLD, g, orient([[apex - 0.3, z + 0.42], [apex + 0.3, z + 0.42], [apex, z + 0.78]]), 0, 0.05); else for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) blade(leaf, g, apex, z + 0.38, 0.44 - abs(a) * 0.1, PI / 2 + a, 0, 0.36);
    // The balcony in front of it.
    if (h.window !== "two") { const o = [0.12, 0.58], r = l - 0.05, y = E + 0.06, m = h.window === "balcony" ? IRON : trim; k.block(trim, g, apex - r, apex + r, y - 0.02, y + 0.06, 0, o[1]); d.curb(trim, g, apex - r, apex + r, y + 0.46, y + 0.54, o[1] - 0.1, o[1]); for (let u = apex - r + 0.14; u < apex + r - 0.08; u += 0.15) k.turned(m, ...g.plan(u, o[1] - 0.05), [[0.03, y + 0.06], [0.05, y + 0.18], [0.025, y + 0.32], [0.035, y + 0.46]], 5); for (const e of [-1, 1]) { const u = apex + e * r; d.curb(trim, g, u - 0.07, u + 0.07, y, y + 0.62, o[1] - 0.13, o[1] + 0.01); d.ball(...g.plan(u, o[1] - 0.06), y + 0.62, 0.06, trim, 7); if (h.window === "balcony") { k.turned(h.frieze, ...g.plan(u - e * 0.05, 0.34), [[0.1, y], [0.07, y + 0.12], [0.07, z - 0.25], [0.12, z - 0.12], [0.12, z]], 8); } } }
  }
  t.finial(trim, [ru, FRONT + 0.55], top, 0.35);

  // ---------- The cornice and frieze under the gable. The middle part steps forward on two brackets ----------
  const canted = side([east, FRONT - 1.15], [east - CANT, FRONT]), M0 = 3.05, M1 = 6.0;
  k.block(h.frieze, f, 0, W, EAVE - 1.02, EAVE + 0.1, -1.2, 0.12);
  for (const [a, b, o] of [[0, M0, 0.12], [M1, W, 0.12], [M0, M1, 0.36]]) { const q = moved(f, o); if (o > 0.2) k.block(h.frieze, f, a, b, EAVE - 0.52, EAVE + 0.1, 0.1, o); d.cornice(q, a, b, EAVE + 0.12, { out: 0.34, h: 0.34, m: trim }); k.row(trim, q, a + 0.03, b - 0.03, 0.17, 0.09, EAVE - 0.24, EAVE - 0.14, 0, 0.13); k.block(h.edge, q, a, b, EAVE - 0.36, EAVE - 0.26, 0, 0.05); k.row(trim, q, a + 0.03, b - 0.03, 0.09, 0.045, EAVE - 0.42, EAVE - 0.36, 0, 0.07); carve(leaf, moved(f, 0.12), a + 0.14, b - 0.14, EAVE - 0.88, EAVE - 0.46, 0); k.block(trim, q, a, b, EAVE - 0.5, EAVE - 0.46, 0, 0.04); }
  k.block(trim, f, 0, W, EAVE - 1.08, EAVE - 0.94, -1.2, 0.2); for (const u of [M0 + 0.12, M1 - 0.12]) k.slab(trim, side(f.plan(u + 0.09, 0.12), f.plan(u + 0.09, 1.12)), orient([[0, EAVE - 0.9], [0.12, EAVE - 0.86], [0.26, EAVE - 0.5], [0, EAVE - 0.5]]), 0, 0.18);
  { const s = side([west, FRONT], [west, FRONT - 1]); k.block(trim, s, 0, 1, EAVE - 0.2, EAVE + 0.1, 0, 0.2); const r = side([east, FRONT - 1], [east, FRONT + 0.1]); k.block(trim, r, 0, r.long, EAVE - 0.2, EAVE + 0.1, 0, 0.15); }

  // ---------- The upper floor ----------
  const pier = (q, a, b, y0, y1) => { k.block(trim, q, a, b, y0, y1, 0, 0.07); k.block(trim, q, a - 0.03, b + 0.03, y1 - 0.16, y1 - 0.06, 0, 0.12); k.block(body, q, a + 0.05, b - 0.05, y0 + 0.25, y1 - 0.3, 0.07, 0.075); };
  { const y0 = BELT + 0.1, y1 = EAVE - 1.05, w = [BELT + 0.42, EAVE - 1.3], cw = t.window(canted, canted.long / 2, 1.05, ...w, trim), hs = [2.25, 6.35].map((c) => t.window(f, c, c > 3 && h.turret ? 0.95 : 1.02, ...w, trim));
    k.wall(body, canted, 0, canted.long, y0, y1, 0, [cw]); t.frame(canted, cw, trim, 0.09); k.wall(body, f, CANT, W, y0, y1, 0, hs); for (const o of hs) t.frame(f, o, trim, 0.09);
    for (const [a, b] of [[CANT + 0.05, CANT + 0.27], [2.98, 3.2], [5.42, 5.64], [W - 0.3, W - 0.06]]) pier(f, a, b, y0, y1);
    const c = 4.31, n = [w[0] - 0.02, w[1]], my = (n[0] + n[1]) / 2;
    if (h.art === "snow") { k.block(h.frieze, f, c - 0.62, c + 0.62, n[0] + 0.12, n[1] - 0.02, 0, 0.05); k.block(h.panel, f, c - 0.55, c + 0.55, n[0] + 0.19, n[1] - 0.09, 0.05, 0.065); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + PI / 8, l = abs(sin(a)) > 0.5 ? 0.68 : 0.46; branch(leaf, f, [0.2, 0.5, 0.78].map((q) => [c + l * q * cos(a), my + 0.03 + l * q * sin(a) * 1.05]), 0.065, 0.2, 0.035); } k.hoop(IRON, f, [c, my + 0.03], [[0.1, 0.065], [0.1, 0.12], [0.01, 0.12]], 10); }
    else if (h.art === "basket") { const r = 0.86, y = n[1] - r - 0.02; k.block(h.panel, f, c - r, c + r, n[0], y, 0, 0.03); k.slab(h.panel, f, orient(Array.from({ length: 13 }, (_, i) => [c + r * cos((PI * i) / 12), y + r * sin((PI * i) / 12)])), 0, 0.03); k.hoop(trim, f, [c, y], [[r + 0.12, 0], [r + 0.12, 0.16], [r, 0.16], [r, 0]], 16, 0, 0.5); for (const e of [-1, 1]) { k.block(trim, f, c + e * (r + 0.06) - 0.06, c + e * (r + 0.06) + 0.06, y - 0.3, y, 0, 0.16); for (const a of [0.2, 0.8, 1.4]) blade(leaf, f, c + e * 0.98, y + 0.62, 0.26, PI / 2 + e * (a - 0.8), 0.01, 0.5); }
      k.turned(leaf, ...f.plan(c, 0.05), [[0.16, n[0] + 0.12], [0.05, n[0] + 0.22], [0.1, n[0] + 0.34], [0.26, n[0] + 0.5], [0.24, n[0] + 0.56]], 9); for (let i = 0; i <= 8; i++) { const a = (PI * i) / 8, l = 0.5 + 0.3 * sin(a); branch(leaf, f, [0.15, 0.55, 0.9].map((q) => [c + l * q * cos(a) * 0.95, n[0] + 0.56 + l * q * sin(a) + (i % 8 ? 0 : -0.18 * q)]), 0.035, 0.22, 0.04); } }
    else { k.block(h.leaf === GOLD ? GOLD : h.trim, f, c - 0.42, c + 0.42, n[0] + 0.02, n[1] + 0.02, 0, 0.04); k.block(h.panel, f, c - 0.36, c + 0.36, n[0] + 0.08, n[1] - 0.04, 0.04, 0.055); const m = h.leaf; for (const e of [-1, 1]) { branch(m, f, [[c, my - 0.7], [c + e * 0.14, my - 0.4], [c + e * 0.06, my - 0.1], [c + e * 0.16, my + 0.2], [c + e * 0.04, my + 0.5]], 0.055, 0.2, 0.035); } blade(m, f, c, my + 0.5, 0.36, PI / 2, 0.06, 0.4); if (h.art === "scroll") k.hoop(m, f, [c, my], [[0.16, 0.055], [0.16, 0.1], [0.1, 0.1], [0.1, 0.055]], 10); }
  }

  // ---------- The belt between the floors ----------
  { k.block(h.frieze, f, 0, W, BELT - 0.72, BELT + 0.02, -1.1, 0.08); d.cornice(moved(f, 0.08), 0, W, BELT + 0.12, { out: 0.26, h: 0.26, m: trim }); k.block(body, f, 0, W, BELT + 0.12, BELT + 0.36, -0.9, 0.04); for (const u of [CANT + 0.16, 3.09, 5.53, W - 0.18]) k.block(trim, f, u - 0.12, u + 0.12, BELT + 0.12, BELT + 0.36, 0, 0.12); k.row(trim, moved(f, 0.08), 0.05, W - 0.05, 0.1, 0.05, BELT - 0.2, BELT - 0.14, 0, 0.08); k.block(trim, f, 0, W, BELT - 0.76, BELT - 0.68, 0, 0.14); for (const [a, b] of [[0.75, 2.95], [3.25, 5.35], [5.65, W - 0.1]]) carve(leaf, moved(f, 0.08), a, b, BELT - 0.62, BELT - 0.24, 0); }

  // ---------- The ground floor: an arched porch at the left, and a window at the right ----------
  const y1 = BELT - 0.74, P = [0.3, 2.95], wall = side(f.plan(P[1] + 0.1, DOOR - FRONT), f.plan(P[1] + 0.1, 0));
  { const o = t.window(f, 5.85, 1.62, FLOOR + 0.72, y1 - 0.3, trim, { fill: (q) => d.sash(q, h.no === 1321 || h.no === 1327 ? 2 : 1, 2, { bar: 0.09, edge: 0.09, m: trim, glass: GLASS }) }), n = t.window(f, 3.55, 0.62, FLOOR + 0.72, y1 - 0.3, trim); t.boards(body, f, P[1] + 0.1, W, FLOOR - 0.15, y1, [n, o]); for (const q of [n, o]) t.frame(f, q, trim, 0.09); for (const [a, b] of [[4.32, 4.54], [W - 0.3, W - 0.06]]) pier(f, a, b, FLOOR, y1); }
  { const c = 1.75, o = d.hole(door, c, 1.1, FLOOR, FLOOR + 2.45, { deep: 0.12, fill: (q) => (r, e) => { k.pane("paint #4a3327", q, r.u0, r.u1, r.y0, r.y1, e); k.pane(GLASS, q, r.u0 + 0.2, r.u1 - 0.2, FLOOR + 0.9, FLOOR + 1.95, e + 0.02); k.pane(GLASS, q, r.u0 + 0.05, r.u1 - 0.05, FLOOR + 2.1, FLOOR + 2.4, e + 0.02); } }); t.boards(body, door, 0, P[1] + 0.1, FLOOR - 0.1, y1, [o]); t.frame(door, o, trim, 0.12); k.pane(body, wall, 0, wall.long, FLOOR - 0.1, y1, 0); k.s.quad(trim, f.at(0, y1, DOOR - FRONT), f.at(P[1] + 0.1, y1, DOOR - FRONT), f.at(P[1] + 0.1, y1, 0), f.at(0, y1, 0)); k.block(STEP, f, 0, P[1] + 0.1, G - 1.5, FLOOR, DOOR - FRONT, 0.05);
    { const s = side(f.plan(0.02, 0), f.plan(0.02, DOOR - FRONT)); k.pane(trim, s, 0, s.long, FLOOR, FLOOR + 0.85, 0); k.pane(trim, side(f.plan(0.02, DOOR - FRONT), f.plan(0.02, 0)), 0, s.long, FLOOR, FLOOR + 0.85, 0.01); }
    // Columns carry the arch. Leaves fill its corners.
    const sp = FLOOR + 1.75, a = P[0] + 0.28, b = P[1] - 0.12; t.arch(h.porch, f, a, b, sp, y1 + 0.02, -0.22, 0.02); k.block(h.porch, f, 0, a, sp, y1, -0.22, 0.02); k.block(h.porch, f, b, P[1] + 0.12, sp, y1, -0.22, 0.02); k.hoop(trim, f, [(a + b) / 2, sp], [[(b - a) / 2 + 0.1, 0.02], [(b - a) / 2 + 0.1, 0.08], [(b - a) / 2 - 0.02, 0.08], [(b - a) / 2 - 0.02, 0.02]], 16, 0, 0.5);
    for (const [u, e] of [[a - 0.14, -1], [b + 0.1, 1]]) { const [x, y] = f.plan(u, -0.08); k.block(trim, f, u - 0.16, u + 0.16, FLOOR, FLOOR + 0.7, -0.24, 0.08); k.turned(trim, x, y, [[0.13, FLOOR + 0.7], [0.09, FLOOR + 0.78], [0.085, sp - 0.32], [0.15, sp - 0.16], [0.17, sp - 0.04], [0.17, sp + 0.02]], 9); const r = (b - a) / 2; for (const q of [0.3, 0.8]) blade(leaf, f, (a + b) / 2 + e * r * 0.98, y1 - 0.12, 0.42, PI + (e > 0 ? 0 : PI) + (e > 0 ? q - 0.3 : -q + 0.3), 0.02, 0.4); }
  }
  // Under the upper corner window, the porch reaches the edge of the plot.
  k.lid(trim, [f.plan(0, 0), f.plan(0, -1.15), f.plan(CANT, 0)], BELT + 0.12);

  // ---------- The basement and garage ----------
  { const b = P[1] + 0.1, c = 5.3, o = d.hole(f, c, 2.7, G + 0.05, FLOOR - 0.35, { arch: true, rise: 0.4, deep: 0.25, fill: (q) => (r, e) => { k.pane(trim, q, r.u0, r.u1, r.y0, r.y1, e); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = r.u0 + (2.7 * i) / 4, y = r.y0 + ((r.y1 - r.y0) * j) / 3; k.block(j === 2 ? GLASS : body, q, x + 0.07, x + 0.6, y + 0.07, y + (r.y1 - r.y0) / 3 - 0.06, e, e + 0.03); } } }); k.wall(body, f, b, W, G - 1.5, FLOOR - 0.12, 0, [o]); k.hoop(trim, f, [c, FLOOR - 0.35 - 2.48], [[2.62, 0], [2.62, 0.08], [2.48, 0.08], [2.48, 0]], 10, 0.158, 0.342); for (const u of [c - 1.41, c + 1.41]) k.block(trim, f, u - 0.07, u + 0.07, G, FLOOR - 0.78, 0, 0.08); k.block(trim, f, b, W, FLOOR - 0.22, FLOOR - 0.08, 0, 0.12); }

  // ---------- The stairs, their walls and iron rails ----------
  if (d.simple) { const l = 13 * 0.285; ramp(d, f, h.stair, 0.55, 2.75, [0.05, FLOOR], [0.05 + l, G]); for (const u of [0.31, 2.75]) ramp(d, f, STONE, u, u + 0.24, [0, FLOOR + 0.2], [l + 0.05, G + 0.2]); } else { const a = 0.55, b = 2.75, n = 13, run = 0.285, rise = (FLOOR - G) / n, l = n * run; for (let i = 0; i < n; i++) k.block(h.stair, f, a, b, G - 1, FLOOR - i * rise, 0.05 + i * run, 0.05 + (i + 1) * run);
    const wallAt = (x, y, m, up) => { const s = side(f.plan(y, 0), f.plan(y, l + 0.4)), line = [[0, G - 1], [l + 0.35, G - 1], [l + 0.35, G + up], [l, G + up], [0.3, FLOOR + up - 0.1], [0, FLOOR + up - 0.1]]; k.slab(m, s, orient(line), 0, y - x); const r = side(f.plan(x, l + 0.4), f.plan(x, 0)); k.slab(m, r, orient(line.map(([p, q]) => [l + 0.4 - p, q])), 0, x - x + 0.01); const c = (x + y) / 2, at = (p, z) => [...f.plan(c, p), z]; d.bar(IRON, at(0.1, FLOOR + 1), at(l + 0.2, G + 1.05), 0.03); d.bar(IRON, at(0.1, FLOOR + 0.55), at(l + 0.2, G + 0.6), 0.02); for (let i = 0; i <= 12; i++) { const q = i / 12, z = FLOOR + (G - FLOOR) * q + 0.05; k.turned(IRON, ...f.plan(c, 0.1 + (l + 0.1) * q), [[0.014, z + up - 0.2], [0.014, z + 0.95]], 4); } k.turned(IRON, ...f.plan(c, l + 0.25), [[0.05, G + up], [0.04, G + 1.1], [0.07, G + 1.16], [0.01, G + 1.28]], 7); };
    wallAt(a - 0.24, a, STONE, 0.25); wallAt(b, b + 0.24, STONE, 0.25); }

  // ---------- The turret ----------
  if (h.turret) { const [u, v] = h.turret, z = 102.95, r = 1.32; k.turned(body, u, v, [[0.7, 99.2], [r - 0.1, 100.1], [r, 100.4], [r, z - 0.5]], 20); k.turned(h.frieze, u, v, [[r + 0.02, z - 0.62], [r + 0.04, z - 0.6], [r + 0.04, z - 0.2], [r + 0.02, z - 0.18]], 20); for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI, q = side([u + cos(a) * (r + 0.05) + sin(a), v + sin(a) * (r + 0.05) - cos(a)], [u + cos(a) * (r + 0.05) - sin(a), v + sin(a) * (r + 0.05) + cos(a)]); blade(leaf, q, 1, z - 0.55, 0.3, PI / 2, 0, 0.6); blade(leaf, q, 0.85, z - 0.3, 0.3, 0.1, 0, 0.4); } k.turned(trim, u, v, [[r, z - 0.24], [r + 0.16, z - 0.12], [r + 0.26, z - 0.06], [r + 0.26, z + 0.02], [r + 0.2, z + 0.04]], 20); k.turned("slate #57544f", u, v, [[r + 0.24, z + 0.02], [r - 0.12, z + 0.72], [0.62, z + 2], [0.09, z + 3.35]], 20); k.turned(h.no === 1321 ? "paint #c79a93" : trim, u, v, [[0.1, z + 3.3], [0.13, z + 3.4], [0.07, z + 3.5], [0.12, z + 3.7], [0.05, z + 3.95], [0.02, z + 4.4]], 8); }
}

const NOTES = "Plans, roofs, turrets and stairs are measured from the 2023 USGS laser scan. The fronts and colors follow openly licensed photos of 2006 and 2014, listed in SOURCES.md. The backs, the doors, the garages and the details of the carving are estimated.";
const row = (d) => { for (const h of HOUSES) house(d, h); }, options = sanFrancisco({ id: "four-seasons-houses", name: "Four Seasons Houses", at: AT, turn: TURN, building: "w264449303", replaces: ["w264449309", "w264449290", "w264449318"], script: "four-seasons-houses.mjs", notes: NOTES });
await landmark(row, { ...options, plain: simplest(row, options) });
if (process.argv[2] && process.argv[2] !== "--save") clear({ at: AT, turn: TURN, boxes: [[-16.3, 13.8, -12, 7]] });
