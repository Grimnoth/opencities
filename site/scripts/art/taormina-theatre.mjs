// The Ancient Theatre of Taormina, a Greek theatre that the Romans rebuilt in brick, as the ruin it is today:
//   node site/scripts/art/taormina-theatre.mjs .cache/taormina/theatre.glb
//   node site/scripts/art/taormina-theatre.mjs --pits     prints the cut for `pits` in place.json. It reads the map's ground, so print it again if that changes
// Radii, heights and gaps of the two ring walls, the slope of the seats, the wall around the orchestra, both side halls, what still stands of the scene building and the terrace behind it are from the ruin lines, contour lines and wall lines of the Regione Siciliana's 1:2,000 survey (CC BY 4.0). The outline is OpenStreetMap's way 42403497.
// The 109 m across, the nine wedges, the depth of a row and the door widths are in https://ancienttheatrearchive.com/theatre/tauromenium
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { along, cross, dot, glb, shape, sub } from "./tools.mjs";

const { PI, cos, sin, min, max, abs, hypot, round, ceil } = Math;
/** Plans are in meters from the middle of the circles: `u` runs along the stage to the southeast, and `v` from the stage up to the seats, to the northeast. Heights are in meters above the sea. */
const ORIGIN = [37.85235, 15.2922], MIDDLE = [-3.2, -1.4], ALONG = [0.631, -0.776], UP = [0.776, 0.631];
/** The model's spot lies on the slope behind the stage, outside the cut, where the map puts it 220.2 m high. If the ground changes, --pits --foot prints the new height. */
const SPOT = [0, -34], FOOT = 220.2;
const FLOOR = 225.7, STAGE = 227;
const plan = (u, v) => [MIDDLE[0] + u * ALONG[0] + v * UP[0], MIDDLE[1] + u * ALONG[1] + v * UP[1]];
const latLon = (u, v) => { const [e, n] = plan(u, v); return [ORIGIN[0] + n / 111320, ORIGIN[1] + e / (111320 * cos((ORIGIN[0] * PI) / 180))]; };
const home = plan(...SPOT);
/** A spot of the plan at a height, in the model's own meters: east, up and south. */
const at = (u, v, up) => { const [e, n] = plan(u, v); return [e - home[0], up - FOOT, home[1] - n]; };

/** The seats run in circles for half a turn, and then straight on at both ends. `t` counts the degrees of the half turn, and the meters before and after it. */
const ring = (t, r) => (t < 0 ? [r, t] : t > 180 ? [-r, 180 - t] : [r * cos((t * PI) / 180), r * sin((t * PI) / 180)]);
const END = 5.5;
// The slope of the seats: 11 rows, a walkway, and 20 rows more up to the first ring wall.
const FIRST = 19.9, LOW = 228.9, WALK = 27.7, WALKUP = 233.2, NEXT = 28.8, TOP = 43.2, TOPUP = 240.6;
const slope = (r) => (r <= WALK ? LOW + ((r - FIRST) / (WALK - FIRST)) * (WALKUP - LOW) : r <= NEXT ? WALKUP : min(TOPUP, WALKUP + ((r - NEXT) / (TOP - NEXT)) * (TOPUP - WALKUP)));

