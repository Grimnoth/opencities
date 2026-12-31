// Draws the Taj Mahal in Agra: the tomb with its platform and minarets, the mosque, its twin (the jawab), the Great Gate, the river terrace, and the walls, pavilions and raised tank of the garden.
//   node --experimental-strip-types site/scripts/art/agra-taj-mahal.mjs places/in/agra ground   (once, first: levels the ground, see `level`)
//   node --experimental-strip-types site/scripts/art/agra-taj-mahal.mjs places/in/agra          (all the models, or one with its id behind it)
//   GLB=/folder node --experimental-strip-types site/scripts/art/agra-taj-mahal.mjs             (only saves the drawings, changes nothing on the map)
// Run both again after "npm run new". Outlines are from OpenStreetMap (ODbL). Each model's notes say what is published and what is estimated.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { finerOf } from "../../../packages/opencities/src/engine/fine.ts";
import { arch, box, cutSquare, eased, grow, lift, mughal, ngon, ONION, ROUND, sides } from "./agra-taj-kit.mjs";

const { PI, abs, cos, hypot, max, min, round, sin } = Math;
const PINK = "stone #c9a58f", JOINT = "stone #a59d90";

/** The middle of the tomb. In OpenStreetMap the tomb and its terrace lie 9 to 10 m west of the line of the channels, but in 16 clear Sentinel-2 pictures from June to December 2026 the platform, the channels and the tank share one line to within 1 to 3 m. So the group stands on the line of the map's channels, 10.3 m east of its outline. The satellite puts that line about 4 to 5 m east of the tomb's outline, so the whole garden may be some 5 m too far east here. Google's Open Buildings give anything from 1 to 7 m, so it stays (see the place's LESSONS.md). */
const AXIS = [27.175024, 78.0420888 + 10.3 / (111320 * cos((27.175 * PI) / 180))];
/** A spot in meters east and north of the tomb's middle. */
const spot = (x, y) => [AXIS[0] + y / 111320, AXIS[1] + x / (111320 * cos((AXIS[0] * PI) / 180))];

// Polished marble is drawn as "paint", which shines a little. "stone" would run dark streaks of rain down the dome.
const MARBLE = "paint #e9e3d6", SHADE = "paint #d9d1c1", INNER = "paint #cbc2ae", VAULT = "paint #c6bba3", BLOCKS = "paint #e4ddce", COURSE = "paint #b5ac9b", WRITING = "stone #9d998c", LINE = "stone #635c51", VINE = "stone #8f8676", INK = "stone #47403a", DARK = "stone #57504a", GOLD = "gold #8f6d3c";

/** Heights are above the terrace the tomb's platform stands on. All but the published ones were measured in a photo from the tank (see SOURCES.md): the camera's place and lens follow from the spacing of the four minarets, and the platform, the minarets and the finial then come out at their published heights within half a meter. */
const T = {
  floor: 6, half: 28.45, cut: 7.25, out: 0.75,
  parapet: 29.2, ledge: 27.8, crown: 34.3, shelf: 33, wide: 11.25,
  arch: { w: 13.4, top: 26.1, rise: 5.2, deep: 6.9 },
  low: { w: 5.5, y0: 6.05, top: 14.6, rise: 2.2 }, high: { w: 5.5, y0: 16.9, top: 24.8, rise: 2.2 },
  drum: { r: 13.5, top: 40.5 }, dome: { foot: 38.5, wide: 0.86, tall: 0.93, band: 43.9 }, tip: 73.97,
  kiosk: { at: 16.7, r: 4.05, foot: 28.5, post: 7.5, high: 13.7 },
  minaret: { at: 47.35, r0: 2.9, r1: 2.12, high: 43.02, lean: 0.6, decks: [10.95, 21.9, 33.9], out: [0.95, 0.8, 0.68] },
};
/** The dome as [radius, height]: the published curve, made smaller to fit the photo. Its paper scaled it from photographs too, and 33.6 m would be 17% too wide here. */
const DOME = (n) => eased(ONION.map(([h, r]) => [T.dome.foot + h * T.dome.tall, r * T.dome.wide]).filter(([h]) => h > T.drum.top + 0.4).reduce((l, p) => [...l, p], [[T.drum.top, 13.72]]), n);

/** How high an arch is at `u` from its middle. */
const under = (line, u) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; if (u >= a[0] && u <= b[0]) return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0] || 1); } return 0; };
/** A window or door behind a white grid: two strong uprights, thin bars between them, and a dark back. */
function screen(m, f, o, parts = 3, d = 0.05) {
  const rise = max(...o.line.map((p) => p[1])), foot = o.y1 - rise, h = o.w / 2, top = (u) => foot + under(o.line, u) - 0.03;
  m.fill(DARK, f, o, d);
  if (!m.fine) return;
  const each = o.w / parts, bar = (u, w) => m.pane(MARBLE, f, u - w, u + w, o.y0, min(top(u - w), top(u + w)), d + 0.05);
  for (let i = 0; i < parts; i++) { if (i) bar(-h + each * i, 0.09); for (const q of parts > 1 ? [1 / 3, 2 / 3] : [0.25, 0.5, 0.75]) bar(-h + each * (i + q), 0.03); }
  for (let y = o.y0 + 0.62, i = 1; y < o.y1 - 0.3; y += 0.62, i++) { let w = h; while (w > 0.1 && top(w) < y + 0.06) w -= 0.06; m.pane(MARBLE, f, -w, w, y, y + (i % 3 ? 0.05 : 0.13), d + 0.045); }
}

