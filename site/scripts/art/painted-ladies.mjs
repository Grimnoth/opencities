// Draws the Painted Ladies on Alamo Square in San Francisco: the six houses of 1892 to 1896 at 710 to 720 Steiner Street, and the larger corner house at 722.
//   node site/scripts/art/painted-ladies.mjs places/us/san-francisco     puts them on the map
//   node site/scripts/art/painted-ladies.mjs --save out.glb              only saves the drawing
// Plans, roofs, gables and stairs: the 2023 laser scan of the US Geological Survey (CA_SanFrancisco_1_B23), about 100 points to a square meter. Outlines and map ids: OpenStreetMap.
// Fronts and colors: openly licensed photos on Wikimedia Commons, named in places/us/san-francisco/SOURCES.md.
// A plan counts meters from `AT`: u runs back from the street and v north along it. Heights are meters above the sea, as in the scan.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { around, box, landmark, london, moved, side } from "./london-kit.mjs";

const { PI, cos, sin, max, min, abs, round, hypot } = Math;
const AT = [37.7762, -122.4328], TURN = 9, places = new URL("../../../places/us/san-francisco/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, places), "utf8"));
/** The map's ground is a little higher here than the scan's, by a quarter of a meter on average along the row. */
const LIFT = 0.25, ground = () => groundFrom(json("scene.json").hills)(project(json("place.json").center).exact({ lat: AT[0], lon: AT[1] }));

// ---------- Colors ----------
const WHITE = "paint #d9d7cc", CREAM = "paint #ddd0ae", GRAY = "slate #59565a", RUST = "slate #75534a", STEP = "concrete #b5aea0", DARK = "paint #2d3038", GOLD = "paint #c39a45", BRICK = "brick #7c4638", FLUE = "metal #6a6d70", RED = "paint #983228";
const GLASS = "glass #38424a";

/** The six houses from south to north. `v` holds their sides, `base` the foot of the gable, `street` the sidewalk in front, and `ridge` the ridges of the front and back roofs as [v, height]. */
const HOUSES = [
  { no: 710, v: [-18.9, -11.95], base: 74.9, street: 65.9, ridge: [[-15.2, 78.1], [-15.55, 78.35]], body: "paint #8a7d6c", trim: CREAM, accent: GOLD, soft: CREAM, sash: CREAM, roof: GRAY, stair: CREAM, garage: "paint #a39683", gable: "lattice", porch: "posts" },
  { no: 712, v: [-11.75, -4.75], base: 74.3, street: 65.2, ridge: [[-8, 77.65], [-8.45, 78]], body: "paint #92b8c1", trim: WHITE, accent: "paint #8393b5", soft: "paint #8393b5", sash: DARK, roof: GRAY, stair: WHITE, garage: "paint #92b8c1", gable: "pair", porch: "arch" },
  { no: 714, v: [-4.55, 2.45], base: 73.7, street: 64.5, ridge: [[-0.85, 77.05], [-1.2, 77.45]], body: "paint #dccdc7", trim: CREAM, accent: "paint #7d4538", soft: CREAM, sash: CREAM, roof: RUST, stair: CREAM, garage: "paint #dccdc7", gable: "plain", porch: "square" },
  { no: 716, v: [2.65, 9.6], base: 73.25, street: 64, ridge: [[6.35, 76.55], [5.9, 76.85]], body: "paint #dfbf7c", trim: WHITE, accent: RED, soft: RED, sash: WHITE, roof: RUST, stair: RED, garage: "paint #dfbf7c", gable: "plain", porch: "arch" },
  { no: 718, v: [9.8, 16.55], base: 72.5, street: 63.1, ridge: [[13.3, 75.75], [12.95, 76.2]], body: "paint #8b8f7b", trim: WHITE, accent: GOLD, soft: "paint #8b8f7b", sash: DARK, roof: GRAY, stair: STEP, garage: "paint #8b8f7b", gable: "plain", porch: "square" },
  { no: 720, v: [16.7, 22.9], base: 71.85, street: 62.4, ridge: [[19.75, 75.05], [20.2, 75.45]], body: "paint #8f8766", trim: "paint #b8ad7d", accent: GOLD, soft: "paint #8f8766", sash: DARK, roof: GRAY, stair: "paint #b8ad7d", garage: "paint #8f8766", gable: "plain", porch: "arch", flip: true },
];
/** The street side of every house: the gable and balcony stand at FRONT, the wall behind the balcony at WALL and the front door at DOOR. The slot between two houses ends at SLOT, and the back wall is at BACK. */
const FRONT = -2.4, WALL = -1.35, DOOR = -0.5, SLOT = 3.8, BACK = 13.45, STAIRS = -5.7;

const tools = (d) => {
  const { k } = d, t = {
    /** Boards on a wall, around its openings. */
    boards: (m, f, a, b, y0, y1, holes = [], from = 0) => { k.wall(m, f, a, b, y0, y1, from, holes); d.courses(m, f, a, b, y0, y1, { pitch: 0.21, out: 0.022, joint: 0.012, from, holes: holes.map((h) => ({ ...h, u0: h.u0 - 0.1, u1: h.u1 + 0.1, y1: h.y1 + 0.1 })) }); },
    window: (f, c, w, y0, y1, sash, more = {}) => d.hole(f, c, w, y0, y1, { deep: 0.12, fill: (g) => d.sash(g, 1, 2, { bar: 0.07, edge: 0.08, m: sash, glass: GLASS }), ...more }),
    /** A wooden frame with a small cap and a sill. */
    frame: (f, h, m, w = 0.11, from = 0) => { for (const [a, b] of [[h.u0 - w, h.u0], [h.u1, h.u1 + w]]) k.block(m, f, a, b, h.y0, h.y1, from, from + 0.06); k.block(m, f, h.u0 - w - 0.04, h.u1 + w + 0.04, h.y1, h.y1 + 0.13, from, from + 0.1); k.block(m, f, h.u0 - w - 0.04, h.u1 + w + 0.04, h.y0 - 0.1, h.y0, from, from + 0.11); },
    /** A bar in the plane of a front, between two spots. */
    beam: (m, f, [a, y], [b, z], w, d0, d1) => { const l = hypot(b - a, z - y), n = [-(z - y) / l * w / 2, (b - a) / l * w / 2], q = [[a - n[0], y - n[1]], [b - n[0], z - n[1]], [b + n[0], z + n[1]], [a + n[0], y + n[1]]]; k.slab(m, f, q, d0, d1); },
    /** Crossing bars with open squares between them. */
    fret: (m, f, a, b, y0, y1, step, d0, d1, w = 0.045) => { const n = max(1, round((b - a) / step)), r = max(1, round((y1 - y0) / step)); for (let i = 0; i <= n; i++) { const u = min(b - w, max(a, a + ((b - a) * i) / n - w / 2)); k.block(m, f, u, u + w, y0, y1, d0, d1); } for (let i = 0; i <= r; i++) { const y = min(y1 - w, max(y0, y0 + ((y1 - y0) * i) / r - w / 2)); k.block(m, f, a, b, y, y + w, d0, d1); } },
    /** The quarter of a fan that fills a corner under a ledge. `way` is 1 when it grows to the right. */
    fan: (m, inner, f, u, y, r, way, d0, d1) => { const arc = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * (PI / 2); return [u + way * r * (1 - sin(a)), y - r * (1 - cos(a))]; }), p = [[u, y], ...arc.reverse()]; k.slab(m, f, way > 0 ? orient(p) : orient(p), d0, d1); k.slab(inner, f, orient(p.map(([a, b]) => [u + (a - u) * 0.72 + way * 0.03, y + (b - y) * 0.72 - 0.03])), d1 - 0.005, d1 + 0.012); },
    finial: (m, [u, v], y, h) => k.turned(m, u, v, [[0.06, 0], [0.06, 0.2], [0.11, 0.24], [0.05, 0.34], [0.05, 0.5], [0.12, 0.66], [0.12, 0.85], [0.02, 1]].map(([r, z]) => [r, y + z * h]), 8),
    /** An arch cut out of a flat board. */
    arch: (m, f, a, b, y0, y1, d0, d1) => { const c = (a + b) / 2, r = (b - a) / 2 - 0.02, n = 14, at = (i) => { const w = PI * (i / n); return [c - r * cos(w), y0 + r * sin(w)]; }; for (let i = 0; i < n; i++) { const p = at(i), q = at(i + 1); k.slab(m, f, [p, q, [q[0], y1], [p[0], y1]], d0, d1); } k.block(m, f, a, a + 0.02, y0, y1, d0, d1); k.block(m, f, b - 0.02, b, y0, y1, d0, d1); },
  };
  return t;
};
const orient = (p) => (p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) < 0 ? [...p].reverse() : p);

