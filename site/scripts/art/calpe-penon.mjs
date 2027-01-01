// The Peñón de Ifach in Calpe: its real shape down to the sea, the paved trail up its north side, the tunnel through the rock, and the path over the top.
// The map has a ground height every 10 m. Beside walls of 200 m that left the foot of the south side standing in the air past the shore, where the map leaves the ground out, so people looked into a hollow rock.
// Here the rock gets a height every 2 m from the national laser scan, and it meets the sea at the shore.
// Run with: node site/scripts/art/calpe-penon.mjs, after `npm run new`. It can run again at any time. It changes `hills` and `models` in scene.json, `green`, trees.bin, and `tunnels` in place.json.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inside, simplify } from "../../../packages/opencities/src/builder/geo.mjs";
import { outlinesOf } from "../../../packages/opencities/src/builder/landcover.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { getJson } from "../../../packages/opencities/src/builder/net.mjs";
import { SPAIN, spainGround } from "../../../packages/opencities/src/builder/spain.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { noise } from "./crags.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { PI, abs, cos, sin, floor, hypot, max, min, round, sign } = Math;
const folder = new URL("../../../places/es/calpe/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const scene = read("scene.json"), place = read("place.json"), CENTER = place.center, KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180);
const flat = ([lat, lon]) => [(lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY], globe = ([x, y]) => [CENTER[0] + y / KY, CENTER[1] + x / KX], off = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
const { half, across } = scene.hills, low = scene.hills.low ?? 0, cell = (2 * half) / (across - 1), N = 5, small = cell / N;

/** The rock and its north slope, in meters east and north of the map's center. The harbor and the houses below keep their ground. */
const AREA = [[1335, -300], [1475, -300], [1560, -360], [1760, -440], [2000, -600], [2300, -800], [2300, -1180], [1700, -1180], [1300, -1000], [1130, -800], [1130, -640], [1240, -540], [1330, -420]];
const survey = await spainGround([CENTER[0] - half / KY, CENTER[1] - half / KX, CENTER[0] + half / KY, CENTER[1] + half / KX], console.log), scan = (x, y) => max(0, survey(...globe([x, y])) ?? 0);
const shore = scene.land.map((r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 2, r[i * 2 + 1] / 2])).find((r) => inside([1431, -672], r));

// ---------------------------------------------------------------- the lines of the trail, from OpenStreetMap
/** The paved trail starts beside the visitor center. Its last steps end at the mouth of the tunnel. */
const WAYS = { paved: [26330270, 26330273, 862108208], links: [862108209, 862108204, 26330269], bore: [26330275], rocky: [26330276], top: [34887788] };
const mapped = async (id) => { const { elements } = await getJson(`https://api.openstreetmap.org/api/0.6/way/${id}/full.json`), at = new Map(elements.filter((e) => e.type === "node").map((e) => [e.id, flat([e.lat, e.lon])])); return elements.find((e) => e.type === "way").nodes.map((n) => at.get(n)); };
const got = {};
for (const [k, ids] of Object.entries(WAYS)) { got[k] = []; for (const id of ids) got[k].push(await mapped(id)); }
/** Joins lines end to end, turning each one the right way around. */
const joined = (lines) => lines.reduce((a, b) => (!a.length ? b : off(a.at(-1), b[0]) <= off(a.at(-1), b.at(-1)) ? [...a, ...b.slice(1)] : [...a, ...b.toReversed().slice(1)]), []);
const every = (line, step) => { const out = [line[0]]; let left = step; for (let i = 0; i + 1 < line.length; i++) { const l = off(line[i], line[i + 1]); let t = left; for (; t <= l; t += step) out.push(line[i].map((v, k) => mix(v, line[i + 1][k], t / l))); left = t - l; } if (off(out.at(-1), line.at(-1)) > 0.3) out.push(line.at(-1)); return out; };
const smooth = (list, n) => list.map((_, i) => { let s = 0, w = 0; for (let k = -n; k <= n; k++) if (list[i + k] !== undefined) { const f = n + 1 - abs(k); s += list[i + k] * f; w += f; } return s / w; });
/** The map's line can run a few meters beside the real ledge, down a wall. This finds the nearby line that a person could walk: the one that climbs gently. */
function walkable(line, reach) {
  const p = every(line, 2), side = p.map((_, i) => { const a = p[max(0, i - 2)], b = p[min(p.length - 1, i + 2)], l = off(a, b) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), M = reach * 2 + 1;
  const spot = (i, k) => p[i].map((v, j) => v + side[i][j] * (k - reach)), up = p.map((_, i) => Array.from({ length: M }, (_, k) => scan(...spot(i, k)))), cost = [up[0].map((_, k) => (k - reach) ** 2 * 5)], from = [];
  for (let i = 1; i < p.length; i++) { cost.push([]); from.push([]); for (let k = 0; k < M; k++) { let least = Infinity, best = 0; for (let j = max(0, k - 1); j <= min(M - 1, k + 1); j++) { const climb = abs(up[i][k] - up[i - 1][j]) / 2, c = cost[i - 1][j] + max(0, climb - 0.2) ** 2 * 12 + (k - j) ** 2 * 0.25; if (c < least) { least = c; best = j; } } cost[i].push(least + (k - reach) ** 2 * 0.012); from[i - 1].push(best); } }
  let k = cost.at(-1).map((c, j) => c + (j - reach) ** 2 * 5).reduce((b, c, j, all) => (c < all[b] ? j : b), 0);
  const out = []; for (let i = p.length - 1; i >= 0; i--) { out.unshift(spot(i, k)); if (i) k = from[i - 1][k]; }
  const xs = smooth(out.map((q) => q[0]), 2), ys = smooth(out.map((q) => q[1]), 2);
  return xs.map((x, i) => [x, ys[i]]);
}
const SOUTH = got.bore[0][0], NORTH = got.bore[0].at(-1), axis = [(SOUTH[0] - NORTH[0]) / off(NORTH, SOUTH), (SOUTH[1] - NORTH[1]) / off(NORTH, SOUTH)], LONG = off(NORTH, SOUTH), beside = [axis[1], -axis[0]];
const on = (v, u = 0) => [NORTH[0] + axis[0] * v + beside[0] * u, NORTH[1] + axis[1] * v + beside[1] * u];
const profile = (line, n) => smooth(line.map((q) => scan(...q)), n);
const paths = [];
const add = (kind, line, reach, wide, n) => { const p = walkable(line, reach); paths.push({ kind, wide, p, up: profile(p, n) }); return paths.at(-1); };
const trail = add("paved", joined(got.paved), 2, 2, 4);
for (const l of got.links) add("paved", l, 1, 2, 3);
const ledge = add("rocky", got.rocky[0], 8, 1.1, 4), summit = add("rocky", got.top[0], 12, 1.1, 4);
// Both mouths are where their paths arrive.
const ease = (path, end, at, h) => { const n = path.p.length; for (let k = 0; k < min(8, n); k++) { const i = end ? n - 1 - k : k, t = 1 - k / 8; path.p[i] = path.p[i].map((v, j) => mix(v, at[j], t)); path.up[i] = mix(path.up[i], h, t); } };
const LOW = scan(...on(-5)) + 1, HIGH = ledge.up[0];
// The last meters are level or go up, never down into the hill.
for (let i = trail.up.length - 16; i < trail.up.length; i++) trail.up[i] = min(trail.up[i], LOW);
ease(trail, true, on(-1), LOW); ease(ledge, false, on(LONG + 1), HIGH);
for (const { kind, p, up } of paths) { let climb = 0; up.forEach((u, i) => { if (i) climb = max(climb, abs(u - up[i - 1]) / (off(p[i], p[i - 1]) || 1)); }); console.log(`${kind}: ${p.length * 2} m, from ${up[0].toFixed(0)} to ${up.at(-1).toFixed(0)} m, steepest ${(climb * 100).toFixed(0)}%`); }
console.log(`Tunnel: ${LONG.toFixed(0)} m, from ${LOW.toFixed(1)} up to ${HIGH.toFixed(1)} m`);

// ---------------------------------------------------------------- finer ground
const nearest = (p, list = paths) => { let best = { far: Infinity }; for (const path of list) for (let i = 0; i + 1 < path.p.length; i++) { const [a, b] = [path.p[i], path.p[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), far = hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]); if (far < best.far) best = { far, up: mix(path.up[i], path.up[i + 1], t), path }; } return best; };
const toShore = (p) => { let least = Infinity; for (let i = 0; i < shore.length; i++) { const a = shore[i], b = shore[(i + 1) % shore.length]; if (min(a[0], b[0]) > p[0] + 20 || max(a[0], b[0]) < p[0] - 20 || min(a[1], b[1]) > p[1] + 20 || max(a[1], b[1]) < p[1] - 20) continue; const dx = b[0] - a[0], dy = b[1] - a[1], t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); least = min(least, hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1])); } return least; };
/** How far inside the shore the ground must be down at the water, so none of it is cut off while it still stands high: the diagonal of a small square, and a point of the map's painted picture. */
const FOOT = small * 1.42 + 1.6;
/** Half the width of the open ground before each mouth. */
const MOUTH = 3.2;
/** How far into the hill the rock face starts, a little more than the diagonal of a small square, so nothing leans over the path outside. */
const DOOR = 2.9;
function height([x, y]) {
  const p = [x, y];
  const land = inside(p, shore) ? toShore(p) - FOOT : 0;
  if (land <= 0) return 0;
  // The wall leans back a little at the water. Straight up, its small squares would show as a row of teeth.
  let h = min(scan(x, y), land * 3.4 + max(0, land - 5) * 7);
  const { far, up } = nearest(p);
  if (far < 5) { const t = max(0, min(1, (far - 1.9) / 2.6)); h = mix(up, h, t); }
  // Beside its two mouths the tunnel needs open ground outside, and rock right behind.
  const v = (x - NORTH[0]) * axis[0] + (y - NORTH[1]) * axis[1], u = abs((x - NORTH[0]) * beside[0] + (y - NORTH[1]) * beside[1]);
  if (u < MOUTH + 1.5 && v > -4 && v < LONG + 4) { const bed = LOW + (HIGH - LOW) * max(0, min(1, v / LONG)); if (v > DOOR && v < LONG - DOOR) h = max(h, bed + 10); else if (u < MOUTH) h = v <= DOOR ? LOW : HIGH; }
  return max(0, h);
}
const kept = new Map(), at = (i, j) => { const key = j * (across * N) + i; let v = kept.get(key); if (v === undefined) kept.set(key, (v = round((height([i * small - half, half - j * small]) - low) * 10) / 10)); return v; };
/** The squares that already have finer ground, when this runs again. */
const squaresOf = ({ squares }) => { let k = 0; return squares.map((s) => (k += s)); };
let sum = 0;
const up = scene.hills.steps.map((s) => (sum += s) / 10), chosen = [];
// The other cliffs along this coast hung over the shore in the same way, so the squares around those spots get the finer ground too.
const was = groundOf(scene.hills), hanging = new Set();
for (const p of every([...shore, shore[0]], 2)) { const c = floor((p[0] + half) / cell), r = floor((half - p[1]) / cell); if (min(c, r) > 2 && max(c, r) < across - 4 && was(p[0], -p[1]) > 4) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) hanging.add((r + a) * across + c + b); }
for (const k of scene.hills.fine ? squaresOf(scene.hills.fine) : []) hanging.add(k);
for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) if (hanging.has(r * across + c) || inside([(c + 0.5) * cell - half, half - (r + 0.5) * cell], AREA)) {
  // Squares of open sea stay as they are.
  if ([0, 1, 2, 3, 4, 5].some((j) => [0, 1, 2, 3, 4, 5].some((i) => at(c * N + i, r * N + j) > 0)) || [0, 1, across, across + 1].some((k) => up[r * across + c + k] > 0)) chosen.push(r * across + c);
}
for (const k of chosen) for (const q of [k, k + 1, k + across, k + across + 1]) up[q] = at((q % across) * N, floor(q / across) * N);
const squares = [], steps = [];
let last = 0, before = 0;
for (const k of chosen) { squares.push(k - last); last = k; const c = k % across, r = floor(k / across); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = round(at(c * N + i, r * N + j) * 10); steps.push(v - before); before = v; } }
before = 0;
scene.hills = { ...scene.hills, steps: up.map((v) => { const n = round(v * 10), s = n - before; before = n; return s; }), fine: { across: N, squares, steps } };
// From space the bushes on the walls look like lawns, but the walls are bare limestone, so nothing green is painted where it is too steep for it.
const TILE = 4, steep = (x, y) => inside([x, y], AREA) && hypot(scan(x + 5, y) - scan(x - 5, y), scan(x, y + 5) - scan(x, y - 5)) / 10 > 1.15;
scene.green = scene.green.flatMap((r) => {
  const ring = Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 2, r[i * 2 + 1] / 2]), xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]), [x0, y1] = [min(...xs), max(...ys)], wide = floor((max(...xs) - x0) / TILE) + 1, high = floor((y1 - min(...ys)) / TILE) + 1;
  if (x0 > 2300 || max(...xs) < 1130 || y1 < -1180 || min(...ys) > -300) return [r];
  const spots = [];
  let bare = 0;
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) { const q = [x0 + (i + 0.5) * TILE, y1 - (j + 0.5) * TILE]; if (!inside(q, ring)) continue; if (steep(...q)) bare++; else spots.push(j * wide + i); }
  if (!bare) return [r];
  return outlinesOf(spots, wide, high, { least: 8, clearing: 4 }).map((o) => simplify([...o, o[0]], 0.7).slice(0, -1)).filter((o) => o.length > 2).map((o) => o.flatMap(([x, y]) => [round((x0 + (x + 0.5) * TILE) * 2), round((y1 - (y + 0.5) * TILE) * 2)]));
});
// The photo ends at the map's edge, so the country beyond it has none, as `npm run new` writes too.
if (place.photos && scene.beyond) scene.beyond.bare = true;
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
console.log(`${chosen.length} squares have a height every ${small} m`);