/** The tomb of white marble with its platform and four minarets. */
function tomb(fine) {
  const m = mughal(fine), { s } = m, plan = cutSquare(T.half, T.cut), F = T.floor, n = m.n;
  /** A stacked pair of arched alcoves, each in a frame. */
  const alcoves = (f, u, half, deep, flat) => {
    const holes = [T.low, T.high].map((q) => ({ u, w: q.w, y0: q.y0, y1: q.top, line: arch(q.w, q.rise, n(20, 6)), spandrel: MARBLE }));
    for (const h of holes) {
      const back = m.niche(INNER, VAULT, f, h, 0, deep, flat), low = h === holes[0], y0 = low ? F + 0.05 : h.y0 + 0.1;
      // A small window with a stone screen in the back wall. The slanting walls have plain panels.
      screen(m, back, { u: 0, w: 1.15, y0, y1: y0 + (low ? 2.8 : 2.2), line: arch(1.15, 0.12, 6) }, 1);
      const top = h.y1 + 1.0;
      if (fine) {
        m.border(SHADE, back, -0.85, 0.85, y0 - 0.02, y0 + (low ? 3.1 : 2.5), 0.12, 0, 0.09, false);
        for (const w of [back, ...back.wings]) { const l = w.long / 2; m.block(SHADE, w, -l, l, h.y0 + 3.75, h.y0 + 3.9, -0.02, 0.08); if (w !== back && l > 0.7) m.border(SHADE, w, -l + 0.3, l - 0.3, h.y0 + 0.4, h.y0 + 3.4, 0.09, 0, 0.05); }
        // A raised frame, a thin dark line, and gray flowers over the arch.
        m.border(SHADE, f, u - half, u + half, low ? F + 1.7 : h.y0 - 0.3, top + 0.4, 0.3, 0, 0.12, !low);
        m.border(LINE, f, u - 3.08, u + 3.08, h.y1 - h.line[(h.line.length - 1) / 2][1] - 0.6, top, 0.05, 0, 0.03, false);
        m.hood(MARBLE, f, h, 0.2, 0, 0.1); m.hood(LINE, f, { ...h, line: h.line.map(([a, b]) => [a * 1.085, b * 1.1]), y1: h.y1 + 0.22 }, 0.05, 0, 0.03);
        vines(m, f, h, 2.95, top - 0.12, 6, VINE);
        for (const e of low ? [-1, 1] : []) m.border(SHADE, f, min(u + e * 2.95, u + e * (half + 0.2)), max(u + e * 2.95, u + e * (half + 0.2)), F + 0.65, F + 1.65, 0.09, 0, 0.06);
      } else m.border(SHADE, f, u - half, u + half, low ? F : h.y0 - 0.3, top + 0.4, 0.3, 0, 0.12, false);
    }
    return holes;
  };
  const face = (f, u0, u1, holes, y0 = F, y1 = T.parapet) => m.face(MARBLE, f, u0, u1, y0, y1, 0, holes);
  /** The ledge under a parapet, and the parapet's band of gray inlay. */
  const crest = (f, u0, u1, ledge, top) => {
    m.block(MARBLE, f, u0, u1, ledge - 0.12, ledge + 0.12, -0.02, 0.24);
    if (!fine) { m.pane(VINE, f, u0, u1, ledge + 0.35, top - 0.25, 0.03); return; }
    m.block(SHADE, f, u0, u1, ledge - 0.42, ledge - 0.3, -0.02, 0.09); m.block(MARBLE, f, u0, u1, top - 0.12, top, -0.02, 0.1);
    m.pane(LINE, f, u0, u1, ledge + 0.17, ledge + 0.22, 0.03); m.pane(LINE, f, u0, u1, top - 0.2, top - 0.15, 0.03);
    m.pane("stone #c3bbab", f, u0, u1, ledge + 0.24, top - 0.22, 0.015); m.leaves(VINE, f, u0 + 0.05, u1 - 0.05, ledge + 0.25, top - 0.24, 0.56, 0, 0.03); m.leaves(MARBLE, f, u0 + 0.05, u1 - 0.05, ledge + 0.33, top - 0.5, 0.56, 0, 0.04);
  };
  const bands = (f, u0, u1) => { if (fine) m.block(SHADE, f, u0, u1, F, F + 0.5, -0.1, 0.14); crest(f, u0, u1, T.ledge, T.parapet); };
  for (let q = 0; q < 4; q++) m.at({ turn: q * 90 }, () => {
    const all = sides(plan), f = all.find((g) => g.out[1] < -0.99), c = all.find((g) => g.out[0] > 0.5 && g.out[1] < -0.5), H = f.long / 2, W = T.wide, A = T.arch;
    for (const e of [-1, 1]) {
      const u0 = e < 0 ? -H : W, u1 = e < 0 ? -W : H, u = (u0 + u1) / 2 + e * 0.05;
      face(f, u0, u1, alcoves(f, u, 3.6, 2.6, 0.62)); bands(f, u0, u1);
    }
    face(c, -c.long / 2, c.long / 2, alcoves(c, 0, 3.6, 2.6, 0.5)); bands(c, -c.long / 2, c.long / 2);
    // The tall framed arch in the middle of each side.
    const d = T.out, h = { u: 0, w: A.w, y0: F, y1: A.top, line: arch(A.w, A.rise, n(32, 12)) }, g = { ...f, at: (u, y, e = 0) => f.at(u, y, e + d) }, top = T.crown;
    m.face(MARBLE, g, -W, W, F, top, 0, [h]);
    for (const e of [-1, 1]) { const a = [f.at(e * W, F, d), f.at(e * W, F, 0), f.at(e * W, T.parapet, 0), f.at(e * W, T.parapet, d)]; s.quad(MARBLE, ...(e > 0 ? a : [a[1], a[0], a[3], a[2]])); }
    // Above the roof it is a slab with a back of its own.
    m.block(MARBLE, f, -W, W, T.parapet - 0.6, top, -3, d - 0.02);
    if (fine) { const rear = { ...f, at: (u, y, e = 0) => f.at(-u, y, -3 - e) }; crest(rear, -W, W, T.shelf, top); m.border(SHADE, rear, -W + 0.5, W - 0.5, T.parapet - 0.6, T.shelf - 0.6, 0.12, 0, 0.06, false); }
    const back = m.niche(INNER, VAULT, g, h, 0, A.deep, 0.55, fine ? { name: "paint #cec4ae", wide: 0.045, across: 16, up: 8 } : null), spring = A.top - A.rise;
    // The door below and the window above it, both behind marble grids. The slanting sides have plain panels.
    const lower = { u: 0, w: 3.55, y0: F, y1: 12.6, line: arch(3.55, 1.45, n(14, 6)) }, upper = { u: 0, w: 3.45, y0: 17, y1: 21.4, line: arch(3.45, 1.4, n(14, 6)) };
    screen(m, back, lower); screen(m, back, upper);
    if (fine) {
      m.fill(INK, back, { u: 0, w: 1.05, y0: F, y1: F + 2.2 }, 0.13);
      m.hood(MARBLE, back, lower, 0.16, 0, 0.12); m.hood(MARBLE, back, upper, 0.16, 0, 0.12);
      vines(m, back, lower, 2.15, 13.55, 4, INK); m.border(LINE, back, -2.25, 2.25, F, 13.7, 0.05, 0, 0.03, false);
      m.border(SHADE, back, -3.3, 3.3, F, 16, 0.14, 0, 0.12, false); m.border(VINE, back, -3.1, 3.1, F, 15.8, 0.42, 0, 0.03, false); m.border(SHADE, back, -2.6, 2.6, F, 15.3, 0.12, 0, 0.09, false); m.block(SHADE, back, -2.5, 2.5, 13.75, 13.9, 0, 0.08);
      for (const w of [back, ...back.wings]) {
        const l = w.long / 2; m.block(MARBLE, w, -l, l, 16.45, 16.75, -0.02, 0.2); m.pane(LINE, w, -l, l, 16.78, 16.86, 0.03); m.block(SHADE, w, -l, l, F, F + 1.3, -0.02, 0.05); m.block(SHADE, w, -l, l, spring - 0.05, spring + 0.08, -0.02, 0.07);
        if (w !== back) for (const [a, b] of [[F + 1.8, 10.6], [11.1, 16], [17.2, spring - 0.5]]) for (const e of [-1, 1]) m.border(SHADE, w, e < 0 ? -l + 0.35 : 0.15, e < 0 ? -0.15 : l - 0.35, a, b, 0.1, 0, 0.05);
      }
    }
    // The band of writing on three sides of the frame is a plain gray band, because no letters are invented here.
    const w0 = 9.75, w1 = 8.15, t0 = 31.1, y0 = 9.2, band = (name, a, b, t, e) => { for (const o of [-1, 1]) m.pane(name, g, min(o * a, o * b), max(o * a, o * b), y0, t, e); m.pane(name, g, -b, b, t - (a - b), t, e); };
    band(WRITING, w0, w1, t0, 0.03); crest(g, -W, W, T.shelf, top);
    if (fine) {
      band(LINE, w0 + 0.14, w0 + 0.08, t0 + 0.14, 0.03); band(LINE, w1 - 0.08, w1 - 0.14, t0 - (w0 - w1) - 0.08, 0.03);
      m.border(SHADE, g, -W + 0.35, W - 0.35, F, 32.4, 0.22, 0, 0.14, false); m.border(SHADE, g, -w0 - 0.5, w0 + 0.5, F, t0 + 0.5, 0.12, 0, 0.08, false); m.border(SHADE, g, -7.5, 7.5, F, 28.85, 0.2, 0, 0.12, false);
      m.border(LINE, g, -7, 7, spring - 0.4, 28.3, 0.07, 0, 0.03, false); m.hood(MARBLE, g, h, 0.32, 0, 0.16); m.hood(LINE, g, { ...h, line: h.line.map(([a, b]) => [a * 1.05, b * 1.065]), y1: h.y1 + 0.34 }, 0.07, 0, 0.03);
      vines(m, g, h, 6.85, 28.12, 11, INK, 0.42);
      for (const e of [-1, 1]) m.border(SHADE, g, min(e * 7.35, e * 10.7), max(e * 7.35, e * 10.7), F + 0.6, F + 2.1, 0.12, 0, 0.08);
      m.block(SHADE, g, -W, -h.w / 2 - 0.1, F, F + 0.45, -0.02, 0.16); m.block(SHADE, g, h.w / 2 + 0.1, W, F, F + 0.45, -0.02, 0.16);
    }
    // Slim white shafts at the edges of the frame and at every corner, each ending in a pinnacle.
    for (const e of [-1, 1]) { const [x, , z] = f.at(e * (W + 0.1), 0, d - 0.05); m.shaft(MARBLE, x, -z, 0.34, F, top, VINE); bud(m, x, -z, top, 4.9, 0.31); }
    for (const e of [-1, 1]) { const [x, , z] = c.at((e * c.long) / 2, 0, 0.05); m.shaft(MARBLE, x, -z, 0.34, F, T.parapet, VINE); bud(m, x, -z, T.parapet, 5.9, 0.31); }
  });
  m.lid(SHADE, grow(plan, -0.02), T.parapet - 1.2);
  for (const f of sides(plan)) m.pane(SHADE, { ...f, at: (u, y, d) => f.at(-u, y, -0.5 - d) }, -f.long / 2 + 0.3, f.long / 2 - 0.3, T.parapet - 1.2, T.parapet, 0);
  { const ring = grow(plan, -0.5); for (let i = 0; i < 8; i++) { const [a, b] = [plan[i], plan[(i + 1) % 8]], [c, d] = [ring[i], ring[(i + 1) % 8]], p = ([x, y]) => [x, T.parapet, -y]; s.quad(SHADE, p(a), p(b), p(d), p(c)); } }
  // The tall drum with its ledge, and the dome on its published curve.
  const D = T.drum, y0 = D.top, facets = n(112, 32), list = DOME(n(44, 14)), tip = list.at(-1)[1], surface = (y) => { for (let i = 1; i < list.length; i++) if (y <= list[i][1]) { const [a, b] = [list[i - 1], list[i]]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); } return 0.05; };
  m.round(MARBLE, [[D.r, T.parapet - 1.3], [D.r, y0 - 0.6]], facets);
  m.round(SHADE, fine ? [[D.r, y0 - 0.6], [D.r + 0.15, y0 - 0.5], [D.r + 0.55, y0 - 0.3], [D.r + 0.62, y0 - 0.12], [D.r + 0.4, y0], [D.r + 0.2, y0 + 0.02]] : [[D.r, y0 - 0.6], [D.r + 0.6, y0 - 0.2], [D.r + 0.2, y0 + 0.02]], facets);
  m.round(MARBLE, list, facets);
  if (fine) {
    for (const v of [37.2, 37.75, 38.3]) m.round(v === 37.75 ? VINE : LINE, [[D.r + 0.02, v], [D.r + 0.02, v + (v === 37.75 ? 0.3 : 0.05)]], facets);
    // A crown of leaves around the foot of the dome, and a band like a twisted rope above it.
    m.petals(INK, surface, 72, y0 + 0.15, 42.75, 0.05, 0.98); m.petals(MARBLE, surface, 72, y0 + 0.12, 42.45, 0.09, 0.78); m.petals(VINE, surface, 72, y0 + 0.3, 41.9, 0.11, 0.3);
    for (const v of [42.85, 43.7]) m.round(LINE, [[surface(v) + 0.04, v], [surface(v + 0.1) + 0.04, v + 0.1]], facets);
    for (let i = 0; i < 144; i++) { const a = (i / 144) * 2 * PI, w = 0.012, r0 = surface(43.02) + 0.05, r1 = surface(43.62) + 0.05, P = (r, q, y) => [r * cos(q), y, -r * sin(q)]; s.quad(VINE, P(r0, a - w, 43.02), P(r0, a + w, 43.02), P(r1, a + w + 0.014, 43.62), P(r1, a - w + 0.014, 43.62)); }
  } else m.round(VINE, [[surface(40.8) + 0.06, 40.8], [surface(42.6) + 0.06, 42.6]], facets);
  // The joints between its blocks of marble.
  if (fine) for (let y = 44.7, row = 0; y < 61; y += 1.15, row++) {
    const r = surface(y), r1 = surface(y + 1.15), many = round((2 * PI * r) / 2.7), P = (q, a, v) => [(q + 0.03) * cos(a), v, -(q + 0.03) * sin(a)];
    m.round(COURSE, [[r + 0.03, y - 0.022], [surface(y + 0.022) + 0.03, y + 0.022]], facets);
    if (y < 59.6) for (let i = 0; i < many; i++) { const a = ((i + (row % 2) / 2 + 0.16 * sin(i * 7.3 + row * 3.1)) / many) * 2 * PI, w = 0.022 / r; s.quad(COURSE, P(r, a - w, y), P(r, a + w, y), P(r1, a + w, y + 1.15), P(r1, a - w, y + 1.15)); }
  }
  lotus(m, surface);
  // The finial: a cone, a ball, a large pointed ball, a small one, then a crescent whose horns and tip make a trident.
  const end = 65.2, b = (c, r, q = 0.85) => [[r * 0.45, c - r * q], [r * 0.87, c - r * q * 0.55], [r, c], [r * 0.85, c + r * q * 0.55], [r * 0.4, c + r * q]];
  m.round(MARBLE, [[1.45, end - 0.25], [1.4, end], [1, end + 0.05]], n(24, 8));
  if (!fine) m.round(GOLD, [[1.15, end], [0.4, 66.3], [0.62, 67], [0.3, 67.7], [0.84, 68.6], [0.2, 70.2], [0.45, 71.1], [0.1, 72], [0.02, T.tip]], 6);
  else m.round(GOLD, [[1.2, end], [1.1, end + 0.2], [0.75, 65.8], [0.3, 66.3], ...b(67, 0.62), [0.2, 67.62], [0.4, 67.8], [0.75, 68.15], [0.85, 68.6], [0.75, 69.05], [0.42, 69.6], [0.18, 70.1], [0.3, 70.3], [0.3, 70.42], [0.14, 70.55], ...b(71.1, 0.44), [0.12, 71.7], [0.1, 73], [0.2, 73.25], [0.01, T.tip]], n(20, 8));
  const count = n(15, 5), y1 = 73.1, moon = Array.from({ length: count }, (_, i) => { const a = -PI * (0.02 + (0.96 * i) / (count - 1)), w = 0.2 * sin(-a) + 0.02; return [[0.88 * cos(a), y1 + 0.88 * sin(a)], [(0.88 - w) * cos(a), y1 + (0.88 - w) * sin(a) + w * 0.35]]; });
  for (const f of sides(box(-1, 1, -0.05, 0.05)).filter((q) => abs(q.out[1]) > 0.5)) for (let i = 0; i + 1 < count; i++) m.sheet(GOLD, f, [moon[i][0], moon[i + 1][0], moon[i + 1][1], moon[i][1]], 0);
  // Four kiosks around the dome, each on an eight-sided foot, with a wide eave and a low round dome.
  const Q = T.kiosk;
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.at({ x: x * Q.at, y: y * Q.at, z: Q.foot }, () => {
    s.skin(SHADE, [lift(ngon(Q.r + 0.4), T.parapet - 1.3 - Q.foot), lift(ngon(Q.r + 0.4), 0)]);
    m.kiosk({ r: Q.r, post: Q.post, high: Q.high, wall: MARBLE, white: MARBLE, trim: MARBLE, gold: GOLD, tip: 2.5, facets: n(36, 14), eave: 1.5, dome: 4.3, band: 0.13, base: 0.965, curve: ROUND, lotus: false, open: true });
    if (fine) s.skin(MARBLE, [lift(ngon(4.55), Q.post - 0.1), lift(ngon(4.55), Q.post + 0.6), lift(ngon(4.45), Q.post + 0.66), lift(ngon(4.45), Q.post + 0.81)], { cap: true }), m.at({ z: 12.4 - 61.65 * 0.32, size: 0.32 }, () => lotus(m, () => 5.4, 16));
  });
  platform(m); minarets(m);
  return m;
}
/** The lotus over the top of the dome: a low cap of petals with ridges, whose round tips stand off the dome and throw a shadow on it. */
function lotus(m, surface, count = 28) {
  const { s, fine } = m, steps = [[1.4, 65.05], [2.5, 64.3], [3.8, 63.3], [5.05, 62.35], [5.95, 61.65]], many = fine ? count : 12;
  if (!fine) { m.round(COURSE, [...steps].reverse(), 14); return; }
  const P = (r, a, y) => [r * cos(a), y, -r * sin(a)];
  for (let i = 0; i < many; i++) {
    const mid = ((i + 0.5) / many) * 2 * PI, h = PI / many;
    for (let j = 0; j + 1 < steps.length; j++) {
      const [[r0, y0], [r1, y1]] = [steps[j], steps[j + 1]], q = (r) => r - 0.035 * r, [v, w] = [q(r0), q(r1)];
      for (const e of [-1, 1]) { const c = [P(r0, mid, y0), P(v, mid + e * h, y0 - 0.02 * r0), P(w, mid + e * h, y1 - 0.02 * r1), P(r1, mid, y1)]; s.quad(MARBLE, ...(e < 0 ? c : [c[1], c[0], c[3], c[2]])); }
      const g = 0.05; s.quad(VINE, P(v + 0.02, mid + h - g / r0, y0 - 0.02 * r0 + 0.02), P(w + 0.02, mid + h - g / r1, y1 - 0.02 * r1 + 0.02), P(w + 0.02, mid + h + g / r1, y1 - 0.02 * r1 + 0.02), P(v + 0.02, mid + h + g / r0, y0 - 0.02 * r0 + 0.02));
    }
    // The round tip, its edge and its shaded underside.
    const [r, y] = steps.at(-1), n = 8, tip = Array.from({ length: n + 1 }, (_, k) => { const t = -1 + (2 * k) / n, o = Math.sqrt(1 - t * t); return [P(r * 0.965 + 0.035 * r * (1 - abs(t)) + 0.38 * o, mid + t * h, y - 0.12 - 0.3 * o), P(r * 0.965 + 0.035 * r * (1 - abs(t)), mid + t * h, y - 0.02 * r * abs(t)), P(r * 0.965 + 0.38 * o - 0.05, mid + t * h, y - 0.36 - 0.3 * o), P(surface(y - 0.5) - 0.1, mid + t * h, y - 0.5)]; });
    for (let k = 0; k < n; k++) { const [a, c] = [tip[k], tip[k + 1]]; s.quad(MARBLE, a[0], c[0], c[1], a[1]); s.quad(SHADE, a[2], c[2], c[0], a[0]); s.quad(VINE, a[3], c[3], c[2], a[2]); }
  }
}
/** A pinnacle, or a plain spike from far away. */
const bud = (m, x, y, z, high, r) => (m.fine ? m.guldasta(MARBLE, x, y, z, high, r, 8, VINE) : m.round(MARBLE, [[r, z], [r, z + high * 0.6], [r * 1.7, z + high * 0.7], [0.02, z + high]], 4, [x, y]));
/** A spiral with leaves and flowers, as in the inlaid corners over an arch. */
function scroll(m, f, u, y, size, way, name = VINE, bloom = 0.3) {
  const p = Array.from({ length: 31 }, (_, i) => { const a = i * 0.28, r = size * (1 - i / 38); return [u + way * r * cos(a) * 0.62, y + r * sin(a) * 0.62]; }), w = min(0.045, size * 0.022);
  const flower = (x, v, r) => m.sheet(name, f, Array.from({ length: 10 }, (_, i) => { const q = r * (i % 2 ? 0.55 : 1); return [x + q * cos(i * 0.6283), v + q * sin(i * 0.6283)]; }), 0.034);
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b] = [p[i], p[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), t = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], at = (q, k) => [q[0] + t[0] * k, q[1] + t[1] * k];
    m.sheet(name, f, [at(a, -w), at(b, -w), at(b, w), at(a, w)], 0.03);
    if (i % 3 === 1 && i < 27) { const e = i % 6 === 1 ? 1 : -1, c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; m.sheet(name, f, [at(a, e * w), at(c, e * w * 4), at([b[0] * 1.9 - a[0] * 0.9, b[1] * 1.9 - a[1] * 0.9], e * w * 4.6), at(b, e * w)], 0.03); }
    if (i % 5 === 3 && i < 25) { const q = at(b, -min(0.2, size * 0.11)); flower(...q, min(bloom * 0.62, size * 0.085)); }
  }
  flower(...p.at(-1), min(bloom, size * 0.15));
}
/** Scrolling vines that fill the corners over an arch, up to `half` meters from its middle and as high as `top`: each spiral takes the largest gap that is left. They only suggest the inlay, whose real pattern isn't copied. */
function vines(m, f, { u, y1, line }, half, top, many = 7, name = VINE, bloom = 0.3) {
  const rise = max(...line.map((p) => p[1])), foot = y1 - rise, edge = line.slice((line.length - 1) / 2).map(([a, b]) => [a, foot + b]), put = [];
  const toEdge = (x, y) => { let d = Infinity; for (let i = 0; i + 1 < edge.length; i++) { const [a, b] = [edge[i], edge[i + 1]], v = [b[0] - a[0], b[1] - a[1]], t = max(0, min(1, ((x - a[0]) * v[0] + (y - a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2))); d = min(d, hypot(x - a[0] - v[0] * t, y - a[1] - v[1] * t)); } return d - 0.3; };
  const over = (x, y) => { for (let i = 0; i + 1 < edge.length; i++) { const [a, b] = [edge[i], edge[i + 1]]; if (x >= a[0] && x <= b[0]) return y > a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1); } return true; };
  for (let k = 0; k < many; k++) {
    let best = [0];
    for (let x = 0.1; x < half; x += half / 70) for (let y = foot; y < top; y += (top - foot) / 70) { if (!over(x, y)) continue; const r = min(half - x, top - y, x - 0.05, toEdge(x, y), ...put.map(([a, b, q]) => hypot(x - a, y - b) - q)); if (r > best[0]) best = [r, x, y]; }
    const [r, x, y] = best; if (r < half * 0.035) break;
    put.push([x, y, r]);
    for (const e of [-1, 1]) scroll(m, f, u + e * x, y, (r * 0.94) / 0.62, k % 2 ? e : -e, name, bloom);
  }
  // Small flowers in the gaps.
  if (bloom > 0.3) for (let y = foot + 0.3, j = 0; y < top - 0.2; y += 0.42, j++) for (let x = j % 2 ? 0.31 : 0.62; x < half - 0.15; x += 0.62) if (over(x, y) && toEdge(x, y) > 0.05 && put.every(([a, b, q]) => abs(hypot(x - a, y - b) - q * 0.9) > 0.22 && hypot(x - a, y - b) > q * 0.55)) for (const e of [-1, 1]) m.sheet(name, f, Array.from({ length: 8 }, (_, i) => { const q = i % 2 ? 0.08 : 0.16; return [u + e * x + q * cos(i * 0.785), y + q * sin(i * 0.785)]; }), 0.034);
}
/** The panels on the platform's sides: in each bay a tall one with a blind arch, and a low plain one above it. */
function panels(m, f, u0, u1, bays) {
  const F = T.floor, step = (u1 - u0) / bays;
  for (let i = 0; i < bays; i++) {
    const u = u0 + step * (i + 0.5), w = step * 0.36, o = { u, w: w * 1.42, y0: 0.62, y1: 2.65, line: arch(w * 1.42, w * 0.62, m.n(10, 4)) };
    m.fill(INNER, f, o, 0.02); m.pane(SHADE, f, u - w + 0.05, u + w - 0.05, 3.72, 4.6, 0.015);
    if (!m.fine) continue;
    m.border(SHADE, f, u - w, u + w, 0.45, 3.08, 0.11, 0, 0.1); m.border(VINE, f, u - w + 0.11, u + w - 0.11, 0.56, 2.97, 0.035, 0, 0.03); m.hood(VINE, f, o, 0.05, 0, 0.03);
    m.border(SHADE, f, u - w, u + w, 3.6, 4.72, 0.11, 0, 0.1); m.border(VINE, f, u - w + 0.11, u + w - 0.11, 3.71, 4.61, 0.03, 0, 0.03);
  }
  if (m.fine) { m.block(MARBLE, f, u0, u1, 3.24, 3.44, 0, 0.07); m.block(SHADE, f, u0, u1, 4.95, 5.1, 0, 0.12); m.block(MARBLE, f, u0, u1, 5.2, 5.38, 0, 0.24); }
}
/** The square platform of white marble under the tomb. The middle of its south side stands forward. */
function platform(m) {
  const { s, fine, n } = m, S = 47.75, F = T.floor, plan = box(-S, S, -S, S), mid = 9.7, fore = 1.5;
  s.skin(MARBLE, [lift(plan, -0.6), lift(plan, F - 0.02)], { cap: false });
  if (fine) m.ledge(SHADE, plan, [[0.02, 0], [0.32, 0.02], [0.32, 0.22], [0.04, 0.38]]);
  m.ledge(MARBLE, plan, [[0.02, F - 0.42], [0.26, F - 0.3], [0.3, F - 0.05], [-0.3, F + 0.01]]);
  for (const f of sides(plan)) if (f.out[1] > -0.9) panels(m, f, -S + 4.7, S - 4.7, n(30, 15)); else for (const e of [-1, 1]) panels(m, f, e < 0 ? -S + 4.7 : mid, e < 0 ? -mid : S - 4.7, n(12, 6));
  { const p = box(-mid, mid, -S - fore, -S + 0.2); s.skin(MARBLE, [lift(p, -0.6), lift(p, F - 0.02)]); m.ledge(MARBLE, p, [[0.02, F - 0.42], [0.26, F - 0.3], [0.3, F - 0.05], [-0.3, F + 0.01]]); if (fine) m.ledge(SHADE, p, [[0.02, 0], [0.32, 0.02], [0.32, 0.22], [0.04, 0.38]]); panels(m, sides(p).find((q) => q.out[1] < -0.9), -mid + 0.2, mid - 0.2, 7); }
  // The floor: white, with a two-tone pattern of stars up close.
  m.lid(MARBLE, plan, F);
  if (fine) {
    const a = 2.4, count = Math.floor(((S - 1.6) * 2) / a), start = (-count * a) / 2;
    for (let i = 0; i < count; i++) for (let j = 0; j < count; j++) {
      const [x, y] = [start + a * (i + 0.5), start + a * (j + 0.5)];
      if ((abs(x) < 31 && abs(y) < 31 && abs(x) + abs(y) < 53) || (abs(x) > 40.5 && abs(y) > 40.5)) continue;
      const r = a * 0.2, z = F + 0.03, p = [[r, 0], [0, r], [-r, 0], [0, -r]].map(([e, o]) => [x + a / 2 + e, z, -(y + a / 2 + o)]);
      s.quad(PINK, ...p);
    }
    for (const q of [32.4, 46.4]) { const c = q === 32.4 ? cutSquare(q, 8.6) : box(-q, q, -q, q), i = grow(c, -0.35); c.forEach((p, j) => { const b = c[(j + 1) % c.length], d = i[j], e = i[(j + 1) % i.length], v = ([x, y]) => [x, F + 0.035, -y]; s.quad(PINK, v(p), v(b), v(e), v(d)); }); }
  }
  // Low rail around the edge.
  for (const f of sides(grow(plan, -0.25))) { const h = S - 5; m.block(MARBLE, f, -h, h, F, F + 0.55, -0.22, 0); }
}
/** Four round towers that lean a little outward, each with two galleries, a third at the top and a kiosk. */
function minarets(m) {
  const { s, fine, n } = m, M = T.minaret, F = T.floor, facets = n(48, 12), r = (y) => M.r0 + ((M.r1 - M.r0) * y) / 33;
  for (let q = 0; q < 4; q++) {
    const turn = 45 + q * 90, a = (turn * PI) / 180, d = M.at * Math.SQRT2;
    m.at({ x: d * cos(a), y: d * sin(a), turn }, () => {
      const foot = ngon(4.7, 8);
      s.skin(MARBLE, [lift(foot, -0.6), lift(foot, F)]);
      if (fine) m.ledge(SHADE, foot, [[0.02, 0], [0.32, 0.02], [0.32, 0.22], [0.04, 0.38]]); m.ledge(MARBLE, foot, [[0.02, F - 0.42], [0.26, F - 0.3], [0.3, F - 0.05], [-0.3, F + 0.01]]);
      for (const f of sides(foot)) panels(m, f, -f.long / 2, f.long / 2, 1);
      if (fine) for (const f of sides(grow(foot, -0.1))) m.block(MARBLE, f, -f.long / 2, f.long / 2, F, F + 0.5, -0.2, 0);
    });
    // The lean is measured from the platform's floor.
    m.at({ x: d * cos(a), y: d * sin(a), z: F, turn, lean: M.lean }, () => {
      if (fine) m.round(SHADE, [[M.r0 + 0.22, 0], [M.r0 + 0.22, 0.6], [M.r0, 0.75]], facets);
      let y = 0;
      for (const [i, deck] of M.decks.entries()) {
        const q0 = r(y), q1 = r(deck), out = q1 + M.out[i], rail = i < 2 ? 0.78 : 1, low = deck - (i < 2 ? 0.95 : 1.15);
        m.round(BLOCKS, [[q0, y], [q1, low]], facets);
        // Up close the joints between the white blocks show as thin dark lines.
        if (fine) for (let v = y + 0.62, row = 0; v < low - 0.1; v += 0.62, row++) {
          const e = r(v) + 0.012, up = min(v + 0.62, low); m.round(JOINT, [[e, v], [e, v + 0.035]], 24);
          for (let j = 0; j < 14; j++) { const g = ((j + (row % 2) / 2) / 14) * 2 * PI, w = 0.018 / e, P = (b, c) => [(e + 0.004) * cos(b), c, -(e + 0.004) * sin(b)]; s.quad(JOINT, P(g - w, v), P(g + w, v), P(g + w, up), P(g - w, up)); }
        }
        // Heavy brackets carry each gallery, with deep shade between them.
        if (fine) {
          m.round(SHADE, [[q1, low - 0.3], [q1 + 0.14, low - 0.18], [q1 + 0.14, low], [q1 + 0.02, low + 0.03]], facets); m.round(VINE, [[q1 + 0.02, low + 0.03], [q1 + 0.02, deck - 0.16]], facets);
          for (let j = 0; j < 20; j++) m.at({ turn: j * 18 }, () => { const p = [[q1, low + 0.02], [q1 + (out - q1) * 0.35, low + 0.22], [q1 + (out - q1) * 0.8, deck - 0.4], [out - 0.08, deck - 0.16], [q1, deck - 0.16]], w = 0.17; for (const e of [-1, 1]) for (let t = 1; t + 1 < p.length; t++) { const v = [p[0], p[t], p[t + 1]].map(([b, c]) => [b, c, e * w]); s.tri(SHADE, ...(e > 0 ? v : [v[0], v[2], v[1]])); } for (let t = 0; t < 3; t++) s.quad(SHADE, [p[t][0], p[t][1], w], [p[t][0], p[t][1], -w], [p[t + 1][0], p[t + 1][1], -w], [p[t + 1][0], p[t + 1][1], w]); });
        } else m.round(VINE, [[q1, low], [out - 0.1, deck - 0.12]], facets);
        m.round(MARBLE, !fine ? [[out - 0.1, deck - 0.12], [out, deck + rail], [q1 - 0.3, deck + rail]] : [[q1, deck - 0.18], [out, deck - 0.16], [out + 0.07, deck - 0.08], [out + 0.07, deck + 0.06], [out - 0.02, deck + 0.1], [out - 0.02, deck + rail - 0.14], [out + 0.05, deck + rail - 0.1], [out + 0.05, deck + rail], [out - 0.16, deck + rail], [out - 0.16, deck + 0.02], [q1 - 0.3, deck + 0.02]], n(40, 12));
        if (i < 2) for (const e of n([2], [])) m.at({ turn: e * 90 }, () => { const f = { at: (u, v, o = 0) => [r(deck + 1) + o, v, -u] }; m.fill(DARK, f, { u: 0, w: 0.75, y0: deck + 0.05, y1: deck + 2.1, line: arch(0.75, 0.32, 8) }, 0.03); });
        y = deck;
      }
      const top = M.decks[2], room = M.high - top;
      m.at({ z: top }, () => m.kiosk({ sides: n(8, 6), r: 1.88, post: 4.45, high: room - 2, wall: MARBLE, white: MARBLE, trim: MARBLE, gold: DARK, tip: 2, facets: n(28, 8), eave: 1.1, dome: 2, band: 0.14, base: 0.965, curve: ROUND, lotus: false, thick: 0.28, open: true }));
    });
  }
}
const RED = "ashlar #a8644c", RUST = "stone #96543f", PALE = "stone #b9775d", WHITE = "stone #e6dfd2", FLOOR = "stone #b98d76", SHADOW = "stone #4a3029", PALE2 = "stone #cbb09c";

