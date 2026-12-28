// The real ground of Gdańsk where the world's heights were wrong by 2 m or more: the wooded hills in the west, the woods on the dunes, the mound of the Westerplatte Monument, the forts on Góra Gradowa and Biskupia Górka, Pachołek hill in Oliwa and the mound at Szadółki.
// The world's heights count treetops as ground, so the forests stood 10 to 30 m too high and their valleys were filled in, and they even out small mounds, so the monument stood on flat ground instead of 14 m up.
// Run with: node site/scripts/art/gdansk-ground.mjs. It changes `hills` in scene.json, moves the raised roads that stand on changed ground by as much as the ground under their two ends, and stands the landmarks there on the new ground, such as the Westerplatte Monument on its mound. It does nothing when the ground is already right.
// The Main Town and the fortress at Wisłoujście, where the models were drawn against the map's ground, keep their ground. Heights are the survey office's (GUGiK) open laser-measured ground (NMT), read every 10 m, and every 2 m at the four small hills.
import { readFileSync, writeFileSync } from "node:fs";
import { readHeights as readPicture } from "../../../packages/opencities/src/builder/australia.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { placeModel } from "../../../packages/opencities/src/builder/models.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";
import { polandGrid, toGrid } from "../../../packages/opencities/src/builder/poland.mjs";

