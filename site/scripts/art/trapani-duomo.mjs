// The Real Duomo of Erice, the mother church of 1314, and beside it the tower of King Frederick with its bell:
//   node site/scripts/art/trapani-duomo.mjs .cache/trapani/duomo.glb
// The outlines and the height of every part up to its gutter are from the Regione Siciliana's 1:2,000 survey of the town (CART 2000, CC BY 4.0). The porch, which it leaves out, is from the 1:10,000 survey of 2012-2013.
// From openly licensed photos of the west side, listed in places/it/trapani/SOURCES.md: the front with its porch, rose window, gable, battlements and pinnacles, and the tower's windows, bands and battlements. The north and east sides are drawn plainly from the survey.
import { DARK, arch, ccw, circle, groundAt, pairs, stones } from "./trapani-stone.mjs";

const { PI, cos, sin, hypot, round, max, min } = Math;
/** Everything is in meters east and north of this spot, and meters above the sea. */
const HOME = [38.036751, 12.584199], ground = groundAt(HOME), ZERO = ground(0, 0), Y = (z) => z - ZERO, BASE = 719.6;
const STONE = "ashlar #b9a98a", ROUGH = "ashlar #ad9f84", GOLD = "ashlar #c7ad7c", TRIM = "stone #c9b78f", TILE = "terracotta #b98d66", FLOOR = "stone #b0a48c", GLASS = "glass #39424a", BRONZE = "metal #5a5038", FIELD = ["stone #a4977d", "stone #c4b597", "stone #988c75", "stone #b8a988"];
const k = stones(13), { s, at } = k;
const foot = (e, n) => min(ground(e, n), ground(e + 1.5, n), ground(e - 1.5, n), ground(e, n + 1.5), ground(e, n - 1.5)) - 1;

/** Walls of an outline from below the ground to `top`, both above the sea. `open` gives holes for the wall that starts at a corner. */
const walls = (m, ring, top, { from, open = () => [], skip = () => false } = {}) => { const r = ccw(ring); pairs(r).forEach(([a, b]) => { if (skip(a, b)) return; const f = k.face(a, b), low = from ?? min(foot(...a), foot(...b)), list = open(a, b, f.l); k.sheet(m, f, [[0, Y(low)], [f.l, Y(low)], [f.l, Y(top)], [0, Y(top)]], list); for (const h of list) { k.reveal(TRIM, f, h, -0.6, 0); k.sheet(GLASS, f, h, [], -0.55); } }); };
/** A battlement of swallow tails along a wall top. `y` may be a function of how far along. */
const tails = (m, f, x0, x1, y, { each = 1.15, w = 0.62, h = 0.85, z0 = -0.35, z1 = 0 } = {}) => { const n = max(2, round((x1 - x0) / each)), up = typeof y === "function" ? y : () => y; for (let i = 0; i < n; i++) { const x = x0 + w / 2 + ((x1 - x0 - w) * i) / (n - 1), b = up(x); k.slab(m, f, [[x - w / 2, b - 0.1], [x + w / 2, b - 0.1], [x + w / 2, b + h], [x + w * 0.18, b + h * 0.72], [x, b + h * 0.62], [x - w * 0.18, b + h * 0.72], [x - w / 2, b + h]], z0, z1); } };
const band = (m, f, x0, x1, y, h = 0.22, out = 0.14) => k.block(m, f, x0, x1, y, y + h, -0.1, out);
const pinnacle = (e, n, z, h = 1.7) => { k.block(STONE, k.face([e - 0.3, n - 0.3], [e + 0.3, n - 0.3]), 0, 0.6, Y(z) - 0.4, Y(z) + 0.7, -0.6, 0); k.turned(TRIM, [e, n], [[Y(z) + 0.7, 0.36], [Y(z) + 0.8, 0.3], [Y(z) + h, 0.07], [Y(z) + h + 0.08, 0.16], [Y(z) + h + 0.22, 0]], 8, 0.5); };
/** A roof of tiles over four corners, given from its front left: up from `eave` to a ridge that runs from front to back. */
const gable = (r, eave, rise) => { const [a, b, c, d] = r, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], f = at(...mid(a, b), Y(eave + rise)), g = at(...mid(d, c), Y(eave + rise)); s.quad(TILE, at(...b, Y(eave)), at(...c, Y(eave)), g, f); s.quad(TILE, at(...d, Y(eave)), at(...a, Y(eave)), f, g); return [f, g]; };

