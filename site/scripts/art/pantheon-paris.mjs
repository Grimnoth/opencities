// The Panthéon in Paris, drawn in code: Soufflot's cross-shaped church with its portico, colonnaded drum, dome and lantern.
// The plan follows OpenStreetMap. The roofs, the cornices, the drum, the dome and the cross are measured from IGN's LiDAR HD (0.5 m grid), turned to the building's own axes.
// Fronts are drawn from openly licensed photos on Wikimedia Commons, and sculpture is simplified.
// Run with: node site/scripts/art/pantheon-paris.mjs places/fr/paris
// Or save both shapes as files: node site/scripts/art/pantheon-paris.mjs --save near.glb far.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, lift, masonry, sides } from "./masonry.mjs";
import { shape } from "./tools.mjs";

const { PI, cos, sin, max, abs } = Math, RAD = PI / 180;
/** The middle of the dome. x runs along the west front, y from the front toward the back. TURN is counterclockwise from true east. Heights are meters above 58.0 m over the sea, and GROUND is the square around the building. */
const AT = [48.846185, 2.34615], TURN = 251.876, FOOT = -1.5, GROUND = 0.3;
const WALL = "ashlar #d9ccb0", STONE = "stone #ddd1b7", SHADE = "stone #b9ab8d", ROOF = "slate #5d646c", LEAD = "lead #959c9f", RIB = "lead #858c90", DECK = "lead #a3a8a9", GLASS = "metal #343b3f", BARS = "metal #59605f", DARK = "metal #25282a", DOOR = "copper #3d4a43", IRON = "metal #3c3f3c";
/** The floor of the portico, the underside of the entablature, the main cornice, the walk behind the parapet and the parapet's top. */
const FLOOR = 1.9, BEAM = 20.4, CORNICE = 24.7, WALK = 25.9, TOP = 27.1;

