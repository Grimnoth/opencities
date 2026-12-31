// Draws Tradewinds School in Honolulu: the blue main building, the red schoolhouse, the small red cottage and the yard between them, with the hall next door and the freeway's wall behind.
//   node --experimental-strip-types site/scripts/art/tradewinds.mjs places/us/honolulu
// Run it again after `npm run new`, `npm run measure` or another change of the ground. It is safe to repeat.
// Plans, roofs, fences, the wall and the ground are measured in the 2020 laser scan of the US Geological Survey (HI_NOAAMauiOahu_2_B20), about 25 points to a square meter.
// Colors, doors, windows and the things in the yard follow the photos on https://tradewinds.school/about/campus. The windows on the sides that no photo shows are typical ones.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { finerGround } from "../../../packages/opencities/src/builder/finer.mjs";
import { METERS, inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { EMPTY, readScan } from "../../../packages/opencities/src/builder/scan.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { arc, box, london, side } from "./london-kit.mjs";

const { PI, abs, cos, sin, hypot, max, min, round, floor, ceil } = Math;
const folder = process.argv[2] ?? "places/us/honolulu", json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), save = (f, v) => writeFileSync(join(folder, f), v);
const place = json("place.json"), p = project(place.center);

// ---------------------------------------------------------------- the plan
// u runs along the freeway's wall, away from 10th Avenue, and v toward the houses, in meters. Heights are meters above the sea.
/** The middle of the plan in the scan, and how far OpenStreetMap's outlines lie from the scan here, in meters. The model follows the map, so it fits its neighbors and the streets. */
const TURN = -27.8, A = (TURN * PI) / 180, MIDDLE = [3985, -1840], SHIFT = -3.5;
const inScan = (u, v) => [MIDDLE[0] + u * cos(A) - v * sin(A), MIDDLE[1] + u * sin(A) + v * cos(A)], onMap = (u, v) => inScan(u + SHIFT, v);
const half = (u, v) => onMap(u, v).map((n) => n * 2), spot = (u, v) => { const { lat, lon } = p.from(half(u, v)); return [lat, lon].map((n) => round(n * 1e6) / 1e6); };
const plan = (x, y) => { const e = x - MIDDLE[0], n = y - MIDDLE[1]; return [e * cos(A) + n * sin(A) - SHIFT, n * cos(A) - e * sin(A)]; };
const SCHOOL = "w1353247756", SCHOOLHOUSE = "w1353247757", HALL = "w1353247755";
/** The freeway's wall, and the end wall that holds up the yard. */
const WALL = { v: -25, u0: -73, u1: -14.6, end: -17.5 };

/** The raised lanai in front of the big window, its ramp, and the walk and the slab at the entrance. */
const LANAI = { w: -52.6, e: -50, so: -21.6, n: -14, up: 49.5, ramp: { w: -55.8, so: -15.6, n: -14.2 } }, ENTRY = { w: -58.3, landing: -51.6, so: -12.7, mid: -11.15, n: -9.2, up: 49.01, low: 48.6 };
// ---------------------------------------------------------------- the ground
const WIDE = 130, middle = p.from(inScan(0, 0).map((n) => n * 2)), scan = await readScan({ name: "HI_NOAAMauiOahu_2_B20" }, [middle.lat, middle.lon], WIDE, { say: console.log });
/** The bare ground every meter, with the freeway's bridge. The holes under houses are filled from their sides. */
const bare = (() => {
  const { n } = scan, up = Float32Array.from({ length: n * n }, (_, i) => (scan.bridge[i] !== EMPTY ? scan.bridge[i] / 10 : scan.ground[i] !== EMPTY ? scan.ground[i] / 10 : NaN));
  for (let again = true; again; ) {
    again = false; const was = up.slice();
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (Number.isNaN(was[r * n + c])) { let s = 0, k = 0; for (const [a, b] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (a >= 0 && b >= 0 && a < n && b < n && !Number.isNaN(was[a * n + b])) { s += was[a * n + b]; k++; } if (k) up[r * n + c] = s / k; else again = true; }
  }
  // The scan's own noise of a few centimeters would show through thin paving.
  const at = (r, c) => up[max(0, min(n - 1, r)) * n + max(0, min(n - 1, c))];
  return Float32Array.from(up, (_, i) => { let s = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += at(floor(i / n) + a, (i % n) + b) * (2 - abs(a)) * (2 - abs(b)); return s / 16; });
})();
function real(u, v) {
  const a = (u * cos(A) - v * sin(A)) + WIDE - 0.5, b = WIDE - (u * sin(A) + v * cos(A)) - 0.5, c = max(0, min(scan.n - 2, floor(a))), r = max(0, min(scan.n - 2, floor(b))), s = a - c, t = b - r, at = (i, j) => bare[j * scan.n + i];
  return (at(c, r) * (1 - s) + at(c + 1, r) * s) * (1 - t) + (at(c, r + 1) * (1 - s) + at(c + 1, r + 1) * s) * t;
}
/** How high the freeway lies behind the wall. */
const freeway = (u) => { let s = 0; for (let a = -4; a <= 4; a += 2) for (const v of [-31, -32, -33]) s += real(min(u, WALL.u1) + a, v); return s / 15; };
/** Behind the wall, the drawn ground stays as low as the alley for one more step of the grid. Its slope up to the freeway then lies behind the wall, under a slab. */
const STEP = 3.6;
function under(u, v) {
  if (u > WALL.u0 && u < WALL.u1 + STEP && v < WALL.v + 1 && v > WALL.v - STEP) return real(min(u, WALL.u1 - 2), WALL.v + 1.5);
  if (u > WALL.u0 && u < WALL.u1 + STEP && v < WALL.v && v > WALL.v - 6.5) return freeway(u);
  if (u > WALL.u1 - 2.5 && u < WALL.u1 + STEP && v <= WALL.v + 1.5 + 7 && v > WALL.v) return real(WALL.u1 - 3.2, max(v, WALL.v + 1.5));
  // The lanai and the slab are part of the model, so the ground stays level under them.
  if (u > LANAI.w - 1.5 && u < -46 && v > LANAI.so - 0.5 && v < LANAI.n) return 48.7;
  if (u > ENTRY.w - 1 && u < -46 && v >= LANAI.n && v < -8) return 48.5;
  return real(u, v);
}
const SPOTS = [[-62, -14, 46], [-25, -14, 46], [12, -8, 46], [36, -4, 30]];
async function dig(hills) {
  const { fine, ...coarse } = hills, own = await finerGround(coarse, place.center, SPOTS.map(([u, v, r]) => [...spot(u, v), r]), ([lat, lon]) => { const [x0, y0] = p.exact({ lat, lon }).map((n) => n / 2); return (x, y) => under(...plan(x0 + x, y0 + y)); });
  if (!fine) return own;
  // Squares that another drawing made finer stay.
  const open = ({ squares, steps }) => { let k = 0, h = 0, i = 0; const size = own.fine.across ** 2; return new Map(squares.map((s) => [(k += s), Array.from({ length: size }, () => (h += steps[i++]))])); };
  const all = [...new Map([...open(fine), ...open(own.fine)])].sort(([a], [b]) => a - b), change = (list) => list.map((v, i) => v - (list[i - 1] ?? 0));
  return { ...own, fine: { across: own.fine.across, squares: change(all.map(([k]) => k)), steps: change(all.flatMap(([, h]) => h)) } };
}
// Twice, because a corner that the first round corrects can bring one more square over the limit. After that nothing changes.
const scene = json("scene.json"); scene.hills = await dig(await dig(scene.hills)); save("scene.json", JSON.stringify(scene));
const drawn = groundOf(scene.hills), ground = (u, v) => { const [x, y] = onMap(u, v); return drawn(x, -y); }, zero = groundFrom(scene.hills)(half(0, 0)) + (scene.hills.low ?? 0);

// ---------------------------------------------------------------- colors
const NAVY = "ashlar #27406f", STUCCO = "paint #27406f", DEEP = "paint #1b2c50", WHITE = "paint #eceae3", CREAM = "stone #e6dfcd", RED = "paint #a62b31", DARKRED = "paint #87222a", GLASS = "glass #36454d", GREY = "dull #7f807e", COURSE = "dull #6a6b69", TIN = "metal #7f8b7b", FLAT = "concrete #77797a", PALE = "concrete #c9c7bf";
const ASPHALT = "dull #5b5b5c", PAVED = "concrete #b5aea2", TURF = "dull #66793f", TURFS = ["dull #61803f", "dull #707442", "dull #5f7e40"], LAVA = "ashlar #7d6a58", STEEL = "metal #b9bdc0", GREEN = "paint #1f5a43", LEAF = ["planting #44602e", "planting #4c6a33", "planting #3d5729"], SOIL = "dull #6a523f";
const FLOOR = 49.02;

/** A flat piece laid on the ground, `lift` meters over it. Triangles are split until they follow it. */
function lay({ s }, m, ring, lift = 0.07, step = 1.1, height = ground) {
  const list = ShapeUtils.triangulateShape(ring.map((q) => new Vector2(...q)), []).map((t) => t.map((i) => ring[i]));
  while (list.length) {
    const t = list.pop(), long = [0, 1, 2].map((i) => hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1])), i = long.indexOf(max(...long));
    if (long[i] > step) { const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]], h = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; list.push([a, h, c], [h, b, c]); continue; }
    const turn = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
    if (abs(turn) > 1e-6) s.tri(m, ...(turn > 0 ? t : [t[0], t[2], t[1]]).map(([u, v]) => [u, height(u, v) + lift, -v]));
  }
}
const south = (u0, u1, v) => side([u0, v], [u1, v]), north = (u0, u1, v) => side([u1, v], [u0, v]), west = (v0, v1, u) => side([u, v1], [u, v0]), east = (v0, v1, u) => side([u, v0], [u, v1]);

