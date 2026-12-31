// Landmarks of Taipei, in code: Taipei 101, Chiang Kai-shek Memorial Hall, the Presidential Office Building, the North Gate and the three gates of Liberty Square.
// node site/scripts/art/taipei.mjs OUT_FOLDER GITHUB_USERNAME [NAMES,OF,MODELS]
// Outlines and places are OpenStreetMap's. Heights are published ones or were measured in openly licensed photos, listed in places/tw/taipei/SOURCES.md. What is estimated is in each model's notes. Run it after npm run new, because every model stands on the map's own ground.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, mix, shape } from "./tools.mjs";

const [out, by, only] = process.argv.slice(2), folder = fileURLToPath(new URL("../../../places/tw/taipei/", import.meta.url));
if (!by) throw new Error("Usage: node site/scripts/art/taipei.mjs OUT_FOLDER GITHUB_USERNAME");
mkdirSync(out, { recursive: true });
const { PI, cos, sin, hypot, abs, max, min, round, sign } = Math, wanted = (id) => !only || only.split(",").includes(id);

/** Puts a drawing on the map. `plain` is a simpler drawing for the light shape. */
async function put(id, name, building, at, s, notes, more = {}) {
  const file = `${out}/${id}.glb`, plain = more.plain && `${out}/${id}-plain.glb`;
  writeFileSync(file, glb(s));
  if (plain) writeFileSync(plain, glb(more.plain));
  if (!process.env.DRAW) await addLandmark(folder, file, { building, name, by, source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", at, id, notes, ...more, plain }, console.log);
}
/** A front that looks along `angle`, clockwise from north: `f` meters forward, `r` to its right and `u` up, as east, up and south. */
const facing = (angle) => { const a = (angle * PI) / 180, c = cos(a), d = sin(a); return (f, r, u) => [f * d + r * c, u, -(f * c - r * d)]; };
/** Tools that draw with such a front. Corners run counterclockwise seen from above. */
function kit(s, p) {
  const ring = (list, u) => list.map(([f, r, up = 0]) => p(f, r, u + up));
  const k = {
    prism: (m, list, u0, u1, { cap = true, base = false } = {}) => s.skin(m, [ring(list, u0), ring(list, u1)], { cap, base }),
    rings: (m, levels, o) => s.skin(m, levels.map(([list, u]) => ring(list, u)), o),
    crate: (m, f0, f1, r0, r1, u0, u1, base = false) => k.prism(m, [[f0, r0], [f0, r1], [f1, r1], [f1, r0]], u0, u1, { base }),
    flat: (m, f0, f1, r0, r1, u) => s.quad(m, p(f0, r0, u), p(f0, r1, u), p(f1, r1, u), p(f1, r0, u)),
    bar: (m, a, b, w, h) => s.bar(m, p(...a), p(...b), w, h),
    /** A wall from `a` to `b`, seen with `a` on the left. Its tools take meters along it, heights, and meters out of it. */
    wall(a, b) {
      const long = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = [-d[1], d[0]], at = (x, u, o = 0) => p(a[0] + d[0] * x + n[0] * o, a[1] + d[1] * x + n[1] * o, u);
      const w = {
        long, at,
        /** A flat piece `o` in front of the wall. */
        patch: (m, x0, x1, u0, u1, o = 0.08) => s.quad(m, at(x0, u0, o), at(x1, u0, o), at(x1, u1, o), at(x0, u1, o)),
        /** A raised piece without its back. */
        block(m, x0, x1, u0, u1, o, from = 0) { const q = (x, u, z) => at(x, u, z); s.quad(m, q(x0, u0, o), q(x1, u0, o), q(x1, u1, o), q(x0, u1, o)); s.quad(m, q(x0, u1, o), q(x1, u1, o), q(x1, u1, from), q(x0, u1, from)); s.quad(m, q(x0, u0, from), q(x1, u0, from), q(x1, u0, o), q(x0, u0, o)); s.quad(m, q(x0, u0, from), q(x0, u0, o), q(x0, u1, o), q(x0, u1, from)); s.quad(m, q(x1, u0, o), q(x1, u0, from), q(x1, u1, from), q(x1, u1, o)); },
        /** Points of a round arch from left to right, as [x, up]. */
        arch: (x, half, spring, n = 8, rise = half) => Array.from({ length: n + 1 }, (_, i) => { const t = PI - (PI * i) / n; return [x + half * cos(t), spring + rise * sin(t)]; }),
        /** A filled arch with a straight foot. */
        panel(m, x, half, foot, spring, o = 0.08, rise = half) { w.patch(m, x - half, x + half, foot, spring, o); const l = w.arch(x, half, spring, 8, rise); for (let i = 1; i < l.length - 2; i++) s.tri(m, at(l[0][0], l[0][1], o), at(l[i + 1][0], l[i + 1][1], o), at(l[i][0], l[i][1], o)); s.tri(m, at(l[0][0], l[0][1], o), at(l.at(-1)[0], l.at(-1)[1], o), at(l.at(-2)[0], l.at(-2)[1], o)); },
        /** The wall around an arched opening, from x0 to x1 and u0 to u1, with the depth of the opening. */
        around(m, x0, x1, u0, u1, x, half, foot, spring, deep, inner = m, o = 0, rise = half) {
          const l = w.arch(x, half, spring, 10, rise);
          if (foot > u0) w.patch(m, x - half, x + half, u0, foot, o);
          w.patch(m, x0, x - half, u0, spring, o); w.patch(m, x + half, x1, u0, spring, o);
          const top = (i) => { const [a, b] = l[i]; return a <= x ? [mix(x0, x, i / 5), u1] : [mix(x, x1, (i - 5) / 5), u1]; };
          s.quad(m, at(x0, spring, o), at(l[0][0], spring, o), at(...top(0), o), at(x0, u1, o)); s.quad(m, at(l[10][0], spring, o), at(x1, spring, o), at(x1, u1, o), at(...top(10), o));
          for (let i = 0; i < 10; i++) { s.quad(m, at(...l[i], o), at(...l[i + 1], o), at(...top(i + 1), o), at(...top(i), o)); s.quad(inner, at(...l[i], o - deep), at(...l[i + 1], o - deep), at(...l[i + 1], o), at(...l[i], o)); }
          s.quad(inner, at(x - half, foot, o), at(x - half, foot, o - deep), at(x - half, spring, o - deep), at(x - half, spring, o)); s.quad(inner, at(x + half, foot, o - deep), at(x + half, foot, o), at(x + half, spring, o), at(x + half, spring, o - deep));
          if (foot > u0) s.quad(inner, at(x - half, foot, o), at(x + half, foot, o), at(x + half, foot, o - deep), at(x - half, foot, o - deep));
        },
      };
      return w;
    },
  };
  return k;
}
const square = (h, r = h) => [[-h, -r], [-h, r], [h, r], [h, -r]], moved = (list, f, r) => list.map(([a, b]) => [a + f, b + r]);
/** The four walls of a block from f0 to f1 and r0 to r1: front, left side seen from the front, back and right side. */
const sides = (k, f0, f1, r0, r1) => [k.wall([f1, r1], [f1, r0]), k.wall([f1, r0], [f0, r0]), k.wall([f0, r0], [f0, r1]), k.wall([f0, r1], [f1, r1])];
const disc = (f, r, radius, n = 12) => Array.from({ length: n }, (_, i) => { const t = (-2 * PI * i) / n; return [f + radius * cos(t), r + radius * sin(t)]; }).reverse();

// ---- Taipei 101 ----

const TEAL = "glass #4f8f8b", FRAME = "metal #74a8a0", EDGE = "metal #a9bcb9", STEEL = "metal #8c979c", PALE = "stone #b9b7b0";
/** A square with its corners cut back in steps of `n` meters, as each of the tower's floors has. */
const notched = (h, n) => [[-h, -h + n], [-h, h - n], [-h + n / 2, h - n], [-h + n / 2, h - n / 2], [-h + n, h - n / 2], [-h + n, h], [h - n, h], [h - n, h - n / 2], [h - n / 2, h - n / 2], [h - n / 2, h - n], [h, h - n], [h, -h + n], [h - n / 2, -h + n], [h - n / 2, -h + n / 2], [h - n, -h + n / 2], [h - n, -h], [-h + n, -h], [-h + n, -h + n / 2], [-h + n / 2, -h + n / 2], [-h + n / 2, -h + n]];
if (wanted("taipei-101")) {
  const FLOOR = 33.6 / 8, FOOT = 120.8, NOTCH = 4.6, draw = (full) => {
    const s = shape(), k = kit(s, facing(1.2));
    let NOTCHED = 0;
    // The tower stands at 31.2 m east and 25.7 m south of the spot on the map.
    const at = (list) => moved(list, -26.4, 30.7), faces = (h0, h1) => [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([a, b]) => ({ a, b, h0, h1 }));
    /** A leaning strip across one of the four faces, `o` out of it, from x0 to x1. 1 and -1 stand for the whole face. */
    const strip = (m, { a, b, h0, h1 }, u0, u1, U0, U1, x0, x1, o = 0) => { const q = (t, u) => { const wall = mix(h0, h1, (u - U0) / (U1 - U0)), h = wall + o, x = abs(t) === 1 ? t * (wall - NOTCHED) : t; return [a * h + b * x - 26.4, b * h - a * x + 30.7, u]; }, c = [q(x0, u0), q(x1, u0), q(x1, u1), q(x0, u1)].map((v) => K(...v)); s.quad(m, ...c); };
    const K = facing(1.2), body = (h0, h1, n, u0, u1, floors, cap) => {
      const N = notched(1, 0).length;
      NOTCHED = n;
      // Corners first, as one skin with the faces left out.
      const lo = at(notched(h0, n)), hi = at(notched(h1, n)), v = ([f, r], u) => K(f, r, u);
      for (let i = 0; i < N; i++) { const j = (i + 1) % N; if (i % 5 === 0) continue; s.quad(i % 5 === 2 || i % 5 === 3 ? STEEL : TEAL, v(lo[i], u0), v(lo[j], u0), v(hi[j], u1), v(hi[i], u1)); }
      for (const face of faces(h0, h1)) for (let i = 0; i < floors; i++) { const a = mix(u0, u1, i / floors), b = mix(u0, u1, (i + 1) / floors), c = mix(a, b, 0.3); strip(FRAME, face, a, c, u0, u1, -1, 1); strip(TEAL, face, c, b, u0, u1, -1, 1); }
      if (cap) s.skin(PALE, [hi.map((q) => v(q, u1 - 0.02)), hi.map((q) => v(q, u1))]);
    };
    // The foot leans inward for 26 floors. Everything goes on below the street, because the ground slopes.
    k.prism(FRAME, at(notched(27.2, NOTCH)), -1.5, 0, { cap: false });
    body(27.2, 23.2, NOTCH, 0, 112.6, full ? 26 : 5, true);
    k.prism(STEEL, at(notched(23.7, NOTCH)), 112.6, FOOT);
    // A big round coin on each side.
    for (const { a, b } of faces(1, 1)) {
      const mid = [-26.4 + a * 23.4, 30.7 + b * 23.4], n = full ? 24 : 12, rim = (radius, o) => Array.from({ length: n }, (_, i) => { const t = (2 * PI * i) / n, x = radius * cos(t); return K(mid[0] + a * o + b * x, mid[1] + b * o - a * x, 115.2 + radius * sin(t)); });
      s.skin(EDGE, [rim(7.2, 0), rim(7.2, 2.6)], { cap: false }); s.skin(EDGE, [rim(7.2, 2.6), rim(6.2, 2.6)], { cap: false }); s.skin(TEAL, [rim(6.2, 2.6), rim(6.2, 2.3)]);
    }
    // Eight blocks of eight floors, each wider at its top.
    for (let i = 0; i < 8; i++) {
      const u0 = FOOT + i * 33.6, u1 = u0 + 33.6;
      body(23, 25.6, NOTCH, u0, u1, full ? 8 : 2, true);
      if (!full) continue;
      for (const face of faces(23, 25.6)) {
        // A rim that rises toward the middle, with the scepter's cloud on it, and dragon heads at the corners.
        strip(EDGE, face, u1 - 0.6, u1 + 0.5, u0, u1, -21, 21, 0.25); strip(EDGE, face, u1 - 1.1, u1 + 0.9, u0, u1, -4.2, 4.2, 0.6); strip(EDGE, face, u1 - 4.6, u1 - 1.1, u0, u1, -0.9, 0.9, 0.6);
        for (const x of [-22.6, 22.6]) { const q = [face.a * 24.3 - face.b * x - 26.4, face.b * 24.3 + face.a * x + 30.7]; k.crate(EDGE, q[0] - 0.9, q[0] + 0.9, q[1] - 0.9, q[1] + 0.9, u1 - 2.4, u1 + 0.4, true); }
      }
    }
    const top = FOOT + 8 * 33.6;
    k.prism(PALE, at(notched(17.5, 3)), top, top + 2.6); k.prism(PALE, at(notched(13.6, 2)), top + 2.6, top + 8);
    // The upper tower, its round neck and the mast.
    body(7.8, 9.4, 1.6, top + 8, 431, full ? 8 : 2, true); body(9.4, 10.2, 1.6, 431, 442.5, full ? 3 : 1, true);
    const spin = (m, list) => s.skin(m, list.map(([radius, u]) => disc(-26.4, 30.7, radius, full ? 20 : 10).map(([f, r]) => K(f, r, u))));
    spin(STEEL, [[6.1, 442.5], [6.1, 454], [6.9, 456], [6.9, 460], [5.6, 461]]); spin(EDGE, [[2.7, 461], [1.9, 487]]); spin(STEEL, [[2.1, 487], [1.9, 503], [0.7, 508]]);
    // The mall beside it, its glass vault, and the entrance halls. Plain shapes.
    const mall = [[-48.2, -52.7], [-48.8, -25.8], [-12, -25], [-12.6, 2.7], [1.4, 19.4], [31.2, 20], [30.4, 56.7], [69.2, 57.5], [71.7, -62.2], [-48, -64.7]].map(([n, e]) => { const a = (1.2 * PI) / 180; return [n * cos(a) + e * sin(a), e * cos(a) - n * sin(a)]; });
    k.prism(PALE, mall, -1.5, 30, { cap: false });
    const flat = (list, u) => { for (const t of ears(list)) s.tri("concrete #9ea19c", ...t.map(([f, r]) => K(f, r, u))); };
    flat(mall, 30);
    k.crate(PALE, -56.5, 3, -4, 62, -1.5, 25);
    // The vault runs from the northwest to the southeast between the two round towers.
    const A = [54, -48], B = [6, 2], d = [B[0] - A[0], B[1] - A[1]], l = hypot(...d), n = [-d[1] / l, d[0] / l], half = 9.5, N = full ? 10 : 6, arc = (q) => Array.from({ length: N + 1 }, (_, i) => { const t = (PI * i) / N; return K(q[0] + n[0] * half * cos(t), q[1] + n[1] * half * cos(t), 30 + 11 * sin(t)); });
    const [x, y] = [arc(A), arc(B)]; for (let i = 0; i < N; i++) s.quad(TEAL, y[i], x[i], x[i + 1], y[i + 1]);
    for (const [e, flip] of [[x, false], [y, true]]) for (let i = 1; i < N; i++) s.tri(TEAL, e[0], ...(flip ? [e[i + 1], e[i]] : [e[i], e[i + 1]]));
    for (const [n0, e0, radius] of [[57, -49.5, 11.4], [4, 2.8, 11.2]]) s.skin(PALE, [-1.5, 40].map((u) => disc(n0, e0, radius, full ? 20 : 10).map(([f, r]) => K(f, r, u))));
    return s;
  };
  await put("taipei-101", "Taipei 101", "w1159328965", [25.0339, 121.5645], draw(true), "Drawn in code by site/scripts/art/taipei.mjs. The outline is OpenStreetMap's. The full height of 508 m is published. The heights and widths of the eight blocks and of the top were measured in photos, to about 2 m. The frames of the windows, the clouds and dragon heads are simplified, and the mall is a plain shape without signs. The architects are C.Y. Lee & Partners.", { plain: draw(false) });
}
/** Cuts a flat outline, counterclockwise from above, into triangles. */
function ears(list) {
  const p = list.slice(), out = [], turn = (a, b, c) => (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
  const whole = -sign(list.reduce((t, q, i) => { const z = list[(i + 1) % list.length]; return t + (z[1] - q[1]) * (z[0] + q[0]); }, 0)) || 1, ccw = (a, b, c) => turn(a, b, c) * whole;
  for (let guard = 0; p.length > 3 && guard < 999; guard++) for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
    if (ccw(a, b, c) <= 0 || p.some((q) => q !== a && q !== b && q !== c && ccw(a, b, q) >= 0 && ccw(b, c, q) >= 0 && ccw(c, a, q) >= 0)) continue;
    out.push([a, b, c]); p.splice(i, 1); break;
  }
  return [...out, p];
}

// ---- Chiang Kai-shek Memorial Hall ----

const MARBLE = "ashlar #dedbd2", RAIL = "stone #e6e3da", STEP = "stone #77756f", TILE = "slate #27386b", HIP = "paint #1f2c52", BRACKET = "paint #a9aaa4", WHITE = "paint #dddbd3", GOLD = "gold #c98f3c", DOOR = "paint #2a2320";
if (wanted("chiang-kai-shek-memorial-hall")) {
  const draw = (full) => {
    const s = shape(), p = facing(298.4), k = kit(s, p), T = [[61.75, 4.8], [49.7, 9.7], [39.75, 14.5]], AXIS = -0.4;
    // Three square terraces with railings. The stairs cut into three of their sides.
    T.forEach(([h, u], i) => {
      const below = i ? T[i - 1][1] : -1;
      k.prism(MARBLE, square(h), below, u);
      for (const w of sides(k, -h, h, -h, h)) { w.block(RAIL, 0, w.long, u - 0.5, u - 0.1, 0.35); }
    });
    /** A railing of posts and panels along a line of [f, r, u] points. */
    const rail = (a, b, step = 2.2) => { const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step)), q = (t, up) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) + up]; k.bar(RAIL, q(0, 0.45), q(1, 0.45), 0.16, 0.75); if (full) for (let i = 0; i <= n; i++) { const [f, r, u] = q(i / n, 0); k.crate(RAIL, f - 0.16, f + 0.16, r - 0.16, r + 0.16, u - 0.1, u + 1.35); } };
    T.forEach(([h, u]) => { const e = h - 0.4; for (const [a, b] of [[[e, 20.2], [e, e]], [[e, -e], [e, -21]], [[-e, -e], [-e, e]], [[-e, -e], [AXIS - 5, -e]], [[AXIS + 5, -e], [e, -e]], [[-e, e], [AXIS - 5, e]], [[AXIS + 5, e], [e, e]]]) rail([...a, u], [...b, u]); });
    // The great stairs in front, with a white carved ramp between two flights of 84 and 5 steps, and the stairs at both sides.
    const flight = (m, along, x0, x1, from, to, steps, u1) => { for (let i = 0; i < steps; i++) { const a = mix(from, to, i / steps), b = mix(from, to, (i + 1) / steps), u = (u1 * (i + 1)) / steps, v = (u1 * i) / steps, q = (z, x, y) => p(...(along === "f" ? [z, x, y] : [x, z, y])), back = (from > to) === (along === "f"); const quad = (...c) => s.quad(m, ...(back ? c : c.reverse())); quad(q(a, x1, v), q(a, x0, v), q(a, x0, u), q(a, x1, u)); quad(q(a, x1, u), q(a, x0, u), q(b, x0, u), q(b, x1, u)); } };
    // In the light shape, which people walk on, a flight is a ramp through the middle of its steps, so feet stay on them.
    const ramp = (along, x0, x1, from, to, u1) => { const q = (z, x, y) => p(...(along === "f" ? [z, x, y] : [x, z, y])), c = [q(from, x1, 0.08), q(from, x0, 0.08), q(to, x0, u1 + 0.02), q(to, x1, u1 + 0.02)]; s.quad(STEP, ...((from > to) === (along === "f") ? c : c.reverse())); };
    const stairs = (along, x0, x1, from, to, steps) => (full ? flight(STEP, along, x0, x1, from, to, steps, 14.5) : ramp(along, x0, x1, from, to, 14.5));
    stairs("f", 7.6, 19.4, 85, 39.7, 89); stairs("f", -20.3, -8.4, 85, 39.7, 89);
    for (const [from, to] of [[83, 39.7], [-83.5, -39.7]]) stairs("r", AXIS - 4.3, AXIS + 4.3, from, to, 84);
    s.quad("stone #eceae4", p(85, 7.6, 0.25), p(85, -8.4, 0.25), p(39.7, -8.4, 14.55), p(39.7, 7.6, 14.55));
    // Walls beside the stairs, down to the ground.
    const cheek = (a, b, c, d, out) => { const [w, x, y, z] = [p(...a), p(...b), p(...c), p(...d)]; out ? s.quad(MARBLE, w, x, y, z) : s.quad(MARBLE, z, y, x, w); };
    for (const [r, o] of [[19.4, true], [19.95, false], [-20.3, false], [-20.85, true]]) cheek([85, r, -1], [39.7, r, -1], [39.7, r, 14.6], [85, r, 0.1], !o);
    for (const r of [19.68, -20.58, 7.6, -8.4]) rail([84.6, r, 0.2], [39.7, r, 14.5]);
    for (const e of [83, -83.5]) for (const f of [AXIS - 4.6, AXIS + 4.6]) { cheek([f, e, -1], [f, 39.7 * sign(e), -1], [f, 39.7 * sign(e), 14.6], [f, e, 0.1], (f > AXIS) === (e > 0)); rail([f, e, 0.1], [f, 39.7 * sign(e), 14.5]); }
    // The hall: walls that lean inward, four corner blocks in front of them, and one tall arch.
    const U = 14.5, TOP = 38.5, lean = (h0, h1, u) => mix(h0, h1, (u - U) / (TOP - U));
    // In the light shape, which people walk on, the walls' foot stands upright, so nobody climbs them.
    const foot = (list) => (full ? [] : [[list, U + 1.7]]);
    k.rings(MARBLE, [[square(26), U], ...foot(square(26)), [square(22.6), TOP]]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const c = (h, i) => { const q = [[h, h], [h, i], [i, i], [i, h]].map(([x, y]) => [a * x, b * y]); return a * b > 0 ? q.reverse() : q; }, fix = (list) => list.slice().reverse();
      k.rings(MARBLE, [[fix(c(27.6, 13.4)), U], ...foot(fix(c(27.6, 13.4))), [fix(c(24.3, 12)), TOP - 1.6]]); k.rings(RAIL, [[fix(c(24.9, 11.6)), TOP - 1.6], [fix(c(24.9, 11.6)), TOP - 0.3]], { base: true });
    }
    // The arch, 11.7 m wide and 16 m high. Inside it stands only shade.
    // In the light shape its lowest part stands upright like the walls, or people who walk up to it are lifted onto its frame.
    { const FOOT = U + 1.7, y = (u) => (full ? lean(26, 22.6, u) : u <= FOOT ? 26 : mix(26, 22.6, (u - FOOT) / (TOP - FOOT))), n = 14, half = 5.85, spring = U + 10.1, up = full ? [] : [FOOT], l = [[half, U + 0.02], ...up.map((u) => [half, u]), ...Array.from({ length: n + 1 }, (_, i) => [half * cos((PI * i) / n), spring + half * sin((PI * i) / n)]), ...up.map((u) => [-half, u]), [-half, U + 0.02]], o = l.map(([r, u]) => [r * (7.7 / half), u > spring - 0.01 ? spring + (u - spring) * (7.7 / half) : u]);
      const at = ([r, u], by) => p(y(u) + by, r, u);
      for (let i = 0; i + 1 < l.length; i++) { s.quad(RAIL, at(l[i], 0.35), at(l[i + 1], 0.35), at(o[i + 1], 0.35), at(o[i], 0.35)); s.quad(RAIL, at(o[i], 0.35), at(o[i + 1], 0.35), at(o[i + 1], -0.1), at(o[i], -0.1)); }
      const shade = full ? l : l.slice(1, -1); if (!full) s.quad(DOOR, at(l.at(-1), 0.12), at(l[0], 0.12), at(l[1], 0.12), at(l.at(-2), 0.12)); for (let i = 1; i + 1 < shade.length; i++) s.tri(DOOR, at(shade[0], 0.12), at(shade[i + 1], 0.12), at(shade[i], 0.12)); }
    // The name board, left empty.
    k.crate(RAIL, 22.4, 24.6, -2.3, 2.3, 34.6, 41.2, true); k.crate("paint #4a3324", 24.6, 24.72, -1.1, 1.1, 35.6, 40.2, true);
    // Two roofs with eight sides. The corners of the eaves sweep up.
    const oct = (r, u, lift = 0, dent = 0, n = 4) => { const c = [[r, r * 0.405], [r * 0.405, r], [-r * 0.405, r], [-r, r * 0.405], [-r, -r * 0.405], [-r * 0.405, -r], [r * 0.405, -r], [r, -r * 0.405]].reverse(); return c.flatMap((a, i) => { const b = c[(i + 1) % 8]; return Array.from({ length: n }, (_, j) => { const t = j / n, e = abs(2 * t - 1) ** 2.2, in_ = 1 - dent * (1 - e); return [mix(a[0], b[0], t) * in_, mix(a[1], b[1], t) * in_, lift * e]; }); }).map(([f, r2, w]) => [f, r2, u + w]); };
    const roof = (m, list, o) => s.skin(m, list.map((q) => q.map(([f, r, u]) => p(f, r, u))), o), E = full ? 8 : 2;
    const eave = (r, u, lift, drum, foot) => {
      roof(BRACKET, [oct(drum, foot, 0, 0, E), oct(drum + 0.6, foot + (u - foot) * 0.45, 0, 0, E), oct(r * 0.93, u - 0.5, lift * 0.8, 0.07, E)], { cap: false });
      roof(WHITE, [oct(r * 0.93, u - 0.5, lift * 0.8, 0.07, E), oct(r, u - 0.35, lift, 0.08, E), oct(r, u + 0.15, lift, 0.08, E)], { cap: false });
      // Rows of brackets under the eaves.
      if (full) for (let i = 0; i < 8; i++) { const a = oct(drum, 0, 0, 0, 1)[i], b = oct(drum, 0, 0, 0, 1)[(i + 1) % 8]; for (let j = 0; j < 7; j++) { const t = (j + 0.5) / 7, q = [mix(a[0], b[0], t), mix(a[1], b[1], t)], g = 1 / hypot(...q); for (const [x, y] of [[0.8, 0.35], [1.7, 0.6], [2.7, 0.8]]) k.bar(WHITE, [q[0], q[1], foot + (u - foot) * y], [q[0] * (1 + x * g), q[1] * (1 + x * g), foot + (u - foot) * y], 0.55, 0.5); } }
    };
    eave(27.4, 42.4, 1.5, 21.6, TOP - 0.2);
    roof(TILE, [oct(27.4, 42.55, 1.5, 0.08, E), oct(23.4, 43.6, 0.5, 0.03, E), oct(19.6, 45.6, 0, 0, E)], { cap: false });
    eave(24.6, 50.3, 1.5, 18.6, 45.2);
    const levels = [[24.6, 50.45, 1.5, 0.08], [19.6, 51.9, 0.6, 0.04], [14.4, 54.4, 0.2, 0.01], [9.2, 58, 0, 0], [4.6, 62.2, 0, 0], [1.9, 65.4, 0, 0]];
    roof(TILE, levels.map(([r, u, l, d]) => oct(r, u, l, d, E)));
    // Ridges down the corners, and the gilded top.
    if (full) for (const list of [levels, [[27.4, 42.55, 1.5], [23.4, 43.6, 0.5], [19.6, 45.6, 0]]]) for (let i = 0; i < 8; i++) for (let j = 0; j + 1 < list.length; j++) { const a = oct(list[j][0], list[j][1] + list[j][2] + 0.2, 0, 0, 1)[i], b = oct(list[j + 1][0], list[j + 1][1] + (list[j + 1][2] ?? 0) + 0.2, 0, 0, 1)[i]; k.bar(HIP, a, b, 0.6, 0.6); }
    s.skin(GOLD, [[1.7, 65.3], [1.35, 66], [2, 66.9], [2.35, 67.9], [2.1, 69], [1.2, 69.7], [0.3, 70]].map(([r, u]) => disc(0, 0, r, full ? 16 : 8).map(([f, x]) => p(f, x, u))));
    return s;
  };
  await put("chiang-kai-shek-memorial-hall", "Chiang Kai-shek Memorial Hall", "w1052759757", [25.03464, 121.52182], draw(true), "Drawn in code by site/scripts/art/taipei.mjs. The outlines of the terraces, stairs, walls and roofs, and the heights of 14.5, 38.5 and 70 m, are OpenStreetMap's. The eaves, the arch and the shapes of the roofs were measured in photos, to about 1 m. The railings and brackets are simplified, the board over the door is empty, and nothing inside is drawn. The sides and the back follow the front, because photos show little of them. The architect is Yang Cho-cheng.", { plain: draw(false), terrainFit: true });
}

