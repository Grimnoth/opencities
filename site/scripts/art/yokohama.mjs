// Yokohama's five landmarks and its baseball stadium. The Landmark Tower and the two Red Brick Warehouses come from PLATEAU, the government's open 3D city model, with typical windows added.
// Cosmo Clock 21, the Marine Tower, the pagoda of Sankeien and Yokohama Stadium are original, simple shapes, drawn from published sizes.
//   node site/scripts/art/yokohama.mjs [name ...]
// Run it again after "npm run new". A second run changes nothing. DRAW_ONLY=folder saves the .glb files there and leaves the map alone.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, cross, dot, glb, mix, plus, rect, round, shape, sub, unit } from "./tools.mjs";

const { PI, abs, ceil, cos, floor, max, min, sin } = Math;
const FOLDER = "places/jp/yokohama", BY = "gonzalolebron", CHECKED = "2026-12-29", CACHE = ".cache", METERS = 111320;
const PLATEAU = "https://www.mlit.go.jp/plateau/", TILES = "https://assets.cms.plateau.reearth.io/assets/04/96d45a-a30b-4c9f-88c0-c1323b5a0f86/14100_yokohama-shi_city_2024_citygml_2_op/udx/bldg/";

// ---- Buildings from PLATEAU ----

/** One building's walls and roofs, as [kind, corners] with corners as [lat, lon, height above the sea]. */
async function surfacesOf(id, tile) {
  const file = join(CACHE, `plateau-shape-${id}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const read = new TextDecoder(), answer = await fetch(`${TILES}${tile}_bldg_6697_op.gml`);
  if (!answer.ok) throw new Error(`PLATEAU answered ${answer.status} for tile ${tile}.`);
  let rest = "";
  for await (const piece of answer.body) {
    rest += read.decode(piece, { stream: true });
    for (let end; (end = rest.indexOf("</bldg:Building>")) >= 0; rest = rest.slice(end + 16)) {
      const text = rest.slice(max(0, rest.indexOf("<bldg:Building ")), end);
      if (!text.slice(0, 120).includes(id)) continue;
      const out = [...text.matchAll(/<bldg:(Wall|Roof|OuterCeiling)Surface[ >]([\s\S]*?)<\/bldg:\1Surface>/g)].flatMap(([, kind, body]) => [...body.matchAll(/<gml:posList[^>]*>([^<]+)</g)].map(([, list]) => { const n = list.trim().split(/\s+/).map(Number), r = []; for (let i = 0; i + 5 < n.length; i += 3) r.push(n.slice(i, i + 3)); return [kind, r]; }));
      mkdirSync(CACHE, { recursive: true });
      writeFileSync(file, JSON.stringify(out));
      return out;
    }
  }
  throw new Error(`PLATEAU has no building ${id} there any more.`);
}

/** The stretches of an upright or leaning face at one height, along its own level direction. */
const cuts = (flat, y) => { const x = []; flat.forEach(([u, v], i) => { const [a, b] = flat[(i + 1) % flat.length]; if (v > y !== b > y) x.push(u + ((y - v) / (b - v)) * (a - u)); }); x.sort((a, b) => a - b); return Array.from({ length: x.length >> 1 }, (_, i) => [x[i * 2], x[i * 2 + 1]]); };

/** The part of a flat shape above a height (side 1) or below it (side -1). */
const part = (ring, y, side) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], a = (p[1] - y) * side, b = (q[1] - y) * side, t = a / (a - b); return [...(a >= 0 ? [p] : []), ...(a > 0 !== b > 0 && a !== 0 && b !== 0 ? [[mix(p[0], q[0], t), y, mix(p[2], q[2], t)]] : [])]; });

/** A building with its highest corner at `top`. What lies below the street stays in the ground. `floor`, `sill` and `tall` place the windows in meters. `crown` is [height, material] for walls that are lit after dark from that height up. With a `pitch` they are single windows `wide` meters across, and without one they are long strips. `late` is the material of about a third of the strips, which stay lit after dark. */
async function fromPlateau({ id, tile, top, wall, roof, crown, windows: { floor: step, sill, tall, pitch, wide, color, late } }) {
  const all = await surfacesOf(id, tile), points = all.flatMap(([, r]) => r), at = [0, 1].map((j) => (min(...points.map((p) => p[j])) + max(...points.map((p) => p[j]))) / 2), high = max(...points.map((p) => p[2])), kx = METERS * cos((at[0] * PI) / 180), s = shape(), faces = [];
  const to = ([lat, lon, h]) => [(lon - at[1]) * kx, h - high + top, -(lat - at[0]) * METERS];
  for (const [kind, ring] of all) {
    const r = ring.map(to), n = unit(r.reduce((t, p, i) => plus(t, cross(p, r[(i + 1) % r.length])), [0, 0, 0]));
    if (!Number.isFinite(n[0]) || max(...r.map((p) => p[1])) < 0.2) continue;
    const upright = abs(n[1]) < 0.75, u = upright ? unit([n[2], 0, -n[0]]) : unit(cross(n, [0, 0, 1])), v = cross(n, u), flat = r.map((p) => new Vector2(dot(p, u), dot(p, v)));
    for (const [a, b, c] of ShapeUtils.triangulateShape(flat, [])) { const t = [r[a], r[b], r[c]]; if (dot(cross(sub(t[1], t[0]), sub(t[2], t[0])), n) < 0) t.reverse(); if (kind === "Roof" || !upright) s.tri(roof, ...t); else if (!crown) s.tri(wall, ...t); else for (const [m, side] of [[wall, -1], [crown[1], 1]]) { const p = part(t, crown[0], side); for (let i = 1; i + 1 < p.length; i++) s.tri(m, p[0], p[i], p[i + 1]); } }
    if (!upright || kind !== "Wall") continue;
    const same = faces.find((f) => dot(f.n, n) > 0.999 && r.every((p) => abs(dot(sub(p, f.from), f.n)) < 0.04));
    if (same) same.rings.push(r); else faces.push({ n, u, from: r[0], rings: [r] });
  }
  // PLATEAU cuts some walls into triangles, so windows are placed on a whole wall at once.
  for (const { n, u, from, rings } of faces) {
    // A spot on the face at a height, a little in front of it.
    const on = (x, y) => { const p = [u[0] * x, y, u[2] * x], k = (dot(from, n) - dot(p, n) + 0.07) / (n[0] ** 2 + n[2] ** 2); return [p[0] + n[0] * k, y, p[2] + n[2] * k]; };
    const flat = rings.map((r) => r.map((p) => [dot(p, u), p[1]])), heights = flat.flat().map((p) => p[1]), low = max(0, min(...heights)), up = max(...heights);
    const pane = (a, b, y) => s.quad(late && abs(sin(a * 12.9 + y * 78.2) * 43758.5) % 1 < 0.35 ? late : color, on(a, y), on(b, y), on(b, y + tall), on(a, y + tall));
    /** The stretches of the whole wall at one height. */
    const whole = (y) => flat.flatMap((f) => cuts(f, y)).sort((a, b) => a[0] - b[0]).reduce((list, [a, b]) => { const last = list.at(-1); if (last && a < last[1] + 0.05) last[1] = max(last[1], b); else list.push([a, b]); return list; }, []);
    for (let y = ceil((low + 0.3 - sill) / step) * step + sill; y + tall < up - 0.3; y += step) {
      // Where the wall is narrower at the top of the window, as under a gable, the window stays inside.
      const above = whole(y + tall);
      for (const [c, d] of whole(y)) for (const [e, f] of above) {
        const a = max(c, e), b = min(d, f);
        if (b - a < (wide ?? 0) + 1) continue;
        if (!pitch) { pane(a + 0.5, b - 0.5, y); continue; }
        const count = max(1, floor((b - a - 0.5) / pitch)), room = (b - a) / count;
        for (let i = 0; i < count; i++) { const mid = a + room * (i + 0.5); pane(mid - wide / 2, mid + wide / 2, y); }
      }
    }
  }
  return { s, at };
}

// ---- Shapes of our own ----

const WHEEL = [35.455365, 139.636756], TOWER = [35.443934, 139.650899], PAGODA = [35.416363, 139.659245], STADIUM = [35.443366, 139.640014];

/** A wheel of 100 m with its top 112.5 m above the street. It turns 7 degrees from north, as the government's aerial photo shows. */
function wheel() {
  const s = shape(), HUB = 62.5, WHITE = "paint #e4e6e6", STEEL = "metal #c3c8ca", LIGHT = "neon #bfe6f2", N = 60, spot = (r, a, x) => [x, HUB + r * sin(a), r * cos(a)], turn = (i) => (i / N) * 2 * PI;
  for (let i = 0; i < N; i++) {
    const [a, b] = [turn(i), turn(i + 1)];
    for (const x of [-2.4, 2.4]) {
      s.bar(LIGHT, spot(46.6, a, x), spot(46.6, b, x), 0.8); s.bar(LIGHT, spot(42.8, a, x), spot(42.8, b, x), 0.55);
      s.bar(WHITE, spot(42.8, a, x), spot(46.6, b, x), 0.28); s.bar(i % 3 ? STEEL : LIGHT, spot(2.6, a, x * 1.3), spot(42.8, a, x), i % 3 ? 0.2 : 0.3);
    }
    s.bar(WHITE, spot(46.6, a, -2.4), spot(46.6, a, 2.4), 0.35);
    // A closed cabin hangs outside the rim. Its colors run from white to red around the wheel, as in open photos.
    const c = spot(48.3, a, 0), warm = (1 - sin(a)) / 2, color = `paint #${[mix(236, 200, warm), mix(226, 62, warm), mix(205, 48, warm)].map((v) => floor(v).toString(16).padStart(2, "0")).join("")}`;
    s.skin(color, [round(0.9, c[1] - 1.5, 8, c[0], c[2]), round(1.45, c[1] - 1, 8, c[0], c[2]), round(1.45, c[1] + 0.9, 8, c[0], c[2]), round(0.8, c[1] + 1.5, 8, c[0], c[2])], { base: true });
  }
  // The hub, with a plain dark panel where the clock is.
  s.bar(WHITE, [-7, HUB, 0], [7, HUB, 0], 4.4);
  for (const e of [-1, 1]) {
    s.bar("paint #3c4247", [e * 7, HUB - 3, 0], [e * 7.5, HUB - 3, 0], 13, 6);
    for (const f of [-1, 1]) { s.bar(WHITE, [e * 5.6, HUB, f * 1.4], [e * 12, 0, f * 25], 1.9); s.bar(WHITE, [e * 7.8, 37, f * 11.4], [e * 7.8, 37, 0], 0.8); }
  }
  s.turn(-7);
  // The building below, with the map's outline.
  const low = [[-7.9, 12.5], [-9.2, -12], [-4.2, -17.9], [-4.7, -25.6], [0.9, -26], [1.2, -20.2], [7, -15.6], [10.2, -9.8], [12.1, 10.9], [6.7, 22], [6.8, 27.1], [1.6, 27.2], [0, 22.9], [-4.7, 18.3]];
  s.skin("concrete #cfcbc2", [0, 11].map((y) => low.map(([x, north]) => [x, y, -north])));
  return { s, at: WHEEL };
}

