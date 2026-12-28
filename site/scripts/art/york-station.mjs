// York station: the curved roof over its platforms and the building in front, drawn in code. Run: node site/scripts/art/york-station.mjs places/gb/york
// The curve, the four arches and the heights are read from the Environment Agency's laser scan.
// The columns, ribs, glass and brick follow openly licensed photos on Geograph (https://www.geograph.org.uk/photo/5398361, /5716781, /8445341 and /7654885).
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { M, around, bays, mix, side, york } from "./york-kit.mjs";

const { PI, abs, ceil, cos, hypot, max, min, round, sin } = Math, d = york(), { k } = d, { s: set } = k;
const BUFF = "brick #c0a26f", PALE = "stone #cdb78a", ROOF = "slate #6d7276", GLAZED = "paint #bcc6ca", UNDER = "paint #55524e", SKY = "paint #cfd8dc", RIB = "paint #8c877b", WHITE = "paint #e6e2d6", BLUE = "paint #2c3b50", GLASS = "slate #46525a", GLOW = "lamp #d9b472";

const HOME = [53.958, -1.0932], UPSTAIRS = "w1546597011";
/** A plan with its corners running to the left, as its walls need them. */
const turned = (plan) => (ShapeUtils.area(plan.map(([x, y]) => new Vector2(x, y))) < 0 ? [...plan].reverse() : plan);

// The platforms bend around a spot far to the west. `t` runs north along the curve and `e` is how far east of its western edge, both in meters.
const CENTER = [-459.4, 90], R = 433.3, SHIFT = [[-187, -4.5], [-140, -1], [-100, 1], [-60, 2], [-20, 2], [10, 0], [41, -2.5]];
const shift = (t) => { const i = max(0, SHIFT.findIndex(([u]) => u >= t) - 1), [a, b] = [SHIFT[i], SHIFT[i + 1]]; return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0])); };
const at = (t, e, own = true) => { const r = R + e + (own ? shift(t) : 0), a = t / R; return [CENTER[0] + r * cos(a), CENTER[1] + r * sin(a)]; }, up = ([x, y], z) => [x, z, -y];
const T = Array.from({ length: 23 }, (_, i) => mix(-187, 41, i / 22)), EDGES = [0, 17.5, 42, 60, 71.5], TOPS = [14, 15.3, 14, 12], FOOT = 8.2, STEPS = 12;

