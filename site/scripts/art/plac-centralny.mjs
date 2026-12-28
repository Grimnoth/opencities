// Plac Centralny in Nowa Huta, Kraków, and Aleja Róż: the four blocks around the square with their arcades, and the two long blocks of the avenue with their gates and stepped towers.
// Built in 1952–1956. Architects: Janusz Ingarden and Tadeusz Ptaszycki, who led the design of the town. Plans and roofs follow GUGiK's open LoD2 model, kept in plac-centralny.json in meters on Poland's grid, less 574000 east and 245000 north, with heights above the sea.
// Floors, arches, windows, ledges, the gallery with columns, chimneys and colors were counted and measured by eye in open photos on Wikimedia Commons, against the height of the eaves. The sides on the courtyards are simplified.
//   node site/scripts/art/plac-centralny.mjs <square|avenue> out.glb
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { parts } from "./krakow-parts.mjs";
import { groundAt, roofs } from "./lod2.mjs";

const { min, max, round, hypot, PI, cos } = Math, [part = "square", file = "plac-centralny.glb"] = process.argv.slice(2), E0 = 574000, N0 = 245000;
const DATA = JSON.parse(readFileSync(new URL("plac-centralny.json", import.meta.url), "utf8")), KEYS = part === "square" ? ["A1", "B1", "C1", "D1"] : ["B2", "C2", "B3", "C3"], SPOT = part === "square" ? [245, 520] : [252, 715];
const [LON, LAT] = fromGrid(E0 + SPOT[0], N0 + SPOT[1]); if (file === "--at") { console.log(`${LAT.toFixed(6)}, ${LON.toFixed(6)}`); process.exit(); }
// Poland's grid is turned a little from true north, so every corner goes to east and north meters around the spot.
const place = ([x, y]) => { const [lon, lat] = fromGrid(E0 + x, N0 + y); return [(lon - LON) * 111320 * cos((LAT * PI) / 180), (lat - LAT) * 111320]; }, ZERO = groundAt("pl/krakow")(E0 + SPOT[0], N0 + SPOT[1]);
const g = parts(), { s, xyz } = g, LOW = -2.5;
const DARK = "plaster #80766a", STONE = "stone #a59c8a", PALE = "stone #b9b09c", ATTIC = "plaster #bdb39d", COURT = "plaster #a99f8c", ROOF = "metal #6d6c69", LEDGE = "stone #98907f", CHIMNEY = "plaster #aaa18e", GLASS = "glass #48545d", SASH = "paint #eceae4", BLACK = "paint #2b2927", DOOR = "wood #4d3a2d", IRON = "metal #4a4d4c", SHOP = "metal #3b3f40";

/** Panes behind a white cross. */
function sash(f, u, w, y0, y1, d, lights = 2) { g.pane(GLASS, f, u - w / 2, u + w / 2, y0, y1, d); const o = 0.09, e = d + 0.05; for (let i = 0; i <= lights; i++) { const c = u - w / 2 + ((w - o) * i) / lights + o / 2; g.pane(SASH, f, c - o / 2, c + o / 2, y0, y1, e); } for (const y of [y0, y1 - o]) g.pane(SASH, f, u - w / 2, u + w / 2, y, y + o, e); }
const win = (f, u, w, y0, y1, side = STONE, lights = 2) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.28, side, fill: (_, d) => sash(f, u, w, y0, y1, d, lights) });
/** A flat stone frame around a window, over a sill. */
const frame = (m, f, u, w, y0, y1, wide = 0.2, d = 0.07) => { for (const e of [-1, 1]) { const a = u + (e * w) / 2, b = a + e * wide; g.block(m, f, min(a, b), max(a, b), y0, y1, 0, d); } g.block(m, f, u - w / 2 - wide, u + w / 2 + wide, y1, y1 + wide, 0, d); g.block(m, f, u - w / 2 - wide - 0.08, u + w / 2 + wide + 0.08, y0 - 0.16, y0, 0, d + 0.1); };
const ledge = (m, f, a, b, y, tall, out) => { g.block(m, f, a, b, y - tall, y - tall * 0.45, 0, out * 0.55); g.block(m, f, a, b, y - tall * 0.45, y, 0, out); };
/** A short stone railing before a tall window. */
const rail = (f, u, w, y, d = 0.24) => { g.block(PALE, f, u - w / 2 - 0.15, u + w / 2 + 0.15, y + 0.82, y + 0.97, d - 0.2, d); const n = max(3, round(w / 0.3)); for (let i = 0; i < n; i++) { const c = u - w / 2 + (w * (i + 0.5)) / n; g.block(PALE, f, c - 0.075, c + 0.075, y, y + 0.82, d - 0.17, d - 0.04); } };
/** Spots for windows, evenly spread over a stretch. */
const spread = (a, b, step) => { const n = max(1, round((b - a) / step)); return Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n); };
const moved = (f, d) => ({ ...f, at: (u, y, e = 0) => f.at(u, y, e + d) });