const { max, min, round, floor, ceil, hypot, abs, sqrt, cos, PI } = Math, folder = new URL("../../../places/pl/gdansk/", import.meta.url).pathname, file = `${folder}scene.json`, scene = JSON.parse(readFileSync(file, "utf8"));
const CENTER = JSON.parse(readFileSync(`${folder}place.json`, "utf8")).center, KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180), { half, across, low } = scene.hills, cell = (2 * half) / (across - 1), N = 8, small = cell / N;
const spotOf = ([lat, lon]) => [(lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY], box = (s, w, n, e) => [...spotOf([s, w]), ...spotOf([n, e])];
/** Ground that differs from the survey by less than FROM meters stays, and by FULL or more becomes the survey's. Between changed and kept ground lie BLEND meters. */
const FROM = 2, FULL = 4, BLEND = 130, ROUGH = 0.45;
/** The Main Town with the shipyard's museum and the Museum of the Second World War, and the fortress at Wisłoujście, whose model brings its own ramparts: [west, south, east, north] in meters from the map's center. */
const KEPT = [box(54.3455, 18.6435, 54.364, 18.664), box(54.3932, 18.6765, 54.3968, 18.6835)];
/** The small hills that get ground every 4 m: Westerplatte's mound, Góra Gradowa, Biskupia Górka and Pachołek. */
const HILLS = [box(54.4055, 18.6652, 54.4078, 18.6692), box(54.355, 18.6335, 54.3605, 18.644), box(54.342, 18.632, 54.347, 18.641), box(54.4125, 18.55, 54.4155, 18.556)];
const outside = ([w, s, e, n], [x, y]) => hypot(max(w - x, 0, x - e), max(s - y, 0, y - n)), ease = (t) => { const v = max(0, min(1, t)); return v * v * (3 - 2 * v); };

const coarse = await polandGrid([CENTER[0] - half / KY, CENTER[1] - half / KX, CENTER[0] + half / KY, CENTER[1] + half / KX], console.log);
/** The survey's ground every 2 m, in squares of 500 m of Poland's own grid. */
const TERRAIN = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF", SIDE = 500, sheets = new Map();
for (const [w, s, e, n] of HILLS) {
  const corners = [[w, s], [e, s], [w, n], [e, n]].map(([x, y]) => toGrid([CENTER[1] + x / KX, CENTER[0] + y / KY])), [x0, y0, x1, y1] = [min, min, max, max].map((f, k) => f(...corners.map((c) => c[k % 2])) + (k < 2 ? -20 : 20));
  for (let x = floor(x0 / SIDE) * SIDE; x < x1; x += SIDE) for (let y = floor(y0 / SIDE) * SIDE; y < y1; y += SIDE) if (!sheets.has(`${x},${y}`)) sheets.set(`${x},${y}`, readPicture(await getBytes(`${TERRAIN}?SERVICE=WCS&REQUEST=GetCoverage&VERSION=2.0.1&COVERAGEID=DTM_PL-KRON86-NH_TIFF&FORMAT=image/tiff&SUBSET=x(${x},${x + SIDE})&SUBSET=y(${y},${y + SIDE})&SCALESIZE=x(${SIDE / 2}),y(${SIDE / 2})`, { timeout: 20_000, tries: 12 })));
}
/** The survey's height at a spot of the map, from the closer heights where they were read. */
function survey([x, y]) {
  const lat = CENTER[0] + y / KY, lon = CENTER[1] + x / KX, [e, n] = toGrid([lon, lat]), sheet = sheets.get(`${floor(e / SIDE) * SIDE},${floor(n / SIDE) * SIDE}`);
  if (sheet) { const v = sheet.up[min(249, floor((SIDE - (n % SIDE)) / 2)) * 250 + min(249, floor((e % SIDE) / 2))]; if (v) return v; }
  return coarse(lat, lon);
}
/** The same, evened out over `wide` meters each way, as the map's own corners are. */
function truth([x, y], wide, step = wide / 2) {
  let sum = 0, count = 0;
  for (let i = -wide; i <= wide; i += step) for (let j = -wide; j <= wide; j += step) { const v = survey([x + i, y + j]); if (v !== undefined) { sum += v; count++; } }
  return count ? sum / count : null;
}

let sum = 0, most = 0, moved = 0;
const up = scene.hills.steps.map((s) => (sum += s)), was = up.slice(), spot = (k) => [(k % across) * cell - half, half - floor(k / across) * cell], before = groundFrom(scene.hills);
// How wrong each corner is, from 0 to 1. Open water keeps its level, and so does ground the survey didn't measure.
const real = up.map((v, k) => (v === 0 ? null : truth(spot(k), 12))), wrong = real.map((t, k) => (t === null ? 0 : ease((abs(t - low - up[k] / 10) - FROM) / (FULL - FROM))));
// Each corner changes as much as the most wrong corner near it, less with distance, so the new ground meets the old without a step.
const reach = ceil(BLEND / cell), share = new Float32Array(up.length);
for (let k = 0; k < up.length; k++) {
  if (!wrong[k]) continue;
  const c = k % across, r = floor(k / across);
  for (let j = max(0, r - reach); j <= min(across - 1, r + reach); j++) for (let i = max(0, c - reach); i <= min(across - 1, c + reach); i++) { const q = j * across + i, w = wrong[k] * ease(1 - (hypot(i - c, j - r) * cell - cell) / BLEND); if (w > share[q]) share[q] = w; }
}
const inHill = (p) => HILLS.some((h) => outside(h, p) === 0), weight = (k) => (real[k] === null ? 0 : (inHill(spot(k)) ? 1 : share[k]) * ease(min(...KEPT.map((b) => outside(b, spot(k)))) / BLEND));
for (let k = 0; k < up.length; k++) {
  const w = weight(k);
  if (!w) continue;
  up[k] = round(up[k] + ((real[k] - low) * 10 - up[k]) * w);
  if (up[k] !== was[k]) moved++;
  most = max(most, abs(up[k] - was[k]) / 10);
}
if (scene.hills.fine || most < 0.3) console.log("The ground is already the survey's. Nothing changed.");
else {
  // In the small hills, squares where two flat triangles miss the real slope get heights 4 m apart.
  const kept = new Map(), at = (i, j) => { const key = j * (across * N) + i; let v = kept.get(key); if (v === undefined) kept.set(key, (v = truth([i * small - half, half - j * small], 2))); return v; }, chosen = [];
  for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) {
    const k = r * across + c, corners = [k, k + 1, k + across, k + across + 1];
    if (!corners.every((q) => inHill(spot(q)))) continue;
    let miss = 0;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, [a, b, d, e] = corners.map((q) => up[q] / 10), f = u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); miss += (at(c * N + i, r * N + j) - low - f) ** 2; }
    if (sqrt(miss / (N + 1) ** 2) > ROUGH) chosen.push(k);
  }
  // A corner of a finer square is exactly the survey's there, so squares that share it agree.
  for (const k of chosen) for (const q of [k, k + 1, k + across, k + across + 1]) up[q] = round((at((q % across) * N, floor(q / across) * N) - low) * 10);
  let last = 0, square = 0;
  const squares = [], steps = [];
  for (const k of chosen) { squares.push(k - square); square = k; const c = k % across, r = floor(k / across); for (let q = 0; q < N * N; q++) { const v = q ? round((at(c * N + (q % N), r * N + floor(q / N)) - low) * 10) : up[k]; steps.push(v - last); last = v; } }
  last = 0;
  scene.hills = { ...scene.hills, steps: up.map((v) => { const s = v - last; last = v; return s; }), fine: { across: N, squares, steps } };

  // A raised road keeps its height above the ground at its two ends, and its supports move with it.
  const after = groundFrom(scene.hills), change = (x, y) => round((after([x, y]) - before([x, y])) * 20) / 10, lines = [];
  let roads = 0;
  for (const deck of scene.decks) {
    const count = (deck.length - 1) / 3, a = change(deck[1], deck[2]), b = change(deck[deck.length - 3], deck[deck.length - 2]), along = [0];
    for (let i = 1; i < count; i++) along.push(along[i - 1] + hypot(deck[1 + i * 3] - deck[i * 3 - 2], deck[2 + i * 3] - deck[i * 3 - 1]));
    const by = (i) => a + ((b - a) * along[i]) / (along[count - 1] || 1);
    lines.push({ deck, by, count });
    if (abs(a) < 0.2 && abs(b) < 0.2) continue;
    roads++;
    for (let i = 0; i < count; i++) deck[3 + i * 3] = round((deck[3 + i * 3] + by(i)) * 10) / 10;
  }
  for (const post of scene.posts ?? []) {
    let best = Infinity, shift = 0;
    for (const { deck, by, count } of lines) for (let i = 0; i + 1 < count; i++) {
      const [ax, ay, , bx, by2] = deck.slice(1 + i * 3, 6 + i * 3), t = max(0, min(1, ((post[0] - ax) * (bx - ax) + (post[1] - ay) * (by2 - ay)) / ((bx - ax) ** 2 + (by2 - ay) ** 2 || 1))), d = hypot(post[0] - ax - (bx - ax) * t, post[1] - ay - (by2 - ay) * t);
      if (d < best) { best = d; shift = by(i) + (by(i + 1) - by(i)) * t; }
    }
    if (best < 8 && abs(shift) >= 0.2) post[2] = round((post[2] + shift) * 10) / 10;
  }
  // Each landmark on changed ground stands on the new one, such as the monument on the top of its mound, which is now there.
  scene.models = scene.models.map((m) => {
    const own = JSON.parse(readFileSync(`${folder}models/${m.name}.json`, "utf8")), [x, y] = spotOf(own.at);
    return abs(change(x * 2, y * 2)) < 0.1 ? m : placeModel(own, CENTER, after);
  });
  writeFileSync(file, JSON.stringify(scene));
  console.log(`Moved ${moved} of ${up.length} corners of the ground, by up to ${most.toFixed(1)} m, and ${roads} raised roads. ${squares.length} squares have finer ground.`);
}