for (let q = 0; q < 4; q++) {
  const [a, b] = [EDGES[q], EDGES[q + 1]], c = (a + b) / 2, half = (b - a) / 2, bow = Array.from({ length: STEPS + 1 }, (_, i) => { const w = PI * (1 - i / STEPS); return [c + half * cos(w), FOOT + (TOPS[q] - FOOT) * sin(w)]; });
  for (let j = 0; j + 1 < T.length; j++) for (let i = 0; i < STEPS; i++) {
    const [p, r] = [bow[i], bow[i + 1]], glass = i >= 4 && i < 8, piece = (m, g, low) => { const z = [up(at(T[j], p[0]), p[1] - low), up(at(T[j], r[0]), r[1] - low), up(at(T[j + 1], r[0]), r[1] - low), up(at(T[j + 1], p[0]), p[1] - low)]; d.face(m, [0, g, 0], ...z); };
    piece(glass ? GLAZED : ROOF, 1, 0); piece(glass ? SKY : UNDER, -1, 0.05);
    // A rib every ten meters, which hangs a little below the roof.
    const n = (t, [e, y], low) => up(at(t, e), y - low);
    for (const [t0, t1] of [[T[j], T[j] + 0.5]]) { d.face(RIB, [0, -1, 0], n(t0, p, 0.55), n(t0, r, 0.55), n(t1, r, 0.55), n(t1, p, 0.55)); d.face(RIB, [0, 0, 1], n(t0, p, 0.55), n(t0, r, 0.55), n(t0, r, 0.05), n(t0, p, 0.05)); d.face(RIB, [0, 0, -1], n(t1, p, 0.55), n(t1, r, 0.55), n(t1, r, 0.05), n(t1, p, 0.05)); }
  }
  // The glazed screens at both ends, with bars like a fan.
  for (const [t, z] of [[-187, 1], [41, -1]]) {
    const hub = [c, FOOT], spot = ([e, y], o = 0) => { const v = up(at(t, e), y); return [v[0], v[1], v[2] + z * o]; };
    const inner = bow.map(([e, y]) => [mix(c, e, 0.42), mix(FOOT, y, 0.42)]);
    for (let i = 0; i < STEPS; i++) for (const g of [z, -z]) { d.face(GLAZED, [0, 0, g], spot(inner[i]), spot(inner[i + 1]), spot(bow[i + 1]), spot(bow[i])); d.face(ROOF, [0, 0, g], spot(hub), spot(inner[i]), spot(inner[i + 1])); }
    for (let i = 1; i < STEPS; i++) set.bar(WHITE, spot(inner[i], 0.05), spot(bow[i], 0.05), 0.22, -0.22);
    for (let i = 0; i < STEPS; i++) { set.bar(WHITE, spot(inner[i], 0.05), spot(inner[i + 1], 0.05), 0.25, -0.25); set.bar(WHITE, spot(bow[i], 0.05), spot(bow[i + 1], 0.05), 0.4, -0.4); }
    set.bar(WHITE, spot([a, FOOT]), spot([b, FOOT]), 0.45, -0.45);
  }
}
// White iron columns with blue feet, and the gutters that they carry.
for (const e of [17.5, 42, 60]) for (let j = 0; j < T.length; j++) {
  k.turned(BLUE, ...at(T[j], e), [[0.45, 0.2], [0.45, 1.5]], 8); k.turned(WHITE, ...at(T[j], e), [[0.33, 1.5], [0.27, 6.6], [0.6, 7.3], [0.6, 7.6]], 8);
  if (j + 1 < T.length) for (const [o, z] of [[-0.45, -1], [0.45, 1]]) d.face(RIB, [z, 0, 0], up(at(T[j], e + o), 7.5), up(at(T[j + 1], e + o), 7.5), up(at(T[j + 1], e + o), FOOT + 0.2), up(at(T[j], e + o), FOOT + 0.2));
  if (j + 1 < T.length) d.face(RIB, [0, -1, 0], up(at(T[j], e - 0.45), 7.5), up(at(T[j + 1], e - 0.45), 7.5), up(at(T[j + 1], e + 0.45), 7.5), up(at(T[j], e + 0.45), 7.5));
}
// The brick walls along both sides, with round windows over the arches. The tracks are in rails.json.
for (let j = 0; j + 1 < T.length; j++) for (const [e, out] of [[0, false], [71.5, true]]) {
  if (out && T[j] > -122 && T[j] < -20) continue; // The front building stands here.
  const ends = [at(T[j], e), at(T[j + 1], e)];
  for (const inside of [false, true]) { const f = out !== inside ? side(...ends) : side(ends[1], ends[0]), m = f.long / 2; k.wall(BUFF, f, 0, f.long, 0, FOOT + 0.2, 0, [{ u0: m - 1.6, u1: m + 1.6, y0: 1.3, y1: 4.9, arch: true, deep: 0.25, fill: (h, z) => k.pane(inside && j % 2 ? GLOW : GLASS, f, h.u0, h.u1, h.y0, h.y1, z) }]); d.band(PALE, f, 0, f.long, 5.6, 0.3, 0.12); k.hoop(PALE, f, [m, 6.8], [[0.95, 0], [0.95, 0.1], [0.7, 0.1], [0.7, 0.02]], 12); for (let i = 0; i < 12; i++) { const w = (i / 6) * PI, v = ((i + 1) / 6) * PI; set.tri(GLASS, f.at(m, 6.8, 0.03), f.at(m + 0.7 * cos(w), 6.8 + 0.7 * sin(w), 0.03), f.at(m + 0.7 * cos(v), 6.8 + 0.7 * sin(v), 0.03)); } }
}