/** The words on the frieze, as a picture: "To great men, the grateful homeland". */
const words = () => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="48"><rect width="1024" height="48" fill="#d3c5a6"/><text x="512" y="38" font-family="Times New Roman, Times, serif" font-weight="bold" font-size="38" textLength="1000" lengthAdjust="spacingAndGlyphs" text-anchor="middle" fill="#80632f">AUX GRANDS HOMMES LA PATRIE RECONNAISSANTE</text></svg>`)).png().toBuffer();

/** The outline of the walls, counterclockwise. Both halves are alike. */
const HALF = [[18.2, -46], [18.2, -40.5], [18.9, -40.5], [18.9, -33.5], [18.2, -33.5], [18.2, -21], [21, -18.2], [35, -18.2], [35, -19.2], [39.7, -19.2], [39.7, -10.2], [42.4, -10.2], [42.4, 10.2], [39.7, 10.2], [39.7, 19.2], [35, 19.2], [35, 18.2], [21, 18.2], [18.2, 21], [18.2, 33], [26.2, 33], [26.2, 44.5], [15, 44.5], [15, 48.3]];
const PLAN = [...HALF, ...HALF.map(([x, y]) => [-x, y]).reverse()];
/** Deep gaps between the outer walls and the roofs, seen from above. */
const GAPS = [-1, 1].flatMap((e) => [[11.8, 14.7, -41.5, -18], [11.8, 14.7, 18, 42]].map(([a, b, y0, y1]) => box(...(e > 0 ? [a, b] : [-b, -a]), y0, y1)).concat([-1, 1].map((q) => box(...(e > 0 ? [18, 38] : [-38, -18]), ...(q > 0 ? [12.7, 15.6] : [-15.6, -12.7]))), [box(...(e > 0 ? [34.8, 38] : [-38, -34.8]), -6.4, 6.4)]));

const front = (way, x, y) => facing({ e: 0, n: 90, w: 180, s: 270 }[way], 0, [x, y]);
/** A flat side at distance `r` from a spot, looking from outside. `a` is the way it faces in degrees: 0 is along x, 90 along y. */
const facing = (a, r, [x, y] = [0, 0]) => { const c = cos(a * RAD), e = sin(a * RAD), mid = [x + r * c, y + r * e]; return { at: (u, h, d = 0) => [mid[0] - e * u + c * d, h, -(mid[1] + c * u + e * d)] }; };

/** `far` is for the light shape that loads with the city: the same walls, columns and roofs, without small ornament. */
export async function pantheon(far = false) {
  const k = masonry(), s = k.s, { quad } = s, round = (n) => (far ? max(8, Math.round(n * 0.4)) : n), only = (f) => (far ? () => {} : f);
  const slope = (m, a, b, c, d) => { const up = (a[2] - c[2]) * (b[0] - d[0]) - (a[0] - c[0]) * (b[2] - d[2]); if (up > 0) quad(m, a, b, c, d); else quad(m, d, c, b, a); };
  const spin = (a, r, h) => [r * cos(a * RAD), h, -r * sin(a * RAD)];
  /** A round surface around the dome's middle, from [radius, height] steps from the bottom up. */
  const lathe = (m, steps, n) => { n = round(n); for (let i = 0; i < n; i++) { const a = (360 * i) / n, b = (360 * (i + 1)) / n; for (let j = 0; j + 1 < steps.length; j++) quad(m, spin(a, ...steps[j]), spin(b, ...steps[j]), spin(b, ...steps[j + 1]), spin(a, ...steps[j + 1])); } };
  const beam = (m, ...o) => { const t = shape(); t.bar(m, ...o); const p = t.sets.get(m); for (let i = 0; i < p.length; i += 9) s.tri(m, p.slice(i, i + 3), p.slice(i + 6, i + 9), p.slice(i + 3, i + 6)); };
  const lump = only((m, f, u, y, d, r, h = r, out = r * 0.8) => { const n = 7, ring = (q, o) => Array.from({ length: n }, (_, i) => f.at(u + q * r * cos((i / n) * 2 * PI), y + q * h * sin((i / n) * 2 * PI), d + o)), a = ring(1, 0), b = ring(0.7, out * 0.7), c = f.at(u, y, d + out); for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(m, a[i], a[j], b[j], b[i]); s.tri(m, b[i], b[j], c); } });
  const figure = only((m, [x, , z], h, tall) => { const q = tall / 3; k.turned(m, x, -z, [[0.55, 0], [0.5, 0.3], [0.52, 0.7], [0.4, 1.3], [0.5, 2], [0.42, 2.3], [0.15, 2.45], [0.21, 2.65], [0.18, 2.88], [0, 3]].map(([r, y]) => [r * q, h + y * q]), 8); });
  /** A block that is seen from behind too. */
  const solid = (m, f, u0, u1, y0, y1, d0, d1) => { k.block(m, f, u0, u1, y0, y1, d0, d1); quad(m, f.at(u1, y0, d0), f.at(u0, y0, d0), f.at(u0, y1, d0), f.at(u1, y1, d0)); };
  /** A Corinthian column. */
  const column = (m, x, y, r, y0, y1, n = 12) => {
    if (far) return k.square(m, x, y, [[r * 0.95, y0], [r * 0.95, y1]]);
    k.square(m, x, y, [[r * 1.38, y0], [r * 1.38, y0 + r * 0.45]]);
    k.turned(m, x, y, [[r * 1.32, y0 + r * 0.45], [r * 1.28, y0 + r * 0.75], [r, y0 + r * 1.05], [r * 0.97, y0 + (y1 - y0) * 0.45], [r * 0.85, y1 - r * 2.4]], n);
    k.turned(m, x, y, [[r * 0.84, y1 - r * 2.42], [r * 0.98, y1 - r * 2.36], [r * 0.9, y1 - r * 2.25], [r * 1.12, y1 - r * 1.5], [r * 1.02, y1 - r * 1.4], [r * 1.3, y1 - r * 0.75], [r * 1.15, y1 - r * 0.65], [r * 1.45, y1 - r * 0.3]], n); k.square(m, x, y, [[r * 1.1, y1 - r * 0.3], [r * 1.4, y1 - r * 0.3], [r * 1.4, y1]]);
  };
  const arc = (u, y, r, h = r, n = far ? 6 : 14) => Array.from({ length: n + 1 }, (_, i) => [u + r * cos((i / n) * PI), y + h * sin((i / n) * PI)]);
  /** A window with its iron bars. */
  const glazed = (f) => (h, e) => { const c = (h.u0 + h.u1) / 2, r = (h.u1 - h.u0) / 2, top = h.arch ? h.y1 - r : h.y1; k.slab(GLASS, f, h.arch ? [[h.u0, h.y0], [h.u1, h.y0], ...arc(c, top, r)] : [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], e - 0.05, e); for (const u of r > 1 ? [c - r / 3, c + r / 3] : [c]) k.pane(BARS, f, u - 0.05, u + 0.05, h.y0, h.y1 - 0.15, e + 0.05); const n = Math.round((top - h.y0) / 1.2); for (let i = 1; i <= n; i++) k.pane(BARS, f, h.u0, h.u1, h.y0 + ((top - h.y0) * i) / n - 0.05, h.y0 + ((top - h.y0) * i) / n + 0.05, e + 0.05); };
  const wall = far ? (m, f, u0, u1, y0, y1, d, holes = []) => { k.pane(m, f, u0, u1, y0, y1, d); for (const h of holes) k.pane(h.dark ?? GLASS, f, h.u0, h.u1, h.y0, h.y1 - (h.arch ? 0.5 : 0), d + 0.1); } : k.wall;
  const hole = (f, u, w, y0, y1, o = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.6, side: SHADE, fill: glazed(f), ...o });
  const frame = only((f, u, w, y0, y1, d = 0, t = 0.35) => { for (const e of [-1, 1]) k.block(STONE, f, u + e * (w / 2 + t / 2) - t / 2, u + e * (w / 2 + t / 2) + t / 2, y0, y1, d, d + 0.2); k.block(STONE, f, u - w / 2 - t, u + w / 2 + t, y1, y1 + t, d, d + 0.25); k.block(STONE, f, u - w / 2 - t - 0.2, u + w / 2 + t + 0.2, y1 + t, y1 + t + 0.25, d, d + 0.5); });
  /** A garland that hangs between two knots, with its ribbons. */
  const garland = only((f, u, y, d, w = 2.7) => { const n = 6, at = (i) => { const t = (i / n) * 2 - 1; return [u + (t * w) / 2, y - 0.75 * (1 - t * t)]; }; for (let i = 0; i < n; i++) { const [a, b] = at(i), [c, e] = at(i + 1), t = 0.2 + 0.16 * (1 - abs(((i + 0.5) / n) * 2 - 1)); k.slab(STONE, f, [[a, b - t], [c, e - t], [c, e + t], [a, b + t]], d, d + 0.3); } for (const e of [-1, 1]) { lump(STONE, f, u + (e * w) / 2, y + 0.1, d, 0.32, 0.32, 0.3); k.block(STONE, f, u + (e * w) / 2 - 0.12, u + (e * w) / 2 + 0.12, y - 1.1, y - 0.15, d, d + 0.15); } });
  /** The main entablature from its underside up to the cornice, standing out by `o`. */
  const entablature = (y0, y1, o) => { const h = y1 - y0; return far ? [[0, y0], [0.15, y0 + h * 0.7], [o, y0 + h * 0.82], [o, y1]] : [[0, y0], [0.12, y0 + 0.02], [0.12, y0 + h * 0.16], [0.22, y0 + h * 0.18], [0.22, y0 + h * 0.32], [0.38, y0 + h * 0.36], [0.12, y0 + h * 0.38], [0.12, y0 + h * 0.66], [0.4, y0 + h * 0.7], [0.45, y0 + h * 0.76], [o * 0.95, y0 + h * 0.8], [o * 0.95, y0 + h * 0.9], [o * 1.05, y1], [0, y1 + 0.04]]; };
  /** Blocks under a cornice. */
  const dentils = only((f, u0, u1, y0, y1, o) => k.row(STONE, f, u0, u1, 0.9, 0.42, y0 + (y1 - y0) * 0.69, y0 + (y1 - y0) * 0.8, 0, o * 0.8));
  /** A lid over a plan with holes in it. */
  const deck = (m, plan, gaps, y) => { const v = (p) => p.map((q) => new Vector2(...q)); for (const t of ShapeUtils.triangulateShape(v(plan), gaps.map((g) => v([...g].reverse())))) { const list = [plan, ...gaps.map((g) => [...g].reverse())].flat(), [a, b, c] = t.map((i) => list[i]), left = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0, [p, q, r] = lift(left ? [a, b, c] : [a, c, b], y); s.tri(m, p, q, r); } };
  /** A triangular gable on a side: its field, its two sloping cornices, and blocks under them. */
  const gable = (f, half, y, tip, out, thick = 0.9, back = -0.5) => { k.slab(WALL, f, [[-half + 0.6, y], [half - 0.6, y], [0, tip - thick]], back, 0); for (const e of [-1, 1]) { const p = [[e * half, y], [e * half, y + 0.45], [0, tip], [0, tip - thick]]; k.slab(STONE, f, e > 0 ? p : p.reverse(), back, out); if (!far) { const n = Math.round(half / 1.1); for (let i = 1; i < n; i++) { const t = i / n, u = e * half * (1 - t), h = y + (tip - thick - y) * t; k.block(STONE, f, u - 0.2, u + 0.2, h - 0.38, h + 0.1, 0, out * 0.7); } } } };

  // ---- The walls of the cross, all blind below the cornice.
  sides(PLAN).forEach((f, i) => {
    const h = f.long / 2, [a, b] = [PLAN[i], PLAN[(i + 1) % PLAN.length]], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], porch = a[1] === -46 && b[1] === -46, holes = [];
    if (porch) { for (const [u, w, y] of [[0, 4, 10.2], [-13.6, 2.5, 8.4], [13.6, 2.5, 8.4]]) holes.push(hole(f, u, w, FLOOR, y, { deep: 0.9, dark: DOOR, fill: (q, d) => { k.pane(u ? DARK : DOOR, f, q.u0, q.u1, q.y0, q.y1, d); if (!u) { k.block(DARK, f, -0.05, 0.05, q.y0, q.y1, d, d + 0.06); for (const e of [-1, 1]) for (const [p, r] of [[2.3, 4.4], [4.8, 7.2], [7.6, 9.8]]) k.block(BARS, f, e - 0.7, e + 0.7, p, r, d, d + 0.08); } } })); }
    // The two towers' stumps at the back have arched windows above and low ones on the rear.
    const tower = abs(mid[0]) > 15 && mid[1] > 32.9 && mid[1] < 45 && f.long > 7;
    if (tower) { const u = mid[1] === 33 ? (mid[0] > 0 ? 1.2 : -1.2) : mid[1] === 44.5 ? (mid[0] > 0 ? 1 : -1) : 0; holes.push(hole(f, u, 2.4, 12.4, 17.2, { arch: true })); if (mid[1] === 44.5) holes.push(hole(f, u, 1.7, 3, 8.8, { arch: true })); }
    const rear = a[1] === 48.3 && b[1] === 48.3; if (rear) for (const u of [-9, -4.5, 0, 4.5, 9]) holes.push(hole(f, u, 2, 12.6, 17));
    wall(WALL, f, -h, h, FOOT, BEAM + 0.2, 0, holes);
    for (const q of holes) if (!porch) frame(f, (q.u0 + q.u1) / 2, q.u1 - q.u0, q.y0, q.arch ? q.y1 + 0.3 : q.y1);
    if (!porch && f.long > 3) { const n = tower ? 1 : Math.round((f.long - 0.6) / 4.3); for (let j = 0; j < n; j++) garland(f, tower ? (holes[0].u0 + holes[0].u1) / 2 : -h + (f.long * (j + 0.5)) / n, 19.6, 0); }
    if (porch) { frame(f, 0, 4, FLOOR, 10.2, 0, 0.6); for (const u of [-13.6, 13.6]) frame(f, u, 2.5, FLOOR, 8.4); if (!far) { for (const [u, w, y0, y1] of [[0, 5.6, 12.6, 16], [-7, 3.6, 12.6, 16], [7, 3.6, 12.6, 16]]) { k.block(STONE, f, u - w / 2, u + w / 2, y0, y1, 0, 0.25); k.block(SHADE, f, u - w / 2 + 0.25, u + w / 2 - 0.25, y0 + 0.25, y1 - 0.25, 0.25, 0.3); for (let q = -w / 2 + 0.9; q < w / 2 - 0.5; q += 0.95) figure(STONE, f.at(u + q, 0, 0.4), y0 + 0.3, 2.5); } for (const u of [-7, 0, 7]) garland(f, u, 18.6, 0, 3.6); } }
  });
  k.ledge(STONE, PLAN, [[0.45, FOOT], [0.45, 1.7], [0.2, 2], [0, 2.1]]); if (!far) k.ledge(STONE, PLAN, [[0, 18], [0.14, 18.05], [0.14, 18.3], [0, 18.35]].map(([e, y]) => [e, y - 0.9]));
  // The porch has its own entablature, so the walls' one stops there.
  const OUT = 1.15; k.ledge(STONE, PLAN, entablature(BEAM, CORNICE, OUT)); sides(PLAN).forEach((f, i) => { if (PLAN[i][1] !== -46 || PLAN[(i + 1) % PLAN.length][1] !== -46) dentils(f, -f.long / 2, f.long / 2, BEAM, CORNICE, OUT); });
  // The parapet over the cornice, and the walk behind it.
  { const m = STONE; sides(PLAN).forEach((f) => { const h = f.long / 2; if (far || f.long < 9) { solid(m, f, -h, h, CORNICE, TOP, -0.9, -0.3); return; } solid(m, f, -h, h, CORNICE, 25.5, -0.95, -0.25); solid(m, f, -h, h, 26.75, TOP, -1, -0.2); const n = Math.max(1, Math.round(f.long / 5)), w = f.long / n; for (let j = 0; j <= n; j++) solid(m, f, max(-h, -h + j * w - 0.7), Math.min(h, -h + j * w + 0.7), 25.5, 26.75, -0.95, -0.25); for (let j = 0; j < n; j++) for (let q = 0, c = Math.round((w - 1.4) / 0.5); q < c; q++) { const u = -h + j * w + 0.7 + ((w - 1.4) * (q + 0.5)) / c; solid(m, f, u - 0.12, u + 0.12, 25.5, 26.75, -0.72, -0.48); } }); }
  deck(DECK, PLAN, GAPS, WALK);
  for (const g of GAPS) { k.lid(SHADE, g, 19.8); g.forEach((a, i) => { const b = g[(i + 1) % 4], [p, q] = lift([a, b], 19.8), [r, t] = lift([b, a], WALK); quad(SHADE, q, p, t, r); }); }

  // ---- Roofs, from the scan.
  const roof = (e, y0, y1, y2, x = 11.7, low = 27.4, top = 33) => { slope(ROOF, [e * x, low, -y0], [e * x, low, -y2], [0, top, -y1], [0, top, -y0]); k.pane(WALL, front(e > 0 ? "e" : "w", e * x, (y0 + y2) / 2), -(y2 - y0) / 2, (y2 - y0) / 2, WALK - 6.1, low, 0); };
  for (const e of [-1, 1]) { roof(e, -45, -15, -15); roof(e, 15, 38.5, 44.4); }
  s.tri(ROOF, [11.7, 27.4, -44.4], [-11.7, 27.4, -44.4], [0, 33, -38.5]); k.pane(WALL, front("n", 0, 44.4), -11.7, 11.7, WALK, 27.4, 0);
  for (const e of [-1, 1]) {
    for (const q of [-1, 1]) { slope(ROOF, [e * 15, 27.4, -q * 12.6], [e * 34.7, 27.4, -q * 12.6], [e * 25.5, 32.6, 0], [e * 15, 32.6, 0]); k.pane(WALL, front(q > 0 ? "n" : "s", e * 24.8, q * 12.6), -10, 10, 19.8, 27.4, 0); }
    const p = [[e * 34.7, 27.4, 12.6], [e * 34.7, 27.4, -12.6], [e * 25.5, 32.6, 0]]; s.tri(ROOF, ...(e > 0 ? p : p.reverse())); k.pane(WALL, front(e > 0 ? "e" : "w", e * 34.7, 0), -12.6, 12.6, 19.8, 27.4, 0);
    // Glass roofs on the two stumps.
    s.skin(LEAD, [lift(box(e * 20.8 - 3.4, e * 20.8 + 3.4, 35.4, 42), WALK), lift(box(e * 20.8 - 3.4, e * 20.8 + 3.4, 35.4, 42), 26.2), lift(box(e * 20.8 - 0.2, e * 20.8 + 0.2, 38.5, 38.9), 27.6)]);
    // Rows of small skylights.
    if (!far) for (const y of [-38, -33, -28, -23, 21, 26, 31, 36]) for (const x of [4, 8.4]) { const h = (v) => 33 - (v * 5.6) / 11.7 + 0.1; slope(GLASS, [e * (x + 0.45), h(x + 0.45), -y - 0.45], [e * (x + 0.45), h(x + 0.45), -y + 0.45], [e * (x - 0.45), h(x - 0.45), -y + 0.45], [e * (x - 0.45), h(x - 0.45), -y - 0.45]); }
    // The low gable at the end of each arm of the cross.
    gable(front(e > 0 ? "e" : "w", e * 42.4, 0), 10.9, CORNICE, 28.7, 1.1, 0.8, -2.2);
  }
  gable(front("n", 0, 48.3), 12, CORNICE, 28.7, 1.1, 0.8, -2.2);

  // ---- The portico: columns 18.5 m tall under a gable with David d'Angers's figures.
  {
    const Y = -61.2, X = 18.6, f = front("s", 0, Y), porch = [[-X, Y], [X, Y], [X, -59], [21.4, -59], [21.4, -48], [X, -48], [X, -45.4], [-X, -45.4], [-X, -48], [-21.4, -48], [-21.4, -59], [-X, -59]];
    for (let i = 0; i < 9; i++) { const w = 25.5 - i * 0.42, y = -66 + i * 0.42, h = GROUND + ((FLOOR - GROUND) * (i + 1)) / 9; if (i < 8) { k.pane(STONE, front("s", 0, y), -w, w, i ? h - 0.18 : FOOT, h, 0); for (const e of [-1, 1]) k.pane(STONE, front(e > 0 ? "e" : "w", e * w, (y - 45.8) / 2), (y + 45.8) / 2, -(y + 45.8) / 2, i ? h - 0.18 : FOOT, h, 0); k.lid(STONE, [[-w, y], [w, y], [w, y + 0.42], [-w, y + 0.42]], h); for (const e of [-1, 1]) k.lid(STONE, e > 0 ? [[w - 0.42, y + 0.42], [w, y + 0.42], [w, -45.8], [w - 0.42, -45.8]] : [[-w, y + 0.42], [-w + 0.42, y + 0.42], [-w + 0.42, -45.8], [-w, -45.8]], h); } else { k.pane(STONE, front("s", 0, y), -w, w, h - 0.18, h, 0); for (const e of [-1, 1]) k.pane(STONE, front(e > 0 ? "e" : "w", e * w, (y - 45.8) / 2), (y + 45.8) / 2, -(y + 45.8) / 2, h - 0.18, h, 0); k.lid(STONE, box(-w, w, y, -45.8), h); } }
    for (const e of [-1, 1]) { k.pane(STONE, front("n", e * 20.1, -45.8), -2.05, 2.05, FOOT, FLOOR, 0); for (let i = 0; i < 8; i++) k.pane(STONE, front("n", e * (25.29 - i * 0.42), -45.8), -0.21, 0.21, FOOT, GROUND + ((FLOOR - GROUND) * (i + 1)) / 9, 0); }
    const spots = [-1, 1].flatMap((e) => [[3.5, Y + 1.15], [10.5, Y + 1.15], [17.4, Y + 1.15], [20.2, -57.6], [20.2, -49.4], [17.4, -53.4], [10.5, -53.4], [17.4, -47], [10.5, -47], [3.5, -46.4]].map(([x, y]) => [e * x, y])); for (const [x, y] of spots) if (abs(x) !== 3.5 || y < -50) column(STONE, x, y, 0.9, FLOOR, BEAM, 16);
    sides(porch).forEach((g, i) => { if (porch[i][1] === -45.4 && porch[(i + 1) % porch.length][1] === -45.4) return; if (g.long > 3) dentils(g, -g.long / 2, g.long / 2, BEAM, CORNICE, OUT); }); k.ledge(STONE, porch, entablature(BEAM, CORNICE, OUT)); k.lid(SHADE, porch, BEAM, true); k.lid(DECK, porch, CORNICE + 0.05);
    // Ceiling beams between the columns.
    if (!far) for (const x of [-17.4, -10.5, -3.5, 3.5, 10.5, 17.4]) k.block(SHADE, front("s", x, -60.4), -0.7, 0.7, BEAM - 0.5, BEAM + 0.1, -14.2, 0);
    if (far) k.block("stone #b79c63", f, -13, 13, 21.95, 23.05, 0, 0.2); else k.picture(k.addPicture(await words(), "stone", false), f, [0, 22.6], 0.16, [[-13.4, -0.6], [13.4, -0.6], [13.4, 0.6], [-13.4, 0.6]], [26.8, 1.256]);
    // The gable, its roof and its figures.
    const H = X + OUT * 1.05, TIP = 33.4; gable(f, H, CORNICE, TIP, OUT, 1.15, -0.6);
    for (const e of [-1, 1]) { slope(LEAD, [e * H, CORNICE + 0.42, -Y - 0.6 + 1.7], [e * H, CORNICE + 0.42, 45], [0, TIP - 0.03, 45], [0, TIP - 0.03, -Y - 0.6 + 1.7]); solid(STONE, front(e > 0 ? "e" : "w", e * 21, -53.5), -5.2, 5.2, CORNICE, TOP, -3.2, -0.3); }
    const back = front("n", 0, -45); k.slab(WALL, back, [[-H, CORNICE], [H, CORNICE], [H, CORNICE + 0.42], [0, TIP - 0.05], [-H, CORNICE + 0.42]], -0.3, 0);
    if (!far) { const under = (u) => CORNICE + (TIP - 1.15 - CORNICE) * (1 - abs(u) / H) - 0.45; for (let i = -13; i <= 13; i++) { const u = i * 1.13, room = under(u) - CORNICE - 0.15; if (room < 0.9) continue; const tall = i ? Math.min(room, 4.1 - abs(i) * 0.12) : Math.min(room, 5.6); figure(STONE, f.at(u, 0, 0.45), CORNICE + 0.1, tall); if (i % 2) lump(STONE, f, u + 0.5, CORNICE + 0.7, 0.3, 0.6, 0.6, 0.5); } k.block(STONE, f, -1, 1, CORNICE, CORNICE + 0.5, 0, 0.9); }
  }

  // ---- The base of the dome: a square with cut corners, then a round one.
  { const a = 17.6, c = 10.8, plan = [[c, -a], [a, -c], [a, c], [c, a], [-c, a], [-a, c], [-a, -c], [-c, -a]]; s.skin(WALL, [lift(plan, WALK), lift(plan, 34.6)], { cap: false }); k.ledge(STONE, plan, [[0, 34], [0.3, 34.3], [0.35, 34.9], [-0.8, 35.3]]); k.lid(DECK, plan.map(([x, y]) => [x * 0.96, y * 0.96]), 35.25); if (!far) for (const q of [45, 135, 225, 315]) k.block(DARK, facing(q, (a + c) / Math.SQRT2), -0.6, 0.6, 30.6, 32.8, -0.1, 0.06); }

  // ---- The drum: 32 columns around a wall with tall windows.
  {
    const n = 32, R = 15.55, IN = 12.9;
    lathe(WALL, [[16.9, 35], [16.9, 37], [17.1, 37.1], [17.1, 37.5], [16.7, 37.6], [IN, 37.65]], 64);
    lathe(WALL, [[IN, 37.6], [IN, 48.9]], 64);
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) * 360) / n, [x, , z] = spin(a, R, 0); column(STONE, x, -z, 0.56, 37.6, 48.8, 10); if (i % 2 === 0 || far) { const f = facing((i * 360) / n, IN); if (i % 2 === 0) { k.block(GLASS, f, -0.95, 0.95, 39.2, 47, -0.4, 0.1); if (!far) { for (const u of [-1.15, 1.15]) k.block(STONE, f, u - 0.2, u + 0.2, 39, 47.2, -0.3, 0.4); k.block(STONE, f, -1.45, 1.45, 47, 47.4, -0.3, 0.45); for (const u of [-0.32, 0.32]) k.block(BARS, f, u - 0.05, u + 0.05, 39.2, 47, 0.1, 0.18); for (let y = 40.6; y < 47; y += 1.3) k.block(BARS, f, -0.95, 0.95, y - 0.05, y + 0.05, 0.1, 0.18); } } } else k.block(STONE, facing((i * 360) / n, IN), -0.7, 0.7, 39.2, 47, -0.2, 0.2); }
    lathe(SHADE, [[IN, 48.8], [16.3, 48.8]], 64);
    lathe(STONE, far ? [[16.2, 48.8], [16.3, 51.2], [17.3, 51.7], [17.3, 52.4], [IN, 53.3]] : [[16.3, 48.8], [16.3, 49.6], [16.45, 49.7], [16.45, 50], [16.3, 50.05], [16.3, 51], [16.6, 51.2], [16.65, 51.5], [17.3, 51.7], [17.3, 52.1], [17.45, 52.5], [16.9, 52.6], [16.9, 53], [IN - 0.2, 53.3]], 96);
    if (!far) { for (let i = 0; i < 96; i++) k.block(STONE, facing(i * 3.75, 16.5), -0.22, 0.22, 51.2, 51.7, 0, 0.7); }
    // The balustrade over the columns.
    lathe(STONE, [[16.3, 52.9], [16.95, 52.9], [16.95, 53.2], [16.3, 53.2]], 64); lathe(STONE, [[16.35, far ? 53 : 54.05], [16.95, far ? 53 : 54.05], [16.95, 54.3], [16.35, 54.3], [16.35, far ? 53 : 54.05]], 64);
    if (!far) for (let i = 0; i < n; i++) { const a = ((i + 0.5) * 360) / n; solid(STONE, facing(a, 16.65), -0.45, 0.45, 53.2, 54.05, -0.28, 0.28); for (let j = 1; j < 6; j++) solid(STONE, facing(a + (j * 360) / n / 6, 16.65), -0.12, 0.12, 53.2, 54.05, -0.12, 0.12); }
    // The attic with its 16 arched windows.
    lathe(WALL, [[IN, 53.2], [IN, 59.4]], 64); lathe(STONE, [[IN, 59.2], [IN + 0.25, 59.35], [IN + 0.3, 59.8], [IN + 0.8, 60.1], [IN + 0.85, 60.6], [12.2, 60.8]], 64);
    for (let i = 0; i < 16; i++) { const f = facing(i * 22.5, IN); k.slab(GLASS, f, [[-0.95, 54.6], [0.95, 54.6], ...arc(0, 57.3, 0.95)], -0.4, 0.12); if (!far) { const o = arc(0, 57.3, 1.3), q = arc(0, 57.3, 0.95); for (let j = 0; j + 1 < o.length; j++) k.slab(STONE, f, [q[j], o[j], o[j + 1], q[j + 1]], -0.2, 0.4); for (const e of [-1, 1]) k.block(STONE, f, e * 1.125 - 0.175, e * 1.125 + 0.175, 54.4, 57.3, -0.2, 0.4); k.block(STONE, f, -1.5, 1.5, 54.2, 54.6, -0.2, 0.45); k.block(BARS, f, -0.05, 0.05, 54.6, 58.2, 0.12, 0.2); for (const y of [55.5, 56.4, 57.3]) k.block(BARS, f, -0.95, 0.95, y - 0.05, y + 0.05, 0.12, 0.2); const g = facing((i + 0.5) * 22.5, IN); k.block(STONE, g, -1, 1, 54.9, 58.4, -0.2, 0.14); } }
  }

  // ---- The dome, its 16 ribs, the lantern and the cross.
  {
    const CURVE = [[12.25, 60.8], [12.05, 62.2], [11.6, 63.7], [10.95, 65.5], [10.1, 67.3], [9, 69.1], [7.8, 70.6], [6.4, 72], [5, 73.2], [3.6, 73.9]];
    lathe(LEAD, CURVE, 64); if (!far) for (let i = 0; i < 16; i++) for (let j = 0; j + 1 < CURVE.length; j++) beam(RIB, spin(i * 22.5 + 11.25, CURVE[j][0], CURVE[j][1] + 0.05), spin(i * 22.5 + 11.25, CURVE[j + 1][0], CURVE[j + 1][1] + 0.05), 0.34, 0.26);
    lathe(STONE, [[3.5, 73.4], [3.3, 74.7], [3.45, 75], [4.1, 75.6], [4.15, 76], [2.4, 76.05]], 32); if (!far) { for (let i = 0; i < 16; i++) k.block(STONE, facing(i * 22.5, 3.25), -0.22, 0.22, 74.6, 75.6, 0, 0.75); lathe(IRON, [[4, 76.95], [4.06, 76.95], [4.06, 77.05], [4, 77.05], [4, 76.95]], 32); for (let i = 0; i < 32; i++) solid(IRON, facing(i * 11.25, 4), -0.03, 0.03, 76, 77, 0, 0.05); }
    lathe(WALL, [[2.3, 76], [2.3, 82]], 32); lathe(STONE, [[2.35, 81.3], [2.6, 81.6], [2.65, 82.2], [3.1, 82.6], [3.15, 83], [2.5, 83.3]], 32); lathe(LEAD, [[2.5, 83.3], [2.2, 83.9], [1.6, 84.6], [1.05, 85.3], [0.8, 86.1], [0.5, 86.3]], 24);
    for (let i = 0; i < 8; i++) { const f = facing(i * 45, 2.25); k.slab(GLASS, f, [[-0.5, 76.9], [0.5, 76.9], ...arc(0, 80, 0.5)], -0.3, 0.12); if (!far) { k.block(BARS, f, -0.04, 0.04, 76.9, 80.4, 0.12, 0.2); const [x, , z] = spin(i * 45 + 22.5, 2.5, 0); column(STONE, x, -z, 0.22, 76.1, 81.4, 8); } }
    lathe(IRON, [[0.5, 86.2], [0.28, 86.5], [0.5, 86.8], [0.62, 87.2], [0.45, 87.6], [0.2, 87.8], [0.32, 88.1], [0.3, 88.4], [0.01, 88.5]], 12); beam(IRON, [0, 88.3, 0], [0, 91.6, 0], 0.26, 0.26); beam(IRON, [-1, 90.5, 0], [1, 90.5, 0], 0.26, 0.26);
  }

  // ---- The low annex behind, with its row of pillars.
  { const plan = box(-16.4, 16.4, 48.3, 51.9); s.skin(WALL, [lift(plan, FOOT), lift(plan, 8.2)], { cap: false }); k.ledge(STONE, plan, [[0, 7.6], [0.2, 7.8], [0.6, 8.2], [0.65, 8.7], [-0.2, 8.9]]); k.lid(LEAD, plan, 8.88); const f = front("n", 0, 51.9), n = 11; for (let i = 0; i < n; i++) { const u = -14.6 + (29.2 * i) / (n - 1); k.block(GLASS, f, u - 0.8, u + 0.8, 2.4, 6.6, 0, 0.08); if (!far) { k.block(STONE, f, u + 1.1, u + 1.75, 1.6, 7.6, 0, 0.35); k.block(STONE, f, u - 1, u + 1, 1.9, 2.4, 0, 0.3); } } k.ledge(STONE, plan, [[0.3, FOOT], [0.3, 1.5], [0, 1.7]]); }

  k.lower(GROUND); k.turn(TURN);
  return k.save();
}

if (process.argv[2] === "--save") { writeFileSync(process.argv[3], await pantheon()); writeFileSync(process.argv[4], await pantheon(true)); }
else if (process.argv[2]) {
  const dir = mkdtempSync(join(tmpdir(), "pantheon-")), [file, plain] = ["near.glb", "far.glb"].map((n) => join(dir, n));
  writeFileSync(file, await pantheon()); writeFileSync(plain, await pantheon(true));
  await addLandmark(process.argv[2], file, {
    id: "pantheon-paris", name: "Panthéon", building: "w16407465", by: "antoninguyot", at: AT, plain, source: "https://github.com/william-wei-zhu/opencities", license: "MIT",
    notes: "An original model drawn in site/scripts/art/pantheon-paris.mjs. Plan from OpenStreetMap. The roofs, the cornices, the drum, the dome and the cross are measured from IGN's LiDAR HD. Fronts are drawn from open photos. The columns behind the first row of the portico and the low annex at the back are partly estimated, and sculpture is simplified.",
  }, console.log);
  rmSync(dir, { recursive: true });
}
