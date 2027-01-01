// The churches of Södermalm in Stockholm, drawn in code: Katarina, Mary Magdalene, Sofia, Högalid, All Saints, Saint Eric's Cathedral, Ersta and Andreas.
// Plans are from OpenStreetMap. Heights, windows and colors are estimated from the openly licensed photos listed in SOURCES.md in Stockholm's folder.
// Högalid and the new part of the cathedral are recent designs, so they are drawn as plain shapes only.
// Run with: node site/scripts/art/stockholm-soder-churches.mjs. Run it after npm run new. Add names from DRAW to draw only some.
import { bow, kit, more, spread } from "./stockholm-kit.mjs";

const { PI, cos, sin, hypot } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-soder-churches.mjs";
const GOLD = "gold #c79b45", DARK = "paint #26292b", BASE = -3.5, CREDIT = "Landmark drawings for OpenCities, by jgerell";
const at = (deg) => [cos((deg * PI) / 180), sin((deg * PI) / 180)];
/** Tools for churches: walls with round windows and cornices, spires and gabled wings. */
function church(o, deg, { wall, trim, foot, roof, pane = "glass #2d353a", bars = DARK }) {
  const k = kit({ o, u: at(deg), trim, pane, bars }), { s, P, front } = k, x = more(k);
  const c = {
    ...k, x, front,
    /** A tall window with a round or pointed top and a few bars. */
    light(f, t, w, z0, z1, { out = 0, edge = 0.35, tip = 0 } = {}) {
      const line = (g, a, b) => (tip ? [[t - g / 2, a], [t + g / 2, a], [t + g / 2, b - g * tip], [t + g * 0.3, b - g * tip * 0.42], [t, b], [t - g * 0.3, b - g * tip * 0.42], [t - g / 2, b - g * tip]] : [[t - g / 2, a], [t + g / 2, a], ...bow(t, g, b, 8)]);
      if (edge) f.fan(trim, line(w + edge * 2, z0 - edge, z1 + edge), out + 0.06); f.fan(pane, line(w, z0, z1), out + 0.12);
      if (w > 1) f.panel(bars, t - 0.05, t + 0.05, z0, z1 - 0.1, out + 0.16); const n = Math.floor((z1 - w / 2 - z0) / 1.5); for (let i = 1; i <= n; i++) f.panel(bars, t - w / 2, t + w / 2, z0 + ((z1 - w / 2 - z0) * i) / (n + 0.001) - 0.04, z0 + ((z1 - w / 2 - z0) * i) / (n + 0.001) + 0.04, out + 0.15);
    },
    cornice(f, z, tall = 0.8, o1 = 0.6, t0 = -o1, t1 = f.long + o1) { f.slab(trim, t0, t1, z - tall, z - tall * 0.4, 0, o1 * 0.5); f.slab(trim, t0, t1, z - tall * 0.4, z, 0, o1); },
    /** A plain stretch of wall with a foot, a cornice and strips at both ends. */
    wall(f, z, { m = wall, corner = 1.1, low = BASE, plinth = 1.2 } = {}) { f.panel(m, 0, f.long, low === BASE ? plinth : low, z); if (low === BASE) f.slab(foot, 0, f.long, BASE, plinth, 0, 0.2); if (corner) for (const t of [corner / 2, f.long - corner / 2]) f.slab(trim, t - corner / 2, t + corner / 2, low === BASE ? plinth : low, z - 0.5, 0, 0.18); c.cornice(f, z); },
    rose(f, t, z, r, out = 0, n = 6) { x.disc(f, trim, t, z, r * 1.22, out + 0.06, 18); x.disc(f, pane, t, z, r, out + 0.12, 18); for (let i = 0; i < n; i++) { const g = (i / n) * PI; s.bar(bars, f.at(t - r * cos(g), z - r * sin(g), out + 0.16), f.at(t + r * cos(g), z + r * sin(g), out + 0.16), 0.12, 0.05); } },
    door(f, t, w, z, { m = "paint #4a3626", tip = 0, out = 0 } = {}) { c.light(f, t, w + 1.2, 0, z + 0.6, { out, edge: 0.3, tip }); f.panel(m, t - w / 2, t + w / 2, 0, z - w * 0.4, out + 0.2); f.panel(DARK, t - 0.04, t + 0.04, 0, z - w * 0.4, out + 0.23); },
    pitched(u0, u1, v0, v1, z0, z1, along = "u", h0 = 0, h1 = 0, gable = wall) {
      if (along === "u") return x.ridge(roof, u0, u1, v0, v1, z0, z1, h0, h1, gable);
      const u = (u0 + u1) / 2, a = P(u, v0 + h0, z1), b = P(u, v1 - h1, z1), [p, q, r, t] = x.rect(u0, u1, v0, v1, z0);
      s.quad(roof, q, r, b, a); s.quad(roof, t, p, a, b); s.tri(h0 ? roof : gable, p, q, a); s.tri(h1 ? roof : gable, r, t, b);
    },
    spire(m, u, v, list, n = 8, top = 2) { x.turned(m, u, v, list, n); const z = list.at(-1)[0]; x.turned(GOLD, u, v, [[z - 0.1, 0.12], [z + 0.25, 0.38], [z + 0.6, 0.12]], 6); if (top) x.cross(GOLD, u, v, z + 0.5, top, 0.13); },
  };
  return c;
}
const ring8 = (u, v, r, turn = 0.5, n = 8) => Array.from({ length: n }, (_, i) => [u + r * cos(((i + turn) / n) * 2 * PI), v + r * sin(((i + turn) / n) * 2 * PI)]);