/** A sandstone front with a white line around each arch. `holes` are niches: { u, w, y0, y1, rise, deep }. */
function sandstone(m, f, u0, u1, y0, y1, d, niches, spandrel = WHITE) {
  const g = { ...f, at: (u, y, e = 0) => f.at(u, y, e + d) }, holes = niches.map((h) => ({ ...h, line: arch(h.w, h.rise ?? h.w * 0.41, m.n(18, 6)), spandrel }));
  m.face(RED, g, u0, u1, y0, y1, 0, holes);
  for (const h of holes) {
    const back = m.niche(h.wall ?? RUST, h.vault ?? PALE, g, h, 0, h.deep, h.flat ?? 0.55, m.fine && h.w > 3 ? { name: WHITE, wide: h.w * 0.006, across: h.w > 7 ? 12 : 8, up: h.w > 7 ? 6 : 4 } : null), foot = h.y1 - (h.rise ?? h.w * 0.41), r = back.long * 0.36;
    if (h.door !== false) m.fill(SHADOW, back, { u: 0, w: r * 2, y0: h.y0, y1: min(foot - 0.3, h.y0 + r * 5), line: arch(r * 2, r * 0.8, 8) }, 0.04);
    m.hood(WHITE, g, h, max(0.12, h.w * 0.025), 0, 0.06);
    const e = h.frame ?? h.w * 0.12;
    m.border(WHITE, g, h.u - h.w / 2 - e, h.u + h.w / 2 + e, h.y0, h.y1 + e, max(0.12, h.w * 0.022), 0, 0.06, false);
    if (m.fine && h.w > 2) vines(m, g, h, h.w / 2 + e - 0.2, h.y1 + e - 0.2, 5, RED);
  }
  return g;
}
const courses = (m, f, u0, u1, d, y, top) => { m.pane(RED, { at: (u, h, e) => f.at(-u, h, e) }, -u1, -u0, top - 1.4, top - 0.1, d - 0.3); m.block(RUST, f, u0, u1, y, y + 0.5, d - 0.1, d + 0.16); m.block(RUST, f, u0, u1, top - 1.35, top - 1.15, d - 0.1, d + 0.2); m.block(WHITE, f, u0, u1, top - 0.12, top, d - 0.3, d + 0.08); if (m.fine) m.leaves(WHITE, f, u0 + 0.05, u1 - 0.05, top - 1.05, top - 0.22, 0.72, d, 0.04); };