/** A roof slope with an edge below it. Corners are [u, v, height], and the first two are the eave. */
function slope(d, m, edge, q, thick = 0.2) {
  d.roof(m, ...q);
  // Shingles: a thin line where each course laps over the one below.
  if (m === GREY && !d.simple) {
    const [a, b] = q, [c, e] = q.length > 3 ? [q[2], q[3]] : [q[2], q[2]], mix = (g, h, t) => g.map((x, i) => x + (h[i] - x) * t), up = ([u, v, z]) => [u, v, z + 0.012], n = floor(hypot(...a.map((x, i) => x - e[i])) / 0.34);
    for (let i = 1; i < n; i++) { const [t, o] = [i / n, (i + 0.1) / n]; d.roof(COURSE, ...[mix(a, e, t), mix(b, c, t), mix(b, c, o), mix(a, e, o)].map(up)); }
  }
  const down = q.map(([u, v, z]) => [u, v, z - thick]), c = q.reduce((a, b) => a.map((x, i) => x + b[i] / q.length), [0, 0, 0]);
  q.forEach((a, i) => { const j = (i + 1) % q.length, b = q[j], mid = [(a[0] + b[0]) / 2 - c[0], 0, -((a[1] + b[1]) / 2 - c[1])]; d.face(edge, mid, ...[a, b, down[j], down[i]].map(([u, v, z]) => [u, z, -v])); });
  d.face(edge, [0, -1, 0], ...down.map(([u, v, z]) => [u, z, -v]));
}
/** Boards on a wall: thin dark lines where one laps over the next. */
const boards = (d, f, a, b, y0, y1, holes = [], m = DARKRED, pitch = 0.24) => { for (let y = y0 + pitch; y < y1 - 0.05; y += pitch) { let u = a; for (const h of [...holes.filter((o) => o.y0 - 0.12 < y && o.y1 + 0.12 > y).sort((p1, q) => p1.u0 - q.u0), { u0: b + 0.12, u1: b }]) { if (h.u0 - 0.12 > u) d.k.pane(m, f, u, h.u0 - 0.12, y, y + 0.03, 0.012); u = max(u, h.u1 + 0.12); } } };
/** A window or a door: panes behind a frame. */
const pane = (d, f, u0, u1, y0, y1, cols = 1, rows = 1, o = {}) => ({ u0, u1, y0, y1, deep: o.deep ?? 0.1, side: o.m ?? WHITE, ...(o.arch && { arch: true }), fill: d.sash(f, cols, rows, { m: o.m ?? WHITE, glass: o.glass ?? GLASS, bar: o.bar ?? 0.045, edge: o.edge ?? 0.07 }) });
const trim = (d, f, h, w = 0.1, m = WHITE) => { for (const [a, b, y0, y1] of [[h.u0 - w, h.u0, h.y0 - w, h.y1 + w], [h.u1, h.u1 + w, h.y0 - w, h.y1 + w], [h.u0, h.u1, h.y1, h.y1 + w], [h.u0, h.u1, h.y0 - w, h.y0]]) d.k.block(m, f, a, b, y0, y1, 0, 0.05); };

