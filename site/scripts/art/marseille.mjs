// Draws Marseille's landmarks: Notre-Dame de la Garde with the fort it stands on, the colonnade of Palais Longchamp, and Château d'If.
//   node site/scripts/art/marseille.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. Run it again after "npm run new", which takes the models off the map.
// The plan, the terraces, the roofs and the tops of the tower, the dome and the statue are measured from IGN's LiDAR HD surface model (Licence Ouverte 2.0). Storeys, windows, stripes, ornaments and colors are estimated by eye from openly licensed photos, listed in places/fr/marseille/SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry as plainMasonry, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3]; if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
mkdirSync(folder, { recursive: true });
const PLACE = new URL("../../../places/fr/marseille", import.meta.url).pathname, { PI, cos, sin, hypot, abs, min } = Math;

/** The shared tools, with bars whose faces point outward. */
function masonry() {
  const k = plainMasonry(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return k;
}

const WHITE = "stone #e0d6c3", TRIM = "stone #d5c9b3", GREEN = "stone #5d6a66", RED = "stone #b27a63", ROOF = "stone #c6bca9", DOME = "stone #a89d8b", RIB = "stone #cabfab", GLASS = "glass #26343f", GOLD = "gold #dba83a", FORT = "ashlar #bba98a", PAVING = "stone #cfc5b4", DARK = "paint #3a3733";

/** Notre-Dame de la Garde. East is along the nave, away from the tower, and zero is the tower's middle on the map's ground, 141.8 m above the sea. */
function garde() {
  const k = masonry(), { s } = k, SEA = 141.8, z = (sea) => sea - SEA, FLOOR = z(155);
  const hole = (u, w, y0, y1, o) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.35, ...o });
  /** Green and white courses on a flat strip that stands out from a side. */
  const courses = (f, u0, u1, y0, y1, d0, d1, step = 0.62) => { const n = Math.max(1, Math.round((y1 - y0) / step)), h = (y1 - y0) / n; for (let i = 0; i < n; i++) k.block(i % 2 ? GREEN : WHITE, f, u0, u1, y0 + i * h, y0 + (i + 1) * h, d0, d1); };
  /** The stones of a round arch, green and white in turn, or all in one color. */
  const arch = (f, u, y, r0, r1, d, n = 15, back = 0.25, only) => {
    const at = (r, i, e) => { const a = PI - (i / n) * PI; return f.at(u + r * cos(a), y + r * sin(a), e); };
    for (let i = 0; i < n; i++) { const m = only ?? (i % 2 ? GREEN : WHITE); s.quad(m, at(r0, i, d), at(r0, i + 1, d), at(r1, i + 1, d), at(r1, i, d)); s.quad(m, at(r1, i, d), at(r1, i + 1, d), at(r1, i + 1, d - back), at(r1, i, d - back)); s.quad(m, at(r0, i + 1, d), at(r0, i, d), at(r0, i, d - back), at(r0, i + 1, d - back)); }
  };
  const glass = (f, bars = 1) => (h, d) => { k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, d); for (let i = 1; i <= bars; i++) { const u = h.u0 + ((h.u1 - h.u0) * i) / (bars + 1); k.pane(DARK, f, u - 0.04, u + 0.04, h.y0, h.y1 - 0.15, d + 0.03); } for (let y = h.y0 + 1; y < h.y1 - 0.5; y += 1) k.pane(DARK, f, h.u0, h.u1, y - 0.03, y + 0.03, d + 0.03); };
  const column = (x, n, y0, y1, r, m = RED, sides = 8) => { k.turned(m, x, n, [[r, y0 + 0.3], [r * 0.9, y1 - 0.45]], sides); k.turned(TRIM, x, n, [[r * 1.5, y0], [r * 1.5, y0 + 0.18], [r, y0 + 0.3]], sides); k.turned(TRIM, x, n, [[r, y1 - 0.45], [r * 1.6, y1 - 0.12], [r * 1.6, y1]], sides); };
  const cornice = (plan, y, out = 0.45, m = TRIM) => { k.ledge(m, plan, [[0, y - 0.55], [out * 0.5, y - 0.35], [out, y - 0.2], [out, y], [-0.2, y]]); };
  /** A pierced stone rail: thin posts with a row of small arches, drawn as gaps. */
  const rail = (f, u0, u1, y, tall, d) => { k.block(TRIM, f, u0, u1, y, y + 0.16, d - 0.25, d); k.block(TRIM, f, u0, u1, y + tall - 0.2, y + tall, d - 0.28, d + 0.03); const n = Math.max(1, Math.round((u1 - u0) / 0.75)), w = (u1 - u0) / n; for (let i = 0; i <= n; i++) { const wide = i % 4 ? 0.13 : 0.3; k.block(TRIM, f, Math.max(u0, u0 + i * w - wide / 2), min(u1, u0 + i * w + wide / 2), y + 0.16, y + tall - 0.2, d - 0.22, d - 0.02); } };

  // The church.
  const mid = 0, NAVE = [4, 26.6], AISLE = 8.3;
  {
    // The aisles, with three great arches on each side.
    const top = z(168.2), plan = box(NAVE[0], NAVE[1], mid - AISLE, mid + AISLE), all = sides(plan);
    for (const f of [all[0], all[2]]) {
      const w = f.long / 2, bay = (f.long - 2.2) / 3, mids = [-1, 0, 1].map((i) => i * bay + (f === all[0] ? 0.6 : -0.6));
      k.wall(WHITE, f, -w, w, FLOOR - 0.5, top, 0, mids.map((u) => hole(u, 5.4, FLOOR + 1, FLOOR + 10.6, { arch: true, deep: 0.55, fill: (h, d) => { const c = (h.u0 + h.u1) / 2; k.wall(WHITE, f, h.u0, h.u1, h.y0, h.y1, d, [hole(c, 1.7, FLOOR + 3.4, FLOOR + 7.6, { arch: true, fill: glass(f, 2) })]); arch(f, c, FLOOR + 6.75, 0.95, 1.4, d + 0.12, 9, 0.12); } })));
      for (const u of mids) arch(f, u, FLOOR + 7.9, 2.7, 3.45, 0.14, 21);
      for (const u of [mids[0] - bay / 2, mids[0] + bay / 2, mids[1] + bay / 2, mids[2] + bay / 2]) courses(f, Math.max(-w, u - 0.62), min(w, u + 0.62), FLOOR, FLOOR + 8, 0, 0.3);
      k.block(TRIM, f, -w, w, FLOOR, FLOOR + 1, 0, 0.42);
      k.block(GREEN, f, -w, w, top - 1.5, top - 1.05, 0, 0.06);
      k.mould(TRIM, f, -w, w, [[0, top - 0.6], [0.25, top - 0.4], [0.5, top - 0.2], [0.5, top], [-0.2, top]]);
      rail(f, -w + 0.2, w, top, 1.15, 0.35);
    }
    k.wall(WHITE, all[3], -AISLE, AISLE, FLOOR - 0.5, top, 0);
    k.lid(ROOF, plan, top - 0.02);
    // The square ends beside the tower, a little higher than the aisles.
    for (const side of [-1, 1]) {
      const y0 = side < 0 ? mid - AISLE - 0.35 : mid + 4.3, p = box(3.4, 6.3, y0, y0 + 4.35);
      for (const f of sides(p)) { const w = f.long / 2; k.pane(WHITE, f, -w, w, FLOOR - 0.5, z(170.6), 0); courses(f, -w, -w + 0.8, FLOOR, z(169.6), 0, 0.12); courses(f, w - 0.8, w, FLOOR, z(169.6), 0, 0.12); }
      cornice(p, z(170.9)); k.lid(ROOF, p, z(170.9));
    }
    // The nave over the aisles, with its low stone roof.
    const high = box(NAVE[0] - 0.5, NAVE[1] + 1, mid - 4.7, mid + 4.7), eave = z(172.1), ridge = z(174.5);
    for (const f of sides(high)) k.pane(WHITE, f, -f.long / 2, f.long / 2, top - 0.1, eave, 0);
    for (const f of [sides(high)[0], sides(high)[2]]) { k.block(GREEN, f, -f.long / 2, f.long / 2, eave - 1.35, eave - 0.95, 0, 0.05); k.row(TRIM, f, -f.long / 2, f.long / 2, 0.8, 0.35, eave - 0.6, eave - 0.2, 0, 0.35); k.block(TRIM, f, -f.long / 2, f.long / 2, eave - 0.2, eave + 0.05, 0, 0.5); }
    const [x0, x1] = [NAVE[0] - 0.5, 31], gable = (x) => [[x, eave, -(mid - 5.1)], [x, eave, -(mid + 5.1)], [x, ridge, -mid]];
    const [a, b, c] = gable(x0), [d, e, g] = gable(x1);
    s.quad(ROOF, a, d, g, c); s.quad(ROOF, e, b, c, g); s.tri(WHITE, a, c, b);
  }
  // The transept, with a gable, a round window and a pair of windows on each side.
  const CROSS = 31.9, WIDE = 5.6, tm = 0, LONG = 9.1, eave = z(171.4), ridge = z(174.7);
  {
    const plan = box(CROSS - WIDE, CROSS + WIDE, tm - LONG, tm + LONG), all = sides(plan);
    for (const f of [all[0], all[2]]) {
      k.wall(WHITE, f, -WIDE, WIDE, FLOOR - 0.5, eave, 0, [hole(0, 6.6, FLOOR + 1, FLOOR + 14.2, { arch: true, deep: 0.55, fill: (h, d) => {
        k.wall(WHITE, f, h.u0, h.u1, h.y0, h.y1, d, [-1.05, 1.05].map((u) => hole(u, 1.5, FLOOR + 3.6, FLOOR + 8.4, { arch: true, fill: glass(f) })));
        for (const u of [-1.05, 1.05]) arch(f, u, FLOOR + 7.65, 0.8, 1.05, d + 0.1, 7, 0.1);
        const r = Array.from({ length: 20 }, (_, i) => [1.05 * cos((i / 20) * 2 * PI), FLOOR + 11.1 + 1.05 * sin((i / 20) * 2 * PI)]); k.slab(GLASS, f, r, d, d + 0.05);
        k.hoop(TRIM, f, [0, FLOOR + 11.1], [[1.4, d + 0.02], [1.4, d + 0.16], [1.0, d + 0.16], [1.0, d + 0.05]], 24);
        for (let i = 0; i < 4; i++) { const g = (i / 4) * PI; s.bar(TRIM, f.at(-cos(g), FLOOR + 11.1 - sin(g), d + 0.1), f.at(cos(g), FLOOR + 11.1 + sin(g), d + 0.1), 0.12); }
      } })]);
      arch(f, 0, FLOOR + 10.9, 3.3, 4.1, 0.14, 23);
      for (const q of [-1, 1]) courses(f, q < 0 ? -WIDE : WIDE - 1.25, q < 0 ? -WIDE + 1.25 : WIDE, FLOOR, FLOOR + 11, 0, 0.32);
      k.block(TRIM, f, -WIDE, WIDE, FLOOR, FLOOR + 1, 0, 0.45);
      k.slab(WHITE, f, [[-WIDE, eave], [WIDE, eave], [0, ridge]], -0.4, 0);
      for (const q of [-1, 1]) s.bar(TRIM, f.at(q * (WIDE + 0.5), eave - 0.1, 0.1), f.at(0, ridge + 0.18, 0.1), 0.8, 0.45);
      k.row(TRIM, f, -WIDE, WIDE, 0.7, 0.3, eave - 0.45, eave - 0.1, 0, 0.3);
    }
    for (const f of [all[1], all[3]]) { k.pane(WHITE, f, -LONG, LONG, FLOOR - 0.5, eave, 0); for (const q of [-1, 1]) courses(f, q < 0 ? -LONG : LONG - 1, q < 0 ? -LONG + 1 : LONG, FLOOR, FLOOR + 11, 0, 0.2); k.block(TRIM, f, -LONG, LONG, eave - 0.2, eave + 0.05, 0, 0.45); }
    const A = (x, y, n) => [x, y, -n];
    s.quad(ROOF, A(CROSS - WIDE - 0.4, eave, tm + LONG), A(CROSS - WIDE - 0.4, eave, tm - LONG), A(CROSS, ridge, tm - LONG), A(CROSS, ridge, tm + LONG));
    s.quad(ROOF, A(CROSS + WIDE + 0.4, eave, tm - LONG), A(CROSS + WIDE + 0.4, eave, tm + LONG), A(CROSS, ridge, tm + LONG), A(CROSS, ridge, tm - LONG));
  }
  // The dome: eight sides with a window and two red columns each, under 32 ribs.
  {
    const cx = CROSS + 0.1, cn = 0, R = 5.35, eight = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI; return [cx + r * cos(a), cn + r * sin(a)]; });
    const y0 = z(172), y1 = z(175.3), y2 = z(181.2), spring = z(181);
    s.skin(WHITE, [lift(eight(R + 0.35), y0), lift(eight(R + 0.35), y1)]); cornice(eight(R + 0.35), y1 + 0.1, 0.3);
    for (const f of sides(eight(R))) {
      const w = f.long / 2;
      k.wall(WHITE, f, -w, w, y1, y2, 0, [hole(0, 1.25, y1 + 0.9, y1 + 4.7, { arch: true, deep: 0.3, fill: glass(f) })]);
      k.block(GREEN, f, -w, w, y1 + 0.1, y1 + 0.5, 0, 0.08);
      arch(f, 0, y1 + 4.05, 1.2, 1.65, 0.3, 11, 0.3);
      for (const q of [-1, 1]) { courses(f, q < 0 ? -w : w - 0.4, q < 0 ? -w + 0.4 : w, y1 + 0.5, y1 + 4.1, 0, 0.28, 0.5); const [x, , n] = f.at(q * (w - 0.72), 0, 0.12); column(x, -n, y1 + 0.5, y1 + 4.1, 0.17, RED, 6); }
      k.slab(WHITE, f, [[-w, y2 - 0.4], [w, y2 - 0.4], [0, y2 + 1.7]], -0.5, 0.22);
      for (const q of [-1, 1]) s.bar(TRIM, f.at(q * w, y2 - 0.3, 0.1), f.at(0, y2 + 1.85, 0.1), 0.55, 0.28);
    }
    const r0 = 4.85, tall = z(187.5) - spring, curve = (t) => [r0 * cos((t * PI) / 2) ** 0.92, spring + tall * sin((t * PI) / 2)], steps = Array.from({ length: 11 }, (_, i) => curve((i / 10) * 0.93));
    k.turned(DOME, cx, cn, steps, 32);
    for (let i = 0; i < 32; i++) { const a = ((i + 0.5) / 32) * 2 * PI; for (let j = 0; j + 1 < steps.length; j++) { const at = ([r, y]) => [cx + (r + 0.03) * cos(a), y, -(cn + (r + 0.03) * sin(a))]; s.bar(RIB, at(steps[j]), at(steps[j + 1]), 0.32 * (1 - j * 0.055), 0.3); } }
    const top = steps.at(-1)[1];
    k.turned(TRIM, cx, cn, [[0.75, top - 0.1], [0.8, top + 0.2], [0.4, top + 0.45], [0.32, top + 0.9], [0.55, top + 1.1], [0.6, top + 1.4], [0.45, top + 1.7], [0.1, top + 1.9]], 12);
    const c0 = top + 1.8; s.bar(GOLD, [cx, c0, -cn], [cx, c0 + 2.5, -cn], 0.12); s.bar(GOLD, [cx, c0 + 1.75, -cn - 0.75], [cx, c0 + 1.75, -cn + 0.75], 0.12);
  }
  // The choir: a low, plain block. Its south side has the door of the office and a barred window, each under a small arch and a stone grille. No photo shows the other two sides, so they stay plain.
  {
    const p = box(CROSS + WIDE, 46.2, -8.2, 8.2), top = z(161.3), all = sides(p), WOOD = "paint #4b3527";
    const low = [hole(-2.6, 0.95, FLOOR, FLOOR + 2.15, { fill: (h, d) => k.pane(WOOD, all[0], h.u0, h.u1, h.y0, h.y1, d) }), hole(0.3, 1.25, FLOOR + 0.7, FLOOR + 2.3, { fill: glass(all[0], 4) }), hole(-2.6, 0.75, FLOOR + 4.2, FLOOR + 4.75, { fill: (h, d) => k.pane(DARK, all[0], h.u0, h.u1, h.y0, h.y1, d) }), hole(0.3, 1.3, FLOOR + 4.2, FLOOR + 4.85, { fill: (h, d) => k.pane(DARK, all[0], h.u0, h.u1, h.y0, h.y1, d) })];
    all.forEach((f, i) => { const w = f.long / 2; k.wall(WHITE, f, -w, w, FLOOR - 0.5, top, 0, i ? [] : low); });
    for (const [u, r] of [[-2.6, 0.6], [0.3, 0.8]]) arch(all[0], u, FLOOR + 2.4, r, r + 0.26, 0.14, 11, 0.14, TRIM);
    cornice(p, top + 0.1, 0.3); k.lid(ROOF, p, top + 0.1);
    // The apse: a round wall with five blind arches on red columns, two green belts, a row of blocks and a crest of small points.
    const cx = CROSS + WIDE - 0.2, R = 4.35, yt = z(167.3), N = 15, ring = (n) => Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + (i / n) * PI; return [cx + R * cos(a), R * sin(a)]; }), half = ring(N), a0 = top + 1.75, spring = top + 3.7;
    for (const f of sides(half).slice(0, N)) {
      const w = f.long / 2;
      k.pane(WHITE, f, -w, w, top, yt, 0);
      for (const [y, tall] of [[top + 1.1, 0.4], [yt - 0.42, 0.32]]) k.block(GREEN, f, -w, w, y, y + tall, 0, 0.05);
      k.block(TRIM, f, -0.15, 0.15, yt - 0.85, yt - 0.48, 0, 0.26);
      k.slab(TRIM, f, [[-0.4, yt + 0.12], [0.4, yt + 0.12], [0.28, yt + 0.42], [0, yt + 0.72], [-0.28, yt + 0.42]], 0.12, 0.3);
    }
    for (const f of sides(ring(5)).slice(0, 5)) {
      arch(f, 0, spring, 0.72, 1.04, 0.36, 11, 0.4);
      for (const q of [-1, 1]) { const [x, , n] = f.at(q * 0.88, 0, 0.24); column(x, -n, a0, spring, 0.12, RED, 6); }
    }
    k.ledge(TRIM, half, [[0, yt - 0.12], [0.4, yt], [0.4, yt + 0.14], [-0.2, yt + 0.14]]);
    const edge = half.map(([x, n]) => [x, yt + 0.1, -n]); for (let i = 0; i < N; i++) s.tri(ROOF, edge[i], edge[i + 1], [cx, z(169.2), 0]);
  }
  // The bell tower. The scan gives its width and its terrace. The storeys are placed by eye, from a level photo.
  {
    const H = 4.35, plan = box(-H, H, -H, H), S1 = z(161), SM = z(169.2), S2 = z(177.4), S3 = z(185.4), TOP = z(187);
    for (const f of sides(plan)) {
      const inner = H - 1.45, porch = f.out[0] < 0.9, spring = FLOOR + 3.2;
      // The porch is open to the front and to both sides, under a wide arch in two rings of green and white. The fourth side stands against the church.
      k.wall(WHITE, f, -H, H, FLOOR - 0.5, S1, 0, porch ? [hole(0, 3.4, FLOOR, spring + 1.7, { arch: true, deep: 1.3, fill: (h, d) => { k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1, d); arch(f, 0, spring, 1.25, 1.7, d + 0.5, 13, 0.5); } })] : []);
      if (porch) { arch(f, 0, spring, 1.75, 2.45, 0.16, 19); for (const q of [-1, 1]) k.block(TRIM, f, q < 0 ? -2.75 : 1.7, q < 0 ? -1.7 : 2.75, spring - 0.35, spring, 0, 0.24); }
      // Two storeys of five narrow arches. The middle one is a window with a balcony.
      for (const [a, b] of [[S1, SM], [SM, S2]]) {
        const w = (inner * 2) / 5, hs = [-2, -1, 0, 1, 2].map((i) => hole(i * w, w * 0.68, a + 1.5, a + 5.5, { arch: true, deep: i ? 0.22 : 0.4, fill: i ? (h, d) => k.pane(TRIM, f, h.u0, h.u1, h.y0, h.y1, d) : glass(f, 0) }));
        k.wall(WHITE, f, -H, H, a, b, 0, hs);
        k.block(TRIM, f, -0.75, 0.75, a + 1.2, a + 1.5, 0, 0.8); rail(f, -0.75, 0.75, a + 1.5, 0.9, 0.8);
        for (const u of [-1.6, 0, 1.6]) for (const [m, q, d] of [[TRIM, 0.48, 0.08], [DARK, 0.22, 0.1]]) k.slab(m, f, [[u - q, a + 7.05], [u, a + 7.05 - q], [u + q, a + 7.05], [u, a + 7.05 + q]], 0, d);
        k.block(GREEN, f, -inner, inner, a + 5.95, a + 6.3, 0, 0.05);
      }
      // The belfry: three tall arches with red columns and dark louvers.
      const w = (inner * 2) / 3;
      k.wall(WHITE, f, -H, H, S2, S3, 0, [-1, 0, 1].map((i) => hole(i * w, w * 0.8, S2 + 0.6, S2 + 6.6, { arch: true, deep: 0.8, fill: (h, d) => { k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1, d); for (let y = h.y0 + 0.5; y < h.y1 - 0.9; y += 0.95) k.block("slate #5b5a57", f, h.u0, h.u1, y, y + 0.14, d, d + 0.45); } })));
      for (const i of [-1, 0, 1]) arch(f, i * w, S2 + 6.6 - w * 0.4, w * 0.4, w * 0.5, 0.12, 9, 0.12);
      for (const i of [-0.5, 0.5]) { const [x, , n] = f.at(i * w, 0, 0.1); column(x, -n, S2 + 0.6, S2 + 6.6 - w * 0.4, 0.2, RED, 7); }
      k.block(GREEN, f, -H, H, S3 - 0.95, S3 - 0.55, 0, 0.08);
      // Striped piers at the corners, and a ledge between the storeys.
      for (const q of [-1, 1]) courses(f, q < 0 ? -H - 0.3 : H - 1.3, q < 0 ? -H + 1.3 : H + 0.3, FLOOR, S3 - 0.4, 0, 0.3);
      k.row(TRIM, f, -H, H, 0.62, 0.3, S3 - 0.5, S3 + 0.2, 0, 0.5);
    }
    for (const y of [S1, SM, S2]) k.ledge(TRIM, plan, [[0.3, y - 0.3], [0.5, y - 0.12], [0.5, y + 0.12], [0.3, y + 0.25]]);
    k.block(TRIM, sides(plan)[3], -H - 0.4, H + 0.4, FLOOR, FLOOR + 0.6, 0, 0.45);
    k.ledge(TRIM, plan, [[0.3, S3], [0.6, S3 + 0.3], [1, S3 + 0.8], [1, TOP], [-0.2, TOP]]); k.lid(PAVING, grow(plan, 0.2), TOP);
    for (const f of sides(grow(plan, 0.8))) { rail(f, -f.long / 2 + 1.1, f.long / 2 - 1.1, TOP, 1.3, 0); k.slab(TRIM, f, [[-0.5, TOP + 0.6], [0, TOP], [0.5, TOP + 0.6], [0.5, TOP + 1.8], [-0.5, TOP + 1.8]], -0.3, 0.15); }
    // An angel on each corner, with a trumpet raised outward, and the shield of the city in the middle of each rail.
    for (const a of [1, 3, 5, 7]) {
      const g = (a * PI) / 4, x = (H + 0.25) * Math.SQRT2 * cos(g), n = (H + 0.25) * Math.SQRT2 * sin(g), o = [cos(g), sin(g)], P = (out, side, y) => [x + o[0] * out - o[1] * side, y, -(n + o[1] * out + o[0] * side)];
      k.square(TRIM, x, n, [[0.85, TOP], [0.85, TOP + 1.7], [0.95, TOP + 1.8], [0.95, TOP + 2]]);
      k.turned(TRIM, x, n, [[0.62, TOP + 2], [0.5, TOP + 2.8], [0.36, TOP + 3.6], [0.46, TOP + 4.1], [0.4, TOP + 4.5], [0.14, TOP + 4.7]], 9);
      k.turned(TRIM, x, n, [[0.05, TOP + 4.65], [0.23, TOP + 4.8], [0.25, TOP + 5], [0.05, TOP + 5.25]], 8);
      for (const q of [-1, 1]) { s.bar(TRIM, P(-0.35, q * 0.2, TOP + 4.2), P(-0.75, q * 1.0, TOP + 4.75), 0.16, 0.65); s.bar(TRIM, P(-0.5, q * 0.45, TOP + 4.1), P(-0.7, q * 0.95, TOP + 2.9), 0.14, 0.6); }
      s.bar(TRIM, P(0.2, 0.1, TOP + 4.85), P(1.2, 0.1, TOP + 5.5), 0.15); s.bar(TRIM, P(0.1, 0.35, TOP + 4.2), P(0.75, 0.15, TOP + 5.1), 0.18);
    }
    // The round pedestal with its sixteen red columns.
    const y = TOP, c0 = y + 3.3, c1 = y + 8.2;
    k.turned(TRIM, 0, 0, [[3.5, y], [3.3, y + 1.2], [2.9, y + 1.4], [2.65, y + 2.5], [2.8, y + 2.8], [2.8, c0]], 24);
    k.turned(WHITE, 0, 0, [[1.55, c0], [1.55, c1]], 16);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; column(2.3 * cos(a), 2.3 * sin(a), c0, c1 - 0.5, 0.19, RED, 6); }
    k.turned(TRIM, 0, 0, [[2.25, c1 - 0.5], [2.6, c1 - 0.4], [2.6, c1], [2.95, c1 + 0.3], [2.95, c1 + 0.6], [2.2, c1 + 0.7], [1.95, c1 + 1.8], [1.7, c1 + 2], [1.6, c1 + 3.2], [1.85, c1 + 3.4], [1.85, y + 12]], 24);
    virgin(k, y + 12, z(210.2));
  }
  // The fort. Each terrace has the height the laser scan gives it, and a low wall around it.
  k.turn(-41.5);
  // Its walls lean in a little, with a ledge under the low wall. `openings` draws the windows that photos show on a side.
  const terrace = (m, plan, y0, y1, openings, wall = 0.9) => {
    const foot = grow(plan, 0.7), a = lift(foot, y0), b = lift(plan, y1);
    a.forEach((p, i) => { const j = (i + 1) % a.length; s.quad(m, p, a[j], b[j], b[i]); });
    if (y1 - y0 > 6) sides(plan).forEach((f, i) => { k.block(TRIM, f, -f.long / 2, f.long / 2, y1 - 0.55, y1 - 0.25, 0, 0.22); openings?.(f, i, y1); }); k.lid(PAVING, plan, y1); if (wall) k.ledge(m, plan, [[0, y1 - 0.2], [0, y1 + wall], [-0.45, y1 + wall], [-0.45, y1 - 0.02]]);
  };
  terrace(FORT, [[13.8, 29.9], [3.5, 17.7], [-1.0, 17.8], [-1.7, 11.3], [-12.1, 0.1], [-21.1, -1.5], [-30.9, -8.8], [-31.0, -11.8], [-10.1, -17.9], [-7.7, -20.0], [-7.8, -25.0], [-0.1, -32.8], [25.7, -55.4], [29.2, -55.5], [35.9, -47.8], [42.0, -47.4], [41.6, -27.9], [45.8, -20.1], [49.9, -18.2], [53.5, -13.8], [53.6, -10.8], [26.3, 13.5], [27.0, 17.6], [16.8, 29.7]], -6, z(152.3), (f, i, y) => {
    const opening = (u, w, from, to) => k.block(GLASS, f, u - w / 2, u + w / 2, y - from, y - to, 0, 0.24);
    if (i === 20) for (let j = 0; j < 6; j++) for (const q of [-0.55, 0.55]) opening((j - 2.5) * 5.6 + q, 0.85, 3, 1.7); // Six pairs on the long north-east side
    if (i === 22) { for (const u of [-5, -1.6, 0, 1.6, 5]) opening(u, 0.5, 2, 1.3); opening(0, 0.4, 5.6, 3.4); } // The north corner, to the north-east
    if (i === 0) for (let j = 0; j < 7; j++) opening((j - 3) * 2, 0.35, 2.5, 1.5); // The north corner, to the north-west
  });
  terrace(FORT, [[-30.0, -9.1], [-30.0, -11.5], [-10.1, -17.3], [-7.2, -19.5], [-7.3, -24.4], [-0.3, -23.6], [24.0, -45.1], [35.0, -45.4], [41.5, -46.5], [40.5, -29.4], [44.9, -20.2], [39.9, -15.4], [38.1, -10.3], [29.8, -2.6], [21.6, 4.7], [17.6, 8.4], [8.4, 17.1], [3.9, 17.2], [3.5, 12.2], [-7.4, 5.5], [-11.8, -0.5], [-21.2, -2.1]], z(151), FLOOR);
  // The low building beside the tower. Photos show narrow windows to the north-east and north-west, a wider one at the end of that side, and a large one to the south-east.
  // No photo shows the walls of the second one behind the apse, so it stays a plain block.
  const top0 = z(159.6), PALE = "stone #cfc6b5", slits = (f, n, from, to, top) => Array.from({ length: n }, (_, i) => hole(from + ((to - from) * (i + 0.5)) / n, 0.42, top - 2.3, top - 1.3, { deep: 0.25, fill: glass(f, 0) }));
  for (const [plan, top, windows] of [
    [[[16.4, 8.4], [25.0, 18.4], [15.4, 26.6], [6.9, 16.8]], top0, (f, i, w) => [[hole(-w + 2, 2.4, top0 - 2.9, top0 - 1.3, { deep: 0.25, fill: glass(f, 2) })], slits(f, 6, -w + 0.8, w - 0.8, top0), [...slits(f, 5, -w + 0.8, w - 2.4, top0), hole(w - 1.6, 1.2, top0 - 2.4, top0 - 1.2, { deep: 0.25, fill: glass(f, 1) })], []][i]],
    [[[31.9, -35.2], [31.6, -42.6], [39.7, -45.9], [41.0, -35.4], [37.1, -32.9]], z(158), () => []],
  ]) {
    sides(plan).forEach((f, i) => { const w = f.long / 2; k.wall(PALE, f, -w, w, z(151), top, 0, windows(f, i, w)); });
    cornice(plan, top + 0.1, 0.35, PALE); k.lid(PAVING, plan, top + 0.1); k.ledge(PALE, plan, [[0.1, top], [0.1, top + 0.8], [-0.35, top + 0.8], [-0.35, top + 0.1]]);
  }
  return k;
}

