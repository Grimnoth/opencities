// The Parliament House in Stockholm, drawn in code: the granite building of 1905, the old National Bank behind it, and the two arches over the street between them.
// The plan is from OpenStreetMap. Heights, windows and colors are estimated from the openly licensed photos listed in SOURCES.md in Stockholm's folder.
// The hall of 1983 on top of the old bank is only a plain round shape, because its architects' rights may still apply.
// Run with: node site/scripts/art/stockholm-riksdag.mjs. Run it after npm run new.
import { figure, fluted, inset, kit, more, plan, spread } from "./stockholm-kit.mjs";

const { PI, cos, sin } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-riksdag.mjs";
const STONE = "stone #b9a093", PALE = "stone #c9b4a6", WALL = "stone #a5806c", RUST = "ashlar #a48c80", FOOT = "ashlar #a9a49c", ROOF = "copper #7d9a88", DARK = "metal #453b36", HOLE = "paint #2b2623", BASE = -8;
const k = kit({ o: [-158.75, 179.25], u: [-0.4724, 0.8814], trim: PALE, pane: "glass #34444c", bars: "paint #2c4a48" }), { s, P, front, latLon } = k, x = more(k), g = plan(k);

// ---------------------------------------------------------------- the main building: rough stone below, tall pillars above, and a railing on top
const FLOOR = 8.6, ORDER = 9.5, CAP = 23.2, EAVE = 26.2, TOP = 28.4;
/** A shield with a crown, held up by two scrolls. */
const crest = (f, t, z, q, out) => {
  const at = (list) => list.map(([a, b]) => [t + a * q, z + b * q]), plate = (list, o0, o1) => { const c = at(list); f.fan(PALE, c, o1); f.fan(PALE, c, o0); f.band(PALE, [...c, c[0]], 0.12 * q, o0, o1 + 0.1); };
  f.box(PALE, t, 3.6 * q, z, z + 0.5 * q, out - 0.9, out + 0.4);
  plate([[0, 0.45], [0.55, 0.75], [0.95, 1.3], [1.05, 2.1], [0.95, 2.75], [0.4, 2.65], [0, 2.8], [-0.4, 2.65], [-0.95, 2.75], [-1.05, 2.1], [-0.95, 1.3], [-0.55, 0.75]], out - 0.55, out + 0.05);
  for (const j of [-1, 1]) plate([[1, 0.5], [1.8, 0.5], [1.75, 0.95], [1.4, 1.15], [1.35, 1.7], [1.05, 2.1]].map(([a, b]) => [a * j, b]), out - 0.45, out - 0.1);
  f.lathe(PALE, t, out - 0.25, [[z + 2.75 * q, 0.6 * q], [z + 3 * q, 0.62 * q], [z + 3.05 * q, 0.5 * q], [z + 3.35 * q, 0.75 * q], [z + 3.65 * q, 0.6 * q], [z + 3.85 * q, 0.2 * q], [z + 3.95 * q, 0.16 * q], [z + 4.2 * q, 0.05 * q]], 12);
};
const low = (f, t0 = 0, t1 = f.long, out = 0) => {
  f.slab(RUST, t0 - out - 0.29, t1 + out + 0.29, 1.2, FLOOR, 0, out + 0.3); f.slab(FOOT, t0 - 0.2, t1 + 0.2, BASE, 1.2, 0, out + 0.6);
  for (let z = 2.1; z < FLOOR - 0.6; z += 1.05) f.slab(RUST, t0, t1, z, z + 0.72, out + 0.3, out + 0.45);
  f.slab(PALE, t0 - 0.3, t1 + 0.3, FLOOR, FLOOR + 0.35, 0, out + 0.75); f.slab(PALE, t0 - 0.2, t1 + 0.2, FLOOR + 0.35, ORDER, 0, out + 0.5);
};
const high = (f, posts, t0 = 0, t1 = f.long, out = 0) => {
  f.slab(PALE, t0 - 0.2, t1 + 0.2, CAP, CAP + 0.8, 0, out + 0.6); f.slab(STONE, t0 - 0.2, t1 + 0.2, CAP + 0.8, CAP + 2.1, 0, out + 0.45); f.slab(PALE, t0 - 0.9, t1 + 0.9, CAP + 2.1, CAP + 2.5, 0, out + 1.2); f.slab(PALE, t0 - 1.2, t1 + 1.2, CAP + 2.5, EAVE, 0, out + 1.6);
  for (let t = t0 + 0.4; t < t1; t += 1.3) f.box(PALE, t, 0.45, CAP + 1.75, CAP + 2.1, out + 0.4, out + 1);
  f.railing(t0 - 0.2, t1 + 0.2, EAVE, TOP - EAVE, posts, { out: out + 0.1, m: PALE });
};
/** A flat pillar with its foot and its leafy top. */
const pillar = (f, t, out = 0, w = 1.35) => { f.slab(PALE, t - w * 0.62, t + w * 0.62, ORDER, ORDER + 0.9, out, out + 0.62); f.slab(PALE, t - w / 2, t + w / 2, ORDER + 0.9, CAP - 1.5, out, out + 0.45); f.slab(PALE, t - w * 0.56, t + w * 0.56, CAP - 1.5, CAP - 0.35, out, out + 0.62); f.slab(PALE, t - w * 0.68, t + w * 0.68, CAP - 0.35, CAP, out, out + 0.75); };
/** One bay above the rough stone: a window under a gable or a bow, a garland, and a window over it. */
const bay = (f, t, top, out = 0) => { f.window(t, 11, 14.2, { w: 1.7, out, top }); f.slab(PALE, t - 1.1, t + 1.1, 17.1, 17.4, out, out + 0.2); for (const j of [-0.7, 0, 0.7]) x.disc(f, PALE, t + j, j ? 16.9 : 16.65, 0.34, out + 0.16, 8); f.window(t, 18.4, 21.4, { w: 1.6, out, top: null }); };
const under = (f, t, out = 0) => { f.window(t, 4.1, 6.9, { w: 1.6, out: out + 0.45, top: null }); f.small(t, 0, 0.8, 1.3, out + 0.55); f.slab(PALE, t - 0.35, t + 0.35, 6.9, 8.1, out + 0.4, out + 0.8); };