// ---------------------------------------------------------------- the blue main building
function mainBuilding(d, simple) {
  const { k } = d, [w, e, so, n] = [-50, -18.3, -20.9, -4.4], top = 52.95, eave = 52.32, soffit = 52.02;
  // Four walls under one flat roof, with a lower canopy all around.
  const walls = { w: west(so, n, w), s: south(w, e, so), e: east(so, n, e), n: north(w, e, n) }, holes = { w: [], s: [], e: [], n: [] };
  if (!simple) {
    const f = walls.w, at = (v) => n - v;
    // The front, from the entrance on the left to the big window on the right.
    holes.w.push(pane(d, f, at(-11.4), at(-13.3), FLOOR, 51.95, 2, 1, { m: "metal #a9adae", edge: 0.08, bar: 0.1 }), pane(d, f, at(-15.6), at(-16.5), LANAI.up + 0.03, 51.55, 2, 4), pane(d, f, at(-16.95), at(-19.95), 49.85, 51.85, 2, 1));
    k.block("metal #a9adae", f, at(-11.4), at(-13.3), 51.2, 51.3, -0.1, -0.02);
    for (const h of holes.w.slice(1)) trim(d, f, h, 0.09);
    // The side to the alley: a door and a sliding glass wall for each room, and air conditioners over them.
    const g = walls.s;
    for (let i = 0; i < 5; i++) { const a = 1 + i * 6.2; holes.s.push(pane(d, g, a, a + 0.95, FLOOR, 51.1, 1, 1, { glass: "paint #e4e2db" }), pane(d, g, a + 1.7, a + 4.6, FLOOR + 0.05, 51.35, 3, 1, { m: "metal #a5a08f" })); d.curb("metal #8b8778", g, a + 0.1, a + 0.85, 51.4, 51.85, 0, 0.55); k.pane("metal #4b4a44", g, a + 0.17, a + 0.78, 51.47, 51.78, 0.56); k.block(DEEP, g, a + 5.35, a + 5.5, FLOOR, soffit, 0, 0.08); }
    for (let i = 0; i < 8; i++) holes.n.push(pane(d, walls.n, 1.2 + i * 3.9, 3.4 + i * 3.9, 50.5, 51.6, 3, 5));
  }
  for (const [i, f] of Object.entries(walls)) { k.wall(NAVY, f, 0, f.long, 47.6, soffit, 0, holes[i]); k.pane(STUCCO, f, 0, f.long, soffit, top - 0.14, 0.02); k.block(WHITE, f, -0.05, f.long + 0.05, top - 0.16, top, 0, 0.07); }
  k.lid(FLAT, box(w, e, so, n), top - 0.05); if (!simple) d.box(PALE, -49.2, -41.2, -17.8, -11.2, top - 0.2, top - 0.03);
  const out = [-51.85, -17.55, -22.15, n + 0.45], ring = box(...out), hole = box(w, e, so, n);
  d.deck("concrete #9a9a96", ring, [[...hole].reverse()], eave);
  for (const f of [west(out[2], out[3], out[0]), south(out[0], out[1], out[2]), east(out[2], out[3], out[1]), north(out[0], out[1], out[3])]) k.block(WHITE, f, 0, f.long, eave - 0.2, eave + 0.02, -0.05, 0);
  k.lid(DEEP, ring, soffit + 0.09, true);
  if (simple) return;
  seal(d, walls.w, n + 10.25, 50.72, 0.5);
  // A gate of wire closes the gap beside the hall.
  const g = west(-9.25, -8.4, -50.9); k.block(STEEL, g, 0, 0.05, FLOOR, 51, 0, 0.05); k.block(STEEL, g, g.long - 0.05, g.long, FLOOR, 51, 0, 0.05); wire(d, g, 0, g.long, FLOOR + 0.1, 51, 0.16);
}
/** The raised lanai: a green floor behind a white rail of wide boards, with a ramp and old steps up to it. The scan has its floor, its rail and the slope in front. */
function lanai(d, simple) {
  const { w, e, so, n, up, ramp } = LANAI, foot = 48, GREENS = "paint #3f6f55", STEP = "concrete #8d8276", BOARDS = "paint #8b9092";
  d.box(PALE, w, e, so, n, foot, up - 0.03); d.box(GREENS, w, e, so, n, up - 0.03, up);
  if (simple) return;
  rail(d, side([e, n], [w, n]), up); rail(d, side([w, ramp.so], [w, so]), up); rail(d, side([w, so], [e, so]), up);
  for (let i = 1; i < 4; i++) d.box(STEP, w - 0.36 * i, w - 0.36 * (i - 1), so + 0.15, ramp.so - 0.1, foot, up - 0.18 * i);
  // The ramp: boards between two white edges.
  const low = ground(ramp.w, (ramp.so + ramp.n) / 2) + 0.09, at = (u) => up + ((low - up) * (w - u)) / (w - ramp.w);
  for (let i = 0, k = 12; i < k; i++) { const [a, b] = [i, i + 1].map((j) => ramp.w + ((w - ramp.w) * j) / k); d.roof(i % 4 === 3 ? "paint #5f6466" : BOARDS, [a, ramp.so, at(a)], [b, ramp.so, at(b)], [b, ramp.n, at(b)], [a, ramp.n, at(a)]); }
  for (const v of [ramp.so, ramp.n]) for (const [dir, o] of [[-1, -0.04], [1, 0.04]]) d.face(WHITE, [0, 0, -dir], [ramp.w, foot, -v - o], [w, foot, -v - o], [w, at(w) + 0.05, -v - o], [ramp.w, at(ramp.w) + 0.05, -v - o]);
  for (const v of [ramp.so, ramp.n]) d.bar(WHITE, [ramp.w, v, at(ramp.w) + 0.04], [w, v, at(w) + 0.04], 0.09, 0.05);
}
/** A white rail of wide boards between posts with caps. */
function rail(d, f, y, tall = 1.05) {
  const n = max(1, round(f.long / 1.9)), post = 0.065;
  for (let i = 0; i <= n; i++) { const u = (f.long * i) / n; d.curb(WHITE, f, u - post, u + post, y, y + tall + 0.07, -post, post); d.curb(WHITE, f, u - post - 0.015, u + post + 0.015, y + tall + 0.07, y + tall + 0.1, -post - 0.015, post + 0.015); }
  for (let i = 0; i < n; i++) {
    const [a, b] = [(f.long * i) / n + post, (f.long * (i + 1)) / n - post], k = max(1, round((b - a) / 0.31)), gap = (b - a - k * 0.14) / (k + 1);
    d.curb(WHITE, f, a, b, y + 0.08, y + 0.21, -0.025, 0.025); d.curb(WHITE, f, a, b, y + tall - 0.14, y + tall, -0.025, 0.025);
    for (let j = 0; j < k; j++) { const u = a + gap + j * (0.14 + gap); d.curb(WHITE, f, u, u + 0.14, y + 0.21, y + tall - 0.14, -0.012, 0.012); }
  }
}
/** The slab at the entrance and the walk that rises beside it, with a white edge between them. */
function entry(d) {
  const { w, landing, so, mid, n, up, low } = ENTRY, foot = 48;
  d.box(PAVED, w, -49.95, mid, n + 0.6, foot, up); d.box(PAVED, landing, -49.95, LANAI.n, mid, foot, up);
  d.roof(PAVED, [w, so, low], [landing, so, up], [landing, mid, up], [w, mid, low]);
  const f = side([w, mid], [landing, mid]); d.curb(WHITE, f, 0, f.long, foot, up + 0.05, -0.07, 0.07);
  d.bar(WHITE, [w, so, low + 0.03], [landing, so, up + 0.03], 0.1, 0.12); d.face(WHITE, [0, 0, 1], [w, foot, -so], [landing, foot, -so], [landing, up, -so], [w, low, -so]);
}
/** The round sign beside the door: a white bird over clouds and waves. */
function seal({ k, s }, f, u, y, r) {
  const disc = (m, q, o, n = 28) => { const c = f.at(u, y, o); for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((j) => (j / n) * 2 * PI); s.tri(m, c, f.at(u + q * cos(a), y + q * sin(a), o), f.at(u + q * cos(b), y + q * sin(b), o)); } }, poly = (m, o, ...q) => { for (let i = 1; i + 1 < q.length; i++) s.tri(m, ...[q[0], q[i], q[i + 1]].map(([a, b]) => f.at(u + a * r, y + b * r, o))); };
  k.hoop("paint #c8b98f", f, [u, y], [[r, 0], [r, 0.06], [r * 0.96, 0.06]], 28); disc("paint #ece7d6", r * 0.97, 0.055); disc("paint #9fc3dd", r * 0.76, 0.06);
  poly("paint #f0dc9c", 0.063, ...arc([0.1, 0.12], 0.4, 0, 180, 10));
  for (const [a, b, q] of [[-0.42, 0.02, 0.2], [-0.12, 0.1, 0.25], [0.25, 0.04, 0.24], [0.5, -0.02, 0.17]]) poly("paint #fbfaf5", 0.066, ...arc([a, b], q, 0, 360, 12).slice(0, -1));
  poly("paint #fbfaf5", 0.068, [-0.66, -0.2], [0.66, -0.2], [0.68, 0.02], [-0.68, 0.02]);
  poly("paint #3f6f9f", 0.071, ...arc([0, 0], 0.75, 195, 345, 14)); for (let i = 0; i < 5; i++) poly("paint #dfe9ee", 0.074, ...arc([-0.5 + i * 0.25, -0.3], 0.1, 0, 180, 6));
  poly("paint #1f3a68", 0.078, [-0.62, 0.3], [-0.08, -0.06], [0.06, 0.06]); poly("paint #1f3a68", 0.078, [-0.02, -0.1], [0.55, -0.24], [0.12, 0.05]); poly("paint #fdfdfb", 0.081, [-0.2, -0.2], [0.0, -0.13], [0.34, 0.12], [0.24, 0.13], [-0.06, 0.02]);
}

