// Old Mission Santa Barbara: the sandstone church with its two bell towers, the arcaded friars' wing, and the ranges around both courtyards.
// Plan and roof heights follow the USGS laser scan of 2018 (public domain), checked against the OpenStreetMap outline. Openings, colors and statues are estimated from openly licensed photos on Wikimedia Commons.
// Run with: node --experimental-strip-types site/scripts/art/santa-barbara-mission.mjs
import { bow, box, grow, lift, masonry, sides } from "./masonry.mjs";
import { GLASS, IRON, WHITE, put, stucco } from "./santa-barbara-stucco.mjs";

const { PI, abs, cos, sin } = Math;
const STONE = "ashlar #ddd4c0", PINK = "paint #c27d72", TAN = "stone #c9ab90", CREAM = "stone #e8dfca", DOME = "paint #c67a70", STEP = "stone #b7ab93", STATUE = "stone #77756f", BRONZE = "metal #56604f", DARK = "paint #3d3630", DOOR = "paint #6a5a49", FLOOR = "stone #a3927b", BLUE = "paint #9db4c0";
/** The middle of the church front, and its ground: 100.25 m above the sea. */
const AT = [34.43838, -119.713069], ZERO = 100.25, TERRACE = 1.15;

function draw(fine) {
  const k = masonry(), { s } = k;
  k.fine = fine;
  const o = stucco(k), n = fine ? 24 : 12;

  // The church stands about a degree off the rest, so it is drawn first and turned by itself. u = 0 is its middle.
  church();
  k.move(0.47, 0, 0);
  k.turn(1.25);
  ranges();
  k.turn(50.93);
  return k;

  function church() {
    // Broad steps with cut corners.
    for (let i = 0; i < 8; i++) {
      const y = TERRACE - i * 0.2, a = -9.7 - i * 0.52, b = 9.6 + i * 0.5, v = -7.4 - i * 0.38, cut = 2.4;
      s.skin(STEP, [lift([[a + cut, v], [b - cut, v], [b, v + cut], [b, 0], [a, 0], [a, v + cut]], i === 7 ? -1.4 : y - 0.2), lift([[a + cut, v], [b - cut, v], [b, v + cut], [b, 0], [a, 0], [a, v + cut]], y)]);
    }
    // The wall between the towers.
    const front = sides(box(-7.2, 7.2, -0.9, 1.4))[0];
    k.wall(STONE, front, -7.2, 7.2, -1, 12.2, 0, [
      { u0: -1.25, u1: 1.25, y0: TERRACE, y1: 5.05, deep: 0.6, arch: true, rise: 1.25, side: CREAM, fill(_, d) {
        k.pane(DOOR, front, -1.25, 1.25, TERRACE, 3.8, d); k.pane(GLASS, front, -0.45, 0.45, 3.95, 4.7, d + 0.02);
        for (let i = 0; i < 10; i++) { const [p, q] = [bow(1.25, 1.25, i / 10), bow(1.25, 1.25, (i + 1) / 10)]; s.tri(DOOR, front.at(0, 3.8, d), front.at(q[0], 3.8 + q[1], d), front.at(p[0], 3.8 + p[1], d)); }
        if (fine) { for (const u of [-1.25, -0.64, -0.04, 0.56, 1.17]) k.pane(DARK, front, u, u + 0.08, TERRACE, 3.8, d + 0.02); for (const y of [1.9, 2.7, 3.72]) k.pane(DARK, front, -1.25, 1.25, y, y + 0.08, d + 0.02); }
      } },
    ]);
    const ring = (i, e) => { const [u, y] = bow(1.25 + e, 1.25 + e, i / 16); return [u, 3.8 + y]; };
    for (const u of [-1.6, 1.25]) k.block(TAN, front, u, u + 0.35, TERRACE, 3.8, 0, 0.16);
    for (let i = 0; i < 16; i++) { const [a, b, c, d] = [ring(i, 0), ring(i + 1, 0), ring(i + 1, 0.35), ring(i, 0.35)]; s.quad(TAN, front.at(...a, 0.16), front.at(...b, 0.16), front.at(...c, 0.16), front.at(...d, 0.16)); s.quad(TAN, front.at(...d, 0.16), front.at(...c, 0.16), front.at(...c, 0), front.at(...d, 0)); }
    // The round window sits at the bottom of a wide stone funnel.
    k.hoop(CREAM, front, [0, 8.7], [[1.25, 0.01], [1.22, 0.07], [1.1, 0.07], [0.48, 0.02]], n * 2);
    o.disc(GLASS, front, [0, 8.7], 0.48, 0.025);
    if (fine) { for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; s.bar(STEP, front.at(0.5 * cos(a), 8.7 + 0.5 * sin(a), 0.03), front.at(1.08 * cos(a), 8.7 + 1.08 * sin(a), 0.072), 0.025); } for (let i = 0; i < 3; i++) { const a = (i / 3) * PI; s.bar(IRON, front.at(0.46 * cos(a), 8.7 + 0.46 * sin(a), 0.04), front.at(-0.46 * cos(a), 8.7 - 0.46 * sin(a), 0.04), 0.035); } }
    // Six half columns on tall pedestals, with scrolls at their heads.
    for (const u of [-5.85, -3.95, -2.05, 2.05, 3.95, 5.85]) {
      const v = -1.0;
      k.block(TAN, front, u - 0.44, u + 0.44, 0.2, 1.5, 0, 0.62); k.block(TAN, front, u - 0.38, u + 0.38, 1.5, 2.85, 0, 0.55); k.block(TAN, front, u - 0.44, u + 0.44, 2.85, 3.05, 0, 0.62);
      k.turned(PINK, u, v - 0.02, [[0.38, 3.05], [0.38, 3.2], [0.31, 3.3], [0.29, 9.85], [0.35, 9.95]], fine ? 16 : 8);
      k.block(CREAM, front, u - 0.4, u + 0.4, 10.12, 10.35, 0, 0.55);
      if (fine) for (const e of [-0.36, 0.36]) { o.disc(CREAM, front, [u + e, 10.05], 0.19, 0.5, 12); k.hoop(PINK, front, [u + e, 10.05], [[0.13, 0.505], [0.09, 0.505]], 12); }
    }
    // Beam with a stepped key pattern, then small blocks and the ledge.
    k.block(PINK, front, -6.35, 6.35, 10.35, 10.62, 0, 0.62);
    k.block(CREAM, front, -6.3, 6.3, 10.62, 11.42, 0, 0.55);
    if (fine) for (let i = 0; i < 14; i++) { const u = -5.95 + i * 0.915; for (const [a, b, c, d] of [[-0.36, 0.1, 11.14, 11.22], [0.02, 0.1, 10.86, 11.14], [0.1, 0.46, 10.86, 10.94], [-0.36, -0.28, 10.98, 11.14]]) k.block(STEP, front, u + a, u + b, c, d, 0.55, 0.58); k.pane(BLUE, front, u - 0.2, u - 0.05, 10.88, 11.04, 0.56); }
    k.block(PINK, front, -6.5, 6.5, 11.42, 11.62, 0, 0.68);
    if (fine) k.row(CREAM, front, -6.5, 6.5, 0.33, 0.17, 11.62, 11.8, 0.4, 0.8);
    k.block(CREAM, front, -6.5, 6.5, 11.6, 11.81, 0, 0.66);
    k.block(PINK, front, -6.7, 6.7, 11.8, 12.02, 0, 0.98);
    // The gable: a stone field, sloping ledges and a niche.
    k.slab(STONE, front, [[-6.3, 12.02], [6.3, 12.02], [0, 14.2]], -0.5, 0.4);
    for (const e of [-1, 1]) {
      const p = (t, y, d) => front.at(e * 6.7 * (1 - t), 12.02 + 2.42 * t + y, d);
      for (const [m, y0, y1, d] of [[PINK, -0.02, 0.14, 0.98], [CREAM, -0.24, -0.02, 0.6], [PINK, -0.42, -0.24, 0.52]]) { const q = [p(0, y0, d), p(1, y0, d), p(1, y1, d), p(0, y1, d)], b = [p(0, y0, 0), p(1, y0, 0), p(1, y1, 0), p(0, y1, 0)]; s.quad(m, ...(e < 0 ? q : [...q].reverse())); s.quad(m, ...(e < 0 ? [b[3], q[3], q[2], b[2]] : [b[2], q[2], q[3], b[3]])); s.quad(m, ...(e < 0 ? [b[0], b[1], q[1], q[0]] : [q[0], q[1], b[1], b[0]])); }
      if (fine) for (let i = 1; i < 20; i++) s.bar(CREAM, p(i / 20, -0.12, 0.55), p(i / 20, -0.12, 0.8), 0.15, 0.17);
    }
    k.hoop(PINK, front, [0, 13.2], [[0.6, 0.47], [0.44, 0.47]], 16, 0, 0.5); o.disc(DARK, front, [0, 13.2], 0.44, 0.42, 16); k.pane(DARK, front, -0.44, 0.44, 12.15, 13.2, 0.42);
    if (fine) { o.figure(STATUE, 0, -1.55, 12.12, 1.35); o.figure(STATUE, 0, -1.55, 14.42, 1.4); for (const u of [-6.2, 6.2]) { k.block(CREAM, front, u - 0.3, u + 0.3, 12.02, 12.4, 0.2, 0.8); o.figure(STATUE, u, -1.45, 12.4, 1.35); } }
    // The stepped stone gable behind it, with an iron cross.
    const back = sides(box(-7.2, 7.2, 0.1, 1.5))[0], tops = [];
    for (let i = 0; i < 9; i++) tops.push([2.45 - i * 0.255, 14.85 + i * 0.29]);
    const rightEdge = [[2.45, 12]], leftEdge = [];
    tops.forEach(([h, y], i) => { rightEdge.push([h, y]); if (tops[i + 1]) rightEdge.push([tops[i + 1][0], y]); });
    for (const [u, y] of [...rightEdge].reverse()) leftEdge.push([-u, y]);
    k.slab(STONE, back, [...rightEdge, ...leftEdge], -1.4, 0);
    s.bar(IRON, o.at(0, 0.8, 17.1), o.at(0, 0.8, 18.9), 0.11); s.bar(IRON, o.at(-0.5, 0.8, 18.25), o.at(0.5, 0.8, 18.25), 0.1);
    for (const [u, y] of [[-0.5, 18.25], [0.5, 18.25], [0, 18.85]]) k.turned(IRON, u, 0.8, [[0.01, y - 0.12], [0.12, y], [0.01, y + 0.12]], 6);
    // The small oval window beside the columns, on the friars' side only.
    k.hoop(CREAM, front, [-7.35, 8.3], [[0.46, 0.05], [0.44, 0.2], [0.26, 0.17]], 20); o.disc(DARK, front, [-7.35, 8.3], 0.27, 0.175);
    // Two iron lanterns beside the door.
    if (fine) for (const u of [-3, 3]) { k.block(IRON, front, u - 0.05, u + 0.05, 3.85, 3.95, 0, 0.35); k.turned(DARK, u, -1.25, [[0.06, 3.2], [0.17, 3.35], [0.22, 3.85], [0.03, 4.15]], 6); }
    for (const e of [-1, 1]) tower(e);
    // The long nave.
    o.walls([-7.05, 7.05, 1.4, 53.4], -1, 11.4, { front: null, right: Array.from({ length: 6 }, (_, i) => ({ c: 9 + i * 7.6, y: 7.6, w: 1.1, h: 1.7, rise: 0.55, deep: 0.6 })) }, STONE);
    const end = sides(box(-7.05, 7.05, 1.4, 53.4))[2];
    o.crest(end, [[-7.05, 11.4], [7.05, 11.4], [0, 13.95]], STONE);
    o.ridge("v", 1.3, 53.8, [[-7.6, 11.4], [0, 14.22], [7.6, 11.4]]);
  }

  function tower(e) {
    const c = e * 10.15, v = 2.2, slabs = (half, y) => lift(box(c - half, c + half, v - half, v + half), y);
    // The massive base leans in a little as it rises, and is a little wider on its outer side.
    const foot = (out, y) => lift(box(e < 0 ? c - out : 6.9, e < 0 ? -6.9 : c + out, v - 3.12 - (out - 3.35) * 0.4, v + 3.2), y);
    s.skin(STONE, [foot(3.8, -2.2), foot(3.72, 0), foot(3.35, 10.25)], { cap: false });
    s.skin(PINK, [foot(3.4, 10.2), foot(3.62, 10.32), foot(3.66, 10.55)]);
    for (const [y0, y1, half, open] of [[10.55, 14.2, 2.98, [1.4, 11.05, 13.55]], [14.55, 17.45, 2.85, [1.15, 14.95, 16.95]]]) {
      const b = 0.42, body = box(c - half, c + half, v - half, v + half);
      for (const f of sides(body)) {
        k.wall(STONE, f, -half + b, half - b, y0, y1, 0, [{ u0: -open[0] / 2, u1: open[0] / 2, y0: open[1], y1: open[2], deep: 0.8, arch: true, open: false, side: CREAM }]);
        // Painted corners, cut back from the stone.
        k.block(PINK, f, half - b, half - b + 0.02, y0, y1, -b, 0);
        const p = f.at(half - b, y0, -0.03), q = f.at(half - 0.03, y0, -b), up = ([x, , z]) => [x, y1, z];
        s.quad(PINK, p, q, up(q), up(p));
        // The inside face of each wall, so the belfry is a room with light through it.
        k.wall(CREAM, { long: f.long, at: (u, y, d) => f.at(-u, y, -d) }, -half + 0.8, half - 0.8, y0, y1, 0.8, [{ u0: -open[0] / 2, u1: open[0] / 2, y0: open[1], y1: open[2], deep: 0.01, arch: true, open: true }]);
      }
      const inner = box(c - half + 0.78, c + half - 0.78, v - half + 0.78, v + half - 0.78);
      k.lid(CREAM, inner, y0 + 0.02); k.lid(CREAM, inner, y1 - 0.02, true);
      // A bell hangs in the opening toward the street, and one in the opening toward the friars' wing.
      for (const [x, z] of [[c, v - half + 0.75], [c + half * e - 0.75 * e, v]]) {
        const top = open[2] - 0.35;
        s.bar(DARK, o.at(x - (z === v ? 0 : 0.7), z - (z === v ? 0.7 : 0), top + 0.06), o.at(x + (z === v ? 0 : 0.7), z + (z === v ? 0.7 : 0), top + 0.06), 0.14);
        k.turned(BRONZE, x, z, [[0.44, top - 1.0], [0.36, top - 0.84], [0.27, top - 0.4], [0.2, top - 0.14], [0.03, top]], fine ? 14 : 8);
      }
      s.skin(PINK, [slabs(half, y1), slabs(half + 0.14, y1 + 0.08), slabs(half + 0.22, y1 + 0.2), slabs(half + 0.22, y1 + 0.28)]);
    }
    // The dome, four pairs of painted ribs with small knobs on its corners, and the lantern.
    const R = 2.52, base = 17.7, list = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 1.2; return [R * cos(a), base + R * 0.93 * sin(a)]; });
    k.turned(DOME, c, v, [[R + 0.12, base], [R + 0.12, base + 0.12], ...list], fine ? 32 : 14);
    if (fine) for (let i = 0; i < 8; i++) { const a = PI / 4 + Math.floor(i / 2) * (PI / 2) + (i % 2 ? 0.13 : -0.13); for (let j = 1; j < 8; j++) { const [r, y] = list[j]; k.turned(PINK, c + (r + 0.02) * cos(a), v + (r + 0.02) * sin(a), [[0.1, y - 0.1], [0.12, y + 0.04], [0.02, y + 0.14]], 6); } }
    for (const f of sides(box(c - 0.6, c + 0.6, v - 0.6, v + 0.6))) k.wall(CREAM, f, -0.6, 0.6, 19.7, 21.15, 0, [{ u0: -0.27, u1: 0.27, y0: 20.05, y1: 20.95, deep: 0.25, arch: true, side: CREAM, fill(_, d) { k.pane(DARK, f, -0.27, 0.27, 20.05, 20.95, d); } }]);
    s.skin(PINK, [slabs(0.6, 21.1), slabs(0.82, 21.22), slabs(0.82, 21.34)]);
    k.turned(DOME, c, v, [[0.62, 21.34], [0.52, 21.56], [0.28, 21.7], [0.02, 21.76]], 14);
    s.bar(IRON, o.at(c, v, 21.7), o.at(c, v, 23.1), 0.05); s.bar(IRON, o.at(c - 0.32, v, 22.72), o.at(c + 0.32, v, 22.72), 0.05);
  }

  function ranges() {
    const small = (c, y, more) => ({ c, y, w: 0.9, h: 1.25, sash: "paint #54605a", ...more });
    // The white buttress against the tower.
    k.slab(WHITE, sides(box(-20, 0, -0.45, 2.6))[0], [[-7.6, -2], [-3.6, -2], [-3.6, 9.4], [-4.0, 8.6], [-6.7, 1.6], [-7.4, -0.4]], -3.05, 0);
    // The friars' wing on the street: a walk behind round arches, and small windows over it.
    const [a, b] = [-97.2, -13.4], pitch = 4, arches = 16, street = sides(box(a, b, 1.6, 20))[0], mid = (a + b) / 2, start = -17.3;
    const holes = Array.from({ length: arches }, (_, i) => { const c = start - pitch * (i + 0.5) - mid; return { u0: c - 1.55, u1: c + 1.55, y0: -0.55, y1: 3.3, deep: 0.75, arch: true, rise: 1.5, open: true, side: WHITE }; });
    const windows = [...holes.map(({ u0 }) => u0 + 1.55), ...[-83.6, -88.2, -92.8].map((u) => u - mid)].map((c) => o.hole(street, c, small(0, 4.6)));
    const low = [-83.6, -88.2, -92.8].map((u) => o.hole(street, u - mid, small(0, 0.2, { iron: true, h: 1.6 })));
    k.wall(WHITE, street, a - mid, b - mid, -5.2, 6.6, 0, [...holes, ...windows, ...low]);
    if (fine) for (let i = 0; i <= arches; i++) { const u = start - pitch * i - mid; k.block(WHITE, street, u - 0.52, u + 0.52, 1.62, 1.82, -0.75, 0.1); }
    k.mould(WHITE, street, a - mid, b - mid, [[0, 3.85], [0.14, 3.95], [0.14, 4.1], [0, 4.2]]);
    const walk = box(start - pitch * arches, start, 2.3, 4.9), wall = sides(walk)[2], inside = { long: wall.long, at: (u, y, d) => wall.at(-u, y, -d) };
    k.lid(FLOOR, box(walk[0][0], walk[1][0], 1.7, 4.9), -0.55); k.lid(WHITE, walk, 3.6, true);
    k.wall(WHITE, inside, -wall.long / 2, wall.long / 2, -0.55, 3.6, 0, Array.from({ length: arches }, (_, i) => { const c = pitch * (i - arches / 2 + 0.5); return { u0: c - 0.6, u1: c + 0.6, y0: i % 2 ? -0.55 : 0.5, y1: 1.85, deep: 0.3, side: WHITE, fill(h, d) { k.pane(i % 2 ? DOOR : GLASS, inside, h.u0, h.u1, h.y0, h.y1, d); } }; }));
    o.walls([a, b, 1.6, 20], -5.2, 6.35, { front: null, back: null, right: null, left: [small(5.5, 4.4), small(5.5, 0)] });
    for (const f of [sides(box(a, b, 1.6, 20))[3]]) o.crest(f, [[-9.2, 6.35], [9.2, 6.35], [0.1, 11.4]]);
    if (fine) o.rafters(street, 6.35, 0.6, 1.1);
    o.ridge("u", a - 0.5, b, [[1.0, 6.62], [6.3, 8.8], [10.6, 11.72], [15.3, 8.55], [20.5, 6.62]]);
    // The range at its far end.
    o.walls([-103.6, -81.9, 9, 39.7], -5.2, 6.6, { front: null, left: [14, 19, 24, 29, 34].flatMap((c) => [small(c, 3.9), small(c, -1.2)]), back: [-99, -94, -89, -85].flatMap((c) => [small(c, 4), small(c, -0.6)]) });
    o.crest(sides(box(-103.6, -81.9, 9, 39.7))[2], [[-10.85, 6.6], [10.85, 6.6], [0, 11.05]]);
    o.ridge("v", 10.6, 40, [[-104.3, 6.5], [-92.6, 11.36], [-81.2, 6.62]]);
    // Two ranges close the first courtyard, with a low tiled walk on each side of it.
    o.walls([-70.6, -57.3, 19, 68], -2, 6.7, { front: null, left: [28, 33, 38, 43, 48, 53].map((c) => small(c, 4)), right: [25, 30, 35, 40, 45, 50].map((c) => small(c, 4.6)) });
    o.ridge("v", 18, 60, [[-71.2, 6.66], [-63.5, 10.0], [-56.7, 7.35]]);
    o.walls([-70.6, -18.2, 57, 68], -1, 6.7, { front: Array.from({ length: 8 }, (_, i) => small(-54 + i * 4.6, 4.7)), back: Array.from({ length: 10 }, (_, i) => small(-66 + i * 4.8, 4.7)) });
    for (const f of [sides(box(-70.6, -18.2, 57, 68))[1], sides(box(-70.6, -18.2, 57, 68))[3]]) o.crest(f, [[-5.5, 6.7], [5.5, 6.7], [0, 8.85]]);
    o.ridge("u", -71.2, -17.7, [[56.3, 6.62], [62.6, 9.1], [68.6, 6.66]]);
    const cloister = (axis, a0, a1, line, plan, side, from, count) => { o.ridge(axis, a0, a1, line); const f = sides(plan)[side], step = f.long / count; k.wall(WHITE, f, -f.long / 2, f.long / 2, -0.6, from, 0, Array.from({ length: count }, (_, i) => { const c = -f.long / 2 + step * (i + 0.5); return { u0: c - 1.15, u1: c + 1.15, y0: 0.4, y1: from - 0.35, deep: 0.4, arch: true, rise: 1.1, open: true, side: WHITE }; })); };
    cloister("u", -57, -13.5, [[20.2, 4.1], [23.4, 3.0]], box(-57, -13.5, 20, 23.1), 2, 2.8, 12);
    cloister("v", 20, 57, [[-56.8, 4.1], [-54, 3.0]], box(-56.8, -54.3, 23, 57), 1, 2.8, 9);
    // The low range along the church, and the sacristy side.
    o.walls([-14.2, -8, 20.5, 39], -1, 4.1, { left: Array.from({ length: 4 }, (_, i) => small(23 + i * 4.4, 1.6)) });
    o.ridge("v", 20.4, 39, [[-14.6, 4.05], [-7.2, 5.45]]);
    o.walls([-17.2, -8, 39, 54.6], -1, 7.4, { left: [42, 46.5, 51].flatMap((c) => [small(c, 1.4), small(c, 4.8)]), back: [small(-13, 4.6)] });
    for (const f of [sides(box(-17.2, -8, 39, 54.6))[0]]) o.crest(f, [[-4.6, 7.4], [4.6, 7.4], [4.6, 9.7]]);
    o.crest(sides(box(-17.2, -8, 39, 54.6))[2], [[-4.6, 7.4], [4.6, 7.4], [-4.6, 9.7]]);
    o.ridge("v", 38.6, 55, [[-17.7, 7.5], [-7.6, 10.05]]);
    o.walls([-4, 7.4, 54, 66], 0, 6.9, { front: null, right: [58, 62].map((c) => small(c, 4.6)), back: [small(-1, 4.6), small(4, 4.6)] });
    o.crest(sides(box(-4, 7.4, 54, 66))[2], [[-5.7, 6.9], [5.7, 6.9], [0, 8.9]]);
    o.ridge("v", 54, 66.4, [[-4.5, 6.95], [1.7, 9.15], [7.9, 6.95]]);
    // The second courtyard behind: three wide ranges.
    const row = (from, to, y, step = 4.6) => Array.from({ length: Math.floor((to - from) / step) }, (_, i) => small(from + step * (i + 0.5), y, { w: 1.1, h: 1.5 }));
    o.walls([-14.4, -1.4, 66.2, 113.6], 0, 7.75, { front: [small(-10.5, 5), small(-5, 5)], right: [...row(67, 113, 5.4), ...row(67, 113, 2.0)].filter((h) => h.y > 4 || h.c < 95), left: row(67, 98, 5.6) });
    o.crest(sides(box(-14.4, -1.4, 66.2, 113.6))[0], [[-6.5, 7.75], [6.5, 7.75], [0.6, 9.2]]);
    o.ridge("v", 65.8, 107, [[-15.2, 7.55], [-7.2, 9.45], [-0.9, 7.85]]);
    o.walls([-67.2, -1.4, 99.7, 113.6], -1, 7.7, { front: row(-52, -16, 5.5), back: [...row(-66, -3, 5.4)], left: row(101, 113, 5), right: null });
    o.hipped([-67.9, -0.7, 99, 114.2], 7.8, 9.45, "u", [7.2, 6.6]);
    o.walls([-67.2, -54, 74, 106], -2, 7.7, { back: null, right: row(75, 97, 5.6), left: [...row(75, 105, 5.4), ...row(75, 105, 1)] });
    o.crest(sides(box(-67.2, -54, 74, 106))[0], [[-6.6, 7.7], [6.6, 7.7], [0, 9.2]]);
    o.ridge("v", 73.5, 106, [[-67.9, 7.75], [-60.7, 9.42], [-53.4, 7.75]]);
    cloister("u", -54, -14.4, [[96.4, 4.85], [99.8, 5.55]], box(-54, -14.4, 96.8, 99.8), 0, 4.7, 9);
    cloister("v", 74, 99, [[-54, 5.4], [-50.8, 4.85]], box(-54, -51.2, 74, 97), 1, 4.7, 6);
    cloister("v", 74, 109, [[-71, 3.45], [-67.1, 4.3]], box(-70.6, -67.1, 74, 108.6), 3, 3.3, 8);
  }
}

await put("old-mission", AT, ZERO, draw, {
  name: "Old Mission Santa Barbara", building: "w389994752", replaces: ["w389994740", "w389994742"], source: "https://www.openstreetmap.org/way/389994752",
  notes: "Original geometry. The plan and the heights of the towers, domes, gables and roofs follow the USGS laser scan of 2018. Openings, columns, statues, crosses, the number of arches and all colors are estimated from openly licensed photos on Wikimedia Commons. The church front was rebuilt from 1950 to 1953 to match its earlier look. The rear ranges are simplified. See SOURCES.md.",
});
