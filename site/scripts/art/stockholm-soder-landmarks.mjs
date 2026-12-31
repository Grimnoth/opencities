// Landmarks of Södermalm in Stockholm, drawn in code: the City Museum, Mosebacke Water Tower, Laurinska huset, Mariahissen, Södra Teatern, Fotografiska and the Stockholm Mosque.
// Plans are from OpenStreetMap. Heights, windows and colors are estimated from the openly licensed photos listed in SOURCES.md in Stockholm's folder.
// Run with: node site/scripts/art/stockholm-soder-landmarks.mjs. Run it after npm run new. Add names from DRAW to draw only some.
import { kit, more, plan, spread } from "./stockholm-kit.mjs";

const { PI, cos, sin } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-soder-landmarks.mjs", CREDIT = "Landmark drawings for OpenCities, by jgerell";
const DARK = "paint #26292b", PANE = "glass #36424a", BLACK = "metal #3b3e40", GREEN = "copper #7fa893", BASE = -4;
const at = (deg) => [cos((deg * PI) / 180), sin((deg * PI) / 180)];
const start = (o, deg, look) => { const k = kit({ o, u: at(deg), pane: PANE, bars: "paint #d8d3c6", ...look }), x = more(k), g = plan(k); return { ...k, x, g }; };
const ring8 = (u, v, r, n = 8, turn = 0.5) => Array.from({ length: n }, (_, i) => [u + r * cos(((i + turn) / n) * 2 * PI), v + r * sin(((i + turn) / n) * 2 * PI)]);
/** A plain window: a thin frame, a pane and a cross. */
const pane = (f, frame, bars, t, z0, z1, w, out = 0, arch = false, n = 6) => {
  if (arch) { f.arch(frame, t, w + 0.4, z0 - 0.2, z1 + 0.2, out + 0.05, n); f.arch(PANE, t, w, z0, z1, out + 0.1, n); } else { f.panel(frame, t - w / 2 - 0.2, t + w / 2 + 0.2, z0 - 0.2, z1 + 0.2, out + 0.05); f.panel(PANE, t - w / 2, t + w / 2, z0, z1, out + 0.1); }
  if (w > 0.9) f.panel(bars, t - 0.045, t + 0.045, z0, z1 - (arch ? 0.1 : 0), out + 0.13); f.panel(bars, t - w / 2, t + w / 2, z1 - (arch ? w / 2 : (z1 - z0) * 0.35) - 0.04, z1 - (arch ? w / 2 : (z1 - z0) * 0.35) + 0.04, out + 0.13);
};