// ---------------------------------------------------------------- the hall next door
function hall(d, simple) {
  const { k } = d, base = 47.4, top = 55.6, floor2 = 52.2;
  const body = [[-59.6, -8.1], [-49, -8.1], [-49, 32.4], [-54.6, 32.4], [-54.6, 24.2], [-59.6, 24.2]];
  body.forEach((a, i) => {
    const f = side(a, body[(i + 1) % body.length]), holes = [];
    if (!simple && f.long > 12) for (let u = 2.4; u + 2 < f.long; u += 3.8) for (const y of [49.9, 53.2]) if (i !== 5 || u < f.long - 6 || y > 52) holes.push(pane(d, f, u - 0.95, u + 0.95, y, y + 1.35, 2, 6, { m: "paint #cfc9b8" }));
    if (!simple && i === 0) holes.push(pane(d, f, 3.2, 5.4, 53.3, 54.6, 2, 6, { m: "paint #cfc9b8" }));
    k.wall(CREAM, f, 0, f.long, base, top, 0, holes); k.block(WHITE, f, -0.35, f.long + 0.35, top, top + 0.22, -0.1, 0.4);
  });
  k.lid(FLAT, body, top + 0.2);
  // The blue ground floor stands out at the school's end, around the corner to 10th Avenue.
  d.box(STUCCO, -60.6, -50.5, -9.25, -7.9, base, floor2); d.box(STUCCO, -60.6, -59.5, -9.25, -3.8, base, floor2);
  d.box(WHITE, -60.75, -50.4, -9.4, -8, floor2 - 0.16, floor2 + 0.06); d.box(WHITE, -60.75, -59.5, -9.4, -3.7, floor2 - 0.16, floor2 + 0.06);
  // The roof over the stairs to the upper floor.
  slope(d, FLAT, WHITE, [[-65.6, -8.6, 52.75], [-65.6, -3.9, 52.75], [-60.2, -3.9, 55.45], [-60.2, -8.6, 55.45]], 0.16);
  // The gabled hall, with a porch in front.
  const [w, e, so, n] = [-69.2, -54.6, 24.7, 31.8], [mid, high, low] = [28.2, 57.95, 52.5];
  for (const f of [south(w, e, so), north(w, e, n)]) k.wall(CREAM, f, 0, f.long, base, low + 0.25, 0, simple ? [] : [2, 5, 8, 11].map((u) => pane(d, f, u - 0.5, u + 0.5, 49.7, 51.7, 2, 4)));
  const f = west(so, n, w); k.wall(CREAM, f, 0, f.long, base, low + 0.25, 0); d.face(CREAM, [-1, 0, 0], [w, low + 0.25, -so], [w, low + 0.25, -n], [w, high - 0.15, -mid]);
  slope(d, GREY, WHITE, [[w - 0.4, 24.1, 52.35], [e, 24.1, 52.35], [e, mid, high], [w - 0.4, mid, high]]); slope(d, GREY, WHITE, [[w - 0.4, 32.4, 52.35], [e, 32.4, 52.35], [e, mid, high], [w - 0.4, mid, high]]);
  if (simple) return;
  const door = f; k.block("paint #6a4a35", door, 2.7, 4.4, 48.4, 50.7, 0, 0.05);
  slope(d, GREY, WHITE, [[-72.3, 25.8, 51.7], [w, 25.8, 51.7], [w, mid, 52.5], [-72.3, mid, 52.5]], 0.14); slope(d, GREY, WHITE, [[-72.3, 30.6, 51.7], [w, 30.6, 51.7], [w, mid, 52.5], [-72.3, mid, 52.5]], 0.14);
  for (const v of [26.1, 30.3]) d.bar(WHITE, [-72, v, 47.8], [-72, v, 51.7], 0.18);
  for (let i = 0; i < 9; i++) d.box("concrete #a9a59b", -65.2 + i * 0.5, -60.6, -8.2, -4.4, 48.2, 48.75 + i * 0.36);
  for (const v of [-8.4, -4.1]) d.bar(WHITE, [-65.3, v, 48.2], [-65.3, v, 52.7], 0.12);
}