if (process.argv.includes("--pits")) {
  const { groundOf } = await import("../../../packages/opencities/src/engine/hills.ts"), folder = new URL("../../../places/it/taormina/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, folder), "utf8"));
  const { center } = json("place.json"), ground = groundOf({ ...json("scene.json").hills, pits: undefined });
  const natural = (u, v) => { const [lat, lon] = latLon(u, v); return ground((lon - center[1]) * 111320 * cos((center[0] * PI) / 180), -(lat - center[0]) * 111320); };
  const place = ([u, v], up) => [...latLon(u, v).map((x) => round(x * 1e6) / 1e6), ...(up === undefined ? [] : [round(up * 100) / 100])];
  if (process.argv.includes("--foot")) {
    const { groundFrom } = await import("../../../packages/opencities/src/builder/bridges.mjs"), [lat, lon] = latLon(...SPOT);
    console.log(round(groundFrom(json("scene.json").hills)([(lon - center[1]) * 222640 * cos((center[0] * PI) / 180), (lat - center[0]) * 222640]) * 10) / 10);
    process.exit();
  }
  // Outside the ring walls the map's coarse ground is up to 7 m too low, so the cut goes on to OUT, and its floor rises from the map's ground to the real one.
  const OUT = 61, TURNS = [-END - 0.5, ...Array.from({ length: 31 }, (_, i) => i * 6), 180 + END + 0.5], floor = [], edgeUp = (t) => natural(...ring(t, OUT)) - 0.12;
  const flat = (u0, u1, v0, v1, up) => floor.push([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => place(p, up)));
  flat(-34.2, 32.6, -24, 20, FLOOR - 0.12);
  // The ground under the scene building lies a little higher than the orchestra. This piece comes first, because the first that holds a spot counts.
  floor.unshift([[-21, -22], [22, -22], [22, -12.5], [-21, -12.5]].map((p) => place(p, STAGE - 0.05)));
  flat(-26, 26, -29.2, -24, FLOOR - 0.12);
  const rings = [[0, FLOOR - 0.05], [19.4, FLOOR - 0.05], [19.4, slope(19.4) - 0.1], [WALK, WALKUP - 0.08], [NEXT, WALKUP - 0.08], [TOP, TOPUP - 0.08], [50, 240.5]];
  for (let i = 0; i + 1 < TURNS.length; i++) {
    const [a, b] = [TURNS[i], TURNS[i + 1]], end = a < 0 || b > 180;
    rings.slice(1).forEach(([r1, h1], k) => {
      let [r0, h0] = rings[k];
      if (r1 === r0 || (end && r1 < 22.6)) return;
      if (end && r0 < 22.6) { h0 += ((h1 - h0) * (22.6 - r0)) / (r1 - r0); r0 = 22.6; }
      if (r0) floor.push([place(ring(a, r0), h0), place(ring(a, r1), h1), place(ring(b, r1), h1), place(ring(b, r0), h0)]);
      else floor.push([place([0, 0], h0), place(ring(a, r1), h1), place(ring(b, r1), h1)]);
    });
    const p = [place(ring(a, 50), 241.4), place(ring(a, OUT), edgeUp(a)), place(ring(b, OUT), edgeUp(b)), place(ring(b, 50), 241.4)];
    floor.push([p[0], p[1], p[2]], [p[0], p[2], p[3]]);
  }
  const edge = [...TURNS.map((t) => ring(t, OUT)), [-34.2, -6], [-34.2, -24], [-26, -24], [-26, -29.2], [26, -29.2], [26, -24], [32.6, -24], [32.6, -6]];
  console.log(JSON.stringify({ name: "Ancient Theatre", edge: edge.map((p) => place(p)), floor }));
  process.exit();
}

const BRICK = "brick #bd8a68", OLD = "brick #a3745a", CORE = "stone #b3a690", PALE = "stone #d3c8b2", STONE = "stone #c2b69f", WORN = "stone #aba08a", DARK = "stone #6d5a4a", EARTH = "paint #bfae8e", GRASS = "paint #7f9650", MARBLE = "stone #e2ddd0", GRANITE = "stone #b9b3a8", WOOD = ["paint #a4968a", "paint #b9afa3", "paint #978574"];
const s = shape();
let seed = 7;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rough = (k = 1) => (chance() - 0.5) * 2 * k;
/** Four corners, turned so that their front looks up, or in the direction `to`. */
const face = (m, a, b, c, d, to = [0, 1, 0]) => (dot(cross(sub(c, a), sub(d, b)), to) < 0 ? s.quad(m, d, c, b, a) : s.quad(m, a, b, c, d));
/** A block over a ring of [u, v] corners, counterclockwise from above. `high` is one height, or one for each corner. */
const block = (m, corners, low, high, top = m) => { const up = corners.map((_, i) => (Array.isArray(high) ? high[i] : high)), n = corners.length, mid = corners.reduce(([a, b], p) => [a + p[0] / n, b + p[1] / n], [0, 0]), h = up.reduce((a, b) => a + b, 0) / n; corners.forEach((p, i) => { const j = (i + 1) % n; s.quad(m, at(...p, low), at(...corners[j], low), at(...corners[j], up[j]), at(...p, up[i])); s.tri(top, at(...mid, h), at(...p, up[i]), at(...corners[j], up[j])); }); };
const box = (m, u0, u1, v0, v1, low, high, top) => block(m, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], low, high, top);