// ---------------------------------------------------------------- The City Museum, the old southern town hall: three white wings round a courtyard
async function museum() {
  const W = "paint #e4e0d6", S = "stone #b9b2a5", c = start([-30.5, -723], -76.4, { trim: S }), { s, P, x, front } = c, BAR = "paint #8a6a40";
  const ring = [[-25.5, -22.6], [25.4, -22.6], [25.4, 22.1], [12.6, 22.2], [12.5, -5.6], [-12.6, -5.2], [-12.6, 22.1], [-25.4, 22.6]], E = 11.6;
  ring.forEach((p, i) => { const f = front(p, ring[(i + 1) % 8]), yard = i >= 3 && i <= 5; f.panel(W, 0, f.long, 1.4, E); f.slab(S, 0, f.long, BASE, 1.4, 0, 0.2); f.slab(S, -0.3, f.long + 0.3, E - 0.6, E, 0, 0.6); f.slab(S, 0, f.long, 5, 5.3, 0, 0.12); const n = Math.round(f.long / 3.6);
    for (const t of spread(n, 0.6, f.long - 0.6)) { if (yard) { f.arch(S, t, 2.8, 0, 4.4, 0.05, 8); f.arch(DARK, t, 2.2, 0, 4.1, 0.1, 8); } else pane(f, S, BAR, t, 2.2, 4.2, 1.2); pane(f, S, BAR, t, 6.2, 8.9, 1.3, 0, yard && i === 4 && Math.abs(t - f.long / 2) < 1); } });
  // Black hipped roofs: the back wing, and one over each side wing
  x.tiers(BLACK, [-25.5, 25.5, -22.6, -5.4], [[E, -0.6], [E + 1.6, 2.4], [E + 4.6, 8.2]]);
  for (const [u0, u1] of [[-25.5, -12.6], [12.6, 25.4]]) { const m = (u0 + u1) / 2, a = P(m, -14, E + 4), b = P(m, 18.4, E + 4), q = x.rect(u0 - 0.6, u1 + 0.6, -10, 22.8, E); s.quad(BLACK, q[1], q[2], b, a); s.quad(BLACK, q[3], q[0], a, b); s.tri(BLACK, q[2], q[3], b); x.tiers("brick #6b4438", [m - 0.7, m + 0.7, 4, 5.4], [[E + 2, 0], [E + 5.4, 0]]); }
  { const f = front([-9, -14], [9, -14]); f.box(W, 9, 16, E + 2.6, E + 5, -3, 3); f.box(BLACK, 9, 16.8, E + 5, E + 5.4, -3.4, 3.4); for (const t of spread(9, 1.4, 16.6)) f.panel(PANE, t - 0.45, t + 0.45, E + 3.2, E + 4.5, 3.05); }
  // The portal toward the hill
  { const f = front([-25.5, -22.6], [25.4, -22.6]), m = f.long / 2; f.slab(S, m - 1.9, m + 1.9, 0, 4.6, 0, 0.6); x.gable(f, S, m - 2.4, m + 2.4, 4.6, 6, 0, 0.8); f.arch(DARK, m, 1.8, 0, 3.6, 0.65); }
  await c.save({ far: 200, id: "stadsmuseet", name: "Stockholm City Museum", building: "w37265277", source: SELF, credit: CREDIT, open: true });
}

