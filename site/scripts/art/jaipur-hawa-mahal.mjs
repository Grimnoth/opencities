// The Hawa Mahal: a street front of thirteen bays, four storeys high, under a fifth that rises toward its middle like a crown.
// Number and order of the bays, their proportions, roofs and colors were compared with this photo by Chainwit., CC BY-SA 4.0:
// https://commons.wikimedia.org/wiki/File:East_facade_Hawa_Mahal_Jaipur_from_ground_level_(July_2022)_-_img_01.jpg
// It rises 15 m (https://en.wikipedia.org/wiki/Hawa_Mahal) "from its elevated base" (https://www.culturalindia.net/monuments/hawa-mahal.html), so its ground storey comes on top of that.
// The place and depth follow OpenStreetMap's walls and court, and the width Google's Open Buildings 2.5D heights (https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_Research_open-buildings-temporal_v1).
//   node --experimental-strip-types site/scripts/art/jaipur-hawa-mahal.mjs places/in/jaipur
import { behind, box, facet, jaipur, mughal, put, sides, spot } from "./jaipur-kit.mjs";

const { abs, cos, max, min, PI, round, sign, sin } = Math, folder = process.argv[2];
const WALL = "stone #b3664f", DEEP = "stone #9c5443", FACE = "stone #cf9482", LINE = "stone #f2dfd2", DOMES = "stone #c67f6a", FLOOR = "stone #b98a76", DARK = "stone #57352e", GREEN = "stone #1f7a5c", TIP = "gold #b08a3c";
const SIDE = "stone #cb8672", CREAM = "stone #dcc49c", PALE = "stone #ece0c4", NET = "stone #8d6a5c";
const m = jaipur(mughal()), { s } = m, BASE = 5.2, HALF = 13.25;
const front = sides(box(-1, 1, -1, 0)).find((f) => f.out[1] < -0.9), F = { ...front, at: (u, y, d) => [u, y, d ?? 0] };
// Wide bays with three domes and slim ones, from the middle outward. The front is the same on both sides.
const BAYS = [[0, "wide", 2.75], [2.25, "slim", 1.35], [4.45, "wide", 2.45], [6.75, "slim", 1.3], [8.4, "slim", 1.3], [10.5, "wide", 2.1], [12.55, "slim", 1.3]];
const all = BAYS.flatMap((b) => (b[0] ? [[-b[0], ...b.slice(1)], b] : [b]));

/** Half of a dome against a wall, on a plan of points given for t from 0 to 1. Its edge bends up by `bend` over the middle, and it reaches `back` meters into the wall. */
function hood(f, plan, u, edge, top, bend, { skin = DOMES, line = LINE, over = 1.14, back = 0, parts = 14, spike = 0.4 } = {}) {
  const foot = (t) => edge + bend * max(0, 1 - (abs(t - 0.5) / 0.36) ** 2), shape = [[over, 0], [1.02, 0.16], [0.97, 0.42], [0.82, 0.68], [0.55, 0.88], [0.25, 0.98], [0, 1]];
  const at = (t, k, q, d = 0) => { const [x, o] = plan(t); return f.at(u + x * k, foot(t) + (top - foot(t)) * q + d, o * k); };
  for (let i = 0; i < parts; i++) {
    const a = i / parts, b = (i + 1) / parts;
    // The wall between a straight top and the bent edge, the white rim, and the dome.
    const [p, q] = [plan(a), plan(b)]; s.quad(FACE, f.at(u + p[0], edge - 0.05, p[1]), f.at(u + q[0], edge - 0.05, q[1]), f.at(u + q[0], foot(b), q[1]), f.at(u + p[0], foot(a), p[1]));
    s.quad(line, at(a, 1, 0, -0.1), at(b, 1, 0, -0.1), at(b, over, 0, -0.06), at(a, over, 0, -0.06)); s.quad(line, at(a, over, 0, -0.06), at(b, over, 0, -0.06), at(b, over, 0, 0.03), at(a, over, 0, 0.03));
    for (let j = 0; j + 1 < shape.length; j++) s.quad(j ? skin : line, at(a, shape[j][0], shape[j][1], j ? 0 : 0.03), at(b, shape[j][0], shape[j][1], j ? 0 : 0.03), at(b, ...shape[j + 1]), at(a, ...shape[j + 1]));
  }
  // The same outline goes back over the room as a vault.
  if (back) for (const [t, e] of [[0, -1], [1, 1]]) { const pts = shape.map(([k, q]) => [u + plan(t)[0] * k, foot(t) + (top - foot(t)) * q]); for (let j = 0; j + 1 < pts.length; j++) { const [p, q] = [pts[j], pts[j + 1]], r = [f.at(...p, 0), f.at(...p, -back), f.at(...q, -back), f.at(...q, 0)]; s.quad(skin, ...(e > 0 ? r : r.reverse())); } }
  if (spike) { const [x, n] = spot(f, u, 0.06); m.finial(TIP, x, n, top - 0.04, spike, 0.055); }
}