// The building in front. Each part is four corners on the curve, and a height.
const part = (t0, t1, e0, e1, h, { arches = 0, rail = false, roof = null, windows = 0, wide = 3.4 } = {}) => {
  const plan = [at(t0, e1, false), at(t1, e1, false), at(t1, e0, false), at(t0, e0, false)];
  around(plan).forEach((f, i) => {
    const front = i === 0, n = max(1, round(f.long / 4.9)), holes = arches && i !== 2 ? bays(1, f.long - 1, n).map((c) => ({ u0: c - wide / 2, u1: c + wide / 2, y0: 0.05, y1: arches, arch: true, deep: 0.7, fill: (q, z) => { k.pane(GLASS, f, q.u0, q.u1, q.y0, q.y1, z); for (const x of [0.25, 0.5, 0.75]) k.block(PALE, f, mix(q.u0, q.u1, x) - 0.06, mix(q.u0, q.u1, x) + 0.06, 0, q.y1 - 0.25, z, z + 0.08); k.block(PALE, f, q.u0, q.u1, 2.7, 2.85, z, z + 0.08); if (front) k.pane(GLOW, f, q.u0 + 0.2, q.u1 - 0.2, 0.7, 2.6, z + 0.03); } })) : [];
    if (windows && f.long > 3) for (const c of bays(0.8, f.long - 0.8, max(1, round(f.long / 3.6)))) for (let j = 0; j < windows; j++) { const y = 1 + j * 3.9; if (y + 2.6 < h) holes.push({ u0: c - 0.65, u1: c + 0.65, y0: y, y1: y + 2.4, arch: true, rise: 0.4, deep: 0.25, fill: (q, z) => { k.pane((i + j) % 3 ? GLASS : GLOW, f, q.u0, q.u1, q.y0, q.y1, z); k.block(WHITE, f, c - 0.05, c + 0.05, q.y0, q.y1, z, z + 0.06); k.block(WHITE, f, q.u0, q.u1, y + 1.2, y + 1.3, z, z + 0.06); } }); }
    k.wall(BUFF, f, 0, f.long, 0, h, 0, holes); d.band(PALE, f, 0, f.long, h, 0.5, 0.35);
    if (arches && i !== 2) { d.band(PALE, f, 0, f.long, 3.4, 0.22, 0.12); for (const h2 of holes) d.hood(f, { ...h2, rise: (h2.u1 - h2.u0) / 2 }, PALE, 0.3, 0.12); }
    if (rail) { k.block(PALE, f, 0, f.long, h + 0.2, h + 0.4, -0.5, -0.05); k.block(PALE, f, 0, f.long, h + 1.1, h + 1.3, -0.5, -0.05); d.back(PALE, f, 0, f.long, h + 0.2, h + 0.4, -0.5); d.back(PALE, f, 0, f.long, h + 1.1, h + 1.3, -0.5); const m = round(f.long / 0.5); for (const c of bays(0, f.long, m)) k.square(PALE, ...f.plan(c, -0.28), [[0.12, h + 0.4], [0.12, h + 1.1]]); for (const c of [...bays(1, f.long - 1, n).map((v) => v - (f.long - 2) / n / 2), f.long - 0.4]) k.square(PALE, ...f.plan(max(0.4, c), -0.28), [[0.42, h], [0.42, h + 1.45], [0.5, h + 1.5], [0.05, h + 1.65]]); }
  });
  if (roof) { const m = plan.reduce(([x, y], p) => [x + p[0] / 4, y + p[1] / 4], [0, 0]), small = plan.map((p) => [mix(p[0], m[0], 0.55), mix(p[1], m[1], 0.55)]); d.slopes(ROOF, plan, h, small, roof); k.lid(M.lead, small, roof); } else k.lid(M.lead, plan, h);
};
part(-122, -20, 72.5, 81, 5.8, { windows: 1 }); part(-93, -54.5, 81, 102.5, 7.2, { arches: 5.6, rail: true });
part(-88, -66, 74, 82, 12, { windows: 3, roof: 13.4 }); part(-62, -45, 72.5, 92, 9.4, { windows: 2, roof: 11.4 }); part(-137, -121, 72.5, 88, 4, { windows: 1 }); part(-45, -21, 72.5, 80, 5.8, { windows: 1 });
k.square(BUFF, ...at(-86, 78, false), [[0.7, 12], [0.7, 15.4], [0.85, 15.5], [0.85, 15.9], [0.05, 16]]);
// Tearooms and offices on the western platform.
part(-62, 14, -13.2, -0.4, 6.4, { windows: 1 });

// Outlines from OpenStreetMap, in meters from the middle of the station: roofs beyond the ends of the shed, platforms and kiosks.
const { roofs, platforms, kiosks } = JSON.parse(readFileSync(new URL("york-station.json", import.meta.url), "utf8"));
for (const plan of Object.values(roofs)) {
  k.lid(ROOF, plan, 5.7);
  for (const f of around(plan)) { k.pane(WHITE, f, 0, f.long, 5.1, 5.7, 0); d.back(WHITE, f, 0, f.long, 5.1, 5.7, -0.05); if (f.long > 20) for (const c of bays(0, f.long, round(f.long / 11))) k.square(WHITE, ...f.plan(c, -2.2), [[0.16, 0.3], [0.16, 5.7]]); }
}

