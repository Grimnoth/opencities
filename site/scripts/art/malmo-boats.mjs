// The ships, boats and piers of Malmö: the submarine U3 at the Technology and Maritime Museum, three moored ships that had been drawn as houses, the marinas Lagunen and Dockan, and the bathing piers along Ribersborg beach, where no boats lie.
// Run with: node site/scripts/art/malmo-boats.mjs [id of one model], after malmo-ground.mjs. Ships keep the outline and piers the line they have on OpenStreetMap. Heights, colors and rigging are estimated. The hulls and small boats follow stockholm-ships.mjs.
import { chance, draw, floor, ground, read, saveFloors, SEA } from "./malmo-kit.mjs";
import { shore } from "./stockholm-shore.mjs";

const { abs, hypot, max, min, round, sin, cos, PI } = Math, only = process.argv[2], wetAt = shore(read("scene.json")), WATER = SEA - 5, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/malmo.mjs";
const C = { white: "paint #eceae4", black: "paint #24282c", blue: "paint #2f5f93", red: "paint #9c2f28", buff: "paint #cfae62", deck: "wood #a58a66", roof: "paint #b9bcb8", glass: "glass #38424a", wood: "wood #8a5228", pale: "wood #b57a3c", steel: "metal #8b9296", rig: "paint #55524c", orange: "paint #d5672c", green: "paint #3f6b4c", plank: "wood #9a8a74", board: "wood #8c7d69", pile: "wood #5f5142", keel: "paint #6d3a32" };
const pick = (l, r) => l[Math.floor(r * l.length) % l.length];
const at = (list, t) => { const i = list.findIndex(([a]) => a >= t); if (i <= 0) return (i ? list.at(-1) : list[0])[1]; const [[a, p], [b, q]] = [list[i - 1], list[i]]; return p + ((q - p) * (t - a)) / (b - a); };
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
/** One small boat: `s` is its middle, `turn` its bearing, `kind` "motor", "sail" or "house". */
function small(c, [x, y], turn, long, kind, r, lift) {
  const [e, n] = [cos(turn), sin(turn)], w = long * (kind === "sail" ? 0.15 : 0.165), P = (a, b, z) => c.P(x + e * a - n * b - c.o[0], y + n * a + e * b - c.o[1], z + lift), S = c.s, h = kind === "sail" ? 0.85 : 0.75, k = [[-0.5, -0.75], [0.12, -1], [0.38, -0.6], [0.5, 0], [0.38, 0.6], [0.12, 1], [-0.5, 0.75]], ring = (z, g, f = 0) => k.map(([a, b]) => P(a * long * g, b * w * g, z + f * max(0, a) * 0.7));
  const hull = pick([C.white, C.white, C.white, C.blue, C.pale], r), cover = pick([C.blue, C.white, C.blue, C.red, C.white, C.green], (r * 7.3) % 1), box = (m, a, b, g, z0, z1, g1 = g * 0.85) => S.skin(m, [[z0, g, 0], [z1, g1, 0.3]].map(([z, q, i]) => [[a + i, -q], [b - i * 1.6, -q], [b - i * 1.6, q], [a + i, q]].map(([s, t]) => P(s, t, z))));
  S.skin(hull, [ring(-0.35, 0.84), ring(h, 1, 1)], { cap: false }); S.skin(C.deck, [ring(h - 0.08, 0.97, 1), ring(h - 0.06, 0.96, 1)]);
  if (kind === "sail") { box(C.white, -long * 0.12, long * 0.24, w * 0.6, h - 0.05, h + 0.5); const top = long * 1.25, m = long * 0.1; S.bar(C.steel, P(m, 0, h), P(m, 0, top), 0.13); S.bar(cover, P(m - 0.1, 0, h + 1), P(m - long * 0.42, 0, h + 0.95), 0.26); for (const q of [[long * 0.49, 0], [-long * 0.48, 0]]) S.bar(C.rig, P(q[0], q[1], h), P(m, 0, top * 0.98), 0.035); }
  else if (r < 0.62) box(cover, -long * 0.42, long * 0.2, w * 0.82, h - 0.05, h + 0.75, w * 0.4);
  else { box(C.white, -long * 0.12, long * 0.26, w * 0.68, h - 0.05, h + 0.85); box(C.glass, -long * 0.1, long * 0.22, w * 0.7, h + 0.3, h + 0.66, w * 0.66); }
}
const along = (line, step, draw) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]); if (long < 0.3) continue; const u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = max(1, round(long / step)); for (let k = 0; k < n; k++) draw([a[0] + (u[0] * long * k) / n, a[1] + (u[1] * long * k) / n], [a[0] + (u[0] * long * (k + 1)) / n, a[1] + (u[1] * long * (k + 1)) / n], u, k); } };
const DECK = 0.55, HALF = 1;
/** A wooden pier on piles, along its line on the map. Where it comes ashore, it lies on the ground. Piers that meet, and planks at a bend, differ by a few centimeters, so they don't flicker. */
function pier(c, line, which, water = WATER) {
  const lift = water + 5 - ground([c.o[0] * 2, c.o[1] * 2]), P = (p, z) => c.P(p[0] - c.o[0], p[1] - c.o[1], z + lift), S = c.s, high = (p) => max(DECK, ground([p[0] * 2, p[1] * 2]) - 5 - water + 0.12);
  along(line, 4, (a, b, u, k) => {
    const side = (p, e, z) => P([p[0] - u[1] * HALF * e, p[1] + u[0] * HALF * e], z), up = (k % 2) * 0.015 + (which % 5) * 0.03, [y, z] = [high(a) + up, high(b) + up], ring = (d) => [side(a, -1, y - d), side(b, -1, z - d), side(b, 1, z - d), side(a, 1, y - d)];
    S.skin(k % 2 ? C.plank : C.board, [ring(0.28), ring(0)], { base: true }); if (k % 2 === 0) for (const e of [-1, 1]) S.bar(C.pile, side(a, e * 0.86, -1.6), side(a, e * 0.86, y + 0.16), 0.22);
  });
}
/** The planks of a pier, to walk on, at the heights that `pier` gives them. */
const planks = (line) => { const spots = [], z = (p) => max(WATER + 5 + DECK, ground([p[0] * 2, p[1] * 2]) + 0.12); along(line, 4, (a, b) => { if (!spots.length) spots.push([...a, z(a)]); spots.push(Object.assign([...b, z(b)], { bend: line.some((p) => hypot(p[0] - b[0], p[1] - b[1]) < 0.01) })); }); return floor(HALF, spots); };
/** How far a spot is from the closest pier. */
const toPier = (p, lines) => { let best = Infinity; for (const l of lines) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], d = [b[0] - a[0], b[1] - a[1]], t = max(0, min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); best = min(best, hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t)); } return best; };
/** Boats side by side along a pier, wherever there is water for them, each with a mooring pole behind it. `taken` holds the ones that are there already, and `piers` all the lines that a boat must not lie across. */
function moor(c, line, taken, piers, { water = WATER, sails = 0.5, full = 0.86 } = {}) {
  const lift = water + 5 - ground([c.o[0] * 2, c.o[1] * 2]); let n = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    for (const e of [-1, 1]) for (let s = 1.6; s < long - 1.2;) {
      const p = [a[0] + u[0] * s, a[1] + u[1] * s], r = chance(...p), l = 6.2 + 3.6 * chance(p[1], p[0]), v = [-u[1] * e, u[0] * e], spot = (d) => [p[0] + v[0] * d, p[1] + v[1] * d], mid = spot(l / 2 + HALF + 0.5);
      // Water under the whole boat, and a little around it, since the shore on the map is soft
      const ok = r < full && [1.2, 3.5, l * 0.6, l + 2, l + 4].every((d) => [-2.4, 0, 2.4].every((t) => { const q = spot(d); return wetAt([(q[0] + u[0] * t) * 2, (q[1] + u[1] * t) * 2]); })) && [0.15, 0.4, 0.7, 1].every((k) => toPier(spot(HALF + 0.5 + l * k), piers) > HALF + 0.45) && !taken.some((q) => hypot(q[0] - mid[0], q[1] - mid[1]) < (q[2] + l) * 0.5 * (abs(q[3][0] * v[0] + q[3][1] * v[1]) > 0.9 && abs((q[0] - mid[0]) * v[0] + (q[1] - mid[1]) * v[1]) < 3 ? 0.36 : 1));
      s += ok ? l * 0.33 + 1 + 0.5 * r : 1.5; if (!ok) continue; taken.push([...mid, l, v]); n++;
      small(c, mid, Math.atan2(-v[1], -v[0]) + (chance(s, r) < 0.3 ? PI : 0), l, chance(r, s) < sails ? "sail" : "motor", (r / full) % 1, lift);
      const q = spot(l + HALF + 1.4), w = l * 0.165 + 0.3, at = (z) => c.P(q[0] + u[0] * w - c.o[0], q[1] + u[1] * w - c.o[1], z + lift); c.s.bar(C.pile, at(-1), at(1.5), 0.2);
    }
  }
  return n;
}


