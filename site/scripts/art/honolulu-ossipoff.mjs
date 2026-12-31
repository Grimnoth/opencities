// Buildings by the architect Vladimir Ossipoff that the public or an institution uses: the IBM Building, Thurston Chapel, the Pacific Club, the Liljestrand House and the Outrigger Canoe Club.
// Outlines, roofs and floors are measured in the 2020 USGS laser scan. Fronts follow the photos and descriptions named in `notes`.
import { mix } from "./london-kit.mjs";
import { GLASS, around, belt, build, grow, post, rect, side, slab, spread, walls, windows } from "./honolulu-kit.mjs";

const both = [-1, 1], ROOF = "concrete #bdb8ab", DARK = "paint #3c332b";

// ---------- IBM Building ----------
function ibm(d) {
  const g = 2.6, z0 = 7, z1 = 27.7, plan = rect(-16.4, 24.1, -13.9, 12), core = grow(plan, -1.5), GRILL = "concrete #cfc6b6", BLACK = "paint #35332f", floors = 6, h = (z1 - z0) / floors;
  d.prism(GLASS, ROOF, core, z0, 26.4); d.k.lid(BLACK, core, z0, true); for (const f of around(core)) for (let i = 0; i <= floors; i++) d.block(BLACK, f, 0, f.long, z0 + i * h - 0.45, z0 + i * h + 0.35 - (i === floors ? 0.9 : 0), 0, 0.12);
  // The grille: upright pieces that bend toward each other and away again, so the openings between them are tall hexagons.
  for (const f of around(plan)) {
    const n = 2 * Math.round(f.long / 1.8), step = f.long / n, bend = step * 0.42, thick = 0.11, half = h / 2;
    for (let i = 0; i <= n; i++) {
      const flip = i % 2 ? 1 : -1, edge = i === 0 || i === n, s = Math.min(f.long - 0.2, Math.max(0.2, i * step)), pts = [];
      for (let k = 0; k < floors * 2; k++) { const a = edge ? 0 : flip * (k % 2 ? 1 : -1) * bend, y = z0 + k * half; pts.push([s + a, y + half * 0.2], [s + a, y + half * 0.8]); }
      pts[0][1] = z0 - 0.35; pts.at(-1)[1] = z1;
      for (let k = 0; k + 1 < pts.length; k++) {
        const [a, y] = pts[k], [b, z] = pts[k + 1], q = (u, v, o) => f.at(u, v, o);
        d.k.s.quad(GRILL, q(a - thick, y, 0.1), q(a + thick, y, 0.1), q(b + thick, z, 0.1), q(b - thick, z, 0.1));
        d.k.s.quad(GRILL, q(a + thick, y, 0.1), q(a + thick, y, -0.75), q(b + thick, z, -0.75), q(b + thick, z, 0.1)); d.k.s.quad(GRILL, q(a - thick, y, -0.75), q(a - thick, y, 0.1), q(b - thick, z, 0.1), q(b - thick, z, -0.75));
      }
    }
    d.row(GRILL, f, 0, f.long, step, 0.26, z1 - 0.1, z1 + 0.05, -0.75, 0.1);
  }
  // The ground floor stands back, dark and mostly glass. A plain upper floor crowns the roof.
  const foot = grow(plan, -2.2); d.prism(BLACK, null, foot, g - 1.5, z0); for (const f of around(foot)) { const n = Math.round(f.long / 4.5); for (let i = 0; i < n; i++) d.pane(GLASS, f, (f.long * i) / n + 0.35, (f.long * (i + 1)) / n - 0.35, g + 0.2, 5.6, 0.03); }
  const high = [[-10, -13.4], [8, -13.4], [8, -9], [17.8, -9], [17.8, 7], [-0.6, 7], [-0.6, 0.4], [-10, 0.4]]; d.prism(BLACK, ROOF, high, 26.4, 31.4); belt(d, high, 31.2, 32.1, 0.25, BLACK); for (const f of around(high)) if (f.long > 5) { d.pane(GLASS, f, 0.6, f.long - 0.6, 27.6, 30.6, 0.03); d.row(BLACK, f, 0.6, f.long - 0.6, 2.2, 0.12, 27.6, 30.6, 0.03, 0.1); }
  d.prism(ROOF, ROOF, rect(-9, -2, 2, 4.6), 26.4, 31.4);
}

