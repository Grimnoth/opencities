// Draws Palermo Cathedral with its bell tower and the two arches over the street between them.
//   node site/scripts/art/palermo-cathedral.mjs .cache/palermo/cathedral.glb
//
// The plan is OpenStreetMap's outline (way 49750033, relation 403465 for the bell tower, ODbL). Gutters, the west front, the main apse and the two
// east towers are at the heights of the Regione Siciliana's Carta Tecnica Regionale 1:10.000 (CC BY 4.0), which gives them above the sea. The ground
// in the middle of the church is 24.7 m above the sea there, and that is height 0 here.
// No page we could open gives the height of the dome or the bell tower. They were worked out from photos, and the full calculation wasn't kept. Checked
// again from one photo listed in places/it/palermo/SOURCES.md, whose camera spot was solved from the plan, they fit within about 3 m. So 59 m for the
// cross on the dome and 53 m for the statue on the bell tower may be off by about 3 m.
// Openings, arches, inlay, merlons, cupolas and colors are simplified from the photos listed there. What none of them shows is plain: the west front, the
// north side below its merlons, and the west and north sides of the towers. The merlons and ledges of the high roofs go on around the sides that no photo
// shows, and the open floors of each tower are the same on all four sides.
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin, abs, max, min, hypot, round, sqrt } = Math, s = shape();
const STONE = "ashlar #cda973", PALE = "stone #dcc295", DARK = "stone #6f6152", TILE = "tile #c07a4c", GLASS = "glass #3b3f45", DOOR = "metal #4b3a2b", DOME = "copper #8aa39b", RIB = "copper #6f867f", WHITE = "paint #ece7da", GOLD = "gold #d8a83a", IRON = "metal #3a3a38", PINK = "stone #d3a78e", LOW = -4;

// The church's own frame: u runs from the front in the west to the apse, v to its left (north), and [0, 0] is the middle of the dome.
const TURN = 33.373 * PI / 180, at = (u, v, y) => [9.85 + u * cos(TURN) - v * sin(TURN), y, -(11.65 + u * sin(TURN) + v * cos(TURN))];
const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2, ccw = (p) => (area(p) < 0 ? [...p].reverse() : p), box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** Fills a flat outline with holes. `put` turns its two numbers into a spot, and `back` flips it over. */
const fill = (m, out, holes, put, back = false) => { const v = (p) => p.map(([a, b]) => new Vector2(a, b)), o = ccw(out), h = holes.map((q) => [...ccw(q)].reverse()), all = [...o, ...h.flat()]; for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) { const p = f.map((i) => all[i]); if ((area(p) < 0) !== back) p.reverse(); s.tri(m, ...p.map((q) => put(...q))); } };
const prism = (m, ring, y0, y1, roof = m) => { const o = ccw(ring); o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); }); fill(roof, o, [], (u, v) => at(u, v, y1)); };
/** Stacked rings around one spot, from [height, radius] pairs. */
const turned = (m, u, v, list, sides = 8, turn = PI / sides) => s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 2 * PI + turn; return at(u + max(r, 0.02) * cos(a), v + max(r, 0.02) * sin(a), y); })));
/** A wall seen from outside: from its left foot, how far to the right, up and out. */
const face = ([a, b], [c, d]) => { const l = hypot(c - a, d - b), u = [(c - a) / l, (d - b) / l]; return { l, p: (x, y, z = 0) => at(a + u[0] * x + u[1] * z, b + u[1] * x - u[0] * z, y) }; };
/** The same for a round wall, where `x` runs along the curve. Angles are in radians from u. */
const curve = (u, v, r, a0, a1) => ({ l: r * (a1 - a0), p: (x, y, z = 0) => { const a = a0 + x / r; return at(u + (r + z) * cos(a), v + (r + z) * sin(a), y); } });