/** A submarine of the 1940s on its cradles on land, where one can walk around it. */
function submarine(c, o, water) {
  const d = ship(c, o, water), L = d.L, GRAY = "paint #6f7a7c", DARK = "paint #3d4548", line = [[0, 0.06], [0.06, 0.4], [0.2, 0.85], [0.35, 1], [0.7, 1], [0.86, 0.72], [0.95, 0.36], [1, 0.08]], half = (s) => (o.wide / 2) * at(line, s / L);
  const ring = (s) => { const w = half(s), top = 2.9 + 0.5 * max(0, s / L - 0.6) * 2; return Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI; return d.P(s, w * cos(a), sin(a) > 0 ? top * 0.45 + sin(a) * top * 0.5 : top * 0.45 + sin(a) * (top * 0.45)); }); };
  c.s.skin(GRAY, Array.from({ length: 25 }, (_, i) => ring((L * i) / 24)), { cap: true, base: true }); const top = (s) => 2.8 + 0.5 * max(0, s / L - 0.6) * 2;
  const box = (m, a, b, w, z0, z1) => { const r = (z, k = 0) => [[a + k, -w], [b - k, -w], [b - k + 0.8, 0], [b - k, w], [a + k, w]].map(([s, t]) => d.P(s, t, z)); c.s.skin(m, [r(z0), r(z1, 0.2)], { base: true }); };
  box(GRAY, L * 0.08, L * 0.93, 0.7, 2.5, 3.1); box(GRAY, L * 0.44, L * 0.6, 0.85, 3, 5.2); d.bar(DARK, [L * 0.52, 0, 5], [L * 0.52, 0, 8.2], 0.22); d.bar(DARK, [L * 0.49, 0, 5], [L * 0.49, 0, 7.4], 0.16); d.bar(DARK, [L * 0.98, 0, top(L)], [L * 0.55, 0, 5.4], 0.04);
  for (const e of [-1, 1]) d.bar(GRAY, [L * 0.07, 0, 1.2], [L * 0.05, e * 1.9, 1.2], 0.25); for (const s of [0.22, 0.4, 0.58, 0.76]) for (const t of [-0.8, 0.8]) d.bar("concrete #a5a29a", [L * s, t, -1.6], [L * s, t, 0.5], 0.7);
}