/** The Marine Tower: a round building, a lattice of ten sides, two viewing floors and the old lighthouse on top, 106 m in all. PLATEAU gives the height of each roof. */
function marineTower() {
  const s = shape(), WHITE = "paint #dfe3e4", PALE = "paint #c9d0d4", GLASS = "glass #6f8793", SIDES = 10, ring = (r, y) => round(r, y, SIDES), tube = (m, r, y0, y1, n = 40) => s.skin(m, [round(r, y0, n), round(r, y1, n)]);
  tube(PALE, 19, 0, 10); tube(GLASS, 19.06, 1, 4.4); tube(GLASS, 19.06, 5.8, 9);
  tube(PALE, 16.4, 10, 15.6); tube(GLASS, 16.46, 11.2, 14.4);
  const levels = Array.from({ length: 13 }, (_, i) => mix(15.6, 82, i / 12)), wide = (y) => along([[15.6, 5.2], [50, 4.1], [82, 3.6]], y);
  for (let i = 0; i + 1 < levels.length; i++) {
    const a = ring(wide(levels[i]), levels[i]), b = ring(wide(levels[i + 1]), levels[i + 1]);
    for (let k = 0; k < SIDES; k++) { const n = (k + 1) % SIDES; s.bar(WHITE, a[k], b[k], 0.42); s.bar(WHITE, b[k], b[n], 0.32); s.bar(WHITE, a[k], b[n], 0.24); s.bar(WHITE, a[n], b[k], 0.24); }
  }
  s.skin(PALE, [round(1.9, 15.6, 16), round(1.9, 82, 16)]);
  s.skin(WHITE, [round(3.6, 80, 40), round(7.3, 83, 40), round(7.3, 93.9, 40)], { base: true });
  for (const y of [84.6, 89.2]) tube(GLASS, 7.36, y, y + 2.9);
  tube(WHITE, 4, 93.9, 101); tube(GLASS, 4.06, 97.6, 100);
  tube(WHITE, 1.5, 101, 103.6); s.bar(WHITE, [0, 103.6, 0], [0, 106, 0], 0.3);
  return { s, at: TOWER };
}

