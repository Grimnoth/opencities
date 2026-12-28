// Rock faces from a laser scan, for hills whose cliffs are lost in the map's own ground, which has a height only every 13 m or so.
// Every meter of the scan becomes a corner: bare rock where it is steep, grass or paving where it isn't, and bushes where something low stands on a slope. The way of working comes from St Vincent's Rocks in Bristol.
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { EMPTY, levels } from "../../../packages/opencities/src/builder/scotland.mjs";
import { cross, mix, shape, sub, unit } from "./tools.mjs";

const { PI, abs, cos, sin, floor, hypot, max, min, round } = Math;

/** Smooth random numbers from 0 to 1, the same on every run. */
const roll = (i, j, k) => { const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - floor(v); };
export const noise = (x, y, z = 0) => { const [i, j, k] = [x, y, z].map(floor), [u, v, w] = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t)), at = (a, b, c) => roll(i + a, j + b, k + c), flat = (c) => mix(mix(at(0, 0, c), at(1, 0, c), u), mix(at(0, 1, c), at(1, 1, c), u), v); return mix(flat(0), flat(1), w); };

/** How far a spot is from a line or, with `closed`, from an outline, in meters. */
export const apart = ([x, y], line, closed = true) => {
  let least = Infinity;
  for (let i = 0; i < line.length - (closed ? 0 : 1); i++) { const [ax, ay] = line[i], [bx, by] = line[(i + 1) % line.length], dx = bx - ax, dy = by - ay, t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); least = min(least, hypot(x - ax - t * dx, y - ay - t * dy)); }
  return least;
};

/** The scan around one spot. Everything here is in meters east and north of `home`, and meters above the sea. `from` reads another country's scan in the way that Scotland's `levels` does. */
export async function scanAround(home, half, from = levels) {
  const [bare, all] = await Promise.all(["ground", "top"].map((l) => from(l, home, half))), KX = METERS * cos((home[0] * PI) / 180), n = half * 2;
  const read = (grid) => (x, y) => { const i = floor(x + half), j = floor(half - y), v = i < 0 || j < 0 || i >= n || j >= n ? EMPTY : grid.up[j * n + i]; return v === EMPTY ? null : v / 10; }, raw = read(bare), top = read(all);
  const ground = (x, y) => { const u = x - 0.5, v = y - 0.5, i = floor(u), j = floor(v), at = (a, b) => raw(i + a + 0.5, j + b + 0.5) ?? 0; return mix(mix(at(0, 0), at(1, 0), u - i), mix(at(0, 1), at(1, 1), u - i), v - j); };
  /** How high bushes stand, smoothed over 3 m. Trees are left to the map, which draws them itself. */
  const bushes = (x, y) => { let sum = 0; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const g = raw(x + a, y + b), t = top(x + a, y + b), up = g === null || t === null ? 0 : max(0, t - g); sum += up > 3.4 ? 1.2 : up; } return sum / 9; };
  return { home, KX, ground, top, bushes, to: ([lat, lon]) => [(lon - home[1]) * KX, (lat - home[0]) * METERS], from: ([x, y]) => [home[0] + y / METERS, home[1] + x / KX] };
}

/** The corners of the map's ground that hold up a spot, and how much each counts. The site draws every square of its grid as two flat triangles, as `groundOf` in engine/hills.ts does. Next to a cliff they stand meters above a smooth surface through the same four corners, and stuck out of the rock as green teeth. */
const cornersAt = (k, across, u, v) => (u + v <= 1 ? [[k, 1 - u - v], [k + 1, u], [k + across, v]] : [[k + across + 1, u + v - 1], [k + across, 1 - u], [k + 1, 1 - v]]);
/** The height of the map's ground at a spot in half meters, above the map's zero. */
export function groundFrom({ half, across, steps }) {
  const up = new Float32Array(steps.length), cell = (2 * half) / (across - 1);
  steps.reduce((s, v, i) => { up[i] = (s + v) / 10; return s + v; }, 0);
  return ([x, y]) => { const c = min(across - 1.001, max(0, (x / 2 + half) / cell)), r = min(across - 1.001, max(0, (half - y / 2) / cell)), i = floor(c), j = floor(r); return cornersAt(j * across + i, across, c - i, r - j).reduce((sum, [q, w]) => sum + up[q] * w, 0); };
}