/** The mosque and its twin: a hall of red sandstone with three marble domes. Its front looks south here, and each is turned toward the tomb. */
function hall(fine) {
  const m = mughal(fine), { s, n } = m, X = 26.7, Y = 10.1, base = 0.64, top = 15.6, crown = 20.3, W = 8.6, plan = box(-X, X, -Y, Y), [front, east, back, west] = sides(plan);
  // The low platform in front, 25 inches above the terrace.
  s.skin(RUST, [lift(box(-X - 1.9, X + 1.9, -Y - 7.5, Y + 1.7), -0.6), lift(box(-X - 1.9, X + 1.9, -Y - 7.5, Y + 1.7), base)], { cap: false });
  m.lid(FLOOR, box(-X - 1.9, X + 1.9, -Y - 7.5, Y + 1.7), base);
  for (const [f, deep, main] of [[front, 4.2, 6.2], [back, 0.5, 0.9]]) {
    for (const e of [-1, 1]) { const u0 = e < 0 ? -X : W, u1 = e < 0 ? -W : X; sandstone(m, f, u0, u1, base, top, 0, [{ u: e * (W + X - 1.6) / 2, w: 8.6, y0: base, y1: 12.2, deep, rise: 3.5, frame: 1.1, door: f === front }]); courses(m, f, u0, u1, 0, base, top); for (const o of [-1, 1]) { const u = e * (W + X - 1.6) / 2 + o * 6.55; if (fine) for (const [a, b] of [[2, 6.2], [7.2, 11.9]]) { m.border(WHITE, f, u - 0.72, u + 0.72, a, b, 0.09, 0, 0.04); m.fill(PALE, f, { u, w: 0.9, y0: a + 0.4, y1: b - 0.5, line: arch(0.9, 0.38, 8) }, 0.03); } } }
    const d = 0.8;
    sandstone(m, f, -W, W, base, crown, d, [{ u: 0, w: 11.2, y0: base, y1: 16.6, deep: main, rise: 4.6, frame: 1.35 }]);
    m.block(RED, f, -W, W, top - 0.5, crown, -2.4, d - 0.02); courses(m, f, -W, W, d, base, crown);
    for (const e of [-1, 1]) { const a = [f.at(e * W, base, d), f.at(e * W, base, 0), f.at(e * W, top, 0), f.at(e * W, top, d)]; s.quad(RED, ...(e > 0 ? a : [a[1], a[0], a[3], a[2]])); const [x, , z] = f.at(e * W, 0, d); m.shaft(RED, x, -z, 0.42, base, crown, WHITE, 1.1); m.guldasta(WHITE, x, -z, crown, 2.8, 0.36, n(8, 5)); }
    m.block(WHITE, { ...f, at: (u, y, e = 0) => f.at(u, y, e + d) }, -W + 0.55, W - 0.55, crown - 2.1, crown - 1.7, 0, 0.05);
  }
  for (const f of [east, west]) { sandstone(m, f, -Y, Y, base, top, 0, [-1, 1].map((e) => ({ u: e * 4.3, w: 5.4, y0: base, y1: 11.4, deep: 0.8, rise: 2.2, frame: 0.9, door: false }))); courses(m, f, -Y, Y, 0, base, top); }
  m.lid(RUST, plan, top - 0.6);
  // Three domes on drums with a pattern of white and red.
  for (const [x, r, drum, high] of [[0, 7.7, 18.4, 11.4], [-17, 6, 17.4, 8.9], [17, 6, 17.4, 8.9]]) m.at({ x }, () => {
    const facets = n(64, 24), q = r * 0.945, teeth = 40;
    m.round(RED, [[q, top - 0.7], [q, drum]], facets);
    for (let i = 0; i < n(teeth, 0); i++) { const c = (i / teeth) * 2 * PI, h = PI / teeth, at = (a, y) => [(q + 0.05) * cos(a), y, -(q + 0.05) * sin(a)], y0 = top - 0.3, y1 = drum - 0.35, y = (y0 + y1) / 2; s.quad(WHITE, at(c - h * 0.55, y0), at(c + h * 0.55, y0), at(c + h, y), at(c - h, y)); s.quad(WHITE, at(c - h * 0.3, y), at(c + h * 0.3, y), at(c + h * 0.3, y1), at(c - h * 0.3, y1)); }
    m.round(WHITE, [[q, drum - 0.25], [q + 0.28, drum - 0.12], [q + 0.28, drum], [q, drum + 0.03]], facets);
    m.onion(MARBLE, r, drum, high, { facets, steps: n(24, 9), lotus: fine ? SHADE : null, count: 16 }); m.finial(fine ? SHADE : MARBLE, drum + high - 0.15, r * 0.42, r * 0.055, n(12, 6));
  });
  // An eight-sided tower with a kiosk on each corner.
  for (const x of [-1, 1]) for (const y of [-1, 1]) m.at({ x: x * 26.9, y: y * 10.6 }, () => { cornerTower(m, 1.75, base - 1.2, 16.6, [base, 5.4, 10.4, 16.6]); m.at({ z: 16.6 }, () => m.kiosk({ r: 1.32, post: 2.6, high: 4.7, wall: RED, white: MARBLE, trim: RUST, gold: SHADE, tip: 1.1, facets: n(16, 8), eave: 0.55, dome: 1.3 })); });
  return m;
}
/** An eight-sided tower in stages, each with a panel on every side. */
function cornerTower(m, r, y0, y1, stages) {
  const p = ngon(r);
  m.s.skin(RED, [lift(p, y0), lift(p, y1)]);
  for (let i = 0; i + 1 < stages.length; i++) {
    const [a, b] = [stages[i], stages[i + 1]];
    m.ledge(i + 2 === stages.length ? WHITE : RUST, p, [[0.01, b - 0.3], [r * 0.09, b - 0.12], [r * 0.09, b], [-0.1, b + 0.02]]);
    for (const f of sides(p)) { const h = f.long * 0.36, o = { u: 0, w: h * 1.4, y0: a + 0.9, y1: b - 0.95, line: arch(h * 1.4, h * 0.6, m.n(10, 4)) }; m.fill(PALE, f, o, 0.025); if (m.fine) m.border(WHITE, f, -h, h, a + 0.6, b - 0.6, 0.08, 0, 0.04); }
  }
}
/** The Great Gate: tall arches to the south and the north with eleven small kiosks over each, and a tower on each corner. */
const GATE = { x: 18.3, y: 13.6, top: 21.6, crown: 28.7, half: 9.5, pass: 2.5 };
function gate(fine) {
  const m = mughal(fine), { s, n } = m, { x: X, y: Y, top, crown, half: W, pass: P } = GATE, plan = box(-X, X, -Y, Y), all = sides(plan), high = 8.2;
  const way = arch(P * 2, 2.05, n(14, 6)), hall = { u: 0, w: P * 2, y0: 0, y1: high, line: way };
  for (const f of all) {
    const long = abs(f.out[1]) > 0.5, w = long ? W : 6.4, H = f.long / 2, d = long ? 1.4 : 0.6, cap = long ? crown : top + 1.6, room = H - w, c = (w + H - 1.6) / 2;
    for (const e of [-1, 1]) {
      const u0 = e < 0 ? -H : w, u1 = e < 0 ? -w : H, wide = min(4.2, room - 2.8);
      sandstone(m, f, u0, u1, 0, top, 0, [[0.9, 9.1], [11, 19.2]].map(([a, b]) => ({ u: e * c, w: wide, y0: a, y1: b, deep: 1.7, rise: wide * 0.41, frame: 0.6 }))); courses(m, f, u0, u1, 0, 0, top); m.block(RUST, f, u0, u1, 9.95, 10.2, -0.1, 0.12);
      const a = [f.at(e * w, 0, d), f.at(e * w, 0, 0), f.at(e * w, cap, 0), f.at(e * w, cap, d)]; s.quad(RED, ...(e > 0 ? a : [a[1], a[0], a[3], a[2]]));
      const [x, , z] = f.at(e * w, 0, d); m.shaft(RED, x, -z, 0.4, 0, cap, WHITE, 1.1); if (!long) m.guldasta(WHITE, x, -z, cap, 2.4, 0.34, n(8, 5));
    }
    m.block(RED, f, -w, w, top - 1, cap, -2.6, d - 0.02);
    const g = { ...f, at: (u, y, e = 0) => f.at(u, y, e + d) };
    if (!long) { sandstone(m, f, -w, w, 0, cap, d, [{ u: 0, w: 7.4, y0: 0.6, y1: 17.6, deep: 2.6, rise: 3, frame: 1.4 }]); courses(m, f, -w, w, d, 0, cap); continue; }
    // The main arch opens on a half dome, with the passage in its back wall.
    const h = { u: 0, w: 12.4, y0: 0, y1: 22.4, line: arch(12.4, 5, n(28, 10)), spandrel: WHITE }, deep = 6;
    m.face(RED, g, -w, w, 0, cap, 0, [h]);
    // The niche keeps its slanting sides and its half dome, and its back wall has an opening.
    const foot = h.y1 - 5, flat = 0.6, r = 6.2, q = [[-r, 0], [-r * flat, -deep], [r * flat, -deep], [r, 0]];
    for (const i of [0, 2]) { const [a, b] = [q[i], q[i + 1]]; s.quad(RUST, g.at(a[0], 0, a[1]), g.at(b[0], 0, b[1]), g.at(b[0], foot, b[1]), g.at(a[0], foot, a[1])); }
    const inner = { ...g, at: (u, y, e = 0) => g.at(u, y, e - deep) };
    m.face(RUST, inner, -r * flat, r * flat, 0, foot, 0, [hall]); m.hood(WHITE, inner, hall, 0.22, 0, 0.1); m.border(WHITE, inner, -3.3, 3.3, 0, high + 0.9, 0.16, 0, 0.08, false); m.fill(SHADOW, inner, { u: 0, w: 3.4, y0: high + 1.8, y1: foot - 0.5, line: arch(3.4, 1.4, 10) }, 0.05); m.hood(WHITE, inner, { u: 0, w: 3.4, y1: foot - 0.5, line: arch(3.4, 1.4, 10) }, 0.16, 0, 0.1);
    vault(m, g, h, q, foot);
    // Half of the passage, up to the middle of the building.
    m.reveal(PALE, f, hall, d - deep, -Y, true);
    m.hood(WHITE, g, h, 0.3, 0, 0.1);
    if (fine) vines(m, g, h, h.w / 2 + 0.3, h.y1 + 0.5, 7, RED);
    // White marble with writing stands around the arch. It is a plain band here, because no letters are invented.
    const t = h.y1 + 2.5; for (const o of [-1, 1]) m.pane(WHITE, g, min(o * 7, o * 8.3), max(o * 7, o * 8.3), 0.8, t, 0.04); m.pane(WHITE, g, -7, 7, t - 1.3, t, 0.04);
    for (const o of [-1, 1]) m.pane(WRITING, g, min(o * 7.25, o * 8.05), max(o * 7.25, o * 8.05), 1, t - 0.25, 0.07); m.pane(WRITING, g, -7.25, 7.25, t - 1.05, t - 0.25, 0.07);
    m.border(WHITE, g, -w, w, 0, cap, 0.22, 0, 0.08, false);
    if (fine) { m.leaves(WHITE, g, -w + 0.4, w - 0.4, cap - 2.1, cap - 1.1, 0.86, 0, 0.04); m.row(RUST, g, -w, w, 0.95, 0.24, cap - 0.95, cap - 0.3, 0, 0.75); }
    // A sloping stone eave under the row of kiosks.
    m.mould(RUST, g, -w - 0.3, w + 0.3, [[0, cap - 0.4], [1.1, cap - 0.62], [1.1, cap - 0.5], [0, cap]]);
    const step = (2 * w - 0.9) / 11;
    for (let i = 0; i < 11; i++) { const [x, , z] = g.at((i - 5) * step, 0, -0.85); m.at({ x, y: -z, z: cap }, () => m.kiosk({ r: 0.66, post: 1.75, high: 3.4, sides: 4, open: true, wall: RED, white: MARBLE, trim: MARBLE, gold: SHADE, tip: 0.9, facets: n(14, 7), eave: 0.26, dome: 0.72, lotus: false, band: 0.1 })); }
    for (const e of [-1, 1]) { const [x, , z] = g.at(e * w, 0, 0); m.guldasta(WHITE, x, -z, cap, 4.1, 0.38, n(8, 5)); }
  }
  m.lid(RUST, plan, top - 0.9);
  for (const x of [-1, 1]) for (const y of [-1, 1]) m.at({ x: x * X, y: y * (Y + 0.1) }, () => { cornerTower(m, 2.3, 0, 23, [0, 7.4, 15, 23]); m.at({ z: 23 }, () => m.kiosk({ r: 1.95, post: 3.2, high: 5.6, wall: RED, white: MARBLE, trim: RUST, gold: SHADE, tip: 1.4, facets: n(22, 10), eave: 0.75, dome: 1.9 })); });
  return m;
}
/** A half dome over a niche whose walls are drawn apart. */
function vault(m, f, { line }, plan, foot) {
  const half = line.slice(0, (line.length + 1) / 2), r = -half[0][0], ring = (p) => { const q = -p[0] / r; return plan.map(([a, b]) => f.at(a * q, foot + p[1], b * q)); };
  for (let j = 0; j + 1 < half.length; j++) { const a = ring(half[j]), b = ring(half[j + 1]); for (let i = 0; i < 3; i++) m.s.quad(i === 1 ? PALE : RED, a[i], a[i + 1], b[i + 1], b[i]); }
  if (m.fine) for (let j = 2; j < half.length - 1; j += 2) { const a = ring(half[j]); for (let i = 0; i < 3; i++) m.s.bar(WHITE, a[i], a[i + 1], 0.09); }
}
const TERRACE = { x: 150, south: -58.4, north: 53.5, deep: 8.7, step: 1.2 }, WATER = "metal #4f6f74";