/** The gilded Virgin and Child, looking west along the nave's line. Rings are ellipses, wider from side to side than from front to back. */
function virgin(k, y0, y1) {
  const { s } = k, u = (y1 - y0) / 11.2, ring = (y, front, side, x = 0, n = 0, fold = 0, N = 20) => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * PI, r = 1 + fold * (i % 2 ? -1 : 1); return [x + front * r * cos(a) * u, y0 + y * u, -(n + side * r * sin(a) * u)]; });
  s.skin(GOLD, [ring(0, 1.35, 1.45), ring(0.35, 1.35, 1.45)]);
  s.skin(GOLD, [ring(0.3, 1.2, 1.4, 0, 0, 0.05), ring(1.6, 1.08, 1.3, 0, 0, 0.06), ring(3.4, 0.98, 1.22, 0, 0, 0.06), ring(5, 0.95, 1.25, -0.03, 0, 0.05), ring(6.3, 0.92, 1.35, -0.05, 0, 0.03), ring(7.3, 0.85, 1.38, 0, 0, 0.02), ring(8.2, 0.72, 1.18), ring(8.7, 0.45, 0.7), ring(9, 0.34, 0.42)]);
  // Her head under a veil, and the crown.
  s.skin(GOLD, [ring(8.75, 0.42, 0.52, 0.08), ring(9.3, 0.6, 0.62, 0.04), ring(9.9, 0.62, 0.6, 0), ring(10.35, 0.5, 0.48, 0), ring(10.5, 0.3, 0.3, 0)]);
  s.skin(GOLD, [ring(10.25, 0.52, 0.5), ring(10.45, 0.56, 0.54), ring(10.7, 0.6, 0.58, 0, 0, 0.12), ring(11.2, 0.62, 0.6, 0, 0, 0.3)], { cap: false });
  // The child on her left arm, with both hands raised.
  const cx = -0.62 * u, cn = -0.95 * u;
  s.skin(GOLD, [ring(6.1, 0.42, 0.42, cx, cn), ring(6.9, 0.46, 0.44, cx, cn), ring(7.7, 0.36, 0.42, cx, cn), ring(8.05, 0.18, 0.2, cx, cn)]);
  s.skin(GOLD, [ring(8, 0.16, 0.16, cx, cn, 0, 10), ring(8.25, 0.32, 0.3, cx, cn, 0, 10), ring(8.55, 0.32, 0.3, cx, cn, 0, 10), ring(8.8, 0.12, 0.12, cx, cn, 0, 10)]);
  for (const q of [-1, 1]) s.bar(GOLD, [cx, y0 + 7.6 * u, -(cn + q * 0.3 * u)], [cx - 0.45 * u, y0 + 8.6 * u, -(cn + q * 0.85 * u)], 0.24 * u);
  // Her arms: the left one under the child, the right one across.
  s.bar(GOLD, [0, y0 + 7.4 * u, 1.15 * u], [-0.95 * u, y0 + 6.1 * u, 1.05 * u], 0.5 * u);
  s.bar(GOLD, [0, y0 + 7.4 * u, -1.15 * u], [-0.95 * u, y0 + 6.3 * u, -0.45 * u], 0.48 * u);
}