// ---- The church. Front corners run from north to south, so the front looks west.
const NAVE = [[-30.04, -2.56], [-29.38, -9.29], [13.45, -5.36], [13.44, 0.69]], EAVE = BASE + 17.2;
const S = { block: [[-29.38, -9.29], [-28.98, -13.24], [-16.72, -11.9], [-17.08, -8.16]], low: [[-17.08, -8.16], [-16.72, -11.9], [-3.47, -10.47], [-4.12, -6.97]], east: [[-4.12, -6.97], [-3.47, -10.47], [5.82, -9.47], [7.61, -8.45], [7.37, -5.91]] };
const N = { block: [[-30.38, 0.95], [-30.04, -2.56], [-17.65, -1.52], [-18.21, 2.08]], low: [[-18.21, 2.08], [-17.65, -1.52], [-4.45, -0.4], [-4.84, 3.33]], east: [[-4.84, 3.33], [-4.45, -0.4], [6.08, 0.48], [5.37, 4.27]] };
const AISLE = [[-28.98, -13.24], [-28.65, -16.62], [-2.37, -13.01], [14.69, -7.46], [14.34, -4.86], [13.45, -5.36], [7.37, -5.91], [7.61, -8.45], [5.82, -9.47], [-3.47, -10.47], [-16.72, -11.9]], NORTH = [[-30.8, 5.1], [-30.38, 0.95], [-20.59, 1.87], [-21.19, 6.34]];
const CHAPELS = [[11.6, [[-21.4, 10.06], [-21.19, 6.34], [-20.59, 1.87], [-18.21, 2.08], [-11.41, 2.72], [-12.51, 10.76]]], [13.6, [[-12.51, 10.76], [-11.41, 2.72], [-4.84, 3.33], [5.37, 4.27], [4.51, 12.21], [-3.58, 11.46]]], [13.5, [[4.51, 12.21], [5.37, 4.27], [6.08, 0.48], [12.31, 1], [13.44, 0.69], [12.04, 12.9]]], [14.2, [[12.04, 12.9], [13.44, 0.69], [14.23, 0.06], [14.91, -2.43], [14.96, -3.85], [18.34, -3.4], [26.69, -1.73], [24.76, 9.15], [23.66, 8.97], [23.4, 11.83]]], [9.5, [[18.34, -3.4], [14.96, -3.85], [14.34, -4.86], [14.69, -7.46], [16.41, -6.62], [17.89, -5.12]]]];
const west = (a, b) => b[1] < a[1] - 1 && Math.abs(b[0] - a[0]) < 2 && a[0] < -25, south = (a, b) => b[0] > a[0] + 8;
const window = (x, y, w, h) => arch(x, w / 2, Y(BASE + y), Y(BASE + y + h), { n: 10 }), square = (x, y, w) => [[x - w / 2, Y(BASE + y)], [x + w / 2, Y(BASE + y)], [x + w / 2, Y(BASE + y + w)], [x - w / 2, Y(BASE + y + w)]];
const several = (l, each, make) => { const n = max(1, round(l / each)); return Array.from({ length: n }, (_, i) => make(((i + 0.5) * l) / n)); };

