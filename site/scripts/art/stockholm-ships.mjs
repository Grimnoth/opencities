// The ships and boats at Stockholm's quays: the moored ships at Söder Mälarstrand, Riddarholmen, Skeppsholmen and Djurgården, which had been drawn as houses, and small boats at the piers around Södermalm, Långholmen and Reimersholme.
// Run with: node site/scripts/art/stockholm-ships.mjs [id of one model]. A ship keeps the outline it has on OpenStreetMap. Heights, colors and rigging are estimated from photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { overpass } from "../../../packages/opencities/src/builder/net.mjs";
import { kit, read } from "./stockholm-kit.mjs";
import { shore } from "./stockholm-shore.mjs";
import { LAKE, SEA } from "./stockholm-slussen-plan.mjs";

const { abs, hypot, max, min, round, sin, cos, PI } = Math, only = process.argv[2], scene = read("scene.json"), { center } = read("place.json"), { to } = project(center), ground = groundFrom(scene.hills), wetAt = shore(scene);
const SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm.mjs", CREDIT = "Landmark drawings for OpenCities, by jgerell";
const C = { white: "paint #eceae4", black: "paint #24282c", blue: "paint #2f5f93", red: "paint #9c2f28", buff: "paint #cfae62", deck: "wood #a58a66", roof: "paint #b9bcb8", glass: "glass #38424a", wood: "wood #8a5228", pale: "wood #b57a3c", steel: "metal #8b9296", rig: "paint #55524c", orange: "paint #d5672c", green: "paint #3f6b4c", plank: "wood #9a8a74", board: "wood #8c7d69", pile: "wood #5f5142", keel: "paint #6d3a32" };
/** A number that is always the same for the same spot. */
const chance = (x, y) => Math.abs(sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1, pick = (l, r) => l[Math.floor(r * l.length) % l.length];
const at = (list, t) => { const i = list.findIndex(([a]) => a >= t); if (i <= 0) return (i ? list.at(-1) : list[0])[1]; const [[a, p], [b, q]] = [list[i - 1], list[i]]; return p + ((q - p) * (t - a)) / (b - a); };
/** Where each ship lies on OpenStreetMap, in meters from the map's center. The map has no bows. Photos show them for Martha, Rygerfjord, Af Chapman and Sankt Erik, and the other hulls narrow toward theirs. */
const LIES = {
  w617242161: { stern: [-1178.5, -540.5], bow: [-1127, -539.5], wide: 9.4 }, w102774225: { stern: [-1104.1, -536.6], bow: [-1036.6, -531.6], wide: 11 }, w156514446: { stern: [-885.5, -536.4], bow: [-933, -537.9], wide: 8.2 },
  w156514448: { stern: [-882.5, -538.1], bow: [-823.5, -536.6], wide: 9.9 }, w156514456: { stern: [-734.5, -533.8], bow: [-689.5, -532.3], wide: 8 }, w156514466: { stern: [-737.5, -542.5], bow: [-688.5, -538.3], wide: 4.6 },
  w156514459: { stern: [-641.6, -538.3], bow: [-681.6, -535.8], wide: 8.9 }, w156514454: { stern: [-634.5, -537.4], bow: [-603, -536.9], wide: 7 }, w156514464: { stern: [-595, -536.6], bow: [-562.5, -534.6], wide: 8.8 },
  w31789016: { stern: [-476.8, -266.9], bow: [-539.8, -227.9], wide: 10.4 }, w27742012: { stern: [498, -138.5], bow: [482, -65], wide: 11.4 }, w33100800: { stern: [1080.5, 67.3], bow: [1102, 122.8], wide: 15 }, w33101360: { stern: [1079.9, 120.8], bow: [1050.4, 134.3], wide: 7.4 },
};
const lies = (id) => { const { stern: a, bow: b, wide } = LIES[id], long = hypot(b[0] - a[0], b[1] - a[1]); return { from: a, u: [(b[0] - a[0]) / long, (b[1] - a[1]) / long], long, wide }; };

/** Half the width of a hull along its length, from the stern (0) to the bow (1). */
const FULL = [[0, 0.62], [0.03, 0.8], [0.1, 0.95], [0.25, 1], [0.68, 1], [0.8, 0.86], [0.9, 0.54], [0.96, 0.25], [1, 0.02]];
/** Tools for one ship. s runs from its stern to its bow, t to its left, and heights count from the water. */
function ship(c, o, water) {
  const V = [-o.u[1], o.u[0]], lift = water + 5 - ground([c.o[0] * 2, c.o[1] * 2]), P = (s, t, z) => c.P(o.from[0] + o.u[0] * s + V[0] * t - c.o[0], o.from[1] + o.u[1] * s + V[1] * t - c.o[1], z + lift), S = c.s, L = o.long, half = (s) => (o.wide / 2) * at(o.line ?? FULL, s / L);
  const d = {
    P, L, half,
    /** The hull: a band of color from height to height, each given along the ship. It leans out toward the bow. */
    hull(m, low, high, out = 0, n = 22) { const lean = (s, z) => 1 - (s > L * 0.72 ? 0.35 : 0.06) * max(0, 1 - z / 4); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const [a, b] = [(L * i) / n, (L * (i + 1)) / n], q = (s, z) => P(s, e * (half(s) * lean(s, z) + out), z), l = [q(a, low(a)), q(b, low(b)), q(b, high(b)), q(a, high(a))]; S.quad(m, ...(e < 0 ? l : l.reverse())); } const [y0, y1] = [low(0), high(0)], w = half(0); S.quad(m, P(0, w * lean(0, y0), y0), P(0, -w * lean(0, y0), y0), P(0, -w * lean(0, y1), y1), P(0, w * lean(0, y1), y1)); },
    deck(m, z, n = 22) { for (let i = 0; i < n; i++) { const [a, b] = [(L * i) / n, (L * (i + 1)) / n], k = (s) => half(s) * 0.98; S.quad(m, P(a, -k(a), z(a)), P(b, -k(b), z(b)), P(b, k(b), z(b)), P(a, k(a), z(a))); } },
    /** A house on deck, no wider than the hull, with a rounded front. */
    house(m, a, b, w, z0, z1, { top = C.roof, eave = 0.25, front = 0.6 } = {}) { const k = (s) => min(w / 2, half(s) - 0.35), ring = (z, x = 0) => [[a - x, -k(a) - x], [b - x * 0, -k(b) * 0.92 - x], [b + front + x, -k(b) * 0.5], [b + front + x, k(b) * 0.5], [b, k(b) * 0.92 + x], [a - x, k(a) + x]].map(([s, t]) => P(s, t, z)); S.skin(m, [ring(z0), ring(z1)], { cap: false }); S.skin(top, [ring(z1, eave), ring(z1 + 0.14, eave)], { base: true }); },
    /** Windows along both sides, `out` from the middle. */
    panes(a, b, w, z, { step = 1.9, wide = 0.95, tall = 0.8, m = C.glass } = {}) { const n = max(1, round((b - a) / step)); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const s = a + ((b - a) * (i + 0.5)) / n, t = (q) => e * (min(w / 2, w > 50 ? half(q) : half(q) - 0.35) + 0.04), l = [P(s - wide / 2, t(s - wide / 2), z), P(s + wide / 2, t(s + wide / 2), z), P(s + wide / 2, t(s + wide / 2), z + tall), P(s - wide / 2, t(s - wide / 2), z + tall)]; S.quad(m, ...(e < 0 ? l : l.reverse())); } },
    round(m, s, t, list, n = 10) { S.skin(m, list.map(([z, r, back = 0]) => Array.from({ length: n }, (_, i) => P(s - back + r * cos((i / n) * 2 * PI), t + r * sin((i / n) * 2 * PI), z)))); },
    bar(m, a, b, w) { S.bar(m, P(...a), P(...b), w); },
    rail(a, b, w, z, m = C.white) { const n = max(1, round((b - a) / 2.6)), t = (s) => min(w / 2, half(s) - 0.12); for (const e of [-1, 1]) for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n; d.bar(m, [s, e * t(s), z(s)], [s, e * t(s), z(s) + 1.05], 0.06); if (i < n) { const q = a + ((b - a) * (i + 1)) / n; for (const h of [0.55, 1.05]) d.bar(m, [s, e * t(s), z(s) + h], [q, e * t(q), z(q) + h], 0.05); } } },
    lifeboat(s, t, z) { S.skin(C.orange, [0, 0.45, 0.9].map((h, i) => [[-2.6, 0], [-1.7, -0.8], [1.7, -0.8], [2.6, 0], [1.7, 0.8], [-1.7, 0.8]].map(([x, y]) => P(s + x * [0.7, 0.95, 1][i], t + y * [0.4, 0.9, 1][i], z + h))), { base: true }); for (const x of [-1.8, 1.8]) d.bar(C.white, [s + x, t, z - 0.6], [s + x, t, z + 1.6], 0.12); },
    mast(s, z0, z1, r, m = C.white, stays = true) { d.round(m, s, 0, [[z0, r], [z1, r * 0.55]], 7); if (stays) for (const e of [-1, 1]) d.bar(C.rig, [s - 2.2, e * half(s) * 0.9, z0], [s, 0, z1 * 0.94], 0.05); },
  };
  return d;
}
/** A passenger ship that lies moored as a hotel. The numbers are shares of its length. */
function liner(c, o, water, { hull = C.white, band = C.white, line = 0, decks = 2, a = 0.12, b = 0.72, free = 2.6, funnel, masts = [0.84], boats = true } = {}) {
  const d = ship(c, o, water), L = d.L, sheer = (s) => free + 1.7 * max(0, s / L - 0.55) ** 1.4 * 3 + 0.5 * max(0, 0.15 - s / L) * 4;
  d.hull(C.keel, () => -1.2, () => 0.15); d.hull(hull, () => 0.15, (s) => sheer(s) - 0.9); d.hull(band, (s) => sheer(s) - 0.9, (s) => sheer(s) + (s > L * 0.8 ? 0.9 : 0)); if (line) d.hull(line, (s) => sheer(s) - 1.05, (s) => sheer(s) - 0.88, 0.04);
  d.deck(C.deck, sheer); d.panes(L * 0.08, L * 0.86, 99, 1.05, { step: 2.4, wide: 0.42, tall: 0.42 });
  let z = free, [e0, e1] = [a, b]; for (let k = 0; k < decks; k++) { const w = o.wide - 0.5 - k * 1.5; d.house(C.white, L * e0, L * e1, w, z, z + 2.35); d.panes(L * e0 + 0.8, L * e1 - 0.4, w, z + 1); if (!k) z += 2.5; else z += 2.5; d.rail(L * e0 + 0.3, L * e1 - 0.4, w, () => z); e0 += 0.07; e1 -= 0.05; }
  // The bridge, with windows all around
  d.house(C.white, L * (e1 - 0.09), L * (e1 + 0.01), o.wide - 3, z, z + 2.3); d.panes(L * (e1 - 0.09) + 0.3, L * (e1 + 0.01), o.wide - 3, z + 1.05, { step: 1.2, wide: 1 }); const f = L * (e1 + 0.01) + 0.65, k = (o.wide - 3) / 4.4; c.s.quad(C.glass, d.P(f, k, z + 1.05), d.P(f, -k, z + 1.05), d.P(f, -k, z + 1.85), d.P(f, k, z + 1.85));
  if (funnel) { const s = L * ((e0 + e1) / 2 - 0.05); d.round(funnel, s, 0, [[z, 1.25], [z + 3.6, 1.1, 0.7]], 12); d.round(C.black, s - 0.7, 0, [[z + 3.6, 1.12], [z + 4.2, 1.08, 0.1]], 12); }
  if (boats) for (const e of [-1, 1]) d.lifeboat(L * (e0 + 0.05), e * (o.wide / 2 - 1.5), z + 0.7);
  masts.forEach((m) => d.mast(L * m, m > b ? sheer(L * m) : z, m > b ? 13 : z + 9, 0.22, hull === C.black ? C.buff : C.white)); d.rail(0.6, L * a - 0.3, 99, sheer); d.rail(L * b + 1.2, L * 0.8, 99, sheer);
}
/** A low boat with one long house on it, such as a restaurant boat. */
function lounge(c, o, water, { hull, house, top = C.roof, high = 2.5 }) {
  const d = ship(c, o, water), L = d.L, sheer = (s) => 1.35 + 1.1 * max(0, s / L - 0.7) * 2;
  d.hull(hull, () => -1, sheer); d.deck(C.deck, sheer); d.house(house, L * 0.08, L * 0.7, o.wide - 1, 1.35, 1.35 + high, { top, eave: 0.4 }); d.panes(L * 0.08 + 0.6, L * 0.7 - 0.3, o.wide - 1, 2.2, { step: 1.7, wide: 1.15, tall: 0.95 });
  d.house(house, L * 0.52, L * 0.62, o.wide * 0.45, 1.5 + high, 3.4 + high, { top }); d.panes(L * 0.52 + 0.2, L * 0.62 - 0.1, o.wide * 0.45, 2.3 + high, { step: 1.2, wide: 0.9, tall: 0.7 }); d.mast(L * 0.5, 1.5 + high, 8.5, 0.1, C.white, false); d.rail(L * 0.72, L * 0.93, 99, sheer); d.rail(0.3, L * 0.07, 99, sheer);
}
/** A coaster: a long low hold, a crane mast, and a house at the stern. */
function coaster(c, o, water, hull) {
  const d = ship(c, o, water), L = d.L, sheer = (s) => 2.5 + 3 * max(0, s / L - 0.78) * 2.6 + (s < L * 0.24 ? 0.6 : 0);
  d.hull(C.keel, () => -1.4, () => 0.5); d.hull(hull, () => 0.5, (s) => sheer(s) + 0.7); d.deck(C.deck, sheer); d.house(C.green, L * 0.3, L * 0.52, o.wide * 0.6, 2.5, 3.7, { front: 0.05 }); d.house(C.green, L * 0.58, L * 0.78, o.wide * 0.6, 2.5, 3.7, { front: 0.05 });
  d.house(C.white, L * 0.05, L * 0.25, o.wide - 1.6, 3.1, 5.6); d.panes(L * 0.06, L * 0.24, o.wide - 1.6, 4.1); d.house(C.white, L * 0.09, L * 0.23, o.wide - 3.4, 5.75, 8.1); d.panes(L * 0.1, L * 0.23, o.wide - 3.4, 6.8, { step: 1.3, wide: 1 }); d.round(C.blue, L * 0.09, 0, [[5.7, 1.1], [9, 0.95, 0.5]], 12); d.rail(L * 0.05, L * 0.24, o.wide - 1.6, () => 5.7);
  for (const s of [0.55, 0.83]) { d.mast(L * s, sheer(L * s), 14.5, 0.28, C.buff); d.bar(C.buff, [L * s - 0.3, 0, 4.4], [L * s - 11, 0, 9.5], 0.24); d.bar(C.rig, [L * s, 0, 14], [L * s - 11, 0, 9.5], 0.06); } d.lifeboat(L * 0.12, o.wide / 2 - 1.3, 6.4);
}
/** Af Chapman of 1888: a white full-rigged ship, three masts with six yards each. */
function rigged(c, o, water) {
  const d = ship(c, o, water), L = d.L, sheer = (s) => 4 + 2.4 * (s / L - 0.45) ** 2 * 4 + 0.6 * max(0, s / L - 0.8) * 3;
  d.hull(C.black, () => -1.4, () => 0.5); d.hull(C.white, () => 0.5, (s) => sheer(s) + 0.9); d.hull("gold #b9964a", (s) => sheer(s) - 0.15, (s) => sheer(s) - 0.02, 0.04); d.deck(C.deck, sheer); d.panes(L * 0.08, L * 0.9, 99, 2.6, { step: 2.6, wide: 0.36, tall: 0.36 });
  d.house(C.white, L * 0.1, L * 0.24, 5, 4.2, 6.6, { top: C.deck }); d.house(C.white, L * 0.36, L * 0.52, 5.4, 4, 6.4, { top: C.deck }); d.house(C.white, L * 0.66, L * 0.74, 5, 4, 6.4, { top: C.deck }); for (const [a, b] of [[0.1, 0.24], [0.36, 0.52], [0.66, 0.74]]) d.panes(L * a + 0.5, L * b - 0.5, 5.2, 5);
  const bow = sheer(L) + 0.6, tip = [L + 15, 0, bow + 6.2]; d.bar(C.white, [L - 3, 0, bow - 0.6], [L + 8, 0, bow + 3.2], 0.55); d.bar(C.white, [L + 7, 0, bow + 2.9], tip, 0.32); d.bar("gold #b9964a", [L - 0.6, 0, bow - 1.5], [L + 2, 0, bow + 0.1], 0.5);
  const M = [[0.2, 36, 0.78], [0.47, 43, 1], [0.75, 42, 0.97]];
  M.forEach(([p, top, k], n) => {
    const s = L * p, z = sheer(s); d.round(C.buff, s, 0, [[z, 0.42], [z + 14 * k, 0.36], [z + 14.2 * k, 0.28], [top, 0.09]], 8); d.round(C.white, s, 0, [[z + 13 * k, 1.1], [z + 13.25 * k, 1.1]], 8);
    [[11.5, 12.6], [18, 11], [20.6, 10.6], [26.5, 8.6], [29.2, 7.6], [34, 5.6]].forEach(([h, w]) => d.bar(C.white, [s + 0.45, -w * k, z + h * k], [s + 0.45, w * k, z + h * k], 0.3));
    for (const e of [-1, 1]) { for (const x of [-3.2, -2, -0.8]) d.bar(C.rig, [s + x, e * d.half(s) * 0.97, z + 0.9], [s, e * 0.5, z + 13.5 * k], 0.07); for (const x of [-4.6, -3.8]) d.bar(C.rig, [s + x, e * d.half(s) * 0.97, z + 0.9], [s, 0, z + 29 * k], 0.06); }
    const ahead = M[n + 1]; d.bar(C.rig, [s, 0, z + 28 * k], ahead ? [L * ahead[0], 0, sheer(L * ahead[0]) + 13] : tip, 0.06); d.bar(C.rig, [s, 0, z + 13.5 * k], ahead ? [L * ahead[0], 0, sheer(L * ahead[0]) + 1] : [L + 7, 0, bow + 3], 0.07);
  });
  d.bar(C.white, [L * 0.2 - 0.4, 0, 9], [L * 0.2 - 12, 0, 12.5], 0.28); d.rail(L * 0.03, L * 0.94, 99, (s) => sheer(s) + 0.9);
}