// The platforms, and the paving between the ends of the tracks and the front building, which goes as far as a guess. `npm run trains` leaves out nine platforms, because their outlines come too close to a track. Here each edge moves back to where the trains have room, and the top follows the track beside it.
// They go into rails.json, which draws them in daylight, because a model's own floor is nearly black under its roof.
const { center } = JSON.parse(readFileSync(`${process.argv[2]}/place.json`, "utf8")), rails = JSON.parse(readFileSync(`${process.argv[2]}/rails.json`, "utf8")), KX = METERS * cos((center[0] * PI) / 180), ROOM = 1.8, TOP = 0.8, floors = [];
const tracks = rails.tracks.flatMap(([, ...n]) => { const p = [0, 0, 0], line = []; for (let i = 0; i < n.length; i += 3) { for (const j of [0, 1, 2]) p[j] += n[i + j]; line.push([p[0] / 10 - (HOME[1] - center[1]) * KX, p[1] / 10 - (HOME[0] - center[0]) * METERS, p[2] / 10]); } return line.slice(1).map((q, i) => [line[i], q]); }).filter(([a]) => hypot(a[0], a[1]) < 700);
const beside = ([x, y]) => { let best = [Infinity]; for (const [a, b] of tracks) { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)), q = a.map((v, i) => mix(v, b[i], t)), d = hypot(x - q[0], y - q[1]); if (d < best[0]) best = [d, q]; } return best; };
for (const plan of Object.values(platforms)) {
  const edge = plan.flatMap((p, i) => { const q = plan[(i + 1) % plan.length], n = max(1, ceil(hypot(q[0] - p[0], q[1] - p[1]) / 4)); return Array.from({ length: n }, (_, j) => [mix(p[0], q[0], j / n), mix(p[1], q[1], j / n)]); });
  const moved = edge.map((p) => { for (let i = 0; i < 4; i++) { const [d, q] = beside(p); if (d >= ROOM) break; p = q.slice(0, 2).map((v, j) => v + ((p[j] - v) / (d || 1)) * (ROOM + 0.01)); } return p; }), high = moved.map((p) => beside(p)[1][2] + TOP);
  // Corners that hardly bend go out again, because the viewer paints its yellow line only along sides of 9 m or more.
  const all = moved.map((p, i) => [...p, high[i]]), few = [all[0]];
  for (let i = 0; i < all.length;) { let j = i + 1; for (let n = j + 1; n <= all.length && n - i < 12; n++) { const a = all[i], b = all[n % all.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; if (all.slice(i + 1, n).every((p, m) => abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l < 0.12 && abs(mix(a[2], b[2], (m + 1) / (n - i)) - p[2]) < 0.12)) j = n; else break; } if (j < all.length) few.push(all[j]); i = j; }
  floors.push(few);
}
const kept = rails.platforms.filter(([x, y]) => !floors.some((f) => f.some((p) => hypot(p[0] + (HOME[1] - center[1]) * KX - x / 10, p[1] + (HOME[0] - center[0]) * METERS - y / 10) < 20)));
// The paving lies almost on the ground, because people walk on the map's ground and would sink into anything higher.
// Each side of the paving is shorter than 9 m, because the viewer paints a yellow line along longer ones.
for (const [t0, t1, e0, e1, y] of [[-136.5, -10, 36, 71.5, 0.1], [-91, -62.5, 0.2, 14, 0.1], [-187, -136.5, 49.6, 71.5, 0.1], [-10, 41, 52.9, 71.5, 0.1]]) {
  const go = (a, b) => { const n = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 7); return Array.from({ length: n }, (_, i) => [...at(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)), y]); };
  floors.push([...go([t0, e0], [t0, e1]), ...go([t0, e1], [t1, e1]), ...go([t1, e1], [t1, e0]), ...go([t1, e0], [t0, e0])]);
}
const packed = (f) => { let last = [0, 0, 0]; return f.flatMap(([x, y, z]) => { const now = [x + (HOME[1] - center[1]) * KX, y + (HOME[0] - center[0]) * METERS, z].map((v) => round(v * 10)), step = now.map((v, i) => v - last[i]); last = now; return step; }); };
writeFileSync(`${process.argv[2]}/rails.json`, JSON.stringify({ ...rails, platforms: [...kept, ...floors.map(packed)] }) + "\n");
// Kiosks stand on the platforms. The scan sees only the roof above them, so their height is a guess. The café on the footbridge is over the newsagent.
for (const [id, plan] of Object.entries(kiosks)) { const base = id === UPSTAIRS ? 4.3 : 0, high = id === UPSTAIRS ? 7.4 : 4.3; d.prism(id === UPSTAIRS ? WHITE : BUFF, M.lead, turned(plan), base, high); for (const f of around(turned(plan))) { k.block(BLUE, f, 0, f.long, high - 0.7, high - 0.15, 0, 0.12); if (f.long > 3) k.pane(GLOW, f, 0.6, f.long - 0.6, id === UPSTAIRS ? 5 : 1.9, high - 0.9, 0.03); } }

let count = 0; for (const p of set.sets.values()) count += p.length / 9; console.log(round(count), "triangles", set.sets.size, "colors");
await d.place(process.argv[2], { home: HOME, id: "york-station", name: "York Station", building: "w88112328", replaces: ["w1546558507", "w1546587981", "w1546587989", "w1546597009", "w88143645", ...Object.keys(roofs), ...Object.keys(kiosks)], open: true, notes: "The curve of the platforms, the four arches of the roof and the heights are read from the Environment Agency's laser scan. The platforms and kiosks have their outlines from OpenStreetMap. The height of the kiosks, the spots of the columns, the windows and the colors are estimated from openly licensed photos on Geograph." });