// ---------- Thurston Memorial Chapel ----------
function chapel(d) {
  const g = 30.4, COPPER = "copper #7f9a86", SHAKE = "slate #6f6457", CORAL = "stone #c9bda3", KOA = "wood #6a4228", W = -8.7, E = 20.4, S = -15.4, N = 13.9, low = 34.7, peak = [1.2, -6.3, 41.1], c = [[W, S], [E, S], [E, N], [W, N]];
  // Four slopes meet over the altar, which is not in the middle. Two of them are copper, over the water, and two are shingled.
  c.forEach((p, i) => { const q = c[(i + 1) % 4], m = i === 0 || i === 3 ? COPPER : SHAKE; d.roof(m, [...p, low], [...q, low], peak); const f = side(p, q); d.curb(m, f, 0, f.long, low - 0.4, low + 0.02, -0.25, 0); });
  c.forEach((p) => d.bar(COPPER, [...p, low + 0.06], [peak[0], peak[1], peak[2] + 0.05], 0.3, 0.16)); d.k.lid(KOA, c, low - 0.35, true);
  for (let i = 1; i < 12; i++) for (const k of [0, 3]) { const p = c[k], q = c[(k + 1) % 4], a = [mix(p[0], q[0], i / 12), mix(p[1], q[1], i / 12)]; d.bar(COPPER, [...a, low + 0.05], [mix(a[0], peak[0], 0.97), mix(a[1], peak[1], 0.97), mix(low, peak[2], 0.97) + 0.04], 0.07, 0.09); }
  d.k.square("glass #a9b9b0", peak[0], peak[1], [[1.05, 40.2], [1.05, 42.2]]); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) post(d, COPPER, peak[0] + a, peak[1] + b, 0.16, 0.16, 40.2, 42.3); d.k.square(COPPER, peak[0], peak[1], [[1.35, 42.2], [0.05, 43.4]]);
  // Coral walls with slim colored windows toward the pond, wooden doors and screens toward the lawn.
  const wall = rect(W + 2, E - 2.2, S + 2, N - 2.2);
  around(wall).forEach((f, i) => {
    if (i === 0 || i === 3) { const at = spread(f.long / 2, 9, f.long / 9.6); d.front(f, 0, f.long, g - 2.5, low + 0.2, [{ y: [g + 1.1, g + 4], w: 0.42, at, arch: true, frame: 0, sill: false, deep: 0.35, fill: (k) => (h, e) => { d.pane("glass #7a4a52", k, h.u0, h.u1, h.y0, h.y1, e); d.pane("glass #3f6484", k, h.u0, h.u1, h.y0 + 0.9, h.y0 + 1.8, e + 0.01); } }], { m: CORAL }); }
    else { d.pane(KOA, f, 0, f.long, g - 1, low, 0); d.row(DARK, f, 0, f.long, 0.8, 0.08, 32.3, low - 0.3, 0, 0.08); for (const s of [f.long / 2 - 6, f.long / 2, f.long / 2 + 6]) { d.block("copper #a8694a", f, s - 1.3, s + 1.3, 32.3, 34.4, 0, 0.12); d.block(DARK, f, s - 0.04, s + 0.04, 32.3, 34.4, 0.12, 0.14); } }
  });
  for (const f of around(rect(W + 0.7, E - 0.7, S + 0.7, N - 0.7)).slice(1, 3)) for (let s = 0.4; s < f.long; s += (f.long - 0.8) / 5) d.curb(KOA, f, s - 0.14, s + 0.14, g, low, -0.28, 0);
  d.box(CORAL, W + 2, E - 0.4, S + 2, N - 0.4, g - 2.5, g + 0.1); d.box("stone #b7ab95", 0, E - 0.4, N - 2.2, N + 1, g, 32.35); d.box("stone #b7ab95", E - 2.2, E + 1, 0, N + 1, g, 32.35);
}