/** The line of a pointed arch over `x`, `w` wide. An arch as high as half its width is round. */
const arch = (x, w, spring, top, n = 6) => { const h = w / 2, rise = max(top - spring, h), R = (rise * rise + h * h) / (2 * h); return Array.from({ length: n + 1 }, (_, i) => { const t = -h + (w * i) / n, k = h - abs(t); return [x + t, spring + sqrt(max(0, R * R - (R - k) ** 2))]; }); };
const springOf = (o) => o.top - (o.rise ?? o.w * 0.72);
/** A flat ribbon along a line of points on a wall. */
const ribbon = (m, f, line, wide, z = 0.08) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(-(b[1] - a[1]) / l) * wide / 2, ((b[0] - a[0]) / l) * wide / 2], q = ([x, y], k) => f.p(x + n[0] * k, y + n[1] * k, z); s.quad(m, q(a, -1), q(b, -1), q(b, 1), q(a, 1)); } };
const hood = (m, f, o, wide = 0.25, z = 0.08, grow = 0) => ribbon(m, f, [[o.x - o.w / 2 - grow, o.y], ...arch(o.x, o.w + 2 * grow, springOf(o), o.top + grow), [o.x + o.w / 2 + grow, o.y]], wide, z);
/** A window or door on a wall: a flat pane with a stone edge. */
const pane = (m, f, o, edge = PALE) => { fill(m, [[o.x - o.w / 2, o.y], ...arch(o.x, o.w, springOf(o), o.top), [o.x + o.w / 2, o.y]], [], (x, y) => f.p(x, y, 0.05)); if (edge) hood(edge, f, o, 0.22, 0.12, 0.11); };
const block = (m, f, x0, x1, y0, y1, z0, z1) => { const q = (x, y, z) => f.p(x, y, z); s.quad(m, q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)); s.quad(m, q(x0, y1, z1), q(x1, y1, z1), q(x1, y1, z0), q(x0, y1, z0)); s.quad(m, q(x0, y0, z0), q(x1, y0, z0), q(x1, y0, z1), q(x0, y0, z1)); s.quad(m, q(x0, y0, z0), q(x0, y0, z1), q(x0, y1, z1), q(x0, y1, z0)); s.quad(m, q(x1, y0, z1), q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1)); };
/** A wall with real arched openings that one can look through. Openings that start at the foot of the wall are open to the floor. */
const pierced = (m, f, x0, x1, y0, y1, holes, deep) => {
  const line = (o) => [[o.x - o.w / 2, max(o.y, y0)], ...arch(o.x, o.w, springOf(o), o.top), [o.x + o.w / 2, max(o.y, y0)]], feet = holes.filter((o) => o.y <= y0), out = [[x0, y0], ...feet.flatMap(line), [x1, y0], [x1, y1], [x0, y1]], inner = holes.filter((o) => o.y > y0).map(line);
  fill(m, out, inner, (x, y) => f.p(x, y, 0)); fill(m, out, inner, (x, y) => f.p(x, y, -deep), true);
  for (const o of holes) { const p = line(o); for (let i = 0; i + 1 < p.length; i++) s.quad(m, f.p(...p[i], 0), f.p(...p[i], -deep), f.p(...p[i + 1], -deep), f.p(...p[i + 1], 0)); if (o.y > y0) s.quad(m, f.p(...p[0], 0), f.p(...p.at(-1), 0), f.p(...p.at(-1), -deep), f.p(...p[0], -deep)); }
  s.quad(m, f.p(x0, y1, 0), f.p(x1, y1, 0), f.p(x1, y1, -deep), f.p(x0, y1, -deep)); s.quad(m, f.p(x0, y0, -deep), f.p(x0, y0, 0), f.p(x0, y1, 0), f.p(x0, y1, -deep)); s.quad(m, f.p(x1, y0, 0), f.p(x1, y0, -deep), f.p(x1, y1, -deep), f.p(x1, y1, 0));
};
/** Arches that cross each other: each starts in the middle of the one before it, laid in dark lava stone. */
const laced = (f, x0, x1, n, y, top, wide = 0.26, m = DARK) => { const step = (x1 - x0) / (n + 1); for (let i = 0; i < n; i++) hood(m, f, { x: x0 + (i + 1) * step, w: step * 2, y, top }, wide, 0.06 + (i % 2) * 0.03); };
const blind = (f, x0, x1, n, y, top, m = PALE, wide = 0.22) => { const step = (x1 - x0) / n; for (let i = 0; i < n; i++) hood(m, f, { x: x0 + (i + 0.5) * step, w: step * 0.8, y, top }, wide); };
/** A band of dark inlay, drawn as a row of diamonds between two lines. */
const inlay = (f, x0, x1, y, h, pitch = 1) => { const n = round((x1 - x0) / pitch), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w; s.quad(DARK, f.p(x - w * 0.42, y + h / 2, 0.06), f.p(x, y, 0.06), f.p(x + w * 0.42, y + h / 2, 0.06), f.p(x, y + h, 0.06)); } };
/** Merlons along a wall, with small corbels and a ledge under them. `soft` ones are rounded, the others pointed. */
const crest = (f, y, { soft = false, tall = 1.45, pitch = 1.5, corbels = true, x0 = 0, x1 = f.l } = {}) => {
  const n = max(1, round((x1 - x0) / pitch)), w = (x1 - x0) / n, a = w * 0.36, d = 0.5, bend = f.bend ?? 1;
  for (let i = 0; i < n * bend; i++) block(PALE, f, x0 + ((x1 - x0) * i) / (n * bend), x0 + ((x1 - x0) * (i + 1)) / (n * bend), y - 0.3, y, -0.3, 0.22);
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w, top = soft ? [[a * 1.25, 0], [a, tall * 0.55], [a * 0.72, tall * 0.88], [0, tall], [-a * 0.72, tall * 0.88], [-a, tall * 0.55], [-a * 1.25, 0]] : [[a, 0], [a, tall * 0.62], [0, tall], [-a, tall * 0.62], [-a, 0]];
    for (const back of [false, true]) { const p = top.map(([t, h]) => f.p(x + t, y + h, back ? -d : 0)); for (let j = 1; j + 1 < p.length; j++) s.tri(STONE, ...(back ? [p[0], p[j + 1], p[j]] : [p[0], p[j], p[j + 1]])); }
    for (let j = 0; j + 1 < top.length; j++) { const [[t, h], [q, g]] = [top[j], top[j + 1]]; s.quad(PALE, f.p(x + t, y + h, 0), f.p(x + t, y + h, -d), f.p(x + q, y + g, -d), f.p(x + q, y + g, 0)); }
    if (corbels) { s.quad(DARK, f.p(x - w * 0.3, y - 1.3, 0.05), f.p(x + w * 0.3, y - 1.3, 0.05), f.p(x + w * 0.22, y - 0.45, 0.05), f.p(x - w * 0.22, y - 0.45, 0.05)); block(PALE, f, x + w * 0.38, x + w * 0.62, y - 1.1, y - 0.3, 0, 0.2); }
  }
};
const ledge = (f, y, m = PALE, x0 = 0, x1 = f.l) => block(m, f, x0, x1, y - 0.14, y + 0.14, 0, 0.18);
const cross = (u, v, y0, y1) => { const w = (y1 - y0) * 0.24, y = y0 + (y1 - y0) * 0.66; s.bar(IRON, at(u, v, y0), at(u, v, y1), 0.16); s.bar(IRON, at(u, v - w, y), at(u, v + w, y), 0.16); };

/** `seen` lists the sides that a photo shows, from 0 for the south and 1 for the east to 3 for the west. Only those get the blind arches below the open floors.
 * A slender tower: `w` wide, with open floors between round corner shafts, a gable on each side, four pinnacles and a spire. `floors` holds the height of each string course. */
