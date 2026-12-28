// Draws the townhouses of Długa Street and Długi Targ in Gdańsk, written to places/pl/gdansk/buildings.
// Outlines are OpenStreetMap's. Roofs, chimneys and the outline of every gable are measured from GUGiK's open 0.5 m surface model and kept in gdansk-houses.json, in meters on Poland's grid and above the street.
// One outline often holds two or three houses, so it is cut where the scan shows a gutter between two roofs. Colors, windows, doors and the kind of gable are read by eye from open photos on Wikimedia Commons, house by house, in HOUSES.
// Run with: node site/scripts/art/gdansk-houses.mjs, after every `npm run new` for Gdańsk. Add map ids to draw only some.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";

const { PI, min, max, round, hypot, atan2, abs, sqrt } = Math, PLACE = "places/pl/gdansk", BY = "pablo-mano", DAY = "2026-12-26";
const LASER = "https://www.geoportal.gov.pl/pl/dane/numeryczny-model-pokrycia-terenu-nmpt/", COMMONS = "https://commons.wikimedia.org/wiki/Category:";
const STONE = "#c9bfa9", GRAY = "#8f8b83", WHITE = "#eceae4", DARK = "#33302d", IRON = "#3b3f42", PANE = "#4b5964", TILE = "#a9503a", GREEN = "#2f5a4c", ZINC = "#8b9296", GOLD = "#c79a3c", DOOR = "#5a3a28";
const cm = (v) => round(v * 100) / 100, geo = ([e, n]) => fromGrid(e, n).reverse().map((v) => round(v * 1e7) / 1e7);
const shade = (c, k) => `#${[1, 3, 5].map((i) => min(255, max(0, round(parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, "0")).join("")}`;

/** Outlines of gables from foot to tip: [half the width, height], both as shares of the whole. */
const GABLES = {
  // A neck between two long curves, with a round or a pointed top
  bell: [[1, 0], [0.97, 0.05], [0.84, 0.1], [0.72, 0.18], [0.63, 0.28], [0.58, 0.4], [0.56, 0.72], [0.63, 0.74], [0.63, 0.78], [0.54, 0.86], [0.36, 0.95], [0.18, 0.99], [0.05, 1]],
  neck: [[1, 0], [0.97, 0.05], [0.84, 0.1], [0.72, 0.18], [0.63, 0.28], [0.58, 0.4], [0.56, 0.74], [0.64, 0.76], [0.64, 0.81], [0.03, 1]],
  // Tiers with scrolls between them, narrower on each floor
  scroll: [[1, 0], [1, 0.04], [0.93, 0.06], [0.9, 0.16], [0.78, 0.25], [0.7, 0.3], [0.76, 0.31], [0.76, 0.35], [0.64, 0.37], [0.61, 0.5], [0.5, 0.58], [0.42, 0.63], [0.48, 0.64], [0.48, 0.68], [0.36, 0.7], [0.33, 0.8], [0.23, 0.87], [0.27, 0.88], [0.27, 0.91], [0.03, 1]],
  steps: [[1, 0], [1, 0.12], [0.84, 0.121], [0.84, 0.3], [0.66, 0.301], [0.66, 0.48], [0.48, 0.481], [0.48, 0.66], [0.31, 0.661], [0.31, 0.84], [0.17, 0.841], [0.17, 0.93], [0.03, 1]],
  // Low shapes across the whole width
  pediment: [[1, 0], [1, 0.08], [0.02, 1]],
  round: [[0.93, 0], [0.93, 0.35], [0.84, 0.62], [0.66, 0.83], [0.4, 0.96], [0.1, 1]],
  attic: [[0.88, 0], [0.86, 0.6], [0.95, 0.61], [0.95, 0.68], [0.03, 1]],
  // A tall block over the middle, under a low pediment
  block: [[1, 0], [0.7, 0.005], [0.7, 0.7], [0.78, 0.72], [0.78, 0.76], [0.03, 1]],
  broad: [[1, 0], [1, 0.26], [0.84, 0.265], [0.84, 0.62], [0.92, 0.64], [0.92, 0.7], [0.03, 1]],
  flat: [[1, 0], [0.86, 0.01], [0.86, 0.8], [0.93, 0.84], [0.97, 0.92], [0.97, 1]],
  straight: [[1, 0], [0.24, 0.72], [0.2, 0.82], [0.28, 0.83], [0.28, 0.9], [0.03, 1]],
};

/** A house front: u runs right along it as seen from the street, y up from the street, and d is out from the wall. */
function front({ a, b }) {
  const w = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / w, (b[1] - a[1]) / w], n = [t[1], -t[0]], out = [], at = (u, d) => [a[0] + t[0] * u + n[0] * d, a[1] + t[1] * u + n[1] * d];
  const compass = ([x, y]) => (round((atan2(x, y) * 180) / PI) + 360) % 360, f = {
    out, at, w, t, n, compass,
    push(ring, base, top, wall, more = {}) { if (cm(top) - cm(max(0, base)) > 0.03) out.push({ outline: ring.map((p) => geo(at(...p))), ...(base > 0 && { base: cm(base) }), top: cm(top), windows: "none", wall, roofColor: wall, ...more }); },
    box(u0, u1, y0, y1, d, wall, back = -0.3, more) { if (u1 - u0 < 0.05) return; const b = min(back, d - 0.034 / (u1 - u0)); f.push([[u0, d], [u1, d], [u1, b], [u0, b]], y0, y1, wall, more); },
    /** A flat shape symmetrical around `mid`, from [half its width, height] pairs. Its sides slope exactly. */
    shape(mid, pts, d, back, wall) {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [w0, y0] = pts[i], [w1, y1] = pts[i + 1]; if (y1 - y0 < 0.03) continue;
        const wide = max(w0, w1), thin = min(w0, w1); if (thin > 0.03) f.box(mid - thin, mid + thin, y0, y1, d, wall, back);
        if (wide - thin < 0.04) continue;
        if (w1 < w0) for (const k of [-1, 1]) { const [p, q] = k < 0 ? [mid - w0, mid - max(w1, 0)] : [mid + max(w1, 0), mid + w0]; const r = min(back, d - 0.034 / (q - p)); f.push([[p, d], [q, d], [q, r], [p, r]], y0 - 0.02, y1, wall, { roof: "slope", roofHeight: cm(y1 - y0), slopeToward: compass([t[0] * k, t[1] * k]) }); }
        else f.box(mid - wide, mid + wide, y0 + (y1 - y0) * 0.5, y1, d, wall, back);
      }
    },
    disc(u, y, r, d, wall, back = -0.3, tall = 1) { const p = [[-0.92, 0.38], [-0.38, 0.92], [0.38, 0.92], [0.92, 0.38]]; f.box(u - r * 0.62, u + r * 0.62, y - r * tall, y - r * tall * 0.7, d, wall, back); f.box(u - r * 0.88, u + r * 0.88, y - r * tall * 0.7, y - r * tall * 0.35, d, wall, back); f.box(u - r, u + r, y - r * tall * 0.35, y + r * tall * 0.35, d, wall, back); f.shape(u, [[p[3][0] * r, y + r * tall * 0.35], [r * 0.62, y + r * tall * 0.8], [r * 0.2, y + r * tall]], d, back, wall); },
    /** A round post or a figure: rings of eight corners, one above the other. */
    post(u, d, rings, wall) { for (const [y0, y1, q, more] of rings) { const r = max(0.09, q); f.push(Array.from({ length: 8 }, (_, i) => [u + r * Math.cos(((i + 0.5) * PI) / 4), d + r * Math.sin(((i + 0.5) * PI) / 4)]), y0, y1, wall, more); } },
    top(kind, u, y, k = 1, color = "#6f6a60", d = -0.2) {
      const p = (...r) => f.post(u, d, r.map(([a0, a1, q, m]) => [y + a0 * k, y + a1 * k, q * k, m]), color);
      if (kind === "statue") p([0, 0.3, 0.3], [0.3, 1.05, 0.21], [1.05, 1.5, 0.26, { roof: "dome", roofHeight: cm(0.16 * k) }], [1.5, 1.8, 0.13, { roof: "dome", roofHeight: cm(0.12 * k) }]);
      else if (kind === "urn") p([0, 0.18, 0.24], [0.18, 0.3, 0.11], [0.3, 0.72, 0.29], [0.72, 1, 0.17, { roof: "pointed", roofHeight: cm(0.26 * k) }]);
      else if (kind === "ball") p([0, 0.16, 0.18], [0.16, 0.6, 0.22, { roof: "dome", roofHeight: cm(0.2 * k) }]);
      else if (kind === "spike") p([0, 0.2, 0.2], [0.2, 1.35, 0.13, { roof: "pointed", roofHeight: cm(1.05 * k) }]);
      else if (kind === "eagle") { p([0, 0.25, 0.2], [0.25, 0.85, 0.17, { roof: "dome", roofHeight: cm(0.2 * k) }]); f.shape(u, [[0.12 * k, y + 0.4 * k], [0.75 * k, y + 0.75 * k], [0.62 * k, y + 0.95 * k]], d + 0.05, d - 0.05, color); }
    },
    /** A wooden window with white frames and small panes. `o` says how the opening is dressed. */
    window(u, w, y0, y1, o) {
      const { trim, sash = WHITE, hood, sill = true, bars = 3, lift = 0 } = o, d = lift;
      if (trim) f.box(u - w / 2 - 0.15, u + w / 2 + 0.15, y0 - 0.05, y1 + 0.15, d + 0.05, trim);
      if (sill) f.box(u - w / 2 - 0.22, u + w / 2 + 0.22, y0 - 0.15, y0 - 0.03, d + 0.15, trim ? shade(trim, 0.86) : GRAY);
      if (o.arch) { const r = w / 2 + 0.12, y = y1 + 0.08; f.shape(u, [[r, y], [r * 0.87, y + r * 0.42], [r * 0.6, y + r * 0.7], [r * 0.2, y + r * 0.85]], d + 0.035, -0.25, o.arch); }
      if (hood === "line") f.box(u - w / 2 - 0.24, u + w / 2 + 0.24, y1 + 0.24, y1 + 0.36, d + 0.18, shade(trim ?? STONE, 0.95));
      if (hood === "point") f.shape(u, [[w / 2 + 0.28, y1 + 0.2], [w / 2 + 0.28, y1 + 0.28], [0.03, y1 + 0.62]], d + 0.17, -0.2, trim ?? STONE);
      if (hood === "curve") f.shape(u, [[w / 2 + 0.26, y1 + 0.18], [w / 2 + 0.24, y1 + 0.26], [w * 0.3, y1 + 0.42], [0.1, y1 + 0.6]], d + 0.16, -0.2, trim ?? STONE);
      f.box(u - w / 2, u + w / 2, y0, y1, d + 0.075, sash);
      const h = y1 - y0, bar = y0 + h * 0.64, lines = [y0 + 0.07, ...Array.from({ length: bars - 2 }, (_, i) => y0 + 0.07 + ((bar - 0.04 - y0 - 0.07) * (i + 1)) / (bars - 1)), bar + 0.04];
      for (const [p, q] of [[u - w / 2 + 0.08, u - 0.045], [u + 0.045, u + w / 2 - 0.08]]) for (const [i, v] of lines.entries()) { const top = i + 1 < lines.length ? lines[i + 1] - (i + 2 === lines.length ? 0.08 : 0.03) : y1 - 0.07, m = (p + q) / 2; for (const [g, e] of w > 1.05 ? [[p, m - 0.015], [m + 0.015, q]] : [[p, q]]) f.box(g, e, v, top, d + 0.095, PANE, -0.3, { windows: "glass" }); }
    },
    /** A doorway: a stone frame, an arched or a flat opening, and steps. */
    door(u, w, h, o) {
      const { stone = STONE, wood = DOOR, arch, crown, steps = 2 } = o, foot = steps * 0.17;
      for (let i = 0; i < steps; i++) f.box(u - w / 2 - 0.35, u + w / 2 + 0.35, 0, 0.17 * (steps - i), 0.32 * (i + 1), "#a39d92");
      const y = foot + h, r = w / 2 + 0.24;
      if (stone) { f.box(u - r, u + r, foot, arch ? y - w / 2 : y + 0.25, 0.14, stone); if (arch) f.shape(u, [[r, y - w / 2], [r * 0.9, y - w / 2 + r * 0.45], [r * 0.62, y - w / 2 + r * 0.8], [r * 0.2, y - w / 2 + r]], 0.14, -0.3, stone); }
      f.box(u - w / 2, u + w / 2, foot, arch ? y - w / 2 : y, 0.17, wood); if (arch) f.shape(u, [[w / 2, y - w / 2], [w * 0.44, y - w * 0.28], [w * 0.3, y - w * 0.1], [w * 0.08, y]], 0.17, -0.3, shade(wood, 0.8));
      f.box(u - 0.03, u + 0.03, foot, y - w * 0.5, 0.185, shade(wood, 0.6)); for (const k of [-1, 1]) for (const [p, q] of [[0.12, 0.42], [0.5, 0.78]]) f.box(u + (k * w) / 4 - w * 0.15, u + (k * w) / 4 + w * 0.15, foot + (h - w / 2) * p, foot + (h - w / 2) * q, 0.185, shade(wood, 1.25));
      if (crown) { f.box(u - r - 0.18, u + r + 0.18, y + 0.3, y + 0.48, 0.38, stone ?? STONE); if (crown === "point") f.shape(u, [[r + 0.1, y + 0.48], [0.04, y + 0.95]], 0.3, -0.2, stone ?? STONE); if (crown === "curve") f.shape(u, [[r, y + 0.48], [r * 0.7, y + 0.8], [r * 0.25, y + 0.98]], 0.3, -0.2, stone ?? STONE); }
    },
  };
  return f;
}