// ---------- The Pacific Club ----------
const SHINGLE = "slate #8d8272", MASON = "brick #e6e1d5", EAVE = "paint #5e5145", POSTS = "paint #e9e4d9";
function pacific(d) {
  const g = 12, eave = 15.6;
  /** A wide hipped roof with deep eaves over solid white walls. `open` lists sides that are a lanai with posts instead of a wall. */
  const wing = (u0, u1, v0, v1, { low = eave, high, hip = Math.min(u1 - u0, v1 - v0) / 2, along = u1 - u0 > v1 - v0 ? "u" : "v", open = [], inset = 1.9, blank = [] }) => {
    const p = rect(u0, u1, v0, v1), q = grow(p, -inset); if (high) d.ridged(SHINGLE, u0, u1, v0, v1, low, high, { along, hip }); for (const f of around(p)) d.curb(EAVE, f, 0, f.long, low - 0.35, low + 0.02, -0.2, 0); d.k.lid(EAVE, p, low - 0.33, true);
    around(q).forEach((f, i) => {
      if (open.includes(i)) { const n = Math.max(1, Math.round(f.long / 3.6)); for (let k = 0; k <= n; k++) { const s = 0.15 + ((f.long - 0.3) * k) / n; d.curb(POSTS, f, s - 0.14, s + 0.14, g - 1, low - 0.3, -0.28, 0); } const b = side(f.plan(0, -2.4), f.plan(f.long, -2.4)); d.pane(DARK, b, 0, b.long, g, low - 0.3, 0); d.row(POSTS, b, 0, b.long, 1.8, 0.1, g, low - 0.3, 0, 0.06);
        // Its floor, on a low wall down to the ground, which falls away on the north side.
        d.pane(MASON, f, 0, f.long, g - 2, g + 0.05, 0); d.face(ROOF, [0, 1, 0], f.at(0, g + 0.05, 0), f.at(f.long, g + 0.05, 0), f.at(f.long, g + 0.05, -2.4), f.at(0, g + 0.05, -2.4)); return; }
      d.pane(MASON, f, 0, f.long, g - 2, low - 0.3, 0); if (blank.includes(i)) return; const n = Math.floor(f.long / 5.5); for (let k = 0; k < n; k++) { const s = (f.long * (k + 0.5)) / n; d.pane(DARK, f, s - 0.7, s + 0.7, g + 0.9, g + 2.7, 0.02); d.row(MASON, f, s - 0.7, s + 0.7, 0.28, 0.1, g + 0.9, g + 2.7, 0.02, 0.08); }
    });
  };
  /** A low skirt of roof with a higher one inside it. */
  const tiered = (o, i, high, along, opts) => { const p = rect(...o), q = rect(...i); wing(...o, { ...opts, high: null }); d.slopes(SHINGLE, p, eave, q, 16.9); d.ridged(SHINGLE, ...i, 16.9, high, { along, hip: Math.min(i[1] - i[0], i[3] - i[2]) / 2 }); };
  tiered([-4.5, 27.2, 3.5, 20.6], [-2.8, 22, 4.2, 15], 18.7, "u", { open: [0], blank: [2] });
  wing(-2.8, 9.4, 18, 31, { high: 17.3, open: [2], hip: 0.01 }); d.pane(MASON, side([9.4, 31], [-2.8, 31]), 0, 12.2, eave, eave + 0.05, 0);
  wing(14.8, 28.6, -21.5, 6, { high: 17.9, open: [3] });
  wing(-1.8, 6, -14, 5, { high: 17, open: [1], hip: 0.01 });
  tiered([-16.6, 18, -31.8, -9.8], [-11.6, 4, -27, -14.8], 18.7, "u", { blank: [0] });
  const flat = rect(3.8, 17.6, -31, -14.4); d.prism(MASON, ROOF, flat, g - 2, 17.4); for (const f of around(flat)) d.parapet(f, 0, f.long, 17.4, 18.8, { m: MASON, cap: POSTS });
  // The garden court.
  d.k.lid("lawn #6f8f4c", rect(5, 15.5, -10.4, 4.5), g + 0.06); d.k.lid("planting #55713e", rect(6.5, 9, -8, -4), g + 0.3);
}

