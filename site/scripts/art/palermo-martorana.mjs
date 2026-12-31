// Draws La Martorana (Santa Maria dell'Ammiraglio) and its neighbour San Cataldo in Palermo.
//   node site/scripts/art/palermo-martorana.mjs martorana .cache/palermo/martorana.glb     (or cataldo .cache/palermo/cataldo.glb)
// Outlines: OpenStreetMap. Heights of the roof corners: Regione Siciliana, Carta Tecnica Regionale 1:10000, CC BY 4.0, less the 14 m of Piazza Bellini.
// Both churches stand on a terrace about 3 m above the square: 19 steps on the map lead up to it.
// Estimated from open photos: the storeys, openings, columns, scrolls and domes, and every height the survey doesn't give.
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";
import { deepen } from "./palermo-ground.mjs";

const { PI, cos, sin, hypot, max, abs, sqrt } = Math, [, , which, file] = process.argv.length > 3 ? process.argv : [0, 0, "martorana", process.argv[2]];
const s = shape(), at = (e, n, y) => [e, y, -n], pairs = (p) => p.map((a, i) => [a, p[(i + 1) % p.length]]);
const area = (p) => pairs(p).reduce((t, [a, b]) => t + a[0] * b[1] - a[1] * b[0], 0) / 2, ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);
const flat = (out, holes, put) => { const o = ccw(out), h = holes.map((q) => [...ccw(q)].reverse()), all = [...o, ...h.flat()], v = (p) => p.map(([a, b]) => new Vector2(a, b)); for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) { const p = f.map((i) => all[i]); put(area(p) < 0 ? p.reverse() : p); } };
const prism = (m, out, y0, y1, roof = m) => { for (const [p, q] of pairs(ccw(out))) s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); flat(out, [], (p) => s.tri(roof, ...p.map(([a, b]) => at(a, b, y1)))); };
const turned = (m, [e, n], list, sides = 12, turn = PI / sides) => s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 2 * PI + turn; return at(e + max(r, 0.02) * cos(a), n + max(r, 0.02) * sin(a), y); })));
/** A wall seen from outside: how far to the right of its left foot, up, and out. */
const face = ([a, b], [c, d]) => { const l = hypot(c - a, d - b), u = [(c - a) / l, (d - b) / l]; return { l, spot: (x, z = 0) => [a + u[0] * x + u[1] * z, b + u[1] * x - u[0] * z], p(x, y, z = 0) { return at(...this.spot(x, z), y); } }; };
const arch = (x, w, y0, y1, { pointed = false, n = 8 } = {}) => { const h = w / 2, r = pointed ? h * 1.25 : h, top = Array.from({ length: n + 1 }, (_, i) => { const t = -1 + (2 * i) / n; return [x + t * h, y1 - r + r * (pointed ? 1 - abs(t) ** 1.8 : sqrt(1 - t * t))]; }); return [[x - h, y0], ...top, [x + h, y0]]; };
/** Fills a shape on a wall. */
const patch = (m, f, line, z) => flat(line, [], (p) => s.tri(m, ...p.map(([x, y]) => f.p(x, y, z))));
/** A wall with real openings, and the sides of each one. */
const pierced = (m, f, x0, x1, y0, y1, holes, deep, z = 0) => { flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], holes, (p) => s.tri(m, ...p.map(([x, y]) => f.p(x, y, z)))); for (const h of holes) for (const [a, b] of pairs(ccw(h))) s.quad(m, f.p(...b, z), f.p(...a, z), f.p(...a, z - deep), f.p(...b, z - deep)); };
/** A band of stone around an arch: its face and its two edges. */
const ring = (m, f, line, wide, z0, z1) => { const mid = (line[0][0] + line.at(-1)[0]) / 2, half = (line.at(-1)[0] - line[0][0]) / 2, k = (half + wide) / half, spring = line[1][1], out = line.map(([x, y]) => [mid + (x - mid) * k, y <= spring ? y : spring + (y - spring) * k]); for (let i = 0; i + 1 < line.length; i++) { const [a, b, c, d] = [line[i], line[i + 1], out[i + 1], out[i]]; s.quad(m, f.p(...d, z1), f.p(...c, z1), f.p(...b, z1), f.p(...a, z1)); s.quad(m, f.p(...d, z0), f.p(...c, z0), f.p(...c, z1), f.p(...d, z1)); s.quad(m, f.p(...a, z1), f.p(...b, z1), f.p(...b, z0), f.p(...a, z0)); } };
/** A box on a wall. */
const slab = (m, f, x0, x1, y0, y1, z0, z1) => { const c = (y) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => f.p(x, y, z)); s.skin(m, [c(y0), c(y1)], { base: true }); };
/** A stepped moulding along a line of points, pushed out to the right of the way it runs. */
const moulding = (m, line, list) => { const push = line.map((p, i) => { const a = line[max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), q = (i, [y, z]) => at(line[i][0] + push[i][0] * z, line[i][1] + push[i][1] * z, y); for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k + 1 < list.length; k++) s.quad(m, q(i, list[k]), q(i + 1, list[k]), q(i + 1, list[k + 1]), q(i, list[k + 1])); };
const column = (m, spot, y0, y1, r) => turned(m, spot, [[y0, r * 1.5], [y0 + r, r * 1.4], [y0 + r * 1.2, r], [y1 - r * 2.4, r * 0.9], [y1 - r * 0.4, r * 1.5], [y1, r * 1.6]], 8);
const T = 3, WARM = "ashlar #c2a274", PALE = "stone #cfb68c", DARK = "glass #2f3032", TILE = "brick #9a5f42";

const draw = {
  martorana() {
    // The church's own directions: u to the east, v to the north. They lie 5.9 degrees off the map's.
    const A = 0.1023, w = (u, v) => [u * cos(A) - v * sin(A), u * sin(A) + v * cos(A)], block = (u0, u1, v0, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)], PLASTER = "paint #d0ab84", GREY = "stone #b9b4a8", WOOD = "wood #5b4634";
    // The terrace with its wall towards the square and the stairs through it.
    const WALL = "ashlar #b3925f", FLOOR = "stone #b8a98d";
    const terrace = [[-48.6, 11], [-25, 10.2], [-25, 2.9], [-23, 2.9], [-23, 10.4], [-12, 11.7], [7.2, 12.4], [8.4, 12.9], [22.8, 12.2], [24, 4], [26.8, -20], [15.4, -19.4], [13.9, -11.8], [-2, -13.4], [-26, -13], [-32.5, -12.6], [-33.4, -8.4], [-38, -7.7], [-43.8, -4.2], [-49.8, -3]];
    prism(WALL, terrace, 0, T, FLOOR);
    { const run = [[-48.6, 11], [-25, 10.2]], more = [[-23, 10.4], [-12, 11.7], [7.2, 12.4]]; for (const r of [run, more]) { const line = [...r].reverse(); moulding("stone #b89a6c", line, [[0, 0.3], [0.5, 0.3], [0.6, 0], [T - 0.45, 0], [T - 0.35, 0.22], [T, 0.22], [T + 0.02, 0]]); for (let i = 0; i + 1 < line.length; i++) { const f = face(line[i], line[i + 1]); s.bar("metal #4a4a48", f.p(0, T + 0.95, -0.2), f.p(f.l, T + 0.95, -0.2), 0.05); for (let x = 0.5; x < f.l; x += 1.6) s.bar("metal #4a4a48", f.p(x, T, -0.2), f.p(x, T + 0.95, -0.2), 0.05); } } }
    for (let i = 0; i < 10; i++) s.box("stone #a99a80", -24, -(10.1 - i * 0.72 - 0.36), 2, 0.72, 0, (T * (i + 1)) / 10);

    // The Norman church: plain walls with stepped round arches, and the later apse in the east.
    const N = 12.9, body = block(-1.4, 15.3, -6.83, 6.42); prism(WARM, body, T, N, TILE); prism(WARM, block(15.3, 21.5, -3.9, 3.85), T, N + 0.9, TILE);
    for (const [a, b] of pairs(ccw(body)).filter((_, i) => i !== 3)) {
      const f = face(a, b), side = f.l > 14; moulding(PALE, [a, b], [[N - 0.45, 0], [N - 0.35, 0.22], [N + 0.25, 0.22], [N + 0.3, -0.3]]);
      for (const [x, wide] of side ? [[2.2, 2.6], [6.1, 3.7], [10.4, 2.9], [14.4, 2.2]].map(([x, q]) => [a[1] < 0 && f.p(1, 0)[2] > 0 ? f.l - x : x, q]) : [[2.4, 2.8], [f.l - 2.4, 2.8]]) { for (const [k, z] of [[1, 0.24], [0.72, 0.16]]) ring(PALE, f, arch(x, wide * k, T + 1, T + 7.9 - (1 - k) * 2), 0.32, 0, z); const o = arch(x, 0.85, T + 5, T + 7); patch(DARK, f, o, 0.05); ring(PALE, f, o, 0.18, 0, 0.12); }
    }
    { const f = face(w(15.3, 6.42), w(-1.4, 6.42)); slab(WOOD, f, 9.7, 11, T, T + 3, 0, 0.1); slab(PALE, f, 9.3, 11.4, T + 3, T + 3.5, 0, 0.22); }
    { const g = face(w(21.5, -3.9), w(21.5, 3.85)); slab(DARK, g, 3.2, 4.5, T + 5.2, T + 7.6, 0, 0.1); for (const x of [0.3, 7]) slab(PALE, g, x, x + 0.5, T, N + 0.5, 0, 0.2); moulding(PALE, [w(15.3, -3.9), w(21.5, -3.9), w(21.5, 3.85), w(15.3, 3.85)], [[N + 0.4, 0], [N + 0.55, 0.3], [N + 0.95, 0.35], [N + 1, -0.2]]); }
    // The drum with its eight windows, and the low red dome.
    const dome = w(8.6, -0.2); prism(WARM, block(6, 11.2, -2.8, 2.4), N, N + 0.5); turned(WARM, dome, [[N + 0.4, 2.75], [N + 2.5, 2.75]], 8); turned(PALE, dome, [[N + 2.4, 2.9], [N + 2.7, 2.95], [N + 2.75, 2.2]], 8);
    for (let i = 0; i < 8; i++) { const c = (k) => { const a = ((k + 0.5) / 8) * 2 * PI; return [dome[0] + 2.75 * cos(a), dome[1] + 2.75 * sin(a)]; }, f = face(c(i), c(i + 1)), o = arch(f.l / 2, 0.75, N + 0.8, N + 2.05); patch(DARK, f, o, 0.04); ring(PALE, f, o, 0.14, 0, 0.1); }
    turned("brick #b0623c", dome, Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * (PI / 2); return [N + 2.7 + 1.35 * sin(a), 2.12 * cos(a)]; }), 24);

    // The long nave of the 1500s and 1600s, plastered, that runs from the Baroque front to the south.
    const nave = block(-14.8, -1.4, -9.46, 7.4), H = T + 12; prism(PLASTER, nave, T, H, TILE); moulding(PALE, [...nave.slice(3), ...nave.slice(0, 3)], [[H - 0.4, 0], [H - 0.2, 0.3], [H + 0.1, 0.35], [H + 0.15, -0.2]]);
    { const g = (u, v, y) => at(...w(u, v), y), k = [H + 0.1, H + 1.7]; s.quad(TILE, g(-14.8, -9.46, k[0]), g(-8.1, -9.46, k[1]), g(-8.1, 7.6, k[1]), g(-14.8, 7.6, k[0])); s.quad(TILE, g(-8.1, -9.46, k[1]), g(-1.4, -9.46, k[0]), g(-1.4, 7.6, k[0]), g(-8.1, 7.6, k[1])); s.tri(PLASTER, g(-14.8, -9.46, k[0]), g(-1.4, -9.46, k[0]), g(-8.1, -9.46, k[1])); }
    { const f = face(w(-14.8, 7.4), w(-14.8, 1.8)); slab(DARK, f, 2, 3.7, T + 6.4, T + 9, 0, 0.08); const g = face(w(-14.8, -9.46), w(-1.4, -9.46)); for (const x of [3, 6.7, 10.4]) slab(DARK, g, x - 0.7, x + 0.7, T + 7, T + 9.6, 0, 0.08); }

    // The Baroque front curves inwards between two piers. The line runs from its east end to its west end.
    const BASE = "ashlar #b9935c", mid = -7.95, curve = (half, back, from) => { const list = []; for (let i = 0; i <= 12; i++) { const t = -1 + i / 6, x = abs(t) > 0.84 ? 1 : abs(t) < 0.5 ? 0 : 0.5 - 0.5 * cos(((abs(t) - 0.5) / 0.34) * PI); list.push(w(mid - t * half, from - back * (1 - x))); } return list; };
    const low = curve(6.55, 1.5, 10.03), high = curve(5.75, 1.5, 9.85), L1 = T + 6.9, sheet = (m, line, y0, y1) => { for (let i = 0; i + 1 < line.length; i++) s.quad(m, at(...line[i], y0), at(...line[i + 1], y0), at(...line[i + 1], y1(i + 1)), at(...line[i], y1(i))); };
    // The top of the upper storey swings up to the two corners.
    const top = (i) => T + 12.4 + 1 * max(0, (abs(i - 6) / 6 - 0.35) / 0.65) ** 1.5;
    const solid = (line, back, y0, y1) => { const e = line[0], x = line.at(-1), p = [w(mid + back, 7.2), w(mid - back, 7.2)]; sheet(BASE, line, y0, y1); s.quad(BASE, at(...p[0], y0), at(...e, y0), at(...e, y1(0)), at(...p[0], y1(0))); s.quad(BASE, at(...x, y0), at(...p[1], y0), at(...p[1], y1(12)), at(...x, y1(12))); s.quad(PLASTER, at(...p[1], y0), at(...p[0], y0), at(...p[0], y1(0)), at(...p[1], y1(12))); for (let i = 0; i < 12; i++) { const a = p[0], b = p[1], m = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)]; s.quad(PALE, at(...line[i], y1(i)), at(...line[i + 1], y1(i + 1)), at(...m((i + 1) / 12), y1(i + 1)), at(...m(i / 12), y1(i))); } };
    solid(low, 6.55, T, () => L1); solid(high, 5.75, L1, top);
    const ends = (line, back) => [w(mid + back, 7.4), ...line, w(mid - back, 7.4)];
    moulding(BASE, ends(low, 6.55), [[T, 0.35], [T + 1.2, 0.35], [T + 1.35, 0.05]]); moulding(PALE, ends(low, 6.55), [[L1 - 1.3, 0], [L1 - 1.2, 0.15], [L1 - 0.7, 0.15], [L1 - 0.45, 0.45], [L1, 0.6], [L1 + 0.08, 0]]);
    { const line = high; for (let i = 0; i < 12; i++) for (const [[a, za], [b, zb]] of [[[-0.95, 0.02], [-0.85, 0.15]], [[-0.85, 0.15], [-0.45, 0.2]], [[-0.45, 0.2], [0, 0.6]], [[0, 0.6], [0.15, 0.6]], [[0.15, 0.6], [0.2, 0]]]) { const n = (j) => { const p = line[max(0, j - 1)], q = line[Math.min(12, j + 1)], l = hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }, q = (j, y, z) => at(line[j][0] + n(j)[0] * z, line[j][1] + n(j)[1] * z, top(j) + y); s.quad(PALE, q(i, a, za), q(i + 1, a, za), q(i + 1, b, zb), q(i, b, zb)); } }
    // Flat pilasters where the wall turns, in both storeys.
    for (const [line, y0, y1] of [[low, T + 1.3, () => L1 - 1.3], [high, L1 + 0.1, (i) => top(i) - 0.95]]) for (const i of [0, 1, 2, 3, 8, 9, 10, 11]) { const f = face(line[i], line[i + 1]), k = [0, 11].includes(i) ? 0.62 : 0.5; slab("ashlar #cdaa73", f, f.l / 2 - k / 2, f.l / 2 + k / 2, y0, y1(i), 0, 0.24); slab(PALE, f, f.l / 2 - k / 2 - 0.08, f.l / 2 + k / 2 + 0.08, y1(i) - 0.55, y1(i), 0, 0.3); }
    // A pale field, the grey marble portal and the window over it.
    const f = face(w(mid + 6.55, 8.58), w(mid - 6.55, 8.58)), c = 6.55; slab("paint #d6bd92", f, c - 2.75, c + 2.75, T + 0.6, L1 - 1.3, 0, 0.12); slab("paint #d9c7a4", f, c - 3.3, c + 3.3, L1 + 0.6, T + 11.4, -0.4, 0.02);
    slab(GREY, f, c - 1.45, c + 1.45, T, T + 4.9, 0.1, 0.3); slab(WOOD, f, c - 0.92, c + 0.92, T + 0.1, T + 4, 0.2, 0.36); { const o = arch(c, 2.7, T + 4.2, T + 5.4); patch(GREY, f, o, 0.32); ring(PALE, f, o, 0.2, 0.1, 0.45); slab(PALE, f, c - 0.45, c + 0.45, T + 4.4, T + 5.2, 0.3, 0.55); }
    for (const k of [-1, 1]) {
      slab(GREY, f, c + k * 2.1 - 0.75, c + k * 2.1 + 0.75, T, T + 1.3, 0.1, 1.1); for (const d of [-0.36, 0.36]) column(GREY, f.spot(c + k * 2.1 + d, 0.7), T + 1.3, T + 5.4, 0.23);
      slab(GREY, f, c + k * 2.1 - 0.75, c + k * 2.1 + 0.75, T + 5.4, T + 6.6, 0.1, 1.05); slab(PALE, f, c + k * 2.1 - 0.9, c + k * 2.1 + 0.9, T + 6.6, L1, 0.1, 1.2);
      s.bar(GREY, f.p(c + k * 2.7, L1 + 0.25, 0.6), f.p(c + k * 1.35, L1 + 1.15, 0.6), 0.9, 0.35); // half of a broken gable
      slab(DARK, f, c + k * 2.65 - 0.5, c + k * 2.65 + 0.5, T + 7.6, T + 9.5, 0, 0.08); slab(PALE, f, c + k * 2.65 - 0.7, c + k * 2.65 + 0.7, T + 9.6, T + 9.85, 0, 0.35); for (const d of [-0.6, 0.6]) slab(PALE, f, c + k * 2.65 + d - 0.1, c + k * 2.65 + d + 0.1, T + 7.4, T + 9.6, 0, 0.16);
      slab(GREY, f, c + k * 1.15 - 0.3, c + k * 1.15 + 0.3, L1, T + 10.4, 0, 0.5); s.bar(GREY, f.p(c + k * 1.85, T + 10.7, 0.35), f.p(c, T + 11.6, 0.35), 0.8, 0.22);
      // The scroll on each shoulder.
      const g = w(mid - k * 6.1, 8.9), h = w(mid - k * 6.1, 7.6); s.bar(PALE, at(...g, L1 + 1.4), at(...h, L1 + 1.4), 1, 1); { const q = face(w(mid + 6.55, 10.1), w(mid - 6.55, 10.1)), o = k > 0 ? 12.55 : 0.55, disc = (m, r, z0, z1) => s.skin(m, [z0, z1].map((z) => Array.from({ length: 16 }, (_, i) => { const a = -(i / 16) * 2 * PI; return q.p(o + r * cos(a), L1 + 0.95 + r * sin(a), z); }).reverse())); disc(PALE, 0.8, -1.4, -0.35); disc("stone #a08a66", 0.58, -0.4, -0.33); disc(PALE, 0.42, -0.4, -0.27); disc("stone #a08a66", 0.2, -0.3, -0.24); slab(PALE, q, o - 0.65, o + 0.65, L1, L1 + 1.6, -1.6, -0.6); }
    }
    slab(GREY, f, c - 3, c + 3, T + 6.55, L1 - 0.02, 0.1, 0.7); slab(GREY, f, c - 0.85, c + 0.85, L1 + 0.5, T + 10.4, 0, 0.25); slab(DARK, f, c - 0.55, c + 0.55, T + 7.6, T + 9.8, 0.1, 0.3); slab(GREY, f, c - 1.8, c + 1.8, T + 10.4, T + 10.75, 0, 0.7); patch(GREY, f, [[c - 1.7, T + 10.7], [c + 1.7, T + 10.7], [c, T + 11.55]], 0.3);
    slab(PALE, f, c - 0.35, c + 0.35, T + 11.5, T + 12.1, 0.1, 0.5); s.bar("copper #5d7d78", f.p(c, T + 12, 0.3), f.p(c, T + 13.4, 0.3), 0.16); s.bar("copper #5d7d78", f.p(c - 0.42, T + 12.9, 0.3), f.p(c + 0.42, T + 12.9, 0.3), 0.16);

    // The bell tower of about 1150: a porch, a storey with one big cushioned arch on each side, and two open storeys with columns on their corners.
    const M = [-17.05, -0.4], R = 2.2, sides = (r) => { const q = block(M[0] - r, M[0] + r, M[1] - r, M[1] + r); return pairs(q).map(([a, b]) => face(a, b)); }, square = (r, y0, y1, m = PALE) => prism(m, block(M[0] - r, M[0] + r, M[1] - r, M[1] + r), y0, y1), corners = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => w(M[0] + a, M[1] + b));
    const hollow = (r, y0, y1, deep, holes) => sides(r).forEach((g, i) => { pierced(WARM, g, 0, g.l, y0, y1, holes(g.l / 2, i), deep); const b = face(g.spot(g.l, -deep), g.spot(0, -deep)); pierced(WARM, b, 0, b.l, y0, y1, holes(b.l / 2, i), 0.01); });
    /** A pair of small arches on a column, set back in an opening. */
    const pair = (g, x, wide, y0, y1, z, m = PALE) => { const k = wide / 4, holes = [-1, 1].map((d) => arch(x + d * k, wide / 2 - 0.2, y0, y1 - 0.75, { n: 6 })), outer = arch(x, wide, y0 - 0.02, y1); flat(outer, holes.map((h) => h.map(([a, b]) => [a, max(b, y0)])), (p) => { s.tri(m, ...p.map(([a, b]) => g.p(a, b, z))); s.tri(m, ...p.map(([a, b]) => g.p(a, b, z - 0.25)).reverse()); }); column(PALE, g.spot(x, z - 0.1), y0, y1 - 1.05, 0.12); };
    const lv = [T, T + 5.4, T + 11.3, T + 16.6, T + 21.2];
    hollow(R, lv[0], lv[1], 0.55, (x) => [arch(x, 2.3, T + 0.05, T + 4.3, { pointed: true })]); sides(R).forEach((g) => { ring(PALE, g, arch(g.l / 2, 2.3, T, T + 4.3, { pointed: true }), 0.3, 0, 0.14); for (const x of [0.75, g.l - 0.75]) column(PALE, g.spot(x, 0.02), T, T + 2.9, 0.14); });
    hollow(R, lv[1], lv[2], 0.6, (x) => [arch(x, 1.75, lv[1] + 0.8, lv[1] + 4.7)]); sides(R).forEach((g) => { const x = g.l / 2; pair(g, x, 1.75, lv[1] + 0.8, lv[1] + 4.7, -0.25); for (const [q, z] of [[0.05, 0.12], [0.42, 0.24]]) ring(q ? PALE : WARM, g, arch(x, 1.75 + 2 * q, lv[1] + 0.8, lv[1] + 4.7 + q), 0.3, 0, z); for (let i = 0; i < 13; i++) { const a = (i / 12) * PI, y = lv[1] + 4.7 - 0.87; s.bar("stone #a9895a", g.p(x + cos(a) * 0.95, y + sin(a) * 0.95, 0.28), g.p(x + cos(a) * 1.55, y + sin(a) * 1.55, 0.28), 0.13, 0.12); } for (let i = 0; i < 7; i++) for (const d of [-1, 1]) slab("stone #a9895a", g, x + d * 1.25 - 0.3, x + d * 1.25 + 0.3, lv[1] + 0.9 + i * 0.42, lv[1] + 1.1 + i * 0.42, 0.2, 0.33); });
    for (const [k, y0, y1, r] of [[0, lv[2], lv[3], 1.72], [1, lv[3], lv[4], 1.6]]) {
      hollow(r, y0, y1, 0.42, (x) => [arch(x, 1.7, y0 + 0.5, y1 - 0.75)]); sides(r).forEach((g) => { pair(g, g.l / 2, 1.7, y0 + 0.5, y1 - 0.75, -0.12); ring(PALE, g, arch(g.l / 2, 1.7, y1 - 1.65, y1 - 0.75), 0.24, 0, 0.2); });
      // Each corner is a small round turret ringed by thin columns.
      for (const c of corners(r - 0.05)) { turned(WARM, c, [[y0, 0.5], [y1 - 0.1, 0.5]], 12); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, q = [c[0] + 0.58 * cos(a), c[1] + 0.58 * sin(a)]; if (hypot(q[0] - w(...M)[0], q[1] - w(...M)[1]) > r + 0.3) column(PALE, q, y0 + 0.4, y1 - 1, 0.1); } turned(PALE, c, [[y0, 0.72], [y0 + 0.35, 0.72], [y0 + 0.4, 0.5]], 12); turned(PALE, c, [[y1 - 1, 0.55], [y1 - 0.9, 0.72], [y1 - 0.1, 0.72], [y1, 0.62]], 12); }
    }
    for (const [y, r] of [[lv[1], R + 0.18], [lv[2], R + 0.16], [lv[3], 1.95]]) { square(r, y - 0.22, y + 0.12); }
    square(1.7, lv[4] - 0.3, lv[4], WARM); turned(WARM, w(...M), [[lv[4] - 0.1, 1.9], [lv[4] + 0.2, 1.8]], 8);
  },

  // A plain stone box with stepped arches, a cresting like lace, and three red domes in a row.
  cataldo() {
    const RED = "paint #b5463c", OLD = "ashlar #bfa67d", box = [[-42.6, -3.15], [-30.15, -4.4], [-29.15, 4.85], [-41.75, 6.1]], W = T + 7.7, sum = box.reduce(([a, b], [x, y]) => [a + x / 4, b + y / 4], [0, 0]); prism(OLD, box, 0, W, "stone #b7a68a");
    const lace = (line) => { for (let i = 0; i + 1 < line.length; i++) { const g = face(line[i], line[i + 1]), n = Math.max(1, Math.round(g.l / 0.42)); s.quad("stone #a08a66", g.p(0, W - 0.5, 0.06), g.p(g.l, W - 0.5, 0.06), g.p(g.l, W, 0.06), g.p(0, W, 0.06)); slab(PALE, g, 0, g.l, W - 0.62, W - 0.5, 0, 0.14); slab(PALE, g, 0, g.l, W, W + 0.16, -0.2, 0.16); for (let k = 0; k < n; k++) { const x = ((k + 0.5) * g.l) / n; slab(PALE, g, x - 0.07, x + 0.07, W + 0.16, W + 0.5, -0.12, 0.02); slab(PALE, g, x - 0.17, x + 0.17, W + 0.4, W + 0.68, -0.12, 0.02); } } };
    const [SW, SE, NE, NW] = box, east = face(SE, NE), bow = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * PI; return east.spot(east.l / 2 - 1.45 * cos(a), 0.85 * sin(a)); });
    prism(OLD, bow, 0, W, "stone #b7a68a"); lace([SW, SE, east.spot(east.l / 2 - 1.45), ...bow.slice(1, -1), east.spot(east.l / 2 + 1.45), NE, NW, SW]);
    const window = (g, x, wide, y0, y1, big) => { for (const [k, z] of [[1, 0.16], [0.7, 0.1]]) ring(PALE, g, arch(x, big * k, T + 1.4, W - 0.9 - (1 - k) * 1.3, { pointed: true }), 0.12, 0, z); const o = arch(x, wide, y0, y1, { pointed: true }); patch(DARK, g, o, 0.05); ring(PALE, g, o, 0.1, 0, 0.12); for (let i = 1; i < 4; i++) s.bar("stone #d8ccb2", g.p(x - wide / 2, y0 + ((y1 - y0) * i) / 4.6, 0.08), g.p(x + wide / 2, y0 + ((y1 - y0) * i) / 4.6, 0.08), 0.06); s.bar("stone #d8ccb2", g.p(x, y0, 0.08), g.p(x, y1, 0.08), 0.06); };
    for (const [a, b, xs] of [[NE, NW, [3.9, 7.2, 10.5]], [SW, SE, [3, 6.3, 9.6]]]) { const g = face(a, b); for (const x of xs) window(g, x, 0.95, T + 4.1, T + 5.9, 2.7); ring(PALE, g, arch(1.4, 1.1, T + 1.4, W - 1.1, { pointed: true }), 0.12, 0, 0.12); }
    { const g = face(NE, NW), o = arch(10.4, 1.15, T + 0.5, T + 3.1, { pointed: true }); patch("wood #3e3128", g, o, 0.2); ring(PALE, g, o, 0.16, 0, 0.26); for (let i = 0; i < 3; i++) slab(PALE, g, 9.5 - i * 0.1, 11.3 + i * 0.1, 0, T + 0.5 - i * 0.17, 0, 0.8 + i * 0.35); }
    for (const x of [east.l * 0.18, east.l * 0.82]) window(east, x, 0.42, T + 3, T + 4.3, 1.75); window(face(bow[3], bow[7]), hypot(bow[7][0] - bow[3][0], bow[7][1] - bow[3][1]) / 2, 0.68, T + 3.2, T + 4.6, 1.35);
    const west = face(NW, SW); window(west, west.l / 2, 0.9, T + 4.1, T + 5.8, 2.4); { const o = arch(west.l / 2, 1.5, T, T + 2.8, { pointed: true }); patch("wood #3e3128", west, o, 0.12); ring(PALE, west, o, 0.2, 0, 0.2); }
    // The raised middle carries the domes.
    const u = [(SE[0] - SW[0]) / 12.51, (SE[1] - SW[1]) / 12.51], q = (a, b) => [sum[0] + u[0] * a - u[1] * b, sum[1] + u[1] * a + u[0] * b]; prism(OLD, [q(-5.4, -1.85), q(5.4, -1.85), q(5.4, 1.85), q(-5.4, 1.85)], W, W + 1, "stone #b7a68a");
    for (const a of [-3.35, 0, 3.35]) { const c = q(a, 0), r = 1.5; turned(RED, c, [[W + 0.9, r], [W + 1.75, r], ...Array.from({ length: 9 }, (_, i) => { const t = ((i + 1) / 9) * (PI / 2); return [W + 1.75 + 1.55 * sin(t), r * cos(t)]; })], 28); for (let i = 0; i < 4; i++) { const t = (i * PI) / 2 + PI / 4 + Math.atan2(u[1], u[0]), m = [c[0] + 1.52 * cos(t), c[1] + 1.52 * sin(t)], g = face([m[0] + sin(t), m[1] - cos(t)], [m[0] - sin(t), m[1] + cos(t)]), o = arch(1, 0.5, W + 1.1, W + 1.8); patch("paint #d8ccb2", g, o, 0.04); ring(PALE, g, o, 0.14, -0.15, 0.08); } }
  },
};
draw[which](); writeFileSync(file, glb(deepen(s, which === "martorana" ? 2 : 0)));