// ---- Presidential Office Building ----

const BRICK = "brick #9c4035", STONE = "stone #d6d3c8", GRAY = "stone #b3b0a6", COPPER = "copper #a9c2a4", GLASS = "glass #3b4246", INNER = "paint #cfccc3", PORCH = "stone #c9bfa3";
if (wanted("presidential-office")) {
  const draw = (full) => {
    const s = shape(), p = facing(94.6), k = kit(s, p), B0 = 2.6, B1 = 8.2, B2 = 12.7, C = 18.3, TOP = 20;
    const window = (w, x, u0, u1, half = 0.8, o = 0.06) => { w.patch(GLASS, x - half, x + half, u0, u1, o); if (full) w.block(STONE, x - half - 0.2, x + half + 0.2, u1, u1 + 0.35, o + 0.16, o - 0.1); };
    const cornice = (w, x0, x1, u, out = 0.6) => { w.block(STONE, x0, x1, u, u + 0.5, out * 0.6); w.block(STONE, x0, x1, u + 0.5, u + 1, out); };
    /** A wing with open galleries: brick piers through two floors, and round arches on the floor above. */
    const gallery = (a, b, bays) => {
      const w = k.wall(a, b), pitch = w.long / bays, DEEP = 2.6;
      w.patch(INNER, 0, w.long, B0, C, -DEEP); s.quad(INNER, w.at(0, B0, 0), w.at(w.long, B0, 0), w.at(w.long, B0, -DEEP), w.at(0, B0, -DEEP));
      w.patch(STONE, 0, w.long, -1, B0, 0);
      for (const [u0, u1] of [[B1 - 0.9, B1], [B2 - 0.7, B2]]) { w.block(STONE, 0, w.long, u0, u1, 0, -DEEP); }
      w.block(STONE, 0, w.long, B1, B1 + 0.9, -0.25, -0.55); w.block(STONE, 0, w.long, B0, B0 + 0.9, -0.25, -0.55);
      for (let i = 0; i < bays; i++) {
        const x = (i + 0.5) * pitch, half = pitch / 2;
        if (full) { w.around(STONE, i * pitch, (i + 1) * pitch, B2, C, x, 1.45, B2 + 0.9, B2 + 3.3, 0.7); window({ ...w }, x, B0 + 0.6, B0 + 3.6, 0.75, -DEEP + 0.08); window(w, x, B1 + 0.3, B1 + 3, 0.75, -DEEP + 0.08); window(w, x, B2 + 0.6, B2 + 3.4, 0.75, -DEEP + 0.08); w.patch(GLASS, x - 0.7, x + 0.7, 0.4, 1.7, 0.05); }
        else { w.patch(STONE, i * pitch, (i + 1) * pitch, B2, C, 0); w.panel(GLASS, x, 1.45, B2 + 0.9, B2 + 3.3, 0.1); }
      }
      for (let i = 0; i <= bays; i++) {
        const x = min(w.long - 0.85, max(0.85, i * pitch));
        for (const d of full ? [-0.45, 0.45] : [0]) w.block(BRICK, x + d - (full ? 0.36 : 0.8), x + d + (full ? 0.36 : 0.8), B0, B2 - 0.7, 0.18, -0.7);
        if (full) w.block(BRICK, x - 0.32, x + 0.32, B2 + 1.2, C - 0.9, 0.12);
      }
      cornice(w, 0, w.long, C); w.block(GRAY, 0, w.long, TOP - 0.9, TOP, 0.35, 0);
    };
    /** A plain brick wall with rows of windows and white bands. */
    const plainWall = (a, b, u1 = TOP, step = 4.4) => { const w = k.wall(a, b), n = max(1, round(w.long / step)); w.patch(STONE, 0, w.long, -1, B0, 0); w.patch(BRICK, 0, w.long, B0, u1 - 1, 0); for (let i = 0; i < n; i++) for (const u of [B0 + 1, B1 + 0.8, B2 + 0.8]) window(w, ((i + 0.5) * w.long) / n, u, u + 2.4, 0.7); if (full) for (const u of [B1 - 0.5, B2 - 0.4]) w.block(STONE, 0, w.long, u, u + 0.4, 0.12); cornice(w, 0, w.long, u1 - 1, 0.4); };
    // The wings, seen from above like the character for "sun": a ring with a wing across it, and two courts.
    gallery([39, 49.8], [39, 13.4], 8); gallery([39.2, -12.1], [39.4, -48.7], 8);
    gallery([-35.1, -49.5], [-36.9, -13.4], 8); gallery([-36.5, 12.7], [-37.2, 49.5], 8);
    gallery([-27.4, 64.1], [25.6, 64.5], 12); gallery([27.3, -60.2], [-23.7, -61.6], 12); plainWall([-38.5, -13.4], [-38.5, 12.6], TOP); plainWall([-35, -13.4], [-38.5, -13.4], TOP); plainWall([-38.5, 12.6], [-35, 12.6], TOP);
    for (const [a, b] of [[[22.8, -45.2], [22.7, -12.5]], [[22.7, -12.1], [-18.2, -12.1]], [[-18.2, -13], [-17.9, -45.6]], [[-14, -45.8], [18, -45.2]], [[21.5, 13.4], [21.4, 46]], [[17, 46.6], [-16, 46.4]], [[-19.8, 46], [-19.6, 13]], [[-19, 12.6], [21, 13.1]]]) { const back = [b, a]; plainWall(...(turned(a, b) ? [a, b] : back)); }
    // Attics and green copper roofs, set back behind the parapets.
    const attic = (f0, f1, r0, r1) => {
      const e = 24.4, along = f1 - f0 > r1 - r0;
      k.crate(BRICK, f0, f1, r0, r1, TOP - 1, e);
      for (const w of sides(k, f0, f1, r0, r1)) { w.block(STONE, 0, w.long, e - 0.5, e, 0.4); if (full) { w.block(STONE, 0, w.long, TOP + 0.9, TOP + 1.2, 0.1); const n = round(w.long / 3.6); if (w.long > 14) for (let i = 0; i < n; i++) w.patch(GLASS, ((i + 0.5) * w.long) / n - 0.75, ((i + 0.5) * w.long) / n + 0.75, TOP + 1.8, TOP + 3.1, 0.06); } }
      const O = 0.5, [a, b, c, d] = [f0 - O, f1 + O, r0 - O, r1 + O], m = along ? (c + d) / 2 : (a + b) / 2, R = 26.7, hip = (along ? d - c : b - a) / 2;
      const P = (f, r, u) => p(f, r, u);
      if (along) { s.quad(COPPER, P(a, d, e), P(b, d, e), P(b - hip, m, R), P(a + hip, m, R)); s.quad(COPPER, P(b, c, e), P(a, c, e), P(a + hip, m, R), P(b - hip, m, R)); s.tri(COPPER, P(b, d, e), P(b, c, e), P(b - hip, m, R)); s.tri(COPPER, P(a, c, e), P(a, d, e), P(a + hip, m, R)); }
      else { s.quad(COPPER, P(b, d, e), P(b, c, e), P(m, c + hip, R), P(m, d - hip, R)); s.quad(COPPER, P(a, c, e), P(a, d, e), P(m, d - hip, R), P(m, c + hip, R)); s.tri(COPPER, P(a, d, e), P(b, d, e), P(m, d - hip, R)); s.tri(COPPER, P(b, c, e), P(a, c, e), P(m, c + hip, R)); }
      const long = along ? f1 - f0 : r1 - r0; if (long > 30) for (const t of [0.33, 0.67]) { const [f, r] = along ? [mix(f0, f1, t), m] : [m, mix(r0, r1, t)]; k.crate(STONE, f - 0.8, f + 0.8, r - 0.8, r + 0.8, R - 0.8, R + 1.5); k.crate(COPPER, f - 1, f + 1, r - 1, r + 1, R + 1.5, R + 1.8, true); }
    };
    const deck = (f0, f1, r0, r1) => k.flat(GRAY, f0, f1, r0, r1, TOP - 0.95);
    deck(22.6, 39.3, -60, 60); deck(-37, -18, -60, 60); deck(-38.5, -37, -13.4, 12.6); deck(-18, 22.6, -61.5, -45.3); deck(-18, 22.6, 46.5, 64.3); deck(-18, 22.6, -12.3, 13.3);
    attic(24.6, 36, -52, 53); attic(-34, -20.5, -52, 53); attic(-18, 22, -58, -47.5); attic(-18, 22, 48.8, 61); attic(-18, 22, -7.5, 8.8);
    /** A tall pavilion of brick and white bands. */
    const pavilion = (f0, f1, r0, r1, u1, { pediment = [], windows = true } = {}) => sides(k, f0, f1, r0, r1).forEach((w, i) => {
      const L = w.long, mid = L / 2; w.patch(STONE, 0, L, -1, B0, 0); w.patch(BRICK, 0, L, B0, u1, 0);
      if (full) { for (let j = 0; j < 5; j++) w.block(STONE, 0, L, B0 + 1 + j * 1.15, B0 + 1.5 + j * 1.15, 0.08); for (let j = 0; j < 3; j++) w.block(STONE, 0, L, B2 + 0.8 + j * 1.15, B2 + 1.3 + j * 1.15, 0.08); }
      cornice(w, 0, L, 18.2); if (windows && L > 5) for (const [u, h] of [[4, 3.4], [B1 + 0.6, 3.3], [B2 + 0.7, 3.4]]) { const half = min(1.7, L * 0.16); w.block(STONE, mid - half - 0.35, mid + half + 0.35, u - 0.4, u + h + 0.5, 0.16); w.patch(GLASS, mid - half, mid + half, u, u + h, 0.24); }
      if (pediment.includes(i)) { const h = min(5.6, mid - 0.3), q = (x, u, o) => w.at(x, u, o); s.tri(STONE, q(mid - h, 19.2, 0.4), q(mid + h, 19.2, 0.4), q(mid, 24.1, 0.4)); k_bar(q(mid - h - 0.4, 19.3, 0.5), q(mid, 24.4, 0.5)); k_bar(q(mid, 24.4, 0.5), q(mid + h + 0.4, 19.3, 0.5)); w.panel(GLASS, mid, 1.5, 19.6, 20.6, 0.5); }
      cornice(w, 0, L, u1 - 1, 0.5);
    });
    const k_bar = (a, b) => s.bar(GRAY, a, b, 0.55, 0.55), lid = (f0, f1, r0, r1, u) => k.flat(GRAY, f0, f1, r0, r1, u);
    // Pavilions at the four corners, with gables, a second stage and a small copper roof.
    for (const [a, b] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
      const F = a > 0 ? [27.4, 42.9] : [-42, -24.2 - 1.8], R = b > 0 ? [49.7, 61] : [-59.9, -48.7], G = a > 0 ? [27.4, 37.5] : [-37.6, -27.4], S = b > 0 ? [52, 66.2] : [-64.2, -52];
      pavilion(...F, ...R, 23, { pediment: a > 0 ? [0] : [2] }); lid(...F, ...R, 22.9); pavilion(...G, ...S, 23, { pediment: b > 0 ? [3] : [1] }); lid(...G, ...S, 22.9);
      const f = (F[0] + F[1]) / 2 + (a > 0 ? -1 : 1), r = (R[0] + R[1]) / 2 + b * 0.8, h = 5; for (const w of sides(k, f - h, f + h, r - h, r + h)) { w.patch(BRICK, 0, 2 * h, 22.9, 28.4, 0); cornice(w, 0, 2 * h, 27.4, 0.5); w.block(STONE, 0, 2 * h, 24, 24.5, 0.12); if (full) { for (const x of [2.2, 7.8]) w.panel(GLASS, x, 0.65, 25.6, 25.9, 0.1); for (const x of [0.3, 2.9, 5.5, 8.1]) w.block(GRAY, x, x + 1.6, 28.4, 29.4, 0.3, -0.5); } }
      lid(f - h, f + h, r - h, r + h, 28.4); const e = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, y]) => [f + x * 3.9, r + y * 3.9]); s.skin(COPPER, [e.map(([x, y]) => p(x, y, 28.4)), e.map(([x, y]) => p(x, y, 29)), e.map(([x, y]) => p(mix(f, x, 0.06), mix(r, y, 0.06), 31.8))]);
      // A low round porch at the corner entrance.
      const c = [a > 0 ? 42.8 : -39.6, b > 0 ? 55.1 : -54.8]; s.skin(PORCH, [3.9, 4.7].map((u) => disc(...c, 4.4, 16).map(([x, y]) => p(x, y, u))), { base: true });
      for (let i = 0; i < 8; i++) { const t = (i / 8) * 2 * PI + 0.2, q = [c[0] + 3.7 * cos(t), c[1] + 3.7 * sin(t)]; if ((q[0] - c[0]) * a > 0.3) s.skin(PORCH, [-1, 3.9].map((u) => disc(...q, 0.35, 8).map(([x, y]) => p(x, y, u))), { cap: false }); }
    }
    // The middle: two square pavilions, a gable with a round window, and the tower behind.
    for (const r of [[8, 13.4], [-12.1, -6.5]]) { pavilion(33, 42.8, ...r, 26.6, {}); lid(33, 42.8, ...r, 26.5); }
    { const [w] = sides(k, 30, 41.3, -6.5, 8); w.patch(STONE, 0, w.long, -1, B0, 0); w.patch(BRICK, 0, w.long, B0, 22.4, 0); for (const x of [2.4, 7.25, 12.1]) for (const u of [B1 + 0.5, B2 + 0.6]) window(w, x, u, u + 3.4, 1.05); for (const x of [0.3, 4.4, 9.4, 13.5]) w.block(STONE, x, x + 0.7, B1, C, 0.3); cornice(w, 0, w.long, C); w.panel(STONE, 7.25, 3.6, 19.3, 20.6, 0.2); w.panel(GLASS, 7.25, 2.1, 19.7, 20.6, 0.3); cornice(w, 0, w.long, 21.6, 0.4); lid(28, 41.3, -6.5, 8, 22.4); }
    {
      const F = 35, R = 0.75, H = 5, box = (h, u0, u1, fn) => sides(k, F - h, F + h, R - h, R + h).forEach((w) => fn(w, 2 * h, u0, u1));
      box(5.9, 22, 27.9, (w, L) => { w.patch(STONE, 0, L, 22, 27.9, 0); cornice(w, 0, L, 26.9, 0.5); if (full) for (const x of [L / 2 - 1.8, L / 2, L / 2 + 1.8]) w.panel(GLASS, x, 0.55, 24, 25.4, 0.08); }); k.flat(GRAY, F - 5.9, F + 5.9, R - 5.9, R + 5.9, 27.9);
      box(H, 27.9, 42.3, (w, L) => { w.patch(BRICK, 0, L, 27.9, 42.3, 0); for (const x of [0, L - 2.4]) w.block(BRICK, x, x + 2.4, 27.9, 42.3, 0.35); for (const u of [30, 35.2]) window(w, L / 2, u, u + 3, 0.85); for (const x of [-0.6, 0.6]) w.patch(GLASS, L / 2 + x - 0.42, L / 2 + x + 0.42, 39.6, 41.2, 0.08); });
      box(5.6, 42.3, 44.9, (w, L) => { w.block(STONE, 0, L, 42.3, 43.1, 0.2, -0.6); w.patch(STONE, 0, L, 43, 44.9, 0); w.block(GRAY, 0, L, 44.6, 45.1, 0.5); w.panel(GLASS, L / 2, 0.5, 43.9, 43.95, 0.08); });
      k.flat(GRAY, F - 5.8, F + 5.8, R - 5.8, R + 5.8, 45.05);
      // The lantern has cut corners, with paired columns between red and white bands.
      const eight = (h, c = 0.5) => [[-h, -h * c], [-h, h * c], [-h * c, h], [h * c, h], [h, h * c], [h, -h * c], [h * c, -h], [-h * c, -h]].map(([f, r]) => [F + f, R + r]), L8 = eight(5);
      L8.forEach((a, i) => { const b = L8[(i + 1) % 8], w = k.wall(b, a), v = turnedOut(a, b, [F, R]) ? w : k.wall(a, b), n = v.long; const main = i % 2 === 0; v.patch(main ? STONE : BRICK, 0, n, 45, 53.2, 0); if (main) { v.panel(GLASS, n / 2, 0.95, 46.8, 49.8, 0.1); for (const x of [0.35, n - 0.95]) v.block(STONE, x, x + 0.6, 45.3, 51.4, 0.45); } else if (full) for (let j = 0; j < 6; j++) v.block(STONE, 0, n, 45.6 + j * 1.15, 46.1 + j * 1.15, 0.12); cornice(v, 0, n, 51.6, 0.55); });
      k.prism(STONE, eight(5), 53.15, 53.2); k.prism(GRAY, eight(4.4), 53.2, 54.6); s.skin(GRAY, [[eight(4.2), 54.6], [eight(1.6), 56.4], [eight(0.35), 57.6]].map(([l, u]) => l.map(([f, r]) => p(f, r, u)))); k.bar("metal #6e6f70", [F, R, 57.5], [F, R, 60], 0.18, 0.18);
    }
    // The great porch over the drive.
    { const f0 = 42.8, f1 = 54.5, r0 = -8.2, r1 = 9.8, u = 10.5; k.crate(PORCH, f0, f1, r0, r1, u - 2.6, u, true); for (const w of sides(k, f0, f1, r0, r1)) { w.block(PORCH, 0, w.long, u - 0.9, u - 0.4, 0.5); }
      k.crate(PORCH, f0, f1 - 0.8, r0 + 0.8, r0 + 3.2, -1, u - 2.6); k.crate(PORCH, f0, f1 - 0.8, r1 - 3.2, r1 - 0.8, -1, u - 2.6); k.crate(PORCH, f0, f0 + 1, r0 + 3, r1 - 3, -1, u - 2.6); k.wall([f0 + 1, r1 - 3], [f0 + 1, r0 + 3]).panel(DOOR, 6, 2.2, 0, 4.6, 0.1);
      for (const r of [r0 + 0.7, r0 + 2.2, r0 + 4, r1 - 4, r1 - 2.2, r1 - 0.7]) for (const f of [f1 - 0.6]) s.skin(PORCH, [-1, u - 2.6].map((z) => disc(f, r, 0.55, full ? 12 : 6).map(([x, y]) => p(x, y, z))), { cap: false }); for (const f of [46, 49, 52]) for (const r of [r0 + 0.5, r1 - 0.5]) s.skin(PORCH, [-1, u - 2.6].map((z) => disc(f, r, 0.5, full ? 12 : 6).map(([x, y]) => p(x, y, z))), { cap: false }); }
    return s;
  };
  /** Whether the wall from a to b looks into its court. */
  function turned(a, b) { const c = (a[1] + b[1]) / 2 < 0 ? [2, -29] : [1, 30], d = [b[0] - a[0], b[1] - a[1]]; return d[1] * (c[0] - a[0]) - d[0] * (c[1] - a[1]) < 0; }
  /** Whether the wall from b to a looks away from the middle. */
  function turnedOut(a, b, c) { const d = [a[0] - b[0], a[1] - b[1]]; return d[1] * (c[0] - b[0]) - d[0] * (c[1] - b[1]) > 0; }
  await put("presidential-office", "Presidential Office Building", "r206817", [25.04, 121.51197], draw(true), "Drawn in code by site/scripts/art/taipei.mjs. The outline is OpenStreetMap's. The tower's height of about 60 m is published, and the other heights were measured in a photo of the front, to about 1 m. The number of arches in each wing, the back, the walls of the two courts and the depth of the porch are estimates. Flags and lettering are left out. The building was designed by Uheiji Nagano and changed by Matsunosuke Moriyama.", { plain: draw(false), terrainFit: true });
}