/** People walk on the light version of a landmark, also up close. Made simpler, its steps became walls and holes, so there the stairs are one smooth slope from `[distance, height]` to `[distance, height]`, and on below the sidewalk, which lies a little lower than the last step in places. */
function ramp(d, f, m, a, b, [d0, y0], [d1, y1]) {
  const { s } = d.k, low = y1 - 2, on = 1.2; y1 -= ((y0 - y1) / (d1 - d0)) * on; d1 += on;
  s.quad(m, f.at(a, y1, d1), f.at(b, y1, d1), f.at(b, y0, d0), f.at(a, y0, d0));
  s.quad(m, f.at(b, low, d1), f.at(b, low, d0), f.at(b, y0, d0), f.at(b, y1, d1)); s.quad(m, f.at(a, low, d0), f.at(a, low, d1), f.at(a, y1, d1), f.at(a, y0, d0));
  s.quad(m, f.at(a, low, d1), f.at(b, low, d1), f.at(b, y1, d1), f.at(a, y1, d1));
}

function lady(d, h) {
  const { k } = d, t = tools(d), [south, north] = h.v, W = north - south, E = h.base, G = h.street, { body, trim, accent, soft, sash } = h, FLOOR = E - 6.6, BELT = E - 3.4;
  const f = side([FRONT, north], [FRONT, south]), wall = moved(f, FRONT - WALL), door = moved(f, FRONT - DOOR), S = (a, b = a) => (h.flip ? [W - b, W - a] : [a, b]), one = (a) => S(a)[0], way = h.flip ? -1 : 1;

  // ---------- The house behind the front ----------
  const [[v1, top1], [v2, top2]] = h.ridge, back = [h.flip ? south : max(south - 0.4, -19.3), h.flip ? north + 0.7 : north], foot = (v, c, top) => top - abs(v - c) + 0.05, bottom = G - 2;
  /** A part of the house from u0 to u1: its two long walls, and a roof with a ridge along it. */
  const part = (u0, u1, [a, b], c, top, r0, r1) => {
    const s = side([u0, a], [u1, a]), n = side([u1, b], [u0, b]); t.boards(body, s, 0, s.long, bottom, foot(a, c, top)); t.boards(body, n, 0, n.long, bottom, foot(b, c, top));
    for (const [v, w] of [[a, -1], [b, 1]]) { const e = v + w * 0.12, z = foot(v, c, top) - 0.12; d.roof(h.roof, [r0, e, z], [r1, e, z], [r1, c, top], [r0, c, top]); k.block(trim, w < 0 ? s : n, w < 0 ? r0 - u0 : u1 - r1, w < 0 ? r1 - u0 : u1 - r0, z - 0.16, z - 0.01, 0, 0.12); }
  };
  part(WALL, SLOT, h.v, v1, top1, FRONT - 0.2, SLOT + 0.4); part(SLOT, BACK, back, v2, top2, SLOT, BACK + 0.15);
  { const f0 = side([SLOT, back[1]], [SLOT, back[0]]); k.slab(body, f0, orient([[0, bottom], [f0.long, bottom], [f0.long, foot(back[0], v2, top2)], [back[1] - v2, top2], [0, foot(back[1], v2, top2)]]), -0.1, 0); }
  { const b = side([BACK, back[0]], [BACK, back[1]]), low = min(foot(back[0], v2, top2), foot(back[1], v2, top2)) - 0.05, hs = [G - 0.6, FLOOR + 0.8, BELT + 0.6].flatMap((y) => [0.27, 0.73].map((q) => t.window(b, b.long * q, 1, y, y + 1.6, sash))); k.wall(body, b, 0, b.long, bottom, low, 0, hs); for (const o of hs) t.frame(b, o, trim); k.slab(body, b, orient([[0, low], [b.long, low], [b.long, foot(back[1], v2, top2)], [v2 - back[0], top2], [0, foot(back[0], v2, top2)]]), -0.1, 0); }

  // ---------- The gable ----------
  const apex = north - v1, high = top1 - E, half = max(apex, W - apex), slope = high / half, rake = (u, y = 0) => E + (half - abs(u - apex)) * slope + y, tri = (g) => [[apex - (half - g), E + 0.02], [apex + (half - g), E + 0.02], [apex, E + high - g * slope]];
  const clip = ([u, y]) => [min(W, max(0, u)), y];
  k.slab(h.gable === "pair" ? soft : body, f, orient(tri(0.05).map(clip)), -0.35, 0);
  for (const e of [-1, 1]) {
    const end = [apex + e * (half + 0.12), E - 0.12 * slope], tip = [apex, E + high];
    t.beam(trim, f, [end[0], end[1] + 0.02], [tip[0], tip[1] + 0.02], 0.2, -0.3, 0.26); t.beam(h.gable === "lattice" ? trim : body, f, [end[0] - e * 0.35, end[1] + 0.02], [tip[0], tip[1] - 0.33], 0.26, 0, 0.09);
    // Small teeth, or round studs on the two houses that have them.
    const studs = h.gable !== "plain", n = studs ? 13 : 30; for (let i = 1; i < n; i++) { const q = i / n, u = end[0] + (tip[0] - end[0]) * q, y = end[1] + (tip[1] - end[1]) * q - (studs ? 0.31 : 0.2); if (studs) k.block(h.gable === "lattice" ? GOLD : trim, f, u - 0.065, u + 0.065, y - 0.065, y + 0.065, 0.09, 0.13); else k.block(trim, f, u - 0.035, u + 0.035, y - 0.04, y + 0.06, 0, 0.14); }
    if (h.gable !== "lattice") t.beam(trim, f, [apex + e * (half - 0.72), E + 0.08], [apex, E + high - 0.78], 0.1, 0, 0.1);
  }
  if (h.gable === "lattice") {
    // A grid with a gold square in every opening, and a fan over a pair of windows.
    k.slab("paint #6f6557", f, orient(tri(0.62)), 0, 0.03); const step = 0.27;
    for (let y = E + 0.42; y < E + high - 0.9; y += step) { const r = half - 0.75 - (y + step - E) / slope; if (r < 0.65) break; for (const e of [-1, 1]) for (let x = 0.68; x < r; x += step) { const u = apex + e * (x + step / 2); k.block(GOLD, f, u - 0.05, u + 0.05, y + step / 2 - 0.05, y + step / 2 + 0.05, 0.03, 0.06); k.block(trim, f, u - step / 2 - 0.02, u - step / 2 + 0.025, y, y + step, 0.03, 0.08); k.block(trim, f, u - step / 2, u + step / 2, y - 0.02, y + 0.025, 0.03, 0.08); } }
    k.block(trim, f, apex - 0.62, apex + 0.62, E + 0.4, E + 1.55, 0, 0.12); for (const e of [-0.27, 0.27]) { k.pane(GLASS, f, apex + e - 0.17, apex + e + 0.17, E + 0.55, E + 1.4, 0.125); k.block(trim, f, apex + e - 0.17, apex + e + 0.17, E + 0.95, E + 1, 0.12, 0.15); }
    const fan = (r, m, a, b) => k.slab(m, f, orient([[apex + r, E + 1.55], ...Array.from({ length: 11 }, (_, i) => [apex + r * cos((i / 10) * PI), E + 1.55 + r * sin((i / 10) * PI)])].slice(1)), a, b); fan(0.56, trim, 0, 0.14); fan(0.42, GOLD, 0.14, 0.16); for (let i = 1; i < 8; i++) { const a = (i / 8) * PI; t.beam(trim, f, [apex + 0.08 * cos(a), E + 1.55 + 0.08 * sin(a)], [apex + 0.42 * cos(a), E + 1.55 + 0.42 * sin(a)], 0.025, 0.16, 0.175); }
    // The narrow shingled roof at the foot of the gable.
    d.roof(CREAM, [FRONT - 0.45, north, E], [FRONT - 0.45, south, E], [FRONT, south, E + 0.36], [FRONT, north, E + 0.36]);
  } else {
    const wide2 = h.gable === "pair" ? 0.52 : 0.42, o = [E + 0.62, E + 1.38];
    k.slab(body, f, orient(tri(0.8)), 0, 0.04); k.block(trim, f, apex - wide2 - 0.2, apex + wide2 + 0.2, o[1], o[1] + 0.16, 0, 0.16); for (const e of [-1, 1]) { k.block(trim, f, apex + e * (wide2 + 0.09) - 0.09, apex + e * (wide2 + 0.09) + 0.09, o[0] - 0.05, o[1], 0, 0.13); k.slab(h.no === 716 ? RED : h.no === 714 ? CREAM : trim, f, orient([[apex + e * (wide2 + 0.34), E + 0.32], [apex + e * (wide2 + 1.2), E + 0.32], [apex + e * (wide2 + 0.34), E + 1.12]]), 0.04, 0.07); if (h.no !== 716) k.slab(h.no === 714 ? accent : body, f, orient([[apex + e * (wide2 + 0.4), E + 0.36], [apex + e * (wide2 + 1.06), E + 0.36], [apex + e * (wide2 + 0.4), E + 0.99]]), 0.07, 0.075); if (h.no === 714) k.slab(CREAM, f, orient([[apex + e * (wide2 + 0.43), E + 0.39], [apex + e * (wide2 + 0.99), E + 0.39], [apex + e * (wide2 + 0.43), E + 0.92]]), 0.075, 0.08); }
    k.pane(GLASS, f, apex - wide2, apex + wide2, o[0], o[1], 0.05); k.block(sash, f, apex - wide2, apex + wide2, (o[0] + o[1]) / 2 - 0.025, (o[0] + o[1]) / 2 + 0.025, 0.05, 0.08); if (h.gable === "pair") k.block(trim, f, apex - 0.07, apex + 0.07, o[0], o[1], 0.05, 0.12);
    k.block(trim, f, apex - wide2 - 0.2, apex + wide2 + 0.2, o[0] - 0.13, o[0] - 0.03, 0, 0.16); k.block(body, f, apex - wide2 - 0.16, apex + wide2 + 0.16, E + 0.12, o[0] - 0.13, 0, 0.1); if (h.no === 716 || h.no === 714) for (const e of [-1, 1]) k.block(h.no === 716 ? RED : CREAM, f, apex + e * 0.24 - 0.17, apex + e * 0.24 + 0.17, E + 0.22, E + 0.4, 0.1, 0.12);
    t.finial(h.no === 714 ? accent : h.no === 720 ? GOLD : WHITE, [FRONT - 0.2, v1], top1 + 0.05, h.no === 712 ? 1.05 : 0.75); k.block(trim, f, apex - 0.07, apex + 0.07, top1 - 0.95, top1 + 0.1, 0.1, 0.32);
  }

  // ---------- Under the gable: a ledge with teeth, a frieze, and fretwork over the balcony ----------
  const deep = FRONT - WALL; k.block(trim, f, 0, W, E - 0.62, E - 0.02, deep, 0); d.cornice(f, 0, W, E + 0.04, { out: 0.3, h: 0.26, m: trim }); k.row(trim, f, 0.1, W - 0.1, 0.24, 0.1, E - 0.27, E - 0.17, 0, 0.16); k.block(h.no === 710 ? CREAM : body, f, 0.12, W - 0.12, E - 0.55, E - 0.3, 0, 0.02); if (h.no !== 720 && h.no !== 710) for (let u = 0.35; u < W - 0.3; u += 0.42) k.hoop(trim, f, [u, E - 0.47], [[0.17, 0.02], [0.17, 0.045], [0.12, 0.045], [0.12, 0.02]], 8, 0, 0.5);
  if (h.gable !== "lattice") for (const u of [0.02, W - 0.02]) { const c = u < 1 ? 0.11 : W - 0.11; k.block(trim, f, c - 0.11, c + 0.11, E - 0.85, E + 0.5, 0, 0.22); k.block(trim, f, c - 0.13, c + 0.13, E + 0.5, E + 0.58, 0, 0.26); t.finial(h.no === 714 ? accent : trim, [FRONT - 0.13, north - c], E + 0.58, 0.42); }
  const bay = [[3.35, deep], [4.15, 0], [5.75, 0], [6.6, deep]].map(([s, e]) => [one(s), e]).sort((a, b) => a[0] - b[0]).map(([s, e]) => f.plan(s, e)), sides = [0, 1, 2].map((i) => side(bay[i], bay[i + 1]));
  const [p0, p1] = S(0.25, 4.05), [q0, q1] = S(5.8, 6.8);
  if (h.porch === "posts") { for (let u = p0; u < p1 - 0.05; u += 0.16) k.block(trim, f, u, u + 0.06, E - 1.02, E - 0.68, -0.09, -0.03); k.block(trim, f, p0, p1, E - 1.07, E - 1.01, -0.12, 0); const [x, y] = f.plan(one(0.25), -0.12); k.turned(trim, x, y, [[0.1, BELT], [0.13, BELT + 0.1], [0.08, BELT + 0.2], [0.08, E - 1.7], [0.13, E - 1.6], [0.13, E - 1.4], [0.09, E - 1.35], [0.09, E - 0.6]], 8); k.turned(GOLD, x, y, [[0.1, E - 1.55], [0.16, E - 1.42], [0.16, E - 1.36], [0.1, E - 1.34]], 8); }
  else { const m = h.no === 720 ? trim : WHITE, a = S(1.1, 2.75); t.fret(h.no === 714 ? accent : m, f, a[0], a[1], E - 0.9, E - 0.64, 0.13, -0.08, -0.03); for (const [s, w] of [[0.25, 1], [2.75 + 0.55, -1], [3.45, 1], [6.72, -1]]) if (h.no) t.fan(h.no === 714 ? CREAM : m, h.no === 712 ? DARK : h.no === 714 ? CREAM : GOLD, f, one(s), E - 0.6, 0.5, w * way, -0.06, 0.02); for (const s of [1.08, 2.77]) k.turned(m, ...f.plan(one(s), -0.03), [[0.02, E - 1.08], [0.07, E - 1.02], [0.05, E - 0.95], [0.06, E - 0.6]], 7); }

  // ---------- The upper floor: a wall behind the balcony, and a bay with three windows ----------
  { const s = S(0, 3.45), c = one(2.0), o = t.window(wall, c, 0.85, BELT + 0.6, E - 1, sash), r = S(6.55, W); t.boards(body, wall, s[0], s[1], BELT - 0.3, E - 0.1, [o]); t.frame(wall, o, trim); k.pane(body, wall, r[0], r[1], G - 1, E - 0.1, 0); }
  const story = (y0, y1, w0, w1, picture) => sides.forEach((g, i) => { const mid = i === 1, o = t.window(g, g.long / 2, mid ? 1.12 : 0.62, w0, w1, sash); k.wall(body, g, 0, g.long, y0, y1, 0, [o]); for (const [a, b] of [[0, 0.17], [g.long - 0.17, g.long]]) { k.block(trim, g, a, b, y0, y1, 0, 0.07); k.block(h.no === 710 ? GOLD : trim, g, a - 0.02, b + 0.02, w1 - 0.02, w1 + 0.12, 0, 0.12); } k.block(trim, g, 0, g.long, w0 - 0.12, w0, 0, 0.11); k.block(trim, g, 0, g.long, w1 + 0.12, w1 + 0.22, 0, 0.08); if (mid && picture) k.block(h.no === 716 ? RED : "paint #56606b", g, o.u0 + 0.05, o.u1 - 0.05, w1 - 0.3, w1 - 0.03, -0.1, -0.05); k.block(body, g, 0.24, g.long - 0.24, y0 + 0.1, w0 - 0.2, 0, 0.03); const n = mid ? 4 : 2; for (let j = 0; j < n; j++) { const a = 0.24 + ((g.long - 0.48) * j) / n; k.block(h.no === 720 || h.no === 718 ? trim : accent, g, a + 0.05, a + (g.long - 0.48) / n - 0.05, y0 + 0.17, w0 - 0.27, 0.03, 0.045); } });
  story(BELT, E - 0.6, BELT + 0.6, E - 0.95, h.no === 716 || h.no === 712 || h.no === 710);

  // ---------- The balcony over the porch ----------
  const out = 0.16; k.block(body, f, 0.02, W - 0.02, BELT - 0.62, BELT - 0.04, deep - 0.3, 0); d.cornice(f, 0, W, BELT + 0.02, { out: out + 0.12, h: 0.3, m: trim }); k.block(trim, f, 0, W, BELT - 0.68, BELT - 0.6, 0, 0.06); k.lid(trim, [f.plan(0, 0.1), f.plan(0, deep), f.plan(W, deep), f.plan(W, 0.1)], BELT + 0.02);
  if (h.porch === "posts") {
    // Shingles under the bay, and a small pediment over the stairs.
    const [a, b] = S(3.5, W); d.roof(CREAM, [...f.plan(a, 0.35), BELT - 0.05], [...f.plan(b, 0.35), BELT - 0.05], [...f.plan(b, 0), BELT + 0.4], [...f.plan(a, 0), BELT + 0.4]); const c = one(1.7); k.slab(trim, f, orient([[c - 1.15, BELT], [c + 1.15, BELT], [c, BELT + 0.75]]), 0, 0.3); t.fret("paint #8a7d6c", f, c - 0.5, c + 0.5, BELT + 0.1, BELT + 0.3, 0.12, 0.3, 0.32, 0.03);
  } else {
    const [a, b] = S(0.05, 3.5), rail = h.no === 714 ? accent : trim; k.block(trim, f, a, b, BELT + 0.02, BELT + 0.1, -0.12, 0.02); k.block(trim, f, a, b, BELT + 0.5, BELT + 0.58, -0.13, 0.05);
    if (h.no === 714 || h.no === 712) for (let u = a + 0.2; u < b - 0.1; u += 0.17) k.turned(rail, ...f.plan(u, -0.05), [[0.035, BELT + 0.1], [0.055, BELT + 0.22], [0.03, BELT + 0.36], [0.04, BELT + 0.5]], 5);
    else if (h.no === 716) k.block(body, f, a, b, BELT + 0.1, BELT + 0.5, -0.1, -0.02); else t.fret(rail, f, a + 0.15, b - 0.1, BELT + 0.1, BELT + 0.5, 0.2, -0.08, -0.03, 0.06);
    for (const s of [0.12, 1.75, 3.42]) { const u = one(s); k.block(trim, f, u - 0.1, u + 0.1, BELT + 0.02, BELT + 0.62, -0.15, 0.06); if (h.no !== 716) d.ball(...f.plan(u, -0.05), BELT + 0.62, 0.08, h.no === 720 ? DARK : trim, 7); }
  }

  // ---------- The lower floor: the porch with the front door, the same bay, and the garage under it ----------
  story(FLOOR - 0.1, BELT - 0.6, FLOOR + 0.65, BELT - 0.95, true);
  { const c = one(1.95), o = d.hole(door, c, 1.05, FLOOR, FLOOR + 2.35, { arch: h.porch !== "square", deep: 0.12, fill: (g) => (q, e) => { k.pane(h.no === 712 ? "paint #54758a" : h.no === 710 ? "paint #5a4030" : DARK, g, q.u0, q.u1, q.y0, q.y1, e); k.pane(GLASS, g, q.u0 + 0.22, q.u1 - 0.22, FLOOR + 0.95, FLOOR + 1.95, e + 0.02); k.block(trim, g, q.u0 + 0.15, q.u1 - 0.15, FLOOR + 0.25, FLOOR + 0.75, e, e + 0.03); } }), n = S(0.55, 1.05), s = S(0, 3.4); t.boards(body, door, s[0], s[1], FLOOR - 0.2, BELT - 0.5, [o]); d.dress(door, o, 0, { frame: 0.13, sill: false, m: trim }); k.pane(GLASS, door, n[0], n[1], FLOOR + 0.9, FLOOR + 2.1, 0.03);
    const a = f.plan(one(3.4), 0), b = f.plan(one(3.4), FRONT - DOOR); const w = h.flip ? side(a, b) : side(b, a); k.pane(body, w, 0, w.long, FLOOR - 0.2, BELT - 0.5, 0); { const e = f.plan(one(0), 0.0), g = f.plan(one(0), FRONT - DOOR), q = h.flip ? side(g, e) : side(e, g), z = h.flip ? side(e, g) : side(g, e); for (const y of [q, z]) k.pane(body, y, 0, y.long, FLOOR - 0.2, FLOOR + 0.9, 0); } }
  k.block(STEP, f, ...S(0, 3.4), G - 1.5, FLOOR, FRONT - DOOR, 0); k.s.quad(body, f.at(0, BELT - 0.62, FRONT - DOOR), f.at(W, BELT - 0.62, FRONT - DOOR), f.at(W, BELT - 0.62, 0), f.at(0, BELT - 0.62, 0));
  { const top = BELT - 0.68, posts = [0.42, 2.95].map(one).sort((a, b) => a - b), arch = h.porch === "arch", y = arch ? FLOOR + 1.45 : top - 0.42;
    for (const u of posts) { const [x, z] = f.plan(u, -0.12); k.block(trim, f, u - 0.17, u + 0.17, FLOOR, FLOOR + 0.55, -0.29, 0.05); k.turned(trim, x, z, [[0.13, FLOOR + 0.55], [0.09, FLOOR + 0.65], [0.08, y - 0.2], [0.13, y - 0.1], [0.13, y]], 9); k.block(trim, f, u - 0.16, u + 0.16, y, y + 0.1, -0.28, 0.04); }
    if (arch) { t.arch(trim, f, posts[0] - 0.02, posts[1] + 0.02, y + 0.1, top + 0.02, -0.2, -0.02); const r = (posts[1] - posts[0]) / 2; k.hoop(soft, f, [(posts[0] + posts[1]) / 2, y + 0.1], [[r - 0.02, -0.02], [r - 0.02, 0.02], [r - 0.12, 0.02], [r - 0.12, -0.02]], 14, 0, 0.5); const l = S(0, 0.4); k.block(trim, f, l[0], l[1], y + 0.1, top, -0.2, -0.02); }
    else { const a = S(0.1, 3.4); if (h.porch === "posts") for (let u = a[0]; u < a[1]; u += 0.16) k.block(trim, f, u, u + 0.06, top - 0.36, top, -0.16, -0.1); else t.fret(h.no === 714 ? accent : trim, f, a[0], a[1], top - 0.34, top, 0.15, -0.16, -0.1); k.block(trim, f, a[0], a[1], top - 0.42, top - 0.34, -0.2, 0); }
  }
  { const [a, b] = S(3.4, W - 0.05), g = moved(f, 0.02), w = (b - a) / 2, c = (a + b) / 2, o = d.hole(g, c, 2.5, G - 0.25, min(FLOOR - 0.45, G + 2.05), { deep: 0.2, fill: (q) => (r, e) => { k.pane(h.garage, q, r.u0, r.u1, r.y0, r.y1, e); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = r.u0 + ((r.u1 - r.u0) * i) / 4, y = r.y0 + ((r.y1 - r.y0) * j) / 4; k.block(j === 2 && i % 3 ? GLASS : h.garage, q, x + 0.05, x + 0.57, y + 0.05, y + (r.y1 - r.y0) / 4 - 0.05, e, e + 0.03); } } });
    k.wall(body, g, a, b, G - 1.5, FLOOR - 0.1, 0, [o]); t.frame(g, o, trim, 0.13); k.block(trim, g, a, b, FLOOR - 0.24, FLOOR - 0.1, 0, 0.12); k.lid(trim, [g.plan(a, 0), g.plan(a, deep), g.plan(b, deep), g.plan(b, 0)], FLOOR - 0.1);
    for (const u of [a, b]) { const x = g.plan(u, 0), y = g.plan(u, deep), z = u === a ? side(y, x) : side(x, y); k.pane(body, z, 0, z.long, G - 1.5, FLOOR - 0.1, 0); } void w; }

  // ---------- The stairs, between two walls that step down to the sidewalk ----------
  if (d.simple) { const [a, b] = S(0.62, 2.72); ramp(d, f, STEP, a, b, [0, FLOOR], [FRONT - STAIRS, G]); for (const u of [a - 0.28, b]) ramp(d, f, h.stair, u, u + 0.28, [0, FLOOR + 0.4], [FRONT - STAIRS, G + 0.4]); } else { const [a, b] = S(0.62, 2.72), n = 14, run = (FRONT - STAIRS) / n, rise = (FLOOR - G) / n; for (let i = 0; i < n; i++) k.block(h.no === 716 ? "concrete #cfc9bd" : STEP, f, a, b, G - 1, FLOOR - i * rise, i * run, (i + 1) * run);
    for (const [x, y] of [[a - 0.28, a], [b, b + 0.28]]) { const parts = 7, l = FRONT - STAIRS + 0.15; for (let i = 0; i < parts; i++) { const y1 = FLOOR + 0.42 - ((i + 0.5) / parts) * (FLOOR - G); d.curb(h.stair, f, x, y, G - 1, y1, (i * l) / parts, ((i + 1) * l) / parts); } k.block(h.stair, f, x - 0.05, y + 0.05, G - 1, G + 0.95, l - 0.38, l); k.block(trim, f, x - 0.09, y + 0.09, G + 0.95, G + 1.03, l - 0.42, l + 0.04); d.bar(DARK, [...f.plan((x + y) / 2, 0), FLOOR + 1], [...f.plan((x + y) / 2, l - 0.2), G + 1.25], 0.035); for (let i = 0; i <= 5; i++) { const q = i / 5; k.block(DARK, f, (x + y) / 2 - 0.015, (x + y) / 2 + 0.015, FLOOR + 0.2 + (G + 0.4 - FLOOR) * q, FLOOR + 1 + (G + 1.25 - FLOOR - 1) * q, q * (l - 0.2) - 0.015, q * (l - 0.2) + 0.015); } }
  }
}