const area = (r) => abs(r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0)) / 2;
/** The part of an outline where f is above zero. */
const clip = (r, f) => r.flatMap((q, i) => { const p = r.at(i - 1), a = f(p), b = f(q), cut = a >= 0 !== b >= 0 ? [[p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]] : []; return b >= 0 ? [...cut, q] : cut; });
/** Walls and roof behind the front, from the measured slopes. The back half gets ordinary windows. */
function body(m, colors) {
  const f = front(m), { poly, axis, ch } = m, deep = max(...poly.map((q) => q[1])), wide = axis === "u" ? m.w : deep, out = [];
  let [mid, h0, top, h1] = m.roof; mid = min(max(mid, 0.6), wide - 0.6); top = max(top, h0, h1);
  // A roof never dips: a slope the wrong way comes from chimneys and dormers in the scan.
  if (h0 > top - 0.3) h0 = top - 0.3; if (h1 > top - 0.3) h1 = top - 0.3;
  h0 = min(max(h0, top - 6), top - 0.3); h1 = min(max(h1, top - 6), top - 0.3);
  const j = axis === "u" ? 0 : 1, start = clip(poly, (q) => q[1] - 0.25), half = deep / 2;
  // Behind a front lower than the ridge, the roof is cut back toward the street, as the flat fronts have it.
  const hip = axis === "u" && top > m.top + 0.4 ? min(3.5, deep / 4) : 0, edge = (q) => (q[1] - 0.25) / hip - min(q[0] / mid, (wide - q[0]) / (wide - mid));
  for (const [k, piece, low] of [[-1, clip(start, (q) => mid - q[j]), h0], [1, clip(start, (q) => q[j] - mid), h1]]) for (const rear of [false, true]) {
    const r = clip(hip ? clip(piece, edge) : piece, (q) => (rear ? q[1] - half : half - q[1])).filter((q, i, a) => hypot(q[0] - a.at(i - 1)[0], q[1] - a.at(i - 1)[1]) > 0.05); if (r.length < 3 || area(r) < 0.6) continue;
    // Each piece keeps the slope of the whole side, so its own low edge is worked out again.
    const reach = k < 0 ? mid : wide - mid, side = (q) => (k < 0 ? mid - q[j] : q[j] - mid), y = (v) => top - ((top - low) * v) / reach, dir = axis === "u" ? [f.t[0] * k, f.t[1] * k] : [-f.n[0] * k, -f.n[1] * k], near = y(min(...r.map(side)));
    f.push(r.map(([u, d]) => [u, -d]), 0, near, colors.back, { roof: "slope", roofHeight: cm(min(near - 0.1, near - y(max(...r.map(side))))), slopeToward: f.compass(dir), roofColor: colors.roof, windows: "separate" });
  }
  if (hip) { const low = min(h0, h1), r = [[0.02, -0.25], [wide - 0.02, -0.25], [mid, -0.25 - hip]]; f.push(r, 0, top, colors.back, { roof: "slope", roofHeight: cm(top - low), slopeToward: f.compass(f.n), roofColor: colors.roof }); }
  for (const [u0, u1, d0, d1, y] of ch.slice(0, 5)) { const w = min(max(u1 - u0, 0.6), 1.6), e = min(max(d1 - d0, 0.6), 1.6), u = min(max((u0 + u1) / 2, w / 2 + 0.05), m.w - w / 2 - 0.05), d = (d0 + d1) / 2; if (d + e / 2 > deep - 0.1 || y > top + 3) continue; f.push([[u - w / 2, -d + e / 2], [u + w / 2, -d + e / 2], [u + w / 2, -d - e / 2], [u - w / 2, -d - e / 2]], max(1, min(h0, h1) - 1), y, "#97594a", { roofColor: "#8d8880" }); }
  return f.out;
}