/** One small boat: `s` is its middle, `turn` its bearing, `kind` "motor", "sail" or "house". */
function small(c, [x, y], turn, long, kind, r, lift, wooden) {
  const [e, n] = [cos(turn), sin(turn)], w = long * (kind === "sail" ? 0.15 : 0.165), P = (a, b, z) => c.P(x + e * a - n * b - c.o[0], y + n * a + e * b - c.o[1], z + lift), S = c.s, h = kind === "sail" ? 0.85 : 0.75, k = [[-0.5, -0.75], [0.12, -1], [0.38, -0.6], [0.5, 0], [0.38, 0.6], [0.12, 1], [-0.5, 0.75]], ring = (z, g, f = 0) => k.map(([a, b]) => P(a * long * g, b * w * g, z + f * max(0, a) * 0.7));
  const hull = wooden ? pick([C.wood, C.pale, C.wood, C.white], r) : pick([C.white, C.white, C.white, C.blue, C.pale], r), cover = pick([C.blue, C.white, C.blue, C.red, C.white, C.green], (r * 7.3) % 1), box = (m, a, b, g, z0, z1, g1 = g * 0.85) => S.skin(m, [[z0, g, 0], [z1, g1, 0.3]].map(([z, q, i]) => [[a + i, -q], [b - i * 1.6, -q], [b - i * 1.6, q], [a + i, q]].map(([s, t]) => P(s, t, z))));
  S.skin(hull, [ring(-0.35, 0.84), ring(h, 1, 1)], { cap: false }); S.skin(C.deck, [ring(h - 0.08, 0.97, 1), ring(h - 0.06, 0.96, 1)]);
  if (kind === "sail") { box(C.white, -long * 0.12, long * 0.24, w * 0.6, h - 0.05, h + 0.5); const top = long * 1.25, m = long * 0.1; S.bar(C.steel, P(m, 0, h), P(m, 0, top), 0.13); S.bar(cover, P(m - 0.1, 0, h + 1), P(m - long * 0.42, 0, h + 0.95), 0.26); for (const q of [[long * 0.49, 0], [-long * 0.48, 0]]) S.bar(C.rig, P(q[0], q[1], h), P(m, 0, top * 0.98), 0.035); }
  else if (r < 0.62) box(cover, -long * 0.42, long * 0.2, w * 0.82, h - 0.05, h + 0.75, w * 0.4);
  else { box(wooden ? C.pale : C.white, -long * 0.12, long * 0.26, w * 0.68, h - 0.05, h + 0.85); box(C.glass, -long * 0.1, long * 0.22, w * 0.7, h + 0.3, h + 0.66, w * 0.66); }
}
const along = (line, step, draw) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]); if (long < 0.3) continue; const u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = max(1, round(long / step)); for (let k = 0; k < n; k++) draw([a[0] + (u[0] * long * k) / n, a[1] + (u[1] * long * k) / n], [a[0] + (u[0] * long * (k + 1)) / n, a[1] + (u[1] * long * (k + 1)) / n], u, k); } };
const DECK = 0.55, HALF = 1;
/** A wooden pier on piles, along its line on the map. Where it comes ashore, it lies on the ground. Piers that meet, and planks at a bend, differ by a few centimeters, so they don't flicker. */
function pier(c, line, which, water = LAKE) {
  const lift = water + 5 - ground([c.o[0] * 2, c.o[1] * 2]), P = (p, z) => c.P(p[0] - c.o[0], p[1] - c.o[1], z + lift), S = c.s, high = (p) => max(DECK, ground([p[0] * 2, p[1] * 2]) - 5 - water + 0.12);
  along(line, 4, (a, b, u, k) => {
    const side = (p, e, z) => P([p[0] - u[1] * HALF * e, p[1] + u[0] * HALF * e], z), up = (k % 2) * 0.015 + (which % 5) * 0.03, [y, z] = [high(a) + up, high(b) + up], ring = (d) => [side(a, -1, y - d), side(b, -1, z - d), side(b, 1, z - d), side(a, 1, y - d)];
    S.skin(k % 2 ? C.plank : C.board, [ring(0.28), ring(0)], { base: true }); if (k % 2 === 0) for (const e of [-1, 1]) S.bar(C.pile, side(a, e * 0.86, -1.6), side(a, e * 0.86, y + 0.16), 0.22);
  });
}
/** How far a spot is from the closest pier. */
const toPier = (p, lines) => { let best = Infinity; for (const l of lines) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], d = [b[0] - a[0], b[1] - a[1]], t = max(0, min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); best = min(best, hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t)); } return best; };
/** Boats side by side along a pier, wherever there is water for them, each with a mooring pole behind it. `taken` holds the ones that are there already, and `piers` all the lines that a boat must not lie across. */
function moor(c, line, taken, piers, { water = LAKE, sails = 0.5, wooden = false, full = 0.86 } = {}) {
  const lift = water + 5 - ground([c.o[0] * 2, c.o[1] * 2]); let n = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    for (const e of [-1, 1]) for (let s = 1.6; s < long - 1.2;) {
      const p = [a[0] + u[0] * s, a[1] + u[1] * s], r = chance(...p), l = 6.2 + 3.6 * chance(p[1], p[0]), v = [-u[1] * e, u[0] * e], spot = (d) => [p[0] + v[0] * d, p[1] + v[1] * d], mid = spot(l / 2 + HALF + 0.5);
      // Water under the whole boat, and a little around it, since the shore on the map is soft
      const ok = r < full && [1.2, 3.5, l * 0.6, l + 2, l + 4].every((d) => [-2.4, 0, 2.4].every((t) => { const q = spot(d); return wetAt([(q[0] + u[0] * t) * 2, (q[1] + u[1] * t) * 2]); })) && [0.15, 0.4, 0.7, 1].every((k) => toPier(spot(HALF + 0.5 + l * k), piers) > HALF + 0.45) && !taken.some((q) => hypot(q[0] - mid[0], q[1] - mid[1]) < (q[2] + l) * 0.5 * (abs(q[3][0] * v[0] + q[3][1] * v[1]) > 0.9 && abs((q[0] - mid[0]) * v[0] + (q[1] - mid[1]) * v[1]) < 3 ? 0.36 : 1));
      s += ok ? l * 0.33 + 1 + 0.5 * r : 1.5; if (!ok) continue; taken.push([...mid, l, v]); n++;
      small(c, mid, Math.atan2(-v[1], -v[0]) + (chance(s, r) < 0.3 ? PI : 0), l, chance(r, s) < sails ? "sail" : "motor", (r / full) % 1, lift, wooden);
      const q = spot(l + HALF + 1.4), w = l * 0.165 + 0.3, at = (z) => c.P(q[0] + u[0] * w - c.o[0], q[1] + u[1] * w - c.o[1], z + lift); c.s.bar(C.pile, at(-1), at(1.5), 0.2);
    }
  }
  return n;
}