/** The larger house on the corner of Grove Street, where the builder lived. It has a round turret, gables to the north and a glass vestibule. */
function corner(d) {
  const { k } = d, t = tools(d), body = "paint #414d69", trim = "paint #c3c6ca", wine = "paint #6b2b36", sash = "paint #c3c6ca", E = 72, G = 59.5, MID = 68.6, LOW = 65.1;
  const [u0, u1, v0, v1] = [-0.8, 14.1, 24.55, 33.2], plan = box(u0, u1, v0, v1);
  const level = (g, list, a = 0, b = g.long) => { const hs = list.map(([c, w, y0, y1]) => t.window(g, c, w, y0, y1, sash)), up = hs.filter((o) => o.y0 > MID), mid = hs.filter((o) => o.y0 > LOW && o.y0 < MID), low = hs.filter((o) => o.y0 < LOW); t.boards(body, g, a, b, G, LOW, low); t.boards(body, g, a, b, LOW, MID, mid); k.wall(body, g, a, b, MID, E - 0.2, 0, up);
    // Shingles cut like fish scales cover the upper floor.
    for (let y = MID + 0.3, n = 0; y < E - 1; y += 0.3, n++) for (let u = a + 0.12 + (n % 2) * 0.15; u < b - 0.25; u += 0.3) if (!up.some((o) => u + 0.3 > o.u0 - 0.15 && u < o.u1 + 0.15 && y + 0.3 > o.y0 - 0.15 && y < o.y1 + 0.2)) k.block(body, g, u + 0.02, u + 0.26, y, y + 0.24, 0, 0.025);
    for (const o of hs) t.frame(g, o, trim, 0.13); bands(g, a, b); };
  const bands = (g, a, b, ends = [0, 0]) => { k.block(trim, g, a, b, LOW - 0.12, LOW + 0.12, 0, 0.09); k.block(wine, g, a, b, MID - 0.32, MID - 0.04, 0, 0.06); d.cornice(g, a, b, MID + 0.16, { out: 0.2, h: 0.24, m: trim, ends }); k.block(trim, g, a, b, E - 0.78, E - 0.3, 0, 0.04); for (let u = a + 0.24; u < b - 0.15; u += 0.4) k.hoop(body, g, [u, E - 0.56], [[0.15, 0.04], [0.15, 0.07], [0.09, 0.07], [0.09, 0.04]], 8); d.cornice(g, a, b, E, { out: 0.42, h: 0.32, m: trim, ends }); };
  const [s, e, n, w] = around(plan);
  level(w, [[2.05, 0.95, 69.5, 71.05], [4.05, 0.6, 66.4, 67.5]]); level(n, [[2.6, 0.7, 66.2, 68], [8.6, 0.8, 66.2, 67.6], [4.3, 0.8, 69.5, 71.05], [6.9, 0.9, 69.5, 71.05], [8.0, 0.9, 69.5, 71.05], [11.6, 0.6, 69.5, 71.05], [4.5, 0.8, 62.4, 64.3], [11.4, 0.6, 62.6, 64.2]]); level(e, [[2.2, 1, 66, 67.8], [6.2, 1, 69.5, 71]]);
  k.pane(body, s, 0, s.long, G, E - 0.2, 0); d.cornice(s, 0, s.long, E, { out: 0.2, h: 0.3, m: trim }); { const q = [n.long - 7.4, n.long - 6]; k.block(DARK, n, q[0], q[1], G, 63.6, 0, 0.03); }
  // The roof: a long hip with a higher one behind it, and gables to the north.
  const over = 0.4, x = [u0 - over, u1 + over], y = [v0 - 0.2, v1 + over], c = 29.1, z = 76; d.roof(GRAY, [x[0], y[0], E], [x[1], y[0], E], [11.6, c, z + 0.35], [3.6, c, z - 0.1]); d.roof(GRAY, [x[1], y[1], E], [x[0], y[1], E], [3.6, c, z - 0.1], [11.6, c, z + 0.35]); d.roof(GRAY, [x[0], y[1], E], [x[0], y[0], E], [3.6, c, z - 0.1]); d.roof(GRAY, [x[1], y[0], E], [x[1], y[1], E], [11.6, c, z + 0.35]);
  for (const [m, r, high] of [[4.6, 1.9, 75.3], [12.3, 2.3, 75.25]]) { const g = side([u1, v1 + 0.15], [u0, v1 + 0.15]), a = u1 - m; k.slab(body, g, orient([[a - r, E], [a + r, E], [a, high]]), -0.3, 0); for (const q of [-1, 1]) { t.beam(trim, g, [a + q * (r + 0.15), E - 0.1], [a, high + 0.08], 0.2, -0.2, 0.3); d.roof(GRAY, [m + q * (r + 0.2), v1 + 0.45, E - 0.05], [m, v1 + 0.45, high + 0.14], [m, c + 0.9, high + 0.14], [m + q * (r + 0.2), c + 2.8, E - 0.05]); } k.block(trim, g, a - 0.45, a + 0.45, E + 0.65, E + 1.75, 0, 0.08); k.pane(GLASS, g, a - 0.32, a + 0.32, E + 0.78, E + 1.6, 0.085); t.finial(trim, [m, v1 + 0.4], high + 0.1, 0.7); }
  // The turret on the corner next to number 720.
  const [cu, cv, r] = [-0.35, 26.9, 1.95], ring = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI; return [cu + r * cos(a), cv + r * sin(a)]; });
  for (const g of around(ring)) { const west = g.out[0] < -0.3, m = g.long / 2, hs = west ? [t.window(g, m, 0.86, 69.5, 71.05, sash), t.window(g, m, 0.86, 65.9, 67.9, sash), t.window(g, m, 0.8, 63, 64.4, sash)] : []; k.wall(body, g, 0, g.long, G, E - 0.2, 0, hs); for (const o of hs) t.frame(g, o, trim, 0.1); bands(g, 0, g.long, [0.41, 0.41]); for (const u of [0.06, g.long - 0.06]) k.block(trim, g, u - 0.07, u + 0.07, LOW, E - 0.3, 0, 0.07); if (west) k.block(trim, g, 0.12, g.long - 0.12, 68.8, 69.3, 0, 0.05); }
  k.turned(GRAY, cu, cv, [[2.45, E], [2.35, E + 0.12], [1.5, E + 1.75], [0.7, E + 3.5], [0.05, E + 4.7]], 16); t.finial(trim, [cu, cv], E + 4.65, 1.1);
  // The vestibule beside the front door, with a balcony on its roof.
  const hall = box(-2.3, u0, 30.35, 32.9); for (const [i, g] of around(hall).entries()) { if (i === 1) continue; const west = i === 3, big = i === 0 ? d.hole(g, g.long / 2, 0.95, 65.2, 67.5, { deep: 0.08, fill: d.plain("paint #7d2430") }) : t.window(g, g.long / 2, g.long - 0.8, 65.6, 67.7, sash, { fill: d.plain(GLASS) }); k.wall(body, g, 0, g.long, G, MID, 0, [big]); t.frame(g, big, trim, 0.14); for (const u of [0.12, g.long - 0.12]) k.block(trim, g, u - 0.12, u + 0.12, LOW, MID - 0.3, 0, 0.08); k.block(trim, g, 0, g.long, LOW - 0.12, LOW + 0.1, 0, 0.12); k.block(wine, g, 0, g.long, MID - 0.55, MID - 0.25, 0, 0.07); d.cornice(g, 0, g.long, MID + 0.05, { out: 0.3, h: 0.3, m: trim, ends: [1, 1] }); d.balustrade(g, 0, g.long, MID + 0.05, MID + 0.75, { m: trim, every: 1.4, d0: -0.2, d1: -0.05, gap: 0.22 }); if (west) k.slab(trim, g, [[g.long / 2 - 0.8, MID + 0.05], [g.long / 2 + 0.8, MID + 0.05], [g.long / 2, MID + 0.45]], 0, 0.3); }
  k.lid(trim, hall, MID + 0.06);
  { const g = side([-2.3, 30.3], [-2.3, 28.9]), top = 65.1; if (d.simple) { k.block(STEP, g, 0, g.long, G, top, -1.5, 0); ramp(d, g, STEP, 0, g.long, [0, top], [12 * 0.26, top - 12 * 0.21]); } else for (let i = 0; i < 13; i++) k.block(STEP, g, 0, g.long, G, top - i * 0.21, i ? (i - 1) * 0.26 : -1.5, i * 0.26); for (const u of [-0.12, g.long]) d.curb(body, g, u, u + 0.14, G, 63.4, -1.4, 3.2); }
  // The back, with its own bay, and the wall around the front garden.
  const rear = [[u1, 27.4], [15.6, 27.4], [15.6, 28.9], [16.5, 28.9], [16.5, 31.8], [15.6, 31.8], [15.6, v1], [u1, v1]]; for (const [i, g] of around(rear).entries()) { if (i === 7 || g.long < 0.2) continue; const hs = g.long > 1.3 ? [[66, 67.8], [69.5, 71]].map(([a, b]) => t.window(g, g.long / 2, min(1.1, g.long - 0.6), a, b, sash)) : []; k.wall(body, g, 0, g.long, G - 1, E - 0.6, 0, hs); for (const o of hs) t.frame(g, o, trim, 0.1); k.block(trim, g, 0, g.long, MID - 0.2, MID, 0, 0.08); d.cornice(g, 0, g.long, E - 0.5, { out: 0.25, h: 0.3, m: trim }); } k.lid(GRAY, rear, E - 0.5);
  for (const g of [side([-5.3, 33.4], [-5.3, 30.6]), side([-5.3, 28.6], [-5.3, 24.2]), side([-0.8, 33.4], [-5.3, 33.4])]) { d.curb(body, g, 0, g.long, G - 1, 62.9, -0.22, 0); d.curb(DARK, g, 0, g.long, 63.6, 63.65, -0.13, -0.09); for (let u = 0.1; u < g.long; u += 0.18) k.block(DARK, g, u - 0.012, u + 0.012, 62.9, 63.75, -0.12, -0.1); }
}