/** How far an opening goes into its wall. */
const span = (o, thick) => { const [k0, k1] = [min(0, thick), max(0, thick)]; return !o.deep ? [k0, k1] : o.deep > 0 ? [k1 - o.deep, k1] : [k0, k0 - o.deep]; };
/**
 * A straight wall from `a` to `b`, `thick` to its left, or to its right when that is negative. `top` is a list of [meters along it, height], so it can be broken off. An opening has its middle `x`, its width `w`, its foot `y` and the height `h` of its crown. It is an arch unless it is `square`, and a niche when it has a `deep`, seen from the left, or from the right when that is negative.
 */
const wall = (a, b, thick, low, top, openings = [], { m = BRICK, cap = CORE, inner = OLD } = {}) => {
  const long = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], side = [-d[1], d[0]], p = (x, k, up) => at(a[0] + d[0] * x + side[0] * k, a[1] + d[1] * x + side[1] * k, up);
  const way = (x, k) => { const [q, r] = [p(0, 0, 0), p(x, k, 0)]; return sub(r, q); }, left = way(0, 1), right = way(0, -1), on = way(1, 0), back = way(-1, 0), crown = typeof top === "number" ? [[0, top], [long, top]] : top, STEPS = 8;
  const head = (o, x) => (o.square ? o.h : o.h - o.w / 2 + Math.sqrt(max(0, (o.w / 2) ** 2 - (x - o.x) ** 2)));
  const cuts = new Set([0, long, ...crown.map((c) => c[0])]);
  for (const o of openings) for (let i = 0; i <= (o.square ? 1 : STEPS); i++) cuts.add(o.square ? o.x + (i - 0.5) * o.w : o.x - (o.w / 2) * cos((i * PI) / STEPS));
  const xs = [...cuts].filter((x) => x >= 0 && x <= long).sort((x, y) => x - y).filter((x, i, l) => !i || x - l[i - 1] > 1e-4);
  for (let i = 0; i + 1 < xs.length; i++) {
    const [x0, x1] = [xs[i], xs[i + 1]], mid = (x0 + x1) / 2, t0 = along(crown, x0 + 1e-5), t1 = along(crown, x1 - 1e-5), over = openings.filter((o) => abs(mid - o.x) < o.w / 2).sort((p0, q) => p0.y - q.y);
    // From the ground up: wall, opening, wall, and so on.
    for (const [k, to, n] of [[min(0, thick), right, -1], [max(0, thick), left, 1]]) {
      let [f0, f1] = [low, low];
      for (const o of [...over.filter((q) => !q.deep || q.deep * n > 0), null]) {
        const [g0, g1] = o ? [o.y, o.y] : [t0, t1];
        const [c0, c1] = [min(g0, t0), min(g1, t1)];
        if (c0 > f0 || c1 > f1) face(m, p(x0, k, min(f0, c0)), p(x1, k, min(f1, c1)), p(x1, k, c1), p(x0, k, c0), to);
        if (o) [f0, f1] = [head(o, x0), head(o, x1)];
      }
    }
    for (const o of over) {
      const [k0, k1] = span(o, thick), [h0, h1] = [min(t0, head(o, x0)), min(t1, head(o, x1))];
      if (o.y > low) face(cap, p(x0, k0, o.y), p(x1, k0, o.y), p(x1, k1, o.y), p(x0, k1, o.y));
      if (h0 < t0 || h1 < t1) face(inner, p(x0, k0, h0), p(x1, k0, h1), p(x1, k1, h1), p(x0, k1, h0), [0, -1, 0]);
      if (o.deep) { const k = o.deep > 0 ? k0 : k1; face(inner, p(x0, k, o.y), p(x1, k, o.y), p(x1, k, h1), p(x0, k, h0), o.deep > 0 ? left : right); }
    }
    if (max(t0, t1) > low && !over.some((o) => !o.deep && head(o, mid) >= (t0 + t1) / 2)) face(cap, p(x0, 0, t0), p(x1, 0, t1), p(x1, thick, t1), p(x0, thick, t0));
  }
  for (const o of openings) { const [k0, k1] = span(o, thick); for (const [x, to] of [[o.x - o.w / 2, on], [o.x + o.w / 2, back]]) { const h = min(along(crown, x), o.square ? o.h : o.h - o.w / 2); if (h > o.y) face(inner, p(x, k0, o.y), p(x, k1, o.y), p(x, k1, h), p(x, k0, h), to); } }
  for (const [x, to] of [[0, back], [long, on]]) if (along(crown, x) > low) face(m, p(x, 0, low), p(x, thick, low), p(x, thick, along(crown, x)), p(x, 0, along(crown, x)), to);
};