function slender(u, v, w, { foot, solid, floors, gable, pin, spire, tip, lights = [2, 2, 3], blindFrom = 0, seen = [] }) {
  const h = w / 2, r = w * 0.115, sides = [[[-h, -h], [h, -h]], [[h, -h], [h, h]], [[h, h], [-h, h]], [[-h, h], [-h, -h]]].map(([a, b]) => face([u + a[0], v + a[1]], [u + b[0], v + b[1]])), last = floors.length - 1;
  prism(STONE, box(u - h, u + h, v - h, v + h), foot, solid);
  for (const y of [solid, ...floors]) for (const f of sides) ledge(f, y, PALE, -0.15, w + 0.15);
  if (blindFrom) for (const i of seen) { const f = sides[i]; hood(PALE, f, { x: h, w: w * 0.5, y: blindFrom, top: solid - 0.7 }, 0.28); hood(DARK, f, { x: h, w: w * 0.3, y: blindFrom, top: solid - 1.6 }, 0.22); }
  [solid, ...floors].slice(0, -1).forEach((y0, i) => {
    const y1 = floors[i], n = lights[i], tall = y1 - y0, gap = n === 3 ? w * 0.17 : w * 0.21, holes = Array.from({ length: n }, (_, k) => ({ x: h + (k - (n - 1) / 2) * (gap + w * 0.05), w: gap, y: y0 + tall * 0.12, top: y0 + tall * 0.66, rise: gap * 0.6 }));
    for (const f of sides) { pierced(STONE, f, 0, w, y0, y1, holes, 0.4); hood(PALE, f, { x: h, w: w * 0.62, y: y0 + tall * 0.52, top: y0 + tall * 0.92, rise: w * 0.4 }, 0.2, 0.1); }
    prism(STONE, box(u - h, u + h, v - h, v + h), y0 - 0.05, y0 + 0.02);
  });
  for (const [a, b] of [[-h, -h], [h, -h], [h, h], [-h, h]]) {
    const rings = []; for (let i = 0; i <= last; i++) { const y0 = i ? floors[i - 1] : solid, y1 = floors[i]; rings.push([y0 + 0.1, r * 1.25], [y0 + (y1 - y0) * 0.55, r * 1.05], [y0 + (y1 - y0) * 0.58, r * 1.35], [y0 + (y1 - y0) * 0.75, r * 1.15], [y0 + (y1 - y0) * 0.78, r * 1.35], [y1 - 0.1, r * 1.15]); }
    const y = floors[last]; turned(PALE, u + a, v + b, [[(blindFrom || solid) - 0.2, r * 1.2], ...rings, [y + (pin - y) * 0.45, r * 1.15], [y + (pin - y) * 0.47, r * 1.5], [y + (pin - y) * 0.55, r * 1.4], [y + (pin - y) * 0.8, r * 0.35], [pin, r * 0.3]], 7);
  }
  // The four gables lean back to the spire.
  const y = floors[last]; for (const f of sides) { const q = [f.p(0.1, y), f.p(w - 0.1, y), f.p(h, gable)], b = f.p(h, gable, -h); s.tri(STONE, ...q); s.tri(TILE, q[1], b, q[2]); s.tri(TILE, q[0], q[2], b); ribbon(PALE, f, [[0.1, y], [h, gable], [w - 0.1, y]], 0.25, 0.1); }
  turned(STONE, u, v, [[y, h * 0.72], [spire - 0.2, 0.13], [spire, 0.12], [spire + 0.02, 0.28], [spire + 0.35, 0.28], [spire + 0.45, 0.05]], 8);
  if (tip) cross(u, v, spire + 0.4, tip);
}

// ---------- The long body ----------
const WALL = 23.3, S = -8.1, N = 7.5;
prism(STONE, box(-64.4, -7, S, N), LOW, WALL - 0.4, TILE); prism(STONE, box(-7.2, 8.2, -19.5, 19.2), LOW, WALL - 0.4, TILE); prism(STONE, box(8.2, 18.6, -17.2, 16.6), LOW, WALL - 0.4, TILE);
prism(STONE, box(18.6, 29.4, -16.6, 16), LOW, 28.9, TILE);
/** A tiled roof with its ridge along the middle, inside the merlons. */
const roof = (a, b, half, y, ridge) => { const f = face(a, b); s.quad(TILE, f.p(0, y, half), f.p(f.l, y, half), f.p(f.l, ridge), f.p(0, ridge)); s.quad(TILE, f.p(f.l, y, -half), f.p(0, y, -half), f.p(0, ridge), f.p(f.l, ridge)); for (const [x, k] of [[0, 1], [f.l, -1]]) { const q = [f.p(x, y, -half), f.p(x, y, half), f.p(x, ridge)]; s.tri(STONE, ...(k > 0 ? q : q.reverse())); } s.bar(PINK, f.p(0, ridge + 0.05), f.p(f.l, ridge + 0.05), 1.3, 0.14); };
roof([-63.4, -0.3], [-8, -0.3], 7, WALL - 0.4, 26); roof([0.5, -18.6], [0.5, 18.3], 6.8, WALL - 0.4, 25.8); roof([13.4, -16.2], [13.4, 15.6], 4.8, WALL - 0.4, 25); roof([24, -15.6], [24, 15], 4.9, 28.9, 30.4);

