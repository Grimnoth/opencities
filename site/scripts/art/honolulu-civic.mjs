// Three buildings of downtown Honolulu and Ala Moana: the Hawaii State Capitol, Honolulu Hale, which is the city hall, and the Century Center.
// Outlines, roofs and floors are measured in the 2020 USGS laser scan. Fronts follow the photos named in `notes`.
import { mix } from "./london-kit.mjs";
import { GLASS, around, belt, build, grow, post, rail, rect, side, slab, spread, walls, windows } from "./honolulu-kit.mjs";

const both = [-1, 1], ROOF = "concrete #bdb8ab";

// ---------- Hawaii State Capitol ----------
const PALE = "concrete #e4ddcc", SOFFIT = "concrete #d2c9b5", SLAT = "wood #40372f", LAVA = "ashlar #6b625a", PAVE = "stone #a89c8b", INNER = "paint #38332e";
function capitol(d) {
  const water = 6.9, floor = 7.9, low = 25.6, W = -41.7, E = 41.9, S = -54.2, N = 57.2, cu = 0.1, cv = 1.5, plan = rect(W, E, S, N), court = rect(-12.3, 10.5, -10.8, 12.3), hole = [...court].reverse();
  // The top floor: a box that reaches out on all sides, with upright fins in front of its windows.
  d.deck(ROOF, plan, [rect(-31.4, 31.6, -39.4, 41.9)], 31.2);
  for (const f of around(plan)) {
    d.curb(PALE, f, 0, f.long, 30.5, 31.6, -0.5, 0.25); d.curb(PALE, f, 0, f.long, low - 0.3, 26.3, -0.6, 0.25);
    d.pane(GLASS, f, 0, f.long, 26.3, 30.5, -1.2);
    const n = Math.round(f.long / 1.75), step = f.long / n;
    for (let i = 0; i <= n; i++) { const s = Math.min(f.long - 0.12, Math.max(0.12, i * step)); d.curb(PALE, f, s - 0.12, s + 0.12, 26.2, 30.6, -1.2, 0.12); if (i < n && i % 3 !== 1) d.pane(PALE, f, i * step + 0.12, (i + 1) * step - 0.12, 26.3, 30.5, -1.1); }
  }
  // The underside, and columns that open like palm trees.
  const strip = [[W, E, S, -10.8], [W, E, 12.3, N], [W, -12.3, -10.8, 12.3], [10.5, E, -10.8, 12.3]]; for (const r of strip) d.k.lid(SOFFIT, rect(...r), low, true);
  const us = spread(cu, 6, 14.8), vs = spread(cv, 8, 14.6);
  for (const u of us) for (const v of vs) {
    const rim = u === us[0] || u === us[5] || v === vs[0] || v === vs[7]; if (!rim) continue;
    const inside = (x, lo, hi) => Math.min(hi - 0.3, Math.max(lo + 0.3, x));
    d.k.s.skin(PALE, [[1.25, water - 1.5], [1.1, 12], [0.85, 19.5], [0.95, 21.3], [1.5, 22.8], [2.7, 24], [4.6, 24.95], [7, low - 0.02]].map(([r, z]) => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 2 * Math.PI; return [inside(u + r * Math.cos(a), W, E), z, -inside(v + r * Math.sin(a), S, N)]; })));
  }
  // Two chambers shaped like volcanoes stand at the ends, under floors of offices behind dark slats.
  for (const g of both) { const v = cv + g * 28; d.k.turned(LAVA, cu, v, [[17.5, water - 1.5], [16.6, 10.5], [15.8, 13.3]], 40); }
  for (const [a, b] of [[cv - 45, cv - 21.5], [cv + 21.5, cv + 45]]) {
    const p = rect(cu - 32, cu + 32, a, b); walls(d, INNER, p, 13, low); d.k.lid(SOFFIT, p, 13, true);
    for (const f of around(p)) { d.row(SLAT, f, 0, f.long, 0.55, 0.2, 13.2, low, 0, 0.3); for (const z of [13, 17.3, 21.5]) d.block(PALE, f, 0, f.long, z, z + 0.35, 0, 0.42); const n = Math.round(f.long / 14.6); for (let i = 0; i <= n; i++) { const s = (f.long * i) / n; d.block(PALE, f, Math.max(0, s - 0.35), Math.min(f.long, s + 0.35), 13, low, 0, 0.45); } }
    for (const u of us) d.box(PALE, u - 0.6, u + 0.6, mix(a, b, 0.5) - 0.6, mix(a, b, 0.5) + 0.6, floor - 1, 13);
  }
  // Between them the building is open from front to back, and galleries look down into the court.
  for (const g of both) { const a = g < 0 ? cu - 30 : cu + 19, b = g < 0 ? cu - 21 : cu + 30; for (const z of [13, 17.3, 21.5]) { const p = rect(Math.min(a, b), Math.max(a, b), cv - 21.5, cv + 21.5); slab(d, PALE, p, z, z + 0.5, SOFFIT); for (const i of [1, 3]) { const f = around(p)[i]; d.curb(PALE, f, 0, f.long, z + 0.5, z + 1.4, -0.15, 0); } const q = rect(p[0][0] + 2, p[1][0] - 2, cv - 21.5, cv + 21.5); for (const i of [1, 3]) { const f = around(q)[i]; d.pane(INNER, f, 0, f.long, z + 0.5, z + 4.3, 0); d.row(SLAT, f, 0, f.long, 0.9, 0.3, z + 0.5, z + 4.3, 0, 0.15); } } }
  for (const f of around(hole)) { for (const z of [low - 0.4, 30.4]) d.curb(PALE, f, 0, f.long, z, z + 1.5, -0.4, 0); d.pane(GLASS, f, 0, f.long, 27.1, 30.4, -1.5); d.row(PALE, f, 0, f.long, 3.8, 0.35, 27, 30.5, -1.5, -0.1); d.pane(PALE, f, 0, f.long, 31.9, 42.6, 0); }
  // The roof steps up, then rises like a crater around the open court.
  const upper = rect(-31.4, 31.6, -39.4, 41.9); d.deck(ROOF, upper, [grow(court, 12)], 37.8); for (const f of around(upper)) { d.pane(PALE, f, 0, f.long, 31.2, 38, 0); d.row(SOFFIT, f, 0, f.long, 1.75, 0.14, 31.4, 37.4, 0, 0.16); d.block(PALE, f, 0, f.long, 37.4, 38.1, 0, 0.5); }
  for (const [a, y, b, z] of [[12, 37.8, 7, 39.2], [7, 39.2, 3.6, 40.4], [3.6, 40.4, 1.5, 42.1], [1.5, 42.1, 0, 42.6]]) d.slopes(PALE, grow(court, a), y, grow(court, b), z);
  // The floor, and bridges over the pools, which the map draws.
  d.prism(PAVE, PAVE, rect(-33.5, 33.7, S + 11, N - 11), water - 1.5, floor);
  for (const g of both) d.box(PAVE, g < 0 ? W - 4 : 33, g < 0 ? -33 : E + 4, cv - 20.5, cv + 20.5, water - 1.5, floor);
}

