// The Chlebnicka Gate, the Holy Ghost Gate and St. John's Gate on Długie Pobrzeże in Gdańsk.
// Plans are OpenStreetMap's. Eaves, ridges, gables, chimneys and the corner turret are measured in GUGiK's open 0.5 m surface model. Windows, arches, dormers and colors are read off open photos on Wikimedia Commons, taken square to each front and scaled to the plan.
// Heights count from the real quay. The map's own ground falls toward the river, so each gate stands between the two sides' ground and its walls go on down.
// Run with: node site/scripts/art/gdansk-water-gates.mjs [bread] [spirit] [john]
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { draw, rect, studio, vane } from "./gdansk-mariacka-gate.mjs";

const { PI, cos, sin, max, min, abs, round } = Math, LOW = -5;
const TILE = "slate #a5462f", OLDTILE = "slate #8a4534", ZINC = "lead #55595c", STONE = "stone #c6bda6", SILL = "stone #a49b87", WHITE = "paint #e9e7e0", OAK = "paint #3f3027", GLASS = "glass #3d4d58", IRON = "metal #2b2c2d", LAMP = "lamp #ffdf9f", SHADE = "paint #221e1c";

/** A long gatehouse on a frame: u north along the quay, v from the river inland. `river` and `town` are its fronts, each seen from outside. */
function house(at, corner, dir, { L, W, EAVE, RIDGE, MID }) {
  const q = studio(at, corner, dir), { k, w, p, P, s, side } = q, { flat, block } = w, river = side([0, 0], [L, 0]), town = side([L, W], [0, W]);
  const up = (u, v, y) => { const [e, n] = P(u, v); return [e, y, -n]; };
  // A sloping face gets its underside 12 cm lower, so a roof doesn't cast blotches of shadow on itself
  const both = (m, ...c) => { const n = [0, 0, 0]; c.forEach((a, i) => { const b = c[(i + 1) % c.length]; for (const j of [0, 1, 2]) n[j] += (a[(j + 1) % 3] - b[(j + 1) % 3]) * (a[(j + 2) % 3] + b[(j + 2) % 3]); }); const tilt = n[1] / (Math.hypot(...n) || 1), top = tilt < 0 ? [...c].reverse() : c, low = [...top].reverse().map(([x, y, z]) => [x, y - (Math.abs(tilt) > 0.2 ? 0.12 : 0), z]); s.quad(m, ...top); s.quad(m, ...low); };
  const steep = (f) => (RIDGE - EAVE) / (f === river ? MID : W - MID);
  return { ...q, river, town, up, both,
    /** Wooden windows in a wall: [middle, width, foot, top]. Gives their outlines, to be cut out of it. */
    windows(f, list, { frame = WHITE, wall, d = 0, bars = [2, 3], sill = SILL, deep = 0.18 } = {}) {
      return list.map(([x, wide, y0, y1, kind]) => { const r = kind === "arch" ? p.arch(x, wide, y0, y1, 0.8) : kind === "pointed" ? w.pointed(x, wide, y0, y1) : rect(x, wide, y0, y1); p.reveal(wall, f, r, d, d - deep); p.sash(frame, GLASS, f, r, d - deep, { bars, wide: 0.08, thin: 0.028, posts: 1 }); if (sill) block(sill, f, x - wide / 2 - 0.08, x + wide / 2 + 0.08, y0 - 0.09, y0, d - deep, d + 0.07); return r; });
    },
    roof(m, ridge = true) {
      const e = 0.35, a = e * steep(river), b = e * steep(town);
      s.quad(m, up(L, -e, EAVE - a), up(0, -e, EAVE - a), up(0, MID, RIDGE), up(L, MID, RIDGE)); s.quad(m, up(0, W + e, EAVE - b), up(L, W + e, EAVE - b), up(L, MID, RIDGE), up(0, MID, RIDGE));
      for (const f of [river, town]) block(ZINC, f, 0, L, EAVE - 0.4, EAVE - 0.28, 0, 0.45);
      if (ridge) for (let u = 0.4; u < L - 0.3; u += 0.4) k.turned(m, ...P(u, MID), [[0.15, RIDGE - 0.1], [0.13, RIDGE + 0.09], [0.05, RIDGE + 0.15]], 6);
    },
    /** An end wall, standing a little above the roof, with lead along its slopes. `foot` is another material lower down. */
    end(north, m, { high = 0.55, foot, pin = 0, shoulder = 0 } = {}) {
      const f = north ? side([L, 0], [L, W]) : side([0, W], [0, 0]), c = north ? MID : W - MID, top = RIDGE + high, y = EAVE + high * 0.4;
      k.slab(m, f, [[0, LOW], [W, LOW], [W, y], [c + 0.3, top], [c - 0.3, top], [0, y]], -0.42, 0.02); if (foot) flat(foot[0], f, [[0, LOW], [W, LOW], [W, foot[1]], [0, foot[1]]], 0.05);
      for (const [a, b] of [[[0, y], [c - 0.3, top]], [[c + 0.3, top], [W, y]]]) k.slab(ZINC, f, [a, b, [b[0], b[1] + 0.12], [a[0], a[1] + 0.12]], -0.5, 0.1);
      if (pin) block(m, f, c - 0.42, c + 0.42, top - 0.4, top + pin, -0.42, 0.05); if (shoulder) for (const x of [0.35, W - 0.35]) block(m, f, x - 0.35, x + 0.35, EAVE - 0.6, EAVE + shoulder, -0.42, 0.05);
      return f;
    },
    /** A dormer whose tiled lid runs back into the roof. `flare` draws the lead cheeks that spread onto the tiles. */
    dormer(f, x, wide, y0, y1, { inn = 0.35, frame = WHITE, tile = TILE, n = 1, flare = 0, pitch = 0.5 } = {}) {
      const g = steep(f), deep = (y1 - EAVE - g * inn) / (g - pitch), d = -inn, h = wide / 2; if (deep < 0) return;
      flat(frame, f, rect(x, wide, y0, y1), d); const step = (wide - 0.1) / n; for (let i = 0; i < n; i++) p.sash(frame, GLASS, f, rect(x - wide / 2 + 0.05 + step * (i + 0.5), step - 0.08, y0 + 0.1, y1 - 0.07), d + 0.02, { bars: [2, 3], wide: 0.06, thin: 0.025 });
      const back = y1 + pitch * deep; both(tile, f.at(x - h - 0.12, y1 - 0.02, d + 0.2), f.at(x + h + 0.12, y1 - 0.02, d + 0.2), f.at(x + h + 0.12, back, d - deep), f.at(x - h - 0.12, back, d - deep)); block(ZINC, f, x - h - 0.12, x + h + 0.12, y1 - 0.1, y1 - 0.02, d, d + 0.2);
      for (const o of [-1, 1]) { const a = f.at(x + o * h, y0, d), b = f.at(x + o * h, y1, d), c = f.at(x + o * h, back, d - deep), out = f.at(x + o * (h + flare), EAVE + g * (inn + 0.1) + 0.05, d - 0.1); both(flare ? ZINC : frame, a, b, c, a); if (flare) both(ZINC, b, out, c, c); }
    },
    chimney(m, u, v, r, y0, y1) { const [e, n] = P(u, v), a = (Math.atan2(dir[1], dir[0]) * 180) / PI; k.square(m, e, n, [[r, y0], [r, y1 - 0.35], [r + 0.09, y1 - 0.3], [r + 0.09, y1]], a); k.square(ZINC, e, n, [[r + 0.13, y1], [r + 0.13, y1 + 0.07]], a); k.square(ZINC, e, n, [[r + 0.08, y0], [r + 0.08, y0 + 0.15]], a); },
    /** Stones around a gateway, and the way through from front to front. */
    tunnel(x, ring, m, a = 0.02, b = 0.02) { p.reveal(m, river, ring, a, -W - b); },
    gateway(u) { return [q.grid(u, -1.3), q.grid(u, W + 1.3)].map((g) => fromGrid(...g).reverse().map((v) => v.toFixed(7))).join(", "); },
    awning(m, f, x0, x1, y, deep, drop) { both(m, f.at(x0, y, 0), f.at(x1, y, 0), f.at(x1, y - drop, deep), f.at(x0, y - drop, deep)); block(m, f, x0, x1, y - drop - 0.24, y - drop, deep - 0.03, deep); for (const x of [x0 + 0.1, x1 - 0.1]) s.bar(IRON, f.at(x, y - 0.2, 0), f.at(x, y - drop - 0.05, deep - 0.06), 0.03); },
    lantern(f, x, y, m = IRON) { s.bar(m, f.at(x, y + 0.65, 0), f.at(x, y + 0.65, 0.6), 0.04); const [e, , n] = f.at(x, 0, 0.6); k.turned(LAMP, e, -n, [[0.08, y], [0.15, y + 0.42]], 6); k.turned(m, e, -n, [[0.19, y + 0.42], [0.05, y + 0.62], [0.02, y + 0.7]], 6); k.turned(m, e, -n, [[0.03, y - 0.06], [0.09, y]], 6); },
    door(f, x, wide, h, m = OAK, stone = STONE) { block(stone, f, x - wide / 2 - 0.2, x + wide / 2 + 0.2, LOW, h + 0.22, 0, 0.08); block(m, f, x - wide / 2, x + wide / 2, LOW, h, 0, 0.12); for (const o of [-1, 1]) for (const [a, b] of [[0.25, 0.95], [1.1, h - 0.15]]) block(SHADE, f, x + (o * wide) / 4 - wide * 0.17, x + (o * wide) / 4 + wide * 0.17, a, b, 0.12, 0.13); },
    /** Iron bars before a window. */
    grille(f, x, wide, y0, y1) { for (let i = 0; i <= 4; i++) { const a = x - wide / 2 + (wide * i) / 4; s.bar(IRON, f.at(a, y0, 0.08), f.at(a, y1, 0.08), 0.022); } for (const y of [y0 + 0.15, (y0 + y1) / 2, y1 - 0.15]) s.bar(IRON, f.at(x - wide / 2, y, 0.08), f.at(x + wide / 2, y, 0.08), 0.022); },
  };
}