/** The steam icebreaker Sankt Erik of 1915: a black hull, a white bridge and one tall funnel. */
function icebreaker(c, o, water) {
  const d = ship(c, o, water), L = d.L, sheer = (s) => 3.4 + 3 * max(0, s / L - 0.5) ** 1.6 * 2.6;
  d.hull(C.keel, () => -1.4, () => 0.4); d.hull(C.black, () => 0.4, (s) => sheer(s) + (s > L * 0.72 ? 1 : 0)); d.deck(C.deck, sheer); d.rail(0.5, L * 0.72, 99, sheer);
  d.house(C.white, L * 0.42, L * 0.63, 8.4, 3.6, 6.6); d.panes(L * 0.43, L * 0.62, 8.4, 5.2, { step: 1.6, wide: 0.9, tall: 0.6 }); d.house(C.white, L * 0.44, L * 0.62, 7.4, 6.7, 9.1); d.panes(L * 0.46, L * 0.62, 7.4, 7.8, { step: 1.2, wide: 0.95 }); d.house(C.white, L * 0.18, L * 0.36, 6, 3.6, 5.9, { top: C.pale });
  d.round("paint #dccfae", L * 0.4, 0, [[4, 1.75], [12.4, 1.55, 0.3]], 14); d.round(C.black, L * 0.4 - 0.3, 0, [[12.4, 1.58], [16, 1.5, 0.15]], 14); for (const e of [-1, 1]) d.lifeboat(L * 0.27, e * 4.6, 6.6); d.mast(L * 0.13, 3.6, 19, 0.24); d.mast(L * 0.72, sheer(L * 0.72), 27, 0.32);
}
/** The lightship Finngrundet of 1903: a red hull, and a lantern on a mast amidships. */
function lightship(c, o, water) {
  const d = ship(c, o, water), L = d.L, sheer = (s) => 2.5 + 1.1 * max(0, s / L - 0.6) * 2;
  d.hull(C.red, () => -1.2, (s) => sheer(s) + 0.6); d.deck(C.deck, sheer); d.house(C.white, L * 0.2, L * 0.42, 4, 2.5, 4.7); d.panes(L * 0.21, L * 0.42, 4, 3.5); d.house(C.white, L * 0.58, L * 0.7, 3.6, 2.7, 4.8); d.rail(0.4, L * 0.92, 99, (s) => sheer(s) + 0.5);
  d.round(C.red, L * 0.5, 0, [[2.6, 0.7], [9, 0.6]], 10); d.round(C.red, L * 0.5, 0, [[9, 1.2], [9.2, 1.2]], 10); d.round(C.glass, L * 0.5, 0, [[9.2, 0.95], [11, 0.95]], 10); d.round(C.red, L * 0.5, 0, [[11, 1.1], [12, 0.12]], 10); d.mast(L * 0.15, 2.6, 12, 0.16, C.pale); d.mast(L * 0.82, 3, 13, 0.16, C.pale);
}