// The seats. Eight stairs part them into nine wedges, below the eight gaps in the ring wall above.
const STAIRS = [14.5, 35.5, 56.5, 77.5, 98.7, 120, 141, 162.5], HALF = 0.4;
/** Where a row is cut into blocks. Below the side doors the first rows end at the half turn. */
const cuts = (r) => { const w = (HALF / r) * (180 / PI), ends = r < 22.6 ? [0, 180] : [-END, 180 + END], list = []; [ends[0], ...STAIRS].forEach((from, i) => { const a = from + (i ? w : 0), b = i < 8 ? STAIRS[i] - w : ends[1], stops = [a, ...(a < 0 ? [0] : []), ...(b > 180 ? [180] : []), b]; for (let q = 0; q + 1 < stops.length; q++) { const n = stops[q] < 0 || stops[q + 1] > 180 ? 2 : 6; for (let k = 0; k < n; k++) list.push([stops[q] + ((stops[q + 1] - stops[q]) * k) / n, stops[q] + ((stops[q + 1] - stops[q]) * (k + 1)) / n, i, false]); } if (i < 8) list.push([b, b + 2 * w, i, true]); }); return list; };
/** An upright piece of a ring that looks at the orchestra, or away from it. */
const riser = (m, a, b, r, low, high, away = false) => { const p = ring(a, r), q = ring(b, r), t = (a + b) / 2, c = ring(t, r), d = ring(t, r - 1), k = away ? 1 : -1; face(m, at(...p, low), at(...q, low), at(...q, high), at(...p, high), sub(at(...c, 0), at(...d, 0)).map((x) => x * k)); };
const tread = (m, a, b, r0, h0, r1, h1) => face(m, at(...ring(a, r0), h0), at(...ring(b, r0), h0), at(...ring(b, r1), h1), at(...ring(a, r1), h1));
const row = (r0, r1, h0, h1) => {
  for (const [a, b, wedge, stair] of cuts(r0)) {
    if (stair) { const r = (r0 + r1) / 2, h = (h0 + h1) / 2; riser(WORN, a, b, r0, h0, h); tread(PALE, a, b, r0, h, r, h); riser(WORN, a, b, r, h, h1); tread(PALE, a, b, r, h1, r1, h1); continue; }
    // Above the walkway both outer wedges are grass now, and the middle ones carry wooden boards.
    const upper = r0 >= NEXT;
    if (upper && wedge % 8 === 0 && chance() < 0.9) { tread(GRASS, a, b, r0, h0, r1, h1); continue; }
    const c = chance(), worn = c < 0.12, drop = worn ? 0.06 + chance() * 0.12 : 0, m = worn ? WORN : upper && c < 0.75 ? WOOD[ceil(c * 100) % 3] : !upper && c > 0.84 ? GRASS : c < 0.55 ? STONE : PALE;
    riser(WORN, a, b, r0, h0 - 0.2, h1 - drop); tread(m, a, b, r0, h1 - drop, r1 + 0.03, h1 - drop);
  }
};
const rows = (n, r0, r1, h0, h1) => { for (let k = 0; k < n; k++) row(r0 + ((r1 - r0) * k) / n, r0 + ((r1 - r0) * (k + 1)) / n, h0 + ((h1 - h0) * k) / n, h0 + ((h1 - h0) * (k + 1)) / n); };
rows(11, FIRST, WALK, LOW, WALKUP);
for (const [a, b] of cuts(WALK)) tread(EARTH, a, b, WALK, WALKUP, NEXT, WALKUP);
rows(20, NEXT, TOP, WALKUP, TOPUP);
// The wall around the orchestra, from the time when it was an arena.
for (const [a, b] of cuts(19)) { riser(chance() < 0.85 ? CORE : OLD, a, b, 19, FLOOR - 0.5, LOW + 0.1); tread(STONE, a, b, 19, LOW + 0.1, FIRST + 0.02, LOW + 0.1); }