/** The pagoda from 1457: three tiled roofs with lifted corners and a bronze spire, about 24 m in all. The map gives the width of the lowest roof and the way it faces. */
function pagoda() {
  const s = shape(), TILE = "tile #5f6468", WOOD = "paint #6d4c38", DARK = "paint #4f382b", PALE = "paint #b9a58a", BRONZE = "metal #6f7f74";
  s.box("stone #aaa69b", 0, 0, 7.6, 7.6, 0, 0.8);
  /** A square of points whose corners reach a little higher than the middle of its sides. */
  const square = (w, y, lift = 0) => { const c = rect(0, 0, w, w, y); return c.flatMap((p, k) => { const q = c[(k + 1) % 4]; return Array.from({ length: 8 }, (_, i) => [mix(p[0], q[0], i / 8), y + lift * (abs(i / 8 - 0.5) * 2) ** 4, mix(p[2], q[2], i / 8)]); }); };
  const roof = (w, y, top, inner, lift = 0.55) => {
    const rings = Array.from({ length: 6 }, (_, i) => { const t = i / 5; return square(mix(w, inner, t), mix(y, top, t ** 1.35), lift * (1 - t) ** 2); });
    s.skin(TILE, rings);
    s.skin(DARK, [square(w * 0.55, y - 0.75), square(w - 0.15, y - 0.28, lift), rings[0]], { base: true });
  };
  for (const [w, y0, y1, eaves, top, inner] of [[4.9, 0.8, 4.4, 10.4, 6.5, 4.6], [4.1, 6.4, 8.9, 9.5, 10.9, 3.9], [3.5, 10.8, 13.1, 8.7, 16.8, 0.7]]) {
    s.box(WOOD, 0, 0, w, w, y0, y1 + 0.2);
    for (const e of [-1, 1]) for (const f of [-1, 1]) for (const x of [-0.5, -0.17, 0.17, 0.5]) { s.box(DARK, x * w, (e * w) / 2, 0.3, 0.3, y0, y1); s.box(DARK, (e * w) / 2, f * abs(x) * w, 0.3, 0.3, y0, y1); }
    // A pale door in each side, and a rail around the upper floors.
    for (const [x, z, a, b] of [[0, 1, w * 0.28, 0.08], [0, -1, w * 0.28, 0.08], [1, 0, 0.08, w * 0.28], [-1, 0, 0.08, w * 0.28]]) s.box(PALE, (x * w) / 2, (z * w) / 2, a, b, y0 + 0.3, y1 - 0.6);
    if (y0 > 1) { const c = rect(0, 0, w + 1.5, w + 1.5, y0 + 0.75); c.forEach((p, k) => s.bar(WOOD, p, c[(k + 1) % 4], 0.14)); s.box(WOOD, 0, 0, w + 1.6, w + 1.6, y0 - 0.05, y0 + 0.1); }
    roof(eaves, y1, top, inner);
  }
  s.box(BRONZE, 0, 0, 1, 1, 16.7, 17.3); s.bar(BRONZE, [0, 17.3, 0], [0, 24, 0], 0.16);
  for (let i = 0; i < 9; i++) s.skin(BRONZE, [round(0.5 - i * 0.022, 18 + i * 0.46, 14), round(0.5 - i * 0.022, 18.16 + i * 0.46, 14)], { base: true });
  s.turn(-37.6);
  return { s, at: PAGODA };
}