function bread() {
  const at = [477657.5, 720564], L = 24.3, W = 7.7, EAVE = 11, RIDGE = 18, MID = 3.7, h = house(at, [477657.9, 720550.7], [6.7, 22.8], { L, W, EAVE, RIDGE, MID }), { k, w, p, P, s, river, town } = h, { flat, block, pointed } = w, C = 12;
  for (const [f, c, BRICK, DEEP, half, bays, rows, frames, tall] of [
    [river, C, "brick #a9583f", "brick #8a4431", 2.55, [0.9, 3.4, 5.95, 8.4, 11.3, 14.1, 16.8, 19.3, 21.9], [[7.5, 8.9, () => 1.15], [4.6, 6, (i) => (i === 0 ? 0 : i === 5 ? 0.9 : 1.15)], [0.7, 2.4, (i) => (i > 2 && i < 6 ? 0 : 1.15)]], [[2.8, 1], [5.9, 1], [8.7, 0.8], [17.1, 1], [20.9, 1]], [[10.3, 0.6], [11.5, 0.6], [12.7, 0.6], [14, 0]]],
    [town, L - C, "brick #7d5545", "brick #67453a", 2.6, [1.75, 4.7, 7.6, 10.5, 13.2, 15.8, 18.3, 20.9, 23.2], [[7.6, 9, (i) => (i > 1 && i < 6 ? 0.72 : 1.25)], [4.5, 5.9, (i) => (i > 1 && i < 6 ? 0.72 : 1.25)]], [[2.8, 3], [7.3, 1.1], [18.7, 1], [21.4, 2.7]], [[11.4, 0.8], [12.9, 0.8]]],
  ]) {
    const arch = pointed(c, 3.1, LOW, 3.95, 0.98, 9), edges = [0.08, ...bays.slice(1).map((x, i) => (x + bays[i]) / 2), L - 0.08], list = rows.flatMap(([a, b, wide]) => bays.flatMap((x, i) => (wide(i) ? [[x, wide(i), a, b]] : [])));
    if (f === town) list.push([4.5, 0.8, 2, 3.3], [18, 0.6, 1, 2], [21.2, 1.2, 0.4, 2.3]);
    flat(BRICK, f, [[0, LOW], [L, LOW], [L, EAVE], [0, EAVE]], 0, [arch, ...h.windows(f, list, { wall: DEEP })]);
    for (const [x, wide, a, b] of list) { p.trim(WHITE, f, rect(x, wide, a, b), 0.07, 0.03, true); }
    // Thin ribs between the windows, joined above by pairs of small pointed arches on a bracket
    for (const x of edges) block(BRICK, f, x - 0.11, x + 0.11, 3.9, 9.5, 0, 0.1);
    for (const [i, x] of bays.entries()) {
      const a = edges[i] + 0.11, b = edges[i + 1] - 0.11, m = (a + b) / 2, two = [(a + m) / 2 - 0.03, (b + m) / 2 + 0.03].map((c2) => pointed(c2, (b - a) / 2 - 0.1, 9.31, 10.1, 0.9, 5));
      flat(BRICK, f, [[a - 0.2, 9.3], [b + 0.2, 9.3], [b + 0.2, 10.6], [a - 0.2, 10.6]], 0.1, two); for (const r of two) { p.reveal(DEEP, f, r, 0.1, 0); p.trim(DEEP, f, r, 0.07, 0.12); } block(BRICK, f, m - 0.09, m + 0.09, 9.05, 9.32, 0, 0.1);
    }
    p.slabs(DEEP, f, 0, L, [[10.55, 10.68, 0.16], [10.68, 10.85, 0.24], [10.85, 11, 0.32]]); block(DEEP, f, 0, L, 3.75, 3.88, 0, 0.05); block(DEEP, f, 0, L, 0.3, 0.42, 0, 0.09);
    // The stepped gable over the gateway
    const steps = [[half, 14.7], [half * 0.6, 16.9], [half * 0.2, 17.9]], out = 0.12, sides = steps.flatMap(([d, y], i) => [[c + d, y], [c + (steps[i + 1]?.[0] ?? 0), y]]).slice(0, -1), ring = [[c - half, 10.6], [c + half, 10.6], ...sides, ...[...sides].reverse().map(([x, y]) => [2 * c - x, y])];
    const lancets = f === river ? [[c - 1.7, 0.95, 11.4, 13.6], [c - 0.6, 0.95, 11.4, 16.2], [c + 0.6, 0.95, 11.4, 16.2], [c + 1.75, 0.95, 11.4, 13.6]] : [[c - 1.75, 0.95, 11.4, 13.9], [c - 0.65, 1, 11.4, 16.3], [c + 0.65, 1, 11.4, 16.3], [c + 1.75, 0.95, 11.4, 13.9]], holes = lancets.map((l) => pointed(...l, 0.95, 7));
    flat(BRICK, f, ring, out, holes); k.slab(BRICK, f, ring, -0.42, out - 0.24);
    for (const [i, r] of holes.entries()) { p.reveal(DEEP, f, r, out, out - 0.22); p.trim(DEEP, f, r, 0.09, out + 0.04); if (f === river ? i < 3 : i % 3) { const [x] = lancets[i], g = p.arch(x, 0.66, 11.6, 12.9, 0.7); flat(WHITE, f, g, out - 0.2); p.sash(WHITE, GLASS, f, g, out - 0.19, { bars: [2, 3], wide: 0.07, thin: 0.03 }); } }
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (i) s.quad(BRICK, f.at(...a, out), f.at(...a, -0.42), f.at(...b, -0.42), f.at(...b, out)); });
    for (const [i, [d, y]] of steps.entries()) for (const o of [-1, 1]) { const e = steps[i + 1]?.[0] ?? 0, n = i === 2 ? 1 : 2, wide = (d - e) / n; if (i === 2 && o < 0) continue; for (let j = 0; j < n; j++) { const x = i === 2 ? c : c + o * (e + wide * (j + 0.5)); block(BRICK, f, x - 0.18, x + 0.18, y, y + 0.4, -0.4, out); block(DEEP, f, x - 0.22, x + 0.22, y + 0.4, y + 0.48, -0.42, out + 0.04); } }
    const V = f === river ? MID : W - MID, top = 15.6; for (const o of [-1, 1]) h.both(TILE, f.at(c, top + 0.9, -0.3), f.at(c, top + 0.9, -V), f.at(c + o * half, 13.6, -V), f.at(c + o * half, 13.6, -0.3));
    for (const [x, wide] of frames) h.dormer(f, x, wide, 11.45, 12.6, { n: max(1, round(wide)), flare: 0.45, pitch: 0.75 });
    // Pale stone around the gateway, a small coat of arms, lanterns
    const big = pointed(c, 3.9, LOW, 4.5, 0.98, 9); flat(STONE, f, big, 0.1, [arch]); p.reveal(STONE, f, arch, 0.1, -0.5); big.forEach((a, i) => { const b = big[(i + 1) % big.length]; s.quad(STONE, f.at(...a, 0.1), f.at(...a, 0), f.at(...b, 0), f.at(...b, 0.1)); });
    flat(SILL, f, [[c, 4.6], [c + 0.3, 4.9], [c + 0.3, 5.35], [c - 0.3, 5.35], [c - 0.3, 4.9]], 0.13); for (const o of [-2.6, 2.6]) h.lantern(f, c + o, 2.9);
    if (f === town) { h.door(f, 7.1, 1.4, 2, OAK, "brick #67453a"); h.door(f, 16.4, 1, 1.9, OAK, "brick #67453a"); h.door(f, 19.6, 1, 2, OAK, "brick #67453a"); }
  }
  h.tunnel(C, pointed(C, 3.12, LOW, 3.96, 0.98, 9), "brick #7d4a3a", -0.4, -0.4);
  h.roof(TILE); const south = h.end(false, "brick #a9583f", { high: 0.7, pin: 0.5 }); h.end(true, "brick #a9583f", { high: 0.6, pin: 0.5 }); void south;
  h.chimney("brick #9d5640", 8.1, 2.6, 0.55, 15, 19.1); h.chimney("brick #9d5640", 14.9, 2.6, 0.6, 15, 19.2);
  // The eight-sided turret at the north corner
  const [e, n] = P(24.1, 0.35), R = 0.98, ring = (r, y) => Array.from({ length: 8 }, (_, i) => [e + r * cos(((i + 0.5) * PI) / 4 + 0.29), y, -(n + r * sin(((i + 0.5) * PI) / 4 + 0.29))]);
  s.skin("brick #a4553d", [ring(R, LOW), ring(R, 14.5)], { cap: false }); for (const y of [4.1, 6.7, 9.3, 12]) s.skin("brick #8a4431", [ring(R, y), ring(R + 0.07, y + 0.04), ring(R + 0.07, y + 0.16), ring(R, y + 0.2)], { cap: false }); s.skin("brick #8a4431", [ring(R, 14.2), ring(R + 0.16, 14.5), ring(R + 0.16, 14.7)], { cap: false }); s.skin(TILE, [ring(R + 0.32, 14.65), ring(R * 0.9, 15.3), ring(0.08, 17.9)], { base: true }); vane(s, k, [e, n], 17.8, 0.9);
  return { s, at, zero: 8.9, building: "w96723949", name: "Chlebnicka Gate", extra: ["--gate", `3, 3.6, ${h.gateway(C)}`], notes: "Drawn by site/scripts/art/gdansk-water-gates.mjs. The plan is OpenStreetMap's. The eaves at 11 m, the ridge and the stepped gables at 18 m, the chimneys and the turret are measured in GUGiK's open surface model (0.5 m, flown in 2024). Windows, arches, dormers and the gateway are read off open photos on Wikimedia Commons. The inside of the passage is estimated. The map's ground falls 2 m from the street to the river here, more than the real one, so the river side looks a little taller." };
}