// The two ring walls around the top, with the floor of the lost vaulted corridor between them.
/** A piece of a ring wall between two directions, in straight pieces with one opening each, if any. */
const curve = (from, to, r, thick, low, top, bay, opening) => { const n = max(1, round(((to - from) * PI * r) / 180 / bay)); for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => from + ((to - from) * k) / n), p = ring(b, r + thick), q = ring(a, r + thick), long = hypot(p[0] - q[0], p[1] - q[1]); wall(q, p, thick, low, [[0, top(a)], [long, top(b)]], opening ? [{ ...opening, x: long / 2 }] : []); } };
const IN = [[-END, 13.2, 242.3], [16, 35, 242.7], [36.3, 55.8, 241.7], [57.2, 77, 242.5], [78.4, 98, 242.9], [99.8, 119, 242.8], [121, 161.3, 242.8], [163.8, 180 + END, 244]];
for (const [a, b, h] of IN) curve(a, b, 43.4, 1.2, 239.5, () => h, 2.3, { w: 0.85, y: 241, h: 242.15, deep: 0.45 });
for (const [a, b] of cuts(44)) tread(EARTH, a, b, 43.2, TOPUP, 47.9, TOPUP + 0.1);

// The outer wall of the corridor, with an arch in every bay. In the east it still stands about 8 m high.
const DOOR = { w: 1.7, y: 240.7, h: 242.5 }, HIGH = { w: 1.4, y: 240.8, h: 243.4 };
curve(-END, 13, 47.9, 1.2, 230, (t) => 242.1 + 0.25 * cos(t * 2.1), 3.4);
curve(16.5, 21, 49.2, 1.2, 230, (t) => along([[16.5, 242.9], [18.5, 243.6], [21, 248.2]], t), 3.4);
curve(21, 81.5, 49.2, 1.2, 230, (t) => 248.8 + 0.25 * cos(t * 1.7), 5.2, HIGH);
curve(82, 86, 49.2, 1.2, 232, (t) => along([[82, 248.7], [83.5, 245.6], [86, 243]], t), 3.4);
for (const [a, b, h] of [[86, 97.2, 242.6], [100.8, 118, 242.7], [124.8, 139.8, 243], [141.6, 161.3, 243.2], [163.8, 180 + END, 243]]) curve(a, b, 47.8, 1.2, 230, (t) => h + 0.2 * cos(t * 3), 3.4, h > 242.9 ? DOOR : undefined);
// Thick piers of the staircase that led up on the east side.
for (const [t0, t1, r0, r1, h] of [[25, 29.3, 50.4, 52.4, 248.6], [34, 37, 50.4, 53.9, 247.6]]) block(BRICK, [ring(t0, r0), ring(t0, r1), ring(t1, r1), ring(t1, r0)], 230, [h, h - 0.3, h - 1.2, h], CORE);