/** Iron galleries along one side of the second warehouse, and the low canopy on the other. The map gives where they stand. */
function galleries({ s, at }) {
  const IRON = "metal #4d5052", DECK = "wood #77695b", GLOW = "lamp #77695b", kx = METERS * cos((at[0] * PI) / 180), to = ([lat, lon]) => [(lon - at[1]) * kx, -(lat - at[0]) * METERS];
  for (const { from, end, deep, decks, top, posts } of [
    { from: [35.452601, 139.642199], end: [35.452886, 139.64361], deep: 4, decks: [3.55, 7.1], top: 10.9, posts: 34 },
    { from: [35.452497, 139.642914], end: [35.452652, 139.643678], deep: 3.1, decks: [], top: 3.7, posts: 14 },
  ]) {
    const a = to(from), b = to(end), n = unit([-(b[1] - a[1]), 0, b[0] - a[0]]), on = (t, side, y) => [mix(a[0], b[0], t) + (n[0] * side * deep) / 2, y, mix(a[1], b[1], t) + (n[2] * side * deep) / 2];
    for (const y of decks) s.bar(DECK, on(0, 0, y), on(1, 0, y), deep, 0.22);
    s.bar("slate #5d6266", on(0, 0, top), on(1, 0, top), deep, 0.16);
    // A row of warm lamps under each floor and under the roof, on the open side.
    for (const y of [...decks, top]) for (const side of [-1, 1]) s.bar(GLOW, on(0, side * 0.97, y - 0.25), on(1, side * 0.97, y - 0.25), 0.2, 0.3);
    for (const side of [-1, 1]) {
      for (let i = 0; i <= posts; i++) s.bar(IRON, on(i / posts, side * 0.95, 0), on(i / posts, side * 0.95, top), 0.18);
      for (const y of decks) s.bar(IRON, on(0, side * 0.95, y + 1.1), on(1, side * 0.95, y + 1.1), 0.1);
    }
  }
  return { s, at };
}