/** The red sandstone terrace on the river, counted from its own floor, with a tower on each corner. */
function terrace(fine) {
  const m = mughal(fine), { s, n } = m, { x: X, south: S, north: N, deep: D } = TERRACE, plan = box(-X, X, S, N), [south, east, north, west] = sides(plan);
  s.skin(RED, [lift(plan, -D - 1.5), lift(plan, -0.02)], { cap: false });
  // The paving leaves out the platform and the two halls, which stand on floors of their own.
  const z = 0.07, wide = 46.5;
  for (const [a, b, c, d] of [[-X, -wide, S, N], [wide, X, S, N], [-wide, wide, S, -wide], [-wide, wide, wide, N]]) m.lid(FLOOR, box(a, b, c, d), z);
  if (fine) for (let x = -X + 4; x < X - 3; x += 4) for (let y = S + 4; y < N - 3; y += 4) { if ((abs(x) < 54.5 && abs(y) < 54.5) || (abs(x) > 108 && abs(y) < 31)) continue; s.quad(PALE2, ...[[1.1, 0], [0, 1.1], [-1.1, 0], [0, -1.1]].map(([a, b]) => [x + a, z + 0.03, -(y + b)])); }
  for (const f of [north, east, west]) {
    const h = f.long / 2 - (f === north ? 7 : 7), low = -D, bays = round((2 * h) / n(5.2, 10.4)), step = (2 * h) / bays;
    m.mould(RUST, f, -f.long / 2, f.long / 2, [[0, low + 1.2], [0.3, low + 1.05], [0.3, low - 1.4]]); m.mould(WHITE, f, -h, h, [[0, -0.5], [0.24, -0.3], [0.24, -0.1], [0, 0]]);
    if (f === north) for (let i = 0; i < bays; i++) { const u = -h + step * (i + 0.5), w = step * 0.62; m.border(WHITE, f, u - w * 0.7, u + w * 0.7, low + 1.8, -1.2, 0.13, 0, 0.06); m.fill(PALE, f, { u, w, y0: low + 2.2, y1: -1.8, line: arch(w, w * 0.41, n(12, 6)) }, 0.04); if (fine) m.hood(WHITE, f, { u, w, y1: -1.8, line: arch(w, w * 0.41, 12) }, 0.1, 0, 0.07); }
    // A low pierced parapet.
    m.block(RED, f, -h, h, 0, 0.95, -0.3, 0); if (fine) m.leaves(PALE, f, -h, h, 0.12, 0.85, 0.9, 0, 0.04);
  }
  m.mould(RUST, south, -X, X, [[0, -0.25], [0.2, -0.15], [0.2, 0], [0, 0.07]]);
  // Steps from the garden up to the terrace.
  for (const x of [0, -65, 65]) for (let i = 0; i < 6; i++) s.box(FLOOR, x, -(S - 0.2 - 0.35 * i), x ? 8 : 24, 0.4, -1.5, -0.2 * i);
  // The two pools beside the tomb.
  for (const x of [-78.3, 78.3]) pool(m, x, 0.5, 4.4, 5.3, z);
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) m.at({ x: x * 146, y: y > 0 ? N - 6 : S + 6 }, () => {
    const p = ngon(7.1), low = -D - 1.5, up = [0, 5.4, 10.6];
    s.skin(RED, [lift(p, low), lift(p, up[2])]); if (y > 0) m.ledge(RUST, p, [[0.35, low], [0.35, -D + 1], [0.02, -D + 1.3]]);
    for (const [i, h] of [...up, 0].slice(0, 3).entries()) { m.ledge(i === 2 ? WHITE : RUST, p, [[0.02, h - 0.5], [0.5, h - 0.2], [0.5, h], [-0.2, h + 0.03]]); if (i < 2) for (const f of sides(p)) { const o = { u: 0, w: 2.9, y0: h + 0.35, y1: up[i + 1] - 1.1, line: arch(2.9, 1.2, n(12, 6)) }; m.fill(SHADOW, f, o, 0.03); m.hood(WHITE, f, o, 0.14, 0, 0.09); m.border(WHITE, f, -2.3, 2.3, h + 0.2, up[i + 1] - 0.7, 0.11, 0, 0.05); } }
    for (const f of sides(grow(p, 0.05))) m.block(RED, f, -f.long / 2, f.long / 2, up[2], up[2] + 0.8, -0.25, 0);
    m.at({ z: up[2] }, () => m.kiosk({ r: 3.3, post: 4.1, high: 8.6, wall: RED, white: MARBLE, trim: RUST, gold: SHADE, tip: 1.8, facets: n(28, 12), eave: 1.1, dome: 3.1 }));
  });
  return m;
}
/** Water in a stone rim. */
function pool(m, x, y, a, b, z, high = 0.18) { const o = box(x - a, x + a, y - b, y + b), i = grow(o, -0.45); m.s.skin(WHITE, [lift(o, z - 0.05), lift(o, z + high), lift(i, z + high), lift(i, z + high - 0.12)], { cap: false }); m.lid(WATER, i, z + high - 0.1); }

