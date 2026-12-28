// Giant Dipper, the wooden roller coaster of 1924 on the Santa Cruz Beach Boardwalk.
// Run with: node site/scripts/art/santa-cruz-giant-dipper.mjs
// The track's middle line, heights and lean come from the USGS laser scan of 2020 (santa-cruz-tracks.json). The timber frame under it is drawn by the same rules a builder follows: a pair of posts every few meters, beams between them, and braces.
import { drawing, frame, put, tracks } from "./santa-cruz-kit.mjs";

const WHITE = "paint #eceae4", RED = "paint #a81f28", DARK = "paint #7f1820", STEEL = "paint #26262a", BULB = "lamp #ffe9b8", CAR = "paint #d8441f", WOOD = "paint #6b3f27", GREY = "paint #8b9096", CREAM = "concrete #d9d2bd";
const { hypot, max, min, abs } = Math, GROUND = 5.2, GAUGE = 0.62, WIDE = 1.3, n = tracks.dipper.length;
/** The scan saw the top of the running boards. */
const line = tracks.dipper.map(([x, y, z, lean], i) => {
  const [a, b] = [tracks.dipper[(i + n - 1) % n], tracks.dipper[(i + 1) % n]], d = hypot(b[0] - a[0], b[1] - a[1]), f = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  return { x, y, z, lean, f, slope: (b[2] - a[2]) / d, at: (side, up = 0) => [x - f[1] * side, y + f[0] * side, z + lean * side + up] };
});
/** Which way the track bends, from -1 (right) to 1 (left). */
line.forEach((p, i) => { const q = line[(i + 3) % n], r = line[(i + n - 3) % n]; p.bend = max(-1, min(1, (r.f[0] * q.f[1] - r.f[1] * q.f[0]) * 3)); });
/** Whether a post at this spot would stand in the way of another part of the track. */
const blocked = (x, y, top) => line.some((p) => p.z < top - 1.2 && p.z + 2.4 > GROUND && hypot(p.x - x, p.y - y) < 2.2 && abs((p.x - x) * p.f[1] - (p.y - y) * p.f[0]) < 1.15);
/** The lowest level a frame may reach: the ground, or just over a part of the track below. */
const floorAt = (x, y, top) => line.reduce((z, p) => (p.z < top - 2 && hypot(p.x - x, p.y - y) < 1.2 ? max(z, p.z + 2.3) : z), GROUND);