// ---------------------------------------------------------------- trees
// None stands in the middle of the trail, or beside a steep wall, where its shadow would run up the rock and far into the sky.
const around = (r) => Array.from({ length: 8 }, (_, i) => [r * cos((i * PI) / 4), r * sin((i * PI) / 4)]);
const trees = readFileSync(join(folder, "trees.bin")), tall = (x, y) => around(30).some(([a, b]) => height([x, y]) - height([x + a, y + b]) > 38) || [0, 6, 12].flatMap(around).some(([a, b]) => hypot(height([x + a + 2, y + b]) - height([x + a - 2, y + b]), height([x + a, y + b + 2]) - height([x + a, y + b - 2])) / 4 > 1.25), left = [];
for (let i = 0; i + 6 <= trees.length; i += 6) { const q = [trees.readInt16LE(i) / 2, trees.readInt16LE(i + 2) / 2]; if (!inside(q, AREA) || (nearest(q).far > 2 && !tall(...q))) left.push(trees.subarray(i, i + 6)); }
writeFileSync(join(folder, "trees.bin"), Buffer.concat(left));
console.log(`${trees.length / 6 - left.length} trees made way for the trail and the walls`);

// ---------------------------------------------------------------- what is drawn on it
const seen = groundOf(scene.hills), ground = ([x, y]) => seen(x, -y), pick = (list, x, y, z = 0) => list[min(list.length - 1, max(0, floor((noise(x, y, z) * 1.5 - 0.25) * list.length)))];
/** Draws in meters from the map's center, for a model that stands at `home`. */
function pen(home) {
  const g = shape(), base = ground(home), to = ([x, y, h]) => [x - home[0], h - base, -(y - home[1])];
  // With `lean`, a corner is lit as the map's own ground is there, so a patch of rock doesn't stand out from it.
  const normals = new Map(), tri = (m, a, b, c, eye, lean) => { const [p, q, r] = [a, b, c].map(to), e = to(eye), n = [(q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]), (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]), (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])]; const three = n.reduce((s, v, i) => s + v * (e[i] - p[i]), 0) < 0 ? [a, c, b] : [a, b, c]; g.tri(m, ...three.map(to)); if (lean) { if (!normals.has(m)) normals.set(m, []); normals.get(m).push(...three.flatMap(lean)); } };
  return { g, normals, tri, quad: (m, a, b, c, d, eye, lean) => { tri(m, a, b, c, eye, lean); tri(m, a, c, d, eye, lean); } };
}
// The town's own photos show pale flagstones, a rope between wooden posts on the open side, and orange rock around the tunnel: https://calpe.es/es/descubre-calpe/el-penyal-difac
const STONES = ["#b3a997", "#a59b88", "#bdb4a4", "#9b917e", "#ada28f"], WORN = ["#b39a77", "#a68c69", "#bfa786"], POST = "paint #9a7a4e", ROPE = "paint #c9b48c";
/** Lays a path on the ground. Up close it is made of single stones, and from far away it is one strip that stands a little higher, so the simple ground doesn't hide it. */
function lay({ g, quad }, { kind, wide, p }, far) {
  const step = far ? 3 : kind === "paved" ? 0.55 : 0.8, line = every(p, step), n = far ? 1 : kind === "paved" ? 4 : 2, w = far ? wide + 0.8 : wide;
  const side = line.map((_, i) => { const a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], l = off(a, b) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const spot = (i, k) => { const wobble = far ? 0 : (noise(i * 0.7, k * 5, 2) - 0.5) * (kind === "paved" ? 0.16 : 0.45), s = (k / n - 0.5) * w + wobble, q = line[i].map((v, j) => v + side[i][j] * s); return [...q, ground(q) + (far ? 0.9 : 0.07)]; };
  for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k < n; k++) { const a = spot(i, k); quad(`stone ${far ? (kind === "paved" ? STONES[0] : WORN[0]) : pick(kind === "paved" ? STONES : WORN, i * 0.9, k * 1.7, 5)}`, a, spot(i + 1, k), spot(i + 1, k + 1), spot(i, k + 1), [a[0], a[1], a[2] + 50]); }
}
/** A rope between wooden posts, on the side of the trail where the ground falls away. */
function rail({ tri, quad }, { wide, p }) {
  const line = every(p, 2.4), posts = line.map((q, i) => {
    const a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], l = off(a, b) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], beyond = (s, far) => ground([q[0] + n[0] * s * far, q[1] + n[1] * s * far]);
    const s = beyond(1, 4) < beyond(-1, 4) ? 1 : -1, at = [q[0] + n[0] * s * (wide / 2 + 0.2), q[1] + n[1] * s * (wide / 2 + 0.2)];
    // In a sharp bend a post could stand on the other leg of the trail. None is needed where the ground is level.
    return beyond(s, 4) > ground(q) - 0.5 || paths.some((o) => o.kind === "paved" && nearest(at, [o]).far < wide / 2 + 0.1) || off(q, NORTH) < 4 ? null : { at, s, foot: ground(at) };
  });
  const T = 0.07, SQUARE = [[-T, -T], [T, -T], [T, T], [-T, T]];
  posts.forEach((o, i) => {
    if (!o) return;
    const { at: [x, y], foot } = o, mid = [x, y, foot + 0.4], up = (k, h) => [x + SQUARE[k % 4][0], y + SQUARE[k % 4][1], foot + h], out = (k) => { const c = (SQUARE[k][0] + SQUARE[(k + 1) % 4][0]) * 20, d = (SQUARE[k][1] + SQUARE[(k + 1) % 4][1]) * 20; return [x + c, y + d, mid[2]]; };
    for (let k = 0; k < 4; k++) quad(POST, up(k, -0.4), up(k + 1, -0.4), up(k + 1, 1), up(k, 1), out(k));
    quad(POST, up(0, 1), up(1, 1), up(2, 1), up(3, 1), [x, y, foot + 9]);
    const next = posts[i + 1];
    if (!next || next.s !== o.s) return;
    const spot = (t) => [mix(x, next.at[0], t), mix(y, next.at[1], t), mix(foot, next.foot, t) + 0.9 - 0.8 * t * (1 - t)], R = 0.025;
    for (let k = 0; k < 4; k++) { const a = spot(k / 4), b = spot((k + 1) / 4), lift = (q, h) => [q[0], q[1], q[2] + h]; for (const side of [-1, 1]) quad(ROPE, lift(a, -R), lift(b, -R), lift(b, R), lift(a, R), [a[0] - (b[1] - a[1]) * side * 9, a[1] + (b[0] - a[0]) * side * 9, a[2]]); }
  });
  console.log(`${posts.filter(Boolean).length} posts`);
}
const HALF = 1.2, HIGH_IN = 2.5, WIDE = 2.9, ARCH = 28;
/** The rough arch of the tunnel, as spots across and up, from one foot over the top to the other. */
const arch = (seed) => Array.from({ length: ARCH + 1 }, (_, i) => { const a = PI * (1 - i / ARCH), k = 1 + (i && i < ARCH ? (noise(i * 0.6, seed * 1.3, 4) - 0.5) * 0.22 : 0), c = cos(a), s = sin(a); return [sign(c) * abs(c) ** 0.65 * HALF * k, s ** 0.75 * HIGH_IN * k]; });
const bed = (v) => LOW + (HIGH - LOW) * max(0, min(1, v / LONG)), ROCK = ["#b3936d", "#a88761", "#bd9f7a", "#9f7f5b"], FACE = ["#b48d63", "#a98259", "#bd9870"];
const shade = (hex, k) => `#${[1, 3, 5].map((i) => round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;
function bore({ tri, quad }) {
  const rim = WIDE / 2 + 0.25, top = 8.2, ends = [];
  for (const [seed, from, way] of [[0, 0, 1], [40, LONG, -1]]) {
    const foot = bed(from), eye = [...on(from - way * 40), foot + 3];
    /** Where the rock face stands at a height, going into the hill. */
    const face = (u, h) => { let v = 0; for (; v < 6 && ground(on(from + way * v, u)) < foot + h; v += 0.04); return [...on(from + way * (v - 0.12), u), foot + h, from + way * (v - 0.12)]; };
    const inner = arch(seed), frame = inner.map((_, i) => { const t = (i / ARCH) * (2 * top + 2 * rim); return t < top ? [-rim, t] : t < top + 2 * rim ? [t - top - rim, top] : [rim, 2 * top + 2 * rim - t]; });
    const lean = ([x, y]) => { const d = 2.5, e = ground([x + d, y]) - ground([x - d, y]), n = ground([x, y + d]) - ground([x, y - d]), l = hypot(e, n, 2 * d); return [-e / l, (2 * d) / l, n / l]; };
    // The sides run on over the map's own rock and end in a ragged line.
    frame.forEach((q, i) => { if (abs(q[0]) >= rim - 0.01) q[0] += sign(q[0]) * (0.2 + 1.3 * noise(i * 0.9, seed, 7)); });
    const RINGS = 9, net = inner.map((q, i) => Array.from({ length: RINGS + 1 }, (_, k) => { const t = k / RINGS, u = mix(q[0], frame[i][0], t), h = mix(q[1], frame[i][1], t), v = mix(1, (face(u, h)[3] - from) * way, min(1, t * 1.6)); return [...on(from + way * v, u), foot + h, from + way * v]; }));
    for (let i = 0; i < ARCH; i++) for (let k = 0; k < RINGS; k++) { const a = net[i][k]; quad(`cliff ${pick(FACE, a[0] * 0.6, a[1] * 0.6, a[2] * 0.5)}`, a, net[i][k + 1], net[i + 1][k + 1], net[i + 1][k], eye, lean); }
    ends.push(net.map((r) => r[0][3]));
  }
  const n = 44, rings = Array.from({ length: n + 1 }, (_, k) => arch(k === n ? 40 : k * 0.9).map(([u, h], i) => { const v = mix(ends[0][i], ends[1][i], k / n), b = k === 0 ? bed(0) : k === n ? bed(LONG) : bed(v); return [...on(v, u), b + h]; }));
  for (let k = 0; k < n; k++) { const v = ((k + 0.5) / n) * LONG, deep = min(1, min(v, LONG - v) / 14), axisAt = [...on(v), bed(v) + 1.2]; for (let i = 0; i < ARCH; i++) { const a = rings[k][i]; quad(`cliff ${shade(pick(ROCK, a[0] * 0.8, a[1] * 0.8, a[2] * 0.8), mix(0.86, 0.5, deep))}`, a, rings[k + 1][i], rings[k + 1][i + 1], rings[k][i + 1], axisAt); } }
  for (let v = -1.5; v < LONG + 1.5; v += 0.75) { const e = min(LONG + 1.5, v + 0.75), deep = max(0, min(1, min(v, LONG - v) / 14)); for (let j = 0; j < 4; j++) { const [l, r] = [j, j + 1].map((t) => (t / 4 - 0.5) * 2 * rim), a = [...on(v, l), bed(v) + 0.03]; quad(`stone ${shade(pick(WORN, v, j * 1.4, 8), mix(0.92, 0.55, deep))}`, a, [...on(e, l), bed(e) + 0.03], [...on(e, r), bed(e) + 0.03], [...on(v, r), bed(v) + 0.03], [a[0], a[1], a[2] + 5]); } }
}

place.tunnels = [{ from: [...globe(NORTH).map((v) => +v.toFixed(7)), +LOW.toFixed(2)], to: [...globe(SOUTH).map((v) => +v.toFixed(7)), +HIGH.toFixed(2)], levels: [0], width: WIDE, approach: 1, bare: true }];
writeFileSync(join(folder, "place.json"), `${JSON.stringify(place, null, 2)}\n`);
const MODELS = [
  { id: "penon-trail", building: "w26330273", home: [1480, -490], own: paths.filter((q) => q.kind === "paved"), extra: bore },
  { id: "penon-path", building: "w34887788", home: [1700, -780], own: [ledge, summit] },
];
const dir = mkdtempSync(join(tmpdir(), "penon-"));
try {
  for (const { id, building, home, own, extra } of MODELS) {
    const near = pen(home), far = pen(home), files = [join(dir, `${id}.glb`), join(dir, `${id}-far.glb`)];
    for (const q of own) { lay(near, q); lay(far, q, true); if (q === trail) rail(near, q); }
    if (extra) { extra(near); extra(far); }
    [near, far].forEach((d, i) => writeFileSync(files[i], glb({ sets: d.g.sets, normals: d.normals })));
    await addLandmark(folder, files[0], {
      id, name: "Ruta Penyal d'Ifac", building, partly: true, open: true, hollow: true, at: globe(home), plain: files[1], by: "journeysbyjoke", source: SPAIN.url, license: "CC-BY-4.0", credit: SPAIN.name,
      notes: "Drawn in code by site/scripts/art/calpe-penon.mjs. The lines of the trail, the tunnel and the path are OpenStreetMap's, moved by a few meters where the laser scan shows the ledge beside them, and their heights are the scan's. The stones, the posts with their rope and the orange rock follow photos on the town's own site, https://calpe.es/es/descubre-calpe/el-penyal-difac. The widths and the shape of the tunnel's arch are estimated.",
    }, console.log);
  }
} finally { rmSync(dir, { recursive: true }); }