// Both ends of the seats: a wall beside the side halls, as high as the rows next to it.
for (const k of [1, -1]) {
  const line = [22.6, 26, WALK, NEXT, 33, 38, TOP, 49], v0 = -END - 0.7, v1 = -END;
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], [ha, hb] = [a, b].map((r) => slope(r) + 0.35), c = [[k * a, v0], [k * b, v0], [k * b, v1], [k * a, v1]], h = [ha, hb, hb, ha]; block(BRICK, k > 0 ? c : c.reverse(), 224, k > 0 ? h : h.reverse(), WORN); }
  // The same wall goes on past the ring walls, where it holds back the higher ground behind, and runs out in the slope.
  { const c = [[k * 49, v0], [k * 61.5, v0], [k * 61.5, v1], [k * 49, v1]], h = k > 0 ? [242, 240.6, 240.6, 242] : [242.1, 244.2, 244.2, 242.1]; block(CORE, k > 0 ? c : c.reverse(), 230, k > 0 ? h : h.reverse(), WORN); }
  // The passage from the side hall to the orchestra, between two walls.
  const a = [k * 22.6, -6.2], b = [k * 22.6, 0.4];
  if (k > 0) wall(b, a, 0.8, 224, [[0, 230.6], [6.6, 231.4]]); else wall(a, b, 0.8, 224, [[0, 231], [6.6, 229.6]]);
  for (const q of [0]) box(CORE, ...(k > 0 ? [19, 22.6] : [-22.6, -19]), 0, 0.4, 224, k > 0 ? 230.6 : 229.4, WORN);
}

// The two side halls. Their vaults still carry a flat top, on which grass grows.
const hall = (u0, u1, v0, v1, top, k) => {
  const w = u1 - u0, d = v1 - v0, T = 1.1, x = (u) => (k > 0 ? u - u0 : u1 - u), ragged = (long, h) => Array.from({ length: 9 }, (_, i) => [(long * i) / 8, h + rough(0.22)]);
  // Seen from the seats.
  wall([u0, v1 - T], [u1, v1 - T], T, 222, ragged(w, top), [{ x: x(k * 25.6), w: 2.1, y: FLOOR, h: 229.2, deep: 0.9 }, { x: x(k * 30), w: 1.1, y: 230.2, h: 232.2, deep: 0.6 }]);
  // At the back, toward the slope.
  wall([u1, v0 + T], [u0, v0 + T], T, 214, ragged(w, top), [{ x: w * 0.3, w: 2.2, y: 226, h: 230, deep: 0.9 }, { x: w * 0.7, w: 2.2, y: 226, h: 230, deep: 0.9 }]);
  // Toward the stage: a wide arch, and a walled-up one above it. The other side has two windows.
  const arches = (y) => [{ x: y, w: 4, y: FLOOR + 0.2, h: 231.2, deep: 1 }, { x: y, w: 4.4, y: 231.9, h: 235.2, deep: 0.25 }], plain = [0.3, 0.7].map((q) => ({ x: d * q, w: 1.6, y: 230.5, h: 233, deep: 0.6 }));
  wall([u1 - T, v1], [u1 - T, v0], T, 222, ragged(d, top), k > 0 ? plain : arches(v1 + 11));
  wall([u0 + T, v0], [u0 + T, v1], T, 222, ragged(d, top), k > 0 ? arches(-11 - v0) : plain);
  box(GRASS, u0 + 0.9, u1 - 0.9, v0 + 0.9, v1 - 0.9, top - 1.5, top - 0.35);
};
hall(22.2, 32.2, -23.4, -6.3, 237, 1);
hall(-33.7, -21, -23.5, -6.3, 236.9, -1);