// ---------------------------------------------------------------- the red schoolhouse
const RIDGE = { v: 3.6, up: 57.05, k: 0.49 }, WING = { u: 28.4, up: 57.45, k: 0.5 };
const mainRoof = (v) => RIDGE.up - RIDGE.k * abs(v - RIDGE.v), wingRoof = (u) => WING.up - WING.k * abs(u - WING.u);
function schoolhouse(d, simple) {
  const { k } = d, [w, e, so, n] = [21.1, 35.8, -0.6, 7.7], [ww, we, ws] = [23.2, 33.6, -3.35], base = 50.6, floor0 = 52.3, out = { w: 20.6, e: 36.3, s: -1.25, n: 8.2, ww: 22.7, we: 34.1, ws: -3.9 };
  const roofs = (q) => slope(d, GREY, WHITE, q);
  roofs([[out.w, out.n, mainRoof(out.n)], [out.e, out.n, mainRoof(out.n)], [out.e, RIDGE.v, RIDGE.up], [out.w, RIDGE.v, RIDGE.up]]);
  roofs([[out.w, out.s, mainRoof(out.s)], [out.e, out.s, mainRoof(out.s)], [out.e, RIDGE.v, RIDGE.up], [out.w, RIDGE.v, RIDGE.up]]);
  for (const u of [out.ww, out.we]) roofs([[u, out.ws, wingRoof(u)], [u, 1.2, wingRoof(u)], [WING.u, RIDGE.v + 0.6, WING.up], [WING.u, out.ws, WING.up]]);
  /** A wall, its white line at the floor and its boards. */
  const red = (f, y1, holes = [], a = 0, b = f.long) => { k.wall(RED, f, a, b, base, y1, 0, holes); if (simple) return; boards(d, f, a, b, floor0, y1, holes); k.block(WHITE, f, a, b, floor0 - 0.14, floor0, 0, 0.04); for (const h of holes) if (!h.arch) trim(d, f, h); };
  const gable = (dir, q) => d.face(RED, dir, ...q.map(([u, v, z]) => [u, z, -v]));
  const eave = mainRoof(so) - 0.1, plate = wingRoof(ww) - 0.1, W = west(so, n, w), E = east(so, n, e), N = north(w, e, n), S = south(ww, we, ws);
  red(W, eave); red(E, eave, simple ? [] : [pane(d, E, 1.4, 3.2, 53.3, 54.4, 2, 2), pane(d, E, 5, 6.8, 53.3, 54.4, 2, 2)]);
  red(N, mainRoof(n) - 0.1, simple ? [] : [2, 5.6, 9.2, 12.8].map((u) => pane(d, N, u - 0.9, u + 0.9, 53.3, 54.4, 2, 2)));
  for (const [u, dir] of [[w, -1], [e, 1]]) gable([dir, 0, 0], [[u, so, eave], [u, n, eave], [u, n, mainRoof(n) - 0.1], [u, RIDGE.v, RIDGE.up - 0.12]]);
  red(east(ws, so, we), plate); red(south(we, e, so), eave); 
  // The corner beside the front gable is a porch, set back under the roof.
  const back = 1.1;
  if (simple) red(south(w, ww, so), eave); else {
    red(south(w, ww, back), 55.6, [pane(d, south(w, ww, back), 0.75, 1.65, floor0, 54.35, 1, 1, { glass: "paint #e4e2db" })]); red(east(so, back, w + 0.02), eave); k.block(WHITE, south(w, ww, so), 0, 0.16, floor0, eave, -0.1, 0.03);
    d.box("concrete #8f8b84", w, ww, -1.95, back, base, floor0 - 0.02);
    const rail = [[w, so, w, -1.95], [w, -1.95, w + 0.55, -1.95]]; for (const [a, b, c, g] of rail) pickets(d, side([a, b], [c, g]), floor0, 1.0);
    for (let i = 0; i < 5; i++) d.box("concrete #8f8b84", w + 0.6, ww - 0.1, -1.95 - (i + 1) * 0.3, -1.95 - i * 0.3, base, floor0 - 0.17 * (i + 1));
    for (const u of [w + 0.55, ww - 0.08]) { for (let i = 0; i <= 5; i++) d.bar(WHITE, [u, -1.95 - i * 0.3, floor0 - 0.17 * i - 0.1], [u, -1.95 - i * 0.3, floor0 - 0.17 * i + 0.92], i % 5 ? 0.04 : 0.1); d.bar(WHITE, [u, -1.95, floor0 + 0.92], [u, -3.45, floor0 + 0.07], 0.07); }
  }
  red(west(ws, simple ? so : back, ww), plate);
  // The front gable: an arched window between two wide ones, and white timbers above.
  const mid = WING.u - ww, holes = simple ? [] : [pane(d, S, mid - 0.85, mid + 0.85, 52.55, 54.95, 4, 4, { arch: true }), pane(d, S, mid - 3.9, mid - 1.35, 53.55, 54.45), pane(d, S, mid + 1.35, mid + 3.5, 53.55, 54.45), pane(d, S, mid + 4.15, mid + 4.85, 53.55, 54.25)];
  red(S, plate, holes.map((h) => (h.arch && h.y1 > plate ? { ...h, y1: plate - 0.02 } : h)));
  gable([0, 0, -1], [[ww, ws, plate], [we, ws, wingRoof(we) - 0.1], [WING.u, ws, WING.up - 0.12]]);
  // The cupola.
  d.box(RED, 27.5, 29.4, 1.45, 3.95, 56.4, 57.85);
  const cap = box(27.1, 29.8, 1.05, 4.35), top = [28.45, 2.7, 58.6]; cap.forEach((a, i) => slope(d, GREY, WHITE, [[...a, 57.78], [...cap[(i + 1) % 4], 57.78], top], 0.1));
  if (simple) return;
  k.hoop(WHITE, S, [mid, holes[0].y1 - 0.85 - 0.0], [[0.99, 0], [0.99, 0.05], [0.85, 0.05]], 14, 0, 0.5); for (const o of [-0.99, 0.85]) k.block(WHITE, S, mid + o, mid + o + 0.14, 52.45, 54.08, 0, 0.05);
  for (const u of [27.5, 29.32]) for (const v of [1.45, 3.87]) d.box(WHITE, u - 0.02, u + 0.1, v - 0.02, v + 0.1, 56.4, 57.75);
  const F = (u, y) => [S.plan(u, 0.05)[0], S.plan(u, 0.05)[1], y], beam = (a, b, t = 0.13) => d.bar(WHITE, F(...a), F(...b), 0.05, t), roof = (u) => wingRoof(ww + u) - 0.3;
  beam([0, 55.05], [S.long, 55.05], 0.16); beam([mid, 55.05], [mid, roof(mid)]); for (const o of [-1, 1]) { beam([mid + o * 1.9, 55.05], [mid + o * 1.9, roof(mid + o * 1.9)]); beam([mid + o * 0.05, 56.1], [mid + o * 1.9, 55.1]); beam([mid + o * 5.15, 51.9], [mid + o * 5.15, 54.7], 0.16); }
  // The vent in the other gable.
  const G = (u, y) => [...W.plan(u, 0.05), y], c = n - RIDGE.v; for (const [a, b] of [[[c - 0.45, 55.35], [c + 0.45, 55.35]], [[c - 0.45, 55.35], [c - 0.45, 55.95]], [[c + 0.45, 55.35], [c + 0.45, 55.95]], [[c - 0.45, 55.95], [c, 56.35]], [[c + 0.45, 55.95], [c, 56.35]]]) d.bar(WHITE, G(...a), G(...b), 0.05, 0.11);
  for (let y = 55.48; y < 56.1; y += 0.1) d.bar(DARKRED, G(c - 0.4, y), G(c + 0.4, y), 0.03, 0.05);
  d.bar(WHITE, G(0, 55.05), G(W.long, 55.05), 0.05, 0.16); k.block(WHITE, W, W.long - 0.14, W.long, floor0, eave, 0, 0.04); k.block(WHITE, W, 0, 0.14, floor0, eave, 0, 0.04);
  // The deck and the ramp in front.
  d.box("paint #bdb8ac", ww + 0.4, 30.6, -6.2, ws, base + 0.8, 52.05); pickets(d, side([ww + 0.4, ws], [ww + 0.4, -6.2]), 52.05, 0.95); pickets(d, side([ww + 0.4, -6.2], [30.6, -6.2]), 52.05, 0.95); pickets(d, side([30.6, -6.2], [30.6, -4.7]), 52.05, 0.95);
  const ramp = [[30.6, -4.7, 52.05], [30.6, ws - 0.1, 52.05], [35, ws - 0.1, ground(35, ws) + 0.08], [35, -4.7, ground(35, -4.7) + 0.08]]; d.roof("concrete #a9a59b", ...ramp); d.bar(WHITE, [30.6, -4.7, 53], [35, -4.7, ground(35, -4.7) + 1], 0.08); for (let i = 0; i <= 4; i++) { const u = 30.6 + i * 1.1, y = 52.05 + ((ground(35, -4.7) + 0.08 - 52.05) * i) / 4; d.bar(WHITE, [u, -4.7, y - 0.6], [u, -4.7, y + 0.95], 0.08); }
}
/** A white rail on thin posts. */
function pickets(d, f, y, tall) { const at = (u, h) => [...f.plan(u), y + h], n = max(1, round(f.long / 0.13)); d.bar(WHITE, at(0, tall), at(f.long, tall), 0.09, 0.06); d.bar(WHITE, at(0, 0.1), at(f.long, 0.1), 0.05); for (let i = 0; i <= n; i++) d.bar(WHITE, at((f.long * i) / n, 0.08), at((f.long * i) / n, tall), i % 12 ? 0.035 : 0.1); }

// ---------------------------------------------------------------- the red cottage
function cottage(d, simple) {
  const { k } = d, [w, e, so, n] = [21.3, 24.7, -12.4, -8.9], g = 51.5, floor0 = 51.78, eave = 54.85, f = west(so, n, w);
  const hole = { u0: 0.7, u1: 2.9, y0: floor0, y1: 53.75, deep: 1.4, side: "paint #d9d6cc", fill: (h, o) => k.pane("paint #d9d6cc", f, h.u0, h.u1, h.y0, h.y1, o) }, holes = simple ? [] : [hole, pane(d, f, 0.75, 1.6, 53.95, 54.65), pane(d, f, 2.0, 2.85, 53.95, 54.65)];
  k.wall(RED, f, 0, f.long, g - 0.9, eave, 0, holes); for (const q of [south(w, e, so), east(so, n, e), north(w, e, n)]) k.wall(RED, q, 0, q.long, g - 0.9, eave, 0);
  const r = box(w - 0.55, e + 0.3, so - 0.45, n + 0.4), a = [22.6, -10.65, 55.5], b = [23.4, -10.65, 55.5]; for (const q of [[r[0], r[1], b, a], [r[1], r[2], b], [r[2], r[3], a, b], [r[3], r[0], a]]) slope(d, TIN, WHITE, q.map((x) => (x.length < 3 ? [...x, eave + 0.02] : x)), 0.16);
  slope(d, TIN, WHITE, [[w - 0.1, -6.7, 53.95], [e - 0.4, -6.7, 53.95], [e - 0.4, n, 54.35], [w - 0.1, n, 54.35]], 0.14);
  if (simple) return;
  for (const h of holes) trim(d, f, h, 0.09); for (const u of [0, f.long - 0.14]) k.block(WHITE, f, u, u + 0.14, floor0, eave, 0, 0.05);
  for (let u = 0.3; u < f.long; u += 0.28) if (u < 0.55 || u > 3.05) k.pane(DARKRED, f, u, u + 0.03, floor0, eave, 0.012);
  d.box("paint #3f7fa0", w - 0.25, e, -12.4, -6.8, g - 0.4, floor0); lattice(d, west(-12.4, -6.8, w - 0.27), 0, 5.6, () => g - 0.1, 0.32, 0.16);
  for (const [u, v] of [[w + 0.05, -6.95], [e - 0.6, -6.95]]) d.bar(WHITE, [u, v, floor0], [u, v, 54], 0.13); pickets(d, side([w, -6.95], [w, n]), floor0, 0.9); pickets(d, side([e - 0.6, -6.95], [w, -6.95]), floor0, 0.9);
  // The basket in front.
  const [u, v] = [19.6, -10.9], y = ground(u, v); d.box("metal #2c2e30", u - 0.75, u + 0.35, v - 0.4, v + 0.4, y, y + 0.17); d.bar("metal #2c2e30", [u, v, y + 0.1], [u, v, y + 3.1], 0.1); d.bar("metal #2c2e30", [u, v, y + 2.9], [u - 0.6, v, y + 3.35], 0.06); d.box("paint #dfe4e6", u - 0.66, u - 0.62, v - 0.55, v + 0.55, y + 2.95, y + 3.75);
  for (let i = 0; i < 12; i++) { const [p1, q] = [i, i + 1].map((j) => { const t = (j / 12) * 2 * PI; return [u - 0.9 + 0.23 * cos(t), v + 0.23 * sin(t), y + 3.05]; }); d.bar("paint #d9602f", p1, q, 0.025); }
  d.box(WHITE, w + 0.1, w + 0.2, -14, -12.5, g - 0.1, g + 1.25);
}