/** Where each ship lies, in meters from the map's center. The map has no bows, so the narrower end counts as one. */
const LIES = {
  w933496567: { stern: [-893.1, -60], bow: [-860, -95], wide: 3.9 }, w1352062482: { stern: [-8.4, 460], bow: [0.4, 414.5], wide: 6.6 },
  w1352062483: { stern: [-13, 498.1], bow: [-9.8, 466.9], wide: 6.1 }, w1513013759: { stern: [37, 629.9], bow: [32.2, 672], wide: 7.6 },
};
const lies = (id) => { const { stern: a, bow: b, wide } = LIES[id], long = hypot(b[0] - a[0], b[1] - a[1]); return { from: a, u: [(b[0] - a[0]) / long, (b[1] - a[1]) / long], long, wide }; };
/** The tools above, on a drawing around `o`. */
const base = (o) => { const d = draw(o); return { o, s: d.s, P: (e, n, z) => d.at([o[0] + e, o[1] + n], z), save: d.save }; }, saved = { source: SELF };
const SHIPS = [
  ["malmo-u3", "Submarine U3", "w933496567", 90, submarine], ["malmo-bla-baten", "Blå Båten", "w1352062482", 60, lounge, { hull: C.blue, house: C.white }],
  ["malmo-tintin", "Tintin", "w1352062483", 60, lounge, { hull: C.white, house: C.white }], ["malmo-bore", "Bore", "w1513013759", 110, liner, { hull: C.black, band: C.white, a: 0.12, b: 0.7, decks: 1, free: 2.2, boats: false, masts: [0.84] }],
];
for (const [id, name, building, far, make, how] of SHIPS) {
  if (only && only !== id) continue; const o = lies(building), mid = [o.from[0] + (o.u[0] * o.long) / 2, o.from[1] + (o.u[1] * o.long) / 2].map((n) => round(n * 10) / 10), c = base(mid);
  make(c, o, make === submarine ? ground([mid[0] * 2, mid[1] * 2]) - 5 + 1 : WATER, how); await c.save({ far, id, name, building, notes: "The outline is from OpenStreetMap. Which end is the bow, the heights and the colors are estimated.", ...saved });
}