/** Low dormers on two of the roofs: [u0, u1, v0, v1, the foot of the walls, top, color, roof]. */
const DORMERS = [[3.6, 7, -13.4, -12, 74.8, 77.1, HOUSES[0].body, GRAY], [3.5, 7, 15.3, 16.45, 72.8, 74.75, HOUSES[4].body, GRAY]];


// painted-ladies.json holds the outlines, and the chimneys and flues that stand clear of the roofs in the scan as [u, v, width, foot, top, kind].
const NOTES = "Plans, roofs, gables and chimneys are measured from the 2023 USGS laser scan. The fronts and colors follow openly licensed photos of 2008 to 2026, listed in SOURCES.md. The backs, the carved patterns, the front doors and the garden of 722 are estimated. Number 714 keeps the garage seen in 2022, although the city has approved its removal.";
const ID = "painted-ladies", { outlines: IDS, flats: FLATS, stacks: STACKS } = JSON.parse(readFileSync(new URL("painted-ladies.json", import.meta.url), "utf8")), main = "w261412900";

/**
 * The map had a plain model of the seven houses together with a few of their neighbors, from Slop San Francisco. The neighbors stay, as a model of their own.
 * That model stood about 5 m northwest of OpenStreetMap's outlines, so the neighbors move by SHIFT, in the plan's own meters.
 */