function spirit() {
  const at = [477714.5, 720697.5], L = 20.4, W = 7.2, EAVE = 11.8, RIDGE = 17.3, MID = 3.7, BRICK = "brick #b5745a", DEEP = "brick #95563f", FRAME = OAK, h = house(at, [477714.1, 720686.2], [7.8, 18.3], { L, W, EAVE, RIDGE, MID }), { k, w, p, s, river, town } = h, { flat, block, pointed } = w, C = 9.8;
  for (const [f, c, high, low, dorm] of [[river, C, [1.7, 4.25, 6.7, 13.1, 15.4, 17.9], [1.7, 4.25, 6.7, 9.8, 13.1, 15.4, 17.9], [4.6, 9.8, 15.4]], [town, L - C, [4, 6.8, 13.8, 16.1, 18.1], [4, 10.6, 13.8, 16.1, 18.1], [4.6, 10.4, 15.6]]]) {
    const gate = p.arch(c, 2.5, LOW, 2.9, 0.4), list = [...high.map((x) => [x, 1, 8.6, 9.95]), ...low.map((x) => [x, 1, 5.4, 6.75]), ...[-0.65, 0.65].map((o) => [c + o, 0.5, 8.6, 9.5])];
    if (f === town) list.push([1.3, 0.95, 7.2, 7.8], [1.3, 0.95, 3.9, 4.5], [6.8, 0.95, 5.9, 6.5], [4, 1, 1.2, 2.6], [6.9, 1, 1.2, 2.2], [13.8, 0.9, 1.2, 2.5], [16.1, 0.9, 1.2, 2.5], [18.1, 0.9, 1.2, 2.5]); else for (const x of [1.3, 3.2, 5.1, 7, 12.8, 14.7, 16.6, 18.5]) list.push([x, 1.3, 0.5, 2.4]);
    flat(BRICK, f, [[0, LOW], [L, LOW], [L, EAVE], [0, EAVE]], 0, [gate, ...h.windows(f, list, { wall: DEEP, frame: FRAME, bars: [2, 3] })]);
    // The middle bay: a shallow frame around a pair of small windows under pointed arches
    for (const o of [-1.2, 1.2]) block(BRICK, f, c + o - 0.13, c + o + 0.13, LOW, 10.4, 0, 0.09); for (const o of [-0.65, 0.65]) p.trim(DEEP, f, pointed(c + o, 0.7, 8.5, 10.1, 0.95, 6), 0.13, 0.06); block(STONE, f, c - 0.13, c + 0.13, 8.95, 9.08, 0, 0.16);
    p.trim(DEEP, f, gate, 0.3, 0.05); for (const x of [6.7, 13.1]) block(IRON, f, x - 0.03, x + 0.03, 8, 8.3, 0, 0.06);
    // A pale band under the eaves, with a dark painted pattern
    block("concrete #ddd6c4", f, 0, L, 10.7, 11.35, 0, 0.06); for (let i = 0, step = 0.62; i * step < L - 0.4; i++) { const x = 0.35 + i * step; for (const o of [-1, 1]) flat("paint #5d5247", f, w.oval(x + o * 0.13, 11.03, 0.13, 0.19, 8), 0.07, [w.oval(x + o * 0.13, 11.03, 0.08, 0.13, 8)]); flat("paint #5d5247", f, [[x + 0.29, 10.8], [x + 0.33, 10.8], [x + 0.33, 11.27], [x + 0.29, 11.27]], 0.07); }
    p.slabs(DEEP, f, 0, L, [[10.58, 10.7, 0.12], [11.35, 11.5, 0.18], [11.5, 11.7, 0.3]]);
    for (const x of dorm) h.dormer(f, x, 1.25, 11.95, 13.15, { frame: OAK, inn: 0.35, tile: OLDTILE, pitch: 0.65 });
    if (f === river) { for (const [a, b] of [[0.05, 4.4], [4.5, 8.5], [11, 15.4], [15.5, 20.3]]) h.awning("paint #1f5f57", f, a, b, 3.95, 3.3, 1.35); h.lantern(f, c, 3.4); } else { flat("concrete #c9c2b2", f, [[2.6, 0], [8.4, 0], [8.4, 3.2], [7.9, 4], [6.3, 4], [6.1, 2.9], [2.6, 3.3]], 0.03, list.filter(([x, , , y]) => x < 8 && y < 3 && x > 3).map((r) => rect(...r))); h.awning("paint #1f4f3c", f, 4.6, 8.6, 3.1, 1.1, 0.7); h.awning("paint #1f4f3c", f, 13.2, 16.7, 3.2, 0.9, 0.5); h.door(f, 1.5, 1.2, 2.1); h.lantern(f, c + 1.7, 2.7); }
    for (const x of [0.12, L - 0.12]) s.bar(ZINC, f.at(x, LOW, 0.12), f.at(x, 11.4, 0.12), 0.1);
  }
  h.tunnel(C, p.arch(C, 2.5, LOW, 2.9, 0.4), DEEP); h.roof(OLDTILE);
  for (const north of [false, true]) { const f = h.end(north, BRICK, { high: 0.5, pin: 1.1, shoulder: 1.6 }), c = north ? MID : W - MID; for (const [x, a, b] of [[c, 9.2, 15.2], [c - 1.9, 9.2, 12.4], [c + 1.9, 9.2, 12.4]]) { const r = pointed(x, 1.05, a, b, 0.95, 7); flat("concrete #d8d0be", f, r, 0.035); p.trim(DEEP, f, r, 0.13, 0.07, true); } }
  h.chimney(BRICK, 8.5, 2.4, 0.42, 14, 18.4); h.chimney(BRICK, 12, 2.4, 0.42, 14, 18.4);
  return { s, at, zero: 6.4, building: "w96723937", name: "Holy Ghost Gate", extra: ["--gate", `2.4, 2.8, ${h.gateway(C)}`], notes: "Drawn by site/scripts/art/gdansk-water-gates.mjs. The plan is OpenStreetMap's. The eaves at 11.8 m, the ridge at 17.3 m, the end gables and the chimneys are measured in GUGiK's open surface model (0.5 m, flown in 2024). Windows, the painted band, dormers and awnings are read off open photos on Wikimedia Commons. The ground floor behind the awnings and the size of the passage are estimated. The map's ground falls more than 1 m from the street to the river here, more than the real one." };
}

