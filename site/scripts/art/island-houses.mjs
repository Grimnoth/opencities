// Draws the low houses of Honolulu's shore: wide hipped roofs with deep eaves, sliding doors to the garden, louvered windows, and flat-roofed newer ones.
// A house is a list of parts, each [kind, west, east, south, north, eave, pitch, ridge] on a plan in meters. The rectangle is the edge of the roof, and `eave` its height.
//   H a hipped roof   C a hipped roof cut flat, `ridge` meters above its eaves   U a gable whose ridge runs west to east, at north `ridge`
//   V a gable whose ridge runs south to north, at east `ridge`   P a flat or leaning roof: `eave` is its middle, and `pitch` and `ridge` its rise to the east and north
// The colors, doors and windows are typical ones, chosen by the house's number. Only the parts are measured.
import { side } from "./london-kit.mjs";

const { abs, max, min, round, sin, floor } = Math;
export const LOOK = {
  wall: ["stone #d8cfbd", "stone #e3ded2", "paint #c9c3ae", "stone #cfc0a6", "paint #b9b8a6"], modern: ["stone #e6e2d9", "stone #d3cdc1"],
  roof: { dark: ["slate #55524e", "slate #5b5047"], middle: ["slate #6f6153", "slate #5f6a5e", "slate #77695a"], pale: ["slate #8b8173", "slate #7d786e"] }, flat: "concrete #cfcac0", grit: "concrete #a5a095",
  trim: ["paint #efeae0", "paint #5a4635"], glass: "glass #33424a", frame: "paint #3b3531", wood: "paint #7c5a3c", rock: "ashlar #57524d",
};
const pick = (list, seed, k) => list[floor(abs(sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1 * list.length)];

/** The height of a part's roof over a spot, or -Infinity beside it. */
export function roofAt([kind, w, e, s, n, eave, pitch, ridge], u, v) {
  if (u < w || u > e || v < s || v > n) return -Infinity;
  if (kind === "P") return eave + pitch * (u - (w + e) / 2) + ridge * (v - (s + n) / 2);
  if (kind === "U") return eave + pitch * (v > ridge ? n - v : n - 2 * ridge + v);
  if (kind === "V") return eave + pitch * (u > ridge ? e - u : e - 2 * ridge + u);
  const y = eave + pitch * min(u - w, e - u, v - s, n - v);
  return kind === "C" ? min(y, eave + ridge) : y;
}
export const topAt = (parts, u, v) => parts.reduce((y, p) => max(y, roofAt(p, u, v)), -Infinity);

/** Draws one house. `d` has the kit's `k` and `s`, `ground` is the street's height under it, and `lift` moves the whole house up or down. `simple` leaves out what nobody sees from far away. */
export function islandHouse({ k, s }, { parts, tone, ground }, seed, { lift = 0, simple = false, facing = 1 } = {}) {
  const flat = parts[0][0] === "P", wall = pick(flat ? LOOK.modern : LOOK.wall, seed, 1), trim = flat ? LOOK.frame : pick(LOOK.trim, seed, 2), xyz = (u, y, v) => [u, y + lift, -v];
  parts.forEach((part, i) => {
    const [kind, w, e, so, n, eave, pitch, ridge] = part, sloped = kind !== "P", t = tone[i], roof = sloped ? pick(LOOK.roof[t < 6.5 ? "dark" : t < 10 ? "middle" : "pale"], seed, 3) : t > 18 ? LOOK.flat : LOOK.grit, over = sloped ? 0.9 : 0.45;
    const y = (u, v) => roofAt(part, min(e, max(w, u)), min(n, max(so, v))), p = (u, v) => xyz(u, y(u, v), v), face = (...q) => { for (let j = 1; j + 1 < q.length; j++) s.tri(roof, q[0], q[j], q[j + 1]); };
    const sw = p(w, so), se = p(e, so), ne = p(e, n), nw = p(w, n);
    let ends = [];
    if (kind === "P") face(sw, se, ne, nw);
    else if (kind === "U") { const a = p(w, ridge), b = p(e, ridge); face(sw, se, b, a); face(a, b, ne, nw); ends = [[a, nw, sw], [b, se, ne]]; }
    else if (kind === "V") { const a = p(ridge, so), b = p(ridge, n); face(sw, a, b, nw); face(a, se, ne, b); ends = [[a, sw, se], [b, ne, nw]]; }
    else {
      const half = min(e - w, n - so) / 2, r = kind === "C" ? min(half, ridge / pitch) : half, q = [p(w + r, so + r), p(e - r, so + r), p(e - r, n - r), p(w + r, n - r)];
      face(sw, se, q[1], q[0]); face(se, ne, q[2], q[1]); face(ne, nw, q[3], q[2]); face(nw, sw, q[0], q[3]);
      if (r < half - 0.05) face(...q);
    }
    // The edge of the roof, and its underside.
    const down = ([x, h, z], by = sloped ? 0.22 : 0.4) => [x, h - by, z], ring = [sw, se, ne, nw];
    ring.forEach((a, j) => { const b = ring[(j + 1) % 4]; if (abs(a[1] - b[1]) < 9) s.quad(trim, down(a), down(b), b, a); });
    // From far away the underside would melt into the roof and show through it.
    if (!simple) s.quad(trim, down(sw), down(nw), down(ne), down(se));
    // Walls stand back under the eaves, but run on where the next part begins.
    const others = parts.filter((_, j) => j !== i), meets = (u, v) => others.some((o) => roofAt(o, u, v) > ground + 1.8);
    const inset = (a, b, out) => { let hit = 0; for (let j = 1; j < 8; j++) if (meets(a[0] + ((b[0] - a[0]) * j) / 8 + out[0] * 0.8, a[1] + ((b[1] - a[1]) * j) / 8 + out[1] * 0.8)) hit++; return hit > 2 ? 0.05 : over; };
    const W = w + inset([w, so], [w, n], [-1, 0]), E = e - inset([e, so], [e, n], [1, 0]), S = so + inset([w, so], [e, so], [0, -1]), N = n - inset([w, n], [e, n], [0, 1]);
    if (E - W < 0.8 || N - S < 0.8) return;
    const plan = [[W, S], [E, S], [E, N], [W, N]], foot = ground + lift;
    // Something small and high is a clerestory or a lift on the roof below it.
    plan.forEach((a, j) => {
      const b = plan[(j + 1) % 4], f = side(a, b), low = sloped && !(kind === "U" && j % 2) && !(kind === "V" && !(j % 2)) ? min(y(...a), y(...b)) : min(y(...a), y(...b)), top = low + lift - 0.18, stories = max(1, round((low - ground - 0.2) / 3)), tall = (top - foot) / stories, holes = [];
      const lane = (j === 1 && facing > 0) || (j === 3 && facing < 0);
      if (!simple && f.long > 2 && top - foot > 2) for (let q = 0; q < stories; q++) {
        const many = max(1, floor(f.long / 3.7)), bay = f.long / many, floorY = foot + q * tall + 0.12;
        for (let c = 0; c < many; c++) {
          const u = (c + 0.5) * bay, [pu, pv] = f.plan(u, 0.5);
          if (others.some((o) => { const h = roofAt(o, pu, pv) + lift; return h > floorY + 1.2 && h > floorY; })) continue;
          const r = abs(sin(seed * 3.7 + i * 17 + j * 5.3 + q * 29 + c * 11) * 9973) % 1, room = tall - 0.45;
          if (lane && !q && !c && bay > 2.9 && i === 0) holes.push({ u0: u - min(2.4, bay / 2 - 0.25), u1: u + min(2.4, bay / 2 - 0.25), y0: floorY - 0.1, y1: floorY + min(2.2, room), deep: 0.18, fill: garage(k, f) });
          else if (r < (flat ? 0.6 : 0.42)) { const h = min(bay / 2 - 0.3, flat ? 1.7 : 1.35); if (h > 0.4) holes.push({ u0: u - h, u1: u + h, y0: floorY, y1: floorY + min(flat ? 2.5 : 2.15, room), deep: 0.12, fill: sliding(k, f, max(2, round(h * 1.6))) }); }
          else if (r < 0.88) { const h = min(bay / 2 - 0.35, 0.75); if (h > 0.3) holes.push({ u0: u - h, u1: u + h, y0: floorY + 0.95, y1: floorY + min(2.15, room), deep: 0.1, fill: louvers(k, f) }); }
        }
      }
      k.wall(wall, f, 0, f.long, foot - 1.6, top, 0, holes);
      if (!simple && !flat && pick([0, 1], seed, 5)) k.block(LOOK.rock, f, -0.06, f.long + 0.06, foot - 1.6, foot + 0.1, 0, 0.07);
    });
    // The ends of a gable.
    if (kind === "U") for (const [u, a] of [[W, 1], [E, -1]]) { const q = [xyz(u, y(u, S) - 0.2, S), xyz(u, y(u, ridge) - 0.1, ridge), xyz(u, y(u, N) - 0.2, N)], base = min(q[0][1], q[2][1]) - 0.1, l = [q[0][0], base, q[0][2]], h = [q[2][0], base, q[2][2]]; const poly = [l, q[0], q[1], q[2], h]; for (let j = 1; j < 4; j++) a > 0 ? s.tri(wall, poly[0], poly[j], poly[j + 1]) : s.tri(wall, poly[0], poly[j + 1], poly[j]); }
    if (kind === "V") for (const [v, a] of [[S, -1], [N, 1]]) { const q = [xyz(W, y(W, v) - 0.2, v), xyz(ridge, y(ridge, v) - 0.1, v), xyz(E, y(E, v) - 0.2, v)], base = min(q[0][1], q[2][1]) - 0.1, poly = [[q[0][0], base, q[0][2]], q[0], q[1], q[2], [q[2][0], base, q[2][2]]]; for (let j = 1; j < 4; j++) a > 0 ? s.tri(wall, poly[0], poly[j], poly[j + 1]) : s.tri(wall, poly[0], poly[j + 1], poly[j]); }
    // Closed triangles under the overhang of a gable, seen from the yard.
    for (const [a, b, c] of ends) s.tri(trim, down(a, 0.02), down(b, 0.02), down(c, 0.02));
  });
}
const sliding = (k, f, n) => (h, e) => { k.pane(LOOK.glass, f, h.u0, h.u1, h.y0, h.y1, e); for (let i = 0; i <= n; i++) { const u = h.u0 + ((h.u1 - h.u0) * i) / n; k.block(LOOK.frame, f, max(h.u0, u - 0.04), min(h.u1, u + 0.04), h.y0, h.y1, e, e + 0.05); } };
const louvers = (k, f) => (h, e) => { k.pane(LOOK.glass, f, h.u0, h.u1, h.y0, h.y1, e); const n = round((h.y1 - h.y0) / 0.2); for (let i = 1; i < n; i++) { const y = h.y0 + ((h.y1 - h.y0) * i) / n; k.block("paint #cfcabd", f, h.u0, h.u1, y - 0.015, y + 0.015, e, e + 0.05); } };
const garage = (k, f) => (h, e) => { k.pane(LOOK.wood, f, h.u0, h.u1, h.y0, h.y1, e); for (let i = 1; i < 5; i++) { const y = h.y0 + ((h.y1 - h.y0) * i) / 5; k.block("paint #5f442c", f, h.u0, h.u1, y - 0.02, y + 0.02, e, e + 0.03); } };