// The scene building. Its middle has fallen, and that is the gap through which one sees Etna. `k` is 1 for the southeast part, on the left from the seats, and -1 for the other.
const FRONT = -16.6, THICK = 1.9, DAIS = 228.9;
const column = (u, v, foot, high, m, r = 0.34, whole = true) => {
  const n = 12, disc = (q, h) => Array.from({ length: n }, (_, i) => at(u + q * cos((i * 2 * PI) / n), v + q * sin((i * 2 * PI) / n), h));
  box(DARK, u - r * 1.55, u + r * 1.55, v - r * 1.55, v + r * 1.55, foot, foot + 0.35); s.skin(MARBLE, [disc(r * 1.45, foot + 0.35), disc(r * 1.45, foot + 0.47), disc(r * 1.1, foot + 0.6)]);
  const head = whole ? high - r * 2.5 : high;
  s.skin(m, [disc(r, foot + 0.6), disc(r, foot + (head - foot) * 0.45), disc(r * 0.88, head)]);
  if (whole) { s.skin(MARBLE, [disc(r * 0.9, head), disc(r * 1.05, head + r * 0.9), disc(r * 1.5, high - r * 0.45)]); box(MARBLE, u - r * 1.45, u + r * 1.45, v - r * 1.45, v + r * 1.45, high - r * 0.45, high); }
};
for (const k of [1, -1]) {
  const [near, far] = k > 0 ? [4, 22.2] : [3.1, 21], long = far - near, x = (u) => (k > 0 ? far - u : u - near), across = (list) => list.map(([u, h]) => [x(u), h]).sort((a, b) => a[0] - b[0]);
  // The wall with its side door and niches, higher beside the hall and broken off at the gap.
  const crest = k > 0 ? [[22.2, 238.2], [18.9, 238], [18.6, 235.9], [17.4, 236.3], [15.8, 235.5], [12.6, 235], [10.8, 235.3], [9.9, 234.6], [8.6, 235.4], [7.3, 235.6], [7, 234.9], [5.6, 234.4], [5, 232.6], [4.3, 230.6], [4, 229.2]] : [[21, 239.4], [18, 239.2], [17.6, 236.6], [15.9, 236], [12.6, 235.4], [10, 235.6], [8.4, 235], [6.6, 235.2], [4.9, 234.6], [4, 233], [3.4, 230.8], [3.1, 229]];
  const doors = [{ x: x(14.2), w: 3.3, y: STAGE, h: 232.9 }, { x: x(18.2), w: 1.2, y: DAIS, h: 232.2, deep: -0.7 }, { x: x(10.9), w: 1.35, y: DAIS, h: 232.4, deep: -0.8 }, { x: x(8.3), w: 1.6, y: DAIS, h: 232.9, deep: -0.8 }, { x: x(5.8), w: 1.35, y: DAIS, h: 232.4, deep: -0.8 }];
  // Its front looks at the seats, which is on the right when it runs from southeast to northwest.
  const a = [k > 0 ? far : -near, FRONT], b = [k > 0 ? near : -far, FRONT];
  // Brick below, and above it the bare core of rubble that has lost its face.
  const line = across(crest), SPLIT = 233.7, cut = line.flatMap(([q, h], i) => { const w = line[i + 1]; return w && (h - SPLIT) * (w[1] - SPLIT) < 0 ? [[q, h], [q + ((w[0] - q) * (SPLIT - h)) / (w[1] - h), SPLIT]] : [[q, h]]; });
  wall(a, b, THICK, 224.5, cut.map(([q, h]) => [q, min(h, SPLIT)]), doors);
  wall(a, b, THICK, SPLIT, cut, k > 0 ? [{ x: x(9.6), w: 0.9, y: 234, h: 234.9, square: true, deep: -0.5 }] : [{ x: x(19.4), w: 1.3, y: 236.4, h: 238.2 }, { x: x(8.8), w: 0.8, y: 233.9, h: 234.8, square: true, deep: -0.5 }], { m: CORE });
  // Scars where piers of the front broke away between the niches.
  for (const u of [7.05, 9.55, 12.05, 16.5]) box(CORE, ...[k * u - 0.22, k * u + 0.22], FRONT - 0.1, FRONT + 0.16, 224.5, min(along([...crest].reverse(), u), 234.6) - 0.3);
  // The podium under the columns, and the smaller one in the corner.
  const dais = (u0, u1, v1, h) => box(BRICK, ...(k > 0 ? [u0, u1] : [-u1, -u0]), FRONT - 0.05, v1, 224.5, h, WORN);
  dais(near - 0.4, 12, -14.3, DAIS); dais(16.6, far + 0.1, -15.1, DAIS - 0.1);
  dais(k > 0 ? 2.3 : 0.4, 13, -12.3, STAGE + 0.35); dais(13, far, -12.4, STAGE);
  // Bases on the left. On the right, a stump beside the gap and three columns, the last two under a piece of their beam.
  for (const [i, u] of [4.7, 7, 9.3, 11.4].entries()) column(k * u, -14.95, DAIS, DAIS + (k > 0 ? 0.75 : [2.6, 5.5, 5.5, 5.5][i]), i % 2 ? GRANITE : STONE, 0.36, k < 0 && i > 0);
  if (k < 0) { box(MARBLE, -11.9, -8.8, -15.4, -14.5, DAIS + 5.5, DAIS + 6); box(PALE, -11.8, -10.4, -15.5, -14.4, DAIS + 6, DAIS + 6.6); }
  // Behind it, what is left of the narrow rooms, down to the terrace.
  for (const u of k > 0 ? [4.6, 11.4, 18] : [4.6, 11.4]) box(OLD, ...(k > 0 ? [u, u + 1] : [-u - 1, -u]), -22, FRONT - THICK, 223, 229 + chance() * 1.4, CORE);
}
// The corner tower on the northwest side reaches back to the rear wall.
wall([-16.8, -23.5], [-16.8, FRONT - THICK], 1.4, 223, [[0, 236.6], [2, 237.4], [5, 238.8]], [{ x: 2.6, w: 1.6, y: 227.2, h: 230.4 }], {});
// The rear wall, broken down to a few meters, and lowest in the middle.
wall([22.2, -23.5], [-21, -23.5], -1.6, 214, Array.from({ length: 23 }, (_, i) => [(43.2 * i) / 22, (abs(i - 11) < 5 ? 227.2 : 228.6 + abs(i - 11) * 0.16) + rough(0.3)]), []);
// The terrace of the portico behind it, held up by a wall on the slope.
wall([26, -29.4], [-26, -29.4], -0.8, 206, [[0, 227], [12, 226.4], [26, 226.1], [52, 226.4]], [], { m: CORE, cap: WORN });
for (const u of [-26, 25.2]) box(CORE, u, u + 0.8, -29.4, -23.4, 208, 226.4, WORN);
for (let u = -24; u < 24; u += 4) if (chance() < 0.7) box(BRICK, u, u + 0.9, -28.6, -27.7, FLOOR - 0.4, FLOOR + 0.5 + chance() * 0.8, CORE);