const ring = [[-51.6, 0], [51.5, 0], [51.6, 51.6], [40.6, 51.7], [40.6, 57.6], [-41.6, 58.1], [-41.6, 52], [-51.8, 51.9]];
g.sides(ring, (f, i) => {
  const L = f.long; f.panel(WALL, 0, L, ORDER, CAP);
  if (i === 0) {
    // The front on Riksplan: two corner pavilions, two rows of seven bays behind columns, and the middle, drawn below.
    const wing = [[12.5, 41.2], [62, 90.7]], ends = [[0, 12.3], [L - 12.3, L]]; low(f); high(f, [6, 18, 27, 36, 67, 76, 85, L - 6]);
    for (const [t0, t1] of ends) { f.slab(WALL, t0, t1, ORDER, CAP, 0, 0.5); low(f, t0, t1, 0.5); for (const t of [t0 + 0.9, t0 + 3.2, t1 - 3.2, t1 - 0.9]) pillar(f, t, 0.5); const m = (t0 + t1) / 2; bay(f, m, "bow", 0.5); under(f, m, 0.5); crest(f, m, TOP - 0.6, 1.05, 0.6); }
    for (const [t0, t1] of wing) { const list = spread(7, t0, t1); for (const t of list) { f.window(t, 11, 14.2, { w: 1.6, top: null }); f.slab(PALE, t - 1.1, t + 1.1, 16.7, 17, 0, 0.2); for (const j of [-0.6, 0.6]) x.disc(f, PALE, t + j, 16.4, 0.36, 0.16, 8); f.window(t, 18.2, 21.2, { w: 1.5, top: null }); under(f, t); } for (let j = 0; j <= 7; j++) fluted(f, t0 + ((t1 - t0) * j) / 7, 0.35, 0.62, ORDER, CAP, PALE); }
  } else if (i === 1 || i === 7) {
    const n = 11, list = spread(n, 1.4, L - 1.4); low(f); high(f, spread(5, 4, L - 4)); list.forEach((t, j) => { bay(f, t, j % 2 ? "bow" : "gable"); under(f, t); }); for (let j = 0; j <= n; j++) pillar(f, 1.4 + ((L - 2.8) * j) / n, 0, 1.15);
  } else if (i === 4) {
    // The front on the street: arched windows in the rough stone.
    const n = 17, list = spread(n, 1.2, L - 1.2); low(f); high(f, spread(8, 4, L - 4)); list.forEach((t) => { f.arch(PALE, t, 2.9, 1.6, 6.9, 0.5); f.arch("glass #34444c", t, 2.1, 1.9, 6.4, 0.54); f.panel("metal #26292a", t - 0.05, t + 0.05, 1.9, 6.3, 0.58); for (const z of [2.8, 3.7, 4.6]) f.panel("metal #26292a", t - 1.05, t + 1.05, z - 0.04, z + 0.04, 0.58); f.window(t, 10.8, 13.8, { w: 1.5, top: null }); f.window(t, 17.6, 20.4, { w: 1.5, top: null }); }); for (let j = 0; j <= n; j += 2) pillar(f, 1.2 + ((L - 2.4) * j) / n, 0, 1);
  } else { low(f); high(f, []); const n = L > 8 ? 2 : 1; for (const t of spread(n, 1, L - 1)) { bay(f, t, null); under(f, t); } }
});
// Low copper roofs round two glazed yards.
const yards = [[[-39.8, 16], [-10.8, 16], [-10.8, 44.2], [-39.8, 44.2]], [[11, 17], [40.2, 17], [40.2, 44], [11, 44]]];
g.roof(ROOF, ring, [[EAVE, 0.9], [EAVE + 0.2, 1], [EAVE + 1.3, 5]], { holes: yards });
for (const y of yards) { const [[u0, v0], , [u1, v1]] = y; s.skin(ROOF, [EAVE - 2, EAVE + 1.8].map((z) => y.map((p) => P(...p, z))), { cap: false }); x.tiers("glass #8fa6ad", [u0, u1, v0, v1], [[EAVE + 1.8, 0], [EAVE + 3.4, 9]]); for (let t = u0 + 2; t < u1; t += 2.4) s.bar(PALE, P(t, v0, EAVE + 1.86), P(t, v1, EAVE + 1.86), 0.12); }