// ---------------------------------------------------------------- Mosebacke Water Tower
async function tower() {
  const B = "brick #a5492f", S = "ashlar #8b8166", c = start([204.8, -912.8], 0, { trim: S }), { s, x, front } = c;
  x.turned(S, 0, 0, [[BASE, 5.7], [0.4, 5.6], [0.8, 5.3], [4.6, 5], [5.2, 4.6]]); x.turned(B, 0, 0, [[5, 4.55], [7.6, 4.5]]); x.turned(GREEN, 0, 0, [[7.5, 4.75], [8.1, 4.4]]); x.turned(B, 0, 0, [[8, 4.3], [22, 4]]); x.turned("brick #6f3527", 0, 0, [[21.8, 4.1], [22.4, 4.5], [23, 4.5], [23, 4.2]]); x.turned(B, 0, 0, [[23, 4.2], [28.4, 4.2]]); x.turned("stone #b9ab98", 0, 0, [[25, 4.3], [25.4, 4.3]]); x.turned("stone #8d8478", 0, 0, [[28.2, 4.6], [28.9, 4.6]]); x.turned(GREEN, 0, 0, [[28.9, 4.2], [30, 0.4]]);
  const low = ring8(0, 0, 4.2), up = ring8(0, 0, 4.2); low.forEach((p, i) => { const f = front(p, low[(i + 1) % 8]), m = f.long / 2; for (const t of [m - 0.5, m + 0.5]) f.panel(DARK, t - 0.14, t + 0.14, 16.4, 19.8, 0.1); for (const t of spread(4, 0.4, f.long - 0.4)) f.panel(DARK, t - 0.13, t + 0.13, 26, 27.6, 0.12); pane(f, "stone #b9ab98", DARK, m, 5.7, 7, 0.8, 0.35, true); if (i === 5) { f.slab("stone #b0a68f", m - 1, m + 1, 0, 3.6, 0.6, 1.5); f.panel("paint #8a5a2e", m - 0.65, m + 0.65, 0, 2.6, 1.55); } });
  for (const [u, v] of up) { x.turned(B, u, v, [[27.6, 0.62], [30.2, 0.62]], 8); x.turned("stone #b9ab98", u, v, [[29.2, 0.68], [29.5, 0.68]], 8); x.turned("stone #8d8478", u, v, [[30.2, 0.78], [30.7, 0.7], [31.4, 0.35], [31.6, 0.05]], 8); } s.bar("metal #55585a", c.P(0, 0, 29.6), c.P(0, 0, 36), 0.12);
  await c.save({ far: 260, id: "mosebacke-water-tower", name: "Mosebacke Water Tower", building: "w37278804", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- Laurinska huset: brick over white plaster, with three domed corner towers
async function laurin() {
  const B = "brick #a9563f", W = "stone #d9d3c6", R = "slate #44494c", c = start([-433.8, -630], -174.5, { trim: W }), { s, P, x, g, front } = c, E = 19.4;
  const ring = [[-23, -10.9], [-21.7, -13], [-20.2, -13.7], [27, -13.4], [27.3, 0.4], [15.3, 0.5], [14.6, 9.1], [0, 9], [0.2, 0.9], [-11.8, 1.1], [-12.1, 13.7], [-26.2, 13.5], [-27.3, 12.1]];
  ring.forEach((p, i) => { const f = front(p, ring[(i + 1) % ring.length]); f.panel(W, 0, f.long, 0, 7.6); f.panel("ashlar #9c958a", 0, f.long, BASE * 3, 0); f.panel(B, 0, f.long, 7.6, E); f.slab(W, 0, f.long, 7.3, 7.8, 0, 0.2); f.slab(W, -0.2, f.long + 0.2, E - 0.7, E, 0, 0.6); f.slab(W, 0, f.long, 15, 15.3, 0, 0.12); if (f.long < 4) return;
    for (const t of spread(Math.max(1, Math.round(f.long / 3.4)), 0.4, f.long - 0.4)) { pane(f, W, "paint #59605f", t, 1.2, 3.2, 1.3); pane(f, W, "paint #59605f", t, 4.6, 6.6, 1.3); pane(f, W, "paint #59605f", t, 8.7, 11, 1.4); pane(f, W, "paint #59605f", t, 12.2, 14.2, 1.4); pane(f, W, "paint #59605f", t, 16, 17.9, 1.2); } });
  g.roof(R, ring, [[E, -0.5], [E + 3.4, 1.6], [E + 4.4, 3.4]]);
  // Stepped gables toward the water, and balconies
  { const f = front([-20.2, -13.7], [27, -13.4]); for (const t of [12, 24, 37]) { f.box(B, t, 4.4, E, E + 2.4, -1.4, 0.15); x.gable(f, B, t - 2.2, t + 2.2, E + 2.4, E + 4.6, -1.4, 0.15); f.box(W, t, 5, E + 2.1, E + 2.5, -1.5, 0.35); pane(f, W, "paint #59605f", t - 0.9, E + 0.5, E + 1.9, 0.9, 0.15); pane(f, W, "paint #59605f", t + 0.9, E + 0.5, E + 1.9, 0.9, 0.15); } for (const [t, z] of [[18, 8.2], [31, 8.2], [31, 11.7]]) { f.box("stone #a9a396", t, 4.4, z - 0.3, z, 0, 1.3); f.panel("metal #2f3133", t - 2.2, t + 2.2, z, z + 0.95, 1.3); } }
  const turret = (u, v, r, top, dome, tip, m, n = 12) => { x.turned(W, u, v, [[BASE * 3, r + 0.1], [7.6, r + 0.1]], n); x.turned(B, u, v, [[7.6, r], [top, r]], n); for (const z of [7.4, 15, top - 0.6]) x.turned(W, u, v, [[z, r + 0.2], [z + 0.45, r + 0.25]], n); const q = ring8(u, v, r, n); q.forEach((p, i) => { if (i % 2) return; const f = front(p, q[(i + 1) % n]); for (const [a, b] of [[4.6, 6.6], [8.8, 11], [12.2, 14.2], [16.2, 18.2], [top - 3, top - 1.2]]) pane(f, W, "paint #59605f", f.long / 2, a, b, Math.min(1.1, f.long - 0.5), a < 7 ? 0.15 : 0); });
    x.turned(m, u, v, [[top, r + 0.7], [top + 0.5, r + 0.3], [top + dome * 0.4, r * 0.98], [top + dome * 0.72, r * 0.68], [top + dome, r * 0.28], [top + dome + 1.4, r * 0.26], [top + dome + 1.8, r * 0.34]], n); x.turned(GREEN, u, v, [[top + dome + 1.7, r * 0.3], [tip, 0.05]], 8); };
  turret(-20.4, -10.6, 4.3, 24.4, 5.4, 41, "copper #57504a", 14); turret(24.2, -10.6, 3.2, 22.4, 3.8, 33, "copper #57504a"); turret(-23.6, 10.4, 3.4, 22.8, 4, 34, GREEN);
  await c.save({ far: 420, id: "laurinska-huset", name: "Laurinska huset", building: "w37293917", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- Mariahissen: red-brown brick with pointed gables and a lantern with a tall spire
async function lift() {
  const B = "brick #7d4236", W = "stone #a88371", R = "slate #35383a", c = start([-415.2, -596.9], 173.3, { trim: W }), { s, P, x, g, front } = c, E = 17;
  const ring = [[-21.4, -12.5], [21.4, -12.5], [20.5, 12.5], [-0.9, 10], [-2.3, 8.9], [-20.5, 1.2]], LOW = Math.min(...ring.map((p) => c.land(...p))) - 1, F = LOW + 1;
  ring.forEach((p, i) => { const f = front(p, ring[(i + 1) % ring.length]); f.panel(B, 0, f.long, LOW, E); f.slab(W, 0, f.long, E - 0.6, E, 0, 0.45); f.slab(W, 0, f.long, F + 6, F + 6.4, 0, 0.2); if (f.long < 6) return;
    for (const t of spread(Math.round(f.long / 3), 0.5, f.long - 0.5)) { if (i === 0) { f.arch(W, t, 2.5, F, F + 5.2, 0.05, 6); f.arch(DARK, t, 2, F, F + 4.9, 0.1, 6); } for (let z = F + 7.4; z < E - 4; z += 3.6) pane(f, W, DARK, t, z, z + 2.3, 1.5, 0, false); pane(f, W, DARK, t, E - 3.6, E - 1.1, 1.5, 0, true); } });
  g.roof(R, ring, [[E, -0.3], [E + 5.4, 4], [E + 6, 5.2]]);
  { const f = front([-21.4, -12.5], [21.4, -12.5]); for (const [t, w, h] of [[4, 6, 7.6], [13.4, 4, 4.6], [21.4, 4, 4.6], [29.4, 4, 4.6], [38.8, 6, 6.4]]) { x.gable(f, B, t - w / 2, t + w / 2, E, E + h, -3, 0.25); f.band(W, [[t - w / 2, E], [t, E + h + 0.2], [t + w / 2, E]], 0.16, -0.3, 0.4); pane(f, W, DARK, t, E + 0.4, E + 0.4 + h * 0.42, w * 0.22, 0.25, true); }
    for (const t of [0.4, 8, 17.4, 25.4, 34.4, 42.4]) { f.lathe(B, t, 0.1, [[E - 3, 0.1], [E - 2, 0.55], [E + 2.2, 0.55]], 8); f.lathe(R, t, 0.1, [[E + 2.2, 0.75], [E + 6.4, 0.04]], 8); } }
  const m = [-1.6, -3]; for (const f of Object.values(x.box4(m[0] - 2.2, m[0] + 2.2, m[1] - 2.2, m[1] + 2.2))) { f.panel(R, 0, 4.4, E + 4, E + 11.4); for (const t of [1.2, 2.2, 3.2]) f.arch(DARK, t, 0.6, E + 7.4, E + 10.4, 0.06, 6); f.slab(R, -0.3, 4.7, E + 11, E + 11.4, 0, 0.4); } x.tiers(R, [m[0] - 2.2, m[0] + 2.2, m[1] - 2.2, m[1] + 2.2], [[E + 11.4, -0.5], [E + 13.6, 1], [E + 21.4, 2.14]]); s.bar(R, P(...m, E + 21), P(...m, E + 25), 0.1);
  await c.save({ far: 300, id: "mariahissen", name: "Mariahissen", building: "w316570736", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- Södra Teatern: a long yellow front with arched windows
async function theatre() {
  const Y = "paint #e3c98f", W = "stone #d9d0b8", c = start([153.9, -864.9], 104.6, { trim: W }), { g, front } = c, E = 16.4;
  const main = [[-12.2, 21.2], [-12.3, -21.2], [11.4, -21.2], [12.3, -15.7], [11.5, -12.9], [6.3, -13.1], [6.4, 1.3], [10.1, 1.4], [10, 21.1]];
  main.forEach((p, i) => { const f = front(p, main[(i + 1) % main.length]), show = i === 0; f.panel(Y, 0, f.long, 4.6, E); f.panel(W, 0, f.long, 0, 4.6); f.panel("ashlar #9c958a", 0, f.long, BASE * 3, 0); f.slab(W, 0, f.long, 4.4, 4.9, 0, 0.3); f.slab(W, 0, f.long, 9.6, 9.9, 0, 0.2); f.slab(W, -0.3, f.long + 0.3, E - 0.8, E, 0, 0.8); if (f.long < 5) return;
    for (const t of spread(Math.round(f.long / 3.8), 0.4, f.long - 0.4)) { pane(f, W, "paint #6a5236", t, 1.2, 3.4, 1.4); pane(f, W, "paint #6a5236", t, 5.8, 9, 1.7, 0, true, 8); if (show) f.slab(W, t - 1.3, t + 1.3, 5.2, 5.5, 0, 0.25); pane(f, W, "paint #6a5236", t, 10.7, 12.6, 1.4); pane(f, W, "paint #6a5236", t, 13.4, 14.8, 1.3); }
    if (show) { const m = f.long / 2; f.slab(W, m - 6, m + 6, 3.9, 4.4, 0, 2.4); for (const t of spread(5, m - 6.6, m + 6.6)) f.lathe(W, t, 2, [[0, 0.32], [0.3, 0.26], [3.6, 0.22], [3.9, 0.32]], 8); f.panel(DARK, m - 5.4, m + 5.4, 0, 3.2, 0.2); } });
  g.roof(BLACK, main, [[E, -0.7], [E + 2.2, 3], [E + 3, 4.4]]);
  await c.save({ far: 150, id: "sodra-teatern", name: "Södra Teatern", building: "w27738885", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- Fotografiska, the old customs hall on the quay: a tall brick block and a long low hall
async function customs() {
  const B = "brick #b0623f", W = "stone #c4ab8c", R = "metal #3a3d3f", BAR = "paint #2f3a35", c = start([803.3, -925], 169.5, { trim: W }), { P, s, x, front } = c, U = 64.5, V = 8.9, H = 17.2, L = 8.2;
  const tall = x.box4(-U, -30, -V, V); for (const [n, f] of Object.entries(tall)) { f.panel(B, 0, f.long, 0.8, H); f.slab(W, 0, f.long, BASE, 0.8, 0, 0.2); f.slab(W, 0, f.long, 12.6, 13, 0, 0.15); f.slab(R, -0.5, f.long + 0.5, H - 0.3, H, 0, 0.9); const k = Math.round(f.long / 4.2);
    if (n === "E") for (const t of spread(k, 0, f.long)) { f.panel(B, t - 1.6, t + 1.6, 0.8, 1, 0.01); } for (const t of spread(k, 0.5, f.long - 0.5)) { pane(f, W, BAR, t, 1, 3.6, 2, 0, false); pane(f, W, BAR, t, 5, 7.8, 2, 0, true, 8); for (const j of [-0.8, 0.8]) pane(f, W, BAR, t + j, 9.4, 11.6, 1); for (const j of [-0.8, 0.8]) pane(f, W, BAR, t + j, 13.6, 15.4, 1, 0, true); } }
  x.tiers(R, [-U, -30, -V, V], [[H, -0.8], [H + 3.4, 6], [H + 3.8, 7.6]]); for (const j of [-1, 1]) x.tiers(B, [-U + 0.2, -U + 3.4, j * 4 - 1.6, j * 4 + 1.6], [[H - 0.5, 0], [H + 2, 0]]);
  // The long hall, with a band of windows in its roof
  for (const f of [front([-30, -V], [44, -V]), front([44, V], [-30, V])]) { f.panel(B, 0, 74, 0.8, L); f.slab(W, 0, 74, BASE, 0.8, 0, 0.2); f.slab(R, 0, 74, L - 0.2, L + 0.2, 0, 0.5); for (const t of spread(17, 0, 74)) { pane(f, W, "paint #2f4a40", t, 0, 3.4, 2.2); pane(f, W, BAR, t, 4.8, 7, 2, 0, false); f.slab(B, t - 2.18 - 0.25, t - 2.18 + 0.25, 0.8, L - 0.3, 0, 0.18); } }
  s.quad(R, P(-30, -V - 0.5, L + 0.2), P(44, -V - 0.5, L + 0.2), P(44, -6.6, L + 1.2), P(-30, -6.6, L + 1.2)); s.quad(R, P(44, V + 0.5, L + 0.2), P(-30, V + 0.5, L + 0.2), P(-30, 6.6, L + 1.2), P(44, 6.6, L + 1.2));
  for (const f of [front([-30, -6.6], [44, -6.6]), front([44, 6.6], [-30, 6.6])]) { f.panel(R, 0, 74, L + 1, L + 3.6); for (const t of spread(26, 0, 74)) f.panel("glass #aab6ba", t - 1, t + 1, L + 1.5, L + 3.1, 0.06); } x.ridge("metal #8f908b", -30, 44, -7, 7, L + 3.6, L + 5.4);
  // The west wing, with its little gable house and chimney
  for (const f of Object.values(x.box4(44, U, -V, V))) { f.panel(B, 0, f.long, 0.8, 9.4); f.slab(W, 0, f.long, BASE, 0.8, 0, 0.2); f.slab(R, -0.3, f.long + 0.3, 9.1, 9.4, 0, 0.7); for (const t of spread(Math.round(f.long / 3.4), 0.4, f.long - 0.4)) { pane(f, W, BAR, t, 1.2, 3.6, 1.6); pane(f, W, BAR, t, 5, 7.8, 1.6, 0, true); } } x.tiers(R, [44, U, -V, V], [[9.4, -0.6], [12, 5], [13.6, 5], [14.6, 7.6]]); x.tiers(B, [46, 47.8, 3, 4.8], [[9, 0], [18.4, 0.1]]);
  // The canopy along the quay
  { const f = front([-U, -V], [U, -V]); f.slab(R, 0, 129, 4.1, 4.35, 0, 3); for (const t of spread(22, 0, 129)) f.box(R, t, 0.16, 0, 4.1, 2.6, 2.76); }
  await c.save({ far: 260, id: "fotografiska", name: "Fotografiska", building: "w40153273", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- The mosque, in a power station from 1903: a light front, a dome and a minaret, and the old brick hall behind
async function mosque() {
  const C = "paint #d9ccb0", B = "brick #a0583f", W = "stone #cfc3a9", c = start([201.2, -1154.2], -165.5, { trim: W }), { s, P, x, front } = c;
  for (const f of Object.values(x.box4(24.2, 35.5, -12.9, 12.7))) { f.panel(C, 0, f.long, BASE * 2, 11.2); f.slab(GREEN, -0.3, f.long + 0.3, 11.2, 11.6, -0.3, 0.6); f.slab(C, 0, f.long, 10.5, 11.2, 0, 0.35); const k = Math.max(1, Math.round(f.long / 6)); for (const t of spread(k, 0.4, f.long - 0.4)) for (const j of [-0.8, 0.8]) { pane(f, W, "paint #7c6446", t + j, 1.6, 4, 1, 0, true); pane(f, W, "paint #7c6446", t + j, 6.4, 9, 1, 0, true); } }
  { const f = front([35.5, -12.9], [35.5, 12.7]), m = f.long / 2; f.slab(C, m - 2.6, m + 2.6, 0, 6, 0, 0.5); f.arch(W, m, 4.4, 0, 5.2, 0.55, 12); f.arch(DARK, m, 3.6, 0, 4.6, 0.6, 12); }
  x.tiers(BLACK, [24.2, 35.5, -12.9, 12.7], [[11.6, 0], [13, 4]]);
  x.turned(C, 28.8, -0.2, [[11.6, 4.5], [14, 4.5]], 20); x.turned(BLACK, 28.8, -0.2, [[14, 4.9], [14.3, 4.6], [15.4, 4.1], [16.4, 3], [17.1, 1.4], [17.3, 1]], 20); const q = ring8(28.8, -0.2, 4.55, 10); q.forEach((p, i) => { const f = front(p, q[(i + 1) % 10]); pane(f, W, "paint #7c6446", f.long / 2, 12.2, 13.5, 0.7, 0, true); });
  x.turned(C, 28.8, -0.2, [[17, 1], [19, 0.95]], 10); for (const p of ring8(28.8, -0.2, 0.9, 8)) s.bar("metal #3d3a36", P(...p, 19), P(28.8 + (p[0] - 28.8) * 1.35, -0.2 + (p[1] + 0.2) * 1.35, 21.6), 0.08); x.turned("copper #57504a", 28.8, -0.2, [[21.5, 1], [21.6, 1.6], [21.9, 1.6], [22.1, 1.1], [24, 0.85], [26.6, 0.08]], 12); s.bar("gold #c79b45", P(28.8, -0.2, 26.5), P(28.8, -0.2, 27.8), 0.08);
  // The brick hall
  for (const f of [front([-35.5, -12.7], [24.2, -12.7]), front([24.2, 10], [-35.4, 10]), front([-35.4, 10], [-35.6, -12.7])]) { f.panel(B, 0, f.long, 1, 9.4); f.slab("ashlar #9c958a", 0, f.long, BASE * 2, 1, 0, 0.2); f.slab(W, 0, f.long, 8.8, 9.4, 0, 0.45); for (const t of spread(Math.round(f.long / 5.2), 0.5, f.long - 0.5)) { f.box(B, t - 2.5, 0.8, 1, 8.8, 0, 0.35); pane(f, W, "paint #3a3f3c", t, 2.2, 7.4, 2.4, 0, true, 10); } }
  x.ridge(BLACK, -36, 24.4, -13.3, 10.6, 9.4, 14.6, 5, 0, B); { const f = front([-32, -1.3], [21, -1.3]); f.box(BLACK, 26, 40, 13.4, 15.4, -2.6, 2.6); for (const k of [2.65]) for (const t of spread(16, 6, 46)) f.panel(PANE, t - 0.9, t + 0.9, 14.1, 15.1, k); }
  await c.save({ far: 320, id: "stockholm-mosque", name: "Stockholm Mosque", building: "w37079917", source: SELF, credit: CREDIT });
}

// ---------------------------------------------------------------- The tall chimney behind Münchenbryggeriet, the old brewery
async function chimney() {
  const c = start([-1101.7, -655.9], 0, {}), { x } = c, B = "brick #8f4a36";
  x.turned(B, 0, 0, [[BASE, 2.4], [6, 2.3], [6.4, 2.1], [42, 1.35], [43, 1.6], [44.4, 1.6], [45, 1.3]], 16); for (const z of [14, 24, 34]) x.turned("metal #55504a", 0, 0, [[z, 2.18 - z * 0.0205], [z + 0.25, 2.18 - z * 0.0205]], 16); x.turned("paint #26292b", 0, 0, [[44.9, 1.3], [45, 0.02]], 16);
  await c.save({ far: 80, id: "munchenbryggeriet-chimney", name: "Münchenbryggeriet chimney", building: "n11752125847", source: SELF, credit: CREDIT });
}

const DRAW = { museum, tower, laurin, lift, theatre, customs, mosque, chimney }, only = process.argv.slice(2);
for (const [name, draw] of Object.entries(DRAW)) if (!only.length || only.includes(name)) await draw();