// Merlons on the high walls. The survey's gutters are the ledges under them.
const nS = face([-62, S], [-7.2, S]), nN = face([-7.2, N], [-62, N]), tW = face([-7.2, S], [-7.2, -19.5]), tS = face([-7.2, -19.5], [8.2, -19.5]), tN = face([8.2, 19.2], [-7.2, 19.2]), tWn = face([-7.2, 19.2], [-7.2, N]), qS = face([8.2, -17.2], [18.6, -17.2]), qN = face([18.6, 16.6], [8.2, 16.6]);
for (const f of [nS, nN, { ...tW, l: 11.4 }, tS, tN, tWn, qS, qN]) crest(f, WALL); crest(face([8.2, -19.5], [8.2, -17.2]), WALL); crest(face([8.2, 16.6], [8.2, 19.2]), WALL);
const hS = face([18.6, -16.6], [29.4, -16.6]), hE = face([29.4, -16.6], [29.4, 16]), hN = face([29.4, 16], [18.6, 16]), hW = face([18.6, 16], [18.6, -16.6]);
for (const f of [hS, hE, hN, hW]) crest(f, 29, { soft: true, corbels: false });
// The nave: a tall blind arch in each bay, and a window in every one of them, over the small cupolas.
{ const f = nS, n = 18, w = f.l / n; for (let i = 0; i < n; i++) { const o = { x: (i + 0.5) * w, w: w * 0.78, y: 12, top: 18.4 }; hood(PALE, f, o, 0.28); if (i % 2) pane(GLASS, f, { ...o, w: 1.5, y: 14, top: 17.6 }, DARK); } inlay(f, 0, f.l, 19, 0.6, 1.1); ledge(f, 20.3); ledge(f, 18.8); }
// The transept, with crossing arches, a window and dark bands.
{ const f = tS, y = 9, m = f.l / 2; ledge(f, 13.8); ledge(f, 19.3); inlay(f, 0, f.l, 19.8, 0.6, 1.1); laced(f, 0.3, m - 1.5, 5, 14, 18.2, 0.2, PALE); laced(f, m + 1.5, f.l - 0.3, 5, 14, 18.2, 0.2, PALE); pane(GLASS, f, { x: m, w: 1.9, y: 14.2, top: 18.2 }, DARK); blind(f, 0.4, f.l - 0.4, 7, y, 13, PALE, 0.18); }
{ const f = tW; ledge(f, 19.3); inlay(f, 0, f.l, 19.8, 0.6, 1.1); laced(f, 0.4, f.l - 0.4, 6, 14, 18.2, 0.2, PALE); pane(GLASS, f, { x: f.l * 0.4, w: 1.6, y: 13, top: 17.4 }, DARK); }
// Between the transept and the choir: three windows, each in two rings of dark stone.
{ const f = qS; for (let i = 0; i < 3; i++) { const o = { x: f.l * (i + 0.5) / 3, w: 1.25, y: 15, top: 19 }; pane(GLASS, f, o, PALE); hood(DARK, f, o, 0.35, 0.09, 0.45); hood(PALE, f, o, 0.2, 0.09, 0.8); } ledge(f, 21); }
// The high choir: narrow blind arches with two rows of slits, over a great round window.
const disc = (m, f, x, y, r, z = 0.07, n = 20) => fill(m, Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]), [], (a, b) => f.p(a, b, z)), circle = (m, f, x, y, r, wide, z = 0.12, n = 20) => ribbon(m, f, Array.from({ length: n + 1 }, (_, i) => [x + r * cos((-i / n) * 2 * PI), y + r * sin((-i / n) * 2 * PI)]), wide, z);
{ const f = hS, x0 = 0.2, x1 = 8.2, w = (x1 - x0) / 4; blind(f, x0, x1, 4, 21.2, 27.6); for (let i = 0; i < 4; i++) { const x = x0 + (i + 0.5) * w; circle(DARK, f, x, 26.4, 0.42, 0.14, 0.1, 10); for (const y of [21.6, 23.7]) pane(GLASS, f, { x, w: 0.55, y, top: y + 1.4 }, null); } ledge(f, 20.8, PALE, x0, x1); const x = (x0 + x1) / 2 + 0.3; disc(GLASS, f, x, 16.9, 2.3); circle(PALE, f, x, 16.9, 2.5, 0.5); circle(DARK, f, x, 16.9, 3, 0.3); for (const t of [-1.2, 0, 1.2]) { const k = sqrt(2.3 ** 2 - t * t); ribbon(IRON, f, [[x + t, 16.9 - k], [x + t, 16.9 + k]], 0.1, 0.1); ribbon(IRON, f, [[x - k, 16.9 + t], [x + k, 16.9 + t]], 0.1, 0.1); } }
ledge(hE, 23.6); { const n = 10, w = (hE.l - 5) / n; for (let i = 0; i < n; i++) { const x = 2.5 + (i + 0.5) * w; hood(i % 2 ? PALE : DARK, hE, { x, w: w * 0.8, y: 23.8, top: 27.8 }, 0.28); circle(DARK, hE, x, 26.6, 0.45, 0.14, 0.1, 10); if (i % 3 === 1) pane(GLASS, hE, { x, w: 0.7, y: 24, top: 25.7 }, null); } inlay(hE, 2.5, hE.l - 2.5, 28, 0.5, 1); }