/** One front. See HOUSES for what each letter means. */
function face(m, h) {
  const f = front(m), W = f.w, mid = W / 2, c = h.c, trim = h.t ?? STONE, sash = h.s ?? WHITE, G = h.g && GABLES[h.g], peak = m.top - (h.on ? { statue: 1.7, eagle: 0.9, urn: 0.9, ball: 0.6, spike: 1.2 }[h.on] ?? 0 : 0);
  const E = h.E ?? (G ? min(peak - ({ pediment: 1.7, attic: 2.6, round: 2.4 }[h.g] ?? 3.6), max(m.e0, m.e1, peak - 6.5) + 0.2) : peak - (h.rail ? 0.9 : 0.35)), g = h.base ?? 4;
  f.box(0, W, 0, E, 0, c, -0.36); if (h.b) f.box(0, W, 0, g - 0.1, 0.03, h.b);
  f.box(0, W, 0, 0.55, 0.06, shade(h.b ?? c, 0.72));
  const n = h.n ?? 3, floors = h.f ?? 3, edge = h.m ?? 0.35, step = (W - edge * 2) / n, us = Array.from({ length: n }, (_, i) => edge + step * (i + 0.5)), ww = min(h.ww ?? step * 0.66, 1.65);
  const weights = h.hs ?? Array.from({ length: floors }, (_, i) => 1.14 - (0.34 * i) / max(1, floors - 1)), sum = weights.reduce((p, q) => p + q, 0), rows = [];
  let y = g; for (const k of weights) { const t = ((E - g - (h.air ?? 0.2)) * k) / sum; rows.push([y + t * 0.17, y + t * (h.tall ?? 0.8), y, y + t]); y += t; }
  const opt = { trim: h.t === null ? undefined : trim, sash, hood: h.hood, bars: 3, arch: h.arch, sill: h.sill };
  // Ledges between the floors, a cornice under the gable, and strips of ornament
  for (const i of h.lines ?? []) f.box(0, W, (rows[i]?.[2] ?? g) - 0.12, (rows[i]?.[2] ?? g) + 0.08, 0.17, trim);
  f.box(0, W, E - 0.2, E, 0.22, shade(trim, 0.92)); f.box(0, W, E - 0.34, E - 0.2, 0.12, trim); f.box(0, W, g - 0.28, g - 0.1, 0.16, shade(trim, 0.95));
  if (h.frieze) for (const i of h.friezes ?? rows.keys()) { const [, , a] = rows[i], hi = rows[i][0] - 0.24, lo = a + 0.1; if (hi - lo < 0.2) continue; f.box(0.1, W - 0.1, lo, hi, 0.05, h.frieze); const k = round(W / 0.9); for (let q = 0; q < k; q++) { const u = 0.1 + ((W - 0.2) * (q + 0.5)) / k; if (q % 2) f.disc(u, (lo + hi) / 2, min(0.24, (hi - lo) * 0.42), 0.09, shade(h.frieze, h.dark ? 0.6 : 1.18)); else f.box(u - 0.26, u + 0.26, lo + (hi - lo) * 0.25, hi - (hi - lo) * 0.25, 0.08, shade(h.frieze, h.dark ? 0.7 : 0.8)); } }
  // Painted panels under the windows
  if (h.panel) for (const [i, [y0, , a]] of rows.entries()) { if (h.panels && !h.panels.includes(i)) continue; const lo = a - (i ? 0.02 : -0.12), hi = y0 - 0.2; if (hi - lo < 0.18) continue; for (const u of us) { f.box(u - ww / 2, u + ww / 2, lo, hi, 0.03, h.panel); f.box(u - ww * 0.18, u + ww * 0.18, lo + (hi - lo) * 0.2, hi - (hi - lo) * 0.2, 0.045, shade(h.panel, 0.75)); } }
  // Sgraffito: a pattern of light or dark frames between the windows
  if (h.sgraf) for (const [, , a, b] of rows) { const gaps = [0.05, ...us.flatMap((u) => [u - ww / 2 - 0.2, u + ww / 2 + 0.2]), W - 0.05]; for (let i = 0; i < gaps.length; i += 2) { const p = gaps[i], q = gaps[i + 1]; if (q - p < 0.22) continue; const k = max(2, round((b - a) / 0.62)); for (let j = 0; j < k; j++) { const lo = a + ((b - a) * j) / k + 0.06, hi = a + ((b - a) * (j + 1)) / k - 0.06; f.box(p + 0.05, q - 0.05, lo, hi, 0.02, h.sgraf); f.box(p + 0.11, q - 0.11, lo + 0.07, hi - 0.07, 0.03, j % 2 ? c : shade(c, 0.85)); } } }
  if (h.pil) { const ps = [0.2, ...(h.pils ?? us.slice(1).map((u, i) => (u + us[i]) / 2)), W - 0.2], from = h.from ?? g, p = h.pw ?? 0.34; for (const u of ps) { const x0 = max(0.02, u - p / 2), x1 = min(W - 0.02, u + p / 2); f.box(x0, x1, from, E - 0.34, 0.11, h.pil); f.box(max(0, x0 - 0.07), min(W, x1 + 0.07), E - 0.72, E - 0.34, 0.17, shade(h.pil, 1.06)); f.box(max(0, x0 - 0.06), min(W, x1 + 0.06), from, from + 0.3, 0.16, shade(h.pil, 0.94)); for (const i of h.lines ?? []) if (rows[i] && rows[i][2] > from + 1) f.box(max(0, x0 - 0.05), min(W, x1 + 0.05), rows[i][2] - 0.4, rows[i][2] - 0.12, 0.17, shade(h.pil, 1.06)); } }
  for (const [i, [y0, y1]] of rows.entries()) for (const u of us) f.window(u, ww, y0, y1, h.hoods && !h.hoods.includes(i) ? { ...opt, hood: undefined } : opt);
  if (h.iron) for (const i of h.irons ?? rows.keys()) for (const u of us) { const [y0] = rows[i]; f.box(u - ww / 2, u + ww / 2, y0 + 0.36, y0 + 0.41, 0.16, h.iron); for (let q = 0; q <= 6; q++) f.box(u - ww / 2 + (ww * q) / 6 - 0.026, u - ww / 2 + (ww * q) / 6 + 0.026, y0 + 0.02, y0 + 0.36, 0.15, h.iron, 0.09); }
  if (h.quoin) for (let k = 0, y = h.qb ?? 0.6; y < E - 0.5; k++, y += 0.62) for (const s of [0, 1]) { const q = k % 2 ? 0.34 : 0.48; f.box(s ? W - q : 0, s ? W : q, y, min(E - 0.36, y + 0.58), 0.06, h.quoin); }
  if (h.med) for (const [i, u] of us.entries()) for (const [r, [y0, , a]] of rows.entries()) if (!h.meds || h.meds.includes(r)) f.disc(u + (h.between && i + 1 < n ? step / 2 : 0), (a + y0) / 2 - 0.1, 0.27, 0.09, h.med);
  // The ground floor: a door and windows, or arches
  const at = h.door ?? 1, k = h.k ?? n, sp = (W - 0.4) / k;
  for (let i = 0; i < k; i++) {
    const u = 0.2 + sp * (i + 0.5);
    if (i === at) f.door(u, min(1.25, sp * 0.62), min(2.5, g - 1.1), { stone: h.ds ?? STONE, wood: h.dc ?? DOOR, arch: h.da ?? true, crown: h.crown, steps: h.st ?? 1 });
    else if (h.gr === "arch") f.door(u, min(1.9, sp * 0.68), g - 0.9, { stone: h.ds ?? STONE, wood: "#3a4248", arch: true, steps: 0 });
    else f.window(u, min(sp * (h.gw ?? 0.66), 2.1), h.gy ?? 0.95, g - 0.65, { trim: h.ds ?? STONE, sash: h.gs ?? sash, sill: true });
  }
  // The gable
  if (G) {
    const H = peak - E, half = (W / 2) * (h.gwide ?? 1), pts = G.map(([p, q]) => [p * half, E + q * H]), gc = h.gc ?? c, coping = h.co ?? (h.t === null ? STONE : trim);
    f.shape(mid, pts.map(([p, q], i) => [p, q + (i ? 0.13 : 0)]), -0.06, -0.62, coping); f.shape(mid, pts.map(([p, q]) => [max(0.02, p - 0.13), q - 0.02]), 0, -0.4, gc);
    for (const i of G.keys()) if (i > 1 && G[i][0] > G[i - 1][0] + 0.03) f.box(mid - pts[i][0] - 0.05, mid + pts[i][0] + 0.05, pts[i][1] - 0.02, (pts[i + 1]?.[1] ?? pts[i][1]) + 0.05, 0.14, coping);
    // Windows in the gable: [height as a share, how many, width, height, kind]
    for (const [p, count, w, tall, kind] of h.gwin ?? []) for (let i = 0; i < count; i++) {
      const y0 = E + p * H, u = mid + (i - (count - 1) / 2) * (h.gstep ?? w * 1.75);
      if (kind === "oval") { f.disc(u, y0 + tall / 2, w / 2 + 0.12, 0.05, coping, -0.3, tall / w); f.disc(u, y0 + tall / 2, w / 2, 0.08, PANE, -0.3, tall / w); }
      else if (kind === "lunette") { const r = w / 2; for (const [q, d, m2] of [[r + 0.14, 0.05, coping], [r, 0.08, sash], [r - 0.09, 0.1, PANE]]) f.shape(u, [[q, y0], [q * 0.92, y0 + q * 0.4], [q * 0.7, y0 + q * 0.72], [q * 0.35, y0 + q * 0.95], [0.03, y0 + q]], d, -0.3, m2); f.box(u - 0.03, u + 0.03, y0, y0 + r, 0.12, sash); }
      else if (kind === "hood") f.window(u, w, y0, y0 + tall, { ...opt, hood: "curve" });
      else if (kind === "arcade") { const r = w / 2; f.shape(u, [[r + 0.1, y0], [r + 0.1, y0 + tall - r], [r * 0.8, y0 + tall - r * 0.3], [0.05, y0 + tall + 0.1]], 0.05, -0.3, coping); f.shape(u, [[r, y0 + 0.05], [r, y0 + tall - r], [r * 0.75, y0 + tall - r * 0.35], [0.05, y0 + tall]], 0.075, -0.3, shade(coping, 0.72)); }
      else if (kind === "blind") f.disc(u, y0 + tall / 2, w / 2, 0.07, coping, -0.3, tall / w);
      else f.window(u, w, y0, y0 + tall, { ...opt, hood: undefined });
    }
    if (h.tiers) for (const p of h.tiers) { const q = pts.reduce((v, [a, b], i) => (i && b >= E + p * H && pts[i - 1][1] <= E + p * H ? max(a, 0) : v), 0); f.box(mid - q, mid + q, E + p * H - 0.08, E + p * H + 0.08, 0.13, coping); }
    if (h.on) f.top(h.on, mid, peak + 0.05, h.onk ?? 1, h.onc);
    if (h.sh) for (const u of [0.34, W - 0.34]) f.top(h.sh, u, E + 0.02, h.shk ?? 0.85, h.onc);
    // Small scrolls where the curve meets the cornice
    if (h.g === "scroll" || h.curl) for (const s of [-1, 1]) for (const p of h.g === "scroll" ? [0.11, 0.42, 0.72] : [0.09]) { const q = pts.reduce((v, [a, b], i) => (i && b >= E + p * H && pts[i - 1][1] <= E + p * H ? max(a, 0) : v), 0); f.disc(mid + s * max(0.2, q - 0.2), E + p * H, 0.2, 0.1, coping); }
  } else {
    if (h.rail) { f.box(0, W, E, E + 0.14, 0.1, trim, -0.35); f.box(0, W, E + 0.76, E + 0.9, 0.1, trim, -0.35); const q = max(4, round(W / 0.42)); for (let i = 0; i < q; i++) { const u = (W * (i + 0.5)) / q; f.box(u - 0.08, u + 0.08, E + 0.14, E + 0.76, 0, trim, -0.2); } for (const u of [0.18, mid, W - 0.18]) f.box(u - 0.18, u + 0.18, E, E + 0.95, 0.13, trim, -0.38); }
    if (h.sh) for (const u of h.shs ?? [0.4, W / 3 + 0.05, (W * 2) / 3 - 0.05, W - 0.4]) f.top(h.sh, u, E + (h.rail ? 0.95 : 0.02), h.shk ?? 0.9, h.onc);
  }
  // A zinc pipe with a wide box at its head runs down between two houses.
  if (h.pipe !== false) { f.box(-0.06, 0.06, 0.3, E - 0.9, 0.2, ZINC, 0.06); f.box(-0.18, 0.18, E - 0.95, E - 0.5, 0.3, ZINC, 0); }
  return f.out;
}