function john() {
  const at = [477761, 720873.5], L = 19, W = 8.7, EAVE = 10.3, RIDGE = 15.8, MID = 4.5, RED = "paint #b04a30", BRICK = "brick #a35a42", DEEP = "brick #84442f", GRAY = "paint #bdb8ab", h = house(at, [477764.5, 720863.6], [3, 18.8], { L, W, EAVE, RIDGE, MID }), { w, p, s, k, river, town } = h, { flat, block, pointed } = w, C = 10, X = L - C;
  const wall = [[0, LOW], [L, LOW], [L, EAVE], [0, EAVE]];
  // Toward the river: red plaster, a pale pediment with a half-round window, and a brick portal
  {
    const f = river, c = C, gate = pointed(c, 2.6, LOW, 4.7, 0.8, 9), top = [4, 6.6, 9.6, 11.7, 14.7, 16.9].map((x) => [x, 1.05, 7.9, 9.35]), mid = [4, 6.6, 14.7, 16.9].map((x) => [x, 1.05, 4.7, 6.1]), low = [4, 6.6, 14.7, 16.9].map((x) => [x, 1.2, 1.4, 3]);
    flat(RED, f, wall, 0, [gate, ...h.windows(f, [...top, ...mid, ...low], { wall: RED, frame: OAK, bars: [3, 3], sill: "paint #a04129" })]); for (const [x, wide, a, b] of low) h.grille(f, x, wide, a, b);
    flat(BRICK, f, [[c - 2.5, LOW], [c + 2.5, LOW], [c + 2.5, 5.6], [c - 2.5, 5.6]], 0.14, [gate]); for (const o of [-1, 1]) block(BRICK, f, c + o * 2.44 - 0.06, c + o * 2.44 + 0.06, LOW, 5.6, 0, 0.14); block(DEEP, f, c - 2.55, c + 2.55, 5.6, 5.72, 0, 0.2); p.reveal(BRICK, f, gate, 0.14, -0.2); for (const d of [0.12, 0.34]) p.trim(DEEP, f, pointed(c, 2.6 + d * 2, LOW, 4.7 + d, 0.8, 9), 0.1, 0.2 - d * 0.1);
    block(SHADE, f, c - 2.2, c - 1.55, 1.7, 2.3, 0.14, 0.18);
    // Pediment
    const [a, b, m, peak] = [0.6, 11.2, 5.9, 14.4]; p.slabs(GRAY, f, a, b, [[9.75, 10.2, 0.12], [10.2, 10.42, 0.38], [10.42, 10.6, 0.5]]); const lun = p.arch(m, 3.1, 11, 12.55, 1), tri = [[a, 10.6], [b, 10.6], [m, peak]]; flat(GRAY, f, tri, 0.1, [lun]); p.reveal(GRAY, f, lun, 0.1, -0.12); p.sash(OAK, GLASS, f, lun, -0.12, { bars: [5, 2], wide: 0.09, thin: 0.05 }); k.slab(GRAY, f, tri, -0.5, -0.2);
    for (const [q, r] of [[[a - 0.3, 10.55], [m, peak + 0.15]], [[m, peak + 0.15], [b + 0.3, 10.55]]]) k.slab(GRAY, f, [q, r, [r[0], r[1] + 0.24], [q[0], q[1] + 0.24]], -0.3, 0.45);
    const V = 3.9; for (const o of [-1, 1]) h.both(TILE, f.at(m, peak + 0.4, 0.4), f.at(m, peak + 0.4, -V), f.at(m + o * 5.5, 10.75, -V), f.at(m + o * 5.5, 10.75, 0.4));
    // The brick buttress at the corner
    block(BRICK, f, -0.35, 2.3, LOW, 8.7, -1.6, 0.45); block(DEEP, f, -0.4, 2.35, 8.7, 8.82, -1.65, 0.5);
    p.slabs("paint #9c4029", f, 11.2, L, [[9.9, 10.1, 0.12], [10.1, 10.28, 0.24]]); h.dormer(f, 14.4, 1.2, 10.8, 11.9, { frame: OAK, flare: 0.3, pitch: 0.75, inn: 0.35 }); for (const x of [2.7, 13.1]) s.bar(ZINC, f.at(x, LOW, 0.12), f.at(x, 9.9, 0.12), 0.1); for (const o of [-3, 3]) h.lantern(f, c + o, 3.1);
  }
  // Toward the town: plaster on the left, old brick on the right with a red patch in it, and a long dormer
  {
    const f = town, c = X, gate = pointed(c, 2.6, LOW, 4.7, 0.8, 9), list = [[2.3, 1.15, 7.6, 9], [2.3, 1.2, 4.5, 6], [2.3, 1.2, 1.4, 2.9], [5.1, 1.2, 8.6, 9.05], [5.1, 1.2, 6, 7.4], [5.1, 1.2, 3.3, 4.8]], bricks = [[8.3, 1, 7.3, 8.8, "arch"], [14.1, 1, 7.3, 8.8, "arch"], [11.5, 0.6, 7.45, 8.35]], patch = [[12.3, LOW], [17.2, LOW], [17.2, 6.5], [12.3, 6.5]];
    flat(RED, f, [[0, LOW], [7.4, LOW], [7.4, EAVE], [0, EAVE]], 0, h.windows(f, list, { wall: RED, frame: OAK, bars: [3, 3], sill: "paint #a04129" })); h.grille(f, 2.3, 1.2, 1.4, 2.9);
    const hole = h.windows(f, bricks, { wall: BRICK, frame: OAK, bars: [2, 3] }), [red] = h.windows(f, [[14.4, 1.25, 3.5, 5]], { wall: RED, frame: OAK, bars: [3, 3], sill: "paint #a04129" });
    flat(BRICK, f, [[7.4, LOW], [L, LOW], [L, 9.6], [7.4, 9.6]], 0, [gate, patch, ...hole]); flat(RED, f, patch, 0, [red]); block(RED, f, 12.3, 17.3, 6.5, 6.62, 0, 0.1); block(RED, f, 7.4, L, 9.6, EAVE, -0.1, 0.03);
    p.reveal(DEEP, f, gate, 0, -0.2); for (const d of [0.12, 0.36]) p.trim(DEEP, f, pointed(c, 2.6 + d * 2, LOW, 4.7 + d, 0.8, 9), 0.12, 0.09 - d * 0.1); for (const [x, wide] of [[9.9, 0.75], [16.8, 0.95], [11.5, 1.2]]) p.trim(DEEP, f, pointed(x, wide, 7.2, 9, 0.8, 7), 0.12, 0.05, true); flat(RED, f, pointed(9.9, 0.75, 7.2, 9, 0.8, 7), 0.015); for (const x of [8.3, 14.1]) p.trim(DEEP, f, p.arch(x, 1.05, 7.3, 8.85, 0.8), 0.14, 0.05);
    p.slabs("paint #9c4029", f, 0, L, [[9.9, 10.1, 0.12], [10.1, 10.28, 0.24]]); h.dormer(f, 11.3, 7.8, 10.35, 12.4, { frame: RED, n: 1, inn: 0.1, pitch: 0.35 }); for (const x of [8.6, 11.3, 13.8]) { block(RED, f, x - 1.29, x + 1.29, 10.4, 12.3, -0.1, 0); const r = rect(x, 1.2, 10.7, 12.05); flat(OAK, f, r, 0.01); p.sash(OAK, GLASS, f, r, 0.02, { bars: [3, 3], wide: 0.08, thin: 0.035 }); }
    h.dormer(f, 2.7, 1.1, 10.8, 11.9, { frame: OAK, flare: 0.3, pitch: 0.75 }); h.door(f, 4.9, 1.3, 2.05); h.door(f, 14.8, 1.3, 2.05); for (const x of [4.9, 14.8]) h.lantern(f, x, 2.75); for (const x of [0.15, 7.3]) s.bar(ZINC, f.at(x, LOW, 0.12), f.at(x, 9.9, 0.12), 0.1);
  }
  h.tunnel(C, pointed(C, 2.62, LOW, 4.72, 0.8, 9), "concrete #b9b1a1", -0.1, -0.1); h.roof(TILE);
  for (const north of [false, true]) {
    const f = h.end(north, BRICK, { high: 0.6, pin: 0.7, shoulder: 0.9, foot: [RED, 9.6] }), c = north ? MID : W - MID;
    for (const [x, a, b, wide] of [[c, 10, 15, 1.7], [c - 2.1, 10, 12.6, 1], [c + 2.1, 10, 12.6, 1]]) { const r = pointed(x, wide, a, b, 0.95, 8); flat("concrete #e4e0d4", f, r, 0.04); p.trim(DEEP, f, r, 0.13, 0.08); } const v = rect(c, 0.8, 10.6, 11.9); flat(OAK, f, v, 0.05); p.sash(OAK, GLASS, f, v, 0.06, { bars: [2, 3], wide: 0.08, thin: 0.03 });
    if (!north) for (const [a, b] of [[7.8, 9.2], [4.7, 6.1], [1.4, 2.9]]) for (const x of [2.6, 4.4]) { const r = rect(x, 0.85, a, b); flat(OAK, f, r, 0.06); p.sash(OAK, GLASS, f, r, 0.07, { bars: [2, 3], wide: 0.08, thin: 0.03 }); }
  }
  h.chimney(BRICK, 7.1, 3.6, 0.5, 13.5, 16.6); h.chimney(BRICK, 10.9, 3.4, 0.45, 13.5, 16.4); h.chimney(BRICK, 14.9, 5.6, 0.45, 13.5, 16.5);
  return { s, at, zero: 5.8, building: "w125199666", name: "St. John's Gate", extra: ["--gate", `2.5, 4, ${h.gateway(C)}`], notes: "Drawn by site/scripts/art/gdansk-water-gates.mjs. The plan is OpenStreetMap's. The eaves at 10.3 m, the ridge at 15.8 m, the pediment and the chimneys are measured in GUGiK's open surface model (0.5 m, flown in 2024). Windows, the arches, the pediment and the plaster are read off open photos on Wikimedia Commons. The north end is drawn like the south one, and the size of the passage is estimated." };
}

await draw({ bread, spirit, john });