/** Yokohama Stadium as a simple open bowl. The outlines, the heights of the stands and their blue are the map's. The six light towers are left out. */
function stadium() {
  const { rings } = JSON.parse(readFileSync(new URL("yokohama-stadium.json", import.meta.url), "utf8")), at = STADIUM, kx = METERS * cos((at[0] * PI) / 180), s = shape(), SEATS = "paint #3f6793", WALL = "concrete #dedcd5", TURF = "grass #5d8350", CLAY = "plain #a5805f";
  const r = Object.fromEntries(Object.entries(rings).map(([k, ring]) => [k, ring.map(([lat, lon]) => new Vector2((lon - at[1]) * kx, (lat - at[0]) * METERS))])), up = (p, y) => [p.x, y, -p.y];
  const level = (m, ring, y) => { for (const [a, b, c] of ShapeUtils.triangulateShape(ring, [])) s.tri(m, up(ring[a], y), up(ring[b], y), up(ring[c], y)); };
  const block = (ring, y, m) => { level(m, ring, y); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; s.quad(WALL, up(p, 0), up(q, 0), up(q, y), up(p, y)); }); };
  /** How far a ring reaches from the middle of the field in one direction: [nearest, farthest], or null. */
  const reach = (ring, angle) => {
    const d = [cos(angle), sin(angle)], hits = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], e = [q.x - p.x, q.y - p.y], k = d[0] * e[1] - d[1] * e[0], t = (p.x * e[1] - p.y * e[0]) / k, u = (p.x * d[1] - p.y * d[0]) / k; return t > 0 && u >= 0 && u <= 1 ? [t] : []; });
    return hits.length ? [min(...hits), max(...hits)] : null;
  };
  /** Rows of seats that climb from `low` to `high` as they get farther from the field. */
  const seats = (inside, outside, low, high) => {
    const N = 120, cut = (i) => { const angle = (i / N) * 2 * PI, a = reach(inside, angle), b = reach(outside, angle); if (!a || !b || b[1] - (inside === outside ? a[0] : a[1]) < 2) return null; const put = (k, y) => [cos(angle) * k, y, -sin(angle) * k], near = inside === outside ? a[0] : a[1]; return [put(near, 0), put(near, low), put(b[1], high), put(b[1], 0)]; };
    for (let i = 0; i < N; i++) {
      const p = cut(i), q = cut(i + 1);
      if (p && q) { s.quad(SEATS, p[1], p[2], q[2], q[1]); s.quad(WALL, p[2], p[3], q[3], q[2]); s.quad(WALL, p[0], p[1], q[1], q[0]); }
      else if (p) s.quad(WALL, ...p);
      else if (q) s.quad(WALL, ...[...q].reverse());
    }
  };
  level(CLAY, r.field, 0.8); level(TURF, r.turf, 0.9); level(TURF, r.infield, 0.95); level(CLAY, r.mound, 1);
  seats(r.field, r.bowl, 3, 24); seats(r.right, r.right, 23.5, 31); seats(r.left, r.left, 23.5, 31);
  block(r.home, 35, WALL); block(r.entrance, 9, WALL); block(r.seatsRight, 2, SEATS); block(r.seatsLeft, 2, SEATS);
  return { s, at };
}