/** The side that runs from one spot to the next. It faces to the right of that direction. */
const side = (p, q) => sides([p, q])[0];
/** The back of a block, which people see from inside a parapet or a gallery. */
const back = (k, m, f, u0, u1, y0, y1, d) => k.s.quad(m, f.at(u1, y0, d), f.at(u0, y0, d), f.at(u0, y1, d), f.at(u1, y1, d));

/** The colonnade and the great arch of Palais Longchamp. The museums at its two ends stay the map's own blocks. East is toward the fountain, and zero is the map's ground under the arch, 61.8 m above the sea. */
function longchamp() {
  const k = masonry(), { s } = k, z = (sea) => sea - 61.8, STONE = "stone #ddd3c1", LIGHT = "stone #e6ddcc", ROCK = "stone #75694f", FLOOR = z(64.3), LOW = z(54), ROOF_AT = z(73.1);
  const hole = (u, w, y0, y1, o) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.6, ...o });
  // The gallery follows a circle around a spot in front of the arch. Angles run from the arch, in degrees.
  const MID = 34.5, IN = 36.6, OUT = 41.6, pt = (r, d) => [MID - r * cos((d * PI) / 180), r * sin((d * PI) / 180)], up = ([e, n], y) => [e, y, -n];
  /** A person or an animal, only as a rough shape. */
  const figure = (e, n, y, h, wide = 0.2) => k.turned(LIGHT, e, n, [[h * wide, y], [h * wide * 0.85, y + h * 0.35], [h * wide * 0.95, y + h * 0.62], [h * wide * 0.45, y + h * 0.8], [h * 0.085, y + h * 0.83], [h * 0.1, y + h * 0.92], [0.02, y + h]], 9);
  const rail = (f, y, tall = 0.95) => { const w = f.long / 2; k.block(LIGHT, f, -w, w, y, y + 0.16, -0.32, 0.02); k.block(LIGHT, f, -w, w, y + tall - 0.18, y + tall, -0.34, 0.04); k.row(LIGHT, f, -w, w, 0.42, 0.16, y + 0.16, y + tall - 0.18, -0.24, -0.06); back(k, LIGHT, f, -w, w, y, y + 0.16, -0.32); back(k, LIGHT, f, -w, w, y + tall - 0.18, y + tall, -0.34); };
  const column = (e, n, y0, y1, r) => k.turned(LIGHT, e, n, [[r * 1.4, y0], [r * 1.4, y0 + 0.2], [r, y0 + 0.4], [r * 0.86, y1 - 0.65], [r * 1.05, y1 - 0.55], [r * 1.5, y1 - 0.1], [r * 1.5, y1]], 10);
  const BAY = [13, 20.5], END = 60, STEP = 2.5;
  for (const way of [-1, 1]) {
    /** A side of the ring between two angles, facing the fountain or the garden behind. */
    const face = (r, a, b, inward) => { const [p, q] = [pt(r, way * a), pt(r, way * b)]; return (way > 0) === inward ? side(p, q) : side(q, p); };
    const ring = (m, r0, y0, r1, y1, a, b, flip) => { const c = [up(pt(r0, way * a), y0), up(pt(r0, way * b), y0), up(pt(r1, way * b), y1), up(pt(r1, way * a), y1)]; s.quad(m, ...((way > 0) !== !!flip ? c : c.reverse())); };
    const from = 11, n = Math.round((END - from) / STEP);
    for (let i = 0; i < n; i++) {
      const a = from + ((END - from) * i) / n, b = from + ((END - from) * (i + 1)) / n, inner = face(IN, a, b, true), outer = face(OUT, a, b, false);
      // The tall wall under the gallery, its floor and its ceiling.
      const w = inner.long / 2, v = outer.long / 2;
      k.pane(STONE, inner, -w, w, LOW, FLOOR, 0); k.block(LIGHT, inner, -w, w, FLOOR - 0.35, FLOOR, 0, 0.2); k.pane(STONE, outer, -v, v, LOW, FLOOR, 0);
      ring(PAVING, OUT, FLOOR, IN, FLOOR, a, b, true); ring(STONE, OUT, z(70.9), IN, z(70.9), a, b); ring(ROOF, OUT, ROOF_AT, IN, ROOF_AT, a, b, true);
      // The beam over the columns, with its ledge and the rail on top.
      for (const [f, h] of [[inner, w], [outer, v]]) {
        k.block(LIGHT, f, -h, h, z(70.9), ROOF_AT, -0.75, 0); k.block(LIGHT, f, -h, h, z(72.35), z(72.75), 0, 0.3); k.block(LIGHT, f, -h, h, z(72.75), ROOF_AT, 0, 0.5);
        rail(f, ROOF_AT); if (i % 2) k.turned(LIGHT, ...f.at(-h, 0, -0.15).map((q, j) => (j === 2 ? -q : q)).filter((_, j) => j !== 1), [[0.24, ROOF_AT + 0.95], [0.3, ROOF_AT + 1.2], [0.02, ROOF_AT + 1.5]], 8);
      }
      if (a >= BAY[1] - 1) rail(inner, FLOOR);
    }
    // Eight bays between columns, in two rows.
    for (let i = 0; i <= 8; i++) for (const r of [IN + 0.42, OUT - 0.42]) { const [e, m] = pt(r, way * (BAY[1] + 0.6 + ((END - BAY[1] - 1.2) * i) / 8)); k.block(LIGHT, side([e - 0.45, m], [e + 0.45, m]), -0.45, 0.45, FLOOR, z(65.2), -0.45, 0.45); column(e, m, z(65.2), z(70.9), 0.42); }
    // The closed bay beside the arch, with an arched opening, a balcony with a statue, and a griffin on top.
    for (const [r, inward] of [[IN - 0.15, true], [OUT + 0.15, false]]) { const f = face(r, BAY[0] - 1.5, BAY[1], inward), w = f.long / 2; k.wall(STONE, f, -w, w, FLOOR, ROOF_AT, 0, [hole(way * (inward ? 0.4 : -0.4), 2.3, FLOOR, z(70.6), { arch: true, deep: 1 })]); k.block(LIGHT, f, -w, w, z(72.4), ROOF_AT, 0, 0.35); const g = face(r + (inward ? 1 : -1), BAY[0] - 1.5, BAY[1], !inward), v = g.long / 2; k.wall(STONE, g, -v, v, FLOOR, ROOF_AT, 0, [hole(way * (inward ? -0.4 : 0.4), 2.3, FLOOR, z(70.6), { arch: true, deep: 0.02 })]); }
    const [ge, gn] = pt(IN + 1.6, way * 15.5); k.square(LIGHT, ge, gn, [[1.35, ROOF_AT], [1.35, z(75)], [1.5, z(75.1)], [1.5, z(75.3)]], 0); figure(ge, gn, z(75.3), 2.5, 0.3);
    const be = 7.6, bn = way * 11; k.turned(STONE, be, bn, [[2.7, LOW], [2.7, z(61.5)], [2.3, z(61.6)], [2.3, z(62.4)], [2.9, z(63.7)], [2.9, FLOOR]], 24); k.turned(LIGHT, be, bn, [[2.85, FLOOR], [2.85, FLOOR + 0.95], [2.6, FLOOR + 0.95], [2.6, FLOOR + 0.05]], 24);
    k.turned(LIGHT, be + 0.6, bn, [[0.7, FLOOR], [0.6, z(65.6)]], 10); figure(be + 0.6, bn, z(65.6), 3.1, 0.17);
  }
  // The terrace in front of the arch, and the ground floor under it.
  { const p = box(-4, 7.4, -13.4, 13.4); for (const f of sides(p)) k.pane(STONE, f, -f.long / 2, f.long / 2, LOW, FLOOR, 0); k.lid(PAVING, p, FLOOR + 0.04); }
  // The passage goes on behind the arch.
  for (let i = -5; i < 5; i++) { const q = 2.4, f = side(pt(OUT, (i + 1) * q), pt(OUT, i * q)), w = f.long / 2; k.pane(STONE, f, -w, w, LOW, FLOOR, 0); k.wall(STONE, f, -w, w, FLOOR, ROOF_AT, 0, i % 2 ? [] : [hole(0, 1.2, FLOOR + 1, z(70.4), { arch: true, deep: 0.5 })]); k.block(LIGHT, f, -w, w, z(72.4), ROOF_AT, 0, 0.35); const g = side(pt(OUT - 0.5, i * q), pt(OUT - 0.5, (i + 1) * q)), v = g.long / 2; k.wall(STONE, g, -v, v, FLOOR, ROOF_AT, 0, i % 2 ? [] : [hole(0, 1.2, FLOOR + 1, z(70.4), { arch: true, deep: 0.02 })]); const [a, b] = [pt(OUT, i * q), pt(OUT, (i + 1) * q)], c = [-4, b[1]], d = [-4, a[1]]; s.quad(ROOF, ...[a, d, c, b].map((g) => up(g, ROOF_AT - 0.04))); s.quad(PAVING, ...[a, d, c, b].map((g) => up(g, FLOOR + 0.02))); }
  // The great arch: a passage right through, a pair of tall columns, a carved band and a heavy ledge.
  {
    const p = box(-4, 5.6, -8.1, 8.1), top = z(81.2), spring = z(72), R = 4.1, all = sides(p);
    all.forEach((f, i) => {
      const w = f.long / 2, open = i % 2;
      k.wall(STONE, f, -w, w, FLOOR, top, 0, open ? [hole(0, R * 2, FLOOR, spring + R, { arch: true, deep: 4.8 })] : []);
      for (let y = FLOOR + 1; y < z(74.5); y += 0.85) for (const q of [-1, 1]) k.block(STONE, f, q < 0 ? -w : w - 1.5, q < 0 ? -w + 1.5 : w, y, y + 0.7, 0, 0.12);
      k.block(LIGHT, f, -w, w, z(77.3), z(77.6), 0, 0.2); k.block(LIGHT, f, -w, w, z(79.6), z(79.9), 0, 0.2); k.row(LIGHT, f, -w, w, 0.7, 0.34, z(80.4), top, 0, 0.7);
      if (!open) return;
      k.hoop(LIGHT, f, [0, spring], [[R + 0.9, 0], [R + 0.9, 0.25], [R, 0.25], [R, 0]], 24, 0, 0.5);
      for (const q of [-1, 1]) { k.block(LIGHT, f, q < 0 ? -R - 0.9 : R, q < 0 ? -R : R + 0.9, spring - 0.6, spring, 0, 0.3); }
      k.block(LIGHT, f, -0.55, 0.55, z(76), z(77.6), 0, 0.6);
      if (i !== 1) return;
      for (const q of [-1, 1]) { const [e, , m] = f.at(q * 6.6, 0, 0.85); k.block(LIGHT, f, q * 6.6 - 0.8, q * 6.6 + 0.8, FLOOR, z(66), 0, 1.6); column(e, -m, z(66), z(75.6), 0.58); k.block(LIGHT, f, q * 6.6 - 0.85, q * 6.6 + 0.85, z(75.6), z(76.5), 0, 1.6); figure(e, -m, z(76.5), 3, 0.2); }
    });
    k.ledge(LIGHT, p, [[0, top - 0.1], [0.8, top], [1.1, top + 0.45], [1.1, z(82.1)], [-0.3, z(82.1)]]); k.lid(ROOF, p, z(82.1));
    // Above it a rounded gable, a round drum and four small figures.
    const g = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI; return [5.6 * cos(a), z(83) + 3.1 * sin(a)]; }), f = all[1];
    k.slab(LIGHT, f, [[-6.6, z(82.1)], [6.6, z(82.1)], [6.6, z(83)], ...g, [-6.6, z(83)]], -6.8, -0.6); k.block(LIGHT, f, -1.1, 1.1, z(83), z(85.6), -0.6, -0.25);
    for (const q of [-1, 1]) figure(f.at(0, 0, -0.9)[0], q * 6.9, z(82.1), 2.2, 0.25);
    k.turned(LIGHT, 1.9, 0, [[3, z(85.6)], [3, z(86.6)], [2.5, z(86.9)], [2.5, z(88)], [3, z(88.6)], [3, z(88.9)], [2.2, z(89.2)]], 24); for (const [e, m] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) figure(1.9 + e * 2.1, m * 2.1, z(88.1), 2.7, 0.22);
  }
  // The fountain: dark rock in steps under the group with the River Durance.
  k.turned(ROCK, 10.6, 0, [[5.6, LOW], [4.9, z(57)], [5, z(59.5)], [4.2, z(60)], [4.2, z(61.6)], [3.3, z(62)], [3.4, z(63.4)], [2.6, z(63.7)]], 14);
  k.turned(LIGHT, 10.2, 0, [[1.3, z(63.6)], [1.1, z(65.2)], [1.5, z(65.5)]], 12); figure(10.2, 0, z(65.5), 4.2, 0.2); for (const q of [-1, 1]) { figure(9.9, q * 1.5, z(64.6), 3.4, 0.18); for (const [e, m] of [[12.2, 1.7], [11, 3.5]]) { k.turned(LIGHT, e, q * m, [[0.65, z(61.6)], [0.75, z(63.8)], [0.5, z(64.7)], [0.1, z(65.2)]], 9); } }
  k.turn(180 + (Math.atan2(0.537, 0.844) * 180) / PI);
  return k;
}