// The front of the nave with its door and rose window, and the gable above.
{ const f = k.face(NAVE[0], NAVE[1]), mid = f.l / 2, rose = circle(mid, Y(BASE + 11.2), 1.5, 32), door = arch(mid, 1.35, Y(BASE + 0.5), Y(BASE + 5.2), { n: 12, point: 0.35 }), top = Y(EAVE), ridge = top + 1.9;
  k.sheet(ROUGH, f, [[0, Y(foot(...NAVE[0]))], [f.l, Y(foot(...NAVE[1]))], [f.l, top], [mid, ridge], [0, top]], [rose, door]);
  k.reveal(TRIM, f, rose, -0.5, 0); k.reveal(TRIM, f, door, -0.9, 0); k.sheet(GLASS, f, rose, [], -0.5); k.sheet("paint #4e3d2f", f, door, [], -0.9);
  // The rose window: two rings, and ten spokes that end in small round arches.
  const ring = (r, w, out, z = 0) => k.band(TRIM, f, [...circle(mid, Y(BASE + 11.2), r, 32), [mid + r, Y(BASE + 11.2)]], w, out, z); ring(1.72, 0.45, 0.16); ring(1.3, 0.12, 0.12, -0.3); ring(0.36, 0.14, 0.12, -0.3);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; k.band(TRIM, f, [[mid + 0.4 * cos(a), Y(BASE + 11.2) + 0.4 * sin(a)], [mid + 1.28 * cos(a), Y(BASE + 11.2) + 1.28 * sin(a)]], 0.1, 0.12, -0.3); const b = a + PI / 10; k.band(TRIM, f, [...circle(mid + 1.08 * cos(b), Y(BASE + 11.2) + 1.08 * sin(b), 0.22, 10), [mid + 1.08 * cos(b) + 0.22, Y(BASE + 11.2) + 1.08 * sin(b)]], 0.07, 0.1, -0.3); }
  for (const [d, w] of [[1.6, 0.3], [2, 0.26]]) k.band(TRIM, f, arch(mid, d, Y(BASE + 0.5), Y(BASE + 5.4) + (d - 1.35), { n: 14, point: 0.4 }).slice(1), w, 0.16);
  // The gable's cornice and its small battlement, a ball and an iron cross.
  k.band(TRIM, f, [[-0.1, top], [mid, ridge], [f.l + 0.1, top]], 0.3, 0.25, -0.05);
  tails(STONE, f, 0.3, f.l - 0.3, (x) => top + 0.12 + 1.9 * (1 - Math.abs(x - mid) / mid), { each: 0.85, w: 0.4, h: 0.55 });
  const c = f.p(mid, 0, -0.2); k.turned(TRIM, [c[0], -c[2]], [[ridge, 0.3], [ridge + 0.5, 0.3], [ridge + 0.6, 0.42], [ridge + 1, 0.42], [ridge + 1.25, 0.1]], 10); for (const b of [[-0.04, 0.04, 1.2, 2.5], [-0.42, 0.42, 1.95, 2.03]]) k.block(BRONZE, f, mid + b[0], mid + b[1], ridge + b[2], ridge + b[3], -0.24, -0.16);
}
// The long walls of the nave above the aisles, and its roof.
walls(STONE, NAVE, EAVE, { from: BASE + 10, skip: (a) => a[0] < -30 && a[1] > -3, open: (a, b, l) => (l > 20 ? several(l, 6.2, (x) => window(x, 13.6, 1.3, 2.4)) : []) }); gable(NAVE, EAVE, 1.9);
for (const [a, b] of [[NAVE[1], NAVE[2]], [NAVE[3], NAVE[0]]]) { const f = k.face(a, b); band(TRIM, f, 0, f.l, Y(EAVE) - 0.35, 0.3); }
{ const f = k.face(NAVE[2], NAVE[3]); k.sheet(STONE, f, [[0, Y(EAVE)], [f.l, Y(EAVE)], [f.l / 2, Y(EAVE + 1.9)]]); }

