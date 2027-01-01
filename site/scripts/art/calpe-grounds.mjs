// The pool deck of Suitopía, one floor above a row of shop units, and the football ground across the street from Plaza Central.
//   node --experimental-strip-types site/scripts/art/calpe-grounds.mjs places/es/calpe journeysbyjoke
// It puts both on the map. Run it again after a rebuild, or after a change of the ground.
// Everything stands where Spain's official aerial photo shows it (PNOA, Instituto Geográfico Nacional, CC BY 4.0, scne.es). Heights and wall colors are estimates.
import { put } from "./calpe-kit.mjs";
import { gon, rect, smooth } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [folder, by] = process.argv.slice(2);
if (!by) throw new Error("Say which place and who made it: node --experimental-strip-types site/scripts/art/calpe-grounds.mjs places/es/calpe your-github-username");
const { PI, atan2, cos, hypot, sin } = Math, KX = 111320 * cos((38.64 * PI) / 180);
/** Spots in a photo of 1000 by 1000 points around `middle`, in meters from the model's own spot. */
const photo = (at, middle, step) => ([x, y]) => [(x - 500) * step + (middle[1] - at[1]) * KX, (500 - y) * step + (middle[0] - at[0]) * 111320];
const closed = (r) => [...r, r[0]];

// ---- The pool deck. ----
{
  const AT = [38.64333, 0.05325], k = grounds("es/calpe", AT), px = photo(AT, AT, 0.08), west = photo(AT, [38.64322, 0.053], 0.08), DECK = 4.6;
  const BLUE = "dull #79afc6", PINK = "dull #d3a0a6", LAWN = "dull #5f8448", WATER = "glass #4fb4cf", WHITE = "paint #eeefec", GRAY = "dull #aaa79e", DARK = "paint #3b4146";
  const flat = (m, ring, h = 0) => k.area(m, ring, 0, { cell: 400, level: () => DECK + h });
  const block = (m, ring, low, high) => { k.along(closed(ring), 1e3, (a, b) => { k.quad(m, [...a, low], [...b, low], [...b, high], [...a, high]); k.quad(m, [...b, low], [...a, low], [...a, high], [...b, high]); }); k.area(m, ring, 0, { cell: 400, level: () => high }); };
  const south = [[795, 935], [243, 808]].map(px), edge = [[515, 655], [340, 850], [235, 800], [210, 715], [410, 450], [455, 445], [705, 55], [712, 25], [735, 2]].map(west), north = [[520, 152], [640, 190], [760, 208], [850, 222], [885, 262], [908, 290], [826, 768]].map(px), deck = [...south, ...edge, ...north];
  flat(BLUE, deck);
  // Its thick white edge, and a glass rail with a thin bar on top.
  const side = closed(deck.slice(0, -1));
  const inward = (p, d) => [p[0] + d[1] * 0.2, p[1] - d[0] * 0.2];
  k.along(side, 4, (a, b, d) => { for (const [p, q] of [[b, a], [inward(a, d), inward(b, d)]]) { k.quad(WHITE, [...p, DECK - 0.8], [...q, DECK - 0.8], [...q, DECK + 0.15], [...p, DECK + 0.15]); k.quad("glass #b9ced4", [...p, DECK + 0.15], [...q, DECK + 0.15], [...q, DECK + 1.1], [...p, DECK + 1.1]); } k.bar(WHITE, [...a, DECK + 1.12], [...b, DECK + 1.12], 0.07); });
  // The units under it aren't open yet: closed panes between white posts, with nothing lit.
  k.along(side, 5, (a, b, d) => {
    const low = Math.min(k.ground(...a), k.ground(...b)) - 0.6;
    for (const [p, q] of [[b, a], [inward(a, d), inward(b, d)]]) k.quad("paint #8d979b", [...p, low], [...q, low], [...q, DECK - 0.8], [...p, DECK - 0.8]);
    k.prism(WHITE, rect(a[0], a[1], 0.55, 0.55, (atan2(d[1], d[0]) * 180) / PI), low, DECK - 0.8);
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; k.prism(DARK, rect(m[0], m[1], 0.1, 0.16, (atan2(d[1], d[0]) * 180) / PI), low, DECK - 0.8);
  });
  // The covered walk before the shops: dark glass in white frames, on posts along the street.
  const OUT = [[830, 165], [640, 118], [500, 75], [435, 72], [395, 100], [165, 435]].map(px).concat([[270, 497], [112, 690], [128, 745], [195, 830]].map(west)), IN = [[830, 205], [640, 165], [500, 112], [450, 108], [425, 135], [203, 452]].map(px).concat([[302, 512], [160, 706], [170, 735], [232, 800]].map(west)), ROOF = 3.5;
  for (let i = 0; i + 1 < OUT.length; i++) {
    const n = Math.max(1, Math.round(hypot(OUT[i + 1][0] - OUT[i][0], OUT[i + 1][1] - OUT[i][1]) / 5)), mix = (l, t) => [0, 1].map((j) => l[i][j] + (l[i + 1][j] - l[i][j]) * t);
    for (let j = 0; j < n; j++) {
      const [a, b, c, d] = [mix(OUT, j / n), mix(OUT, (j + 1) / n), mix(IN, (j + 1) / n), mix(IN, j / n)];
      k.quad("glass #4a555b", ...[a, d, c, b].map((p) => [...p, ROOF])); k.quad("glass #4a555b", ...[a, b, c, d].map((p) => [...p, ROOF]));
      k.bar(WHITE, [...a, ROOF], [...b, ROOF], 0.3); k.bar(WHITE, [...d, ROOF], [...c, ROOF], 0.3); k.bar(WHITE, [...a, ROOF], [...d, ROOF], 0.2);
      k.bar(WHITE, [...a, k.ground(...a) - 0.3], [...a, ROOF], 0.25);
    }
  }
  // Lawns, the pink walk around the big pool, and three pools with white rims.
  flat(LAWN, [[270, 728], [765, 832], [752, 922], [243, 806]].map(px), 0.03);
  flat(LAWN, smooth([[455, 160], [520, 160], [640, 196], [755, 212], [740, 226], [680, 240], [645, 300], [640, 360], [670, 410], [620, 460], [560, 512], [505, 500], [490, 460], [560, 400], [612, 372], [590, 340], [500, 310], [440, 260]].map(px), 1.5, true), 0.03);
  const BIG = [[480, 335], [520, 350], [533, 385], [500, 430], [478, 465], [490, 510], [525, 535], [565, 535], [610, 495], [660, 470], [710, 478], [745, 510], [768, 560], [760, 620], [735, 680], [700, 725], [650, 745], [600, 735], [565, 700], [548, 655], [515, 620], [470, 625], [420, 655], [370, 672], [310, 660], [272, 620], [262, 560], [290, 480], [350, 400], [420, 345]].map(px), pool = smooth(BIG, 1.2, true);
  const oval = (x, y, a, b, turn, n = 28) => { const t = (turn * PI) / 180; return Array.from({ length: n }, (_, i) => { const s = (-i / n) * 2 * PI; return px([x + a * cos(s) * cos(t) - b * sin(s) * sin(t), y + a * cos(s) * sin(t) + b * sin(s) * cos(t)]); }); };
  const round = oval(737, 334, 92, 108, -14), small = oval(522, 232, 88, 60, 35), last = [[262, 700], [370, 765], [325, 838], [222, 735]].map(west);
  const strip = (m, ring, wide, h) => { const [l, r] = k.ribbon(ring, wide, { closed: true }); ring.forEach((_, i) => { const j = (i + 1) % ring.length; flat(m, [r[i], r[j], l[j], l[i]], h); }); };
  strip(PINK, pool, 4.6, 0.05);
  for (const p of [pool, round, small, last]) { flat(WATER, p, 0.08); strip(WHITE, p, 0.5, 0.12); }
  // The striped parasol fountain, the straw parasols, and the planted island in the pool.
  const [cx, cy] = px([740, 318]); k.bar(WHITE, [cx, cy, DECK], [cx, cy, DECK + 2.6], 0.3);
  for (let i = 0; i < 16; i++) { const p = (j) => [cx + 4 * cos((j / 16) * 2 * PI), cy + 4 * sin((j / 16) * 2 * PI), DECK + 2.3], t = [[cx, cy, DECK + 3.6], p(i), p(i + 1)], m = i % 2 ? "paint #6d4f7c" : "paint #a5b7cf"; k.tri(m, ...t); k.tri(m, ...t.reverse()); }
  const parasol = (x, y, r, m) => { k.bar(WHITE, [x, y, DECK], [x, y, DECK + 2.4], 0.08); k.skin(m, [[gon(x, y, r, 10), DECK + 2.2], [gon(x, y, 0.05, 10), DECK + 2.8]], { cap: false }); k.skin(m, [[gon(x, y, 0.05, 10), DECK + 2.7], [gon(x, y, r, 10), DECK + 2.15]], { cap: false }); };
  parasol(...px([880, 300]), 1.4, "paint #e6e0d2"); parasol(...px([545, 512]), 1, "paint #e6e0d2");
  for (const [x, y] of [[520, 480], [545, 455], [575, 435], [600, 410], [430, 545], [455, 690], [490, 690], [510, 715], [735, 740], [760, 715]]) k.bush(...px([x, y]), 1.1, 1.3, "paint #3f5f38", { z: DECK });
  // Sunbeds in rows on the lawn and beside the pool.
  const bed = (x, y, turn) => { const [e, n] = px([x, y]); k.prism(WHITE, rect(e, n, 0.7, 1.9, turn), DECK + 0.2, DECK + 0.38); };
  for (const [x0, x1, y0, dy] of [[295, 390, 752, 0.21], [275, 360, 800, 0.21], [490, 545, 795, 0.21], [610, 755, 820, 0.21], [480, 540, 850, 0.21], [565, 755, 872, 0.21]]) for (let x = x0; x <= x1; x += 17) bed(x, y0 + (x - x0) * dy, -12);
  for (let i = 0; i < 16; i++) bed(255 + i * 10, 440 - i * 13, 55);
  // The bar in the corner, with a white sail beside it.
  block(WHITE, [[419, 460], [452, 485], [340, 638], [296, 628]].map(west), DECK, DECK + 3);
  k.area("dull #8f9189", [[419, 465], [447, 486], [338, 632], [301, 625]].map(west), 0, { cell: 400, level: () => DECK + 3.06 });
  { const [a, b, c, d] = [[455, 482], [538, 550], [472, 632], [388, 575]].map(west); for (const r of [[a, d, c, b], [a, b, c, d]]) k.quad(WHITE, ...r.map((p) => [...p, DECK + 2.9])); for (const p of [b, c]) k.bar(WHITE, [...p, DECK], [...p, DECK + 2.9], 0.12); }
  await put(folder, k.s ?? k, { id: "suitopia-pool", name: "ESTIMAR Calpe Suitopía", building: "w374391493", by, at: AT, source: "https://www.openstreetmap.org/way/374391493", notes: "The deck, the pools, the lawns, the bar and the covered walk stand where Spain's official aerial photo (PNOA, CC BY 4.0, scne.es) shows them. That the deck is one floor up, over shop units that aren't open yet, is what the contributor saw. Heights and the shop fronts are estimated." });
}