// ---------------------------------------------------------------- the yard, the lot and the wall
/** White lattice between posts, along a side. `foot` gives its height, and `gap` the distance between the strips. */
function lattice(d, f, a, b, foot, tall, gap = 0.2) {
  const n = max(1, round((b - a) / 2.4));
  for (let i = 0; i < n; i++) {
    const [p0, p1] = [i, i + 1].map((j) => a + ((b - a) * j) / n), l = p1 - p0, y = max(foot(p0), foot(p1)), at = (u, h, o) => f.at(p0 + u, y + h, o), t = 0.035;
    // Each strip crosses the panel at 45 degrees. Its back is drawn too.
    for (const way of [1, -1]) for (let c = -tall + gap / 2; c < l; c += gap) {
      const u0 = max(0, c), u1 = min(l, c + tall), y0 = u0 - c, y1 = u1 - c; if (u1 - u0 < 0.03) continue;
      const q = [[u0, y0 - t], [u1, y1 - t], [u1, y1 + t], [u0, y0 + t]].map(([u, h]) => at(way > 0 ? u : l - u, max(0, min(tall, h)), way * 0.008)); d.s.quad(WHITE, ...q); d.s.quad(WHITE, ...q.reverse());
    }
    for (const h of [0, tall]) d.curb(WHITE, f, p0, p1, y + h - 0.04, y + h + 0.05, -0.04, 0.04);
    for (const u of i ? [p1] : [p0, p1]) d.curb(WHITE, f, u - 0.05, u + 0.05, y - 0.5, y + tall + 0.1, -0.06, 0.06);
  }
}
/** Crossed wires. */
function wire(d, f, a, b, y0, y1, gap = 0.35) { const tall = y1 - y0; for (const way of [1, -1]) for (let c = -tall + gap / 2; c < b - a; c += gap) { const u0 = max(0, c), u1 = min(b - a, c + tall); if (u1 - u0 < 0.03) continue; const q = [[u0, u0 - c], [u1, u1 - c]].map(([u, h]) => { const [x, z] = f.plan(way > 0 ? a + u : b - u); return [x, z, y0 + h]; }); d.bar(STEEL, ...q, 0.012); } }

const FENCES = [
  // West to east on the side of the houses, then on the side of the freeway. The numbers are the wall of lava rock under it, and the lattice.
  { from: [-14.5, -1.65], to: [15.6, -1.65], rock: 0.45, tall: 1.2 },
  { from: [-14, -15.6], to: [15, -15.6], rock: 0, tall: 1.55 },
  { from: [15, -15.6], to: [20.8, -13.7], rock: 0, tall: 1.55 },
];
/** Wire fences on steel posts around the schoolhouse. */
const WIRES = [[[20.8, -13.7], [28.5, -10.2]], [[28.5, -10.2], [35.5, -4]], [[35.5, -4], [40.2, 3.2]], [[40.2, 3.2], [44.8, 12]], [[44.8, 12], [15.8, 13.2]], [[15.8, 13.2], [15.8, -1.6]]];
const along = (f) => (u) => { const [a, b] = f.plan(max(0, min(f.long, u))); return ground(a, b); };

/** The freeway's wall of white concrete, with a line every half meter, and the slab behind it. */
function wall(d, simple) {
  const { k } = d, m = "concrete #d6d4cc", f = side([WALL.u0, WALL.v], [WALL.u1, WALL.v]), g = side([WALL.u1, WALL.v], [WALL.u1, WALL.end]), top = (u) => freeway(u) + 0.6, n = 12;
  // Both face the school, so their outside is on the left.
  const strip = (h, a, b, tall) => { const [p0, p1] = [h.plan(a), h.plan(b)], [t0, t1] = tall, low = min(ground(...p0), ground(...p1)) - 0.8, q = (e, y) => [e[0], y, -e[1]]; d.s.quad(m, q(p1, low), q(p0, low), q(p0, t0), q(p1, t1)); };
  for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((j) => (f.long * j) / n), y = [a, b].map((u) => top(f.plan(u)[0], WALL.v - 2)); strip(f, a, b, y); const [p0, p1] = [f.plan(a), f.plan(b)]; d.bar("concrete #8f8d86", [p0[0], p0[1] - 0.15, y[0]], [p1[0], p1[1] - 0.15, y[1]], 0.5, 0.35); }
  const y0 = top(WALL.u1 - 1, WALL.v - 2); for (let i = 0; i < 4; i++) { const [a, b] = [i, i + 1].map((j) => (g.long * j) / 4), t = (a1) => y0 + ((real(WALL.u1 + 2.5, WALL.end) + 0.3 - y0) * a1) / g.long; strip(g, a, b, [t(a), t(b)]); d.bar("concrete #8f8d86", [...g.plan(a, 0.15), t(a)], [...g.plan(b, 0.15), t(b)], 0.4, 0.3); }
  const slab = (u, v) => max(ground(u, v), freeway(u));
  lay(d, "concrete #a7a59d", box(WALL.u0, WALL.u1, WALL.v - 9, WALL.v - 0.1), 0.06, simple ? 5 : 1.6, slab);
  if (simple) return;
  lay(d, SOIL, box(WALL.u1, WALL.u1 + STEP + 1.4, WALL.v - 0.1, WALL.end), 0.08, 1.2, (u, v) => max(ground(u, v), real(max(u, WALL.u1 + 1.2), v)));
  for (let y = 49.6; y < 55; y += 0.62) d.bar("concrete #b9b7ae", [WALL.u0, WALL.v + 0.005, y], [WALL.u1, WALL.v + 0.005, y], 0.02, 0.035);
  for (let u = WALL.u0 + 4; u < WALL.u1; u += 9) d.bar("concrete #b9b7ae", [u, WALL.v + 0.01, 48.4], [u, WALL.v + 0.01, 54.9], 0.05, 0.03);
}