// ---- North Gate ----

if (wanted("north-gate")) {
  const draw = (full) => {
    const s = shape(), p = facing(15.2), k = kit(s, p), RED = "paint #b0402f", BLOCK = "ashlar #7d7870", RIM = "ashlar #6b665f", CLAY = "slate #b5573b", RIDGE = "paint #8f8a7e", BRICKS = "brick #b4593f", W = 7.5, D = 5.65, U = 5.3, E = 9.9;
    // A stone base with a gateway through it, and a red room above, which leans inward a little.
    const front = (sgn) => { const w = k.wall(...(sgn > 0 ? [[D, W], [D, -W]] : [[-D, -W], [-D, W]])); w.around(BLOCK, 0, 2 * W, -0.5, U, W, 2.1, -0.5, 2.4, D, "ashlar #5f5a54"); if (full) { const o = w.arch(W, 2.1, 2.4, 10), q = w.arch(W, 2.65, 2.4, 10); for (let i = 0; i < 10; i++) s.quad(RIM, w.at(...o[i], 0.08), w.at(...o[i + 1], 0.08), w.at(...q[i + 1], 0.08), w.at(...q[i], 0.08)); } };
    front(1); front(-1);
    k.wall([D, -W], [-D, -W]).patch(BLOCK, 0, 2 * D, -0.5, U, 0); k.wall([-D, W], [D, W]).patch(BLOCK, 0, 2 * D, -0.5, U, 0);
    k.rings(RED, [[square(D - 0.1, W - 0.1), U], [square(D - 0.35, W - 0.35), E]]); k.crate(RIM, -D, D, -W, W, U - 0.06, U);
    for (const w of [k.wall([D, W], [D, -W]), k.wall([-D, -W], [-D, W])]) {
      for (const x of [W - 3.75, W + 3.75]) { w.patch(RIM, x - 0.62, x + 0.62, 6.6, 7.95, -0.1); w.patch(DOOR, x - 0.42, x + 0.42, 6.8, 7.75, -0.04); }
      const c = (r, o, n = 14) => Array.from({ length: n }, (_, i) => w.at(W + r * cos((2 * PI * i) / n), 7.3 + r * sin((2 * PI * i) / n), o)); for (const [r, o, m] of [[0.8, -0.1, "paint #7f2f25"], [0.62, -0.04, DOOR]]) { const l = c(r, o); for (let i = 1; i + 1 < l.length; i++) s.tri(m, l[0], l[i], l[i + 1]); }
    }
    for (const w of [k.wall([D, -W], [-D, -W]), k.wall([-D, W], [D, W])]) { w.panel(BRICKS, D, 0.95, U + 0.05, 7.6, -0.08); w.panel(DOOR, D, 0.58, U + 0.05, 7.5, -0.02); }
    // The roof: tiles that rise from all four eaves to a wall with a gable at each end, under a ridge in three steps.
    const OW = W + 0.35, OD = D + 0.35, lift = (t) => 0.75 * abs(t) ** 2.6, G = 4.7, n = full ? 14 : 4, RISE = 12.9, INNER_D = 2.9;
    const eave = (a, b) => [a, b, E + max(lift(a / OD) * (abs(b) > OW - 0.01 ? 1 : 0), lift(b / OW) * (abs(a) > OD - 0.01 ? 1 : 0))];
    const both = (m, ...c) => { const q = c.map((v) => p(...v)); q.length === 3 ? s.tri(m, ...q) : s.quad(m, ...q); };
    for (const g of [1, -1]) {
      const line = (t, v) => { const r = t * OW, h = E + lift(t), inner = max(-G, min(G, r)), f = mix(OD, INNER_D, v), u = mix(h, 11.2, v) - 0.12 * sin(PI * v); return [g * f, mix(r, inner, v), u]; };
      for (let i = 0; i < n; i++) { const t0 = -1 + (2 * i) / n, t1 = -1 + (2 * (i + 1)) / n; for (const [v0, v1] of [[0, 0.5], [0.5, 1]]) { const c = [line(t0, v0), line(t1, v0), line(t1, v1), line(t0, v1)]; both(CLAY, ...(g > 0 ? c.reverse() : c)); }
        const a = line(t0, 0), b = line(t1, 0), low = (q) => [q[0], q[1], q[2] - 0.3], c = [low(a), low(b), b, a]; both(RIDGE, ...(g > 0 ? c.reverse() : c)); }
      // The upper slope, up to the ridge.
      const R = (r) => (abs(r) < 2.35 ? RISE - 0.35 : RISE - 0.75), slope = [[-G, -2.35], [-2.35, 2.35], [2.35, G]]; for (const [a, b] of slope) { const u = R((a + b) / 2), c = [[g * INNER_D, a, 11.2], [g * INNER_D, b, 11.2], [0, b, u], [0, a, u]]; both(CLAY, ...(g > 0 ? c.reverse() : c)); }
      if (full) for (let i = 0; i <= 34; i++) { const r = -G + (2 * G * i) / 34; k.bar("slate #a04b33", line(r / OW, 0).map((v, j) => (j === 2 ? v + 0.05 : v)), [g * INNER_D, r, 11.25], 0.13, 0.12); k.bar("slate #a04b33", [g * INNER_D, r, 11.25], [0, r, R(r) + 0.05], 0.13, 0.12); }
      // The two ends.
      const side = (t, v) => { const f = t * OD, h = E + lift(t); return [mix(f, max(-INNER_D, min(INNER_D, f)), v), g * mix(OW, G, v), mix(h, 11.2, v) - 0.12 * sin(PI * v)]; };
      for (let i = 0; i < n; i++) { const t0 = -1 + (2 * i) / n, t1 = -1 + (2 * (i + 1)) / n; for (const [v0, v1] of [[0, 0.5], [0.5, 1]]) { const c = [side(t0, v0), side(t1, v0), side(t1, v1), side(t0, v1)]; both(CLAY, ...(g > 0 ? c : c.reverse())); } const a = side(t0, 0), b = side(t1, 0), low = (q) => [q[0], q[1], q[2] - 0.3], c = [low(a), low(b), b, a]; both(RIDGE, ...(g > 0 ? c : c.reverse())); }
      const gable = [[-INNER_D, g * G, 11.15], [INNER_D, g * G, 11.15], [0, g * G, RISE - 0.7]]; both("paint #cfcabb", ...(g > 0 ? gable : gable.reverse()));
      // Ridges down to the corners, with tails that sweep up.
      for (const h of [1, -1]) { const tail = (list, w = 0.26) => { for (let i = 0; i + 1 < list.length; i++) k.bar(RIDGE, list[i], list[i + 1], w * (1 - i / list.length / 1.6), 0.36 * (1 - i / list.length / 1.6)); }; const e = E + 0.75; tail([[h * INNER_D, g * G, 11.35], [h * (OD - 1), g * (OW - 1), e - 0.1], [h * (OD + 0.05), g * (OW + 0.05), e + 0.25], [h * (OD + 0.25), g * (OW + 0.25), e + 0.65], [h * (OD + 0.32), g * (OW + 0.32), e + 1.1]]); }
      const horn = (r, u, high) => { const l = [[0, g * r, u], [0, g * (r + 0.5), u + high * 0.35], [0, g * (r + 0.85), u + high * 0.75], [0, g * (r + 1), u + high]]; for (let i = 0; i < 3; i++) k.bar(RIDGE, l[i], l[i + 1], 0.3 - i * 0.07, 0.5 - i * 0.14); };
      horn(G - 0.5, RISE - 0.35, 1.15); horn(1.6, RISE + 0.05, 1.25);
      k.bar(RIDGE, [0, g * 2.2, RISE - 0.55], [0, g * (G - 0.4), RISE - 0.35], 0.34, 0.6); for (const f of [1, -1]) k.bar(RIDGE, [f * INNER_D, g * G, 11.3], [0, g * G, RISE - 0.5], 0.3, 0.34);
    }
    for (const [a, b] of [[-1.7, 0], [0, 1.7]]) k.bar(RIDGE, [0, a, RISE + (a ? 0.1 : -0.05)], [0, b, RISE + (b ? 0.1 : -0.05)], 0.36, 0.7);
    return s;
  };
  await put("north-gate", "North Gate", "w238316480", [25.04773, 121.51122], draw(true), "Drawn in code by site/scripts/art/taipei.mjs. The outline is OpenStreetMap's. Heights were measured in photos of three sides, to about half a meter. The east side is drawn like the west one, which a photo shows. The board over the gate and the lines of the ridge's decoration are left out.", { plain: draw(false), terrainFit: true, gates: [{ width: 4.2, height: 3.9, ends: [[25.04773 + 7.6 * cos(0.265) / 110800, 121.51122 + (7.6 * sin(0.265)) / 100870], [25.04773 - 7.6 * cos(0.265) / 110800, 121.51122 - (7.6 * sin(0.265)) / 100870]] }] });
}