/** Lowers the map's ground under the patches until it is hidden, and only as far as needed. Ground near an outline stays, because people see it beyond. Buildings keep the height of their roofs, and their walls reach down to the new ground.
 * Each patch has an `edge`, and may say with `under` how far below the scan the map must be at a spot. */
export function sink(scene, center, scan, patches) {
  const { hills } = scene, { half, across, steps } = hills, up = new Float64Array(steps.length), cell = (2 * half) / (across - 1), kx = METERS * cos((center[0] * PI) / 180), low = hills.low ?? 0;
  const ox = (scan.home[1] - center[1]) * kx, oy = (scan.home[0] - center[0]) * METERS, before = groundFrom(hills);
  steps.reduce((s, v, i) => { up[i] = (s + v) / 10; return s + v; }, 0);
  const seat = (k) => [(k % across) * cell - half - ox, half - floor(k / across) * cell - oy], free = new Map(), floors = new Map(), spots = [];
  const mayMove = (k) => { if (!free.has(k)) { const q = seat(k); free.set(k, patches.some(({ edge }) => inside(q, edge) && apart(q, edge) > 7)); } return free.get(k); };
  // Never lower than the lowest ground within a step of the map's own grid, or the ground shows spikes.
  const least = (k) => { if (!floors.has(k)) { const [x, y] = seat(k); let m = Infinity; for (let a = -16; a <= 16; a += 4) for (let b = -16; b <= 16; b += 4) m = min(m, scan.ground(x + a, y + b)); floors.set(k, m - 1 - low); } return floors.get(k); };
  for (const { edge, under = () => 0.4 } of patches) { const [x0, y0, x1, y1] = [min(...edge.map((q) => q[0])), min(...edge.map((q) => q[1])), max(...edge.map((q) => q[0])), max(...edge.map((q) => q[1]))]; for (let x = x0; x < x1; x += 2) for (let y = y0; y < y1; y += 2) if (inside([x, y], edge) && apart([x, y], edge) > 3) spots.push([x, y, scan.ground(x, y) - under([x, y]) - low]); }
  for (let turn = 0; turn < 60; turn++) for (const [x, y, most] of spots) {
    const c = (x + ox + half) / cell, r = (half - y - oy) / cell, i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i, four = cornersAt(k, across, u, v), over = four.reduce((s, [q, w]) => s + up[q] * w, 0) - most;
    if (over <= 0.02) continue;
    const able = four.filter(([q]) => mayMove(q)), sum = able.reduce((s, [, w]) => s + w * w, 0);
    if (sum > 1e-4) for (const [q, w] of able) up[q] = max(min(up[q], least(q)), up[q] - (over * w) / sum);
  }
  let was = 0;
  const sunk = { ...hills, steps: Array.from(up, (v) => { const now = round(v * 10), d = now - was; was = now; return d; }) }, after = groundFrom(sunk), box = patches.flatMap((p) => p.edge), near = (r) => r.some((v, i) => i % 2 === 0 && box.some(([x, y]) => abs(v / 2 - ox - x) < 150 && abs(r[i + 1] / 2 - oy - y) < 150));
  // How far the middle height of an outline's corners went down, in half meters.
  const drop = (r) => { if (!near(r)) return 0; let sum = 0; for (let i = 0; i < r.length; i += 2) sum += before([r[i], r[i + 1]]) - after([r[i], r[i + 1]]); return round((2 * sum) / (r.length / 2)); };
  const buildings = scene.buildings.map(([id, tall, ...r]) => [id, tall + drop(r), ...r]), groups = new Map();
  for (const p of scene.parts ?? []) groups.set(p[8], [...(groups.get(p[8]) ?? []), ...p.slice(10)]);
  for (const [g, r] of groups) groups.set(g, drop(r));
  const parts = scene.parts?.map((p) => { const by = groups.get(p[8]); return by ? [p[0] + by, p[1] ? p[1] + by : 0, ...p.slice(2)] : p; });
  return { ...scene, buildings, ...(parts && { parts }), hills: sunk };
}