// c: wall. t: window frames, ledges and gable edge (null: no frames). s: window wood. n: windows across. f: floors above the ground floor. hs: how tall those floors are to each other. g: gable. gwin: its windows. on, sh: what stands on its tip and shoulders.
// quoin: stones at the edges. iron: rails at the windows. roof, back: colors of the roof and of what stands behind.
// b: ground floor's color. door: which bay holds the door, from the left. k: bays on the ground floor. pil: pilasters. panel, frieze, sgraf, med: painted or carved ornament. w: widths where one roof holds several fronts. x: typical rather than read from a photo.
const lunette = (w = 1.5, p = 0.18) => [[p, 1, w, w / 2, "lunette"]], one = (p = 0.12, w = 0.95, h = 1.3) => [[p, 1, w, h]];
const HOUSES = {
  // Długa, north side, from the Golden Gate
  w435278968: [{ c: "#6d92c2", t: "#dfe2e0", n: 2, f: 3, base: 4, E: 14.2, g: "pediment", ww: 1, tall: 0.76, m: 0.25, iron: "#33383a", da: false, back: "#c4b59f", b: "#6487b5" }],
  w435278953: [{ c: "#74a287", t: "#ddd5bb", s: "#5d6660", n: 2, f: 4, g: "scroll", co: "#dccfae", gwin: [[0.06, 1, 0.8, 1.2, "arcade"], [0.45, 1, 0.5, 0.75, "oval"]], med: "#8d5c44", meds: [1, 2], iron: "#33383a", ww: 1.15, E: 17.4, da: false, on: "ball", onc: "#dccfae", sh: "urn" }],
  w240096511: [{ c: "#cf9f31", t: "#efe8d2", n: 2, f: 3, base: 4.4, E: 16, g: "neck", gc: "#cf9f31", co: "#dfd6bd", gwin: [[0.1, 1, 0.95, 1.1], [0.52, 1, 0.42, 0.7, "blind"]], panel: "#4f8c78", sgraf: "#4f8c78", ww: 1.25, tall: 0.78, on: "urn", sh: "urn", onc: "#dfd6bd" }],
  w240096510: [{ c: "#a02f2e", t: "#d9cba6", n: 2, f: 3, base: 4.3, E: 14.9, g: "bell", co: "#d9cba6", gwin: [[0.32, 1, 0.75, 1.15, "oval"]], iron: "#33383a", ww: 1.2, tall: 0.76, b: "#982c2b", ds: "#c9b98f", crown: "line", da: false }],
  w96633121: [{ c: "#74866f", t: "#d3c5a0", n: 3, f: 3, base: 4.3, E: 14.6, g: "broad", co: "#ddd3b8", gwin: lunette(1.7, 0.12), iron: "#33383a", ww: 1.25, tall: 0.76, ds: "#cdbf9c", crown: "line", da: false, dc: "#5e2a22", b: "#6b7d68" }],
  w96827359: [{ c: "#8a5a57", t: "#cbb9a5", n: 4, f: 4, g: "bell", gwin: [[0.1, 2, 0.9, 1.2]], b: "#7a4543" }, { c: "#6b3a33", t: "#bfa78f", n: 2, f: 4, g: "bell", gwin: one(), b: "#5f332d" }],
  w96827369: [{ c: "#b4b1a7", t: "#d9d5c8", n: 4, f: 4, g: "neck", gwin: [[0.08, 2, 1, 1.35], [0.52, 1, 1.5, 0.75, "lunette"]], ww: 1.45, b: "#c6bda8", door: 2 }, { c: "#d9b596", t: "#e9dcc4", n: 3, f: 4, g: "scroll", gwin: one(0.08), panel: "#c79a78", on: "statue", sh: "urn" }],
  w96827368: [{ c: "#b4524a", t: "#dcc9ae", n: 2, f: 4, g: "scroll", gwin: [[0.08, 2, 0.8, 1.2], [0.42, 1, 0.8, 1]], on: "urn", sh: "spike", ww: 1.6 }],
  w96827367: [{ c: "#7f998a", t: "#d9d8c4", n: 3, f: 5, panel: "#dfdcc6", pil: "#cfcfb8", lines: [1, 2, 3, 4], b: "#4e7160", tall: 0.84, door: 1, ds: "#e4e2d3", crown: "point" }],
  w96827365: [{ c: "#9a5442", t: "#c9a88a", n: 3, f: 2, E: 17.2, hs: [1.1, 0.95], tall: 0.88, arch: "#7d3f32", lines: [0, 1], b: "#a8454a", g: "scroll", gwin: [[0.06, 1, 0.9, 1.1], [0.42, 1, 0.5, 0.5, "blind"]], on: "statue", ww: 1.5, base: 5.2, pil: "#a8604c" }],
  w96827364: [{ c: "#ddcbb2", t: "#ebe0cc", n: 3, f: 4, ww: 1.15, b: "#d3c3a8", pipe: false, k: 3, door: 0, da: false }, { c: "#ddcbb2", t: "#ebe0cc", n: 4, f: 4, ww: 1.15, b: "#d3c3a8", k: 4, door: 3, da: false }],
  w96827363: [{ c: "#b9c093", t: "#e4e0c4", n: 3, f: 3, g: "bell", gwin: one(0.1), frieze: "#dcd3b0", friezes: [1, 2], b: "#8e9a6d", curl: 1, on: "ball" }],
  w96827362: [{ c: "#b4613f", t: "#8a4a34", n: 2, f: 3, g: "scroll", gwin: [[0.08, 2, 0.7, 1.1]], sgraf: "#9a4d33", sh: "ball", ww: 1.05 }, { c: "#e3d8bb", t: "#d2c49f", n: 3, f: 4, lines: [1, 2, 3], pil: "#d8caa4", g: "attic", gwin: [[0.12, 3, 0.7, 1.1]], hood: "point", on: "statue", sh: "statue", shk: 0.7, onc: "#cdbf9b", b: "#d6c9a6" }],
  w96827361: [{ c: "#b3b7bc", t: "#d8d2c2", n: 2, f: 4, lines: [1, 3], g: "scroll", gwin: [[0.08, 2, 0.45, 0.8]], arch: "#c7c3b8", on: "spike", sh: "urn", onc: "#c4bba6", frieze: "#a7a49b", friezes: [3] }],
  w96827360: [{ c: "#e0a35c", t: "#ecd3a8", n: 2, f: 4, g: "bell", gwin: one(0.1, 0.8, 1.1), b: "#a8483c" }, { c: "#5b5a5c", t: "#c9c3b4", n: 3, f: 4, sgraf: "#77757a", g: "straight", gwin: [[0.06, 2, 0.9, 1.2], [0.5, 1, 0.6, 0.6, "oval"]], ww: 1.2, lines: [1, 2, 3], crown: "line", b: "#4d4c4f" }],
  w96827350: [{ c: "#a3957c", t: "#c9bda2", n: 3, f: 3, panel: "#b8ab8f", g: "bell", gwin: [[0.06, 2, 0.95, 1.2]], curl: 1, ww: 1.5 }],
  w96827356: [{ c: "#8b6a5c", t: "#d3c6b3", n: 3, f: 3, g: "bell", gwin: [[0.08, 1, 0.95, 1.3], [0.62, 1, 0.65, 0.65, "oval"]], ww: 1.45, onc: "#c9bda2" }, { c: "#b0b3a9", t: "#d8d5c6", n: 3, f: 3, panel: "#9c8f79", g: "bell", gwin: one(0.1), curl: 1 }],
  w96827355: [{ c: "#c27a76", t: "#e2cdbf", n: 3, f: 3, pil: "#d9b9ab", lines: [1, 2], frieze: "#cfa79a", friezes: [1], ww: 1.35, rail: 1, b: "#b56f6a" }, { c: "#c27a76", t: "#e2cdbf", n: 4, f: 3, pil: "#d9b9ab", lines: [1, 2], frieze: "#cfa79a", friezes: [1], g: "pediment", ww: 1.35, b: "#b56f6a", door: 2, gwin: [[0.2, 1, 0.8, 0.8, "blind"]] }],
  w96827354: [{ c: "#b9b0a4", t: "#d8cfc0", n: 2, f: 4, g: "bell", gwin: one(0.1, 0.8, 1.1), sgraf: "#aca294", ww: 1.15 }, { c: "#d3ab94", t: "#e6d4c0", n: 3, f: 4, g: "scroll", gwin: [[0.06, 2, 0.8, 1.2], [0.44, 1, 0.7, 0.9]], sh: "urn", onc: "#6d655c" }, { c: "#c5bfb4", t: "#dcd6ca", n: 3, f: 4, g: "bell", gwin: [[0.06, 2, 0.8, 1.2], [0.6, 1, 0.55, 0.55, "oval"]] }],
  w96827353: [{ c: "#dccdb2", t: "#cfbd9b", n: 3, f: 3, pil: "#b98a6c", pw: 0.2, pils: [], panel: "#c9b594", quoin: "#d8c8aa", qb: 5.2, frieze: "#c6b08d", friezes: [2], ww: 1.35, base: 5, gr: "arch", b: "#cdbd9f", k: 3, tall: 0.78, hs: [0.95, 1, 1] }, { c: "#d5c3a2", t: "#b26a4d", n: 3, f: 3, pil: "#b26a4d", pw: 0.2, panel: "#8f756b", quoin: "#a9614a", qb: 5.2, frieze: "#8f756b", friezes: [2], ww: 1.35, base: 5, gr: "arch", b: "#8d6358", k: 3, tall: 0.78, pipe: true, hs: [0.95, 1, 1] }],
  w96827352: [{ c: "#b0a48c", t: "#e9e7df", n: 3, f: 3, base: 4.5, E: 16.2, g: "block", gc: "#bbb09a", co: "#d5cfbf", gwin: [[0.07, 1, 1.25, 1.75, "hood"]], ww: 1.5, tall: 0.8, roof: "#6e5d4c", da: false, ds: "#a3957b", b: "#a99c83" }],
  w96827351: [{ c: "#94805a", t: "#ddd6c3", n: 3, f: 3, base: 4.2, hs: [0.62, 1.1, 1.05], g: "scroll", gc: "#a08758", co: "#cfc8b6", gwin: [[0.05, 1, 0.7, 1.05], [0.3, 2, 0.5, 0.7, "blind"], [0.68, 1, 0.45, 0.65, "blind"]], crown: "line", ds: "#d3c8b0" }, { c: "#d8d5c8", t: "#ebe8de", n: 2, f: 4, sgraf: "#b9b79f", panel: "#a9b3a0", g: "bell", gwin: [[0.08, 1, 0.8, 1.1], [0.55, 1, 0.45, 0.65, "blind"]], curl: 1, on: "ball", ww: 1.2, da: false }],
  w96827347: [{ c: "#c25a35", t: "#d9b48c", n: 3, f: 3, g: "scroll", gwin: [[0.06, 1, 0.8, 1.1], [0.42, 1, 0.5, 0.5, "blind"]], med: "#d9b48c", meds: [1, 2], on: "statue", sh: "spike" }, { c: "#dfdcc3", t: "#eceada", n: 2, f: 4, g: "pediment", ww: 1.2, frieze: "#d2cda9", friezes: [3], b: "#d8d08f" }],
  w96827346: [{ c: "#c98263", t: "#dcc3a4", n: 2, f: 4, arch: "#a8553f", g: "steps", gc: "#d9cbb0", gwin: [[0.3, 1, 0.55, 0.55, "oval"]], frieze: "#c26f52", friezes: [0], b: "#d3a08c", on: "statue", onk: 0.8, sh: "ball" }, { c: "#aaa9a3", t: "#cfcdc4", n: 2, f: 3, pil: "#c3c1b8", pw: 0.42, lines: [0, 1], g: "pediment", panel: "#959189", panels: [2], on: "urn", b: "#c9c7bf", ww: 1.35, hood: "line" }],
  w96827345: [{ c: "#7c2f30", t: "#cdbb9e", n: 2, f: 4, g: "bell", gwin: [[0.06, 2, 0.7, 1.1]], gc: "#8d7f74", on: "statue", onk: 0.8, sh: "ball", b: "#8a5a58", da: false }, { c: "#b8733f", t: "#d9c3a0", n: 2, f: 4, sgraf: "#6e3122", frieze: "#b06a38", friezes: [1, 2, 3], dark: 1, b: "#a3695a", hs: [1.2, 1.15, 0.95, 0.6], ww: 1.4, crown: "line" }, { gothic: 1, c: "#a5533e" }],
  // Długi Targ, north side
  w96744310: [{ c: "#c9a63c", t: "#d8b850", n: 2, f: 4, arch: "#b8923a", g: "scroll", gwin: [[0.06, 2, 0.8, 1.3], [0.52, 1, 0.55, 0.55, "oval"]], on: "statue", sh: "urn", med: "#8a6a2a", between: 1, meds: [1, 2, 3], co: "#8d7b45", onc: "#4e483c", ww: 1.75 }, { c: "#a63f3c", t: "#d9c7a5", s: GREEN, n: 2, f: 3, base: 4.6, g: "neck", gwin: [[0.1, 1, 0.9, 1.4], [0.62, 1, 0.6, 0.6, "oval"]], on: "statue", onc: "#3f3a34", med: "#d9c7a5", meds: [2], ds: "#d9c58b", dc: "#6d3a22", crown: "line", lines: [0], b: "#a63f3c", gs: GREEN }],
  w96744305: [{ c: "#a8604c", t: "#8fa3ac", s: "#8c3038", n: 3, f: 2, base: 7.6, hs: [1, 0.75], E: 16.2, tall: 0.86, ww: 2.3, wide: 1, lines: [0, 1], b: "#a8604c", g: "bell", gc: "#93a5ab", gwide: 0.72, gwin: [[0.5, 1, 1.1, 1.4, "oval"]], on: "statue", sh: "urn", onc: "#c2a14e", co: "#c9c4b2", gs: "#8c3038", gw: 0.7, crown: "curve", ds: "#c9b88f", dc: "#7a4a2a", st: 3, pil: "#8fa3ac", pw: 0.3, from: 7.6 }],
  w166266039: [{ c: "#8e2f35", t: "#4b4443", s: "#6b2a2e", n: 3, f: 4, lines: [1, 2, 3], g: "bell", gwin: [[0.12, 1, 0.9, 1.3], [0.6, 1, 0.7, 0.7, "oval"]], curl: 1, on: "statue", onc: "#3f3a34", hood: "line", crown: "point", ds: "#6d6460", pil: "#7f2a30" }],
  w713925938: [{ c: "#a9c3c8", t: "#e4e6e0", n: 2, f: 4, g: "neck", gwin: [[0.08, 1, 1, 1.3], [0.55, 1, 0.6, 0.8]], sh: "statue", on: "statue", onc: "#3f3d3b", hood: "line", ww: 1.35 }],
  w96744312: [{ c: "#dfaea2", t: "#eadcc4", n: 7, f: 4, E: 19.9, ww: 1.15, b: "#dccfb0", base: 4.8, lines: [0], pil: "#e6d8bd", pils: [], pw: 0.5, k: 5, door: 2, gr: "arch", crown: "line", rail: 1, dorm: 3, side: 6 }],
  w1527275209: [{ c: "#7a7163", t: "#a0968a", n: 4, f: 4, base: 4.6, hs: [1.15, 1.1, 0.95, 0.95], E: 18.6, sgraf: "#8b8172", ww: 1.6, g: "neck", gwide: 0.98, gwin: [[0.05, 2, 1.25, 1.6], [0.32, 2, 1.2, 1.5], [0.58, 1, 0.9, 1.2, "oval"]], gstep: 2.3, on: "ball", sh: "statue", onc: "#4d473e", med: "#8d8374", meds: [3], b: "#6b6357", door: 9, k: 4, lines: [0], side: 6 }, { c: "#c27d57", t: "#d9bf9c", n: 3, f: 3, g: "bell", gc: "#d2b08e", gwin: one(0.12, 1, 1.4), b: "#cfa27a", ds: "#d8c39d", crown: "curve", hood: "line" }],
  w240120230: [{ c: "#7fa9bd", t: "#dfe2dc", n: 3, f: 3, hs: [1.05, 1, 0.9], g: "neck", gwin: [[0.1, 1, 0.95, 1.3], [0.58, 1, 0.5, 0.75, "oval"]], on: "statue", onc: "#a9a493", curl: 1, crown: "curve", door: 2 }, { c: "#d3824f", t: "#e8d3b0", n: 3, f: 3, g: "attic", gwin: lunette(1.6, 0.1), b: "#c77a5c", frieze: "#cfa07c", friezes: [0], door: 1 }],
  w96744294: [{ c: "#7fb3a9", t: "#e9e8df", s: GREEN, n: 3, f: 3, g: "neck", gwin: [[0.08, 1, 1, 1.35], [0.52, 1, 0.55, 0.55, "oval"]], curl: 1, b: "#cfd2c4", ds: "#e4e2d4", dc: GREEN, gs: GREEN, door: 0 }],
  w1527275211: [{ c: "#a9b553", t: "#e9e8df", s: GREEN, n: 3, f: 3, g: "bell", gwin: [[0.08, 1, 1, 1.35], [0.52, 1, 0.55, 0.55, "oval"]], curl: 1, b: "#cfd2c4", ds: "#e4e2d4", dc: GREEN, gs: GREEN, door: 2 }],
  w96744292: [{ c: "#e2cdbf", t: "#e6dccb", s: "#d8d4c6", n: 3, f: 4, g: "bell", gwin: [[0.08, 1, 1, 1.35], [0.52, 1, 0.5, 0.7, "oval"]], ww: 1.1, b: "#d9c9b4" }],
  w1527275212: [{ c: "#e6d9cd", t: "#ece4d6", n: 3, f: 4, g: "attic", gwin: [[0.1, 2, 0.8, 1.1]], ww: 1.05, on: "ball", x: 1 }],
  w96744291: [{ w: 6.6, c: "#b07560", t: "#d2bda6", n: 2, f: 5, g: "bell", gwin: one(0.12, 0.85, 1.2), ww: 1.15, b: "#cdbf9d" }, { w: 5, c: "#7fa88e", t: "#d9dcc9", n: 2, f: 5, g: "bell", gwin: one(0.12, 0.85, 1.2), ww: 1.1, b: "#a9b896" }, { w: 7.73, c: "#cbbf9c", t: "#e0d8bd", n: 3, f: 4, g: "neck", gwin: [[0.08, 2, 0.95, 1.25], [0.55, 1, 0.35, 0.8, "oval"]], hood: "line", ww: 1.2, b: "#d6cba9", sh: "spike", base: 4.8 }],
  w96744287: [{ c: "#bdb09a", t: "#d3c8b2", n: 3, f: 4, g: "bell", gwin: [[0.05, 1, 1, 1.35], [0.38, 1, 0.8, 1.1]], hood: "curve", on: "statue", onc: "#3f3a34", ww: 1.25, crown: "curve", E: 18.4 }, { c: "#a9684a", t: "#c9b193", n: 2, f: 4, arch: "#8a4a35", g: "scroll", gwin: [[0.05, 2, 0.8, 1.1]], on: "urn", onc: "#5d5247", b: "#a5604a", ww: 1.1 }],
  w96744286: [{ w: 4.7, c: "#d3b75a", t: "#e6d9a8", n: 2, f: 5, g: "attic", gwin: one(0.05, 0.9, 1.1), ww: 1.1, b: "#ddd3b0", door: 1 }, { w: 5.1, c: "#6f3730", t: "#d6c6a3", n: 2, f: 4, sgraf: "#cdb98f", g: "scroll", gwin: [[0.05, 1, 0.85, 1.15], [0.46, 1, 0.6, 0.6, "oval"]], on: "statue", sh: "spike", onc: "#cfc4ae", ww: 1.15, da: false }, { w: 5.89, c: "#a3b5a2", t: "#d9dccd", n: 2, f: 5, g: "scroll", gwin: one(0.06, 1, 1.3), sh: "spike", onc: "#cfc4ae", ww: 1.4, gr: "arch", k: 2, door: 9, ds: "#bcb7a6", b: "#b3ae9c", side: 4 }],
  // Długa, south side, from the Golden Gate
  w96619085: [{ c: "#96393a", t: "#dccfad", n: 3, f: 2, base: 4.4, E: 12, hs: [1, 0.95], g: "scroll", co: "#d8c9a8", gwin: [[0.05, 1, 0.8, 1.35], [0.47, 1, 0.45, 0.65, "blind"]], iron: "#33383a", irons: [1], ww: 1.1, tall: 0.76, on: "urn", onc: "#cfc2a4", dc: "#4a2f26", gw: 0.5 }, { c: "#4d8364", t: "#ddd8c0", n: 2, f: 3, base: 3, E: 11.8, hs: [0.95, 1, 1], g: "bell", co: "#ddd6be", gwin: [[0.12, 1, 0.75, 1.1]], panel: "#8f8362", quoin: "#ddd2b2", ww: 1.15, tall: 0.74, door: 9, k: 2 }],
  w96619090: [{ c: "#cb872c", t: "#e2d6bb", n: 3, f: 3, base: 4.6, E: 15.4, hs: [1.2, 0.95, 0.75], g: "attic", co: "#e4dcc6", gwin: [[0.02, 1, 1.7, 0.85, "lunette"], [0.62, 3, 0.5, 0.5, "blind"]], gstep: 1.1, hood: "curve", hoods: [0], quoin: "#e3dcc9", ww: 1.2, tall: 0.78, crown: "curve", ds: "#d8caa9", dc: "#4a3a2e", on: "statue", onk: 0.8, onc: "#b8b0a0", curl: 1 }],
  w96619094: [{ c: "#b07a48", t: "#e9e6dc", n: 3, f: 2, E: 11.7, base: 4.2, hs: [1.1, 0.8], pil: "#7a5534", pw: 0.34, panel: "#8a6a3c", med: "#c09a55", meds: [1], g: "round", co: "#ddd8cb", gwin: [[0.1, 1, 1.3, 1.6], [0.66, 1, 0.6, 0.8, "oval"]], ww: 1.45, tall: 0.8, b: "#93655a" }],
  w96611021: [{ c: "#8fbda4", t: "#e3e6d8", n: 4, f: 4, g: "straight", gc: "#b9c7b8", gwin: [[0.05, 1, 1.4, 1.5], [0.42, 1, 0.4, 0.8]], med: "#e6e2cf", meds: [3], ww: 1.25, on: "spike", side: 3 }],
  w96755210: [{ c: "#dcd3b4", t: "#ebe5cf", n: 2, f: 4, g: "steps", gwin: one(0.2, 0.7, 0.9), med: "#8d8570", between: 1, meds: [1, 2, 3], ww: 1.05 }, { c: "#a26a42", t: "#cfb48c", n: 3, f: 3, sgraf: "#8d5735", ww: 1, frieze: "#9b6239", friezes: [1, 2], dark: 1, b: "#9a5c3c" }, { c: "#a9573b", t: "#cdb092", n: 3, f: 3, g: "attic", gwin: [[0.08, 2, 0.65, 0.6]], panel: "#4a403a", ww: 1.05, b: "#8a4f49", on: "urn", crown: "curve" }],
  w96755209: [{ c: "#3f5a40", t: "#c9c3a4", n: 3, f: 4, g: "pediment", pil: "#4c6a4a", ww: 1.15, hs: [0.95, 1.2, 1, 0.75], b: "#365040" }, { c: "#94352b", t: "#d3bfa2", n: 2, f: 4, g: "bell", gwin: one(0.1, 0.8, 1.1), curl: 1, ww: 1.2, on: "ball" }],
  w96755208: [{ c: "#8b7d66", t: "#c9bea4", n: 3, f: 4, g: "neck", gwin: [[0.06, 2, 0.95, 1.2], [0.5, 1, 1.3, 0.65, "lunette"]], b: "#6d6452", frieze: "#7d715b", friezes: [0], ww: 1.35 }],
  w96755207: [{ c: "#c9797c", t: "#e9d6c9", s: "#466a5c", n: 3, f: 3, base: 5.4, hs: [1.15, 1.05, 0.7], tall: 0.86, pil: "#e6cfc4", lines: [1, 2], g: "neck", gc: "#cf8688", gwin: [[0.1, 1, 1.1, 1.5]], ww: 1.75, b: "#d6bdb0", ds: "#e4dccb", crown: "curve", st: 3, gs: "#466a5c", dc: "#3f5a4e", on: "urn", onc: "#d9cfbd", curl: 1 }],
  w96755206: [{ c: "#8d3b2e", t: "#dac07c", n: 3, f: 3, arch: "#dcb768", frieze: "#d0b36e", friezes: [1, 2], pil: "#7c3127", pw: 0.2, g: "bell", gc: "#b0654c", gwin: [[0.05, 1, 0.75, 1.4]], ww: 0.95, b: "#a8503c", on: "ball" }, { c: "#a8a558", t: "#d6d09a", n: 3, f: 3, g: "bell", gc: "#b3b89a", gwin: [[0.05, 1, 0.95, 1.5], [0.58, 1, 0.6, 0.75, "oval"]], med: "#77734c", meds: [1], ww: 1.35, lines: [1], b: "#b8b487" }, { c: "#9d6540", t: "#cfae82", n: 3, f: 3, g: "bell", gc: "#c2a27a", gwin: [[0.05, 1, 0.95, 1.35], [0.62, 1, 0.7, 0.55, "blind"]], hood: "curve", ww: 1.3, b: "#a56b45", crown: "curve", curl: 1 }],
  w96755205: [{ c: "#c9862f", t: "#e2c98e", n: 3, f: 4, g: "scroll", gwin: [[0.06, 1, 0.7, 1.1]], gc: "#d09a4c", co: "#c5bda5", ww: 1.05, on: "ball" }, { c: "#8d6338", t: "#dccba4", n: 2, f: 4, sgraf: "#6f4a29", g: "neck", gwin: [[0.45, 1, 1.1, 0.55, "lunette"]], ww: 1.1, hs: [0.85, 1.15, 1.05, 0.95] }],
  w96755204: [{ c: "#b3a287", t: "#d3c8ae", n: 2, f: 4, g: "attic", gwin: [[0.08, 1, 1, 1.3]], ww: 1.25, da: false }, { c: "#7c2933", t: "#cdb690", n: 2, f: 4, g: "bell", gwin: [], on: "statue", onk: 0.7, onc: "#8d8471", ww: 1.15, hs: [0.85, 1.2, 1.05, 0.8], hood: undefined, da: false, lines: [3], frieze: "#b59a72", friezes: [2] }],
  w96755203: [{ c: "#c0693a", t: "#dcbf92", n: 2, f: 4, g: "scroll", gwin: [[0.06, 2, 0.9, 1.2], [0.42, 1, 0.8, 0.9]], ww: 1.55, on: "urn", sh: "spike", onc: "#6d655c", da: false, side: 3 }, { c: "#5d7a37", t: "#d3b567", n: 3, f: 4, pil: "#d0ac52", pw: 0.42, from: 12, lines: [2], sh: "urn", onc: "#7a776c", ww: 1.3, b: "#a8743f", hs: [1, 1.15, 1, 0.85], gr: "arch" }],
  w96829150: [{ c: "#a85a4f", t: "#cfc0a6", n: 4, f: 2, base: 5.4, hs: [1.1, 0.95], pil: "#c4b394", pw: 0.3, lines: [0, 1], b: "#b3a990", rail: 1, sh: "ball", shs: [2.0, 5.7, 9.3, 13], onc: "#6f6759", ww: 1.6, tall: 0.88, k: 4, gw: 0.42, gy: 1.4, door: 1, st: 2, dc: "#6d3a30", gs: "#d8d4c8" }, { c: "#a85a4f", t: "#cfc0a6", n: 3, f: 2, base: 5.4, hs: [1.1, 0.95], pil: "#c4b394", pw: 0.2, pils: [], lines: [0, 1], b: "#b3a990", g: "attic", gwin: [[0.12, 2, 0.9, 1.2]], ww: 1.6, tall: 0.88, gy: 1.4, k: 3, door: 9, on: "ball" }],
  w96829153: [{ brick: 1, back: "#b98a7a" }, { c: "#a85a4f", t: "#cfc0a6", n: 3, f: 2, base: 5.4, hs: [1.1, 0.95], pil: "#c4b394", pw: 0.2, pils: [], lines: [0, 1], b: "#b3a990", g: "attic", gwin: [[0.12, 2, 0.9, 1.2]], ww: 1.6, tall: 0.88, gy: 1.4, k: 3, door: 9, on: "ball" }, { c: "#a85a4f", t: "#cfc0a6", n: 1, f: 2, base: 5.4, hs: [1.1, 0.95], pil: "#c4b394", pw: 0.3, lines: [0, 1], b: "#b3a990", rail: 1, sh: "ball", shs: [0.5, 4], onc: "#6f6759", ww: 1.6, tall: 0.88, k: 1, gw: 0.4, gy: 1.4, door: 9 }],
  w96610990: [{ c: "#cfd0c7", t: "#dad5c6", n: 2, f: 3, base: 4.5, E: 16, g: "bell", gwin: [[0.08, 1, 0.85, 1.3]], sgraf: "#c3bd9f", panel: "#c6c09f", ww: 1.25, tall: 0.78, co: "#dcd8cb", b: "#8b949b" }, { c: "#b5a1a9", t: "#d3cbbb", n: 2, f: 3, base: 4.5, E: 15.7, g: "flat", co: "#d2c9ba", gc: "#b5a1a9", gwin: [[0.12, 3, 0.62, 1.45, "arcade"]], gstep: 0.82, ww: 1.15, tall: 0.78, m: 0.25, b: "#7f8892", da: false }],
  w96829121: [{ c: "#b3a27c", t: "#d9ceb0", n: 4, f: 4, base: 5.6, gy: 1, gw: 0.55, lines: [0, 1, 2, 3], frieze: "#c2b38f", friezes: [1, 2, 3], ww: 1.2, rail: 1, sh: "statue", shk: 0.7, crown: "line", k: 5, door: 2, onc: "#a89a7c" }],
  w96829119: [{ c: "#a7a294", t: "#cdc7b6", n: 4, f: 3, base: 6.2, gy: 1, gw: 0.5, lines: [0, 1, 2], frieze: "#b6b0a0", friezes: [1, 2], med: "#c4beae", meds: [1], ww: 1.25, rail: 1, crown: "curve", k: 5, door: 2, sh: "ball" }],
  w96829118: [{ c: "#5f4a3f", t: "#b3a489", n: 3, f: 4, lines: [1, 2, 3], pil: "#75604f", g: "scroll", gwin: [[0.05, 2, 1, 1.4], [0.4, 1, 0.9, 1.1]], on: "statue", sh: "spike", onc: "#4e463d", ww: 1.5, k: 3, crown: "line", hs: [1.2, 1.1, 0.95, 0.8] }],
  w96829115: [{ c: "#a5524a", t: "#cfb9a0", n: 2, f: 4, sgraf: "#8a3f3a", ww: 1.35, g: "scroll", gwin: [[0.05, 1, 1, 1.4], [0.42, 1, 0.7, 0.9]], on: "eagle", sh: "urn", onc: "#58504a", b: "#8d443c" }],
  w96829113: [{ c: "#454a4a", t: "#b3aa94", n: 3, f: 3, ww: 1.4, sh: "urn", onc: "#7d766a", b: "#3d4141", frieze: "#3a3e3e", friezes: [], lines: [0] }],
  w96829111: [{ c: "#8e8c9b", t: "#cfcbd0", n: 3, f: 3, g: "bell", gwin: one(0.08, 1.05, 1.35), ww: 1.3, curl: 1, ds: "#b9b4a8", dc: "#a8743f", da: false, door: 2 }],
  w96829110: [{ c: "#d2b56a", t: "#e6d9ae", n: 3, f: 4, g: "pediment", pil: "#dcc587", hood: "line", lines: [1], panel: "#c2a55c", panels: [3], b: "#cfc3a0", ww: 1.2, crown: "point", door: 0, hs: [0.9, 1.1, 1, 0.85] }],
  w60064079: [{ c: "#b0484a", t: "#c9b89c", s: "#dcd6c4", n: 3, f: 3, base: 6.6, gy: 1.6, hs: [1.35, 1, 0.8], E: 20.6, lines: [0, 1, 2], pil: "#c4b394", pw: 0.42, from: 0.6, g: "scroll", gwin: [[0.04, 3, 1, 1.5], [0.42, 2, 0.6, 1, "blind"]], on: "statue", sh: "urn", onc: "#b3a486", ww: 1.7, tall: 0.86, frieze: "#c2ae90", friezes: [0], crown: "curve", ds: "#c9b89c", dc: "#3f3029", st: 3 }],
  w96610988: [{ c: "#b8322b", t: "#d9b9a0", n: 2, f: 3, hs: [0.95, 1.1, 0.7], E: 15.4, top: 17.2, g: "pediment", hood: "point", ww: 1.2, med: "#2f3245", meds: [1], between: 1, base: 3.8, da: false }],
  w304916679: [{ c: "#bdb398", t: "#cfc6ac", s: "#3f6158", n: 3, f: 3, base: 4.7, hs: [1.2, 1.15, 0.75], E: 15.9, frieze: "#c9bfa4", pil: "#cbc1a6", lines: [0, 1, 2], g: "scroll", gwin: [[0.05, 3, 0.85, 1.3], [0.42, 1, 0.8, 0.8]], on: "statue", sh: "urn", onc: "#a89e84", ww: 1.6, gs: "#3f6158", tall: 0.86, st: 2 }],
  w304916680: [{ c: "#9c3f39", t: "#cdb891", s: "#cfd6c6", n: 3, f: 2, base: 6.2, gy: 1.2, hs: [1.2, 0.85], E: 15.4, frieze: "#c9b083", lines: [0, 1], g: "scroll", gwin: [[0.05, 3, 1, 1.3], [0.4, 2, 0.6, 0.8]], sh: "urn", on: "ball", onc: "#8d7f63", ww: 1.5, crown: "line", ds: "#cdb891", gs: "#cfd6c6", med: "#cdb891", meds: [] }],
  w96829131: [{ c: "#a3a9c0", t: "#d3cfc4", n: 3, f: 3, base: 4.6, hs: [1.1, 1, 0.6], E: 15.6, g: "neck", gwin: [[0.06, 2, 0.9, 1.1]], curl: 1, sh: "ball", med: "#c4bfae", meds: [1, 2], ww: 1.3, crown: "curve", gs: "#4a4a4c", tall: 0.82, st: 2 }],
  w96829130: [{ c: "#b8653f", t: "#d9c0a0", n: 2, f: 3, g: "round", gwin: lunette(1.2, 0.1), panel: "#a3553a", ww: 1.25 }, { c: "#8d4f3f", t: "#cbb296", n: 2, f: 3, g: "pediment", gwin: [[0.1, 1, 0.9, 0.45, "lunette"]], panel: "#7d5a48", ww: 1.2, E: 16 }],
  w96829129: [{ c: "#4d3530", t: "#cdbda2", n: 2, f: 3, sgraf: "#5f453d", g: "attic", gwin: lunette(1.3, 0.1), ww: 1.7, b: "#59322c", door: 0 }],
  w96829126: [{ w: 5.6, c: "#c09450", t: "#dcc592", n: 2, f: 3, hs: [0.9, 1.15, 0.85], g: "round", gwin: [[0.1, 1, 2.2, 1.1, "lunette"]], ww: 1.1, da: false }, { w: 5.6, c: "#8d7458", t: "#cdbd9c", n: 2, f: 3, g: "bell", gwin: [[0.35, 1, 0.9, 0.9, "oval"]], frieze: "#9a8265", friezes: [1, 2], ww: 1.2, da: false, door: 0 }],
  w96829125: [{ c: "#a8413a", t: "#c4ad84", s: "#a3b3b0", n: 3, f: 3, base: 5, hs: [1.2, 1, 0.75], E: 15.8, frieze: "#bfa677", friezes: [0, 1, 2], pil: "#c2aa7e", lines: [0, 1, 2], g: "scroll", gwin: [[0.05, 2, 0.85, 1.2], [0.42, 1, 0.6, 1, "blind"]], on: "statue", sh: "statue", shk: 0.7, onc: "#7d6d50", ww: 1.4, crown: "line", ds: "#b9a684", st: 3, tall: 0.84, side: 5 }],
  // Długi Targ, south side
  w1457335918: [{ c: "#c2b48f", t: "#d9cfb0", n: 3, f: 3, g: "pediment", ww: 1.35, frieze: "#cdc19f", friezes: [], sh: "urn", on: "urn", onk: 1.3, onc: "#b3a98c", door: 1, da: false, b: "#b9ab86", tall: 0.78 }],
  w1457335919: [{ c: "#b8604a", t: "#dcc8aa", n: 3, f: 3, hs: [0.95, 1.15, 1], E: 16.2, arch: "#cfae8f", frieze: "#c27a60", friezes: [], g: "scroll", gwin: [[0.05, 2, 1, 1.4], [0.42, 1, 0.8, 1.3]], on: "statue", sh: "spike", onc: "#6a6256", ww: 1.6, crown: "curve", st: 4, lines: [1, 2] }],
  w1457335920: [{ c: "#a5a992", t: "#cfcfb8", n: 3, f: 4, pil: "#b9bca4", lines: [2], g: "pediment", gwin: [[0.15, 1, 0.8, 0.8, "oval"]], panel: "#8f927c", on: "urn", onk: 1.2, sh: "ball", onc: "#6f7a70", ww: 1.35, co: "#8fa79a", st: 4, hs: [0.75, 1.1, 1.05, 0.95] }],
  w1457335921: [{ c: "#cf7a5e", t: "#e3cdb0", n: 2, f: 4, g: "scroll", gwin: [[0.05, 2, 0.7, 1.1], [0.42, 1, 0.6, 0.6, "oval"]], med: "#4e4640", meds: [1, 3], on: "urn", sh: "spike", onc: "#5d554c", ww: 1.3, st: 4 }],
  w1457335922: [{ c: "#a3936c", t: "#cdc09b", n: 2, f: 4, g: "bell", gwin: [[0.08, 1, 0.85, 1.2], [0.6, 1, 0.55, 0.55, "blind"]], panel: "#b9ab86", curl: 1, ww: 1.3, st: 4, dc: "#4a3a2e" }],
  w96610994: [{ c: "#a89a74", t: "#cfc4a0", n: 2, f: 4, g: "bell", gwin: [[0.08, 1, 0.85, 1.2], [0.6, 1, 0.55, 0.55, "blind"]], panel: "#bdb08c", curl: 1, ww: 1.15, st: 4, dc: "#4a3a2e" }],
  w1457335923: [{ c: "#cdae62", t: "#e0cf9b", n: 2, f: 4, g: "attic", gwin: [[0.08, 2, 0.6, 0.8]], on: "statue", onc: "#6a6256", med: "#a08a5c", meds: [1, 2, 3], ww: 1.4, st: 4 }],
  w1457335924: [{ c: "#a3a1a8", t: "#e6e2dc", n: 3, f: 4, pil: "#b9b7bc", panel: "#c9c5c4", med: "#7d6d68", meds: [2], g: "pediment", gc: "#a04a3c", gwin: lunette(1.1, 0.12), on: "urn", onc: "#6d655c", ww: 1.65, crown: "line", st: 4, lines: [1] }],
  w714729485: [{ c: "#bf6b45", t: "#dcc3a0", n: 3, f: 4, g: "scroll", gwin: [[0.08, 1, 1, 1.3]], sh: "spike", on: "ball", onc: "#5d554c", ww: 1.45, st: 3 }, { c: "#c6b687", t: "#dcd0ab", n: 3, f: 4, g: "bell", gwin: [[0.5, 1, 0.8, 1.1, "oval"]], hs: [0.95, 1.05, 1, 0.9], panel: "#b0a077", panels: [2], sh: "urn", onc: "#6f6759", ww: 1.4, st: 4, curl: 1 }],
  w96746569: [{ c: "#9c5a48", t: "#d6c09c", n: 3, f: 4, frieze: "#8d8a62", friezes: [1, 2, 3], ww: 1.3, g: "attic", gwin: one(0.08, 0.95, 1), sh: "ball", on: "urn", onc: "#6f6759", b: "#95533f", st: 3 }, { c: "#8d979a", t: "#d3cfbd", n: 3, f: 4, g: "pediment", panel: "#a89c7f", on: "statue", onk: 0.6, onc: "#b0a78f", ww: 1.35, b: "#8b9294", st: 3, crown: "line" }],
  w96746568: [{ c: "#cdb256", t: "#e0d294", n: 3, f: 4, g: "attic", gwin: lunette(1.8, 0.05), frieze: "#c2a64c", friezes: [1, 2, 3], ww: 1.45, b: "#d3c27c", crown: "line", ds: "#ddd3ae", st: 3, dc: "#2f2c28", side: 4 }],
  w96661530: [{ c: "#9aa0a2", t: "#d6d6cc", n: 2, f: 4, panel: "#7f8f9a", g: "bell", gwin: one(0.1, 0.85, 1.2), sh: "ball", on: "ball", onc: "#6d655c", ww: 1.35, st: 3 }, { c: "#ad5a40", t: "#cbb291", n: 3, f: 4, arch: "#96452f", g: "scroll", gwin: [[0.05, 1, 0.9, 1.3], [0.42, 1, 0.7, 1, "blind"]], on: "statue", sh: "spike", onc: "#4d463d", ww: 1.4, st: 4, lines: [1], E: 18.6 }, { c: "#cfc3a4", t: "#e0d8c0", n: 4, f: 4, panel: "#b58f6c", g: "straight", gwin: [[0.05, 2, 1.1, 1.4], [0.4, 1, 0.8, 1.1]], on: "statue", onc: "#6a6256", ww: 1.35, E: 18.4, st: 3, crown: "curve", ds: "#ded6bf", side: 5 }],
  w96746575: [{ span: 2, w: 8.4, c: "#d9d0a2", t: "#e6dfc0", n: 4, f: 4, ww: 1.2, frieze: "#b9ae8a", friezes: [2], med: "#3f3a34", meds: [2], b: "#cfc69c", E: 19.6 }, { w: 9.02, c: "#d2988a", t: "#d3cbb3", n: 3, f: 3, base: 5.8, hs: [1.1, 1, 0.9], E: 19.4, pil: "#c4b89c", pw: 0.5, rail: 1, sh: "urn", onc: "#b0a68c", ww: 1.6, b: "#c9bfa2", panel: "#c2b69a", lines: [0] }],
  w96746574: [{ w: 2.2, c: "#3f5f58", t: "#e0dccb", n: 1, f: 4, ww: 1.05, m: 0.2, frieze: "#8d6a4c", friezes: [1, 2, 3], k: 1, door: 9, E: 19 }, { w: 12.2, c: "#d0a878", t: "#dcc6a0", s: "#7d5a42", n: 5, f: 4, base: 4.6, E: 20.2, ww: 1.35, lines: [0, 1, 2, 3], pil: "#c79a6c", g: "steps", gc: "#cf9f80", gwin: [[0.03, 3, 1.1, 1.5], [0.36, 2, 0.9, 1.3]], sh: "urn", on: "ball", onc: "#b08f68", k: 5, door: 2, crown: "line", b: "#c49a70" }, { w: 2.55, c: "#9a3a30", t: "#e0d3b8", n: 1, f: 4, ww: 1.15, m: 0.2, frieze: "#c9a45c", friezes: [1, 2, 3], k: 1, door: 9, E: 19 }],
  w96746573: [{ c: "#d8cba4", t: "#e6ddc2", n: 2, f: 4, g: "bell", gwin: one(0.1, 0.8, 1.1), ww: 1.1, curl: 1 }, { c: "#5f97a0", t: "#cdc5b0", n: 3, f: 3, base: 5, E: 17.6, pil: "#c4bca6", lines: [1, 2], g: "scroll", gwin: [[0.05, 1, 1.3, 1.6], [0.5, 1, 0.7, 0.45, "oval"]], on: "eagle", onk: 1.4, onc: "#3f3d3b", sh: "ball", panel: "#c2baa2", ww: 1.7, st: 3 }],
  w96746572: [{ c: "#b8b39c", t: "#d6d1bd", n: 4, f: 4, g: "bell", gwin: [[0.1, 1, 1, 1.3]], ww: 1.25, x: 1, st: 3 }, { c: "#a5a898", t: "#ced0bf", n: 2, f: 4, g: "bell", gwin: one(0.1, 0.8, 1.1), ww: 1.15, x: 1, st: 3 }],
};