// The floor: the old earth of the arena, the low foundations of the stage, and fallen stones between them.
{
  const n = 36; for (let i = 0; i < n; i++) s.tri(EARTH, at(0, 0, FLOOR), at(...ring((i * 180) / n, 19), FLOOR), at(...ring(((i + 1) * 180) / n, 19), FLOOR));
  box(EARTH, -22.2, 22.2, -13, 0, FLOOR - 0.6, FLOOR); box(EARTH, -21, 22.2, -21.9, -12.4, FLOOR - 0.6, STAGE - 0.02);
  for (const v of [-5.2, -7, -11.4]) for (let u = -20; u < 20; u += 5) box(chance() < 0.5 ? CORE : OLD, u, u + 5, v, v + 0.7, FLOOR - 0.3, FLOOR + 0.15 + chance() * 0.35, WORN);
  for (let i = 0; i < 26; i++) { const u = (chance() < 0.5 ? -1 : 1) * (2 + chance() * 18), v = -12.2 + chance() * 1.2, w = 0.3 + chance() * 0.6; box(chance() < 0.5 ? PALE : STONE, u, u + w * 1.6, v, v + w, FLOOR - 0.2, FLOOR + 0.3 + chance() * 0.4); }
}

const out = process.argv[2];
if (!out) throw new Error("Say where to save the model, such as .cache/taormina/theatre.glb");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, glb(s));