const YARD = [[-14.4, -15.4], [15, -15.5], [20.8, -13.6], [28.4, -10.1], [35.4, -3.9], [40, 3.2], [44.4, 11.8], [16, 13], [16, -1.8], [-14.4, -1.8]], GRASS = [[-9, -14.3], [13.5, -14.6], [16.6, -13.2], [17.3, -11.4], [16.2, -9], [16.6, -6.6], [14.6, -4.7], [9, -4.2], [-3, -4.1], [-7.5, -4.4]];
function yard(d) {
  const { k } = d;
  lay(d, ASPHALT, YARD, 0.06); lay(d, TURF, GRASS, 0.09);
  [[[6.5, -13], [8.6, -13.4], [10.2, -9.2], [8.3, -9]], [[9.5, -8.2], [14.4, -9.3], [14.8, -8.1], [10, -6.9]], [[11.4, -13.6], [12.9, -13.5], [13.3, -11], [11.9, -11.1]]].forEach((r, i) => lay(d, TURFS[i], r, 0.11));
  for (const { from, to, rock, tall } of FENCES) { const f = side(from, to), foot = along(f), n = ceil(f.long / 2.4); if (rock) for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((j) => (f.long * j) / n), y = max(foot(a), foot(b)); d.curb(LAVA, f, a, b, y - 0.8, y + rock, -0.16, 0.16); } lattice(d, f, 0, f.long, (u) => foot(u) + rock + 0.08, tall); }
  for (const [a, b] of WIRES) { const f = side(a, b), foot = along(f), n = ceil(f.long / 3); for (let i = 0; i < n; i++) { const [p0, p1] = [i, i + 1].map((j) => (f.long * j) / n), [y0, y1] = [foot(p0), foot(p1)]; d.bar(STEEL, [...f.plan(p0), y0 - 0.4], [...f.plan(p0), y0 + 2.1], 0.06); d.bar(STEEL, [...f.plan(p0), y0 + 2.08], [...f.plan(p1), y1 + 2.08], 0.045); wire(d, f, p0, p1, max(y0, y1), min(y0, y1) + 2.05); } }
  // The swings.
  const y = ground(3.4, -8), u = 3.4; for (const v of [-10.9, -5.3]) { for (const o of [-1, 1]) d.bar(GREEN, [u + o * 0.18, v, y - 0.2], [u + o * 0.18, v, y + 2.6], 0.11); } d.bar(GREEN, [u, -10.95, y + 2.45], [u, -5.25, y + 2.45], 0.13);
  for (const v of [-9.4, -6.9]) { for (const o of [-0.23, 0.23]) d.bar(STEEL, [u, v + o, y + 2.4], [u, v + o, y + 0.55], 0.02); d.box("paint #2b2b2c", u - 0.1, u + 0.1, v - 0.24, v + 0.24, y + 0.5, y + 0.55); }
  dome(d, -3.6, -9.6, 2.3, 1.75);
}
/** A dome of steel bars to climb on. */
function dome(d, u, v, r, tall) {
  const y = ground(u, v) + 0.06, n = 10, rings = [[1, 0], [0.93, 0.36], [0.72, 0.69], [0.4, 0.92]].map(([q, h], i) => Array.from({ length: i < 3 ? n : n / 2 }, (_, j) => { const a = ((j + (i % 2) / 2) / (i < 3 ? n : n / 2)) * 2 * PI; return [u + r * q * cos(a), v + r * q * sin(a), y + tall * h]; })), bar = (a, b) => d.bar(STEEL, a, b, 0.045);
  rings.forEach((ring, i) => ring.forEach((a, j) => { bar(a, ring[(j + 1) % ring.length]); const up = rings[i + 1]; if (!up) return bar(a, [u, v, y + tall]); [...up].sort((b, c) => hypot(b[0] - a[0], b[1] - a[1]) - hypot(c[0] - a[0], c[1] - a[1])).slice(0, i < 2 ? 2 : 1).forEach((b) => bar(a, b)); }));
}
function lot(d) {
  const { k, s } = d, LINE = "paint #dcdad2";
  lay(d, ASPHALT, [[-72, -24.8], [-14.8, -24.8], [-14.8, -22.1], [-52.4, -22.1], [-52.4, -13.9], [-58.2, -13.9], [-58.2, -9.3], [-72, -9.3]], 0.07);
  lay(d, PAVED, [[-52.4, -22.1], [-17.4, -22.1], [-17.4, -20.7], [-49.9, -20.7], [-49.9, -21.5], [-52.4, -21.5]], 0.09); entry(d); lay(d, SOIL, box(-58.2, -52.4, -13.95, ENTRY.so), 0.12); lay(d, SOIL, [[-18.5, -24.8], [-14.8, -24.8], [-14.8, -18], [-17.4, -20]], 0.16);
  for (let v = -16.3; v > -24; v -= 2.7) lay(d, LINE, box(-60.6, -55.4, v - 0.05, v + 0.05), 0.1);
  const curb = south(-58.2, -56, -13.95); d.curb(WHITE, curb, 0, curb.long, 48.2, 48.75, -0.06, 0.06);
  // The hedge, the flagpole and the white gate at the entrance.
  const h = ground(-56, -13.3); for (let i = 0; i < 9; i++) { const u = -57.7 + i * 0.52, t = abs(sin(i * 12.9) * 43.7) % 1; s.skin(LEAF[i % 3], [[0.36, 0], [0.5, 0.25], [0.52, 0.95], [0.4, 1.22 + t * 0.1]].map(([q, y]) => box(u - q * 0.86, u + q * 0.86, -13.33 - q, -13.33 + q).map(([a, b], j) => [a + (sin(i * 7 + j * 3 + y * 9) * 0.06), h + y, -(b + sin(i * 5 + j * 4 + y * 7) * 0.06)]))); }
  k.turned(STEEL, -52.95, -13.75, [[0.07, 48.6], [0.04, 57.6]], 7); d.ball(-52.95, -13.75, 57.6, 0.07, "gold #c9a04a", 6);
  const g = side([-57.4, -9.75], [-55.6, -9.75]); d.curb(WHITE, g, 0, g.long, 49.1, 50.45, -0.04, 0.04); for (const u of [0, g.long]) d.curb(WHITE, g, u - 0.08, u + 0.08, 48.9, 50.6, -0.08, 0.08);
}

function draw(simple) {
  const d = london(); d.simple = simple;
  mainBuilding(d, simple); lanai(d, simple); hall(d, simple); schoolhouse(d, simple); cottage(d, simple); wall(d, simple); if (!simple) { yard(d); lot(d); }
  d.lower(zero); d.turn(TURN);
  return d.save();
}