// The blocks beside the nave, 15.8 m to their tops, with a battlement, small round windows and pinnacles on the front.
for (const [side, flip] of [[S, 1], [N, -1]]) {
  for (const [ring, up, name] of [[side.block, 15.8, "block"], [side.low, 12.7, "low"], [side.east, 15.8, "east"]]) {
    walls(name === "block" ? ROUGH : STONE, ring, BASE + up, { from: name === "block" ? undefined : BASE + 8, open: (a, b, l) => (west(a, b) ? [circle(l / 2 - flip * 0.3, Y(BASE + 11.7), 0.45, 18)] : l > 9 && (flip > 0 ? south(a, b) : b[0] < a[0] - 8) && name !== "low" ? [circle(l / 2, Y(BASE + 13.2), 0.9, 22)] : l > 9 && name === "low" && (flip > 0 ? south(a, b) : b[0] < a[0] - 8) ? several(l, 6, (x) => window(x, 10.7, 1, 1.6)) : []) });
    k.lid(TILE, ring, Y(BASE + up) - 0.02);
    if (name !== "low") for (const [a, b] of pairs(ccw(ring))) { const f = k.face(a, b), out = west(a, b) || (flip > 0 ? south(a, b) : b[0] < a[0] - 8); if (out && f.l > 2) { band(TRIM, f, 0, f.l, Y(BASE + up) - 0.15); tails(STONE, f, 0.3, f.l - 0.2, Y(BASE + up) + 0.05, { each: 1.05, w: 0.5, h: 0.7 }); } }
  }
  const corner = flip > 0 ? S.block[1] : N.block[0]; pinnacle(corner[0] + 0.35, corner[1] + flip * 0.35, BASE + 15.8);
}
for (const [e, n] of [[-29.6, -2.9], [-29, -8.9]]) pinnacle(e, n, EAVE);

// The aisles, 10.5 m high, with a square window beside the door on each side and a battlement on their outer walls.
for (const [ring, flip] of [[AISLE, 1], [NORTH, -1]]) {
  walls(ROUGH, ring, BASE + 10.5, { open: (a, b, l) => (west(a, b) ? [square(l / 2, 3.1, 0.95)] : flip > 0 && south(a, b) ? several(l, 7, (x) => window(x, 5.4, 0.9, 2.2)) : []) }); k.lid(TILE, ring, Y(BASE + 10.48));
  pairs(ccw(ring)).forEach(([a, b]) => { const f = k.face(a, b); if (west(a, b) || (flip > 0 && south(a, b))) { band(TRIM, f, 0, f.l, Y(BASE + 10.3)); tails(STONE, f, 0.3, f.l - 0.3, Y(BASE + 10.5)); } });
}
pinnacle(-28.3, -16.2, BASE + 10.5, 2);
{ const f = k.face(AISLE[1], AISLE[2]); for (let x = 3.6; x < f.l - 1; x += 6.8) { k.block(ROUGH, f, x - 0.45, x + 0.45, Y(foot(AISLE[1][0], AISLE[1][1])) , Y(BASE + 8.6), -0.1, 0.8); } }

// The chapels on the north and the choir on the east, with a low roof each, and the two small domes of the chapels.
for (const [up, ring] of CHAPELS) { walls(STONE, ring, BASE + up, { open: (a, b, l) => (l > 7 && (b[1] > a[1] + 5 || b[0] < a[0] - 6) ? [window(l / 2, up - 4.6, 1.1, 2.2)] : []) }); k.lid(TILE, ring, Y(BASE + up)); for (const [a, b] of pairs(ccw(ring))) { const f = k.face(a, b); band(TRIM, f, 0, f.l, Y(BASE + up) - 0.3, 0.3, 0.2); } }
for (const [e, n, r, z] of [[-7.4, 7, 2.6, 13.6], [-16.4, 6.2, 2.1, 11.6]]) { k.turned(STONE, [e, n], [[Y(BASE + z) - 0.1, r + 0.2], [Y(BASE + z) + 1.1, r + 0.2], [Y(BASE + z) + 1.15, r]], 16); k.turned(TILE, [e, n], Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * (PI / 2); return [Y(BASE + z) + 1.15 + r * 0.8 * sin(a), r * cos(a)]; }), 20); }