// ---------------------------------------------------------------- Katarina kyrka: a yellow cross with a tall dome
async function katarina() {
  const Y = "paint #dfae58", W = "stone #dcd8cd", R = "metal #45433f", D = "copper #5a463b", c = church([371, -1017.3], 15, { wall: Y, trim: W, foot: "ashlar #a09a90", roof: R }), { s, P, x, front } = c, A = 10.5, L = 24.8, EAVE = 14;
  const wing = (turn) => { const q = ([a, b]) => { for (let i = 0; i < turn; i++) [a, b] = [-b, a]; return [a, b]; }, f3 = [front(q([A, -A]), q([L, -A])), front(q([L, -A]), q([L, A])), front(q([L, A]), q([A, A]))];
    f3.forEach((f, i) => {
      c.wall(f, EAVE, { corner: 1.6 });
      if (i !== 1) { for (const t of [f.long / 2]) c.light(f, t, 2.9, 3.6, 10.6, { edge: 0.5 }); return; }
      const m = f.long / 2; for (const t of [4.4, f.long - 4.4]) { c.light(f, t, 2.8, 3.4, 10.4, { edge: 0.5 }); } for (const t of [m - 3.6, m + 3.6]) f.slab(W, t - 0.7, t + 0.7, 1.2, EAVE - 0.6, 0, 0.4);
      c.door(f, m, 2.4, 5.4, { m: "paint #2f4a3a" }); x.disc(f, W, m, 9.6, 1.5, 0.1, 16); x.disc(f, "glass #2d353a", m, 9.6, 1.1, 0.16, 16);
      // The pediment, with an oval window
      x.gable(f, W, -0.6, f.long + 0.6, EAVE, EAVE + 5.4, -0.4, 0.5); x.gable(f, Y, 2, f.long - 2, EAVE + 0.5, EAVE + 4.5, 0.4, 0.55); x.disc(f, W, m, EAVE + 2, 1.15, 0.6, 14); x.disc(f, "glass #2d353a", m, EAVE + 2, 0.8, 0.66, 14);
    });
    // The roof starts low at the gable and climbs toward the tower.
    const p = (u, v, z) => P(...q([u, v]), z), e = A + 0.7; s.quad(R, p(8.4, -e, EAVE), p(L - 0.2, -e, EAVE), p(L - 0.2, 0, EAVE + 5.5), p(8.4, 0, 22)); s.quad(R, p(L - 0.2, e, EAVE), p(8.4, e, EAVE), p(8.4, 0, 22), p(L - 0.2, 0, EAVE + 5.5));
    // The bay between two wings, with its small dome
    const b = [q([A - 0.5, A + 3]), q([A + 3, A - 0.5])], v = q([A + 3, A + 3]); for (const f of [front(b[1], v), front(v, b[0])]) { c.wall(f, 12.6, { corner: 0.6 }); f.window(f.long / 2, 6.6, 8.6, { w: 1, top: null }); f.window(f.long / 2, 2.6, 4.6, { w: 1, top: null }); }
    const mid = q([A + 1, A + 1]); x.turned(W, ...mid, [[12.6, 3.2], [13.6, 3], [13.6, 2], [16.4, 2], [16.6, 2.4], [16.9, 2.4]], 8); x.turned(R, ...mid, [[16.9, 2.2], [17.7, 2], [18.6, 1.2], [19, 0.4], [19.8, 0.25], [20.2, 0.05]], 8);
  };
  for (let i = 0; i < 4; i++) wing(i);
  // The square under the dome, with a turret on each corner
  const B = 8.6; for (const f of Object.values(x.box4(-B, B, -B, B))) { c.wall(f, 28, { low: 14, corner: 1.5 }); f.slab(W, 0, f.long, 23.2, 23.8, 0, 0.35); f.fan(W, bow(f.long / 2, 8.4, 27.6, 10), 0.08); f.fan(Y, bow(f.long / 2, 7.2, 27, 10), 0.12); }
  x.tiers(R, [-B, B, -B, B], [[28, -0.5], [28.7, 1]]);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = i * (B - 0.6), v = j * (B - 0.6); x.turned(Y, u, v, [[22, 1.9], [28.6, 1.9]]); x.turned(W, u, v, [[28.3, 2.4], [29, 2.4], [29, 1.6], [32.4, 1.6], [32.4, 2.1], [33, 2.1]]); for (const p of ring8(u, v, 1.66, 0)) x.turned("glass #2d353a", ...p, [[29.7, 0.3], [31.8, 0.3]], 4); c.spire(D, u, v, [[33, 1.9], [33.8, 1.5], [34.4, 0.8], [36.8, 0.45], [38, 0.1]], 8, 0); }
  // The drum with its eight sides, tall windows and clocks
  const drum = ring8(0, 0, 8.7); drum.forEach((p, i) => { const f = front(p, drum[(i + 1) % 8]), m = f.long / 2; f.panel(Y, 0, f.long, 28, 39); for (const t of [0.6, f.long - 0.6]) f.slab(W, t - 0.6, t + 0.6, 28, 38.4, 0, 0.3); f.slab(W, 0, f.long, 28, 29, 0, 0.35); c.light(f, m, 2.2, 30.4, 35.6, { edge: 0.4 }); c.cornice(f, 39, 1.2, 0.8, -0.3, f.long + 0.3); if (i % 2) { f.slab(W, m - 1.9, m + 1.9, 37, 40.4, 0, 0.5); f.fan(W, bow(m, 3.8, 42.2, 10), 0.5); x.clock(f, m, 39.6, 0.5, 1.55); } else { x.disc(f, W, m, 40, 1.1, 0.5, 12); x.disc(f, DARK, m, 40, 0.7, 0.56, 12); } });
  x.turned(D, 0, 0, [[39, 8.8], [39.4, 8.2], [41, 8.1], [43, 7.5], [45, 6.3], [46.7, 4.6], [47.7, 3], [48, 2.9]], 24, 0);
  x.turned(W, 0, 0, [[47.6, 3.2], [48.4, 3.2], [48.4, 2.7], [48.9, 2.7]]); x.turned(DARK, 0, 0, [[48.8, 1.6], [53.6, 1.6]]); for (const p of ring8(0, 0, 2.2)) x.turned(W, ...p, [[48.8, 0.5], [53.4, 0.45]], 6);
  x.turned(W, 0, 0, [[53, 2.6], [53.8, 2.9], [54.3, 2.9]]); c.spire(D, 0, 0, [[54.3, 2.6], [55.2, 2.3], [56, 1.5], [57, 1.2], [61.2, 0.45], [62, 0.15]], 8, 2.4);
  await c.save({ far: 900, id: "katarina-kyrka", name: "Katarina kyrka", building: "w37079169", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- Mary Magdalene Church: ochre walls, gray pilasters and green copper roofs
async function maria() {
  const Y = "paint #dfab6b", W = "stone #cfcdc4", R = "copper #7fa893", c = church([-249, -803.2], -178.8, { wall: Y, trim: W, foot: "ashlar #a8a196", roof: R }), { s, P, x, front } = c, EAVE = 13.6;
  // The nave, with a rounded east end
  const nave = [[-9, 7.6], [-19.8, 7.7], [-27.4, 3.9], [-27.6, -2.6], [-21.7, -7.2], [-9, -7.5]]; for (let i = 0; i + 1 < nave.length; i++) { const f = front(nave[i], nave[i + 1]); c.wall(f, EAVE, { corner: 0.9 }); for (const t of spread(f.long > 9 ? 2 : 1, 0.6, f.long - 0.6)) c.light(f, t, 2.3, 4, 10.4, { edge: 0.45 }); }
  for (const v of [[[13.2, -7.5], 1], [[15.6, 7.3], -1]]) { const f = v[1] > 0 ? front([13.2, -7.5], [16.4, -7.5]) : front([16.4, 7.2], [13.2, 7.2]); c.wall(f, EAVE, { corner: 0 }); }
  const e = 0.7; s.quad(R, P(16, 7.6 + e, EAVE), P(-20, 7.6 + e, EAVE), P(-20, 0, 21.5), P(16, 0, 21.5)); s.quad(R, P(-20, -7.5 - e, EAVE), P(16, -7.5 - e, EAVE), P(16, 0, 21.5), P(-20, 0, 21.5));
  const end = [[-20, 7.6 + e], [-28.2, 4.2], [-28.4, -2.9], [-22, -7.9], [-20, -7.5 - e]]; for (let i = 0; i < 4; i++) s.tri(R, P(...end[i], EAVE), P(...end[i + 1], EAVE), P(-20, 0, 21.5));
  // The two wings, each with a front in two storeys under a pediment
  for (const j of [1, -1]) {
    const f = j > 0 ? front([13.3, 16.5], [-8.8, 16.5]) : front([-9.8, -16.5], [13.1, -16.5]), L = f.long, m = L / 2; f.panel(Y, 0, L, 1.2, 9.6); f.slab("ashlar #a8a196", 0, L, BASE, 1.2, 0, 0.3); f.slab(Y, 4, L - 4, 9.6, 16, -1, 0); f.slab(Y, 0, L, 9.6, 11.6, -1, 0);
    for (const t of [0.9, 3.9, 7.6, L - 7.6, L - 3.9, L - 0.9]) f.slab(W, t - 0.65, t + 0.65, 1.2, 9, 0, 0.5); f.slab(W, -0.4, L + 0.4, 8.8, 9.7, 0, 0.8);
    for (const t of [4.6, 7.8, L - 7.8, L - 4.6]) f.slab(W, t - 0.5, t + 0.5, 9.7, 15.4, 0, 0.4); f.slab(W, 3.7, L - 3.7, 15.3, 16.1, -1, 0.7); x.gable(f, W, 4.6, L - 4.6, 16.1, 19.2, -1, 0.6); x.gable(f, Y, 6.8, L - 6.8, 16.4, 18.3, 0.5, 0.66);
    for (const t of [2.4, 5.75, L - 5.75, L - 2.4]) c.light(f, t, 1.7, 2.6, 7.2); c.door(f, m, 2, 5); f.window(m, 6.4, 7.8, { w: 2.2, top: null }); c.light(f, m, 2, 10.6, 14.2); for (const t of [6.2, L - 6.2]) f.window(t, 11.2, 13.4, { w: 1.2, top: null });
    // Curved shoulders with a stone vase at each end
    for (const q of [1, -1]) { const t = (a) => (q > 0 ? a : L - a), arc = Array.from({ length: 7 }, (_, i) => [t(4 - 3.2 * sin((i / 6) * PI / 2)), 15 - 3.3 * (1 - cos((i / 6) * PI / 2))]); const l = [[t(4), 11.6], ...arc, [t(0.8), 11.6]]; f.fan(Y, q > 0 ? [...l].reverse() : l, 0); f.band(W, arc, 0.22, -0.9, 0.3); f.box(W, t(0.9), 1.6, 11.6, 13, -0.9, 0.5); f.lathe("paint #7c3b33", t(0.9), -0.2, [[13, 0.3], [13.4, 0.25], [13.9, 0.6], [14.5, 0.5], [14.9, 0.1]], 8); }
    const [u0, u1] = [-9.3, 13.2], w0 = j * 7.4, w1 = j * 16.3; for (const g of j > 0 ? [front([13.3, 7.4], [13.3, 16.5]), front([-8.8, 16.5], [-8.8, 7.4])] : [front([-9.8, -7.4], [-9.8, -16.5]), front([13.1, -16.5], [13.1, -7.4])]) { c.wall(g, 13, { corner: 0.8 }); c.light(g, g.long / 2, 2.2, 3.8, 10, { edge: 0.45 }); }
    const a = P(2, 0, 21.4), b = P(2, w1 - j * 0.8, 18.8), q = (u, v) => P(u, v, 13); if (j > 0) { s.quad(R, q(u1 + 0.7, 0), q(u1 + 0.7, w1 - 0.8), b, a); s.quad(R, q(u0 - 0.7, w1 - 0.8), q(u0 - 0.7, 0), a, b); } else { s.quad(R, q(u1 + 0.7, w1 + 0.8), q(u1 + 0.7, 0), a, b); s.quad(R, q(u0 - 0.7, 0), q(u0 - 0.7, w1 + 0.8), b, a); }
    // A small chapel in the corner
    const h = j > 0 ? [[-15, 7.6, -8.9, 13.4]] : [[13.2, -12.5, 17.7, -7.5]]; for (const [u2, v2, u3, v3] of h) { for (const g of Object.values(x.box4(u2, u3, v2, v3))) { c.wall(g, 5, { corner: 0 }); } x.tiers(R, [u2, u3, v2, v3], [[5, -0.4], [6.8, 1.4], [7.2, 2]]); }
  }
  // The west tower, a little askew like the real one
  const T = [[25.9, -5.8], [27.6, 3.7], [17.2, 5.1], [15.6, -4.5]], mid = [21.6, -0.4]; T.forEach((p, i) => { const f = front(p, T[(i + 1) % 4]), m = f.long / 2; c.wall(f, 26.4, { corner: 0.8 }); f.slab(W, 0, f.long, 12.8, 13.4, 0, 0.3); c.light(f, m, 1.9, 17.8, 22.2, { edge: 0.3 }); if (i < 2 || i === 1) c.light(f, m, 2, 4, 8.4); x.disc(f, DARK, m, 24.4, 0.5, 0.08, 10); });
  const step = (z, k) => T.map(([u, v]) => P(mid[0] + (u - mid[0]) * k, mid[1] + (v - mid[1]) * k, z)); s.skin(R, [step(26.4, 1.12), step(27.4, 0.95), step(28.2, 0.88)]); s.skin(Y, [step(28, 0.85), step(31.6, 0.85)]); T.forEach((p, i) => { const g = ([u, v]) => [mid[0] + (u - mid[0]) * 0.85, mid[1] + (v - mid[1]) * 0.85], f = front(g(p), g(T[(i + 1) % 4])); x.clock(f, f.long / 2, 29.8, 0.1, 1.4); });
  s.skin(R, [step(31.6, 0.98), step(32.4, 0.9), step(34.4, 0.55)]); x.turned(DARK, ...mid, [[34, 1.5], [39.4, 1.5]]); for (const p of ring8(...mid, 2.3)) x.turned(R, ...p, [[34, 0.45], [39, 0.4]], 6); x.turned(R, ...mid, [[34.2, 3], [35, 2.8]]);
  c.spire(R, ...mid, [[38.8, 2.8], [39.4, 3.4], [39.8, 3.2], [40.6, 2], [41, 1.2], [42.2, 1.1], [42.4, 1.5], [43, 1.3], [43.8, 0.5], [44.6, 0.1]], 8, 1.8);
  await c.save({ far: 800, id: "maria-magdalena-kyrka", name: "Mary Magdalene Church", building: "w156840831", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- Sofia Church: red-brown granite and a tall green spire
async function sofia() {
  const G = "ashlar #8e6654", W = "ashlar #ab8873", R = "copper #86b5a3", c = church([951.2, -1548.2], -75.6, { wall: G, trim: W, foot: "ashlar #86705f", roof: R }), { s, P, x, front } = c, E = 19, M = [0, -3];
  /** One of the four gabled ends, with buttresses, a rose window or three tall lights, and low arcades. */
  const end = (f, kind) => { const L = f.long, m = L / 2; f.panel(G, 0, L, 1.6, E); f.slab("ashlar #86705f", 0, L, BASE, 1.6, 0, 0.35); f.fan(G, [[0, E], [L, E], [m, E + 13.5]], 0); f.band(W, [[-0.3, E - 0.2], [m, E + 13.8]], 0.4, -0.7, 0.45); f.band(W, [[m, E + 13.8], [L + 0.3, E - 0.2]], 0.4, -0.7, 0.45);
    if (kind === "rose") { c.rose(f, m, 17.4, 3.5); for (const j of [-1, 0, 1]) c.light(f, m + j * 1.9, 1, 23.6, 26.6 + (j ? 0 : 1), { edge: 0.2 }); } else { for (const j of [-1, 0, 1]) c.light(f, m + j * 3.4, 2.4, 11, 18.4 + (j ? 0 : 1.6)); for (const j of [-1, 0, 1]) c.light(f, m + j * 1.6, 0.9, 23.4, 26 + (j ? 0 : 1), { edge: 0.2 }); }
    f.slab(W, 0, L, 8.8, 9.3, 0, 0.3); for (const t of [0.8, L - 0.8]) { f.box(G, t, 1.8, BASE, 20.4, -0.6, 1); } s.bar(GOLD, f.at(m, E + 14, -0.1), f.at(m, E + 16, -0.1), 0.14); };
  const cone = (u, v, r, z0, z1, top, n = 10) => { x.turned(G, u, v, [[z0, r], [z1, r]], n); x.turned(W, u, v, [[z1 - 0.5, r + 0.15], [z1, r + 0.3]], n); x.turned(R, u, v, [[z1, r + 0.4], [z1 + 0.3, r + 0.2], [top, 0.08]], n); for (let i = 0; i < n; i += 2) { const g = ((i + 0.5) / n) * 2 * PI; x.turned("glass #2d353a", u + r * 0.93 * cos(g), v + r * 0.93 * sin(g), [[z1 - 2.8, 0.36], [z1 - 1, 0.36]], 4); } };
  const w = 9.4; end(front([-w, -21.6], [w, -21.6]), "rose"); end(front([w, 17], [-w, 17]), "three"); end(front([18.1, M[1] - 8], [18.1, M[1] + 8]), "three"); end(front([-18.1, M[1] + 8], [-18.1, M[1] - 8]), "three");
  for (const u of [-w, w]) for (const [a, b] of [[-21.6, -11], [5, 17]]) { const f = u > 0 ? front([u, a], [u, b]) : front([u, b], [u, a]); c.wall(f, E, { corner: 0 }); c.light(f, f.long / 2, 2, 11, 16.6); }
  for (const j of [-1, 1]) for (const v of [M[1] - 8, M[1] + 8]) { const a = [j * w, v], b = [j * 18.1, v], f = (v < M[1]) === j > 0 ? front(a, b) : front(b, a); c.wall(f, E, { corner: 0 }); c.light(f, f.long / 2, 2, 11, 16.6); }
  // Low aisles in the four corners and the walk round the choir
  for (const [u0, u1, v0, v1] of [[w, 13.9, -19, -11], [-13.9, -w, -19, -11], [w, 13.5, 5, 13], [-14, -w, 5, 13]]) { for (const f of Object.values(x.box4(u0, u1, v0, v1))) { c.wall(f, 8.6, { corner: 0 }); for (const t of spread(Math.max(1, Math.floor(f.long / 3)), 0, f.long)) c.light(f, t, 1, 3.4, 6.4, { edge: 0.22 }); } x.tiers(R, [u0, u1, v0, v1], [[8.6, -0.4], [10.6, 1.6]]); }
  c.pitched(-w - 0.5, w + 0.5, -21.2, 16.6, E, E + 13.4, "v"); c.pitched(-17.7, 17.7, M[1] - 8.5, M[1] + 8.5, E, E + 13.4, "u");
  // The west porch, and the round choir
  { const f = front([-3.6, -24], [3.6, -24]); for (const g of [front([-3.6, -21.6], [-3.6, -24]), front([3.6, -24], [3.6, -21.6])]) g.panel(G, 0, g.long, BASE, 7); f.panel(G, 0, f.long, BASE, 7); f.fan(G, [[0, 7], [7.2, 7], [3.6, 10.6]], 0); c.pitched(-4, 4, -24.3, -21.5, 7, 10.8, "v"); for (const [q, d] of [[4.2, 0.1], [3.2, 0.3]]) f.fan(W, bow(3.6, q, 6.2, 10).concat([[3.6 - q / 2, 0], [3.6 + q / 2, 0]]), d); c.door(f, 3.6, 2, 4.8, { out: 0.32 }); }
  cone(-10.4, -21, 2, BASE, 12, 17); cone(10.4, -21, 2, BASE, 12, 17); { x.turned(G, 0, 17.6, [[BASE, 6.4], [9, 6.4]], 16, 0); x.turned(R, 0, 17.6, [[9, 6.9], [12.6, 0.4]], 16, 0); for (let i = 0; i < 6; i++) { const g = ((i + 0.5) / 6) * PI; x.turned("glass #2d353a", 6.05 * cos(g), 17.6 + 6.05 * sin(g), [[3.6, 0.6], [7, 0.6]], 6); } }
  // The crossing: a square that turns into the tower, with round stair towers in its corners
  for (const f of Object.values(x.box4(-7.4, 7.4, M[1] - 7.4, M[1] + 7.4))) { f.panel(G, 0, f.long, 18, 34.4); c.cornice(f, 34.4, 0.8, 0.4); for (const t of [3.4, f.long - 3.4]) c.light(f, t, 1.2, 29.4, 33, { edge: 0.25 }); } x.tiers(R, [-7.4, 7.4, M[1] - 7.4, M[1] + 7.4], [[34.4, -0.5], [37.6, 1.6]]);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cone(i * 8.1, M[1] + j * 8.1, 1.7, 16, 34.4, 42);
  const B = 5.7; for (const f of Object.values(x.box4(-B, B, M[1] - B, M[1] + B))) { const m = f.long / 2; f.panel(G, 0, f.long, 34, 49); for (const t of [0.6, f.long - 0.6]) f.slab(W, t - 0.6, t + 0.6, 36, 49, 0, 0.35); for (const j of [-1, 0, 1]) c.light(f, m + j * 2.6, 1.5, 39.4, 44); f.slab(W, 0, f.long, 45, 45.5, 0, 0.35); f.fan(G, [[0, 49], [f.long, 49], [m, 55.4]], 0); f.band(R, [[-0.3, 48.8], [m, 55.8], [f.long + 0.3, 48.8]], 0.25, -0.8, 0.35); x.clock(f, m, 49.2, 0.12, 1.9); }
  s.skin(R, [[48.6, 5.9], [54, 4.7], [62, 2.9], [70, 1.1], [71, 1.3], [71.6, 1.1], [73.4, 0.3]].map(([z, r]) => ring8(0, M[1], r * 1.08).map((p) => P(...p, z)))); for (const f of Object.values(x.box4(-B, B, M[1] - B, M[1] + B))) { const m = f.long / 2, a = f.at(m, 55.4, 0), b = P(0, M[1], 58); s.tri(R, f.at(0, 49, 0), a, b); s.tri(R, a, f.at(f.long, 49, 0), b); }
  x.turned(GOLD, 0, M[1], [[73.3, 0.2], [73.9, 0.6], [74.5, 0.2]], 8); x.cross(GOLD, 0, M[1], 74.3, 3.6, 0.2);
  await c.save({ far: 900, id: "sofia-kyrka", name: "Sofia Church", building: "w1350868500", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- Högalid Church, in plain shapes: a tall brick nave and two slim towers
async function hogalid() {
  const B = "brick #95503a", R = "copper #7fb296", D = "copper #55443a", c = church([-1937.3, -949.8], 7.7, { wall: B, trim: B, foot: "ashlar #8d8378", roof: R }), { s, P, x, front } = c, V = -21.6;
  for (const f of Object.values(x.box4(-27.6, 27.6, V - 9, V + 9))) { f.panel(B, 0, f.long, BASE, 23.4); if (f.long > 20 && f.long < 60) for (const t of spread(8, 1, 44)) c.light(f, t, 1.5, 15, 21.6, { edge: 0 }); } c.pitched(-27.7, 27.7, V - 9.5, V + 9.5, 23.4, 33.6);
  for (const j of [-1, 1]) { const v = V + j * 9, f = j < 0 ? front([-27.5, v - 3], [13, v - 3]) : front([13, v + 3], [-27.5, v + 3]); f.panel(B, 0, f.long, BASE, 12.6); for (const t of spread(8, 1, f.long - 1)) c.light(f, t, 1.2, 4, 9, { edge: 0 }); for (const u of [-27.5, 13]) { const g = (j < 0) === u < 0 ? front([u, v], [u, v + j * 3]) : front([u, v + j * 3], [u, v]); g.panel(B, 0, g.long, BASE, 12.6); s.tri(B, P(u, v, 12.6), P(u, v + j * 3, 12.6), P(u, v, 16)); } const q = [P(-27.7, v + j * 3.4, 12.4), P(13, v + j * 3.4, 12.4), P(13, v, 16), P(-27.7, v, 16)]; s.quad(R, ...(j < 0 ? q : [q[1], q[0], q[3], q[2]])); }
  { const f = front([-27.6, V + 9], [-27.6, V - 9]), m = f.long / 2; f.panel("glass #2d353a", m - 0.5, m + 0.5, 10, 23, 0.1); for (const t of [m - 3.2, m, m + 3.2]) { f.arch("stone #b7ab9b", t, 2.2, 0, 4.4, 0.08); f.arch("paint #2c2f30", t, 1.6, 0, 3.9, 0.14); } s.bar(GOLD, f.at(m, 26, 0.2), f.at(m, 29, 0.2), 0.25); s.bar(GOLD, f.at(m - 1, 28, 0.2), f.at(m + 1, 28, 0.2), 0.25); }
  for (const [u, v] of [[16.6, -11.4], [17.4, -30.6]]) {
    x.turned(B, u, v, [[BASE, 5], [30, 4.9], [44.4, 4.7]]); x.turned(D, u, v, [[44.2, 5], [45, 5.3], [46.6, 4.6], [48, 4.2], [56.4, 3.7], [56.6, 4.2], [57.4, 4.2]]); x.turned(R, u, v, [[57.4, 3], [59, 3], [59.4, 3.3], [61, 3.1], [62.4, 2.2], [63.2, 1], [64.4, 0.6], [66, 0.1]], 12);
    const r = ring8(u, v, 4.85); r.forEach((p, i) => { const f = front(p, r[(i + 1) % 8]); c.light(f, f.long / 2, 1.3, 35.5, 41, { edge: 0 }); }); const q = ring8(u, v, 4.05); q.forEach((p, i) => { const f = front(p, q[(i + 1) % 8]); f.panel(DARK, f.long / 2 - 0.5, f.long / 2 + 0.5, 48.6, 54.6, 0.12); }); x.cross(GOLD, u, v, 65.8, 2.8, 0.14);
    if (v > -20) { const f = front([u - 4.5, v + 2], [u - 4.5, v - 2]); x.clock(f, 2, 42.6, 0.35, 1.5); }
  }
  // The low parish building south of the church and the round court north of it keep the outlines they have on the map.
  const low = [[-26.3, -3.2], [-26.3, -9.6], [12.6, -9.6], [15.4, -6.8], [15.8, 2.7], [8.4, 0.2], [6.6, -5.6], [-18.2, -6.3], [-18, -1.3], [-9.4, 3.1], [-9.3, 7.6], [-26.1, -1.2]]; for (let i = 0; i < low.length; i++) { const f = front(low[i], low[(i + 1) % low.length]); f.panel(B, 0, f.long, BASE, 6); }
  { const { plan } = await import("./stockholm-kit.mjs"), g = plan(c); g.top(D, low, 6); const out = [], inn = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * PI; out.push([-7.5 + 14 * cos(a), 21 + 14 * sin(a)]); inn.push([-7.5 + 7 * cos(a), 21.6 + 7 * sin(a)]); } for (let i = 0; i < 28; i++) { const n = (i + 1) % 28; front(out[i], out[n]).panel(B, 0, hypot(out[i][0] - out[n][0], out[i][1] - out[n][1]), BASE, 6.4); front(inn[n], inn[i]).panel(B, 0, hypot(inn[i][0] - inn[n][0], inn[i][1] - inn[n][1]), BASE, 6.4); s.quad(R, P(...out[i], 6.4), P(...out[n], 6.4), P(...inn[n], 7.6), P(...inn[i], 7.6)); front(inn[n], inn[i]).panel(R, 0, hypot(inn[i][0] - inn[n][0], inn[i][1] - inn[n][1]), 6.4, 7.6); } }
  await c.save({ far: 800, id: "hogalidskyrkan", name: "Högalid Church", building: "r1257127", replaces: ["r17957127"], source: SELF, credit: CREDIT, open: true });
}

// ---------------------------------------------------------------- All Saints' Church: tarred wood, a steep tiled roof and a small green spire
async function allhelgona() {
  const T = "plain #57423a", W = "paint #cfcabd", R = "roof #b2603c", G = "copper #86a893", c = church([-50.7, -1822.6], 103.4, { wall: T, trim: T, foot: "stone #b5b0a4", roof: R }), { s, P, x, front } = c, E = 7.4;
  const win = (f, t, w, z0, z1) => { f.arch(W, t, w + 0.3, z0 - 0.15, z1 + 0.15, 0.06, 8); f.arch("glass #59656b", t, w, z0, z1, 0.1, 8); for (const q of [-0.25, 0, 0.25]) f.panel(W, t + q * w - 0.03, t + q * w + 0.03, z0, z1 - w * 0.2, 0.13); for (let z = z0 + 0.6; z < z1 - w * 0.3; z += 0.6) f.panel(W, t - w / 2, t + w / 2, z - 0.03, z + 0.03, 0.13); };
  const long = [front([-10.7, -5.5], [10.7, -5.5]), front([10.7, 7], [-10.7, 7])]; for (const f of long) { f.panel(T, 0, f.long, 1, E); f.slab("stone #b5b0a4", 0, f.long, BASE, 1, 0, 0.3); for (const t of spread(5, 0, f.long)) win(f, t, 1.8, 2.8, 5.8); for (let i = 0; i <= 5; i++) { const t = 0.3 + ((f.long - 0.6) * i) / 5; for (const q of [-0.2, 0.2]) { const l = [f.at(t + q, 0, 0), f.at(t + q, 0, 2), f.at(t + q, E - 0.8, 0)]; q > 0 ? s.tri(T, l[1], l[0], l[2]) : s.tri(T, ...l); } s.quad(T, f.at(t - 0.2, 0, 2), f.at(t + 0.2, 0, 2), f.at(t + 0.2, E - 0.8, 0), f.at(t - 0.2, E - 0.8, 0)); } }
  // The west gable and the rounded choir
  { const f = front([10.7, -5.5], [10.7, 7]); f.panel(T, 0, f.long, BASE, E); f.fan(T, [[0, E], [f.long, E], [f.long / 2, 16]], 0); win(f, f.long / 2, 2, 3, 7); }
  const apse = [[-10.7, 7], [-15, 6.4], [-18, 3.4], [-18, -2], [-15, -5], [-10.7, -5.5]]; for (let i = 0; i < 5; i++) { const f = front(apse[i], apse[i + 1]); f.panel(T, 0, f.long, 1, E); f.slab("stone #b5b0a4", 0, f.long, BASE, 1, 0, 0.3); win(f, f.long / 2, 1.5, 2.8, 5.6); const o = ([u, v]) => [u - 0.4, v * 1.06]; s.tri(R, P(...o(apse[i]), E), P(...o(apse[i + 1]), E), P(-10.7, 0.75, 16)); }
  s.quad(R, P(-10.9, -6.2, E - 0.3), P(11.2, -6.2, E - 0.3), P(11.2, 0.75, 16), P(-10.9, 0.75, 16)); s.quad(R, P(11.2, 7.7, E - 0.3), P(-10.9, 7.7, E - 0.3), P(-10.9, 0.75, 16), P(11.2, 0.75, 16));
  // A dormer on each side, two low annexes, and the tower
  for (const j of [-1, 1]) { const v = 0.75 + j * 6.3, f = j < 0 ? front([-1.6, v], [1.6, v]) : front([1.6, v], [-1.6, v]); f.panel(T, 0, 3.2, E - 0.5, 9.4); f.fan(T, [[0, 9.4], [3.2, 9.4], [1.6, 11.4]], 0); win(f, 1.6, 1.1, 7.8, 9.6); c.pitched(-2, 2, Math.min(v - j * 0.4 + j * 0.8, v - j * 4), Math.max(v - j * 0.4 + j * 0.8, v - j * 4), 9.3, 11.6, "v", 0, 0, T); for (const g of j < 0 ? [front([1.6, v], [1.6, v + 3]), front([-1.6, v + 3], [-1.6, v])] : [front([1.6, v - 3], [1.6, v]), front([-1.6, v], [-1.6, v - 3])]) g.panel(T, 0, 3, E - 0.5, 9.4); }
  for (const [v0, v1] of [[-8.9, -5], [6.5, 9]]) { for (const f of Object.values(x.box4(-15, -11, v0, v1))) f.panel(T, 0, f.long, BASE, 4.4); c.pitched(-15.4, -10.6, v0 - 0.3, v1 + 0.3, 4.4, 6.2, "v"); }
  const mid = [14.3, 1.6]; for (const f of Object.values(x.box4(10.7, 18, -2.6, 5.8))) { f.panel(T, 0, f.long, 1, 16.4); f.slab("stone #b5b0a4", 0, f.long, BASE, 1, 0, 0.25); for (const j of [-1, 1]) win(f, f.long / 2 + j * 1.2, 1.2, 12.4, 14.8); } { const f = front([18, -2.6], [18, 5.8]); f.arch(DARK, 4.2, 2, 0, 3.4, 0.12); }
  x.tiers(G, [10.7, 18, -2.6, 5.8], [[16.4, -0.5], [17.4, 0.6], [19.6, 2.2]]); x.turned(G, ...mid, [[19.4, 1.9], [20, 1.7]]); x.turned(DARK, ...mid, [[20, 0.9], [22.4, 0.9]]); for (const p of ring8(...mid, 1.35)) x.turned(G, ...p, [[20, 0.2], [22.4, 0.2]], 4); c.spire(G, ...mid, [[22.3, 1.9], [23, 1.6], [24, 0.9], [27, 0.5], [32.4, 0.08]], 8, 1.4);
  await c.save({ far: 500, id: "allhelgonakyrkan", name: "All Saints' Church", building: "w108375151", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- Saint Eric's Cathedral: the brick church with its two domed turrets. The new part is plain.
async function erik() {
  const B = "brick #b5492f", W = "stone #cdc6b8", R = "slate #3d4448", c = church([45.6, -1400.8], 14.6, { wall: B, trim: W, foot: "ashlar #a39c92", roof: R }), { s, P, x, front } = c, U0 = -0.6, U1 = 13.2, V0 = 9.4, V1 = 33, E = 14.6;
  // The street front
  { const f = front([U1, V1], [U0, V1]), L = f.long, m = L / 2; f.panel(B, 0, L, 1.6, E); f.slab(W, 0, L, BASE, 1.6, 0, 0.3); f.slab(B, 2.4, L - 2.4, E, 17, -0.5, 0); f.fan(B, [[2.4, 17], [L - 2.4, 17], [m, 23]], 0); f.band(W, [[2.2, 16.6], [m, 23.3], [L - 2.2, 16.6]], 0.3, -0.5, 0.35); s.bar(W, f.at(m, 23.2, 0), f.at(m, 25, 0), 0.22); s.bar(W, f.at(m - 0.6, 24.4, 0), f.at(m + 0.6, 24.4, 0), 0.22);
    c.rose(f, m, 11.2, 2.1, 0, 4); for (const [j, h] of [[-1, 18.6], [0, 20], [1, 18.6]]) c.light(f, m + j * 1.5, 0.9, 16.4, h, { edge: 0.25 }); f.slab(W, 3, L - 3, 15, 15.5, 0, 0.25);
    f.slab(W, m - 2.3, m + 2.3, 0, 5, 0, 1); x.gable(f, W, m - 2.7, m + 2.7, 5, 8.4, 0, 1.1); f.arch("paint #7b2f22", m, 3, 0, 5.4, 1.12, 10); f.arch(DARK, m, 2, 0, 4.4, 1.16, 10); s.bar(R, f.at(m - 2.9, 4.8, 0.6), f.at(m, 8.7, 0.6), 1.3, 0.2); s.bar(R, f.at(m + 2.9, 4.8, 0.6), f.at(m, 8.7, 0.6), 1.3, 0.2);
    // Square turrets on both corners
    for (const u of [U0 + 1.4, U1 - 1.4]) { const q = x.box4(u - 1.7, u + 1.7, V1 - 3.1, V1 + 0.3); for (const g of Object.values(q)) { g.panel(B, 0, 3.4, 1.6, 20.4); g.slab(W, 0, 3.4, BASE, 6.4, 0, 0.12); for (const t of [0.3, 3.1]) g.slab(W, t - 0.3, t + 0.3, 6.4, 20.4, 0, 0.12); g.slab(W, -0.2, 3.6, 13.8, 14.5, 0, 0.3); g.slab(W, -0.3, 3.7, 19.6, 20.4, 0, 0.4); for (const j of [-0.55, 0.55]) { c.light(g, 1.7 + j, 0.6, 9, 12.6, { edge: 0.15 }); c.light(g, 1.7 + j, 0.6, 15.6, 18.8, { edge: 0.15 }); } } x.turned(R, u, V1 - 1.4, [[20.4, 2.3], [20.8, 2], [22, 2], [23.4, 1.5], [24.2, 0.6], [24.6, 0.35], [25.6, 0.3], [25.8, 0.45], [26.4, 0.08]], 10); }
  }
  // The long sides, with corbels, buttresses and round windows
  for (const f of [front([U1, V0], [U1, V1 - 3]), front([U0, V1 - 3], [U0, V0])]) { f.panel(B, 0, f.long, 1.6, E); f.slab(W, 0, f.long, BASE, 1.6, 0, 0.3); f.slab(W, 0, f.long, 12.2, 12.8, 0, 0.15); f.slab(W, 0, f.long, E - 0.6, E, 0, 0.6); for (let t = 0.5; t < f.long; t += 0.9) f.box(W, t, 0.4, E - 1.5, E - 0.6, 0, 0.35); for (const t of spread(4, 0, f.long)) c.light(f, t, 1.9, 4.6, 10, { edge: 0.35 }); for (let i = 1; i < 4; i++) f.box(B, (f.long * i) / 4, 0.8, BASE, 10.4, 0, 0.9); }
  c.pitched(U0 - 0.5, U1 + 0.5, V0 - 0.2, V1 - 0.2, E, 22.4, "v"); { const f = front([U0, V0], [U1, V0]); f.panel(B, 0, f.long, 8, E); }
  const ap = [[2.4, 9.5], [2.4, 5.4], [4.2, 2.3], [7.8, 2.4], [10.1, 5.4], [10.2, 9.5]]; for (let i = 0; i < 5; i++) { const f = front(ap[i], ap[i + 1]); f.panel(B, 0, f.long, BASE, 12); f.slab(W, 0, f.long, 11.4, 12, 0, 0.4); s.tri(R, P(...ap[i], 12), P(...ap[i + 1], 12), P(6.3, 8, 17)); }
  // The new church behind it, in plain blocks, and its two-legged bell tower
  const N = "brick #8f4a38", C = "stone #aeaba3"; for (const f of Object.values(x.box4(-12.9, 13, -19.6, 2.2))) f.panel(N, 0, f.long, BASE, 10); x.tiers("copper #5b6a66", [-12.9, 13, -19.6, 2.2], [[10, -0.4], [14, 8]]);
  for (const [a, h] of [[[-12.9, 12.9, -33, -19.6], 7], [[-13.2, -1.6, 2.2, 6.1], 10]]) { for (const f of Object.values(x.box4(...a))) f.panel(N, 0, f.long, BASE, h); s.quad("metal #55585a", ...x.rect(...a, h)); }
  { const Y = "paint #d9a35c"; for (const f of Object.values(x.box4(-13.3, -6.2, 6.1, 30.2))) { f.panel(Y, 0, f.long, BASE, 7.4); f.slab("stone #b8a88f", 0, f.long, 7, 7.4, 0, 0.3); if (f.long > 10) for (const t of spread(8, 0, f.long)) { f.window(t, 1.2, 2.8, { w: 1, top: null }); f.window(t, 4.6, 6.2, { w: 1, top: null }); } } c.pitched(-13.7, -5.8, 5.8, 30.5, 7.4, 10.6, "v", 3, 3); }
  for (const u of [-1.1, 2.3]) x.tiers(C, [u - 1.2, u + 1.2, -28.2, -24], [[7, 0], [30, u < 0 ? 0.55 : 0.55]], false); x.tiers("copper #6a7f7c", [-1.8, 3, -27.6, -24.6], [[29.6, 0], [32.4, 0]]); for (const u of [-1.4, 0.6, 2.6]) for (const v of [-27.2, -25]) x.turned("copper #6a7f7c", u, v, [[32.3, 0.5], [34.6, 0.05]], 4); x.cross("metal #55585a", 0.6, -26, 32, 5, 0.14);
  await c.save({ far: 800, id: "saint-eric-cathedral", name: "Saint Eric's Cathedral", building: "w47160788", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- Ersta Church: eight sides of red plaster with buff corners
async function ersta() {
  const Q = "paint #b8604f", W = "paint #d8c79c", R = "slate #3b4147", c = church([1119.8, -1086.2], 124.5, { wall: Q, trim: W, foot: "ashlar #9b948a", roof: R }), { s, P, x, front } = c, E = 13.4, mid = [1.6, 2.3];
  const ring = [[-9, 6], [-8.9, -2.6], [-2.4, -8.3], [7.3, -8.3], [12.8, -1.1], [11.8, 8], [5.1, 13.3], [-3.4, 12.4]];
  ring.forEach((p, i) => { const f = front(p, ring[(i + 1) % 8]), m = f.long / 2; f.panel(Q, 0, f.long, 1, E); f.slab("ashlar #9b948a", 0, f.long, BASE, 1, 0, 0.25); for (const t of [0.7, f.long - 0.7]) f.slab(W, t - 0.7, t + 0.7, 1, E, 0, 0.45); f.slab(W, 0, f.long, E - 1, E - 0.3, 0, 0.45); f.slab(W, -0.2, f.long + 0.2, E - 0.3, E, 0, 0.8); for (let t = 1.8; t < f.long - 1.4; t += 0.8) f.box(W, t, 0.36, E - 1.6, E - 1, 0, 0.3);
    if (i !== 1) for (const j of [-1, 1]) { c.light(f, m + j * 1.6, 1.7, 5.6, 11, { tip: 0.6, edge: 0.25 }); c.light(f, m + j * 1.6, 1.4, 2, 4, { tip: 0.5, edge: 0.2 }); } s.tri(R, P(...ring[i].map((n, q) => mid[q] + (n - mid[q]) * 1.07), E), P(...ring[(i + 1) % 8].map((n, q) => mid[q] + (n - mid[q]) * 1.07), E), P(...mid, 18.4)); });
  { const a = [-8.9, -2.6], b = [-2.4, -8.3], d = [-0.66 * 3.6, -0.753 * 3.6], a2 = [a[0] + d[0], a[1] + d[1]], b2 = [b[0] + d[0], b[1] + d[1]], f = front(a2, b2), m = f.long / 2; for (const g of [front(a, a2), front(b2, b)]) g.panel(W, 0, g.long, BASE, 4.6); f.panel(W, 0, f.long, BASE, 4.6); f.fan(W, [[0, 4.6], [f.long, 4.6], [m, 10.6]], 0); f.band(R, [[-0.3, 4.2], [m, 10.9], [f.long + 0.3, 4.2]], 0.22, -0.4, 0.4); c.rose(f, m, 7.6, 0.6); for (const [w, o] of [[3.4, 0.02], [2.6, 0.08]]) c.light(f, m, w, 0, 5.6 + w * 0.1, { tip: 0.7, edge: 0.15, out: o }); c.door(f, m, 1.7, 4.2, { tip: 0.6, out: 0.24 }); const q = (t, z, o) => f.at(t, z, o); s.quad(R, q(m, 10.8, 0.3), q(m, 10.8, -3.6), q(-0.4, 4.4, -3.6), q(-0.4, 4.4, 0.3)); s.quad(R, q(m, 10.8, -3.6), q(m, 10.8, 0.3), q(f.long + 0.4, 4.4, 0.3), q(f.long + 0.4, 4.4, -3.6)); x.cross("copper #7fa893", a2[0] / 2 + b2[0] / 2, a2[1] / 2 + b2[1] / 2, 10.8, 1.4, 0.12); }
  x.turned(R, ...mid, [[17.4, 1.7], [18.8, 1.5]]); x.turned(DARK, ...mid, [[18.7, 0.8], [21.6, 0.8]]); for (const p of ring8(...mid, 1.25)) x.turned(R, ...p, [[18.7, 0.22], [21.6, 0.22]], 4); c.spire(R, ...mid, [[21.4, 1.7], [22, 1.5], [22.8, 1.1], [27.6, 0.08]], 8, 1.4);
  await c.save({ far: 400, id: "ersta-kyrka", name: "Ersta Church", building: "w117481563", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- Andreaskyrkan: a white church hall with a gabled front
async function andreas() {
  const W = "paint #e6e1d3", R = "metal #4a4f52", c = church([92.3, -1089], 105.3, { wall: W, trim: "paint #f1ede2", foot: "ashlar #9b948a", roof: R, pane: "glass #3a4a55" }), { x } = c, E = 11.6;
  for (const [n, f] of Object.entries(x.box4(-16, 16, -9.3, 9.2))) { const m = f.long / 2; c.wall(f, E, { corner: 0.8 }); f.slab("paint #f1ede2", 0, f.long, 5.2, 5.6, 0, 0.25);
    if (n !== "E") { for (const t of spread(n === "W" ? 3 : 6, 0.8, f.long - 0.8)) { c.light(f, t, 1.8, 6.4, 10.2); f.panel("glass #3a4a55", t - 0.6, t + 0.6, 2, 4.2, 0.1); } continue; }
    // The front on Högbergsgatan: three doors, three wide windows, a gable in the middle and a small one at each side.
    for (const j of [-1, 0, 1]) { c.door(f, m + j * 3.3, 1.5, 3.6, { out: 0.1 }); c.light(f, m + j * 3.3, 2, 6.4, 9.8); } for (const j of [-1, 1]) { c.light(f, m + j * 7.2, 1.8, 6.4, 10); x.gable(f, W, m + j * 7.2 - 2.1, m + j * 7.2 + 2.1, E, E + 1.3, -0.4, 0.35); f.panel("stone #b5ab9b", m + j * 7.2 - 1.2, m + j * 7.2 + 1.2, 3, 4.4, 0.1); }
    f.box(W, m, 10.2, E, E + 1.6, -4, 0.2); x.gable(f, W, m - 5.1, m + 5.1, E + 1.6, E + 4.4, -4, 0.2); f.band(R, [[m - 5.5, E + 1.5], [m, E + 4.6], [m + 5.5, E + 1.5]], 0.18, -4, 0.6); c.rose(f, m, E + 2.1, 0.8, 0.2, 2); }
  c.pitched(-16.4, 15.4, -9.7, 9.6, E, 15.2); x.cross("stone #d8d3c6", 15.8, 0, E + 4.5, 1.7, 0.2);
  await c.save({ far: 200, id: "andreaskyrkan", name: "Andreaskyrkan", building: "w37079818", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- St Paul's Church by Mariatorget: a small pink church with a green ridge turret
async function paul() {
  const Q = "paint #cf9f8c", T = "paint #ddb9a8", R = "slate #777079", G = "copper #8fae9c", D = "slate #46474c", c = church([-537.7, -946.6], -76.7, { wall: Q, trim: T, foot: "ashlar #8d867c", roof: R, pane: "glass #39434b" }), { s, x } = c, E = 6.6, TOP = 14.6;
  const side = (f, n) => { c.wall(f, E, { corner: 0 }); for (const t of spread(n, 0.6, f.long - 0.6)) for (const j of [-0.62, 0.62]) c.light(f, t + j, 0.95, 1.8, 5.2, { tip: 0.7, edge: 0.18 }); for (let i = 0; i <= n; i++) { const t = 0.6 + ((f.long - 1.2) * i) / n; f.box(Q, t, 0.7, BASE, 4.6, 0, 0.9); s.quad(D, f.at(t - 0.4, 4.5, 0.95), f.at(t + 0.4, 4.5, 0.95), f.at(t + 0.4, 6, 0), f.at(t - 0.4, 6, 0)); } };
  const nave = x.box4(-7.6, 7.2, -5.8, 13.9); side(nave.E, 4); side(nave.W, 4); c.pitched(-8, 7.6, -13.4, 13.9, E, TOP, "v");
  // The low hall behind the nave
  for (const [n, f] of Object.entries(x.box4(-14.2, 14.1, -13.9, -5.9))) { c.wall(f, 5, { corner: 0 }); if (n !== "N") for (const t of spread(n === "S" ? 7 : 2, 0.8, f.long - 0.8)) c.light(f, t, 1.1, 1.6, 4, { tip: 0.7, edge: 0.18 }); } x.tiers(R, [-14.2, 14.1, -13.9, -5.9], [[5, -0.4], [7.8, 3.9]]); { const f = x.box4(-7.6, 7.2, -13.4, -12).S; f.panel(Q, 0, f.long, 5, E); }
  { // The front toward the square, with a rose window and a gabled porch.
    const f = nave.N, m = f.long / 2; f.panel(Q, 0, f.long, 1.2, E); f.slab("ashlar #8d867c", 0, f.long, BASE, 1.2, 0, 0.2); f.fan(Q, [[0, E], [f.long, E], [m, TOP]], 0.02); f.band(G, [[-0.5, E - 0.4], [m, TOP + 0.3], [f.long + 0.5, E - 0.4]], 0.3, -0.7, 0.5); c.rose(f, m, 8.6, 1.5); for (const j of [-1, 1]) { c.light(f, m + j * 4.2, 0.9, 4.6, 7, { tip: 0.6, edge: 0.25 }); f.box(Q, m + j * 7, 0.9, BASE, 4.8, 0, 1); f.lathe(D, m + j * 7, 0.5, [[4.8, 0.7], [6, 0.05]], 4); }
    f.box(Q, m, 3.8, BASE, 3.4, 0, 1.8); x.gable(f, Q, m - 1.9, m + 1.9, 3.4, 6, 0, 1.8); f.band(D, [[m - 2.3, 3.1], [m, 6.3], [m + 2.3, 3.1]], 0.24, 0, 2.1); c.door(f, m, 1.5, 3, { tip: 0.7, out: 1.85 }); x.cross(G, -0.2, 13.8, TOP + 0.3, 1.3, 0.14); }
  x.turned(G, -0.2, 9.4, [[TOP - 2.6, 1.9], [TOP - 0.2, 1.4], [TOP + 1.4, 1.25]], 8); x.turned(G, -0.2, 9.4, [[TOP + 1.3, 1.05], [TOP + 3.8, 1.05]], 8); x.turned(DARK, -0.2, 9.4, [[TOP + 1.7, 1.12], [TOP + 3.3, 1.12]], 8); for (const p of ring8(-0.2, 9.4, 1.18, 0)) x.turned(G, ...p, [[TOP + 1.4, 0.16], [TOP + 3.8, 0.16]], 4); c.spire(G, -0.2, 9.4, [[TOP + 3.6, 1.6], [TOP + 4.2, 1.7], [TOP + 5.4, 0.95], [TOP + 10.6, 0.06]], 8, 0);
  await c.save({ far: 260, id: "sankt-paulskyrkan", name: "Sankt Paulskyrkan", building: "w37296264", source: SELF, credit: CREDIT });
}

const DRAW = { katarina, maria, sofia, hogalid, allhelgona, erik, ersta, andreas, paul }, only = process.argv.slice(2);
for (const [name, draw] of Object.entries(DRAW)) if (!only.length || only.includes(name)) await draw();