// ---------- Honolulu Hale ----------
const STUCCO = "plaster #e4dfd1", TRIM = "stone #cdbfa5", CLAY = "tile #b0563d", FRAME = "paint #5b4a3d", BARS = "paint #4a4038", SCREEN = "paint #55504a";
function hall(d) {
  const g = 5.1, win = (y, w, at, o = {}) => windows(d, y, w, at, { cols: 2, rows: 3, bars: FRAME, sill: false, ...o });
  /** Plain stucco walls with rows of dark windows. */
  const front = (f, z0, z1, rows, o = {}) => d.front(f, 0, f.long, z0, z1, rows.map(([y, h, w, pitch, more]) => win([y, y + h], w, spread(f.long / 2, Math.max(1, Math.floor((f.long - 1.6) / pitch)), pitch), more)), { m: STUCCO, ...o });
  const eave = (plan, z) => { for (const f of around(plan)) { d.curb(TRIM, f, -0.5, f.long + 0.5, z - 0.35, z, -0.3, 0.5); d.row(TRIM, f, 0, f.long, 0.9, 0.22, z - 0.7, z - 0.35, 0, 0.45); } };
  const block = (r, top, rows, only) => { const p = rect(...r); around(p).forEach((f, i) => (!only || only.includes(i) ? front(f, g - 2, top, rows) : d.pane(STUCCO, f, 0, f.long, g - 2, top, 0))); return p; };
  const two = [[6.4, 2.2, 1.5, 3.7], [11, 2.2, 1.5, 3.7]], three = [...two, [14.9, 1.7, 1.5, 3.7]];
  // The great hall in the middle, with its raised roof of glass over the court.
  const main = block([-26, 0, -12.6, 19], 22.4, [[19.2, 1.5, 1.5, 4]]); d.k.lid(ROOF, main, 22.4); for (const f of around(main)) d.parapet(f, 0, f.long, 22.4, 23, { m: STUCCO, cap: TRIM });
  d.prism(STUCCO, null, rect(-25, -4, -6, 9.5), 22.4, 24); d.ridged("glass #7c898c", -25, -4, -6, 9.5, 24, 26.4, { along: "v", hip: 7, over: 0.3 });
  // The front: two floors of arches and windows under a long roof of clay tiles.
  const p = rect(-35, -26, -22, 13), west = around(p)[3], c = west.long / 2;
  d.front(west, 0, west.long, g - 2, 17.2, [win([13.4, 15.5], 1.5, spread(c, 8, 3.7)), { y: [g, 9.9], w: 3.1, at: spread(c, 3, 5.6), arch: true, deep: 1.1, frame: 0.35, sill: false, m: TRIM, fill: (f) => (h, e) => { d.pane(BARS, f, h.u0, h.u1, h.y0, h.y1, e); d.row("paint #7d6950", f, h.u0, h.u1, 0.75, 0.1, h.y0, h.y1, e, e + 0.06); } }, win([6.4, 8.9], 1.5, [2.6, 6.4, c * 2 - 6.4, c * 2 - 2.6])], { m: STUCCO });
  for (const s of [...spread(c, 4, 5.6)]) { d.column(west, s, 0.55, g, 9, 0.24, { m: TRIM, trim: TRIM, n: 10 }); d.block(TRIM, west, s - 0.4, s + 0.4, 9, 9.25, 0, 0.9); } d.block(TRIM, west, c - 9.5, c + 9.5, 12, 12.3, 0, 0.35);
  for (const i of [0, 2]) front(around(p)[i], g - 2, 17.2, two); d.roof(CLAY, [-36, -22.4, 16.9], [-26, -22.4, 19.4], [-26, 13.4, 19.4], [-36, 13.4, 16.9]); d.row(TRIM, west, 0, west.long, 0.9, 0.22, 16.4, 16.85, 0, 0.9);
  for (const v of [-22.4, 13.4]) d.face(STUCCO, [0, 0, -Math.sign(v)], [-35, 16.9, -v], [-26, 16.9, -v], [-26, 19.4, -v]);
  // Porch in front of the doors.
  const porch = rect(-40, -35, 12.4, 24.5); d.prism(STUCCO, ROOF, porch, g - 2, 12.4); for (const f of around(porch)) { d.parapet(f, 0, f.long, 12.4, 13.2, { m: STUCCO, cap: TRIM }); d.dress(f, { u0: f.long / 2 - 0.9, u1: f.long / 2 + 0.9, y0: 6.5, y1: 9, arch: true }, 0, { m: TRIM }); d.pane(GLASS, f, f.long / 2 - 0.9, f.long / 2 + 0.9, 6.5, 8.1, 0.03); }
  // Corner pavilions with hipped roofs. The one beside the tower is the tallest.
  for (const [r, top, high, rows] of [[[-35, -24, 13.4, 24.2], 21.6, 24.8, [...two, [15.4, 1.8, 1.4, 3.2], [19.3, 1.4, 1.2, 2.2]]], [[-33, -18.5, -29.5, -17], 18.6, 22.2, [...two, [15.7, 1.6, 1.4, 3]]]]) { const q = block(r, top, rows); eave(q, top); d.ridged(CLAY, ...r, top, high, { along: r[1] - r[0] > r[3] - r[2] ? "u" : "v", hip: Math.min(r[1] - r[0], r[3] - r[2]) / 2, over: 0.9 }); }
  { const r = [-35.6, -16, -38, -17], q = block(r, 16.9, two); d.k.lid(ROOF, q, 16.9); eave(q, 17); const t = (e) => rect(r[0] - e, r[1] + e, r[2] - e, r[3] + e); d.slopes(CLAY, t(0.8), 16.9, grow(t(0), -4), 19); }
  // The wings around the back court.
  const wing = (r, top, high, along, rows, only) => { const q = block(r, top, rows, only); eave(q, top); d.ridged(CLAY, ...r, top, high, { along, hip: 3, over: 0.8 }); };
  wing([0, 12, -12.6, 17], 18.2, 21.8, "v", three); wing([-16, 31, -27, -13.5], 16.6, 19.4, "u", two); wing([20.8, 31, -13.5, -2.5], 16.6, 18.8, "v", two); wing([3.5, 31.5, 10.4, 22.4], 16.6, 19, "u", two); wing([21, 31.5, 22.4, 30.4], 16.6, 18.6, "v", two); wing([-24, -6, 15.5, 24], 17.8, 21.6, "u", three);
  d.prism(STUCCO, ROOF, rect(11, 21, 22.4, 29.6), g - 2, 10); d.prism(STUCCO, ROOF, rect(-27, -15, 24, 31.5), g - 2, 9.8);
  { const f = side([-15, 31.5], [-27, 31.5]); d.pane(SCREEN, f, 2, f.long - 2, 6.4, 8.6, 0.02); d.row(STUCCO, f, 2, f.long - 2, 0.6, 0.18, 6.4, 8.6, 0.02, 0.1); for (const z of [7, 7.6, 8.2]) d.pane(STUCCO, f, 2, f.long - 2, z - 0.08, z + 0.08, 0.1); }
  // The tower leans in as it rises. Its corners are cut near the top, under an eight-sided roof.
  const tu = -1.5, tv = 24.5, ring = (h, cut, z) => [[-h + cut, -h], [h - cut, -h], [h, -h + cut], [h, h - cut], [h - cut, h], [-h + cut, h], [-h, h - cut], [-h, -h + cut]].map(([a, b]) => [tu + a, z, -(tv + b)]);
  d.k.s.skin(STUCCO, [ring(5.5, 0.02, g - 2), ring(4.95, 0.02, 31), ring(4.9, 1.7, 33.4), ring(4.85, 1.8, 37.2)]); d.k.s.skin(TRIM, [ring(4.95, 1.8, 36.9), ring(5.2, 1.9, 37.1), ring(5.2, 1.9, 37.35)]);
  d.k.s.skin(CLAY, [ring(5.1, 1.9, 37.35), ring(3, 1.2, 38.9), ring(0.35, 0.12, 39.8)]);
  for (const f of around(rect(tu - 4.93, tu + 4.93, tv - 4.93, tv + 4.93))) {
    const m = f.long / 2, o = 0.02;
    // A niche with a bracketed balcony near the top, a small window, and a hooded balcony below.
    d.block(STUCCO, f, m - 1.9, m + 1.9, 32.9, 38.1, -0.4, 0.12); d.pane(BARS, f, m - 0.75, m + 0.75, 33.7, 36.2, 0.14); d.block(TRIM, f, m - 0.12, m + 0.12, 33.7, 38.7, 0.12, 0.3); d.block(TRIM, f, m - 1.3, m + 1.3, 32.6, 33.5, 0, 1.1); for (const [w, z] of [[1, 32.1], [0.7, 31.6], [0.4, 31.1]]) d.block(TRIM, f, m - w, m + w, z, z + 0.52, 0, w * 0.95);
    for (const e of both) { const s = m + e * 3; d.pane(SCREEN, f, s - 0.7, s + 0.7, 34.6, 35.5, o); d.row(TRIM, f, s - 0.7, s + 0.7, 0.35, 0.1, 34.6, 35.5, o, o + 0.06); }
    // The wall leans, so what is lower stands further out.
    d.dress(f, { u0: m - 0.6, u1: m + 0.6, y0: 27.2, y1: 28.9 }, 0.06, { m: TRIM, frame: 0.1 }); d.pane(GLASS, f, m - 0.6, m + 0.6, 27.2, 28.9, 0.12);
    d.dress(f, { u0: m - 0.8, u1: m + 0.8, y0: 19, y1: 21.6 }, 0.2, { m: TRIM, frame: 0.16, sill: false }); d.pane(GLASS, f, m - 0.8, m + 0.8, 19, 21.6, 0.28); d.block(TRIM, f, m - 1.35, m + 1.35, 17.6, 18.9, 0, 1.2); d.k.slab(TRIM, f, [[m - 1.3, 21.9], [m + 1.3, 21.9], [m + 0.5, 23.2], [m, 24.6], [m - 0.5, 23.2]], 0, 1);
  }
  d.k.lid(PAVE, rect(12, 21, -13, 10.4), g + 0.02);
}