function make(how) {
  const d = drawing(), near = how === "near", far = how === "far", beam = far ? 0.34 : near ? 0.13 : 0.17, thin = far ? 0.26 : near ? 0.09 : 0.13, stick = near ? d.rod : d.rod;
  // The track: red boards, black running steel, cross ties, and walkways with rails on both sides.
  const each = far ? 2 : 1;
  for (let i = 0; i < n; i += each) {
    const p = line[i], q = line[(i + each) % n];
    if (far) { const c = (r, s, u) => r.at(s, u); d.quad(RED, c(p, -1.25, 0), c(q, -1.25, 0), c(q, 1.25, 0), c(p, 1.25, 0)); d.quad(RED, c(p, 1.25, -0.45), c(q, 1.25, -0.45), c(q, -1.25, -0.45), c(p, -1.25, -0.45)); for (const s of [-1, 1]) d.quad(RED, ...(s > 0 ? [c(q, 1.25, -0.45), c(p, 1.25, -0.45), c(p, 1.25, 0), c(q, 1.25, 0)] : [c(p, -1.25, -0.45), c(q, -1.25, -0.45), c(q, -1.25, 0), c(p, -1.25, 0)])); continue; }
    for (const s of [-1, 1]) {
      stick(RED, p.at(s * GAUGE, -0.16), q.at(s * GAUGE, -0.16), 0.24, 0.28);
      stick(STEEL, p.at(s * GAUGE, 0.01), q.at(s * GAUGE, 0.01), 0.15, 0.05);
      d.sheet(DARK, p.at(s * 1.02 - 0.18, -0.2), q.at(s * 1.02 - 0.18, -0.2), q.at(s * 1.02 + 0.18, -0.2), p.at(s * 1.02 + 0.18, -0.2));
      stick(WHITE, p.at(s * WIDE, 1.02), q.at(s * WIDE, 1.02), thin);
      if (near) stick(WHITE, p.at(s * WIDE, 0.5), q.at(s * WIDE, 0.5), 0.07);
    }
    const mid = (k) => { const m = (s, u) => { const [a, b] = [p.at(s, u), q.at(s, u)]; return a.map((v, j) => v + (b[j] - v) * k); }; stick(RED, m(-1.36, -0.36), m(1.36, -0.36), 0.14, 0.2); };
    mid(0); if (near) mid(0.5);
  }
  // The frame: a pair of posts under every second point, with beams and braces from the ground up.
  const step = far ? 4 : 2, rise = far ? 3.6 : near ? 1.75 : 2.3, bents = [];
  for (let i = 0; i < n; i += step) {
    const p = line[i], tall = p.z - GROUND, sides = [];
    for (const s of [-1, 1]) {
      let out = WIDE;
      while (out < 2.4 && blocked(...p.at(s * out).slice(0, 2), p.z)) out += 0.35;
      const [x, y] = p.at(s * out), foot = out < 2.4 ? GROUND : min(p.z - 0.6, floorAt(...p.at(s * WIDE).slice(0, 2), p.z)), side = out < 2.4 ? out : WIDE, top = p.at(s * WIDE, 0)[2];
      sides.push({ s, x: p.at(s * side)[0], y: p.at(s * side)[1], foot, top, side });
      // The posts go on above the track, to hold its rail. On the outside they are taller, and carry the string of lights.
      const outer = p.bend * s < -0.12 || (abs(p.bend) <= 0.12 && s < 0 && p.z > 9), lift = outer && !far ? 2.7 : 1.05;
      if (!far) { stick(WHITE, [...p.at(s * WIDE).slice(0, 2), max(foot, p.z - 1.2)], p.at(s * WIDE, lift), beam); if (p.s === undefined && outer) p.light = p.at(s * WIDE, 2.55); }
      stick(WHITE, [sides.at(-1).x, sides.at(-1).y, foot], [sides.at(-1).x, sides.at(-1).y, top - 0.3], beam);
      // Tall frames lean on a slanting post at the outside.
      if (tall > 6 && outer) for (const [t, w] of tall > 13 ? [[1, 0.27], [0.62, 0.3]] : [[0.92, 0.26]]) { const z = GROUND + (p.z - GROUND) * t - 0.6, a = p.at(s * side), b = p.at(s * (side + (z - GROUND) * w)); if (!blocked(b[0], b[1], z) && !blocked((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z)) stick(WHITE, [a[0], a[1], z], [b[0], b[1], GROUND], beam); }
    }
    const [l, r] = sides, low = max(l.foot, r.foot), high = min(l.top, r.top) - 0.35, count = Math.floor((high - GROUND) / rise);
    for (let k = 1; k <= count; k++) {
      const z = GROUND + k * rise, m = z - rise; if (m < low - 0.05) continue;
      const a = (e, h) => [e.x, e.y, h];
      stick(WHITE, a(l, z), a(r, z), thin, beam);
      // Braces cross only where no train passes between the posts.
      if (!blocked(p.x, p.y, z + 1.3)) { stick(WHITE, a(l, m), a(r, z), thin); if (!far) stick(WHITE, a(r, m), a(l, z), thin); }
    }
    bents.push({ l, r, i, high });
  }
  bents.forEach((b, j) => {
    const c = bents[(j + 1) % bents.length];
    for (const k of ["l", "r"]) {
      const [p, q] = [b[k], c[k]]; if (hypot(p.x - q.x, p.y - q.y) > step * 1.5 + 1.6) continue;
      for (let h = 1; h < 14; h++) {
        const z = GROUND + h * rise; if (z > min(b.high, c.high) + rise * 0.4 || z < max(p.foot, q.foot)) continue;
        stick(WHITE, [p.x, p.y, z], [q.x, q.y, z], thin, beam);
        if (!far && (h + j) % 2 && z - rise >= max(p.foot, q.foot) - 0.05) stick(WHITE, [p.x, p.y, z - rise], [q.x, q.y, z], thin);
      }
    }
  });
  // Strings of bulbs from post to post, which hang a little.
  for (let i = 0; i < n; i += step) {
    const [a, b] = [line[i].light, line[(i + step) % n].light]; if (!a || !b || hypot(a[0] - b[0], a[1] - b[1]) > (far ? 14 : 5)) continue;
    // From afar the bulbs run together into one glowing line.
    if (far) { d.rod(BULB, a, b, 0.5); continue; }
    const at = (t) => a.map((v, j) => v + (b[j] - v) * t - (j === 2 ? 0.5 * t * (1 - t) : 0)); let was = a;
    for (const t of [0.25, 0.5, 0.75, 1]) { const q = at(t); d.rod(BULB, was, q, near ? 0.12 : 0.18); was = q; }
    for (const t of near ? [0.1, 0.3, 0.5, 0.7, 0.9] : [0.25, 0.75]) d.bulb(BULB, at(t), near ? 0.17 : 0.24);
  }
  // Two trains of six cars: one on the first lift, one in the station.
  const near0 = (x, y, z) => line.reduce((b, p, i) => { const e = hypot(p.x - x, p.y - y, p.z - z); return e < b[0] ? [e, i] : b; }, [99, 0])[1], F = frame(290, 247, 9.3);
  const train = (from) => { for (let k = 0; k < 6; k++) {
    const i = (from - k * 2 + n * 2) % n, p = line[i], g = [p.f[0], p.f[1], p.slope].map((v) => v / hypot(1, p.slope)), up = [-p.f[0] * p.slope, -p.f[1] * p.slope, 1].map((v) => v / hypot(1, p.slope)), at = (a, s, h) => { const [x, y, z] = p.at(s, 0.2); return [x + g[0] * a + up[0] * h, y + g[1] * a + up[1] * h, z + g[2] * a + up[2] * h]; };
    const slab = (m, a0, a1, s0, s1, h0, h1) => { const v = (a, s, h) => at(a, s, h); d.quad(m, v(a1, s0, h0), v(a1, s1, h0), v(a1, s1, h1), v(a1, s0, h1)); d.quad(m, v(a0, s1, h0), v(a0, s0, h0), v(a0, s0, h1), v(a0, s1, h1)); d.quad(m, v(a0, s0, h0), v(a1, s0, h0), v(a1, s0, h1), v(a0, s0, h1)); d.quad(m, v(a1, s1, h0), v(a0, s1, h0), v(a0, s1, h1), v(a1, s1, h1)); d.quad(m, v(a0, s0, h1), v(a1, s0, h1), v(a1, s1, h1), v(a0, s1, h1)); };
    slab(CAR, -1.28, 1.28, -0.62, 0.62, 0, 0.78);
    if (near) { slab(WOOD, -0.8, 0.8, -0.635, 0.635, 0.22, 0.6); for (const a of [-0.75, 0.35]) { slab(STEEL, a, a + 0.14, -0.55, 0.55, 0.78, 1.28); slab(STEEL, a + 0.55, a + 0.62, -0.5, 0.5, 0.78, 0.92); } }
    if (k === 0) { slab("paint #e8b23a", 1.28, 1.36, -0.5, 0.5, 0.12, 0.66); }
  } };
  if (!far) { train(near0(...F(12, -2.4), 21.5)); train(near0(...F(-44, -4.7), 5.8)); }
  // The covered part of the ride at its west end, where the track runs through the dark, and the roof of the station.
  const shed = (u0, u1, v0, v1, z0, z1, wall, roof) => { d.box(wall, F, u0, u1, v0, v1, GROUND - 0.6, z0, { cap: false }); d.gable(roof, F, u0 - 0.3, u1 + 0.3, v0 - 0.3, v1 + 0.3, z0, z1, { wall }); };
  // The wall along the street, with its picket fence that bends over at the top.
  const edge = [[-62, 6.6], [-30, 7.4], [10, 8.4], [40, 8.2]];
  if (near) for (let k = 0; k + 1 < edge.length; k++) {
    const [a, b] = [edge[k], edge[k + 1]], at = (t, o = 0) => F(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + o), long = b[0] - a[0], m = Math.round(long / 0.42);
    d.block(CREAM, [at(0), at(1), at(1, 0.3), at(0, 0.3)], GROUND - 1.5, GROUND + 0.7);
    for (let j = 0; j < m; j++) { const t = (j + 0.5) / m; d.rod(GREY, [...at(t, 0.15), GROUND + 0.7], [...at(t, 0.15), GROUND + 2.4], 0.14, 0.03); d.rod(GREY, [...at(t, 0.15), GROUND + 2.4], [...at(t, 0.5), GROUND + 2.8], 0.14, 0.03); }
    for (const z of [1.1, 2]) d.rod(GREY, [...at(0, 0.12), GROUND + z], [...at(1, 0.12), GROUND + z], 0.06);
  }
  shed(-38, -22, -7.6, -3.1, 8.9, 9.7, "paint #c8452f", "slate #8a8d90");
  // Around the west turn: low sheds, and two small towers that face the Boardwalk.
  const SHED = "paint #c9b99a", ROOF = "slate #7d8084";
  d.box(SHED, F, -99.5, -61.5, -22.4, -18.2, GROUND - 0.6, 9.9, { top: ROOF }); d.box(SHED, F, -99.5, -95.4, -18.2, -3, GROUND - 0.6, 9.9, { top: ROOF }); d.box(SHED, F, -65.6, -61.5, -18.2, -4, GROUND - 0.6, 8.9, { top: ROOF });
  for (const [u, v] of [[-91.7, -21.4], [-78.8, -22.4]]) { d.box(SHED, F, u - 2.4, u + 2.4, v - 2.4, v + 2.4, GROUND - 0.6, 11.4, { cap: false }); d.gable(ROOF, F, u - 2.8, u + 2.8, v - 2.8, v + 2.8, 11.4, 14.2, { hip: 2.75 }); }
  if (near) for (let u = -97; u < -64; u += 3.2) if (abs(u + 91.7) > 2.8 && abs(u + 78.8) > 2.8) d.box("paint #8c2f39", F, u - 1.1, u + 1.1, -22.5, -22.35, GROUND, 8.2);
  // Two flags stand on the highest point.
  const top = line.reduce((a, b) => (b.z > a.z ? b : a));
  if (!far) for (const [s, m] of [[-1, "paint #b3262d"], [1, "paint #f2f0ea"]]) { const [x, y, z] = top.at(s * WIDE); d.pole(WHITE, [x, y, z], [x, y, z + 6.4], 0.05, 0.03, 6); d.sheet(m, [x, y, z + 5.2], [x + 1.6, y + 0.5, z + 5.1], [x + 1.6, y + 0.5, z + 6.2], [x, y, z + 6.3]); }
  return d;
}

await put("giant-dipper", {
  name: "Giant Dipper", building: "w34300977", script: "santa-cruz-giant-dipper", spot: [290, 247], replaces: ["w566020675"], open: true, make,
  notes: "The track's line, heights and lean are read from the USGS laser scan of 2020. The posts, beams and braces follow openly licensed photos, but their exact number and spacing are estimated.",
});