// ---- On the map ----

const BRICK = { wall: "brick #96573f", roof: "slate #595f63", top: 17.8, windows: { floor: 3.55, sill: 1.1, tall: 1.7, pitch: 3.1, wide: 1.05, color: "lamp #3a4247" } };
const WAREHOUSE = "https://www.city.yokohama.lg.jp/kanko-bunka/minato/taikan/asobu/spot/red-renga/gaiyo/architecture.html";
const MODELS = {
  tower: { id: "yokohama-landmark-tower", name: "Yokohama Landmark Tower", building: "w64891750", height: [296.3, "https://www.skyscrapercenter.com/building/wd/547"], source: PLATEAU, draw: () => fromPlateau({ id: "69a627f6-25ba-4713-9051-02756aad1fcc", tile: "53391540", top: 296.3, wall: "stone #cbc7c0", crown: [266, "flood #cbc7c0"], roof: "concrete #b3b0aa", windows: { floor: 4.05, sill: 1.2, tall: 1.9, color: "glass #56646d", late: "lamp #56646d" } }),
    notes: "Walls and roofs are from PLATEAU, fitted to the published 296.3 m. The strips of windows are typical ones, not the real ones. Which of them stay lit after dark, and the lit crown, are estimated." },
  warehouse2: { id: "red-brick-warehouse-2", name: "Yokohama Red Brick Warehouse", building: "w72998296", replaces: ["w1586804270", "w1586804271"], height: [17.8, WAREHOUSE], source: PLATEAU, draw: async () => galleries(await fromPlateau({ ...BRICK, id: "8c4375ce-6b1a-4aac-ae20-67a3dc2eece9", tile: "53391541" })),
    notes: "Building 2, from 1911. Walls and roofs are from PLATEAU, fitted to the 17.8 m that the city gives. The windows are typical ones. The iron galleries stand where the map has them, and their floors, posts, lamps and colors are estimated from an open photo." },
  warehouse1: { id: "red-brick-warehouse-1", name: "Yokohama Red Brick Warehouse", building: "w72998303", height: [17.8, WAREHOUSE], source: PLATEAU, draw: () => fromPlateau({ ...BRICK, id: "dab0780e-d01b-41ff-b662-d6a43627513d", tile: "53391541" }),
    notes: "Building 1, from 1913. Walls and roofs are from PLATEAU, fitted to the 17.8 m that the city gives. The windows are typical ones, and the iron verandas are left out." },
  wheel: { id: "cosmo-clock-21", name: "Cosmo Clock 21", building: "w363854124", open: true, height: [112.5, "https://en.wikipedia.org/wiki/Cosmo_Clock_21"], source: "https://www.welcome.city.yokohama.jp/spot/details.php?bbid=199", draw: wheel,
    notes: "A simple wheel of 100 m with 60 cabins, 112.5 m tall. Its direction is measured in the aerial photo of the Geospatial Information Authority of Japan. The clock is a plain dark panel. The legs, spokes and colors are estimated from open photos. After dark the rims and some spokes glow in one plain color, not in the wheel's own light show." },
  marine: { id: "yokohama-marine-tower", name: "Yokohama Marine Tower", building: "r2304441", replaces: ["w47574838", "w319050351"], height: [106, "https://www.city.yokohama.lg.jp/kanko-bunka/kanko-event/kankojoho/marinetower/marine_koubo.html"], source: "https://www.bunka.go.jp/kindai/kenzoubutsu/research/kanagawa/011/index.html", draw: marineTower,
    notes: "The height of each roof is from PLATEAU, and the widths are the map's. The lattice has ten sides, as the Agency for Cultural Affairs says. Its braces, the windows and the colors are estimated from open photos." },
  pagoda: { id: "sankeien-pagoda", name: "Sankeien Three-Story Pagoda", building: "w95639574", height: [24, "https://www.sankeien.or.jp/project/toumyouji_sanju/"], source: "https://www.sankeien.or.jp/project/toumyouji_sanju/", draw: pagoda,
    notes: "The width of the lowest roof and its direction are the map's, and the garden gives about 24 m in all. The size of each floor, the upper roofs, the spire and the colors are estimated from an open photo." },
  stadium: { id: "yokohama-stadium", name: "Yokohama Stadium", building: "r12293517", open: true, source: "https://www.openstreetmap.org/relation/12273499", draw: stadium,
    notes: "A simple open bowl from the map's outlines and heights. The slope of the seats and the shades of the colors are estimated, and the light towers are left out." },
};