/** The height of the map's ground above the sea, at a spot in meters from the scan's own center. */
export function landOf(scene, center, scan) {
  const under = groundFrom(scene.hills), kx = METERS * cos((center[0] * PI) / 180), ox = (scan.home[1] - center[1]) * kx, oy = (scan.home[0] - center[0]) * METERS;
  return ([x, y]) => under([2 * (x + ox), 2 * (y + oy)]) + (scene.hills.low ?? 0);
}

/** Draws one patch of ground. `rock`, `grass` and `scrub` are lists of colors. `paved` says where stone paving lies. `built` is a list of walls, beside which steep ground is masonry. `columns` is how strongly the rock is split upright, as in a sill, instead of broken. `rim` is the part of the outline that meets the map's own ground, for a patch that runs on into another. */
export function drawRock(scan, land, { edge, at, rock, grass, scrub, paved = () => null, built = [], masonry = rock[0], columns = 0, rough = 1.5, base = land(at), rim }) {
  const { ground, bushes } = scan, g = shape(), normals = new Map(), low = [min(...edge.map((p) => p[0])) - 2, min(...edge.map((p) => p[1])) - 2].map(floor), wide = Math.ceil(max(...edge.map((p) => p[0]))) + 3 - low[0], long = Math.ceil(max(...edge.map((p) => p[1]))) + 3 - low[1], grid = new Array(wide * long).fill(null);
  for (let j = 0; j < long; j++) for (let i = 0; i < wide; i++) {
    const x = low[0] + i, y = low[1] + j, q = [x, y];
    if (!inside(q, edge)) continue;
    const d = rim ? apart(q, rim, false) : apart(q, edge), steep = hypot(ground(x + 1, y) - ground(x - 1, y), ground(x, y + 1) - ground(x, y - 1)) / 2, floorOf = paved(q), wall = built.some((l) => apart(q, l, false) < 2.2), h = ground(x, y), green = floorOf || wall ? 0 : max(0, bushes(x, y) - max(0, steep - 0.8) * 0.9), stone = wall ? 0 : max(0, min(1, (steep - 0.8) / 0.5)) * (green > 1.4 ? 0.4 : 1);
    // A bush stands out on a cliff. On a slope that people walk over, one looks like a green spike, so it stays low.
    let top = h + min(mix(0.5, 2.6, max(0, min(1, (steep - 0.7) / 0.5))), green * 0.8) * min(1, d / 6) + 0.12;
    // The outermost meters dive under the map's own ground, and nothing in between lets that ground through.
    const under = land(q);
    if (d > 2.5) top = max(top, under + 0.12);
    top = mix(under - 1.4, top, min(1, d / 2.5));
    grid[j * wide + i] = { p: [x, y, top], stone, green, floorOf, wall: wall && steep > 0.6 };
  }
  const plain = shape(), cover = new Map(), cell = ([x, y]) => `${floor(x)},${floor(y)}`;
  const at3 = ([x, y, h]) => [x - at[0], h - base, -(y - at[1])], put = (mat, three, smooth) => { cover.set(cell(three[0].p), mat); g.tri(mat, ...three.map((q) => at3(q.p))); if (smooth) { if (!normals.has(mat)) normals.set(mat, []); normals.get(mat).push(...three.flatMap((q) => q.n)); } };
  for (let j = 0; j < long; j++) for (let i = 0; i < wide; i++) {
    const q = grid[j * wide + i];
    if (!q) continue;
    const near = (a, b) => grid[(j + b) * wide + i + a] ?? q;
    q.n = unit(cross(sub(at3(near(1, 0).p), at3(near(-1, 0).p)), sub(at3(near(0, 1).p), at3(near(0, -1).p))));
  }
  // Upright joints depend on where a spot is and hardly on its height. Broken rock changes in every direction.
  const joint = ([x, y, h]) => noise(x * 0.55, y * 0.55, h * 0.03), broken = ([x, y, h]) => noise(x * 0.28, y * 0.28, h * 0.22) * 0.6 + noise(x * 0.8, y * 0.8, h * 0.6) * 0.4;
  const weathered = (q) => { const [x, y, h] = q.p, l = hypot(q.n[0], q.n[2]) || 1, out = q.stone * rough * (mix(broken(q.p), joint(q.p), columns) - 0.5) * 1.6; return [x + (q.n[0] / l) * out, y - (q.n[2] / l) * out, h]; };
  const between = (a, b) => ({ p: a.p.map((v, k) => (v + b.p[k]) / 2), n: unit(a.n.map((v, k) => v + b.n[k])), stone: (a.stone + b.stone) / 2, green: (a.green + b.green) / 2, floorOf: a.floorOf && b.floorOf, wall: a.wall || b.wall }), far = (a, b) => hypot(...sub(a.p, b.p));
  const paint = (t) => {
    const stony = (t[0].stone + t[1].stone + t[2].stone) / 3, sides = [0, 1, 2].map((k) => far(t[k], t[(k + 1) % 3])), k = sides.indexOf(max(...sides));
    // On a cliff, a meter of ground is several meters of rock. Long sides are halved, so ledges show there too.
    if (stony > 0.2 && sides[k] > 2.3) { const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], m = between(a, b); paint([a, m, c]); paint([m, b, c]); return; }
    const mid = [0, 1, 2].map((j) => (t[0].p[j] + t[1].p[j] + t[2].p[j]) / 3), [x, y, h] = mid, green = (t[0].green + t[1].green + t[2].green) / 3, patchy = noise(x * 0.11, y * 0.11, h * 0.08), three = t.map((q) => ({ p: weathered(q), n: q.n })), floorOf = t.find((q) => q.floorOf)?.floorOf;
    if (t.some((q) => q.wall)) put(`ashlar ${masonry}`, three);
    else if (stony > 0.45 + 0.3 * (patchy - 0.5)) put(`cliff ${rock[max(0, min(rock.length - 1, floor((mix(noise(x * 0.1, y * 0.1, h * 0.12), noise(x * 0.5, y * 0.5, h * 0.02), columns * 0.6) * 0.6 + noise(x * 0.03, y * 0.03, h * 0.05) * 0.4 - 0.2) * 1.7 * rock.length)))]}`, three);
    else if (floorOf) put(floorOf, three, true);
    else if (green > 0.9 + 1.2 * patchy) put(`grass ${scrub[round(noise(x * 0.16, y * 0.16, 9) * (scrub.length - 1))]}`, three, true);
    else put(`grass ${grass[round(noise(x * 0.07, y * 0.07, 3) * (grass.length - 1))]}`, three, true);
  };
  for (let j = 0; j + 1 < long; j++) for (let i = 0; i + 1 < wide; i++) {
    const [a, b, c, d] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => grid[(j + v) * wide + i + u]), turn = a && b && c && d && abs(a.p[2] - c.p[2]) > abs(b.p[2] - d.p[2]);
    // Cut along the shorter diagonal, so a ledge isn't sawn into teeth.
    for (const t of turn ? [[a, b, d], [b, c, d]] : [[a, b, c], [a, c, d]]) if (t.every(Boolean)) { paint(t); plain.tri(`cliff ${rock[0]}`, ...t.map((q) => at3(q.p))); }
  }
  // `plain` is the same ground in one color, and `coverAt` names what lies on a spot, for a light version without gaps between its colors.
  return { g, normals, at3, plain, coverAt: (q) => cover.get(cell(q)) };
}