// ---------- The Liljestrand House ----------
const WOOD = "wood #6b4630", LIGHT = "wood #9a7350", SHAKES = "slate #86807a", BLOCK = "brick #e0dacd";
function liljestrand(d) {
  const top = 297.9, base = 295.1, EDGE = "paint #4b3a2d";
  /** A low gable with wide eaves. */
  const roof = (u0, u1, v0, v1, along, low, ridge, over = 0) => { d.ridged(SHAKES, u0, u1, v0, v1, low, ridge, { along, wall: WOOD }); const p = rect(u0, u1, v0, v1); d.k.lid(LIGHT, p, low - 0.06, true); around(p).forEach((f, i) => { const gable = along === "v" ? i % 2 === 0 : i % 2 === 1; if (!gable) return d.curb(EDGE, f, 0, f.long, low - 0.25, low + 0.03, -0.12, 0.02); const m = f.long / 2; for (const g of both) d.k.s.bar(EDGE, f.at(m + g * m, low - 0.08, 0.02), f.at(m, ridge - 0.08, 0.02), 0.16, 0.3); }); };
  roof(-5.2, 4.3, 0, 21, "v", 300.1, 301.65); roof(-9.8, 5.4, -11, 1.4, "v", 299.8, 302.2); roof(-2.2, 12, -10.5, 1.5, "u", 300.3, 302);
  // The bedroom wing: redwood boards, a long band of windows and a balcony over an open lower floor toward the valley.
  const long = rect(-3.6, 2.8, 1, 20), west = around(long)[3], east = around(long)[1];
  d.pane(WOOD, east, 0, east.long, top - 2, 300.1, 0); d.pane(GLASS, east, 1.5, east.long - 1.5, 299, 299.8, 0.03); d.row(WOOD, east, 1.5, east.long - 1.5, 1.3, 0.09, 299, 299.8, 0.03, 0.08); for (const i of [0, 2]) d.pane(WOOD, around(long)[i], 0, 6.4, base - 1, 301.4, 0);
  const upper = (f, a, b) => { d.pane(WOOD, f, a, b, top - 0.3, 300.1, 0); d.pane(GLASS, f, a + 0.3, b - 0.3, top + 0.3, 299.8, 0.03); const n = Math.round((b - a) / 1.7); for (let i = 0; i <= n; i++) { const s = mix(a + 0.3, b - 0.3, i / n); d.block(WOOD, f, s - 0.09, s + 0.09, top, 300, 0, 0.12); } for (let i = 1; i < n; i += 4) d.block(LIGHT, f, mix(a + 0.3, b - 0.3, i / n), mix(a + 0.3, b - 0.3, (i + 1) / n), top + 0.1, 299.9, 0, 0.08); };
  const lower = (f, a, b, deep) => { const w = side(f.plan(a, -deep), f.plan(b, -deep)); d.pane(BLOCK, w, 0, w.long, base - 1, top, 0); const n = Math.round(w.long / 3); for (let i = 0; i < n; i++) if (i % 3 !== 2) { d.pane(GLASS, w, (w.long * i) / n + 0.15, (w.long * (i + 1)) / n - 0.15, base + 0.05, top - 0.35, 0.03); d.block(EDGE, w, (w.long * (i + 0.5)) / n - 0.04, (w.long * (i + 0.5)) / n + 0.04, base, top - 0.35, 0, 0.07); } };
  const balcony = (f, a, b, out) => { d.block(EDGE, f, a, b, top - 0.35, top - 0.05, -0.1, out); d.face(LIGHT, [0, -1, 0], f.at(a, top - 0.35, 0), f.at(b, top - 0.35, 0), f.at(b, top - 0.35, out), f.at(a, top - 0.35, out)); d.curb(EDGE, f, a, b, top + 0.85, top + 0.95, out - 0.12, out); d.curb(EDGE, f, a, b, top + 0.1, top + 0.18, out - 0.1, out - 0.02); d.row(EDGE, f, a, b, 0.3, 0.05, top - 0.05, top + 0.9, out - 0.09, out - 0.03); };
  upper(west, 0, west.long); lower(west, 0, west.long, 1.8); balcony(west, 0, west.long, 1.2); d.k.lid(LIGHT, long, top - 0.32, true); for (let s = 0.4; s < west.long; s += 3.6) d.curb(POSTS, west, s - 0.07, s + 0.07, base - 1, top - 0.3, 0.9, 1.04);
  // The living room turns toward the view, with glass on three sides and a deck.
  const big = [[-7.8, -9.4], [10.4, -9.4], [10.4, 0.2], [-7.8, 0.2]], [south, side1, north, view] = around(big);
  for (const f of [south, view]) { upper(f, 0, f.long); lower(f, 0, f.long, 0.6); } for (const f of [north, side1]) d.pane(WOOD, f, 0, f.long, base - 1, 300.2, 0); d.pane(GLASS, side1, 1, 4.5, top + 0.9, 299.7, 0.03);
  for (const f of [south, view]) d.pane(GLASS, f, f === view ? 1 : 3.2, f === view ? f.long - 1 : 8.6, 300.1, 301, 0.02); balcony(view, -0.8, view.long + 0.8, 1.7); balcony(south, 0, 9, 1.6);
  d.block(BLOCK, south, 11, 13, base - 1, 302.9, -0.6, 0.5);
  // The carport on crossed posts, and the walk to the door.
  roof(7.8, 18.1, 0.8, 9.7, "u", 300.2, 301.35); for (const u of [9.6, 13, 16.4]) for (const v of [2.4, 8.2]) { post(d, WOOD, u, v, 0.22, 0.22, 297, 300.2); for (const g of both) d.bar(WOOD, [u, v, 298.6], [u + g * 1.3, v, 300.2], 0.14, 0.14); } for (const v of [2.4, 8.2]) d.bar(WOOD, [8, v, 300.05], [17.9, v, 300.05], 0.2, 0.3);
  d.k.lid("concrete #9b968c", rect(4.3, 18, 1.6, 9.5), 297.85); d.prism(BLOCK, "concrete #9b968c", rect(-3.6, 10.4, -9.4, 0.2), base - 1, base + 0.05);
}