/** The arches on the ground: shop windows, or an open arcade with a dark hall behind it. */
function arch(f, u, w, Z, open) {
  const y0 = Z + 0.3, y1 = Z + 5.1, r = w / 2, spring = y1 - r, n = 10;
  for (let i = 0; i < n; i++) { const a = (i / n) * PI, b = ((i + 1) / n) * PI, at = (t, k, d) => f.at(u + k * cos(t), spring + k * Math.sin(t), d); s.quad(PALE, at(a, r, 0.09), at(a, r + 0.34, 0.09), at(b, r + 0.34, 0.09), at(b, r, 0.09)); s.quad(PALE, at(a, r + 0.34, 0.09), at(a, r + 0.34, 0), at(b, r + 0.34, 0), at(b, r + 0.34, 0.09)); }
  for (const e of [-1, 1]) { const a = u + e * r, b = a + e * 0.34; g.block(PALE, f, min(a, b), max(a, b), y0, spring, 0, 0.09); g.block(PALE, f, min(a, b) - 0.05, max(a, b) + 0.05, spring - 0.12, spring + 0.12, 0, 0.16); }
  return { u0: u - r, u1: u + r, y0, y1, deep: open ? 3 : 0.55, arch: true, rise: r, side: STONE, fill: (_, d) => {
    if (open) { g.pane(LEDGE, f, u - r, u + r, y0, y1, d); g.pane(SHOP, f, u - 0.95, u + 0.95, y0, y0 + 3.1, d + 0.03); for (const e of [-0.46, 0.46]) g.pane(GLASS, f, u + e - 0.4, u + e + 0.4, y0 + 0.15, y0 + 2.95, d + 0.06); return; }
    g.face(SHOP, f, g.arched(u, w, y0, y1, r, 10), d); const rows = [y0 + 0.5, y0 + 2.55, spring]; for (let i = 0; i < 3; i++) { const a = u - r + 0.08 + ((w - 0.16) * i) / 3, b = a + (w - 0.16) / 3 - 0.07; for (let j = 0; j < 2; j++) g.pane(GLASS, f, a, b, rows[j], rows[j + 1] - 0.08, d + 0.03); } g.face(GLASS, f, g.arched(u, w - 0.3, spring + 0.04, y1 - 0.12, r - 0.16, 8), d + 0.03);
  } };
}