// ---------- The aisles ----------
// The south aisle leaves room for the porch. Its roof leans on the nave, and small tiled cupolas stand on it. Two would lie under the roof of the porch, so they are left out.
const HALL = -21.6, AISLE = 8.4, IN = [-46, -33];
prism(STONE, [[-59.4, S], [-59.4, -25.3], [IN[0], -25.3], [IN[0], HALL], [IN[1], HALL], [IN[1], -25.3], [10, -25.3], [10, S]], LOW, AISLE, TILE);
const lean = (u0, u1, v0, y0, v1, y1) => { const q = [at(u0, v0, y0), at(u1, v0, y0), at(u1, v1, y1), at(u0, v1, y1)], side = v0 < v1; s.quad(TILE, ...(side ? q : [...q].reverse())); for (const u of [u0, u1]) { const t = [at(u, v0, y0), at(u, v1, y0), at(u, v1, y1)]; s.tri(STONE, ...((u === u1) === side ? t : t.reverse())); } };
lean(-58.8, IN[0], -24.6, AISLE, S, 12.4); lean(IN[1], -7.2, -24.6, AISLE, S, 12.4); prism(STONE, box(-62, 18.6, N, 18.4), LOW, 13.4, TILE); lean(-61.5, -7.2, 17.7, 13.4, N, 15.2);
const aw = face([-59.4, -25.3], [-49, -25.3]), ae = face([-30.2, -25.3], [10, -25.3]);
for (const f of [aw, ae]) { crest(f, AISLE + 0.1, { soft: true, tall: 1.35 }); ledge(f, 4.6); inlay(f, 0, f.l, 6.75, 0.3, 0.7); const n = round(f.l / 1.95), w = f.l / n; for (let i = 0; i < n; i++) { const o = { x: (i + 0.5) * w, w: w * 0.78, y: 4.75, top: 6.7 }; hood(PALE, f, o, 0.16); if (f === ae && i % 2) pane(GLASS, f, { ...o, w: 0.75, y: 4.9, top: 6.4 }, null); } }
crest(face([-59.4, S], [-59.4, -25.3]), AISLE + 0.1, { soft: true, tall: 1.35, x0: 4.5 });
for (let i = 0; i < 8; i++) {
  const v = -16.4, y = 11.2, u = -55.6 + i * 5.95; if (u > IN[0] - 1 && u < IN[1]) continue;
  const m = i % 3 === 2 ? "tile #a9893f" : i % 3 ? "tile #7f8d62" : "tile #8c8a4c";
  turned(m, u, v, [[y - 1.6, 2.5], [y - 0.6, 2.35], [y + 0.3, 1.9], [y + 0.75, 1.5]], 10); turned(WHITE, u, v, [[y + 0.7, 1.42], [y + 2.5, 1.42]], 8); turned(PALE, u, v, [[y + 2.5, 1.68], [y + 2.72, 1.68]], 8);
  turned(m, u, v, [[y + 2.7, 1.52], [y + 3.3, 1.42], [y + 3.85, 1.05], [y + 4.2, 0.55], [y + 4.35, 0.2]], 10); turned(PALE, u, v, [[y + 4.3, 0.2], [y + 4.6, 0.24], [y + 4.95, 0.03]], 5);
  for (let k = 0; k < 8; k += 2) { const a = (k / 8) * 2 * PI - PI / 2, d = 1.33, f = face([u + d * cos(a) + 0.42 * sin(a), v + d * sin(a) - 0.42 * cos(a)], [u + d * cos(a) - 0.42 * sin(a), v + d * sin(a) + 0.42 * cos(a)]); s.quad(GLASS, f.p(0, y + 1), f.p(f.l, y + 1), f.p(f.l, y + 2.2), f.p(0, y + 2.2)); }
}
// The tall annex beside the choir and the low one at its corner, with crossing arches.
prism(STONE, box(9.8, 30.4, -25.6, -16), LOW, 14.6, TILE); prism(STONE, box(30.4, 43.1, -25.6, -17.8), LOW, 12, TILE);
const hs = face([9.8, -25.6], [30.4, -25.6]), hw = face([9.8, -17.2], [9.8, -25.6]), ls = face([30.4, -25.6], [43.1, -25.6]), le = face([43.1, -25.6], [43.1, -17.8]), ln = face([43.1, -17.8], [33.8, -17.8]), he = face([30.4, -25.6], [30.4, -18.6]);
for (const f of [hs, hw, he]) crest(f, 14.7, { soft: true, corbels: false, tall: 1.5, pitch: 1.7 }); for (const f of [ls, le, ln]) crest(f, 12.1, { soft: true, corbels: false, pitch: 1.7 });
for (const [f, n] of [[hs, 11], [hw, 4]]) { ledge(f, 10.6); laced(f, 0.2, f.l - 0.2, n, 10.7, 14.1, 0.3); for (let i = 1; i < n; i += 2) pane(GLASS, f, { x: 0.2 + ((i + 1) * (f.l - 0.4)) / (n + 1), w: 0.7, y: 8.4, top: 12.2 }, null); ledge(f, 5); ledge(f, 8); }
for (const f of [ls, le, ln]) { ledge(f, 4.6); const n = round(f.l / 2.6), w = f.l / n; for (let i = 0; i < n; i++) { const o = { x: (i + 0.5) * w, w: 1.5, y: 6, top: 10.2 }; hood(DARK, f, o, 0.3); if (i % 2 === 0) pane(GLASS, f, { ...o, w: 1, y: 6.4, top: 9.6 }, null); } inlay(f, 0, f.l, 10.9, 0.5, 1); }