/** A bay window with three faces. `y0` is its floor, `eave` the edge of its roof and `top` the top of its dome. */
function bay(f, u, kind, w, y0, eave, top, { out = kind === "wide" ? 0.95 : 0.75, corbel = 0.62, face = FACE, skin = DOMES, back = 0, open = false, spike = 0.4, rail = false } = {}) {
  const wide = kind === "wide", c = wide ? 0.29 : 0.24, P = [[-w / 2, 0], [-w * c, out], [w * c, out], [w / 2, 0]];
  const ring = (k) => P.map(([x, d]) => [u + x * k, d * k]), band = (name, a, b, ya, yb) => { for (let i = 0; i < 3; i++) s.quad(name, f.at(a[i][0], ya, a[i][1]), f.at(a[i + 1][0], ya, a[i + 1][1]), f.at(b[i + 1][0], yb, b[i + 1][1]), f.at(b[i][0], yb, b[i][1])); };
  const at = ring(1);
  if (corbel) { band(DEEP, ring(0.72), ring(0.9), y0 - corbel, y0 - corbel * 0.6); band(LINE, ring(0.94), ring(0.94), y0 - corbel * 0.6, y0 - corbel * 0.52); band(DOMES, ring(0.86), ring(1), y0 - corbel * 0.52, y0 - 0.12); band(LINE, ring(1.07), ring(1.07), y0 - 0.13, y0); band(LINE, ring(1.07), ring(1), y0, y0 + 0.02); }
  band(face, at, at, y0, eave);
  const high = eave - 0.1, sill = y0 + (eave - y0) * 0.24;
  for (let i = 0; i < 3; i++) {
    const g = facet(f, at[i], at[i + 1]), l = g.long / 2 - 0.05, mid = i === 1;
    if (open) { if (mid || !wide) m.niche(g, 0, min(1.3, l * 1.5), y0 + 0.05, high, { back: DARK, rise: l * 0.55, frame: PALE, line: 0.06 }).fill({ u0: -min(0.65, l * 0.75), u1: min(0.65, l * 0.75), y0: y0 + 0.05 }, 0.02); continue; }
    m.outline(LINE, g, 0, l * 2, y0 + 0.04, high, 0.015, 0.05);
    // A carved panel in white under the lattice.
    if (rail) for (let q = -3; q <= 3; q++) m.pane(LINE, g, (q * l) / 4 - 0.03, (q * l) / 4 + 0.03, y0 + 0.08, sill - 0.05, 0.02);
    else { m.outline(LINE, g, 0, l * 1.8, y0 + 0.1, sill, 0.02, 0.03); const a = y0 + 0.05 + (sill - y0) / 2, r = (sill - y0) * 0.24, v = min(l * 0.55, r * 2.6); s.quad(LINE, g.at(-v, a, 0.03), g.at(0, a - r, 0.03), g.at(v, a, 0.03), g.at(0, a + r, 0.03)); }
    // The lattice: small dark holes in a pale net, with an arch over the middle, and a green shutter.
    const h = l * (mid && wide ? 0.8 : 0.76), cols = mid && wide ? 6 : 3, step = (h * 2) / cols, rows = max(3, round((high - 0.08 - sill) / step / 1.05)), rise = (high - 0.08 - sill) / rows, tall = high - 0.08 - sill;
    m.pane(LINE, g, -h - 0.04, h + 0.04, sill + 0.05, sill + 0.05 + tall * 0.72, 0.018); m.pane(LINE, g, -h * 0.72, h * 0.72, sill + tall * 0.72, high - 0.06, 0.018);
    for (let q = 0; q < rows; q++) for (let p = 0; p < cols; p++) { const x = -h + step * (p + 0.5), y = sill + 0.05 + rise * (q + 0.5); if ((y - sill) / tall > 0.72 && abs(x) > h * 0.7) continue; const a = step * 0.37, b = rise * 0.37; s.quad(DARK, g.at(x - a, y - b, 0.03), g.at(x + a, y - b, 0.03), g.at(x + a, y + b, 0.03), g.at(x - a, y + b, 0.03)); }
    if (mid || wide) { const q = mid && wide ? 0.27 : 0.12, y = sill + 0.06, t = mid && wide ? 0.62 : 0.4; m.pane(GREEN, g, -q, q, y, y + t * 0.75, 0.045); s.tri(GREEN, g.at(-q, y + t * 0.75, 0.045), g.at(q, y + t * 0.75, 0.045), g.at(0, y + t, 0.045)); }
  }
  const round8 = (k) => (t) => { const a = PI * (1 - t); return [(cos(a) * w * k) / 2, sin(a) ** 0.8 * out * k]; };
  const flat = (t) => { const v = t * 3, i = min(2, Math.floor(v)), e = v - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * e, P[i][1] + (P[i + 1][1] - P[i][1]) * e]; };
  if (!wide) {
    // An eave, a drum and a dome.
    band(DEEP, ring(1), ring(1.32), eave, eave - 0.09); band(LINE, ring(1.32), ring(1.32), eave - 0.09, eave - 0.04); band(skin, ring(1.32), ring(1), eave - 0.04, eave + 0.1);
    hood(f, round8(1), u, eave + 0.14, top, 0, { skin, over: 1.08, back, parts: 10, spike });
    if (back) for (const [i, e] of [[0, -1], [3, 1]]) { const g = [f.at(at[i][0], y0, 0), f.at(at[i][0], y0, -back), f.at(at[i][0], eave + 0.16, -back), f.at(at[i][0], eave + 0.16, 0)]; s.quad(face, ...(e > 0 ? g : g.reverse())); }
    return;
  }
  hood(f, flat, u, eave, top, (top - eave) * 0.52, { skin, back, parts: 18, spike });
  // Three smaller domes in front of the big one, each over a face.
  const a = facet(f, at[1], at[2]), [x, d] = [w * c * 0.98, out * 0.72];
  hood({ ...f, at: (v, y, e = 0) => f.at(v, y, e + d) }, (t) => { const q = PI * (1 - t); return [cos(q) * x, sin(q) * (out * 1.12 - d)]; }, u, eave + (top - eave) * 0.5, eave + (top - eave) * 0.86, 0.0, { skin, over: 1.06, parts: 8, spike: spike * 0.55 });
  for (const e of [-1, 1]) { const [px, pn] = spot(f, u + e * w * 0.41, out * 0.42); m.dome(skin, px, pn, eave + 0.02, w * 0.135, (top - eave) * 0.5, { tip: TIP, spike: spike * 0.55, parts: 8, cap: skin }); }
  if (back) for (const [i, e] of [[0, -1], [3, 1]]) { const g = [f.at(at[i][0], y0, 0), f.at(at[i][0], y0, -back), f.at(at[i][0], eave, -back), f.at(at[i][0], eave, 0)]; s.quad(face, ...(e > 0 ? g : g.reverse())); }
}