// The middle of the front: a great arch, the arms of Sweden, and Mother Svea on top.
{
  const u0 = -10.6, u1 = 10.6, v0 = -2.3, ATTIC = 33.2, f = front([u0, v0], [u1, v0]), m = f.long / 2;
  for (const q of [f, front([u1, v0], [u1, 0]), front([u0, 0], [u0, v0])]) { q.panel(STONE, 0, q.long, ORDER, CAP); low(q); high(q, []); }
  for (const t of [1, 6.2, f.long - 6.2, f.long - 1]) pillar(f, t, 0, 1.5);
  for (const t of [3.6, f.long - 3.6]) { f.window(t, 11, 13.8, { w: 1.4, top: null, arch: true }); x.disc(f, PALE, t, 16.2, 0.95, 0.14); x.disc(f, STONE, t, 16.2, 0.6, 0.2); f.window(t, 18.2, 20.8, { w: 1.3, top: null, arch: true }); under(f, t); }
  // The deep doorway: rings of stone round a half-round window, and the green bronze doors.
  f.slab(PALE, m - 4.3, m + 4.3, 1.2, ORDER + 0.2, 0.4, 0.95); f.arch(PALE, m, 8.6, ORDER - 0.6, 15.8, 0.98, 18); f.arch(STONE, m, 7.2, ORDER - 0.6, 15.1, 1.02, 18); f.arch(PALE, m, 6, ORDER - 0.6, 14.5, 1.06, 18); f.arch("copper #3b5a4f", m, 4.4, ORDER, 13.2, 1.1, 14);
  f.slab(PALE, m - 3, m + 3, 1.2, 8.7, 0.95, 1.25); f.slab(HOLE, m - 1.7, m + 1.7, 0.9, 7.2, 1.25, 1.28); f.panel("copper #2f7f6d", m - 1.5, m + 1.5, 0.9, 7, 1.32); for (const j of [-0.75, 0, 0.75]) f.panel("copper #1f5a4d", m + j - 0.06, m + j + 0.06, 0.9, 7, 1.35); for (const z of [2.4, 4, 5.6]) f.panel("copper #1f5a4d", m - 1.5, m + 1.5, z - 0.07, z + 0.07, 1.35);
  for (const j of [-2.4, 2.4]) f.lathe(PALE, m + j, 1.45, [[1.2, 0.5], [1.6, 0.42], [7.4, 0.36], [7.7, 0.55], [8, 0.55]], 10);
  // The arms, with a crown and a figure on each side.
  f.lathe(PALE, m, 0.55, [[15.7, 0.3], [16.6, 1.4], [18.4, 1.75], [19.6, 1.5], [20, 0.8], [20.4, 1.3], [21.3, 1.4], [22.2, 0.7], [22.8, 0.15]], 12); for (const j of [-2.6, 2.6]) { figure(f, m + j, 0.55, 15.6, 3.6, PALE); f.lathe(PALE, m + j * 1.15, 0.4, [[18.8, 0.9], [20.2, 0.9], [21.4, 0.3]], 8); }
  // The upper block, with its gilded words, reliefs and figures.
  const body = [u0 + 0.3, u1 - 0.3, v0 + 0.6, 57.5]; for (const [n, q] of Object.entries(x.box4(...body))) { q.panel(STONE, 0, q.long, EAVE, ATTIC); q.slab(PALE, -0.3, q.long + 0.3, EAVE, EAVE + 0.8, 0, 0.35); q.slab(PALE, -0.7, q.long + 0.7, ATTIC - 0.7, ATTIC, 0, 0.8); q.railing(0, q.long, ATTIC, 1.7, n === "S" || n === "N" ? [q.long / 2 - 3.4, q.long / 2 + 3.4] : spread(5, 4, q.long - 4), { out: 0.1, m: PALE }); }
  x.tiers(ROOF, body, [[ATTIC + 0.1, 0.5], [ATTIC + 1, 6]]); const q = front([body[0], body[2]], [body[1], body[2]]), c = q.long / 2;
  q.slab(PALE, c - 4.6, c + 4.6, EAVE + 1.6, ATTIC - 1.3, 0, 0.25); for (const [z, w] of [[31.1, 2], [30.1, 3.6], [29.1, 2.4]]) for (let t = -w; t < w; t += 0.55) q.panel("gold #c79b45", c + t, c + t + 0.36, z - 0.28, z + 0.28, 0.3);
  for (const t of [1.2, 4.2, q.long - 4.2, q.long - 1.2]) figure(q, t, 0.75, EAVE + 0.8, 3.3, PALE); for (const t of [2.7, q.long - 2.7]) q.slab(PALE, t - 0.9, t + 0.9, EAVE + 2.4, ATTIC - 1.6, 0, 0.3);
  for (const t of [0.6, c - 4.2, c + 4.2, q.long - 0.6]) q.lathe(PALE, t, 0.1, [[ATTIC + 1.7, 0.5], [ATTIC + 2, 0.3], [ATTIC + 2.5, 0.6], [ATTIC + 3, 0.4], [ATTIC + 3.4, 0.08]], 8);
  q.box(PALE, c, 5.6, ATTIC, ATTIC + 1.9, -1.4, 0.8); q.box(PALE, c, 2, ATTIC + 1.9, ATTIC + 2.9, -1.2, 0.5); figure(q, c, -0.3, ATTIC + 2.6, 4, PALE); s.bar(PALE, q.at(c + 0.95, ATTIC + 2.4, 0), q.at(c + 1.15, ATTIC + 6.8, 0), 0.12); for (const j of [-1.9, 1.9]) figure(q, c + j, -0.1, ATTIC + 1.7, 2.5, PALE);
  // The stairs, and a lamp on each side of them.
  for (let i = 0; i < 6; i++) f.slab(FOOT, m - 6 - i * 0.45, m + 6 + i * 0.45, BASE, 1.1 - i * 0.18, 0, 2.2 + i * 0.45);
  for (const j of [-7.6, 7.6]) { f.box(FOOT, m + j, 1.8, BASE, 2.6, 1.6, 3.4); f.lathe("copper #2f7f6d", m + j, 2.5, [[2.6, 0.45], [3, 0.2], [5.4, 0.15], [5.6, 0.3]], 8); for (const [a, b] of [[-0.6, 5.6], [0.6, 5.6], [0, 6.4]]) f.lathe("lamp #fff0cf", m + j + a, 2.5, [[b, 0.1], [b + 0.3, 0.34], [b + 0.6, 0.3], [b + 0.75, 0.05]], 8); }
}