// ---------- The south porch ----------
// Three pointed arches between two turrets, under a wide gable. People can walk into it, up to the carved door.
const po = face([IN[0], -28], [IN[1], -28]), mid = po.l / 2;
pierced(STONE, po, 0, po.l, -0.6, 12.6, [{ x: mid - 4.35, w: 3.5, y: -0.6, top: 9, rise: 2.15 }, { x: mid, w: 4.5, y: -0.6, top: 9.8, rise: 2.8 }, { x: mid + 4.35, w: 3.5, y: -0.6, top: 9, rise: 2.15 }], 0.75);
for (const [x, w, top, rise] of [[mid - 4.35, 3.5, 9, 2.15], [mid, 4.5, 9.8, 2.8], [mid + 4.35, 3.5, 9, 2.15]]) for (const g of [0.16, 0.48]) hood(g > 0.3 ? PALE : DARK, po, { x, w, y: top - rise, top, rise }, 0.24, 0.1, g);
for (const x of [mid - 2.45, mid + 2.45, 0.32, po.l - 0.32]) { const q = (y) => po.p(x, y, 0.08); s.bar("stone #c9c4b8", q(-0.6), q(6), 0.62); s.bar(PALE, q(6), q(6.8), 0.95); s.bar(PALE, q(-0.6), q(0.3), 0.95); }
ledge(po, 11); ledge(po, 12.6); inlay(po, 0.2, po.l - 0.2, 11.3, 1.1, 0.8); for (const x of [2, mid, po.l - 2]) disc(PALE, po, x, 11.8, 0.55, 0.12, 4);
{ // The gable and its roof, which runs back to the nave.
  const a = po.p(-0.4, 12.7, 0.05), b = po.p(po.l + 0.4, 12.7, 0.05), t = po.p(mid, 15.9, 0.05), back = (p) => { const f = face([IN[0], S], [IN[1], S]); return f.p(...p); }, c = back([-0.4, 12.7]), d = back([po.l + 0.4, 12.7]), r = back([mid, 15.9]);
  s.tri(PALE, a, b, t); s.quad(TILE, b, d, r, t); s.quad(TILE, c, a, t, r); s.quad(STONE, back([-0.4, 8]), po.p(-0.4, 8, -3), po.p(-0.4, 12.7, -3), c); s.quad(STONE, po.p(po.l + 0.4, 8, -3), back([po.l + 0.4, 8]), d, po.p(po.l + 0.4, 12.7, -3));
  for (const k of [-1, 1]) s.bar(STONE, po.p(mid + k * (mid + 0.4), 12.75, 0.1), po.p(mid, 16, 0.1), 0.5, 0.4);
  disc(STONE, po, mid, 14.1, 0.85, 0.14, 12); circle(STONE, po, mid, 14.1, 1.05, 0.16, 0.16, 12); for (const k of [-1, 1]) for (const [x, y, q] of [[1.75, 14.3, 0.4], [1.9, 13.35, 0.42], [2.85, 13.8, 0.38], [2.95, 13.1, 0.26], [3.75, 13.4, 0.3], [4.6, 13.1, 0.22]]) circle(STONE, po, mid + k * x, y, q, 0.16, 0.14, 10);
  const lid = [[0, 0], [po.l, 0], [po.l, 6.4], [0, 6.4]]; fill(PALE, lid, [], (x, z) => po.p(x, 10.6, -z)); // The ceiling inside.
  const inside = face([IN[0], HALL], [IN[1], HALL]); s.quad(PALE, inside.p(0, AISLE), inside.p(inside.l, AISLE), inside.p(inside.l, 11), inside.p(0, 11));
  for (const g of [0.25, 0.7, 1.15]) hood(g > 0.5 && g < 1 ? DARK : PALE, inside, { x: mid, w: 2.2, y: 0, top: 4.6 }, 0.4, 0.1, g); pane(DOOR, inside, { x: mid, w: 2.2, y: 0, top: 4.6 }, null); for (const k of [-1, 1]) block("stone #b9b4a8", inside, mid + k * 4.4 - 1.3, mid + k * 4.4 + 1.3, 0.8, 5, 0, 0.25);
  for (const [u, k] of [[IN[0], 1], [IN[1], -1]]) { const f = k > 0 ? face([u, HALL], [u, -28]) : face([u, -28], [u, HALL]); s.quad(STONE, f.p(0, AISLE - 0.1), f.p(f.l, AISLE - 0.1), f.p(f.l, 12.7), f.p(0, 12.7)); s.quad(STONE, f.p(f.l, AISLE - 0.1, -0.05), f.p(0, AISLE - 0.1, -0.05), f.p(0, 12.7, -0.05), f.p(f.l, 12.7, -0.05)); }
}
for (const u0 of [-49.1, -33]) {
  const u1 = u0 + 3.1, ring = [[u0, -28.5], [u1, -28.5], [u1, -25], [u0, -25]]; prism(STONE, ring, LOW, 13.3); const f = [face(ring[0], ring[1]), face(ring[1], ring[2]), face(ring[3], ring[0])];
  for (const w of f) { crest(w, 13.4, { soft: true, corbels: false, tall: 0.95, pitch: 1.55 }); for (const y of [0.7, 3.6, 7, 10.4]) { ledge(w, y); blind(w, 0.3, w.l - 0.3, 2, y + 0.2, y + 2.7, PALE, 0.2); } }
  for (const p of ring.slice(0, 2)) turned(PALE, ...p, [[-0.5, 0.34], [3.5, 0.26], [3.6, 0.4], [3.8, 0.27], [6.9, 0.26], [7, 0.4], [7.2, 0.27], [10.3, 0.26], [10.4, 0.4], [10.6, 0.27], [13.4, 0.36]], 6);
}