/** The stepped brick house beside the Main Town Hall, with tall pointed niches. */
function gothic(m) {
  const f = front(m), W = f.w, B = "#a5533e", D = "#8c4333", E = 16.4, peak = m.top, sides = [[0, W * 0.24, E], [W * 0.24, W * 0.5, peak - 1.2], [W * 0.5, W * 0.76, peak - 1.2], [W * 0.76, W, E]];
  f.box(0, W, 0, E - 0.6, -0.12, B, -0.4);
  for (const [p, q, y] of sides) { f.box(p, q, 0, y, -0.12, B, -0.55); const mid = (p + q) / 2, r = (q - p) / 2 - 0.2, top = y - 1.4; for (const u of [p + 0.1, q - 0.1]) f.box(u - 0.12, u + 0.12, 3.6, top - r, 0.06, D); f.box(p, q, top + 0.35, y, 0.02, B); f.shape(mid, [[r + 0.22, top - r], [r * 0.95, top - r * 0.35], [r * 0.55, top + 0.15], [0.05, top + 0.42]], 0.05, -0.2, D); f.shape(mid, [[r, top - r], [r * 0.74, top - r * 0.4], [r * 0.36, top + 0.0], [0.05, top + 0.2]], -0.02 + 0.09, -0.2, shade(B, 1.12)); for (let k = 0; k < 3; k++) { const u = p + ((q - p) * (k + 0.5)) / 3; if (k !== 1) f.box(u - (q - p) / 6, u + (q - p) / 6, y, y + 0.75, 0.02, B, -0.45); }
    const floors = y > E + 1 ? 5 : 4; for (let k = 0; k < floors; k++) { const y0 = 4.4 + k * ((top - r * 0.9 - 4.4) / floors); f.window(mid, min(1.15, r * 1.5), y0, y0 + 1.75, { trim: "#c9b592", lift: 0.03 }); } }
  for (const u of [W * 0.24, W * 0.5, W * 0.76]) f.box(u - 0.14, u + 0.14, 3.6, E - 1, 0.1, D);
  f.box(W * 0.38, W * 0.62, peak - 1.2, peak - 0.1, -0.1, B, -0.5); f.box(0, W, 3.2, 3.5, 0.1, "#b9a888"); f.box(0, W, 0, 0.6, 0.0, "#7d6a5c");
  for (const [i, k] of [0.13, 0.38, 0.62, 0.87].entries()) if (i === 1) f.door(W * k, 1.1, 2.3, { arch: true, stone: "#b9a888", steps: 1 }); else f.window(W * k, 1.2, 0.95, 2.8, { trim: "#c9b592" });
  return f.out;
}