// ---------------------------------------------------------------- the old National Bank: a straight front on the street and a round one toward the water
{
  const C = [1, 76], R = 40.2, FLAT = 74.5, WEST = -5.6, LOW = 13.4, n = 28, at = (a, r) => [C[0] + r * cos(a), C[1] + r * sin(a)], a0 = 0.17, a1 = PI - 0.2, step = (a1 - a0) / n;
  const wall = (f, z0) => { const L = f.long; f.panel(RUST, 0, L, z0 + 3, LOW - 1.4); f.slab(FOOT, 0, L, BASE, z0 + 3, 0, 0.35); for (let z = z0 + 3.5; z < 6; z += 1.15) f.slab(RUST, 0, L, z, z + 0.75, 0, 0.16); f.slab(PALE, 0, L, 5.9, 6.3, 0, 0.45); f.slab(PALE, 0, L, LOW - 1.4, LOW - 0.6, 0, 0.45); f.slab(PALE, 0, L, LOW - 0.6, LOW, 0, 1); };
  for (let i = 0; i < n; i++) {
    const f = front(at(a0 + i * step, R), at(a0 + (i + 1) * step, R)), t = f.long / 2; wall(f, WEST); f.railing(0, f.long, LOW, 1.4, [], { out: 0.3, m: PALE });
    f.arch(PALE, t, 2.1, -1.9, 2.4, 0.2); f.arch("glass #34444c", t, 1.45, -1.7, 2, 0.25); f.panel("metal #26292a", t - 0.05, t + 0.05, -1.7, 1.9, 0.29); f.small(t, WEST + 0.9, WEST + 2.1, 1.1, 0.3); f.window(t, 7.6, 10, { w: 1.2, top: null }); f.lathe(PALE, 0, 0.3, [[6.3, 0.55], [6.8, 0.45], [LOW - 2, 0.4], [LOW - 1.7, 0.62], [LOW - 1.4, 0.62]], 8);
  }
  // The middle, with a bowed gable round a clock-like window.
  const f = front(at(PI / 2 - 0.27, R + 1.3), at(PI / 2 + 0.27, R + 1.3)), L = f.long, m = L / 2; for (const q of [f, front(at(PI / 2 - 0.27, R - 3), at(PI / 2 - 0.27, R + 1.3)), front(at(PI / 2 + 0.27, R + 1.3), at(PI / 2 + 0.27, R - 3))]) { wall(q, WEST); q.panel(STONE, 0, q.long, LOW, 19.4); q.slab(PALE, -0.4, q.long + 0.4, 19.4, 20.2, 0, 0.6); }
  for (const t of spread(3, 3.5, L - 3.5)) { f.arch(PALE, t, 2.7, -2.2, 3.4, 0.2); f.arch("glass #34444c", t, 1.9, -1.9, 2.9, 0.25); f.window(t, 7.6, 10.4, { w: 1.5, top: null }); f.small(t, WEST + 0.9, WEST + 2.1, 1.3, 0.3); } for (const t of [1.4, L - 1.4]) f.slab(RUST, t - 1.2, t + 1.2, WEST + 3, LOW - 1.4, 0, 0.5);
  const bowed = Array.from({ length: 17 }, (_, i) => [m + 8.2 * cos((i / 16) * PI), LOW + 0.2 + 5 * sin((i / 16) * PI)]); f.fan(PALE, bowed, 0.12); f.band(PALE, bowed, 0.4, 0, 0.7); x.disc(f, STONE, m, 15.6, 1.7, 0.2); x.disc(f, "glass #34444c", m, 15.6, 1.1, 0.26); for (const j of [-2.4, 2.4]) f.lathe(STONE, m + j, 0.3, [[14, 0.7], [15.6, 0.8], [16.8, 0.2]], 8);
  for (const t of [0.8, L - 0.8]) figure(f, t, -0.3, 20.2, 2.3, PALE); x.tiers; const lid = [at(PI / 2 - 0.27, R - 3), at(PI / 2 - 0.27, R + 1.3), at(PI / 2 + 0.27, R + 1.3), at(PI / 2 + 0.27, R - 3)]; g.top(DARK, lid, 20.15);
  // The straight front on the street, with its slanting ends.
  const line = [[-38.7, 84.4], [-24.4, FLAT], [23.6, FLAT], [40.6, 83]]; for (let i = 0; i < 3; i++) {
    const q = front(line[i], line[i + 1]), Q = q.long, c = i === 1 ? 13 : 4; wall(q, -3.4); q.railing(0, Q, LOW, 1.4, [], { out: 0.3, m: PALE });
    for (const t of spread(c, 1, Q - 1)) { q.arch(PALE, t, 2.7, 0.2, 5, 0.2); q.arch("glass #34444c", t, 1.9, 0.5, 4.5, 0.25); for (const z of [1.3, 2.1, 2.9]) q.panel("metal #26292a", t - 0.95, t + 0.95, z - 0.04, z + 0.04, 0.29); q.small(t, -2.6, -1.4, 1.3, 0.3); q.window(t, 7.6, 10.4, { w: 1.5, top: null }); }
    if (i === 1) { const w = Q / 2; q.slab(PALE, w - 5, w + 5, LOW, LOW + 2.6, 0, 0.5); x.gable(q, PALE, w - 5, w + 5, LOW + 2.6, LOW + 4.8, 0, 0.6); crest(q, w, LOW + 4, 0.8, 0.4); }
  }
  const low2 = [...line, ...Array.from({ length: n + 1 }, (_, i) => at(a0 + i * step, R))]; g.top(DARK, low2.filter((p, i) => !i || Math.hypot(p[0] - low2[i - 1][0], p[1] - low2[i - 1][1]) > 0.5), LOW + 0.05);
  // The hall of 1983: only a plain round body of glass under a low dark roof.
  const body = [[-33.5, 83.6], [-23.5, 77.4], [23, 77.4], [35.5, 83.6], ...Array.from({ length: 23 }, (_, i) => at(0.24 + ((PI - 0.5) * i) / 22, R - 4.4))], q = (d, z) => inset(body, d).map((p) => P(...p, z));
  s.skin(DARK, [q(0.6, LOW), q(0.6, LOW + 1.4)], { cap: false }); s.skin("glass #5d7480", [q(0.7, LOW + 1.4), q(0.7, 20.4)], { cap: false }); s.skin(DARK, [q(-0.5, 20.4), q(-0.5, 21.2), q(6, 23.6)], { cap: false }); g.top(DARK, inset(body, 6), 23.6); g.top(DARK, inset(body, -0.5), 20.4);
}