const CYPRESS = ["paint #3f5230", "paint #37492b"], LAWN = "stone #67833f", STRIP = "stone #a9674f", STRIP2 = "stone #b8866f", PATH = "stone #b48f7e", WET = "stone #3d4a49", SPOUT = "stone #7b7a72";
/** A cypress clipped to a slim column with a round top. Sizes and places vary a little, as in the photo. */
function cypress(m, x, y, high, r, seed) {
  const k = m.n(9, 5), wave = (i, j) => (m.fine ? 1 + 0.07 * sin(i * 2.4 + j * 5.1 + seed) : 1), rings = [[0.62, 0.22], [0.9, 0.55], [1, 1.2], [0.95, high * 0.6], [0.88, high * 0.88], [0.7, high * 0.965], [0.2, high]].filter((_, j) => m.fine || j % 2 === 0);
  if (m.fine) m.round("paint #5d4a38", [[0.08, 0], [0.07, 0.3]], 5, [x, y]);
  m.s.skin(CYPRESS[seed % 2], rings.map(([q, h], j) => Array.from({ length: k }, (_, i) => { const a = (i / k) * 2 * PI + seed; return [x + q * r * wave(i, j) * cos(a), h, -(y + q * r * wave(i, j) * sin(a))]; })), { cap: true });
}
/** A round clipped bush. */
function bush(m, x, y, r, high, name = CYPRESS[0]) { m.round(name, [[r * 0.72, 0], [r, high * 0.38], [r * 0.88, high * 0.72], [r * 0.5, high * 0.94], [0.05, high]].filter((_, i) => m.fine || i % 2 === 0), m.n(10, 6), [x, y]); }
/** Both sides of the long pool from `y0` to `y1`, in meters from the pool's middle. */
function walks(m, y0, y1) {
  const { s, fine, n } = m;
  for (const e of [-1, 1]) {
    const b = (p, q, a = y0, c = y1) => box(min(e * p, e * q), max(e * p, e * q), a, c);
    m.lid(STRIP, b(3.2, 4.75), 0.1); m.lid(LAWN, b(4.75, 10.4), 0.07); m.lid(PATH, b(10.4, 17.4), 0.09);
    if (!fine) continue;
    // Slabs of two tones in the strip, and slim stone lines that cross the lawn like the edges of stars.
    for (let y = y0, i = 0; y + 1.1 < y1; y += 1.1, i++) m.lid(i % 2 ? STRIP2 : PATH, b(i % 3 ? 3.3 : 4, i % 3 ? 3.95 : 4.65, y + 0.06, y + 1.04), 0.115);
    for (let y = y0 + 2.7; y + 2.6 < y1; y += 5.4) for (const [p, q, a, c] of [[4.75, 6.3, 0, 0.9], [6.3, 7.6, 0.9, 0], [7.6, 8.9, 0, 0.9], [8.9, 10.4, 0.9, 0], [6.3, 7.6, 0.9, 2.2], [7.6, 8.9, 2.2, 0.9]]) { const w = 0.16, A = [e * p, 0.1, -(y + a)], B = [e * q, 0.1, -(y + c)], up = (v, d) => [v[0], v[1], v[2] - d]; const z = [up(A, -w), up(B, -w), up(B, w), up(A, w)]; s.quad(STRIP2, ...(e > 0 ? z : z.reverse())); }
  }
  for (const e of [-1, 1]) {
    for (let y = y0 + 3.2, i = 0; y < y1 - 1; y += 5.4, i++) { const v = (i * 7 + (e > 0 ? 3 : 0)) % 5; cypress(m, e * 7.75, y, 3.1 + v * 0.09, 0.33 + v * 0.04, i + (e > 0 ? 20 : 0)); }
    for (let y = y0 + 8, i = 0; y < y1 - 3; y += 12, i++) bush(m, e * 18.9, y, 1.02, 1.75, CYPRESS[i % 2]);
  }
}