/** The brick front between the post office's gabled wing and the next house: one tall group of windows, a carved panel and an oval window. */
function brick(m) {
  const f = front(m), W = f.w, mid = W / 2, B = "#a9553d", S = "#c2b493", P = "#8d8061", E = m.top;
  f.box(0, W, 0, E, 0, B, -0.36); f.box(0, W, 0, 0.7, 0.08, S);
  for (const y of [4.9, 7.5, 9.7, 12.7]) f.box(0, W, y, y + 0.22, 0.04, S);
  f.box(0, W, E - 0.35, E, 0.45, S); f.box(0, W, E - 0.55, E - 0.35, 0.25, shade(S, 0.9));
  // The ground-floor window with its stone bars, and a door beside it
  f.box(mid - 1.35, mid + 1.35, 0.7, 4.7, 0.1, S); for (const k of [-1, 0, 1]) for (const [p, q] of [[0.95, 3.1], [3.3, 4.5]]) f.box(mid + k * 0.84 - 0.34, mid + k * 0.84 + 0.34, p, q, 0.13, PANE, -0.3, { windows: "glass" });
  // The carved panel
  f.box(mid - 1.25, mid + 1.25, 5.3, 7.4, 0.12, S); f.box(mid - 1.4, mid + 1.4, 5.15, 5.3, 0.24, S); f.box(mid - 1.4, mid + 1.4, 7.4, 7.56, 0.24, S);
  for (const k of [-1, 0, 1]) { f.box(mid + k * 0.8 - 0.32, mid + k * 0.8 + 0.32, 5.45, 7.25, 0.15, P); for (const [y, r] of [[5.8, 0.2], [6.35, 0.26], [6.95, 0.18]]) f.disc(mid + k * 0.8, y, r, 0.2, shade(S, 0.95), 0); }
  // A pair of tall arched windows under one arch with gilded leaves
  f.shape(mid, [[1.25, 7.56], [1.25, 10.8], [1.1, 11.5], [0.75, 12.05], [0.1, 12.3]], 0.1, -0.3, S); f.shape(mid, [[1.0, 10.9], [0.88, 11.4], [0.55, 11.85], [0.1, 12]], 0.13, -0.3, "#6f5a36");
  for (const k of [-1, 1]) f.shape(mid + k * 0.5, [[0.38, 7.75], [0.38, 10.6], [0.27, 10.86], [0.05, 10.98]], 0.15, -0.3, PANE);
  for (const [u, y] of [[-0.62, 11.2], [-0.3, 11.6], [0, 11.35], [0.3, 11.6], [0.62, 11.2]]) f.disc(mid + u, y, 0.15, 0.2, GOLD, 0);
  const oval = (rx, ry, d, wall) => { for (let i = 0; i < 12; i++) { const y = -ry + (ry * (i + 0.5)) / 6, x = rx * sqrt(1 - (y / ry) ** 2); f.box(mid - x, mid + x, 14.2 + y - ry / 12, 14.2 + y + ry / 12, d, wall); } }; oval(0.82, 1.12, 0.1, S); oval(0.58, 0.84, 0.13, PANE); for (const [u, y] of [[0, 15.42], [0, 12.98], [0.9, 14.2], [-0.9, 14.2]]) f.disc(mid + u, y, 0.1, 0.24, GOLD, 0);
  return f.out;
}
/** What stands behind the front and its body, as plain pieces measured in the scan. */
const behind = (m, wall, tile) => (m.rear ?? []).map((q) => ({ outline: q.ring.map(geo), top: q.top, windows: "separate", wall, roofColor: tile, ...(q.rise && { roof: "slope", roofHeight: q.rise, slopeToward: q.to }) }));