// ---- The porch of 1426: an arch on each of its three open sides, under a small battlement.
{ const P = [[-35.9, -1.7], [-35.2, -9.2], [-29.4, -8.7], [-30, -1.1]], up = 7.4, thick = 0.95, r = ccw(P);
  for (const [a, b] of pairs(r)) {
    if (a[0] > -31 && b[0] > -31) continue;
    const f = k.face(a, b), front = Math.abs(b[1] - a[1]) > 4, low = Y(min(foot(...a), foot(...b))), half = front ? 2.15 : 1.75, o = arch(f.l / 2, half, Y(BASE + 0.1), Y(BASE + 6), { n: 18, point: 0.6 });
    k.sheet(GOLD, f, [[0, low], [f.l, low], [f.l, Y(BASE + up)], [0, Y(BASE + up)]], [o]); k.sheet(GOLD, { p: (x, y, z) => f.p(f.l - x, y, z) }, [[thick, low], [f.l - thick, low], [f.l - thick, Y(BASE + up)], [thick, Y(BASE + up)]], [o.map(([x, y]) => [f.l - x, y])], -thick);
    k.reveal(TRIM, f, o, -thick, 0);
    for (const [d, w] of [[0.18, 0.24], [0.5, 0.2]]) k.band(TRIM, f, arch(f.l / 2, half + d, Y(BASE + 0.1), Y(BASE + 6) + d, { n: 18, point: 0.6 }).slice(1), w, 0.13);
    band(TRIM, f, -0.1, f.l + 0.1, Y(BASE + up) - 0.1, 0.25, 0.2); tails(GOLD, f, 0.05, f.l - 0.05, Y(BASE + up) + 0.12, { each: 0.95, w: 0.48, h: 0.6 });
  }
  k.lid(FLOOR, P, Y(BASE + up) - 0.05); s.quad(TRIM, ...ccw(P).reverse().map((p) => at(...p, Y(BASE + 6.7))));
  k.prism(FLOOR, P, Y(BASE - 2), Y(BASE + 0.1));
  for (let i = 1; i <= 5; i++) { const o = i * 0.4; k.prism(FLOOR, [[-35.9 - o, -1.7 + o * 0.4], [-35.2 - o, -9.2 - o * 0.4], [-35.2, -9.2 - o * 0.4], [-35.9, -1.7 + o * 0.4]], Y(BASE - 3), Y(BASE + 0.1 - i * 0.17)); }
}