// ---------- Outrigger Canoe Club ----------
function outrigger(d) {
  const g = 3, floor = 3.9, CORAL = "stone #d0c5ad", COPPER = "copper #8c7a5e", LATH = "wood #a08a6c", TERRACE = "stone #c9b99a";
  /** A flat roof with a copper edge, on coral walls or on posts. */
  const flat = (r, top, { open = [0, 1, 2, 3], inset = 1.3, every = 5 } = {}) => { const p = rect(...r); slab(d, COPPER, p, top - 0.55, top, LATH); d.k.lid(ROOF, grow(p, -0.25), top + 0.02); around(grow(p, -inset)).forEach((f, i) => { if (!open.includes(i)) return d.pane(CORAL, f, 0, f.long, g - 2, top - 0.5, 0); const n = Math.max(1, Math.round(f.long / every)); for (let k = 0; k <= n; k++) { const s = 0.3 + ((f.long - 0.6) * k) / n; d.curb(CORAL, f, s - 0.3, s + 0.3, g - 2, top - 0.5, -0.6, 0); } }); return p; };
  /** A pergola: rows of slats on beams. */
  const pergola = (u0, u1, v0, v1, z) => { for (let u = u0 + 0.3; u < u1; u += 0.7) d.box(LATH, u - 0.07, u + 0.07, v0, v1, z - 0.2, z); for (let v = v0 + 0.6; v < v1; v += 4.6) { d.box(COPPER, u0, u1, v - 0.12, v + 0.12, z - 0.55, z - 0.2); for (let u = u0 + 0.6; u < u1; u += 4.6) post(d, CORAL, u, v, 0.45, 0.45, g - 1, z - 0.5); } };
  // The dining lanai toward the sea lies under pergolas, with two higher flat roofs over it.
  pergola(-28.8, -9.8, -26, -8, 6.75); pergola(-15.5, 7.6, -11.8, 3.6, 6.75); flat([-20.2, -9.8, -22.6, -11.6], 8.05); flat([-7.2, 2.4, -10, 1.6], 8.1);
  // The halls behind.
  flat([-8, 24.8, -23.5, -12], 8.9, { open: [3] }); flat([-1, 24.8, -29.6, -23.5], 8, { open: [3], every: 4 }); flat([10.8, 24.2, -12, 4.2], 8.25, { open: [3] }); flat([25, 33, -27.4, -20], 7, { open: [1] });
  for (const f of [side([-6.7, -22.2], [8, -22.2]), side([22.9, -11], [22.9, 3])]) for (let s = 1; s < f.long - 1.5; s += 3) { d.pane(GLASS, f, s, s + 2, 4.6, 7, 0.03); d.row(LATH, f, s, s + 2, 0.4, 0.1, 4.6, 7, 0.03, 0.1); }
  d.k.lid(TERRACE, rect(-29, 24, -27, 4), floor); for (const f of around(rect(-29, 24, -27, 4))) d.pane(CORAL, f, 0, f.long, g - 2, floor, 0); d.k.lid("planting #5a7a42", rect(4.2, 10.2, -11.5, -1), floor + 0.4);
  // The parking deck beside the entrance.
  const deck = rect(6.8, 33, 4.4, 26); d.k.lid("concrete #a9a598", deck, 5.9); for (const f of around(deck)) { d.curb(CORAL, f, 0, f.long, 5.4, 6.8, -0.25, 0); d.pane(DARK, f, 0, f.long, g - 1, 5.4, -0.8); for (let s = 0.4; s < f.long; s += (f.long - 0.8) / 5) d.curb(CORAL, f, s - 0.3, s + 0.3, g - 1, 5.5, -0.7, -0.1); }
}