/** What stands in the garden, counted from the level of its lawns and from the crossing of its axes: the raised tank, the edges of the channels, the walls, the pavilions and the gates. */
const GARDEN = { tank: -207.7, wall: 150, gate: -371.9, court: -507 };
function garden(fine) {
  const m = mughal(fine), { s, n } = m, C = GARDEN.tank;
  m.at({ y: 0 }, () => {
    const steps = [[17.6, 0.3], [12.4, 0.62], [12, 0.94], [11.6, 1.26]];
    let z = -0.3; for (const [r, h] of steps) { const p = box(-r, r, -r, r); s.skin(r > 15 ? RED : MARBLE, [lift(p, z), lift(p, h)], { cap: false }); m.lid(r > 15 ? FLOOR : MARBLE, p, h); z = h - 0.05; }
    pool(m, 0, 0, 6.3, 6.3, 1.26, 0.3);
    for (const [x, y] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { m.round(MARBLE, [[0.28, 1.3], [0.2, 1.6], [0.12, 1.8], [0.22, 1.95], [0.05, 2.1]], n(10, 6), [x * 4.4, y * 4.4]); }
    for (const f of sides(box(-11.6, 11.6, -11.6, 11.6))) for (const e of [-1, 1]) m.block(MARBLE, f, min(e * 2.2, e * 11.6), max(e * 2.2, e * 11.6), 1.26, 1.7, -0.25, 0);
    // Along the long pool, from the photo: a paved strip, a lawn with one row of clipped cypresses, and a wide path with round bushes beyond it. The south half is drawn the same, without a photo.
    for (const [a, b] of [[C * -1 - 187.6, C * -1 - 67.5], [C * -1 - 335.7, C * -1 - 226]]) walks(m, a, b);
    for (const e of [-1, 1]) for (const [x, w] of [[32, 5.4], [40.6, 7.6]]) for (let i = 0; i < n(3, 1); i++) bush(m, e * (x + (i - n(1, 0)) * w * 0.3), C * -1 - 61.4, w * n(0.24, 0.45), 2.2);
    // The paving around the raised tank. It covers the edge of the pond that the map has under it.
    for (const [x0, x1, y0, y1] of [[-20.1, 20.1, 17.6, 20.1], [-20.1, 20.1, -20.1, -17.6], [-20.1, -17.6, -17.6, 17.6], [17.6, 20.1, -17.6, 17.6]]) m.lid(PATH, box(x0, x1, y0, y1), 0.08);
    // The four channels: a marble rim, and water of their own, because the map's paint is too coarse for a pool under 6 m wide and fades into sand at its edges.
    const channel = (x0, x1, y0, y1) => { const p = box(x0, x1, y0, y1), i = grow(p, 0.4); s.skin(WHITE, [lift(i, -0.2), lift(i, 0.2), lift(p, 0.2), lift(p, -0.1)], { cap: false }); m.lid(WET, p, 0.08); if (fine) m.lid(WATER, grow(p, -0.14), 0.095); else m.lid(WATER, p, 0.09); };
    channel(-2.85, 2.85, C * -1 - 185.3, C * -1 - 70.4); channel(-2.85, 2.85, C * -1 - 335.7, C * -1 - 228);
    // The paved strips meet at both ends of each long pool.
    for (const [y0, y1] of [[19.8, 22.4], [137.3, 140.2], [-22.6, -19.8], [-130.4, -128]]) m.lid(STRIP, box(-3.45, 3.45, y0, y1), 0.075);
    channel(-127.8, -20.5, -3, 3); channel(20.8, 128.2, -3, 3);
    // Fountain heads down the middle of the two long ones: small gray stone bulbs on a stem, about 6 m apart in the photo. From far away they would look like a dashed line, so they are left out there.
    if (fine) for (const [a, b] of [[25, 134], [-125, -23]]) for (let y = a; y < b; y += 6) m.round(SPOUT, [[0.07, 0], [0.05, 0.1], [0.1, 0.17], [0.125, 0.25], [0.09, 0.34], [0.035, 0.42], [0.05, 0.47], [0.01, 0.52]], 8, [0, y]);
  });
  // The wall around the garden and the forecourt.
  const W = GARDEN.wall, top = 6.6, run = (x0, y0, x1, y1) => { const p = x0 === x1 ? box(x0 - 0.7, x0 + 0.7, y0, y1) : box(x0, x1, y0 - 0.7, y0 + 0.7); s.skin(RED, [lift(p, -2), lift(p, top - 0.5)]); m.ledge(RUST, p, [[0.02, top - 1.3], [0.18, top - 1.15], [0.18, top - 0.95], [0.02, top - 0.9]]); for (const f of sides(p)) if (f.long > 5) { if (fine) m.leaves(PALE, f, -f.long / 2, f.long / 2, top - 0.6, top + 0.1, 1.3, -0.3, 0.3); const c = round(f.long / n(6, 12)), t = f.long / c; for (let i = 0; i < c; i++) m.fill(PALE, f, { u: -f.long / 2 + t * (i + 0.5), w: t * 0.62, y0: 0.6, y1: top - 1.9, line: arch(t * 0.62, t * 0.25, n(10, 4)) }, 0.03); } };
  const Y = (y) => y - C;
  run(-W, Y(-364), -W, Y(-62)); run(W, Y(-364), W, Y(-62)); run(-W, Y(GARDEN.gate), -21, Y(GARDEN.gate)); run(21, Y(GARDEN.gate), W, Y(GARDEN.gate));
  // Two pavilions of two floors in the middle of the side walls, each with a kiosk on its roof.
  for (const e of [-1, 1]) m.at({ x: e * (W - 1), turn: e * 90 }, () => {
    // The front looks toward the garden.
    const X = 11.2, D = 6.7, p = box(-X, X, -D, D), h = 1, f1 = 6.2, f2 = 11;
    s.skin(RUST, [lift(grow(p, 1.4), -2), lift(grow(p, 1.4), h)]);
    for (const [i, f] of sides(p).entries()) {
      const arches = i % 2 ? [-3.3, 3.3] : [-7.6, -3.1, 0, 3.1, 7.6], half = f.long / 2;
      sandstone(m, f, -half, half, h, f1, 0, arches.map((u) => ({ u, w: 2.5, y0: h, y1: f1 - 1, deep: 1.6, rise: 1.03, frame: 0.18 }))); sandstone(m, f, -half, half, f1, f2, 0, arches.map((u) => ({ u, w: 2.3, y0: f1 + 0.3, y1: f2 - 1, deep: 1.4, rise: 0.95, frame: 0.18 })));
      m.mould(RUST, f, -half - 0.6, half + 0.6, [[0, f1 - 0.45], [1.1, f1 - 0.8], [1.1, f1 - 0.66], [0, f1 - 0.1]]); m.mould(RUST, f, -half - 0.6, half + 0.6, [[0, f2 - 0.45], [1.1, f2 - 0.8], [1.1, f2 - 0.66], [0, f2]]);
      m.block(RED, f, -half, half, f2, f2 + 0.7, -0.3, 0);
    }
    m.lid(RUST, p, f2);
    m.at({ z: f2 }, () => m.kiosk({ r: 3, post: 3.4, high: 7, wall: RED, white: MARBLE, trim: RUST, gold: SHADE, tip: 1.5, facets: n(24, 10), eave: 1, dome: 2.8 }));
  });
  // Towers at the south corners of the garden.
  for (const e of [-1, 1]) m.at({ x: e * (W - 2), y: Y(-363) }, () => { cornerTower(m, 7, -2, 8.6, [0.2, 8.6]); m.at({ z: 8.6 }, () => m.kiosk({ r: 3.2, post: 3.6, high: 7.6, wall: RED, white: MARBLE, trim: RUST, gold: SHADE, tip: 1.6, facets: n(24, 10), eave: 1, dome: 3 })); });
  // The gates of the forecourt: one on the east, one on the west, and one on the south.
  for (const [x, y, turn, w, d] of [[142.6, -443.6, 90, 14.6, 8.2], [-152.9, -442.1, 90, 17.7, 8], [-1.3, -507.8, 0, 15.7, 10.3]]) m.at({ x, y: Y(y), turn }, () => {
    const p = box(-w / 2, w / 2, -d / 2, d / 2), h = 11.5, o = { u: 0, w: 4.6, y0: 0, y1: 7.4, line: arch(4.6, 1.9, n(14, 6)), spandrel: WHITE };
    for (const [i, f] of sides(p).entries()) { const half = f.long / 2; if (i % 2) { sandstone(m, f, -half, half, 0, h, 0, []); m.pane(RUST, f, -half, half, -1.5, 0, 0); } else { m.face(RED, f, -half, half, 0, h, 0, [o]); m.reveal(PALE, f, o, 0, -d / 2); m.hood(WHITE, f, o, 0.2, 0, 0.1); m.border(WHITE, f, -3.4, 3.4, 0, 8.6, 0.2, 0, 0.08, false); for (const e of [-1, 1]) for (const [a, b] of [[0.8, 4.6], [5.4, 9.4]]) { const q = { u: e * (half + 3.4) / 2, w: 1.7, y0: a, y1: b, line: arch(1.7, 0.7, n(10, 6)) }; m.fill(SHADOW, f, q, 0.03); m.hood(WHITE, f, q, 0.12, 0, 0.07); } } m.mould(RUST, f, -half - 0.4, half + 0.4, [[0, h - 1.5], [0.8, h - 1.7], [0.8, h - 1.56], [0, h - 1.2]]); m.leaves(WHITE, f, -half, half, h - 1, h - 0.1, 0.8, 0, 0.04); }
    m.lid(RUST, p, h);
    for (const a of [-1, 1]) m.at({ x: a * (w / 2 - 1.1), z: h }, () => m.kiosk({ r: 0.9, post: 1.9, high: 3.5, sides: 4, wall: RED, white: MARBLE, trim: RUST, gold: SHADE, tip: 0.8, facets: n(14, 8), eave: 0.4, dome: 0.95 }));
  });
  return m;
}

/** Takes away trees that the satellite's green put on the paving, the water, the buildings, or where the cypresses stand along the long pool. */
function clear(folder, place, about, ax, ay) {
  const { x: X, south: S, north: E } = TERRACE;
  const woods = join(folder, "trees.bin"); let less = 0;
  if (existsSync(woods)) {
    const b = readFileSync(woods), trees = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), left = [];
    for (let i = 0; i < trees.length; i += 3) { const x = trees[i] / 2 - ax, y = trees[i + 1] / 2 - ay, stone = (abs(x) < X + 3 && y > S - 3 && y < E + 3) || (abs(x) < 21 && y > -392 && y < S) || (abs(x) < 22 && y > -391 && y < -353) || (abs(x) < 19 && abs(y - GARDEN.tank) < 19) || (abs(y - GARDEN.tank) < 5 && abs(x) < X + 3) || (abs(abs(x) - X) < 4 && y < S && y > -372); if (!stone) left.push(trees[i], trees[i + 1], trees[i + 2]); }
    less = (trees.length - left.length) / 3;
    if (less) { writeFileSync(woods, Buffer.from(Int16Array.from(left).buffer)); for (const k of ["trees", "canopy"]) if (place.counts?.[k]) place.counts[k] -= less; writeFileSync(about, `${JSON.stringify(place, null, 2)}\n`); }
  }
  if (less) console.log(`${less} trees taken off the paving.`);
  return less;
}
/** The satellite ground has a mound of 8 m under the tomb, because it saw the tomb itself. This makes the garden and the terrace level, 1.2 m apart as published, with the river bank at the foot of the wall. */
const LEVEL = { garden: 13.8, terrace: 15 };
function level(folder) {
  const file = join(folder, "scene.json"), scene = JSON.parse(readFileSync(file, "utf8")), about = join(folder, "place.json"), place = JSON.parse(readFileSync(about, "utf8")), N = 16, { hills } = scene;
  if (hills.fine && hills.fine.across !== N) throw new Error(`This map already has finer ground in another size (${hills.fine.across}).`);
  const { half, across } = hills, cell = (2 * half) / (across - 1), [ax, ay] = project(place.center).to({ lat: AXIS[0], lon: AXIS[1] }).map((v) => v / 2), up = [];
  hills.steps.reduce((t, v, i) => { up[i] = (t + v) / 10; return t + v; }, 0);
  const was = [...up], had = finerOf(hills, was);
  const { x: X, south: S, north: E, deep: D } = TERRACE, END = -516, ease = (t) => { const v = max(0, min(1, t)); return v * v * (3 - 2 * v); };
  const before = (x, y) => { const c = max(0, min(across - 1.001, (x + ax + half) / cell)), r = max(0, min(across - 1.001, (half - y - ay) / cell)), i = c | 0, j = r | 0, u = c - i, v = r - j, k = j * across + i, own = had.get(k); if (own) return own[min(N, round(v * N)) * (N + 1) + min(N, round(u * N))]; const [a, b, d, e] = [was[k], was[k + 1], was[k + across], was[k + across + 1]]; return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); };
  if (abs(before(0, 0) - LEVEL.terrace) < 0.05 && abs(before(0, -200) - LEVEL.garden) < 0.05) { console.log("The ground is level already."); clear(folder, place, about, ax, ay); return; }
  const want = (x, y) => {
    // The ground ends 1.5 m inside the terrace's walls, so it can't show in front of them.
    if (abs(x) <= X - 1.5 && y >= S + 0.5 && y <= E - 1.5) return LEVEL.terrace;
    const far = max(abs(x) - X, END - y, 0), old = before(x, y), foot = LEVEL.terrace - D;
    const bank = min(old, foot - max(0, y - E) * 0.075), near = y >= E - 1.5 ? bank : y > S ? (abs(x) < X ? bank : LEVEL.garden + (foot - LEVEL.garden) * ease((y - S) / (E - S))) : LEVEL.garden;
    return near + (old - near) * ease(far / 45);
  };
  const at = (c, r) => want(c * cell - half - ax, half - r * cell - ay), c0 = Math.floor((ax - 210 + half) / cell), c1 = Math.ceil((ax + 210 + half) / cell), r0 = Math.floor((half - ay - 130) / cell), r1 = Math.ceil((half - ay + 580) / cell);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) up[r * across + c] = round(at(c, r) * 10) / 10;
  const finer = new Map([...had].filter(([k]) => { const c = k % across, r = Math.floor(k / across); return c < c0 || c >= c1 || r < r0 || r >= r1; }));
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
    const k = r * across + c, [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]], own = []; let off = 0;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, h = at(c + u, r + v), flat = u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); own.push(h); off = max(off, abs(h - flat)); }
    if (off > 0.35) finer.set(k, own);
  }
  const steps = [], squares = [], fine = []; let sum = 0, square = 0, last = 0;
  for (const v of up) { const h = round(v * 10); steps.push(h - sum); sum = h; }
  for (const [k, own] of [...finer].sort((a, b) => a[0] - b[0])) { squares.push(k - square); square = k; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = round(own[j * (N + 1) + i] * 10); fine.push(h - last); last = h; } }
  scene.hills = { ...hills, steps, ...(squares.length && { fine: { across: N, squares, steps: fine } }) };
  const less = clear(folder, place, about, ax, ay);
  writeFileSync(file, JSON.stringify(scene));
  console.log(`Level ground under the Taj Mahal: ${finer.size} finer squares, ${less} trees taken off the paving.`);
}