// ---- The tower: 7.7 m a side, 25.7 m to the walk on its top and 29.6 m to the top of the wall with the bell.
{ const T = [[-52.45, -3.19], [-46.92, -8.52], [-41.33, -3.3], [-46.94, 2.28]], LOW = 717.8, z = (v) => Y(LOW + v), top = 25.7, pair = (x, y, h) => [-1, 1].map((q) => arch(x + q * 0.33, 0.27, z(y), z(y + h), { n: 8, point: 0.12 }));
  T.forEach((a, i) => {
    const b = T[(i + 1) % 4], f = k.face(a, b), mid = f.l / 2, low = Y(min(foot(...a), foot(...b))), front = i === 0, holes = [...pair(mid + 0.15, 11.8, 1.85), ...pair(mid + 0.15, 19.5, 1.85), arch(mid, 0.16, z(7), z(9.1), { n: 6 }), ...(front ? [[1.6, 22.8], [1, 15.9], [1.9, 18.6]].map(([x, y]) => [[x - 0.12, z(y)], [x + 0.12, z(y)], [x + 0.12, z(y + 0.6)], [x - 0.12, z(y + 0.6)]]) : [])];
    k.sheet(ROUGH, f, [[0, low], [f.l, low], [f.l, z(top)], [0, z(top)]], holes); for (const h of holes) { k.reveal(TRIM, f, h, -0.7, 0); k.sheet(DARK, f, h, [], -0.6); }
    k.rubble(FIELD, f, 0.4, f.l - 0.4, z(1.8), z(25.4), { each: 0.62, share: 0.5, clear: (x, y) => [[11.5, 14.8], [19.2, 22.6]].some(([p, q]) => Math.abs(x - mid) < 1.8 && y > z(p) && y < z(q)) || (Math.abs(x - mid) < 0.5 && y > z(6.6) && y < z(9.5)) || (front && x < 2.4 && ((y > z(15.4) && y < z(17)) || (y > z(18) && y < z(19.8)) || (y > z(22.3) && y < z(23.9)))) });
    // The ledge at its foot and the thin bands between the floors.
    k.block(STONE, f, -0.12, f.l + 0.12, low, z(1.7), -0.1, 0.14); for (const y of [6.6, 11.5, 19.2]) k.block(TRIM, f, -0.07, f.l + 0.07, z(y), z(y + 0.16), -0.1, 0.1);
    // The carved arches over each pair of windows, a zigzag and a round band.
    for (const y of [11.8, 19.5]) { for (const [r, w, out] of [[0.95, 0.16, 0.06], [1.5, 0.18, 0.12]]) k.band(TRIM, f, arch(mid + 0.15, r, z(y + 1.05), z(y + 1.05 + r + 0.35), { n: 16, point: 0.3 }).slice(2), w, out); for (let j = 0; j <= 14; j++) { const a0 = (j / 14) * PI, x = mid + 0.15 + 1.22 * cos(a0), v = z(y + 1.1) + 1.22 * sin(a0) + 0.22 * (1 - Math.abs(cos(a0))); k.slab(TRIM, f, [[x - 0.1, v], [x, v - 0.1], [x + 0.1, v], [x, v + 0.1]], 0, 0.07); } k.block(TRIM, f, mid + 0.15 - 0.06, mid + 0.21, z(y), z(y + 1.4), -0.5, -0.08); }
    // The top: a parapet with swallow tails on two sides, and the high wall with the bell on the other two, as the survey has it.
    const wall = i === 1 || i === 2;
    if (!wall) { k.block(ROUGH, f, 0, f.l, z(top), z(top + 0.75), -0.7, 0); if (front) tails(ROUGH, f, 0.05, f.l - 2.9, z(top + 0.7), { each: 1.45, w: 0.9, h: 1.45, z0: -0.7 }); else tails(ROUGH, f, 1.9, f.l - 0.05, z(top + 0.7), { each: 1.45, w: 0.9, h: 1.45, z0: -0.7 }); }
    else k.block(ROUGH, f, 0, f.l, z(top), z(i === 1 ? 29.6 : 28.9), -0.9, 0);
    if (front) { const x = f.l - 1.75, o = arch(x, 0.42, z(top + 0.7), z(28.7), { n: 10 }), out = [[f.l - 2.8, z(top)], [f.l, z(top)], [f.l, z(29.6)], [f.l - 1.3, z(29.6)], [f.l - 1.3, z(29.2)], [f.l - 2.8, z(29.2)]];
      k.sheet(ROUGH, f, out, [o], 0.01); k.sheet(ROUGH, { p: (u, y, w) => f.p(f.l - u, y, w) }, out.map(([u, y]) => [f.l - u, y]), [o.map(([u, y]) => [f.l - u, y])], -0.8); k.reveal(TRIM, f, o, -0.8, 0.01); k.block(ROUGH, f, f.l - 2.8, f.l - 1.3, z(29.19), z(29.2), -0.8, 0.01); k.block(ROUGH, f, f.l - 1.3, f.l, z(29.19), z(29.6), -0.8, 0.01); { const e = [[z(top), -0.8], [z(top), 0.01], [z(29.2), 0.01], [z(29.2), -0.8]].map(([y, w]) => f.p(f.l - 2.8, y, w)); s.quad(ROUGH, ...e); }
      const c = f.p(x, 0, -0.4); k.turned(BRONZE, [c[0], -c[2]], [[z(26.9), 0.36], [z(27), 0.33], [z(27.5), 0.22], [z(27.8), 0.14], [z(27.85), 0]], 14); k.block("wood #5b4632", f, x - 0.42, x + 0.42, z(27.85), z(28), -0.5, -0.3); }
  });
  k.lid(FLOOR, T, z(top + 0.02));
}

k.save(process.argv[2], ".cache/trapani/duomo.glb");
console.log(`Place it at "${HOME.join(", ")}". The map's ground is ${ZERO.toFixed(1)} m above the sea there.`);