const DATA = JSON.parse(readFileSync(new URL("gdansk-houses.json", import.meta.url), "utf8")), units = Map.groupBy(DATA, (u) => u.id), asked = process.argv.slice(2);
const NAMES = { w96755207: "Uphagen's House", w60064079: "Lion's Castle", w96829125: "Schumann's House", w96829121: "Ferber's House", w96829119: "Czirenberg's House", w304916679: "Van Kempen's House", w96744305: "Sień Gdańska", w96829150: "Main Post Office", w96829153: "Main Post Office, east wing" };
/** Fronts of an outline from left to right, each with its own piece of the measured top. */
function fronts(list, specs) {
  const [first, last] = [list[0], list.at(-1)], total = hypot(last.b[0] - first.a[0], last.b[1] - first.a[1]), top = list.flatMap((m) => m.front.map((y, i) => [hypot(m.a[0] - first.a[0], m.a[1] - first.a[1]) + 0.25 + i * 0.5, y]));
  if (!specs.some((s) => s.w)) return list.map((m, i) => [m, specs[i]]);
  let at = 0; const k = total / specs.reduce((n, s) => n + s.w, 0), on = (v) => [0, 1].map((i) => first.a[i] + ((last.b[i] - first.a[i]) * v) / total);
  return specs.map((s) => { const from = at, to = (at += s.w * k), m = list.find((q) => hypot(q.b[0] - first.a[0], q.b[1] - first.a[1]) > (from + to) / 2) ?? last, seen = top.filter(([u]) => u > from + 0.2 && u < to - 0.2).map(([, y]) => y); return [{ ...m, a: on(from), b: on(to), w: to - from, top: max(...seen) }, s]; });
}
export { body, cm, face, front, GABLES, shade };
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
let made = 0, count = 0; mkdirSync(`${PLACE}/buildings`, { recursive: true });
for (const [id, list] of units) {
  // From left to right as seen from the street
  const run = [0, 1].map((i) => list[0].b[i] - list[0].a[i]); list.sort((p, q) => (p.a[0] - q.a[0]) * run[0] + (p.a[1] - q.a[1]) * run[1]);
  const specs = HOUSES[id]; if (!specs || (asked.length && !asked.includes(id))) continue;
  const pairs = fronts(list, specs), sections = [];
  for (const [i, m] of list.entries()) { const s = specs.some((q) => q.w) ? pairs.find(([p]) => p.top && p.id === m.id)[1] : specs[i]; sections.push(...body(m, { back: s.gothic || s.brick ? "#a5533e" : shade(s.c, 0.96), roof: s.roof ?? TILE }), ...behind(m, s.back ?? "#c0a58f", TILE)); }
  for (const [m, s] of pairs) sections.push(...(s.gothic ? gothic(m) : s.brick ? brick(m) : face({ ...m, top: s.top ?? m.top }, s)));
  const no = list[0].no, tallest = max(...sections.map((q) => q.top)), typical = specs.some((s) => s.x), name = NAMES[id] ?? `${list[0].at > 335 ? "Długi Targ" : "Długa"} ${no || "house"}`, out = { id, name, by: BY, shapeSources: [`https://www.openstreetmap.org/way/${id.slice(1)}`, LASER, `${COMMONS}${list[0].at > 335 ? "Długi_Targ_Square_in_Gdańsk" : "Długa_Street_in_Gdańsk"}`], notes: `Drawn by site/scripts/art/gdansk-houses.mjs. The plan is OpenStreetMap's. Roofs, gutters and the height and width of the gables are measured in GUGiK's open surface model (0.5 m, flown in 2024). Colors, windows, doors and the kind of gable are drawn by eye from open photos on Wikimedia Commons, with ornament simplified. ${typical ? "Some fronts here were too small in the photos, so their windows and gables are typical for the street. " : ""}The back is plain and typical.` };
  const head = JSON.stringify(out, null, 2);
  writeFileSync(`${PLACE}/buildings/${id}.json`, `${head.slice(0, -2)},\n  "sections": [\n${sections.map((q) => `    ${JSON.stringify(q)}`).join(",\n")}\n  ]\n}\n`);
  made++; count += sections.length; if (sections.length > 1900) console.log(`${name}: ${sections.length} sections, near the limit`); console.log(id, name, sections.length, tallest);
}
console.log(`${made} buildings, ${count} sections`); for (const id of units.keys()) if (!HOUSES[id]) console.log(`no front for ${id}`);
}