const LAGUNEN = [
  [[-3935, -1034.5], [-3860.5, -883]], // way 28448095
  [[-3890.5, -1036], [-3819.5, -888.5]], // way 28448096
  [[-3848.5, -1036.5], [-3778.5, -896.5]], // way 28448097
  [[-3804, -1037.5], [-3741.5, -909.5]], // way 28448099
  [[-3737, -1037.5], [-3738.5, -1007.5], [-3703.5, -936.5]], // way 28448101
  [[-3703.5, -1040], [-3703.5, -1016], [-3673.5, -953.5]], // way 28448102
  [[-3945.5, -964], [-3931.5, -970.5]], // way 100072874
  [[-3927, -926.5], [-3913, -932.5]], // way 100072876
  [[-3908, -888], [-3894, -895]], // way 100072880
  [[-3963.5, -1002], [-3952.5, -1007]], // way 100072882
  [[-3672.5, -1029.5], [-3651, -976.5]], // way 1378929948
], DOCKAN = [
  [[-512, 1263], [-492.5, 1268.5]], // way 1039335299
  [[-506, 1239.5], [-490.5, 1243.5]], // way 1039335300
  [[-499.5, 1214], [-484, 1218]], // way 1039335301
  [[-493, 1188], [-477, 1192.5]], // way 1039335302
  [[-486, 1161], [-470, 1165]], // way 1039335303
  [[-450, 1222.5], [-444.5, 1224]], // way 1039335305
];
/** The bathing piers that the map numbers 2, 4 and 5 and T-bryggan, and those numbered 6 to 10. */
const EAST = [
  [[-2099.5, -407], [-2193.5, -219.5]], // way 28449878
  [[-2355.5, -513.5], [-2437, -350.5]], // way 28433638
  [[-2459, -361.5], [-2437, -350.5], [-2415, -339.5]], // way 28433640
  [[-2773.5, -797], [-2848, -647]], // way 28433642
  [[-2609.5, -456.5], [-2608.5, -438.5], [-2624, -446], [-2609.5, -456.5], [-2528, -618], [-2521.5, -630.5]], // way 235026558
], WEST = [
  [[-3019.5, -794], [-3026.5, -728.5], [-3007, -712.5]], // way 28433643
  [[-3104, -824.5], [-3117.5, -802]], // way 28433646
  [[-3234.5, -869], [-3244, -844.5]], // way 28433644
  [[-3362.5, -890.5], [-3365.5, -864]], // way 28433645
  [[-3490.5, -894], [-3490, -878.5]], // way 80887082
];
const PIERS = [
  ["malmo-lagunen-boats", "Boats in Lagunen", "w450127262", [-3790, -970], LAGUNEN, true], ["malmo-dockan-boats", "Boats in Dockan", "w1039335299", [-487, 1217], DOCKAN, true],
  ["malmo-ribersborg-piers-east", "Bathing piers at Ribersborg", "w28433638", [-2470, -500], EAST, false], ["malmo-ribersborg-piers-west", "Western bathing piers at Ribersborg", "w28433643", [-3250, -820], WEST, false],
];
for (const [id, name, building, o, lines, boats] of PIERS) {
  if (only && only !== id) continue; const c = base(o), taken = []; let n = 0; lines.forEach((l, i) => pier(c, l, i)); if (boats) for (const l of lines) n += moor(c, l, taken, lines, { sails: 0.55 }); console.log(`${name}: ${n} boats at ${lines.length} piers.`);
  // Seen from far away, a bathing pier is one plain plank for each straight stretch.
  const simple = boats ? undefined : draw(o); if (simple) for (const l of lines) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / long) * HALF, ((b[0] - a[0]) / long) * HALF], z = WATER + 5 - simple.zero + DECK; simple.block(C.board, [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], z - 0.3, z); }
  await c.save({ far: 40, simple, id, name, building, open: true, hollow: true, notes: boats ? "The piers and the marina are on OpenStreetMap. The boats are examples, since boats come and go." : "The piers are on OpenStreetMap. Their width and height are estimated.", ...saved }); saveFloors(lines.map(planks));
}