// ---------- Century Center ----------
const TEAL = "glass #336d69", RIB = "metal #446360", CROWN = "metal #3a3d41", DECK = "concrete #e8e6df", DIM = "paint #33332f";
function century(d) {
  const g = 2.2, deck = 12.7, plan = rect(-10.6, 11.9, -13.4, 9.3), top = 111, first = 16.6, n = 37, h = (top - 0.8 - first) / n;
  // A tower of dark blue-green glass, with a slim ledge at every floor.
  d.prism(TEAL, ROOF, plan, deck, top);
  for (let i = 0; i <= n; i++) { const z = first + i * h; belt(d, plan, z - 0.18, z + 0.22, 0.4, RIB); for (const f of around(plan)) d.face(RIB, [0, -1, 0], f.at(0, z - 0.18, 0), f.at(f.long, z - 0.18, 0), f.at(f.long, z - 0.18, 0.4), f.at(0, z - 0.18, 0.4)); }
  for (const f of around(plan)) { d.row(RIB, f, 0, f.long, 1.5, 0.07, deck, top, 0, 0.08); d.row(CROWN, f, 0, f.long, 5.6, 0.7, deck, first, 0, 0.5); }
  belt(d, plan, top - 0.8, top + 0.3, 0.5, RIB);
  const roof = grow(plan, -1.6), house = grow(plan, -4); d.prism(CROWN, CROWN, roof, top, 113.8); d.row(RIB, around(roof)[0], 0, 19, 1, 0.1, 111.3, 113.5, 0, 0.06); d.prism(DECK, ROOF, house, 113.8, 116.7); belt(d, house, 116.3, 116.9, 0.5, "lamp #e0a070");
  const mast = [0.8, -2.2]; d.k.turned("metal #c9c7c0", ...mast, [[0.45, 116.7], [0.38, 125]], 8); d.k.turned("paint #b4552f", ...mast, [[0.32, 125], [0.12, 139.2]], 8);
  // The wide base: parking decks open at the sides, with a light frame of beams around the top one.
  const base = [[-45, -30], [15.4, -30], [15.4, 15], [16.8, 48.8], [-12, 47.4], [-45, 40.6]];
  d.k.lid("concrete #b9b6ad", base, deck);
  for (const f of around(base)) { d.pane(DIM, f, 0, f.long, g - 1, deck, -1.2); for (const z of [5.4, 8.9, 12.4]) d.curb(DECK, f, 0, f.long, z - 0.35, z + 1.1, -0.25, 0); const n = Math.max(1, Math.round(f.long / 7.4)); for (let i = 0; i <= n; i++) { const s = Math.min(f.long - 0.35, Math.max(0.35, (f.long * i) / n)); d.curb(DECK, f, s - 0.3, s + 0.3, g - 1, 16, -0.9, -0.25); } d.curb(DECK, f, 0, f.long, 15.7, 16.2, -0.8, -0.3); }
  for (const [a, b] of [[[-45, 36.6], [15.9, 36.6]]]) { const f = side(a, b); d.curb(DECK, f, 0, f.long, 15.7, 16.2, -0.25, 0.25); for (let s = 4; s < f.long; s += 7.4) d.curb(DECK, f, s - 0.25, s + 0.25, deck, 15.7, -0.25, 0.25); }
}