const base = (o) => kit({ o, u: [1, 0] }), saved = { source: SELF, credit: CREDIT };
if (!only || only === "soder-malarstrand-ships") {
  const c = base([-850, -538]), go = (draw, id, ...more) => draw(c, lies(id), LAKE, ...more);
  go(liner, "w617242161", { hull: C.white, line: C.blue, a: 0.1, b: 0.74, masts: [0.86] });
  go(coaster, "w102774225", C.blue);
  go(liner, "w156514446", { line: C.blue, a: 0.14, b: 0.68, funnel: C.blue });
  go(liner, "w156514448", { hull: C.black, band: C.black, a: 0.08, b: 0.62, masts: [0.44, 0.8] });
  go(liner, "w156514456", { a: 0.06, b: 0.7, funnel: C.blue, masts: [0.56] });
  go(lounge, "w156514466", { hull: C.white, house: C.white });
  go(liner, "w156514459", { a: 0.06, b: 0.74, boats: false, masts: [0.5] });
  go(lounge, "w156514454", { hull: C.white, house: C.wood, top: C.white });
  go(lounge, "w156514464", { hull: C.red, house: C.red, top: C.white, high: 2.7 });
  await c.save({ far: 420, id: "soder-malarstrand-ships", name: "Ships at Söder Mälarstrand", building: "w156514448", replaces: ["w617242161", "w102774225", "w156514446", "w156514456", "w156514466", "w156514459", "w156514454", "w156514464"], houses: true, ...saved });
}
const alone = async (id, name, building, water, far, draw, ...more) => { if (only && only !== id) return; const o = lies(building), c = base([o.from[0] + (o.u[0] * o.long) / 2, o.from[1] + (o.u[1] * o.long) / 2].map((n) => round(n * 10) / 10)); draw(c, o, water, ...more); await c.save({ far, id, name, building, ...saved }); };
await alone("malardrottningen", "Mälardrottningen", "w31789016", LAKE, 160, liner, { a: 0.1, b: 0.78, free: 3.1, funnel: C.white, masts: [0.86] });
await alone("af-chapman", "Af Chapman", "w27742012", SEA, 220, rigged);
await alone("sankt-erik", "SS Sankt Erik", "w33100800", SEA, 160, icebreaker);
await alone("finngrundet", "Finngrundet", "w33101360", SEA, 90, lightship);