// ---- The street wall. Four storeys reach nearly the full width, and the wall steps down beside the fifth.
const PLINTH = 1.55, UP = [null, 6.05, 9.75, 13.15], CEIL = [BASE, 8.95, 12.45, 16.25], EAVE = [null, 8.05, 11.65, 15.2];
m.wall(WALL, F, -HALF, HALF, 0, CEIL[1], 0); m.wall(WALL, F, -13.05, 13.05, CEIL[1], CEIL[2], 0); m.wall(WALL, F, -12.85, 12.85, CEIL[2], 14.15, 0); m.wall(WALL, F, -11.75, 11.75, 14.15, 14.75, 0); m.wall(WALL, F, -9.25, 9.25, 14.75, 15.75, 0); m.wall(WALL, F, -6, 6, 15.75, CEIL[3], 0);
for (const [u, kind, w] of all) {
  const wide = kind === "wide", far = abs(u) > 9;
  for (const j of [1, 2, 3]) {
    if (j === 3 && far) { bay(F, u, kind, w, wide ? 13.1 : 12.75, wide ? 14.65 : 14.1, wide ? 15.75 : 14.8, { corbel: 0.4, back: 3.4, spike: 0.45 }); continue; }
    const top = CEIL[j] - (wide ? 0.05 : j === 3 ? 0.5 : 0.62);
    bay(F, u, kind, w, UP[j], EAVE[j] - (wide ? 0.1 : 0.12), top, { corbel: j === 1 ? 0.55 : 0.75, spike: 0.3 });
    // A slim bay has a second, smaller dome above the first, flat against the wall.
    if (!wide) { m.block(FACE, F, u - w * 0.46, u + w * 0.46, top - 0.32, top + 0.04, 0, 0.3); hood(F, (t) => { const a = PI * (1 - t); return [cos(a) * w * 0.44, sin(a) * 0.36]; }, u, top + 0.06, top + 0.52, 0, { parts: 8, over: 1.12, spike: 0.22 }); }
  }
  // The ground storey is a plain wall with shallow blind bays under painted domes.
  const y0 = PLINTH, eave = 3.75, l = w / 2; m.block(WALL, F, u - l, u + l, y0, eave, 0, 0.32); m.outline(LINE, F, u, w - 0.04, y0 + 0.02, eave, 0.335, 0.05);
  const n = wide ? [[-0.37, 0.2], [0, 0.46], [0.37, 0.2]] : [[-0.31, 0.27], [0, 0.29], [0.31, 0.27]];
  for (const [c, k] of n) { const v = u + c * w, q = w * k; m.outline(LINE, F, v, q, y0 + 0.08, y0 + 0.55, 0.34, 0.035); const a = q * 0.28; s.quad(LINE, F.at(v - a, y0 + 0.31, 0.345), F.at(v, y0 + 0.2, 0.345), F.at(v + a, y0 + 0.31, 0.345), F.at(v, y0 + 0.42, 0.345)); m.niche(F, v, q * 0.86, y0 + 0.62, eave - 0.1, { back: DEEP, rise: q * 0.5, frame: LINE, line: 0.035 }).fill({ u0: v - q * 0.43, u1: v + q * 0.43 }, 0.335); if (wide && !c) for (const y of [2.45, 3.05]) { m.pane(FACE, F, v - 0.26, v + 0.26, y - 0.2, y + 0.24, 0.35); m.pane(DARK, F, v - 0.15, v + 0.15, y - 0.12, y + 0.14, 0.36); } }
  m.mould(LINE, F, u - l - 0.12, u + l + 0.12, [[0.32, eave - 0.02], [0.52, eave - 0.05], [0.52, eave + 0.02], [0.3, eave + 0.08]]);
  hood(F, (t) => { const a = PI * (1 - t); return [cos(a) * w * 0.48, sin(a) * 0.36]; }, u, eave + 0.1, eave + (wide ? 0.95 : 0.9), wide ? 0.42 : 0, { parts: 14, spike: 0, skin: WALL });
}
// The white lines between storeys, the long eave over the ground storey, and the carved base.
for (const [y, h] of [[UP[1] - 0.1, HALF], [UP[2] - 0.1, 13.05], [UP[3] - 0.1, 12]]) m.mould(LINE, F, -h, h, [[0, y - 0.05], [0.1, y - 0.03], [0.1, y + 0.05], [0, y + 0.09]]);
for (const [h, y] of [[9.25, 15.75], [6, CEIL[3]]]) m.mould(DEEP, F, -h, h, [[0, y - 0.2], [0.3, y - 0.05], [0.3, y + 0.02], [0, y + 0.04]]);
m.mould(DOMES, F, -HALF - 0.2, HALF + 0.2, [[0, BASE - 0.2], [1.15, BASE - 0.3], [1.15, BASE - 0.2], [0, BASE + 0.12]]); m.mould(LINE, F, -HALF - 0.2, HALF + 0.2, [[1.16, BASE - 0.32], [1.16, BASE - 0.2]]);
m.wall(DEEP, F, -HALF - 0.1, HALF + 0.1, -0.6, PLINTH, 0.42); m.mould(LINE, F, -HALF - 0.1, HALF + 0.1, [[0.42, PLINTH - 0.16], [0.55, PLINTH - 0.1], [0.55, PLINTH], [0, PLINTH + 0.03]]); m.pane(FACE, F, -HALF - 0.1, HALF + 0.1, 0.75, 1.15, 0.44); m.row(LINE, F, -HALF, HALF, 0.34, 0.2, 0.85, 1.05, 0.44, 0.46);