// Floors, in meters above the pavement: [sill, head]. The stone base ends at BELT, and the dark plaster at CORNICE. Above it comes a pale top floor.
const BELT = 6.3, CORNICE = 16.5, FLOORS = [[6.55, 9.35], [10.35, 12.2], [13.45, 15.3]], TOP = [17.55, 19.35];
/** The upper floors over the belt. The windows next to it are tall, with a railing below and a carved panel above. */
function floors(f, spots, Z, fine) {
  const holes = [];
  for (const u of spots) FLOORS.forEach(([a, b], i) => {
    const w = 1.45, tall = fine && i === 0, y0 = Z + (tall ? a : a + (i ? 0 : 0.75)), y1 = Z + b - (tall ? 0.5 : 0.1); holes.push(win(f, u, w, y0, y1)); frame(STONE, f, u, w, y0, y1, 0.19);
    if (tall) { g.block(PALE, f, u - w / 2 - 0.1, u + w / 2 + 0.1, y1 + 0.2, y1 + 0.62, 0, 0.1); ledge(STONE, f, u - w / 2 - 0.34, u + w / 2 + 0.34, y1 + 0.8, 0.18, 0.3); rail(f, u, w + 0.25, y0, 0.3); }
  });
  return holes;
}
/** The top floor: pale, with sunk panels between its windows, and chimneys along the edge of the roof. */
function attic(f, a, b, Z, H, step, d = 0) {
  const spots = spread(a, b, step), q = moved(f, d); g.wall(ATTIC, q, a, b, Z + CORNICE, H, 0, spots.map((u) => win(q, u, 1.4, Z + TOP[0], Z + TOP[1], ATTIC)));
  spots.slice(1).forEach((u, i) => { const c = (u + spots[i]) / 2, w = max(0.4, (step - 2.3) / 2); for (const e of [-1, 1]) { const v = c + e * (w / 2 + 0.09); g.block(PALE, q, v - w / 2, v + w / 2, Z + TOP[0], Z + TOP[1], 0, 0.07); } });
  ledge(LEDGE, q, a, b, H + 0.1, 0.4, 0.45);
  for (const u of spread(a, b, 6.6)) { g.block(CHIMNEY, q, u - 1.05, u + 1.05, H, H + 1.05, -0.95, -0.2); g.block(LEDGE, q, u - 1.15, u + 1.15, H + 1.05, H + 1.17, -1.03, -0.12); }
}
const cornice = (f, a, b, Z) => { ledge(LEDGE, f, a, b, Z + CORNICE, 0.55, 0.85); };
const belt = (f, a, b, Z) => { ledge(PALE, f, a, b, Z + BELT + 0.2, 0.5, 0.42); g.block(PALE, f, a, b, Z + BELT - 0.75, Z + BELT - 0.55, 0, 0.12); };