/** Château d'If: a square keep around a yard, with three round towers. Zero is the map's ground, 22.3 m above the sea. */
function chateauIf() {
  const k = masonry(), { s } = k, z = (sea) => sea - 22.3, WALL = "ashlar #c6b491", CAP = "ashlar #bda67f", FLAT = "stone #b9ab90", RIM = "stone #b98f6c", LOW = z(17), TOP = z(35.1);
  const keep = [[-14.5, -24.3], [13, -20.7], [9.3, 6.2], [-18.2, 3]], yard = [[-9.8, -12.8], [0.3, -11.4], [-0.8, -4], [-10.7, -5.4]];
  /** A small opening with a brick rim. */
  const slot = (f, u, y, w = 1, h = 0.7) => { k.block(RIM, f, u - w / 2 - 0.18, u + w / 2 + 0.18, y - 0.18, y + h + 0.2, 0, 0.05); k.pane(DARK, f, u - w / 2, u + w / 2, y, y + h, 0.07); };
  /** A thick low wall on the edge, with broad gaps for cannons. */
  const parapet = (f, y, tall, gap = 1.1, pitch = 4.6, thick = 1.1) => { const w = f.long / 2, n = Math.max(1, Math.round(f.long / pitch)), one = f.long / n; const piece = (u0, u1, y0, y1) => { k.block(CAP, f, u0, u1, y0, y1, -thick, 0); back(k, CAP, f, u0, u1, y0, y1, -thick); }; piece(-w, w, y, y + tall * 0.45); for (let i = 0; i < n; i++) piece(-w + i * one + gap / 2, -w + (i + 1) * one - gap / 2, y + tall * 0.45, y + tall); };
  sides(keep).forEach((f, i) => {
    const w = f.long / 2, door = i === 1 ? [{ u0: -3.4, u1: -1, y0: z(23.4), y1: z(27), arch: true, deep: 0.9, fill: (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1, d) }] : [];
    k.wall(WALL, f, -w, w, LOW, TOP, 0, door); parapet(f, TOP, 1.6);
    // Photos show two openings beside the door and one in the west wall.
    if (i === 1) { slot(f, -6.6, z(28.6)); slot(f, 3.6, z(28.6)); k.block(CAP, f, -4.4, 0, LOW, z(23.4), 0, 2.4); }
    if (i === 3) slot(f, 1.5, z(29));
  });
  // The roof, open over the yard.
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, up = ([e, n], y) => [e, y, -n]; s.quad(FLAT, up(keep[i], TOP), up(keep[j], TOP), up(yard[j], TOP), up(yard[i], TOP)); const f = side(yard[j], yard[i]), w = f.long / 2; k.pane(WALL, f, -w, w, z(23.8), TOP, 0); k.block(CAP, f, -w, w, TOP, TOP + 0.9, -0.4, 0); back(k, CAP, f, -w, w, TOP, TOP + 0.9, -0.4); }
  k.lid(FLAT, yard, z(23.8));
  // The scan finds a small round stair head at a corner of the yard.
  k.turned(WALL, -7.6, -13.8, [[1.5, TOP], [1.5, z(37.7)], [0.9, z(38.2)], [0.05, z(38.4)]], 14);
  // The towers. The one to the north-west, Saint-Christophe, is much taller than the other two.
  const tower = (e, n, r, top, rim, gaps, slots) => {
    const N = 32, ring = (q) => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * PI; return [e + q * cos(a), n + q * sin(a)]; });
    s.skin(WALL, [lift(ring(r + 0.35), LOW), lift(ring(r), top)], { cap: false }); k.lid(FLAT, ring(r - 1), top);
    const all = sides(ring(r)); all.forEach((f, i) => { const w = f.long / 2, y = gaps.includes(i) ? top + rim * 0.35 : top + rim; k.block(CAP, f, -w, w, top - 0.02, y, -1.1, 0); back(k, CAP, f, -w, w, top, y, -1.1); });
    for (const [deg, y] of slots) slot(all[Math.floor((((deg % 360) + 360) % 360) / (360 / N))], 0, y);
  };
  tower(-23.6, 6, 8, z(43.2), 1.9, [3, 9, 15, 20, 26], [[225, z(39)], [185, z(31.5)], [262, z(31.5)], [140, z(38.5)], [105, z(31)]]);
  tower(10.8, 9.8, 5.5, TOP, 1.8, [1, 6, 11, 29], [[0, z(29.5)]]);
  tower(15.6, -22, 6, TOP, 1, [], [[10, z(29.5)], [255, z(29.5)]]);
  k.turned(CAP, -17.4, 4.6, [[1.4, z(43.2)], [1.4, z(45.6)], [1.1, z(46.2)], [0.05, z(46.6)]], 14);
  return k;
}