// ---- The football ground. ----
{
  const AT = [38.6467, 0.0499], k = grounds("es/calpe", AT), px = photo(AT, AT, 0.15), town = photo(AT, [38.6458, 0.0492], 0.3), near = photo(AT, [38.64645, 0.0499], 0.056), GRASS = "dull #3f6b3c", STRIPE = "dull #477542", LINE = "paint #eef1ec", WHITE = "paint #eeefec", CONCRETE = "dull #bdb9ae", GRAY = "metal #8c9296";
  const pitch = (corners, middle, goal, wide, big) => {
    const [ox, oy] = middle, [gx, gy] = goal, L = hypot(gx - ox, gy - oy), e = [(gx - ox) / L, (gy - oy) / L], P = (u, v) => [ox + e[0] * u - e[1] * v, oy + e[1] * u + e[0] * v], W = wide / 2;
    k.area(CONCRETE, corners, 0.06, { cell: 5 });
    const near = 1.6; for (let i = 0; i < 16; i++) { const u = (j) => -L - near + ((2 * (L + near)) * j) / 16; k.area(i % 2 ? GRASS : STRIPE, [P(u(i), -W - near), P(u(i + 1), -W - near), P(u(i + 1), W + near), P(u(i), W + near)], 0.12, { cell: 5 }); }
    const line = (pts) => k.along(pts.map(([u, v]) => P(u, v)), 3, (a, b, d) => { const n = [-d[1] * 0.09, d[0] * 0.09]; k.area(LINE, [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], 0.19, { cell: 50 }); });
    const arc = (u, r, a, b) => Array.from({ length: 25 }, (_, i) => { const t = ((a + ((b - a) * i) / 24) * PI) / 180; return [u + r * cos(t), r * sin(t)]; });
    line([[-L, -W], [L, -W], [L, W], [-L, W], [-L, -W]]); line([[0, -W], [0, W]]); line(arc(0, big ? 9.15 : 5.7, 0, 360));
    for (const s of [-1, 1]) {
      const g = big ? 3.66 : 2.5, h = big ? 2.44 : 2;
      if (big) { line([[s * L, -20.15], [s * (L - 16.5), -20.15], [s * (L - 16.5), 20.15], [s * L, 20.15]]); line([[s * L, -9.16], [s * (L - 5.5), -9.16], [s * (L - 5.5), 9.16], [s * L, 9.16]]); line(s > 0 ? arc(L - 11, 9.15, 127, 233) : arc(11 - L, 9.15, -53, 53)); }
      else line([[s * L, -6], [s * (L - 6), -6], [s * (L - 6), 6], [s * L, 6]]);
      const z = k.ground(...P(s * L, 0)) + 0.12, q = (u, v, y) => [...P(s * (L + u), v), z + y];
      k.bar(WHITE, q(0, -g, 0), q(0, -g, h), 0.12); k.bar(WHITE, q(0, g, 0), q(0, g, h), 0.12); k.bar(WHITE, q(0, -g, h), q(0, g, h), 0.12);
      for (const v of [-g, g]) { k.bar(GRAY, q(0, v, h), q(1.2, v, 0), 0.05); } k.bar(GRAY, q(1.2, -g, 0), q(1.2, g, 0), 0.05);
    }
  };
  pitch([[190, 182], [155, 607], [852, 665], [887, 240]].map(px), px([521, 422]), px([855, 449]), 60, true);
  pitch([[402, 211], [396, 293], [603, 308], [611, 227]].map(town), town([502, 260]), town([600, 267]), 22, false);
  // The stand: three steps of seats under a white roof, open toward the pitch.
  const [a, b, c, d] = [[40, 390], [25, 550], [915, 632], [930, 465]].map(near), z = k.ground(...b), mix = (p, q, t) => [0, 1].map((j) => p[j] + (q[j] - p[j]) * t), part = (s, t) => [mix(a, b, s), mix(a, b, t), mix(d, c, t), mix(d, c, s)];
  for (const [s, t, h] of [[0.3, 0.5, 0.6], [0.5, 0.7, 1.1], [0.7, 0.98, 1.6]]) k.prism(CONCRETE, part(s, t), z - 1, z + h);
  k.prism(WHITE, part(0.96, 1), z - 1, z + 4.6); k.prism(WHITE, part(0, 1), z + 4.6, z + 4.9);
  for (let i = 0; i <= 8; i++) { const p = mix(mix(a, b, 0.06), mix(d, c, 0.06), i / 8); k.bar(GRAY, [...p, z - 0.5], [...p, z + 4.6], 0.18); }
  // The players' tunnel in the middle, and a dugout on each side of it.
  for (const [r, h] of [[[[470, 362], [515, 366], [511, 425], [466, 421]], 2.6], [[[265, 383], [360, 391], [358, 410], [263, 402]], 2.1], [[[662, 415], [758, 423], [756, 442], [660, 434]], 2.1]]) k.prism(WHITE, r.map(near).reverse(), z - 0.5, z + h);
  await put(folder, k.s ?? k, { id: "campo-municipal-de-futbol", name: "Campo Municipal de Fútbol", building: "w376631167", replaces: ["w376633902"], by, at: AT, open: true, source: "https://www.openstreetmap.org/way/376631167", notes: "The two pitches and the stand stand where Spain's official aerial photo (PNOA, CC BY 4.0, scne.es) shows them. The markings of the big pitch follow the usual sizes, which match the photo. The covered stand is a reading of its roof, the players' tunnel and the dugouts in that photo. Its steps and height are estimated." });
}