/** A front on the square: a shop under every arch. `gallery` has two floors of balconies behind columns in its middle. */
function front(f, a, b, Z, H, gallery) {
  const n = 4.3, spots = spread(a, b, n), mid = (a + b) / 2, half = 6.1, in6 = (u) => gallery && Math.abs(u - mid) < half + 0.8, shops = spots.filter((u) => !in6(u)), holes = shops.map((u) => arch(f, u, 2.7, Z, false));
  if (gallery) for (const e of [-1, 0, 1]) { const u = mid + e * 4.1; holes.push({ u0: u - 0.95, u1: u + 0.95, y0: Z + 0.2, y1: Z + 3.5, deep: 0.45, side: STONE, fill: (_, d) => { g.pane(e ? SHOP : DOOR, f, u - 0.95, u + 0.95, Z + 0.2, Z + 3.5, d); for (const k of [-0.45, 0.45]) g.pane(GLASS, f, u + k - 0.38, u + k + 0.38, Z + 0.6, Z + 3.3, d + 0.04); } }); frame(PALE, f, u, 1.9, Z + 0.2, Z + 3.5, 0.3, 0.12); g.block(PALE, f, u - 1.1, u + 1.1, Z + 4, Z + 4.9, 0, 0.1); ledge(PALE, f, u - 1.4, u + 1.4, Z + 5.1, 0.2, 0.3); }
  g.wall(STONE, f, a, b, LOW, Z + BELT, 0, holes); for (const [i, u] of shops.entries()) if (i && u - shops[i - 1] < n * 1.3) { const c = (u + shops[i - 1]) / 2; g.block(STONE, f, c - 0.32, c + 0.32, Z, Z + BELT - 0.75, 0, 0.16); } belt(f, a, b, Z);
  const up = floors(f, shops, Z, true);
  if (gallery) {
    const L = mid - half, R = mid + half, D = 2.2, y0 = Z + BELT + 0.2, y1 = Z + CORNICE - 0.6;
    up.push({ u0: L, u1: R, y0, y1, deep: D, side: STONE, fill: (_, d) => { const b2 = moved(f, d), q = spread(L, R, 4.1); g.wall(STONE, b2, L, R, y0, y1, 0, q.flatMap((u) => FLOORS.map(([p, r], i) => win(b2, u, 1.5, Z + p + (i ? -0.55 : 0.1), Z + r)))); } });
    const slab = Z + 9.75; g.block(PALE, f, L, R, slab - 0.35, slab, -D, 0.05);
    for (const [i, c] of [L + 0.3, L + half * 0.68, R - half * 0.68, R - 0.3].entries()) { const flat = i === 0 || i === 3; for (const [lo, hi] of [[y0, slab - 0.35], [slab, y1]]) { if (flat) g.block(PALE, f, c - 0.3, c + 0.3, lo, hi, -0.5, 0.12); else { const p = f.at(c, 0, -0.35); g.turned(PALE, p[0], -p[2], [[0.42, lo], [0.42, lo + 0.25], [0.3, lo + 0.32], [0.27, hi - 0.35], [0.4, hi - 0.25], [0.42, hi]], 12); } } }
    for (const y of [y0, slab]) for (const [p, r] of [[L + 0.6, L + half * 0.68 - 0.35], [L + half * 0.68 + 0.35, R - half * 0.68 - 0.35], [R - half * 0.68 + 0.35, R - 0.6]]) rail(f, (p + r) / 2, r - p, y, -0.15);
  }
  g.wall(DARK, f, a, b, Z + BELT, Z + CORNICE, 0, up); cornice(f, a, b, Z); attic(f, a, b, Z, H, n);
}
/** A corner pavilion that steps forward, on an open arcade. It has no top floor, so the one behind it opens on a terrace. */
function pavilion(f, a, b, Z, H) {
  const D = 1.5, q = moved(f, D), spots = spread(a + 0.7, b - 0.7, 4), holes = spots.map((u) => arch(q, u, 2.75, Z, true));
  g.wall(STONE, q, a, b, LOW, Z + BELT, 0, holes); for (const u of [a + 0.35, ...spots.slice(1).map((u, i) => (u + spots[i]) / 2), b - 0.35]) g.block(STONE, q, u - 0.33, u + 0.33, Z, Z + BELT - 0.75, 0, 0.18); belt(q, a, b, Z);
  g.wall(DARK, q, a, b, Z + BELT, Z + CORNICE, 0, floors(q, spots, Z, true)); cornice(q, a - 0.3, b + 0.3, Z);
  for (const [u, e] of [[a, -1], [b, 1]]) { const c = [f.at(u, 0, 0), f.at(u, 0, D)], w = (m, lo, hi) => { const [p, r] = e > 0 ? [c[1], c[0]] : [c[0], c[1]]; s.quad(m, [p[0], lo, p[2]], [r[0], lo, r[2]], [r[0], hi, r[2]], [p[0], hi, p[2]]); }; w(STONE, LOW, Z + BELT); w(DARK, Z + BELT, Z + CORNICE); g.block(STONE, q, e > 0 ? b - 0.7 : a, e > 0 ? b : a + 0.7, Z + BELT + 0.2, Z + CORNICE - 0.5, 0, 0.06); }
  s.quad(ROOF, f.at(a, Z + CORNICE, D), f.at(b, Z + CORNICE, D), f.at(b, Z + CORNICE, 0), f.at(a, Z + CORNICE, 0)); attic(f, a, b, Z, H, 4);
}
/** A front on a side street: two floors of small windows in the stone base. */
function street(f, a, b, Z, H) {
  const spots = spread(a, b, 3.5); g.wall(STONE, f, a, b, LOW, Z + BELT, 0, spots.flatMap((u) => [[1.25, 2.75], [4.15, 5.35]].map(([p, r]) => { frame(PALE, f, u, 1.35, Z + p, Z + r, 0.16, 0.06); return win(f, u, 1.35, Z + p, Z + r); })));
  belt(f, a, b, Z); g.wall(DARK, f, a, b, Z + BELT, Z + CORNICE, 0, floors(f, spots, Z, false)); cornice(f, a, b, Z); attic(f, a, b, Z, H, 3.5);
}
/** A plain side on a courtyard, with a door here and there. */
function court(f, a, b, Z, H) {
  if (b - a < 2.6) return g.pane(COURT, f, a, b, LOW, H, 0); const spots = spread(a, b, 3.6), rows = H - Z > 21 ? [[1.4, 3], [4.6, 6.2], [8.1, 9.7], [11.4, 13], [14.6, 16.2], [18.6, 20.1]] : [[1.3, 2.8], [4.1, 5.6], [7.2, 8.8], [10.4, 12], [13.5, 15.1], [17.5, 19]];
  g.wall(COURT, f, a, b, LOW, H, 0, spots.flatMap((u, i) => rows.filter(([, r]) => Z + r < H - 0.4).map(([p, r], j) => (j === 0 && i % 5 === 2 ? { u0: u - 0.8, u1: u + 0.8, y0: Z + 0.15, y1: Z + 2.6, deep: 0.3, side: STONE, fill: (_, d) => { g.pane(DOOR, f, u - 0.8, u + 0.8, Z + 0.15, Z + 2.6, d); g.pane(GLASS, f, u - 0.6, u + 0.6, Z + 1.3, Z + 2.4, d + 0.03); } } : win(f, u, 1.4, Z + p, Z + r, COURT)))));
  g.block(LEDGE, f, a, b, LOW, Z + 0.5, 0, 0.08); ledge(LEDGE, f, a, b, H + 0.1, 0.35, 0.4);
}
/** The long fronts of the avenue: two floors in a dark base, three above, and a top floor with close windows. */
function avenue(f, a, b, Z, H) {
  const spots = spread(a, b, 3.55), B = 7.5, C = 17.9, base = "stone #8e8677"; g.wall(base, f, a, b, LOW, Z + B, 0, spots.flatMap((u) => [[2, 3.7], [5, 6.7]].map(([p, r]) => { frame(STONE, f, u, 1.45, Z + p, Z + r, 0.14, 0.05); return win(f, u, 1.45, Z + p, Z + r); }))); g.block(STONE, f, a, b, LOW, Z + 1.2, 0, 0.12); for (const u of spots.filter((_, i) => i % 2 === 0)) g.pane(BLACK, f, u - 0.45, u + 0.45, Z + 0.55, Z + 0.95, 0.13); ledge(STONE, f, a, b, Z + B + 0.1, 0.4, 0.28);
  g.wall(DARK, f, a, b, Z + B, Z + C, 0, spots.flatMap((u, i) => [[8.2, 10.6], [11.9, 13.7], [15, 16.8]].map(([p, r], j) => { frame(STONE, f, u, 1.45, Z + p, Z + r, 0.16, 0.05); if (j === 0) { if (i % 6 > 1 && i % 6 < 4) rail(f, u, 1.75, Z + p, 0.3); else g.block(PALE, f, u - 0.75, u + 0.75, Z + p, Z + p + 0.85, -0.2, 0.05); } return win(f, u, 1.45, Z + p, Z + r); }))); ledge(LEDGE, f, a, b, Z + C, 0.55, 0.8);
  const top = spread(a, b, 1.9); g.wall(ATTIC, f, a, b, Z + C, H, 0, top.map((u) => win(f, u, 0.95, Z + 19, Z + 20.8, ATTIC, 1))); for (const [i, u] of top.entries()) if (i) { const c = (u + top[i - 1]) / 2; g.block(PALE, f, c - 0.16, c + 0.16, Z + 18.8, Z + 20.95, 0, 0.12); } ledge(LEDGE, f, a, b, H + 0.1, 0.4, 0.45);
}
/** The low links with a gate in the middle. The two halves of the passage meet, so it is open. */
function link(f, a, b, Z, H, thick) {
  const m = (a + b) / 2, r = 2.45, y1 = Z + 7.9, holes = [{ u0: m - r, u1: m + r, y0: Z, y1, deep: thick / 2 + 0.05, arch: true, rise: r, side: STONE, fill: () => {} }], spring = y1 - r;
  for (let i = 0; i < 12; i++) { const at = (t, k, d) => f.at(m + k * cos(t), spring + k * Math.sin(t), d), p = (i / 12) * PI, q = ((i + 1) / 12) * PI; s.quad(PALE, at(p, r, 0.1), at(p, r + 0.5, 0.1), at(q, r + 0.5, 0.1), at(q, r, 0.1)); s.quad(PALE, at(p, r + 0.5, 0.1), at(p, r + 0.5, 0), at(q, r + 0.5, 0), at(q, r + 0.5, 0.1)); } for (const e of [-1, 1]) { const p = m + e * r, q = p + e * 0.5; g.block(PALE, f, min(p, q), max(p, q), Z, spring, 0, 0.1); }
  const side = (b - a) / 2 - r; if (side > 2.6) for (const e of [-1, 1]) { const u = m + e * (r + side / 2 + 0.25); holes.push({ u0: u - 0.75, u1: u + 0.75, y0: Z + 0.1, y1: Z + 2.8, deep: 0.35, side: STONE, fill: (_, d) => g.pane(DOOR, f, u - 0.75, u + 0.75, Z + 0.1, Z + 2.8, d) }, win(f, u, 1.35, Z + 5.2, Z + 6.8)); frame(PALE, f, u, 1.5, Z + 0.1, Z + 2.8, 0.18); }
  for (const u of spread(a + 0.6, b - 0.6, 3.5)) for (const [p, q] of [[9.3, 10.9], [12.3, 13.9]]) { holes.push(win(f, u, 1.35, Z + p, Z + q)); frame(STONE, f, u, 1.35, Z + p, Z + q, 0.15, 0.05); }
  g.wall(DARK, f, a, b, LOW, H, 0, holes); ledge(LEDGE, f, a, b, H + 0.1, 0.45, 0.5);
}
/** A flat plan as a roof or a terrace. */
const flat = (m, plan, h) => { for (const t of ShapeUtils.triangulateShape(plan.map(([x, y]) => new Vector2(x, y)), [])) { let [a, b, c] = t.map((i) => plan[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b]; s.tri(m, xyz(a, h), xyz(b, h), xyz(c, h)); } };
const inset = (p, e) => { const c = [0, 1].map((k) => p.reduce((t, q) => t + q[k], 0) / 4); return p.map((q) => { const l = hypot(q[0] - c[0], q[1] - c[1]) / Math.SQRT2; return q.map((v, k) => c[k] + ((v - c[k]) * (l - e)) / l); }); };
/** The towers at the end of the avenue: seven floors, then three that step back behind terraces. */
function tower(plan, Z, H) {
  const steps = [[0, LOW, 21.2, DARK, [[5.9, 7.5], [9.1, 10.9], [12.3, 13.9], [15.3, 16.9], [18.3, 19.9]], 1.4], [0.15, 21.2, 24.4, ATTIC, [[22, 23.6]], 1.4], [1.35, 24.4, 27.6, "plaster #9a907f", [[24.6, 26.7]], 1.35], [1.75, 27.6, H - Z, ATTIC, [[28.2, 29.1]], 0.75]];
  steps.forEach(([e, lo, hi, m, rows, w], k) => {
    const p = inset(plan, e), next = steps[k + 1], y0 = k ? Z + lo : lo, y1 = Z + hi; p.forEach((q, i) => {
      const f = g.side(q, p[(i + 1) % 4]), spots = spread(f.a + 0.7, f.b - 0.7, k === 3 ? 1.75 : 3.6), holes = spots.flatMap((u) => rows.map(([a, b]) => { if (k < 2) frame(STONE, f, u, w, Z + a, Z + b, 0.15, 0.05); return win(f, u, w, Z + a, Z + b); }));
      if (k === 0) { const B = "stone #cbc2ad"; g.wall(B, f, f.a, f.b, LOW, Z + 4.9, 0, spots.map((u, n) => ({ u0: u - 1.15, u1: u + 1.15, y0: Z + (n === 2 ? 0.1 : 0.9), y1: Z + 3.6, deep: 0.35, side: STONE, fill: (_, d) => { g.pane(SHOP, f, u - 1.15, u + 1.15, Z + 0.1, Z + 3.6, d); for (const c of [-0.55, 0.55]) g.pane(GLASS, f, u + c - 0.48, u + c + 0.48, Z + 1, Z + 3.5, d + 0.03); } }))); g.wall(m, f, f.a, f.b, Z + 4.9, y1, 0, holes); ledge(STONE, f, f.a, f.b, Z + 5, 0.35, 0.22); g.block(STONE, f, f.a, f.b, Z + 8.45, Z + 8.65, 0, 0.12); for (const u of spots) g.block(PALE, f, u - 0.75, u + 0.75, Z + 9.1, Z + 9.6, -0.2, 0.05); }
      else g.wall(m, f, f.a, f.b, y0, y1, 0, holes);
      ledge(LEDGE, f, f.a - 0.4, f.b + 0.4, y1 + 0.05, 0.5, k === 3 ? 0.5 : 0.7);
      if (k === 1 || k === 2) { const r = k === 1 ? 0.15 : 0; g.block(IRON, f, f.a, f.b, y1 + 0.95, y1 + 1, -0.05 + r, r); for (const u of spread(f.a, f.b, 0.55)) g.pane(IRON, f, u - 0.025, u + 0.025, y1, y1 + 0.95, r); }
    });
    flat(ROOF, p, y1 + 0.02);
  });
  const c = [0, 1].map((k) => plan.reduce((t, q) => t + q[k], 0) / 4); for (const [x, y] of [[3, 2], [-4, -3]]) s.box(CHIMNEY, c[0] + x, -(c[1] + y), 1.8, 0.8, H, H + 1.5);
}

// What stands on each side, counted as in plac-centralny.json. "P20 S" is a pavilion 20 m long at the left end, seen from outside, and then a street front.
const SIDES = { A1: { 0: ["S", "P21"], 1: ["G"], 2: ["P20", "S"], 12: ["S"] }, B1: { 11: ["S"], 12: ["P13", "F", "P13"], 13: ["F"], 14: ["P20", "S"], 15: ["S"] }, C1: { 0: ["S", "P21"], 1: ["F"], 2: ["P13", "F", "P13"], 3: ["S"], 11: ["S"] }, D1: { 8: ["S"], 9: ["S", "P20"], 10: ["G"], 11: ["P20", "S"], 12: ["S"] }, B2: { 1: ["R"], 3: ["L"], 5: ["L"], 9: ["L"], 11: ["L"] }, C2: { 3: ["L"], 5: ["L"], 7: ["R"], 9: ["L"], 11: ["L"] } };
for (const k of KEYS) {
  const { plan: raw, foot, roof: planes } = DATA[k], plan = raw.map(place), Z = foot - ZERO, all = roofs(planes.map((r) => r.map((p) => [...place(p), p[2] - ZERO])));
  if (k.endsWith("3")) { tower(plan, Z, max(...planes.flat().map((p) => p[2])) - ZERO); continue; }
  plan.forEach((p, i) => {
    const q = plan[(i + 1) % plan.length], f = g.side(p, q), kinds = SIDES[k][i] ?? ["C"], mid = [(p[0] + q[0]) / 2 - f.out[0] * 1.2, (p[1] + q[1]) / 2 - f.out[1] * 1.2], h = all.on(...mid), H = k.endsWith("1") ? (h !== null && h < Z + 12 ? h : 232.65 - ZERO) : kinds[0] === "L" ? 27.5 - ZERO + 200 : h !== null && h < Z + 17 ? h : 234 - ZERO;
    const fixed = kinds.reduce((t, x) => t + (+x.slice(1) || 0), 0), rest = (f.long - fixed) / max(1, kinds.filter((x) => x.length === 1).length); let u = f.a;
    for (const x of kinds) { const w = +x.slice(1) || rest, v = u + w; ({ S: street, F: front, G: (...a) => front(...a, true), P: pavilion, C: court, R: avenue, L: (...a) => link(...a, 7.4) })[x[0]](f, u, v, Z, H); u = v; }
  });
  all.draw(s, { roof: () => ROOF, wall: (_, p, o, drop) => (drop === Infinity ? null : COURT), foot: 0 });
  // The inner row of chimneys, along the ridge.
  if (k.endsWith("2")) { const a = plan[1], b = plan[2], c = plan[7], d = [(b[0] - a[0]) / 102, (b[1] - a[1]) / 102], off = [(c[0] - b[0]) * 0.3, (c[1] - b[1]) * 0.3]; for (let t = 6; t < 100; t += 7.4) for (const e of [1, 2.3]) { const x = [a[0] + d[0] * t + off[0] * e, a[1] + d[1] * t + off[1] * e]; s.box(CHIMNEY, x[0], -x[1], 0.9, 1.9, 233.8 - ZERO, 236.9 - ZERO); } }
}
writeFileSync(file, g.glb ? g.glb() : (await import("./tools.mjs")).glb(s)); let n = 0; for (const p of s.sets.values()) n += p.length / 9; console.log(`${file}: ${round(n)} triangles, ground ${ZERO.toFixed(2)} m`);