// ---- The crown: nine small rooms whose domes follow a curve, with slim ribbed towers between them. Its back faces the court and is plastered cream.
const DEPTH = 3.4, rear = behind(F, -DEPTH), CROWN = { 0: [16.35, 18.35, 19.72], 2.25: [16.9, 18.15, 19.05], 4.45: [16.35, 17.95, 19.05], 6.75: [15.95, 17.25, 18.1], 8.4: [15.85, 16.65, 17.35] };
for (const [u, kind, w] of all) {
  const c = CROWN[abs(u)]; if (!c) continue;
  const base = abs(u) > 6 ? 15.75 : CEIL[3]; if (c[0] > base) m.block(DOMES, F, u - w / 2, u + w / 2, base, c[0], -DEPTH, 0.5);
  bay(F, u, kind, w, ...c, { corbel: 0, back: DEPTH, spike: u ? 0.42 : 0.52, out: kind === "wide" ? 0.75 : 0.55, rail: true });
  bay(rear, -u, kind, w, base, c[1], c[2], { corbel: 0, open: true, face: CREAM, skin: "stone #d6b48c", out: 0.5, spike: 0.42 });
}
for (const [u, y0, top] of [[1.55, 16.2, 19.25], [2.97, 16.2, 19.05], [5.93, 15.55, 18.45], [7.6, 15.4, 17.75], [9.2, 14.7, 16.85]]) for (const e of [-1, 1]) for (const [d, name] of [[0.3, FACE], [-DEPTH - 0.2, CREAM]]) {
  m.turned(DOMES, e * u, -d, [[0.2, y0], [0.42, y0 + 0.12], [0.42, y0 + 0.5], [0.32, y0 + 0.6], [0.4, y0 + 0.72], [0.4, y0 + 1.05], [0.3, y0 + 1.15]], 8); m.turned(name, e * u, -d, [[0.3, y0 + 1.1], [0.27, top - 0.42]], 8); m.turned(LINE, e * u, -d, [[0.27, top - 0.46], [0.38, top - 0.42], [0.38, top - 0.36], [0.3, top - 0.32]], 8);
  m.dome(DOMES, e * u, -d, top - 0.34, 0.31, 0.5, { tip: TIP, spike: 0.36, parts: 8, cap: DOMES });
}
// Behind the rooms of the crown and the outer bays the storeys are one room deep.
for (const [h, y0, y1] of [[12.85, CEIL[2], 14.15], [11.75, 14.15, 14.75], [9.25, 14.75, 15.75], [6, 15.75, CEIL[3]]]) { const p = box(-h, h, 0, DEPTH); for (const f of sides(p)) if (f.out[1] > -0.9) m.pane(f.out[1] > 0.9 ? CREAM : WALL, f, -f.long / 2, f.long / 2, y0, y1, 0); m.lid(FLOOR, p, y1); }
for (const [u] of all) if (abs(u) < 11) m.niche(rear, u, 1.2, 12.7, 14.9 - (abs(u) > 9 ? 0.4 : 0), { back: DARK, rise: 0.5, frame: PALE, line: 0.09 }).fill({ u0: u - 0.6, u1: u + 0.6 }, 0.03);
// ---- The lower storeys reach back to the court, with terraces that step up behind the front.
for (const [y0, y1, h, deep] of [[0, BASE, HALF, 11.4], [BASE, CEIL[1], HALF, 11.4], [CEIL[1], CEIL[2], 13.05, 6.2]]) {
  const plan = box(-h, h, 0, deep);
  for (const f of sides(plan)) {
    if (f.out[1] < -0.9) continue;
    const l = f.long / 2, back = f.out[1] > 0.9;
    if (!back) m.wall(WALL, f, -l, l, y0, y1, 0);
    else {
      m.arcade(f, -l, l, y0, y1, 9, { wall: CREAM, deep: 0.9, back: DARK, line: PALE, post: 0.4, spring: 0.62, head: 0.6 });
      m.mould(CREAM, f, -l, l, [[0, y1 - 0.3], [0.7, y1 - 0.5], [0.7, y1 - 0.42], [0, y1 - 0.1]]);
    }
    m.parapet(back ? CREAM : WALL, f, -l, l, y1, 0.8, { dark: back ? DARK : undefined, pitch: 0.8, thick: 0.2 });
  }
  m.lid(FLOOR, plan, y1);
}