// ---------- The dome ----------
{ const R = 8.3, turns = 32, X = (i, r, k = 0) => { const a = ((i + k) / 8) * 2 * PI; return [r * cos(a), r * sin(a)]; };
  turned(PINK, 0, 0, [[22, 9.7], [25.6, 9.7], [25.8, 9.2]], turns); turned("stone #d2ad75", 0, 0, [[25.7, 8.9], [26.8, 8.9], [27, R], [35, R]], turns);
  turned("stone #d9ba86", 0, 0, [[35, R + 0.05], [35.1, 8.7], [36.2, 8.7], [36.3, 9.2], [36.7, 9.4], [37, 9.45], [37.1, 8.7], [38.9, 8.6], [39, 8.85], [39.3, 8.75]], turns);
  for (let i = 0; i < 8; i++) {
    const f = face(X(i, R + 0.06, -0.12), X(i, R + 0.06, 0.12)), m = f.l / 2; s.quad(PALE, f.p(m - 1.35, 28.7), f.p(m + 1.35, 28.7), f.p(m + 1.35, 33.3), f.p(m - 1.35, 33.3)); s.quad(GLASS, f.p(m - 0.9, 29.2, 0.08), f.p(m + 0.9, 29.2, 0.08), f.p(m + 0.9, 32.8, 0.08), f.p(m - 0.9, 32.8, 0.08)); block(PALE, f, m - 1.55, m + 1.55, 28.4, 28.7, -0.2, 0.25);
    const g = [f.p(m - 1.7, 33.4, 0.3), f.p(m + 1.7, 33.4, 0.3), f.p(m, 34.4, 0.3)]; s.tri(PALE, ...g); block(PALE, f, m - 1.7, m + 1.7, 33.2, 33.45, -0.2, 0.32); for (const k of [-0.5, 0.5]) ribbon(IRON, f, [[m + k * 0.7, 29.2], [m + k * 0.7, 32.8]], 0.08, 0.12);
    for (const k of [0.36, 0.64]) { const [x, y] = X(i, R + 0.12, k), a = ((i + k) / 8) * 2 * PI, p = (o, r) => [r * cos(a) - o * sin(a), r * sin(a) + o * cos(a)]; prism("stone #d9ba86", [p(-0.55, R - 0.3), p(-0.55, R + 0.35), p(0.55, R + 0.35), p(0.55, R - 0.3)], 27, 34.2); prism(PALE, [p(-0.7, R - 0.3), p(-0.7, R + 0.5), p(0.7, R + 0.5), p(0.7, R - 0.3)], 34.2, 35.05); turned(PALE, ...X(i, 8.7, k), [[39, 0.5], [39.7, 0.42], [40, 0.5], [40.4, 0.3], [40.7, 0.05]], 6); }
  }
  const c = (y) => { const t = (y - 39.2) / 9.5; return 2.3 + 6.05 * sqrt(max(0, 1 - t ** 2.05)) ; }, ys = Array.from({ length: 10 }, (_, i) => 39.2 + 9.5 * sin((i / 9) * PI / 2));
  turned(DOME, 0, 0, ys.map((y) => [y, c(y)]), turns);
  for (let i = 0; i < 8; i++) for (const k of [0.36, 0.64]) for (let j = 0; j < 8; j++) { const a = ((i + k) / 8) * 2 * PI, p = (y, o) => at((c(y) + 0.07) * cos(a) - o * sin(a), (c(y) + 0.07) * sin(a) + o * cos(a), y + 0.04); s.quad(RIB, p(ys[j], -0.16), p(ys[j], 0.16), p(ys[j + 1], 0.13), p(ys[j + 1], -0.13)); }
  turned("stone #d2ad75", 0, 0, [[48.4, 2.9], [49, 2.9], [49.1, 2.1], [52.1, 2], [52.2, 2.35], [52.5, 2.75], [52.8, 2.75], [52.9, 2.1], [53.6, 1.35], [54.6, 0.75], [55, 0.6]], 16);
  for (let i = 0; i < 8; i++) { const f = face(X(i, 2.06, -0.16), X(i, 2.06, 0.16)); pane(GLASS, f, { x: f.l / 2, w: 0.8, y: 49.5, top: 51.7, rise: 0.4 }, null); turned(PALE, ...X(i, 2.15, 0.5), [[49.1, 0.24], [52.2, 0.2]], 5); }
  for (let i = 0; i < 16; i++) { const p = (k) => X(i / 2, 3, k); s.bar(IRON, at(...p(0), 49.9), at(...p(0.5), 49.9), 0.08); s.bar(IRON, at(...p(0), 49), at(...p(0), 49.9), 0.07); s.bar(IRON, at(...X(i / 2, 9.3, 0), 38), at(...X(i / 2, 9.3, 0.5), 38), 0.08); s.bar(IRON, at(...X(i / 2, 9.3, 0), 37), at(...X(i / 2, 9.3, 0), 38), 0.08); }
  turned("copper #a8693c", 0, 0, [[54.9, 0.3], [55.1, 0.5], [55.5, 0.66], [55.9, 0.5], [56.1, 0.15]], 10); cross(0, 0, 56, 59);
}

// ---------- The east end ----------
/** A round apse with crossing arches in lava stone, bands of inlay and rounded merlons. */
const apse = (u, v, r, top, tiers, n, bands) => { const f = { ...curve(u, v, r, -PI / 2, PI / 2), bend: 1 }, k = 16, ring = Array.from({ length: k + 1 }, (_, i) => { const a = -PI / 2 + (i / k) * PI; return [u + r * cos(a), v + r * sin(a)]; }); prism(STONE, [...ring, [u - 1.5, v + r], [u - 1.5, v - r]], LOW, top, TILE); crest(f, top + 0.1, { soft: true, corbels: true }); for (const [y, h] of tiers) { laced(f, 0.1, f.l - 0.1, n, y, h, 0.3); for (let i = 1; i <= n; i += 2) { const x = 0.1 + (i * (f.l - 0.2)) / (n + 1), w = r > 5 ? 1.3 : 0.9; pane(GLASS, f, { x, w: w * 0.7, y: y + 0.6, top: h - 1.6 }, null); hood(PALE, f, { x, w: w * 0.7, y: y + 0.6, top: h - 1.6 }, 0.25, 0.09, 0.25); circle(DARK, f, x, h - 0.2, 0.42, 0.16, 0.14, 8); } } for (const [y, h] of bands) { inlay(f, 0, f.l, y, h, 0.95); for (let i = 0; i < k; i++) { block(PALE, f, (f.l * i) / k, (f.l * (i + 1)) / k, y - 0.25, y - 0.1, 0, 0.12); block(PALE, f, (f.l * i) / k, (f.l * (i + 1)) / k, y + h + 0.1, y + h + 0.22, 0, 0.12); } } return ring; };
{ const ring = apse(30.6, -0.1, 7.2, 21.4, [[2.4, 9.4], [11, 17.4]], 9, [[0.6, 0.9], [9.9, 0.7], [18.3, 1.1]]), top = at(29.4, -0.1, 24.2); for (let i = 0; i + 1 < ring.length; i++) s.tri(TILE, at(...ring[i], 21.5), at(...ring[i + 1], 21.5), top); }
for (const v of [-10.7, 10.3]) apse(30.2, v, 3.1, 15.6, [[2.4, 8.4], [9.2, 13]], 5, [[0.6, 0.8], [13.4, 0.8]]);
// The two towers beside the apses stand on heavy feet with a crown of merlons.
for (const [v, clock, seen] of [[-16, true, [0, 1]], [15.8, false, [1, 2]]]) {
  const u = 31.3, h = 2.55, b = [[u - h, v - h], [u + h, v - h], [u + h, v + h], [u - h, v + h]]; prism(STONE, b, LOW, 17); b.forEach((p, i) => { const f = face(p, b[(i + 1) % 4]); crest(f, 17.1, { soft: true, tall: 1.3 }); if (!seen.includes(i)) return; laced(f, 0.2, f.l - 0.2, 2, 9.2, 14, 0.28); inlay(f, 0, f.l, 14.6, 0.6, 0.9); ledge(f, 8.6); });
  slender(u, v, 4.1, { foot: 16.9, solid: 24, floors: [28.3, 32.4, 36.2], gable: 38, pin: 39.4, spire: 41.6, tip: 43, blindFrom: 18.8, seen });
  if (clock) { const f = face([u - 2.05, v - 2.05], [u + 2.05, v - 2.05]), x = 2.05, y = 20.9; disc(STONE, f, x, y, 1.98, 0.2, 24); disc(WHITE, f, x, y, 1.75, 0.24, 24); circle(DARK, f, x, y, 1.85, 0.14, 0.26, 24); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; ribbon(IRON, f, [[x + 1.25 * cos(a), y + 1.25 * sin(a)], [x + 1.6 * cos(a), y + 1.6 * sin(a)]], 0.13, 0.28); } ribbon(IRON, f, [[x, y], [x + 0.45, y - 0.8]], 0.2, 0.3); ribbon(IRON, f, [[x, y], [x + 1.35, y + 0.35]], 0.14, 0.31); }
}