const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd";
const ALL = {
  "notre-dame-de-la-garde": [garde, { name: "Notre-Dame de la Garde", building: "w69137913", at: [43.284082, 5.371028], replaces: ["w69140037", "w69134510", "w69126139", "w69124361", "w69139827"], notes: "Drawn in code by site/scripts/art/marseille.mjs. The plan, the terraces, the roofs and the tops of the tower, the dome and the statue are measured from the laser scan, which puts the top of the statue 210 m above the sea. The map has the dome 6 m too far east, so the scan's place is used. Everything else is estimated by eye from openly licensed photos: storeys, windows, stripes, sculptures and colors." }],
  "palais-longchamp": [longchamp, { name: "Palais Longchamp", building: "w68979506", at: [43.304291, 5.394546], open: true, terrainFit: true, notes: "Drawn in code by site/scripts/art/marseille.mjs. Only the arch and the colonnade: the two museums stay the map's own blocks. The gallery's curve and width, its roof and the heights of the arch are measured from the laser scan. Columns, openings, sculptures and colors are estimated by eye from openly licensed photos, and the sculptures are rough shapes." }],
  "chateau-d-if": [chateauIf, { name: "Château d'If", building: "r1103773", at: [43.2799, 5.3252], terrainFit: true, notes: "Drawn in code by site/scripts/art/marseille.mjs. The plan and the heights of the walls, the towers and the yard are measured from the laser scan, which has the castle up to 2 m south-west of the map. Openings, gaps in the parapets and colors are estimated by eye from openly licensed photos." }],
};
for (const [id, [draw, o]] of Object.entries(ALL)) {
  if (only && only !== id) continue;
  const file = `${folder}/${id}.glb`;
  writeFileSync(file, draw().save());
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, by: "PhoceoCavallo", credit: "IGN, LiDAR HD surface model", source: SCAN, license: "ODbL-1.0", ...o }, console.log);
}