const SIZES = "https://en.wikipedia.org/wiki/Origins_and_architecture_of_the_Taj_Mahal", ARCHNET = "https://next.archnet.org/sites/1559";
const MODELS = {
  "taj-mahal": { make: tomb, name: "Taj Mahal", building: "w375257537", at: spot(0, 0), notes: `Published: width 56.9 m, 67.97 m from platform to tip, minarets 43.02 m (${SIZES}), dome curve (https://core.ac.uk/download/484057011.pdf). All else follows a photo from the south: the dome is 28.9 m wide there, not the 33.6 m published with its curve. The other sides copy that one. The lean of 0.6 degrees is estimated, flowers are simplified, and writing is a plain band. Stands 10.3 m east of its outline, in line with the map's channels, as satellite pictures show it.` },
  "taj-mahal-mosque": { make: hall, turn: 90, name: "Taj Mahal Mosque", building: "w376367510", at: spot(-139.1, -0.7), replaces: ["w915319748", "w915319749", "w915319750", "w915319751"], notes: `Published: 56.6 by 23.38 m and 20.3 m high, read here as the top of the central arch (${SIZES}), and three domes on red and white drums (${ARCHNET}). Dome widths follow OpenStreetMap. The heights of the domes and towers, and the colors are estimated without a photo, and the arches take the shape of the tomb's. Stands 10 m east of its outline, in line with the garden.` },
  "taj-mahal-jawab": { make: hall, turn: -90, name: "Jawab", building: "w376367511", at: spot(139.1, -0.7), replaces: ["w915319752", "w915319753", "w915319757", "w915319758"], notes: `The mosque's twin, so the same drawing turned around. Published: 56.6 by 23.38 m and 20.3 m high, read here as the top of the central arch (${SIZES}). Dome widths follow OpenStreetMap. The heights of the domes and towers, and the colors are estimated without a photo, and the arches take the shape of the tomb's. Stands 9 m east of its outline, in line with the garden.` },
  "taj-mahal-great-gate": { make: gate, name: "Darwaza-i-Rauza", building: "w59156688", at: spot(0, GARDEN.gate), gates: [{ width: 4.4, height: 7, ends: [spot(0, GARDEN.gate - 16.4), spot(0, GARDEN.gate + 16.4)] }], notes: `Published: 33 m with its kiosks, central arch 19 m wide, towers 30 m, and eleven marble kiosks (${ARCHNET}). Other sources give 23.07 m, probably without the kiosks and upper arch. Width and depth follow OpenStreetMap. The niches, bands and colors are estimated without a photo, the arches take the shape of the tomb's, and the band of writing is left plain.` },
  "taj-mahal-terrace": { make: terrace, name: "Taj Mahal river terrace", building: "w435831218", replaces: ["w435831219", "w435831220", "w435831221"], at: spot(0, 0), open: true, hollow: true, notes: `Published: 300 by 111.89 m and 8.7 m high (${SIZES}), with four towers of three visible floors (${ARCHNET}). The places of the towers and pools follow OpenStreetMap. The heights of the towers, the arches, the paving and the colors are estimated without a photo.` },
  "taj-mahal-garden": { make: garden, name: "Taj Mahal garden", building: "w346806298", replaces: ["w435831217", "w59267923", "w59267925", "w163713026", "w163713027", "w163713028"], at: spot(0, GARDEN.tank), open: true, hollow: true, notes: `Channels, tank, pavilions and gates stand where OpenStreetMap has them, with the walls even on both sides. Published: five fountains in the tank, and pavilions of two floors with a domed kiosk (${ARCHNET}). The paved strips, lawns, cypresses, round bushes and fountain heads along the north half of the long pool follow a photo, and the south half copies it. Other heights, arches and colors are estimated without a photo.` },
};
const [folder, only] = process.argv.slice(2), save = (id, how) => { const o = MODELS[id], d = o.make(how === "near"); if (o.turn) d.turn(o.turn); return d; };
if (process.env.GLB) {
  for (const id of Object.keys(MODELS)) for (const how of ["near", "far"]) { const d = save(id, how); writeFileSync(join(process.env.GLB, `${id}-${how}.glb`), d.save()); console.log(id, how, d.count(), "triangles"); }
} else if (!folder) throw new Error("Give the place's folder, such as places/in/agra.");
else if (only === "ground") level(folder);
else for (const [id, { make, turn, ...o }] of Object.entries(MODELS)) {
  if (only && only !== id) continue;
  const out = mkdtempSync(join(tmpdir(), "taj-")), file = join(out, "near.glb"), plain = join(out, "far.glb");
  try {
    writeFileSync(file, save(id, "near").save()); writeFileSync(plain, save(id, "far").save());
    await addLandmark(folder, file, { id, ...o, plain, by: "gdilla", source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", credit: "OpenStreetMap contributors" }, console.log);
  } finally { rmSync(out, { recursive: true }); }
}