// ---- The gates of Liberty Square ----

/**
 * A white gate with round arches and blue roofs, as wide along `r` as its columns. All numbers are meters.
 * `bays`: [middle, half the opening, its crown, top of the wall above it, half the body under the roof, eave]. `columns`: [middle, half its width, its top, top of the wall that stands on it, half the width of that wall]. `roofs`: [from, to, eave, ridge, half the depth].
 */
function paifang(angle, { bays, columns, roofs, deep, foot }, full) {
  const s = shape(), p = facing(angle), k = kit(s, p), PALE = "stone #dcddda", JOINT = "stone #cbccc8", BLUE = "slate #465395", EDGE = "paint #36417a", n = full ? 10 : 4;
  for (const [mid, half, crown, top, body, eave] of bays) {
    // The bay reaches to the middles of its two columns, which hide the seams.
    const right = columns.map(([r]) => r).filter((r) => r > mid).reduce((a, b) => min(a, b)), left = columns.map(([r]) => r).filter((r) => r < mid).reduce((a, b) => max(a, b));
    for (const [w, x] of [[k.wall([deep, right], [deep, left]), right - mid], [k.wall([-deep, left], [-deep, right]), mid - left]]) {
      const spring = crown - half;
      w.around(PALE, 0, w.long, -0.5, top, x, half, -0.5, spring, deep);
      if (full) { const a = w.arch(x, half, spring, 10), b = w.arch(x, half + 0.09 * half + 0.1, spring, 10); for (let i = 0; i < 10; i++) s.quad(JOINT, w.at(...a[i], 0.06), w.at(...a[i + 1], 0.06), w.at(...b[i + 1], 0.06), w.at(...b[i], 0.06)); }
      // Carved panels in the wall between the arch and the beams.
      if (full && top - crown > 1.4) for (const [c, d] of [[x - half * 0.62, half * 0.5], [x + half * 0.62, half * 0.5]]) { w.patch(JOINT, c - d, c + d, crown + (top - crown) * 0.35, top - 0.35, 0.05); w.patch(PALE, c - d + 0.2, c + d - 0.2, crown + (top - crown) * 0.35 + 0.2, top - 0.55, 0.08); }
    }
    k.flat(PALE, -deep, deep, left, right, top);
    // Beams and brackets step out up to the eaves.
    const steps = full ? 4 : 1; k.crate(PALE, -deep * 0.8, deep * 0.8, mid - body, mid + body, top, eave + 0.2);
    for (let i = 0; i < steps; i++) { const u = mix(top, eave, (i + 0.55) / steps), out = 0.15 + (0.5 * i) / steps; if (full) k.crate(JOINT, -deep * 0.8 - out, deep * 0.8 + out, mid - body - out, mid + body + out, u, u + ((eave - top) / steps) * 0.4, true); }
  }
  for (const [r, half, top, above, wide] of columns) {
    // Without this wall, the sky shows between the roofs.
    if (above) k.crate(PALE, -deep * 0.78, deep * 0.78, r - wide, r + wide, top - 1.4, above);
    k.crate(PALE, -deep - 0.35, deep + 0.35, r - half, r + half, -0.5, top); k.crate(JOINT, -deep - 0.5, deep + 0.5, r - half - 0.25, r + half + 0.25, top - 0.6, top + 0.05, true);
    k.crate(PALE, -foot.deep, foot.deep, r - half - 0.1, r + half + 0.1, -0.5, foot.top * 0.45);
    if (full) for (const g of [1, -1]) for (const [a, b, u] of [[deep, mix(deep, foot.deep, 0.7), 0.75], [deep, mix(deep, foot.deep, 0.4), 1]]) k.crate(PALE, min(g * a, g * b), max(g * a, g * b), r - half * 0.8, r + half * 0.8, foot.top * 0.4, foot.top * u);
  }
  for (const [from, to, eave, ridge, d] of roofs) {
    const mid = (from + to) / 2, W = (to - from) / 2, lift = (ridge - eave) * 0.35, end = min(W * 0.6, d * 0.75), sweep = (t) => lift * abs(t) ** 4;
    // Corners in the order of `square`. `v` runs from the eave to the ridge.
    const at = (v, sink = 0) => { const y = d * (1 - v), x = W - end * v, rise = (t) => eave + sink + (ridge - eave) * v ** 1.35 + sweep(t) * (1 - v); const line = (f) => f.map(([a, b, t]) => [a * y, mid + b * x, rise(t)]), ts = Array.from({ length: n }, (_, i) => -1 + (2 * i) / n); return line([...ts.slice(0, n).map((t) => [-1, t, t]), ...ts.filter((_, i) => i % 2 === 0).map((t) => [t, 1, 1 - (1 - abs(t)) * 0.6]), ...ts.map((t) => [1, -t, t]), ...ts.filter((_, i) => i % 2 === 0).map((t) => [-t, -1, 1 - (1 - abs(t)) * 0.6])]); };
    const put3 = (list) => list.map((c) => p(...c)), thick = min(0.35, (ridge - eave) * 0.2), body = at(0, -thick).map(([f, r, u]) => [f * 0.45, mid + (r - mid) * 0.8, eave - thick * 1.5]);
    s.skin(JOINT, [put3(body), put3(at(0, -thick))], { cap: false, base: true }); s.skin(EDGE, [put3(at(0, -thick)), put3(at(0))], { cap: false });
    s.skin(BLUE, (full ? [0, 0.3, 0.65, 1] : [0, 1]).map((v) => put3(at(v))), { cap: false });
    if (full) {
      // Rows of tiles, the ridge, and its two ends that sweep up.
      const slope = (g, x, v) => { const t = (x - mid) / W, xx = max(mid - W + end * v, min(mid + W - end * v, x)); return [g * d * (1 - v), xx, eave + (ridge - eave) * v ** 1.35 + sweep(t) * (1 - v) + 0.04]; }, rows = round((2 * W) / 0.75);
      for (const g of [1, -1]) for (let i = 1; i < rows; i++) { const x = mid - W + (2 * W * i) / rows, last = min(1, (W - abs(x - mid)) / end); if (last > 0.15) k.bar(EDGE, slope(g, x, 0), slope(g, x, last * 0.98), 0.14, 0.1); }
      k.bar(EDGE, [0, mid - W + end, ridge + 0.05], [0, mid + W - end, ridge + 0.05], 0.35, 0.4);
      for (const h of [1, -1]) { k.bar(EDGE, [0, mid + h * (W - end - 0.4), ridge + 0.1], [0, mid + h * (W - end + 0.1), ridge + (ridge - eave) * 0.27], 0.3, 0.35); for (const g of [1, -1]) k.bar(EDGE, [0, mid + h * (W - end), ridge], [g * d * 0.98, mid + h * W * 0.99, eave + lift + 0.05], 0.22, 0.26); }
    }
  }
  return s;
}
/** The ways through its openings, from outside the eaves to outside the eaves. */
const waysOf = ([lat, lon], angle, { bays, foot, roofs }) => bays.map(([r, half, crown]) => ({ width: round(2 * half * 10) / 10, height: round((crown - half * 0.4) * 10) / 10, ends: [1, -1].map((g) => { const [e, , south] = facing(angle)(g * (max(foot.deep, ...roofs.map((q) => q[4])) + 1.2), r, 0); return [lat - south / 110800, lon + e / 100870]; }) }));
const twice = (list) => list.flatMap(([a, ...q]) => (a ? [[a, ...q], [-a, ...q]] : [[a, ...q]])), twin = (list) => list.flatMap(([a, b, ...q]) => (a < 0 ? [[a, b, ...q]] : [[a, b, ...q], [-b, -a, ...q]]));
// Fractions of the width and height, read in photos, times 75 by 30 m and 24 by 13.8 m. The columns stand where OpenStreetMap has them.
const MAIN = { deep: 1.6, foot: { deep: 8.2, top: 4.5 }, bays: twice([[0, 6.4, 11.7, 15.9, 6.6, 25.5], [15.7, 5.05, 10.5, 14.9, 4.8, 23.1], [28.4, 3.6, 9.3, 14.7, 3.8, 20.7]]), columns: twice([[8.5, 1.05, 15.9, 23.2, 2.4], [22.4, 1.05, 14.7, 20.8, 2.3], [33.7, 1.2, 14.7, 16.3, 1.2]]), roofs: twin([[-10.5, 10.5, 25.5, 29.1, 4.6], [6.2, 11.2, 17.7, 19.8, 2.8], [7.7, 24.2, 23.1, 25.8, 3.9], [20.2, 25, 17.7, 19.8, 2.8], [21.9, 35.4, 20.7, 23.1, 3.4], [31.9, 37.4, 16.2, 18, 3.2]]) };
const SIDE = { deep: 0.6, foot: { deep: 1.9, top: 1.6 }, bays: twice([[0, 1.75, 5.4, 9.7, 2.9, 11.6], [6.36, 1.37, 4.55, 6.8, 2.6, 8]]), columns: twice([[3.36, 0.4, 9.7], [9.4, 0.42, 6.8]]), roofs: twin([[-7.2, 7.2, 11.6, 13.1, 3.4], [3.75, 11.9, 8, 9.5, 2.1]]) };
const PHOTOS = "Openings, columns and roofs were measured in photos, to about 1 m. The carvings, the beams and the ends of the roofs are simplified, and the lettering is left out. The architect is Yang Cho-cheng.";
if (wanted("liberty-square-gate")) { const at = [25.0366518, 121.5177188]; await put("liberty-square-gate", "Liberty Square Gate", "w1052759782", at, paifang(298.3, MAIN, true), `Drawn in code by site/scripts/art/taipei.mjs. The places of the columns and the width of 75 m between the tips of the roofs are OpenStreetMap's. The height of 30 m is the memorial hall's own, which gives 80 m for the width. ${PHOTOS}`, { plain: paifang(298.3, MAIN, false), terrainFit: true, gates: waysOf(at, 298.3, MAIN) }); }
for (const [id, name, building, at] of [["dazhong-gate", "Dazhong Gate", "w1053359203", [25.0359628, 121.5226069]], ["daxiao-gate", "Daxiao Gate", "w1053359198", [25.0333072, 121.5210313]]]) if (wanted(id)) await put(id, name, building, at, paifang(29.3, SIDE, true), `Drawn in code by site/scripts/art/taipei.mjs. The place is OpenStreetMap's. The height of 13.8 m and the width of 19.7 m between the outer columns are the memorial hall's own. ${PHOTOS} The low walls beside it are left out.`, { plain: paifang(29.3, SIDE, false), terrainFit: true, gates: waysOf(at, 29.3, SIDE) });