// ---- The buildings it leans on: a plain wall on the left, a square tower with a kiosk on the right, and low shops along the street.
{ const plan = box(-21.5, -HALF, 0.5, 5.4), T = 12.1; for (const f of sides(plan)) { const l = f.long / 2; m.pane(SIDE, f, -l, l, 0, T, 0); if (f.out[1] < -0.9) for (const y of [6.1, 9.2, 10.6]) for (let i = 0; i < 4; i++) m.pane(DARK, f, -3 + i * 1.75, -2.65 + i * 1.75, y, y + 0.5, 0.03); m.mould(LINE, f, -l, l, [[0, T - 0.12], [0.2, T - 0.05], [0.2, T], [0, T + 0.02]]); m.parapet("stone #e6d3bd", f, -l, l, T, 0.95, { dark: NET, pitch: 0.42, thick: 0.15 }); } m.lid(FLOOR, plan, T); }
{ const plan = box(HALF, HALF + 3, 0.4, 3.6), T = 14.2; for (const f of sides(plan)) { const l = f.long / 2; m.wall(SIDE, f, -l, l, 0, T, 0, [-0.72, 0.72].map((u) => m.niche(f, u, 1.15, 12.4, 13.6, { deep: 0.3, rise: 0.3, back: DARK, side: SIDE }))); for (const y of [8.2, 9.8]) { m.pane(FACE, f, 0.45, 1.05, y, y + 0.7, 0.03); m.pane(DARK, f, 0.6, 0.9, y + 0.15, y + 0.55, 0.04); } m.mould(DOMES, f, -l, l, [[0, T - 0.35], [0.4, T - 0.2], [0.4, T - 0.05], [0, T]]); m.parapet("stone #d9b98f", f, -l, l, T, 0.95, { dark: DARK, pitch: 0.45, thick: 0.12 }); } m.lid(FLOOR, plan, T); m.chhatri(HALF + 1.1, 2, T, { r: 0.85, h: 1.5, rise: 0.5, sides: 4, stone: SIDE, dome: DOMES, eave: DOMES, tip: TIP, out: 0.35, spike: 0.35, arches: true }); }
for (const e of [-1, 1]) {
  const a = HALF, b = 21.5, plan = e < 0 ? box(-b, -a, -0.25, 5) : box(a, b, -0.25, 5), T = 7.9;
  for (const f of sides(plan)) {
    if (f.out[0] * e < -0.9) continue;
    const l = f.long / 2, street = f.out[1] < -0.9, n = 5, step = f.long / n; m.pane(SIDE, f, -l, l, 0, T, 0); if (!street) continue;
    for (let i = 0; i < n; i++) { const u = -l + step * (i + 0.5); m.pane(DARK, f, u - step * 0.4, u + step * 0.4, 0, 3, 0.03); m.outline(LINE, f, u, step * 0.94, 5.5, T - 0.25, 0.03, 0.05); m.niche(f, u, step * 0.72, 5.7, T - 0.5, { back: FACE, rise: 0.5, frame: LINE, line: 0.05 }).fill({ u0: u - step * 0.36, u1: u + step * 0.36 }, 0.03); m.lattice(f, u - step * 0.26, u + step * 0.26, 5.85, 7.1, 4, 5, { dark: DARK, d: 0.04, gap: 0.3 }); }
    m.mould(DOMES, f, -l, l, [[0, 4.45], [1, 4.3], [1, 4.4], [0, 4.75]]); m.mould(LINE, f, -l, l, [[0, T - 0.12], [0.3, T - 0.05], [0.3, T], [0, T + 0.04]]);
  }
  m.lid(FLOOR, plan, T);
}
if (process.env.STRAIGHT !== "1") m.turn(75.5);
await put(folder, m, {
  id: "hawa-mahal", deep: 0.9, name: "Hawa Mahal", building: "r1460207", at: [26.923879, 75.826888], partly: true,
  notes: "The street front, the wing behind it and the walls it leans on, on OpenStreetMap's lines. Its 15 m (https://en.wikipedia.org/wiki/Hawa_Mahal) count from its elevated base (https://www.culturalindia.net/monuments/hawa-mahal.html), so with the ground storey it is about 20 m. The width of 26.5 m is estimated from Google's Open Buildings 2.5D heights. The bays, crown, colors and proportions were compared with photos on Wikimedia Commons. The arcades toward the court and the depth of the upper storeys are estimates. The real front has 953 small windows. The model has fewer.",
});