const SHIFT = [3.1, -4.5];
if (process.argv[2] && process.argv[2] !== "--save") {
  const scene = json("scene.json"), old = scene.models.find((m) => m.name === ID && !m.id);
  if (old) {
    const [east, north] = project(json("place.json").center).exact({ lat: AT[0], lon: AT[1] }).map((v) => v / 2), c = cos((TURN * PI) / 180), s = sin((TURN * PI) / 180), spots = [], corners = [], numbers = new Map(), group = [];
    // Corners are tenths of a meter, each written as the difference from the one before it.
    for (let i = 0, p = [0, 0, 0]; i < old.corners.length; i += 3) { spots.push((p = p.map((v, k) => v + old.corners[i + k]))); group.push(i / 3); }
    const plan = ([e, , n]) => { const x = e / 10 - east, y = n / 10 - north; return [x * c + y * s + SHIFT[0], y * c - x * s + SHIFT[1]]; }, root = (i) => { while (group[i] !== i) i = group[i]; return i; };
    const threes = ([, , ...f]) => Array.from({ length: f.length / 3 }, (_, i) => f.slice(i * 3, i * 3 + 3)), extent = new Map();
    for (const t of old.faces.flatMap(threes)) for (const i of t) group[root(i)] = root(t[0]);
    spots.forEach((p, i) => { const [u, v] = plan(p), r = extent.get(root(i)) ?? [u, u, v, v]; extent.set(root(i), [min(r[0], u), max(r[1], u), min(r[2], v), max(r[3], v)]); });
    // A building goes when its middle lies in the row, with the shed behind it.
    const ours = ([i]) => { const [a, b, e, f] = extent.get(root(i)), u = (a + b) / 2, v = (e + f) / 2; return u < 18 && v > -19.5 && v < 34; };
    const number = (i) => { if (!numbers.has(i)) { const [u, v] = SHIFT, [x, y, z] = spots[i]; numbers.set(i, corners.length); corners.push([round(x + 10 * (u * c - v * s)), y, round(z + 10 * (u * s + v * c))]); } return numbers.get(i); };
    const faces = old.faces.map((f) => [f[0], f[1], ...threes(f).filter((t) => !ours(t)).flat().map(number)]).filter((f) => f.length > 2), count = (list) => list.reduce((n, f) => n + (f.length - 2) / 3, 0);
    scene.models.push({ ...old, name: "alamo-square-neighbors", corners: corners.flatMap((p, i) => p.map((v, k) => v - (corners[i - 1]?.[k] ?? 0))), faces }); writeFileSync(new URL("scene.json", places), JSON.stringify(scene)); console.log(`Neighbors kept: ${count(faces)} of ${count(old.faces)} triangles`);
  }
}