// ---------- The front and the street ----------
// No photo that we list shows the west front, so its wall is plain.
{ const W = -64.6, ring = box(W, -62.8, -8.4, 7.8), f = face([W, 7.8], [W, -8.4]); prism(STONE, ring, LOW, 25.7); crest(f, 25.8, { tall: 1.5 }); crest(face([-62.8, -8.4], [-62.8, 7.8]), 25.8, { tall: 1.5, corbels: false });
  for (const [v, seen] of [[-10.4, [0, 1]], [9.8, [1]]]) { slender(-62.9, v, 4.1, { foot: LOW, solid: 20.4, floors: [24.4, 28.5, 32.2], gable: 33.7, pin: 35, spire: 37, tip: 38.4, blindFrom: 14.6, seen }); if (seen[0]) continue; const f = face([-64.95, v - 2.05], [-60.85, v - 2.05]); for (const y of [4.8, 9.6, 14.2]) { ledge(f, y); blind(f, 0.7, 3.4, 1, y - 4, y - 0.9); } }
}
{ // The bell tower: a plain block up to 26 m, then a gallery between four turrets, and a lantern of two open floors. The photos show its south and east sides, so the other two are plain.
  const [a, b, c, d] = [-84.85, -76.35, -8.95, 7.05], C = [-80.6, 2.2], ring = box(a, b, c, d); prism(STONE, ring, LOW, 26); prism(STONE, box(a + 0.7, b - 0.7, c + 0.7, d - 0.7), 26, 28.4);
  const sides = ring.map((p, i) => face(p, ring[(i + 1) % 4])); for (const [side, f] of sides.entries()) { if (side < 2) for (let i = 0, n = round(f.l / 0.95); i < n; i++) block(PALE, f, ((i + 0.25) * f.l) / n, ((i + 0.75) * f.l) / n, 25.2, 25.8, 0, 0.3); block(PALE, f, -0.35, f.l + 0.35, 25.75, 26.15, -0.2, 0.35); }
  const e = 0.35, inner = box(a + e, b - e, c + e, d - e); inner.forEach((p, i) => { const f = face(p, inner[(i + 1) % 4]), long = f.l > 10, n = long ? 7 : 3, w = (f.l - 4.4) / n, holes = Array.from({ length: n }, (_, k) => ({ x: 2.2 + (k + 0.5) * w, w: w * 0.68, y: 28.2, top: 31.4 })); pierced(STONE, f, 0, f.l, 26.1, 32.2, i > 1 ? [] : long ? [holes[0], holes[6]] : holes, 0.5); if (long && i < 2) for (const o of holes.slice(1, 6)) hood(PALE, f, o, 0.25); ledge(f, 27.8); crest(f, 32.3, { tall: 1.2, pitch: 1.25, corbels: false, x0: 2.2, x1: f.l - 2.2 }); });
  for (const [u, v] of [[a + 1.4, c + 1.4], [b - 1.4, c + 1.4], [b - 1.4, d - 1.4], [a + 1.4, d - 1.4]]) { const h = 1.12, q = box(u - h, u + h, v - h, v + h); prism(STONE, q, 26.1, 34); q.forEach((p, i) => { const f = face(p, q[(i + 1) % 4]); for (const y of [28.6, 31.2, 33.8]) { ledge(f, y); if (i < 2) hood(PALE, f, { x: h, w: 1, y: y - 2, top: y - 0.5 }, 0.18); } turned(PALE, ...p, [[26.1, 0.3], [28.5, 0.24], [28.6, 0.36], [28.8, 0.24], [31.1, 0.24], [31.2, 0.36], [31.4, 0.24], [33.9, 0.3], [34.2, 0.36]], 6); }); prism(PALE, box(u - 1.4, u + 1.4, v - 1.4, v + 1.4), 34, 34.35); turned(STONE, u, v, [[34.3, 1.15], [37.2, 0.08], [37.3, 0.14], [37.5, 0.03]], 8); s.bar(IRON, at(u, v, 37.4), at(u, v, 38.6), 0.08); }
  slender(...C, 5.4, { foot: 28, solid: 32.6, floors: [39.6, 45.2], lights: [2, 3], gable: 47.6, pin: 48, spire: 51 }); turned(GOLD, ...C, [[51.3, 0.12], [51.5, 0.3], [52.2, 0.24], [52.5, 0.3], [52.7, 0.12], [52.85, 0.17], [53, 0.04]], 7);
  // Two pointed arches cross the street. The nearer one carries a parapet.
  for (const [v, y1, top] of [[-7.6, 19.4, 17.2], [5.7, 18.6, 16.4]]) { const f = face([b, v - 1.2], [-64.6, v - 1.2]), o = { x: f.l / 2, w: f.l - 1.4, y: LOW, top, rise: 7.4 }; pierced(STONE, f, 0, f.l, LOW, y1, [o], 2.4); const g = face([-64.6, v + 1.2], [b, v + 1.2]); hood(PALE, f, { ...o, y: top - 7.4 }, 0.4, 0.1, 0.2); for (const w of [f, g]) ledge(w, y1); }
}

writeFileSync(process.argv[2], glb(s)); console.log(`${process.argv[2]}: ${round([...s.sets.values()].reduce((t, p) => t + p.length / 9, 0))} triangles`);