const only = process.argv.slice(2), keep = process.env.DRAW_ONLY, out = keep ?? mkdtempSync(join(tmpdir(), "yokohama-"));
mkdirSync(out, { recursive: true });
for (const [name, { draw, height, ...o }] of Object.entries(MODELS)) {
  if (only.length && !only.includes(name)) continue;
  const { s, at } = await draw(), file = join(out, `${o.id}.glb`);
  let count = 0, tall = 0; for (const p of s.sets.values()) { count += p.length / 9; for (let i = 1; i < p.length; i += 3) tall = max(tall, p[i]); }
  writeFileSync(file, glb(s));
  console.log(`${name}: ${count} triangles, ${tall.toFixed(1)} m`);
  if (keep) continue;
  await addLandmark(FOLDER, file, { ...o, at, by: BY, license: "ODbL-1.0", notes: `Drawn in code. ${o.notes}` }, console.log);
  if (!height) continue;
  const [value, source] = height;
  mkdirSync(join(FOLDER, "buildings"), { recursive: true });
  writeFileSync(join(FOLDER, "buildings", `${o.building}.json`), `${JSON.stringify({ id: o.building, name: o.name, by: BY, facts: { height: { value, source, checked: CHECKED } } }, null, 2)}\n`);
}
if (!keep) {
  rmSync(out, { recursive: true });
  // A new build writes place.json's sources again, without this one.
  const file = join(FOLDER, "place.json"), place = JSON.parse(readFileSync(file, "utf8")), name = "OpenCities, original landmark shapes";
  if (!place.sources.some((s) => s.name === name)) {
    const at = place.sources.findIndex((s) => s.name === BY), own = { name, license: "MIT", url: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/yokohama.mjs", used: "Shapes of Cosmo Clock 21, the Marine Tower and Sankeien's pagoda" };
    place.sources.splice(at < 0 ? place.sources.length : at, 0, own);
    writeFileSync(file, `${JSON.stringify(place, null, 2)}\n`);
  }
}