// ---------------------------------------------------------------- on the map
/** Half as thick as a rail or a fence is for whoever runs into it. Its shape in the light version is a little thicker, because both are rounded and the map looks for its top 0.4 m past the edge. */
const THICK = 0.25, SHAPE = 0.4;
const strip = ([a, b], [c, e], w = THICK) => { const l = hypot(c - a, e - b), x = (-(e - b) / l) * w, y = ((c - a) / l) * w; return [[a - x, b - y], [c - x, e - y], [c + x, e + y], [a + x, b + y]]; };
/** Every rail and fence: whose it is, its two ends, its top there and its color from far away. */
const RAILS = (() => {
  const { w, e, so, n, up, ramp } = LANAI, white = "#eceae3", wires = "#a3a49c", over = (tall) => ([u, v]) => ground(u, v) + tall, level = (y) => () => y, rail = (building, color, a, b, top) => ({ building, color, a, b, top });
  return [
    ...[[[e, n], [w, n]], [[w, ramp.so], [w, so]], [[w, so], [e, so]]].map((q) => rail(SCHOOL, white, ...q, level(up + 1.05))),
    ...[[[23.6, -3.35], [23.6, -6.2]], [[23.6, -6.2], [30.6, -6.2]], [[30.6, -6.2], [30.6, -4.7]]].map((q) => rail(SCHOOLHOUSE, white, ...q, level(53))),
    rail(SCHOOLHOUSE, white, [30.6, -4.7], [35, -4.7], ([u, v]) => (u < 31 ? 53 : ground(u, v) + 1)),
    ...FENCES.map((f) => rail(SCHOOL, white, f.from, f.to, over(f.rock + 0.08 + f.tall))), ...WIRES.map((q) => rail(SCHOOL, wires, ...q, over(2.1))),
    rail(SCHOOL, wires, [-50.9, -9.25], [-50.9, -8.4], level(51)), rail(SCHOOL, white, [-57.4, -9.75], [-55.6, -9.75], level(50.45)), rail(SCHOOL, "#466430", [-58, -13.33], [-53.2, -13.33], over(1.25)),
  ];
})();
/** Adds the rails and fences to the light version, which is what people bump into. Making a shape lighter flattens anything this thin, so they go in afterward. */
function addRails(model) {
  const last = [0, 0, 0], [e0, n0] = half(0, 0), put = ([u, y, v]) => { const [e, n] = half(u, v); [(e - e0) * 5, (y - zero) * 10, (n - n0) * 5].forEach((x, k) => { model.corners.push(round(x) - last[k]); last[k] = round(x); }); };
  model.corners.forEach((d, i) => { last[i % 3] += d; });
  for (const color of new Set(RAILS.map((q) => q.color))) {
    const faces = [color, "plain"];
    for (const { a, b, top } of RAILS.filter((q) => q.color === color)) for (let l = hypot(b[0] - a[0], b[1] - a[1]), n = ceil(l / 4), i = 0; i < n; i++) {
      const [p, q] = [i, i + 1].map((j) => [0, 1].map((k) => a[k] + ((b[k] - a[k]) * j) / n)), r = strip(p, q, SHAPE), high = [p, q, q, p].map(top), first = model.corners.length / 3;
      r.forEach((c) => put([c[0], ground(...c) - 0.3, c[1]])); r.forEach((c, j) => put([c[0], high[j], c[1]]));
      for (const [g, h, j, k] of [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) faces.push(...[g, h, j, g, j, k].map((x) => x + first));
    }
    model.faces.push(faces);
  }
}
/** What stops people: each building, the walls and the fences. */
function outlines() {
  const ring = (building, r) => ({ building, outline: r.map((q) => spot(...q)) });
  return [
    ring(SCHOOL, box(-50, -18.3, -20.9, -4.4)), ring(HALL, [[-60.6, -9.25], [-49, -9.25], [-49, 32.4], [-54.6, 32.4], [-54.6, 31.8], [-69.2, 31.8], [-69.2, 24.7], [-60.6, 24.7]]),
    ring(SCHOOLHOUSE, [[21.1, -0.6], [23.2, -0.6], [23.2, -3.35], [33.6, -3.35], [33.6, -0.6], [35.8, -0.6], [35.8, 7.7], [21.1, 7.7]]), ring(SCHOOL, box(21.05, 24.7, -12.4, -6.8)), ring(SCHOOLHOUSE, box(21.1, 23.2, -3.45, -0.6)),
    ring(SCHOOL, strip([WALL.u0, WALL.v - 0.2], [WALL.u1, WALL.v - 0.2])), ring(SCHOOL, strip([WALL.u1 + 0.2, WALL.v], [WALL.u1 + 0.2, WALL.end])),
    ...RAILS.map((q) => ring(q.building, strip(q.a, q.b))),
  ];
}
/** The deck in front of the schoolhouse, the lanai and their ramps, and the way to the entrance, for people who walk there. */
function floors() {
  const line = [[36, -3.1, ground(36, -3.1)], [35, -3.1, ground(35, -3.1) + 0.08], [30.6, -3.1, 52.05], [29.4, -4.3, 52.05], [25, -4.3, 52.05]];
  const { w, e, so, n, up, ramp } = LANAI, v = (ramp.so + ramp.n) / 2, u = (w + e) / 2, old = (so + ramp.so) / 2, x = ENTRY, walk = (x.so + x.mid) / 2, slab = (x.mid + x.n) / 2;
  return [
    [2, line], [2, [[ramp.w - 0.8, v, ground(ramp.w - 0.8, v)], [ramp.w, v, ground(ramp.w, v) + 0.09], [w, v, up], [e, v, up]]], [2.6, [[u, n, up], [u, so, up]]],
    // The old steps, flat with a short rise between them. A floor reaches 0.8 m past its width on both sides, and as far past its ends, so the first one starts under the ground.
    [ramp.so - so - 1.8, [[w - 1.18, old, ground(w - 1.18, old) - 0.5], ...[3, 2, 1].flatMap((i) => [[w - 0.36 * i, old, up - 0.18 * i], [w - 0.36 * (i - 1) - 0.1, old, up - 0.18 * i]])]],
    [2, [[x.w, walk, x.low], [x.landing, walk, x.up], [e, walk, x.up]]], [2, [[x.w, slab, x.up], [e, slab, x.up]]], [2, [[x.landing + 0.8, n, x.up], [x.landing + 0.8, x.n, x.up]]],
  ].map(([wide, points]) => [wide, ...points.flatMap(([a, b, z]) => [...half(a, b).map((m) => round(m * 10) / 10), round(z * 200) / 100])]);
}
/** Any tree that the first map put on the school goes. The banyan is a model of its own. */
function clear() {
  const b = readFileSync(join(folder, "trees.bin")), all = Array.from({ length: b.length / 6 }, (_, i) => b.subarray(i * 6, i * 6 + 6)), edge = [[-61, -24.9], [-14.6, -24.9], [-14.6, -16.5], [15, -16], [22, -13.5], [45, 12], [16, 13], [16, -1], [-47.8, -1], [-47.8, 24], [-61, 24]].map((q) => half(...q));
  save("trees.bin", Buffer.concat(all.filter((t) => !inside([t.readInt16LE(0), t.readInt16LE(2)], edge))));
}
/** The banyan over the yard, where the scan has its trunk. The Tree Maker drew it from the scan's height and crown, and models/ and near/ keep it. `made` is a folder with its two files, for a new version. */
async function banyan(made) {
  const file = (f) => join(made, `tradewinds-banyan${f}.glb`), at = [-10.15, -5.2], id = "tradewinds-banyan";
  const tree = made ? await addLandmark(folder, file(""), {
    id, name: "Tradewinds School's banyan", building: SCHOOL, partly: true, houses: true, plain: file("-light"), at: spot(...at), by: "andyszy", source: "https://github.com/andyszy/treemaker", license: "MIT", credit: "Tree Maker",
    notes: "Height, crown and trunk follow the 2020 USGS laser scan. Limbs, roots and leaves are typical of a banyan, after the photos on tradewinds.school/about/campus.",
  }, console.log) : json(`models/${id}.json`);
  // Only the trunk stops people. They walk under the crown.
  tree.houses = [{ building: SCHOOL, outline: arc(at, 1.3, 0, 360, 8).slice(0, -1).map((q) => spot(...q)) }];
  saveModel(folder, tree); save("scene.json", JSON.stringify(addToScene(json("scene.json"), tree, place.center)));
}

const dir = mkdtempSync(join(tmpdir(), "tradewinds-")), [full, plain] = ["full.glb", "plain.glb"].map((f) => join(dir, f));
writeFileSync(full, draw(false)); writeFileSync(plain, draw(true));
const model = await addLandmark(folder, full, {
  id: "tradewinds-school", name: "Tradewinds School", building: SCHOOL, replaces: [SCHOOLHOUSE, HALL], houses: true, terrainFit: true, plain, at: spot(0, 0), by: "andyszy", source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3DEP",
  notes: "Plans, roofs, fences and the freeway's wall are measured in the 2020 USGS laser scan. Colors, the front, the red schoolhouse, the cottage and the yard follow the photos on tradewinds.school/about/campus. Windows on the sides that no photo shows, and those of the hall next door, are typical ones.",
}, console.log);
rmSync(dir, { recursive: true });
addRails(model); model.houses = outlines(); saveModel(folder, model);
const now = addToScene(json("scene.json"), model, place.center), own = [half(30, -3), half(-53, -14)];
save("scene.json", JSON.stringify({ ...now, floors: [...(now.floors ?? []).filter(([, x, y]) => own.every(([a, b]) => hypot(x - a, y - b) > 30)), ...floors()] }));
// OpenStreetMap still calls the hall next door The Cole Academy, a school that has left.
const facts = json("facts.json"); for (const id of [SCHOOL, SCHOOLHOUSE]) facts[id] = { name: "Tradewinds School", use: "school" }; if (facts[HALL]?.name === "The Cole Academy") delete facts[HALL];
save("facts.json", `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
clear(); await banyan(process.argv[3]);
