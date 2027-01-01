// Sapporo TV Tower: a red steel lattice around a white lift shaft, with a green building on its legs, a panel with a plain clock on each side, and an eight-sided deck. Widths at every height are from PLATEAU (CC BY 4.0), and the rest is simplified from an openly licensed photo on Wikimedia Commons, "Sapporo TV tower, at odori park.JPG" by Masgatotkaca (CC BY 3.0). It is credited in the place's SOURCES.md.
import { solid } from "./osaka-kit.mjs";
import { along, mix, plus, rect, round } from "./tools.mjs";

const { abs, cos, sin, max } = Math;
const RED = "lamp #b5402f", BAR = "paint #a93b2d", WHITE = "paint #e3e2dc", GREEN = "metal #23704a", DEEP = "metal #1c5a3c", GLASS = "glass #4a5a62", PALE = "metal #dfe3df", DARK = "metal #3b3a39", FOOT = "concrete #a9a69e";
/** Half the width of the tower at each height. */
const HALF = [[0, 16.6], [3.5, 16.2], [18.5, 12.7], [27.5, 10.5], [30.5, 9.8], [45.5, 7.4], [60.5, 5.7], [75.5, 4.45], [90.5, 3.35], [105, 2.6], [122, 2.05]];

/** Its middle is 0, x runs to the east and z to the south before it is turned. */
export function tvTower() {
  const s = solid(), half = (y) => along(HALF, y), corner = (k, y, out = 0) => { const h = half(y) + out, [x, z] = [[1, 1], [1, -1], [-1, -1], [-1, 1]][k % 4]; return [x * h, y, z * h]; }, between = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  // A square with cut corners.
  const cut = (h, c, y) => [[-h + c, h], [h - c, h], [h, h - c], [h, -h + c], [h - c, -h], [-h + c, -h], [-h, -h + c], [-h, h - c]].map(([x, z]) => [x, y, z]);

  // Four feet, and legs that lean inward under the building, tied by two braces that meet under its middle.
  for (let k = 0; k < 4; k++) {
    const [x, , z] = corner(k, 1); s.skin(FOOT, [rect(x, z, 3, 3, -1), rect(x, z, 2.6, 2.6, 2.1)]);
    s.bar(RED, corner(k, 1.5), corner(k, 19.5), 1.25);
    const a = corner(k, 3.5), b = corner(k + 1, 3.5), top = between(corner(k, 19), corner(k + 1, 19), 0.5), mid = (p, t) => between(p, top, t);
    for (const [p, q] of [[a, k], [b, k + 1]]) { s.bar(RED, p, top, 0.85); s.bar(BAR, mid(p, 0.45), corner(q, 11), 0.5); s.bar(BAR, mid(p, 0.45), between(corner(k, 19), corner(k + 1, 19), q === k ? 0.225 : 0.775), 0.55); }
    s.bar(BAR, corner(k, 19), corner(k + 1, 19), 0.7);
  }
  // The green building: two floors behind bands of windows, wider at the top.
  s.skin(DEEP, [cut(12.2, 2.6, 19), cut(13.6, 3, 20.1)], { base: true });
  const band = (m, h0, y0, h1, y1) => s.skin(m, [cut(h0, 3.2, y0), cut(h1, 3.3, y1)], { cap: false });
  band(GREEN, 13.7, 20.1, 13.9, 21); band(GLASS, 13.75, 21, 13.9, 22.6); band(GREEN, 14, 22.6, 14.6, 25); band(GLASS, 14.5, 25, 14.65, 26.5); s.skin(GREEN, [cut(14.9, 3.3, 26.5), cut(15.1, 3.4, 27.7)], { base: true });
  for (const [h, y0, y1] of [[13.86, 21, 22.6], [14.6, 25, 26.5]]) { const a = cut(h, 3.2, y0), b = cut(h + 0.1, 3.2, y1); a.forEach((p, i) => { const q = a[(i + 1) % 8], n = i % 2 ? 3 : 12; for (let j = 0; j < n; j++) s.bar(i % 2 ? GREEN : PALE, between(p, q, j / n), between(b[i], b[(i + 1) % 8], j / n), 0.16); }); }
  for (const [h, y] of [[14.05, 22.65], [14.75, 24.9], [15.1, 27.7]]) { const a = cut(h, 3.3, y); a.forEach((p, i) => s.bar(DEEP, p, a[(i + 1) % 8], 0.25)); }
  // Rails and the plant room on its roof.
  s.skin(PALE, [cut(11, 1, 27.7), cut(11, 1, 29.3)], { base: true }); { const a = cut(14.2, 3.2, 28.9); a.forEach((p, i) => { for (const h of [0, -0.6]) s.bar(WHITE, plus(p, [0, h, 0]), plus(a[(i + 1) % 8], [0, h, 0]), 0.1); for (let j = 0; j < 5; j++) { const q = between(p, a[(i + 1) % 8], j / 5); s.bar(WHITE, plus(q, [0, -1.3, 0]), q, 0.09); } }); }

  // The lattice. Every panel has a tie, two crossed bars, and thinner bars that hold the middle of each leg.
  const levels = [27.7, 37, 42, 47, 52, 57, 61.4, 66, 70.6, 75, 79.4, 83.6, 87.6];
  const lattice = (levels, thick, thin) => { for (let i = 0; i + 1 < levels.length; i++) for (let k = 0; k < 4; k++) {
    const [y, z] = [levels[i], levels[i + 1]], a = corner(k, y), b = corner(k + 1, y), c = corner(k, z), d = corner(k + 1, z), w = along(thick, y), t = along(thin, y);
    s.bar(RED, a, c, w); s.bar(BAR, c, d, t * 1.5);
    if (i || y > 50) { s.bar(BAR, a, d, t); s.bar(BAR, b, c, t); const m = (y + z) / 2, e = corner(k, m), f = corner(k + 1, m), x = between(e, f, 0.5); if (t > 0.2) { s.bar(BAR, e, between(a, d, 0.25), t * 0.6); s.bar(BAR, f, between(b, c, 0.25), t * 0.6); s.bar(BAR, x, between(c, d, 0.5), t * 0.6); } }
    else for (const [p, q, u] of [[a, c, 0.13], [b, d, 0.87]]) s.bar(RED, between(p, q, 0.2), between(c, d, u), 0.5); // The open bottom panel has only short struts under its tie.
  } };
  lattice(levels, [[27, 0.95], [60, 0.7], [88, 0.5]], [[27, 0.32], [60, 0.27], [88, 0.2]]);
  // Its second, inner side: each leg is a narrow frame of its own.
  for (let i = 1; i < 6; i++) for (let k = 0; k < 4; k++) for (const u of [0.17, 0.83]) { const at = (y) => between(corner(k, y, -0.5), corner(k + 1, y, -0.5), u); s.bar(BAR, at(levels[i]), at(levels[i + 1]), 0.2); }

  // The white lift shaft.
  for (let y = 0, i = 0; y < 88; y += 4, i++) { const z = Math.min(88, y + 4), at = (k, h) => { const [x, w] = [[1, 1], [1, -1], [-1, -1], [-1, 1]][k % 4]; return [x * 2.55, h, w * 2.55]; }; if (y >= 20 && y < 28) continue; for (let k = 0; k < 4; k++) { s.bar(WHITE, at(k, y), at(k, z), 0.38); s.bar(WHITE, at(k, z), at(k + 1, z), 0.26); i % 2 ? s.bar(WHITE, at(k, y), at(k + 1, z), 0.2) : s.bar(WHITE, at(k + 1, y), at(k, z), 0.2); } }
  s.box("metal #c6c8c4", 0, 0, 2.9, 2.9, 0, 88);

  // A dark panel on each side with a plain clock of lit bars, without the maker's name. It shows ten past ten.
  s.skin(DARK, [cut(6, 1.3, 61.8), cut(6.4, 1.3, 62.4), cut(6.4, 1.3, 70.2), cut(6, 1.3, 70.8)], { base: true });
  for (let k = 0; k < 4; k++) {
    const c = Math.round(cos((k * Math.PI) / 2)), d = Math.round(sin((k * Math.PI) / 2)), at = (u, y, o) => [u * c + o * d, y, o * c - u * d], pane = (m, u0, u1, y0, y1, o) => s.quad(m, at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o));
    pane("paint #262524", -5, 5, 62.9, 69.8, 6.46);
    const seg = { t: [0, 1.6, 4.05, 4.4], m: [0, 1.6, 2.02, 2.37], b: [0, 1.6, 0, 0.35], ul: [0, 0.35, 2.2, 4.4], ur: [1.25, 1.6, 2.2, 4.4], ll: [0, 0.35, 0, 2.2], lr: [1.25, 1.6, 0, 2.2] }, digit = { 0: ["t", "b", "ul", "ur", "ll", "lr"], 1: ["ur", "lr"] };
    for (const [n, u] of [[1, -4.5], [0, -2.4], [1, 0.8], [0, 2.9]]) for (const g of digit[n]) { const [a, b, y0, y1] = seg[g]; pane("lamp #d98a3a", u + a, u + b, 64.1 + y0, 64.1 + y1, 6.52); }
    for (const y of [65.2, 67]) pane("lamp #d98a3a", -0.2, 0.2, y, y + 0.4, 6.52);
  }

  // The deck: a dark underside, a ring of tall windows between white posts, and a flat roof.
  s.skin(DARK, [cut(3.6, 1, 85.6), cut(5.4, 2.2, 87.4), cut(6.3, 2.7, 89.6)], { base: true }); for (let i = 0; i < 8; i++) s.bar(BAR, cut(3.4, 1, 84)[i], cut(6, 2.5, 88.6)[i], 0.3);
  s.skin(PALE, [cut(6.5, 2.8, 89.6), cut(6.8, 2.9, 91)], { base: true }); s.skin(GLASS, [cut(6.7, 2.9, 91), cut(6.85, 2.9, 93.2)], { cap: false }); s.skin(PALE, [cut(7, 3, 93.2), cut(7, 3, 94.3)], { base: true }); s.skin("metal #b9bbb5", [cut(5, 2, 94.3), cut(5, 2, 95.3)]);
  { const a = cut(6.85, 2.9, 91), b = cut(7, 2.95, 93.3); a.forEach((p, i) => { for (let j = 0; j < 6; j++) s.bar(PALE, between(p, a[(i + 1) % 8], j / 6), between(b[i], b[(i + 1) % 8], j / 6), j ? 0.2 : 0.32); }); }
  { const a = cut(6.7, 2.8, 95.4); a.forEach((p, i) => { s.bar(BAR, p, a[(i + 1) % 8], 0.12); s.bar(BAR, plus(p, [0, -1.1, 0]), p, 0.12); }); }

  // The upper lattice, its platforms, and the mast.
  lattice([94.3, 98, 101.5, 105, 108.4, 111.8, 115, 118.3, 121.5], [[94, 0.42], [122, 0.32]], [[94, 0.18], [122, 0.15]]);
  for (const [y, h] of [[105, 3.4], [121.5, 2.9]]) { s.box(BAR, 0, 0, h * 2, h * 2, y - 0.15, y + 0.1); const a = rect(0, 0, h * 2, h * 2, y + 1.1); a.forEach((p, i) => { s.bar(BAR, p, a[(i + 1) % 4], 0.12); s.bar(BAR, plus(p, [0, -1.1, 0]), p, 0.12); }); }
  s.box("metal #9b8f88", 0, 0, 0.9, 0.9, 94, 121.5);
  for (const [r, y0, y1, m] of [[0.62, 121.5, 131, RED], [0.46, 131, 139.5, WHITE], [0.3, 139.5, 147.2, RED]]) s.skin(m, [round(r, y0, 10), round(r * 0.88, y1, 10)]);
  // Two small rooms at street level: the way in on the north, and the foot of the shaft.
  s.box("concrete #c9c5ba", 0.7, -18.2, 16.6, 4.4, -0.5, 6.3); s.box(GLASS, 0.7, -18.2, 15.4, 4.6, 0.3, 3.4); s.box("concrete #b9b5aa", 0, 0, 10, 10, -0.5, 4.6); s.box(GLASS, 0, 0, 10.2, 8.4, 0.3, 3.2); s.box(GLASS, 0, 0, 8.4, 10.2, 0.3, 3.2);
  return s;
}