const commons = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name).replaceAll("%20", "_")}`;
const note = "Roofs, heights and floors come from the 2020 laser scan of the US Geological Survey. ";
await build([
  { id: "ibm-building", building: "w134104683", name: "IBM Building", mid: [-1141.7, -615], turn: -4.3, draw: ibm, notes: `${note}The grille follows ${commons("IBM Building front view, Honolulu.jpg")} and ${commons("IBM Building corner view.jpg")}. Its pieces are a little fewer than the real 1,360. The rooms added to the roof and beside the building since 2013 are only plain blocks or left out.` },
  { id: "thurston-chapel", building: "w203673669", name: "Thurston Memorial Chapel", mid: [1215.7, 550], turn: 2.8, draw: chapel, notes: `${note}The two kinds of roof, the coral walls, the doors and the lantern follow the description on https://sah-archipedia.org/node/10994. The number of windows, their colors and the posts are estimated.` },
  { id: "pacific-club", building: "w804829894", name: "The Pacific Club", mid: [-1477, 1467], turn: 24.5, draw: pacific, notes: `${note}Which sides are walls and which are open follows the description on https://sah-archipedia.org/node/11130. The windows, the posts and the colors are estimated.` },
  { id: "liljestrand-house", building: "w486891894", name: "Liljestrand House", mid: [910.6, 2910.7], turn: 13, draw: liljestrand, notes: `${note}The fronts follow ${commons("LiljestrandHouse-makai-elevation.jpg")} and ${commons("LiljestrandHouse-from-driveway-near.jpg")}. The house is a museum with tours, see https://www.liljestrandhouse.org/tours/. The north end, which trees hide in the scan, and the window sizes are estimated.` },
  { id: "outrigger-canoe-club", building: "w352316977", name: "Outrigger Canoe Club", mid: [1946.5, -4015.3], turn: 19.6, draw: outrigger, notes: `${note}The flat roofs with copper edges, the coral walls and the pergolas follow the description on https://sah-archipedia.org/node/11047. The posts, the walls and the colors are estimated.` },
]);