const zero = process.argv[2] === "--save" ? 0 : ground() - LIFT, row = (d) => {
  for (const h of HOUSES) lady(d, h); corner(d);
  for (const [u0, u1, v0, v1, foot, top, wall, roof] of DORMERS) { d.box(wall, u0, u1, v0, v1, foot, top - 0.1); d.box(roof, u0 - 0.1, u1 + 0.1, v0 - 0.1, v1 + 0.1, top - 0.1, top); }
  for (const [u, v, w, foot, top, kind] of STACKS) if (kind === "flue") d.k.turned(FLUE, u, v, [[w / 2, foot], [w / 2, top - 0.25], [w * 0.75, top - 0.22], [w * 0.75, top], [0.02, top + 0.05]], 10); else { d.box(kind === "brick" ? BRICK : "stone #6b625c", u - w / 2, u + w / 2, v - w / 2, v + w / 2, foot, top - 0.15); d.box(FLUE, u - w / 2 - 0.06, u + w / 2 + 0.06, v - w / 2 - 0.06, v + w / 2 + 0.06, top - 0.15, top); }
};
const simple = london(), folder = mkdtempSync(join(tmpdir(), "ladies-")), plain = join(folder, "plain.glb");
simple.simple = true; row(simple); simple.lower(zero); simple.turn(TURN); writeFileSync(plain, simple.save());
await landmark(row, { id: ID, name: "Painted Ladies", at: AT, turn: TURN, zero, plain, building: main, replaces: Object.keys(IDS).filter((i) => i !== main), terrainFit: true, by: "andyszy", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/painted-ladies.mjs", license: "MIT", credit: "3D drawing of the Painted Ladies, from the USGS 3D Elevation Program, OpenStreetMap and photos on Wikimedia Commons", notes: NOTES });
rmSync(folder, { recursive: true });

if (process.argv[2] && process.argv[2] !== "--save") {
  // The map took a few roofs here for treetops. One of these trees stood 26 meters tall in the apartment block south of the row.
  const { to } = project(json("place.json").center), taken = [...Object.values(IDS), FLATS].map((r) => r.map(([lat, lon]) => to({ lat, lon }))), file = new URL("trees.bin", places), b = readFileSync(file), trees = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), kept = [];
  for (let i = 0; i < trees.length; i += 3) if (!taken.some((r) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([x, y]) => inside([trees[i] + x, trees[i + 1] + y], r)))) kept.push(trees[i], trees[i + 1], trees[i + 2]);
  if (kept.length < trees.length) { writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer)); console.log(`Trees taken away: ${(trees.length - kept.length) / 3}`); }
}