/** The piers along the shores, by their numbers on OpenStreetMap: first those in a marina on the map, where boats lie, and then the others, which are drawn without boats. The wooden boats lie in Pålsundet, where low bridges keep masts out. */
const CLUBS = [
  ["palsundet-boats", "Boats in Pålsundet", "w760003445", [-2130, -640], { wooden: true, sails: 0 }, [761818800, 761818806, 761818808, 495527163, 761818817, 761818812, 761818793, 761818799, 761818813, 95095176], [95169681, 79306091, 84015091, 1173378290, 820125752]],
  ["reimersholme-boats", "Boats at Reimersholme", "w752657585", [-2780, -800], { sails: 0.45 }, [88029080, 95095172, 95095173, 95095179, 125585501, 125585499, 88029083, 88029086, 95095174, 95095171, 95095175, 95095181, 95095170, 88289154, 220736290], [43347690, 95095177, 220735571, 221257365]],
  ["liljeholmsviken-boats", "Boats in Liljeholmsviken", "w1208155273", [-2090, -1430], { sails: 0.35 }, [31736284, 31736287, 31736288, 100198425, 100198434, 1208155272, 732955178, 100198415], [44177562, 44177567, 306823185, 1414055513, 1414055514, 306823184]],
  ["arsta-boats", "Boats at Årsta", "w375767534", [-1690, -1790], { sails: 0.2 }, [31736291, 31736292], [436203954]],
  ["arstaviken-boats", "Boats in Årstaviken", "w376872578", [-920, -2080], { sails: 0.4 }, [38327627, 38327636, 38327635, 38327638, 118826072, 118826073, 118826075, 118826076], [118826074]],
];
if (!only || only.endsWith("-boats")) {
  const lines = new Map((await overpass(`[out:json][timeout:60];way(id:${CLUBS.flatMap((l) => [...l[5], ...l[6]]).join()});out geom;`)).map((e) => [e.id, e.geometry.map((p) => to({ lat: p.lat, lon: p.lon }).map((v) => v / 2))])), of = (ids) => ids.map((id) => lines.get(id)).filter(Boolean);
  for (const [id, name, building, o, how, moored, bare] of CLUBS) {
    if (only && only !== id) continue; const c = base(o), taken = [], own = [...of(moored), ...of(bare)]; let n = 0;
    own.forEach((l, i) => pier(c, l, i)); for (const l of of(moored)) n += moor(c, l, taken, own, how); console.log(`${name}: ${n} boats at ${of(moored).length} piers, and ${of(bare).length} piers without.`);
    await c.save({ far: 40, id, name, building, open: true, hollow: true, notes: "The piers and marinas are on OpenStreetMap. The boats are examples, since boats come and go: their number, sizes and colors are like those in photos.", ...saved });
  }
}