const commons = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name).replaceAll("%20", "_")}`;
const note = "Roofs, heights and floors come from the 2020 laser scan of the US Geological Survey. ";
await build([
  { id: "state-capitol", building: "r1267925", name: "Hawaii State Capitol", mid: [-1794.5, 1040], turn: 38.2, draw: capitol, ways: [[20, 4.6, [-47, 1.5], [47, 1.5]]], notes: `${note}The size agrees with https://sah-archipedia.org/node/11134. The columns, the fins and the slats follow ${commons("Corner Detail, Hawaii State Capitol, Beretania Street, Honolulu, HI.jpg")}, ${commons("2020 Hawaii State Capitol 01.jpg")} and ${commons("Hawaii State Capitol, Honolulu.jpg")}. The galleries inside, the number of fins and the exact size of the two chambers are estimated. Artworks are left out.` },
  { id: "honolulu-hale", building: "w61956010", name: "Honolulu Hale", mid: [-1760.7, 809.2], turn: 38.7, draw: hall, notes: `${note}The fronts follow ${commons("Honolulu-Hale-widefront.JPG")}, ${commons("Honolulu-Hale-tower.JPG")}, ${commons("Honolulu-Hale-frontcornerview.JPG")} and ${commons("HonoluluHale-1951wing-Punchbowl-side.JPG")}. The back court, the ornaments and most window positions are estimated.` },
  { id: "century-center", building: "w501177795", name: "Century Center", mid: [482, -745.3], turn: 25.8, draw: century, notes: `${note}The height of the mast and the number of floors come from https://structurae.net/en/structures/century-center. The tower and the base follow ${commons("Century Center in Honolulu, HI.jpg")}. The parking decks are simplified, and the tint of the glass is matched by eye.` },
]);