// ---------------------------------------------------------------- the two arches over the street
const gates = [];
for (const [u0, u1] of [[-41.4, -35.2], [34, 40.6]]) {
  const Z = -4, T = 11.4, list = [{ t: 2.1, w: 2.5, h: 2.9 }, { t: 8.3, w: 6.6, h: 7 }, { t: 14.5, w: 2.5, h: 2.9 }], v0 = 58, v1 = 74.6, mirror = list.map((a) => ({ ...a, t: v1 - v0 - a.t })).reverse();
  for (const [f, l, deep] of [[front([u0, v1], [u0, v0]), mirror, u1 - u0], [front([u1, v0], [u1, v1]), list, 0]]) {
    const L = f.long; f.arcade(RUST, 0, L, BASE, T - 1.6, 0, l, deep); f.slab(PALE, 0, L, T - 1.6, T - 0.7, 0, 0.4); f.slab(PALE, 0, L, T - 0.7, T, 0, 0.9); f.railing(0, L, T, 1.5, [4.4, L - 4.4], { out: 0.1, m: PALE });
    for (const t of [0.5, 4.3, L - 4.3, L - 0.5]) { f.lathe(FOOT, t, 0.35, [[BASE, 0.95], [Z + 2, 0.95]], 8); for (let z = Z + 2; z < T - 2.6; z += 1) f.lathe(RUST, t, 0.35, [[z, 0.72], [z + 0.1, 0.85], [z + 0.75, 0.85], [z + 0.85, 0.72], [z + 1, 0.72]], 10); f.lathe(PALE, t, 0.35, [[T - 2.6, 0.7], [T - 2, 1], [T - 1.6, 1]], 10); }
    for (const t of [2.4, L - 2.4]) { x.disc(f, PALE, t, 6, 1.05, 0.12); x.disc(f, STONE, t, 6, 0.65, 0.18); } f.slab(PALE, L / 2 - 0.5, L / 2 + 0.5, 6.6, 9, 0, 0.6); crest(f, L / 2, T + 0.2, 1.05, 0.3); for (const t of [4.3, L - 4.3]) f.lathe(PALE, t, 0.1, [[T + 1.5, 0.45], [T + 1.8, 0.3], [T + 2.1, 0.7], [T + 2.7, 0.7], [T + 3, 0.1]], 10);
  }
  g.top(FOOT, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], T); const v = v0 + 8.3; gates.push({ width: 6, height: 9, ends: [latLon(u0 - 1.6, v), latLon(u1 + 1.6, v)] });
}
await k.save({ id: "parliament-house", name: "Parliament House", building: "r34395", gates, source: SELF, credit: "OpenCities, the Parliament House in Stockholm drawn in code", notes: "Drawn in code. The plan is from OpenStreetMap. Heights, windows, statues and colors are estimated from openly licensed photos, listed in SOURCES.md. The arms, reliefs and figures are simple shapes. The hall of 1983 on the roof of the old National Bank is only a plain round body. Architect: Aron Johansson, 1905." });
